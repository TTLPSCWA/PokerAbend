// Grundlage für rundenbasierte Spiele (Karten, Würfel, Brett): Mitspieler, Reihenfolge, Runden, Punkte des Abends.
// Ein Spiel erweitert diese Klasse und füllt die Haken: setupRound, onTurnStart, onDropOut, gameView, publicPlayer.
import { BaseRoom } from './base-room.js';
import { assertNewRoundAllowed } from './maintenance.js';
import {savedBotLevel,effectiveBotLevel} from '../games/bot-levels.js';
import { joined, msg, refusal, spoken, word } from '../public/message.js';

export class TurnRoom extends BaseRoom {
  // opts: { minPlayers, maxPlayers, lowWins (wenig Punkte = gut), scoreLabel, winPoints (Punkte für einen Sieg, wenn Punkte = Siege) }
  constructor(code, settings, onChange, opts) {
    super(code, onChange);
    this.variant = settings?.variant || 'classic';
    this.opts = { minPlayers: 2, maxPlayers: 6, lowWins: false, scoreLabel: 'Punkte', ...opts };
    this.settings = this.clampSettings(settings || {}, this.defaultSettings());
    this.seats = [];      // Mitspieler (IDs) in Sitzreihenfolge
    this.order = [];      // wer in der laufenden Runde mitspielt
    this.turn = 0;        // Index in order
    this.dir = 1;         // Spielrichtung
    this.phase = 'lobby'; // lobby | playing | over
    this.roundNo = 0;
    this.scores = {};     // ID → Punkte des Abends
    this.wins = {};       // ID → gewonnene Runden
    this.result = null;   // Ergebnis der letzten Runde
    this.acts = {};       // ID → { text, m?, n }: letzte Aktion je Spieler in dieser Runde (Sprechblase am Platz)
    this.actSeq = 0;
    this.moves = [];      // Züge dieser Runde für „Ansehen“: { n: Name, t: Text, m?: Vorlage, d?: Einzelheiten }. Nur, was alle ohnehin als Sprechblase sehen.
    // Zug-Timer (nur Spiele mit der Einstellung turnTime, Sekunden, 0 = aus): wer zu lange braucht, für den entscheidet onTimeout
    this.turnTimer = null; this.timerKey = null; this.deadline = null;
    this.moveNo = 0;      // zählt Züge – ein neuer Zug startet die Uhr neu, auch wenn derselbe nochmal dran ist
  }

  // ---------- Haken für das Spiel ----------
  defaultSettings() { return {}; }
  // Regel-Optionen des Spiels stehen als static OPTIONS in der Klasse: Zahl (in Grenzen) oder Schalter
  clampSettings(input, base) {
    const s = { ...base };
    for (const o of this.constructor.OPTIONS || []) {
      if (!(o.key in input)) continue;
      if (o.type === 'bool') s[o.key] = !!input[o.key];
      else if (o.type === 'select') { if (o.values.some((v) => v.value === input[o.key])) s[o.key] = input[o.key]; }
      else { const n = Math.floor(Number(input[o.key])); if (Number.isFinite(n) && n >= o.min && n <= o.max) s[o.key] = n; }
    }
    return s;
  }
  validateStart() {}      // Einstellungen und Mitspieler prüfen, bevor sich der Spielstand ändert
  setupRound() {}         // Karten geben, Würfel bereitlegen …
  onTurnStart() {}        // wer jetzt dran ist (z. B. Aussetzen überspringen)
  onDropOut() {}          // jemand verlässt die laufende Runde (Karten zurück …)
  gameView() { return {}; }          // spielspezifische Ansicht – nur, was dieser Spieler sehen darf
  publicPlayer() { return {}; }      // was alle über einen Mitspieler sehen (z. B. Kartenanzahl)

