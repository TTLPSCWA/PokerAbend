import { sendRoomAction as send } from './room-action.js';
// V2-11 Gebietskampf: echter Raum mit Bots, Bedienung nur durch Antippen, Zuschauer, Pause, Reconnect mitten im Zug,
// Zoom auf dem Handy, sechs Größen ohne seitliches Überlaufen, Englisch. Screenshots: GK_CAPTURE=1 → docs/design/screenshots/gebietskampf/
import { test, expect, openRoomPeer } from './helpers.js';
import { eachScreen, takeShot, fitsWidth } from './screens.js';
import { roomState } from './room-state.js';
import { hostRoom } from './table.js';

const myTurn = (page) => expect.poll(() => roomState(page).then((s) => s.turn === s.me && s.phase === 'playing'), { timeout: 60000 }).toBe(true);

test('Gebietskampf: Hosten, Bots, Verstärken, Angreifen, Verschieben, Zuschauer, Pause, Reconnect, Zoom, Größen und Englisch', async ({ page, app, browser }, info) => {
  test.setTimeout(240000);
  const shot = (p, name) => takeShot(p, info, name, { keep: 'GK_CAPTURE', dir: process.env.VIS_CAPTURE_DIR || 'docs/design/screenshots/gebietskampf', jpeg: 70 });
  await hostRoom(page, app, 'gebietskampf', { sit: false });
  await expect(page.locator('[data-scene]')).toHaveAttribute('data-scene', 'gebietskampf');
  await shot(page, 'lobby');
  expect((await send(page, 'sit')).ok).toBe(true);
  for (const difficulty of ['easy', 'hard']) expect((await send(page, 'addBot', { difficulty })).ok).toBe(true);
  expect((await send(page, 'settings', { turnTime: 0, map: 'small', mode: 'mission' })).ok).toBe(true);
  expect((await send(page, 'start')).ok).toBe(true);
  await expect(page.locator('.gk-svg')).toBeVisible();
  await expect(page.locator('.gk-t')).toHaveCount(28);
  await myTurn(page);
  await expect(page.locator('.gk-mission')).toBeVisible(); // geheime Mission nur für den Spieler selbst
  // VIS-090: alle Gebiete zusätzlich als zugängliche Liste; wählbare Gebiete stimmen mit der Karte überein
  await expect(page.locator('.gk-listbox .gk-li')).toHaveCount(28);
  await expect(page.locator('.gk-listbox .gk-li.pick')).toHaveCount(await page.locator('.gk-t.pick').count());
  await shot(page, 'reinforce');

  // Zuschauer sieht die Karte ohne Aktionen, keine Mission, keine Karten
  const code = await page.evaluate(() => lastState.code), { page: watcher, context } = await openRoomPeer(browser, app, { code, name: 'Zuschauer', mode: 'watch', contextOptions: { viewport: page.viewportSize() || undefined } });
  try {
    await expect(watcher.locator('.gk-svg')).toBeVisible(); await expect(watcher.locator('.gk-mission')).toHaveCount(0);
    await expect(watcher.locator('.gk-t.pick')).toHaveCount(0); await shot(watcher, 'spectator');
  } finally { await context.close(); }

  // Verstärkung: Gebiet antippen setzt Truppen (Menge 5, dann der Rest)
  const before = await roomState(page), reserve = before.g.reserve;
  await page.locator('[data-g=gk-amt][data-a=all]').click();
  await page.locator('.gk-t.pick').first().click();
  await expect.poll(() => roomState(page).then((s) => s.g.reserve)).toBe(0);
  const after = await roomState(page);
  expect(Object.values(after.g.armies).reduce((a, b) => a + b, 0)).toBe(Object.values(before.g.armies).reduce((a, b) => a + b, 0) + reserve);
  await page.locator('[data-g=gk-next]').click();
  await expect.poll(() => roomState(page).then((s) => s.g.stage)).toBe('attack');

  // Angriff: eigenes Gebiet, dann markiertes Nachbargebiet – die Würfel fallen auf dem Server
  await page.locator('.gk-t.pick').first().click();
  await expect(page.locator('.gk-t.hit').first()).toBeVisible();
  await shot(page, 'attack-select');
  await page.locator('.gk-t.hit').first().click();
  await page.locator('[data-g=gk-attack]:not([data-blitz])').click();
  await expect.poll(() => roomState(page).then((s) => !!s.g.last)).toBe(true);
  await expect(page.locator('.gk-battle .gk-die').first()).toBeVisible();
  await shot(page, 'battle');
  if ((await roomState(page)).g.pending) { await page.locator('[data-g=gk-occ]').last().click(); await expect.poll(() => roomState(page).then((s) => !s.g.pending)).toBe(true); }

  // Pause und Reconnect mitten im Zug: der Stand bleibt, der Zug geht weiter
  expect((await send(page, 'gamePause', { paused: true })).ok).toBe(true); await shot(page, 'paused');
  expect((await send(page, 'gamePause', { paused: false })).ok).toBe(true);
  const armiesBefore = (await roomState(page)).g.armies;
  await page.reload(); await expect(page.locator('.gk-svg')).toBeVisible();
  expect((await roomState(page)).g.armies).toEqual(armiesBefore);
  expect((await roomState(page)).g.stage).toBe('attack');
  await shot(page, 'reconnect');

  // Zoom (Handy): Vergrößern ändert die Kartenbreite, die Seite selbst läuft nicht seitlich über
  const widthOf = () => page.locator('.gk-svg').evaluate((el) => el.getBoundingClientRect().width);
  const w0 = await widthOf(); await page.locator('[data-g=gk-zoom][data-z="+"]').click(); expect(await widthOf()).toBeGreaterThan(w0);
  await page.locator('[data-g=gk-zoom][data-z="+"]').click(); await shot(page, 'zoomed');
  await page.locator('[data-g=gk-zoom][data-z=fit]').click(); expect(Math.round(await widthOf())).toBeLessThanOrEqual(Math.round(await page.locator('.gk-viewport').evaluate((el) => el.clientWidth)) + 1);
  expect(await fitsWidth(page)).toBe(true);

  // Verschieben und Zug beenden, danach ist ein Bot dran
  await page.locator('[data-g=gk-next]').click();
  await expect.poll(() => roomState(page).then((s) => s.g.stage)).toBe('fortify');
  await page.locator('[data-g=gk-end]').click();
  await expect.poll(() => roomState(page).then((s) => s.turn !== s.me)).toBe(true);
  await shot(page, 'waiting');

  // Tastatur: im nächsten eigenen Zug setzt Enter auf einem markierten Gebiet die Verstärkung
  await myTurn(page);
  await page.locator('[data-g=gk-amt][data-a="1"]').click();
  const reserve2 = (await roomState(page)).g.reserve, pick = page.locator('.gk-t.pick').first(); await pick.focus(); await page.keyboard.press('Enter');
  await expect.poll(() => roomState(page).then((s) => s.g.reserve)).toBe(reserve2 - 1);

  if (info.project.name === 'desktop') await eachScreen(page, async (size, { width, height }) => {
    const box = await page.locator('.gk-viewport').boundingBox(); expect(box.x).toBeGreaterThanOrEqual(-1); expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
    await shot(page, `table-${size}`);
  }); else expect(await fitsWidth(page)).toBe(true);

  // Englisch
  await page.setViewportSize(info.project.name === 'desktop' ? { width: 1440, height: 900 } : page.viewportSize());
  await page.evaluate(() => I18n.select('en'));
  await expect(page.locator('.gk-steps')).toContainText('Reinforce');
  await page.locator('[data-kit=help]').first().click(); await expect(page.locator('#help-dlg')).toBeVisible();
  await shot(page, 'english-rules'); await page.keyboard.press('Escape');
});
