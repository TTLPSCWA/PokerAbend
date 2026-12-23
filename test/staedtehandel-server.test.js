// V2-12 Städtehandel mit echtem Server: Lobby, Aufbau und Spielzüge per Socket, privater Spielstand, Neustart des Servers mitten im Spiel
// und Wiedereinstieg mit dem gespeicherten Token. Prüft, dass nach dem Neustart weitergespielt wird (Bots übernehmen wieder).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { startServer, savedRooms } from './helpers/server.js';
import { socketClients, until as untilState } from './helpers/socket.js';

let server, dataDir;
// Drei Runden lang ziehen die Bots: Mit 60 statt 800 ms Bedenkzeit dauert das Sekunden statt einer Minute.
const SERVER = { prefix: 'staedtehandel-', botDelay: 60 };
before(async () => { server = await startServer(SERVER); dataDir = server.dataDir; });
// Nach dem Neustart gehört das Datenverzeichnis nicht mehr dem neuen Serverobjekt: ausdrücklich löschen
after(() => server.stop({ keepData: false }));
const client = socketClients(() => server.url);
after(() => client.closeAll());
const until = (fn, ms = 8000) => untilState(fn, ms); // bisherige Standardfrist dieser Datei beibehalten
// Nur lesen, wenn der Server beendet ist (sonst savedRooms verwenden, siehe helpers/server.js)
const saved = (code) => { try { return JSON.parse(readFileSync(join(dataDir, 'rooms.json'), 'utf8')).find((r) => r.code === code); } catch { return null; } };
/** Worauf Bots beim Menschen warten: eine Antwort auf ihr Handelsangebot (sonst 25 Sekunden lang) und die Karten, die er nach einer Sieben abgibt. */
async function answerBots(c) {
  const g = c.state?.g, id = c.state?.you.id, offer = g?.offer;
  if (offer && offer.from !== id && offer.res[id] === null) {
    const reply = await c.ask('ssRespond', { offerId: offer.id, accept: false });
    assert.equal(reply.ok, true, reply.error);
    await until(() => c.state.g.offer?.id !== offer.id || c.state.g.offer.res[id] !== null);
    return;
  }
  let n = g?.discard?.[id] || 0;
  if (!n) return;
  const cards = {};
  for (const [res, count] of Object.entries(g.hand)) {
    const take = Math.min(n, count);
    if (take) cards[res] = take;
    n -= take;
  }
  assert.equal(n, 0, 'enough actual hand cards for the required discard');
  const reply = await c.ask('ssDiscard', { cards });
  assert.equal(reply.ok, true, reply.error);
}

