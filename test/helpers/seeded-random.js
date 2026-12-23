import crypto from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';
import { seededRandom } from '../../games/bot-strategies/index.js';

export const seeded = (seed = 1) => seededRandom(seed);

const real = { random: Math.random, randomInt: crypto.randomInt };
function useRandom(random, randomInt) { Math.random = random; crypto.randomInt = randomInt; syncBuiltinESMExports(); }

/** Mischen und Würfel der Räume (crypto.randomInt) und Math.random folgen ab jetzt im ganzen Prozess dem Startwert (Testserver).
 *  Schlüssel, Tokens und Sitzungen (crypto.randomBytes) bleiben echt zufällig. */
export function seedProcess(seed) {
  const next = seededRandom(seed);
  useRandom(next, (from, to) => (typeof to === 'number' ? from + Math.floor(next() * (to - from)) : Math.floor(next() * from)));
  return next;
}
/** Macht einen ganzen Test wiederholbar. Scheitert er, läuft er mit demselben Startwert genauso ab. Ein zweiter Aufruf beginnt
 *  von vorn, nach dem Test gilt wieder echter Zufall. Gibt den Zufall für Bot-Züge zurück. */
export function seedAll(t, seed) {
  t.after(() => useRandom(real.random, real.randomInt));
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
