// Die Idle-Spiele sind seit 3.41.0 entfernt. Alte Spielstände stören nicht, gehen nicht verloren und enden mit ihrem Konto.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRetiredSaves } from '../server/retired-saves.js';
import { createAccountStore } from '../server/account-store.js';
import { cookieBrowser, savedJson } from './helpers/http.js';
import { writeRetiredSave } from './helpers/retired-save.js';
import { startServer } from './helpers/server.js';
import { testDirectory } from './helpers/temp-dir.js';

const id = 'a'.repeat(32), other = 'b'.repeat(32);

test('Export nennt eigene Stände; fehlende Ordner und beschädigte Dateien stören nicht', (t) => {
  const dir = testDirectory(t, 'alte-staende-'), saves = createRetiredSaves(dir);
  assert.deepEqual(saves.states([id]), []);
  assert.equal(saves.erase([id]), false);
  writeRetiredSave(dir, id, 'factory'); writeRetiredSave(dir, other, 'factory', { coins: 99 });
  const broken = writeRetiredSave(dir, id, 'studio');
  writeFileSync(join(dir, broken), '{');
  writeFileSync(join(dir, 'idle', 'notiz.txt'), 'x');
  assert.deepEqual(saves.states([id]), [{ gameId: 'factory', savedAt: 1_790_000_000_000, state: { coins: 30 } }, { gameId: 'studio', unreadable: true }]);
});

test('Kontolöschung entfernt nur die Stände dieses Kontos, auch angefangene Schreibvorgänge', (t) => {
  const dir = testDirectory(t, 'alte-staende-'), saves = createRetiredSaves(dir), accounts = createAccountStore(dir, { beforeDelete: saves.erase });
  const account = accounts.ensure(accounts.newId());
  const mine = writeRetiredSave(dir, account.id, 'factory'), kept = writeRetiredSave(dir, other, 'factory');
  writeFileSync(join(dir, `${mine}.1234.tmp`), '{');
  accounts.deleteAccount(account.id);
  assert.deepEqual(readdirSync(join(dir, 'idle', 'factory')).map((name) => `idle/factory/${name}`), [kept]);
  assert.equal(createAccountStore(dir).has(account.id), false, 'die Löschung ist sofort gespeichert');
});

test('Lässt sich ein Stand nicht löschen, bleibt das Konto bestehen und die Meldung nennt das Speicherproblem', (t) => {
  const dir = testDirectory(t, 'alte-staende-'), saves = createRetiredSaves(dir), accounts = createAccountStore(dir, { beforeDelete: saves.erase });
  const account = accounts.ensure(accounts.newId());
  const file = writeRetiredSave(dir, account.id, 'factory');
  mkdirSync(join(dir, `${file}.1234.tmp`)); // ein Ordner lässt sich nicht als Datei löschen
  assert.throws(() => accounts.deleteAccount(account.id), { status: 503, code: 'account-storage-unavailable' });
  assert.equal(accounts.has(account.id), true);
});

test('Server mit alten Idle-Ständen und alten Umgebungswerten: startet, bietet keine Idle-Schnittstelle, löscht nichts, gibt die Stände im Export mit', async (t) => {
  const dir = testDirectory(t, 'alte-staende-'), foreign = writeRetiredSave(dir, other, 'spielhalle');
  const before = readFileSync(join(dir, foreign));
  const server = await startServer({ dataDir: dir, env: { IDLE_FACTORY_ENABLED: 'on', IDLE_SAVE_KEYRING: 'veraltet', DISABLED_GAMES: 'factory,kniffel' } });
  t.after(() => server.stop());
  const browser = cookieBrowser(server.url);
  await browser.get('/');
  const me = await (await browser.get('/me')).json();
  assert.equal('idleGames' in me, false);
  assert.equal(me.games.some((game) => game.id === 'kniffel'), false, 'die übrigen Einträge der Liste gelten weiter');
  for (const path of ['/api/idle/factory', '/idle/factory.js']) assert.equal((await browser.get(path)).status, 404, path);
  await browser.put('/api/me/settings', { hub: { hiddenCategories: ['idle', 'party'] } });
  assert.deepEqual((await browser.json('/api/me/settings')).settings.hub.hiddenCategories, ['party']);
  const { accounts } = await savedJson(dir, 'accounts.json', (data) => Object.keys(data.accounts || {}).length > 0);
  const [own] = Object.keys(accounts);
  const mine = writeRetiredSave(dir, own, 'studio');
  const exported = await (await browser.get('/api/me/export')).json();
  assert.deepEqual(exported.retiredSaves.map((save) => save.gameId), ['studio']);
  assert.deepEqual(readFileSync(join(dir, foreign)), before);
  assert.equal(existsSync(join(dir, mine)), true);
});
