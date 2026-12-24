// Gemeinsames atomares Schreiben (server/atomic-file.js): ganze Dateien, Rechte, Wiederholung bei kurz gesperrtem Ziel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { join } from 'node:path';
import { writeFileAtomic } from '../server/atomic-file.js';
import { testDirectory } from './helpers/temp-dir.js';

const fs = createRequire(import.meta.url)('node:fs');

test('schreibt den Inhalt vollständig, ohne .tmp-Rest, und setzt die Rechte', (t) => {
  const dir = testDirectory(t, 'atomic-');
  const file = join(dir, 'state.json');
  writeFileAtomic(file, '{"a":1}', { mode: 0o600 });
  // Rechte gelten für die jeweils geschriebene Datei (Aufrufer mit vertraulichen Daten geben mode bei jedem Schreiben mit)
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600);
  writeFileAtomic(file, '{"a":2}', { mode: 0o600 });
  assert.equal(readFileSync(file, 'utf8'), '{"a":2}');
  assert.equal(existsSync(file + '.tmp'), false);
  if (process.platform !== 'win32') assert.equal(statSync(file).mode & 0o777, 0o600, 'auch nach dem Ersetzen');
});

test('kurz gesperrtes Ziel (EPERM wie unter Windows): erneuter Versuch statt verlorener Speicherung; andere Fehler sofort', (t) => {
  const dir = testDirectory(t, 'atomic-');
  const file = join(dir, 'state.json');
  const original = fs.renameSync;
  let fails = 2;
  fs.renameSync = (...args) => { if (fails-- > 0) throw Object.assign(new Error('gesperrt'), { code: 'EPERM' }); return original(...args); };
  syncBuiltinESMExports();
  t.after(() => { fs.renameSync = original; syncBuiltinESMExports(); });
  writeFileAtomic(file, 'ok');
  assert.equal(readFileSync(file, 'utf8'), 'ok', 'nach zwei Sperren gespeichert');
  fails = 99;
  assert.throws(() => writeFileAtomic(file, 'nie'), { code: 'EPERM' }, 'dauerhaft gesperrt: Fehler wird gemeldet, nicht verschluckt');
  fs.renameSync = () => { throw Object.assign(new Error('Platte voll'), { code: 'ENOSPC' }); };
  syncBuiltinESMExports();
  assert.throws(() => writeFileAtomic(file, 'x'), { code: 'ENOSPC' });
  assert.equal(readFileSync(file, 'utf8'), 'ok', 'alter Stand bleibt erhalten');
});

test('Volle Festplatte: Vom gescheiterten Versuch bleibt nichts liegen, eine kleinere Datei passt danach noch', (t) => {
  const dir = testDirectory(t, 'atomic-'), original = fs.writeFileSync, limit = 1000;
  // Wie ein volles Dateisystem: Es schreibt, soweit der Platz reicht, und meldet dann ENOSPC.
  fs.writeFileSync = (file, text, options) => {
    const room = limit - fs.readdirSync(dir).filter((name) => join(dir, name) !== file).reduce((sum, name) => sum + statSync(join(dir, name)).size, 0);
    original(file, text.slice(0, room), options);
    if (text.length > room) throw Object.assign(new Error('Platte voll'), { code: 'ENOSPC' });
  };
  syncBuiltinESMExports();
  t.after(() => { fs.writeFileSync = original; syncBuiltinESMExports(); });
  writeFileAtomic(join(dir, 'gross.json'), 'a'.repeat(600));
  assert.throws(() => writeFileAtomic(join(dir, 'gross.json'), 'b'.repeat(600)), { code: 'ENOSPC' });
  writeFileAtomic(join(dir, 'klein.json'), 'c'.repeat(300));
  assert.equal(readFileSync(join(dir, 'gross.json'), 'utf8'), 'a'.repeat(600));
  assert.deepEqual(fs.readdirSync(dir).sort(), ['gross.json', 'klein.json']);
});
