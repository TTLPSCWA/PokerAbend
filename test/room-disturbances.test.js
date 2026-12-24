// Störungen in jedem Spiel und jeder Variante: Ein Zug kommt doppelt, verspätet oder mit einer falschen Angabe an, Leute stehen auf, gehen,
// verlieren die Verbindung oder kommen dazu, der Host wechselt, hält an, bricht ab oder startet neu, Uhren laufen ab.
// Nach jedem Schritt gilt: Eine Absage hat einen Grund und verändert nichts, jede Ansicht lässt sich verschicken, der Tisch hat einen Host,
// Uhren sammeln sich nicht an, und jemand kann weitermachen. Danach spielen Bots die Runde zu Ende.
// Der Zufall hat einen festen Startwert, die Meldung nennt ihn und die letzten Schritte. Die wöchentliche Langzeitprüfung (docs/langzeit-qa.md)
// lässt mit DISTURB_RUNS mehr Abläufe je Variante laufen und wechselt mit DISTURB_SEED jedes Mal den Startwert.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { addBot, nextBot } from '../server/bots.js';
import { stepBot } from '../server/bot-play.js';
import { fakeClock } from './helpers/clock.js';
import { ownRoom } from './helpers/rooms.js';
import { seedAll } from './helpers/seeded-random.js';
import { flush, hostContinues, isPlaying, playOut } from './helpers/play.js';

const STEPS = 160, MAX_CLOCKS = 25;
const LIMIT = 100_000; // so viele Züge braucht keine Runde. Gebietskampf kommt mit Computern ganz selten auf 17.000
const RUNS = Number(process.env.DISTURB_RUNS) || 1, OFFSET = (Number(process.env.DISTURB_SEED) || 0) * 100_000;
const PROGRAM_ERRORS = new Set(['TypeError', 'RangeError', 'ReferenceError', 'SyntaxError']); // alles andere ist eine Absage mit Begründung
const NONSENSE = [undefined, null, '', '__proto__', 'toString', -1, 0.5, 1e9, NaN, true, [], [null], {}, { length: 3 }, 'x'.repeat(300)];
const TABLE_EVENTS = new Set(['sit', 'stand', 'start', 'newGame']); // brauchen keine Angaben und kommen unten einzeln vor
const REPLACED = new Error('Der falsche Zug wurde angenommen und gilt statt des echten');

/** Merkt sich jeden Namen, der gelesen wird, und verträgt dabei jeden weiteren Zugriff und Aufruf */
const listener = (names) => new Proxy(() => {}, {
  get: (_, key) => { if (typeof key === 'string') names?.add(key); return listener(); },
  apply: () => listener(),
});
/** Was der Browser auslösen kann: Methode des Raums, gelesene Angaben und die Stelle, an der sie in der Methode ankommen */
function browserActions(game) {
  return Object.entries(game.events).map(([event, handle]) => {
    const names = new Set(), calls = [];
    const attempt = (room, data) => { try { handle(room, { id: 'ich' }, data); } catch { /* Absage: bis dahin Gelesenes zählt */ } };
    attempt(listener(), listener(names));
    const fields = [...names], marks = Object.fromEntries(fields.map((field, i) => [field, String(9000 + i)])); // als Text und als Zahl wiederzuerkennen
    attempt(new Proxy({}, { get: (_, method) => (...args) => { calls.push({ method, args }); } }), marks);
    const { method, args = [] } = calls[0] || {};
    const at = fields.map((field) => [field, args.findIndex((arg) => arg !== marks && String(arg) === marks[field])]).filter(([, i]) => i > 0);
    return { event, method, fields, at, whole: args.indexOf(marks) };
  });
}

