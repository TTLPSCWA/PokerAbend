import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { expect, login, test } from './helpers.js';

test.use({ idleHall: true, idleStudio: true, idleFactory: true });

const games = [
  { id: 'spielhalle', de: 'Die Spielhalle', en: 'The Game Hall', start: 'Spiel starten', shell: '.hall-shell' },
  { id: 'studio', de: 'Game Studio Tycoon', en: 'Game Studio Tycoon', start: 'Studio starten', shell: '.gs-shell' },
  { id: 'factory', de: 'Factory Empire', en: 'Factory Empire', start: 'Fabrik starten', shell: '.fe-shell' },
];
const button = (page, name) => page.getByRole('button', { name, exact: true });
const write = async (page, id, suffix, name, project) => {
  if (!process.env.IDLE_QA_SCREENSHOTS) return;
  const folder = resolve(process.env.IDLE_QA_SCREENSHOTS);
  await mkdir(folder, { recursive: true });
  await page.screenshot({ path: join(folder, id + '-' + project + '-' + suffix + '.png'), fullPage: true,
    animations: 'disabled', mask: [page.getByText(name, { exact: true })] });
};

async function openGame(page, game) {
  await page.evaluate((id) => { location.hash = '#idle/' + id; }, game.id);
  await expect(page.getByRole('heading', { name: game.de, exact: true })).toBeVisible();
  await button(page, game.start).click();
  await expect(page.locator(game.shell + '[data-phase]')).toBeVisible();
}

test('QA Idle: drei Spiele im selben Hub, Sprachwechsel, Schreibaktionen und Bedienung', async ({ page, app }, info) => {
  const name = 'Idle QA';
  await login(page, app, name);
  const my = await (await page.request.get(app.url + '/me')).json();
  // ADMIN-GAMES-01: /me liefert Spiele innerhalb der Kategorie A–Z (deutsche Sortierung), nicht mehr in Registrierungsreihenfolge
  const az = [...games].sort((x, y) => new Intl.Collator('de', { sensitivity: 'base', numeric: true }).compare(x.de, y.de));
  expect(my.idleGames.map(({ id }) => id)).toEqual(az.map(({ id }) => id));
  for (const game of games) {
    await openGame(page, game);
    if (game.id === 'spielhalle') {
      await button(page, 'Kartenrunde spielen +5').click();
      await expect(page.getByText('Ungespeicherte Aktionen', { exact: true })).toBeVisible();
    }
    if (game.id === 'factory') {
      const tile = page.getByRole('button', { name: /^Kachel 9\/5,/ });
      await tile.click();
      await page.locator('.fe-shell select[name="rotation"]').selectOption('2');
      await button(page, 'Auf dieser Kachel bauen').click();
      await expect(page.getByText('Ungespeicherte Aktionen', { exact: true })).toBeVisible();
      await tile.click();
      await page.getByRole('tab', { name: 'Inspektor' }).click();
      await expect(page.getByText(/^Der Ausgang ist nicht verbunden\./)).toBeVisible();
    }
    const save = button(page, 'Speichern');
    if (info.project.name === 'mobil') await save.tap();
    else { await save.focus(); await save.press('Enter'); }
    await expect(page.getByText('Gespeichert · Rev. 1', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width + 1);
    await write(page, game.id, 'de', name, info.project.name);
  }
  await page.evaluate(() => { I18n.select('en'); });
  for (const game of games) {
    await page.goto(app.url + '/#idle/' + game.id);
    await expect(page.getByRole('heading', { name: game.en, exact: true })).toBeVisible();
    await expect(button(page, 'Save')).toBeVisible();
    await expect(page.getByText(/^Saved · rev\. 1$/i)).toBeVisible();
    if (game.id === 'factory') {
      await page.getByRole('button', { name: /^Tile 9\/5,/ }).click();
      await page.getByRole('tab', { name: 'Inspector' }).click();
      await expect(page.getByText(/^The outlet is disconnected\./)).toBeVisible();
    }
  }
});

test.describe('Stand mit Widerspruch', () => {
  test.use({ expectedErrors: /status of 503/ }); // so meldet der Browser die abgelehnte Anfrage
  const damage = { spielhalle: (data) => { data.guests = '1'; }, studio: (data) => { data.budget += '1'; }, factory: (data) => { data.nextId = 1; } };

  test('RF-10: Ein gespeicherter Stand mit Widerspruch bleibt zu und unverändert, die Seite erklärt es und bietet kein neues Spiel an', async ({ page, app }, info) => {
    await login(page, app, 'Idle Prüfung');
    const notice = (text) => page.getByRole('status').filter({ hasText: text });
    for (const game of games) {
      await openGame(page, game);
      await button(page, 'Speichern').click();
      await expect(page.getByText('Gespeichert · Rev. 1', { exact: true })).toBeVisible();
      const folder = join(app.dataDir, 'idle', game.id), file = join(folder, (await readdir(folder)).find((name) => name.endsWith('.json')));
      const sound = await readFile(file, 'utf8'), record = JSON.parse(sound);
      damage[game.id](record.snapshot.data);
      const broken = JSON.stringify(record);
      await writeFile(file, broken);
      await page.evaluate(() => sessionStorage.clear()); // wie in einem neuen Tab: ohne die laufende Schreibsitzung
      await page.reload();
      await expect(notice('Er liegt unverändert auf dem Server')).toBeVisible();
      for (const name of [game.start, 'Bestätigten Stand öffnen', 'Speichern']) await expect(button(page, name)).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width + 1);
      await write(page, game.id, 'widerspruch', 'Idle Prüfung', info.project.name);
      await button(page, 'Ansicht neu laden').click();
      await expect(notice('Er liegt unverändert auf dem Server')).toBeVisible();
      expect(await readFile(file, 'utf8')).toBe(broken);
      if (game.id === 'factory') {
        await page.evaluate(() => { I18n.select('en'); });
        await page.reload();
        await expect(notice('It is still on the server, unchanged.')).toBeVisible();
        await expect(button(page, 'Start factory')).toHaveCount(0);
        await page.evaluate(() => { I18n.select('de'); });
        await page.reload();
        await expect(button(page, 'Ansicht neu laden')).toBeVisible();
      }
      // Der Betreiber hat die Datei zurückgeholt: Es geht ohne Neuladen der Seite weiter
      await writeFile(file, sound);
      await button(page, 'Ansicht neu laden').click();
      await expect(button(page, 'Bestätigten Stand öffnen')).toBeVisible();
      await expect(notice('Er liegt unverändert')).toHaveCount(0);
    }
  });
});

