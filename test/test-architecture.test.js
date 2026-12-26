// T-01 Prävention: Tests nutzen die gemeinsamen Helfer statt eigener Kopien, laufen wiederholbar und räumen auf.
// Ausnahmen nur mit Begründung in den Listen unten. Übersicht der Helfer: docs/agents/GEMEINSAME-KOMPONENTEN.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
const read = (f) => readFileSync(new URL(f, dir), 'utf8');

// Begründete Ausnahmen: eigener Startweg ist Teil dessen, was der Test prüft
const OWN_SERVER_START = {
  'data-safety.test.js': 'prüft den Start über server/index.js als Hauptprogramm samt Datenmigration',
  'idle-integration.test.js': 'Loader-Haken ersetzt Module, Uhr per IPC, erwartete Startfehler werden ausgewertet',
  'release-check.test.js': 'startet keinen Spieleserver, sondern einen eigenen Healthcheck-Prozess',
  'idle-quality.test.js': 'startet keinen Spieleserver (Worker für Spielstände)',
  'restore-integrity.test.js': 'startServer für den Spieleserver; separater Restore-Worker für echte Prozessabbrüche',
  'leaderboard-journal.test.js': 'startServer für den Spieleserver; eigener Schreibprozess für echte Prozessabbrüche und das Offline-Skript',
  'test-helpers.test.js': 'prüft, dass Server und Testordner mit dem Testprozess enden, und braucht dafür einen eigenen Testprozess',
};

