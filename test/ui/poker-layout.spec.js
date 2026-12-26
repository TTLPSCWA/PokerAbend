import { settled } from './exp-helpers.js';
import { expectRoomAction as command } from './room-action.js';
import { test, expect } from './helpers.js';
import { hostRoom } from './table.js';


test('Hold’em keeps blinds with their seats and reserves room for the hand reference', async ({ page, app }, info) => {
  const mobile = info.project.name === 'mobil';
  await hostRoom(page, app, 'poker', { sit: false });
  await page.locator('[data-sit]').first().click();
  for (let index = 0; index < (mobile ? 1 : 5); index++) await command(page, 'addBot');
  await command(page, 'setCardWorld', { world: 'TW-14' });
  await command(page, 'settings', { turnTime: 0, autoNext: false });
  await command(page, 'start');
  await expect(page.locator('body')).toHaveAttribute('data-theme-world', 'TW-14');
  await expect(page.locator('#game .p-blind:visible')).toHaveCount(2);

  const roles = await page.evaluate(() => ['SB', 'BB'].map((role) => {
    const seat = lastState.hand[role.toLowerCase()];
    const marker = [...document.querySelectorAll('#game .p-blind')].find(el => el.dataset.blind === role && el.getClientRects().length);
    const owner = marker?.closest('[data-seat]');
    const wrap = marker?.closest('.plate, .me-chips');
    const rect = marker?.getBoundingClientRect(), outer = wrap?.getBoundingClientRect();
    return {
      rightOwner: owner ? Number(owner.dataset.seat) === seat : !!wrap && seat === lastState.you.seat,
      inside: !!outer && rect.left >= outer.left && rect.right <= outer.right && rect.top >= outer.top && rect.bottom <= outer.bottom,
    };
  }));
  expect(roles).toEqual([{ rightOwner: true, inside: true }, { rightOwner: true, inside: true }]);

  const button = page.locator('#dock .hands-btn');
  await button.click();
  const panel = page.locator('#game #panel');
  await expect(panel).toBeVisible();
  await expect(button).toHaveAttribute('aria-expanded', 'true');
  const view = await page.evaluate(() => {
    const panel = document.querySelector('#panel').getBoundingClientRect();
    const wrap = document.querySelector('.table-wrap').getBoundingClientRect();
    return { panelRight: panel.right, playingLeft: wrap.left };
  });
  if (mobile) await expect.poll(() => panel.evaluate(el => el.getBoundingClientRect().bottom - innerHeight)).toBeLessThanOrEqual(0);
  else expect(view.panelRight).toBeLessThanOrEqual(view.playingLeft + 1);
  for (const rank of ['J', 'Q', 'K']) {
    const card = panel.locator(`.card[data-face][aria-label^="${rank}"]`).first();
    await expect(card).toBeVisible();
    await expect(card).toHaveCSS('background-size', /22% auto/);
    expect(await card.evaluate(el => !!el.querySelector('.r')?.textContent && !!el.querySelector('.s')?.textContent)).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
});

test('Hold’em: Folden trotz möglichem Check fragt nach und gilt erst mit der Bestätigung', async ({ page, app }) => {
  await hostRoom(page, app, 'poker', { sit: false });
  await page.locator('[data-sit]').first().click();
  await command(page, 'addBot');
  await command(page, 'settings', { turnTime: 0, autoNext: false });
  // Mitgehen, bis Checken möglich ist; steigt der Bot vorher aus, beginnt die nächste Hand
  const turn = () => page.evaluate(() => (!lastState.hand || lastState.hand.done ? 'start' : lastState.legal ? (lastState.legal.canCheck ? 'check' : 'call') : 'wait'));
  for (let step = 0; step < 40 && await turn() !== 'check'; step++) {
    const now = await turn();
    if (now === 'start') await command(page, 'start');
    else if (now === 'call') await command(page, 'action', { type: 'call', id: 'mitgehen-' + step });
    await expect.poll(turn, { timeout: 15_000 }).not.toBe('wait');
  }
  expect(await turn()).toBe('check');

  const fold = page.locator('#dock [data-act="fold"]:visible'), dialog = page.locator('#dlg');
  await fold.click();
  await expect(dialog).toBeVisible();
  const lines = await page.evaluate(() => lastState.settings.foldLines);
  expect(lines).toContain(await dialog.locator('h2').textContent());
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  expect(await turn()).toBe('check');
  await fold.click();
  await dialog.getByRole('button', { name: 'Trotzdem folden', exact: true }).click();
  await expect.poll(() => page.evaluate(() => lastState.hand.done)).toBe(true);
});

test('Hold’em: Die eigene Restzeit läuft weiter, wenn man einen Einsatz auswählt', async ({ page, app }) => {
  await hostRoom(page, app, 'poker', { sit: false });
  await page.locator('[data-sit]').first().click();
  await command(page, 'addBot');
  await command(page, 'settings', { turnTime: 60, autoNext: false });
  await command(page, 'start');
  await expect(page.locator('#dock [data-preset]').first()).toBeVisible({ timeout: 15000 });
  const seconds = async () => Number(await page.locator('#dock [data-myclock] b').textContent());
  for (const choose of [() => page.locator('#dock [data-preset]').first().click(), () => page.locator('#raise-num').fill('100').then(() => page.locator('#raise-num').blur())]) {
    await choose();
    await expect(page.locator('#dock [data-myclock] b')).toHaveText(/^\d+$/); // die Leiste ist neu, die Uhr darin auch
    const now = await seconds();
    await expect.poll(seconds).toBeLessThan(now);
  }
});

test('Hold’em: Nach einem Sprachwechsel behält die Seitenleiste ihre eigene Überschrift', async ({ page, app }) => {
  const code = await hostRoom(page, app, 'poker', { sit: false });
  await expect(page.locator('#room-code')).toHaveText(code); // der Tisch hat seinen ersten Stand gezeichnet
  await page.evaluate(() => openPanel('me'));
  const title = page.locator('#panel-title');
  await expect(title).toHaveText('Meine Einstellungen');
  await page.locator('#panel [data-language]').selectOption('en');
  await expect(title).toHaveText('My settings');
  await page.locator('#panel [data-language]').selectOption('de');
  await expect(title).toHaveText('Meine Einstellungen');
});

// Am Handy liegt das Schild je nach Höhe der Leiste nur 7 Pixel über den Karten. Bis 3.40.2 dunkelte sein Schatten die rechte ab, rote Zahlen hatten dort zu wenig Kontrast.
for (const [game, cards] of [['poker', 2], ['omaha', 4]]) test(`${game}: „Du bist dran“ wirft keinen Schatten auf die eigenen Karten`, async ({ page, app }) => {
  await hostRoom(page, app, game, { sit: { seat: 0 }, settings: { turnTime: 0 }, bots: 1, start: true });
  await expect.poll(() => page.evaluate(() => !!lastState.legal)).toBe(true);
  const banner = page.locator('.turn-banner'), hand = page.locator('#dock .mine .cards');
  await expect(banner).toBeVisible(); await expect(hand.locator('.card')).toHaveCount(cards); await settled(page);
  const picture = async () => (await hand.screenshot({ animations: 'disabled' })).toString('base64'), withBanner = await picture();
  await banner.evaluate((el) => { el.style.visibility = 'hidden'; });
  expect(await picture() === withBanner, 'mit und ohne Schild sehen die Karten gleich aus').toBe(true);
});
