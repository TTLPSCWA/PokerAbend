// Abzeichenstand je Konto: Er wird mit jeder Runde fortgeschrieben und muss jederzeit dasselbe ergeben wie die vollständige Berechnung
// aus allen gespeicherten Runden. Die alte Berechnung steht hier als fachliche Referenz und liest nur die geschriebene Datei.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createLeaderboard } from '../server/leaderboard.js';
import { createRoundIndex } from '../server/round-index.js';
import { createAchievements } from '../server/achievements.js';
import { GAMES } from '../games/index.js';
import { testDirectory } from './helpers/temp-dir.js';
import { seeded } from './helpers/seeded-random.js';

const ROUND_ID = /^[a-f0-9]{16}$/, ACCOUNT_ID = /^[a-f0-9]{32}$/;
const account = (n) => (n + 0xabc).toString(16).padStart(32, '0'), roundId = (n) => n.toString(16).padStart(16, '0');
const games = Object.values(GAMES), gameIds = games.map((game) => game.id);
const NAMES = ['Anna', 'Zoë', '🦉 „Uhu“', 'a\\b "c"', '<b>', '__proto__', 'Ben', 'Cem', 'ß\u2028'];
const file = (dir) => JSON.parse(readFileSync(join(dir, 'leaderboard.json'), 'utf8'));

// ---------- Referenz: Berechnung bis 3.34.45 ----------
const ownerIn = (data) => (id) => { for (let hops = 0; hops < 5 && id; hops++) { const next = data.players[id]?.claimedBy || data.alias[id]; if (!next || next === id) break; id = next; } return id; };
function reference(data, accountId, chosen = null) {
  const rankedOwner = ownerIn(data), found = new Map(), evenings = new Map(), allowed = chosen && new Set(chosen);
  let streak = 0, longestStreak = 0;
  const rounds = Object.entries(data.rounds).filter(([key, r]) => r && key === r.id && !r.hidden).map(([, r]) => r)
    .filter((r) => r.ranked === true && ROUND_ID.test(r.id) && Number.isSafeInteger(r.at) && typeof r.game === 'string' && (!allowed || allowed.has(r.game.split('~')[0]))
      && Array.isArray(r.players) && r.players.length >= 2 && r.players.every((p) => p && !p.bot && (p.a === null || ACCOUNT_ID.test(p.a)))
      && new Set(r.players.map((p, i) => p.a || `deleted:${i}`)).size >= 2).sort((a, b) => a.at - b.at);
  for (const r of rounds) {
    const p = r.players.find((x) => rankedOwner(x.a) === rankedOwner(accountId)); if (!p) continue;
    const id = r.game.split('~')[0], g = found.get(id) || { id, played: 0, wins: 0, months: [] };
    g.played++; g.wins += Number(p.win); found.set(id, g);
    streak = p.win ? streak + 1 : 0; longestStreak = Math.max(longestStreak, streak);
    const q = r.program;
    if (q?.mode === 'abend' && /^[a-f0-9-]{36}$/.test(q.id) && Number.isInteger(q.total) && q.total >= 1 && q.total <= 12 && Number.isInteger(q.index) && q.index >= 0 && q.index < q.total) {
      const e = evenings.get(q.id) || { total: q.total, indices: new Set(), valid: true };
      e.valid &&= e.total === q.total; e.indices.add(q.index); evenings.set(q.id, e);
    }
  }
  return { games: [...found.values()].sort((a, b) => (a.id < b.id ? -1 : 1)), longestStreak, completedEvenings: [...evenings.values()].filter((e) => e.valid && e.indices.size === e.total).length };
}
/** Welche Runden die Ablage bis 3.34.45 behalten hätte */
function kept(rounds, limit) {
  const keys = Object.keys(rounds);
  return keys.length > limit ? new Set(keys.sort((a, b) => rounds[a].at - rounds[b].at).slice(keys.length - limit)) : new Set(keys);
}

