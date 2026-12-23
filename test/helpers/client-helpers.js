import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { i18nContext } from '../i18n-harness.js';

const backlogKitSource = readFileSync(new URL('../../public/games/backlog-kit.js', import.meta.url), 'utf8');

/** Das echte I18n der Seite (public/i18n.js samt Wörterbuch) in der gewünschten Sprache, für einzeln geladene Clients. */
export const i18nFor = (language = 'de') => i18nContext({}, language).I18n;

/**
 * Use the actual name and language helpers while stubbing the command channel for isolated render tests.
 * I18n: dieselbe Instanz wie im geprüften Client übergeben, wenn der Test die Sprache umschaltet.
 * toast/console: nur für fehlgeschlagene Nachladeversuche (in einer vm gibt es kein dynamisches import()).
 */
export function backlogKitFor({ esc, commands, I18n = i18nFor(), toast = () => {}, console = { warn() {} } } = {}) {
  const window = {};
  vm.runInNewContext(backlogKitSource, { window, esc, I18n, toast, console });
  return { ...window.BacklogKit, ...(commands ? { commands } : {}) };
}

/** Kartenbilder der Seite in einer eigenen Umgebung: Baukasten (frenchCard, DECK, backCard) und Poker (cardHTML). prefs.deck schaltet das Blatt. */
export function cardMarkup(prefs = { deck: 'fr' }) {
  const read = (path) => readFileSync(new URL(`../../public/games/${path}`, import.meta.url), 'utf8');
  const part = (source, from, to) => source.slice(source.indexOf(from), source.indexOf(to));
  const context = i18nContext({ esc: String, prefs, usePrefs() {} });
  vm.runInContext(part(read('kit.js'), 'const MARK_SHAPE', 'function kitGame(def)'), context);
  vm.runInContext('const SUIT = SUIT_SIGN;' + part(read('poker/poker.js'), 'function cardHTML(', 'const {chipStack'), context);
  return vm.runInContext('({ frenchCard, DECK, backCard, cardHTML })', context);
}

/** Rückgabe von kitGame für Tests, die nur die Definition eines Spiels prüfen: zeichnet nichts und nimmt Zuhörer und Takte entgegen. */
export const kitStub = (extra = {}) => ({ S: null, render() {}, on() {}, every() {}, imageFallback() {}, cards: () => [], ...extra });

/**
 * Client eines Echtzeit- oder Partyspiels allein laden, ohne Seite und Server. Liefert die Definition, die das Spiel anmeldet.
 * kits: weitere Bausteine aus public/games, die das Spiel nutzt; kit: was die Anmeldung zurückgibt; globals: einzelne Seitenfunktionen ersetzen.
 */
export function roomClient(id, { language = 'de', kits = [], kit = kitStub({ S: {} }), globals = {} } = {}) {
  let definition;
  const register = (value) => { definition = value; return kit; };
  const context = vm.createContext({
    I18n: i18nFor(language), esc: String, uiText: String, session: { game: id }, toast() {}, send: async () => ({ ok: true }),
    document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] },
    pkName: () => 'x', pkForm: () => '', partyGame: register, ...globals,
  });
  const load = (path) => vm.runInContext(readFileSync(new URL(`../../public/games/${path}.js`, import.meta.url), 'utf8'), context);
  load('realtime-kit');
  context.realtimeGame = register; // nur die Hilfen des Bausteins, nicht seine Anmeldung mit Zeichenfläche und Takt
  for (const name of kits) load(name);
  load(`${id}/${id}`);
  return definition;
}
