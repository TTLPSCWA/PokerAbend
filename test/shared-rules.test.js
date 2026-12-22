// RF-04: gemeinsame Helfer der Spielregeln – Raster, Karten, Abstimmungsrunden, Einspruchsfrist und der Speicherstand laufender Partien.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, PLANNED, SINGLEPLAYER_GAMES } from '../games/index.js';
import { clamp, distance, neighbours, path } from '../games/grid.js';
import { shuffle } from '../server/random.js';
import * as cards from '../games/poker/engine/cards.js';
import { Table } from '../games/poker/engine/table.js';
import { shuffle as hexShuffle } from '../games/staedtehandel/map.js';
import { shuffle as mapShuffle } from '../games/gebietskampf/rules.js';
import { landing } from '../games/viergewinnt/room.js';
import { ownRoom } from './helpers/rooms.js';
import { seeded } from './helpers/seeded-random.js';

function playing(game, settings = {}, people = 0) {
  const room = ownRoom(GAMES[game].create('RF04', settings, () => {})); room.game = game;
  const ids = Array.from({ length: Math.max(people, room.opts.minPlayers) }, (_, i) => { const p = room.addPlayer('Person ' + i, null); p.connected = true; room.sit(p.id); return p.id; });
  const watcher = room.addPlayer('Zuschauer', null); watcher.connected = true;
  room.start(ids[0]); room.afterChange();
  return { room, ids, watcher: watcher.id };
}

test('Raster: Nachbarn stehen fest in der Reihenfolge oben, rechts, unten, links und bleiben auf dem Feld', () => {
  assert.deepEqual(neighbours(4, 3, 3), [1, 5, 7, 3]);
  assert.deepEqual([0, 2, 6, 8].map((cell) => neighbours(cell, 3, 3)), [[1, 3], [5, 1], [3, 7], [5, 7]]);
  assert.deepEqual(neighbours(5, 4, 2), [1, 6, 4]); // kein Sprung über den Rand in die nächste Zeile
  assert.deepEqual([clamp(-1, 0, 5), clamp(3, 0, 5), clamp(9, 0, 5), distance({ x: 0, y: 0 }, { x: 3, y: 4 })], [0, 3, 5, 5]);
});

test('Raster: kürzester Weg mit Startfeld, um Hindernisse herum, null ohne Weg', () => {
  const walk = (from, to, walls = []) => path(from, (cell) => cell === to, (cell) => neighbours(cell, 4, 3).filter((n) => !walls.includes(n)));
  assert.deepEqual(walk(0, 0), [0]);
  assert.deepEqual(walk(0, 3), [0, 1, 2, 3]);
  assert.deepEqual(walk(0, 2, [1]), [0, 4, 5, 6, 2]);
  assert.equal(walk(0, 3, [2, 6, 10]), null);
  assert.deepEqual(walk(0, 5), [0, 1, 5], 'bei gleich langen Wegen gilt die Reihenfolge der Nachbarn');
});

test('Mischen: eine Umsetzung für alle Karten- und Brettspiele, die Brettspiele mischen eine Kopie', () => {
  assert.equal(cards.shuffle, shuffle);
  const list = Array.from({ length: 20 }, (_, i) => i), mixed = shuffle([...list], ((rng) => (n) => Math.floor(rng() * n))(seeded(5)));
  for (const mix of [hexShuffle, mapShuffle]) { const copy = [...list]; assert.deepEqual(mix(copy, seeded(5)), mixed); assert.deepEqual(copy, list); }
  assert.notDeepEqual(mixed, list); assert.deepEqual([...mixed].sort((a, b) => a - b), list);
});

test('Kartentext in Meldungen nennt die Zehn aus und zeigt das Farbzeichen', () => {
  assert.deepEqual(['Ts', '9h', 'Kd', 'Ac'].map(cards.cardText), ['10♠', '9♥', 'K♦', 'A♣']);
});

