import test from 'node:test';
import assert from 'node:assert/strict';
import { seeded, seededInteger } from './helpers/seeded-random.js';

for (const seed of [0, 1, 17, 73, 713, 719, 0xffffffff]) {
  test('shared test RNG preserves legacy streams for seed ' + seed, () => {
    const fraction = seeded(seed);
    const word = seededInteger(seed);
    const high = seededInteger(seed, 8);
    let previous = seed;
    for (let i = 0; i < 128; i++) {
      previous = (Math.imul(previous, 1664525) + 1013904223) >>> 0;
      const limit = i % 17 + 1;
      assert.equal(fraction(), previous / 0x100000000);
      assert.equal(word(limit), previous % limit);
      assert.equal(high(limit), (previous >>> 8) % limit);
    }
  });
}
