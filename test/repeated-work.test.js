// RF-05: Ergebnisse, die sich nicht ändern, werden nur einmal berechnet. Gezählt wird, nicht gestoppt: Laufzeiten stehen in docs/audit/NACHWEISE.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { GAMES } from '../games/index.js';
import * as cards from '../games/poker/engine/cards.js';
import { toward } from '../games/grid.js';
import { makeTask, solutions } from '../games/reaktor-notfall/logic.js';
import { Position } from '../games/schach/rules.js';
import { Room as Gebietskampf } from '../games/gebietskampf/room.js';
import * as solitaire from '../public/singleplayer/solitaire-logic.js';
import { createAdminTools } from '../server/admin-tools.js';
import { cardFixture } from './helpers/gebietskampf-art-fixture.js';
import { backlogKitFor, i18nFor, kitStub } from './helpers/client-helpers.js';
import { ownRoom } from './helpers/rooms.js';
import { seeded } from './helpers/seeded-random.js';

const sign = Math.sign;
const draw = (rng, count) => { const deck = cards.newDeck(); for (let i = 0; i < count; i++) { const at = i + Math.floor(rng() * (deck.length - i)); [deck[i], deck[at]] = [deck[at], deck[i]]; } return deck.slice(0, count); };

test('Poker: Die schnelle Bewertung ordnet Hände genauso wie bestHand, auch bei Gleichstand', () => {
  const rng = seeded(71);
  const same = (a, b, note) => {
    const [x, y] = [a, b].map((hand) => cards.bestHand(hand).score);
    assert.equal(sign(cards.score7(a) - cards.score7(b)), sign(cards.compareScores(x, y)), note);
    assert.equal(cards.category(a), x[0], note); assert.equal(cards.category(b), y[0], note);
  };
  for (let i = 0; i < 3000; i++) { const nine = draw(rng, 9), board = nine.slice(0, 5); same([...board, ...nine.slice(5, 7)], [...board, ...nine.slice(7, 9)], nine.join(' ')); }
  // Seltene Formen: kleine Straße mit Ass, Straight Flush, zwei Drillinge, drei Paare, Vierling mit Beikarte, sechs Karten einer Farbe
  const rare = ['Ah 2c 3d 4s 5h Kd Qc', '2h 3c 4d 5s 6h Kd Qc', 'As 2s 3s 4s 5s Kd Qc', 'As Ks Qs Js Ts 2d 2c', '9h 9d 9c 4s 4h 4d Kc', '9h 9d 9c 4s 4h 2d Kc', 'Kh Kd 8c 8s 3h 3d Ac', 'Kh Kd 8c 8s 3h 3d 4c', '7h 7d 7c 7s Ah 2d 3c', '7h 7d 7c 7s Kh 2d 3c', 'Ah Jh 9h 6h 3h 2h Kc', 'Kh Jh 9h 6h 3h 2h Ac', 'Ah Kd Qc Js 9h 3d 2c'].map((s) => s.split(' '));
  for (const a of rare) for (const b of rare) same(a, b, a.join(' ') + ' gegen ' + b.join(' '));
});

test('Poker: Aussichten vor dem Flop hängen nur von Werten und gleicher Farbe ab und werden je Hand einmal geschätzt', () => {
  const suited = cards.openingOutlook(['As', 'Ks']);
  assert.equal(cards.openingOutlook(['Kh', 'Ah']), suited, 'dieselbe Hand in anderer Farbe und Reihenfolge');
  assert.notEqual(cards.openingOutlook(['As', 'Kh']), suited); assert.notEqual(cards.openingOutlook(['Qs', 'Ks']), suited);
  assert.ok(Math.abs(suited.reduce((a, b) => a + b, 0) - 1) < 1e-9); assert.ok(suited[5] > cards.openingOutlook(['As', 'Kh'])[5], 'gleiche Farbe trifft öfter einen Flush');
  assert.ok(cards.openingOutlook(['8s', '8h']).slice(0, 1)[0] === 0, 'ein Paar auf der Hand bleibt mindestens ein Paar');
  // Der Merkzettel darf nichts über andere Plätze verraten: gleiche eigene Karten, andere fremde Karten, gleiche Anzeige
  const views = [['2c', '7d'], ['Ad', 'Ac']].map((other) => {
    const room = ownRoom(GAMES.poker.create('RF05', { oddsMode: 'own' }, () => {})); room.game = 'poker';
    const [me, rival] = ['Anna', 'Ben'].map((name, seat) => { const p = room.addPlayer(name, null); p.connected = true; room.sit(p.id, seat); return p.id; });
    room.start(me); const hand = room.table.hand.players, seat = (id) => Object.keys(hand).find((s) => room.table.seats[s].id === id);
    hand[seat(me)].cards = ['Js', 'Td']; hand[seat(rival)].cards = other; room.oddsCache = null;
    return room.view(me).odds;
  });
  assert.equal(views[0].length, 10); assert.deepEqual(views[0], views[1]);
});

