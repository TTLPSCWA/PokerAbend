// Idle-Spiele im Browser: Spielhalle, Studio und Factory haben denselben Einstieg, dieselbe Schreibsitzung und denselben Freigabeschalter.
import { expect } from './helpers.js';

export const button = (page, name) => page.getByRole('button', { name, exact: true });

/** Schlüssel der Schreibsitzung im Tab-Speicher. */
export const leaseKey = (game) => `poker:${game}:lease`;

/** Dieser Tab darf speichern: Der Knopf ist frei und die bestätigte Sitzung gehört ihm. */
export async function expectWritable(page, game, token) {
  await expect(button(page, 'Speichern')).toBeEnabled();
  const owner = await page.evaluate(({ key, token }) => sessionStorage.getItem(key) === token && sessionStorage.getItem(key + ':tab') === window.name, { key: leaseKey(game), token });
  expect(owner, 'die bestätigte Browsersitzung').toBe(true);
}

/** Aus der Bibliothek öffnen und starten. Liefert das Token der Schreibsitzung. */
export async function openIdleGame(page, game, startLabel) {
  await page.evaluate(() => { location.hash = '#spiele/idle'; });
  await expect(page.getByRole('heading', { name: 'Idle', exact: true })).toBeVisible();
  await page.locator(`li[data-id="${game}"] a[href="#idle/${game}"]`).click();
  // Die Vorschau zeigt schon die erste Phase, während die Sitzung noch angefragt wird.
  const opening = page.waitForResponse((response) => new URL(response.url()).pathname === `/api/idle/${game}/session` && response.request().method() === 'POST');
  await button(page, startLabel).click();
  const response = await opening;
  expect(response.ok()).toBe(true);
  const { token, readOnly } = await response.json();
  expect(typeof token).toBe('string'); expect(readOnly).toBe(false);
  await expectWritable(page, game, token);
  return token;
}

/** Ohne Freigabeschalter fehlt das Spiel im Katalog, in der API und auf seiner Seite. */
export async function expectHidden(page, app, game) {
  expect((await (await page.request.get(app.url + '/me')).json()).idleGames).toEqual([]);
  expect((await page.request.get(app.url + '/api/idle/' + game)).status()).toBe(404);
  await page.evaluate((game) => { location.hash = '#idle/' + game; }, game);
  await expect(page.getByText('Dieses Spiel ist hier nicht freigegeben.')).toBeVisible();
}
