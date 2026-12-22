// Karten, Deck und Handauswertung für Texas Hold'em.
// Karten sind Strings wie "As" (Pik-Ass), "Td" (Karo-Zehn): Rang + Farbe.

export { shuffle } from '../../../server/random.js';
export const RANKS = '23456789TJQKA';
export const SUITS = 'shdc'; // spades, hearts, diamonds, clubs
const SIGNS = { s: '♠', h: '♥', d: '♦', c: '♣' };
/** „10♠“ statt „Ts“ für Verlauf und Meldungen. */
export const cardText = (card) => (card[0] === 'T' ? '10' : card[0]) + SIGNS[card[1]];

export function newDeck() {
  const deck = [];
  for (const r of RANKS) for (const s of SUITS) deck.push(r + s);
  return deck;
}

/** Wert einer Karte, 2 bis 14 (Ass). */
export const value = (card) => RANKS.indexOf(card[0]) + 2;

export const HAND_NAMES = [
  'Höchste Karte', 'Paar', 'Zwei Paare', 'Drilling', 'Straße',
  'Flush', 'Full House', 'Vierling', 'Straight Flush', 'Royal Flush',
];

const ONE = { 2: 'Zwei', 3: 'Drei', 4: 'Vier', 5: 'Fünf', 6: 'Sechs', 7: 'Sieben', 8: 'Acht', 9: 'Neun', 10: 'Zehn', 11: 'Bube', 12: 'Dame', 13: 'König', 14: 'Ass' };
const MANY = { 2: 'Zweien', 3: 'Dreien', 4: 'Vieren', 5: 'Fünfen', 6: 'Sechsen', 7: 'Siebenen', 8: 'Achten', 9: 'Neunen', 10: 'Zehnen', 11: 'Buben', 12: 'Damen', 13: 'Könige', 14: 'Asse' };