  // ---------- Grundlage ----------
  get round() { return this.roundNo; }
  // Liste der offenen Tische (Startseite): wer sitzt, wie viele Plätze, wie weit das Spiel ist – nichts vom Spielstand
  lobbyInfo() {
    const seated = this.seats.map((id) => this.players.get(id)).filter((p) => p && !p.kicked);
    const watchers = [...this.players.values()].filter((p) => !p.kicked && !this.seats.includes(p.id) && !p.bot).length;
    const { text: status, m } = spoken(this.gamePaused ? 'Spiel pausiert' : this.lobbyStatus());
    return { seats: seated.map((p) => ({ name: p.name, avatar: p.avatar, bot: !!p.bot })), max: this.opts.maxPlayers, watchers, status, m };
  }
  lobbyStatus() { return this.phase === 'playing' ? msg`Runde #${this.roundNo} läuft` : this.phase === 'over' ? msg`Runde #${this.roundNo} vorbei` : 'wartet auf Start'; }
  get busy() { return this.phase === 'playing'; }
  get currentId() { return this.phase === 'playing' ? this.order[this.turn] ?? null : null; }
  get current() { return this.players.get(this.currentId); }
  name(id) { return this.players.get(id)?.name ?? '?'; }
  /** Anfang eines Ergebnissatzes: „Anna gewinnt“, „Anna und Ben gewinnen“ */
  winLine(ids) { const names = joined(ids.map((id) => this.name(id)), ' und '); return ids.length > 1 ? msg`${names} gewinnen` : msg`${names} gewinnt`; }
  // Kurz, was jemand gerade getan hat („zieht 2“, „sagt 52“) – erscheint als Sprechblase an seinem Platz
  act(id, text, detail) {
    this.recordAction(id, text, detail);
    this.moveNo++;
  }

  // Visible action without advancing the turn clock or bot epoch.
  recordAction(id, text, detail) {
    const { text: said, m } = spoken(text), template = m ? { m } : {};
    if (id) this.acts[id] = { text: said, ...template, n: ++this.actSeq };
    this.moves.push({ n: id ? this.name(id) : '', t: said, ...template, ...(detail !== undefined ? { d: detail } : {}) });
    if (this.moves.length > 80) this.moves.shift();
  }

  // ---------- Zug-Timer ----------
  timerActive() { return true; }   // Haken: läuft die Uhr gerade? (z. B. nicht beim Schiffe-Setzen)
  turnMs() { return (Number(this.settings.turnTime) || 0) * 1000; } // Haken: Frist der laufenden Entscheidung, 0 = ohne Uhr
  turnKey() { return this.currentId ? `${this.roundNo}:${this.currentId}:${this.moveNo}` : null; } // Haken: Ein neuer Schlüssel startet die Uhr neu
  // Haken ohne Vorgabe: onTimeout(id) entscheidet für genau diesen Platz – Zeit abgelaufen oder Computerzug gescheitert (server/bots.js). Ohne id: für alle, die noch fehlen
  expireTurn() { this.onTimeout?.(this.currentId); } // Haken: Die Uhr selbst ist abgelaufen (Schach: Bedenkzeit statt Ersatzzug)
  // Nach jedem Ereignis (Plattform ruft afterChange): Uhr starten, neu starten oder stoppen
  afterChange() { if (!this.gamePaused) this.syncTimer(); }
  syncTimer() {
    const ms = this.phase === 'playing' && this.timerActive() ? this.turnMs() : 0, key = ms > 0 ? this.turnKey() : null;
    if (key === this.timerKey) return;
    this.clearTurnTimer();
    if (!key) return;
    this.timerKey = key;
    this.deadline = this.clock.now() + ms;
    this.turnTimer = this.clock.setTimeout(() => {
      this.turnTimer = null;
      if (this.timerKey !== key) return;
      try { this.expireTurn(); } catch { /* nichts zu entscheiden */ }
      this.syncTimer();
      this.onChange('state');
    }, ms);
    this.turnTimer.unref?.();
  }
  // Uhr anhalten und vergessen: am Rundenende und beim Abbruch
  clearTurnTimer() {
    this.clock.clearTimeout(this.turnTimer);
    this.turnTimer = this.deadline = this.timerKey = null;
  }
  // Some stages wait for every participant (passing cards, hiding treasures).
  syncGroupTimer(key) {
    if (this.timerKey === key) return;
    this.clock.clearTimeout(this.turnTimer);
    this.timerKey = key;
    const secs = this.settings.turnTime;
    this.deadline = secs ? this.clock.now() + secs * 1000 : null;
    this.turnTimer = secs ? this.clock.setTimeout(() => {
      if (this.timerKey !== key) return;
      this.onTimeout(null);
      this.afterChange();
      this.onChange('state');
    }, secs * 1000) : null;
    this.turnTimer?.unref?.();
  }

  // Phasenspiele bestimmen ihren Schlüssel und die Frist selbst.
  syncStageTimer(key) {
    if (key === this.stageKey) return;
    this.clearStageTimer();
    this.stageKey = key;
    if (!key) return;
    const secs = this.stageSecs();
    if (!(secs > 0)) return;
    this.deadline = this.clock.now() + secs * 1000;
    this.stageTimer = this.clock.setTimeout(() => {
      this.stageTimer = null;
      if (this.stageKey !== key) return;
      try { this.expire(); } catch { /* nichts zu tun */ }
      this.syncTimer();
      this.onChange('state');
    }, secs * 1000);
    this.stageTimer.unref?.();
  }

