import { seededRandom } from '../../games/bot-strategies/index.js';
import { current, from, install } from './random-source.js';

export const seeded = (seed = 1) => seededRandom(seed);

const usual = current(); // der Zufall der Testdatei (fixed-random.js), ohne ihn der echte

/** Mischen und Würfel der Räume (crypto.randomInt) und Math.random folgen ab jetzt im ganzen Prozess dem Startwert (Testserver).
 *  Schlüssel, Tokens und Sitzungen (crypto.randomBytes) bleiben echt zufällig. */
export function seedProcess(seed) {
  const next = seededRandom(seed);
  install(from(next));
  return next;
}
/** Macht einen ganzen Test wiederholbar. Scheitert er, läuft er mit demselben Startwert genauso ab. Ein zweiter Aufruf beginnt
 *  von vorn, nach dem Test geht es weiter wie davor. Gibt den Zufall für Bot-Züge zurück. */
export function seedAll(t, seed) {
  t.after(() => install(usual));
  return seedProcess(seed);
}

// Preserve existing tests that consumed either the full word or its high 24 bits.
export function seededInteger(seed, shift = 0) {
  const next = seeded(seed);
  return limit => ((next() * 0x100000000) >>> shift) % limit;
}

// Keep the historical Number arithmetic for simulations with fixed input traces.
export function legacySeeded(seed = 42) {
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}
