import { test, expect, login } from './helpers.js';
import { GAMES } from '../../games/index.js';

const room = GAMES.maumau.create('QCTST', {}, () => {});
const seat = room.addPlayer('Sitzinhaber');
room.sit(seat.id);
const reference = '9'.repeat(32);
test.use({
  adminPassword: 'fixture-admin',
  seedFiles: { 'rooms.json': [{ ...room.snapshot(), game: 'maumau', playerAccounts: { [seat.id]: reference } }] },
});

test('admin shows and removes a blocked account seat without displaying secrets', async ({ browser, app }, info) => {
  const context = await browser.newContext(info.project.use);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await login(page, app);
    await page.goto(app.url + '/admin');
    await page.locator('#pw').fill('fixture-admin');
    await page.locator('#login-form button[type=submit]').click();
    const status = page.locator('#rooms');
    const issue = status.getByText('Kontobindung nicht auflösbar', { exact: true });
    await expect(issue).toBeVisible();
    await expect(status).toContainText('Sitz 1');
    await expect(status).toContainText('gültigen Sicherung');
    await expect(page.locator('#log')).toContainText('Kontobindung nicht auflösbar');
    const assertRedacted = async () => {
      const html = await page.locator('#app').innerHTML();
      expect(html.includes(seat.token) || html.includes(reference)).toBe(false);
    };
    await assertRedacted();
    await status.getByRole('button', { name: 'Gesperrten Platz entfernen' }).click();
    await page.getByRole('button', { name: 'Platz entfernen', exact: true }).click();
    await expect(issue).toHaveCount(0);
    await expect(page.locator('#log')).toContainText('Gesperrten Platz entfernt');
    await assertRedacted();
    expect(errors).toEqual([]);
  } finally { await context.close(); }
});
