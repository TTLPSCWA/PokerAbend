import { seededRandom } from '../../games/bot-strategies/index.js';

export const seeded = (seed = 1) => seededRandom(seed);

// Preserve existing tests that consumed either the full word or its high 24 bits.
export function seededInteger(seed, shift = 0) {
  const next = seeded(seed);
  return limit => ((next() * 0x100000000) >>> shift) % limit;
}

// Keep the historical Number arithmetic for simulations with fixed input traces.
export function legacySeeded(seed = 42) {
  return () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
}
