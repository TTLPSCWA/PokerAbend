import { seededRandom } from '../../games/bot-strategies/index.js';

export const seeded = (seed = 1) => seededRandom(seed);

// Preserve existing tests that consumed either the full word or its high 24 bits.
export function seededInteger(seed, shift = 0) {
  const next = seeded(seed);
  return limit => ((next() * 0x100000000) >>> shift) % limit;
}
