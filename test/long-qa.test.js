// Die langen Prüfungen laufen einmal pro Woche von selbst (docs/langzeit-qa.md). Hier fällt auf, wenn eine Prüfung nur auf Wunsch läuft und dort fehlt,
// wenn der Ablauf mehr darf als nötig, oder wenn seine Zusammenfassung etwas verschweigt.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { LONG_SPECS, LONG_SWITCHES } from '../scripts/lib/long-qa.mjs';
import { tempDir } from './helpers/temp-dir.js';

const root = resolve(import.meta.dirname, '..'), read = (file) => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n');
const workflow = read('.github/workflows/langzeit-qa.yml'), nightly = read('.github/workflows/docker.yml');

test('Jede Prüfung, die nur auf Wunsch läuft, gehört zur Langzeitprüfung', () => {
  const specs = ['test/ui', 'games'].flatMap((dir) => readdirSync(join(root, dir), { recursive: true }).map((file) => relative(root, join(root, dir, file)).replaceAll('\\', '/'))).filter((file) => /(?:\.spec|\/ui\.spec)\.js$/.test(file));
  assert.ok(specs.length > 150, `nur ${specs.length} Specs gefunden`);
  const optIn = specs.flatMap((file) => [...new Set([...read(file).matchAll(/\.skip\(\s*!?process\.env\.([A-Z0-9_]+)/g)].map((m) => m[1]))].map((name) => ({ file, name })));
  assert.deepEqual([...new Set(optIn.map(({ file }) => file))].sort(), [...LONG_SPECS].sort());
  assert.deepEqual([...new Set(optIn.map(({ name }) => name))].sort(), Object.keys(LONG_SWITCHES).sort());
});

test('Der Ablauf läuft wöchentlich und von Hand, darf nur lesen und veröffentlicht nichts', () => {
  assert.match(workflow, /^ {4}- cron: '\d+ \d+ \* \* [0-6]'/m);
  assert.match(workflow, /^ {2}workflow_dispatch:$/m);
  assert.deepEqual([...workflow.matchAll(/^ *permissions:\n((?: {2,}.+\n)+)/gm)].map((m) => m[1].trim()), ['contents: read'], 'nur Lesen, in keinem Job mehr');
  for (const forbidden of [/packages:/, /secrets\./, /GITHUB_TOKEN/, /docker\/(?:login|build-push)-action/, /ghcr\.io/, /\bssh\b/, /git push/]) assert.doesNotMatch(workflow, forbidden);
  assert.equal(workflow.match(/uses: actions\/checkout@/g).length, workflow.match(/persist-credentials: false/g).length, 'kein Zugang bleibt im Arbeitsordner');
  assert.doesNotMatch(workflow, /run:[^\n]*\$\{\{ *(?:inputs|github\.event)/, 'Eingaben stehen nie in einem Befehl');
  assert.match(workflow, /npm run test:long -- --only=ui/); assert.match(workflow, /npm run test:long -- --only=node/);
  for (const name of ['TEST_SEED', 'DISTURB_SEED', 'A11Y_SEED', 'LANGUAGE_SEED']) assert.match(workflow, new RegExp(`${name}: \\$\\{\\{ github\\.run_number \\}\\}`), 'jede Woche ein anderer Zufall');
});

test('Der normale Push bleibt so kurz wie vorher, und beide Abläufe benutzen dasselbe Browser-Image', () => {
  assert.doesNotMatch(nightly, /test:long|--long|RELEASE_AUDIT|B24_AUDIT/);
  assert.match(workflow, /push:[^\n]*\n {4}branches: \[main\]\n {4}paths: \['\.github\/workflows\/langzeit-qa\.yml'\]/);
  const image = (text) => /mcr\.microsoft\.com\/playwright:\S+/.exec(text)[0];
  assert.equal(image(workflow), image(nightly));
});

test('Teilberichte überschreiben sich beim Zusammenführen nicht', () => {
  for (const text of [workflow, nightly]) assert.doesNotMatch(text, /merge-multiple: true/);
});

const SHA = 'a'.repeat(40);
/** Berichtsordner wie nach dem Lauf: je Teil summary.json und der JSON-Bericht von Playwright */
function reports(t, { parts = 2, commit = SHA, ui = { exitCode: 0, failed: 0 }, node = { total: 96, passed: 96, failed: 0, skipped: 0, seconds: 700, exitCode: 0 } } = {}) {
  const dir = tempDir('langzeit-');
  const result = (status, duration, extra = {}) => ({ status, duration, stdout: [], ...extra });
  const spec = (title, status, results, extra = {}) => ({ title, file: 'release-games.spec.js', line: 7, tests: [{ projectName: 'mobil', status, results, annotations: [], ...extra }] });
  const cases = [
    spec('gut', 'expected', [result('passed', 4000)]),
    spec('kaputt', 'unexpected', [result('failed', 5000, { error: { message: '\u001b[31mKnopf fehlt\u001b[39m\nCall log' } }), result('failed', 5000)]),
    spec('erst später', 'flaky', [result('failed', 6000, { error: { message: 'zu spät' } }), result('passed', 6000)]),
    spec('nur Rechner', 'skipped', [], { annotations: [{ type: 'skip', description: 'nur am Rechner' }] }),
    spec('langsam', 'expected', [result('passed', 90000, { stdout: [{ text: '[langsam] mobil › langsam: 90.0 s von 90.0 s\n' }] })]),
  ];
  for (let part = 1; part <= parts; part++) {
    const at = join(dir, `langzeit-bericht-${part}`); mkdirSync(at);
    writeFileSync(join(at, 'summary.json'), JSON.stringify({ commit: part === 1 ? SHA : commit, totalSeconds: 60 * part, parts: { ui } }));
    if (!ui.noReport) writeFileSync(join(at, 'playwright.json'), JSON.stringify({ suites: [{ title: 'release-games.spec.js', file: 'release-games.spec.js', specs: part === 1 ? cases : [cases[0]] }] }));
  }
  if (node) { const at = join(dir, 'langzeit-bericht-node'); mkdirSync(at); writeFileSync(join(at, 'summary.json'), JSON.stringify({ commit: SHA, totalSeconds: 700, parts: { node } })); }
  return dir;
}
const summarize = (dir, expected = 2) => { const run = spawnSync(process.execPath, [join(root, 'scripts/long-qa-summary.mjs'), dir, String(expected), SHA], { encoding: 'utf8' }); assert.equal(run.stderr, ''); return run; };

test('Die Zusammenfassung zählt ausgeführt, übersprungen, zweiten Versuch und gescheitert getrennt', (t) => {
  const { stdout, status } = summarize(reports(t));
  assert.match(stdout, new RegExp(`Geprüfter Commit: \`${SHA}\` \\(Version \\d`));
  assert.match(stdout, /\| Spiele bis zum Ende, Handy \| 5 \| 3 \| 1 \| 1 \| 1 \| 2 min 0 s \|/);
  assert.match(stdout, /\| Node-Tests und Störungen am Tisch mit neuem Zufall \| 96 \| 96 \| – \| 0 \| 0 \| 11 min 40 s \|/);
  assert.match(stdout, /### Gescheitert\n\n- mobil › release-games\.spec\.js:7 › kaputt\n {2}Knopf fehlt · Call log\n/);
  assert.match(stdout, /### Erst im zweiten Versuch bestanden\n\n- .*erst später\n {2}zu spät\n/);
  assert.match(stdout, /### Übersprungen\n\n- .*nur Rechner: nur am Rechner\n/);
  assert.match(stdout, /### Nahe an der Zeitgrenze\n\n- mobil › langsam: 90\.0 s von 90\.0 s\n/);
  assert.equal(status, 1, 'ein gescheiterter Test macht den Lauf rot');
});

test('Die Zusammenfassung meldet fehlende Teile, einen anderen Commit und gescheiterte Node-Tests', (t) => {
  const missing = summarize(reports(t, { node: null }), 6);
  assert.match(missing.stdout, /Es fehlen Teilberichte \(Browser 2\/6\)/); assert.match(missing.stdout, /Der Bericht zu den Node-Tests fehlt/); assert.equal(missing.status, 1);
  assert.match(summarize(reports(t, { commit: 'b'.repeat(40) })).stdout, /Nicht alle Teile haben denselben Commit geprüft: b{40}/);
  for (const ui of [{ exitCode: 1, failed: 0, noReport: true }, { exitCode: 1, failed: 0 }]) { // abgestürzt, bevor oder während der Bericht entstand
    const crashed = summarize(reports(t, { ui }));
    assert.match(crashed.stdout, /2 von 2 Browser-Teilen endeten mit einem Fehler/); assert.equal(crashed.status, 1);
  }
  assert.match(summarize(reports(t, { node: { total: 96, passed: 95, failed: 1, skipped: 0, seconds: 1, exitCode: 1 } })).stdout, /Mit dem Startwert aus dem Protokoll/);
});

test('Die Anleitung beschreibt den Ablauf', () => {
  assert.ok(existsSync(join(root, 'docs/langzeit-qa.md')));
  const doc = read('docs/langzeit-qa.md');
  for (const word of ['npm run test:long', 'TEST_SEED', 'DISTURB_SEED', ...Object.keys(LONG_SWITCHES)]) assert.ok(doc.includes(word), word);
});
