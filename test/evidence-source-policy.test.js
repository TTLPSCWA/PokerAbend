// QC-09: Wächter für das gemeinsame Nachweisverfahren (test/evidence-sources.js).
// Jede Quell-Prüfsumme in einem Nachweis ist durch einen archivierten, byte-gleichen Stand belegt; das Archiv enthält nur Belegtes;
// Nachweise prüfen nie die aktuelle Datei, damit der Produktcode frei weiterentwickelt werden kann.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { evidenceRows, evidenceFiles } from '../scripts/evidence-files.mjs';
import { evidenceSource, lfHash, SOURCE_ARCHIVE } from './evidence-sources.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = (dir) => readdirSync(dir).flatMap((name) => { const p = join(dir, name); return statSync(p).isDirectory() ? files(p) : [p]; });

test('Jede Quell-Prüfsumme in Nachweisen ist durch einen unveränderten archivierten Stand belegt', () => {
  const rows = evidenceRows(root);
  // Stand der Einführung (QC-09): 367 belegte Quellstände; weniger hieße, ein Nachweis fiele still aus der Prüfung
  assert.ok(rows.length >= 367, `nur ${rows.length} Einträge gefunden – Nachweisliste prüfen`);
  for (const row of rows) evidenceSource(row, { label: `${row.from}: ${row.path}` });
  // Die gemeinsamen Nachweis-Dateien tragen alle bei
  const from = new Set(rows.map((r) => r.from.split(' ')[0]));
  for (const file of evidenceFiles(root).filter((f) => !f.endsWith('/evidence.json'))) assert.ok(from.has(file), `${file} enthält keine Quell-Prüfsummen mehr`);
});

test('Quellarchiv: Ordnername ist die Prüfsumme des Inhalts, und jede Datei wird von einem Nachweis belegt', () => {
  const referenced = new Set(evidenceRows(root).map((r) => `${r.path}@${r.sha256}`));
  const archived = files(join(root, SOURCE_ARCHIVE)).map((f) => relative(join(root, SOURCE_ARCHIVE), f).split('\\').join('/'));
  assert.ok(archived.length > 0);
  for (const rel of archived) {
    const [sha, ...rest] = rel.split('/'), path = rest.join('/');
    assert.equal(lfHash(readFileSync(join(root, SOURCE_ARCHIVE, rel))), sha, `${rel}: Inhalt passt nicht zur Prüfsumme`);
    assert.ok(referenced.has(`${path}@${sha}`), `${rel}: von keinem Nachweis belegt (verwaist)`);
  }
});

test('Nachweis-Tests prüfen keine aktuellen Dateien gegen Nachweis-Prüfsummen (frühere Live-Helfer sind entfernt)', () => {
  for (const name of readdirSync(join(root, 'test')).filter((f) => f.endsWith('.js') && f !== 'evidence-source-policy.test.js')) {
    const text = readFileSync(join(root, 'test', name), 'utf8');
    assert.doesNotMatch(text, /party-feature-audit|release-source-audit|partyFeatureSharedSource|releaseSource\(/, name);
  }
  const helper = readFileSync(join(root, 'test', 'evidence-sources.js'), 'utf8');
  assert.doesNotMatch(helper, /read\(path\)/, 'der Helfer liest nie die Live-Datei');
});
