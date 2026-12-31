import { expectRoomAction as emit } from './room-action.js';
import { test, expect, openRoomPeer } from './helpers.js';
import { eachScreen, takeShot } from './screens.js';
import { hostRoom } from './table.js';
const ids = ['stichmeister', 'labyrinth-brett', 'schatzinsel'];
const shot = (page, info, id, name) => takeShot(page, info, name, { keep: 'BACKLOG06_CAPTURE', dir: `docs/backlog/screenshots/backlog06/${id}` });
for (const id of ids)
  test(`BACKLOG-06 ${id}: private view, three real worker levels, legal touch actions, pause/reload, six sizes and English rules`, async ({
    page,
    app,
    browser,
  }, info) => {
    test.setTimeout(120000);
    const press = (selector) => (info.project.name === 'mobil' ? page.locator(selector).first().tap() : page.locator(selector).first().click());
    await hostRoom(page, app, id, { sit: false });
    await expect(page.locator(id === 'schatzinsel' ? '.scene-hero > *' : '.scene-hero > .game-banner').first()).toBeVisible();
    await shot(page, info, id, 'lobby');
    await emit(page, 'settings', { turnTime: 0, ...(id === 'stichmeister' ? { rounds: 1, maxCards: 1 } : id === 'labyrinth-brett' ? { tasks: 1 } : { treasures: 3 }) });
    await emit(page, 'sit');
    for (const difficulty of ['easy', 'medium', 'hard']) await emit(page, 'addBot', { difficulty });
    await emit(page, 'start');
    await expect.poll(() => page.evaluate(() => lastState.phase)).toBe('playing');
    const code = await page.evaluate(() => lastState.code),
      { page: watch, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', mode: 'watch', contextOptions: { ...info.project.use } });
    try {
      await expect.poll(() => watch.evaluate(() => lastState?.phase)).toBe('playing');
      const g = await watch.evaluate(() => lastState.g);
      if (id === 'stichmeister') expect(g.hand).toBe(null);
      if (id === 'labyrinth-brett') {
        expect(g.task).toBe(null);
        expect(g.hasTask).toBe(false);
        expect(g.tasks).toBeUndefined();
      }
      if (id === 'schatzinsel') {
        expect(g.own).toBe(null);
        expect(g.hidden).toBeUndefined();
      }
      await shot(watch, info, id, 'spectator');
      const denied = await watch.evaluate(() => send('gamePause', { paused: true }));
      expect(denied.ok).toBe(false);
    } finally {
      await context.close();
    }
    if (id === 'schatzinsel') {
      for (const cell of [1, 22, 63]) await press(`[data-g=si-cell][data-cell="${cell}"]`);
      await expect(page.locator('.si-cell.chosen')).toHaveCount(3);
      await shot(page, info, id, 'private-setup');
      await press('[data-g=si-hide]');
      // Erst die eigene Bestätigung, dann die Bots. Scheitert es, zeigt die Meldung, ob das Tippen oder der Server der Grund war.
      const hiding = () => page.evaluate(() => ({ own: lastState.g.own, error: document.querySelector('.bg-error')?.textContent ?? '', chosen: document.querySelectorAll('.si-cell.chosen').length }));
      await expect.poll(hiding).toEqual({ own: [1, 22, 63], error: '', chosen: 0 });
      await expect.poll(() => page.evaluate(() => ({ stage: lastState.g.stage, waiting: lastState.g.islands.filter((i) => !i.ready).length }))).toEqual({ stage: 'dig', waiting: 0 });
    }
    await emit(page, 'gamePause', { paused: true });
    await expect.poll(() => page.evaluate(() => lastState.gamePaused)).toBe(true);
    const privateState = await page.evaluate(() => lastState.g);
    await shot(page, info, id, 'paused');
    await page.reload();
    await expect.poll(() => page.evaluate(() => lastState?.gamePaused)).toBe(true);
    if (id === 'stichmeister') expect(await page.evaluate(() => lastState.g.hand)).toEqual(privateState.hand);
    if (id === 'labyrinth-brett') expect(await page.evaluate(() => lastState.g.task)).toBe(privateState.task);
    if (id === 'schatzinsel') expect(await page.evaluate(() => lastState.g.own)).toEqual(privateState.own);
    await emit(page, 'gamePause', { paused: false });
    await shot(page, info, id, 'reconnect');
    if (info.project.name === 'desktop')
      await eachScreen(page, async (size) => {
        await shot(page, info, id, size);
      });
    await page.setViewportSize(info.project.name === 'desktop' ? { width: 1440, height: 900 } : { width: 390, height: 844 });
    if (id === 'stichmeister') {
      await press('[data-g=sm-number][data-n="0"]');
      await press('[data-g=sm-bid]');
      await expect.poll(() => page.evaluate(() => lastState.g.stage), { timeout: 15000 }).toBe('play');
      await expect.poll(() => page.evaluate(() => lastState.turnId === lastState.you.id), { timeout: 10000 }).toBe(true);
      await press('[data-g=sm-card]:not(:disabled)');
      await press('[data-g=sm-play]');
      await expect.poll(() => page.evaluate(() => lastState.phase), { timeout: 15000 }).toBe('over');
      await expect(page.locator('.kg-over')).toBeVisible();
      await shot(page, info, id, 'result');
    }
    if (id === 'labyrinth-brett') {
      await press('[data-g=ml-rotate]');
      await press('[data-g=ml-shift]:not(:disabled)');
      await expect.poll(() => page.evaluate(() => lastState.g.stage)).toBe('move');
      expect(await page.evaluate(() => lastState.g.legal.length)).toBeGreaterThan(0);
      await shot(page, info, id, 'reachable');
      await press('[data-g=ml-cell]:not(:disabled)');
      await expect.poll(() => page.evaluate(() => lastState.g.revision)).toBeGreaterThan(privateState.revision);
      expect(await page.evaluate(() => new Set([...lastState.g.board, lastState.g.spare].map((t) => t.id)).size)).toBe(50);
      await expect.poll(() => page.evaluate(() => lastState.phase === 'over' || lastState.turnId !== lastState.you.id)).toBe(true);
    }
    if (id === 'schatzinsel') {
      const target = await page.evaluate(() => lastState.g.islands.find((p) => p.active && p.id !== lastState.you.id).id);
      await page.locator(`[data-g=si-target][data-id="${target}"]`).click();
      await press('[data-g=si-cell]:not(:disabled)');
      await expect.poll(() => page.evaluate((target) => lastState.g.islands.find((p) => p.id === target).shots.length, target)).toBeGreaterThan(0);
      await shot(page, info, id, 'dug');
    }
    if (await page.locator('.kg-over').count()) await page.locator('[data-kit=closeResult]').click();
    await page.evaluate(() => I18n.select('en'));
    await page.locator('[data-kit=help]').first().click();
    await page.locator('[data-help-more]').click();
    await expect(page.locator('.kg-rules')).toContainText(id === 'stichmeister' ? 'exact prediction' : id === 'labyrinth-brett' ? 'private task' : 'Manhattan distance');
    await shot(page, info, id, 'english-rules');
  });
