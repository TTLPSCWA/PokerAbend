// QC-07: Ergebnis einer Runde verbuchen (server/round-results.js) mit echter Bestenliste, echten Konten und echten Abzeichen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { createAccountStore } from '../server/account-store.js';
import { createLeaderboard } from '../server/leaderboard.js';
import { createAchievements } from '../server/achievements.js';
import { createRanked } from '../server/ranked.js';
import { createRoundResults } from '../server/round-results.js';
import { testDirectory } from './helpers/temp-dir.js';

/** Eine laufende Runde Mau-Mau mit Anna (Konto), Ben (ohne Konto) und einem Bot */
function round(t) {
  const dir = testDirectory(t, 'runden-'), accounts = createAccountStore(dir), leaderboard = createLeaderboard(dir), games = Object.values(GAMES);
  const achievements = createAchievements({ leaderboard, games, accounts });
  const unresolvedSeatAccount = (player) => !!(player && !player.bot && player.accountId && !accounts.resolve(player.accountId));
  let rounds = 0;
  const ranked = createRanked({ accounts, leaderboard, unresolvedSeatAccount, newId: () => String(++rounds).padStart(16, '0') });
  const anna = accounts.ensure(accounts.newId());
  accounts.touch(anna.id, { name: 'Anna' });
  const room = { game: 'maumau', variant: 'classic', busy: true, players: new Map([
    ['a', { id: 'a', name: 'Anna', accountId: anna.id }], ['b', { id: 'b', name: 'Ben' }], ['c', { id: 'c', name: 'Bot 1', bot: true }],
  ]) };
  const results = createRoundResults({ accounts, leaderboard, ranked, achievements, unresolvedSeatAccount });
  ranked.freeze(room, ['a', 'b', 'c']);
  const won = { ids: ['a', 'b', 'c'], entries: [{ name: 'Anna', win: true, points: 0 }, { name: 'Ben', win: false, points: 12 }, { name: 'Bot 1', win: false, points: 30 }] };
  const table = () => leaderboard.table('maumau', 'all').map(({ name, played, wins, points }) => ({ name, played, wins, points })).sort((x, y) => x.name.localeCompare(y.name));
  return { dir, accounts, leaderboard, ranked, room, results, won, anna, table };
}
const titles = (news) => news.map(({ name, accountId, badges }) => [name, accountId, badges.map((badge) => badge.id)]);

test('Menschen kommen in die Bestenliste, mit Konto oder über den Namen; neue Abzeichen gibt es je Person einmal', (t) => {
  const { room, results, won, anna, table, ranked } = round(t);
  assert.equal(results.expected(room), true);
  assert.deepEqual(titles(results.record(room, won)), [
    ['Anna', anna.id, ['debüt', 'erster-sieg', 'karten-sieg']],
    ['Ben', null, ['debüt']],
  ]);
  assert.deepEqual(table(), [{ name: 'Anna', played: 1, wins: 1, points: 0 }, { name: 'Ben', played: 1, wins: 0, points: 12 }], 'der Computer-Mitspieler fehlt');
  ranked.freeze(room, ['a', 'b', 'c']);
  assert.deepEqual(results.record(room, won), [], 'dieselben Abzeichen kommen nicht noch einmal');
  assert.equal(table()[0].played, 2);
});

test('Gemeldete Abzeichen und ihr Zeitpunkt sind gespeichert, bevor der Tisch sie sieht; ohne Variante gilt „Klassisch“', (t) => {
  const { dir, room, results, won, anna, leaderboard } = round(t);
  delete room.variant;
  const shown = results.record(room, won).find(({ accountId }) => accountId === anna.id).badges.map((badge) => badge.id);
  assert.deepEqual(Object.keys(createAccountStore(dir).get(anna.id).achievements).sort(), [...shown].sort(), 'ein Neustart in diesem Augenblick verliert nichts');
  assert.equal(leaderboard.table('maumau', 'all').length, 2);
  assert.equal(createLeaderboard(dir).table('maumau', 'all').length, 2);
});

test('Jede Runde zählt genau einmal: ohne laufende Runde und nach einer wiederholten Meldung wird nichts erwartet', (t) => {
  const { room, results, won, table } = round(t), running = room.rankedRound;
  results.record(room, won);
  assert.equal(results.expected(room), false, 'die Runde ist abgeschlossen');
  room.rankedRound = running; // z. B. nach einem Neustart aus einem älteren Stand
  assert.equal(results.expected(room), false, 'ihre Nummer steht schon in der Bestenliste');
  assert.equal(table()[0].played, 1);
});

test('Zuordnung über die Spieler-ID, auch nach einer Umbenennung; Unbekannte zählen nicht', (t) => {
  const { room, results, table } = round(t);
  room.players.get('b').name = 'Benno';
  const news = results.record(room, { ids: ['b', 'x'], entries: [{ name: 'Ben', win: true, points: 1 }, { name: 'Niemand', win: false, points: 2 }] });
  assert.deepEqual(news.map(({ player, name }) => [player.id, name]), [['b', 'Ben']]);
  assert.deepEqual(table(), [{ name: 'Ben', played: 1, wins: 1, points: 1 }]);
});

test('Lässt sich ein Konto am Tisch nicht auflösen, wird die ganze Runde verworfen', (t) => {
  for (const block of [
    ({ room }) => { room.players.get('b').accountId = 'f'.repeat(32); },
    ({ room }) => { room.rankedRound.blockedAccount = true; },
    ({ room }) => { room.rankedRound.accounts.b = 'f'.repeat(32); },
  ]) {
    const s = round(t);
    block(s);
    assert.deepEqual(s.results.record(s.room, s.won), []);
    assert.deepEqual(s.table(), []);
    assert.equal(s.room.rankedRound, null);
  }
});

test('Schlägt das Speichern fehl, gibt es keine Abzeichen-Meldung; das Ergebnis bleibt für den nächsten Versuch', (t) => {
  const { room, results, won, leaderboard, table } = round(t), errors = [];
  t.mock.method(console, 'error', (...text) => errors.push(text.join(' ')));
  t.mock.method(leaderboard, 'save', () => { throw new Error('Platte voll'); });
  assert.deepEqual(results.record(room, won), []);
  assert.deepEqual(errors, ['Abzeichen konnten nicht gespeichert werden: Platte voll']);
  assert.equal(table().length, 2);
  assert.equal(room.rankedRound, null);
});
