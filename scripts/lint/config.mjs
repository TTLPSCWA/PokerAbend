// Statische Prüfung mit ESLint: npm run lint. Beschreibung der Regeln in docs/lint.md.
// Aufgenommen sind nur Regeln, deren Meldung einen echten Fehler bedeutet. Stil und Formatierung prüft hier nichts.
import globals from 'globals';
import { projectIndex } from './project-index.mjs';
import { projectRules } from './rules.mjs';

const RULES = {
  // Namen: nicht definiert, doppelt oder versehentlich überschrieben
  'no-undef': 'error',
  'no-redeclare': ['error', { builtinGlobals: true }],
  'no-use-before-define': ['error', { functions: false, classes: false, variables: false }],
  'no-unassigned-vars': 'error',
  'no-shadow-restricted-names': 'error',
  'no-var': 'error',
  ...on('no-global-assign no-const-assign no-class-assign no-func-assign no-import-assign no-ex-assign no-delete-var'),
  // Ungenutztes. Parameter bleiben frei (Rückrufe, geerbte Methoden, bewusst Reserviertes), ebenso { weg, ...rest }.
  'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true }],
  ...on('no-unused-labels no-unused-private-class-members'),
  'no-unused-expressions': ['error', { allowShortCircuit: true, allowTernary: true }],
  // Doppeltes, von dem nur eines wirkt
  ...on('no-dupe-args no-dupe-class-members no-dupe-else-if no-dupe-keys no-duplicate-case no-self-assign no-self-compare'),
  // Ablauf: unerreichbar, immer gleich entschieden, vergessenes break oder return
  ...on('no-unreachable no-unreachable-loop no-fallthrough no-unsafe-finally no-constant-condition no-constant-binary-expression no-cond-assign for-direction'),
  ...on('array-callback-return getter-return no-setter-return no-constructor-return constructor-super no-this-before-super require-yield no-async-promise-executor'),
  'no-empty': 'error', // auch leeres catch: Wer einen Fehler schluckt, schreibt den Grund dazu
  ...on('no-debugger no-useless-catch preserve-caught-error'),
  // Vergleiche, Zahlen und Text
  eqeqeq: ['error', 'smart'],
  ...on('use-isnan valid-typeof no-compare-neg-zero no-loss-of-precision no-unsafe-negation no-unsafe-optional-chaining no-obj-calls no-new-native-nonconstructor'),
  ...on('no-invalid-regexp no-empty-character-class no-misleading-character-class no-useless-backreference no-unexpected-multiline no-template-curly-in-string'),
  'no-irregular-whitespace': ['error', { skipStrings: true, skipTemplates: true, skipRegExps: true, skipComments: true }],
  // Ausführen von Text, und Werfen ohne Aufrufliste
  ...on('no-eval no-implied-eval no-new-func no-throw-literal'),
  'spieleabend/module-names': 'error',
};
function on(names) { return Object.fromEntries(names.split(' ').map((name) => [name, 'error'])); }

// Namen, die der Browser selbst belegt. Fehlt eine eigene Variable „name“ oder „event“, nimmt er ohne Meldung window.name.
const TAKEN = 'blur close closed event external find focus frames length locationbar menubar name onerror onload open opener origin parent personalbar print screen scroll scrollbars self status statusbar stop toolbar top'
  .split(' ').map((name) => ({ name, message: `Das ist window.${name}. Fehlt hier eine eigene Variable? Sonst window.${name} schreiben.` }));

/** index: projectIndex(). Tests geben einen mit eingebautem Fehler mit. */
export function lintConfig(index = projectIndex()) {
  const all = (names, value) => Object.fromEntries([...names].map((name) => [name, value]));
  const browser = { ...all(Object.keys(globals.node), 'off'), ...globals.browser, io: 'readonly' };
  const shared = new Set([...index.names.values()].flatMap((names) => [...names]));
  // Klassisches Skript: Es darf die Namen der anderen nutzen und seine let-Variablen setzen lassen, seine eigenen aber nicht doppelt vergeben.
  const script = (file) => {
    const others = index.sharedNames(file), own = [...shared].filter((name) => !others.has(name));
    return { files: [file], languageOptions: { sourceType: 'script', globals: { ...all(others, 'writable'), ...all(own, 'off') } }, rules: { 'no-unused-vars': ['error', { ...RULES['no-unused-vars'][1], vars: 'local' }] } };
  };
  return [
    { ignores: [
      'public/vendor/**', 'public/assets/**', // fremde Bibliotheken und erzeugte Dateien
      'test/fixtures/**', 'games/*/fixtures/**', // eingefrorene Vergleichsstände, Änderungen machten die Nachweise ungültig
      'artifacts/**', 'reports/**', 'test-results/**',
    ] },
    // Server, Spielregeln, Skripte und Node-Tests
    { files: ['**/*.js', '**/*.mjs'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.node }, linterOptions: { reportUnusedDisableDirectives: 'error' }, plugins: { spieleabend: projectRules(index) }, rules: RULES },
    // Webseite: klassische Skripte mit gemeinsamem Namensraum, alles Weitere sind Module
    { files: ['public/**/*.js', 'server/admin/*.js', 'graphics/3d/*.js'], languageOptions: { globals: { ...browser, ...all(shared, 'writable') } }, rules: { 'no-restricted-globals': ['error', ...TAKEN], 'spieleabend/shared-members': 'error', 'spieleabend/kit-options': 'error' } },
    ...[...index.page, ...index.games].map(script),
    { files: ['server/admin/*.js'], languageOptions: { sourceType: 'script', globals: { ...all(shared, 'off'), I18n: 'readonly' } } }, // eigene Seite: von den gemeinsamen Skripten lädt sie nur i18n.js
    { files: ['graphics/3d/image-info.js'], languageOptions: { globals: globals.node } }, // liest Bilder beim Bauen
    { files: ['public/sw.js', 'graphics/3d/physics-worker.js'], languageOptions: { globals: globals.serviceworker }, rules: { 'no-restricted-globals': 'off' } },
    // Browser-Tests und Aufnahme-Skripte: Node außen, die Seite innen (page.evaluate)
    { files: ['test/ui/**/*.js', 'games/**/*.spec.js', 'games/**/*cases.js', 'scripts/{capture,compare}-*.mjs', 'scripts/build-monopoly-theme.mjs', 'scripts/export-design.mjs'],
      languageOptions: { globals: { ...globals.browser, ...globals.node, io: 'readonly', ...all(shared, 'writable'), ...all(index.testNames(), 'writable') } } },
    { files: ['test/idle-client.test.js'], languageOptions: { globals: { window: 'writable', document: 'writable' } } }, // stellt die Seite in Node nach

    // Ausnahme mit Grund: Die Discord-Anmeldung ist von allen Aufräumarbeiten ausgenommen, dort bleibt eine ungenutzte Laufvariable (QC-F-1053).
    { files: ['server/auth-discord.js'], rules: { 'no-unused-vars': 'off' } },
  ];
}
