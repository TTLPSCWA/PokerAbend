import { expectRoomAction as emit } from './room-action.js';
// BACKLOG-08: Geschenkfänger, Rhythmus-Rausch, Stillgestanden!, Bomben-Duell – echte Browserläufe (Desktop + Handy).
import { test, expect } from './helpers.js';
import { eachScreen, takeShot, fitsWidth } from './screens.js';
import { touchElement } from './arena-input.js';
import { hostRoom } from './table.js';

const games = {
  geschenkfaenger: { settings: { playSecs: 10 }, rules: 'Small gifts give 10' },
  'rhythmus-rausch': { settings: { playSecs: 10 }, rules: 'Perfect (±60 ms)' },
  stillgestanden: { settings: { playSecs: 20 }, rules: 'Amber announces red' },
  'bomben-duell': { settings: { playSecs: 20, rounds: 2 }, rules: 'destroys the first crate' },
};
const capture = (page, info, id, name) => takeShot(page, info, name, { keep: 'BACKLOG08_CAPTURE', dir: `docs/backlog/screenshots/backlog08/${id}` });
const mine = (page) => page.evaluate(() => arenaFrame.bodies.find((p) => p.id === lastState.you.id));

for (const [id, cfg] of Object.entries(games)) {
  test(`BACKLOG-08 ${id}: Szene, Regeln DE/EN, Bots, Eingabe per Tastatur/Touch, Pause/Neuladen, 60-fps-Zeichnen, reguläres Ergebnis`, async ({ page, app }, info) => {
    test.setTimeout(120000);
    const touchMode = info.project.name === 'mobil';
    await hostRoom(page, app, id, { sit: false });
    await expect(page.locator('.arc-lobby .game-banner')).toBeVisible();
    await capture(page, info, id, 'lobby');
    await emit(page, 'settings', cfg.settings); await emit(page, 'sit'); for (let i = 0; i < 5; i++) await emit(page, 'addBot'); // sechs Spielende: Mensch + fünf Bots
    await page.evaluate(() => { window.arenaFrame = null; window.arenaPackets = []; socket.on('arena', (f) => { arenaFrame = f; arenaPackets.push(f); if (arenaPackets.length > 200) arenaPackets.shift(); }); });

    // Regeln-Tab: deutsch und englisch
    await page.locator('#kg [data-kit=help]').click(); await page.locator('[data-help-more]').click();
    await expect(page.locator('.kg-rules')).toContainText('Server');
    await page.locator('#kg-panel .icon-btn[data-kit=close]').click();
    await page.evaluate(() => I18n.select('en'));
    await page.locator('#kg [data-kit=help]').click(); await page.locator('[data-help-more]').click();
    await expect(page.locator('.kg-rules')).toContainText(cfg.rules);
    await capture(page, info, id, 'english-rules');
    await page.locator('#kg-panel .icon-btn[data-kit=close]').click();

    await emit(page, 'start');
    await expect.poll(() => page.evaluate(() => lastState.phase)).toBe('playing');
    await expect(page.locator('#rt-canvas')).toBeVisible();
    await expect.poll(() => page.evaluate(() => arenaFrame?.elapsed ?? -3000), { timeout: 12000 }).toBeGreaterThanOrEqual(0);
    await expect(page.locator('#kg-meta')).toContainText('Everyone plays simultaneously');
    const frame = await page.evaluate(() => arenaFrame);
    expect(frame.kind).toBe({ geschenkfaenger: 'gift', 'rhythmus-rausch': 'rhythm', stillgestanden: 'freeze', 'bomben-duell': 'bomb' }[id]);
    if (id === 'rhythmus-rausch') expect(frame.lanes).toBe(4); // Standard: vier Bahnen, keine unbeabsichtigte Option aus dem Erstellformular
    expect(JSON.stringify(frame)).not.toMatch(/"seed"|"roles"|"rng"/);

    // Eingabe: Der Server bewegt/wertet; der Client sendet nur Richtungen, Tipps und Bombe.
    await page.bringToFront();
    if (id === 'geschenkfaenger') {
      const before = await mine(page);
      const release = touchMode ? await touchElement(page, '[data-arc-hold=left]', { hold: true }) : (await page.keyboard.down('ArrowLeft'), () => page.keyboard.up('ArrowLeft'));
      await expect.poll(async () => (await mine(page)).x).toBeLessThan(before.x - 25); await release();
    } else if (id === 'stillgestanden') {
      await expect.poll(() => page.evaluate(() => arenaFrame.signal)).toBeTruthy();
      const release = touchMode ? await touchElement(page, '[data-arc-hold=up]', { hold: true }) : (await page.keyboard.down('ArrowUp'), () => page.keyboard.up('ArrowUp'));
      await expect.poll(async () => { const m = await mine(page); return m.prog > 0 || m.falls > 0; }).toBe(true); await release();
    } else if (id === 'rhythmus-rausch') {
      if (touchMode) await touchElement(page, '[data-arc-tap="0"]'); else await page.keyboard.press('d');
      await expect.poll(() => page.evaluate(() => arenaFrame.last?.grade ?? null)).not.toBeNull(); // der Server hat den Tipp gewertet
    } else {
      if (touchMode) await touchElement(page, '[data-arc-act]'); else await page.keyboard.press('Space');
      await expect.poll(() => page.evaluate(() => arenaFrame.bombs.length)).toBeGreaterThan(0);
      const bomb = await page.evaluate(() => arenaFrame.bombs[0]); expect(bomb.explodeAt - bomb.at).toBe(2200);
    }
    await capture(page, info, id, 'playing');

    // 60 fps: Zeichenzeit pro Bild und tatsächliche Bildrate mit Bot und eigener Figur.
    const perf = await page.evaluate(() => new Promise((resolve) => { const p = window.ArcadePerf, f0 = p.frames, t0 = performance.now(), s0 = p.total; setTimeout(() => resolve({ fps: (p.frames - f0) / ((performance.now() - t0) / 1000), avgMs: (p.total - s0) / Math.max(1, p.frames - f0), maxMs: p.max }), 2000); }));
    await info.attach('zeichenzeit', { body: JSON.stringify({ id, ...perf }), contentType: 'application/json' });
    expect(perf.avgMs).toBeLessThan(8); expect(perf.fps).toBeGreaterThan(40);

    // Pause und Neuladen: Position/Zustand bleiben, Uhr steht
    await emit(page, 'gamePause', { paused: true });
    await expect.poll(() => page.evaluate(() => lastState.gamePaused)).toBe(true);
    const saved = await page.evaluate(() => ({ id: lastState.you.id, elapsed: lastState.g.elapsed, mine: lastState.g.bodies.find((p) => p.id === lastState.you.id) }));
    await page.reload();
    await expect.poll(() => page.evaluate(() => lastState?.gamePaused)).toBe(true);
    expect(await page.evaluate(() => lastState.you.id)).toBe(saved.id);
    expect(await page.evaluate(() => lastState.g.bodies.find((p) => p.id === lastState.you.id))).toEqual(saved.mine);
    await capture(page, info, id, 'paused');
    if (info.project.name === 'desktop') await eachScreen(page, async (size) => {
      await capture(page, info, id, size);
    });
    await page.setViewportSize(touchMode ? { width: 390, height: 844 } : { width: 1440, height: 900 });
    await emit(page, 'gamePause', { paused: false });
    await expect.poll(() => page.evaluate(() => lastState.phase), { timeout: 70000 }).toBe('over');
    await expect(page.locator('.kg-over')).toBeVisible();
    await capture(page, info, id, 'result');
    expect(await fitsWidth(page)).toBe(true);
  });
}
