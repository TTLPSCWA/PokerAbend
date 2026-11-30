// QC-09: gemeinsames Verfahren für Quell-Prüfsummen in Nachweisen (BACKLOG-, V2-, Release-, Party- und Kartenbedienungs-Nachweise).
//
// Ein Nachweis-Eintrag { path, sha256 } belegt einen HISTORISCHEN Stand: genau diese Bytes lagen dem Nachweis (Screenshots,
// Abnahme) zugrunde. Der Stand liegt byte-gleich im Archiv test/fixtures/source-archive/<sha256>/<path> (aus Git übernommen,
// siehe scripts/archive-evidence-sources.mjs) oder in einem älteren, im Nachweis selbst genannten Archiv (`archive`).
// Die AKTUELLE Datei wird bewusst nicht gegen Nachweis-Prüfsummen geprüft: Sie darf weiterentwickelt werden und ist durch
// Funktions- und Regressionstests abgesichert. Prüfsummen werden nie nachgezogen, um Tests grün zu machen.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { legacyArchives } from '../scripts/evidence-files.mjs';

export const SOURCE_ARCHIVE = 'test/fixtures/source-archive';
const root = new URL('../', import.meta.url);
let legacy = null; // ältere Archive (Party-Brett, Release, Puzzle-Panik), einmal gelesen
const legacyArchive = (path, sha256) => (legacy ||= legacyArchives(fileURLToPath(root))).get(`${path}@${sha256}`) || null;
const read = (path) => readFileSync(new URL(path, root));
// Format aller Quell-Prüfsummen: SHA-256 über den UTF-8-Text mit LF-Zeilenenden
export const lfHash = (bytes) => createHash('sha256').update(Buffer.from(bytes).toString('utf8').replaceAll('\r\n', '\n')).digest('hex');
export const archivePath = (path, sha256) => `${SOURCE_ARCHIVE}/${sha256}/${path}`;

// Liefert den archivierten Stand eines Nachweis-Eintrags und prüft seine Unversehrtheit.
export function evidenceSource({ path, sha256 }, { label = path } = {}) {
  assert.match(String(sha256), /^[0-9a-f]{64}$/, `${label}: Prüfsumme fehlt`);
  const candidates = [archivePath(path, sha256), legacyArchive(path, sha256)].filter(Boolean);
  const found = candidates.find((p) => existsSync(new URL(p, root)));
  assert.ok(found, `${label}: historischer Stand fehlt im Archiv (${candidates.join(' oder ')}); mit scripts/archive-evidence-sources.mjs aus Git übernehmen`);
  const bytes = read(found);
  assert.equal(lfHash(bytes), sha256, `${label}: archivierter Stand weicht von der Nachweis-Prüfsumme ab (${found})`);
  return bytes;
}

// Prüft eine Liste von Nachweis-Einträgen; Rückgabe: Anzahl geprüfter Einträge
export function assertEvidenceSources(rows, label) {
  for (const row of rows) evidenceSource(row, { label: `${label}: ${row.path}` });
  return rows.length;
}
