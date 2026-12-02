// QC-FULL-AUDIT-REFACTOR-01: dauerhafte, dateibasierte Audit-Abdeckungsmatrix (docs/audit/qc-coverage.json).
// Jede eigene Quelldatei hat einen Eintrag mit SHA-256, Bereich, Abhängigkeiten, Analysestatus, Befunden, Maßnahmen, Teststatus und
// letztem geprüftem Commit. Ändert sich eine Datei nach ihrer Prüfung, fällt ihr Status automatisch auf „geaendert-seit-pruefung“ zurück –
// so bleibt die Matrix über Kontext- und Agentenwechsel hinweg verlässlich und zeigt den DELTA-Umfang.
//
//   node scripts/audit-coverage.mjs sync                 Inventar abgleichen (neue, geänderte, entfernte Dateien), Vorprüfung eintragen
//   node scripts/audit-coverage.mjs report [--json]      Zusammenfassung nach Status und Bereich
//   node scripts/audit-coverage.mjs set <pfad|präfix/> --status <s> [--finding "…"] [--measure "…"] [--potential niedrig|mittel|hoch]
//                                       [--tests "…"] [--note "…"]   Ergebnis einer inhaltlichen Prüfung eintragen
//   node scripts/audit-coverage.mjs list --status <s> [--area <a>]   Dateien eines Status (z. B. für den Wiederaufnahmepunkt)
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const FILE = 'docs/audit/qc-coverage.json';
export const STATUSES = {
  'nicht-untersucht': 'Nicht untersucht',
  'automatisiert-vorgeprueft': 'Automatisiert vorgeprüft (zählt nicht als inhaltliche Analyse)',
  'geaendert-seit-pruefung': 'Seit der letzten Prüfung geändert – erneut prüfen',
  'inhaltlich-untersucht': 'Inhaltlich vollständig untersucht',
  'refactoring-erforderlich': 'Refactoring erforderlich',
  'refactoring-umgesetzt': 'Refactoring umgesetzt',
  'ohne-handlungsbedarf': 'Geprüft und ohne Handlungsbedarf',
  'ausgeschlossen': 'Begründet ausgeschlossen',
};
const DONE = new Set(['inhaltlich-untersucht', 'refactoring-erforderlich', 'refactoring-umgesetzt', 'ohne-handlungsbedarf', 'ausgeschlossen']);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const sha = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

