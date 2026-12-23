// Gemeinsamer Einstieg der Aufnahme-Skripte: eigener Testserver mit leeren Daten, Browser und eine angemeldete Seite.
import { chromium, webkit } from '@playwright/test';
import { startServer } from '../test/helpers/server.js';

const password = 'Nur-lokale-Aufnahmen';

/** run({ url, browser, open }) aufnehmen lassen; danach enden Browser und Server, auch nach einem Fehler. */
export async function capture(run, { engine = 'chromium' } = {}) {
  const server = await startServer({ prefix: 'capture-', env: { SITE_PASSWORD: password, TICKET_ADMIN_PASSWORD: '', CREATE_LIMIT: '1000' } });
  let browser;
  try {
    browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
    // beforeLogin(page): Bilder der Anmeldung; errors sammelt Seitenfehler
    const open = async (contextOptions, { prefs = {}, errors = [], beforeLogin } = {}) => {
      const context = await browser.newContext({ reducedMotion: 'reduce', ...contextOptions }), page = await context.newPage();
      page.on('pageerror', (error) => errors.push(error.message));
      await page.addInitScript((prefs) => {
        for (const [key, value] of Object.entries({ name: 'Anna', avatar: '🦉', prefs: { intros: false, ...prefs } })) localStorage.setItem('poker:' + key, JSON.stringify(value));
      }, prefs);
      await page.goto(server.url);
      const field = page.getByLabel('Passwort', { exact: true }); await field.waitFor();
      await beforeLogin?.(page);
      await field.fill(password); await page.getByRole('button', { name: 'Reinkommen', exact: true }).click();
      await page.locator('#hub:not([hidden])').waitFor(); await page.evaluate(() => document.fonts.ready);
      return { page, context };
    };
    await run({ url: server.url, browser, open });
  } finally { await browser?.close(); await server.stop({ keepData: false }); }
}
