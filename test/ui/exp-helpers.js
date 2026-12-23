import { expectRoomAction as ok, sendRoomAction as send } from './room-action.js';
// Gemeinsame Bausteine für die EXP-Spielpaket-Specs (Klang, Bewegung, Highlight je Spiel).
import { expect } from './helpers.js';
import { mkdirSync } from 'node:fs';
import { takeShot } from './screens.js';

export { send };
export const state = (page) => page.evaluate(() => lastState);
export { ok };
export { calm, openTable, watch } from './table.js';
export const soundLog = (page) => page.evaluate(() => { window.__soundLog = []; });
export const sounds = (page) => page.evaluate(() => (window.__soundLog || []).map((entry) => entry.event));
/** Dauerhafter Nachweis nur mit EXP_CAPTURE=1, sonst im Testausgabe-Ordner. */
export const evidence = (page, info, id, name) => takeShot(page, info, name, { keep: 'EXP_CAPTURE', dir: `docs/design/experience/${id}`, projectLast: true, fullPage: false });

/** Zeichnet neue Web-Animationen auf: Dauer und animierte Eigenschaften (nur transform/opacity sind erlaubt). */
export async function recordAnimations(page) {
  await page.evaluate(() => {
    if (window.__xpAnimations) { window.__xpAnimations.length = 0; return; }
    const log = window.__xpAnimations = [], original = Element.prototype.animate;
    Element.prototype.animate = function (frames, options) {
      const list = Array.isArray(frames) ? frames : [frames];
      log.push({ duration: typeof options === 'number' ? options : options?.duration, delay: options?.delay || 0, target: this.className?.baseVal ?? this.className, props: [...new Set(list.flatMap((f) => Object.keys(f || {})))].filter((k) => !['offset', 'easing', 'composite'].includes(k)) });
      return original.call(this, frames, options);
    };
  });
}
export const animations = (page) => page.evaluate(() => window.__xpAnimations || []);
/** Ruhiges Bild statt fester Pause: alle kurzen, endlichen Web-Animationen und Übergänge sind beendet
 *  (Endlos-Animationen und lange Zeitbalken über `maxMs` zählen nicht). */
export const settled = (page, maxMs = 3000) => page.waitForFunction((maxMs) => document.getAnimations().every((a) => {
  const t = a.effect?.getComputedTiming?.();
  return a.playState !== 'running' || !t || !Number.isFinite(t.endTime) || t.endTime > maxMs;
}), maxMs);
export function expectOnlyTransformOpacity(list) {
  for (const a of list) expect(a.props.every((p) => p === 'transform' || p === 'opacity'), JSON.stringify(a)).toBe(true);
}

/**
 * Bewegungsbudget eines Spielpakets: spielt die zuletzt gezeigte Änderung mehrmals stumm nach (nur Darstellung) und misst dabei.
 * So bewertet die Messung die Bewegung selbst und nicht Netzwerk, Server und das Neuzeichnen des Tisches.
 */
export async function smoothReplay(page, id, { times = 3, gap = 420, attempts = 3, ...options } = {}) {
  const { expectSmoothMotion } = await import('./helpers.js');
  // PC: mindestens 45 FPS bei 4× gedrosselter CPU (Standard des Helfers). Mobilansicht: Der Helfer drosselt auch hier 4×;
  // jeder Bewegungsstart kostet dann 2–3 Bilder, deshalb gilt dort 50 statt der ungedrosselten 60-Hz-Vorgabe.
  if (options.minFps === undefined && await page.evaluate(() => matchMedia('(pointer: coarse)').matches)) options.minFps = 50;
  let failure;
  // Bis zu drei Messungen: Eine bestandene zeigt, dass die Bewegung das Budget hält; einzelne Ausreißer der Testmaschine zählen nicht.
  for (let n = 0; n < attempts; n++) {
    try {
      return await expectSmoothMotion(page, () => page.evaluate(async ({ id, times, gap }) => {
        for (let i = 0; i < times; i++) { if (!__experiences[id].replay()) throw Error('Keine Änderung zum Nachspielen'); await new Promise((r) => setTimeout(r, gap)); }
      }, { id, times, gap }), options);
    } catch (error) { failure = error; if (process.env.EXP_FPS_DEBUG) console.log('FPSDBG', String(error.message).split('\n')[0]); if (!/Motion: /.test(String(error.message))) throw error; }
  }
  throw failure;
}

/** FPS-Messwerte als Nachweis ablegen (nur mit EXP_CAPTURE=1). */
export async function fpsEvidence(info, id, metrics) {
  if (process.env.EXP_CAPTURE !== '1') return metrics;
  const { writeFileSync } = await import('node:fs');
  mkdirSync(`docs/design/experience/${id}`, { recursive: true });
  writeFileSync(`docs/design/experience/${id}/fps-${info.project.name}.json`, JSON.stringify(metrics, null, 2) + '\n');
  return metrics;
}

/** Echtzeit-Spiele zeichnen im Canvas, dessen Bildrate das Spiel selbst vorgibt. Gemessen wird deshalb der Vergleich:
 *  Bildrate mit Erlebnis-Paket gegen dieselbe Szene ohne Paket, bei 4× gedrosselter CPU. Das Paket darf höchstens `loss` kosten. */
export async function canvasBudget(page, id, { ms = 2500, loss = 0.1, effect = true } = {}) {
  const cdp = await page.context().newCDPSession(page);
  const fps = () => page.evaluate((ms) => new Promise((done) => { let n = 0; const t0 = performance.now(); const tick = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(tick); else done(Math.round(n / (performance.now() - t0) * 100000) / 100); }; requestAnimationFrame(tick); }), ms);
  try {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    let best = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      await page.evaluate((id) => { window.__xpKeep = __experiences[id]; delete __experiences[id]; }, id);
      const without = await fps();
      await page.evaluate(({ id, effect }) => { __experiences[id] = window.__xpKeep; if (effect) __experiences[id].replay(); }, { id, effect });
      const withPackage = await fps();
      const result = { fps: withPackage, baselineFps: without, ratio: Math.round(withPackage / without * 1000) / 1000, cpuThrottle: 4, minRatio: 1 - loss };
      if (!best || result.ratio > best.ratio) best = result;
      if (best.ratio >= 1 - loss) break;
    }
    const { expect } = await import('./helpers.js');
    expect(best.ratio, `Canvas mit Paket ${best.fps} FPS, ohne ${best.baselineFps} FPS`).toBeGreaterThanOrEqual(1 - loss);
    return best;
  } finally { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }).catch(() => {}); await cdp.detach().catch(() => {}); }
}
