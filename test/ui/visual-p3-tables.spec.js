// P3: Poker und Omaha (Tischspiele mit eigenem Rahmen, Plätzen und Chips) – echte Räume mit Bots, alle erreichbaren Zustände, sechs Größen.
// Screenshots: VIS_P1_CAPTURE=1 → docs/design/screenshots/<spiel>/ (JPEG). Die Tischgeometrie ist bei Poker eigen (scrollbar), deshalb gibt es hier keine Passform-Prüfung.
import { test, expect, openRoomPeer } from './helpers.js';
import { emit } from './card-ux-helpers.js';
import { resize } from './responsive-measure.js';
import { SCREENS, takeShot } from './screens.js';
import { hostRoom } from './table.js';

// Zwei gezeichnete Bilder: synchrone Neuzeichnung (z. B. nach dem Sprachwechsel) ist im Layout angekommen.
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

test.use({ createLimit: '100' });
for (const id of ['poker', 'omaha']) {
  test(`${id}: Spielwelt – Lobby, Tisch, Zuschauer, Pause, Wiederverbindung, Englisch und sechs Größen`, async ({ page, app, browser }, info) => {
    test.setTimeout(180000);
    const shot = (p, name) => takeShot(p, info, name, { keep: 'VIS_P1_CAPTURE', dir: `docs/design/screenshots/${id}`, jpeg: 70 }); // JPEG: kleine Dateien im Repository
    await hostRoom(page, app, id, { sit: false });
    await expect(page.locator('[data-scene]')).toHaveAttribute('data-scene', id);
    await shot(page, 'lobby');
    await emit(page, 'sit', { seat: 0 });
    for (let i = 0; i < 2; i++) await emit(page, 'addBot');
    await emit(page, 'start');
    await expect(page.locator('.table')).toBeVisible();
    // Die Bots vor dem Menschen sind zuerst dran: Aufnahme, sobald die eigene Aktionsleiste steht.
    await expect(page.locator('[data-act=call],[data-act=check]').first()).toBeVisible({ timeout: 15000 });
    await shot(page, 'own-action');
    const code = await page.evaluate(() => lastState?.code || new URL(location.href).searchParams.get('t'));
    const { page: watcher, context } = await openRoomPeer(browser, app, { code, name: 'Zuschauer', mode: 'watch', contextOptions: { viewport: page.viewportSize() || undefined } });
    try {
      await expect(watcher.locator('.table')).toBeVisible(); await shot(watcher, 'spectator');
    } finally { await context.close(); }
    await emit(page, 'pause'); await expect.poll(() => page.evaluate(() => lastState.paused)).toBe(true); await frames(page); await shot(page, 'paused');
    await emit(page, 'pause');
    await page.reload(); await expect(page.locator('.table')).toBeVisible(); await shot(page, 'reconnect');
    if (info.project.name === 'desktop') for (const [width, height] of SCREENS) { await resize(page, { width, height }); await shot(page, `table-${width}x${height}`); }
    await page.setViewportSize(info.project.name === 'desktop' ? { width: 1440, height: 900 } : page.viewportSize());
    await page.evaluate(() => I18n.select('en')); await expect(page.locator('html')).toHaveAttribute('lang', 'en'); await frames(page); await shot(page, 'english');
  });
}
