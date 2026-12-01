import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, renameSync, rmdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeAccountRoomState } from '../server/room-store.js';
import { startServer, savedRooms } from './helpers/server.js';
import { cookieBrowser, savedJson } from './helpers/http.js';
import { connected, socketClients, until } from './helpers/socket.js';

test('room checkpoints advance only after accounts and rooms were saved, including retry', () => {
  const accountError = new Error('test account write failed'), roomError = new Error('test room write failed');
  const room = { lastSnapshot: { revision: 1 } }, calls = [];
  let fail = 'accounts';
  const accounts = { save(options) { calls.push(['accounts', options]); if (fail === 'accounts') throw accountError; } };
  const rooms = { writeSnapshots(snapshots) { calls.push(['rooms', snapshots]); if (fail === 'rooms') throw roomError; } };
  const persist = () => writeAccountRoomState(accounts, rooms, [room], () => ({ revision: 2 }));
  assert.throws(persist, accountError);
  assert.deepEqual(calls.splice(0), [['accounts', { flush: true }]]);
  assert.equal(room.lastSnapshot.revision, 1);
  fail = 'rooms';
  assert.throws(persist, roomError);
  assert.deepEqual(calls.splice(0), [['accounts', { flush: true }], ['rooms', [{ revision: 2 }]]]);
  assert.equal(room.lastSnapshot.revision, 1);
  fail = null;
  persist();
  assert.deepEqual(calls, [['accounts', { flush: true }], ['rooms', [{ revision: 2 }]]]);
  assert.equal(room.lastSnapshot.revision, 2);
});

