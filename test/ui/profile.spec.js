// V2-04: Spielerprofile im Browser – aus Bestenliste, Gerade online und Offenen Tischen; Freigaben; leere und nicht öffentliche Profile.
import { test, expect, login } from './helpers.js';
import { A, actAs, profileFiles } from './accounts-fixture.js';
import { fitsWidth } from './screens.js';
import { hostRoom } from './table.js';

test.use({ seedFiles: profileFiles({ privacy: { showStats: false, showFavorites: false, showRecent: false, showAchievements: false } }), createLimit: '100' });

const dialogFits = (page) => page.locator('#player-profile-dlg').evaluate((el) => { const b = el.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth + 1 && b.top >= 0 && b.bottom <= innerHeight + 1; });

async function board(page, app) {
  await login(page, app, 'Viewer');
  await page.evaluate(() => { location.hash = '#bestenliste'; });
  await expect(page.locator('#board-body')).toBeVisible();
  await page.locator('#lbp-game').selectOption('maumau');
}

test('Bestenliste: Name öffnet das Profil mit echten Zahlen, Favoriten, letzten Partien und Erfolgen', async ({ page, app }, info) => {
  await board(page, app);
  await page.locator('.lb-table [data-profile="#AAAA"]').click();
  const dlg = page.locator('#player-profile-dlg');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('#player-profile-title')).toHaveText('Anna');
  await expect(dlg.locator('[data-profile-id]')).toHaveText('#AAAA');
  await expect(dlg.locator('[data-profile-discord]')).toHaveText('AnnaDiscord');
  await expect(dlg.locator('.profile-stats')).toContainText('8');          // Partien
  await expect(dlg.locator('.profile-stats')).toContainText('62,5 %');     // Siegquote 5 von 8
  await expect(dlg.locator('[data-profile-favorites] li').first()).toContainText('Mau-Mau');
  await expect(dlg.locator('[data-profile-recent] li')).toHaveCount(2);
  await expect(dlg.locator('[data-profile-badges] li').first()).toBeVisible();
  await expect(dlg.locator('[data-profile-privacy]')).toHaveCount(0);      // fremde Sicht: keine Schalter
  expect(await dialogFits(page)).toBe(true); expect(await fitsWidth(page)).toBe(true);
  await page.screenshot({ path: info.outputPath('profil-fremd.png'), fullPage: true });
  await dlg.locator('[data-profile-close]').click();
  await expect(dlg).toBeHidden();
});

test('Profil: Nicht freigegebenes wird nicht gezeigt, nicht öffentliche Profile melden das ehrlich', async ({ page, app }) => {
  await board(page, app);
  await page.locator('.lb-table [data-profile="#DDDD"]').click();
  const dlg = page.locator('#player-profile-dlg');
  await expect(dlg.locator('#player-profile-title')).toHaveText('Dora');
  await expect(dlg.locator('[data-profile-discord]')).toHaveCount(0);       // Dora hat Discord nicht freigegeben
  await expect(dlg.locator('.profile-hidden')).toHaveCount(4);              // Statistik, Favoriten, Letzte Partien, Erfolge
  await expect(dlg.locator('.profile-stats')).toHaveCount(0);
  await dlg.locator('[data-profile-close]').click();
  await page.evaluate(() => Profile.open('#BBBB'));                         // Gast: kein öffentliches Profil
  await expect(dlg.locator('.profile-error')).toHaveText('Dieses Profil ist nicht öffentlich.');
  await page.evaluate(() => Profile.open('#ZZZZ'));
  await expect(dlg.locator('.profile-error')).toHaveText('Dieses Profil ist nicht öffentlich.');
});

