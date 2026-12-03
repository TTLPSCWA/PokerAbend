import test from 'node:test';
import assert from 'node:assert/strict';
import { RoomClock } from '../server/room-clock.js';
import { GAMES } from '../games/index.js';
import { createBotRunner, addBot, nextBot } from '../server/bots.js';

test('Spieluhr: Restzeit, mehrfaches Pausieren, Intervalle und Aufräumen', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
  const clock = new RoomClock(); let calls = 0;
  clock.setTimeout(() => calls++, 1000);
  t.mock.timers.tick(400); clock.setPaused(true);
  t.mock.timers.tick(90000);
  assert.equal(clock.now(), 100400); assert.equal(calls, 0);
  clock.setPaused(true); clock.setPaused(false); clock.setPaused(false);
  t.mock.timers.tick(599); assert.equal(calls, 0);
  t.mock.timers.tick(1); assert.equal(calls, 1);
  clock.setPaused(true);
  const canceled = clock.setTimeout(() => calls += 100, 10);
  clock.clearTimeout(canceled);
  clock.setTimeout(() => calls++, 100);
  const interval = clock.setInterval(() => calls++, 50).unref();
  t.mock.timers.tick(60000); assert.equal(calls, 1);
  clock.setPaused(false);
  t.mock.timers.tick(50); assert.equal(calls, 2);
  clock.clearInterval(interval);
  t.mock.timers.tick(50); assert.equal(calls, 3);
  clock.setTimeout(() => calls++, 10); clock.dispose();
  t.mock.timers.tick(1000); assert.equal(calls, 3);
});

function setup(game, settings = {}) {
  const room = game.create('PAUSE', settings, () => {}); room.game = game.id;
  const people = Array.from({ length: room.opts?.minPlayers || game.minPlayers }, (_, i) => {
    const p = room.addPlayer(`Person ${i}`, null); p.connected = true;
    game.events.sit(room, p, { seat: i }); return p;
  });
  room.start(people[0].id); room.afterChange();
  return { room, people, host: people[0] };
}

for (const game of Object.values(GAMES)) {
  for (const variant of game.variants || [{ id: 'classic' }]) {
    test(`${game.id}/${variant.id}: gemeinsame Pause erhält Zustand und Spielzeit`, (t) => {
      t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
      const { room, host, people } = setup(game, { variant: variant.id });
      try {
        assert.ok(room.busy, 'Runde läuft');
        assert.throws(() => room.setGamePaused(people[1]?.id || 'fremd', true), /Host/);
        room.setGamePaused(host.id, true);
        const before = structuredClone(room.view(host.id));
        assert.equal(before.gamePaused, true);
        assert.match(room.lobbyInfo().status, /pausiert/);
        const logSeq = room.logSeq;
        room.setGamePaused(host.id, true);
        assert.equal(room.logSeq, logSeq, 'wiederholte Pause ist idempotent');
        t.mock.timers.tick(120000);
        room.afterChange();
        const after = room.view(host.id);
        assert.equal(after.now, before.now);
        assert.deepEqual(after.g, before.g, 'keine automatische Spieländerung');
        assert.deepEqual(after.hand, before.hand, 'Pokerhand bleibt stehen');
        assert.equal(room.busy, true);
        room.setGamePaused(host.id, false); room.afterChange();
        assert.equal(room.view(host.id).gamePaused, false);
        t.mock.timers.tick(25);
        assert.equal(room.clock.now(), before.now + 25);
      } finally { room.dispose(); }
    });
  }
}

test('Zugtimer läuft nach der Pause mit seiner Restzeit weiter', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
  const { room, host } = setup(GAMES['monopoly-deal'], { turnTime: 15 });
  try {
    let expired = 0; room.onTimeout = () => { expired++; room.phase = 'over'; };
    t.mock.timers.tick(5000); room.setGamePaused(host.id, true);
    t.mock.timers.tick(60000); assert.equal(expired, 0);
    room.setGamePaused(host.id, false); room.afterChange();
    t.mock.timers.tick(9999); assert.equal(expired, 0);
    t.mock.timers.tick(1); assert.equal(expired, 1);
  } finally { room.dispose(); }
});

