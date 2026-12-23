// Zeit in Tests: gestellte Uhr statt fester Pausen, Rechenzeit statt Stoppuhr.
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

/** Schaltet Timer und Datum des Tests auf eine gestellte Uhr. advance(ms) lässt die Zeit in kleinen Schritten laufen,
 *  damit auch neu geplante Timer rechtzeitig feuern; sonst vergeht keine Zeit. */
export function fakeClock(t, { now = 1_700_000_000_000, step = 5 } = {}) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'], now });
  return (ms) => { for (let left = ms; left > 0; left -= step) t.mock.timers.tick(Math.min(step, left)); };
}

/** Wartet, bis angestoßene Zusagen (Promises) abgearbeitet sind – ohne Zeit vergehen zu lassen. */
export const settle = () => new Promise((resolve) => { setImmediate(resolve); });

/** Rechenzeit dieses Prozesses in ms. Wartezeiten auf den Prozessor zählen nicht mit, eine ausgelastete Testmaschine verfälscht sie also kaum. */
export function cpuTime(work) {
  const before = process.cpuUsage(); work();
  const { user, system } = process.cpuUsage(before);
  return (user + system) / 1000;
}

/** Das Ergebnis muss vor Ablauf der Frist da sein. Die Frist läuft in derselben Ereignisschleife: Rechnerlast verzögert beide gleich. */
export async function within(ms, result, what = 'Ergebnis') {
  const stop = new AbortController(), late = Symbol('zu spät');
  try {
    const first = await Promise.race([result, delay(ms, late, { signal: stop.signal })]);
    assert.notEqual(first, late, `${what} nach ${ms} ms nicht da`);
    return first;
  } finally { stop.abort(); }
}
