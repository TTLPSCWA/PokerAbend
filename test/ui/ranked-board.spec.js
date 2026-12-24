// V2-03: Bestenliste im Hub – gewertet (Ranked) und unbestätigte Statistik getrennt, Zeiträume, leere Zustände, mobil lesbar.
import { test, expect, login } from './helpers.js';
import { fitsWidth } from './screens.js';
import { expectRoomAction as emit } from './room-action.js';
import { hostRoom } from './table.js';

const A = 'a'.repeat(32), B = 'b'.repeat(32), C = 'c'.repeat(32);
const now = Date.now(), DAY = 24 * 3600 * 1000;
const round = (id, game, at, ranked, reason, players) => ({ id, game, variant: 'classic', at, ranked, reason, players });
const p = (a, n, win, pts, place, bot = false) => ({ a, n, bot, win, pts, place });
const board = {
  schemaVersion: 3,
  players: {
    [A]: { name: 'Anna', games: {}, accountId: A },
    [B]: { name: 'Ben', games: {}, accountId: B },
    [C]: { name: 'Cara', games: {}, accountId: C },
    alterspieler: { name: 'Alterspieler', games: { maumau: { played: 7, wins: 5, points: 20, months: { '2026-10': { played: 7, wins: 5, points: 20 } } } } },
  },
  rounds: {
    '1000000000000001': round('1000000000000001', 'maumau', now - 1000, true, '', [p(A, 'Anna', true, 0, 1), p(B, 'Ben', false, 6, 2)]),
    '1000000000000002': round('1000000000000002', 'maumau', now - 2000, true, '', [p(A, 'Anna', true, 0, 1), p(C, 'Cara', false, 9, 2)]),
    '1000000000000003': round('1000000000000003', 'maumau', now - 20 * DAY, true, '', [p(B, 'Ben', true, 0, 1), p(C, 'Cara', false, 3, 2)]),
    '1000000000000004': round('1000000000000004', 'maumau', now - 3000, false, 'bots', [p(A, 'Anna', true, 0, 1), p(null, 'Computer', false, 8, 2, true)]),
    '1000000000000005': round('1000000000000005', 'maumau', now - 4000, false, 'gast', [p(A, 'Anna', true, 0, 1), p(null, 'Gast', false, 8, 2)]),
  },
};

test.use({ seedFiles: { 'leaderboard.json': board } });

const open = async (page, app) => {
  await login(page, app);
  await page.evaluate(() => { location.hash = '#bestenliste'; });
  await expect(page.locator('#board-body')).toBeVisible();
};

test('Bestenliste: gewertete Ansicht mit Zeiträumen, Zusammenfassung der nicht gewerteten Partien', async ({ page, app }, info) => {
  await open(page, app);
  await expect(page.locator('#lbp-view')).toHaveValue('ranked');
  await expect(page.locator('.lb-badge-ranked')).toContainText('mindestens zwei verschiedenen Konten und durchgehend aktiver Discord-Sitzung je Teilnehmer');
  await page.locator('#lbp-game').selectOption('maumau');
  await expect(page.locator('.lb-table tbody tr')).toHaveCount(3);
  // Alles: Anna 2 Siege, Ben 1, Cara 0 – ohne die Computer- und Gast-Runden
  await expect(page.locator('.lb-table tbody tr').nth(0)).toContainText('Anna');
  await expect(page.locator('.lb-table tbody tr').nth(0).locator('td.num').first()).toHaveText('2');
  await expect(page.locator('.lb-table tbody tr').nth(1)).toContainText('Ben');
  await expect(page.locator('.lb-table')).not.toContainText('Computer');
  await expect(page.locator('.lb-table')).not.toContainText('Gast');
  await expect(page.locator('#board-body')).toContainText('Gewertet: 3 · nicht gewertet: 2');
  await expect(page.locator('#board-body')).toContainText('mit Computer-Mitspielern');
  await expect(page.locator('#board-body')).toContainText('ohne durchgehend aktive Discord-Sitzung');
  // Diese Woche: die 20 Tage alte Runde fällt heraus
  await page.locator('#lbp-period').selectOption('week');
  await expect(page.locator('.lb-table tbody tr')).toHaveCount(3);
  await expect(page.locator('.lb-table tbody tr', { hasText: 'Ben' }).locator('td.num').first()).toHaveText('1');
  await expect(page.locator('#board-body')).toContainText('Gewertet: 2');
  // Gesamt über alle Spiele: keine Punktespalte
  await page.locator('#lbp-game').selectOption('all');
  await expect(page.locator('.lb-table thead')).not.toContainText('Punkte');
  expect(await fitsWidth(page)).toBe(true);
  await page.screenshot({ path: info.outputPath('bestenliste-gewertet.png') });
});

test('Bestenliste: echter leerer Zustand ohne erfundene Spieler', async ({ page, app }) => {
  await open(page, app);
  await page.locator('#lbp-game').selectOption('schocken');
  await expect(page.locator('.lb-empty')).toContainText('noch keine gewerteten Partien');
  await expect(page.locator('.lb-table')).toHaveCount(0);
});

