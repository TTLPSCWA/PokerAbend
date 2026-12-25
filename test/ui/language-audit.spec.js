// Englisch bis ins letzte Fenster: Ein Roboter spielt an jedem Tisch mit, und auf keinem Bildschirm steht ein deutsches Wort oder „1 cards“.
// Auf jedem neuen Bildschirm wird auch mitten in der Partie auf Deutsch umgeschaltet: Dann bleibt kein Englisch stehen und nirgends „1 Karten“.
// Dazu die Seitenleisten vor, während und nach der Partie, das Fenster zum Eröffnen und jedes Einzelspiel.
// Lang laufend, daher nur mit LANGUAGE_AUDIT=1 und einmal pro Woche (docs/langzeit-qa.md). Auswahl der Spiele: LANGUAGE_GAMES, Startwert: LANGUAGE_SEED.
import { test, expect, login } from './helpers.js';
import { GAMES, SINGLEPLAYER_GAMES } from '../../games/index.js';
import { seeded } from '../helpers/seeded-random.js';
import { settled } from './exp-helpers.js';
import { selection } from './long-audit.js';
import { STAYS_GERMAN, germanTexts, leftovers, read, wrongNumbers } from './page-language.js';
import { TYPED, roam } from './roam.js';
import { sendRoomAction } from './room-action.js';
import { drawn, fullTable } from './table.js';

test.skip(process.env.LANGUAGE_AUDIT !== '1', 'Langer Rundgang durch alle Spiele auf Englisch; mit LANGUAGE_AUDIT=1 aktivieren.');
test.describe.configure({ mode: 'parallel' });
const only = selection('LANGUAGE_GAMES'), seed = Number(process.env.LANGUAGE_SEED) || 1;
const INPUT = new RegExp(`(?<!\\p{L})(?:${TYPED.join('|')})(?!\\p{L})`, 'giu'); // was der Roboter in Felder schreibt
const speak = async (page, language) => { await page.evaluate((language) => I18n.select(language), language); await settled(page); };

for (const id of Object.keys(GAMES).filter(only)) test(`Sprachen ${id}: Lobby, Partie, Leisten und Ergebnis`, async ({ page, app, browser }, info) => {
  test.setTimeout(240_000);
  const found = [], poker = ['poker', 'omaha'].includes(id), own = ['Wolfgang', 'Mitspieler', INPUT, ...(STAYS_GERMAN[id] || [])], everything = '#game-root, dialog[open], #toast';
  const look = async (where, { german = false } = {}) => {
    const note = (list) => found.push(...list.map((text) => `${where}: ${text}`));
    note(await germanTexts(page, everything, own)); note(await wrongNumbers(page, everything));
    if (!german) return;
    const table = '#game-root, dialog[open]', before = await read(page, table); // ohne #toast: Er gehört zu dem Augenblick, in dem er kam
    await speak(page, 'de'); note(await leftovers(page, table, before, own)); note(await wrongNumbers(page, table));
    await page.evaluate(() => { document.querySelector('#toast').textContent = ''; }); // eine Meldung, die in diesem deutschen Augenblick kam
    await speak(page, 'en');
  };
  const nav = poker ? 'panel' : 'kitPanel', attribute = poker ? 'data-panel' : 'data-kit-panel';
  const panels = async (when) => {
    await page.evaluate(() => { for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close(); }); // hat der Roboter womöglich geöffnet
    for (const name of await page.locator(`#game-root nav [${attribute}]`).evaluateAll((all, nav) => all.filter((e) => e.getClientRects().length).map((e) => e.dataset[nav]), nav)) {
      await page.locator(`#game-root nav [${attribute}=${name}]`).click(); await settled(page);
      await look(`${when}, Leiste „${name}“`); await page.keyboard.press('Escape');
    }
  };
  // Am Rechner öffnet der Tisch auf Deutsch und wechselt dann, am Handy steht er gleich auf Englisch da. So fällt Text auf, der die Sprache des Ladens behält.
  await login(page, app, 'Wolfgang'); if (info.project.name === 'mobil') await speak(page, 'en');
  const table = await fullTable(page, app, browser, id, { contextOptions: { ...info.project.use } });
  try {
    await drawn(page); await speak(page, 'en'); await look('Lobby', { german: true });
    expect((await sendRoomAction(page, 'start'))?.ok, `${id}: gestartet`).toBe(true);
    await drawn(page); await settled(page); await look('Beginn', { german: true }); if (info.project.name !== 'mobil') await panels('Beginn');
    const help = page.locator('#game-root .help-btn').first();
    if (await help.isVisible()) { await help.click(); await settled(page); await look('Hilfe'); await page.keyboard.press('Escape'); }
    await roam(page, { seconds: 10, random: seeded(seed), others: table.others, onScreen: () => look('Partie', { german: true }) });
    if (info.project.name === 'mobil') await panels('Partie');
    await sendRoomAction(page, 'abortRound'); await settled(page); await look('Ende', { german: true }); await panels('Ende');
  } finally { await table.close(); }
  expect([...new Set(found)], `${id}, LANGUAGE_SEED=${seed}`).toEqual([]);
});

for (const id of Object.keys(SINGLEPLAYER_GAMES).filter(only)) test(`Sprachen Einzelspiel ${id}: Einstellungen und Partie`, async ({ page, app }) => {
  test.setTimeout(120_000);
  await login(page, app, 'Wolfgang');
  await page.evaluate((id) => { location.hash = '#solo/' + id; }, id); await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible(); await speak(page, 'en');
  const found = [], look = async (where) => { for (const list of [await germanTexts(page, '#hub', ['Wolfgang']), await wrongNumbers(page, '#hub')]) found.push(...list.map((text) => `${where}: ${text}`)); };
  await look('Einstellungen');
  const start = page.locator('[data-setup] button[type=submit]');
  if (await start.count()) { await start.click(); await expect(start).toHaveCount(0); }
  await settled(page);
  for (const more of await page.locator('#hub details:not([open]) > summary').all()) if (await more.isVisible()) await more.click();
  await look('Partie');
  const before = await read(page, '#hub-main'); await speak(page, 'de'); found.push(...await leftovers(page, '#hub-main', before, ['Wolfgang']));
  expect([...new Set(found)], id).toEqual([]);
});

test('Sprachen: das Fenster zum Eröffnen eines Tischs, für jedes Spiel', async ({ page, app }) => {
  test.setTimeout(240_000);
  await login(page, app, 'Wolfgang'); await speak(page, 'en');
  await page.evaluate(() => { location.hash = '#spiele'; }); await expect(page.locator('#games-body [data-host]').first()).toBeVisible();
  const found = [], dialog = page.locator('#host-dlg');
  for (const id of Object.keys(GAMES).filter(only)) {
    await page.locator(`#games-body [data-host="${id}"]`).first().evaluate((button) => button.click()); await expect(dialog).toBeVisible();
    await dialog.locator('details:not([open]) > summary').evaluateAll((all) => all.forEach((summary) => summary.click()));
    for (const list of [await germanTexts(page, '#host-dlg'), await wrongNumbers(page, '#host-dlg')]) found.push(...list.map((text) => `${id}: ${text}`));
    await page.keyboard.press('Escape'); await expect(dialog).toBeHidden();
  }
  expect([...new Set(found)]).toEqual([]);
});
