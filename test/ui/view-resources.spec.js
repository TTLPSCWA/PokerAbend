// RF-03: Was eine Spielansicht belegt (globale Zuhörer, Takte, Beobachter, Zeichenschleifen), gibt sie beim Verlassen wieder frei.
import { test, expect, login, selectGame } from './helpers.js';
import { expectRoomAction as command } from './room-action.js';
import { holdStates } from './room-state.js';
import { hostRoom } from './table.js';

// Zählt nur, was über einzelne Ansichten hinaus wirkt: Zuhörer an Fenster, Dokument und Medienabfragen, Intervalle, Beobachter, Bildanforderungen,
// offene Tonausgaben und lebende WebGL-Kontexte.
async function watchResources(page) {
  await page.addInitScript(() => {
    const listeners = new Set(), intervals = new Set(), observers = new Set();
    let frames = 0;
    const { addEventListener, removeEventListener } = EventTarget.prototype;
    const shared = (target) => target === window || target === document || target instanceof MediaQueryList || target === window.visualViewport;
    EventTarget.prototype.addEventListener = function (type, fn, options) {
      const target = this ?? window;
      if (fn && shared(target) && !options?.signal?.aborted) {
        const capture = Boolean(options === true || options?.capture);
        let entry = [...listeners].find((l) => l.target === target && l.type === type && l.fn === fn && l.capture === capture);
        if (!entry) {
          listeners.add(entry = { target, type, fn, capture });
          options?.signal?.addEventListener('abort', () => listeners.delete(entry));
          if (options?.once) addEventListener.call(target, type, () => listeners.delete(entry), { once: true, capture });
        }
      }
      return addEventListener.call(target, type, fn, options);
    };
    EventTarget.prototype.removeEventListener = function (type, fn, options) {
      const target = this ?? window, capture = Boolean(options === true || options?.capture);
      for (const l of listeners) if (l.target === target && l.type === type && l.fn === fn && l.capture === capture) listeners.delete(l);
      return removeEventListener.call(target, type, fn, options);
    };
    const set = window.setInterval, clear = window.clearInterval, frame = window.requestAnimationFrame;
    window.setInterval = (...args) => { const id = set(...args); intervals.add(id); return id; };
    window.clearInterval = (id) => { intervals.delete(id); clear(id); };
    window.requestAnimationFrame = (fn) => { frames++; return frame.call(window, fn); };
    for (const name of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver']) {
      const Native = window[name];
      window[name] = class extends Native {
        observe(...args) { observers.add(this); return super.observe(...args); }
        disconnect() { observers.delete(this); return super.disconnect(); }
      };
    }
    const audio = [], webgl = new Set(), { getContext } = HTMLCanvasElement.prototype;
    if (window.AudioContext) window.AudioContext = class extends window.AudioContext { constructor(...args) { super(...args); audio.push(this); } };
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      const context = getContext.call(this, type, ...args);
      if (context && String(type).includes('webgl')) webgl.add(context);
      return context;
    };
    window.viewResources = async () => {
      const before = frames; await new Promise((resolve) => setTimeout(resolve, 400));
      return { listeners: listeners.size, intervals: intervals.size, observers: observers.size, audio: audio.filter((a) => a.state !== 'closed').length, webgl: [...webgl].filter((c) => !c.isContextLost()).length, framesPerSecond: Math.round((frames - before) * 2.5) };
    };
  });
}
const use = (page) => page.evaluate(() => window.viewResources());

test.use({ createLimit: '60' }); // jeder Besuch legt einen eigenen Tisch an

/** Tisch öffnen; mit start läuft eine Runde (Arenen legen ihre Bühne erst dann an). */
async function visit(page, game, start) {
  await selectGame(page, game);
  await page.locator('#host-form button[type=submit]').click();
  await expect(page.locator(game === 'poker' ? '#game' : '#kg')).toBeVisible();
  if (!start) return;
  await command(page, 'sit'); await command(page, 'addBot'); await command(page, 'start');
  await expect(page.locator('#rt-canvas')).toBeVisible();
}
async function leave(page) {
  await page.evaluate(() => { document.querySelectorAll('dialog[open]').forEach((d) => d.close()); });
  await page.locator('[data-home="open"]:visible').first().click();
  await page.locator('[data-home-do="leave"]').click();
  await expect(page.locator('#hub')).toBeVisible();
}

