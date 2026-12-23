// Referenzvergleich mit isoliertem Server und fünf tatsächlichen Bildschirmgrößen.
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { capture } from './capture-page.mjs';

const stage = process.argv[2] || 'after';
if (!['before', 'after', 'iteration'].includes(stage)) throw new Error('before|iteration|after');
const root = resolve(import.meta.dirname, '..');
const engine = process.env.REFERENCE_BROWSER === 'webkit' ? 'webkit' : 'chrome';
const output = join(root, 'artifacts', 'home-reference', stage + (engine === 'webkit' ? '-webkit' : ''));
mkdirSync(output, { recursive: true });
const errors = [], shots = [];
await capture(async ({ open }) => {
  for (const [width, height] of [[1920, 1080], [1440, 900], [768, 1024], [390, 844], [360, 800]]) {
    const { page, context } = await open({ viewport: { width, height }, isMobile: width < 641, hasTouch: width < 641 }, { prefs: { sound: false }, errors });
    for (const route of ['start', 'spiele']) {
      await page.evaluate((route) => { location.hash = '#' + route; }, route);
      await page.waitForFunction((route) => renderedPage === route, route);
      await page.waitForTimeout(150);
      const path = join(output, `${route}-${width}x${height}.png`);
      await page.screenshot({ path });
      const metrics = await page.evaluate(() => {
        const box = (s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? { x: r.x, y: r.y, width: r.width, height: r.height } : null; };
        return { overflow: document.documentElement.scrollWidth > innerWidth + 1, sidebar: box('.hub-side'), heading: box('#hub-main h1'), card: box('.games > li'), right: box('.home-secondary') };
      });
      shots.push({ route, width, height, path, metrics });
    }
    if (engine === 'webkit') {
      await page.evaluate(() => { location.hash = '#start'; });
      await page.locator('#hub-search').waitFor();
      await page.getByRole('searchbox', { name: 'Spiele suchen', exact: true }).fill('Reversi');
      await page.keyboard.press('Enter');
      await page.locator('#games-body [data-host="reversi"]').waitFor();
      if (await page.locator('#games-body [data-host]').count() !== 1) throw new Error('WebKit: Suche');
      await page.locator('[data-fav="reversi"]').click();
      await page.locator('[data-local-games="favorites"] [data-game-open="reversi"]').waitFor();
      await page.locator('#games-body [data-host="reversi"]').click();
      await page.locator('#host-form').waitFor();
      await page.keyboard.press('Escape');
      await page.locator('#host-dlg').waitFor({ state: 'hidden' });
      if (width < 641) {
        await page.locator('#hub-more').click();
        await page.locator('#hub-menu-nav a[href="#planung"]').click();
        await page.waitForFunction(() => renderedPage === 'planung');
      }
      await page.locator('#profile-avatar').click();
      await page.locator('.profile-preferences summary').click();
      await page.getByRole('switch', { name: /Glaseffekt reduzieren/ }).check();
      await page.locator('#p-cancel').click();
      const fallback = await page.evaluate(() => getComputedStyle(document.querySelector('#hub'), '::before').backgroundImage);
      if (fallback !== 'none') throw new Error('WebKit: deckender Modus');
    }
    await context.close();
  }
  writeFileSync(join(output, 'report.json'), JSON.stringify({ stage, engine, errors, temporaryData: true, shots }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(`${shots.length} Screenshots: ${output}`);
}, { engine: engine === 'webkit' ? 'webkit' : 'chromium' });
