import { Table } from '../poker/engine/table.js';
import { bestHand, compareScores, value } from '../poker/engine/cards.js';

const STREETS = ['third', 'fourth', 'fifth', 'sixth', 'seventh'];

// Exposed hands contain at most four cards. Straights/flushes cannot start action.
export function exposedRank(cards) {
  const counts = new Map();
  for (const c of cards) counts.set(value(c), (counts.get(value(c)) || 0) + 1);
  const groups = [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const kind = groups[0]?.[1] || 0;
  const cat = kind === 4 ? 7 : kind === 3 ? 3 : kind === 2 && groups[1]?.[1] === 2 ? 2 : kind === 2 ? 1 : 0;
  return [cat, ...groups.map((group) => group[0])];
}

/** Platz mit der niedrigsten offenen Startkarte; bei gleichem Wert entscheidet die Farbe (Kreuz, Karo, Herz, Pik). */
export function lowestDoor(players) {
  return Object.keys(players).map(Number).sort((a, b) => {
    const x = players[a].cards[2], y = players[b].cards[2];
    return value(x) - value(y) || 'cdhs'.indexOf(x[1]) - 'cdhs'.indexOf(y[1]);
  })[0];
}

export class StudTable extends Table {
  constructor({ ante = 1, bringIn = 2, smallBet = 10, bigBet = 20, ...options } = {}) {
    super({ ...options, smallBlind: 0, bigBlind: smallBet });
    Object.assign(this, { ante, bringIn, smallBet, bigBet });
  }

  startHand() {
    if (this.hand && !this.hand.done) throw Error('Es läuft schon eine Hand');
    const seats = this.eligibleSeats();
    if (seats.length < 2 || seats.length > 7) throw Error('Stud braucht 2 bis 7 Spieler mit Chips');
    this.button0 = this.button;
    this.button = this.button < 0 ? seats[0] : this.nextFrom(this.button, seats);
    const deck = this.riggedDeck ? [...this.riggedDeck] : this.createDeck();
    this.riggedDeck = null;
    const players = Object.fromEntries(seats.map((seat) => [seat,
      { seat, cards: [], folded: false, allIn: false, bet: 0, total: 0, acted: false, actedAt: -1, lastAction: null }]));
    const h = this.hand = {
      prevButton: this.button0, no: ++this.handNo, deck, board: [], burned: [], street: 'third', button: this.button, sb: -1, bb: -1,
      headsUp: seats.length === 2, seats, players, currentBet: 0, lastRaise: this.smallBet, fullRaises: 0, raises: 0,
      toAct: -1, lastAggressor: -1, done: false, result: null, shown: new Set(), bringInPending: false,
    };
    for (let n = 0; n < 3; n++) for (const i of this.clockwise(seats)) players[i].cards.push(deck.pop());
    this.log({ type: 'hand', no: h.no });
    this.postAntes(this.ante);
    const low = lowestDoor(players);
    this.askBringIn(this.canAct(low) ? low : this.nextActor(low));
    this.afterAction();
    return h;
  }
  /** Dieser Platz muss eröffnen; -1 heißt: niemand mehr, die Wettrunde läuft ohne Bring-in weiter. */
  askBringIn(seat) { Object.assign(this.hand, { bringIn: seat, bringInPending: seat >= 0, toAct: seat }); }

  clockwise(seats) {
    const result = [];
    let at = this.hand.button;
    for (let n = 0; n < seats.length; n++) { at = this.nextFrom(at, seats); result.push(at); }
    return result;
  }
  exposedCards(seat) { return this.hand?.players[seat]?.cards.slice(2, 6) || []; }
  evaluate(hole, board) { return bestHand([...hole, ...board]); }
  completeBoard() {} // Seventh street is private or one explicit common card.
  wagerUnit() { return ['third', 'fourth'].includes(this.hand.street) ? this.smallBet : this.bigBet; }

  legal(seat) {
    const h = this.hand;
    if (!h || h.done || h.toAct !== seat) return null;
    const p = h.players[seat], { stack } = this.seats[seat];
    if (h.bringInPending) {
      return { bringInRequired: true, bringInAmount: Math.min(this.bringIn, stack), canComplete: stack >= this.smallBet, completeTo: this.smallBet,
        canCheck: false, toCall: 0, canRaise: false, limit: true, bet: p.bet, stackTo: p.bet + stack };
    }
    const L = super.legal(seat), unit = this.wagerUnit(), want = h.currentBet < unit ? unit : h.currentBet + unit;
    const maxTo = Math.min(want, L.stackTo), reopened = !p.acted || p.actedAt < h.fullRaises;
    return { ...L, limit: true, minTo: maxTo, maxTo,
      canRaise: maxTo > h.currentBet && h.seats.some((i) => i !== seat && this.canAct(i)) && reopened && h.fullRaises < 4 };
  }

  act(seat, action) {
    const h = this.hand;
    if (h?.bringInPending) return this.payBringIn(seat, action);
    // Completing a partial bring-in opens a full small bet, not bring-in + bet.
    if (h && !h.done && h.currentBet > 0 && h.currentBet < this.wagerUnit() && ['raise', 'allin'].includes(action.type)) h.lastRaise = this.wagerUnit() - h.currentBet;
    try { return super.act(seat, action); }
    finally { if (this.hand && !this.hand.done) this.hand.lastRaise = this.wagerUnit(); }
  }
  /** Eröffnung der Hand: der Pflichteinsatz oder gleich die volle kleine Wette */
  payBringIn(seat, action) {
    const h = this.hand;
    if (h.toAct !== seat || !this.canAct(seat) || !['bringIn', 'complete'].includes(action.type)) throw Error('Zuerst Bring-in oder volle kleine Wette setzen');
    const { canComplete, bringInAmount } = this.legal(seat), full = action.type === 'complete', amount = full ? this.smallBet : bringInAmount;
    if (full && !canComplete) throw Error('Nicht genug Chips für die volle Wette');
    this.put(seat, amount);
    const p = h.players[seat], raises = full ? 1 : 0;
    Object.assign(h, { currentBet: p.bet, raises, fullRaises: raises, lastRaise: this.smallBet, lastAggressor: seat, bringInPending: false });
    Object.assign(p, { acted: true, actedAt: raises, lastAction: full ? 'Complete' : 'Bring-in' });
    this.log({ type: full ? 'complete' : 'bring-in', seat, amount });
    this.advance(seat);
    return h;
  }
  afterAction() {
    if (this.hand?.bringInPending && this.canAct(this.hand.bringIn)) { this.hand.toAct = this.hand.bringIn; return; }
    super.afterAction();
  }
  /** Wer vor der Eröffnung ausscheidet, gibt das Bring-in an den nächsten Platz weiter. */
  forceFold(seat) {
    const h = this.hand;
    if (!h?.bringInPending) return super.forceFold(seat);
    if (!this.inHand(seat)) return;
    Object.assign(h.players[seat], { folded: true, lastAction: 'Fold' });
    if (h.bringIn === seat) this.askBringIn(this.nextActor(seat));
    if (this.live().length === 1) this.finish(); else this.afterAction();
  }

  /** Ab der vierten Karte beginnt die beste offene Hand. */
  firstExposed() {
    const seats = this.clockwise(this.live());
    let best = seats[0];
    for (const i of seats) if (compareScores(exposedRank(this.exposedCards(i)), exposedRank(this.exposedCards(best))) > 0) best = i;
    return this.canAct(best) ? best : this.nextActor(best);
  }
  burnCard() {
    const card = super.burnCard();
    this.hand.burned.push(card);
    return card;
  }
  nextStreet() {
    const h = this.hand;
    if (h.street === 'seventh') return this.finish();
    this.refundUncalled();
    for (const i of h.seats) {
      const p = h.players[i];
      Object.assign(p, { bet: 0, acted: false, actedAt: -1 });
      if (!p.folded && !p.allIn) p.lastAction = null;
    }
    h.street = STREETS[STREETS.indexOf(h.street) + 1];
    Object.assign(h, { currentBet: 0, lastRaise: this.wagerUnit(), fullRaises: 0, raises: 0, lastAggressor: -1, bringInPending: false });
    this.burnCard();
    const live = this.clockwise(this.live());
    if (h.deck.length >= live.length) for (const i of live) h.players[i].cards.push(h.deck.pop());
    else {
      // Reichen die Karten zum Schluss nicht für alle, liegt eine gemeinsame siebte Karte offen
      if (h.street !== 'seventh' || h.deck.length < 1) throw Error('Nicht genug Karten für Stud');
      h.board.push(h.deck.pop());
      h.commonSeventh = true;
    }
    this.log({ type: 'street', street: h.street, board: [...h.board] });
    h.toAct = this.firstExposed();
    this.afterAction();
  }
}
