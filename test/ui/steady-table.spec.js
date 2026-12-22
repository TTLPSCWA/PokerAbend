import { expectRoomAction as send } from './room-action.js';
// RF-05 (steadyMain in public/games/kit.js): Bleibt auf dem großen Brett alles gleich, bleibt es stehen – mit Fokus und ohne
// neuen Aufbau. Ändert sich etwas, steht es sofort da.
import { test, expect, login, selectGame } from './helpers.js';

const again = (page) => page.evaluate(() => { current.onState(structuredClone(lastState)); });
const kept = (handle) => handle.evaluate((el) => el.isConnected);
async function table(page, app, id, settings) {
  await login(page, app); await selectGame(page, id); await page.locator('#host-form button[type=submit]').click();
  await expect.poll(() => page.evaluate(() => lastState?.game)).toBe(id);
  await send(page, 'sit'); for (let i = 0; i < 2; i++) await send(page, 'addBot', { difficulty: 'easy' });
  await send(page, 'settings', { turnTime: 0, ...settings }); await send(page, 'start');
  await expect.poll(() => page.evaluate(() => lastState.phase === 'playing' && lastState.turnId === lastState.you.id), { timeout: 60000 }).toBe(true);
}

test('Gebietskampf: Die Menge zu wählen baut die Karte nicht neu auf, eine Verstärkung steht sofort da', async ({ page, app }) => {
  await table(page, app, 'gebietskampf', { map: 'small' });
  const map = await page.locator('.gk-svg').elementHandle(), land = page.locator('.gk-t.pick').first(), id = await land.getAttribute('data-t');
  await land.focus(); await again(page);
  expect(await page.evaluate(() => document.activeElement.dataset.t)).toBe(id); // auch der Fokus bleibt
  await page.locator('[data-g=gk-amt][data-a=all]').click();
  await expect(page.locator('[data-g=gk-amt][data-a=all]')).toHaveClass(/btn-brass/); expect(await kept(map)).toBe(true);
  const [armies, reserve] = await page.evaluate((t) => [lastState.g.armies[t], lastState.g.reserve], id);
  await page.locator(`.gk-t[data-t="${id}"]`).click();
  await expect(page.locator(`.gk-t[data-t="${id}"] .gk-num`)).toHaveText(String(armies + reserve)); expect(await kept(map)).toBe(false);
});

test('Städtehandel: Ein gleicher Stand lässt die Insel stehen, eine neue Siedlung steht sofort da', async ({ page, app }) => {
  await table(page, app, 'staedtehandel');
  await expect(page.locator('.st-bld:not(.art-ready)')).toHaveCount(0); // geladene Bilder zeichnen die Insel einmal neu
  const island = await page.locator('.st-svg').elementHandle(), spot = page.locator('g.st-spot').first(), at = await spot.getAttribute('data-at');
  await spot.focus(); await again(page); await again(page);
  expect(await kept(island)).toBe(true); expect(await page.evaluate(() => document.activeElement.dataset.at)).toBe(at);
  await expect(page.locator('.st-bld')).toHaveCount(await page.evaluate(() => Object.keys(lastState.g.buildings).length));
  const before = await page.locator('.st-bld').count(); await page.keyboard.press('Enter');
  await expect(page.locator('.st-bld')).toHaveCount(before + 1); expect(await kept(island)).toBe(false);
  // Eine andere Sprache zeichnet die Insel auch bei gleichem Spielstand neu
  await page.locator('[data-kit-panel="me"]').click(); await page.locator('#kg-panel [data-language]').selectOption('en');
  await expect(page.locator('.st-svg')).toHaveAttribute('aria-label', 'Island map of Aurelia');
});
