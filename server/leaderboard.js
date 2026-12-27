// Bestenliste über alle Abende (data/leaderboard.json): pro Person und Spiel gespielte Partien, Siege und Punkte –
// insgesamt und je Monat. Seit V2-01 hängt die Statistik an der internen Konto-ID (schemaVersion 2): gleiche Namen sind zwei Personen,
// eine Namensänderung behält die Statistik. Einträge ohne Konto (alter Bestand, Clients ohne Cookie) bleiben unter dem Namen liegen
// (Groß/Klein egal, Leerzeichen am Rand egal) und lassen sich einmalig einem Konto zuordnen (claimedBy) – das ist umkehrbar.
// Eine Partie ist beim Poker eine Hand (Punkte = gewonnene/verlorene Chips), sonst eine Runde (Punkte der Runde).
import { readFileSync, mkdirSync, existsSync, copyFileSync, statSync } from 'node:fs';
import { writeFileAtomic } from './atomic-file.js';
import { join } from 'node:path';
import { scoreKey } from '../games/variants.js';
import { ACCOUNT_ID } from './account-store.js';
import { ROUND_ID, createRoundIndex } from './round-index.js';
import { createJournal } from './leaderboard-journal.js';

export const LEADERBOARD_SCHEMA = 3;
// V2-03: Ergebnisse je Runde (data.rounds) mit stabiler Runden-ID; Ranked-Wertung nur für eingefrorene, qualifizierte Runden.
export const RANK_PERIODS = ['week', 'month', 'all'];
const WEEK_MS = 7 * 24 * 3600 * 1000;
const MAX_ROUNDS = 50000;
const BACKUP_MS = 10 * 60 * 1000; // so lange liest eine Sicherung höchstens an diesen Dateien

export const nameKey = (name) => String(name ?? '').trim().toLowerCase();
const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const empty = () => ({ played: 0, wins: 0, points: 0 });

// Ohne Journal wird nach jeder Runde die ganze Datei geschrieben. Die Zeile einer Runde entsteht dafür nur einmal: Gespeicherte Runden sind eingefroren,
// und wer eine ändert, legt sie neu an.
const savedRows = new WeakMap();
/** Buffer.from() teilt sich für kurze Texte Blöcke von 8 KB mit allem, was gerade sonst entsteht. Wer eine Zeile behält, behielte jedes Mal den ganzen Block */
function ownBuffer(text) { const row = Buffer.allocUnsafeSlow(Buffer.byteLength(text)); row.write(text); return row; }
function rowOf(id, round) {
  if (!round || typeof round !== 'object') return Buffer.from(`,${JSON.stringify(id)}:${JSON.stringify(round)}`); // beschädigte Datei
  let row = savedRows.get(round);
  if (!row) {
    for (const part of [round, round.program, round.players, ...(Array.isArray(round.players) ? round.players : [])]) Object.freeze(part);
    savedRows.set(round, row = ownBuffer(`,${JSON.stringify(id)}:${JSON.stringify(round)}`));
  }
  return row;
}
/** Dateiinhalt: dieselben Zeichen wie JSON.stringify(data) mit den Runden als Objekt */
function fileContent(data) {
  const parts = [];
  for (const [key, value] of Object.entries(data)) {
    const name = `${parts.length ? ',' : '{'}${JSON.stringify(key)}:`;
    if (key !== 'rounds') { parts.push(Buffer.from(name + JSON.stringify(value))); continue; }
    const first = parts.push(Buffer.from(name + '{'));
    for (const [id, round] of value) parts.push(rowOf(id, round));
    if (value.size) parts[first] = parts[first].subarray(1); // ohne das Komma davor
    parts.push(Buffer.from('}'));
  }
  parts.push(Buffer.from('}'));
  return Buffer.concat(parts);
}
const anonymous = (round, isGone, name) => ({ ...round, players: round.players.map((p) => (isGone(p) ? { ...p, a: null, n: name } : p)) });

