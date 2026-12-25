import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { flipDeck, mercyDeck, allWildDeck } from '../games/farbenchaos/variants.js';
import { seedAll } from './helpers/seeded-random.js';
import { unoTable } from './helpers/uno.js';
/** Runde ohne die Wirkung der ersten Karte: der Host ist am Zug, nichts steht aus. */
function setup(variant, count = 3, settings = {}) {
  const { r, ids } = unoTable({ variant, names: Array.from({ length: count }, (_, i) => `P${i}`), settings });
  r.turn = 0; r.dir = 1; r.side = 0; r.wish = null; r.colorChoice = null; r.challenge = null; return { r, ids };
}
test('UNO exposes Classic options only where the server honours them', () => {
  const house = { handSize: 5, stacking: true, sevenZero: true, drawUntil: true, unoCall: true,
    strictPlus4: true, startAction: true, catchCall: true };
  for (const meta of GAMES.farbenchaos.variants) {
    const editable = ['classic', 'halloween-ghosthunt'].includes(meta.id);
    assert.deepEqual(meta.options.map(({ key }) => key).sort(), editable ? Object.keys(house).sort() : []);
    assert.equal(GAMES.farbenchaos.createFields[0].variants.includes(meta.id), editable);
    const room = GAMES.farbenchaos.create('OPTS', { variant: meta.id }, () => {});
    try {
      const host = room.addPlayer('Host', null);
      room.updateSettings(host.id, house);
      assert.deepEqual(room.settings, editable ? house : {});
    } finally { room.dispose(); }
  }
});

let serial = 1000;
const card = (a, b = '1p') => ({ id: serial++, faces: [a, b] });
function setHand(r, id, ...codes) { r.hands[id] = codes.map((c) => card(c)); }
function play(r, id, index = 0, wish = 'r', target = null) { r.play(id, r.token(r.hands[id][index]), wish, true, target); }

test('UNO-Variantendecks: 112 doppelseitige Flip-, 168 No-Mercy- und 112 All-Wild-Karten', () => {
  const f = flipDeck(); assert.equal(f.length, 112); assert.ok(f.every((c) => c.faces.length === 2));
  for (let side = 0; side < 2; side++) { const faces = f.map((c) => c.faces[side]); assert.equal(faces.filter((c) => /\d/.test(c[0])).length, 72); assert.equal(faces.filter((c) => c[0] === 'L').length, 8); }
  assert.equal(mercyDeck().length, 168); assert.equal(new Set(mercyDeck().map((c) => c.id)).size, 168); assert.equal(allWildDeck().length, 112); assert.ok(allWildDeck().every((c) => c.faces[0][1] === 'w'));
  const counts = Object.fromEntries(['W', 'R', 'S', 'K', 'D', 'F', 'T', 'X'].map((v) => [v, allWildDeck().filter((c) => c.faces[0][0] === v).length]));
  assert.deepEqual(counts, { W: 54, R: 14, S: 14, K: 6, D: 10, F: 6, T: 4, X: 4 });
});

test('Flip dreht alle physischen Stapel; fremde aktive Seiten verlassen den Server nicht', (t) => {
  const { r, ids: [a, b] } = setup('flip');
  r.hands[a] = [card('Lr', '2t'), card('1g', '8v')]; r.hands[b] = [card('9b', '4o')];
  r.discard = [card('2r', '3t'), card('5r', '6v')]; const previousDeck = r.deck.slice(); const oldBottom = r.discard[0]; const last = r.hands[a][0];
  const before = r.gameView(a); assert.deepEqual(before.inactiveHands[b], ['4o']); assert.ok(!JSON.stringify(before).includes(r.token(r.hands[b][0])));
  play(r, a); assert.equal(r.side, 1); assert.equal(r.deck[0], previousDeck.at(-1)); assert.equal(r.deck.at(-1), previousDeck[0]); assert.equal(r.discard.at(-1), oldBottom); assert.equal(r.discard[0], last);
  const after = r.gameView(a); assert.deepEqual(after.inactiveHands[b], ['9b']); assert.ok(!JSON.stringify(after).includes(r.token(r.hands[b][0])));
  assert.equal(r.gameView(null).hand, null);
});

