// Das Schild „Gewertet / Nicht gewertet“ steht neben dem Spielnamen und darf auch am Handy nichts verdecken, was man zum Spielen braucht.
import { test, expect } from './helpers.js';
import { hostRoom } from './table.js';

for (const { game, needed, sit = true, bots, stand } of [
  { game: 'poker', needed: '.table-wrap .seat', sit: { seat: 0 }, bots: 5, stand: '[data-panel=stand]' },
  { game: 'omaha', needed: '.table-wrap .seat', sit: { seat: 0 }, bots: 5, stand: '[data-panel=stand]' },
  { game: 'schach', needed: '.ch-clock', bots: 1, stand: '.nav-btn[data-kit-panel=stand]' },
]) test(`${game}: Das Schild „Nicht gewertet“ lässt Mitspieler und Uhren frei, der Grund steht unter „Stand“`, async ({ page, app }) => {
  await hostRoom(page, app, game, { sit, bots, start: true });
  for (const [width, height] of [[390, 844], [320, 568], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => page.evaluate((needed) => {
      const box = (el) => el.getBoundingClientRect(), covers = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
      const chip = box(document.querySelector('#game-root .rank-chip')), all = [...document.querySelectorAll(needed)];
      return { chip: chip.width > 0, seen: all.length > 1, covered: all.filter((el) => covers(box(el), chip)).map((el) => el.textContent.trim().slice(0, 30)) };
    }, needed), `${width} × ${height}`).toEqual({ chip: true, seen: true, covered: [] });
  }
  await page.locator(stand).click();
  await expect(page.locator('#panel-body, #kg-panel').filter({ visible: true })).toContainText('Nicht gewertet · Computer-Mitspieler dabei · zählt nur für die Statistik');
});