class Table {
  constructor(id, variant, rng, turnTime) {
    this.game = GAMES[id]; this.rng = rng; this.trail = []; this.moves = []; this.inside = 0; this.newcomers = 0;
    this.actions = browserActions(this.game);
    const room = this.room = ownRoom(this.game.create('STOER', { variant, turnTime }, () => {}));
    room.game = id;
    const { minPlayers = 2, maxPlayers = 8 } = room.opts || this.game, seats = Math.min(Math.max(minPlayers, 2) + 1, maxPlayers);
    room.hostId = this.enter('Anna').id;
    this.sit(room.players.get(room.hostId));
    for (let i = 1; i < seats; i++) if (BOTS[id] && i > 1) addBot(room, room.hostId); else this.sit(this.enter(`Mensch ${i}`));
    this.enter('Zuschauerin');
    for (const name of new Set(this.actions.map((action) => action.method))) if (typeof room[name] === 'function') this.record(name);
  }
  /** Züge mitschreiben, auch wenn der Bot sie im Raum selbst auslöst. Aufrufe innerhalb eines Zugs gehören zu ihm. */
  record(name) {
    const method = this.room[name];
    this.room[name] = (...args) => {
      if (!this.inside) {
        if (this.rng() < 0.4 && this.falsified(name, args)) throw REPLACED;
        this.moves.push([name, structuredClone(args)]);
      }
      return this.within(() => method.apply(this.room, args));
    };
  }
  within(act) { this.inside++; try { return act(); } finally { this.inside--; } }
  enter(name) { const p = this.room.addPlayer(name, null); p.connected = true; return p; }
  sit(p) { const { room } = this; if (room.table) room.sit(p.id, room.table.seats.findIndex((s) => !s)); else room.sit(p.id); }
  pick(list) { return list[Math.floor(this.rng() * list.length)]; }
  get people() { return [...this.room.players.values()].filter((p) => !p.kicked); }
  get humans() { return this.people.filter((p) => !p.bot); }
  /** Was alle am Tisch sehen, so wie es verschickt wird. NaN und Unendlich kämen dabei als null an. */
  get views() {
    return JSON.stringify(this.people.map((p) => this.room.view(p.id)), (key, value) => {
      if (typeof value === 'number') assert.ok(Number.isFinite(value), `${key} = ${value} in der Ansicht`);
      return value;
    });
  }

  /** Wer ist dran? Für Menschen am Tisch antwortet ebenfalls die Bot-Strategie. */
  due() {
    const { people, humans } = this;
    for (const p of people) p.bot = true;
    try { return nextBot(this.room); } finally { for (const p of humans) p.bot = false; }
  }
  move() {
    const { room } = this, who = BOTS[room.game] ? this.due() : null;
    if (who) stepBot(room, who, { rng: this.rng });
    else if (!this.clocks() && BOTS[room.game] && isPlaying(room)) assert.ok(hostContinues(room, room.hostId), 'Niemand kann weitermachen');
  }
  clocks() { return this.room.gamePaused || flush(this.room); } // in der Pause stehen alle Uhren
  again([name, args]) {
    if (!this.room.players.has(args[0])) throw new Error('Du bist an keinem Tisch'); // so antwortet der Server, wenn jemand schon weg ist
    this.within(() => this.room[name](...args));
  }

  /** Eine Aktion mit falschen Angaben. Liefert, ob sie angenommen wurde. Sonst darf sich nichts verändert haben,
   *  auch nicht nach einem Programmfehler: Den beantwortet der Server mit „Ungültige Eingabe“. */
  wrong(event, player, data) {
    const before = this.views;
    try { this.within(() => this.game.events[event](this.room, player, data)); }
    catch (error) { assert.ok(this.views === before, `${event} endet mit „${error.message}“ und hat trotzdem etwas verändert`); return false; }
    this.room.afterChange();
    return true;
  }
  /** Der Zug, der gerade kommt, mit genau einer falschen Angabe */
  falsified(method, args) {
    const action = this.actions.find((a) => a.method === method), player = this.room.players.get(args[0]);
    if (!action || !player) return false;
    const data = { ...(action.whole > 0 ? args[action.whole] : null), ...Object.fromEntries(action.at.map(([field, i]) => [field, args[i]])) };
    const field = this.pick(Object.keys(data));
    if (!field) return false;
    data[field] = this.spoil(data[field]);
    if (!this.wrong(action.event, player, data)) return false;
    this.trail.push(`${action.event} mit falschem ${field}`);
    return true;
  }
  spoil(value) {
    if (Array.isArray(value) && value.length && this.rng() < 0.7) {
      const i = Math.floor(this.rng() * value.length);
      return value.with(i, this.rng() < 0.3 ? value[(i + 1) % value.length] : this.spoil(value[i])); // doppelt oder selbst falsch
    }
    const near = typeof value === 'number' ? [value + 0.5, -value, value + 1000, String(value)] : typeof value === 'string' ? [`${value}x`, [value]] : [];
    return this.pick([...near, ...NONSENSE]);
  }
  /** Jede Aktion des Spiels einmal mit lauter unsinnigen Angaben */
  nonsense() {
    for (const { event, fields } of this.actions) {
      if (!TABLE_EVENTS.has(event)) this.wrong(event, this.pick(this.people), Object.fromEntries(fields.map((field) => [field, this.pick(NONSENSE)])));
    }
  }

