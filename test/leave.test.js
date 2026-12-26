// Raum verlassen: „Platz behalten“ (park) und „Tisch verlassen“ (leave) – mit und ohne laufende Runde, letzter Spieler schließt den Raum.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { startServer } from './helpers/server.js';
import { socketClients, until } from './helpers/socket.js';

let server, URL;
before(async () => { server = await startServer({ prefix: 'poker-leave-' }); URL = server.url; });
after(() => server.stop());
const client = socketClients(() => URL);
after(() => client.closeAll());
const peek = (c, t) => c.ask('peek', { code: t.code, token: t.token });

async function table(game = 'maumau', names = ['Anna', 'Ben']) {
  const cs = names.map(() => client());
  const t = await cs[0].ask('create', { game, name: names[0] });
  assert.ok(t.ok);
  const joins = [t];
  for (let i = 1; i < cs.length; i++) { const j = await cs[i].ask('join', { code: t.code, name: names[i] }); assert.ok(j.ok); joins.push(j); }
  for (const c of cs) await c.ask('sit');
  return { cs, code: t.code, joins };
}

test('Platz behalten: der Spieler ist offline, der Tisch bleibt auffindbar, mit Token geht es zurück', async () => {
  const { cs: [a, b], code, joins } = await table();
  const r = await b.ask('park');
  assert.ok(r.ok);
  await until(() => a.state?.players.find((p) => p.name === 'Ben')?.connected === false);
  assert.equal((await peek(b, joins[1])).found, true, 'Weiterspielen zeigt den Tisch');
  const back = await b.ask('join', { code, token: joins[1].token });
  assert.ok(back.ok);
  await until(() => a.state?.players.find((p) => p.name === 'Ben')?.connected === true);
});

test('Direkt an einen anderen Tisch, ohne sich abzumelden: Am ersten bleibt kein besetzter Platz zurück', async () => {
  for (const [how, next] of [['eröffnen', { event: 'create', data: { game: 'kniffel', name: 'Ben' } }], ['beitreten', { event: 'join', data: { name: 'Ben' } }]]) {
    const { cs: [a, b], joins } = await table(), ben = () => a.state?.players.find((p) => p.name === 'Ben');
    if (next.event === 'join') next.data.code = (await client().ask('create', { game: 'kniffel', name: 'Cara' })).code;
    await until(() => ben()?.connected);
    assert.ok((await b.ask(next.event, next.data)).ok, how);
    await until(() => ben()?.connected === false);
    assert.equal(b.state.game, 'kniffel', `${how}: Er sieht nur noch den neuen Tisch`);
    assert.equal((await peek(client(), joins[1])).found, true, 'zurück geht es mit „Weiterspielen“');
    b.disconnect(); await a.ask('leave');
  }
});

// Beim Poker führt das Spiel den Entfernten bis zum Ende der Hand mit, bei Mau-Mau ist er gleich weg
for (const game of ['poker', 'maumau']) test(`Vom Tisch entfernt (${game}): Man erfährt es sofort und bekommt von dort nichts mehr, auch an einem anderen Tisch nicht`, async () => {
  const [a, b, c] = ['Anna', 'Ben', 'Cara'].map(() => client()), { code } = await a.ask('create', { game, name: 'Anna', settings: game === 'poker' ? { autoNext: false, turnTime: 0 } : {} });
  await b.ask('join', { code, name: 'Ben' }); await c.ask('join', { code, name: 'Cara' });
  for (const [seat, player] of [a, b, c].entries()) assert.ok((await player.ask('sit', { seat })).ok);
  assert.ok((await a.ask('start')).ok); await until(() => (game === 'poker' ? b.state?.hand : b.state?.phase === 'playing'));
  const heard = []; for (const event of ['kicked', 'closed']) b.on(event, () => heard.push(event)); b.on('state', (state) => heard.push(state.game));
  assert.ok((await a.ask('kick', { id: b.state.you.id })).ok);
  assert.ok((await a.ask('unlisted', { value: true })).ok); await until(() => c.state.unlisted);
  assert.ok((await b.ask('create', { game: 'kniffel', name: 'Ben' })).ok);
  assert.deepEqual(heard, ['kicked', 'kniffel']);
  assert.ok((await a.ask('closeTable')).ok);
  assert.ok((await b.ask('sit')).ok, 'sein neuer Platz bleibt');
  assert.deepEqual([...new Set(heard)], ['kicked', 'kniffel']);
});

test('Tisch verlassen ohne laufende Runde: Platz ist frei, Tisch bleibt für die anderen', async () => {
  const { cs: [a, b], code, joins } = await table();
  const r = await b.ask('leave');
  assert.ok(r.ok);
  await until(() => !a.state?.players.some((p) => p.name === 'Ben'));
  assert.equal((await peek(b, joins[1])).found, false, 'kein Weiterspielen mehr');
  const again = await client().ask('join', { code, name: 'Cleo' });
  assert.ok(again.ok);
});

test('Tisch verlassen in laufender Runde: Runde läuft für die anderen weiter', async () => {
  const { cs: [a, b, c] } = await table('maumau', ['Anna', 'Ben', 'Cara']);
  await a.ask('start');
  await until(() => a.state?.phase === 'playing');
  const r = await b.ask('leave');
  assert.ok(r.ok);
  await until(() => !a.state?.players.some((p) => p.name === 'Ben'));
  assert.equal(a.state.phase, 'playing');
  assert.ok(c.state);
});

test('Host verlässt den Tisch: die Host-Rolle geht an den Nächsten', async () => {
  const { cs: [a, b] } = await table();
  await a.ask('leave');
  await until(() => b.state?.players.find((p) => p.name === 'Ben')?.isHost);
});

test('Allein am Tisch: Verlassen schließt den Raum sofort, der Code ist danach ungültig', async () => {
  const c = client();
  const t = await c.ask('create', { game: 'maumau', name: 'Solo' });
  await c.ask('sit');
  assert.ok((await c.ask('leave')).ok);
  const j = await client().ask('join', { code: t.code, name: 'Neu' });
  assert.equal(j.ok, false);
});

test('Alle anderen sind offline: Verlassen schließt den Raum', async () => {
  const { cs: [a, b], code } = await table();
  await b.ask('park');
  await until(() => a.state?.players.find((p) => p.name === 'Ben')?.connected === false);
  assert.ok((await a.ask('leave')).ok);
  const j = await client().ask('join', { code, name: 'Neu' });
  assert.equal(j.ok, false);
});

test('Weiterspielen erscheint nach Platz behalten und verschwindet nach Verlassen', async () => {
  const { cs: [, b], joins } = await table();
  await b.ask('park');
  assert.equal((await peek(client(), joins[1])).found, true);
  await b.ask('join', { code: joins[1].code, token: joins[1].token });
  await b.ask('leave');
  assert.equal((await peek(client(), joins[1])).found, false);
});
