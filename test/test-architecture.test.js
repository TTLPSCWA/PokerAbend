// T-01 Prävention: neue Node-Tests nutzen die gemeinsamen Helfer statt eigener Kopien.
// Eigene Server-Starts nur mit Begründung in der Ausnahmeliste (Stand Lauf 4 von QC-FULL-AUDIT-REFACTOR-01).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
const read = (f) => readFileSync(new URL(f, dir), 'utf8');

// Begründete Ausnahmen: eigener Startweg ist Teil dessen, was der Test prüft
const OWN_SERVER_START = {
  'data-safety.test.js': 'prüft den Start über server/index.js als Hauptprogramm samt Datenmigration',
  'idle-integration.test.js': 'Loader-Haken ersetzt Module, Uhr per IPC, erwartete Startfehler werden ausgewertet',
  'release-check.test.js': 'startet keinen Spieleserver, sondern einen eigenen Healthcheck-Prozess',
  'idle-quality.test.js': 'startet keinen Spieleserver (Worker für Spielstände)',
  'restore-integrity.test.js': 'startServer für den Spieleserver; separater Restore-Worker für echte Prozessabbrüche',
};

test('Node-Tests starten den Spieleserver über test/helpers/server.js (Ausnahmen begründet)', () => {
  const own = files.filter((f) => /spawn\(process\.execPath|\bfork\(/.test(read(f)) && !f.startsWith('test-architecture'));
  assert.deepEqual(own.filter((f) => !OWN_SERVER_START[f]), [], 'neuer eigener Serverstart: startServer() aus test/helpers/server.js nutzen oder hier begründen');
  for (const f of Object.keys(OWN_SERVER_START)) assert.ok(files.includes(f), `${f} gibt es nicht mehr – Ausnahme entfernen`);
});

test('Socket-Clients in Node-Tests kommen aus test/helpers/socket.js (kein eigenes io()-Setup)', () => {
  const own = files.filter((f) => /from 'socket\.io-client'/.test(read(f)) && !f.startsWith('test-architecture'));
  assert.deepEqual(own, [], 'socketClients() aus test/helpers/socket.js nutzen');
});
