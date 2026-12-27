import { test, expect, login } from './helpers.js';
import { mkdirSync } from 'node:fs';
import { newArcade } from '../../public/singleplayer/slots-session.js';
import { serialize } from '../../public/singleplayer/slots-logic.js';
import { hostRoom } from './table.js';
import { takeShot } from './screens.js';

const slotKey = 'poker:singleplayer:slot-arcade';
const cabinet = '[data-machine]';
const shot = (page, info, name) => takeShot(page, info, name, { keep: 'SOLO_TABLES_CAPTURE', dir: 'docs/solo-games/collection-screenshots', jpeg: 72 });
const saved = (page) => page.evaluate(key => JSON.parse(localStorage.getItem(key))?.state, slotKey);

async function enter(page, app) {
  await login(page, app);
  await openArcade(page);
}

async function openArcade(page) {
  await page.locator('.category-tabs a[href="#spiele/einzelspieler"]').click();
  await page.locator('[data-solo-start="slot-arcade"]').click();
  await expect(page.locator('[data-solo="slot-arcade"]')).toBeVisible();
}

test('cabinet switching, exact single booking, reload, and returning to the solo library', async ({page, app}, info) => {
  await enter(page, app);
  await expect(page.locator(cabinet)).toHaveAttribute('data-machine', 'lucky-sevens');
  await expect(page.locator('.slot-reel')).toHaveCount(3);
  await page.locator('[data-slot-spin]').evaluate(button => { button.click(); button.click(); });
  await expect.poll(async () => (await saved(page))?.machines['lucky-sevens'].spins).toBe(1);
  await expect(page.locator('.slot-reels')).not.toHaveClass(/is-rolling/);
  await shot(page,info,'slot-arcade-lucky-sevens');
  const first = await saved(page);
  const result = first.histories['lucky-sevens'][0];
  expect(first.machines['lucky-sevens'].balance).toBe(1000 - result.bet + result.total);
  await page.reload();
  await expect(page.locator(cabinet)).toHaveAttribute('data-machine', 'lucky-sevens');
  expect((await saved(page)).machines['lucky-sevens'].balance).toBe(first.machines['lucky-sevens'].balance);

  await page.locator('[data-slot-machine="neon-nights"]').press('Enter');
  await expect(page.locator(cabinet)).toHaveAttribute('data-machine', 'neon-nights');
  await expect(page.locator('.slot-reel')).toHaveCount(5);
  await page.locator('[data-slot-bet]').selectOption('50');
  await expect.poll(async () => (await saved(page)).machines['neon-nights'].bet).toBe(50);
  await page.locator('[data-slot-spin]').press('Space');
  await expect.poll(async () => (await saved(page)).machines['neon-nights'].spins).toBe(1);
  await expect(page.locator('.slot-reels')).not.toHaveClass(/is-rolling/);
  await shot(page,info,'slot-arcade-neon-nights');
  const neon = await saved(page);
  expect(neon.machines['neon-nights'].balance).toBe(950 + neon.histories['neon-nights'][0].total);

  await page.locator('[data-slot-machine="dragons-fortune"]').click();
  await expect(page.locator(cabinet)).toHaveAttribute('data-machine', 'dragons-fortune');
  await page.locator('[data-slot-spin]').press('Space');
  await expect.poll(async () => (await saved(page)).machines['dragons-fortune'].spins).toBe(1);
  await expect(page.locator('.slot-reels')).not.toHaveClass(/is-rolling/);
  await shot(page,info,'slot-arcade-dragons-fortune');
  await page.locator('.slot-header a').click();
  await expect(page.locator('[data-solo-start="slot-arcade"]')).toHaveText('Fortsetzen');
  await page.locator('[data-solo-start="slot-arcade"]').click();
  await expect(page.locator(cabinet)).toHaveAttribute('data-machine', 'dragons-fortune');
});

