// Ganze Serien der Stichspiele mit Räumen (Skat, Doppelkopf) nur unter Bots. Karten und Entscheidungen folgen dem Startwert.
import assert from 'node:assert/strict';
import { addBot, nextBot } from '../../server/bots.js';
import { stepBot } from '../../server/bot-play.js';
import { shuffle } from '../../server/random.js';
import { seededInteger, seeded } from './seeded-random.js';
import { ownRoom } from './rooms.js';

/** levels: Stufe je Bot; deck(...args): ungemischtes Blatt wie bei deckFactory des Raums. Liefert den Raum nach der letzten Partie. */
export function botSeries({ Room, game, deck, levels, seed, settings = {}, maxSteps = 30_000 }) {
  const rng = seeded(seed), draw = seededInteger(seed + 1), r = ownRoom(new Room('BOTS', { turnTime: 0, ...settings }, () => {}));
  r.game = game;
  const host = r.addPlayer('Host', null); host.connected = true;
  const bots = levels.map((level) => addBot(r, host.id, level));
  r.deckFactory = (...args) => shuffle(deck(...args), draw);
  r.start(host.id);
  let steps = 0;
  while (r.phase === 'playing') {
    assert.ok(++steps < maxSteps, `die Serie endet nicht (Startwert ${seed})`);
    if (r.stage === 'deal-over') { r.nextDeal(host.id); continue; }
    const id = nextBot(r); assert.ok(id, 'ein Bot muss dran sein');
    stepBot(r, id, { rng });
  }
  return { r, bots };
}