test('Node-Tests starten den Spieleserver über test/helpers/server.js (Ausnahmen begründet)', () => {
  const own = files.filter((f) => /spawn\(process\.execPath|\bfork\(/.test(read(f)) && !f.startsWith('test-architecture'));
  assert.deepEqual(own.filter((f) => !OWN_SERVER_START[f]), [], 'neuer eigener Serverstart: startServer() aus test/helpers/server.js nutzen oder hier begründen');
  for (const f of Object.keys(OWN_SERVER_START)) assert.ok(files.includes(f), `${f} gibt es nicht mehr – Ausnahme entfernen`);
});

test('Socket-Clients in Node-Tests kommen aus test/helpers/socket.js (kein eigenes io()-Setup)', () => {
  const own = files.filter((f) => /from 'socket\.io-client'/.test(read(f)) && !f.startsWith('test-architecture'));
  assert.deepEqual(own, [], 'socketClients() aus test/helpers/socket.js nutzen');
});

// ---------- RF-07: Zufall, Ausgaben, Testdaten, Wartezeiten und Browser-Bausteine ----------
const tree = (folder, keep) => readdirSync(new URL('../' + folder, import.meta.url), { recursive: folder === 'games/' })
  .map((f) => folder + f.replaceAll('\\', '/')).filter(keep);
const NODE_TESTS = [...tree('test/', (f) => f.endsWith('.js') && f !== 'test/test-architecture.test.js'), ...tree('test/helpers/', (f) => f.endsWith('.js')), ...tree('games/', (f) => f.endsWith('.test.js'))];
const BROWSER_TESTS = [...tree('test/ui/', (f) => f.endsWith('.js')), ...tree('games/', (f) => /\.spec\.js$|\/browser-cases\.js$/.test(f))];
const source = new Map([...NODE_TESTS, ...BROWSER_TESTS].map((f) => [f, readFileSync(new URL('../' + f, import.meta.url), 'utf8')]));
/** Kein Treffer außerhalb der begründeten Ausnahmen; eine Ausnahme ohne Treffer ist überholt. */
function forbid(list, pattern, hint, allowed = {}) {
  const found = list.filter((f) => pattern.test(source.get(f)));
  assert.deepEqual(found.filter((f) => !allowed[f]), [], hint);
  assert.deepEqual(Object.keys(allowed).filter((f) => !found.includes(f)), [], 'Ausnahme nicht mehr nötig');
}

test('Node-Tests: fester Startwert statt echtem Zufall, keine losen Ausgaben, Testordner räumen sich selbst weg', () => {
  forbid(NODE_TESTS, /Math\.random\(\)/, 'seedAll() oder seeded() aus test/helpers/seeded-random.js nutzen');
  forbid(NODE_TESTS, /^\s*console\.log\(/m, 't.diagnostic() nutzen');
  forbid([...NODE_TESTS, ...BROWSER_TESTS], /\bmkdtemp(Sync)?\(/, 'tempDir() oder testDirectory() aus test/helpers/temp-dir.js nutzen', {
    'test/helpers/temp-dir.js': 'der Helfer selbst',
    'test/restore-integrity.test.js': 'der Ordner muss auf einem zweiten Dateisystem liegen',
  });
});

test('Jeder Befehl startet die Node-Tests mit festem Zufall je Datei, sonst scheitert ein seltener Fall einmal und nie wieder', () => {
  const commands = ['package.json', ...tree('scripts/', (f) => f.endsWith('.mjs')), ...tree('scripts/lib/', (f) => f.endsWith('.mjs')), ...tree('.github/workflows/', (f) => f.endsWith('.yml'))];
  const starts = commands.flatMap((f) => readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').filter((line) => /(?<![\w-])--test(?![\w-])/.test(line)).map((line) => [f, line.includes('./test/helpers/fixed-random.js')]));
  assert.deepEqual(starts.filter(([, fixed]) => !fixed), [], 'NODE_TEST aus scripts/lib/node-tests.mjs nutzen');
  assert.deepEqual(starts.map(([f]) => f).sort(), ['package.json', 'scripts/lib/node-tests.mjs']);
});

test('Kein Test läuft versehentlich allein oder ohne Grund gar nicht', () => {
  const all = [...source.keys()];
  forbid(all, /\b(test|it|describe)\.only\(/, '.only entfernen');
  forbid(all, /\btest\.skip\((?![^\n]*,\s*['"`])/, 'test.skip(Bedingung, Grund) mit Grund');
});

test('Browser-Tests: feste Wartezeiten nur für Negativnachweise und Zeitverträge, mit Begründung in derselben Zeile', () => {
  const silent = BROWSER_TESTS.flatMap((f) => source.get(f).split('\n').flatMap((line, i) => (/waitForTimeout\(/.test(line) && !/bewusst: /.test(line) ? [`${f}:${i + 1}`] : [])));
  assert.deepEqual(silent, [], 'auf einen Zustand warten (test/ui/room-state.js) oder „bewusst: …“ dahinter schreiben');
});

test('Browser-Tests: Server, Anmeldung, Bildschirmgrößen und Berührungen kommen aus den Helfern', () => {
  forbid(BROWSER_TESTS, /\b(spawn|fork)\(/, 'die Fixture app startet den Server (test/ui/helpers.js)');
  forbid(BROWSER_TESTS, /name: 'Reinkommen'/, 'login(), enterSite() oder openAdminLogin() aus test/ui/helpers.js nutzen', {
    'test/ui/helpers.js': 'die Helfer selbst',
    'test/ui/evening-plans.spec.js': 'prüft die Anmeldung mit falschem und richtigem Passwort über einen Einladungslink',
  });
  forbid(BROWSER_TESTS, /\[\s*\[1920,\s*1080\],\s*\[1440,\s*900\],\s*\[768,\s*1024\]/, 'SCREENS oder eachScreen() aus test/ui/screens.js nutzen', { 'test/ui/screens.js': 'die Liste selbst' });
  forbid(BROWSER_TESTS, /Input\.dispatchTouchEvent/, 'touchElement(), holdDirection() oder swipe() aus test/ui/arena-input.js nutzen', { 'test/ui/arena-input.js': 'die Helfer selbst' });
});

test('Browser-Tests: jede Aktion am Server wird bestätigt', () => {
  forbid(BROWSER_TESTS, /(?:^|[;{}])\s*await \w+\.evaluate\(\(\) ?=> ?send\([^;\n]*\)\);/m, 'expectRoomAction() aus test/ui/room-action.js prüft die Antwort');
});

test('Aufnahme-Skripte nutzen denselben Testserver wie die Tests', () => {
  for (const file of readdirSync(new URL('../scripts/', import.meta.url)).filter((f) => f.startsWith('capture-'))) {
    assert.doesNotMatch(readFileSync(new URL('../scripts/' + file, import.meta.url), 'utf8'), /\bspawn\(/, `${file}: capture() aus scripts/capture-page.mjs nutzen`);
  }
});
