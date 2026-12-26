// Woher Math.random und crypto.randomInt (Mischen, Würfel) ihre Zahlen nehmen. Ohne Produktcode, damit fixed-random.js vor jeder Testdatei schnell lädt.
import crypto from 'node:crypto';
import { syncBuiltinESMExports } from 'node:module';

export const current = () => ({ random: Math.random, randomInt: crypto.randomInt });
export function install({ random, randomInt }) { Math.random = random; crypto.randomInt = randomInt; syncBuiltinESMExports(); }

/** Beide Quellen aus einem Zufall next(). Unmögliche Grenzen wirft randomInt wie das echte, sonst fiele der Griff in eine leere Liste nicht auf. */
export const from = (next) => ({
  random: next,
  randomInt(a, b) {
    const [low, high] = typeof b === 'number' ? [a, b] : [0, a];
    if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || high <= low) throw new RangeError(`randomInt: keine ganze Zahl ab ${low} und unter ${high}`);
    return low + Math.floor(next() * (high - low));
  },
});
