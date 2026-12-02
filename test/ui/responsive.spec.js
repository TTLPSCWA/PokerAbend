import { sendRoomAction as emit } from './room-action.js';
// B24 Adaptive Responsive UI – dauerhafte Regression (läuft in jedem Build).
// Prüft Pilotoberflächen in allen Ziel-Viewports inklusive 200 % Zoom und den
// Größenwechsel während einer laufenden Partie. Der lange Gesamtlauf über alle
// Spiele steht in b24-responsive-audit.spec.js (B24_AUDIT=1).
import { test, expect, login, openRoomPeer, selectGame } from './helpers.js';
import { VIEWPORTS, measureLayout, resize } from './responsive-measure.js';

const problems = (m) => ({ overflow: m.overflow, clipped: m.clipped, covered: m.covered, unreachable: m.unreachable, empty: m.empty });
const clean = { overflow: false, clipped: [], covered: [], unreachable: [], empty: [] };

// Zieht die Seite durch alle Viewports und misst nach jedem Wechsel.
async function sweep(page, label, check) {
  for (const vp of VIEWPORTS) {
    await resize(page, { width: vp.width, height: vp.height });
    const m = await page.evaluate(measureLayout);
    expect(problems(m), `${label} @ ${vp.key}`).toEqual(clean);
    if (check) await check(vp);
  }
}

// Die Viewport-Matrix setzt ihre Größen selbst: im Standardlauf einmal (Projekt „desktop“), mit
// b24-browsers.config.js zusätzlich in Firefox und WebKit. Touch prüft der Mobil- bzw. Touch-Lauf.
const desktopOnly = (info) => test.skip(info.project.name === 'mobil' || !!info.project.use.hasTouch, 'Viewports werden explizit gesetzt; einmal je Browser reicht.');
const touch = (info) => !!info.project.use.hasTouch;

test('B24 Hub: Start, Bibliothek und Tische ohne Überbreite, Abschneiden oder Verdecken', async ({ page, app }, info) => {
  desktopOnly(info);
  test.setTimeout(120000);
  await login(page, app);
  for (const hash of ['#start', '#spiele', '#tische']) {
    await page.evaluate((h) => { location.hash = h; }, hash);
    await sweep(page, 'Hub ' + hash);
  }
});

test('B24 Navigation: auf 320 px ausgeblendete Tabs bleiben über das Menü erreichbar', async ({ page, app }, info) => {
  desktopOnly(info);
  await page.setViewportSize({ width: 320, height: 568 });
  await login(page, app);
  const visibleTabs = await page.locator('#hub-tabbar .tab-item').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.getAttribute('href')));
  expect(visibleTabs).not.toContain('#einstellungen');
  // Schriftzug (mit Versionsnummer) und Sprachauswahl überlappen nicht.
  const brand = await page.locator('.hub-top .wordmark').boundingBox();
  const language = await page.locator('#hub-language select').boundingBox();
  expect(brand.x + brand.width).toBeLessThanOrEqual(language.x);
  // Jede Beschriftung bleibt ein ganzes Wort (kein Umbruch mitten im Wort).
  const broken = await page.locator('#hub-tabbar .tab-item span').evaluateAll((els) => els.filter((e) => e.getClientRects().length && e.getClientRects().length > 1 && !e.textContent.includes(' ')).map((e) => e.textContent));
  expect(broken).toEqual([]);
  await page.locator('#hub-more').click();
  await expect(page.locator('#hub-menu')).toBeVisible();
  await page.locator('#hub-menu-nav a[href="#einstellungen"]').click();
  await expect(page).toHaveURL(/#einstellungen$/);
  // Der aktive Bereich bleibt in der Leiste sichtbar.
  await expect(page.locator('#hub-tabbar .tab-item[href="#einstellungen"]')).toBeVisible();
});