test('Eigenes Profil: Gast sieht alles, Freigaben liegen in den Einstellungen und wirken auf die eigene Sicht', async ({ page, app }, info) => {
  await login(page, app, 'Selbst');
  await page.evaluate(() => Profile.open('me'));
  const dlg = page.locator('#player-profile-dlg');
  await expect(dlg.locator('#player-profile-title')).toContainText('Selbst');
  await expect(dlg.locator('.profile-guest')).toContainText('nicht öffentlich');
  await expect(dlg.locator('[data-profile-privacy]')).toHaveCount(0);   // keine verstreuten Schalter mehr
  await expect(dlg.locator('a[href="#einstellungen/datenschutz"]')).toBeVisible();
  expect(await dialogFits(page)).toBe(true);
  await page.screenshot({ path: info.outputPath('profil-eigen.png'), fullPage: true });
  await dlg.locator('a[href="#einstellungen/datenschutz"]').click();
  await expect(dlg).toBeHidden();
  await expect(page.locator('[data-set-privacy="showStats"]')).toBeChecked();
  await page.locator('[data-set-privacy="showStats"]').uncheck();
  await page.reload();
  await page.evaluate(() => Profile.open('me'));
  await expect(page.locator('#player-profile-dlg .profile-stats')).toBeVisible();   // das eigene Profil zeigt immer alles
  await page.evaluate(() => { I18n.select('en'); });
  await expect(page.locator('#player-profile-dlg')).toContainText('Who sees what?');
});
test('Gerade online und Offene Tische: Personen mit Game-ID öffnen ihr Profil', async ({ page, app, browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 1000, height: 800 } });
  await actAs(context, app, A);
  const anna = await context.newPage();
  try {
    await hostRoom(anna, app, 'viergewinnt');
    await login(page, app, 'Viewer');
    if (info.project.name === 'mobil') await page.locator('#presence-slot .presence-mobile summary').click();
    const online = page.locator('#presence-slot [data-profile="#AAAA"]:visible').first();
    await expect(online).toBeVisible({ timeout: 15000 });
    await online.click();
    await expect(page.locator('#player-profile-dlg #player-profile-title')).toHaveText('Anna');
    await page.locator('#player-profile-dlg [data-profile-close]').click();
    await page.evaluate(() => { location.hash = '#tische'; });
    await expect(page.locator('.tc-seat [data-profile="#AAAA"]').first()).toBeVisible({ timeout: 15000 });
    await page.locator('.tc-seat [data-profile="#AAAA"]').first().click();
    await expect(page.locator('#player-profile-dlg [data-profile-id]')).toHaveText('#AAAA');
    expect(await fitsWidth(page)).toBe(true);
  } finally { await context.close(); }
});

test('Profile replies belong to the current open dialog', async ({ page, app }) => {
  await login(page, app);
  const pending = [];
  await page.route('**/api/profile/**', route => { pending.push(route); });
  await page.evaluate(() => { window.profileTestRequests = []; });
  const start = async (id) => {
    const index = pending.length;
    await page.evaluate(id => { window.profileTestRequests.push(Profile.open(id)); }, id);
    await expect.poll(() => pending.length).toBe(index + 1);
    return index;
  };
  const respond = async (index, name) => {
    const response = name === null
      ? { contentType: 'text/html', body: '<p>Login required</p>' }
      : { json: { name, gameId: '#TEST' } };
    await pending[index].fulfill(response);
    await page.evaluate(index => window.profileTestRequests[index], index);
  };
  const dialog = page.locator('#player-profile-dlg');
  const title = dialog.locator('#player-profile-title');
  for (const [close, name] of [
    [() => page.keyboard.press('Escape'), 'Stale'],
    [() => page.mouse.click(1, 1), null],
  ]) {
    const request = await start('#AAAA');
    await expect(dialog).toBeVisible();
    await close();
    await expect(dialog).toBeHidden();
    const closedContent = await dialog.innerHTML();
    await respond(request, name);
    await expect(dialog).toBeHidden();
    expect(await dialog.innerHTML()).toBe(closedContent);
  }
  const first = await start('#AAAA');
  const latest = await start('#BBBB');
  await respond(latest, 'Ben');
  await respond(first, 'Stale');
  await page.evaluate(() => window.dispatchEvent(new Event('languagechange')));
  await expect(title).toHaveText('Ben');

  const pendingAgain = await start('#BBBB');
  await dialog.locator('button[data-profile-close]').click();
  await respond(pendingAgain, 'Stale');
  await expect(dialog).toBeHidden();
  const failed = await start('#BBBB');
  await respond(failed, null);
  await expect(dialog.getByRole('alert')).toHaveText('Bitte melde dich erneut auf der Seite an');
  const reopened = await start('#BBBB');
  await respond(reopened, 'Ben again');
  await expect(title).toHaveText('Ben again');
});