test('Bots warten auch bei bereits eingeplantem Zug bis zum Fortsetzen', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
  const game = GAMES.viergewinnt, room = game.create('PAUSE', {}, () => {}); room.game = game.id;
  const host = room.addPlayer('Anna', null); host.connected = true;
  room.sit(host.id); addBot(room, host.id); room.start(host.id);
  room.turn = 1;
  const runner = createBotRunner({ isCurrent: () => true, notify: () => {}, delay: 100 });
  try {
    assert.ok(nextBot(room)); runner.sync(room);
    room.setGamePaused(host.id, true);
    assert.equal(nextBot(room), null);
    t.mock.timers.tick(1000); assert.equal(room.moveNo, 0);
    room.setGamePaused(host.id, false); runner.sync(room);
    t.mock.timers.tick(100); assert.ok(room.moveNo > 0);
  } finally { runner.stop(room); room.dispose(); }
});

test('Monopoly: auch das Zeitlimit der gesamten Partie zählt keine Pausenzeit', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
  const { room, host } = setup(GAMES.monopoly, { timeLimit: 1, turnTime: 180 });
  try {
    t.mock.timers.tick(10000); room.setGamePaused(host.id, true);
    t.mock.timers.tick(120000); assert.equal(room.phase, 'playing');
    room.setGamePaused(host.id, false); room.afterChange();
    t.mock.timers.tick(49999); assert.equal(room.phase, 'playing');
    t.mock.timers.tick(1); assert.equal(room.phase, 'over');
  } finally { room.dispose(); }
});

test('Solo-Wertung erhält verstrichene Spielzeit ohne Pause', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
  const { room, host } = setup(GAMES.pfeilfieber);
  try {
    const logic = room.logic; let scoredMs;
    Object.defineProperty(room, 'logic', { value: { ...logic, score: (round, payload, options) => { scoredMs = options.elapsedMs; return logic.score(round, payload, options); } } });
    t.mock.timers.tick(5000); room.setGamePaused(host.id, true);
    t.mock.timers.tick(90000); room.setGamePaused(host.id, false);
    t.mock.timers.tick(1000); room.submit(host.id, { inputs: [] });
    assert.equal(scoredMs, 6000);
  } finally { room.dispose(); }
});

for (const [game, settings] of [
  ['werwolf', { amor: false, hexe: false, seher: false, jaeger: false }],
  ['wer-bin-ich', { mode: 'category', cats: ['tiere'], qSecs: 30, limitMin: 5 }],
]) {
  test(game + ': Phasenfrist folgt aktiver Spielzeit und endet nach Abbruch', t => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
    const { room, host } = setup(GAMES[game], settings);
    try {
      const stage = room.stageKey;
      const timer = room.stageTimer;
      const limit = room.limitTimer;
      const delay = room.deadline - room.clock.now();
      assert.ok(stage && timer && delay > 500);
      room.afterChange();
      assert.equal(room.stageTimer, timer, 'Wiederholung verlängert dieselbe Phase nicht');
      t.mock.timers.tick(500);
      room.setGamePaused(host.id, true);
      t.mock.timers.tick(2 * delay);
      assert.equal(room.stageKey, stage);
      assert.equal(room.deadline - room.clock.now(), delay - 500);
      room.setGamePaused(host.id, false);
      t.mock.timers.tick(delay - 501);
      assert.equal(room.stageKey, stage);
      t.mock.timers.tick(1);
      assert.notEqual(room.stageKey, stage);
      assert.equal(room.limitTimer, limit);
      room.abortRound(host.id);
      t.mock.timers.tick(1000000);
      assert.equal(room.phase, 'lobby');
      assert.equal(room.stageTimer, null);
      assert.equal(room.stageKey, null);
      assert.equal(room.deadline, null);
      if (limit) assert.equal(room.limitTimer, null);
    } finally { room.dispose(); }
  });
}

