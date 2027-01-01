// Fasst die Teile der Langzeitprüfung zusammen (Markdown für die GitHub-Zusammenfassung und das Protokoll).
// Jeder Teil hat `npm run test:long -- --only=… --shard=… --reports=…` ausgeführt und einen Berichtsordner hinterlassen.
// Aufruf: node scripts/long-qa-summary.mjs <Ordner mit den Teilberichten> <erwartete Browser-Teile> <erwarteter Commit>
// Endet mit Code 1, wenn etwas gescheitert ist, ein Teil fehlt oder ein Teil einen anderen Commit geprüft hat.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findReports } from './lib/find-reports.mjs';
import { readCases } from './lib/playwright-cases.mjs';

const [dir = 'berichte', expected = '6', commit = ''] = process.argv.slice(2);
const version = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json'), 'utf8')).version;
const parts = findReports(dir, 'summary.json'), ui = parts.filter(({ data }) => data.parts?.ui), node = parts.filter(({ data }) => data.parts?.node);
const cases = ui.flatMap(({ file }) => { const report = join(dirname(file), 'playwright.json'); return existsSync(report) ? readCases(JSON.parse(readFileSync(report, 'utf8'))) : []; });

const NAMES = { 'release-games.spec.js': 'Spiele bis zum Ende', 'release-solo.spec.js': 'Einzelspiele bis zum Ende', 'b24-responsive-audit.spec.js': 'Oberflächen in 16 Fenstergrößen', 'a11y-audit.spec.js': 'Barrierefreiheit', 'end-states.spec.js': 'Spielende und Effekte', 'language-audit.spec.js': 'Deutsch und Englisch', 'bad-connection.spec.js': 'Spiele bei schlechter Verbindung' };
const minutes = (seconds) => `${Math.floor(seconds / 60)} min ${Math.round(seconds % 60)} s`;
const list = (items) => (items.length ? items.map((item) => `- ${item}`).join('\n') : '- keine');
const firstLine = (text) => text.split('\n').map((line) => line.trim()).filter(Boolean).slice(0, 3).join(' · ').slice(0, 400);
const count = (group, status) => group.filter((c) => c.status === status).length;
const row = (name, group) => {
  const skipped = count(group, 'skipped');
  return `| ${name} | ${group.length - skipped} | ${count(group, 'passed')} | ${count(group, 'retried')} | ${count(group, 'failed')} | ${skipped} | ${minutes(group.reduce((sum, c) => sum + c.seconds, 0))} |`;
};

const problems = [];
if (ui.length < Number(expected)) problems.push(`Es fehlen Teilberichte (Browser ${ui.length}/${expected}). Ein Teil ist abgestürzt oder wurde abgebrochen.`);
const cut = ui.filter(({ file, data: { parts: { ui } } }) => ui.noReport || ui.exitCode && !ui.failed || !existsSync(join(dirname(file), 'playwright.json')));
if (cut.length) problems.push(`${cut.length} von ${ui.length} Browser-Teilen endeten mit einem Fehler, ohne eine gescheiterte Prüfung zu nennen. Hier kann etwas fehlen, die Ursache steht im Protokoll des Teils.`);
if (!node.length) problems.push('Der Bericht zu den Node-Tests fehlt.');
const others = [...new Set(parts.map(({ data }) => data.commit))].filter((sha) => sha !== commit);
if (commit && others.length) problems.push(`Nicht alle Teile haben denselben Commit geprüft: ${others.map((sha) => sha || 'unbekannt').join(', ')}`);

const out = ['## Langzeitprüfung', '', `Geprüfter Commit: \`${commit || parts[0]?.data.commit || 'unbekannt'}\` (Version ${version})`, '',
  '| Prüfung | ausgeführt | im ersten Versuch bestanden | im zweiten Versuch bestanden | gescheitert | übersprungen | Rechenzeit |', '| --- | ---: | ---: | ---: | ---: | ---: | ---: |'];
const groupName = (c) => `${NAMES[c.file.split('/').at(-1)] || c.file}, ${c.project === 'mobil' ? 'Handy' : 'Rechner'}`;
for (const name of [...new Set(cases.map(groupName))].sort((a, b) => a.localeCompare(b, 'de'))) out.push(row(name, cases.filter((c) => groupName(c) === name)));
for (const { data } of node) {
  const p = data.parts.node;
  out.push(`| Node-Tests und Störungen am Tisch mit neuem Zufall | ${p.total - p.skipped} | ${p.passed} | – | ${p.failed} | ${p.skipped} | ${minutes(p.seconds)} |`);
}
const failed = cases.filter((c) => c.status === 'failed'), retried = cases.filter((c) => c.status === 'retried'), skipped = cases.filter((c) => c.status === 'skipped');
const badNode = node.filter(({ data }) => data.parts.node.failed || data.parts.node.exitCode);
if (badNode.length) problems.push('Node-Tests: Welcher gescheitert ist, steht im Protokoll und in node-tests.xml. Mit dem Startwert aus dem Protokoll läuft er genauso noch einmal (docs/langzeit-qa.md).');
out.push('', `Längster Teil: ${minutes(Math.max(0, ...parts.map(({ data }) => data.totalSeconds || 0)))}`);
if (problems.length) out.push('', '### Achtung', '', list(problems));
out.push('', '### Gescheitert', '', list(failed.map((c) => `${c.label}\n  ${firstLine(c.error)}`)));
out.push('', '### Erst im zweiten Versuch bestanden', '', list(retried.map((c) => `${c.label}\n  ${firstLine(c.error)}`)));
out.push('', '### Übersprungen', '', list(skipped.map((c) => `${c.label}${c.reason ? `: ${c.reason}` : ''}`)));
out.push('', '### Nahe an der Zeitgrenze', '', list(cases.flatMap((c) => c.slow)));
out.push('', '### Längste Prüfungen', '', list([...cases].sort((a, b) => b.seconds - a.seconds).slice(0, 10).map((c) => `${minutes(c.seconds)}: ${c.label}`)));
console.log(out.join('\n'));
process.exitCode = failed.length || badNode.length || problems.length ? 1 : 0;