test('Bestenliste: alte Namensstatistik ist deutlich als unbestätigt gekennzeichnet und weiter erreichbar', async ({ page, app }, info) => {
  await open(page, app);
  await page.locator('#lbp-view').selectOption('stats');
  await expect(page.locator('.lb-badge-stats')).toContainText('Unbestätigt');
  await page.locator('#lbp-game').selectOption('maumau');
  await expect(page.locator('.lb-table tbody tr', { hasText: 'Alterspieler' })).toBeVisible();
  await expect(page.locator('#lbp-view')).toHaveValue('stats');
  expect(await fitsWidth(page)).toBe(true);
  await page.screenshot({ path: info.outputPath('bestenliste-statistik.png') });
  // Zurück zur gewerteten Ansicht
  await page.locator('#lbp-view').selectOption('ranked');
  await expect(page.locator('.lb-badge-ranked')).toBeVisible();
});

test('Bestenliste: Tabelle ist auch im Dialog am Tisch erreichbar', async ({ page, app }) => {
  await login(page, app);
  await page.evaluate(() => showLeaderboard('maumau'));
  await expect(page.locator('#lb-dlg')).toBeVisible();
  await expect(page.locator('#lb-dlg .lb-badge-ranked')).toBeVisible();
  await expect(page.locator('#lb-dlg .lb-table tbody tr')).toHaveCount(3);
  const fits = await page.locator('#lb-dlg .lb-scroll').evaluate((el) => el.scrollWidth <= el.clientWidth + 1);
  expect(fits, 'Tabelle passt ohne seitliches Scrollen in den Dialog').toBe(true);
});

test('Tisch: Kennzeichnung gewertet / nicht gewertet im Spiel', async ({ page, app }) => {
  await hostRoom(page, app, 'maumau', { sit: false });
  await page.getByRole('button', { name: 'Mitspielen', exact: true }).click();
  // Zu sehen ist das Schild neben dem Spielnamen, den ganzen Satz mit dem Grund lesen Hilfen am Tisch vor.
  const chip = page.locator('.topbar .rank-chip'), note = page.locator('#kg-main [data-ranked]');
  await expect(chip).toBeVisible();
  await expect(chip).toHaveText('Nicht gewertet');
  await expect(note).toHaveCount(1);
  await expect(note).toHaveAttribute('data-ranked', 'off');
  await expect(note).toContainText('Nicht gewertet');
  await expect(note).toContainText('zählt nur für die Statistik');
  await emit(page, 'addBot');
  await expect(note).toContainText('Computer-Mitspieler dabei');
  await expect(chip).toHaveAttribute('title', /Computer-Mitspieler dabei/);
  expect(await fitsWidth(page)).toBe(true);
});

test('Pokertisch: Die Kennzeichnung folgt den Mitspielern und der Sprache', async ({ page, app }) => {
  await hostRoom(page, app, 'poker', { sit: false });
  const chip = page.locator('.topbar .rank-chip'), note = page.locator('.table-wrap > [data-ranked]');
  await expect(note).toHaveCount(1);
  await expect(note).toContainText('zu wenige registrierte Menschen');
  await emit(page, 'addBot');
  await expect(note).toContainText('Computer-Mitspieler dabei');
  await expect(note).toHaveCount(1);
  await expect(chip).toHaveText('Nicht gewertet');
  await page.evaluate(() => I18n.select('en'));
  await expect(note).toContainText('Not ranked');
  await expect(note).toContainText('computer players present');
  await expect(chip).toHaveText('Not ranked');
});

test('Bestenliste am Tisch: verspätete Antworten ändern nichts mehr', async ({ page, app }) => {
  await login(page, app, 'Anna');
  const held = [];
  await page.route('**/api/{ranked,leaderboard}?*', (route) => { held.push(route); });
  const answer = async (route) => { const done = page.waitForResponse((r) => r.url() === route.request().url()); await route.continue(); await done; };
  await page.evaluate(() => { showLeaderboard('poker'); });
  await expect.poll(() => held.length).toBe(1);
  await answer(held[0]);
  const dialog = page.locator('#lb-dlg'), game = page.locator('#lb-game');
  await expect(dialog).toBeVisible();

  // Zweimal schnell umgeschaltet, die ältere Antwort kommt zuletzt an
  await game.selectOption('maumau');
  await game.selectOption('kniffel');
  await expect.poll(() => held.length).toBe(3);
  await answer(held[2]);
  await expect(game).toHaveValue('kniffel');
  await answer(held[1]);
  await expect(game).toHaveValue('kniffel');

  // Geschlossen, bevor die Antwort da ist: Der Dialog bleibt zu
  await game.selectOption('maumau');
  await expect.poll(() => held.length).toBe(4);
  await page.locator('[data-lb-close]').click();
  await answer(held[3]);
  await expect(dialog).toBeHidden();
  await page.evaluate(() => { showLeaderboard('poker'); });
  await expect.poll(() => held.length).toBe(5);
  await answer(held[4]);
  await expect(dialog).toBeVisible();
});