  clearStageTimer() {
    this.clock.clearTimeout(this.stageTimer);
    this.stageTimer = this.deadline = this.stageKey = null;
  }


  sit(id) {
    const p = this.players.get(id);
    if (this.seats.includes(id)) throw new Error('Du spielst schon mit');
    if (this.seats.length >= this.opts.maxPlayers) throw refusal(msg`Mehr als ${this.opts.maxPlayers} Mitspieler gehen nicht`);
    this.seats.push(id);
    this.say(this.phase === 'playing' ? msg`${p.name} spielt ab der nächsten Runde mit` : msg`${p.name} spielt mit`);
  }

  stand(id) {
    const p = this.players.get(id);
    if (!this.seats.includes(id)) return;
    this.seats = this.seats.filter((x) => x !== id);
    if (this.phase === 'playing' && this.order.includes(id)) this.dropOut(p, msg`${p.name} steigt aus der Runde aus`);
    else this.say(msg`${p.name} schaut zu`);
  }

  // Aus der laufenden Runde nehmen. Bleibt nur einer übrig, ist die Runde vorbei.
  dropOut(p, message) {
    const i = this.order.indexOf(p.id);
    if (i < 0) return;
    if (message) this.say(message);
    const wasCurrent = i === this.turn;
    this.onDropOut(p);
    if (this.phase !== 'playing') return; // das Spiel hat die Runde schon beendet
    this.order.splice(i, 1);
    if (i < this.turn) this.turn--;
    // Bleibt nur einer übrig, gewinnt er – außer bei Spielen, die man auch allein spielt (minPlayers 1): dann erst, wenn niemand mehr da ist
    if (this.order.length < (this.opts.minPlayers <= 1 ? 1 : 2)) {
      const left = this.order[0];
      this.finishRound(left ? [left] : [], left ? msg`${this.name(left)} bleibt übrig und gewinnt die Runde` : 'Runde abgebrochen', left && this.opts.winPoints ? { [left]: this.opts.winPoints } : {});
      return;
    }
    // Removing the current seat shifts the clockwise neighbour into its index.
    // In reverse play, continue with the preceding seat instead.
    if (wasCurrent && this.dir === -1) this.turn = (this.turn - 1 + this.order.length) % this.order.length;
    if (this.turn >= this.order.length) this.turn = 0;
    if (wasCurrent) this.onTurnStart();
  }

  // Die Plattform entfernt jemanden (Host, Wegbleiben): aus der Runde und von den Plätzen
  leaveGame(p) {
    this.seats = this.seats.filter((x) => x !== p.id);
    if (this.phase === 'playing' && this.order.includes(p.id)) this.dropOut(p, null);
    return false;
  }

  start(id) {
    this.requireHost(id);
    this.requireUnpaused();
    if (this.phase === 'playing') throw new Error('Die Runde läuft schon');
    assertNewRoundAllowed(); // Update angekündigt: neue Runden erst nach dem Neustart
    const ids = this.seats.filter((x) => this.players.has(x));
    if (ids.length < this.opts.minPlayers) throw refusal(msg`Es müssen mindestens ${this.opts.minPlayers} mitspielen`);
    this.validateStart(ids);
    if (ids.length > this.opts.maxPlayers) throw refusal(msg`Diese Variante erlaubt höchstens ${this.opts.maxPlayers} Mitspieler`);
    // Wer anfängt, wechselt jede Runde
    const s = this.roundNo % ids.length;
    this.order = [...ids.slice(s), ...ids.slice(0, s)];
    this.roundNo++;
    this.turn = 0; this.dir = 1;
    this.phase = 'playing';
    this.result = null;
    this.acts = {}; this.moves = [];
    this.say(msg`Runde #${this.roundNo}`, 'hand');
    if (this.variant !== 'classic') this.say(msg`Variante: ${word(this.variantLabel || this.variant)}`);
    this.setupRound();
    this.roundPlayers = [...this.order]; // für die Bestenliste (auch wer unterwegs ausscheidet)
    this.onChange('roundStart', { ids: [...this.order] }); // V2-03: Ranked-Berechtigung wird hier eingefroren
    if (this.phase === 'playing') this.onTurnStart();
  }

