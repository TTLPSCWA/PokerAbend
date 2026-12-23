import { expectRoomAction as emit } from './room-action.js';
import { test, expect, login, selectGame, pageApi } from './helpers.js';
import { takeShot, fitsWidth } from './screens.js';
import { A, B, NOW, account, accountFiles, actAs } from './accounts-fixture.js';
const memberA = '100000000000000001',
  memberB = '100000000000000002';
const rounds = Object.fromEntries(
  Array.from({ length: 4 }, (_, i) => {
    const id = (i + 1).toString(16).padStart(16, '0');
    return [
      id,
      {
        id,
        game: 'viergewinnt',
        variant: 'classic',
        ranked: true,
        at: NOW - 10000 + i,
        players: [
          { a: A, n: 'Anna', win: true, bot: false, pts: 1, place: 1 },
          { a: B, n: 'Ben', win: false, bot: false, pts: 0, place: 2 },
        ],
      },
    ];
  }),
);
test.use({
  seedFiles: {
    ...accountFiles([account(A, '#AAAA', 'Anna'), account(B, '#BBBB', 'Ben')], { ['discord:' + memberA]: A, ['discord:' + memberB]: B }),
    'leaderboard.json': {
      schemaVersion: 3,
      players: { [A]: { name: 'Anna', accountId: A, games: { viergewinnt: { played: 4, wins: 4, points: 4, months: {} } } } },
      rounds,
    },
  },
  createLimit: '100',
});
async function enter(page, app, id, name) {
  await actAs(page.context(), app, id);
  await login(page, app, name);
}
async function authorizeDiscord(page, app, user, name) {
  app.provider.user(user, name);
  const client = page.context().request;
  const start = await client.get(app.url + '/auth/discord/login', { maxRedirects: 0 });
  expect(start.status()).toBe(303);
  const callback = app.provider.authorize(start.headers().location, { user });
  const response = await client.get(callback.href, { maxRedirects: 0 });
  expect(response.headers().location).toBe('/');
  expect(await api(page, '/auth/discord/status')).toMatchObject({ linked: true, active: true });
  await page.reload(); // Socket.IO bindet den serverseitigen Nachweis beim nächsten Handshake.
  await expect(page.locator('#hub')).toBeVisible();
}
const api = async (page, path, body) => (await pageApi(page, body ? 'POST' : 'GET', path, body)).json;
const list = (page) => page.locator(page.viewportSize().width < 641 ? '.presence-mobile > .presence-list' : '.presence-desktop > .presence-list');
async function showPresence(page) {
  if (page.viewportSize().width < 641 && !(await page.locator('.presence-mobile').evaluate((el) => el.open))) await page.locator('.presence-mobile > summary').click();
}
const capture = (page, info, name) => takeShot(page, info, name, { keep: 'V213_CAPTURE', dir: 'docs/roadmap/screenshots/v2-13-14' });

