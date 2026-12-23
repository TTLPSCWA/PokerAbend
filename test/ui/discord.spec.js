// V2-02: Login-Seite mit beiden Wegen und Discord-Verknüpfung unter „Ich“ (gegen einen nachgebauten Discord-Server).
import { test, expect, login, openIdentity } from './helpers.js';

const MEMBER = '100000000000000011', STRANGER = '100000000000000012';
test.use({ discordOAuth: 'guild' }); // je Test ein eigener Server und ein eigener Discord-Nachbau (app.provider)
test.beforeEach(({ app }) => {
  app.provider.user(MEMBER, 'Disco Dora'); app.provider.members.add(MEMBER);
  app.provider.user(STRANGER, 'Fremder Fritz');
  app.provider.autoUser = MEMBER; // bestätigt die Anmeldung bei Discord sofort
});

test('Login-Seite zeigt Passwort und Discord; Discord-Mitglieder kommen ohne Passwort hinein', async ({ page, app }) => {
  await page.addInitScript(() => { localStorage.setItem('poker:prefs', JSON.stringify({ intros: false })); });
  await page.goto(app.url + '/login?next=%2F');
  await expect(page.getByLabel('Passwort')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Mit Discord anmelden' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('link', { name: 'Mit Discord anmelden' }).click();
  await expect(page.locator('#hub')).toBeVisible();
  await page.evaluate(() => { localStorage.setItem('poker:name', JSON.stringify('Dora')); localStorage.setItem('poker:avatar', JSON.stringify('🦉')); });
  await page.reload();
  await openIdentity(page);
  await expect(page.locator('#p-identity-body')).toContainText('Disco Dora');
  await expect(page.locator('#p-discord-sync')).toBeChecked();
  await expect(page.locator('#p-discord-unlink')).toBeVisible();
  await Promise.all([
    page.waitForURL(new URL('/login?next=%2F', app.url).href),
    page.locator('#p-discord-logout-all').click(),
  ]);
  await expect(page.getByLabel('Passwort')).toBeVisible();
  const protectedPage = await page.request.get(app.url + '/', { maxRedirects: 0 });
  expect(protectedPage.status()).toBe(302);
  expect(new URL(protectedPage.headers().location, app.url).pathname).toBe('/login');
});

test('Nicht-Mitglied sieht eine klare Meldung und bleibt draußen', async ({ page, app }) => {
  app.provider.autoUser = STRANGER;
  await page.goto(app.url + '/login');
  await page.getByRole('link', { name: 'Mit Discord anmelden' }).click();
  await expect(page.locator('.error')).toContainText('nicht Mitglied');
  await expect(page.getByLabel('Passwort')).toBeVisible();
});

test('Ich: Discord verknüpfen, Namen übernehmen, bei bestehendem Konto zusammenführen, trennen', async ({ page, app, browser }) => {
  await login(page, app, 'Pia');
  await openIdentity(page);
  const id = await page.locator('#p-game-id').textContent();
  await expect(page.locator('#p-identity-body')).toContainText('Mit Discord verknüpfen heißt');
  await page.locator('#p-discord-link').click();
  await expect(page.locator('#hub')).toBeVisible();
  await expect(page.locator('#profile-chip:visible, #profile-avatar:visible').first()).toContainText('Disco Dora');   // Discord-Name einmal übernommen
  await openIdentity(page);
  await expect(page.locator('#p-identity-body')).toContainText('Disco Dora');
  expect(await page.locator('#p-game-id').textContent()).toBe(id);
  // zweites Gerät mit eigenem Konto verknüpft dieselbe Discord-ID → Nachfrage → dieselbe Person
  const context = await browser.newContext({ viewport: page.viewportSize() });
  try {
    const other = await context.newPage();
    await login(other, app, 'Tim');
    await openIdentity(other);
    expect(await other.locator('#p-game-id').textContent()).not.toBe(id);
    await other.locator('#p-discord-link').click();
    await expect(other.locator('#dlg')).toBeVisible();
    await expect(other.locator('#dlg')).toContainText('zusammenführen');
    await Promise.all([other.waitForNavigation(), other.locator('#dlg-ok').click()]);
    await expect(other.locator('#hub')).toBeVisible();
    await openIdentity(other);
    await expect(other.locator('#p-game-id')).toHaveText(id);
  } finally { await context.close(); }
  await page.reload();
  await openIdentity(page);
  await page.locator('#p-discord-unlink').click();
  await expect(page.locator('#p-discord-link')).toBeVisible();
});
