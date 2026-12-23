// Skip-Bo – Ablegespiel mit Zahlen 1–12 (interne ID bleibt „stapelrennen“). Hausregeln:
// 162 Karten: 1–12 je zwölfmal, 18 Joker. Jeder hat einen eigenen Stapel (oberste Karte offen), 5 Handkarten und 4 Ablagen.
// In der Mitte liegen 4 Baureihen: jede beginnt mit 1 und geht bis 12, Joker zählen als die nötige Zahl. Volle Reihen kommen weg.
// Zug: Hand auf 5 auffüllen, dann beliebig oft aus Hand, Stapel oder von einer Ablage (nur die oberste Karte) auf die Baureihen legen.
// Ist die Hand leer, gibt es 5 neue. Zum Schluss eine Handkarte auf eine eigene Ablage – dann ist der Nächste dran.
// Wer seinen Stapel zuerst los ist, gewinnt: 25 Punkte plus 5 für jede Karte, die die anderen noch im Stapel haben.
import { TurnRoom } from '../../server/turn-room.js';
import { shuffle } from '../../server/random.js';
import { joined, msg, refusal } from '../../public/message.js';

export const JOKER = 0;
export const HAND = 5;
export const DECK_SIZE = 162;

export class Room extends TurnRoom {
  static OPTIONS = [{ key: 'stockSize', label: 'Karten im eigenen Stapel (offiziell 30, ab 5 Spielern 20)', type: 'number', min: 5, max: 30 }];

  constructor(code, settings, onChange) {
    super(code, settings, onChange, { minPlayers: 2, maxPlayers: 6, lowWins: false, scoreLabel: 'Punkte' });
    this.resetTable();
  }
  resetTable() { this.deck = []; this.used = []; this.build = [[], [], [], []]; this.stock = {}; this.hand = {}; this.handIds = {}; this.piles = {}; }
  // CARD-ACTION-01: Kartenwerte kommen mehrfach vor. Jede Handkarte trägt deshalb eine eindeutige Kennung, und jeder
  // Zustandswechsel erhöht die Revision. Eine Aktion aus dem Browser nennt beides und wird sonst unverändert abgelehnt.
  bump() { this.revision = (this.revision || 0) + 1; }
  cardIds(id) {
    const hand = this.hand[id] || [], ids = (this.handIds ||= {})[id] ||= [];
    while (ids.length < hand.length) ids.push(`k${this.cardSeq = (this.cardSeq || 0) + 1}`);
    ids.length = hand.length;
    return ids;
  }
  expectState(id, d) {
    this.requireTurn(id);
    if (!d || d.rev !== this.revision || d.round !== this.roundNo) throw new Error('Diese Kartenaktion ist nicht mehr aktuell – der Spielstand wurde aktualisiert');
  }
  // Aktion aus dem Browser: Revision, Runde, Kartenkennung bzw. erwarteter Wert und Ziel müssen zum aktuellen Stand passen.
  playChecked(id, from, d) {
    this.expectState(id, d);
    const to = d.to;
    if (!Number.isInteger(to) || !this.build[to]) throw new Error('Diese Baureihe gibt es nicht');
    const value = this.source(id, from);
    if (from.kind === 'hand' && this.cardIds(id)[from.index] !== d.from?.card) throw new Error('Diese Kartenaktion ist nicht mehr aktuell – der Spielstand wurde aktualisiert');
    if (d.from?.value !== value) throw new Error('Diese Kartenaktion ist nicht mehr aktuell – der Spielstand wurde aktualisiert');
    if (d.need !== undefined && d.need !== this.build[to].length + 1) throw new Error('Diese Kartenaktion ist nicht mehr aktuell – der Spielstand wurde aktualisiert');
    return this.play(id, from, to);
  }
  discardChecked(id, d) {
    this.expectState(id, d);
    const i = d.index;
    if (!Number.isInteger(i) || this.hand[id][i] === undefined) throw new Error('Diese Handkarte gibt es nicht');
    if (this.cardIds(id)[i] !== d.card || this.hand[id][i] !== d.value) throw new Error('Diese Kartenaktion ist nicht mehr aktuell – der Spielstand wurde aktualisiert');
    return this.throwAway(id, i, d.pile);
  }
  passChecked(id, d) { this.expectState(id, d); return this.pass(id); }
  defaultSettings() { return { stockSize: 20 }; }

