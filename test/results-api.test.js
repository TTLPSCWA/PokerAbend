// QC-07: lesende Ergebnis-Schnittstellen (server/results-api.js) ohne den übrigen Server.
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import { GAMES } from '../games/index.js';
import { buildGameScoreInfo } from '../games/variants.js';
import { createLeaderboard } from '../server/leaderboard.js';
import { byRank, mountResultsAPI } from '../server/results-api.js';
import { testDirectory } from './helpers/temp-dir.js';

const gameInfo = buildGameScoreInfo(GAMES);
const row = (name, wins, played, points) => ({ name, wins, played, points });

/** Nur diese Routen auf einem eigenen Anschluss; get(pfad) → { status, headers, body } */
async function api(t, { reviews = null, open = true, account = null, achievements = {}, accounts = {} } = {}) {
  const app = express(), leaderboard = createLeaderboard(testDirectory(t, 'ergebnisse-'));
  app.use((req, _res, next) => { req.accountId = account; next(); });
  mountResultsAPI(app, { leaderboard, reviews, gameInfo, achievements, accounts: { get: () => null, save() {}, ...accounts }, competitionAllowed: () => open });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const get = async (path) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { headers: { connection: 'close' } }), text = await res.text();
    return { status: res.status, headers: res.headers, body: /json/.test(res.headers.get('content-type')) ? JSON.parse(text) : text };
  };
  return { get, leaderboard };
}

test('Reihenfolge der Bestenliste: Siege, Siegquote, dann Punkte – bei „wenig ist gut“ der Schnitt je Partie', () => {
  const names = (rows, lowWins) => rows.sort(byRank(lowWins)).map((r) => r.name);
  assert.deepEqual(names([row('wenige Siege', 1, 1, 900), row('viele Siege', 3, 9, 1), row('gute Quote', 3, 4, 0)], false), ['gute Quote', 'viele Siege', 'wenige Siege']);
  assert.deepEqual(names([row('20', 1, 2, 20), row('50', 1, 2, 50)], false), ['50', '20']);
  assert.deepEqual(names([row('30 in 2', 0, 2, 30), row('40 in 4', 0, 4, 40)], true), ['40 in 4', '30 in 2']);
});

test('Bestenliste und Rangliste: unbekannte Spiele und Zeiträume fallen auf den Standard zurück, Antworten werden nie zwischengespeichert', async (t) => {
  const { get, leaderboard } = await api(t, { accounts: { get: (id) => (id === 'a'.repeat(32) ? { gameId: '#ANNA' } : null) } });
  leaderboard.record('maumau', [row('Anna', true, 0, 0), row('Ben', false, 0, 20)].map(({ name, wins, points }) => ({ name, win: wins, points })));
  leaderboard.recordRound({ id: '0'.repeat(16), game: 'maumau', ranked: true, players: [
    { accountId: 'a'.repeat(32), name: 'Anna', win: true, points: 0 }, { accountId: 'b'.repeat(32), name: 'Ben', win: false, points: 20 }] });
  const board = await get('/api/leaderboard?game=maumau&period=all');
  assert.deepEqual(board.body.rows.map((r) => r.name), ['Anna', 'Ben']);
  assert.deepEqual([board.body.game, board.body.period, board.body.months, board.body.games.length], ['maumau', 'all', [leaderboard.currentMonth()], Object.keys(gameInfo).length]);
  for (const game of ['__proto__', 'constructor', 'gibtsnicht', '']) {
    assert.equal((await get(`/api/leaderboard?game=${game}&period=1999-01`)).body.game, 'poker', game);
    assert.deepEqual([(await get(`/api/ranked?game=${game}&period=immer`)).body].map(({ game: id, period }) => [id, period]), [['all', 'all']], game);
  }
  assert.equal((await get('/api/leaderboard?game=maumau&game=poker')).body.game, 'poker', 'eine Liste ist keine Spiel-ID');
  const ranked = (await get('/api/ranked?game=maumau&period=week')).body;
  assert.deepEqual([ranked.view, ranked.period, ranked.summary.ranked], ['ranked', 'week', 1]);
  assert.deepEqual(ranked.rows.map(({ name, gameId, owner }) => [name, gameId, owner]), [['Anna', '#ANNA', undefined], ['Ben', null, undefined]], 'die interne Konto-ID bleibt auf dem Server');
  for (const path of ['/api/leaderboard', '/api/ranked', '/api/evenings', '/api/achievements/players']) assert.equal((await get(path)).headers.get('cache-control'), 'no-store', path);
});

