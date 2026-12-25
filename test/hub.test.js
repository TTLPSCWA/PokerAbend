// Startseite (Hub): Namensvorschlag beim Beitreten, offene Tische (ohne Geheimes), Beitritt per Klick.
import { test, before, after } from 'node:test';
import { restored } from '../public/message.js';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { startServer, savedRooms } from './helpers/server.js';
import { socketClients, wait, until } from './helpers/socket.js';

let server, URL;
before(async () => { server = await startServer({ prefix: 'poker-hub-' }); URL = server.url; });
after(() => server.stop());

const connect = socketClients(() => URL);
function client() {
  const s = connect();
  s.lobby = null; s.lobbyCount = 0;
  s.on('lobby', (l) => { s.lobby = l; s.lobbyCount++; });
  return s;
}
after(() => connect.closeAll());

test('Name am Tisch vergeben: der Server schlägt einen freien vor („Tobi 2“), statt nur abzulehnen', async () => {
  const a = client(); const b = client(); const c = client();
  const t = await a.ask('create', { game: 'maumau', name: 'Tobi' });
  assert.ok(t.ok);
  const r1 = await b.ask('join', { code: t.code, name: 'tobi' }); // Groß/Klein egal
  assert.equal(r1.ok, false);
  assert.equal(r1.suggestion, 'tobi 2');
  assert.match(r1.error, /vergeben/);
  const r2 = await b.ask('join', { code: t.code, name: r1.suggestion });
  assert.ok(r2.ok);
  const r3 = await c.ask('join', { code: t.code, name: 'Tobi' });
  assert.equal(r3.suggestion, 'Tobi 3', 'zählt hoch, bis frei');
});

test('Namensvorschlag: höchstens 16 Zeichen, auch bei langen Namen', () => {
  const r = GAMES.maumau.create('NAMEN', {}, () => {});
  r.addPlayer('Abcdefghijklmnop', null); // 16 Zeichen
  assert.throws(() => r.addPlayer('abcdefghijklmnop', null), (e) => e.extra.suggestion === 'abcdefghijklmn 2' && e.extra.suggestion.length <= 16);
  assert.equal(r.uniqueName('Abcdefghijklmnop'), 'Abcdefghijklmn 2');
  r.dispose();
});

