// Verlauf: Kategorien für die Filter, Hände als Gruppen, 500 Hände, übersteht einen Neustart.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Room, HISTORY_HANDS } from '../games/poker/room.js';
import { startServer, savedRooms } from './helpers/server.js';
import { socketClients, until } from './helpers/socket.js';

function room(names = ['Anna', 'Ben']) {
  const r = new Room('TESTX', { autoNext: false, turnTime: 0 }, () => {});
  const ids = names.map((n, i) => { const p = r.addPlayer(n, null); r.sit(p.id, i); return p.id; });
  return { r, ids };
}
const turn = (r) => r.playerAt(r.table.hand.toAct);
const stop = (r) => { r.clock.clearTimeout(r.turnTimer); r.clock.clearTimeout(r.nextTimer); r.clock.clearTimeout(r.nudgeTimer); };

test('Einträge haben Kategorie und Hand', () => {
  const { r, ids } = room();
  r.start(ids[0]);
  while (r.handRunning) { const L = r.table.legal(r.table.hand.toAct); r.act(turn(r).id, { type: L.canCheck ? 'check' : 'call' }); }
  r.react(ids[1], 'GG');
  const by = (cat) => r.log.filter((e) => e.cat === cat);
  assert.ok(r.log.some((e) => e.cat === 'hand' && e.text === 'Hand #1' && e.hand === 1));
  assert.ok(by('system').some((e) => e.text === 'Anna ist da' && e.hand === 0), 'vor der ersten Hand');
  assert.ok(by('action').some((e) => /zahlt Big Blind/.test(e.text)));
  assert.ok(by('action').some((e) => /checkt|callt/.test(e.text)));
  assert.deepEqual(by('cards').map((e) => e.text.split(':')[0]), ['Flop', 'Turn', 'River']);
  assert.ok(by('win').some((e) => / (gewinnt|teilen sich) /.test(e.text)));
  assert.deepEqual(by('react').map((e) => e.text), ['Ben: GG']);
  // Nummern steigen lückenlos, historyAfter liefert nur Neues
  r.log.forEach((e, i) => assert.equal(e.n, i + 1));
  const last = r.logSeq;
  r.say('noch was');
  assert.deepEqual(r.historyAfter(last).map((e) => e.text), ['noch was']);
  assert.equal(r.historyAfter(0).length, r.log.length);
  stop(r);
});

test(`Verlauf behält die letzten ${HISTORY_HANDS} Hände`, () => {
  const { r, ids } = room();
  r.start(ids[0]);
  for (let k = 0; k < HISTORY_HANDS + 30; k++) {
    while (r.handRunning) r.act(turn(r).id, { type: 'fold' });
    r.nextHand(ids[0]);
  }
  const no = r.table.handNo;
  assert.equal(no, HISTORY_HANDS + 31);
  assert.ok(r.log[0].hand >= no - HISTORY_HANDS + 1, 'älteste Hand: ' + r.log[0].hand);
  assert.ok(r.log.some((e) => e.text === `Hand #${no - HISTORY_HANDS + 1}`), 'Hand am Rand des Fensters noch da');
  assert.ok(!r.log.some((e) => e.text === 'Hand #1'));
  stop(r);
});

test('Alter Spielstand: Einträge ohne Nummer und Kategorie werden übernommen', () => {
  const r = Room.restore({
    code: 'ALTE1', settings: {}, hostId: 'a', button: 0, handNo: 4, players: [],
    log: [{ text: 'Hand #4', kind: 'hand' }, { text: 'Anna gewinnt 200', kind: 'win' }, { text: 'Anna setzt 100', kind: 'bet' }],
  }, () => {});
  assert.deepEqual(r.log.slice(0, 3).map((e) => [e.n, e.cat, e.hand]), [[1, 'hand', 4], [2, 'win', 4], [3, 'action', 4]]);
  assert.equal(r.log.at(-1).text, 'Server neu gestartet – Host startet weiter');
  assert.equal(r.logSeq, 4);
});

// ---------- Mit Server: ganzer Verlauf auf Anfrage, übersteht einen Neustart ----------
let server;
before(async () => { server = await startServer({ prefix: 'poker-hist-' }); });
after(() => server.stop());
const client = socketClients(() => server.url); // nach dem Neustart neuer Port
after(() => client.closeAll());

test('Ganzer Verlauf per „history“, auch nach einem Neustart', async () => {
  const a = client(); const b = client();
  const c = await a.ask('create', { name: 'Anna', settings: { autoNext: false } });
  assert.ok(c.ok, c.error);
  const j = await b.ask('join', { code: c.code, name: 'Ben' });
  assert.ok(j.ok, j.error);
  assert.ok((await a.ask('sit', { seat: 0 })).ok); assert.ok((await b.ask('sit', { seat: 1 })).ok);
  assert.ok((await a.ask('start')).ok);
  for (const s of [a, b]) s.emit('react', { text: 'GG' });
  // Reaktionen haben keine Antwort – warten, bis beide im Verlauf stehen (sonst zählt der Test unten falsch)
  await until(() => (a.state?.log || []).filter((l) => l.cat === 'react').length === 2);
  await until(() => a.state?.legal || b.state?.legal);
  const actor = a.state.legal ? a : b;
  await actor.ask('action', { type: 'fold', id: 'x1' });
  await until(() => a.state.hand.done);
  const all = await a.ask('history', { after: 0 });
  assert.ok(all.ok);
  assert.ok(all.entries.some((e) => e.text === 'Hand #1'));
  assert.ok(all.entries.some((e) => e.cat === 'react'));
  assert.equal(all.seq, all.entries.at(-1).n);
  const later = await a.ask('history', { after: all.seq - 2 });
  assert.equal(later.entries.length, 2);
  // Ein Fremder ohne Tisch bekommt nichts
  const x = client();
  assert.equal((await x.ask('history', {})).ok, false);
  // Existing files can still contain a snapshot from before Ben joined or the
  // hand ended. Wait for the completed debounced save, not an arbitrary delay.
  const historySaved = () => { try { return JSON.parse(readFileSync(join(server.dataDir, `history-${c.code}.json`), 'utf8')).some((e) => e.cat === 'win'); } catch { return false; } };
  await savedRooms(server.dataDir, (rooms) => {
    const saved = rooms.find((r) => r.code === c.code);
    return saved?.handNo === 1 && saved.players.some((p) => p.token === j.token) && historySaved();
  }, { message: 'Tisch und Verlauf werden nicht gespeichert' });
  for (const s of [a, b, x]) s.disconnect();
  // Neustart mit denselben Daten: wartet auf das Prozessende, der neue Server bekommt einen freien Port
  server = await server.restart();
  const again = client();
  const joined = await again.ask('join', { code: c.code, token: j.token });
  assert.equal(joined.ok, true, joined.error);
  const back = await again.ask('history', { after: 0 });
  assert.ok(back.entries.some((e) => e.text === 'Hand #1'), 'Verlauf ist noch da');
  assert.ok(back.entries.some((e) => /gewinnt/.test(e.text)));
  assert.ok(back.entries.slice(-3).some((e) => e.text === 'Ben ist wieder online'));
  again.disconnect();
});
