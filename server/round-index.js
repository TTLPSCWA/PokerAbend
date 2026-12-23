// Abgeleitet aus den gespeicherten Runden: ihre Reihenfolge und der Abzeichenstand jedes Kontos. Beides liegt nur im Arbeitsspeicher.
// Maßgeblich bleiben die Runden der Bestenliste (leaderboard.js). Der Index entsteht aus ihnen beim ersten Gebrauch, wächst mit jeder
// neuen Runde und verliert die älteste, wenn die Ablage voll ist. Nach jeder anderen Änderung wird er verworfen und neu aufgebaut.
import { ACCOUNT_ID } from './account-store.js';

export const ROUND_ID = /^[a-f0-9]{16}$/;
const PROGRAM_ID = /^[a-f0-9-]{36}$/;
const timeOf = (round) => Number(round?.at) || 0; // beschädigte Zeilen ohne Zeitpunkt gelten als älteste
const gameOf = (round) => round.game.split('~')[0];

/** Zählt diese gespeicherte Runde für Abzeichen? Nur gewertete, sichtbare Runden zwischen mindestens zwei Konten und ohne Bots. */
function countsForBadges(key, r) {
  return !!r && key === r.id && ROUND_ID.test(r.id) && !r.hidden && r.ranked === true && Number.isSafeInteger(r.at) && typeof r.game === 'string'
    && Array.isArray(r.players) && r.players.length >= 2 && r.players.every((p) => p && !p.bot && (p.a === null || ACCOUNT_ID.test(p.a)))
    && new Set(r.players.map((p, i) => p.a || `deleted:${i}`)).size >= 2;
}
/** Station eines Abendprogramms, falls die Runde zu einem gehört */
function stationOf({ program: q }) {
  return q?.mode === 'abend' && PROGRAM_ID.test(q.id) && Number.isInteger(q.total) && q.total >= 1 && q.total <= 12
    && Number.isInteger(q.index) && q.index >= 0 && q.index < q.total ? q : null;
}
/** Zähler je Schlüssel, ohne Nullen */
const bump = (counts, key, step) => { const n = (counts.get(key) || 0) + step; if (n) counts.set(key, n); else counts.delete(key); };
/** 1, wenn jede Station gespielt ist und alle Runden dieselbe Länge des Programms nennen */
const complete = ({ totals, stations }) => Number(totals.size === 1 && totals.has(stations.size));

// Abzeichenstand eines Kontos. Eine Runde kommt hinten dazu oder fällt vorne weg. Beides kostet gleich viel, egal wie viele Runden er zählt.
class Progress {
  games = new Map();     // Spiel → { id, played, wins }
  evenings = new Map();  // Abendprogramm → wie oft jede Länge und jede Station vorkommt
  completedEvenings = 0;
  // Siege in Folge: runs hält die Länge jeder Serie, eine Niederlage beginnt die nächste. lengths zählt, wie oft jede Länge vorkommt.
  runs = [0]; first = 0; lengths = new Map([[0, 1]]); longestStreak = 0;

  add(round, { win }) {
    this.count(round, win, 1);
    if (win) this.resize(this.runs.length - 1, 1);
    else { this.runs.push(0); bump(this.lengths, 0, 1); }
  }
  dropOldest(round, { win }) {
    this.count(round, win, -1);
    if (win) { this.resize(this.first, -1); return; }
    this.first++; bump(this.lengths, 0, -1);
    if (this.first > 1000 && this.first * 2 > this.runs.length) { this.runs = this.runs.slice(this.first); this.first = 0; }
  }
  count(round, win, step) {
    const id = gameOf(round), game = this.games.get(id) || { id, played: 0, wins: 0 };
    if (step < 0 && !game.played) throw new Error('Runde fehlt im Abzeichenstand');
    game.played += step; if (win) game.wins += step;
    if (game.played) this.games.set(id, game); else this.games.delete(id);
    const station = stationOf(round); if (!station) return;
    const evening = this.evenings.get(station.id) || { totals: new Map(), stations: new Map() }, before = complete(evening);
    bump(evening.totals, station.total, step); bump(evening.stations, station.index, step);
    this.completedEvenings += complete(evening) - before;
    if (evening.stations.size) this.evenings.set(station.id, evening); else this.evenings.delete(station.id);
  }
  resize(run, step) {
    const old = this.runs[run], now = this.runs[run] = old + step;
    bump(this.lengths, old, -1); bump(this.lengths, now, 1);
    if (now > this.longestStreak || old === this.longestStreak && !this.lengths.has(old)) this.longestStreak = now;
  }
}

