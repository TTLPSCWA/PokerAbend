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

// Bauteile der Seite, die ein Spiel anpasst. Jede andere Klasse eines Spiels bekäme die Lage des gleichnamigen Bauteils:
// „lost“ (verlorene Zeile) lag bei Schwimmen und Würfelpoker als „Verbindung verloren“ über dem ganzen Tisch (QC-F-1093).
const SHARED = ['panel', 'kg-over', 'scene-backdrop', 'menu', 'sr-only'];
test('Eine Klasse mit eigener Lage aus einem allgemeinen Stylesheet benutzt kein Spiel für etwas anderes', () => {
  const page = new Set([...readFileSync('public/index.html', 'utf8').matchAll(/<link[^>]+href="\/([^"]+\.css)"/g)].map((m) => 'public/' + m[1]));
  const placed = new Set(sheets.filter(({ file }) => page.has(file)).flatMap(({ rules }) => rules.filter((r) => r.decls.some(([k, v]) => k === 'position' && /^(fixed|absolute|sticky)/.test(v)))
    .flatMap((r) => splitSelectors(r.selector).map((s) => /^\.([\w-]+)$/.exec(s)?.[1]).filter(Boolean))));
  assert.ok(placed.has('panel') && placed.size > 10, 'Seite und Regeln gefunden');
  const used = new Map(), note = (name, file) => { if (placed.has(name)) used.set(name, (used.get(name) || new Set()).add(file)); };
  for (const { file, rules } of sheets) if (file.startsWith('public/games/') && !page.has(file)) for (const r of rules) for (const [, name] of r.selector.matchAll(/\.([A-Za-z_][\w-]*)/g)) note(name, file);
  for (const file of readdirSync('public/games', { recursive: true }).filter((f) => /[\\/].*\.js$/.test(f)).map((f) => 'public/games/' + f)) { // Spielordner, nicht die gemeinsamen Kits
    for (const [, list] of readFileSync(file, 'utf8').matchAll(/class="((?:[^"$]|\$\{[^}]*\})*)"/g)) for (const [name] of list.matchAll(/[A-Za-z_][\w-]*/g)) note(name, file);
  }
  const foreign = [...used].filter(([name]) => !SHARED.includes(name)).map(([name, files]) => `.${name}: ${[...files].join(', ')}`);
  assert.deepEqual(foreign, [], 'im Spiel anders nennen oder das Bauteil über seine ID gestalten');
  assert.deepEqual(SHARED.filter((name) => !used.has(name)), [], 'Ausnahme nicht mehr nötig');
});

test('Wer dem gemeinsamen Aufgabenkasten einen eigenen Hintergrund gibt, setzt auch die Schriftfarbe, sonst steht dunkle Schrift auf dunklem Grund', () => {
  const own = sheets.flatMap(({ file, rules }) => rules.filter((r) => file !== 'public/games/party-kit.css' && /\.pk-q$/.test(r.selector) && r.decls.some(([k]) => /^background(-color|-image)?$/.test(k))).map((r) => ({ at: where(file, r), color: r.decls.some(([k]) => k === 'color') })));
  assert.ok(own.length >= 4);
  assert.deepEqual(own.filter(({ color }) => !color).map(({ at }) => at), []);
});

test('Wer die gemeinsame Bühne benutzt, lädt auch ihr Stylesheet, sonst fehlt sie, solange kein anderes Spiel es geladen hat', () => {
  // Mühle zeichnete Kopf, Chips und Rahmen aus world-kit.js, ohne world-kit.css zu laden (QC-F-1154).
  const games = readdirSync('public/games', { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  const uses = games.filter((id) => readdirSync(join('public/games', id)).some((file) => file.endsWith('.js') && /\bWorldKit\b|wk-stage/.test(readFileSync(join('public/games', id, file), 'utf8'))));
  const loads = (file, seen = new Set()) => {
    if (seen.has(file)) return seen;
    seen.add(file);
    for (const [, next] of readFileSync(file, 'utf8').matchAll(/@import url\(['"]?\/([^'")]+)['"]?\)/g)) loads('public/' + next, seen);
    return seen;
  };
  assert.ok(uses.length > 25, `${uses.length} Spiele mit gemeinsamer Bühne gefunden`);
  assert.deepEqual(uses.filter((id) => !loads(`public/games/${id}/${id}.css`).has('public/games/world-kit.css')), []);
});
