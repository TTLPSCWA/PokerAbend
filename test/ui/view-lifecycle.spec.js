import { test, expect, login, selectGame } from './helpers.js';
import { hostRoom } from './table.js';
import { expectRoomAction as command } from './room-action.js';
import { touchElement } from './arena-input.js';

// Replace only the UI timers under test. Socket.IO and the rest of the app keep their real clocks.
async function installViewTimers(page) {
  await page.addInitScript(() => {
    const timers = new Map();
    const counts = {};
    const targets = [
      ['/games/poker/poker.js', 5000, true, 'joke'],
      ['/games/poker/poker.js', 400, false, 'intro'],
      ['/identity.js', 1000, true, 'code'],
      ['/core.js', 3000, false, 'notice'],
      ['/ops.js', 1000, true, 'banner'],
      ['/singleplayer/collection-runtime.js', 50, true, 'solo'],
      ['/idle/factory.js', 10000, true, 'factory'],
      ['/idle/studio.js', 5000, true, 'studio'],
      ['/idle/spielhalle.js', 5000, true, 'spielhalle'],
    ];
    let next = -1, fixedTime;
    const now = Date.now.bind(Date);
    Date.now = () => fixedTime ?? now();
    for (const [set, clear, repeat] of [['setInterval', 'clearInterval', true], ['setTimeout', 'clearTimeout', false]]) {
      const originalSet = window[set].bind(window), originalClear = window[clear].bind(window);
      window[set] = (fn, delay, ...args) => {
        const stack = new Error().stack || '';
        const kind = targets.find(([file, ms, isInterval]) => delay === ms && repeat === isInterval && stack.includes(file))?.[3];
        if (!kind) return originalSet(fn, delay, ...args);
        const id = next--;
        counts[kind] = (counts[kind] ?? 0) + 1;
        timers.set(id, { kind, repeat, run: () => fn(...args) });
        return id;
      };
      window[clear] = (id) => {
        if (typeof id === 'number' && id < 0) timers.delete(id);
        else originalClear(id);
      };
    }
    window.viewTimers = {
      setTime: (time) => { fixedTime = time; },
      active: (kind) => [...timers.values()].filter(timer => timer.kind === kind).length,
      created: (kind) => counts[kind] ?? 0,
      tick: (kind) => {
        for (const [id, timer] of [...timers]) {
          if (timer.kind !== kind || !timers.has(id)) continue;
          if (!timer.repeat) timers.delete(id);
          timer.run();
        }
      },
    };
  });
}
const active = (page, kind) => page.evaluate((kind) => window.viewTimers.active(kind), kind);
const created = (page, kind) => page.evaluate((kind) => window.viewTimers.created(kind), kind);
const tick = (page, kind) => page.evaluate((kind) => window.viewTimers.tick(kind), kind);

async function hostTable(page, game) {
  await selectGame(page, game);
  await page.locator('#host-form button[type=submit]').click();
  await expect(page.locator('#game')).toBeVisible();
  await page.locator('[data-sit]').first().click();
  await expect.poll(() => page.evaluate(() => lastState?.you?.seat)).toEqual(expect.any(Number));
}