test('Poker: Wer den Blind nicht voll zahlen kann, setzt den Rest und ist All-in', () => {
  const table = new Table({ smallBlind: 50, bigBlind: 100, rng: (n) => n - 1 });
  [500, 30, 60].forEach((stack, i) => { table.sit(i, { id: 'p' + i, stack }); });
  table.startHand();
  const people = Object.entries(table.hand.players), paid = Object.fromEntries(people.map(([seat, p]) => [p.lastAction, { bet: p.bet, allIn: p.allIn, left: table.seats[seat].stack }]));
  assert.deepEqual(paid['Small Blind'], { bet: 30, allIn: true, left: 0 }); assert.deepEqual(paid['Big Blind'], { bet: 60, allIn: true, left: 0 });
  assert.deepEqual(table.events.filter((e) => ['sb', 'bb'].includes(e.type)).map((e) => [e.type, e.amount]), [['sb', 30], ['bb', 60]], 'der Verlauf nennt den gezahlten Betrag');
  assert.equal(table.hand.currentBet, 100, 'mitgehen kostet trotzdem den vollen Big Blind');
});

test('Vier gewinnt: freie Reihe und Herausziehen gelten auch auf dem breiten Brett', () => {
  const board = Array(9 * 6).fill(null); board[5 * 9 + 8] = 'a'; board[4 * 9 + 8] = 'b';
  assert.deepEqual([landing(board, 8, 9), landing(board, 0, 9), landing(Array(42).fill('a'), 0)], [3, 5, -1]);
  const { room, ids: [a, b] } = playing('viergewinnt', { variant: 'pop-out' });
  room.drop(a, 0); room.drop(b, 0); room.drop(a, 0); room.drop(b, 3);
  room.pop(a, 0);
  assert.deepEqual([5, 4, 3].map((row) => room.board[row * 7]), [b, a, null]); assert.equal(room.currentId, b);
  assert.throws(() => room.pop(b, 3 + 1), /untersten Stein/);
});

test('UNO 7–0: Wer nicht dran ist, bekommt genau diese Meldung und nicht die Frage nach dem Tauschpartner', () => {
  const { room, ids } = playing('farbenchaos', { sevenZero: true }, 3), other = ids.find((id) => id !== room.currentId);
  room.hands[other][0] = '7r'; const before = structuredClone(room.hands);
  assert.throws(() => room.play(other, '7r', null), /dran/); assert.deepEqual(room.hands, before);
  room.hands[room.currentId][0] = '7r'; room.discard = ['3r'];
  assert.throws(() => room.play(room.currentId, '7r', null), /Mitspieler zum Tauschen/);
});

// ---------- Erst schreiben, dann abstimmen ----------
const writing = {
  schlagfertig: { write: (room, id) => { for (const task of room.myTasks(id)) room.answer(id, task, 'Text'); }, vote: (room, id) => room.vote(id, 0) },
  werhatdasgesagt: { write: (room, id) => room.answer(id, 'Text'), vote: (room, id) => room.guess(id, room.step().author) },
};
for (const [game, { write, vote }] of Object.entries(writing)) {
  test(`Abstimmungsrunden ${game}: ohne Text keine Abstimmung, Autoren bleiben unerkannt, Zuschauer nur mit Erlaubnis`, () => {
    const { room, ids, watcher } = playing(game, { rounds: 5 }, 4), [author] = ids;
    assert.deepEqual(room.flow, ['write', 'vote', 'reveal']); assert.deepEqual(room.waiting('write'), room.order);
    room.advance();
    assert.deepEqual([room.stage, room.steps.length, room.flow], ['reveal', 0, ['write', 'reveal']]); assert.deepEqual(room.waiting('reveal'), []);
    room.advance();
    assert.deepEqual([room.stage, room.flow, room.results], ['write', ['write', 'vote', 'reveal'], []], 'die nächste Frage beginnt leer');
    write(room, author); assert.equal(room.isReady(author), true); assert.ok(!room.waiting('write').includes(author));
    room.advance(); assert.equal(room.stage, 'vote');
    const step = room.step(), mayNot = room.order.filter((id) => !room.mayVote(id, step));
    assert.ok(mayNot.includes(author)); for (const id of mayNot) { assert.equal(room.isReady(id), false, 'nicht als fertig angezeigt'); assert.throws(() => vote(room, id)); }
    assert.equal(room.isReady(watcher), false); assert.throws(() => vote(room, watcher));
    room.settings.spectators = true; vote(room, watcher); assert.equal(Object.keys(room.votesOf(step)).length, 1);
    room.players.get(watcher).kicked = true; assert.equal(room.mayVote(watcher, step), false);
    const steps = room.steps.length, voters = room.waiting('vote'); assert.ok(voters.length && !voters.some((id) => mayNot.includes(id)));
    vote(room, voters[0]); if (room.step() === step) assert.equal(room.isReady(voters[0]), true);
    for (let n = 0; n < 20 && room.stage === 'vote'; n++) for (const id of room.waiting('vote')) { vote(room, id); break; }
    assert.equal(room.stage, 'reveal'); assert.equal(room.results.length, steps);
  });
}

