// Kosten einer Optik messen: Rechenzeit des Hauptthreads (Stil, Layout, Zeichnen) und Bildrate, ohne und mit ihr.
import { expect } from './helpers.js';

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)], round = (value) => Math.round(value * 1000) / 1000;

/** Die Optik darf höchstens ein Zehntel mehr Rechenzeit kosten; die Bildrate schwankt stärker und bekommt etwas mehr Luft. */
const LIMITS = { ratio: 0.9, fpsRatio: 0.85 };
const affordable = (cost) => Object.entries(cost.limits).every(([key, limit]) => cost[key] >= limit);

/**
 * Alle Karten (cards: Selektor, leer: nichts) heben und drehen sich zwei Sekunden lang bei 4× gedrosselter CPU; show(on) schaltet die Optik in der Seite um.
 * Verglichen wird paarweise, ohne und mit direkt nacheinander in wechselnder Reihenfolge. ratio (Rechenzeit ohne / mit) und fpsRatio
 * (Bildrate mit / ohne) sind Mediane der Paare. Auf einem voll ausgelasteten Rechner streut selbst eine unveränderte Optik bei fünf Paaren
 * um ±5 % Rechenzeit und ±14 % Bildrate; reicht das Ergebnis nicht, folgen weitere Paare, und gewertet werden immer alle zusammen.
 */
export async function paintCost(page, { cards = '', show, limits = LIMITS, pairs = 5, atMost = 15 }) {
  const session = await page.context().newCDPSession(page);
  const busy = async () => (await session.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
  const sample = async (on) => {
    await page.evaluate(show, on);
    await page.evaluate(() => new Promise((done) => { requestAnimationFrame(() => requestAnimationFrame(done)); }));
    const before = await busy();
    const fps = await page.evaluate((cards) => {
      const runs = (cards ? [...document.querySelectorAll(cards)] : []).map((card, i) => card.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px) rotate(2deg)' }], { duration: 420, delay: i * 60, iterations: Infinity, direction: 'alternate' }));
      return new Promise((done) => {
        const start = performance.now(); let frames = 0;
        const tick = () => { frames++; const ms = performance.now() - start; if (ms < 2000) requestAnimationFrame(tick); else { for (const run of runs) run.cancel(); done(frames * 1000 / ms); } };
        requestAnimationFrame(tick);
      });
    }, cards);
    return { fps, work: await busy() - before };
  };
  const off = [], on = [];
  const result = () => ({
    fps: round(median(on.map((s) => s.fps))), baselineFps: round(median(off.map((s) => s.fps))),
    workSeconds: round(median(on.map((s) => s.work))), baselineWorkSeconds: round(median(off.map((s) => s.work))),
    ratio: round(median(on.map((s, i) => off[i].work / s.work))), fpsRatio: round(median(on.map((s, i) => s.fps / off[i].fps))),
    pairs: on.length, limits, cpuThrottle: 4,
  });
  try {
    await session.send('Performance.enable'); await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    do {
      for (let i = 0; i < pairs; i++) for (const state of i % 2 ? [true, false] : [false, true]) (state ? on : off).push(await sample(state));
    } while (!affordable(result()) && on.length < atMost);
  } finally { await session.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {}); await session.detach().catch(() => {}); }
  return result();
}

export const expectAffordable = (cost) => expect(affordable(cost), JSON.stringify(cost)).toBe(true);