// Bewertet genau 5 Karten. Ergebnis: [Kategorie, Tiebreaker...] – lexikografisch vergleichbar.
export function eval5(cards) {
  const vals = cards.map(value).sort((a, b) => b - a);
  const flush = cards.every((c) => c[1] === cards[0][1]);
  const distinct = new Set(vals).size === 5;
  let straightHigh = 0;
  if (distinct) {
    if (vals[0] - vals[4] === 4) straightHigh = vals[0];
    else if (vals[0] === 14 && vals[1] === 5) straightHigh = 5; // A-2-3-4-5
  }
  const counts = new Map();
  for (const v of vals) counts.set(v, (counts.get(v) || 0) + 1);
  const groups = [...counts].map(([v, c]) => [c, v]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const gv = groups.map((g) => g[1]);

  if (straightHigh && flush) return [straightHigh === 14 ? 9 : 8, straightHigh];
  if (groups[0][0] === 4) return [7, ...gv];
  if (groups[0][0] === 3 && groups[1][0] === 2) return [6, ...gv];
  if (flush) return [5, ...vals];
  if (straightHigh) return [4, straightHigh];
  if (groups[0][0] === 3) return [3, ...gv];
  if (groups[0][0] === 2 && groups[1][0] === 2) return [2, ...gv];
  if (groups[0][0] === 2) return [1, ...gv];
  return [0, ...vals];
}

export function compareScores(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

export function* combinations(arr, k, start = 0, picked = []) {
  if (picked.length === k) { yield picked.slice(); return; }
  for (let i = start; i <= arr.length - (k - picked.length); i++) {
    picked.push(arr[i]);
    yield* combinations(arr, k, i + 1, picked);
    picked.pop();
  }
}

export function describe(score) {
  const [cat, a, b] = score;
  switch (cat) {
    case 0: return `Höchste Karte ${ONE[a]}`;
    case 1: return `Paar ${MANY[a]}`;
    case 2: return `Zwei Paare, ${MANY[a]} und ${MANY[b]}`;
    case 3: return `Drilling ${MANY[a]}`;
    case 4: return `Straße bis ${ONE[a]}`;
    case 5: return `Flush, ${ONE[a]} hoch`;
    case 6: return `Full House, ${MANY[a]} über ${MANY[b]}`;
    case 7: return `Vierling ${MANY[a]}`;
    case 8: return `Straight Flush bis ${ONE[a]}`;
    default: return 'Royal Flush';
  }
}

// Beste 5-Karten-Hand aus 5–7 Karten. Bei weniger Karten (Pre-Flop) nur Paar/Höchste Karte.
export function bestHand(cards) {
  if (cards.length < 5) {
    const vals = cards.map(value).sort((x, y) => y - x);
    const score = vals.length === 2 && vals[0] === vals[1] ? [1, vals[0]] : [0, ...vals];
    return { score, cards: cards.slice(), name: describe(score), category: score[0] };
  }
  let best = null;
  let bestCards = null;
  for (const combo of combinations(cards, 5)) {
    const s = eval5(combo);
    if (!best || compareScores(s, best) > 0) { best = s; bestCards = combo; }
  }
  return { score: best, cards: bestCards, name: describe(best), category: best[0] };
}

// Omaha: genau zwei der eigenen und genau drei der Gemeinschaftskarten zählen. Ab dem Flop (3 Karten) bewertbar.
export function omahaBest(hole, board) {
  if (board.length < 3) return bestHand(hole);
  let best = null, bestCards = null;
  for (const h of combinations(hole, 2)) {
    for (const b of combinations(board, 3)) {
      const combo = [...h, ...b];
      const s = eval5(combo);
      if (!best || compareScores(s, best) > 0) { best = s; bestCards = combo; }
    }
  }
  return { score: best, cards: bestCards, name: describe(best), category: best[0] };
}

// ---------- Schnelle Bewertung für Wahrscheinlichkeiten und Bots ----------
// Eine Karte als Zahl: Wert (2–14) × 4 + Farbe (0–3). Die Hand liegt als Zähler vor, Karten lassen sich einzeln dazulegen und wieder wegnehmen.
const CODE = new Map(newDeck().map((card) => [card, value(card) << 2 | SUITS.indexOf(card[1])]));
const counts = new Uint8Array(15), suitMask = new Uint16Array(4), suitCount = new Uint8Array(4);
let ranks = 0;
function put(code) {
  const v = code >> 2, s = code & 3;
  counts[v]++; ranks |= 1 << v; suitMask[s] |= 1 << v; suitCount[s]++;
}
function take(code) {
  const v = code >> 2, s = code & 3;
  if (--counts[v] === 0) ranks &= ~(1 << v);
  suitMask[s] &= ~(1 << v); suitCount[s]--;
}
function lay(cards) {
  counts.fill(0); suitMask.fill(0); suitCount.fill(0); ranks = 0;
  for (const card of cards) put(CODE.get(card));
}
function flushMask() {
  for (let s = 0; s < 4; s++) if (suitCount[s] >= 5) return suitMask[s];
  return 0;
}
function straightTop(mask) {
  if ((mask & 0x403c) === 0x403c) mask |= 2; // Ass zählt auch als 1 (A-2-3-4-5)
  for (let v = 14; v >= 5; v--) if (((mask >> (v - 4)) & 31) === 31) return v;
  return 0;
}
function categoryNow() {
  const flush = flushMask();
  if (flush) {
    const top = straightTop(flush);
    if (top) return top === 14 ? 9 : 8;
  }
  let trips = 0, pairs = 0;
  for (let v = 2; v <= 14; v++) {
    const n = counts[v];
    if (n === 4) return 7;
    if (n === 3) trips++;
    else if (n === 2) pairs++;
  }
  if (trips && (pairs || trips > 1)) return 6;
  if (flush) return 5;
  if (straightTop(ranks)) return 4;
  if (trips) return 3;
  return Math.min(pairs, 2);
}
/** Nur die Kategorie einer 5–7-Karten-Hand (0 = Höchste Karte … 9 = Royal Flush). */
export function category(cards) { lay(cards); return categoryNow(); }

// Kategorie, dann bis zu fünf entscheidende Werte, je vier Bit: größer = besser, gleich = Split
const packed = (cat, a = 0, b = 0, c = 0, d = 0, e = 0) => ((((cat * 16 + a) * 16 + b) * 16 + c) * 16 + d) * 16 + e;
/** Höchster Wert unter `below`, der in der Maske steht (0 = keiner). */
function topRank(mask, below = 15) {
  for (let v = below - 1; v >= 2; v--) if (mask >> v & 1) return v;
  return 0;
}
function packTop(cat, mask, first = 0, count = 5) {
  const out = [first, 0, 0, 0, 0];
  for (let i = first ? 1 : 0, v = 15; i < count; i++) { v = topRank(mask, v); if (!v) break; out[i] = v; }
  return packed(cat, ...out);
}
function scoreNow() {
  const flush = flushMask();
  if (flush) {
    const top = straightTop(flush);
    if (top) return packed(top === 14 ? 9 : 8, top);
  }
  let quads = 0, trips = 0, trips2 = 0, pair = 0, pair2 = 0;
  for (let v = 14; v >= 2; v--) {
    const n = counts[v];
    if (n === 4) quads ||= v;
    else if (n === 3) { if (!trips) trips = v; else trips2 ||= v; }
    else if (n === 2) { if (!pair) pair = v; else pair2 ||= v; }
  }
  if (quads) return packed(7, quads, topRank(ranks & ~(1 << quads)));
  if (trips && (trips2 || pair)) return packed(6, trips, Math.max(trips2, pair));
  if (flush) return packTop(5, flush);
  const straight = straightTop(ranks);
  if (straight) return packed(4, straight);
  if (trips) return packTop(3, ranks & ~(1 << trips), trips, 3);
  if (pair2) return packed(2, pair, pair2, topRank(ranks & ~(1 << pair) & ~(1 << pair2)));
  if (pair) return packTop(1, ranks & ~(1 << pair), pair, 4);
  return packTop(0, ranks);
}
/** Wie bestHand, aber als eine Zahl: größer = besser, gleich = Split. */
export function score7(cards) { lay(cards); return scoreNow(); }

/** Alle Möglichkeiten für die fehlenden Karten durchgehen, vor dem Flop eine Stichprobe. visit(codes) sieht jeweils `need` Karten. */
function runouts(known, need, samples, rng, visit) {
  const rest = [...CODE].filter(([card]) => !known.includes(card)).map(([, code]) => code), extra = new Array(need);
  if (need <= 2) {
    let n = 0;
    const deal = (start, k) => { if (k === need) { visit(extra); n++; return; } for (let i = start; i <= rest.length - (need - k); i++) { extra[k] = rest[i]; deal(i + 1, k + 1); } };
    deal(0, 0);
    return n;
  }
  for (let k = 0; k < samples; k++) {
    // Teil-Fisher-Yates: nur die benötigten Karten nach vorne holen
    for (let j = 0; j < need; j++) {
      const r = j + Math.floor(rng() * (rest.length - j)), card = rest[r];
      rest[r] = rest[j]; rest[j] = extra[j] = card;
    }
    visit(extra);
  }
  return samples;
}

// Welche Hand wird es bis zum River? Anteil je Kategorie (0 = Höchste Karte … 9 = Royal Flush).
// Gegner bleiben unbekannt. Flop/Turn: alle restlichen Karten durchrechnen, Pre-Flop: Stichprobe.
export function outlook(hole, board, { samples = 20000, rng = Math.random } = {}) {
  const seen = new Array(HAND_NAMES.length).fill(0), known = [...hole, ...board];
  lay(known);
  const n = runouts(known, 5 - board.length, samples, rng, (extra) => {
    for (const code of extra) put(code);
    seen[categoryNow()]++;
    for (const code of extra) take(code);
  });
  return seen.map((c) => c / n);
}
// Vor dem Flop zählen nur die beiden Werte und ob die Farbe gleich ist: höchstens 169 Fälle, jeder wird einmal geschätzt.
const openings = new Map();
export function openingOutlook(hole) {
  const key = hole.map((card) => card[0]).sort().join('') + (hole[0][1] === hole[1][1] ? 's' : '');
  if (!openings.has(key)) openings.set(key, outlook(hole, []));
  return openings.get(key);
}

// Omaha-Hand als eine Zahl (wie score7): beste Kombination aus 2 eigenen + 3 Gemeinschaftskarten, für Bots
export function omahaScore(hole, board) {
  const own = hole.map((card) => CODE.get(card)), shared = board.map((card) => CODE.get(card));
  let best = -1;
  lay([]);
  for (const pair of combinations(own, 2)) {
    pair.forEach(put);
    for (let a = 0; a < shared.length - 2; a++) for (let b = a + 1; b < shared.length - 1; b++) for (let c = b + 1; c < shared.length; c++) {
      put(shared[a]); put(shared[b]); put(shared[c]);
      const score = scoreNow(); if (score > best) best = score;
      take(shared[a]); take(shared[b]); take(shared[c]);
    }
    pair.forEach(take);
  }
  return best;
}

// Gewinnchancen bekannter Hände gegeneinander (z. B. nach dem Showdown). Split zählt anteilig.
// Ergebnis: Anteil je Hand (Summe 1). Flop/Turn/River: alles durchrechnen, Pre-Flop: Stichprobe.
export function equity(hands, board = [], { samples = 20000, rng = Math.random } = {}) {
  const share = hands.map(() => 0), scores = hands.map(() => 0);
  const n = runouts([...hands.flat(), ...board], 5 - board.length, samples, rng, (extra) => {
    let best = -1, winners = 0;
    hands.forEach((hand, i) => {
      lay(hand); for (const card of board) put(CODE.get(card)); for (const code of extra) put(code);
      const score = scores[i] = scoreNow();
      if (score > best) { best = score; winners = 1; } else if (score === best) winners++;
    });
    scores.forEach((score, i) => { if (score === best) share[i] += 1 / winners; });
  });
  return share.map((s) => s / n);
}