// ---------- Zufällige Abfolge aller Eingriffe ----------
/** Spielt steps zufällige Ereignisse und ruft nach jedem check auf. Derselbe Startwert ergibt dieselbe Abfolge. */
function history(dir, seed, steps, maxRounds, check) {
  const rng = seeded(seed), pick = (list) => list[Math.floor(rng() * list.length)], chance = (p) => rng() < p;
  let time = Date.UTC(2026, 9, 1), next = 1, expected = {}, evening = null;
  const open = () => createLeaderboard(dir, { now: () => new Date(time), maxRounds });
  let lb = open();
  const people = Array.from({ length: 9 }, (_, i) => account(i)), done = {};
  const actions = {
    round() {
      time += chance(0.02) ? -5000 : Math.floor(rng() ** 3 * 6e7);
      const id = roundId(chance(0.05) && next > 1 ? 1 + Math.floor(rng() * (next - 1)) : next++), size = chance(0.04) ? 1 : 2 + Math.floor(rng() * 4), winner = Math.floor(rng() * size);
      const seats = [...people].sort(() => rng() - 0.5).slice(0, size);
      if (chance(0.06)) seats[1] = seats[0]; // dasselbe Konto zweimal
      const players = seats.map((accountId, i) => ({ accountId: chance(0.03) ? null : accountId, name: NAMES[people.indexOf(accountId)], bot: chance(0.02), win: chance(0.85) ? i === winner : chance(0.5), points: Math.floor(rng() * 90) - 20 }));
      if (!evening && chance(0.1)) evening = { id: `${roundId(next)}-0000-4000-8000-00000000`.slice(0, 36).padEnd(36, '0'), mode: 'abend', index: 0, total: 1 + Math.floor(rng() * 3) };
      const program = evening && { ...evening, total: chance(0.05) ? 5 : evening.total }, [game, variant] = pick([['poker'], ['poker'], ['viergewinnt'], ['farbenchaos', 'flip'], ['farbenchaos'], ['kniffel'], ['abgeschafft']]);
      const added = lb.recordRound({ id, game, variant, ranked: chance(0.9), reason: 'gast', players, program, lowWins: chance(0.2) });
      assert.equal(added, !Object.hasOwn(expected, id) && Boolean(size), 'eine Runden-ID zählt nur einmal');
      if (evening && chance(0.8) && ++evening.index >= evening.total) evening = null;
      if (added) { lb.record(game, players, variant); expected = { ...expected, [id]: lb.round(id) ?? { at: time } }; }
    },
    hide() { if (next > 1) lb.setRoundHidden(roundId(1 + Math.floor(rng() * (next - 1))), chance(0.6)); },
    merge() { lb.merge(pick(people), pick(people), 'Zusammen'); },
    legacy() { const name = 'Alt ' + Math.floor(rng() * 4); lb.record('poker', [{ name, win: true, points: 5 }]); lb.claim(name, pick(people), 'Neu'); if (chance(0.5)) lb.unclaim(name.toLowerCase()); },
    forget() { lb.forgetAccounts([pick(people)]); },
    delete() { lb.statsDelete({ owners: chance(0.5) ? new Set([pick(people)]) : null, game: pick(['all', 'poker', 'farbenchaos', 'farbenchaos~flip']), month: chance(0.6) ? pick(['2026-10', '2026-11', '2026-12']) : null }); },
    restart() { lb.save(); lb = open(); },
  };
  const deck = Object.entries({ round: 80, hide: 7, merge: 1, legacy: 2, forget: 1, delete: 2, restart: 3 }).flatMap(([name, n]) => Array(n).fill(name));
  for (let step = 0; step < steps; step++) {
    const name = pick(deck); done[name] = (done[name] || 0) + 1;
    const before = lb.roundCount();
    actions[name]();
    lb.save();
    const data = file(dir);
    if (name === 'round') assert.deepEqual(new Set(Object.keys(data.rounds)), kept(expected, maxRounds), `Startwert ${seed}, Schritt ${step}: entfernt die ältesten Runden`);
    expected = data.rounds;
    assert.equal(lb.roundCount(), Object.keys(data.rounds).length); assert.ok(name === 'round' || lb.roundCount() <= before);
    check(lb, data, `Startwert ${seed}, Schritt ${step} (${name})`, open);
  }
  return done;
}

test('Der fortgeschriebene Abzeichenstand gleicht nach jedem Ereignis der vollständigen Berechnung', (t) => {
  const total = {};
  // chosen: Runden der registrierten Spiele (wie im Betrieb), alle oder abwechselnd beides. every: Dazwischen wächst der Stand ungelesen weiter.
  for (const { seed, limit, chosen = [gameIds], every = 1 } of [{ seed: 1, limit: 40 }, { seed: 2, limit: 8 }, { seed: 3, limit: 400 }, { seed: 4, limit: 30, chosen: [null], every: 3 }, { seed: 5, limit: 300, chosen: [gameIds, null], every: 4 }]) {
    let step = 0;
    const done = history(testDirectory(t, 'badges-'), seed, 500, limit, (lb, data, label) => {
      if (step++ % every) return;
      for (const ids of chosen) for (let n = 0; n < 9; n++) assert.deepEqual(lb.achievementProfile(account(n), ids), reference(data, account(n), ids), `${label}, Konto ${n}`);
    });
    for (const [name, n] of Object.entries(done)) total[name] = (total[name] || 0) + n;
  }
  for (const name of ['round', 'hide', 'merge', 'legacy', 'forget', 'delete', 'restart']) assert.ok(total[name] >= 10, `${name} kommt vor`);
});