for (const mode of ['missing', 'invalid', 'partial']) {
  test('unresolved account binding stays locked across saves and restarts (' + mode + ')', async t => {
    let server = await startServer({ env: { ADMIN_PASSWORD: 'fixture-admin' } });
    const url = () => server.url;
    const client = socketClients(url);
    t.after(async () => { client.closeAll(); await server.stop({ keepData: false }); });
    const connect = async (browser) => {
      const socket = client(browser ? { headers: { cookie: browser.header() } } : {});
      await connected(socket);
      return socket;
    };
    const owner = cookieBrowser(url), second = cookieBrowser(url), admin = cookieBrowser(url);
    const enter = async browser => { assert.equal((await browser.get('/')).status, 200); return connect(browser); };
    const readAdmin = () => admin.json('/admin/api/status');
    const loginAdmin = async () => assert.equal((await admin.post('/admin/api/login', { password: 'fixture-admin' })).status, 200);

    const leader = await enter(owner);
    const created = await leader.ask('create', { game: 'maumau', name: 'Sitzinhaber' });
    assert.equal(created.ok, true);
    assert.equal((await leader.ask('sit')).ok, true);
    const roomCode = created.code;
    const attached = room => room.code === roomCode && room.seats?.length && Object.keys(room.playerAccounts || {}).length === 1;
    const [initial] = (await savedRooms(server.dataDir, list => list.some(attached))).filter(attached);
    const [playerId, reference] = Object.entries(initial.playerAccounts)[0];
    const accountFile = join(server.dataDir, 'accounts.json'), accountCopy = join(server.dataDir, 'accounts-fixture-copy.json');
    assert.ok(JSON.parse(readFileSync(accountFile, 'utf8')).accounts[reference]);

    const replaceAccountFile = async () => {
      await server.stop({ keepData: true });
      client.closeAll();
      const checkpoint = JSON.parse(readFileSync(join(server.dataDir, 'rooms.json'), 'utf8'));
      assert.ok(checkpoint.some(attached), 'the bound room must still exist before replacing the account file');
      if (mode === 'missing') renameSync(accountFile, accountCopy);
      else {
        writeFileSync(accountCopy, readFileSync(accountFile));
        if (mode === 'invalid') writeFileSync(accountFile, '{invalid JSON');
        else writeFileSync(accountFile, JSON.stringify({ schemaVersion: 1, accounts: { [reference]: {} } }));
      }
      server = await startServer({ dataDir: server.dataDir, env: { ADMIN_PASSWORD: 'fixture-admin' } });
    };
    await replaceAccountFile();
    const unauth = cookieBrowser(url);
    assert.equal((await unauth.get('/admin/api/status')).status, 401);
    await loginAdmin();
    const restored = (await readAdmin()).rooms.find(room => room.code === roomCode);
    assert.ok(restored, 'the isolated room must restore before testing the blocked seat');
    const { blockedSeats } = restored;
    assert.equal(blockedSeats.length, 1);
    assert.deepEqual(blockedSeats[0], { id: playerId, name: 'Sitzinhaber', seat: 1, detectedAt: blockedSeats[0].detectedAt });
    assert.ok(blockedSeats[0].detectedAt > 0);
    const quiet = await connect(), another = await enter(second);
    for (const socket of [quiet, another]) {
      const resume = await socket.ask('join', { code: roomCode, token: created.token });
      assert.equal(resume.ok, false);
      assert.match(resume.error, /nicht wiederaufgenommen/);
    }
    const observation = await readAdmin();
    assert.equal(observation.log.filter(e => e.action === 'Kontobindung nicht auflösbar').length, 1);
    const json = JSON.stringify(observation);
    assert.ok(!json.includes(created.token) && !json.includes(reference));

    const newRoom = await another.ask('create', { game: 'maumau', name: 'Zweiter Tisch' });
    assert.equal(newRoom.ok, true);
    const stored = await savedRooms(server.dataDir, list => list.some(r => r.code === newRoom.code));
    assert.deepEqual(stored.find(r => r.code === roomCode).playerAccounts, initial.playerAccounts);
    client.closeAll();
    server = await server.restart();
    const afterRestart = await connect();
    assert.equal((await afterRestart.ask('join', { code: roomCode, token: created.token })).ok, false);
    await loginAdmin();
    assert.equal((await readAdmin()).rooms.find(r => r.code === roomCode).blockedSeats[0].id, playerId);

    if (mode !== 'invalid') {
      client.closeAll();
      await server.stop({ keepData: true });
      writeFileSync(accountFile, readFileSync(accountCopy));
      server = await startServer({ dataDir: server.dataDir, env: { ADMIN_PASSWORD: 'fixture-admin' } });
      const recovered = await connect(owner);
      const resume = await recovered.ask('join', { code: roomCode, token: created.token });
      assert.equal(resume.ok, true);
      assert.equal(resume.token, created.token);
      assert.equal((await readAdmin()).rooms.find(r => r.code === roomCode).blockedSeats, undefined);
      const withoutAccount = await connect();
      assert.equal((await withoutAccount.ask('join', { code: roomCode, token: created.token })).token, created.token);
    } else {
      const path = '/admin/api/rooms/' + roomCode + '/blocked-seat/remove';
      assert.equal((await unauth.post(path, { id: playerId })).status, 401);
      assert.equal((await admin.post(path, { id: playerId })).status, 200);
      assert.equal((await admin.post(path, { id: playerId })).status, 404);
      const fresh = await afterRestart.ask('join', { code: roomCode, name: 'Neuer Teilnehmer' });
      assert.equal(fresh.ok, true);
      assert.notEqual(fresh.token, created.token);
      const old = await connect();
      assert.equal((await old.ask('join', { code: roomCode, token: created.token })).ok, false);
      const afterRemoval = await savedRooms(server.dataDir, list => list.some(r => r.code === roomCode && r.players.some(p => p.name === 'Neuer Teilnehmer')));
      assert.ok(!afterRemoval.find(r => r.code === roomCode).players.some(p => p.id === playerId));
    }
  });
}

