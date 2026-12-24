// Wie groß die Felder der Brettspiele sind. 44 Pixel sind das Ziel (WCAG 2.5.5), 24 die Untergrenze (WCAG 2.5.8).
// Begründete Ausnahmen stehen in docs/design/RESPONSIVE.md unter „Felder unter 44 Pixeln“.
import { test, expect } from './helpers.js';
import { drawn, hostRoom } from './table.js';
import { resize } from './responsive-measure.js';

/** Kleinste Kante aller Felder, ob sie quadratisch sind und wie viel vom Brett ohne Scrollen zu sehen ist */
const measure = ({ cells, board }) => {
  const area = document.querySelector('.kt-content') || document.querySelector('#kg-main'), a = area.getBoundingClientRect(), b = document.querySelector(board).getBoundingClientRect();
  const all = [...document.querySelectorAll(cells)].map((e) => e.getBoundingClientRect()), size = all.map((r) => Math.min(r.width, r.height));
  const overlap = all.slice(0, 40).some((r, i) => all.slice(i + 1, 40).some((q) => Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1));
  return { min: Math.floor(Math.min(...size) * 10 + .5) / 10, square: all.every((r) => Math.abs(r.width - r.height) < 1.5), overlap, whole: b.top >= a.top - 1 && b.bottom <= a.bottom + 1 && b.left >= a.left - 1 && b.right <= a.right + 1 };
};
// [Fenster, kleinste Feldgröße, ganzes Brett ohne Scrollen]
const GAMES = {
  reversi: { cells: '.rv-cell', board: '.rv-board', sizes: [[320, 568, 30, true], [360, 800, 44, true], [390, 844, 44, true], [375, 553, 34, true], [640, 360, 30, true], [844, 390, 33, true], [768, 1024, 44, true], [1024, 768, 44, true], [1280, 720, 38, true]] },
  dame: { cells: '.dm-cell', board: '.dm-board', sizes: [[320, 568, 30, true], [360, 800, 44, true], [390, 844, 44, true], [375, 553, 34, true], [640, 360, 30, true], [844, 390, 33, true], [768, 1024, 44, true], [1024, 768, 44, true], [1280, 720, 38, true]] },
  schach: { cells: '.ch-cell', board: '.ch-board', sizes: [[320, 568, 38, false], [360, 800, 44, true], [390, 844, 44, true], [640, 360, 30, true], [844, 390, 33, true], [768, 1024, 44, true], [1024, 768, 39, true], [1280, 720, 39, true], [1280, 710, 39, true], [1440, 900, 44, true]] },
  muehle: { cells: '.mu-pt', board: '.mu-board', sizes: [[360, 800, 44, true], [390, 844, 44, true], [640, 360, 30, true], [844, 390, 30, true], [768, 1024, 44, true], [1024, 768, 30, true], [1280, 720, 30, true]] },
};
for (const [game, { cells, board, sizes }] of Object.entries(GAMES)) {
  test(`${game}: Die Felder sind so groß, wie das Fenster es zulässt, und das ganze Brett ist zu sehen`, async ({ page, app }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await hostRoom(page, app, game, { bots: 1, start: true });
    await drawn(page);
    for (const [width, height, least, whole] of sizes) {
      await resize(page, { width, height });
      await expect.poll(async () => {
        const m = await page.evaluate(measure, { cells, board });
        return { groß: m.min >= least || m.min, quadratisch: m.square, überlappt: m.overlap, ganz: m.whole || !whole };
      }, { message: `${width} × ${height}` }).toEqual({ groß: true, quadratisch: true, überlappt: false, ganz: true });
    }
  });
}

test('viergewinnt: Die sieben Spalten sind ab 360 Pixeln Breite mindestens 44 Pixel breit', async ({ page, app }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await hostRoom(page, app, 'viergewinnt', { bots: 1, start: true });
  await drawn(page);
  for (const [width, height, least] of [[320, 568, 36], [360, 800, 44], [390, 844, 44], [640, 360, 40], [844, 390, 44], [1024, 768, 44], [1280, 720, 44]]) {
    await resize(page, { width, height });
    await expect.poll(async () => { const m = await page.evaluate(measure, { cells: '.vg-col', board: '.vg-board' }); return { groß: m.min >= least || m.min, überlappt: m.overlap }; }, { message: `${width} × ${height}` }).toEqual({ groß: true, überlappt: false });
  }
});

test('schiffe: Zehn Felder nebeneinander bleiben über 24 Pixeln, am Handy wird deshalb erst gezielt und dann gefeuert', async ({ page, app }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await hostRoom(page, app, 'schiffe', { bots: 1, start: true });
  await drawn(page);
  const least = async (sizes) => {
    for (const [width, height, min] of sizes) {
      await resize(page, { width, height });
      await expect.poll(async () => { const m = await page.evaluate(measure, { cells: '.sv-sea:not(.small) .sv-cell', board: '.sv-sea:not(.small) .sv-board' }); return { groß: m.min >= min || m.min, quadratisch: m.square, überlappt: m.overlap }; }, { message: `${width} × ${height}` }).toEqual({ groß: true, quadratisch: true, überlappt: false });
    }
  };
  await least([[320, 568, 28], [360, 800, 32], [390, 844, 35], [640, 360, 24], [844, 390, 24], [900, 450, 30], [1024, 768, 28], [1280, 720, 28]]);
  // Die Flotte passt am Handy in eine Zeile; der Name des gewählten Schiffs steht im Hinweis und zum Vorlesen am Knopf.
  await resize(page, { width: 360, height: 800 });
  const ships = page.locator('.sv-ship');
  expect(new Set(await ships.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)))).size).toBe(1);
  await expect(ships.first()).toHaveText(/Flugzeugträger/);
  await page.locator('[data-g=random]').click();
  await page.locator('#kg-dock .btn-brass, #kg-dock [data-g=ready]').first().click();
  await expect.poll(() => page.evaluate(() => lastState.g.step)).not.toBe('place');
  await least([[320, 568, 28], [360, 800, 32], [390, 844, 35], [640, 360, 24], [844, 390, 24]]);
});