for (const game of ['poker', 'omaha']) {
  test(game + ' owns the joke timer across park, resume, collapse and table replacement', async ({ page, app }) => {
    await installViewTimers(page);
    await login(page, app, 'Sebastian');
    await hostTable(page, game);
    const code = await page.evaluate(() => lastState.code);
    const joke = page.locator('#seb .seb-joke');
    const toggle = page.locator('[data-seb-toggle]');
    await command(page, 'sitOut', { value: true });
    await expect(toggle).toBeVisible();
    if (!(await joke.count())) await toggle.click();
    await expect(joke).toBeVisible();
    expect(await active(page, 'joke')).toBe(1);
    expect(await active(page, 'intro')).toBe(1);
    await page.evaluate(() => {
      Object.defineProperty(document.querySelector('#seb .seb-joke'), 'sameNodeAfterPark', { value: true });
    });
    let text = await joke.textContent();
    for (let cycle = 0; cycle < 3; cycle++) {
      if (cycle === 0) {
        await page.locator('[data-home="open"]').click();
        await page.locator('[data-home-do="park"]').click();
      } else {
        await page.goBack();
      }
      await expect(page.locator('#hub')).toBeVisible();
      expect(await active(page, 'joke')).toBe(0);
      expect(await active(page, 'intro')).toBe(0);
      await tick(page, 'joke');
      expect(await joke.textContent()).toBe(text);
      await tick(page, 'intro');
      await expect(page.locator('#intro-dlg[open]')).toHaveCount(0);
      if (cycle === 0) await page.getByRole('button', { name: 'Zur\u00fcck an den Tisch' }).click();
      else await page.goForward();
      await expect(page.locator('#game')).toBeVisible();
      await expect(joke).toBeVisible();
      expect(await joke.evaluate(el => el.sameNodeAfterPark)).toBe(true);
      expect(await active(page, 'joke')).toBe(1);
      expect(await joke.textContent()).toBe(text);
      await tick(page, 'joke');
      const next = await joke.textContent();
      expect(next).not.toBe(text);
      text = next;
    }
    await toggle.click();
    await expect(joke).toHaveCount(0);
    expect(await active(page, 'joke')).toBe(0);
    await toggle.click();
    expect(await active(page, 'joke')).toBe(1);
    await page.locator('[data-home="open"]').click();
    await page.locator('[data-home-do="leave"]').click();
    await expect(page.locator('#hub')).toBeVisible();
    expect(await active(page, 'joke')).toBe(0);
    await hostTable(page, game);
    expect(await page.evaluate(() => lastState.code)).not.toBe(code);
    await expect(page.locator('#seb')).toBeHidden();
    expect(await active(page, 'joke')).toBe(0);
  });
}

for (const [game, opener, dialog] of [['monopoly', '#kg-main [data-g="field"][data-field="1"]', '#mo-dialog'], ['monopoly-deal', '#kg-dock [data-g="card"]:enabled', '#md-dialog']]) {
  test(`${game}: „Zurück“ schließt einen offenen Dialog, statt ihn mit toten Knöpfen über der Startseite stehen zu lassen`, async ({ page, app }) => {
    await hostRoom(page, app, game, { bots: 1, settings: { turnTime: 0 }, start: true });
    await page.locator(opener).first().click();
    await expect(page.locator(dialog)).toBeVisible();
    await page.goBack();
    await expect(page.locator('#hub')).toBeVisible();
    await expect(page.locator(dialog)).toBeHidden();
    await page.goForward();
    await page.locator(opener).first().click();
    await expect(page.locator(dialog)).toBeVisible();
    await page.locator(`${dialog} .panel-head .icon-btn`).click();
    await expect(page.locator(dialog)).toBeHidden();
  });
}

