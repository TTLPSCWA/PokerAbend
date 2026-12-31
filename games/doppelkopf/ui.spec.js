import { test, expect, openRoomPeer } from '../../test/ui/helpers.js';
import { eachScreen, takeShot } from '../../test/ui/screens.js';
import { playAlong, press } from '../../test/ui/room-state.js';
import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import { hostRoom } from '../../test/ui/table.js';

const shot = (page, info, name) => takeShot(page, info, name, { keep: 'CARDS_CAPTURE', dir: 'docs/design/screenshots/doppelkopf' });

// Eine Karte oder Ansage des Menschen über die echte Oberfläche
async function humanStep(page, g, once) {
  if (g.stage === 'reserve') await press(page, '[data-g=dk-reserve][data-choice=healthy]');
  else if (g.stage === 'play') {
    if (g.canAnnounce === 1 && !once.has('announced')) { once.add('announced'); await press(page, '[data-g=dk-announce]'); return; }
    await page.locator('[data-g=dk-card]:enabled').first().click();
    await press(page, '[data-g=dk-play]:enabled');
  }
}

test('Doppelkopf: Hosten, Bots, Vorbehalt, Ansage, Stichspiel, Abrechnung, Zuschauer, Pause, Reconnect, Viewports und Englisch', async ({ page, app, browser }, info) => {
  test.setTimeout(300000);
  await hostRoom(page, app, 'doppelkopf', { sit: false });
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-scene', 'doppelkopf');
  await expect(page.locator('.scene-hero > .game-banner')).toBeVisible(); await expect(page.locator('.dk-lobby')).toBeVisible();
  await shot(page, info, 'lobby');
  await emit(page, 'sit');
  for (const difficulty of ['easy', 'medium', 'hard']) expect((await page.evaluate((d) => send('addBot', { difficulty: d }), difficulty)).ok).toBe(true);
  await emit(page, 'settings', { turnTime: 0, deals: 4, nines: false, schweine: true });
  await emit(page, 'start');
  await expect(page.locator('.dk-hand .kc')).toHaveCount(10);
  const code = await page.evaluate(() => lastState.code);
  const { page: watcher, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', mode: 'watch' });
  try {
    await expect(watcher.locator('.dk-world')).toBeVisible();
    expect(await watcher.evaluate(() => lastState.g.hand)).toBe(null);
    expect(await watcher.evaluate(() => lastState.g.myParty)).toBe(null);
    await shot(watcher, info, 'spectator');
  } finally { await context.close(); }

  const once = new Set();
  await playAlong(page, {
    step: ({ g }) => humanStep(page, g, once), done: ({ g }) => g.stage === 'deal-over',
    watch: async ({ g }) => { if (g.stage === 'play' && g.trick.length && !once.has('shot')) { once.add('shot'); await shot(page, info, 'playing'); } },
  });
  expect(await page.evaluate(() => lastState.g.stage)).toBe('deal-over');
  await expect(page.locator('.dk-result')).toBeVisible();
  await shot(page, info, 'result');
  const deal = await page.evaluate(() => lastState.g.lastDeal);
  expect(deal.points.re + deal.points.kontra).toBe(240);
  expect(Object.values(deal.per).reduce((a, b) => a + b, 0)).toBe(0);

  await page.reload();
  await expect(page.locator('.dk-world')).toBeVisible();
  await shot(page, info, 'reconnect');
  await press(page, '[data-g=dk-next]');
  await expect.poll(() => page.evaluate(() => lastState.g.dealNo)).toBe(2);
  await emit(page, 'gamePause', { paused: true });
  await shot(page, info, 'pause');
  await emit(page, 'gamePause', { paused: false });
  if (info.project.name === 'desktop') await eachScreen(page, async (size) => {
    await shot(page, info, `table-${size}`);
  });
  await page.evaluate(() => I18n.select('en'));
  await page.locator('[data-kit=help]').first().click();
  await expect(page.locator('#help-dlg')).toContainText('Queen of clubs');
  await page.locator('[data-help-more]').click();
  await expect(page.locator('.kg-rules')).toContainText('Trump order');
  await shot(page, info, 'english-rules');
});