test('Städtehandel: Spielstand mitten im Spiel überlebt einen Serverneustart, Geheimes bleibt geheim, danach geht es weiter', async () => {
  const a = client();
  const created = await a.ask('create', { game: 'staedtehandel', name: 'Anna', settings: { turnTime: 0 } });
  assert.ok(created.ok, created.error);
  assert.equal((await a.ask('sit')).ok, true);
  for (const difficulty of ['easy', 'hard']) assert.equal((await a.ask('addBot', { difficulty })).ok, true);
  assert.equal((await a.ask('start')).ok, true);
  await until(() => a.state?.g);

  // Aufbau: Siedlung und Straße setzen, wenn der Spieler dran ist (die Bots ziehen von selbst)
  const place = async () => {
    await until(() => a.state.turnId === a.state.you.id && a.state.g.stage === 'setup' || a.state.g.stage !== 'setup', 30000);
    if (a.state.g.stage !== 'setup') return false;
    const g = a.state.g, kind = g.legal.settlement.length ? 'settlement' : 'road';
    const at = (kind === 'settlement' ? g.legal.settlement : g.legal.road)[0];
    const r = await a.ask('ssBuild', { kind, at });
    assert.equal(r.ok, true, r.error);
    // statt fester 120 ms: warten, bis der eigene Bau im Stand angekommen ist (sonst wäre turnId/legal beim nächsten Schritt veraltet)
    const me = a.state.you.id;
    await until(() => (kind === 'settlement' ? a.state.g.buildings[at]?.o === me : a.state.g.roads[at] === me), { timeout: 8000, message: `eigener Bau (${kind}) kommt nicht an` });
    return true;
  };
  // zwei Siedlungen + zwei Straßen für den Menschen
  for (let i = 0; i < 4; i++) await place();
  await until(() => a.state.g.stage !== 'setup', 40000);
  // Ein paar eigene Züge: Würfeln und beenden, bis genug passiert ist
  for (let turn = 0; turn < 3; turn++) {
    await until(async () => { await answerBots(a); return a.state.turnId === a.state.you.id; }, 40000);
    if (a.state.g.stage === 'roll') assert.equal((await a.ask('ssRoll')).ok, true);
    await until(() => a.state.turnId !== a.state.you.id || ['main', 'robber', 'discard', 'steal'].includes(a.state.g.stage), 15000);
    for (let i = 0; i < 6 && a.state.turnId === a.state.you.id; i++) {
      const g = a.state.g, prev = a.state;
      if (g.stage === 'discard' && g.discard[a.state.you.id]) await answerBots(a);
      else if (g.stage === 'robber') await a.ask('ssRobber', { hex: g.legal.robber[0] });
      else if (g.stage === 'steal') await a.ask('ssSteal', { victim: g.legal.victims[0] });
      else if (g.stage === 'main') { assert.equal((await a.ask('ssEnd')).ok, true); break; }
      // statt fester 150 ms: auf den nächsten Spielstand warten, bevor die Stufe erneut gelesen wird
      await until(() => a.state !== prev, { timeout: 15000, message: 'kein neuer Spielstand nach dem Zug' });
    }
  }
  // Der Server hat den Spielstand mitten im Spiel gespeichert
  const before = a.state;
  const onDisk = (await savedRooms(dataDir, (rooms) => { const s = rooms.find((r) => r.code === created.code); return s?.extra?.s?.turnNo >= 1 && s.extra.s.stage !== 'setup'; },
    { timeout: 10000, message: 'Spielstand mitten im Spiel wird nicht gespeichert' })).find((r) => r.code === created.code);
  assert.equal(onDisk.extra.phase, 'playing');
  assert.ok(Array.isArray(onDisk.extra.s.deck), 'der Kartenstapel liegt nur im Speicherstand, nie in der Ansicht');
  assert.ok(!JSON.stringify(before.g).includes('"deck"'));
  const token = created.token;
  a.disconnect();
  await server.stop({ keepData: true }); // wartet auf das Prozessende (ersetzt die feste Wartezeit davor)
  // Referenzstand erst lesen, wenn der Serverprozess beendet ist: Die Bots spielen bis zuletzt weiter und der Server speichert
  // mitten im Spiel. Eine Datei, die schon vor dem Beenden gelesen wurde, kann deshalb älter sein als der Stand, den der Neustart lädt.
  const finalDisk = saved(created.code); // letzter gespeicherter Stand: das, was der Neustart zurückbekommen muss
  assert.ok(finalDisk, 'rooms.json ist nach dem Beenden lesbar');
  // Nicht nur Datei gegen Ansicht vergleichen: Der Speicherstand darf nicht hinter dem zurückliegen, was vor dem Beenden schon gesichert war
  assert.equal(finalDisk.extra.phase, 'playing');
  assert.ok(finalDisk.extra.s.turnNo >= onDisk.extra.s.turnNo, 'der Speicherstand geht nicht zurück');
  for (const [vertex, building] of Object.entries(onDisk.extra.s.buildings)) assert.equal(finalDisk.extra.s.buildings[vertex]?.o, building.o, 'einmal gesicherte Gebäude bleiben beim selben Besitzer');
  // Neustart auf demselben Datenverzeichnis; freier Port vom System, daher kein Wiederholen mehr nötig
  server = await startServer({ dataDir });

  const again = client();
  const joined = await again.ask('join', { code: created.code, token });
  assert.equal(joined.ok, true, joined.error);
  await until(() => again.state?.g, 10000);
  const g = again.state.g;
  assert.equal(again.state.phase, 'playing');
  assert.equal(again.state.you.id, before.you.id);
  assert.deepEqual(g.buildings, finalDisk.extra.s.buildings, 'Gebäude sind nach dem Neustart noch da');
  assert.deepEqual(g.roads, finalDisk.extra.s.roads);
  assert.deepEqual(g.hand, finalDisk.extra.s.res[before.you.id], 'die eigene Hand ist noch da');
  assert.equal(g.stage, finalDisk.extra.s.stage);
  assert.ok(Object.keys(g.buildings).length >= 6);
  // Es geht weiter: entweder ist ein Bot dran und zieht, oder der Mensch kann würfeln/beenden
  const turnBefore = g.turnNo;
  await until(async () => { await answerBots(again); return again.state.g.turnNo > turnBefore || again.state.turnId === again.state.you.id; }, 40000);
  if (again.state.turnId === again.state.you.id && again.state.g.stage === 'roll') assert.equal((await again.ask('ssRoll')).ok, true);
  // Fremde Eingriffe bleiben nach dem Neustart wirkungslos
  const intruder = client();
  const j2 = await intruder.ask('join', { code: created.code, name: 'Gast' });
  assert.equal(j2.ok, true, j2.error);
  await until(() => intruder.state?.g, 5000);
  assert.equal(intruder.state.g.hand, null, 'Zuschauer sehen keine Rohstoffe');
  assert.equal((await intruder.ask('ssRoll')).ok, false);
  assert.equal((await intruder.ask('ssBuild', { kind: 'settlement', at: 0 })).ok, false);
  assert.equal((await intruder.ask('ssDiscard', { cards: { holz: 1 } })).ok, false);
  intruder.disconnect();
  again.disconnect();
});
