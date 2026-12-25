// Spielen die Bots sinnvoll? Typische Stellungen, in denen ein Mensch den Zug sofort sieht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeClock, settle } from './helpers/clock.js';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { botColumn, COLS, ROWS } from '../games/viergewinnt/room.js';
import { addBot, brokeBot, createBotRunner, nextBot } from '../server/bots.js';
import { seedAll } from './helpers/seeded-random.js';

function room2(t, game, settings = {}) {
  const r = GAMES[game].create('STRAT', { turnTime: 0, ...settings }, () => {});
  t.after(() => r.dispose());
  r.game = game;
  const a = r.addPlayer('Anna', null), b = r.addPlayer('Ben', null);
  a.connected = b.connected = true;
  r.sit(a.id); r.sit(b.id);
  r.start(a.id);
  return { r, A: r.order[0], B: r.order[1] };
}
const rng = () => 0.5;

test('Vier gewinnt: Bot nimmt den Sieg, blockt, und baut keine Zwickmühle für den Gegner', () => {
  const at = (cells) => { const b = Array(COLS * 6).fill(null); for (const [r, c, who] of cells) b[r * COLS + c] = who; return b; };
  // Eigener Sieg (senkrecht in Spalte 6) geht vor Blocken (Spalte 3)
  assert.equal(botColumn(at([[5, 0, 'a'], [5, 1, 'a'], [5, 2, 'a'], [5, 6, 'b'], [4, 6, 'b'], [3, 6, 'b']]), 'b', 'a', rng), 6);
  // Gegner droht unten waagerecht in Spalte 3 → blocken
  assert.equal(botColumn(at([[5, 0, 'a'], [5, 1, 'a'], [5, 2, 'a'], [4, 0, 'b']]), 'b', 'a', rng), 3);
  // Offene Zweier unten (Spalten 2 und 3): einer von beiden Rändern muss zu, sonst gibt es eine Zwickmühle
  const c = botColumn(at([[5, 2, 'a'], [5, 3, 'a'], [4, 3, 'b']]), 'b', 'a', rng);
  assert.ok([1, 4].includes(c), `Spalte ${c}`);
});

test('Mühle: Bot schließt eine Mühle, verhindert eine gegnerische und schlägt den gefährlichsten Stein', (t) => {
  const { r, A, B } = room2(t, 'muehle');
  // Setzphase: A hat 0 und 1 → setzt auf 2
  r.board[0] = A; r.board[1] = A; r.board[8] = B; r.board[16] = B; r.hand[A] = 7; r.hand[B] = 7;
  BOTS.muehle(r, A, rng);
  assert.equal(r.board[2], A);
  assert.equal(r.step, 'remove');
  // Schlagen: B droht mit 11 und 19 die Mühle 3-11-19 → einen dieser Steine nehmen, nicht den einzelnen auf 12
  r.board.fill(null); r.board[0] = A; r.board[1] = A; r.board[2] = A; r.board[11] = B; r.board[19] = B; r.board[12] = B;
  BOTS.muehle(r, A, rng);
  assert.equal(r.board[12], B);
  assert.ok(r.board[11] === null || r.board[19] === null, 'nimmt einen Stein aus der drohenden Linie 3-11-19');
  // B setzt jetzt: A droht 4-5-6 (4 und 5 stehen) → B blockt auf 6
  r.board.fill(null); r.board[4] = A; r.board[5] = A; r.board[20] = B;
  if (r.currentId !== B) r.turn = r.order.indexOf(B);
  r.step = 'move';
  BOTS.muehle(r, B, () => 0.99);
  assert.equal(r.board[6], B);
});

test('Zehntausend: in der letzten Runde würfelt der Bot weiter, bis er vorne liegt', (t) => {
  const { r, A, B } = room2(t, 'zehntausend', { entry: 0 });
  r.banked[B] = 10200; r.banked[A] = 9000; r.entered.add(A); r.entered.add(B);
  r.final = { by: B, left: new Set([A]) };
  r.turnPoints = 600; r.remaining = 2; r.rolled = false;
  r.roll = () => 2; // Niete, falls gewürfelt wird
  BOTS.zehntausend(r, A, rng);
  assert.equal(r.banked[A], 9000, 'hat nicht mit 9.600 aufgehört');
});