// ---------- Einspruchsfrist ----------
test('Knallkiste: Nach einer Aktion läuft die Einspruchsfrist, danach wieder die Bedenkzeit; ohne Bedenkzeit läuft nur die Einspruchsfrist', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  for (const turnTime of [40, 0]) {
    const { room } = playing('exploding-deck', { turnTime }, 3), actor = room.currentId, left = () => (room.deadline === null ? null : room.deadline - room.clock.now());
    assert.equal(left(), turnTime ? 40_000 : null);
    room.hands[actor][0] = { id: 'skip-test', kind: 'skip' }; room.playCard(actor, { key: room.key, revision: room.revision, cards: ['skip-test'] }); room.afterChange();
    const reaction = room.pending.deadline - room.clock.now(); assert.ok(reaction > 0); assert.equal(left(), reaction);
    const first = room.turnTimer; room.afterChange(); assert.equal(room.turnTimer, first, 'dieselbe Frist startet nicht neu');
    t.mock.timers.tick(1000); const other = room.order.find((id) => id !== actor); room.hands[other][0] = { id: 'nope-test', kind: 'nope' };
    room.nope(other, { key: room.key, actionId: room.pending.id, card: 'nope-test' }); room.afterChange(); assert.equal(left(), reaction, 'ein Einspruch startet die Frist neu');
    room.nope(actor, { key: room.key, actionId: room.pending.id, card: (room.hands[actor][0] = { id: 'nope-back', kind: 'nope' }).id }); room.afterChange();
    t.mock.timers.tick(reaction);
    assert.equal(room.pending, null); assert.notEqual(room.currentId, actor); assert.equal(left(), turnTime ? 40_000 : null);
  }
});

// ---------- Speicherstand ----------
for (const game of ['staedtehandel', 'gebietskampf']) {
  test(`Speicherstand ${game}: gleiche Felder wie bisher, nur mit laufender oder beendeter Partie`, () => {
    const { room, ids } = playing(game, {}, 3);
    const saved = JSON.parse(JSON.stringify(room.snapshot()));
    assert.deepEqual(Object.keys(saved.extra), ['s', 'order', 'turn', 'phase', 'roundPlayers', 'result', 'moveNo']);
    const again = ownRoom(GAMES[game].restore(saved, () => {}));
    assert.deepEqual([again.phase, again.order, again.moveNo, again.roundPlayers], ['playing', room.order, room.moveNo, ids.length === 3 ? room.roundPlayers : []]);
    assert.deepEqual(JSON.parse(JSON.stringify(again.s)), saved.extra.s); assert.deepEqual(again.gameView(ids[0]), room.gameView(ids[0]));
    for (const extra of [null, {}, { s: null }]) { const fresh = ownRoom(GAMES[game].create('LEER', {}, () => {})); fresh.loadExtra(extra || {}); assert.equal(fresh.phase, 'lobby'); assert.equal(fresh.saveExtra(), null); }
    room.abortRound(ids[0]); assert.equal(room.saveExtra(), null);
  });
}