// ---------- Offene Tische ----------
const KEYS = ['category', 'code', 'game', 'gameName', 'host', 'max', 'seats', 'status', 'watchers'];
/** Felder eines Tischs. Dazu kommt m, die Vorlage zu status für die englische Seite, wenn der Satz Werte enthält. */
const fields = (table) => Object.keys(table).filter((key) => key !== 'm').sort();
test('Liste der offenen Tische: nur Unbedenkliches – keine Tokens, IDs, Karten oder Spielstände', async () => {
  const sub = client();
  const a = client(); const b = client(); const c = client();
  const t1 = await a.ask('create', { game: 'maumau', name: 'Anna', avatar: '🐻' });
  const t2 = await b.ask('create', { game: 'poker', name: 'Ben', avatar: '🦊', settings: {} });
  await c.ask('join', { code: t1.code, name: 'Cara' });
  await a.ask('sit'); await c.ask('sit');
  await a.ask('start'); // Karten sind verteilt
  const r = await sub.ask('lobby');
  assert.ok(r.ok);
  const tables = r.tables.filter((t) => [t1.code, t2.code].includes(t.code));
  assert.equal(tables.length, 2);
  for (const t of tables) assert.deepEqual(fields(t), KEYS, 'genau diese Felder');
  for (const { status, m } of tables) if (m) assert.deepEqual(restored({ text: status, m }), { text: status, m }, 'die Vorlage verrät nicht mehr als der Satz');
  const json = JSON.stringify(r.tables);
  for (const secret of [t1.token, t2.token, a.state.you.id, '"hand"', '"cards"', '"token"', '"socketId"', '"hands"', '"deck"']) assert.ok(!json.includes(secret), `Liste verrät ${secret}`);
  const mau = tables.find((t) => t.code === t1.code);
  assert.deepEqual(mau.seats.map((s) => s.name).sort(), ['Anna', 'Cara']);
  assert.equal(mau.max, 8);
  assert.equal(mau.host.name, 'Anna');
  assert.equal(mau.gameName, 'Mau-Mau');
  assert.match(mau.status, /Runde #1 läuft/);
  assert.equal(tables.find((t) => t.code === t2.code).max, 9);
  for (const s of mau.seats) assert.deepEqual(Object.keys(s).sort(), ['avatar', 'bot', 'name']);
});

test('Private Tische fehlen in der Liste; nur der Host darf den Schalter umlegen; Änderung kommt live', async () => {
  const sub = client(); const host = client(); const other = client();
  const t = await host.ask('create', { game: 'muehle', name: 'Hanna' });
  await other.ask('join', { code: t.code, name: 'Otto' });
  const first = await sub.ask('lobby');
  assert.ok(first.tables.some((x) => x.code === t.code), 'öffentlich');
  assert.equal((await other.ask('unlisted', { value: true })).ok, false, 'kein Host');
  sub.lobby = null; sub.lobbyCount = 0;
  assert.ok((await host.ask('unlisted', { value: true })).ok);
  await until(() => host.state?.unlisted === true);
  await until(() => sub.lobby, 3000);
  assert.ok(!sub.lobby.some((x) => x.code === t.code), 'privat: weg aus der Liste');
  assert.ok((await sub.ask('lobby')).tables.every((x) => x.code !== t.code));
  assert.ok((await client().ask('join', { code: t.code, name: 'Paul' })).ok, 'Beitritt per Code geht weiter');
  sub.lobby = null;
  await host.ask('unlisted', { value: false });
  await until(() => sub.lobby, 3000);
  assert.ok(sub.lobby.some((x) => x.code === t.code), 'wieder sichtbar');
});

test('Live-Aktualisierung höchstens einmal pro Sekunde, auch bei vielen Änderungen', async () => {
  const sub = client();
  await sub.ask('lobby');
  sub.lobbyCount = 0;
  const hosts = [];
  for (let i = 0; i < 6; i++) { const h = client(); await h.ask('create', { game: 'kniffel', name: 'Host' + i }); hosts.push(h); }
  await until(() => sub.lobbyCount >= 1, 3000);
  await wait(1300); // bewusst feste Zeit (Negativnachweis): über den Sekundentakt hinaus kommt nichts mehr nach
  assert.ok(sub.lobbyCount <= 2, `${sub.lobbyCount} Meldungen für 6 neue Tische (gedrosselt)`);
  assert.ok(sub.lobby.filter((t) => t.gameName === 'Kniffel').length >= 6);
  sub.lobby = null;
  hosts[0].close(); // der einzige Mensch geht
  await until(() => sub.lobby, 3000);
  assert.equal(sub.lobby.filter((t) => t.gameName === 'Kniffel').length, hosts.length - 1, 'ohne Menschen online fehlt der Tisch');
});

test('Beitritt per Klick: ohne Code-Eingabe, mit Profil; Platz einnehmen; Namensvorschlag', async () => {
  const host = client(); const guest = client(); const guest2 = client();
  const t = await host.ask('create', { game: 'viergewinnt', name: 'Hella' });
  const list = (await guest.ask('lobby')).tables;
  const row = list.find((x) => x.code === t.code);
  assert.ok(row);
  const j = await guest.ask('join', { code: row.code, name: 'Gina', avatar: '🐸' });
  assert.ok(j.ok);
  assert.ok((await guest.ask('sit')).ok, 'Dazusetzen');
  await until(() => guest.state?.players.some((p) => p.name === 'Gina' && p.seated));
  const j2 = await guest2.ask('join', { code: row.code, name: 'Gina' });
  assert.equal(j2.suggestion, 'Gina 2');
});

test('„Weiterspielen“: peek liefert den Tisch nur mit gültigem Token – auch private', async () => {
  const host = client(); const x = client();
  const t = await host.ask('create', { game: 'schocken', name: 'Hugo' });
  await host.ask('unlisted', { value: true });
  const mine = await x.ask('peek', { code: t.code, token: t.token });
  assert.equal(mine.found, true);
  assert.equal(mine.gameName, 'Schocken');
  assert.deepEqual(fields(mine).filter((k) => !['ok', 'found'].includes(k)), KEYS);
  assert.ok(!JSON.stringify(mine).includes(t.token));
  assert.equal((await x.ask('peek', { code: t.code, token: 'falsch' })).found, false);
  assert.equal((await x.ask('peek', { code: 'ZZZZZ', token: t.token })).found, false);
  assert.equal((await x.ask('peek', { code: t.code })).found, false);
});

test('Rate-Limit: Dauerfeuer auf die Liste wird gebremst', async () => {
  const s = client();
  const answers = await Promise.all(Array.from({ length: 80 }, () => s.ask('lobby')));
  assert.ok(answers.some((a) => a.ok === false && /Langsam/.test(a.error)), 'zu viele Anfragen abgelehnt');
});

test('Privat-Schalter übersteht einen Neustart; Spielwechsel behält ihn', async () => {
  let p = await startServer({ prefix: 'poker-hub2-', env: { CREATE_LIMIT: '6' } });
  const connect = socketClients(() => p.url);
  const host = connect();
  const t = await host.ask('create', { game: 'maumau', name: 'Rita' });
  await host.ask('unlisted', { value: true });
  await host.ask('switchGame', { game: 'farbenchaos' });
  // Speichern ist verzögert: auf den gespeicherten Stand warten statt auf eine feste Zeit
  await savedRooms(p.dataDir, (rooms) => rooms.some((r) => r.code === t.code && r.game === 'farbenchaos' && r.unlisted === true));
  host.close();
  p = await p.restart(); // wartet auf das Prozessende, dann Start mit denselben Daten
  try {
    const sub = connect();
    const r = await sub.ask('lobby');
    assert.ok(r.tables.every((x) => x.code !== t.code), 'privat und ohne Menschen: nicht in der Liste');
    const back = connect();
    const j = await back.ask('join', { code: t.code, name: 'Rita', token: t.token });
    assert.ok(j.ok, 'wiedererkannt');
    assert.equal(j.game, 'farbenchaos');
    await until(() => back.state);
    assert.equal(back.state.unlisted, true, 'bleibt privat');
    const watcher = connect();
    assert.ok((await watcher.ask('lobby')).tables.every((x) => x.code !== t.code), 'auch mit Mensch online nicht gelistet');
    connect.closeAll();
  } finally { connect.closeAll(); await p.stop(); }
});

// ---------- Spielmetadaten für die Spieleliste ----------
import { gameList, PLANNED } from '../games/index.js';
test('Jedes Spiel bringt Spielerzahl, Dauer und Spielbild mit – passend zu den Regeln des Raums', () => {
  for (const g of gameList()) {
    assert.ok(Number.isInteger(g.minPlayers) && Number.isInteger(g.maxPlayers) && g.minPlayers >= 1 && g.minPlayers <= g.maxPlayers, `${g.id}: Spielerzahl`);
    assert.ok(Number.isInteger(g.duration) && g.duration > 0 && g.duration <= 180, `${g.id}: Dauer`);
    assert.match(g.art, /^<svg class="game-art" viewBox="0 0 [1-9]\d{0,3} [1-9]\d{0,3}"[^>]*>.*<\/svg>$/s, `${g.id}: Spielbild`);
    assert.ok(!/<script|on\w+=|href=|<image|<foreignObject/i.test(g.art), `${g.id}: Spielbild ohne Skripte und externe Bilder`);
    // stimmt mit dem Raum überein (Poker: Plätze am Tisch)
    const r = GAMES[g.id].create('META', {}, () => {});
    const [lo, hi] = ['poker', 'omaha'].includes(g.id) ? [2, r.settings.maxPlayers] : [r.opts.minPlayers, r.opts.maxPlayers];
    assert.equal(g.maxPlayers, hi, `${g.id}: maxPlayers`);
    assert.equal(g.minPlayers, lo, `${g.id}: minPlayers`);
    r.dispose();
  }
});


// ---------- Geplante Spiele (Backlog) ----------
test('Geplante Spiele und Funktionen lassen sich nicht hosten oder auswählen; /me liefert nur Spiele, ohne Funktionen', async () => {
  const c = client();
  const games = PLANNED.filter((e) => e.type !== 'feature');
  const features = PLANNED.filter((e) => e.type === 'feature');
  for (const e of [games[0], games.at(-1), features[0], features.at(-1)].filter(Boolean)) {
    const r = await c.ask('create', { game: e.id, name: 'Test' });
    assert.equal(r.ok, false, `${e.id} lässt sich hosten`);
    assert.match(r.error, /noch nicht|Liste der geplanten/, e.id);
  }
  assert.match((await c.ask('create', { game: 'gibt-es-nicht', name: 'Test' })).error, /gibt es nicht/, 'unbekannt bleibt unbekannt');
  // Spielwechsel zu einem geplanten Spiel
  const host = client();
  await host.ask('create', { game: 'maumau', name: 'Hella' });
  const pending = games[0] ?? features[0];
  const sw = await host.ask('switchGame', { game: pending?.id || 'party-brett' });
  assert.equal(sw.ok, false);
  assert.match(sw.error, pending ? /noch nicht/ : /gibt es nicht/);
  // Completed room options/programs must never become independently hostable games.
  for (const id of ['party-brett','modifikatoren','chaos-modus','survival-abend']) assert.equal((await c.ask('create', { game: id, name: 'Test' })).ok, false);
  // Die Startseite bekommt Spiele (mit Status), aber keine Funktionen
  const me = await (await fetch(URL + '/me')).json();
  assert.equal(me.planned.length, games.length);
  assert.ok(me.planned.every((p) => p.type !== 'feature' && ['next', 'planned'].includes(p.status) && Array.isArray(p.rules)));
  assert.ok(!me.planned.some((p) => features.some((f) => f.id === p.id)), 'Funktionen sind nicht dabei');
  assert.deepEqual(me.planned.filter((p) => p.status === 'next').map((p) => p.id).sort(), PLANNED.filter((e) => e.status === 'next' && e.type !== 'feature').map((e) => e.id).sort(), 'nur „next“ steht im Katalog; der Rest auf der Roadmap');
  assert.ok(me.games.every((g) => !me.planned.some((p) => p.id === g.id)));
});
