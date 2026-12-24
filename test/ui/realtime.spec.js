import { test, expect, openRoomPeer } from './helpers.js';
import { expectRoomAction as emit } from './room-action.js';
import { hostRoom } from './table.js';
import { holdDirection } from './arena-input.js';

test.describe.configure({ timeout: 60_000 });

async function create(page, app, game, settings = {}) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await hostRoom(page, app, game, { sit: false });
  await page.getByRole('button', { name: 'Mitspielen', exact: true }).click();
  const reply = await page.evaluate((settings) => send('settings', { playSecs: 10, ...settings }), settings);
  expect(reply.ok).toBe(true);
  await page.evaluate(() => {
    window.testFrame = null; window.testFrames = 0; window.testStates = 0; window.testJumpFrame = null;
    socket.on('arena', (frame) => {
      window.testFrame = frame;
      window.testFrames++;
      const me = frame.bodies.find(player => player.id === lastState?.you?.id);
      if (me?.jumpUntil > frame.elapsed) window.testJumpFrame = { until: me.jumpUntil, elapsed: frame.elapsed };
    });
    socket.on('state', () => window.testStates++);
  });
}
const elapsed = (page) => page.evaluate(() => window.testFrame?.elapsed ?? -3000);
const own = (page) => page.evaluate(() => window.testFrame?.bodies.find((p) => p.id === lastState.you.id));
/** Ein Sprung dauert gut eine halbe Sekunde. Geprüft wird deshalb der Frame, der ihn gezeigt hat, nicht der gerade letzte. */
const expectJump = (page) => expect.poll(() => page.evaluate(() => window.testJumpFrame?.until - window.testJumpFrame?.elapsed),
  { message: 'Mindestens ein Server-Frame muss einen aktiven Sprung bestätigen' }).toBeGreaterThan(0);