test('Zehntausend: mit vielen Zugpunkten und wenig Würfeln hört der Bot auf', (t) => {
  const { r, A } = room2(t, 'zehntausend', { entry: 0 });
  r.entered.add(A);
  r.turnPoints = 700; r.remaining = 2; r.rolled = false;
  BOTS.zehntausend(r, A, rng);
  assert.equal(r.banked[A], 700);
});

test('Kniffel: Bot hält eine Viererstraße und trägt die große Straße ein', (t) => {
  const { r, A } = room2(t, 'kniffel');
  r.roll = () => 6;
  BOTS.kniffel(r, A, rng); // erster Wurf: lauter Sechsen
  r.dice = [2, 3, 4, 5, 2]; // jetzt eine Viererstraße
  let kept = null;
  r.roll = () => 6;
  const orig = r.throwDice.bind(r);
  r.throwDice = (id, keep) => { kept = keep; return orig(id, keep); };
  BOTS.kniffel(r, A, rng);
  assert.deepEqual(new Set(kept.map((i) => [2, 3, 4, 5, 2][i])), new Set([2, 3, 4, 5]));
  assert.deepEqual([...r.dice].sort(), [2, 3, 4, 5, 6]);
  BOTS.kniffel(r, A, rng);
  assert.equal(r.sheets[A].largeStraight, 40);
});

test('Schiffe versenken: nach zwei Treffern in einer Reihe schießt der Bot auf die Verlängerung', (t) => {
  const room = GAMES.schiffe.create('STRAT', { turnTime: 0 }, () => {});
  t.after(() => room.dispose());
  room.game = 'schiffe';
  const a = room.addPlayer('Anna', null), b = room.addPlayer('Ben', null);
  room.sit(a.id); room.sit(b.id); room.start(a.id);
  const rng = seedAll(t, 1206);
  BOTS.schiffe(room, a.id, rng); BOTS.schiffe(room, b.id, rng);
  const me = room.currentId, foe = room.other(me);
  const ship = room.ships[foe].find((s) => s.cells.length >= 4);
  const [c0, c1] = ship.cells;
  room.shots[me][c0] = 'hit'; room.shots[me][c1] = 'hit';
  BOTS.schiffe(room, me, rng);
  const shot = Number(Object.keys(room.shots[me]).find((k) => ![c0, c1].includes(Number(k))));
  const d = c1 - c0;
  assert.ok([c0 - d, c1 + d].includes(shot), `Schuss auf ${shot} statt neben ${c0}/${c1}`);
});

test('Poker: Bot ohne Chips kauft zwischen zwei Händen nach (wenn erlaubt)', async (t) => {
  const advance = fakeClock(t);
  const room = GAMES.poker.create('STRAT', { autoNext: false, turnTime: 0 }, () => {});
  room.game = 'poker';
  const host = room.addPlayer('Anna', null); host.connected = true;
  const bot = addBot(room, host.id);
  room.table.seats.find((s) => s?.id === bot.id).stack = 0;
  assert.equal(brokeBot(room), bot.id);
  const runner = createBotRunner({ isCurrent: () => true, notify: () => {}, delay: 1 });
  try {
    runner.sync(room);
    advance(5); await settle();
    assert.ok(room.table.seats.find((s) => s?.id === bot.id).stack > 0);
    assert.equal(brokeBot(room), null);
    room.settings.rebuy = 'off';
    room.table.seats.find((s) => s?.id === bot.id).stack = 0;
    assert.equal(brokeBot(room), null);
  } finally { runner.stop(room); room.dispose(); }
});

