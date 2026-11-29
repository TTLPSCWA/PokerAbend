// QC-FULL-AUDIT-REFACTOR-01: Hilfsmittel für semantische Duplikate auf Methodenebene.
// Vergleicht gleichnamige Methoden zweier Klassen-Dateien (Text nach Normalisierung von Leerraum).
// Aufruf: node scripts/audit-compare-methods.mjs <dateiA> <dateiB>
import { readFileSync } from 'node:fs';

export function methods(file) {
  const src = readFileSync(file, 'utf8').replace(/\r\n/g, '\n'), out = new Map();
  const re = /\n {2}(?:static\s+|async\s+)?([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*\{/g;
  for (let m; (m = re.exec(src));) {
    if (['if', 'for', 'while', 'switch', 'catch', 'function'].includes(m[1])) continue;
    let depth = 0, j = src.indexOf('{', m.index + m[0].length - 1);
    const start = m.index + 1;
    for (; j < src.length; j++) { if (src[j] === '{') depth++; else if (src[j] === '}' && --depth === 0) break; }
    out.set(m[1], src.slice(start, j + 1).replace(/\s+/g, ' ').trim());
  }
  return out;
}
export function compare(a, b) {
  const ma = methods(a), mb = methods(b), rows = [];
  for (const name of new Set([...ma.keys(), ...mb.keys()])) rows.push({ name, inA: ma.has(name), inB: mb.has(name), same: ma.has(name) && mb.has(name) && ma.get(name) === mb.get(name), length: (ma.get(name) || mb.get(name)).length });
  return rows;
}
if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/audit-compare-methods.mjs')) {
  const [a, b] = process.argv.slice(2);
  const rows = compare(a, b);
  console.log('gleich:', rows.filter((r) => r.same).map((r) => `${r.name}(${r.length})`).join(', '));
  console.log('beide, verschieden:', rows.filter((r) => r.inA && r.inB && !r.same).map((r) => r.name).join(', '));
}
