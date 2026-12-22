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

/** Rückgabe von kitGame für Tests, die nur die Definition eines Spiels prüfen: zeichnet nichts und nimmt Zuhörer und Takte entgegen. */
export const kitStub = (extra = {}) => ({ S: null, render() {}, on() {}, every() {}, imageFallback() {}, cards: () => [], ...extra });