test('Datei, Ranglisten und Statistik entsprechen einem frisch geladenen Bestand', (t) => {
  const views = (lb) => ({ rounds: lb.adminRounds({ limit: 200 }), months: lb.months(), names: lb.names(),
    ranked: ['all', 'poker', 'farbenchaos~flip'].flatMap((game) => ['all', 'month', 'week'].map((period) => [lb.rankedTable(game, period, false, { withOwner: true }), lb.rankedSummary(game, period)])),
    people: Array.from({ length: 9 }, (_, n) => [lb.accountSummary(account(n)), lb.accountRounds(account(n)), lb.profile({ accountId: account(n), name: 'x' })]) });
  const dir = testDirectory(t, 'badges-');
  history(dir, 21, 250, 60, (lb, data, label, open) => {
    assert.deepEqual(views(lb), views(open()), label);
    assert.equal(readFileSync(join(dir, 'leaderboard.json'), 'utf8'), JSON.stringify(data), `${label}: gewohntes Format`);
  });
});

test('Eine gespeicherte Runde ist eingefroren, sonst stünde in der Datei ein alter Text', (t) => {
  const lb = createLeaderboard(testDirectory(t, 'badges-')), seat = (n) => ({ accountId: account(n), name: 'P' + n, win: n === 0, points: n });
  lb.recordRound({ id: roundId(1), game: 'poker', ranked: true, players: [seat(0), seat(1)], program: { id: '11111111-1111-4111-8111-111111111111', mode: 'abend', index: 0, total: 2 } });
  lb.save();
  const round = lb.round(roundId(1));
  for (const change of [() => { round.hidden = true; }, () => { round.players.pop(); }, () => { round.players[0].a = null; }, () => { round.program.index = 1; }]) assert.throws(change, TypeError);
  lb.setRoundHidden(roundId(1), true);
  assert.notEqual(lb.round(roundId(1)), round); assert.equal(round.hidden, undefined);
});

test('Beschädigte und fremde Zeilen der Datei zählen nicht und werden zuerst entfernt', (t) => {
  const dir = testDirectory(t, 'badges-'), seat = (n, win) => ({ a: account(n), n: 'P' + n, bot: false, win, pts: 0, place: 1 });
  const good = (id, at) => ({ id, game: 'poker', variant: 'classic', at, ranked: true, reason: '', players: [seat(0, true), seat(1, false)] });
  const rounds = { kaputt: { ranked: true, players: [] }, [roundId(1)]: { ...good(roundId(1), 5), at: '5' }, [roundId(2)]: { ...good(roundId(9), 5) }, [roundId(3)]: { ...good(roundId(3), 5), players: [seat(0, true)] },
    [roundId(4)]: { ...good(roundId(4), 5), players: [seat(0, true), { ...seat(1, false), a: 'x' }] }, [roundId(5)]: { ...good(roundId(5), 5), program: { id: 'x', mode: 'abend', index: 0, total: 1 } }, [roundId(6)]: good(roundId(6), 6) };
  writeFileSync(join(dir, 'leaderboard.json'), JSON.stringify({ schemaVersion: 3, players: {}, alias: {}, rounds }));
  const lb = createLeaderboard(dir, { now: () => new Date(7), maxRounds: 7 });
  assert.deepEqual(lb.achievementProfile(account(0)), { games: [{ id: 'poker', played: 2, wins: 2, months: [] }], longestStreak: 2, completedEvenings: 0 });
  assert.deepEqual(lb.achievementProfile(account(0)), reference({ players: {}, alias: {}, rounds }, account(0)));
  lb.recordRound({ id: roundId(7), game: 'poker', ranked: true, players: [{ accountId: account(0), name: 'A', win: true }, { accountId: account(1), name: 'B', win: false }] });
  lb.save();
  assert.equal(file(dir).rounds.kaputt, undefined); assert.equal(lb.roundCount(), 7);
  assert.equal(lb.achievementProfile(account(0)).longestStreak, 3);
});

