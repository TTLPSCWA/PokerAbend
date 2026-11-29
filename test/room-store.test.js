// QC-07: Datei-Persistenz der Tische (server/room-store.js) – atomar, unlesbare Dateien werden gesichert, Verwaiste aufgeräumt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRoomStore } from '../server/room-store.js';

const quiet = () => { const errors = []; return { errors, log: { error: (...a) => errors.push(a.join(' ')) } }; };
const dir = () => mkdtempSync(join(tmpdir(), 'poker-roomstore-'));

test('Tischstände: fehlende Datei ist kein Fehler; Schreiben und Lesen sind verlustfrei und atomar', () => {
  const d = dir(), store = createRoomStore(join(d, 'neu'), quiet());
  assert.deepEqual(store.readSnapshots(), { ok: true, existed: false, list: [] });
  store.writeSnapshots([{ code: 'ABCDE', game: 'maumau' }]);
  assert.deepEqual(store.readSnapshots(), { ok: true, existed: true, list: [{ code: 'ABCDE', game: 'maumau' }] });
  assert.ok(!readdirSync(join(d, 'neu')).some((n) => n.endsWith('.tmp')), 'keine Zwischendatei bleibt liegen');
});

test('unlesbare rooms.json wird gesichert und als Fehler gemeldet; Verlaufsdateien bleiben dann liegen', () => {
  const d = dir(), q = quiet(), store = createRoomStore(d, q);
  writeFileSync(join(d, 'rooms.json'), '[{"code":');
  writeFileSync(join(d, 'history-ABCDE.json'), '[]');
  assert.deepEqual(store.readSnapshots(), { ok: false, existed: true, list: [] });
  assert.ok(readdirSync(d).some((n) => n.startsWith('rooms.json.unlesbar-')), 'Sicherung angelegt');
  assert.match(q.errors[0], /Laden fehlgeschlagen/);
  assert.ok(existsSync(join(d, 'history-ABCDE.json')));
});

test('Verlauf: nur bei Änderung schreiben, unlesbar → null mit Meldung, verwaiste und halbe Dateien werden entfernt', () => {
  const d = dir(), q = quiet(), store = createRoomStore(d, q);
  const room = { code: 'KLMNP', log: [{ text: 'a' }], historyDirty: false };
  store.writeHistory(room);
  assert.equal(existsSync(join(d, 'history-KLMNP.json')), false, 'unverändert → nichts geschrieben');
  room.historyDirty = true; store.writeHistory(room);
  assert.deepEqual(JSON.parse(readFileSync(join(d, 'history-KLMNP.json'), 'utf8')), [{ text: 'a' }]); assert.equal(room.historyDirty, false);
  assert.deepEqual(store.readHistory('KLMNP'), [{ text: 'a' }]);
  assert.equal(store.readHistory('QRSTU'), null);
  writeFileSync(join(d, 'history-BROKN.json'), '{'); assert.equal(store.readHistory('BROKN'), null); assert.match(q.errors.at(-1), /BROKN nicht lesbar/);
  writeFileSync(join(d, 'history-ALTXX.json'), '[]'); writeFileSync(join(d, 'history-KLMNP.json.tmp'), '[]'); writeFileSync(join(d, 'notes.json'), '{}');
  store.removeOrphans((code) => code === 'KLMNP');
  assert.deepEqual(readdirSync(d).sort(), ['history-KLMNP.json', 'notes.json']);
  store.dropHistory('KLMNP'); store.dropHistory('KLMNP');
  assert.equal(existsSync(join(d, 'history-KLMNP.json')), false);
  createRoomStore(join(d, 'fehlt')).removeOrphans(() => false); // fehlender Ordner wirft nicht
});