test('Bot-Zug schlägt fehl: Ersatzzug wie bei abgelaufener Zeit, die Runde hängt nicht', (t) => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100000 });
  const room = GAMES.viergewinnt.create('STRAT', { turnTime: 0 }, () => {});
  room.game = 'viergewinnt';
  const host = room.addPlayer('Anna', null); host.connected = true;
  addBot(room, host.id); addBot(room, host.id);
  room.start(host.id);
  const attempts = [], fallbacks = [], boardCounts = [];
  const original = BOTS.viergewinnt;
  const onTimeout = room.onTimeout.bind(room);
  BOTS.viergewinnt = (_room, id) => { attempts.push(id); throw new Error('kaputt'); };
  room.onTimeout = (id) => { fallbacks.push(id); return onTimeout(id); };
  const runner = createBotRunner({
    isCurrent: () => true,
    notify: () => { boardCounts.push(room.board.filter(Boolean).length); },
    delay: 1,
  });
  const errors = console.error;
  console.error = () => {};
  try {
    runner.sync(room);
    for (let turn = 0; room.busy && turn < COLS * ROWS; turn++) t.mock.timers.tick(1);
    assert.ok(attempts.length > 0);
    assert.deepEqual(fallbacks, attempts, 'Jeder fehlgeschlagene Zug verwendet den Timeout-Ersatz');
    assert.deepEqual(boardCounts, attempts.map((_, index) => index + 1), 'Jeder Ersatzzug belegt genau ein Feld');
    assert.equal(room.busy, false, 'Runde wurde trotz Fehler zu Ende gespielt');
  } finally { BOTS.viergewinnt = original; console.error = errors; runner.close(); room.dispose(); }
});

/** Tisch, an dem jeder Computerzug scheitert: tick() lässt den nächsten versuchen. Erst sitzen die Menschen, dann die Bots. */
function brokenBots(t, game, { people = 1, bots = 2 } = {}) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 100000 });
  const r = GAMES[game].create('STRAT', { turnTime: 0 }, () => {}); r.game = game;
  const humans = Array.from({ length: people }, (_, i) => r.addPlayer(['Anna', 'Ben'][i], null));
  for (const p of humans) { p.connected = true; r.sit(p.id); }
  const helpers = Array.from({ length: bots }, () => addBot(r, humans[0].id));
  const original = BOTS[game], errors = console.error, seen = { tries: 0 };
  const fail = () => { seen.tries++; throw new Error('kaputt'); };
  BOTS[game] = fail; console.error = () => {};
  const runner = createBotRunner({ isCurrent: () => true, notify: () => {}, delay: 1, decisions: { decide: async () => fail(), close() {} } });
  t.after(() => { BOTS[game] = original; console.error = errors; runner.close(); r.dispose(); });
  r.start(humans[0].id);
  const tick = async () => { runner.sync(r); t.mock.timers.tick(1); await settle(); };
  return { r, humans, helpers, seen, tick, warned: () => r.log.filter((l) => l.text.startsWith('Computerzug fehlgeschlagen')).length };
}

