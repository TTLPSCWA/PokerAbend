import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeClock, settle } from './helpers/clock.js';
import { GAMES } from '../games/index.js';
import { BOTS, pokerDecision } from '../games/bots.js';
import { addBot, removeBot, nextBot, createBotRunner } from '../server/bots.js';
import { seedAll, seeded } from './helpers/seeded-random.js';
import { NEEDS_HUMANS } from './helpers/games.js';

function setup(t, game, settings = {}) {
  const room = GAMES[game].create('BOTSX', settings, () => {});
  t.after(() => room.dispose());
  room.game = game;
  const host = room.addPlayer('Anna', null);
  host.connected = true;
  return { room, host };
}

const NO_BOTS = Object.keys(NEEDS_HUMANS);
test('Spiele ohne Bots lehnen „Bot hinzufügen“ ab', (t) => {
  assert.deepEqual(Object.keys(GAMES).filter((game) => !BOTS[game]).sort(), [...NO_BOTS].sort());
  for (const game of NO_BOTS) {
    const { room, host } = setup(t, game);
    assert.equal(BOTS[game], undefined);
    assert.throws(() => addBot(room, host.id), /noch keinen Bot/);
  }
});

for (const game of Object.keys(GAMES).filter((g) => !NO_BOTS.includes(g))) {
  test(`${game}: optionaler Bot sitzt, lädt wieder und lässt sich entfernen`, (t) => {
    assert.equal(typeof BOTS[game], 'function');
    const { room, host } = setup(t, game);
    assert.equal([...room.players.values()].filter((p) => p.bot).length, 0);
    const bot = addBot(room, host.id);
    assert.ok(bot.bot && bot.connected);
    assert.throws(() => addBot(room, bot.id), /Host/);
    const restored = GAMES[game].restore(JSON.parse(JSON.stringify(room.snapshot())), () => {});
    t.after(() => restored.dispose());
    restored.game = game;
    assert.equal(restored.players.get(bot.id).bot, true);
    assert.equal(restored.players.get(bot.id).connected, true);
    assert.equal(restored.hostId, host.id);
    removeBot(restored, host.id, bot.id);
    assert.equal(restored.players.has(bot.id), false);
  });
}

test('Bots bekommen keine Host-Rechte, halten verlassene Räume nicht offen; Tischlimit und Rundenwechsel', (t) => {
  const { room, host } = setup(t, 'viergewinnt');
  const b = addBot(room, host.id);
  addBot(room, host.id);
  assert.throws(() => addBot(room, host.id), /voll/);
  room.start(host.id);
  assert.throws(() => addBot(room, host.id), /zwischen/);
  assert.throws(() => removeBot(room, host.id, b.id), /zwischen/);
  host.connected = false;
  host.offlineSince = 0;
  room.transferHost();
  assert.equal(room.hostId, host.id);
  room.dropAway(1, 100);
  assert.equal(room.abandoned, true);
  assert.ok(room.players.has(b.id));
});

test('Bots erledigen gleichzeitiges Setzen und Platzieren auch vor einem Menschen', (t) => {
  for (const game of ['blackjack', 'schiffe']) {
    const { room, host } = setup(t, game, { turnTime: 0 });
    room.sit(host.id);
    const b = addBot(room, host.id);
    room.start(host.id);
    assert.equal(room.currentId, host.id);
    assert.equal(nextBot(room), b.id);
    BOTS[game](room, b.id, seeded(1208));
    assert.equal(nextBot(room), null);
    assert.ok(game === 'schiffe' ? room.ready.has(b.id) : room.decided.has(b.id));
  }
});

test('Bot-Timer spielt eine Runde, pausiert ohne Menschen und stoppt bei Raumwechsel', async (t) => {
  const advance = fakeClock(t);
  const { room, host } = setup(t, 'viergewinnt', { turnTime: 0 });
  addBot(room, host.id); addBot(room, host.id);
  room.start(host.id);
  let current = true, updates = 0;
  const runner = createBotRunner({ isCurrent: () => current, notify: () => updates++, delay: 1 });
  try {
    host.connected = false;
    runner.sync(room);
    advance(1000); await settle();
    assert.equal(updates, 0);
    host.connected = true;
    runner.sync(room); runner.sync(room);
    for (let i = 0; i < 60 && room.busy; i++) { advance(5); await settle(); }
    assert.equal(room.busy, false);
    assert.ok(updates > 0 && updates <= 42);
    room.start(host.id);
    runner.sync(room);
    current = false;
    const before = updates;
    advance(1000); await settle();
    assert.equal(updates, before);
  } finally { runner.stop(room); }
});

test('Poker-Bots beenden Hände regelkonform und erhalten alle Chips', (t) => {
  const rng = seedAll(t, 1209);
  for (let n = 0; n < 40; n++) {
    const { room, host } = setup(t, 'poker', { autoNext: false, turnTime: 0, handStrength: false, oddsMode: 'off' });
    const count = 2 + n % 7;
    for (let i = 0; i < count; i++) addBot(room, host.id);
    const chips = room.table.totalChips();
    room.start(host.id);
    let actions = 0;
    while (!room.table.hand.done && actions++ < 300) {
      const id = nextBot(room);
      assert.ok(id);
      BOTS.poker(room, id, rng);
      assert.equal(room.table.totalChips(), chips);
    }
    assert.ok(room.table.hand.done);
  }
});

test('Poker-Entscheidung liest keine fremden Karten und checkt kostenlos', () => {
  const opponent = { id: 'b', inHand: true, folded: false, get cards() { throw new Error('Fremde Karten!'); } };
  const view = { you: { id: 'a', seat: 0 }, seats: [{ id: 'a', inHand: true, cards: ['2s', '7d'] }, opponent],
    legal: { canCheck: true, canRaise: false, toCall: 0 }, hand: { board: ['Ah', 'Ks', 'Qc', 'Jd', '9h'], pots: [100], bets: 0 } };
  assert.deepEqual(pokerDecision(view, () => 0.4), { type: 'check' });
});
