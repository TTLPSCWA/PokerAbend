// Tastatursteuerung über alle Echtzeit-/Arcade-Spiele: Start über den echten Knopf (Fokus wie beim Spielen),
// dann Pfeiltasten und Leertaste. Erwartet: Eingaben gehen an den Server, die Seite scrollt nicht mit.
import { test, expect, login, selectGame } from './helpers.js';
import { expectRoomAction } from './room-action.js';
import { hostRoom, openTable } from './table.js';
import { roomState } from './room-state.js';

const KEYBOARD_GAMES = ['bomben-duell', 'broeckelboden', 'geschenkdiebe', 'geschenkfaenger', 'gummiband-challenge', 'kistenchaos',
  'kronenjagd', 'labyrinth-chaos', 'laser-huepfer', 'minenlauf', 'puzzle-panik', 'rhythmus-rausch', 'schatzgraeber',
  'scheinwerfer-flucht', 'schubsarena', 'stillgestanden', 'turmbauer'];
const INPUT_EVENTS = ['steer', 'arcAct', 'arcTap', 'expeditionAction'];

test.use({ createLimit: '100' });
for (const id of KEYBOARD_GAMES) {
  test(`Tastatur ${id}: Pfeiltasten und Leertaste steuern, die Seite scrollt nicht`, async ({ page, app }, info) => {
    test.skip(info.project.name !== 'desktop', 'Tastatur nur am PC');
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await hostRoom(page, app, id, { sit: false });
    await expect.poll(() => page.evaluate(() => typeof lastState !== 'undefined' && !!lastState?.code)).toBe(true);
    await expectRoomAction(page, 'sit'); await expectRoomAction(page, 'addBot');
    await page.evaluate(() => {
      window.__emits = []; const emit = socket.emit.bind(socket); socket.emit = (...a) => { window.__emits.push(a[0]); return emit(...a); };
      // Serverzeit der Runde aus den Arena-Frames: negativ während des Countdowns, ab 0 nimmt der Server Eingaben an.
      window.__arenaFrame = null;
      socket.on('arena', (frame) => { window.__arenaFrame = frame; });
    });
    const start = page.getByRole('button', { name: 'Runde starten', exact: true }).first();
    await expect(start).toBeEnabled(); await start.click();
    await expect.poll(() => page.evaluate(() => lastState.phase)).toBe('playing');
    const { y: y0, from } = await page.evaluate(() => ({ y: scrollY, from: window.__emits.length }));
    if (id === 'broeckelboden') {
      // Die Startplatte bricht bereits 900 ms nach dem ersten Spieltick. Richtung während
      // des Countdowns halten und die Bewegung im Serverframe derselben Runde nachweisen.
      await page.waitForFunction(() => {
        const frame = window.__arenaFrame;
        return frame?.game === 'broeckelboden' && frame.elapsed < 0 && frame.runId === lastState.g.runId;
      });
      const initial = await page.evaluate(() => {
        const frame = window.__arenaFrame;
        return { runId: frame.runId, id: lastState.you.id, x: frame.bodies.find(body => body.id === lastState.you.id).x };
      });
      await page.keyboard.down('ArrowLeft');
      try {
        await expect.poll(() => page.evaluate(({ runId, id, x }) => {
          const frame = window.__arenaFrame;
          return frame?.runId === runId && frame.elapsed >= 0 && frame.bodies.some(body => body.id === id && body.x < x);
        }, initial)).toBe(true);
      } finally {
        await page.keyboard.up('ArrowLeft');
      }
    } else {
      // Nicht von der Host-Wanduhr ableiten, wann die serverseitige Runde Eingaben verarbeitet.
      await expect.poll(() => page.evaluate(() => window.__arenaFrame?.elapsed ?? null), { timeout: 15000 }).toBeGreaterThanOrEqual(0);
    }
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) {
      const before = await page.evaluate(() => {
        const { runId, round, elapsed } = window.__arenaFrame;
        return { runId, round, elapsed };
      });
      await page.keyboard.down(key);
      try {
        // Bricht in Bröckelboden die Startplatte, bevor alle vier Tasten dran waren, ist die Runde vorbei und es folgt kein Frame mehr.
        await page.waitForFunction(({ runId, round, elapsed }) => {
          const frame = window.__arenaFrame;
          return lastState.phase !== 'playing' || (frame?.runId === runId && frame.round === round && frame.elapsed > elapsed);
        }, before);
      } finally {
        await page.keyboard.up(key);
      }
    }
    for (let press = 0; press < 2; press++) {
      await page.keyboard.press('Space');
      await page.evaluate(() => new Promise((painted) => requestAnimationFrame(() => requestAnimationFrame(painted))));
    }
    const after = await page.evaluate((n) => ({ y: scrollY, events: window.__emits.slice(n) }), from);
    expect(after.y, 'Seite darf beim Spielen nicht scrollen').toBe(y0);
    expect(after.events.filter((e) => INPUT_EVENTS.includes(e)).length, JSON.stringify(after.events)).toBeGreaterThan(0);
  });
}