const SHARED = { // gemeinsame Entscheidung zu Beginn der Partie → woran man sieht, dass jemand sie getroffen hat
  hearts: { stage: 'pass', done: (r, id) => !!r.passes[id] },
  schatzinsel: { stage: 'hide', done: (r, id) => !!r.hidden[id] },
  'sechs-nimmt': { stage: 'pick', done: (r, id) => r.chosen[id] !== undefined },
};
for (const [game, { stage, done }] of Object.entries(SHARED)) {
  test(`${game}: Scheitert ein Computerzug in der gemeinsamen Entscheidung, bleibt die der Menschen offen`, async (t) => {
    const { r, humans, helpers, tick } = brokenBots(t, game, { people: 2 });
    assert.equal(r.stage, stage);
    for (let i = 0; i < 4; i++) await tick();
    for (const p of humans) assert.equal(done(r, p.id), false, `${p.name} hat noch nichts entschieden`);
    for (const p of helpers) assert.equal(done(r, p.id), true, `${p.name} bekommt den Ersatzzug`);
    assert.equal(r.stage, stage);
    r.onTimeout(null); // die Uhr entscheidet weiterhin für alle, die noch fehlen
    assert.notEqual(r.stage, stage);
  });
}
test('Exploding-Deck: Scheitert ein Computerzug im Einspruchsfenster, setzt nur er aus – die Frist der anderen läuft weiter', async (t) => {
  const { r, humans: [anna, ben], helpers: [bot], tick } = brokenBots(t, 'exploding-deck', { people: 2, bots: 1 });
  const play = () => { r.turn = r.order.indexOf(anna.id); r.stage = 'turn'; r.hands[anna.id].push({ id: `mix-${r.revision}`, kind: 'shuffle' }); r.playCard(anna.id, { key: r.key, revision: r.revision, cards: [`mix-${r.revision}`] }); };
  play();
  await tick();
  assert.equal(r.stage, 'react'); assert.deepEqual([...r.pending.passed], [bot.id]);
  r.passReaction(anna.id, { key: r.key, actionId: r.pending.id, chain: 0 }); assert.equal(r.stage, 'react', 'Ben darf noch Einspruch erheben');
  r.passReaction(ben.id, { key: r.key, actionId: r.pending.id, chain: 0 }); assert.equal(r.stage, 'turn');
  play(); r.expireTurn(); assert.equal(r.stage, 'turn', 'die abgelaufene Frist löst die Aktion auf');
});
test('Städtehandel: Scheitert ein Computerzug beim Abwerfen, wirft nur er ab', async (t) => {
  const { r, humans: [anna, ben], helpers: [bot], tick } = brokenBots(t, 'staedtehandel', { people: 2, bots: 1 });
  for (let i = 0; i < 100 && r.s.stage === 'setup'; i++) r.onTimeout(r.s.cur);
  const cards = (id) => Object.values(r.s.res[id]).reduce((a, b) => a + b, 0), rich = () => ({ holz: 5, ton: 5, wolle: 0, korn: 0, kupfer: 0 });
  for (const roller of [anna, bot]) { // der Bot ist einmal nur mit betroffen, einmal selbst am Zug
    while (r.s.cur !== roller.id || r.s.stage !== 'roll') { r.diceQueue = [[1, 2]]; r.expireTurn(); }
    for (const p of [anna, ben, bot]) r.s.res[p.id] = rich();
    r.diceQueue = [[3, 4]]; r.ssRoll(roller.id); assert.equal(r.s.stage, 'discard');
    for (let i = 0; i < 3; i++) await tick();
    assert.deepEqual([anna, ben, bot].map((p) => cards(p.id)), [10, 10, 5], `${roller.name} hat gewürfelt`);
    assert.equal(r.s.stage, 'discard'); assert.equal(r.s.cur, roller.id);
    r.expireTurn(); assert.ok(cards(anna.id) <= 7 && cards(ben.id) <= 7, 'abgelaufene Zeit wirft für alle ab'); assert.notEqual(r.s.stage, 'discard');
  }
});
test('Schiffe versenken: Auch beim Setzen gibt es einen Ersatz', async (t) => {
  const { r, humans: [anna], helpers: [bot], tick } = brokenBots(t, 'schiffe', { bots: 1 });
  await tick();
  assert.equal(r.ready.has(bot.id), true); assert.equal(r.ready.has(anna.id), false); assert.equal(r.step, 'place');
});
test('Spiele ohne Ersatzzug melden den gescheiterten Computerzug einmal, statt ihn endlos zu wiederholen', async (t) => {
  const games = Object.keys(BOTS).filter((id) => { const r = GAMES[id].create('STRAT', {}, () => {}); r.dispose(); return !r.table && !r.onTimeout; });
  let checked = 0;
  for (const game of games) await t.test(game, async (t) => {
    const { r, humans: [anna], seen, tick, warned } = brokenBots(t, game, { bots: Math.max(2, GAMES[game].minPlayers - 1) });
    r.addPlayer('Zuschauer', null).connected = true; anna.bot = true; // alle am Tisch sind jetzt Bots, ein Mensch schaut zu
    const realtime = !nextBot(r); // Bots laufen im Spieltakt mit, hier wird keiner gefragt
    for (let i = 0; i < 6; i++) await tick();
    if (realtime) { assert.equal(seen.tries, 0); assert.equal(warned(), 0); return; }
    assert.equal(seen.tries, 1); assert.equal(warned(), 1); checked++;
  });
  assert.ok(checked >= 19, `${checked} Spiele geprüft`);
});