test('a failed account write leaves the room pending and retries without a new action', async t => {
  const server = await startServer({ env: { ADMIN_PASSWORD: 'fixture-admin' } });
  const client = socketClients(server.url);
  t.after(async () => { client.closeAll(); await server.stop(); });
  const anonymous = client();
  await connected(anonymous);
  const old = await anonymous.ask('create', { game: 'maumau', name: 'Alter Stand' });
  assert.equal(old.ok, true);
  await savedRooms(server.dataDir, list => list.some(room => room.code === old.code));

  const obstruction = join(server.dataDir, 'accounts.json.tmp');
  mkdirSync(obstruction);
  const admin = cookieBrowser(server.url);
  assert.equal((await admin.post('/admin/api/login', { password: 'fixture-admin' })).status, 200);
  const owner = cookieBrowser(server.url);
  assert.equal((await owner.get('/')).status, 200);
  const socket = client({ headers: { cookie: owner.header() } });
  await connected(socket);
  const fresh = await socket.ask('create', { game: 'maumau', name: 'Neuer Stand' });
  assert.equal(fresh.ok, true);

  const observed = await savedJson(server.dataDir, 'admin-log.json', entries =>
    entries.some(entry => entry.action === 'Spielstand nicht vollständig gespeichert'));
  assert.equal(observed.filter(entry => entry.action === 'Spielstand nicht vollständig gespeichert').length, 1);
  assert.deepEqual(JSON.parse(readFileSync(join(server.dataDir, 'rooms.json'), 'utf8')).map(room => room.code), [old.code]);

  rmdirSync(obstruction);
  const list = await savedRooms(server.dataDir, rooms => rooms.some(room => room.code === fresh.code));
  const [reference] = Object.values(list.find(room => room.code === fresh.code).playerAccounts);
  assert.ok(JSON.parse(readFileSync(join(server.dataDir, 'accounts.json'), 'utf8')).accounts[reference]);
});

test('a finished poker hand with a blocked participant receives no aggregate, ranked or achievement credit', async t => {
  let server = await startServer({ env: { ADMIN_PASSWORD: 'fixture-admin' } });
  const client = socketClients(() => server.url);
  t.after(async () => { client.closeAll(); await server.stop({ keepData: false }); });
  const host = client();
  await connected(host);
  const created = await host.ask('create', { game: 'poker', name: 'Testhost', settings: { autoNext: false, turnTime: 0 } });
  assert.equal(created.ok, true);
  assert.equal((await host.ask('sit', { seat: 0 })).ok, true);
  const browser = cookieBrowser(() => server.url);
  assert.equal((await browser.get('/')).status, 200);
  const participant = client({ headers: { cookie: browser.header() } });
  await connected(participant);
  const joined = await participant.ask('join', { code: created.code, name: 'Blockierter Sitz' });
  assert.equal(joined.ok, true);
  assert.equal((await participant.ask('sit', { seat: 1 })).ok, true);
  const saved = await savedRooms(server.dataDir, rooms => rooms.some(room =>
    room.code === created.code && room.players.filter(player => Number.isInteger(player.seat)).length === 2));
  const [missing] = Object.values(saved.find(room => room.code === created.code).playerAccounts);
  client.closeAll();
  await server.stop({ keepData: true });
  const accountFile = join(server.dataDir, 'accounts.json');
  renameSync(accountFile, join(server.dataDir, 'accounts-fixture-copy.json'));
  server = await startServer({ dataDir: server.dataDir, env: { ADMIN_PASSWORD: 'fixture-admin' } });
  const returnHost = client();
  await connected(returnHost);
  assert.equal((await returnHost.ask('join', { code: created.code, token: created.token })).ok, true);
  assert.equal((await returnHost.ask('start')).ok, true);
  await until(() => returnHost.state?.hand && !returnHost.state.hand.done);
  const blocked = returnHost.state.seats[1].id;
  assert.equal((await returnHost.ask('kick', { id: blocked })).ok, true);
  await until(() => returnHost.state?.hand?.done);
  assert.ok(returnHost.state.hand.result);
  const admin = cookieBrowser(() => server.url);
  assert.equal((await admin.post('/admin/api/login', { password: 'fixture-admin' })).status, 200);
  const rounds = await admin.json('/admin/api/rounds?game=poker');
  assert.deepEqual(rounds.items, []);
  const leaderboard = await admin.json('/admin/api/leaderboard?game=poker');
  assert.deepEqual(leaderboard.rows, []);
  const detail = await admin.json('/api/achievements?name=Blockierter%20Sitz');
  assert.ok(!detail.badges.some(badge => badge.unlocked));
  const discarded = await savedRooms(server.dataDir, rooms => rooms.some(room =>
    room.code === created.code && !Object.values(room.playerAccounts).includes(missing)));
  assert.ok(!discarded.find(room => room.code === created.code).players.some(player => player.id === blocked));
});
