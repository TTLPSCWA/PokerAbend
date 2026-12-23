import { test, expect } from './helpers.js';
import { expectRoomAction as ok } from './room-action.js';
import { takeShot } from './screens.js';
import { hostRoom } from './table.js';

test.use({ botDelay: 60 }); // nur das Ende zählt, nicht das Tempo
for (const [game, settings] of [['labyrinth-brett', { tasks: 1 }], ['schatzinsel', { treasures: 3 }]]) test(`BACKLOG-06 ${game}: two hard worker bots complete a normal game and show the winner`, async ({ page, app }, info) => {
  test.setTimeout(120000);
  await hostRoom(page, app, game, { sit: false });
  for (let i = 0; i < 2; i++) await ok(page, 'addBot', { difficulty: 'hard' });
  await ok(page, 'settings', { turnTime: 0, ...settings });
  await ok(page, 'start');
  await expect.poll(() => page.evaluate(() => lastState.phase), { timeout: 90000, intervals: [250], message: 'die Partie endet nicht' }).toBe('over');
  await expect(page.locator('.kg-over')).toBeVisible();
  expect(await page.evaluate(() => lastState.result.winners.length)).toBeGreaterThan(0);
  await takeShot(page, info, 'result', { keep: 'BACKLOG06_CAPTURE', dir: `docs/backlog/screenshots/backlog06/${game}` });
});
