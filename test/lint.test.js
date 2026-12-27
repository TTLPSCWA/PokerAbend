// npm run lint prüft das ganze Projekt. Hier steht, dass die Prüfung echte Fehler auch findet: Jeder Fall baut einen ein.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ESLint, Linter } from 'eslint';
import { lintConfig } from '../scripts/lint/config.mjs';
import { projectIndex, ROOT } from '../scripts/lint/project-index.mjs';

const source = (file) => readFileSync(join(ROOT, file), 'utf8');
const without = (file, from, to = '') => { const text = source(file); assert.ok(text.includes(from), `${file} enthält „${from}“`); return text.replace(from, to); };
const linter = new Linter({ cwd: ROOT }), clean = lintConfig();
const check = (code, filename, config = clean) => linter.verify(code, config, { filename: join(ROOT, filename) }).map(({ ruleId, message }) => ({ rule: ruleId, message }));
const rules = (...args) => check(...args).map(({ rule }) => rule);

// Ein Stand mit mehreren unabhängigen Fehlern, wie sie beim Umbauen passieren
const broken = {
  'public/core.js': without('public/core.js', 'const homeButtonHTML =', 'const homeButton ='), // wie QC-F-1056: Funktion weg, Aufrufe bleiben
  'public/games/farbenchaos/farbenchaos.js': without('public/games/farbenchaos/farbenchaos.js', '    pendingText:', '    pendingHint:'), // QC-F-1055: Option weg, Baukasten liest sie weiter
  'public/games/backlog-kit.js': without('public/games/backlog-kit.js', 'plainName,loadData};', 'plainName};'),
  'public/games/kit.js': without('public/games/kit.js', 'return { on, every,', 'return { every,'),
  'public/games/shedding-events.js': without('public/games/shedding-events.js', 'export function skipped', 'function skipped'),
  'public/games/doppelagent/doppelagent.js': source('public/games/doppelagent/doppelagent.js').replace(/\bmain\b/, 'mian'),
  'public/games/world-kit.js': source('public/games/world-kit.js') + '\nconst toast = () => {};\n',
};
const damaged = lintConfig(projectIndex(broken));
const finds = (file, rule, text) => {
  const found = check(broken[file] ?? source(file), file, damaged).filter((m) => m.rule === rule && m.message.includes(text));
  assert.ok(found.length, `${file}: ${rule} meldet „${text}“ nicht`);
  assert.ok(!check(source(file), file).some((m) => m.rule === rule && m.message.includes(text)), `${file}: meldet auch ohne Fehler`);
};

test('Eine entfernte gemeinsame Funktion fällt in jeder Datei auf, die sie noch aufruft', () => {
  for (const file of ['public/games/kit.js', 'public/games/poker/poker.js']) finds(file, 'no-undef', 'homeButtonHTML');
});

test('Eine entfernte Spieloption fällt beim Spiel auf, auch wenn andere Spiele sie noch mitgeben, und beim Baukasten', () => {
  const uno = 'public/games/farbenchaos/farbenchaos.js';
  finds(uno, 'spieleabend/kit-options', 'braucht die Option „pendingText“');
  finds(uno, 'spieleabend/kit-options', 'kennt die Option „pendingHint“ nicht');
  finds('public/games/card-shedding.js', 'spieleabend/kit-options', 'kein Spiel gibt sie mit');
  finds('public/games/doppelagent/doppelagent.js', 'spieleabend/kit-options', 'kitGame braucht die Option „main“');
});

