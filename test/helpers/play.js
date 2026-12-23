// Spielt einen Raum mit Bots wie der Server: nach jedem Ereignis afterChange, wartende Uhren werden vorgezogen, der Host klickt in der Auflösung „Weiter“.
import { BOTS } from '../../games/bots.js';
import { nextBot } from '../../server/bots.js';
import { stepBot } from '../../server/bot-play.js';

/** Wie der Server nach einem Ereignis: Uhr nachziehen */
export const after = (r) => { try { r.afterChange?.(); } catch (error) { throw new Error(`afterChange: ${error.message}`, { cause: error }); } };
/** Wartende Uhren sofort auslösen (Stufenuhren, Tischpausen, Echtzeit-Schritte); liefert, wie viele liefen */
function flush(r) {
  let n = 0;
  for (const t of [...r.clock.timers]) { if (!t.repeat) r.clock.timers.delete(t); clearTimeout(t.native); t.fn(); n++; }
  return n;
}
const isPlaying = (r) => (r.table ? !r.table.hand?.done || r.phase === 'playing' : r.phase === 'playing');

/**
 * Bis zum Ende der Runde oder bis limit Schritte. onStep(n) läuft nach jedem Schritt.
 * outcome: 'over' (Runde vorbei), 'limit' (Schritte aufgebraucht) oder 'waiting' (nichts geht mehr weiter).
 */
export function playOut(r, { hostId, rng, limit, onStep = () => {} }) {
  let steps = 0, idle = 0;
  for (let step = 0; step < limit; step++) {
    if (!isPlaying(r)) return { steps, outcome: 'over' };
    const bot = BOTS[r.game] ? nextBot(r) : null;
    if (bot) { idle = 0; stepBot(r, bot, { rng }); after(r); steps++; }
    else if (flush(r)) { idle = 0; after(r); }
    else {
      let advanced = false;
      try { if (typeof r.next === 'function') { r.next(hostId); after(r); advanced = true; } } catch { /* nichts zum Weiterschalten */ }
      if (!advanced && ++idle > 3) return { steps, outcome: 'waiting' };
    }
    onStep(step);
  }
  return { steps, outcome: 'limit' };
}