test('B24 Dialoge: geöffnete Dialoge bleiben nach Größenwechsel vollständig erreichbar', async ({ page, app }, info) => {
  desktopOnly(info);
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await login(page, app);
  await page.locator('#profile-avatar, #profile-chip').filter({ visible: true }).first().click();
  const dlg = page.locator('#profile-dlg');
  await expect(dlg).toBeVisible();
  for (const vp of VIEWPORTS) {
    await resize(page, { width: vp.width, height: vp.height });
    const box = await dlg.boundingBox();
    expect(box.x, vp.key).toBeGreaterThanOrEqual(0);
    expect(box.y, vp.key).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, vp.key).toBeLessThanOrEqual(vp.width + 1);
    expect(box.y + box.height, vp.key).toBeLessThanOrEqual(vp.height + 1);
    // Die Hauptaktion lässt sich in jeder Größe erreichen und bedienen.
    const save = dlg.locator('button[type=submit]');
    await save.scrollIntoViewIfNeeded();
    await expect(save).toBeInViewport();
  }
  await dlg.locator('#p-cancel').click();
  await expect(dlg).toBeHidden();
  // Host-Menü: Seitenpanel am Desktop, Leiste von unten am Handy – beides nach Wechsel bedienbar.
  await page.setViewportSize({ width: 1280, height: 720 });
  await selectGame(page, 'maumau');
  const host = page.locator('#host-dlg');
  await expect(host).toBeVisible();
  for (const size of [{ width: 390, height: 844 }, { width: 640, height: 360 }, { width: 3440, height: 1440 }]) {
    await resize(page, size);
    const submit = page.locator('#host-form button[type=submit]');
    await submit.scrollIntoViewIfNeeded();
    await expect(submit).toBeInViewport();
  }
});