  /** Was als Nächstes passiert: meist ein Zug, sonst eine Störung */
  next() {
    const { room } = this, host = room.hostId, x = this.rng();
    if (room.gamePaused && x < 0.5) return ['weiter', () => room.setGamePaused(host, false)];
    if (!isPlaying(room) && x < 0.7) {
      if (x < 0.35) return ['Start', () => room.start(host)];
      if (x < 0.45) return ['kommt dazu', () => this.enter(`Neu ${++this.newcomers}`)];
      if (x < 0.65) return ['setzt sich', () => this.sit(this.pick(this.humans))];
      return ['neues Spiel', () => room.newGame(host)];
    }
    if (x < 0.10 && this.moves.length) return ['noch einmal', () => this.again(this.moves.at(-1))];
    if (x < 0.18 && this.moves.length) return ['verspätet', () => this.again(this.pick(this.moves))];
    if (x < 0.22) return ['unsinnige Angaben', () => this.nonsense()];
    if (x < 0.26) return ['Uhren', () => this.clocks()];
    if (x < 0.275 && this.humans.length > 1) return ['geht', () => room.remove(this.pick(this.people).id)];
    if (x < 0.29) return ['steht auf', () => room.stand(this.pick(this.people).id)];
    if (x < 0.30) return ['kommt dazu', () => this.enter(`Neu ${++this.newcomers}`)];
    if (x < 0.31) return ['setzt sich', () => this.sit(this.pick(this.humans))];
    if (x < 0.36) return ['Verbindung', () => { const p = this.pick(this.humans); p.connected = !p.connected; p.offlineSince = Date.now(); }];
    if (x < 0.38) return ['Hostwechsel', () => room.transferHost()];
    if (x < 0.41) return ['Pause', () => room.setGamePaused(host, !room.gamePaused)];
    if (x < 0.42) return ['Abbruch', () => room.abortRound(host)];
    if (x < 0.43) return ['Start', () => room.start(host)];
    return ['Zug', () => this.move()];
  }
  step() {
    const [name, act] = this.next(), before = this.shown;
    this.trail.push(name);
    try { act(); this.room.afterChange(); }
    catch (error) {
      if (error !== REPLACED) {
        this.trail.push('abgelehnt');
        if (name === 'Zug' || PROGRAM_ERRORS.has(error.name) || error instanceof assert.AssertionError) throw error;
        assert.ok(this.views === before, `„${error.message}“, und trotzdem hat sich etwas verändert`);
      }
    }
    this.check();
  }
  check() {
    const { room } = this;
    this.shown = this.views;
    assert.ok(room.players.has(room.hostId), 'Der Tisch hat keinen Host');
    assert.ok(room.clock.timers.size <= MAX_CLOCKS, `${room.clock.timers.size} Uhren laufen gleichzeitig`);
  }
  /** Alle wieder da, Pause aus, und die Bots spielen für jeden weiter */
  finish() {
    const { room } = this;
    if (room.gamePaused) room.setGamePaused(room.hostId, false);
    for (const p of this.people) { p.connected = true; p.bot = true; }
    room.afterChange();
    return this.within(() => playOut(room, { hostId: room.hostId, rng: this.rng, limit: LIMIT }).outcome);
  }
}

for (const [index, id] of Object.keys(GAMES).entries()) test(`Störungen am Tisch: ${GAMES[id].name}`, (t) => {
  fakeClock(t); // Die Zeit steht. Uhren laufen nur ab, wenn der Test sie auslöst.
  const variants = new Set(['classic', ...(GAMES[id].variants || []).map((v) => v.id)]);
  for (const variant of variants) for (let run = 0; run < RUNS; run++) {
    const seed = 4001 + index * 17 + variant.length + OFFSET + run * 7919;
    const table = new Table(id, variant, seedAll(t, seed), (index + run) % 2 ? 20 : 0);
    try {
      table.room.start(table.room.hostId); table.room.afterChange(); table.check();
      for (let step = 0; step < STEPS; step++) table.step();
      if (BOTS[id]) assert.equal(table.finish(), 'over', 'Die Runde bleibt stehen (waiting) oder nimmt kein Ende (limit)');
      table.check();
    } catch (error) {
      throw new Error(`${id} (${variant}, Startwert ${seed}) nach ${table.trail.slice(-12).join(' → ')}: ${error.message}`, { cause: error });
    }
  }
});