test('Ein fehlendes Mitglied gemeinsamer Objekte und des Baukastens fällt auf', () => {
  const uses = (pattern) => projectIndex().games.find((file) => pattern.test(source(file)));
  finds(uses(/BacklogKit\.loadData\(/), 'spieleabend/shared-members', 'BacklogKit.loadData');
  finds(uses(/\bkit\.on\(/), 'spieleabend/shared-members', 'kit.on');
});

test('Ein Import ohne passenden Export oder ohne Datei fällt auf, auch bei await import()', () => {
  finds('public/games/farbenchaos/experience.js', 'spieleabend/module-names', 'skipped');
  assert.deepEqual(rules("import { gibtEsNicht } from './random.js';\nexport default gibtEsNicht;\n", 'server/beispiel.js'), ['spieleabend/module-names']);
  assert.deepEqual(rules("import './gibt-es-nicht.js';\n", 'server/beispiel.js'), ['spieleabend/module-names']);
  assert.deepEqual(rules("const { falsch } = await import('/games/shedding-events.js');\nexport default falsch;\n", 'public/games/beispiel.js'), ['spieleabend/module-names']);
  assert.deepEqual(rules("import { die, shuffle as mix } from './random.js';\nexport default [die, mix];\n", 'server/beispiel.js'), []);
});

test('Zwei Skripte der Seite dürfen denselben Namen nicht vergeben', () => finds('public/games/world-kit.js', 'no-redeclare', 'toast'));

test('Jede Umgebung kennt ihre eigenen Namen und keine fremden', () => {
  assert.deepEqual(check('export default lastState;\n', 'server/beispiel.js').map((m) => m.message), ["'lastState' is not defined."]);
  assert.deepEqual(rules('export default document.title;\n', 'games/beispiel/room.js'), ['no-undef']);
  assert.deepEqual(rules('export default process.env;\n', 'public/games/beispiel.js'), ['no-undef'], 'kein Node im Browser');
  assert.deepEqual(rules('export default [document.title, I18n.t("x"), socket.connected];\n', 'public/games/beispiel.js'), []);
  assert.deepEqual(rules('export default (page) => page.evaluate(() => [lastState, document.title, process.version]);\n', 'test/ui/beispiel.spec.js'), []);
  assert.deepEqual(rules('export default lastState;\n', 'test/beispiel.test.js'), ['no-undef'], 'Node-Test ohne Seite');
  assert.deepEqual(rules('export default name;\n', 'public/games/beispiel.js'), ['no-restricted-globals'], 'window.name statt einer vergessenen Variable');
  assert.deepEqual(rules('document.title = I18n.t("x");\n', 'server/admin/admin.js'), []);
  assert.deepEqual(rules('document.title = lastState.code;\n', 'server/admin/admin.js'), ['no-undef'], 'die Verwaltung lädt nur i18n.js, nicht die Skripte der Spiele');
});

const EXAMPLES = {
  'no-undef': 'export default () => fehlt();', 'no-const-assign': 'const a = 1; a = 2; export default a;', 'no-dupe-keys': 'export default { a: 1, a: 2 };',
  'no-dupe-class-members': 'export default class { a() {} a() {} }', 'no-dupe-else-if': 'export default (a) => { if (a) return 1; else if (a) return 2; return 3; };',
  'no-duplicate-case': 'export default (a) => { switch (a) { case 1: return 1; case 1: return 2; default: return 3; } };',
  'no-unreachable': 'export default () => { return 1; fetch("/"); };', 'no-fallthrough': 'export default (a) => { let b = 0; switch (a) { case 1: b = 1; case 2: b = 2; } return b; };',
  'no-constant-binary-expression': 'export default (a) => (a + 1) ?? 2;', 'no-cond-assign': 'export default (a) => { if (a = 1) return a; return 0; };',
  'array-callback-return': 'export default (list) => list.map((x) => { x.y = 1; });', 'no-unused-vars': 'const rest = 1; export default 2;', 'no-self-assign': 'export default (a) => { a = a; };',
  'no-unsafe-optional-chaining': 'export default (a) => (a?.b).c;', 'use-isnan': 'export default (a) => a === NaN;', 'valid-typeof': 'export default (a) => typeof a === "strnig";',
  'no-empty': 'export default () => { try { fetch("/"); } catch {} };', 'preserve-caught-error': 'export default () => { try { fetch("/"); } catch (e) { throw new Error("x " + e.message); } };',
  'no-template-curly-in-string': 'export default "Hallo $' + '{name}";', 'no-throw-literal': 'export default () => { throw "Text"; };', eqeqeq: 'export default (a) => a == 1;', 'no-var': 'var a = 1; export default a;',
  'no-async-promise-executor': 'export default new Promise(async (done) => { done(); });', 'no-unassigned-vars': 'let a; export default () => a;', 'no-eval': 'export default (a) => eval(a);',
};
for (const [rule, code] of Object.entries(EXAMPLES)) test(`Beispiel für ${rule}`, () => assert.ok(rules(code + '\n', 'server/beispiel.js').includes(rule), rule));

test('Erlaubt bleibt, was kein Fehler ist: freie Parameter, == null, begründetes catch, Kurzschluss', () => {
  const code = 'export default (a, frei) => { try { a?.run(); a && a.go(); } catch { /* egal: nur Zierde */ } const { weg, ...rest } = a; return a == null ? 0 : rest; };\n';
  assert.deepEqual(rules(code, 'server/beispiel.js'), []);
});

test('Geprüft wird der eigene Code, nicht Fremdes, Erzeugtes und eingefrorene Vergleichsstände', async () => {
  const eslint = new ESLint({ cwd: ROOT });
  for (const file of ['server/index.js', 'games/uno/index.js', 'public/core.js', 'public/games/shedding-events.js', 'scripts/test-fast.mjs', 'test/lint.test.js', 'test/ui/helpers.js', 'eslint.config.js']) assert.equal(await eslint.isPathIgnored(file), false, file);
  for (const file of ['public/vendor/x.js', 'public/assets/3d/generated/engine.mjs', 'test/fixtures/source-archive/x/server/index.js', 'games/five-card-draw/fixtures/poker-baseline.js']) assert.equal(await eslint.isPathIgnored(file), true, file);
});

test('Der schnelle Prüfpfad und damit die CI prüfen zuerst den Code, das Image bekommt ESLint nicht', () => {
  const { scripts, dependencies, devDependencies } = JSON.parse(source('package.json'));
  assert.equal(scripts.lint, 'eslint .');
  assert.match(scripts['test:fast'], /^npm run lint && /);
  assert.match(source('.github/workflows/docker.yml'), /npm run test:fast/);
  for (const name of ['eslint', 'globals']) { assert.ok(devDependencies[name]); assert.ok(!dependencies[name]); }
  const lock = JSON.parse(source('package-lock.json')).packages;
  assert.equal(lock['node_modules/eslint'].dev, true); assert.equal(lock['node_modules/globals'].dev, true);
});
