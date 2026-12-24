// Bretter aus Knöpfen: Alle Felder sind gleich groß, auch wo sie kleiner sind als die 44 px, die world-kit.css jedem Knopf gibt.
import { test, expect } from './helpers.js';
import { hostRoom } from './table.js';

for (const [id, cell] of [['reversi', '.rv-cell'], ['dame', '.dm-cell']]) test(`${id}: Alle 64 Felder bleiben quadratisch, auch auf schmalen und niedrigen Bildschirmen`, async ({ page, app }) => {
  await hostRoom(page, app, id, { bots: 1, start: true, settings: { turnTime: 0 } });
  await expect(page.locator(`${cell}.can`).first()).toBeVisible(); // Nur antippbare Felder sind aktive Knöpfe, ihre Reihen waren höher als die übrigen
  for (const [width, height] of [[390, 844], [320, 568], [844, 390], [1280, 720]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.locator(cell).evaluateAll((cells) => {
      const sizes = cells.flatMap((el) => [el.offsetWidth, el.offsetHeight]);
      return { fields: cells.length, square: Math.max(...sizes) - Math.min(...sizes) <= 1 };
    }), `${width} × ${height}`).toEqual({ fields: 64, square: true });
  }
});