test('link code uses a single countdown only while its current output is visible', async ({ page, app }) => {
  await installViewTimers(page);
  await login(page, app);
  const started = await page.evaluate(() => Date.now());
  const setTime = (time) => page.evaluate((time) => window.viewTimers.setTime(time), time);
  await setTime(started);
  const requests = [];
  await page.route('**/api/identity/link/create', route => { requests.push(route); });
  const open = () => page.locator('#profile-avatar:visible, #profile-chip:visible').first().click();
  const close = () => page.locator('#p-cancel').click();
  const summary = page.locator('#p-identity > summary');
  const output = page.locator('#p-link-code');
  const button = page.locator('#p-link-create');
  const nextRequest = (count) => expect.poll(() => requests.length).toBe(count);
  const reply = (index, code, expiresAt) => requests[index].fulfill({ json: { code, expiresAt } });
  await open();
  await summary.click();
  await button.click();
  await nextRequest(1);
  await reply(0, 'ABC234', started + 65_000);
  await expect(output).toHaveText('ABC-234');
  await expect(output).toHaveAttribute('title', /1:05$/);
  expect(await active(page, 'code')).toBe(1);

  await close();
  await expect.poll(() => active(page, 'code')).toBe(0);
  await setTime(started + 10_000);
  await open();
  await expect(output).toHaveAttribute('title', /0:55$/);
  expect(await active(page, 'code')).toBe(1);

  await summary.click();
  await expect.poll(() => active(page, 'code')).toBe(0);
  await summary.click();
  await expect(output).toHaveText('ABC-234');
  expect(await active(page, 'code')).toBe(1);

  const other = page.locator('#p-identity [data-profile="me"]');
  await other.click();
  await expect(page.locator('#player-profile-dlg')).toBeVisible();
  await expect.poll(() => active(page, 'code')).toBe(0);
  await page.keyboard.press('Escape');
  await expect(output).toHaveText('ABC-234');
  expect(await active(page, 'code')).toBe(1);

  const original = await output.elementHandle();
  await output.evaluate(el => el.replaceWith(el.cloneNode(false)));
  await expect(output).toHaveText('ABC-234');
  expect(await original.evaluate(el => el.isConnected)).toBe(false);
  expect(await active(page, 'code')).toBe(1);

  await button.click();
  await nextRequest(2);
  await expect(button).toBeDisabled();
  await button.evaluate(el => el.dispatchEvent(new MouseEvent('click', { bubbles: true })));
  await close();
  await reply(1, 'DEF567', started + 120_000);
  await expect(button).toBeEnabled();
  expect(requests).toHaveLength(2);
  expect(await active(page, 'code')).toBe(0);
  await expect(output).toHaveText('');
  await open();
  await expect(output).toHaveText('DEF-567');
  await expect(output).toHaveAttribute('title', /1:50$/);
  expect(await active(page, 'code')).toBe(1);

  await button.click();
  await nextRequest(3);
  const before = await created(page, 'code');
  await reply(2, 'GHJ234', started + 10_000);
  await expect(button).toBeEnabled();
  await expect(output).toHaveText('');
  expect(await active(page, 'code')).toBe(0);
  expect(await created(page, 'code')).toBe(before);
  await button.click();
  await nextRequest(4);
  await reply(3, 'JKL234', started + 11_000);
  await expect(output).toHaveText('JKL-234');
  await setTime(started + 11_000);
  await tick(page, 'code');
  await expect(output).toHaveText('');
  expect(await active(page, 'code')).toBe(0);

  await button.click();
  await nextRequest(5);
  await reply(4, 'MNP345', started + 30_000);
  await expect(output).toHaveText('MNP-345');
  await page.locator('#profile-dlg').evaluate(el => el.remove());
  expect(await active(page, 'code')).toBe(0);
});

test('connection notice is armed only during an unavailable visible table', async ({ page, app }) => {
  await installViewTimers(page);
  await login(page, app);
  expect(await active(page, 'notice')).toBe(0);
  await hostTable(page, 'poker');
  expect(await active(page, 'notice')).toBe(0);
  const notice = page.locator('#lost');
  await page.evaluate(() => socket.disconnect());
  expect(await active(page, 'notice')).toBe(1);
  await expect(notice).toBeHidden();
  await tick(page, 'notice');
  await expect(notice).toBeVisible();
  expect(await active(page, 'notice')).toBe(0);
  await page.evaluate(() => socket.connect());
  await expect(notice).toBeHidden();
  expect(await active(page, 'notice')).toBe(0);
  await page.evaluate(() => socket.disconnect());
  expect(await active(page, 'notice')).toBe(1);
  await page.goBack();
  await expect(page.locator('#hub')).toBeVisible();
  expect(await active(page, 'notice')).toBe(0);
  await tick(page, 'notice');
  await expect(notice).toBeHidden();
});

test('only an active maintenance countdown owns a timer', async ({ page, app }) => {
  await installViewTimers(page);
  await login(page, app);
  const maintenance = (value) => page.evaluate((value) => socket.listeners('maintenance').forEach(fn => fn(value)), value);
  const started = await page.evaluate(() => Date.now());
  const setTime = (time) => page.evaluate((time) => window.viewTimers.setTime(time), time);
  await setTime(started);
  expect(await active(page, 'banner')).toBe(0);
  await maintenance({ leftMs: 120000 });
  await expect(page.locator('#ops-banner')).toContainText('Update in 2 Minuten');
  expect(await active(page, 'banner')).toBe(1);
  await maintenance({ leftMs: 120000 });
  expect(await active(page, 'banner')).toBe(1);
  await setTime(started + 120000);
  await tick(page, 'banner');
  await expect(page.locator('#ops-banner')).toContainText('Update gleich');
  expect(await active(page, 'banner')).toBe(0);
  await maintenance({ leftMs: 120000 });
  expect(await active(page, 'banner')).toBe(1);
  await maintenance(null);
  await expect(page.locator('#ops-banner')).toBeHidden();
  expect(await active(page, 'banner')).toBe(0);
});