test('free refill, saved motion settings, and reachable controls on a narrow viewport', async ({page, app}, info) => {
  await enter(page, app);
  const fixture = newArcade(() => 97);
  fixture.machines['lucky-sevens'].balance = 0;
  const state = {...fixture, machines: Object.fromEntries(Object.entries(fixture.machines).map(([k, v]) => [k, serialize(v)]))};
  await page.evaluate(({key, state}) => localStorage.setItem(key, JSON.stringify({
    id: 'slot-arcade', version: 1, updatedAt: Date.now(), state,
  })), {key: slotKey, state});
  await page.reload();
  await expect(page.locator('[data-slot-refill]')).toBeVisible();
  await page.locator('[data-slot-refill]').click();
  await expect.poll(async () => (await saved(page)).machines['lucky-sevens'].balance).toBe(1000);
  await expect(page.locator('[data-slot-refill]')).toBeHidden();
  await page.locator('.slot-detail-grid details').nth(1).locator('summary').click();
  await page.locator('[data-slot-quiet]').check();
  await expect.poll(async () => (await saved(page)).quiet).toBe(true);
  await page.setViewportSize({width: 360, height: 800});
  await page.locator('[data-slot-spin]').scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await expect(page.locator('[data-slot-spin]')).toBeInViewport();
  await page.locator('[data-slot-spin]').click();
  await expect(page.locator('[data-slot-live]')).toContainText('Auszahlung');
  await expect(page.locator('.slot-reels')).not.toHaveClass(/is-rolling/);
  mkdirSync('artifacts/slot-arcade', {recursive: true});
  await page.screenshot({path: 'artifacts/slot-arcade/mobile-' + info.project.name + '.png', fullPage: true});
});

test('slots respect the central mixer, hidden tab and navigation without replaying outcomes', async ({ page, app }) => {
  await page.addInitScript(() => {
    window.__soundLog = [];
    const set = window.setTimeout.bind(window);
    window.setTimeout = (fn, delay, ...args) => set(fn,
      window.holdSlotFinish && delay === 860 && new Error().stack?.includes('/singleplayer/slots-runtime.js') ? 30000 : delay, ...args);
  });
  await hostRoom(page, app, 'poker', { sit: false });
  await page.locator('[data-home="open"]').click();
  await page.locator('[data-home-do="park"]').click();
  await expect(page.locator('#hub')).toBeVisible();
  await openArcade(page);
  expect(await page.evaluate(() => Sound.prepare('slot-arcade'))).toBe(true);
  const spin = page.locator('[data-slot-spin]');
  const tones = () => page.evaluate(() => window.__soundLog.filter(x => /^slot-/.test(x.event)));
  const countSpins = async () => (await saved(page))?.machines['lucky-sevens'].spins ?? 0;
  const play = async () => {
    const next = await countSpins() + 1;
    await spin.click();
    await expect.poll(countSpins).toBe(next);
    await expect(page.locator('.slot-reels')).not.toHaveClass(/is-rolling/);
  };
  await play();
  expect(await tones()).toHaveLength(0, 'cabinet defaults to muted');
  await page.locator('.slot-detail-grid details').nth(1).locator('summary').click();
  await page.locator('[data-slot-volume]').evaluate(el => {
    el.value = '40';
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await expect.poll(async () => (await saved(page)).volume).toBe(40);
  await play();
  const [first] = await tones();
  expect(first).toMatchObject({ game: 'slot-arcade', channel: 'effects', event: expect.stringMatching(/^slot-(win|miss)$/) });

  for (const patch of [{ enabled: false }, { master: 0 }, { effects: 0 }, { mutedGames: ['slot-arcade'] }]) {
    await page.evaluate((patch) => {
      prefs.sound = patch.enabled !== false;
      Object.assign(Settings.get().sound, { enabled: true, master: 1, effects: 1, mutedGames: [], ...patch });
      window.dispatchEvent(new Event('settingschange'));
    }, patch);
    await play();
    expect(await tones()).toHaveLength(1);
  }
  await page.evaluate(() => {
    Settings.get().sound.mutedGames = [];
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await play();
  expect(await tones()).toHaveLength(1);
  await page.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.evaluate(() => { window.holdSlotFinish = true; });
  const next = await countSpins() + 1;
  await spin.click();
  await expect.poll(countSpins).toBe(next);
  await expect(page.locator('.slot-reels')).toHaveClass(/is-rolling/);
  await page.locator('.slot-header a').click();
  await page.evaluate(() => { window.holdSlotFinish = false; });
  const reopen = page.locator('[data-solo-start="slot-arcade"]');
  await reopen.click();
  await expect(page.locator(cabinet)).toBeVisible();
  expect(await tones()).toHaveLength(1);
  await play();
  expect(await tones()).toHaveLength(2);
});