const games = [
  { id: 'kniffel', kind: 'Brett' }, { id: 'schach', kind: 'Brett mit eigener Uhr' }, { id: 'kronenjagd', kind: 'Echtzeit-Arena', start: true },
  { id: 'bomben-duell', kind: 'Arcade-Arena', start: true }, { id: 'poker', kind: 'Poker' },
];
for (const { id, kind, start } of games) {
  test(`${id} (${kind}): zehn Besuche hinterlassen nichts`, async ({ page, app }) => {
    test.setTimeout(120_000);
    await watchResources(page);
    await login(page, app, 'Ressourcen');
    await visit(page, id, start); await leave(page); // Skripte und Bilder sind danach geladen
    const hub = await use(page);
    const rows = [];
    for (let i = 0; i < 10; i++) {
      await visit(page, id, start);
      const open = await use(page);
      await leave(page);
      rows.push({ open, left: await use(page) });
    }
    if (process.env.VIEW_RESOURCES) console.log('MESSUNG', id, JSON.stringify({ hub, first: rows[0].open, last: rows.at(-1).open, left: rows.at(-1).left }));
    for (const [i, { left }] of rows.entries()) {
      expect({ ...left, framesPerSecond: 0 }, `nach Besuch ${i + 2}`).toEqual({ ...hub, framesPerSecond: 0 });
      expect(left.framesPerSecond, `keine Zeichenschleife in der Übersicht nach Besuch ${i + 2}`).toBeLessThan(20);
    }
    const [first, last] = [rows[0].open, rows.at(-1).open];
    expect({ ...last, framesPerSecond: 0 }, 'zehnter Besuch wie der erste').toEqual({ ...first, framesPerSecond: 0 });
    expect([hub.webgl, hub.audio <= 1], 'kein 3D-Kontext und höchstens eine Tonausgabe in der Übersicht').toEqual([0, true]);
  });
}

// Der Zurück-Knopf parkt den Tisch, der Vorwärts-Knopf holt ihn zurück: Danach muss alles wieder angemeldet sein, was beim Parken frei wurde.
for (const { id, kind, start } of games) {
  test(`${id} (${kind}): Nach Zurück und Vorwärts im Browser lässt sich der Tisch wieder bedienen`, async ({ page, app }) => {
    await watchResources(page);
    await login(page, app, 'Rückkehr');
    await visit(page, id, start);
    const panel = page.locator(id === 'poker' ? '#panel' : '#kg-panel'), stand = page.getByRole('navigation', { name: 'Seitenleisten' }).getByRole('button', { name: 'Stand' });
    const open = await use(page);
    for (let i = 0; i < 2; i++) {
      await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
      await page.goForward(); await expect(page.locator('#game-root')).toBeVisible();
      await expect.poll(async () => ({ ...await use(page), framesPerSecond: 0 }), `Rückkehr ${i + 1}: angemeldet wie vorher`).toEqual({ ...open, framesPerSecond: 0 });
      await stand.click(); await expect(panel).toBeVisible();
      await stand.click(); await expect(panel).toBeHidden();
    }
    if (!start) return;
    await page.evaluate(() => { window.testSteers = 0; const emit = socket.emit; socket.emit = function (type, ...args) { if (type === 'steer') window.testSteers++; return emit.call(this, type, ...args); }; });
    await page.keyboard.down('ArrowRight'); await expect.poll(() => page.evaluate(() => window.testSteers)).toBeGreaterThan(0); await page.keyboard.up('ArrowRight');
  });
}

