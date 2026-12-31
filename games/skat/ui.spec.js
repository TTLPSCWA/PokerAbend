import { test, expect, openRoomPeer } from '../../test/ui/helpers.js';
import { eachScreen, takeShot } from '../../test/ui/screens.js';
import { playAlong, press } from '../../test/ui/room-state.js';
import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import { hostRoom } from '../../test/ui/table.js';

const shot = (page, info, name) => takeShot(page, info, name, { keep: 'CARDS_CAPTURE', dir: 'docs/design/screenshots/skat' });

// Ein Gebot, eine Ansage oder eine Karte des Menschen über die echte Oberfläche
async function humanStep(page, g, once) {
  if (g.stage === 'bid') {
    const reply = { call: 'bid', respond: 'hold' }[g.bd.phase]; // je einmal reizen und halten, danach passen
    if (reply && !once.has(reply)) { once.add(reply); await press(page, `[data-g=sk-${reply}]`); } else await press(page, '[data-g=sk-pass]');
  } else if (g.stage === 'ramschChoice') await press(page, '[data-g=sk-ramsch][data-play="1"]');
  else if (g.stage === 'pickup') await press(page, '[data-g=sk-pickup][data-take="1"]');
  else if (g.stage === 'discard') { const cards = page.locator('[data-g=sk-card]:enabled'); await cards.nth(0).click(); await cards.nth(1).click(); await press(page, '[data-g=sk-discard]:enabled'); }
  else if (g.stage === 'declare') { await page.locator('.sk-chip', { hasText: 'Grand' }).click(); await press(page, '[data-g=sk-declare]'); }
  else if (g.stage === 'play') { await page.locator('[data-g=sk-card]:enabled').first().click(); await press(page, '[data-g=sk-play]:enabled'); }
}

test('Skat: Hosten, Bots, Reizen, Skat, Ansage, Stichspiel, Abrechnung, Zuschauer, Pause, Reconnect, Viewports und Englisch', async ({ page, app, browser }, info) => {
  test.setTimeout(240000);
  await hostRoom(page, app, 'skat', { sit: false });
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-scene', 'skat');
  await expect(page.locator('.scene-hero > .game-banner')).toBeVisible(); await expect(page.locator('.sk-lobby')).toBeVisible();
  await shot(page, info, 'lobby');
  await emit(page, 'sit');
  for (const difficulty of ['easy', 'hard']) expect((await page.evaluate((d) => send('addBot', { difficulty: d }), difficulty)).ok).toBe(true);
  await emit(page, 'settings', { turnTime: 0, deals: 3, ramsch: true, bock: true });
  await emit(page, 'start');
  await expect(page.locator('.sk-hand .kc')).toHaveCount(10);
  const code = await page.evaluate(() => lastState.code);
  const { page: watcher, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', mode: 'watch' });
  try {
    await expect(watcher.locator('.sk-world')).toBeVisible();
    expect(await watcher.evaluate(() => lastState.g.hand)).toBe(null);
    await shot(watcher, info, 'spectator');
  } finally { await context.close(); }

  const once = new Set(), picture = async (name) => { if (!once.has(name)) { once.add(name); await shot(page, info, name); } };
  await playAlong(page, {
    step: ({ g }) => humanStep(page, g, once), done: ({ g }) => g.stage === 'deal-over',
    watch: async ({ g }) => { if (g.stage === 'bid') await picture('bidding'); if (g.stage === 'play' && g.trick.length) await picture('playing'); },
  });
  expect(await page.evaluate(() => lastState.g.stage)).toBe('deal-over');
  await expect(page.locator('.sk-felt')).toBeVisible();
  await shot(page, info, 'result');
  // Eingepasst wird mit Ramsch gespielt; jedes gespielte Spiel hat Augen und Punkte für alle drei
  const deal = await page.evaluate(() => lastState.g.lastDeal);
  expect(deal.thrownIn ?? false).toBe(false);
  expect(Object.values(deal.points).filter(Number.isInteger)).toHaveLength(3);

  await page.reload();
  await expect(page.locator('.sk-world')).toBeVisible();
  await shot(page, info, 'reconnect');
  await press(page, '[data-g=sk-next]');
  await expect.poll(() => page.evaluate(() => lastState.g.dealNo)).toBe(2);
  await emit(page, 'gamePause', { paused: true });
  await shot(page, info, 'pause');
  await emit(page, 'gamePause', { paused: false });
  if (info.project.name === 'desktop') await eachScreen(page, async (size) => {
    await shot(page, info, `table-${size}`);
  });
  await page.evaluate(() => I18n.select('en'));
  await page.locator('[data-kit=help]').first().click();
  await expect(page.locator('#help-dlg')).toContainText('highest bidder');
  await page.locator('[data-help-more]').click();
  await expect(page.locator('.kg-rules')).toContainText('Game value');
  await shot(page, info, 'english-rules');
});