async function openLaterStudio(page, app) {
  const token = await page.evaluate(() => sessionStorage.getItem('poker:studio:lease'));
  const url = app.url + '/api/idle/studio';
  const headers = { 'x-requested-with': 'spieleabend', 'x-idle-token': token };
  let at = 1_790_000_000_000, sequence = 0;
  const state = async () => {
    const response = await page.request.get(url, { headers });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  const action = async (value) => {
    const { revision, sessionVersion } = await state();
    const result = await page.request.post(url + '/actions', { headers,
      data: { id: 'qa-scroll-' + ++sequence, token, revision, sessionVersion, action: value } });
    expect(result.ok(), await result.text()).toBe(true);
  };
  for (const [genre, topic] of [['puzzle', 'animals'], ['adventure', 'fantasy']]) {
    await action({ type: 'start', name: 'Testprojekt ' + genre, genre, topic, size: 'mini', depth: 'rush',
      audience: 'casual', platform: 'pc', team: 1 });
    at += 80_000;
    await app.setIdleTime(at);
    await action({ type: 'release', id: (await state()).view.data.projects[0].id });
  }
  await app.setIdleTime(at + 4 * 3_600_000);
  await page.reload();
  await expect(page.locator('.gs-shell')).toHaveAttribute('data-phase', 'GS-P2');
}

for (const entry of [games[1], games[2]]) {
  test('QA Idle: ' + entry.id + ' hält den aktiven Tab sichtbar beim Aktualisieren', async ({ page, app }, info) => {
    test.skip(info.project.name !== 'mobil', 'Horizontal scroll only in the narrow breakpoint.');
    await page.setViewportSize({ width: 300, height: 740 });
    const name = 'Idle QA';
    await login(page, app, name);
    await page.clock.install();
    await openGame(page, entry);
    if (entry.id === 'studio') await openLaterStudio(page, app);
    const tabs = page.getByRole('tablist');
    const last = tabs.getByRole('tab').last();
    await last.tap();
    await expect(last).toBeFocused();
    await expect(last).toHaveAttribute('aria-selected', 'true');
    const left = await tabs.evaluate((node) => node.scrollLeft);
    expect(left).toBeGreaterThan(0);
    const read = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/idle/' + entry.id);
    await page.clock.runFor(11_000);
    expect((await read).ok()).toBe(true);
    await expect(last).toHaveAttribute('aria-selected', 'true');
    await expect(last).toBeFocused();
    await expect.poll(() => tabs.evaluate((node) => node.scrollLeft)).toBeGreaterThanOrEqual(left - 1);
    await write(page, entry.id, 'scroll', name, info.project.name);
    await last.press('Home');
    await expect(tabs.getByRole('tab').first()).toBeFocused();
  });
}

const accessibilityCases = [
  { ...games[0], file: '[data-hall-import]', importTitle: 'Ungespeicherte Aktionen verwerfen' },
  { ...games[1], file: '[data-gs-import]', importTitle: 'Bestätigte Revision laden' },
  { ...games[2], file: '[data-fe-import]', importTitle: 'Bestätigte Revision laden' },
];

async function makeUnsavedChanges(page, id) {
  if (id === 'spielhalle') {
    const round = page.getByRole('button', { name: /^Kartenrunde spielen/ });
    await round.focus();
    await round.press('Space');
  } else if (id === 'studio') {
    const project = button(page, 'Projekt starten');
    await project.focus();
    await project.press('Enter');
  } else {
    const tabs = page.getByRole('tablist');
    const start = tabs.getByRole('tab').first();
    await start.focus();
    await start.press('ArrowRight');
    const inspector = tabs.getByRole('tab', { name: 'Inspektor' });
    await expect(inspector).toBeFocused();
    await inspector.press('ArrowRight');
    await expect(tabs.getByRole('tab', { name: 'Material' })).toBeFocused();
    const mine = button(page, 'Manuell abbauen · Eisenerz');
    await mine.focus();
    await mine.press('Space');
  }
  await expect(page.getByText('Ungespeicherte Aktionen', { exact: true })).toBeVisible();
}

for (const game of accessibilityCases) {
  test('Idle Bedienung: ' + game.id + ' hält den Tastaturfokus bei Start, Datei und modaler Bestätigung', async ({ page, app }) => {
    await login(page, app, 'Idle Tastatur');
    await page.goto(app.url + '/#idle/' + game.id);
    const start = button(page, game.start);
    await start.focus();
    await start.press('Enter');
    const shell = page.locator(game.shell + '[data-phase]');
    await expect(shell).toBeVisible();
    const save = button(page, 'Speichern');
    await expect(save).toBeFocused();
    expect(await save.evaluate((node) => getComputedStyle(node).outlineStyle)).toBe('solid');

    const exportButton = button(page, 'Speichern & exportieren');
    await exportButton.focus();
    const download = page.waitForEvent('download');
    await exportButton.press('Space');
    const path = await (await download).path();
    const saved = page.getByText('Gespeichert · Rev. 1', { exact: true });
    await expect(saved).toBeVisible();

    const file = page.locator(game.file);
    await file.focus();
    await file.setInputFiles({ name: 'too-large.spieleabend', mimeType: 'text/plain', buffer: Buffer.alloc(350_001) });
    const notice = shell.getByRole('status');
    await expect(notice).not.toBeEmpty();
    await expect(saved).toBeVisible();
    await expect(file).toBeFocused();

    await makeUnsavedChanges(page, game.id);
    await file.focus();
    await file.setInputFiles(path);
    const modal = page.getByRole('dialog');
    const cancel = modal.getByRole('button', { name: 'Abbrechen', exact: true });
    const confirm = modal.getByRole('button', { name: 'Bestätigen', exact: true });
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAccessibleName(game.importTitle);
    await expect(modal).toHaveAccessibleDescription(/bestätigt|geprüft/i);
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(confirm).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(cancel).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
    await expect(file).toBeFocused();
    await expect(file).toHaveValue('');
    await expect(page.getByText('Ungespeicherte Aktionen', { exact: true })).toBeVisible();
  });
}

async function holdView(page, endpoint) {
  await page.evaluate((url) => {
    const fetchView = window.fetch;
    let received, release;
    const held = new Promise((resolve) => { release = resolve; });
    window.viewProbe = { received: new Promise((resolve) => { received = resolve; }), release };
    window.fetch = async (input, init) => {
      if (new URL(input, location.href).href !== url || (init?.method ?? 'GET') !== 'GET') {
        return fetchView.call(window, input, init);
      }
      window.fetch = fetchView;
      const response = await fetchView.call(window, input, init);
      received(await response.clone().json());
      await held;
      return response;
    };
  }, endpoint);
}

async function releaseView(page) {
  await page.evaluate(async () => {
    window.viewProbe.release();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}
async function settleView(page, delivered) {
  const response = await delivered;
  expect(response.ok()).toBe(true);
  await response.finished();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

// Abstand der Hintergrundabfrage (pollSession in public/idle/client.js)
const every = (id) => id === 'factory' ? 10_000 : 5000;
const unsavedNotice = (page) => page.getByText('Ungespeicherte Aktionen', { exact: true });
const confirmed = (page, revision) => page.getByText('Gespeichert · Rev. ' + revision, { exact: true });

for (const entry of games) {
  test(entry.id + ': Speichern bleibt bei einer laufenden Hintergrundabfrage bedienbar', async ({ page, app }, info) => {
    await login(page, app, 'Idle Resize QA');
    await page.clock.install();
    await openGame(page, entry);
    const save = button(page, 'Speichern');
    await save.focus();
    const endpoint = app.url + '/api/idle/' + entry.id;

    const refreshed = page.waitForResponse((response) => response.url() === endpoint);
    const previousSave = await save.elementHandle();
    await page.clock.runFor(every(entry.id) + 100);
    await settleView(page, refreshed);
    await expect.poll(() => previousSave.evaluate((node) => node.isConnected)).toBe(false);
    await expect(save).toBeFocused();

    // Hold a real server response at revision 0 until the first save is confirmed.
    await holdView(page, endpoint);
    await page.clock.runFor(every(entry.id));
    expect((await page.evaluate(() => window.viewProbe.received)).revision).toBe(0);
    if (info.project.name === 'mobil') await save.tap();
    else await save.click();
    await expect(confirmed(page, 1)).toBeVisible();
    await releaseView(page);
    // The next write must use revision 1, even after the old response arrived.
    await save.focus();
    await page.keyboard.press('Enter');
    await expect(confirmed(page, 2)).toBeVisible();
  });

  test(entry.id + ': Hintergrunddaten ersetzen keinen gedrückten Speicherbutton', async ({ page, app }) => {
    await login(page, app, 'Idle Pointer QA');
    await page.clock.install();
    await openGame(page, entry);
    const save = button(page, 'Speichern');
    await save.scrollIntoViewIfNeeded();
    const before = await save.elementHandle();
    const rect = await save.boundingBox();
    await holdView(page, app.url + '/api/idle/' + entry.id);
    await page.clock.runFor(every(entry.id) + 100);
    expect((await page.evaluate(() => window.viewProbe.received)).revision).toBe(0);
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await page.mouse.down();
    try {
      await releaseView(page);
      expect(await before.evaluate((node) => node.isConnected)).toBe(true);
    } finally { await page.mouse.up(); }
    await expect(confirmed(page, 1)).toBeVisible();
  });

  test(entry.id + ': offene Rückfrage hält die Ansicht an, nicht die Schreibsitzung', async ({ page, app }) => {
    await login(page, app, 'Idle Rückfrage QA');
    await page.clock.install();
    await openGame(page, entry);
    const download = page.waitForEvent('download');
    await button(page, 'Speichern & exportieren').click();
    const path = await (await download).path();
    await makeUnsavedChanges(page, entry.id);
    await page.locator(accessibilityCases.find(({ id }) => id === entry.id).file).setInputFiles(path);
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();

    const calls = [], answers = [], prefix = app.url + '/api/idle/' + entry.id;
    page.on('request', (request) => { if (request.url().startsWith(prefix)) calls.push(request.url().slice(prefix.length) || 'view'); });
    page.on('response', (response) => { if (response.url() === prefix + '/session/heartbeat') answers.push(response.ok()); });
    // Sechs Lebenszeichen, länger als die fünf Minuten, die der Server ohne sie wartet. Die Uhr geht in Schritten von zehn Sekunden: Eine Minute am
    // Stück liefe vorbei, während die Seite noch auf die letzte Antwort wartet, und das nächste Lebenszeichen bliebe aus.
    let seconds = 0;
    for (let beat = 1; beat <= 6; beat++) {
      await expect.poll(async () => { await page.clock.runFor(10_000); seconds += 10; return answers.length; }, { intervals: [50] }).toBe(beat);
    }
    expect(answers).toEqual(Array(6).fill(true));
    expect(calls).toEqual(Array(6).fill('/session/heartbeat'));
    expect(seconds, 'einmal je Minute').toBeGreaterThanOrEqual(330);
    expect(seconds, 'einmal je Minute').toBeLessThanOrEqual(480);
    await modal.getByRole('button', { name: 'Abbrechen', exact: true }).click();
    await expect(unsavedNotice(page)).toBeVisible();
    await button(page, 'Speichern').click();
    await expect(confirmed(page, 2)).toBeVisible();
  });

  test(entry.id + ': Netzausfall beim Speichern, danach dieselbe Anfrage noch einmal', async ({ browser, app }) => {
    // Eigene Seite: Der Browser meldet den herbeigeführten Ausfall in der Konsole, die Seite aus der Vorrichtung ließe das nicht zu
    const context = await browser.newContext(), page = await context.newPage(), problems = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (entry) => { if (entry.type() === 'error') problems.push(entry.text()); });
    await login(page, app, 'Idle Netz QA');
    await openGame(page, entry);
    await makeUnsavedChanges(page, entry.id);
    const bodies = [];
    await page.route('**/api/idle/' + entry.id + '/save', async (route) => {
      bodies.push(route.request().postDataJSON());
      if (bodies.length === 1) await route.abort('connectionfailed'); else await route.continue();
    });
    await button(page, 'Speichern').click();
    const retry = button(page, { spielhalle: 'Dieselbe Anfrage erneut senden', studio: 'Erneut senden', factory: 'Aktion wiederholen' }[entry.id]);
    await expect(retry).toBeVisible();
    await expect(unsavedNotice(page)).toBeVisible();
    await retry.click();
    await expect(confirmed(page, 1)).toBeVisible();
    await expect(retry).toHaveCount(0);
    expect(bodies).toHaveLength(2);
    expect(bodies[1]).toEqual(bodies[0]); // gleiche Kennung: Der Server führt sie höchstens einmal aus
    expect(problems).toHaveLength(1); // nur der Ausfall selbst
    await context.close();
  });

  test(entry.id + ': gesperrter Browserspeicher, Spiel startet und speichert trotzdem', async ({ page, app }) => {
    await login(page, app, 'Idle Speicher QA');
    await page.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { configurable: true, get() { throw new DOMException('blocked', 'SecurityError'); } }));
    await page.reload();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openGame(page, entry);
    await makeUnsavedChanges(page, entry.id);
    await button(page, 'Speichern').click();
    await expect(confirmed(page, 1)).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('Idle Bedienung: fünf Bildschirmgrößen und reduzierte Bewegung', async ({ page, app }) => {
  test.setTimeout(60_000);
  await login(page, app, 'Idle Viewports');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const game of accessibilityCases) {
    await openGame(page, game);
    const shell = page.locator(game.shell + '[data-phase]');
    for (const width of [320, 375, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: width <= 390 ? 740 : 900 });
      await expect(shell).toBeVisible();
      await expect(button(page, 'Speichern')).toBeVisible();
      // Read and scroll the current element in the same frame. A refresh can
      // replace the button between separate Playwright scroll and bounds calls.
      const rect = await shell.evaluate((node) => {
        const save = node.querySelector('[data-hall-local="save"], [data-gs-local="save"], [data-fe-local="save"]');
        save.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        const { left, right, height } = save.getBoundingClientRect();
        return { left, right, height, documentWidth: document.documentElement.scrollWidth };
      });
      expect(rect.left, game.id + ' save left at ' + width).toBeGreaterThanOrEqual(-1);
      expect(rect.right, game.id + ' save right at ' + width).toBeLessThanOrEqual(width + 1);
      expect(rect.height, game.id + ' save hit target at ' + width).toBeGreaterThanOrEqual(44);
      expect(rect.documentWidth, game.id + ' document width at ' + width).toBeLessThanOrEqual(width + 1);
    }
    if (game.id !== 'spielhalle') {
      await page.setViewportSize({ width: 320, height: 740 });
      const tabs = shell.getByRole('tablist').getByRole('tab');
      await tabs.first().focus();
      await tabs.first().press('End');
      await expect(tabs.last()).toBeFocused();
      await expect(tabs.last()).toHaveAttribute('aria-selected', 'true');
      await expect(tabs.last()).toBeVisible();
    }
    expect(await shell.evaluate((node) => ({
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      moving: node.getAnimations({ subtree: true }).filter((animation) => animation.playState === 'running').length,
    }))).toEqual({ reduced: true, moving: 0 });
  }
});
