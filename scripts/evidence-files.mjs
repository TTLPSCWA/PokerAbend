// QC-09: Welche Nachweis-Dateien Quell-Prüfsummen enthalten und wo ältere Archive liegen.
// Genutzt von scripts/archive-evidence-sources.mjs und den Nachweis-Tests (test/evidence-sources.js).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Nachweise, deren Quell-Prüfsummen durch Tests belegt werden (Bilder und Protokolle prüfen die Tests separat)
export function evidenceFiles(root) {
  const games = readdirSync(join(root, 'games'), { withFileTypes: true }).filter((d) => d.isDirectory())
    .map((d) => `games/${d.name}/evidence.json`).filter((f) => existsSync(join(root, f)));
  return [...games.sort(), 'docs/backlog/plan.json', 'docs/design/card-interaction-roadmap.json', 'docs/roadmap/V2-13_V2-14_EVIDENCE.json',
    'games/party-brett/source-audit.json', 'test/fixtures/release-2026-11-08/source-audit.json'];
}

const NOT_SOURCE = /\.(png|jpe?g|webp|gif|avif|log|zip|mp4|webm|trace)$/i;
const HEX = /^[0-9a-f]{64}$/;

// Ältere Archive, die ein Nachweis selbst nennt (Party-Brett, Release 2026-11-08, Puzzle-Panik): Schlüssel „pfad@prüfsumme“
export function legacyArchives(root) {
  const map = new Map();
  const add = (path, sha, archive) => { if (path && HEX.test(sha || '') && archive) map.set(`${path}@${sha}`, archive); };
  walk(JSON.parse(readFileSync(join(root, 'games/party-brett/source-audit.json'), 'utf8')).previous_shared_sources, (o) => add(o.path, o.sha256, o.archive));
  for (const o of JSON.parse(readFileSync(join(root, 'test/fixtures/release-2026-11-08/source-audit.json'), 'utf8')).sources) add(o.path, o.baseline_sha256, o.archive);
  for (const file of evidenceFiles(root)) walk(JSON.parse(readFileSync(join(root, file), 'utf8')), (o) => add(o.path, o.sha256, o.archive));
  return map;
}

function walk(value, visit) {
  if (Array.isArray(value)) for (const v of value) walk(v, visit);
  else if (value && typeof value === 'object') { visit(value); for (const v of Object.values(value)) walk(v, visit); }
}

// Alle Quell-Prüfsummen: { path, sha256, archive?, from }. Ein Objekt kann mehrere Stände belegen (sha256, baseline_sha256, current_sha256).
export function evidenceRows(root) {
  const legacy = legacyArchives(root), rows = [], seen = new Set();
  for (const file of evidenceFiles(root)) {
    walk(JSON.parse(readFileSync(join(root, file), 'utf8')), (o) => {
      if (typeof o.path !== 'string' || NOT_SOURCE.test(o.path)) return;
      for (const key of ['sha256', 'baseline_sha256', 'current_sha256']) {
        const sha = o[key]; if (!HEX.test(sha || '')) continue;
        const id = `${o.path}@${sha}`; if (seen.has(id)) continue; seen.add(id);
        rows.push({ path: o.path, sha256: sha, ...(legacy.has(id) ? { archive: legacy.get(id) } : {}), from: `${file} ${key}` });
      }
    });
  }
  return rows;
}
