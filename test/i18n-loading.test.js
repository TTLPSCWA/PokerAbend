// Englische Wörterbücher kommen erst, wenn jemand Englisch liest: Start, Umschalten, Fehlschlag, andere Tabs.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = (file) => readFileSync(new URL('../public/' + file, import.meta.url), 'utf8');
const FILES = ['/i18n-en.js', '/i18n-messages-en.js', '/i18n-rules-en.js'], settle = () => new Promise(setImmediate);
/** Eine Seite wie index.html. broken: diese Dateien lassen sich nicht laden */
function page({ language = 'de', broken = new Set(), files = FILES, before = [] } = {}) {
  const saved = new Map([['poker:language', JSON.stringify(language)]]), listeners = new Map(), requested = [], written = [], seen = [], choice = { value: language };
  const on = (name, fn) => listeners.set(name, [...(listeners.get(name) || []), fn]);
  const run = (file) => vm.runInContext(read(file), context);
  const fire = (type, event = {}) => { for (const fn of listeners.get(type) || []) fn({ type, ...event }); };
  const document = {
    readyState: 'loading', body: {}, documentElement: { lang: 'de' }, currentScript: { dataset: { en: files.join(' ') } }, addEventListener: on,
    querySelectorAll: (selector) => (selector === '[data-language]' ? [choice] : []), createElement: () => ({ remove() {} }), write: (html) => written.push(/src="([^"]+)"/.exec(html)[1]),
    head: { append: (script) => { requested.push(script.src); setImmediate(() => { if (broken.has(script.src)) script.onerror(); else run(script.src.slice(1)); }); } },
  };
  const context = vm.createContext({ document, addEventListener: on, dispatchEvent: (event) => { seen.push([event.type, event.detail]); fire(event.type, event); }, CustomEvent: class { constructor(type, options) { this.type = type; this.detail = options?.detail; } },
    MutationObserver: class { observe() {} }, localStorage: { getItem: (k) => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) } });
  context.window = context;
  for (const file of before) run(file);
  run('i18n.js');
  // So führt der Browser geschriebene Skripte aus: gleich danach, vor allen weiteren
  for (const file of written.splice(0)) { requested.push(file); if (!broken.has(file)) run(file.slice(1)); }
  const opened = context.I18n.language;
  document.readyState = 'interactive'; fire('DOMContentLoaded');
  return { I18n: context.I18n, context, requested, seen, choice, saved, broken, opened, fire };
}

test('Eine deutsche Seite lädt kein Wörterbuch; Umschalten holt es einmal und übersetzt alles', async () => {
  const { I18n, context, requested, seen, saved } = page();
  assert.deepEqual(requested, []); assert.equal(I18n.language, 'de'); assert.equal(I18n.t('Regeln'), 'Regeln');
  const games = [{ id: 'uno-test', name: 'Prüfspiel', description: 'Ein Spiel' }]; context.EN_GAMES = { 'uno-test': { name: 'Test game', description: 'A game' } };
  I18n.configureGames(games);
  assert.match(I18n.html('<b>Regeln</b>'), /data-i18n-source="Regeln"/, 'schon deutsch vorgemerkt');
  assert.doesNotMatch(I18n.html('<b>×</b><i>12</i>'), /data-i18n/, 'nur Text mit Buchstaben');
  // Die Marke wird als reiner Text zurückgeschrieben: Ein HTML-Zeichen stünde dann als „&nbsp;“ auf der Seite
  assert.equal(I18n.html('<span aria-label="Lücke">&nbsp;</span>'), '<span aria-label="Lücke" data-i18n-aria-label="Lücke">&nbsp;</span>');
  assert.doesNotMatch(I18n.html('<b>Karten &amp; Würfel</b><i title="A &#38; B">1</i>'), /data-i18n/);
  assert.equal(await I18n.select('en'), true);
  assert.deepEqual(requested.sort(), [...FILES].sort());
  assert.equal(I18n.language, 'en'); assert.equal(I18n.t('Regeln'), 'Rules'); assert.ok(context.EN_RULES.maumau.length > 2);
  assert.equal(I18n.message({ text: 'Gerade läuft keine Runde' }), 'No round is running right now');
  assert.deepEqual(seen, [['languagechange', 'en']], 'erst wenn alles da ist, und genau einmal'); assert.equal(saved.get('poker:language'), '"en"');
  I18n.select('de'); assert.equal(I18n.language, 'de', 'zurück ohne Warten'); I18n.select('en'); assert.equal(I18n.language, 'en');
  assert.equal(requested.length, FILES.length);
});