// Begründete Ausschlüsse (Muster → Grund). Alles andere ist ein Prüfobjekt.
const EXCLUDE = [
  [/(^|\/)fixtures\//, 'Eingefrorener Vergleichsstand (Regressionsnachweis); Änderungen würden Nachweise ungültig machen'],
  [/^public\/assets\/3d\/lib\/|\/vendor\/|\.min\.(js|css)$/, 'Fremdbibliothek; nur Nutzung, Lizenz und Konfiguration prüfen'],
  [/^(artifacts|reports|test-results)\//, 'Erzeugte Berichte und Artefakte'],
];
const TEST = /^test\/|\.(test|spec)\.m?js$/;
const SCOPE = /\.(m?js|cjs|css|html)$/;

export function areaOf(path) {
  // Testcode ist ein eigener Analysebereich (Lauf 3): Node-Tests, Browser-Specs und Testhilfen getrennt
  if (TEST.test(path)) {
    if (/\.spec\.m?js$|^test\/ui\//.test(path)) return /helpers|audit|capture|measure|config/.test(path) ? 'test/hilfen' : 'test/browser';
    return /^test\/(helpers\/|[^/]*(fake|helper|audit|free-port))/.test(path) ? 'test/hilfen' : 'test/node';
  }
  const rules = [
    [/^server\/idle\//, 'server/idle'], [/^server\/admin/, 'server/admin'], [/^server\//, 'server'],
    [/^games\/singleplayer\//, 'games/singleplayer'], [/^games\/[^/]+\/engine\//, 'games/engine'], [/^games\/[^/]+\/(room|rules|bot)/, 'games/room'], [/^games\//, 'games'],
    [/^public\/(idle)\//, 'public/idle'], [/^public\/singleplayer\//, 'public/singleplayer'], [/^public\/games\/.*\.css$/, 'public/games-css'],
    [/^public\/games\//, 'public/games'], [/^public\/(sound|audio)\//, 'public/audio'], [/^public\/.*3d|^public\/assets\/3d\//, 'public/3d'],
    [/^public\/.*\.css$/, 'public/css'], [/^public\//, 'public/app'], [/^scripts\//, 'scripts'],
  ];
  return rules.find(([re]) => re.test(path))?.[1] || 'sonstiges';
}
function depsOf(path, text) {
  if (!/\.(m?js|cjs)$/.test(path)) return [];
  const out = new Set();
  for (const m of text.matchAll(/(?:import\s[^'"]*?from\s*|import\s*\(\s*|require\s*\(\s*)['"]([^'"]+)['"]/g)) out.add(m[1]);
  return [...out].sort();
}
function testsFor(path, tests) {
  const base = path.split('/').pop().replace(/\.(m?js|cjs|css|html)$/, '');
  if (base.length < 4) return [];
  return tests.filter((t) => t !== path && t.includes(base)).slice(0, 8);
}
const load = () => (existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { version: 1, description: 'Audit-Abdeckungsmatrix für QC-FULL-AUDIT-REFACTOR-01; Pflege mit scripts/audit-coverage.mjs', statuses: STATUSES, files: {} });
const save = (m) => { mkdirSync(dirname(FILE), { recursive: true }); writeFileSync(FILE, JSON.stringify(m, null, 1) + '\n'); };

export function sync({ duplicates = null } = {}) {
  const m = load(), head = git('rev-parse', '--short', 'HEAD');
  // auch neue, noch nicht eingecheckte Dateien (ohne Ignorierte), damit eine Prüfung vor dem Commit eingetragen werden kann
  const files = [...new Set([...git('ls-files').split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')])].filter((f) => SCOPE.test(f));
  const tests = files.filter((f) => TEST.test(f));
  const seen = new Set();
  const dup = new Map();
  for (const b of duplicates?.all || []) for (const c of b.copies) { const f = c.split(':')[0]; if (!dup.has(f)) dup.set(f, []); dup.get(f).push(`Kopie (${b.lines} Z.) ${b.copies.filter((x) => !x.startsWith(f + ':')).join(', ')}`); }
  let added = 0, changed = 0;
  for (const path of files) {
    if (!existsSync(path)) continue;
    seen.add(path);
    const text = readFileSync(path, 'utf8'), hash = sha(path), prev = m.files[path];
    const excluded = EXCLUDE.find(([re]) => re.test(path));
    const base = { sha256: hash, area: areaOf(path), lines: text.split('\n').length, deps: depsOf(path, text), tests: TEST.test(path) ? [] : testsFor(path, tests) };
    if (!prev) {
      added++;
      m.files[path] = { ...base, status: excluded ? 'ausgeschlossen' : 'automatisiert-vorgeprueft',
        reason: excluded?.[1],
        findings: dup.get(path) || [], potential: dup.has(path) ? 'mittel' : null, measures: [], testStatus: null, checkedCommit: null, checkedBy: null, precheckedCommit: head };
      continue;
    }
    Object.assign(prev, { area: base.area, lines: base.lines, deps: base.deps, tests: base.tests });
    // Lauf 3: früher pauschal ausgeschlossener Testcode wird eigener Analysebereich; eingefrorene Vergleichsstände bleiben ausgeschlossen
    if (prev.status === 'ausgeschlossen' && /^Testcode/.test(prev.reason || '') && !excluded) { prev.status = 'automatisiert-vorgeprueft'; delete prev.reason; }
    if (excluded && prev.status === 'ausgeschlossen') prev.reason = excluded[1];
    if (prev.sha256 !== hash) {
      changed++;
      if (DONE.has(prev.status) && prev.status !== 'ausgeschlossen') { prev.previousStatus = prev.status; prev.status = 'geaendert-seit-pruefung'; }
      prev.sha256 = hash;
    }
    if (dup.has(path)) prev.findings = [...new Set([...(prev.findings || []).filter((f) => !f.startsWith('Kopie (')), ...dup.get(path)])];
    if (prev.status === 'nicht-untersucht') prev.status = 'automatisiert-vorgeprueft';
    prev.precheckedCommit = head;
  }
  const removed = Object.keys(m.files).filter((p) => !seen.has(p));
  for (const p of removed) delete m.files[p];
  m.generatedAt = new Date().toISOString(); m.head = head;
  save(m);
  return { added, changed, removed: removed.length, total: Object.keys(m.files).length };
}


export const FINDING_STATUSES = [
  'offen', 'in-arbeit', 'teilweise-behoben', 'vollstaendig-behoben',
  'begruendet-nicht-sinnvoll', 'blockiert', 'erneut-aufgetreten',
];

function findingSummary(matrix) {
  const register = matrix.findingRegister || {};
  const statuses = Object.fromEntries(FINDING_STATUSES.map(status => [status, 0]));
  const classifiedSources = new Map();
  for (const [id, finding] of Object.entries(register)) {
    if (!/^QC-F-\d{3,}$/.test(id) || !Object.hasOwn(statuses, finding.status) ||
        !finding.files?.length || finding.files.some(file => !matrix.files[file]) ||
        !finding.cause || !finding.description || !finding.measure ||
        !finding.priority || !finding.risk || !Array.isArray(finding.remaining) ||
        !Array.isArray(finding.sources) ||
        (finding.status === 'vollstaendig-behoben' && (!finding.implementation || !finding.tests?.length || finding.remaining.length))) {
      throw new Error('Unvollstaendiger Audit-Befund: ' + id);
    }
    statuses[finding.status]++;
    for (const source of finding.sources) {
      if (!finding.files.includes(source.path) || !matrix.files[source.path].findings?.includes(source.text)) {
        throw new Error('Unbekannter Ursprungsbefund: ' + id + ' / ' + source.path);
      }
      if (!classifiedSources.has(source.path)) classifiedSources.set(source.path, new Set());
      classifiedSources.get(source.path).add(source.text);
    }
  }
  const pending = new Set(['offen', 'in-arbeit', 'teilweise-behoben', 'blockiert', 'erneut-aufgetreten']);
  const unclassifiedLegacyEntries = Object.entries(matrix.files).reduce((sum, [path, file]) => {
    if (file.status !== 'refactoring-erforderlich') return sum;
    return sum + (file.findings || []).filter(text => !classifiedSources.get(path)?.has(text)).length;
  }, 0);
  return {
    registered: Object.keys(register).length,
    pending: Object.entries(statuses).reduce((sum, [status, count]) => sum + (pending.has(status) ? count : 0), 0),
    statuses,
    unclassifiedLegacyEntries,
  };
}

export function recordFinding(id, finding) {
  const matrix = load();
  (matrix.findingRegister ||= {})[id] = finding;
  findingSummary(matrix);
  save(matrix);
}

export function report() {
  const m = load(), by = {}, area = {};
  for (const f of Object.values(m.files)) {
    by[f.status] = (by[f.status] || 0) + 1;
    const a = (area[f.area] ||= { total: 0, done: 0 }); a.total++; if (DONE.has(f.status)) a.done++;
  }
  const relevant = Object.values(m.files).filter((f) => f.status !== 'ausgeschlossen');
  const part = (list) => { const done = list.filter((f) => DONE.has(f.status)); const lines = (l) => l.reduce((s, f) => s + (f.lines || 0), 0); return { files: list.length, analysed: done.length, percent: list.length ? Math.round((done.length / list.length) * 1000) / 10 : 0, lines: lines(list), analysedLines: lines(done) }; };
  const isTest = (f) => f.area.startsWith('test');
  const reasons = {}; for (const f of Object.values(m.files)) if (f.status === 'ausgeschlossen') reasons[f.reason || '–'] = (reasons[f.reason || '–'] || 0) + 1;
  return { head: m.head, total: Object.keys(m.files).length, relevant: relevant.length, analysed: relevant.filter((f) => DONE.has(f.status)).length, product: part(relevant.filter((f) => !isTest(f))), tests: part(relevant.filter(isTest)), excludedReasons: reasons, byStatus: by, byArea: area, findings: findingSummary(m) };
}

export function set(target, opts) {
  if (opts.status && !STATUSES[opts.status]) throw new Error('Unbekannter Status: ' + opts.status);
  const m = load(), head = git('rev-parse', '--short', 'HEAD');
  const hits = Object.keys(m.files).filter((p) => (target.endsWith('/') ? p.startsWith(target) : p === target));
  if (!hits.length) throw new Error('Keine Datei passt: ' + target);
  for (const p of hits) {
    const f = m.files[p];
    if (opts.status) { f.status = opts.status; delete f.previousStatus; }
    if (opts.finding) f.findings = [...new Set([...(f.findings || []), opts.finding])];
    if (opts.measure) f.measures = [...new Set([...(f.measures || []), opts.measure])];
    if (opts.potential) f.potential = opts.potential;
    if (opts.tests) f.testStatus = opts.tests;
    if (opts.note) f.note = opts.note;
    if (opts.status && opts.status !== 'automatisiert-vorgeprueft') { f.checkedCommit = head; f.checkedBy = opts.by || 'claude'; f.sha256 = sha(p); }
  }
  save(m);
  return hits.length;
}

if (process.argv[1]?.replace(/\\/g, '/').endsWith('scripts/audit-coverage.mjs')) {
  const [cmd, target, ...rest] = process.argv.slice(2);
  const opt = (name) => { const all = [target, ...rest]; const i = all.indexOf('--' + name); return i >= 0 ? all[i + 1] : undefined; };
  if (cmd === 'sync') {
    const { findDuplicates } = await import('./audit-duplicates.mjs');
    console.log(sync({ duplicates: findDuplicates(undefined, 6) }));
  } else if (cmd === 'report') {
    const r = report();
    if (process.argv.includes('--json')) console.log(JSON.stringify(r, null, 2));
    else { console.log(`Stand ${r.head}: ${r.analysed} von ${r.relevant} relevanten Dateien inhaltlich bewertet (${r.total} insgesamt)`); console.log(`Produktcode: ${r.product.analysed}/${r.product.files} Dateien (${r.product.percent} %), ${r.product.analysedLines}/${r.product.lines} Zeilen · Testcode: ${r.tests.analysed}/${r.tests.files} Dateien (${r.tests.percent} %)`); console.table(r.excludedReasons); console.table(r.byStatus); console.table(r.byArea); console.log("Einzelbefunde und verbleibende unzugeordnete Alteintraege:", r.findings); }
  } else if (cmd === 'set') {
    console.log(set(target, { status: opt('status'), finding: opt('finding'), measure: opt('measure'), potential: opt('potential'), tests: opt('tests'), note: opt('note'), by: opt('by') }) + ' Datei(en) aktualisiert');
  } else if (cmd === 'list') {
    const m = load();
    for (const [p, f] of Object.entries(m.files)) if ((!opt('status') || f.status === opt('status')) && (!opt('area') || f.area === opt('area'))) console.log(p);
  } else { console.error('Befehle: sync | report [--json] | set <pfad|präfix/> --status … | list --status …'); process.exit(2); }
}
