// Einstellungen (V2-05/V2-15): ein validiertes Schema für alles, was an der Spieler-ID hängt und auf allen verbundenen Geräten gilt.
// Rein lokale Anzeigen (Theme, Filter, Blöcke) stehen hier; öffentliche Privatsphäre steht getrennt in account.privacy (V2-04).
// UI-Ausblenden ändert nie Rechte oder Spielregeln – der Server prüft Berechtigungen unabhängig von diesen Werten.
// Listen werden streng geprüft: Ein älterer Server lehnt ihm unbekannte Kennungen (z. B. tables) mit 400 ab. Server und Client immer gemeinsam ausrollen.
import { msg } from '../public/message.js';

export const CATEGORIES = ['karten', 'wuerfel', 'brett', 'party', 'einzelspieler'];
export const BLOCKS = ['presence', 'recent', 'favorites', 'achievements', 'leaderboard', 'reviews', 'planning', 'roadmap', 'tickets', 'tables'];
export const FILTERS = ['all', 'fav', 'p2', 'p34', 'p56', 'p7'];

export const SETTINGS_DEFAULTS = Object.freeze({
  display: Object.freeze({ theme: 'classic', cardSize: 'normal', calm: false, reduceGlass: false, language: 'de' }),
  controls: Object.freeze({ doubleTap: true, confirmations: true }),
  hub: Object.freeze({ hiddenCategories: Object.freeze([]), defaultFilter: 'all', hiddenBlocks: Object.freeze([]) }),
  sound: Object.freeze({ enabled: true, master: 1, effects: 1, atmosphere: 0, speech: 1, mutedGames: Object.freeze([]) }),
});

const bool = (v) => typeof v === 'boolean';
const volume = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1;
const gameIds = (v) => Array.isArray(v) && v.length <= 200 && v.every(id => typeof id === 'string' && /^[a-z0-9][a-z0-9-]{0,63}$/.test(id));
const oneOf = (list) => (v) => typeof v === 'string' && list.includes(v);
const subset = (list, retired = []) => (v) => Array.isArray(v) && v.length <= list.length * 2 && v.every((x) => typeof x === 'string' && (list.includes(x) || retired.includes(x)));
// Jedes Feld: Prüfung und Bereinigung. Alles Unbekannte oder Ungültige fällt auf den Standard (bzw. den bisherigen Wert) zurück.
// Bis 3.40.6 gab es die Kategorie „idle“. Gespeicherte Listen, die sie nennen, bleiben gültig; der Eintrag fällt beim Lesen weg.
const RETIRED_CATEGORIES = ['idle'];
const FIELDS = {
  display: { theme: oneOf(['classic', 'night']), cardSize: oneOf(['normal', 'large', 'xl']), calm: bool, reduceGlass: bool, language: oneOf(['de', 'en']) },
  controls: { doubleTap: bool, confirmations: bool },
  hub: { hiddenCategories: subset(CATEGORIES, RETIRED_CATEGORIES), defaultFilter: oneOf(FILTERS), hiddenBlocks: subset(BLOCKS) },
  sound: { enabled: bool, master: volume, effects: volume, atmosphere: volume, speech: volume, mutedGames: gameIds },
};
const clone = (v) => (Array.isArray(v) ? [...v] : v);
const fresh = () => Object.fromEntries(Object.entries(SETTINGS_DEFAULTS).map(([s, o]) => [s, Object.fromEntries(Object.entries(o).map(([k, v]) => [k, clone(v)]))]));

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
// Gültige Werte aus input nach out übernehmen; Unbekanntes und Ungültiges bleibt außen vor
function takeValid(out, input) {
  if (!isObject(input)) return out;
  for (const [section, fields] of Object.entries(FIELDS)) {
    const values = input[section];
    if (!isObject(values)) continue;
    for (const [key, valid] of Object.entries(fields)) {
      if (Object.hasOwn(values, key) && valid(values[key])) out[section][key] = Array.isArray(values[key]) ? [...new Set(values[key])].filter((entry) => key !== 'hiddenCategories' || CATEGORIES.includes(entry)) : values[key];
    }
  }
  return out;
}
/** Beliebige Eingabe → immer ein vollständiges, gültiges Objekt */
export const sanitizeSettings = (input) => takeValid(fresh(), input);
export const mergeSettings = (base, patch) => takeValid(sanitizeSettings(base), patch);
// Ein Patch ist gültig, wenn er nur bekannte Bereiche/Felder mit gültigen Werten enthält (für die Schnittstelle: ablehnen statt still ignorieren)
/** Grund als Text oder Meldung (msg), sonst '' */
export function patchProblem(patch) {
  if (!isObject(patch) || !Object.keys(patch).length) return 'Ungültige Einstellungen';
  for (const [section, p] of Object.entries(patch)) {
    if (!Object.hasOwn(FIELDS, section) || !isObject(p) || !Object.keys(p).length) return msg`Unbekannter Bereich: ${section.slice(0, 60)}`;
    for (const [key, value] of Object.entries(p)) if (!Object.hasOwn(FIELDS[section], key)) return msg`Unbekannte Einstellung: ${key.slice(0, 60)}`; else if (!FIELDS[section][key](value)) return msg`Ungültiger Wert für ${key}`;
  }
  return '';
}
export const isDefault = (settings) => JSON.stringify(sanitizeSettings(settings)) === JSON.stringify(SETTINGS_DEFAULTS);