/** rounds(): die Ablage, Runden-ID → Runde. ownerOf(Konto): das Konto, dem es nach Zusammenführungen heute gehört. */
export function createRoundIndex({ rounds, ownerOf }) {
  let order = null, dropped = 0; // Runden-IDs nach Zeitpunkt, gleichzeitige wie in der Ablage; die ersten dropped sind schon entfernt
  let progress = null;           // { games, accounts: Konto → Progress } für die zuletzt gefragte Auswahl an Spielen
  const forget = () => { order = progress = null; dropped = 0; };
  // Ein Fehler hier darf kein Ergebnis kosten: Alles entsteht beim nächsten Gebrauch neu aus den Runden.
  const update = (change) => { try { change(); } catch (error) { console.error('Rundenindex verworfen:', error.message); forget(); } };

  function ordered() {
    if (!order) { const all = rounds(); order = [...all.keys()].sort((a, b) => timeOf(all.get(a)) - timeOf(all.get(b))); }
    return order;
  }
  function eachAccount(key, { games, accounts }, change) {
    const round = rounds().get(key), seen = new Set();
    if (!countsForBadges(key, round) || games && !games.has(gameOf(round))) return;
    for (const seat of round.players) {
      const owner = seat.a && ownerOf(seat.a);
      if (!owner || seen.has(owner)) continue; // zusammengeführte Konten am selben Tisch: Der erste Platz zählt
      seen.add(owner);
      if (!accounts.has(owner)) accounts.set(owner, new Progress());
      change(accounts.get(owner), round, seat);
    }
  }
  const add = (key, target) => eachAccount(key, target, (own, round, seat) => own.add(round, seat));
  const sameGames = (a, b) => (a && b ? a.size === b.size && [...a].every((id) => b.has(id)) : a === b);
  function accountsFor(gameIds) {
    const games = gameIds && new Set(gameIds);
    if (!progress || !sameGames(progress.games, games)) {
      const next = { games, accounts: new Map() };
      for (const key of ordered().slice(dropped)) add(key, next);
      progress = next;
    }
    return progress.accounts;
  }

  return {
    /** Nach jeder Änderung an gespeicherten Runden oder an der Zuordnung von Konten, außer add und dropOldest */
    forget,
    size: () => ordered().length - dropped,
    /** Eine Runde wurde gerade abgelegt. */
    add: (key) => update(() => {
      if (!order) return; // sie ist dabei, sobald die Reihenfolge entsteht
      if (order.length > dropped && timeOf(rounds().get(key)) < timeOf(rounds().get(order.at(-1)))) { forget(); return; } // Uhr zurückgestellt
      order.push(key);
      if (progress) add(key, progress);
    }),
    /** Nimmt die älteste Runde heraus und nennt ihre ID. Gelöscht wird sie danach von der Ablage. */
    dropOldest() {
      const key = ordered()[dropped];
      update(() => {
        if (progress) eachAccount(key, progress, (own, round, seat) => own.dropOldest(round, seat));
        dropped++;
        if (dropped > 1000 && dropped * 2 > order.length) { order = order.slice(dropped); dropped = 0; }
      });
      return key;
    },
    /** Werte für die Abzeichen eines Kontos. gameIds: nur Runden dieser Spiele, null: alle */
    badges(accountId, gameIds = null) {
      const own = accountsFor(gameIds).get(ownerOf(accountId));
      return {
        games: own ? [...own.games.values()].map((game) => ({ ...game, months: [] })).sort((a, b) => (a.id < b.id ? -1 : 1)) : [],
        longestStreak: own?.longestStreak ?? 0, completedEvenings: own?.completedEvenings ?? 0,
      };
    },
  };
}
