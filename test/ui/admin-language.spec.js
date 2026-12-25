// RF-19: Die Verwaltung auf Englisch. Auf der ganzen Seite und in ihren Rückfragen steht kein deutsches Wort.
// Ausnahme ist das Admin-Protokoll: Es bleibt so, wie es geschrieben wurde.
import { test, expect, openAdmin, openAdminLogin } from './helpers.js';
import { GAMES, SINGLEPLAYER_GAMES } from '../../games/index.js';
import { profileFiles } from './accounts-fixture.js';
import { germanTexts, read, wrongNumbers } from './page-language.js';
import { hostRoom } from './table.js';

test.use({ adminPassword: 'Admin-Test-RF19', seedFiles: profileFiles() });
const PAGE = '#app .top, #app section:not(:has(#log))', CODES = [/^\/\S*$/gu, 'datenschutz.html', ...Object.keys({ ...GAMES, ...SINGLEPLAYER_GAMES }).filter((id) => id.length > 3), 'spielhalle'], own = ['Wolfgang', 'BESTENLISTE ZURÜCKSETZEN', 'ALLE SPIELER LÖSCHEN', ...CODES]; // Pfade, Dateien, Kennungen und Bestätigungen, die der Server genau so verlangt
const english = async (admin, scope) => { expect(await germanTexts(admin, scope, own), scope).toEqual([]); expect(await wrongNumbers(admin, scope), scope).toEqual([]); };

test('Verwaltung auf Englisch: Anmeldung, alle Bereiche, Rückfragen und Zurückschalten', async ({ page, app }) => {
  test.setTimeout(120_000);
  await hostRoom(page, app, 'maumau', { name: 'Wolfgang', bots: 1, start: true });
  const gate = await openAdminLogin(page.context(), app);
  await gate.locator('[data-language]:visible').selectOption('en');
  await expect(gate.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await english(gate, 'body');
  await gate.locator('[data-language]:visible').selectOption('de'); await gate.close();

  const { admin, errors } = await openAdmin(page.context(), app);
  try {
    await expect(admin.locator('#player-count')).toHaveText('4 von 4 Konten');
    await admin.locator('#app details:not([open]) > summary').evaluateAll((all) => all.forEach((summary) => summary.click()));
    const texts = async () => (await read(admin, PAGE)).map(([text]) => text.replace(/\d+/g, '0')).sort(), before = await texts(); // Laufzeit und Speicher ändern sich
    await admin.locator('[data-language]:visible').selectOption('en');
    await expect(admin.locator('html')).toHaveAttribute('lang', 'en');
    await expect(admin.locator('#player-count')).toHaveText('4 of 4 accounts');
    await english(admin, PAGE);

    // Rückfragen, jeweils abgebrochen
    const danger = admin.locator('#danger'), ids = admin.locator('#stats-form [name=ids]'), press = (selector) => admin.locator(selector).click();
    for (const steps of [
      async () => { await press('#player-select-page'); await press('#player-delete'); },
      () => press('#player-delete-all'),
      async () => { await press('#players tr:nth-child(1) [data-merge-from]'); await press('#players tr:nth-child(2) [data-merge-to]'); await press('#merge-compare'); },
      async () => { await ids.fill('#AAAA'); await press('#stats-delete'); },
      async () => { await ids.fill(''); await press('#stats-reset'); },
    ]) {
      await steps(); await expect(danger).toBeVisible(); await english(admin, '#danger');
      await press('#danger-cancel'); await expect(danger).toBeHidden();
    }

    // Zurück auf Deutsch, ohne Neuladen: Alles steht wieder da wie vorher
    await ids.fill(''); await press('#merge-clear');
    await admin.locator('[data-language]:visible').selectOption('de');
    await expect(admin.locator('#player-count')).toHaveText('4 von 4 Konten');
    expect(await texts()).toEqual(before);
    expect(errors).toEqual([]);
  } finally { await admin.close(); }
});
