// Läuft vor jeder Testdatei (node --import, siehe scripts/lib/node-tests.mjs): Mischen, Würfel und Math.random beginnen für jede Datei
// immer an derselben Stelle. Jeder Lauf spielt damit dieselben Partien, und ein Fehlschlag lässt sich wiederholen.
// Andere Partien: TEST_SEED=7 npm test. So läuft es einmal pro Woche (docs/langzeit-qa.md). Schlüssel und Tokens bleiben echt zufällig.
import { basename } from 'node:path';
import { from, install } from './random-source.js';

let state = Number(process.env.TEST_SEED) | 0;
for (const char of basename(process.argv[1] ?? '')) state = Math.imul(state, 31) + char.charCodeAt(0) | 0;

install(from(() => { // mulberry32
  let x = state = state + 0x6D2B79F5 | 0;
  x = Math.imul(x ^ x >>> 15, x | 1);
  x ^= x + Math.imul(x ^ x >>> 7, x | 61);
  return ((x ^ x >>> 14) >>> 0) / 4294967296;
}));
