// Gemeinsame Technik der drei Idle-Spiele: Wertebereiche, Prüfung von Spielständen, Meilensteine und Prestige.
// Kosten, Raten und Regeln stehen beim jeweiligen Spiel.
import { quantity, requireIdle, sameFields } from '../../public/idle/engine.js';

export const integer = (value, lowest, highest) => Number.isSafeInteger(value) && value >= lowest && value <= highest;
/** Eigener Eintrag der Tabelle? IDs kommen aus Anfragen und Spielständen, „constructor“ ist keine. */
export const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
export const distinct = (list, key = (item) => item) => new Set(list.map(key)).size === list.length;
/** 'FE-P3' → 3 */
export const phaseNumber = (id) => Number(id.slice(-1));

// ---------- Spielstände prüfen ----------
// Aufbau: Eine Beschreibung nennt jedes Feld mit seiner Prüfung. Eine Prüfung bekommt Wert und Pfad und liefert den Pfad der ersten
// falschen Stelle, sonst ''. Ein fehlendes oder unbekanntes Feld ist ein Fehler.
const is = (test) => (value, path) => test(value) ? '' : path;
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
export const flag = is((value) => typeof value === 'boolean');
export const exactly = (expected) => is((value) => value === expected);
export const oneOf = (values) => is((value) => values.includes(value));
export const whole = (lowest, highest = Number.MAX_SAFE_INTEGER) => is((value) => integer(value, lowest, highest));
export const moment = whole(0, 8_640_000_000_000_000);
/** Menge als Dezimaltext */
export const amount = (highest) => is((value) => {
  if (typeof value !== 'string') return false;
  try { return quantity(value) <= (highest ?? quantity(value)); } catch { return false; }
});
/** Name ohne Steuerzeichen und spitze Klammern */
export const text = (longest) => is((value) => typeof value === 'string' && value.trim().length > 0 && value.length <= longest && !/[\p{C}<>]/u.test(value));
export const optional = (check) => (value, path) => value === null ? '' : check(value, path);
export const record = (fields) => (value, path) => {
  if (!isObject(value) || !sameFields(value, fields)) return path;
  for (const key of Object.keys(fields)) { const wrong = fields[key](value[key], path + '.' + key); if (wrong) return wrong; }
  return '';
};
/** Tabelle, in der Einträge fehlen dürfen, aber keine unbekannten stehen */
export const table = (keys, check) => (value, path) => {
  if (!isObject(value)) return path;
  for (const key of Object.keys(value)) { const wrong = keys.includes(key) ? check(value[key], path + '.' + key) : path + '.' + key; if (wrong) return wrong; }
  return '';
};
export const list = (check, lowest, highest) => (value, path) => {
  if (!Array.isArray(value) || value.length < lowest || value.length > highest) return path;
  for (let i = 0; i < value.length; i++) { const wrong = check(value[i], path + '.' + i); if (wrong) return wrong; }
  return '';
};
/** Zusammenhänge: rules ist eine Tabelle Name → Bedingung. Liefert den Namen der ersten verletzten Regel, sonst ''. */
export const brokenRule = (rules, ...state) => Object.keys(rules).find((name) => !rules[name](...state)) ?? '';

/** Dauerhafter Bonus: nähert sich mit jedem Punkt der Obergrenze, die das Spiel festlegt (0.3 = höchstens +30 %) */
export const prestigeFactor = (points, limit) => 1 + limit * (1 - 0.95 ** points);

// Meilensteine stehen als Stufen je Art in der Spielkonfiguration, { licenses: [3, 10] } ergibt „licenses-3“ und „licenses-10“.
const stepsOf = (ladders, reached = () => true) => Object.entries(ladders)
  .flatMap(([type, steps]) => steps.filter((step) => reached(type, step)).map((step) => `${type}-${step}`));
/** Erreichte, noch nicht eingelöste Meilensteine; counts: aktueller Wert je Art als BigInt */
export const openMilestones = (ladders, counts, claimed) => stepsOf(ladders, (type, step) => counts[type] >= BigInt(step)).filter((id) => !claimed.includes(id));
/** Ein Punkt je eingelöstem Meilenstein, jeder höchstens einmal */
export function validPrestige({ points, claimed }, ladders) {
  const known = new Set(stepsOf(ladders));
  return integer(points, 0, 100) && points === claimed.length && distinct(claimed) && claimed.every((id) => known.has(id));
}
/** Wer eine Stufe eingelöst hat, hatte auch jede darunter: Ein Neustart löst immer alle erreichten ein. */
export const noStepSkipped = (claimed, ladders) => claimed.every((id) => {
  const [type, step] = id.split('-'), steps = ladders[type];
  return steps.slice(0, steps.indexOf(Number(step))).every((lower) => claimed.includes(`${type}-${lower}`));
});
/** Neustart nur mit genau den Meilensteinen, die der Spieler gesehen und bestätigt hat; inzwischen erreichte braucht eine neue Bestätigung. */
export function confirmMilestones(open, confirmed) {
  requireIdle(open.length > 0 && Array.isArray(confirmed) && confirmed.length === open.length && open.every((id, i) => id === confirmed[i]), 'prestige-conflict');
  return open;
}