// journal: neue Runden an eine zweite Datei anhängen (leaderboard-journal.js), nach je compactAfter Runden die ganze Datei schreiben.
// Alles andere, etwa Löschen, Ausblenden oder Zusammenführen, schreibt immer die ganze Datei.
export function createLeaderboard(dataDir, { now = () => new Date(), maxRounds = MAX_ROUNDS, journal: journaling = false, compactAfter = 1000 } = {}) {
  const file = join(dataDir, 'leaderboard.json');
  let data = { players: {} };
  let unreadable = null, migrated = false;
  try { if (existsSync(file)) data = JSON.parse(readFileSync(file, 'utf8')); }
  catch (e) { unreadable = e.message; }
  if (!data || !data.players || typeof data.players !== 'object' || Array.isArray(data.players)) { unreadable ||= 'unerwartete Struktur'; data = { players: {} }; }
  // Die nächste Speicherung ersetzt die Datei: eine unlesbare Datei vorher sichern, damit kein Verlauf verloren geht.
  if (unreadable) {
    console.error('Bestenliste nicht lesbar:', unreadable);
    try { copyFileSync(file, `${file}.unlesbar-${new Date().toISOString().replace(/[:.]/g, '-')}`); }
    catch (e) { console.error('Sicherung der Bestenliste fehlgeschlagen:', e.message); }
  }
  // V2-03: ältere Dateien (schemaVersion < 3) bekommen den Rundenspeicher; der alte Bestand bleibt unverändert und wird vorher einmalig gesichert.
  // Idempotent: ein zweiter Start findet rounds/alias schon vor und ändert nichts.
  if (!unreadable && existsSync(file) && !(data.schemaVersion >= LEADERBOARD_SCHEMA)) {
    const backup = `${file}.pre-v2-03`;
    try { if (!existsSync(backup)) copyFileSync(file, backup); migrated = true; }
    catch (e) { console.error('Sicherung vor V2-03 fehlgeschlagen:', e.message); }
  }
  data.rounds = new Map(Object.entries(data.rounds && typeof data.rounds === 'object' && !Array.isArray(data.rounds) ? data.rounds : {})); // Runden-ID → Runde
  data.alias = Object.assign(Object.create(null), data.alias && typeof data.alias === 'object' && !Array.isArray(data.alias) ? data.alias : {});
  // Spielernamen dürfen auch „constructor“ oder „__proto__“ heißen – ebenso nach dem Laden.
  data.players = Object.assign(Object.create(null), data.players);
  const rankedOwner = (id) => { for (let hops = 0; hops < 5 && id; hops++) { const next = data.players[id]?.claimedBy || data.alias[id]; if (!next || next === id) break; id = next; } return id; };
  const index = createRoundIndex({ rounds: () => data.rounds, ownerOf: rankedOwner });

  // ---------- Speichern ----------
  const journal = createJournal(dataDir, { unsafe: () => { whole = true; } });
  let whole = migrated;           // die ganze Datei ist zu schreiben
  let fresh = [];                 // sonst nur diese Runden, je { count, round }: Zähler je Person und Ergebnis
  const named = data.journal;
  delete data.journal;
  let active = ROUND_ID.test(named) ? named : null; // Kennung des Journals, das leaderboard.json auf der Festplatte fortsetzt
  let appending = false;          // Hängen wir an dieses Journal an? Nach einem Neustart erst wieder, wenn die ganze Datei geschrieben ist.
  let erased = false;             // Etwas ist endgültig gelöscht: Dann verschwindet auch das vorige Journal sofort.
  let compactAt = compactAfter;
  const replaced = new Map();     // vorige Journale und seit wann es sie nicht mehr braucht
  let written = null;             // woran sich leaderboard.json wiedererkennen lässt
  const fingerprint = () => { const s = statSync(file, { bigint: true, throwIfNoEntry: false }); return s && `${s.ino} ${s.size} ${s.mtimeNs}`; };
  function count({ game, month, people }) {
    for (const { key, name, account, win, points } of people) {
      const p = (data.players[key] ||= account ? { name, games: {}, accountId: key } : { name, games: {} });
      p.name = name; // zuletzt benutzte Schreibweise
      const g = (p.games[game] ||= { ...empty(), months: {} });
      for (const t of [g, (g.months[month] ||= empty())]) { t.played++; if (win) t.wins++; t.points += points; }
    }
  }
  function keep(round) {
    data.rounds.set(round.id, round); index.add(round.id);
    while (index.size() > maxRounds) data.rounds.delete(index.dropOldest());
  }
  /** Eine Runde meldet erst ihre Zähler, dann ihr Ergebnis. Im Journal gehört beides zusammen. */
  function played(news) {
    const last = fresh.at(-1);
    if (!appending) whole = true;
    else if (news.round && last?.count?.game === news.round.game && !last.round) last.round = news.round;
    else fresh.push(news);
  }
  /** Schreibt die ganze Datei. Mit Journal beginnt dabei ein neues, bis dahin gelten die alte Datei und ihr Journal weiter. */
  function writeWhole(next) {
    mkdirSync(dataDir, { recursive: true });
    next.schemaVersion = LEADERBOARD_SCHEMA;
    const id = journaling ? journal.create() : null;
    // Bei einer Journalrotation nur die temporäre Datei spülen. Ein offener Handle am Ziel verhindert unter Windows den nächsten Austausch.
    try { writeFileAtomic(file, fileContent(id ? { ...next, journal: id } : next), { flush: Boolean(id || active) }); }
    catch (error) { if (id) journal.discard(id); throw error; }
    // Vorige bleiben noch zehn Minuten liegen: Eine Sicherung im Betrieb hat vielleicht gerade eine alte leaderboard.json gelesen.
    if (erased) replaced.clear(); else if (active) replaced.set(active, now().getTime());
    for (const [old, since] of replaced) if (now().getTime() - since > BACKUP_MS) replaced.delete(old);
    if (id || erased) journal.remove([id, ...replaced.keys()]);
    active = id; appending = !!id; journal.use(id);
    if (id) written = fingerprint();
    whole = erased = false; fresh = []; compactAt = compactAfter;
  }
  /** Hängt die neuen Runden an. Geht das nicht, hilft die ganze Datei, und mit ihr beginnt ein neues Journal. */
  function append() {
    try {
      if (fingerprint() !== written) throw new Error('leaderboard.json wurde von außen verändert'); // Dann passt das Journal nicht mehr dazu
      journal.append(fresh); fresh = [];
    }
    catch (error) { writeWhole(data); console.error('Journal der Bestenliste ersetzt:', error.message); return; }
    if (journal.entries() < compactAt) return;
    try { writeWhole(data); } // Die Runden stehen schon im Journal: Ein Fehler hier kostet nichts.
    catch (error) { compactAt = journal.entries() + Math.ceil(compactAfter / 10); console.error('Bestenliste noch nicht zusammengefasst:', error.message); }
  }
  /** Der letzte Lauf endete ohne reguläres Beenden: Was nur im Journal steht, kommt jetzt dazu, genau einmal. */
  function recover() {
    const { entries, problem } = journal.read(active);
    let rounds = 0;
    for (const news of entries.flat()) {
      if (news.round && data.rounds.has(news.round.id)) continue; // hat inzwischen eine ältere Version verbucht
      if (news.count) count(news.count);
      if (news.round) keep(news.round);
      rounds++;
    }
    if (problem) { console.error('Journal der Bestenliste nicht lesbar:', problem); journal.setAside(active); }
    whole = true;
    return rounds;
  }
  if (unreadable || !existsSync(file) || named && !active) journal.setAside(); // Zu welchem Stand sie gehören, lässt sich nicht mehr sagen.
  else journal.remove([active]); // Reste eines früheren Laufs
  const recovered = active ? recover() : 0;

  const periodStart = (period) => (period === 'week' ? now().getTime() - WEEK_MS : period === 'month' ? new Date(now().getFullYear(), now().getMonth(), 1).getTime() : 0);
  // Wem gehört ein Eintrag? Einem Konto zugeordnete oder zusammengeführte Einträge zählen zu diesem Konto.
  const ownerOf = (key) => data.players[key]?.claimedBy || key;
  const nameOfOwner = (key) => data.players[ownerOf(key)]?.name ?? data.players[key].name;
  const ownerRows = (period, game) => {
    const rows = new Map();
    for (const [key, p] of Object.entries(data.players)) {
      const g = p.games?.[game];
      const t = g && (period === 'all' ? g : g.months?.[period]);
      if (!t?.played) continue;
      const owner = ownerOf(key), row = rows.get(owner) || { name: nameOfOwner(key), played: 0, wins: 0, points: 0 };
      row.played += t.played; row.wins += t.wins; row.points += t.points; rows.set(owner, row);
    }
    return [...rows.values()];
  };

  const gameMatches = (id, game) => game === 'all' || id === game || id.startsWith(game + '~');
  const monthOfAt = (at) => monthOf(new Date(at));
  function statsRun({ owners = null, game = 'all', month = null } = {}, apply, target = data) {
    const out = { rounds: 0, entries: 0, counters: 0, players: new Set() };
    for (const [id, r] of target.rounds) {
      if (!gameMatches(r.game, game) || (month && monthOfAt(r.at) !== month)) continue;
      const hit = owners ? r.players.filter((p) => p.a && owners.has(rankedOwner(p.a))) : r.players;
      if (!hit.length) continue;
      hit.forEach((p) => p.a && out.players.add(rankedOwner(p.a)));
      if (!owners) { out.rounds++; if (apply) target.rounds.delete(id); continue; }
      out.entries += hit.length;
      if (apply) target.rounds.set(id, anonymous(r, (p) => hit.includes(p), 'Entfernter Eintrag'));
    }
    for (const [key, p] of Object.entries(target.players)) {
      if (owners && !owners.has(ownerOf(key))) continue;
      for (const g of Object.keys(p.games || {})) {
        if (!gameMatches(g, game)) continue;
        const slot = p.games[g], m = month ? slot.months?.[month] : null;
        if (month && !m?.played) continue;
        out.counters++; if (p.accountId) out.players.add(p.accountId);
        if (!apply) continue;
        if (month) { slot.played -= m.played; slot.wins -= m.wins; slot.points -= m.points; delete slot.months[month]; if (slot.played <= 0) delete p.games[g]; }
        else delete p.games[g];
      }
    }
    return { rounds: out.rounds, entries: out.entries, counters: out.counters, players: out.players.size };
  }

  return {
    // Nur Statistik-Kopien: Erfolge benutzen dieselbe Identität und keine zweite Ergebnisdatei.
    // ref: ein Name (alle gleichnamigen Personen zusammen) oder { accountId, name } (genau dieses Konto)
    profile(ref, { includeAccount = () => true } = {}) {
      const byAccount = ref && typeof ref === 'object' && ACCOUNT_ID.test(ref.accountId) ? ref.accountId : null;
      const name = ref && typeof ref === 'object' ? ref.name : ref;
      const wanted = nameKey(name), games = new Map();
      let shown = null;
      for (const [key, p] of Object.entries(data.players)) {
        const owner = ownerOf(key);
        if (!byAccount && ACCOUNT_ID.test(owner) && !includeAccount(owner)) continue;
        if (byAccount ? owner !== byAccount : nameKey(nameOfOwner(key)) !== wanted) continue;
        shown ||= nameOfOwner(key);
        for (const [gameKey, g] of Object.entries(p.games || {})) {
          const id = gameKey.split('~')[0], row = games.get(id) || { id, played: 0, wins: 0, months: [] };
          row.played += g.played; row.wins += g.wins; row.months = [...new Set([...row.months, ...Object.entries(g.months || {}).filter(([, s]) => s.played > 0).map(([m]) => m)])]; games.set(id, row);
        }
      }
      const given = String(name || '').trim();
      return { name: byAccount ? given || data.players[byAccount]?.name || shown || '' : shown || given, games: [...games.values()] };
    },
    names(query = '', { includeAccount = () => true } = {}) {
      const q = nameKey(query);
      return [...new Set(Object.keys(data.players).filter(key => !ACCOUNT_ID.test(ownerOf(key)) || includeAccount(ownerOf(key))).map(nameOfOwner))].filter((name) => nameKey(name).includes(q)).sort((a, b) => a.localeCompare(b, 'de'));
    },
    // Alter Bestand ohne Konto, den noch niemand übernommen hat
    legacyNames() {
      return Object.entries(data.players).filter(([, p]) => !p.accountId && !p.claimedBy).map(([, p]) => {
        let played = 0, wins = 0;
        for (const g of Object.values(p.games || {})) { played += g.played || 0; wins += g.wins || 0; }
        return { name: p.name, played, wins };
      }).filter((row) => row.played > 0).sort((a, b) => b.played - a.played || a.name.localeCompare(b.name, 'de'));
    },
    // Wer zuerst übernimmt, bekommt den alten Namen; der Eintrag selbst bleibt unverändert liegen.
    claim(name, accountId, accountName = '') {
      const key = nameKey(name), p = data.players[key];
      if (!ACCOUNT_ID.test(accountId) || !p || p.accountId) return { ok: false, error: 'Diesen alten Namen gibt es nicht' };
      if (p.claimedBy) return { ok: false, error: 'Dieser alte Name wurde schon übernommen' };
      p.claimedBy = accountId; p.claimedAt = now().getTime(); p.claimKind = 'legacy';
      data.players[accountId] ||= { name: String(accountName || p.name).trim(), games: {}, accountId };
      whole = true; index.forget();
      return { ok: true, name: p.name };
    },
    claims() {
      return Object.entries(data.players).filter(([, p]) => p.claimKind === 'legacy' && p.claimedBy)
        .map(([key, p]) => ({ key, name: p.name, claimedBy: p.claimedBy, claimedAt: p.claimedAt, by: data.players[p.claimedBy]?.name || '' }));
    },
    // Verwaltung: falsche Zuordnung rückgängig machen (der Eintrag war nie verändert)
    unclaim(key) {
      const p = data.players[key];
      if (!p || p.claimKind !== 'legacy' || !p.claimedBy) return null;
      const info = { name: p.name, claimedBy: p.claimedBy };
      delete p.claimedBy; delete p.claimedAt; delete p.claimKind; whole = true; index.forget();
      return info;
    },
    // Zweites Gerät: alles, was dem alten Konto gehörte, gehört danach dem Ziel
    merge(from, to, toName = '') {
      if (!ACCOUNT_ID.test(from) || !ACCOUNT_ID.test(to) || from === to) return false;
      for (const p of Object.values(data.players)) if (p.claimedBy === from) p.claimedBy = to;
      const own = data.players[from];
      if (own) { own.claimedBy = to; own.claimKind = 'merge'; own.claimedAt = now().getTime(); }
      data.players[to] ||= { name: String(toName || own?.name || '').trim(), games: {}, accountId: to };
      data.alias[from] = to;
      whole = true; index.forget();
      return true;
    },
    // entries: [{ name, win, points }] – alle, die die Partie mitgespielt haben. Computer-Mitspieler sind nie Personen.
    record(game, entries, variant = 'classic') {
      const people = (entries || []).filter((e) => !e?.bot && nameKey(e?.name)).map((e) => {
        const account = ACCOUNT_ID.test(e.accountId);
        return { key: account ? e.accountId : nameKey(e.name), name: String(e.name).trim(), account, win: !!e.win, points: Number(e.points) || 0 };
      });
      const news = { count: { game: scoreKey(game, variant), month: monthOf(now()), people } };
      count(news.count); played(news);
    },

    // V2-03: eine Runde mit Platzierungen. players: [{ accountId, name, bot, win, points }]. Doppelte Runden-IDs zählen nie zweimal.
    // ranked/reason kommen vom Server (beim Rundenstart eingefroren), nie vom Client. lowWins: wenige Punkte sind besser.
    recordRound({ id, game, variant = 'classic', ranked = false, reason = '', players = [], lowWins = false, program = null }) {
      if (!ROUND_ID.test(String(id)) || data.rounds.has(id) || !players.length) return false;
      const list = players.map((p) => ({ a: ACCOUNT_ID.test(p.accountId) && !p.bot ? p.accountId : null, n: String(p.name ?? '').trim().slice(0, 40), bot: !!p.bot, win: !!p.win, pts: Number(p.points) || 0 }));
      const order = [...list].sort((x, y) => (y.win - x.win) || (lowWins ? x.pts - y.pts : y.pts - x.pts));
      order.forEach((p, i) => { p.place = i > 0 && order[i - 1].win === p.win && order[i - 1].pts === p.pts ? order[i - 1].place : i + 1; });
      const humansOnly = list.every((p) => !p.bot), qualified = !!ranked && humansOnly && list.every(p=>p.a) && new Set(list.map(p=>rankedOwner(p.a))).size >= 2;
      const round = { id, game: scoreKey(game, variant), variant, at: now().getTime(), ranked: qualified, reason: qualified ? '' : String(reason || (humansOnly ? 'zu-wenige' : 'bots')), players: list };
      // Only server-created station identity, never room codes, names or client claims.
      if (program && /^[a-f0-9-]{36}$/.test(program.id) && program.mode === 'abend' && Number.isInteger(program.total) && program.total >= 1 && program.total <= 12 && Number.isInteger(program.index) && program.index >= 0 && program.index < program.total) {
        round.program = { id: program.id, mode: 'abend', index: program.index, total: program.total };
      }
      keep(round); played({ round });
      return true;
    },
    roundCount: () => data.rounds.size,
    // V2-17: Verwaltung. Eine ausgeblendete Runde bleibt gespeichert (umkehrbar), zählt aber in keiner Wertung, keinem Profil und keinem Erfolg.
    setRoundHidden(id, hidden) {
      const r = ROUND_ID.test(String(id)) ? data.rounds.get(id) : null;
      if (!r) return null;
      const { hidden: was, ...shown } = r;
      if (!!was !== !!hidden) { data.rounds.set(id, hidden ? { ...shown, hidden: true } : shown); whole = true; index.forget(); }
      return { id: r.id, game: r.game, hidden: !!hidden };
    },
    adminRounds({ limit = 50, game = 'all', hiddenOnly = false } = {}) {
      return [...data.rounds.values()].filter((r) => (game === 'all' || r.game === game) && (!hiddenOnly || r.hidden)).sort((a, b) => b.at - a.at).slice(0, Math.max(1, Math.min(200, Number(limit) | 0 || 50)))
        .map((r) => ({ id: r.id, game: r.game, at: r.at, ranked: !!r.ranked, reason: r.reason || '', hidden: !!r.hidden, players: r.players.map((p) => ({ account: p.a ? rankedOwner(p.a) : null, name: p.n, bot: !!p.bot, win: !!p.win, place: p.place, points: p.pts })) }));
    },
    round: (id) => data.rounds.get(id) || null,
    achievementAccounts() {
      return [...new Set([...Object.keys(data.players).map(rankedOwner), ...[...data.rounds.values()].filter(r => !r?.hidden).flatMap(r => Array.isArray(r?.players) ? r.players.map(p => p?.a && rankedOwner(p.a)) : [])].filter(id => ACCOUNT_ID.test(id || '')))];
    },
    /** Gewertete Runden eines Kontos für die Abzeichen: Partien und Siege je Spiel, längste Siegesserie, vollständige Abende */
    achievementProfile: (accountId, gameIds = null) => index.badges(accountId, gameIds),
    // Nur qualifizierte Ergebnisse. game 'all' = alle Spiele zusammen (dann ohne Punkte, weil Spiele nicht vergleichbar sind).
    // V2-04: Auswertung für ein einzelnes Konto aus der Rundenablage (zusammengeführte Konten zählen mit)
    // V2-05: personenbezogene Einträge eines Kontos entfernen. Ergebnisse anderer bleiben: das Konto wird in den Runden anonymisiert.
    forgetAccounts(ids) {
      const gone = new Set(ids.filter((id) => ACCOUNT_ID.test(id))); if (!gone.size) return { removedPlayers: 0, anonymized: 0 };
      let removedPlayers = 0, anonymized = 0;
      const owned = (key) => gone.has(key) || gone.has(data.players[key]?.claimedBy) || gone.has(data.players[key]?.accountId);
      const isGone = (p) => !!p.a && (gone.has(p.a) || gone.has(rankedOwner(p.a)));
      for (const [id, r] of data.rounds) {
        const hits = r.players.filter(isGone).length;
        if (hits) { data.rounds.set(id, anonymous(r, isGone, 'Gelöschtes Konto')); anonymized += hits; }
      }
      for (const key of Object.keys(data.players)) if (owned(key)) { delete data.players[key]; removedPlayers++; }
      for (const key of Object.keys(data.alias)) if (gone.has(key) || gone.has(data.alias[key])) delete data.alias[key];
      if (removedPlayers || anonymized) { whole = erased = true; index.forget(); }
      return { removedPlayers, anonymized };
    },
    // ADMIN-GAMES-02: Statistik-Bereinigung. filter: { owners: Set<Konto-ID>|null (null = alle), game: 'all'|Spiel-ID (mit Varianten), month: null|'JJJJ-MM' }.
    // Betrifft Runden (Rangliste, Profile, Erfolgsstatistik) und die Zähler je Person; Konten, Erfolgsfreischaltungen und Namen bleiben.
    // Bei einer Teilmenge von Personen bleiben die Runden anderer unverändert (der Eintrag wird anonymisiert), sonst entfällt die ganze Runde.
    statsPreview(filter) { return statsRun(filter, false); },
    // Atomar: Rechnung auf einer Kopie, Datei schreiben, erst danach den Speicher umstellen. Schlägt das Schreiben fehl, bleibt alles unverändert.
    statsDelete(filter) {
      const draft = { ...data, rounds: new Map(data.rounds), players: Object.assign(Object.create(null), structuredClone(data.players)) };
      const r = statsRun(filter, true, draft);
      if (!(r.rounds || r.entries || r.counters)) return r;
      const before = erased;
      erased = true;
      try { writeWhole(draft); } catch (error) { erased = before; throw error; }
      data.rounds = draft.rounds; data.players = draft.players; index.forget();
      return r;
    },
    accountSummary(accountId) {
      const out = { played: 0, wins: 0 };
      for (const r of data.rounds.values()) { if (!r.ranked || r.hidden) continue; for (const p of r.players) if (p.a && !p.bot && rankedOwner(p.a) === accountId) { out.played++; out.wins += p.win ? 1 : 0; } }
      return out;
    },
    accountRounds(accountId, limit = 10) {
      const rows = [];
      for (const r of data.rounds.values()) { if (r.hidden) continue; const p = r.players.find((x) => x.a && !x.bot && rankedOwner(x.a) === accountId); if (p) rows.push({ game: r.game, at: r.at, ranked: !!r.ranked, win: !!p.win, place: p.place, points: p.pts, players: r.players.length }); }
      return rows.sort((a, b) => b.at - a.at).slice(0, limit);
    },
    rankedTable(game = 'all', period = 'all', lowWins = false, { withOwner = false } = {}) {
      const rows = new Map(), since = periodStart(period);
      for (const r of data.rounds.values()) {
        if (!r.ranked || r.hidden || !(r.at >= since) || (game !== 'all' && r.game !== game)) continue;
        for (const p of r.players) {
          if (!p.a || p.bot) continue;
          const owner = rankedOwner(p.a), row = rows.get(owner) || { name: '', played: 0, wins: 0, points: 0, placeSum: 0, at: 0 };
          if (r.at >= row.at) { row.at = r.at; row.name = data.players[owner]?.name || p.n; }
          row.played++; row.wins += p.win ? 1 : 0; row.points += p.pts; row.placeSum += p.place; rows.set(owner, row);
        }
      }
      return [...rows.entries()].map(([owner, { placeSum, at, ...row }]) => ({ ...(withOwner ? { owner } : {}), ...row, avgPlace: Math.round((placeSum / row.played) * 10) / 10, points: game === 'all' ? null : row.points }))
        .sort((a, b) => b.wins - a.wins || b.wins / b.played - a.wins / a.played || a.avgPlace - b.avgPlace || (game === 'all' ? 0 : lowWins ? a.points / a.played - b.points / b.played : b.points - a.points) || a.name.localeCompare(b.name, 'de'));
    },
    // Wie viele Runden im Zeitraum nicht gewertet wurden und warum (für die ehrliche Anzeige)
    rankedSummary(game = 'all', period = 'all') {
      const out = { ranked: 0, notRanked: 0, reasons: {} }, since = periodStart(period);
      for (const r of data.rounds.values()) {
        if (r.hidden || !(r.at >= since) || (game !== 'all' && r.game !== game)) continue;
        if (r.ranked) out.ranked++; else { const k = r.reason || 'unbekannt'; out.notRanked++; out.reasons[k] = (out.reasons[k] || 0) + 1; }
      }
      return out;
    },

    // Zeilen für ein Spiel – insgesamt (period 'all') oder für einen Monat ('2026-10')
    table(game, period = 'all') { return ownerRows(period, game); },

    // Monate mit Einträgen, neueste zuerst
    months() {
      const set = new Set();
      for (const p of Object.values(data.players)) for (const g of Object.values(p.games || {})) for (const m of Object.keys(g.months || {})) set.add(m);
      return [...set].sort().reverse();
    },

    currentMonth: () => monthOf(now()),

    save() {
      if (whole) writeWhole(data);
      else if (fresh.length) append();
    },
    /** Beim Beenden: alles in einer Datei wie ohne Journal, damit auch eine ältere Version den ganzen Stand findet */
    close() {
      journaling = false;
      if (whole || active) writeWhole(data);
    },
    /** So viele Runden kamen beim Start aus dem Journal eines abgebrochenen Laufs dazu */
    recovered,
  };
}