test('Schach: mögliche Züge einmal je Stellung, jede Abfrage bekommt eigene Objekte', () => {
  const pos = new Position(); let searches = 0; const find = pos.findMoves; pos.findMoves = function () { searches++; return find.call(this); };
  const first = pos.legal(); first[0].to = 'h9'; first.length = 1;
  assert.equal(pos.legal().length, 20); assert.ok(pos.legal().every((m) => m.to !== 'h9')); assert.equal(searches, 1);
  pos.play({ from: 'e2', to: 'e4' }); assert.equal(pos.legal().length, 20); assert.ok(pos.legal().every((m) => 'pn'.includes(m.piece) && m.from[1] >= '7')); assert.equal(searches, 2);
  const copy = pos.clone(); copy.play({ from: 'd7', to: 'd5' }); assert.ok(copy.legal().some((m) => m.san === 'exd5')); assert.ok(pos.legal().some((m) => m.san === 'd5'), 'ein Klon verändert die Züge des Originals nicht');
});

test('Reaktor-Notfall: eine Lösung, und niemand kennt sie allein', () => {
  const rng = seeded(505);
  for (let i = 0; i < 40; i++) {
    const players = 2 + i % 5, task = makeTask(i % 6, players, rng);
    assert.deepEqual(solutions(task.len, task.clues), [task.solution]);
    assert.equal(new Set(task.clues.map((c) => JSON.stringify(c))).size, task.clues.length, 'kein Hinweis doppelt');
    assert.deepEqual(task.hands.flat().sort((a, b) => a - b), task.clues.map((_, n) => n));
    for (const hand of task.hands) assert.ok(solutions(task.len, hand.map((n) => task.clues[n])).length > 1);
  }
});

test('Bots steuern auf ein Ziel zu und bleiben stehen, wenn sie nah genug sind', () => {
  assert.deepEqual([toward(9, 8), toward(8, 8), toward(-8, 8), toward(-9, 8), toward(0, 8)], [1, 0, 0, -1, 0]);
});

test('Solitaire: Die Frage nach dem automatischen Ablegen verändert den Spielstand nicht', () => {
  const s = solitaire.create({ seed: 1 }); Object.assign(s, { stock: [], waste: [], foundations: s.foundations.map(() => []), tableau: s.tableau.map(() => []) });
  s.tableau[0] = [{ c: '2c', up: true }, { c: 'Ac', up: true }];
  const before = JSON.stringify(s), from = solitaire.autoSource(s);
  assert.deepEqual(from, { k: 'tab', col: 0, index: 1 }); assert.equal(JSON.stringify(s), before);
  assert.equal(solitaire.autoStep(s), true); assert.equal(s.tableau[0].length, 1);
});

test('Gebietskampf: Der feste Teil der Karte wird je Spielfeld und Sprache einmal gezeichnet', () => {
  const source = readFileSync(new URL('../public/games/gebietskampf/gebietskampf.js', import.meta.url), 'utf8');
  const I18n = i18nFor('de'), esc = (s) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const client = () => { let def; vm.runInNewContext(source, { I18n, BacklogKit: backlogKitFor({ esc, I18n }), window: { innerWidth: 1440 }, document: { addEventListener() {}, querySelector: () => null }, esc, kitGame: (d) => { def = d; return kitStub(); }, send() {} }); return def; };
  const views = ['full', 'small'].map((map) => { const { snapshot, metadata } = cardFixture(3, map), room = ownRoom(Gebietskampf.restore(snapshot, () => {})); return JSON.parse(JSON.stringify(room.view(metadata.actorId))); });
  const kept = client(), language = Object.getOwnPropertyDescriptor(I18n, 'language');
  const show = (def, S) => { def.onState(S); return def.main(S); };
  // Derselbe Client zeichnet abwechselnd beide Karten in beiden Sprachen und muss jedes Mal dasselbe zeigen wie ein frischer
  try { for (const lang of ['de', 'en', 'de']) { Object.defineProperty(I18n, 'language', { value: lang, configurable: true }); for (const S of [...views, ...views]) assert.equal(show(kept, S), show(client(), S)); } }
  finally { if (language) Object.defineProperty(I18n, 'language', language); else delete I18n.language; }
  // Nach dem ersten Zeichnen liest die Ansicht die Verbindungen der Karte nicht noch einmal
  const S = views[0], { edges } = S.g.map, def = client(); let reads = 0; Object.defineProperty(S.g.map, 'edges', { get() { reads++; return edges; } });
  show(def, S); assert.ok(reads > 0); reads = 0; show(def, S); show(def, S); assert.equal(reads, 0);
});

test('Admin: Die Auswahl aller Treffer rechnet die Liste einmal und nennt dieselben Personen wie das Blättern', () => {
  const people = Array.from({ length: 260 }, (_, i) => ({ id: 'konto' + i, gameId: '#' + String(i).padStart(5, '0'), name: 'Person ' + (i * 37 % 260), lastSeen: i * 1000, createdAt: 260 - i }));
  let tables = 0;
  const tools = createAdminTools({ reviews: {}, leaderboard: { rankedTable: () => { tables++; return people.map((p, i) => ({ owner: p.id, played: i, wins: i % 9 })); } }, accounts: { all: () => people, count: () => people.length, isRegistered: (id) => id.endsWith('7'), get: () => null }, now: () => 300000 });
  for (const sort of ['recent', 'name', 'created', 'wins']) for (const filter of ['all', 'discord', 'guest']) {
    const paged = []; for (let page = 1, pages = 1; page <= pages; page++) { const view = tools.players.list({ sort, filter, page, pageSize: 25 }); pages = view.pages; paged.push(...view.items.map((r) => r.gameId)); }
    tables = 0; const all = tools.players.ids({ sort, filter }); assert.equal(tables, 1); assert.deepEqual(all, { ids: paged, total: paged.length });
  }
  assert.throws(() => tools.players.ids({ filter: 'alle' }), { status: 400 });
});
