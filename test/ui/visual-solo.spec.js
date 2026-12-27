// VIS-099 … VIS-107: die lokalen Solo-Spiele (2048, Snake, Memory, Minesweeper, Nonogramm, Sokoban, Block Puzzle, Solitaire, Mahjong Solitaire, Match-3).
// Zustände: Start, Spiel, Pause, Wiederladen, Englisch, sechs Größen ohne seitliches Überlaufen. Screenshots: VIS_P1_CAPTURE=1 → docs/design/screenshots/<spiel>/ (JPEG).
import { test, expect, login } from './helpers.js';
import { resize } from './responsive-measure.js';
import { settled } from './exp-helpers.js';
import { SCREENS, takeShot, fitsWidth } from './screens.js';
import { faintText } from './text-checks.js';

const GAMES = { '2048': '.zz-grid', snake: '.sn-field', memory: '.mm-field', minesweeper: '.ms-field', nonogramm: '.ng-field', sokoban: '.wh-field', 'block-puzzle': '.bp-board', solitaire: '.sol-board', 'mahjong-solitaire': '.mj-area', 'match-3': '.m3-field' };
const only = process.env.VIS_P1_ONLY ? process.env.VIS_P1_ONLY.split(',') : Object.keys(GAMES);

for (const id of only) {
  test(`${id}: Solo-Spielwelt – Start, Spiel, Pause, Wiederladen, Englisch und sechs Größen`, async ({ page, app }, info) => {
    test.setTimeout(120000);
    const shot = (name) => takeShot(page, info, name, { keep: 'VIS_P1_CAPTURE', dir: `docs/design/screenshots/${id}`, jpeg: 70 });
    await login(page, app);
    await page.evaluate((game) => { location.hash = '#solo/' + game; }, id);
    await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible();
    await shot('start');
    const readable = async (state) => expect(await faintText(page, `[data-solo="${id}"]`), `${state}: kaum vom Hintergrund zu unterscheiden`).toEqual([]);
    await readable('Start');
    await page.locator('[data-setup] button[type=submit]').click();
    await expect(page.locator(GAMES[id]).first()).toBeVisible();
    await settled(page); // Aufbau-Übergänge sind beendet
    await shot('playing');
    await readable('Spiel');
    expect(await fitsWidth(page), 'kein seitliches Überlaufen').toBe(true);
    await page.locator('.sp-common [data-action=pause]').click(); await expect(page.locator('.sp-paused')).toBeVisible(); await settled(page); await shot('paused');
    await page.reload(); await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible(); await shot('reconnect');
    if (info.project.name === 'desktop') for (const [width, height] of SCREENS) {
      await resize(page, { width, height });
      expect(await fitsWidth(page), `${width}x${height}`).toBe(true); await shot(`table-${width}x${height}`);
    }
    await page.setViewportSize(info.project.name === 'desktop' ? { width: 1440, height: 900 } : page.viewportSize());
    await page.evaluate(() => I18n.select('en'));
    await page.locator('.sp-details').first().evaluate((el) => { el.open = true; }); // die Kurzregeln aufklappen (Pause-Ebene kann die Kopfzeile überdecken)
    await expect(page.locator('.sp-details').first()).toHaveAttribute('open', '');
    await shot('english-rules');
  });
}