  // Weiter zum nächsten (oder übernächsten) Spieler in Spielrichtung
  next(steps = 1) {
    const n = this.order.length;
    this.turn = (((this.turn + this.dir * steps) % n) + n) % n;
    this.onTurnStart();
  }
  // Nächster in Spielrichtung, ohne zu wechseln
  peek(steps = 1) {
    const n = this.order.length;
    return this.order[(((this.turn + this.dir * steps) % n) + n) % n];
  }

  requireTurn(id) {
    this.requireUnpaused();
    if (this.phase !== 'playing') throw new Error('Gerade läuft keine Runde');
    if (this.currentId !== id) throw new Error('Du bist nicht dran');
  }

  // Runde beenden. points: Punkte dieser Runde je Spieler (kommen auf den Abend), winners: Gewinner
  finishRound(winners, text, points = {}) {
    this.phase = 'over';
    this.clearTurnTimer();
    for (const [id, pts] of Object.entries(points)) this.scores[id] = (this.scores[id] || 0) + pts;
    for (const w of winners) this.wins[w] = (this.wins[w] || 0) + 1;
    const players = (this.roundPlayers || this.order).filter((id) => this.players.has(id));
    this.result = { ...spoken(text), winners, points, players };
    this.onChange('result', { entries: players.map((id) => ({ name: this.name(id), win: winners.includes(id), points: points[id] || 0 })), ids: players });
    this.say(text, 'win');
    this.onChange('handDone');
  }

  // Host bricht die laufende Runde ab: ohne Wertung, alles zurück auf den Stand vor der Runde, danach Wartezustand
  abortRound(id) {
    this.requireHost(id);
    if (this.phase !== 'playing') throw new Error('Gerade läuft keine Runde');
    this.onAbort();
    this.clearTurnTimer();
    this.onChange('roundAbort');
    this.phase = 'lobby';
    this.roundNo = Math.max(0, this.roundNo - 1); // die abgebrochene Runde zählt nicht (auch nicht für den Startspieler)
    this.result = null; this.acts = {}; this.moves = [];
    this.moveNo++;
    this.say('Runde vom Host abgebrochen', 'warn');
  }
  onAbort() {} // Haken: Einsätze zurückgeben, Zwischenstände der Runde verwerfen (Punkte werden erst am Rundenende gebucht)

  newGame(id) {
    this.requireHost(id);
    if (this.phase === 'playing') throw new Error('Ein neues Spiel geht nur zwischen zwei Runden');
    const list = this.standingsList().filter((p) => p.score || p.wins).map((p) => msg`${p.name} ${p.score} ${word(this.opts.scoreLabel)}, ${p.wins} gewonnen`);
    this.say(msg`Abendstand vor dem neuen Spiel: ${list.length ? joined(list, ' · ') : msg`noch nichts gespielt`}`, 'summary');
    this.scores = {}; this.wins = {}; this.result = null; this.phase = 'lobby';
    this.resetGame();
    this.say('Neues Spiel – alle starten bei null', 'warn');
  }
  resetGame() {} // Haken: Fortschritt über mehrere Runden zurücksetzen (z. B. Phasen bei Phase 10)

  updateSettings(id, input) {
    this.requireHost(id);
    if (this.phase === 'playing') throw new Error('Einstellungen gehen nur zwischen den Runden');
    this.settings = this.clampSettings(input || {}, this.settings);
    this.say('Einstellungen geändert');
  }

  standingsList() {
    const list = [...this.players.values()].filter((p) => !p.kicked)
      .map((p) => ({ id: p.id, name: p.name, avatar: p.avatar, score: this.scores[p.id] || 0, wins: this.wins[p.id] || 0, connected: p.connected, playing: this.seats.includes(p.id) }));
    const dir = this.opts.lowWins ? 1 : -1;
    return list.sort((a, b) => (a.score - b.score) * dir || b.wins - a.wins);
  }

