// Die Kontrastmessung an Flächen mit bekannten Farben. Durchscheinende Bauteile: Die Schrift mischt sich mit dem, was hinter dem Bauteil liegt.
import { test, expect } from '@playwright/test';
import { contrastProblems } from './a11y-measure.js';

/** Messwert des einzigen Texts, null: nichts zu beanstanden. layers: [Hintergrund, Deckkraft] von außen nach innen */
async function measured(page, layers, color) {
  const open = layers.map(([background, opacity = 1]) => `<div style="background:${background};opacity:${opacity};padding:12px">`).join('');
  await page.setContent(`<meta name="viewport" content="width=device-width"><main style="font:16px sans-serif;color:${color}">${open}Beispieltext${'</div>'.repeat(layers.length)}</main>`);
  const found = await contrastProblems(page, 'main');
  expect(await page.locator('[data-a11y-group]').count(), 'Die Messung hinterlässt nichts').toBe(0);
  return found.length ? Number(/Kontrast ([\d.]+)/.exec(found[0])[1]) : null;
}
/** Dasselbe aus den Farben gerechnet, wie der Browser mischt */
function real(layers, color) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const light = (c) => { const [r, g, b] = c.map((v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const draw = (inner) => { const paint = (i, below) => { const [background, opacity = 1] = layers[i], own = rgb(background), full = i + 1 < layers.length ? paint(i + 1, own) : inner ?? own; return full.map((v, k) => v * opacity + below[k] * (1 - opacity)); }; return light(paint(0, [255, 255, 255])); };
  const [a, b] = [draw(rgb(color)), draw()]; return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
}
const DARK = '#14211d', PAPER = '#f3eee2';
for (const [name, layers, color, readable] of [
  ['dunkle Schrift auf hellem Schild vor dunklem Tisch ist lesbar', [[DARK], [PAPER, .6]], '#1a1a1a', true],
  ['zwei durchscheinende Ebenen übereinander', [[DARK], ['#24332d', .78], [PAPER, .8]], '#1a1a1a', true],
  ['helle Schrift auf dunklem Schild vor dunklem Tisch ist zu schwach', [['#000000'], ['#4a4a4a', .5]], '#b4b4b4', false],
  ['dunkle Schrift auf dunklem Schild bleibt zu schwach', [[DARK], ['#30423b', .78]], '#1a1a1a', false],
  ['graue Schrift ohne Deckkraft wie bisher', [[PAPER]], '#8a8578', false],
]) test(`Kontrastmessung: ${name}`, async ({ page }) => {
  const expected = real(layers, color), value = await measured(page, layers, color);
  expect(expected >= 4.5, `gerechnet ${expected.toFixed(2)}`).toBe(readable);
  if (readable) expect(value).toBeNull(); else expect(Math.abs(value - expected), `${value} statt ${expected.toFixed(2)}`).toBeLessThan(.1);
});