test('solo collection starts the simulation clock only for a running board', async ({ page, app }) => {
  await installViewTimers(page);
  await login(page, app);
  await page.evaluate(() => { location.hash = '#solo/snake'; });
  const setup = page.locator('form[data-setup]');
  await expect(setup).toBeVisible();
  expect(await active(page, 'solo')).toBe(0);
  await setup.locator('button[type="submit"]').click();
  const pause = page.locator('.sp-common [data-action="pause"]');
  await expect(pause).toBeEnabled();
  expect(await active(page, 'solo')).toBe(1);
  for (let cycle = 0; cycle < 3; cycle++) {
    await pause.click();
    expect(await active(page, 'solo')).toBe(0);
    await pause.click();
    expect(await active(page, 'solo')).toBe(1);
  }
  await page.evaluate(() => { location.hash = '#start'; });
  await expect(pause).toHaveCount(0);
  expect(await active(page, 'solo')).toBe(0);
});

test('all Idle renders release their root, window and document listeners when reusing the root', async ({ page, app }) => {
  await installViewTimers(page);
  await login(page, app);
  await page.route(/\/api\/idle\/(factory|studio|spielhalle)(?:\/|$)/, route => route.fulfill({ json: {} }));
  const counts = await page.evaluate(async () => {
    const rows = [];
    const root = document.createElement('div');
    document.body.append(root);
    try {
      for (const [id, exportName] of [['factory', 'mountFactory'], ['studio', 'mountStudio'], ['spielhalle', 'mountHall']]) {
        const { [exportName]: mount } = await import('/idle/' + id + '.js');
        const refs = [], source = '/idle/' + id + '.js';
        function observe(target) {
          const { addEventListener, removeEventListener } = target;
          target.addEventListener = function (type, listener, options) {
            if (new Error().stack?.includes(source)) refs.push({ target, type, listener, signal: options?.signal });
            return addEventListener.call(target, type, listener, options);
          };
          target.removeEventListener = function (type, listener, options) {
            const found = refs.find(ref => ref.target === target && ref.type === type && ref.listener === listener);
            if (found) found.removed = true;
            return removeEventListener.call(target, type, listener, options);
          };
          return () => { target.addEventListener = addEventListener; target.removeEventListener = removeEventListener; };
        }
        const restore = [observe(root), observe(window), observe(document)];
        const measure = () => [
          refs.filter(ref => !ref.removed && !ref.signal?.aborted).length,
          window.viewTimers.active(id),
        ];
        try {
          for (let cycle = 0; cycle < 3; cycle++) {
            const view = mount(root, { english: false, esc: String, played() {} });
            try { rows.push([id, 'mounted', ...measure()]); }
            finally { view.destroy(); }
            rows.push([id, 'closed', ...measure()]);
          }
        } finally { restore.forEach(undo => undo()); }
      }
    } finally { root.remove(); }
    return rows;
  });
  // Je Spiel eigene Zuhörer, dazu gemeinsam (public/idle/client.js): gedrückter Knopf 4, Schließen-Nachfrage 1, Sichtbarkeit 1
  const expected = { factory: 4 + 6, studio: 6 + 6, spielhalle: 3 + 6 };
  expect(counts).toEqual(Object.entries(expected).flatMap(([id, listeners]) =>
    Array.from({ length: 3 }, () => [[id, 'mounted', listeners, 1], [id, 'closed', 0, 0]]).flat()));
});

/**
 * Beim nächsten Drücken kommt im selben Augenblick eine Meldung des Servers an: state mit einem neuen Tischcode oder die Tischliste. Das
 * geschieht in der Seite selbst, damit kein echter Stand und kein langsamer Test dazwischenkommt. Liefert danach, ob der gedrückte Knopf
 * noch steht (same) und der neue Code schon zu sehen ist (shown).
 */
async function receiveOnPress(page, event, code) {
  await page.evaluate(([event, code]) => {
    document.addEventListener('pointerdown', ({ target }) => {
      const data = event === 'state' ? { ...lastState, code } : hubTables;
      for (const listener of socket.listeners(event)) listener(data);
      window.onPress = { same: target.isConnected, shown: document.getElementById('kg-code')?.textContent === code };
    }, { capture: true, once: true });
  }, [event, code]);
  return () => page.evaluate(() => window.onPress);
}