test('Flip Originalpunkte und 500er-Partiewertung bleiben nach Neustart erhalten', (t) => {
  const { r, ids: [a, b, c] } = setup('flip');
  for (const [code, value] of [['9r', 9], ['Ir', 10], ['Lr', 20], ['Ep', 30], ['Ww', 40], ['Bw', 50], ['Cw', 60]]) assert.equal(r.cardPoints(code), value);
  setHand(r, b, 'Cw'); setHand(r, c, 'Ww'); r.matchScores[a] = 410; r.win(a);
  assert.equal(r.matchScores[a], 510); assert.equal(r.matchOver, true);
  const restored = GAMES.farbenchaos.restore(r.snapshot(), () => {});
  t.after(() => restored.dispose());
  assert.equal(restored.matchScores[a], 510);
});

test('Flip Anfechtung zeigt nur dem Betroffenen die Hand und kehrt eine illegale Strafe um', (t) => {
  const { r, ids: [a, b, c] } = setup('flip'); r.discard = [card('3r')]; setHand(r, a, 'Bw', '1r');
  play(r, a, 0, 'g'); assert.equal(r.currentId, b); assert.equal(r.gameView(c).challengeHand, null);
  const count = r.hands[a].length; r.challengeDraw(b, true); assert.equal(r.hands[a].length, count + 2); assert.equal(r.currentId, b); assert.ok(r.gameView(b).challengeHand); assert.equal(r.gameView(c).challengeHand, null);
});

test('No Mercy: Stapeln richtet sich nach der letzten Karte, nicht nach der Gesamtsumme', (t) => {
  const { r, ids: [a, b, c] } = setup('no-mercy'); r.discard = [card('3r')]; setHand(r, a, 'Fr', '1r'); setHand(r, b, 'Uw', '2g'); setHand(r, c, 'Fr', 'Uw', '1b');
  play(r, a); assert.equal(r.pending, 4); play(r, b); assert.equal(r.pending, 10);
  assert.equal(r.canPlay(r.hands[c][0]), false); assert.equal(r.canPlay(r.hands[c][1]), true); play(r, c, 1); assert.equal(r.pending, 16);
});

test('No Mercy: 7 tauscht verpflichtend, 0 gibt Hände in der aktuellen Richtung weiter', (t) => {
  for (const dir of [-1, 1]) {
    const { r, ids: [a, b, c] } = setup('no-mercy');
    r.dir = dir;
    r.discard = [card('3r')]; setHand(r, a, '7r', '1g'); setHand(r, b, '2r', '3b', '4g');
    assert.throws(() => play(r, a)); play(r, a, 0, 'r', b); assert.equal(r.hands[a].length, 3); assert.equal(r.hands[b].length, 1);
    const actor = r.currentId, next = dir === 1 ? c : b;
    setHand(r, actor, '0r', '6g');
    const oldA = r.hands[a], oldNext = r.hands[next];
    play(r, actor);
    assert.equal(r.hands[actor], oldA);
    assert.equal(r.hands[a], oldNext);
    assert.deepEqual(r.hands[next].map(card => card.faces[0]), ['6g']);
    assert.equal(r.phase, 'playing');
  }
});

test('No Mercy: Ein abgelehntes Ziehen lässt die Chance, jemanden ohne „UNO“ zu erwischen', () => {
  const { r, ids: [a, b] } = setup('no-mercy');
  r.discard = [card('3r')]; setHand(r, a, '5g'); setHand(r, b, '7r', '1g'); r.turn = r.order.indexOf(b); r.forgot = a;
  assert.throws(() => r.draw(b), /Du musst eine passende Karte spielen/);
  assert.equal(r.forgot, a);
  r.catchForgot(b);
  assert.equal(r.hands[a].length, 3);
});