test('Einzelspieler: jedes Spiel hat ein Bild im gemeinsamen Rahmen, geplant ist keines mehr', () => {
  for (const game of Object.values(SINGLEPLAYER_GAMES)) assert.match(game.art, /^<svg class="game-art"[^>]*viewBox="0 0 240 150"[^>]*><rect x="15" y="8"/, game.id);
  assert.deepEqual(PLANNED.filter((entry) => entry.category === 'einzelspieler'), []);
});

// ---------- Raumklasse ----------
test('Feste Spielerzahl: Die Raumklasse meldet zu wenige beim Start und vergibt keinen Platz zu viel', () => {
  for (const [game, count] of Object.entries({ reversi: 2, viergewinnt: 2, muehle: 2, dame: 2, schiffe: 2, skat: 3, doppelkopf: 4 })) {
    const room = ownRoom(GAMES[game].create('FEST', {}, () => {})); room.game = game;
    const people = Array.from({ length: count + 1 }, (_, i) => { const p = room.addPlayer('Person ' + i, null); p.connected = true; return p.id; });
    for (const id of people.slice(0, count - 1)) room.sit(id);
    assert.throws(() => room.start(people[0]), new RegExp(`mindestens ${count} mitspielen`), game);
    room.sit(people[count - 1]); assert.throws(() => room.sit(people[count]), Error, game + ': Platz zu viel');
    room.start(people[0]); assert.equal(room.phase, 'playing', game);
  }
});

test('Anstupsen: höchstens alle zehn Sekunden je Absender und je Ziel, in Poker, Partyspielen und Wer bin ich gleich', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const setups = {
    schlagfertig(room, ids) { room.start(ids[0]); for (const id of ids.slice(0, 2)) for (const task of room.myTasks(id)) room.answer(id, task, 'fertig'); return { from: ids[0], other: ids[1], to: ids[2] }; },
    'wer-bin-ich'(room, ids) { room.start(ids[0]); return { from: ids[0], other: ids[1], to: ids[2] }; },
    poker(room, ids) { room.start(ids[0]); const to = room.table.seats[room.table.hand.toAct].id, [from, other] = ids.filter((id) => id !== to); return { from, other, to }; },
  };
  for (const [game, begin] of Object.entries(setups)) {
    const sent = [], room = ownRoom(GAMES[game].create('STUPS', { nudge: true, turnTime: 0 }, (kind, data) => { if (kind === 'nudge') sent.push(data); })); room.game = game;
    const ids = Array.from({ length: 3 }, (_, i) => { const p = room.addPlayer('Person ' + i, null); p.connected = true; if (room.table) room.sit(p.id, i); else room.sit(p.id); return p.id; });
    if (room.settings.nudge === false) room.settings.nudge = true;
    const { from, other, to } = begin(room, ids); sent.length = 0;
    const said = room.log.length; room.nudge(from, to);
    assert.deepEqual([sent.length, sent[0]?.to, sent[0]?.from], [1, to, room.name?.(from) ?? room.players.get(from).name], game); assert.ok(sent[0].text.length > 3); assert.match(room.log.slice(said).map((l) => l.text).join(), /stupst .* an/);
    assert.throws(() => room.nudge(from, to), /Nicht so schnell/, game); assert.throws(() => room.nudge(other, to), /gerade erst angestupst/, game);
    t.mock.timers.setTime(Date.now() + 9_999); assert.throws(() => room.nudge(from, to), /Nicht so schnell/, game);
    t.mock.timers.setTime(Date.now() + 1); room.nudge(from, to); assert.equal(sent.length, 2, game);
  }
});

test('Spielerzahl: Jede Variante prüft genau die Grenzen, die Startseite und Host-Menü nennen', () => {
  let checked = 0;
  for (const game of Object.values(GAMES)) for (const variant of [{ id: undefined }, ...(game.variants || [])]) {
    const room = ownRoom(game.create('ZAHL', variant.id ? { variant: variant.id } : {}, () => {})); if (!room.opts) continue;
    assert.deepEqual([room.opts.minPlayers, room.opts.maxPlayers], [variant.minPlayers ?? game.minPlayers, variant.maxPlayers ?? game.maxPlayers], `${game.id} ${variant.id || ''}`); checked++;
  }
  assert.ok(checked > 80, String(checked));
});
