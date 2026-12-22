// QC-FULL-AUDIT-REFACTOR-01: wiederholbare Suche nach kopiertem Code im eigenen Quelltext (ohne Tests, Fixtures, Fremdbibliotheken).
// Normalisiert Zeilen (Leerraum, reine Kommentare und Klammerzeilen entfallen) und sucht gleiche Fenster aus WINDOW Zeilen in
// verschiedenen Dateien bzw. an verschiedenen Stellen. Zusammenhängende Treffer werden zu Blöcken zusammengefasst.
// Aufruf: node scripts/audit-duplicates.mjs [--json] [--min=6] [--top=40]
// Die Ausgabe ist ein Befund, kein Urteil: gleicher Text kann bewusst getrennt bleiben (Spielregeln, Lebenszyklen, Sicherheit).
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const arg = (name, fallback) => { const hit = process.argv.find((a) => a.startsWith(`--${name}=`)); return hit ? Number(hit.split('=')[1]) : fallback; };
const WINDOW = arg('min', 6), TOP = arg('top', 40), JSON_OUT = process.argv.includes('--json');
// Fixtures sind bewusst eingefrorene Vergleichsstände (Regressionsnachweise); Tests und Specs prüfen, sie sind kein Produktcode.
const SKIP = /^(test|artifacts|reports|docs|node_modules|design)\/|\/fixtures\/|\.(test|spec)\.m?js$|\/vendor\/|\.min\.|public\/assets\/3d\/lib\//;

export function sourceFiles() {
  return execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n')
    .filter((f) => /\.(m?js|cjs|css)$/.test(f) && /^(server|games|public|scripts)\//.test(f) && !SKIP.test(f) && existsSync(f)); // gelöschte Dateien nennt git bis zum Vormerken weiter
}
const meaningful = (line) => {
  const t = line.trim();
  if (!t || t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return null;
  if (/^[\]})(;,]+$/.test(t)) return null;
  return t.replace(/\s+/g, ' ');
};

export function findDuplicates(files = sourceFiles(), window = WINDOW) {
  const windows = new Map(); // hash -> [{file, line}]
  const lines = {};
  for (const file of files) {
    const rows = [];
    readFileSync(file, 'utf8').split(/\r?\n/).forEach((raw, i) => { const n = meaningful(raw); if (n) rows.push({ n, line: i + 1 }); });
    lines[file] = rows;
    for (let i = 0; i + window <= rows.length; i++) {
      const text = rows.slice(i, i + window).map((r) => r.n).join('\n');
      if (text.length < 160) continue; // sehr kurze Fenster (Klammern, Imports) sind kein Befund
      const key = createHash('sha1').update(text).digest('hex');
      if (!windows.has(key)) windows.set(key, []);
      windows.get(key).push({ file, idx: i });
    }
  }
  // Blöcke: aufeinanderfolgende doppelte Fenster an denselben Stellen zusammenfassen
  const dupStart = new Map();
  for (const hits of windows.values()) if (hits.length > 1) for (const h of hits) dupStart.set(`${h.file}#${h.idx}`, hits);
  const seen = new Set(), blocks = [];
  for (const [key, hits] of dupStart) {
    if (seen.has(key)) continue;
    const [file, idx] = key.split('#'); let end = Number(idx);
    while (dupStart.has(`${file}#${end + 1}`)) { end++; seen.add(`${file}#${end}`); }
    seen.add(key);
    const len = end - Number(idx) + window, rows = lines[file];
    blocks.push({ file, from: rows[Number(idx)].line, to: rows[Math.min(rows.length - 1, end + window - 1)].line, lines: len, copies: hits.map((h) => `${h.file}:${lines[h.file][h.idx].line}`) });
  }
  // jede Fundstelle nur einmal berichten (von der ersten Kopie aus gesehen)
  const unique = blocks.filter((b) => b.copies[0] === `${b.file}:${b.from}` || !blocks.some((o) => o !== b && o.copies.includes(`${b.file}:${b.from}`) && o.copies[0] === `${o.file}:${o.from}`));
  blocks.length = 0; blocks.push(...unique);
  blocks.sort((a, b) => b.lines * b.copies.length - a.lines * a.copies.length);
  const files_ = new Set(blocks.map((b) => b.file));
  return { window, files: files.length, duplicateBlocks: blocks.length, filesWithDuplicates: files_.size, duplicatedLines: blocks.reduce((s, b) => s + b.lines, 0), top: blocks.slice(0, TOP), all: blocks };
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop())) {
  const r = findDuplicates();
  if (JSON_OUT) console.log(JSON.stringify(r, null, 2));
  else {
    console.log(`Dateien: ${r.files} · doppelte Blöcke: ${r.duplicateBlocks} · betroffene Dateien: ${r.filesWithDuplicates} · doppelte Zeilen (normalisiert): ${r.duplicatedLines}`);
    for (const b of r.top) console.log(`${String(b.lines).padStart(4)} Z. ${b.file}:${b.from}-${b.to}  ⇄ ${b.copies.filter((c) => !c.startsWith(b.file + ':' + b.from)).slice(0, 4).join(', ')}`);
  }
}