  validateStart(ids) {
    if (this.variant === 'team' && ids.length !== 4) throw new Error('Teamspiel braucht vier Spieler');
    // Neben den persönlichen Stapeln müssen fünf Handkarten für jeden übrig bleiben.
    const max = Math.floor(DECK_SIZE / ids.length) - HAND;
    if (this.settings.stockSize > max) throw refusal(msg`Für ${ids.length} Mitspieler sind höchstens ${max} Karten im eigenen Stapel möglich. Bitte die Stapelgröße im Host-Menü verringern.`);
  }

  setupRound() {
    this.resetTable();
    this.teamSeats = this.order.slice();
    const deck = [];
    for (let n = 1; n <= 12; n++) for (let k = 0; k < 12; k++) deck.push(n);
    for (let k = 0; k < 18; k++) deck.push(JOKER);
    this.deck = shuffle(deck);
    for (const id of this.order) {
      this.stock[id] = this.deck.splice(-this.settings.stockSize);
      this.hand[id] = []; this.handIds[id] = [];
      this.piles[id] = [[], [], [], []];
    }
    this.bump();
  }

  onTurnStart() { if (this.currentId) this.fill(this.currentId); this.bump(); }

  // Hand auf 5 auffüllen; ist der Stapel leer, werden fertige Baureihen neu gemischt
  fill(id) {
    while (this.hand[id].length < HAND) {
      if (!this.deck.length) { this.deck = shuffle(this.used); this.used = []; }
      if (!this.deck.length) break;
      this.cardIds(id);
      this.hand[id].push(this.deck.pop());
      this.cardIds(id);
    }
  }

  // Welche Karte liegt an der Quelle? from: { kind: 'hand', index } | { kind: 'stock' } | { kind: 'pile', index }
  source(id, from) {
    id = this.sourceOwner(id, from);
    if (from?.kind === 'hand') { const c = this.hand[id][from.index]; if (c === undefined) throw new Error('Diese Handkarte gibt es nicht'); return c; }
    if (from?.kind === 'stock') { const s = this.stock[id]; if (!s.length) throw new Error('Dein Stapel ist leer'); return s[s.length - 1]; }
    if (from?.kind === 'pile') { const p = this.piles[id][from.index]; if (!p?.length) throw new Error('Diese Ablage ist leer'); return p[p.length - 1]; }
    throw new Error('Woher soll die Karte kommen?');
  }
  take(id, from) {
    id = this.sourceOwner(id, from);
    if (from.kind === 'hand') { this.cardIds(id).splice(from.index, 1); return this.hand[id].splice(from.index, 1)[0]; }
    if (from.kind === 'stock') return this.stock[id].pop();
    return this.piles[id][from.index].pop();
  }

  play(id, from, to) {
    this.requireTurn(id);
    const b = this.build[Number(to)];
    if (!b) throw new Error('Diese Baureihe gibt es nicht');
    const c = this.source(id, from);
    const need = b.length + 1;
    if (c !== need && c !== JOKER) throw refusal(msg`Auf diese Reihe gehört eine ${need}`);
    this.bump();
    this.take(id, from);
    b.push(c);
    const stock = from.kind === 'stock', name = c === JOKER ? msg`Joker (als ${need})` : c, short = c === JOKER ? '★' : c;
    this.say(stock ? msg`${this.name(id)} legt ${name} vom Stapel` : msg`${this.name(id)} legt ${name}`, 'info', stock ? 'win' : 'action');
    this.act(id, stock ? msg`legt ${short} vom Stapel` : msg`legt ${short}`);
    if (b.length === 12) { this.used.push(...b); this.build[Number(to)] = []; this.say('Eine Reihe ist voll und kommt weg'); }
    if (this.winningTeam(id).every((p) => !this.stock[p].length)) return this.win(id);
    if (!this.hand[id].length) this.fill(id);
  }

