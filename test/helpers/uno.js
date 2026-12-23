// UNO-Tische für Node-Tests.
import { GAMES } from '../../games/index.js';
import { ownRoom } from './rooms.js';

/** Laufende Runde mit Menschen (names) am Zug von vorn. Liefert { r, ids }. */
export function unoTable({ variant = 'classic', names = ['Anna', 'Ben', 'Cem'], settings = {} } = {}) {
  const r = ownRoom(GAMES.farbenchaos.create('UNO', { variant, ...settings }, () => {}));
  const ids = names.map((name) => { const player = r.addPlayer(name, null); r.sit(player.id); return player.id; });
  r.start(ids[0]);
  return { r, ids };
}