test('Rückblicke: Suche mit Grenzen, Download als Datei, klare Meldung ohne lesbares Archiv', async (t) => {
  const asked = [], missing = Object.assign(new Error('Diesen Rückblick gibt es nicht'), { status: 404 });
  const review = { id: 'abc', name: 'Freitag', status: 'done', mode: 'abend', planned: 1, players: [{ key: 'p0', name: 'Anna' }], standings: [{ place: 1, name: 'Anna', points: 2 }], teams: [], winners: ['Anna'], stations: [{ index: 0, gameName: 'Mau-Mau', scoreLabel: 'Punkte', lowWins: true, values: [{ player: 'p0', raw: 7, points: 2 }] }] };
  const { get } = await api(t, { reviews: { list: (query) => { asked.push(query); return { items: [] }; }, get: (id) => { if (id !== 'abc') throw missing; return review; } } });
  assert.deepEqual((await get(`/api/evenings?q=${'x'.repeat(90)}&page=zwei&known=a,b`)).body, { items: [] });
  assert.deepEqual(asked, [{ query: 'x'.repeat(80), page: 1, known: ['a', 'b'] }]);
  assert.equal((await get('/api/evenings/abc')).body.name, 'Freitag');
  for (const path of ['/api/evenings/weg', '/api/evenings/weg/export']) assert.deepEqual([(await get(path)).status, (await get(path)).body], [404, { error: missing.message }], path);
  const file = await get('/api/evenings/abc/export');
  assert.equal(file.headers.get('content-disposition'), 'attachment; filename="spieleabend-abc.md"');
  assert.match(file.headers.get('content-type'), /^text\/markdown/);
  assert.equal(file.status, 200); assert.match(file.body, /^# Freitag\n[^]*\| 1 \| Anna \| 2 \|[^]*### 1\. Mau\\-Mau[^]*\| Anna \| 7 \| 2 \|/);
  const without = await api(t);
  for (const path of ['/api/evenings', '/api/evenings/abc', '/api/evenings/abc/export']) {
    const { status, body } = await without.get(path);
    assert.deepEqual([status, Object.keys(body)], [503, ['error']], path);
  }
});

test('Erfolge: das eigene Konto über me=1, andere nach Name und nur mit Zugang', async (t) => {
  const saved = [], achievements = {
    players: (query, viewer) => [query, viewer], catalogOnly: () => ({ restricted: true }), detail: (name, { viewer }) => ({ name, viewer }),
    reconcile: (id, name) => ({ detail: { konto: id, name }, fresh: [] }),
  };
  const accounts = { get: (id) => (id === 'k1' ? { id: 'k1', name: 'Anna' } : null), save: () => saved.push('gespeichert') };
  const own = await api(t, { achievements, accounts, account: 'k1' });
  assert.deepEqual((await own.get('/api/achievements?me=1&name=Fremd')).body, { konto: 'k1', name: 'Anna' });
  assert.deepEqual(saved, ['gespeichert']);
  assert.deepEqual((await own.get('/api/achievements?name=Ben')).body, { name: 'Ben', viewer: 'k1' });
  assert.deepEqual((await own.get('/api/achievements/players?q=an')).body, { names: ['an', 'k1'] });
  const closed = await api(t, { achievements, open: false });
  assert.deepEqual((await closed.get('/api/achievements?name=Ben')).body, { restricted: true });
  assert.deepEqual((await closed.get('/api/achievements/players?q=an')).body, { names: [] });
  const broken = await api(t, { achievements: { detail() { throw Object.assign(new Error('Bitte einen Namen angeben'), { status: 400 }); } } });
  assert.deepEqual([(await broken.get('/api/achievements?name=')).status, (await broken.get('/api/achievements?name=')).body], [400, { error: 'Bitte einen Namen angeben' }]);
});