  view(viewerId) {
    const me = this.players.get(viewerId);
    const people = [...this.players.values()].filter((p) => !p.kicked);
    // Mitspieler in Sitzreihenfolge zuerst, dann Zuschauer
    people.sort((a, b) => (this.seats.indexOf(a.id) + 1 || 99) - (this.seats.indexOf(b.id) + 1 || 99));
    return {
      code: this.code, game: this.game, ...this.pauseView(),
      variant: this.variant, variantName: this.variantLabel || this.variant,
      you: me ? { id: me.id, name: me.name, isHost: me.id === this.hostId, playing: this.seats.includes(me.id), inRound: this.order.includes(me.id) } : null,
      hostId: this.hostId, settings: this.settings, phase: this.phase, roundNo: this.roundNo, turnId: this.currentId, deadline: this.deadline, dir: this.dir, acts: this.phase === 'lobby' ? {} : this.acts, moves: this.phase === 'lobby' ? [] : this.moves.slice(-40),
      minPlayers: this.opts.minPlayers, maxPlayers: this.opts.maxPlayers, scoreLabel: this.opts.scoreLabel, lowWins: this.opts.lowWins,
      players: people.map((p) => ({
        id: p.id, name: p.name, avatar: p.avatar, bot: !!p.bot, ...(p.bot?{botDifficulty:effectiveBotLevel(this,p)}:{}), connected: p.connected, isHost: p.id === this.hostId,
        seated: this.seats.includes(p.id), inRound: this.order.includes(p.id), score: this.scores[p.id] || 0, wins: this.wins[p.id] || 0,
        ...(this.order.includes(p.id) || this.phase !== 'lobby' ? this.publicPlayer(p) : {}),
      })),
      result: this.result,
      log: this.log.slice(-40), logSeq: this.logSeq,
      standings: this.standingsList(),
      g: this.phase === 'lobby' ? null : this.gameView(viewerId),
    };
  }

  // Gespeichert wird nur zwischen den Runden: Spieler, Plätze, Punkte und Einstellungen
  snapshot() {
    return {
      code: this.code, settings: this.settings, hostId: this.hostId, roundNo: this.roundNo, scores: this.scores, wins: this.wins, seats: this.seats,
      ...(this.variant !== 'classic' ? { variant: this.variant } : {}),
      extra: this.saveExtra(),
      players: [...this.players.values()].filter((p) => !p.kicked).map((p) => ({ id: p.id, token: p.token, name: p.name, avatar: p.avatar, bot: !!p.bot, ...(p.bot?{botDifficulty:savedBotLevel(p)}:{}) })),
    };
  }
  saveExtra() { return null; }
  loadExtra() {}
  /** Laufende Partie sichern – für Räume, deren ganzer Spielstand in this.s liegt (Städtehandel, Gebietskampf). */
  saveRound() {
    if (!this.s || this.phase === 'lobby') return null;
    const { s, order, turn, phase, roundPlayers, result, moveNo } = this;
    return { s, order, turn, phase, roundPlayers, result, moveNo };
  }
  /** true, wenn eine gesicherte Partie übernommen wurde. */
  loadRound(x) {
    if (!x?.s) return false;
    this.s = x.s; this.order = x.order || []; this.turn = x.turn || 0; this.phase = x.phase === 'over' ? 'over' : 'playing';
    this.roundPlayers = x.roundPlayers || [...this.order]; this.result = x.result || null; this.moveNo = x.moveNo || 0;
    return true;
  }

  // QC-08: gemeinsame Wiederherstellung aller rundenbasierten Räume. Vorher stand dieselbe Zeile in 67 Raumklassen;
  // `new this` erzeugt die jeweilige Unterklasse, Zustandsdetails liest restoreInto() bzw. loadExtra() der Unterklasse.
  static restore(data, onChange) { return TurnRoom.restoreInto(new this(data.code, data.settings, onChange), data); }

  static restoreInto(r, data) {
    r.hostId = data.hostId;
    r.roundNo = Number(data.roundNo) || 0;
    r.scores = data.scores || {};
    r.wins = data.wins || {};
    for (const d of data.players || []) {
      r.players.set(d.id, { ...r.playerFields(), id: d.id, token: d.token, name: d.name, avatar: d.avatar, bot: d.bot === true, ...(d.bot?{botDifficulty:savedBotLevel(d)}:{}), connected: d.bot === true, socketId: null, offlineSince: Date.now() });
    }
    r.seats = (data.seats || []).filter((id) => r.players.has(id));
    if (data.extra) r.loadExtra(data.extra);
    r.say('Server neu gestartet – der Host startet die nächste Runde');
    return r;
  }
}

// Ereignisse, die jedes rundenbasierte Spiel versteht
export const turnEvents = {
  sit: (room, p) => room.sit(p.id),
  stand: (room, p) => room.stand(p.id),
  start: (room, p) => room.start(p.id),
  newGame: (room, p) => room.newGame(p.id),
  settings: (room, p, s) => room.updateSettings(p.id, s),
};
