// RF-06: Regeln für die Stylesheets. Gleiche Bausteine stehen einmal, tote Selektoren und unlesbare Medienabfragen fallen auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { cssFiles, cssRules, splitSelectors } from './helpers/css-rules.js';

const sheets = cssFiles().map((file) => ({ file, ...cssRules(file) }));
const where = (file, rule) => `${file}: ${rule.media} ${rule.selector}`.replace(/\s+/g, ' ');

test('Medienabfragen sind lesbar: „and(“ ohne Leerzeichen verwirft der Browser samt allen Regeln darin', () => {
  const broken = sheets.flatMap(({ file, queries }) => queries.filter((q) => /\b(and|or|not)\(|\)(and|or|not)\b/.test(q)).map((q) => `${file}: ${q}`));
  assert.deepEqual(broken, []);
});

test('„Bewegung aus“ steht einmal für alle Seiten in style.css, kein Spiel wiederholt es', () => {
  const global = cssRules('public/style.css').rules.filter((r) => r.decls.some(([k, v]) => k === 'animation' && v === 'none !important') && r.decls.some(([k, v]) => k === 'transition' && v === 'none !important'));
  assert.deepEqual(global.map((r) => [r.media, r.selector]), [['@media (prefers-reduced-motion: reduce)', '*, *::before, *::after'], ['', '.calm *, .calm *::before, .calm *::after']]);
  const again = sheets.filter(({ file }) => !['public/style.css', 'public/datenschutz.css'].includes(file)).flatMap(({ file, rules }) => rules.filter((r) => (/prefers-reduced-motion:\s*reduce/.test(r.media) || splitSelectors(r.selector).every((s) => /^(body)?\.calm\b/.test(s))) && r.decls.every(([k, v]) => /^(animation|transition)$/.test(k) && /^none\b/.test(v))).map((r) => where(file, r)));
  assert.deepEqual(again, []);
  // Damit das für alle gilt, darf keine Regel eine Bewegung mit !important erzwingen
  assert.deepEqual(sheets.flatMap(({ file, rules }) => rules.filter((r) => r.decls.some(([k, v]) => /^(animation|transition)(-name|-duration)?$/.test(k) && /!important/.test(v) && !/^none\b/.test(v))).map((r) => where(file, r))), []);
});

// Bausteine einer beschriebenen Bibliothek, die noch kein Spiel verwendet
const OFFERED = { 'material-avatar-base': 'Avatar unter einem Accessoire, für die EXP-Spielpakete (docs/design/experience/EXP-F3/README.md)' };
test('Jede Klasse und ID in den Stylesheets kommt in einer Quelle vor, auch zusammengesetzte Namen', () => {
  const read = (dir, ok) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? (['vendor', 'art', 'samples', 'generated'].includes(e.name) ? [] : read(join(dir, e.name), ok)) : ok(e.name) ? [readFileSync(join(dir, e.name), 'utf8')] : []));
  const text = [...read('public', (n) => /\.(m?js|html)$/.test(n)), ...read('games', (n) => /\.js$/.test(n) && !/\.(test|spec)\.js$|browser-cases/.test(n)), ...read('server', (n) => /\.(js|html)$/.test(n))].join('\n');
  const words = new Set(text.match(/[A-Za-z0-9_-]+/g));
  const starts = new Set([...text.matchAll(/([A-Za-z][A-Za-z0-9_-]*-)(?=\$\{|['"`]\s*\+)/g)].map((m) => m[1])), ends = new Set([...text.matchAll(/\}(-[A-Za-z0-9_-]+)/g)].map((m) => m[1]));
  const counted = new Set([...text.matchAll(/['"` ]([A-Za-z][\w-]*)(?=\$\{|['"`]\s*\+)/g)].map((m) => m[1])); // 'r' + platz
  const known = (name) => words.has(name) || words.has(name.toUpperCase()) /* 'TW'.toLowerCase() */ || counted.has(name.match(/^(.*?)\d+$/)?.[1])
    || [...starts].some((s) => name.startsWith(s) && words.has(name.slice(s.length))) || [...ends].some((e) => name.endsWith(e) && words.has(name.slice(0, -e.length)));
  const dead = new Set(), offered = new Set();
  for (const { file, rules } of sheets) for (const rule of rules) for (const selector of splitSelectors(rule.selector)) for (const [, name] of selector.replace(/\[[^\]]*\]|:not\([^)]*\)/g, '').matchAll(/[.#]([A-Za-z_][\w-]*)/g)) {
    if (known(name)) continue;
    if (OFFERED[name]) offered.add(name); else dead.add(`${file}: ${selector}`);
  }
  assert.deepEqual([...dead], []);
  assert.deepEqual([...offered], Object.keys(OFFERED), 'Ausnahme nicht mehr nötig');
});

test('Zwei Spiele teilen höchstens einzelne gleiche Regeln, größere Gemeinsamkeiten gehören in ein gemeinsames Stylesheet', () => {
  const neutral = (s) => s.replace(/\.(?!kg-)[a-z]{2,3}-(?=[\w-])/g, '.*-'), by = new Map();
  for (const { file, rules } of sheets) for (const r of rules) { const key = [r.media, neutral(r.selector), JSON.stringify(r.decls)].join('|'); by.set(key, (by.get(key) || new Set()).add(file)); }
  const pairs = {}; for (const files of by.values()) { const list = [...files].sort(); list.forEach((a, i) => list.slice(i + 1).forEach((b) => { const k = a + ' und ' + b; pairs[k] = (pairs[k] || 0) + 1; })); }
  assert.deepEqual(Object.entries(pairs).filter(([, n]) => n > 6), []);
});