test('No Mercy: Geht jemand, gewinnt der letzte Verbliebene, und ein Ausgeschiedener ist nie dran', () => {
  for (const leave of ['stand', 'remove']) {
    const { r, ids: [a, b, c, d] } = setup('no-mercy', 4);
    r.discard = [card('3r')]; setHand(r, a, '7g', '7r', '1g'); setHand(r, b, '2r'); setHand(r, c, '4b', '5b'); setHand(r, d, '6b', '8y');
    r.eliminated[b] = true; r.hands[b] = [];
    r[leave](a); // a war dran, danach käme b
    assert.equal(r.phase, 'playing'); assert.equal(r.currentId, c, 'der Zug geht am Ausgeschiedenen vorbei');
    r[leave](d);
    assert.equal(r.phase, 'over'); assert.deepEqual(r.result.winners, [c]);
  }
});

test('No Mercy: Der letzte Verbliebene gewinnt auch, wenn er noch die Farbe des Farbroulettes wählen müsste', () => {
  for (const cards of [5, 24]) { // mit 24 Karten wäre er beim Ziehen ausgeschieden, und niemand wäre mehr übrig
    const { r, ids: [a, b, c] } = setup('no-mercy');
    r.discard = [card('3r')]; setHand(r, a, 'Qw', '4r', '5r'); setHand(r, b, ...Array(cards).fill('1g')); r.deck = Array.from({ length: 60 }, () => card('9b'));
    r.eliminated[c] = true; r.hands[c] = [];
    r.play(a, r.token(r.hands[a][0])); assert.equal(r.colorChoice.id, b);
    r.stand(a);
    assert.equal(r.phase, 'over'); assert.deepEqual(r.result.winners, [b]); assert.equal(r.view(b).g.colorChoice, null);
  }
});

for (const value of ['7', '0']) test(`No Mercy: letzte ${value} gewinnt sofort ohne Handtausch`, (t) => {
  for (const count of [2, 4]) for (const dir of [-1, 1]) {
    const { r, ids: [a, ...others] } = setup('no-mercy', count);
    r.dir = dir;
    r.discard = [card('3r')];
    const resultEvents = [];
    r.onChange = (kind) => { if (kind === 'result') resultEvents.push(kind); };
    setHand(r, a, value + 'r');
    for (const id of others) setHand(r, id, '2g', '4b');
    const originalHands = others.map((id) => r.hands[id].slice());
    const token = r.token(r.hands[a][0]);
    r.play(a, token, null, true, count === 2 ? null : others.at(-1));
    assert.equal(r.phase, 'over');
    assert.deepEqual(r.result.winners, [a]);
    assert.deepEqual(r.result.points, { [a]: 6 * (count - 1) });
    assert.equal(r.matchScores[a], 6 * (count - 1));
    assert.equal(r.wins[a], 1);
    assert.deepEqual(r.hands[a], []);
    assert.deepEqual(others.map((id) => r.hands[id]), originalHands);
    assert.deepEqual(r.gameView(a).playable, []);
    assert.equal(r.gameView(others[0]).hand.length, 2);
    assert.throws(() => r.play(a, token, null));
    assert.equal(resultEvents.length, 1);
  }
});

test('No Mercy: letzte Aktionskarte beendet die Runde vor dem Aktionsdialog', (t) => {
  for (const value of ['Qw', 'Zw', 'Vw', 'Ar']) {
    const { r, ids: [a, b] } = setup('no-mercy', 2);
    r.discard = [card('3r')];
    setHand(r, a, value);
    setHand(r, b, '5g');
    play(r, a, 0, null);
    assert.deepEqual(r.result.winners, [a]);
    assert.deepEqual(r.result.points, { [a]: 5 });
    assert.equal(r.colorChoice, null);
    assert.equal(r.pending, 0);
    assert.equal(r.dir, 1);
    assert.equal(r.wish, null);
  }
});

