// RF-19: Die Startseite auf Englisch, mit echten Einträgen: Ticket, Planung, Rückblick, Abzeichen, Abendprogramm. Kein deutsches Wort außer Namen
// und eigenen Texten. Dazu Fenster am Tisch, die beim Sprachwechsel offen sind. Die Tische selbst prüfen language.spec.js und language-audit.spec.js.
import { readFileSync } from 'node:fs';
import { test, expect, openRoomPeer } from './helpers.js';
import { settled } from './exp-helpers.js';
import { germanTexts, wrongNumbers } from './page-language.js';
import { expectRoomAction } from './room-action.js';
import { hostRoom, winFourInARow } from './table.js';

const own = ['Wolfgang', 'Benedikt', 'Freitagsrunde', 'Mein Vorschlag', 'Eine Beschreibung mit genug Text.'];
const go = async (page, hash) => { await page.evaluate((hash) => { location.hash = hash; }, hash); await expect(page.locator('#hub-main > *').first()).toBeVisible(); };

test('Startseite, Archiv, Tickets, Planung, Abzeichen, Einstellungen und Programme auf Englisch', async ({ page, app, browser }) => {
  test.setTimeout(150_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // Ein gespielter Abend mit Programm: Das ergibt Rückblick, Bestenliste und Abzeichen
  const code = await hostRoom(page, app, 'viergewinnt', { name: 'Wolfgang' });
  const { page: guest, context } = await openRoomPeer(browser, app, { code, name: 'Benedikt', contextOptions: { viewport: page.viewportSize() } });
  await expect.poll(() => page.evaluate(() => lastState.players.filter((p) => p.seated).length)).toBe(2);
  await page.locator('[data-kit-panel=host]').click(); await page.getByRole('button', { name: 'Abendprogramm planen', exact: true }).click();
  await page.getByLabel('Programmname', { exact: true }).fill('Freitagsrunde');
  await page.getByRole('button', { name: 'Programm übernehmen', exact: true }).click();
  await page.locator('.program-controls [data-program=start]').click();
  await expect.poll(() => page.evaluate(() => lastState.phase)).toBe('playing');
  await winFourInARow([page, guest]); await expect(page.locator('.kg-over')).toBeVisible();
  const evening = await page.evaluate(() => lastState.partyProgram.id);
  await page.evaluate(() => parkRoom()); await context.close();
  // Ein Ticket mit Kommentar und eine Planung mit Stimme
  await go(page, '#tickets'); await page.getByRole('button', { name: 'Ticket erstellen', exact: true }).click();
  const editor = page.locator('#ticket-editor');
  await editor.getByLabel('Titel', { exact: true }).fill('Mein Vorschlag'); await editor.getByLabel('Beschreibung', { exact: true }).fill('Eine Beschreibung mit genug Text.');
  await editor.getByRole('button', { name: 'Ticket erstellen', exact: true }).click(); await expect(page.locator('.ticket-detail h1')).toContainText('Mein Vorschlag');
  const ticket = await page.evaluate(() => location.hash);
  await go(page, '#planung'); await page.getByRole('button', { name: 'Spieleabend planen', exact: true }).click();
  await page.getByLabel('Name des Abends', { exact: true }).fill('Freitagsrunde');
  await page.getByLabel('Terminvorschlag 1', { exact: true }).fill(new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 16));
  await page.locator('#plan-editor .plan-game-picker summary').first().click(); await page.locator('#plan-create input[value=maumau]').check();
  await page.getByRole('button', { name: 'Planung erstellen', exact: true }).click(); await expect(page.locator('#plan-body h1')).toHaveText('Freitagsrunde');
  const plan = await page.evaluate(() => location.hash);

  await page.evaluate(() => I18n.select('en')); await page.reload(); await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  const found = [], look = async (where, scope = '#hub, dialog[open]') => {
    await settled(page);
    for (const list of [await germanTexts(page, scope, own), await wrongNumbers(page, scope)]) found.push(...list.map((text) => `${where}: ${text}`));
  };
  for (const hash of [plan, ticket, '#start', '#spiele', '#spiele/einzelspieler', '#favoriten', '#tische', '#bestenliste', '#erfolge', '#tickets', '#planung', '#rueckblick', `#rueckblick/${evening}`, '#roadmap',
    ...['anzeige', 'bedienung', 'hub', 'ton', 'datenschutz', 'daten'].map((part) => `#einstellungen/${part}`)]) {
    await go(page, hash); await expect(page.locator('#hub-main [role=status]:visible', { hasText: /loading/i })).toHaveCount(0);
    await page.locator('#hub-main details:not([open]) > summary').evaluateAll((all) => all.forEach((summary) => summary.click()));
    await look(hash);
  }
  await go(page, '#spiele'); await page.locator('#games-body [data-host=monopoly]').first().click(); await expect(page.locator('#host-dlg')).toBeVisible(); await look('Tisch eröffnen', '#host-dlg'); await page.keyboard.press('Escape');
  await page.locator('#profile-chip, #profile-avatar').locator('visible=true').first().click(); await expect(page.locator('#profile-dlg')).toBeVisible(); await look('Profil', '#profile-dlg'); await page.keyboard.press('Escape');
  expect([...new Set(found)]).toEqual([]);
  // Auch die Dateien zum Speichern sind englisch
  const saved = async (hash, name) => {
    await go(page, hash); const waiting = page.waitForEvent('download'); await page.getByRole('link', { name, exact: true }).click();
    return readFileSync(await (await waiting).path(), 'utf8');
  };
  const review = await saved(`#rueckblick/${evening}`, 'Save as text'), single = await saved(ticket, 'Ticket as Markdown'), board = await saved('#tickets', 'Export Markdown');
  expect(review).toMatch(/^# Freitagsrunde\n\nFinished · \d\/\d stations\n\n## Overall standings\n[^]*Connect Four/);
  for (const text of [single, board]) expect(text).toMatch(/Mein Vorschlag\n\n- Type: Idea\n- Status: New\n[^]*### Comments\n\nNo comments\./);
});

test('Offene Fenster am Tisch folgen dem Sprachwechsel, auch wenn er aus einem anderen Tab kommt', async ({ page, app }) => {
  await hostRoom(page, app, 'stapelrennen', { name: 'Wolfgang', bots: 1, start: true });
  const other = await page.context().newPage(); await other.goto(app.url);
  const choose = (language) => other.evaluate((language) => I18n.select(language), language);
  for (const [open, dialog, german, english] of [['help', '#help-dlg', 'Hausregeln an diesem Tisch', 'House rules at this table'], ['look', '#look-dlg', 'Letzte Züge', 'Recent moves']]) {
    await page.evaluate((open) => { const button = document.querySelector(`#game-root [data-kit=${open}], #game-root [data-g=${open}]`); button.click(); }, open);
    await expect(page.locator(dialog)).toContainText(german);
    await choose('en'); await expect(page.locator(dialog)).toContainText(english);
    expect(await germanTexts(page, dialog, own)).toEqual([]);
    await expect(page.locator(dialog + ' [data-help-close], ' + dialog + ' [data-look-close]')).toBeFocused();
    await choose('de'); await expect(page.locator(dialog)).toContainText(german);
    await page.keyboard.press('Escape'); await expect(page.locator(dialog)).toBeHidden();
  }
  await other.close();
});

test('Offene Rückfragen wechseln die Sprache mit, Getipptes und die Antwort bleiben', async ({ page, app }) => {
  await hostRoom(page, app, 'stapelrennen', { name: 'Wolfgang' });
  const dialog = page.locator('#dlg'), field = dialog.locator('input'), choose = (language) => page.evaluate((language) => I18n.select(language), language);
  await page.locator('[data-kit-panel="host"]').click(); await page.locator('[data-end="close"]').click();
  await expect(dialog).toContainText('Der Tisch wird gelöscht', { ignoreCase: true });
  await choose('en'); await expect(dialog).toContainText('Close table?');
  expect(await germanTexts(page, '#dlg', own)).toEqual([]);
  await choose('de'); await expect(dialog).toContainText('Tisch schließen?');
  await page.keyboard.press('Escape'); await expect(dialog).toBeHidden();
  // Mit Eingabefeld
  await page.evaluate(() => { window.testAnswer = ask(() => ({ title: I18n.content('Chips korrigieren', 'Adjust chips'), ok: I18n.t('Speichern'), input: { value: '5', label: I18n.content('Neuer Chipstand', 'New chip count') } })); });
  await field.fill('750'); await choose('en');
  await expect(dialog).toContainText('Adjust chips'); await expect(field).toHaveAttribute('aria-label', 'New chip count'); await expect(field).toHaveValue('750');
  await page.locator('#dlg-ok').click();
  expect(await page.evaluate(() => window.testAnswer)).toBe('750');
});

test('Sprachwechsel am Zeichenbrett: Werkzeuge auf Englisch, die begonnene Zeichnung bleibt', async ({ page, app, browser }) => {
  const code = await hostRoom(page, app, 'kritzelpost', { name: 'Wolfgang' }), contexts = [];
  try {
    for (const name of ['Benedikt', 'Carla']) contexts.push((await openRoomPeer(browser, app, { code, name, contextOptions: { viewport: page.viewportSize() } })).context);
    await expectRoomAction(page, 'start');
    await page.locator('#pk-in').fill('Apfel'); await page.locator('.pk-send').click();
    for (const context of contexts) { const [guest] = context.pages(); await guest.locator('#pk-in').fill('Boot'); await guest.locator('.pk-send').click(); }
    const canvas = page.locator('.draw-editor canvas'); await expect(canvas).toBeVisible();
    await canvas.scrollIntoViewIfNeeded(); const box = await canvas.boundingBox();
    await page.mouse.move(box.x + 40, box.y + 40); await page.mouse.down(); await page.mouse.move(box.x + 140, box.y + 90, { steps: 4 }); await page.mouse.up();
    await expect(page.locator('.draw-meter')).toHaveText(/^1\/60 Striche/);
    await page.evaluate(() => I18n.select('en'));
    await expect(page.locator('.draw-meter')).toHaveText(/^1\/60 strokes/); await expect(page.locator('.draw-tools [data-undo]')).toHaveText('Undo');
    expect(await germanTexts(page, '#kg-main', ['Apfel', 'Boot'])).toEqual([]);
    await page.locator('.draw-tools [data-undo]').click(); await expect(page.locator('.draw-meter')).toHaveText(/^0\/60 strokes/);
  } finally { for (const context of contexts) await context.close(); }
});