test('mehrere Spiele nacheinander: Jedes gehört nur seiner eigenen Ansicht', async ({ page, app }) => {
  test.setTimeout(120_000);
  await watchResources(page);
  await login(page, app, 'Ressourcen');
  await visit(page, 'maumau'); await leave(page);
  const hub = await use(page), rows = [];
  for (const id of ['schwimmen', 'scrabble', 'wer-bin-ich', 'gebietskampf', 'werwolf', 'zahlenzoo', 'schach', 'exploding-deck', 'doppelkopf']) {
    await visit(page, id); await leave(page); rows.push([id, await use(page)]);
  }
  if (process.env.VIEW_RESOURCES) console.log('MESSUNG', 'mehrere', JSON.stringify({ hub, rows }));
  for (const [id, left] of rows) {
    expect(left.intervals, id).toBe(hub.intervals);
    expect(left.listeners - hub.listeners, `${id}: Zuhörer in der Übersicht`).toBeLessThanOrEqual(1); // solo-kit gibt Zeitspiele auch geparkt ab
  }
});

// Bis 3.39.0 kopierte jede neue Straße auch die Einsätze, die noch vom letzten Mal unterwegs waren. Im Hintergrund wird nie einer fertig:
// Nach wenigen Händen lagen dort Millionen Elemente, und der Tab stand.
test('Poker: Fliegende Einsätze vermehren sich nicht, wenn die Straßen schnell wechseln, und im Hintergrund fliegt keiner', async ({ page, app }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); // am schmalen Handy stehen die Einsätze als Zahl am Platz, dort fliegt nichts
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 3, start: true });
  const bets = page.locator('.bet:not(.flying)'), flying = page.locator('.flying');
  await expect.poll(() => bets.count()).toBeGreaterThan(1);
  await holdStates(page);
  const change = (times) => page.evaluate((times) => {
    let most = 0;
    for (let i = 0; i < times; i++) { const next = structuredClone(lastState); next.hand.street = ['flop', 'turn', 'river'][i % 3]; applyRoomView(next); most = Math.max(most, document.querySelectorAll('.flying').length); }
    return most;
  }, times);
  const once = await bets.count();
  expect(await change(12)).toBeLessThanOrEqual(12 * once);
  await expect(flying).toHaveCount(0);
  await page.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }));
  expect(await change(4)).toBe(0);
});

test('Controller: ein Knopfdruck in der Übersicht löst am geparkten Pokertisch nichts aus', async ({ page, app }) => {
  await login(page, app, 'Controller');
  await page.evaluate(() => {
    const pad = { index: 0, buttons: Array.from({ length: 17 }, () => ({ pressed: false })) };
    window.testPad = pad; navigator.getGamepads = () => [pad];
  });
  await visit(page, 'poker');
  await page.locator('[data-sit]').first().click();
  for (let i = 0; i < 2; i++) await command(page, 'addBot');
  await command(page, 'start');
  await page.evaluate(() => { window.dispatchEvent(new Event('gamepadconnected')); });
  await expect.poll(() => page.evaluate(() => Boolean(lastState.legal)), { timeout: 30_000 }).toBe(true);
  const sent = () => page.evaluate(() => window.testActions.length);
  await page.evaluate(() => { window.testActions = []; const emit = socket.emit; socket.emit = function (type, ...args) { if (type === 'action') { window.testActions.push(args[0]); return this; } return emit.call(this, type, ...args); }; });
  // Der Tisch fragt den Controller je Bild ab: Ein Knopf bleibt deshalb zwei Bilder lang gedrückt und losgelassen, unabhängig vom Tempo des Rechners.
  const press = async () => {
    for (const pressed of [true, false]) await page.evaluate((value) => { window.testPad.buttons[0].pressed = value; return new Promise((seen) => requestAnimationFrame(() => requestAnimationFrame(seen))); }, pressed);
  };
  await press(); expect(await sent()).toBe(1);
  await page.locator('[data-home="open"]:visible').first().click(); await page.locator('[data-home-do="park"]').click();
  await expect(page.locator('#hub')).toBeVisible();
  await press(); expect(await sent()).toBe(1);
  await page.getByRole('button', { name: 'Zurück an den Tisch' }).click(); await expect(page.locator('#game')).toBeVisible();
  await press(); await expect.poll(sent).toBe(2);
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible(); await press(); expect(await sent()).toBe(2);
  await page.goForward(); await expect(page.locator('#game')).toBeVisible(); await press(); await expect.poll(sent, 'auch nach dem Vorwärts-Knopf').toBe(3);
});
