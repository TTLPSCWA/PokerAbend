// Spielt einen Raum mit Bots wie der Server: nach jedem Ereignis afterChange, wartende Uhren werden vorgezogen, der Host klickt in der Auflösung „Weiter“.
import { GAMES } from '../../games/index.js';
import { BOTS } from '../../games/bots.js';
import { nextBot } from '../../server/bots.js';
import { stepBot } from '../../server/bot-play.js';

/** Wie der Server nach einem Ereignis: Uhr nachziehen */
export const after = (r) => { try { r.afterChange?.(); } catch (error) { throw new Error(`afterChange: ${error.message}`, { cause: error }); } };
/** Wartende Uhren sofort auslösen (Stufenuhren, Tischpausen, Echtzeit-Schritte); liefert, wie viele liefen */
export function flush(r) {
  let n = 0;
  for (const t of [...r.clock.timers]) { if (!t.repeat) r.clock.timers.delete(t); clearTimeout(t.native); t.fn(); n++; }
  return n;
}
// So heißt der Klick auf „Weiter“, „Nächstes Spiel“ oder „Nächste Hand“ in den Spielen. Er geht wie im Browser über das Ereignis:
// Raum-Methoden heißen teils genauso, tun aber anderes (TurnRoom.next schaltet den Zug weiter).
const HOST_CLICKS = ['next', 'nextDeal', 'nextGame', 'nextHand', 'forecastNext'];
/** Der Host klickt auf „Weiter“. Liefert, ob es etwas zum Weiterschalten gab */
export function hostContinues(r, hostId) {
  const { events } = GAMES[r.game], shown = { key: r.key, revision: r.revision }; // der Stand, auf dem geklickt wird (Stichmeister prüft ihn)
  return HOST_CLICKS.some((name) => { try { events[name](r, r.players.get(hostId), shown); return true; } catch { return false; } }); // gibt es hier nicht oder ist gerade nicht dran
}
/** Läuft gerade eine Runde (Poker: eine Hand)? */
export const isPlaying = (r) => (r.table ? !r.table.hand?.done || r.phase === 'playing' : r.phase === 'playing');

const CLOCKS_AFTER = 40; // so viele Bot-Züge am Stück, dann laufen auch die Uhren ab: Manche Runden beendet nur die Zeit (Tickendes Paket)

/**
 * Bis zum Ende der Runde oder bis limit Schritte. onStep(n) läuft nach jedem Schritt.
 * outcome: 'over' (Runde vorbei), 'limit' (Schritte aufgebraucht) oder 'waiting' (nichts geht mehr weiter).
 */
export function playOut(r, { hostId, rng, limit, onStep = () => {} }) {
  let steps = 0, idle = 0, inARow = 0;
  for (let step = 0; step < limit; step++) {
    if (!isPlaying(r)) return { steps, outcome: 'over' };
    const bot = BOTS[r.game] && inARow < CLOCKS_AFTER ? nextBot(r) : null;
    if (bot) { idle = 0; inARow++; stepBot(r, bot, { rng }); after(r); steps++; }
    else if (flush(r)) { idle = inARow = 0; after(r); }
    else if (inARow) inARow = 0; // keine Uhr läuft: weiter mit den Bots
    else if (hostContinues(r, hostId)) { idle = 0; after(r); }
    else if (++idle > 3) return { steps, outcome: 'waiting' };
    onStep(step);
  }
  return { steps, outcome: 'limit' };
}
