// Gemeinsame Technik der drei Idle-Spiele: Wertebereiche, Meilensteine und Prestige. Kosten, Raten und Regeln stehen beim jeweiligen Spiel.
import { requireIdle } from '../../public/idle/engine.js';

export const integer = (value, lowest, highest) => Number.isSafeInteger(value) && value >= lowest && value <= highest;
/** Eigener Eintrag der Tabelle? IDs kommen aus Anfragen und Spielständen, „constructor“ ist keine. */
export const has = (table, id) => typeof id === 'string' && Object.hasOwn(table, id);
export const distinct = (list, key = (item) => item) => new Set(list.map(key)).size === list.length;
/** 'FE-P3' → 3 */
export const phaseNumber = (id) => Number(id.slice(-1));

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
/** Neustart nur mit genau den Meilensteinen, die der Spieler gesehen und bestätigt hat; inzwischen erreichte braucht eine neue Bestätigung. */
export function confirmMilestones(open, confirmed) {
  requireIdle(open.length > 0 && Array.isArray(confirmed) && confirmed.length === open.length && open.every((id, i) => id === confirmed[i]), 'prestige-conflict');
  return open;
}