test.describe('V2-13 mit aktiven Discord-Sitzungen', () => {
  test.use({ discordOAuth: true });
  test('V2-13: real qualified win unlocks secret once, game/rare progress, reload/backfill and public privacy', async ({ page, app, browser }, info) => {
    test.setTimeout(90000);
    await enter(page, app, A, 'Anna');
    await authorizeDiscord(page, app, memberA, 'Anna');
    await page.evaluate(() => (location.hash = '#erfolge'));
    await expect(page.locator('.achievement-summary')).toBeVisible();
    await page.getByLabel('Abzeichen-Bereich', { exact: true }).selectOption('meilensteine');
    const hidden = page.locator('[data-badge="verborgener-erfolg"]');
    await expect(hidden).toContainText('Verborgener Erfolg');
    await expect(hidden).not.toContainText('fünf');
    await expect(hidden.locator('progress')).toHaveCount(0);
    await capture(page, info, 'secret-locked');
    await page.getByLabel('Abzeichen-Bereich', { exact: true }).selectOption('all');
    await page.getByLabel('Abzeichen-Spiel', { exact: true }).selectOption('viergewinnt');
    await expect(page.locator('.achievement-card')).toHaveCount(3);
    await expect(page.locator('[data-badge="spiel-viergewinnt-routine"] progress')).toHaveAttribute('value', '4');
    await expect(page.locator('[data-badge="spiel-viergewinnt-meister"]')).toContainText('Selten');
    const context = await browser.newContext({ viewport: page.viewportSize() });
    try {
      const other = await context.newPage();
      await enter(other, app, B, 'Ben');
      await authorizeDiscord(other, app, memberB, 'Ben');
      await selectGame(page, 'viergewinnt');
      await page.locator('#host-form button[type=submit]').click();
      await emit(page, 'sit');
      const code = await page.evaluate(() => lastState.code);
      await other.evaluate((code) => joinAndEnter(code, 'sit'), code);
      await expect.poll(() => page.evaluate(() => lastState.players.filter((p) => p.seated).length)).toBe(2);
      await page.evaluate(() => {
        window.badgeMessages = [];
        socket.on('achievements', (e) => badgeMessages.push(e));
      });
      await emit(page, 'start');
      for (let i = 0; i < 7; i++) {
        await expect.poll(() => page.evaluate(() => lastState.turnId === lastState.you.id)).toBe(i % 2 === 0);
        await emit(i % 2 === 0 ? page : other, 'drop', { col: i % 2 === 0 ? 0 : 1 });
      }
      await expect.poll(() => page.evaluate(() => badgeMessages.length)).toBe(1);
      expect(await page.evaluate(() => badgeMessages[0].names)).toEqual(['Perfekte Serie']);
      await expect(page.locator('#toast')).toContainText('Perfekte Serie');
      await page.evaluate(() => parkRoom());
      await page.evaluate(() => (location.hash = '#erfolge'));
      await expect(page.locator('.achievement-summary')).toBeVisible();
      await page.getByLabel('Abzeichen-Bereich', { exact: true }).selectOption('meilensteine');
      await expect(hidden).toContainText('Perfekte Serie');
      await capture(page, info, 'secret-unlocked');
      const before = await api(page, '/api/achievements?me=1');
      expect(before.stats.rankedPlayed).toBe(5);
      await page.reload();
      const after = await api(page, '/api/achievements?me=1');
      expect(after).toEqual(before);
      await api(page, '/api/profile/privacy', { showAchievements: false });
      const foreign = await api(other, '/api/profile/AAAA');
      expect(foreign.achievements).toBe(null);
      expect((await api(other, '/api/achievements?name=Anna')).stats.played).toBe(0);
      expect((await api(page, '/api/achievements?me=1')).stats.rankedPlayed).toBe(5);
      expect(await fitsWidth(page)).toBe(true);
    } finally {
      await context.close();
    }
  });
});

