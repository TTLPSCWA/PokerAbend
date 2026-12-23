import { testDirectory } from './helpers/temp-dir.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createLeaderboard } from '../server/leaderboard.js';
import { createAchievements, achievementCatalog } from '../server/achievements.js';
import { createAccountStore } from '../server/account-store.js';
import { createPresence } from '../server/presence.js';
import { createRanked } from '../server/ranked.js';
import { GAMES } from '../games/index.js';
const A = 'a'.repeat(32),
  B = 'b'.repeat(32),
  C = 'c'.repeat(32),
  games = Object.values(GAMES);
function fixture(t) {
  const dir = testDirectory(t, 'v213-'),
    lb = createLeaderboard(dir),
    accounts = createAccountStore(dir);
  for (const id of [A, B, C]) {
    accounts.ensure(id);
    accounts.touch(id, { name: 'Anna' });
  }
  accounts.linkExternal(A, 'discord', '111');
  accounts.linkExternal(B, 'discord', '222');
  const achievements = createAchievements({ leaderboard: lb, games, accounts });
  return { dir, lb, accounts, achievements };
}
const players = (win = true) => [
  { accountId: A, name: 'Anna', win, points: win ? 1 : 0 },
  { accountId: B, name: 'Anna', win: !win, points: win ? 0 : 1 },
];
const result = (lb, n, extra = {}) => lb.recordRound({ id: n.toString(16).padStart(16, '0'), game: 'viergewinnt', ranked: true, players: players(), ...extra });
test('V2-13: same-millisecond results keep server completion order rather than sorting random match IDs', (t) => {
  const { dir } = fixture(t),
    lb = createLeaderboard(dir, { now: () => new Date(1000) });
  result(lb, 3);
  result(lb, 1, { players: players(false) });
  result(lb, 2);
  assert.equal(lb.achievementProfile(A).longestStreak, 1);
});
test('V2-13: malformed or unknown-game historical rows never create new achievements', (t) => {
  const { dir, accounts } = fixture(t);
  writeFileSync(
    join(dir, 'leaderboard.json'),
    JSON.stringify({
      schemaVersion: 3,
      players: {},
      rounds: {
        bad: { ranked: true },
        unknown: {
          id: '0000000000000001',
          at: 1,
          game: 'invented',
          ranked: true,
          players: [
            { a: A, win: true },
            { a: B, win: false },
          ],
        },
      },
    }),
  );
  const a = createAchievements({ leaderboard: createLeaderboard(dir), games, accounts });
  assert.equal(a.backfill(), 0);
  assert.equal(a.detailFor(A).stats.rankedPlayed, 0);
});
test('V2-13: deleting an opponent anonymizes their identity without taking away earned progress', (t) => {
  const { lb, achievements: a } = fixture(t);
  result(lb, 1);
  lb.forgetAccounts([B]);
  assert.equal(a.detailFor(A).stats.rankedPlayed, 1);
  assert.ok(a.detailFor(A).badges.find((b) => b.id === 'spiel-viergewinnt-start').unlocked);
});
test('V2-13: three reachable definitions per room game, stable valid IDs and honest qualification labels', () => {
  const list = achievementCatalog(games);
  assert.equal(list.length, 21 + 3 * games.length);
  assert.equal(new Set(list.map((b) => b.id)).size, list.length);
  for (const g of games) assert.equal(list.filter((b) => b.game === g.id).length, 3);
  for (const b of list) {
    assert.match(b.id, /^[a-zäöüß-]{2,40}$/);
    assert.ok(b.target > 0);
    if (b.game) assert.equal(b.source, 'ranked');
  }
});
test('V2-13: retrospective unique rounds unlock game progress, rare/secret thresholds, idempotent notifications and restart', (t) => {
  const { dir, lb, accounts, achievements: a } = fixture(t);
  for (let n = 1; n <= 10; n++) assert.equal(result(lb, n), true);
  assert.equal(result(lb, 10), false);
  lb.save();
  let { detail, fresh } = a.reconcile(A, 'Anna');
  for (const id of ['spiel-viergewinnt-start', 'spiel-viergewinnt-routine', 'spiel-viergewinnt-meister', 'verborgener-erfolg'])
    assert.ok(
      fresh.some((b) => b.id === id),
      id,
    );
  assert.equal(detail.stats.rankedPlayed, 10);
  assert.equal(detail.stats.rankedWins, 10);
  assert.equal(detail.badges.find((b) => b.id === 'spiel-viergewinnt-meister').rarity, 'rare');
  const times = accounts.achievementTimes(A);
  assert.equal(a.reconcile(A, 'Anna').fresh.length, 0);
  assert.equal(a.backfill() > 0, true, 'other participant receives existing progress');
  assert.equal(a.backfill(), 0);
  accounts.save();
  const disk = readFileSync(join(dir, 'accounts.json'), 'utf8');
  const restored = createAchievements({ leaderboard: createLeaderboard(dir), games, accounts: createAccountStore(dir) });
  assert.equal(restored.backfill(), 0);
  assert.deepEqual(restored.detailFor(A, 'Anna'), detail);
  assert.deepEqual(accounts.achievementTimes(A), times);
  assert.equal(readFileSync(join(dir, 'accounts.json'), 'utf8'), disk);
});
test('V2-13: locked secret never serializes name, condition, metric or progress; loss resets winning streak', (t) => {
  const { lb, achievements: a } = fixture(t);
  for (let n = 1; n <= 4; n++) result(lb, n);
  const hidden = a.detailFor(A).badges.find((b) => b.secret);
  assert.equal(hidden.concealed, true);
  assert.equal(hidden.progress, 0);
  assert.ok(!JSON.stringify(hidden).includes('Perfekte Serie'));
  assert.equal(hidden.metric, undefined);
  result(lb, 5, { players: players(false) });
  for (let n = 6; n <= 9; n++) result(lb, n);
  assert.equal(a.detailFor(A).badges.find((b) => b.secret).unlocked, false);
  result(lb, 10);
  assert.equal(a.detailFor(A).badges.find((b) => b.secret).title, 'Perfekte Serie');
});
test('V2-13: bots, guests, aborted/unqualified and same-account results cannot farm new public achievements', (t) => {
  const { lb, accounts, achievements: a } = fixture(t);
  const ranked = createRanked({ accounts, leaderboard: lb, newId: () => '00000000000000ff' });
  const r = GAMES.viergewinnt.create('TST', {}, () => {});
  r.game = 'viergewinnt';
  const p = r.addPlayer('A'),
    q = r.addPlayer('Guest');
  p.accountId = A;
  q.accountId = C;
  ranked.freeze(r, [p.id, q.id]);
  assert.equal(r.rankedRound.reason, 'gast');
  ranked.abort(r);
  assert.equal(ranked.record(r, { entries: players(), ids: [p.id, q.id] }), false);
  result(lb, 1, { ranked: false, reason: 'gast' });
  result(lb, 2, { players: [players()[0], { ...players()[1], bot: true }] });
  result(lb, 3, { players: [players()[0], { ...players()[1], accountId: A }] });
  assert.equal(a.detailFor(A).stats.rankedPlayed, 0);
  assert.ok(
    a
      .detailFor(A)
      .badges.filter((b) => b.source === 'ranked')
      .every((b) => !b.unlocked),
  );
  r.dispose();
});
test('V2-13: all ten distinct qualified games and legendary hundred wins are derived from real results', (t) => {
  const { lb, achievements: a } = fixture(t);
  for (let n = 1; n <= 100; n++) result(lb, n, { game: games[(n - 1) % 10].id });
  const d = a.detailFor(A);
  assert.equal(d.stats.rankedDistinctGames, 10);
  assert.equal(d.badges.find((b) => b.id === 'gepruefter-entdecker').unlocked, true);
  assert.equal(d.badges.find((b) => b.id === 'tischlegende').unlocked, true);
});
test('V2-13: evening completion requires every distinct station for this account, survives reload, no inferred old identity', (t) => {
  const { dir, lb, achievements: a } = fixture(t),
    program = { id: '11111111-1111-4111-8111-111111111111', mode: 'abend', total: 3 };
  result(lb, 1, { program: { ...program, index: 0 } });
  result(lb, 2, { program: { ...program, index: 1 } });
  result(lb, 3, { program: { ...program, index: 1 } });
  assert.equal(a.detailFor(A).stats.completedEvenings, 0);
  result(lb, 4, { program: { ...program, index: 2 }, ranked: false });
  assert.equal(a.detailFor(A).stats.completedEvenings, 0);
  result(lb, 5, { program: { ...program, index: 2 } });
  assert.equal(a.detailFor(A).stats.completedEvenings, 1);
  assert.equal(a.detail('Anna').stats.completedEvenings, 0, 'no transfer from a name');
  lb.save();
  assert.equal(createAchievements({ leaderboard: createLeaderboard(dir), games }).detailFor(A).stats.completedEvenings, 1);
});
test('V2-13: privacy filters names and totals, own view stays complete, equal names do not transfer new achievements', (t) => {
  const { lb, accounts, achievements: a } = fixture(t);
  lb.record('poker', [
    { name: 'Anna', accountId: A, win: true },
    { name: 'Anna', accountId: C, win: false },
  ]);
  result(lb, 1);
  accounts.setPrivacy(A, { showAchievements: false });
  assert.equal(a.detail('Anna').stats.played, 1);
  assert.equal(a.detail('Anna', { viewer: A }).stats.played, 2);
  accounts.setPrivacy(C, { hidden: true });
  assert.equal(a.detail('Anna').stats.played, 0);
  assert.deepEqual(a.players(), []);
  assert.equal(a.detailFor(C).stats.rankedPlayed, 0);
  assert.equal(a.detailFor(A).stats.rankedPlayed, 1);
});
test('V2-13: qualified game progress follows explicit account merge, never a display-name change', (t) => {
  const { lb, accounts, achievements: a } = fixture(t);
  result(lb, 1);
  accounts.touch(A, { name: 'New name' });
  assert.equal(a.detailFor(A, 'New name').stats.rankedPlayed, 1);
  assert.equal(a.detailFor(C, 'Anna').stats.rankedPlayed, 0);
  lb.merge(A, C, 'Anna');
  assert.equal(a.detailFor(C).stats.rankedPlayed, 1);
});
test('V2-14: stable identities distinguish equal names, multiple tabs deduplicate and most active status wins', () => {
  const place = new Map(),
    p = createPresence({ location: (id) => place.get(id) || { kind: 'home' } });
  try {
    p.update('a', { name: 'Anna' }, '#AAAA');
    p.update('b', { name: 'Anna' }, '#BBBB');
    p.update('c', { name: 'Anna' }, '#AAAA');
    assert.equal(p.snapshot().online.length, 2);
    place.set('c', { kind: 'lobby', gameName: 'UNO', code: 'TABLE', game: 'farbenchaos', canJoin: true });
    assert.equal(p.snapshot().online.find((p) => p.key === '#AAAA').kind, 'lobby');
    place.set('c', { kind: 'playing', gameName: 'UNO', code: 'TABLE', game: 'farbenchaos', canJoin: false });
    assert.equal(p.snapshot().online.find((p) => p.key === '#AAAA').status, 'spielt UNO');
    p.disconnect('c');
    assert.equal(p.snapshot().online.find((p) => p.key === '#AAAA').kind, 'home');
    p.disconnect('a');
    assert.equal(p.snapshot().recent.length, 1);
  } finally {
    p.dispose();
  }
});
test('V2-14: current server privacy hides online and recent rows immediately without trusting a new client message', () => {
  let visible = true;
  const p = createPresence({ visibleFor: () => visible });
  try {
    p.update('a', { name: 'Anna', visible: true }, '#AAAA');
    assert.equal(p.snapshot().online.length, 1);
    visible = false;
    assert.deepEqual(p.snapshot(), { online: [], recent: [] });
    p.disconnect('a');
    visible = true;
    assert.deepEqual(p.snapshot(), { online: [], recent: [] });
  } finally {
    p.dispose();
  }
});
test('V2-14: heartbeat lease removes ghost connections; private and away never serialize a code/game', () => {
  let now = 0;
  const p = createPresence({
    now: () => now,
    leaseMs: 90000,
    location: () => ({ kind: 'lobby', private: true, code: 'SECRET', game: 'secret-game', gameName: 'Secret', canJoin: true }),
  });
  try {
    p.update('a', { name: 'Anna' }, '#AAAA');
    assert.ok(!JSON.stringify(p.snapshot()).includes('SECRET'));
    assert.ok(!JSON.stringify(p.snapshot()).includes('secret-game'));
    p.update('a', { name: 'Anna', active: false }, '#AAAA');
    assert.equal(p.snapshot().online[0].kind, 'away');
    now = 90000;
    assert.equal(p.snapshot().online.length, 0);
    assert.equal(p.snapshot().recent.length, 1);
    p.update('new', { name: 'Anna' }, '#AAAA');
    assert.equal(p.snapshot().online.length, 1);
    assert.equal(p.snapshot().recent.length, 0);
  } finally {
    p.dispose();
  }
});
test('V2-14: live identity resolver merges tabs without leaking old account keys', () => {
  let key = '#AAAA';
  const p = createPresence({ identityOf: () => key });
  try {
    p.update('a', { name: 'Anna' }, '#OLD1');
    p.update('b', { name: 'Anna' }, '#OLD2');
    assert.equal(p.snapshot().online.length, 1);
    key = '#BBBB';
    assert.equal(p.snapshot().online[0].key, '#BBBB');
    assert.ok(!JSON.stringify(p.snapshot()).includes('#OLD'));
  } finally {
    p.dispose();
  }
});
