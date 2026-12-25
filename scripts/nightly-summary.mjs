// Fasst die Teilberichte des nächtlichen Volllaufs zusammen (Markdown für die GitHub-Zusammenfassung).
// Jeder Teil hat `npm run test:all -- --only=… --shard=…` mit eigenem Berichtsordner ausgeführt und dort eine summary.json hinterlassen.
// Aufruf: node scripts/nightly-summary.mjs <Ordner mit den heruntergeladenen Teilberichten> [Zahl erwarteter Node-Teile] [Zahl erwarteter Browser-Teile]
import { findReports } from './lib/find-reports.mjs';
import { readCases } from './lib/playwright-cases.mjs';

const dir = process.argv[2] || 'berichte';
const expectNode = Number(process.argv[3]) || 4;
const expectUi = Number(process.argv[4]) || 12;

const sums = findReports(dir, 'summary.json').map(({ data }) => data);
const node = sums.filter((s) => s.parts?.node), ui = sums.filter((s) => s.parts?.ui);
const total = (list, part, key) => list.reduce((n, s) => n + (s.parts[part][key] || 0), 0);
const longest = (list) => Math.max(0, ...list.map((s) => s.totalSeconds || 0));
const fmt = (seconds) => `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`;
const failed = ui.flatMap((s) => s.parts.ui.failedTests || []), flaky = ui.flatMap((s) => s.parts.ui.flakyTests || []);
const list = (items) => (items.length ? items.map((x) => `- ${x}`).join('\n') : '- keine');

console.log('## Nächtlicher Volllauf\n');
console.log('| Teil | Dateien/Teile | bestanden | fehlgeschlagen | übersprungen | längster Teil |\n| --- | ---: | ---: | ---: | ---: | ---: |');
console.log(`| Node-Tests | ${node.length}/${expectNode} | ${total(node, 'node', 'passed')} | ${total(node, 'node', 'failed')} | ${total(node, 'node', 'skipped')} | ${fmt(longest(node))} |`);
console.log(`| Browser (Playwright) | ${ui.length}/${expectUi} | ${total(ui, 'ui', 'passed')} | ${total(ui, 'ui', 'failed')} | ${total(ui, 'ui', 'skipped')} | ${fmt(longest(ui))} |`);
console.log(`\nGesamtdauer ≈ längster Teil: ${fmt(Math.max(longest(node), longest(ui)))} (Ziel: unter 40 Minuten)`);
const covered = node.filter((s) => s.coverage);
if (covered.length) console.log('\nCoverage der Teile: ' + covered.map((s) => `${s.shard}: ${s.coverage.lines} %`).join(' · ') + ' (die zusammengeführte Gesamt-Coverage steht im Bericht-Artefakt „nacht-coverage“)');
console.log(`\n### Fehlgeschlagene Browser-Prüfungen\n${list(failed)}\n`);
console.log(`### Wackelige Browser-Prüfungen (erst im Wiederholungsversuch grün)\n${list(flaky)}`);
const badNode = node.filter((s) => s.parts.node.failed > 0 || s.parts.node.exitCode !== 0).map((s) => `Node-Teil ${s.shard}`);
if (badNode.length) console.log(`\n### Rote Node-Teile\n${list(badNode)}`);
const cutUi = ui.filter(({ parts: { ui } }) => ui.noReport || ui.exitCode && !ui.failed).map((s) => `Browser-Teil ${s.shard}`);
if (cutUi.length) console.log(`\n### Browser-Teile, die mit einem Fehler endeten, ohne eine Prüfung zu nennen\n${list(cutUi)}`);
if (node.length < expectNode || ui.length < expectUi) console.log(`\n**Achtung:** Es fehlen Teilberichte (Node ${node.length}/${expectNode}, Browser ${ui.length}/${expectUi}) – ein Teil ist abgestürzt oder wurde abgebrochen.`);

// QA-CROSSBROWSER-01: gezielte Firefox- und WebKit-Prüfungen (Playwright-JSON-Bericht je Browser)
const cross = findReports(dir, 'crossbrowser.json').map(({ data }) => data);
const crossCases = cross.flatMap(readCases);
const crossNames = (r) => [...new Set((r.config?.projects || []).map((p) => p.name))].join(', ');
console.log('\n### Firefox und WebKit (gezielt)\n');
if (!cross.length) console.log('- kein Bericht gefunden');
else {
  console.log('| Projekte | bestanden | fehlgeschlagen | wackelig | übersprungen |\n| --- | ---: | ---: | ---: | ---: |');
  for (const r of cross) console.log(`| ${crossNames(r)} | ${r.stats?.expected ?? 0} | ${r.stats?.unexpected ?? 0} | ${r.stats?.flaky ?? 0} | ${r.stats?.skipped ?? 0} |`);
  console.log(`\n${list(crossCases.filter((c) => c.status === 'failed' || c.status === 'retried').map((c) => `${c.status === 'retried' ? 'wackelig' : 'fehlgeschlagen'}: ${c.label}`))}`);
}

// Tests, die ihrer Zeitgrenze nahe kamen, mit den Messwerten des Rechners (test/ui/machine-watch.js)
console.log(`\n### Nahe an der Zeitgrenze\n${list([...ui.flatMap((s) => s.parts.ui.slowTests || []), ...crossCases.flatMap((c) => c.slow)])}`);
