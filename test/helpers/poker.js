// Pokertisch für Raumtests: ohne Zug-Timer und ohne automatische nächste Hand, die Tests steuern alles selbst.
import { Room } from '../../games/poker/room.js';
import { ownRoom } from './rooms.js';

/** Alle sitzen in der angegebenen Reihenfolge. events sammelt, was der Raum nach außen meldet (z. B. Anstupsen). */
export function pokerRoom(names = ['Anna', 'Ben', 'Carla'], settings = {}) {
  const events = [], r = ownRoom(new Room('TESTX', { autoNext: false, turnTime: 0, ...settings }, (kind, data) => events.push({ kind, data })));
  const ids = names.map((name, seat) => { const p = r.addPlayer(name, null); p.connected = true; r.sit(p.id, seat); return p.id; });
  return { r, ids, host: ids[0], events };
}
export const atTurn = (r) => r.playerAt(r.table.hand.toAct);
/** Alle anderen folden, bis die Hand vorbei ist. */
export function foldOut(r) { while (r.handRunning) { r.act(atTurn(r).id, { type: 'fold' }); r.afterChange(); } }