for (const [game, from, to] of [
  ['hearts', 'pass', 'play'],
  ['schatzinsel', 'hide', 'dig'],
]) {
  test(game + ': gemeinsame Frist endet genau einmal, danach läuft die Zuguhr', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
    const { room, host } = setup(GAMES[game], { turnTime: 10 });
    try {
      assert.equal(room.stage, from);
      const timer = room.turnTimer;
      const delay = room.deadline - room.clock.now();
      assert.ok(timer && delay > 500);
      room.afterChange();
      assert.equal(room.turnTimer, timer);
      t.mock.timers.tick(500);
      room.setGamePaused(host.id, true);
      t.mock.timers.tick(2 * delay);
      assert.equal(room.stage, from);
      assert.equal(room.deadline - room.clock.now(), delay - 500);
      room.setGamePaused(host.id, false);
      t.mock.timers.tick(delay - 501);
      assert.equal(room.stage, from);
      t.mock.timers.tick(1);
      assert.equal(room.stage, to);
      assert.ok(room.turnTimer);
      assert.notEqual(room.turnTimer, timer);
      assert.equal(room.deadline - room.clock.now(), delay);
      room.abortRound(host.id);
      room.afterChange();
      assert.equal(room.turnTimer, null);
      assert.equal(room.deadline, null);
      t.mock.timers.tick(delay);
      assert.equal(room.phase, 'lobby');
    } finally { room.dispose(); }
  });

  test(game + ': turnTime 0 lässt die gemeinsame Aktion offen', (t) => {
    t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
    const { room } = setup(GAMES[game], { turnTime: 0 });
    try {
      assert.equal(room.stage, from);
      assert.equal(room.deadline, null);
      assert.equal(room.turnTimer, null);
      t.mock.timers.tick(120000);
      assert.equal(room.stage, from);
    } finally { room.dispose(); }
  });
}

function assertPausedActions(room, host, actions, state) {
  room.setGamePaused(host.id, true);
  const before = structuredClone(state());
  for (const [label, action] of Object.entries(actions)) {
    assert.throws(action, /angehalten/, label);
    assert.deepEqual(state(), before, label + ": state unchanged");
  }
  room.setGamePaused(host.id, false);
}

test('QC-12: direct Blackjack actions preserve cards, chips and results while paused', (t) => {
  const { room, host } = setup(GAMES.blackjack, { insurance: true, minBet: 100 });
  t.after(() => room.dispose());
  const id = host.id;
  room.shoe.push(...['2c', '8c', '5d', 'Ac', '5h']);
  const state = () => ({
    phase: room.phase, step: room.step, round: room.roundNo, shoe: room.shoe, dealer: room.dealer,
    hands: room.hands, order: room.order, chips: room.stacks, bets: room.bets, insured: room.insured,
    points: room.scores, wins: room.wins, result: room.result, decisions: [...room.decided], log: room.logSeq,
  });
  assertPausedActions(room, host, { bet: () => room.bet(id, 100), sitOut: () => room.sitOut(id), dealNow: () => room.dealNow(id) }, state);
  room.bet(id, 100);
  assert.equal(room.step, 'insure');
  assertPausedActions(room, host, { insure: () => room.insure(id, true) }, state);
  room.insure(id, false);
  assert.equal(room.step, 'play');
  assertPausedActions(room, host, {
    hit: () => room.hit(id), stay: () => room.stay(id), double: () => room.double(id), split: () => room.split(id),
  }, state);
  room.stay(id);
  assert.equal(room.phase, 'over');
  room.start(id);
  room.setGamePaused(id, true);
  room.abortRound(id);
  assert.equal(room.phase, 'lobby');
  assertPausedActions(room, host, { start: () => room.start(id) }, state);
  room.start(id);
  assert.equal(room.roundNo, 2);
});

test('QC-12: Blackjack chip rebuy is blocked at the direct room boundary', (t) => {
  const { room, host } = setup(GAMES.blackjack, { startStack: 100, minBet: 100 });
  t.after(() => room.dispose());
  const id = host.id;
  room.shoe.push(...['Tc', '6d', '9c', '5h']);
  room.bet(id, 100);
  room.stay(id);
  assert.equal(room.stacks[id], 0);
  room.start(id);
  const state = () => ({ stacks: room.stacks, bought: room.bought, count: room.rebuyCount, bank: room.bank, log: room.logSeq });
  assertPausedActions(room, host, { rebuy: () => room.rebuy(id) }, state);
  room.rebuy(id);
  assert.equal(room.stacks[id], 100);
});

