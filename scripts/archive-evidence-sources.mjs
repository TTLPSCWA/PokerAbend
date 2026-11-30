#!/usr/bin/env node
// QC-09: Übernimmt die in Nachweisen gepinnten Quellstände byte-gleich aus Git ins Archiv test/fixtures/source-archive/<sha256>/<pfad>.
// Prüfsummen in Nachweisen werden dabei nie verändert. Für jeden Eintrag { path, sha256 } wird der Git-Stand gesucht, dessen
// LF-normalisierter Inhalt genau diese Prüfsumme hat. Ohne passenden Git-Stand bricht das Skript mit Fehler ab.
//
//   node scripts/archive-evidence-sources.mjs          fehlende Stände archivieren
//   node scripts/archive-evidence-sources.mjs --check  nur prüfen (Exit 1, wenn etwas fehlt)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { evidenceRows } from './evidence-files.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const lfHash = (buf) => createHash('sha256').update(buf.toString('utf8').replaceAll('\r\n', '\n')).digest('hex');
const git = (args, opts = {}) => execFileSync('git', args, { cwd: root, maxBuffer: 64 * 1024 * 1024, ...opts });
const check = process.argv.includes('--check');

const byPath = new Map();
function versions(path) {
  if (!byPath.has(path)) {
    const commits = String(git(['log', '--format=%H', '--', path])).split('\n').filter(Boolean);
    byPath.set(path, commits.map((c) => () => { try { return git(['show', `${c}:${path}`], { stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } }));
  }
  return byPath.get(path);
}

let archived = 0, present = 0; const missing = [];
for (const row of evidenceRows(root)) {
  const target = join(root, 'test/fixtures/source-archive', row.sha256, row.path);
  if (existsSync(target) || (row.archive && existsSync(join(root, row.archive)) && lfHash(readFileSync(join(root, row.archive))) === row.sha256)) { present++; continue; }
  if (check) { missing.push(row); continue; }
  const blob = versions(row.path).map((get) => get()).find((b) => b && lfHash(b) === row.sha256);
  if (!blob) { missing.push(row); continue; }
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, blob);
  archived++;
}
console.log(`Nachweis-Quellen: ${present} vorhanden, ${archived} neu archiviert, ${missing.length} fehlen`);
for (const m of missing) console.log(`  fehlt: ${m.path} ${m.sha256} (${m.from})`);
process.exit(missing.length ? 1 : 0);
