import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';

import { startServer } from './helpers/server.js';
import { socketClients, wait, until } from './helpers/socket.js';

let server, URL;
before(async () => { server = await startServer({ prefix: 'poker-pause-', env: { CREATE_LIMIT: "20" } }); URL = server.url; });
after(() => server.stop());
const client = socketClients(() => URL);
after(() => client.closeAll());
for (const game of ['maumau', 'schaetzmeister', 'pfeilfieber', 'kronenjagd']) {
  test(`${game}: Host-Pause gilt über Socket für alle, Reconnect und Hostwechsel`, async () => {
    const a = client(), b = client(), watcher = client();
    try {
      const created = await a.ask('create', { game, name: 'Anna' }); assert.ok(created.ok, created.error);
      const joined = await b.ask('join', { code: created.code, name: 'Ben' }); assert.ok(joined.ok, joined.error);
      assert.ok((await watcher.ask('join', { code: created.code, name: 'Zuschauer' })).ok);
      assert.equal((await a.ask('gamePause', { paused: true })).ok, false, 'vor Spielstart keine Pause');
      await a.ask('sit'); await b.ask('sit'); assert.ok((await a.ask('start')).ok);
      assert.equal((await b.ask('gamePause', { paused: true })).ok, false);
      assert.equal((await watcher.ask('gamePause', { paused: true })).ok, false);
      assert.equal((await a.ask('gamePause', { paused: 'true' })).ok, false);
      assert.ok((await a.ask('gamePause', { paused: true })).ok);
      await until(() => a.state?.gamePaused && b.state?.gamePaused && watcher.state?.gamePaused);
      const before = structuredClone(a.state);
      assert.ok((await a.ask('gamePause', { paused: true })).ok);
      for (const event of ['start', 'settings', 'programStart', 'programNext', 'switchGame', 'addBot', 'sit', 'stand']) {
        const result = await a.ask(event, { game: 'kniffel' });
        assert.equal(result.ok, false, event); assert.match(result.error, /angehalten/, event);
      }
      await wait(250);
      b.disconnect(); b.connect();
      assert.ok((await b.ask('join', { code: created.code, token: joined.token })).ok);
      await until(() => b.state?.gamePaused && a.state.players.find((p) => p.name === 'Ben')?.connected);
      assert.equal(a.state.now, before.now);
      assert.deepEqual(a.state.g, before.g, 'automatische Züge und Stufen bleiben stehen');
      const newHost = b.state.you.id;
      assert.ok((await a.ask('makeHost', { id: newHost })).ok);
      assert.equal((await a.ask('gamePause', { paused: false })).ok, false, 'alter Host kann nicht fortsetzen');
      assert.ok((await b.ask('gamePause', { paused: false })).ok);
      await until(() => !b.state.gamePaused && !watcher.state.gamePaused);
      assert.ok((await b.ask('gamePause', { paused: true })).ok);
      assert.ok((await b.ask('abortRound')).ok, 'Abbrechen bleibt möglich');
      await until(() => !b.state.gamePaused && b.state.phase !== 'playing');
      assert.ok((await b.ask('closeTable')).ok);
    } finally { a.disconnect(); b.disconnect(); watcher.disconnect(); }
  });
}

test('QC-12: Entfernen in der Pause ist erlaubt, wirkt aufs Spiel aber erst nach dem Fortsetzen', async () => {
  const a = client(), b = client();
  try {
    const created = await a.ask('create', { game: 'maumau', name: 'Anna' }); assert.ok(created.ok, created.error);
    assert.ok((await b.ask('join', { code: created.code, name: 'Ben' })).ok);
    await a.ask('sit'); await b.ask('sit'); assert.ok((await a.ask('start')).ok);
    await until(() => b.state?.phase === 'playing');
    const ben = b.state.you.id;
    const kicked = new Promise((resolve) => b.once('kicked', () => resolve(true)));
    assert.ok((await a.ask('gamePause', { paused: true })).ok);
    const result = await a.ask('kick', { id: ben });
    assert.ok(result.ok, result.error);
    assert.equal(await kicked, true, 'Ben erfährt sofort, dass er entfernt wurde');
    await until(() => a.state.gamePaused);
    assert.equal(a.state.phase, 'playing', 'in der Pause endet die Runde nicht');
    assert.equal(a.state.result, null);
    assert.ok((await a.ask('gamePause', { paused: false })).ok);
    await until(() => a.state.phase === 'over');
  } finally { a.disconnect(); b.disconnect(); }
});

test('Blackjack: Socket-Pause bewahrt den Einsatzstand auch nach Reconnect', async () => {
  const host = client(), watcher = client();
  try {
    const created = await host.ask('create', { game: 'blackjack', name: 'Anna' });
    assert.ok(created.ok, created.error);
    const joined = await watcher.ask('join', { code: created.code, name: 'Robin' });
    assert.ok(joined.ok, joined.error);
    assert.ok((await host.ask('sit')).ok);
    assert.ok((await host.ask('start')).ok);
    await until(() => host.state?.g?.step === 'bet');
    assert.ok((await host.ask('gamePause', { paused: true })).ok);
    await until(() => host.state?.gamePaused && watcher.state?.gamePaused);
    const before = structuredClone(host.state.g);
    for (const [event, data] of [['bet', { amount: 10 }], ['sitOut', {}], ['dealNow', {}]]) {
      const reply = await host.ask(event, data);
      assert.equal(reply.ok, false, event);
      assert.match(reply.error, /angehalten/, event);
      assert.deepEqual(host.state.g, before, event);
    }
    watcher.disconnect(); watcher.connect();
    assert.ok((await watcher.ask('join', { code: created.code, token: joined.token })).ok);
    await until(() => watcher.state?.gamePaused);
    assert.deepEqual(host.state.g, before);
    assert.ok((await host.ask('gamePause', { paused: false })).ok);
    assert.ok((await host.ask('bet', { amount: 10 })).ok);
    await until(() => host.state?.g?.step !== 'bet');
  } finally {
    host.disconnect(); watcher.disconnect();
  }
});