// Pilotspiele: Poker, ein Kartenspiel (4 Spieler), ein Brettspiel (2), ein Würfelspiel (3), ein Partyspiel.
const PILOTS = [
  { id: 'poker', players: 3, shape: { sel: '.table' } },
  { id: 'maumau', players: 4 },
  { id: 'viergewinnt', players: 2, shape: { sel: '.vg-disc', ratio: 1 } },
  { id: 'kniffel', players: 3 },
  { id: 'schaetzmeister', players: 2 },
  // B07/B24-QA: UNO (Kartenbedienung) und Schach als weitere Karten- und Brettspiele
  { id: 'farbenchaos', players: 3 },
  { id: 'schach', players: 2 },
];
for (const pilot of PILOTS) {
  test(`B24 Pilot ${pilot.id}: laufende Partie (${pilot.players} Spieler) übersteht jeden Größenwechsel`, async ({ page, app }, info) => {
    desktopOnly(info);
    test.setTimeout(120000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await login(page, app);
    await selectGame(page, pilot.id);
    await page.locator('#host-form button[type=submit]').click();
    await expect.poll(() => page.evaluate(() => lastState?.game)).toBe(pilot.id);
    await emit(page, 'sit', pilot.id === 'poker' ? { seat: 0 } : {});
    for (let i = 1; i < pilot.players; i++) expect((await emit(page, 'addBot'))?.ok).toBe(true);
    expect((await emit(page, 'start'))?.ok).toBe(true);
    await expect.poll(() => page.evaluate(() => lastState?.phase)).not.toBe('lobby');
    const before = await page.evaluate(() => { window.__b24Mark = 1; return { code: lastState.code, you: lastState.you.id, players: (lastState.players || lastState.seats || []).filter(Boolean).length }; });
    let ratio = null;
    await sweep(page, pilot.id, async (vp) => {
      if (!pilot.shape) return;
      // Spielflächen behalten ihr Seitenverhältnis (Brett bleibt Brett, Tisch bleibt Tisch).
      const r = await page.locator(pilot.shape.sel).first().evaluate((e) => { const b = e.getBoundingClientRect(); return b.width / b.height; });
      if (pilot.shape.ratio) { expect(Math.abs(r - pilot.shape.ratio), `${pilot.id} Form @ ${vp.key}`).toBeLessThan(0.05); return; }
      if (vp.width < 641 || vp.height > vp.width) return; // Hochformat: hoher Tisch mit bewusst eigenem Verhältnis
      if (ratio === null) ratio = r;
      expect(Math.abs(r - ratio) / ratio, `${pilot.id} Seitenverhältnis @ ${vp.key}`).toBeLessThan(0.03);
    });
    // Kein Neuladen, gleicher Raum, gleiche Identität, alle Mitspieler noch da.
    const after = await page.evaluate(() => ({ mark: window.__b24Mark, code: lastState.code, you: lastState.you.id, players: (lastState.players || lastState.seats || []).filter(Boolean).length }));
    expect(after).toEqual({ mark: 1, ...before });
  });
}

test('B24 Poker: aktiver Zughinweis lässt Bedienelemente in schmalen Viewports frei', async ({ page, app, browser }, info) => {
  desktopOnly(info);
  await login(page, app);
  await selectGame(page, 'poker');
  await page.locator('#host-form button[type=submit]').click();
  await expect.poll(() => page.evaluate(() => lastState?.game)).toBe('poker');
  expect((await emit(page, 'sit', { seat: 0 })).ok).toBe(true);
  const code = await page.evaluate(() => lastState.code);
  const peer = await openRoomPeer(browser, app, { code, name: 'Charlie' });
  try {
    expect((await emit(peer.page, 'sit', { seat: 1 })).ok).toBe(true);
    expect((await emit(page, 'settings', { nudgeLines: ['Du bist dran'] })).ok).toBe(true);
    expect((await emit(page, 'start')).ok).toBe(true);
    const action = () => page.evaluate(() => lastState.hand?.toAct ?? -1);
    await expect.poll(action).toBeGreaterThanOrEqual(0);
    const [target, sender] = (await action()) === 0 ? [page, peer.page] : [peer.page, page];
    const targetId = await target.evaluate(() => lastState.you.id);
    const viewport = { width: 640, height: 360 };
    await resize(target, viewport);
    expect((await emit(sender, 'nudge', { id: targetId })).ok).toBe(true);
    const notice = target.locator('#nudge');
    await expect(notice).toBeVisible();
    await expect(notice.locator('b')).toHaveText('Du bist dran');

    const activeOverlap = () => target.evaluate(() => {
      const notice = document.querySelector('#nudge').getBoundingClientRect();
      return [...document.querySelectorAll('.help-btn, .hands-btn, #raise-range')]
        .filter((control) => control.getClientRects().length)
        .filter((control) => {
          const box = control.getBoundingClientRect();
          return notice.left < box.right && notice.right > box.left && notice.top < box.bottom && notice.bottom > box.top;
        }).map((control) => control.id || control.className);
    });
    const check = async (label) => {
      await expect(notice).toBeVisible();
      expect(await activeOverlap(), label).toEqual([]);
      const bounds = await notice.boundingBox();
      const { width, height } = target.viewportSize();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.y).toBeGreaterThanOrEqual(0);
      expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
      expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 1);
    };
    await check('640×360 mit echtem Serverereignis');
    await expect(target.locator('#raise-range')).toBeVisible();

    // Die vorhandenen Socket.IO-Empfänger verwenden, um die Textlänge und eine
    // Wiederholung gezielt zu prüfen. Der Server drosselt echte Hinweise.
    await target.evaluate(() => {
      I18n.select('en');
      for (const receive of socket.listeners('nudge')) {
        receive({ from: 'Charlie', text: 'It is your turn. The other players are waiting for your next action.' });
      }
    });
    await expect(notice).toHaveCount(1);
    await expect(notice.locator('b')).toHaveText(/other players are waiting/);
    await resize(target, { width: 390, height: 844 });
    await check('390×844, langer englischer Hinweis');
    await resize(target, { width: 960, height: 540 });
    await check('960×540 nach Größenwechsel');
    await expect(notice).toBeHidden();
  } finally { await peer.context.close(); }
});

test('B24 Lange Namen und Englisch: Kartenspiel bleibt auf schmalen Geräten ohne Überbreite', async ({ page, app }, info) => {
  desktopOnly(info);
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await login(page, app, 'WWWWWWWWWWWWWWWW');
  await page.evaluate(() => I18n.select('en'));
  await page.evaluate(() => { location.hash = '#spiele'; });
  await page.locator('[data-host="maumau"]').first().click();
  await page.locator('#host-form button[type=submit]').click();
  await expect.poll(() => page.evaluate(() => lastState?.game)).toBe('maumau');
  await emit(page, 'sit');
  for (let i = 0; i < 4; i++) await emit(page, 'addBot');
  await emit(page, 'start');
  for (const vp of VIEWPORTS.filter((v) => v.width <= 1024)) {
    await resize(page, { width: vp.width, height: vp.height });
    const m = await page.evaluate(measureLayout);
    expect(problems(m), `Englisch/lange Namen @ ${vp.key}`).toEqual(clean);
  }
});