test('No Mercy: Bot spielt letzte 7 legal aus und gewinnt', (t) => {
  const { r, ids: [a, b] } = setup('no-mercy', 2);
  r.discard = [card('3r')];
  setHand(r, a, '7r');
  setHand(r, b, '6g');
  BOTS.farbenchaos(r, a, () => .5);
  assert.deepEqual(r.result.winners, [a]);
  assert.deepEqual(r.result.points, { [a]: 6 });
});

test('No Mercy: 25 Karten scheiden sofort aus; Richtung +4 trifft zu zweit den Ausspieler', (t) => {
  const { r, ids: [a, b] } = setup('no-mercy', 2); r.discard = [card('3r')]; setHand(r, a, 'Vw', '1g');
  play(r, a); assert.equal(r.currentId, a); assert.equal(r.pending, 4); assert.equal(r.lastDraw, 4);
  r.hands[a] = Array.from({ length: 24 }, () => card('1r')); r.draw(a); assert.equal(r.eliminated[a], true); assert.deepEqual(r.result.winners, [b]); assert.equal(r.hands[a].length, 0);
});

test('No Mercy Roulette lässt den Betroffenen wählen und zählt auch die passende Karte', (t) => {
  const { r, ids: [a, b] } = setup('no-mercy'); r.discard = [card('3r')]; setHand(r, a, 'Qw', '1g');
  r.deck = [card('7b'), card('Ww'), card('2r')]; const n = r.hands[b].length;
  play(r, a); assert.equal(r.colorChoice.id, b); r.chooseColor(b, 'b'); assert.equal(r.hands[b].length, n + 3); assert.deepEqual(r.revealed, ['2r', 'Ww', '7b']);
});

test('All Wild: jede Karte passt; gezieltes +2 überspringt den Betroffenen nicht', (t) => {
  const { r, ids: [a, b] } = setup('all-wild'); assert.ok(r.buildDeck().every((c) => r.canPlay(c))); setHand(r, a, 'Tw', 'Ww'); const n = r.hands[b].length;
  play(r, a, 0, null, b); assert.equal(r.hands[b].length, n + 2); assert.equal(r.currentId, b);
});

test('All Wild: auch die letzte Tauschkarte muss erst ihre Wirkung auflösen', (t) => {
  const { r, ids: [a, b] } = setup('all-wild'); setHand(r, a, 'Xw'); play(r, a, 0, null, b);
  assert.deepEqual(r.result.winners, [b]); assert.ok(r.hands[a].length > 0);
});

test('Grund-UNO: Hausregel 7–0 nutzt die Hände nach dem Tausch für die Siegerprüfung', (t) => {
  const { r, ids: [a, b] } = setup('classic', 2, { sevenZero: true }); r.discard = ['3r']; r.hands[a] = ['7r']; r.hands[b] = ['1g', '2b'];
  r.play(a, '7r', null, true, b); assert.deepEqual(r.result.winners, [b]);
});

for (const variant of ['flip', 'no-mercy', 'all-wild']) test(`UNO ${variant}: 120 Botpartien, Kartenerhaltung und vollständiges Ende`, (t) => {
  const rng = seedAll(t, 1203);
  for (let n = 0; n < 120; n++) {
    const { r } = setup(variant, n % 2 ? 2 : variant === 'no-mercy' ? 6 : 10);
    let k = 0;
    while (r.phase === 'playing' && ++k < 10000) {
      BOTS.farbenchaos(r, r.currentId, rng);
      const all = [...r.deck, ...r.discard, ...r.aside, ...Object.values(r.hands).flat()];
      assert.equal(all.length, variant === 'no-mercy' ? 168 : 112); assert.equal(new Set(all.map((c) => c.id)).size, all.length);
    }
    assert.equal(r.phase, 'over', `${variant}: Partie ${n} hängt bei ${k}`);
  }
});