/** Runde starten und warten, bis die Uhr läuft, mit countdown nur bis zum ersten Frame davor. */
async function start(page, { countdown = false } = {}) {
  await page.getByRole('button', { name: 'Runde starten', exact: true }).click();
  await expect(page.locator('#rt-canvas')).toBeVisible();
  // Arena-Frames werden alle zwei 50-ms-Server-Ticks ausgeliefert.
  await expect.poll(() => elapsed(page), { timeout: 6000, intervals: [100] }).toBeGreaterThan(countdown ? -3000 : -1);
}
test('Kronenjagd: zwei Browser, Tastatur/Touch, kompakte Frames, Stoppen und Wiederverbinden', async ({ page, app, browser }, info) => {
  await create(page, app, 'kronenjagd', { playSecs: 20 });
  const code = await page.evaluate(() => lastState.code);
  const errors = [], { page: guest, context } = await openRoomPeer(browser, app, { code, name: 'Ben', onPageError: (e) => errors.push(e.message), contextOptions: { viewport: page.viewportSize() } });
  try {
    await expect.poll(() => page.evaluate(() => lastState.players.filter((p) => p.seated).length)).toBe(2);
    await guest.evaluate(() => socket.on('arena', (frame) => window.testFrame = frame));
    await start(page);
    await page.evaluate(() => { window.testCanvas = document.querySelector('#rt-canvas'); window.testStates = 0; });
    const before = await own(page);
    const release = await holdDirection(page, 'left', info.project.name === 'mobil');
    await expect.poll(async () => (await own(page))?.x).toBeLessThan(before.x - 70);
    await release();
    await expect.poll(() => page.evaluate(() => window.testFrames)).toBeGreaterThan(5);
    expect(await page.evaluate(() => window.testStates)).toBe(0);
    expect(await page.evaluate(() => window.testCanvas === document.querySelector('#rt-canvas'))).toBe(true);
    await expect.poll(async () => {
      const p = await own(page);
      const x = await guest.evaluate((id) => window.testFrame?.bodies.find((p) => p.id === id)?.x, p.id);
      return Math.abs(p.x - x);
    }).toBeLessThan(20);
    await expect.poll(() => page.evaluate(() => window.testFrame?.tick)).toBeGreaterThan(90);
    const stopped = (await own(page)).x;
    const tick = await page.evaluate(() => window.testFrame.tick);
    await expect.poll(() => page.evaluate(() => window.testFrame.tick)).toBeGreaterThan(tick + 8);
    expect(Math.abs((await own(page)).x - stopped)).toBeLessThan(.01);
    const id = (await own(page)).id;
    await page.reload(); await expect(page.locator('#rt-canvas')).toBeVisible();
    await page.evaluate(() => socket.on('arena', (frame) => window.testFrame = frame));
    await expect.poll(() => own(page)).toBeTruthy();
    expect((await own(page)).id).toBe(id);
    const reconnected = (await own(page)).x;
    await page.keyboard.down('ArrowLeft');
    await expect.poll(async () => (await own(page))?.x).toBeLessThan(reconnected - 30); await page.keyboard.up('ArrowLeft');
    await page.screenshot({ path: info.outputPath('kronenjagd.png'), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const checkField = async () => {
      const [field, dock, clock, help] = await Promise.all(['#rt-canvas', '#kg-dock', '#rt-time', '.help-btn'].map((sel) => page.locator(sel).boundingBox()));
      // Die Steuerung steht hochkant unter dem Feld und quer daneben. Verdecken darf sie es nie.
      const overlap = (a, b) => a.x < b.x + b.width - 1 && a.x + a.width > b.x + 1 && a.y < b.y + b.height - 1 && a.y + a.height > b.y + 1;
      const { width, height } = page.viewportSize(), inside = (b) => b.x >= -1 && b.y >= -1 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1;
      return inside(field) && inside(dock) && !overlap(field, dock) && !overlap(clock, help) && !overlap(field, help);
    };
    await expect.poll(checkField).toBe(true);
    await page.setViewportSize({ width: 900, height: 450 });
    await expect.poll(checkField).toBe(true);
    await page.screenshot({ path: info.outputPath('kronenjagd-querformat.png'), fullPage: true });
    expect(errors).toEqual([]);
  } finally { await context.close(); }
});

test('Bröckelboden: Bots, Sprungknopf, stabile Touch-Steuerung und Rundenende', async ({ page, app }, info) => {
  await create(page, app, 'broeckelboden', { jump: true });
  await emit(page, 'addBot');
  // Die Startplatte bricht nach 0,9 Sekunden. Gelenkt wird deshalb schon im Countdown, sonst fällt Anna auf einem langsamen Rechner vorher.
  await start(page, { countdown: true });
  const mobile = info.project.name === 'mobil';
  const initialX = (await own(page)).x;
  const release = await holdDirection(page, 'left', mobile);
  try {
    await expect.poll(async () => (await own(page))?.x, { message: 'Die Server-Frames müssen Bewegung bestätigen' }).toBeLessThan(initialX - 10);
  } finally { await release(); }
  const jump = page.getByRole('button', { name: 'Springen', exact: true });
  if (mobile) await jump.tap();
  else await jump.click();
  await expectJump(page);
  await page.screenshot({ path: info.outputPath('broeckelboden.png'), fullPage: true });
  await expect(page.locator('.kg-over')).toBeVisible({ timeout: 18000 });
  await expect(page.locator('.kg-over')).toContainText('Bot 1');
});

test('Bröckelboden: Ein Sprachwechsel mitten in der Runde übersetzt auch die Überschrift, und die Arena läuft weiter', async ({ page, app }) => {
  await create(page, app, 'broeckelboden');
  await emit(page, 'addBot');
  await start(page, { countdown: true });
  const label = page.locator('.rt-label'), german = await label.textContent();
  await page.evaluate(() => I18n.select('en'));
  await expect(label).not.toHaveText(german);
  const picture = () => page.locator('#rt-canvas').evaluate((canvas) => canvas.toDataURL()), first = await picture();
  await expect.poll(picture).not.toBe(first);
  await page.evaluate(() => I18n.select('de'));
  await expect(label).toHaveText(german);
});
test('Kistenchaos: Wer in der Pause neu lädt, sieht den Stand der Runde und nicht nur „Arena bereit“', async ({ page, app }) => {
  await hostRoom(page, app, 'kistenchaos', { bots: 1, start: true });
  const status = page.locator('#rt-state');
  await expect(status).toHaveText(/^Kisten auf Ziel: \d\/\d$/, { timeout: 15_000 }); // nach dem Countdown
  await emit(page, 'gamePause', { paused: true });
  await page.reload();
  await expect(page.locator('#game-pause-banner')).toBeVisible();
  await expect(status).toHaveText(/^Kisten auf Ziel: \d\/\d$/);
});

test('Laser-Hüpfer: Hausregeln, Sprung, Vorwarnung und gemeinsame Wertung', async ({ page, app }, info) => {
  await create(page, app, 'laser-huepfer', { lives: 2, doubleLaser: true });
  await emit(page, 'addBot'); await start(page);
  await expect.poll(() => page.evaluate(() => window.testFrame.hazards.length)).toBe(2);
  await page.keyboard.press('Space');
  await expectJump(page);
  await page.screenshot({ path: info.outputPath('laser-huepfer.png'), fullPage: true });
  await expect(page.locator('.kg-over')).toBeVisible({ timeout: 18000 });
  expect(await page.evaluate(() => Object.values(lastState.result.points).every((n) => Number.isFinite(n)))).toBe(true);
});

test('Abendprogramm: alle drei Echtzeitspiele, gleicher Raum, Übergänge und Siegerehrung', async ({ page, app }) => {
  test.setTimeout(75000);
  await create(page, app, 'kronenjagd');
  await emit(page, 'addBot');
  const code = await page.evaluate(() => lastState.code);
  const reply = await page.evaluate(async () => {
    const config = { name: 'Arena-Abend', mode: 'playlist', entries: ['kronenjagd', 'broeckelboden', 'laser-huepfer'].map((game) => ({ game, settings: { playSecs: 10 } })) };
    const saved = await send('programSave', config); if (!saved.ok) return saved;
    return send('programStart');
  });
  expect(reply.ok).toBe(true);
  for (let i = 0; i < 3; i++) {
    await expect(page.locator('.kg-over')).toBeVisible({ timeout: 20000 });
    expect(await page.evaluate(() => lastState.code)).toBe(code);
    expect(await page.evaluate(() => lastState.partyProgram.results.length)).toBe(i + 1);
    if (i < 2) await Promise.all([
      page.waitForEvent('load'),
      page.locator('.kg-over [data-kit="start"]').click(),
    ]);
  }
  await expect(page.locator('.kg-over')).toContainText('Siegerehrung');
  expect(await page.evaluate(() => lastState.partyProgram.status)).toBe('done');
});