test('B24 Solo 2048: Spielfeld bleibt quadratisch und der Spielstand bleibt erhalten', async ({ page, app }, info) => {
  desktopOnly(info);
  test.setTimeout(90000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await login(page, app);
  await page.evaluate(() => { location.hash = '#solo/2048'; });
  await page.locator('[data-setup] button[type=submit]').click();
  await expect(page.locator('.number-tile.filled')).toHaveCount(2);
  const saved = () => page.evaluate(() => localStorage.getItem('poker:singleplayer:2048'));
  const before = await saved();
  await sweep(page, '2048', async (vp) => {
    const b = await page.locator('.number-grid').boundingBox();
    expect(Math.abs(b.width - b.height), `2048 quadratisch @ ${vp.key}`).toBeLessThan(2);
  });
  expect(await saved()).toBe(before);
});

test.describe('B24 Idle', () => {
  test.use({ idleHall: true });
  test('Spielhalle: kein Überlauf und der Spielstand überlebt jeden Größenwechsel', async ({ page, app }, info) => {
    desktopOnly(info);
    test.setTimeout(90000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await login(page, app);
    await page.evaluate(() => { location.hash = '#spiele/idle'; });
    await page.locator('li[data-id="spielhalle"] a[href="#idle/spielhalle"]').click();
    await page.getByRole('button', { name: 'Spiel starten', exact: true }).click();
    await expect(page.locator('.hall-shell')).toHaveAttribute('data-phase', 'SH-P1');
    await page.getByRole('button', { name: /Kartenrunde spielen/ }).click();
    // Ohne Autogeber gibt es kein passives Einkommen: die Münzen bleiben während des Durchlaufs gleich.
    const resources = () => page.locator('.hall-resources').first().innerText();
    await expect.poll(resources).toMatch(/30/);
    const before = await resources();
    await page.evaluate(() => { window.__b24Mark = 1; });
    await sweep(page, 'Spielhalle');
    expect(await page.evaluate(() => window.__b24Mark)).toBe(1);
    expect(await resources()).toBe(before);
    await expect(page.locator('.hall-shell')).toHaveAttribute('data-phase', 'SH-P1');
    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(button(page, 'Speichern')).toBeEnabled();
  });
});
const button = (page, label) => page.getByRole('button', { name: label, exact: true });

// Game Studio Tycoon und Factory Empire: Oberfläche, Tabs und Speichern überstehen jeden Größenwechsel.
for (const [id, flag, start, shell] of [['studio', 'idleStudio', 'Studio starten', '.gs-shell'], ['factory', 'idleFactory', 'Fabrik starten', '.fe-shell']]) {
  test.describe(`B24 Idle ${id}`, () => {
    test.use({ [flag]: true });
    test(`${id}: kein Überlauf, Phase und Spielstand bleiben bei jedem Größenwechsel`, async ({ page, app }, info) => {
      desktopOnly(info);
      test.setTimeout(90000);
      await page.setViewportSize({ width: 1280, height: 720 });
      await login(page, app);
      await page.evaluate(() => { location.hash = '#spiele/idle'; });
      await page.locator(`li[data-id="${id}"] a[href="#idle/${id}"]`).click();
      await button(page, start).click();
      await expect(button(page, 'Speichern')).toBeEnabled();
      const phase = await page.locator(shell).getAttribute('data-phase');
      await page.evaluate(() => { window.__b24Mark = 1; });
      await sweep(page, id);
      expect(await page.evaluate(() => window.__b24Mark)).toBe(1);
      await expect(page.locator(shell)).toHaveAttribute('data-phase', phase);
      await page.setViewportSize({ width: 1280, height: 720 });
      await expect(button(page, 'Speichern')).toBeEnabled();
    });
  });
}

test('B24 Tastatur und Touch: Aktionsleiste ist in kleinen Viewports erreichbar und bedienbar', async ({ page, app }, info) => {
  test.setTimeout(90000);
  await login(page, app);
  await selectGame(page, 'viergewinnt');
  await page.locator('#host-form button[type=submit]').click();
  await expect.poll(() => page.evaluate(() => lastState?.game)).toBe('viergewinnt');
  await emit(page, 'sit');
  await emit(page, 'addBot');
  await emit(page, 'start');
  await expect.poll(() => page.evaluate(() => lastState?.phase)).toBe('playing');
  if (touch(info)) await page.setViewportSize({ width: 320, height: 568 });
  // Warten, bis man selbst dran ist, dann eine Spalte per Tippen (Touch) bzw. Tastatur setzen.
  await expect.poll(() => page.evaluate(() => lastState.turnId === lastState.you.id), { timeout: 15000 }).toBe(true);
  const col = page.locator('button.vg-col').nth(3);
  await col.scrollIntoViewIfNeeded();
  await expect(col).toBeInViewport();
  const moves = () => page.evaluate(() => (lastState.g?.board || lastState.board || []).flat().filter(Boolean).length);
  const n = await moves();
  if (touch(info)) await col.tap();
  else { await col.focus(); await page.keyboard.press('Enter'); }
  await expect.poll(moves).toBeGreaterThan(n);
});

for (const [game, viewport, map, sizeProperty] of [
  ['monopoly', '.mo-board-viewport', '.mo-board', '--mo-size'],
  ['spiel-des-lebens', '.life-viewport', '.life-map', 'width'],
]) {
  test(`Board observers: ${game} releases the viewport and keeps the same zoom and round`, async ({ page, app }, info) => {
    await page.addInitScript(selector => {
      const Base = window.ResizeObserver;
      const watched = new Map(), instances = new Set();
      window.ResizeObserver = class extends Base {
        observe(target, options) {
          if (target.matches(selector)) {
            if (!watched.has(this)) watched.set(this, new Set());
            watched.get(this).add(target);
            instances.add(this);
          }
          super.observe(target, options);
        }
        unobserve(target) { watched.get(this)?.delete(target); super.unobserve(target); }
        disconnect() { watched.delete(this); super.disconnect(); }
      };
      window.boardObserverCounts = () => ({
        active: [...watched.values()].reduce((total, targets) => total + targets.size, 0),
        instances: instances.size,
      });
    }, viewport);
    await login(page, app);
    await selectGame(page, game);
    await page.locator('#host-form button[type=submit]').click();
    for (const event of ['sit', 'addBot', 'start']) expect((await emit(page, event)).ok, event).toBe(true);
    const board = page.locator(map);
    await expect(board).toBeVisible();
    const counts = () => page.evaluate(() => window.boardObserverCounts());
    const size = () => board.evaluate((element, prop) => Number.parseFloat(element.style.getPropertyValue(prop)), sizeProperty);
    await expect.poll(async () => (await counts()).active).toBe(1);
    const width = await size();
    await page.locator('#kg [data-g=zoom-in]').click();
    await expect.poll(size).toBeGreaterThan(width);
    const zoomed = await size();
    const before = await page.evaluate(() => ({ code: lastState.code, round: lastState.roundNo, me: lastState.you.id }));
    const readings = { before: await counts() };
    await page.evaluate(() => current.onPrefs());
    await page.evaluate(() => parkRoom());
    await expect(page.locator('#hub')).toBeVisible();
    // A renderer refresh from settings must not subscribe again while the room is parked.
    await page.evaluate(() => current.onPrefs());
    readings.parked = await counts();
    await info.attach('board-observers-parked', { body: JSON.stringify(readings), contentType: 'application/json' });
    expect(readings.parked.active).toBe(0);
    expect(readings.parked.instances).toBe(readings.before.instances);

    await page.evaluate(() => returnToRoom());
    await expect(board).toBeVisible();
    await expect.poll(async () => (await counts()).active).toBe(1);
    expect(await page.evaluate(() => ({ code: lastState.code, round: lastState.roundNo, me: lastState.you.id }))).toEqual(before);
    await expect.poll(size).toBe(zoomed);
    await page.locator('#kg [data-g=zoom-out]').click();
    await expect.poll(size).toBe(width);
    readings.returned = await counts();
    expect(readings.returned.instances).toBe(readings.before.instances);
    await page.evaluate(() => leaveTable());
    await expect(page.locator('#hub')).toBeVisible();
    readings.left = await counts();
    expect(readings.left.active).toBe(0);
    await info.attach('board-observer-lifecycle', { body: JSON.stringify(readings), contentType: 'application/json' });
  });
}