test('a new state between pressing and releasing the mouse or finger does not swallow the click', async ({ page, app }, info) => {
  await hostRoom(page, app, 'maumau', { bots: 1 });
  const start = page.getByRole('button', { name: 'Runde starten', exact: true }), code = page.locator('#kg-code');
  const phase = (message) => expect.poll(() => page.evaluate(() => lastState.phase), { message });
  await expect(start).toBeEnabled();

  // Beim Halten erscheint der neue Stand noch vor dem Loslassen
  await page.locator('#kg-meta').hover();
  await receiveOnPress(page, 'state', 'NEU1');
  await page.mouse.down();
  await expect(code).toHaveText('NEU1');
  await page.mouse.up();

  await start.hover();
  let pressed = await receiveOnPress(page, 'state', 'NEU2');
  await page.mouse.down(); await page.mouse.up();
  expect(await pressed(), 'Beim Drücken bleibt die Seite stehen').toEqual({ same: true, shown: false });
  await phase('Der Klick kam an').toBe('playing');

  // Ein Finger braucht den Schutz nicht: Er trifft beim Loslassen den neuen Knopf an derselben Stelle
  if (!info.project.use.hasTouch) return;
  await command(page, 'abortRound');
  await expect(start).toBeEnabled();
  pressed = await receiveOnPress(page, 'state', 'NEU3');
  await touchElement(page, '#kg-dock [data-kit=start]');
  expect(await pressed()).toEqual({ same: false, shown: true });
  await phase('Der Tipp kam an').toBe('playing');
});

test('a changed table list between pressing and releasing the mouse does not swallow the click', async ({ page, app }) => {
  await hostRoom(page, app, 'maumau');
  await page.goBack();
  await page.evaluate(() => { location.hash = '#tische'; });
  await page.getByRole('button', { name: 'Zurück an den Tisch' }).hover();
  const pressed = await receiveOnPress(page, 'lobby');
  await page.mouse.down(); await page.mouse.up();
  expect((await pressed()).same).toBe(true);
  await expect(page.locator('#kg')).toBeVisible();
});

test('a click right after one on a locked button counts, the second click of a double click does not', async ({ page, app }, info) => {
  await hostRoom(page, app, 'schatzinsel', { bots: 1, settings: { turnTime: 0 }, start: true });
  const touch = info.project.use.hasTouch, hide = page.locator('[data-g=si-hide]');
  for (const cell of [1, 22, 63]) await page.locator(`[data-g=si-cell][data-cell="${cell}"]`).click();
  await page.evaluate(() => { window.sent = []; const emit = socket.emit; socket.emit = function (event, ...args) { window.sent.push(event); return emit.call(this, event, ...args); }; });
  const sent = (event) => page.evaluate((event) => window.sent.filter((e) => e === event).length, event);
  /** Zwei schnelle Klicks an derselben Stelle, wie der Browser sie zählt; between() läuft dazwischen. */
  const twice = async (button, between) => {
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
    await between?.();
    if (touch) return page.touchscreen.tap(x, y);
    await page.mouse.down({ clickCount: 2 }); await page.mouse.up({ clickCount: 2 });
  };
  await expect.poll(() => page.evaluate(() => lastState.g.islands.filter((island) => !island.ready).length), { message: 'Der Bot ist fertig, es kommt kein neuer Stand dazwischen' }).toBe(1);
  await hide.evaluate((button) => { button.disabled = true; });
  await twice(hide, () => hide.evaluate((button) => { button.disabled = false; }));
  await expect.poll(() => page.evaluate(() => lastState.g.own)).toEqual([1, 22, 63]);
  expect(await sent('islandHide')).toBe(1);

  await expect.poll(() => page.evaluate(() => lastState.g.stage === 'dig' && lastState.turnId === lastState.you.id), { timeout: 20_000 }).toBe(true);
  await twice(page.locator('[data-g=si-cell]:not(:disabled)').first());
  await expect.poll(() => sent('islandDig')).toBe(1);
  await page.evaluate(() => new Promise((seen) => requestAnimationFrame(() => requestAnimationFrame(seen))));
  expect(await sent('islandDig'), 'ein Doppelklick gräbt einmal').toBe(1);
});