test('QC-12: direct call and movement paths preserve the paused room', (t) => {
  const mau = setup(GAMES.maumau);
  const bluff = setup(GAMES.mogeln);
  const monopoly = setup(GAMES.monopoly);
  const realtime = setup(GAMES.broeckelboden);
  for (const { room } of [mau, bluff, monopoly, realtime]) t.after(() => room.dispose());
  mau.room.forgot = mau.host.id;
  assertPausedActions(mau.room, mau.host, {
    catchForgot: () => mau.room.catchForgot(mau.people[1].id), lateCall: () => mau.room.lateCall(mau.host.id),
  }, () => ({ hands: mau.room.hands, pile: mau.room.deck, forgot: mau.room.forgot, log: mau.room.logSeq }));
  mau.room.lateCall(mau.host.id);
  assert.equal(mau.room.forgot, null);
  mau.room.forgot = mau.host.id;
  mau.room.abortRound(mau.host.id);
  assert.throws(() => mau.room.lateCall(mau.host.id), /gerade nicht/);

  bluff.room.play(bluff.host.id, [bluff.room.hands[bluff.host.id][0]]);
  assertPausedActions(bluff.room, bluff.host, { call: () => bluff.room.call(bluff.people[1].id) },
    () => ({ hands: bluff.room.hands, last: bluff.room.last, pile: bluff.room.pile, turn: bluff.room.turn, result: bluff.room.result }));
  bluff.room.call(bluff.people[1].id);
  assert.equal(bluff.room.last, null);

  assertPausedActions(monopoly.room, monopoly.host, { roll: () => monopoly.room.throwDice(monopoly.host.id) },
    () => ({ people: monopoly.room.people, step: monopoly.room.step, order: monopoly.room.order, log: monopoly.room.logSeq }));
  monopoly.room.throwDice(monopoly.host.id);

  const game = realtime.room;
  const movement = { runId: game.runId, round: game.roundNo, seq: 1, x: 1, y: 0 };
  assertPausedActions(game, realtime.host, { input: () => game.input(realtime.host.id, movement) },
    () => ({ inputs: [...game.inputs], bodies: game.bodies, tick: game.tickNo }));
  game.input(realtime.host.id, movement);
  assert.equal(game.inputs.get(realtime.host.id).seq, 1);
});

test('QC-12: direct Poker start preserves the completed hand until resumed', (t) => {
  const { room, host } = setup(GAMES.poker, { autoNext: false });
  t.after(() => room.dispose());
  room.table.act(room.table.hand.toAct, { type: 'fold' });
  room.afterChange();
  const handNo = room.table.handNo;
  assert.equal(room.table.hand.done, true);
  assertPausedActions(room, host, { start: () => room.start(host.id) },
    () => ({ hand: room.table.hand, handNo: room.table.handNo, seats: room.table.seats, stats: room.stats, starts: room.started, log: room.logSeq }));
  room.start(host.id);
  assert.equal(room.table.handNo, handNo + 1);
});

for (const game of ['schaetzmeister', 'brueckenroulette', 'luegenbaron', 'regelwahnsinn', 'wuerfel-auktion', 'wuerfeljagd', 'zahlenreihe']) {
  test(game + ': direct host next keeps a paused party stage unchanged', (t) => {
    const { room, host } = setup(GAMES[game]);
    t.after(() => room.dispose());
    assertPausedActions(room, host, { next: () => room.next(host.id) },
      () => ({ round: room.roundNo, stage: room.stage, question: room.q, phase: room.phase, points: room.gamePts, moves: room.moveNo }));
    const moves = room.moveNo;
    room.next(host.id);
    assert.notEqual(room.moveNo, moves, 'next works again after resume');
  });
}

test('Poker retains no old automatic nudge when a new game clears a completed hand', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 100000 });
  const { room, host } = setup(GAMES.poker, { autoNext: false, nudge: true, turnTime: 30 });
  t.after(() => room.dispose());
  assert.ok(room.nudgeTimer, 'current hand has a scheduled nudge');
  room.table.act(room.table.hand.toAct, { type: 'fold' });
  assert.equal(room.table.hand.done, true);
  room.newGame(host.id);
  assert.equal(room.nudgeTimer, null);
  assert.equal(room.nudgeKey, null);
  t.mock.timers.tick(60000);
  assert.equal(room.table.hand, null);
});
