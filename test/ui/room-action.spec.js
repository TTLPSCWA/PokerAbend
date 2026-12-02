import { test, expect, login, selectGame, expectRoomAction } from './helpers.js';

test('room actions distinguish success from a real game-rule rejection', async ({ page, app }) => {
  await login(page, app);
  await selectGame(page, 'schatzinsel');
  await page.locator('#host-form button[type=submit]').click();
  await expect(page.locator('#kg')).toBeVisible();
  expect(await expectRoomAction(page, 'sit')).toMatchObject({ ok: true });
  const denied = await expectRoomAction(page, 'start', {}, { ok: false });
  expect(denied.error).toMatch(/mindestens/i);
});

test('missing or malformed acknowledgements cannot satisfy either expectation', async ({ page }) => {
  await page.setContent('<title>Room action fixture</title>');
  await page.evaluate(() => { window.send = () => Promise.resolve({}); });
  for (const ok of [true, false]) {
    await expect(expectRoomAction(page, 'fixture', {}, { ok })).rejects.toThrow('invalid server acknowledgement');
  }
  await page.evaluate(() => { window.send = () => new Promise(() => {}); });
  for (const ok of [true, false]) {
    await expect(expectRoomAction(page, 'fixture', {}, { ok, timeoutMs: 40 })).rejects.toThrow('no server acknowledgement');
  }
});