  throwAway(id, handIndex, pile) {
    this.requireTurn(id);
    const i = Number(handIndex), p = Number(pile);
    if (this.hand[id][i] === undefined) throw new Error('Diese Handkarte gibt es nicht');
    if (!(Number.isInteger(p) && p >= 0 && p < 4)) throw new Error('Diese Ablage gibt es nicht');
    this.bump();
    this.cardIds(id).splice(i, 1);
    this.piles[id][p].push(this.hand[id].splice(i, 1)[0]);
    this.say(msg`${this.name(id)} legt ab`, 'info', 'action');
    this.act(id, 'legt ab');
    this.next(1);
  }

  // Sind alle Nachziehkarten aufgebraucht, muss auch eine leere Hand den Zug beenden können.
  pass(id) {
    this.requireTurn(id);
    if (this.hand[id].length || this.deck.length || this.used.length) throw new Error('Zum Beenden musst du eine Handkarte ablegen');
    const canContinue = this.order.some((p) => this.hand[p].length ||
      [this.stock[p].at(-1), ...this.piles[p].map((pile) => pile.at(-1))]
        .some((c) => c === JOKER || this.build.some((b) => b.length + 1 === c)));
    this.bump();
    if (!canContinue) return this.finishRound([], 'Keine Karten mehr spielbar – Runde unentschieden');
    this.say(msg`${this.name(id)} gibt weiter – keine Handkarte und kein Nachziehen möglich`, 'info', 'action');
    this.act(id, 'gibt weiter');
    this.next(1);
  }

  win(id) {
    const winners = this.winningTeam(id);
    const rest = this.order.filter((p) => !winners.includes(p)).reduce((a, p) => a + this.stock[p].length, 0);
    const pts = 25 + 5 * rest;
    const names = joined(winners.map((p) => this.name(p)), ' und ');
    this.finishRound(winners, winners.length > 1 ? msg`${names} sind alle Spielstapel los und gewinnen +${pts} Punkte` : msg`${names} ist alle Spielstapel los und gewinnt +${pts} Punkte`, Object.fromEntries(winners.map((p) => [p, pts])));
  }

  partner(id) { return this.variant === 'team' && this.teamSeats?.includes(id) ? this.teamSeats[(this.teamSeats.indexOf(id) + 2) % 4] : null; }
  winningTeam(id) { return this.variant === 'team' ? [id, this.partner(id)] : [id]; }
  sourceOwner(id, from) {
    if (!from?.owner || from.owner === id) return id;
    if (from.owner !== this.partner(id) || from.kind === 'hand') throw new Error('Nur die offenen Stapel deines Partners sind spielbar');
    return from.owner;
  }

  onDropOut(p) {
    if (this.variant === 'team') { const winners = this.order.filter((id) => id !== p.id && id !== this.partner(p.id)); this.finishRound(winners, 'Teamspiel durch Ausscheiden beendet', Object.fromEntries(winners.map((id) => [id, 25]))); }
    for (const list of [this.stock[p.id], this.hand[p.id], ...(this.piles[p.id] || [])]) if (list) this.used.push(...list);
    delete this.stock[p.id]; delete this.hand[p.id]; delete this.handIds?.[p.id]; delete this.piles[p.id];
    this.bump();
  }

  publicPlayer(p) {
    const s = this.stock[p.id];
    return { stock: s?.length ?? 0, stockTop: s?.length ? s[s.length - 1] : null, cards: this.hand[p.id]?.length ?? 0, piles: this.piles[p.id] || null };
  }

  gameView(viewerId) {
    return {
      build: this.build.map((b) => ({ next: b.length + 1, count: b.length, jokers: b.map((c, i) => (c === JOKER ? i : -1)).filter((i) => i >= 0) })),
      hand: this.hand[viewerId] ? [...this.hand[viewerId]] : null,
      handIds: this.hand[viewerId] ? [...this.cardIds(viewerId)] : null,
      revision: this.revision || 0,
      partner: this.partner(viewerId),
      deck: this.deck.length,
      canPass: this.phase === 'playing' && this.currentId === viewerId && !this.hand[viewerId]?.length && !this.deck.length && !this.used.length,
    };
  }

}
export class ShortRoom extends Room {
  static OPTIONS = [{ key: 'stockSize', label: 'Karten im kurzen Spielstapel', type: 'number', min: 5, max: 15 }];
  defaultSettings() { return { stockSize: 10 }; }
}