test('V2-14: two contexts, lobby join, real game/watching, private room, server privacy and tab close', async ({ page, app, browser }, info) => {
  test.setTimeout(100000);
  await enter(page, app, A, 'Anna');
  const context = await browser.newContext({ viewport: page.viewportSize() });
  try {
    const other = await context.newPage();
    await enter(other, app, B, 'Ben');
    await showPresence(page);
    const row = list(page).locator('[data-presence-person="#BBBB"]');
    await expect(row).toHaveAttribute('data-presence-kind', 'home', { timeout: 7000 });
    await selectGame(other, 'viergewinnt');
    await other.locator('#host-form button[type=submit]').click();
    await emit(other, 'sit');
    await expect(row).toHaveAttribute('data-presence-kind', 'lobby', { timeout: 7000 });
    await expect(row).toContainText('in Lobby: Vier gewinnt');
    await expect(row.getByRole('button', { name: 'Beitreten', exact: true })).toBeVisible();
    await capture(page, info, 'lobby-presence');
    await row.getByRole('button', { name: 'Beitreten', exact: true }).click();
    await expect(page.locator('#kg-meta')).toContainText('Vier gewinnt');
    await emit(other, 'start');
    await page.evaluate(() => parkRoom());
    await showPresence(page);
    await expect(row).toHaveAttribute('data-presence-kind', 'playing', { timeout: 7000 });
    await expect(row.getByRole('button', { name: 'Beitreten', exact: true })).toHaveCount(0);
    await expect(row.getByRole('button', { name: 'Zuschauen', exact: true })).toBeVisible();
    const wc = await browser.newContext({ viewport: page.viewportSize() });
    try {
      const watch = await wc.newPage();
      await login(watch, app, 'Cara');
      await showPresence(watch);
      await expect(list(watch).locator('[data-presence-person="#BBBB"]')).toBeVisible({ timeout: 7000 });
      await list(watch).locator('[data-presence-person="#BBBB"]').getByRole('button', { name: 'Zuschauen', exact: true }).click();
      await expect(watch.locator('#kg-meta')).toContainText('Vier gewinnt');
      const key = await watch.evaluate(() => Identity.gameId);
      const visible = await other.evaluate(() => new Promise((resolve) => socket.emit('lobby', {}, resolve)));
      expect(visible.presence.online.find((p) => p.key === key).kind).toBe('watching');
    } finally {
      await wc.close();
    }
    await emit(other, 'unlisted', { value: true });
    await expect(row).toContainText('an einem privaten Tisch', { timeout: 7000 });
    await expect(row.locator('[data-join]')).toHaveCount(0);
    const payload = await page.evaluate(() => new Promise((resolve) => socket.emit('lobby', {}, resolve)));
    const privateRow = payload.presence.online.find((p) => p.key === '#BBBB');
    expect(privateRow.game).toBeUndefined();
    expect(privateRow.code).toBeUndefined();
    await capture(page, info, 'private-presence');
    await api(other, '/api/profile/privacy', { showOnline: false });
    await expect(row).toHaveCount(0, { timeout: 7000 });
    await other.evaluate(() => reportPresence(true));
    await expect(row).toHaveCount(0);
    await api(other, '/api/profile/privacy', { showOnline: true });
    await other.evaluate(() => reportPresence(true));
    await expect(row).toHaveCount(1, { timeout: 7000 });
    await context.close();
    await expect(row).toHaveCount(0, { timeout: 7000 });
    await page.locator('.presence-recent > summary').click();
    await expect(page.locator('.presence-recent')).toContainText('Ben');
    expect(await fitsWidth(page)).toBe(true);
  } finally {
    await context.close();
  }
});

test('V2-14: equal names stay separate, same-account tabs deduplicate, idle, offline and reconnect', async ({ page, app, browser }, info) => {
  test.setTimeout(100000);
  await enter(page, app, A, 'Anna');
  const context = await browser.newContext({ viewport: page.viewportSize() });
  try {
    const other = await context.newPage();
    await enter(other, app, B, 'Ben');
    await other.locator('#profile-chip:visible, #profile-avatar:visible').first().click();
    await other.locator('#p-name').fill('Anna');
    await other.getByRole('button', { name: 'Speichern', exact: true }).click();
    await showPresence(page);
    const row = list(page).locator('[data-presence-person="#BBBB"]');
    await expect(row).toContainText('Anna', { timeout: 7000 });
    expect(await list(page).locator('[data-presence-person]').count()).toBe(2);
    const tab = await page.context().newPage();
    await tab.goto(app.url);
    await expect(tab.locator('#hub')).toBeVisible();
    await expect(list(page).locator('[data-presence-person="#AAAA"]')).toHaveCount(1);
    await tab.close();
    await expect(list(page).locator('[data-presence-person="#AAAA"]')).toHaveCount(1);
    await other.evaluate(() => {
      lastInput = Date.now() - 300001;
      reportPresence(true);
    });
    await expect(row).toHaveAttribute('data-presence-kind', 'away', { timeout: 7000 });
    await capture(page, info, 'away-presence');
    await context.setOffline(true);
    await other.evaluate(() => {
      socket.io.reconnection(false);
      socket.io.engine.close();
    });
    await expect(row).toHaveCount(0, { timeout: 25000 });
    await context.setOffline(false);
    await other.evaluate(() => {
      socket.io.reconnection(true);
      socket.connect();
    });
    await expect(row).toHaveCount(1, { timeout: 15000 });
    await other.keyboard.press('Shift');
    await expect(row).toHaveAttribute('data-presence-kind', 'home', { timeout: 7000 });
    await other.reload();
    await expect(row).toHaveCount(1, { timeout: 7000 });
    expect(await fitsWidth(page)).toBe(true);
  } finally {
    await context.close();
  }
});