// Browser-Kürzel bleiben beim Browser: Strg/Cmd/Alt plus Steuertaste wird weder abgefangen noch als Spieleingabe gesendet
for (const id of ['kronenjagd', 'bomben-duell']) {
  test(`Tastatur ${id}: Strg+D, Strg+W, Cmd+S und Alt+Pfeil gehören dem Browser`, async ({ page, app }, info) => {
    test.skip(info.project.name !== 'desktop', 'Tastatur nur am PC');
    test.setTimeout(90000);
    await hostRoom(page, app, id, { sit: false });
    await expect.poll(() => page.evaluate(() => typeof lastState !== 'undefined' && !!lastState?.code)).toBe(true);
    await expectRoomAction(page, 'sit'); await expectRoomAction(page, 'addBot');
    await page.evaluate(() => { window.__arenaFrame = null; socket.on('arena', (frame) => { window.__arenaFrame = frame; }); });
    await page.getByRole('button', { name: 'Runde starten', exact: true }).first().click();
    await expect.poll(() => page.evaluate(() => window.__arenaFrame?.elapsed ?? null), { timeout: 15000 }).toBeGreaterThanOrEqual(0);
    const result = await page.evaluate(() => {
      const press = (init) => { const e = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }); document.body.dispatchEvent(e); document.body.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, ...init })); return e.defaultPrevented; };
      return {
        shortcuts: [{ key: 'd', ctrlKey: true }, { key: 'w', ctrlKey: true }, { key: 's', metaKey: true }, { key: 'ArrowLeft', altKey: true }].map(press),
        plain: press({ key: 'ArrowLeft' }), // Gegenprobe: ohne Modifier steuert die Taste das Spiel
      };
    });
    expect(result.shortcuts).toEqual([false, false, false, false]);
    expect(result.plain).toBe(true);
  });
}

// Eine Auswahl zeichnet nur die eigene Seite neu. Der Knopf ist danach ein anderer, die Tastatur bleibt trotzdem dort und beginnt nicht wieder oben.
test('Tastatur Backgammon: Nach dem Auswählen und Abwählen eines Felds bleibt der Fokus darauf', async ({ page, app, browser }, info) => {
  test.skip(info.project.name !== 'desktop', 'Tastatur nur am PC');
  const table = await openTable(page, app, browser, 'backgammon', { guests: ['Ben'] });
  try {
    await expectRoomAction(page, 'start');
    const states = await Promise.all(table.pages.map(roomState)), actor = table.pages[states.findIndex((s) => s.turn === s.me)];
    const from = await actor.evaluate(() => lastState.g.legal[0].from), point = actor.locator(`[data-g=bgm-point][data-point="${from}"]`);
    await point.focus();
    for (const [key, chosen] of [['Enter', 'true'], ['Space', 'false']]) {
      await actor.keyboard.press(key);
      await expect(point).toHaveAttribute('aria-pressed', chosen);
      await expect(point).toBeFocused();
    }
  } finally { await table.close(); }
});

for (const game of ['bomben-duell', 'kronenjagd']) {
  test(`Arena resources ${game}: park stops input and resize work, returning resumes the same round`, async ({ page, app }) => {
    await page.addInitScript(() => {
      const timers = new Set(), observers = new Set();
      let sharedObserver;
      const nativeSet = window.setInterval.bind(window), nativeClear = window.clearInterval.bind(window);
      window.setInterval = (callback, delay, ...args) => {
        const id = nativeSet(callback, delay, ...args);
        if (callback.name === 'pump' && delay === 80) timers.add(id);
        return id;
      };
      window.clearInterval = (id) => { timers.delete(id); nativeClear(id); };
      const NativeObserver = window.ResizeObserver;
      window.ResizeObserver = class extends NativeObserver {
        observe(target, options) {
          if (target.id === 'arena-observer-probe') sharedObserver = this;
          if (this === sharedObserver && target.id === 'kg-main') observers.add(this);
          super.observe(target, options);
        }
        unobserve(target) {
          if (target.id === 'kg-main') observers.delete(this);
          super.unobserve(target);
        }
        disconnect() { observers.delete(this); super.disconnect(); }
      };
      window.arenaResources = () => ({ pumps: timers.size, observers: observers.size });
      window.arenaSharesObserver = () => observers.has(sharedObserver);
    });
    await login(page, app);
    await page.evaluate(() => {
      const probe = document.createElement('span');
      probe.id = 'arena-observer-probe';
      probe.hidden = true;
      document.body.append(probe);
      Responsive.observe(probe, () => {});
    });
    await selectGame(page, game);
    await page.locator('#host-form button[type=submit]').click();
    await expect.poll(() => page.evaluate(() => lastState?.phase)).toBe('lobby');
    const resources = () => page.evaluate(() => window.arenaResources());
    await expect.poll(resources, { timeout: 5000 }).toEqual({ pumps: 0, observers: 0 });
    for (const event of ['sit', 'addBot', 'start']) expect((await page.evaluate(e => send(e), event)).ok).toBe(true);
    await expect(page.locator('#rt-canvas')).toBeVisible();
    await expect.poll(resources).toEqual({ pumps: 1, observers: 1 });
    expect(await page.evaluate(() => window.arenaSharesObserver())).toBe(true);
    const firstRun = await page.evaluate(() => lastState.g.runId);
    await page.evaluate(() => parkRoom());
    await expect(page.locator('#hub')).toBeVisible();
    await expect.poll(resources).toEqual({ pumps: 0, observers: 0 });
    await page.evaluate(() => returnToRoom());
    await expect(page.locator('#rt-canvas')).toBeVisible();
    await expect.poll(resources).toEqual({ pumps: 1, observers: 1 });
    expect(await page.evaluate(() => lastState.g.runId)).toBe(firstRun);
    await page.evaluate(() => leaveTable());
    await expect(page.locator('#hub')).toBeVisible();
    await expect.poll(resources).toEqual({ pumps: 0, observers: 0 });
  });
}