// ---------- Aufwand und Ausfall ----------
/** Index über count Runden, dazu ein Zähler, welche Runden gelesen werden */
function watched(count, ownerOf = (id) => id) {
  const touched = new Set(), stored = new Map();
  const store = (n) => { const id = roundId(n), round = { id, game: 'poker', at: n, ranked: true, players: [0, 1, 2, 3].map((k) => ({ a: account(k), bot: false, win: k === n % 4 })) };
    stored.set(id, new Proxy(round, { get(target, key) { touched.add(target.id); return target[key]; } })); return id; };
  for (let n = 1; n <= count; n++) store(n);
  return { index: createRoundIndex({ rounds: () => stored, ownerOf }), touched, stored, store };
}
test('Eine weitere Runde liest keine alten Runden, auch nicht bei vollem Speicher', () => {
  for (const count of [100, 1000, 5000]) {
    const { index, touched, stored, store } = watched(count);
    assert.equal(index.badges(account(0)).games[0].played, count);
    assert.equal(touched.size, count, 'der erste Aufbau liest alle');
    touched.clear();
    for (let n = count + 1; n <= count + 50; n++) {
      index.add(store(n)); stored.delete(index.dropOldest());
      for (let k = 0; k < 4; k++) assert.equal(index.badges(account(k)).games[0].played, count);
    }
    // je Runde sich selbst, die bis dahin neueste (Zeitvergleich) und die älteste, die wegfällt
    assert.ok(touched.size <= 101, `${touched.size} von ${count} Runden gelesen`);
  }
});

test('Ein Fehler im Index kostet kein Ergebnis: Er wird verworfen und aus den Runden neu aufgebaut', (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  let broken = false;
  const { index, stored, store } = watched(20, (id) => { if (broken) throw new Error('Störung'); return id; });
  index.badges(account(1));
  broken = true; index.add(store(21)); broken = false;
  assert.deepEqual([index.size(), index.badges(account(1)).games[0]], [21, { id: 'poker', played: 21, wins: 6, months: [] }]);
  broken = true; const oldest = index.dropOldest(); broken = false; stored.delete(oldest);
  assert.deepEqual([oldest, index.size(), index.badges(account(1)).games[0].played], [roundId(1), 20, 20]);
  // Jemand hat eine Runde ausgetauscht, ohne forget zu rufen: Das fällt auf, sobald sie wegfällt.
  stored.set(roundId(2), { ...stored.get(roundId(2)), players: [10, 11].map((k) => ({ a: account(k), bot: false, win: true })) });
  stored.delete(index.dropOldest());
  assert.deepEqual([10, 1].map((k) => index.badges(account(k)).games.map((game) => game.played)), [[], [19]]);
  assert.deepEqual(errors.mock.calls.map((call) => call.arguments.join(' ')), ['Störung', 'Störung', 'Runde fehlt im Abzeichenstand'].map((reason) => `Rundenindex verworfen: ${reason}`));
});

test('Ein Rundenende schreibt den Stand genau der Beteiligten fort und meldet jedes Abzeichen einmal', (t) => {
  const dir = testDirectory(t, 'badges-'), lb = createLeaderboard(dir), achievements = createAchievements({ leaderboard: lb, games });
  const play = (n, win) => lb.recordRound({ id: roundId(n), game: 'viergewinnt', ranked: true, players: [{ accountId: account(0), name: 'A', win }, { accountId: account(1), name: 'B', win: !win }] });
  const unlocked = (n) => achievements.detailFor(account(n)).badges.filter((badge) => badge.unlocked && badge.source === 'ranked').map((badge) => badge.id);
  for (let n = 1; n <= 9; n++) play(n, true);
  assert.deepEqual(unlocked(0), ['spiel-viergewinnt-start', 'verborgener-erfolg']);
  assert.equal(play(9, true), false); assert.equal(achievements.detailFor(account(0)).stats.rankedPlayed, 9, 'dieselbe Runde zählt nicht zweimal');
  play(10, true);
  assert.deepEqual(unlocked(0), ['spiel-viergewinnt-start', 'spiel-viergewinnt-routine', 'spiel-viergewinnt-meister', 'verborgener-erfolg']);
  assert.deepEqual(unlocked(1), ['spiel-viergewinnt-start', 'spiel-viergewinnt-routine']); assert.deepEqual(unlocked(2), []);
});