test('Eine englische Seite ist vor den übrigen Skripten bereit', () => {
  const { I18n, requested, opened, seen } = page({ language: 'en' });
  assert.equal(opened, 'en'); assert.deepEqual(requested, FILES); assert.equal(I18n.t('Regeln'), 'Rules'); assert.deepEqual(seen, []);
});

test('Lädt eine Datei nicht, bleibt die Seite ganz deutsch, meldet es und holt es mit der nächsten Verbindung nach', async () => {
  for (const language of ['de', 'en']) {
    const { I18n, seen, choice, broken, requested, fire, saved } = page({ language, broken: new Set([FILES[1]]) });
    if (language === 'de') { choice.value = 'en'; I18n.select('en'); }
    assert.equal(I18n.language, 'de'); await settle(); await settle();
    assert.equal(I18n.language, 'de'); assert.equal(I18n.t('Regeln'), 'Regeln', 'kein Gemisch'); assert.deepEqual(seen, [['languageerror', undefined]]);
    assert.equal(choice.value, 'de', 'die Auswahl zeigt, was gilt'); assert.equal(I18n.chosen, 'en'); assert.equal(saved.get('poker:language'), JSON.stringify(language));
    broken.clear(); const before = requested.length; fire('online'); await settle(); await settle();
    assert.equal(I18n.language, 'en'); assert.equal(I18n.t('Regeln'), 'Rules'); assert.deepEqual(requested.slice(before), [FILES[1]], 'nur was fehlt');
  }
});

test('Es gilt die letzte Wahl, auch wenn das Wörterbuch noch unterwegs ist', async () => {
  const { I18n, seen } = page();
  const first = I18n.select('en'); I18n.select('de');
  assert.equal(await first, false); assert.equal(I18n.language, 'de'); assert.deepEqual(seen, [['languagechange', 'de']]);
  assert.equal(await I18n.select('en'), true); assert.equal(I18n.language, 'en');
});

test('Ein anderer Tab wechselt die Sprache: Diese Seite lädt nach und schreibt nichts zurück', async () => {
  const { I18n, fire, saved } = page();
  fire('storage', { key: 'poker:language', newValue: '"en"' }); await settle(); await settle();
  assert.equal(I18n.language, 'en'); assert.equal(saved.get('poker:language'), '"de"');
});

test('Eine noch geöffnete ältere Seite lädt die Wörterbücher vor i18n.js und funktioniert wie bisher', () => {
  const { I18n, requested, opened } = page({ language: 'en', files: [], before: ['i18n-en.js', 'i18n-messages-en.js'] });
  assert.equal(opened, 'en'); assert.deepEqual(requested, []); assert.equal(I18n.t('Regeln'), 'Rules');
});

test('Index, Anmeldung und Wörterbücher nennen dieselben Dateien', () => {
  const listed = (html) => /<script src="\/i18n\.js" data-en="([^"]+)">/.exec(html)[1].split(' ');
  assert.deepEqual(listed(read('index.html')), FILES); assert.deepEqual(listed(readFileSync(new URL('../server/login.html', import.meta.url), 'utf8')), [FILES[0]]);
  for (const file of FILES) assert.ok(read(file.slice(1)).trimEnd().endsWith(`window.I18n?.loaded('${file}');`), file);
});
