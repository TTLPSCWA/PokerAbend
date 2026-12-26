// Der Rahmen am Spieltisch: Kopfleiste mit Name, Schild und Stand, Spielerleiste mit „?“. Bis 3.36.0 lagen Schild und „?“ über dem Spielfeld
// und verdeckten je nach Fenstergröße Überschriften (Monopoly, Spiel des Lebens), Stationsnummern (Scotland Yard) und Restzeiten (Echtzeitspiele).
// Dieselbe Messung läuft einmal pro Woche über alle Spiele und 16 Größen (b24-responsive-audit.spec.js).
import { test, expect } from './helpers.js';
import { GAMES } from '../../games/index.js';
import { drawn, hostRoom, startRound } from './table.js';
import { VIEWPORTS, measureText, resize } from './responsive-measure.js';
import { roomState } from './room-state.js';
import { sendRoomAction as emit } from './room-action.js';

const sizes = (...keys) => VIEWPORTS.filter(({ key }) => keys.includes(key));
const ROOM = sizes('320x568', '390x844', '641x720', '900x450', '1024x768', '1280x720', 'zoom200-640x360');
/** Was am Rahmen nicht stimmt, als lesbare Liste */
const frameProblems = () => {
  const box = (sel) => { const e = document.querySelector('#game-root ' + sel); return e?.getClientRects().length ? e.getBoundingClientRect() : null; };
  const meets = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const chip = box('.rank-chip'), bar = box('.topbar'), help = box('.help-btn'), name = document.querySelector('#game-root .blinds'), found = [];
  if (!chip || !bar || chip.left < bar.left || chip.right > bar.right) found.push('Schild nicht in der Kopfleiste');
  // Der große Tisch mit den Spielern rundherum hat freie Ecken; überall sonst steht das „?“ neben dem Spielfeld.
  if (!document.querySelector('#kg-main.ring') && meets(help, box('#kg-main'))) found.push('„?“ über dem Spielfeld');
  if (help.width < 44 || help.height < 44) found.push(`„?“ nur ${help.width} × ${help.height} px`);
  if (name.scrollWidth > name.clientWidth) found.push(`Name abgeschnitten: ${name.textContent}`);
  const { scrollHeight } = document.documentElement; // auch ein unsichtbares Element unter dem Tisch gibt der Seite eine Bildlaufleiste
  if (scrollHeight > innerHeight) found.push(`Seite ${scrollHeight - innerHeight} px höher als das Fenster`);
  return found;
};

for (const [game, bots] of [['monopoly', 3], ['spiel-des-lebens', 3], ['scotland-yard', 3], ['kronenjagd', 2], ['bomben-duell', 2], ['zahlenzoo', 2], ['huetchen', 3], ['skat', 2], ['geschenkdiebe', 2], ['schubsarena', 2], ['blackjack', 2]]) {
  test(`${game}: Schild, „?“ und Leisten verdecken in keiner Fenstergröße einen Text`, async ({ page, app }) => {
    test.setTimeout(60_000);
    await page.setViewportSize({ width: 1280, height: 720 });
    await hostRoom(page, app, game, { name: 'Wolfgang-Maximil', bots, start: true });
    await drawn(page);
    for (const size of ROOM) {
      await resize(page, size);
      await expect.poll(() => page.evaluate(frameProblems), { message: size.key }).toEqual([]);
      await expect.poll(() => page.evaluate(measureText), { message: size.key }).toEqual([]);
    }
  });
}

// Vor dem Start steht viel Text auf wenig Fläche. Bis 3.37.0 lagen am Handy quer bei Phase 10 und Skip-Bo die Kartenbilder über Überschrift und
// Erklärung, und am Pokertisch schnitt der Rand die letzte Zeile des Hinweises ab.
for (const game of ['poker', 'omaha', 'farbenchaos', 'zehnetappen', 'stapelrennen']) {
  test(`${game}: Vor dem Start verdeckt am Handy quer nichts einen Text`, async ({ page, app }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await hostRoom(page, app, game, { sit: false });
    for (const seated of [false, true]) {
      if (seated) await emit(page, 'sit', { seat: 0 });
      await expect(page.getByRole('button', { name: /Zuschauen|Aufstehen/ })).toHaveCount(seated ? 1 : 0);
      await drawn(page);
      for (const [width, height] of [[568, 320], [640, 360], [667, 375], [844, 390], [960, 540]]) {
        await resize(page, { width, height });
        await expect.poll(() => page.evaluate(measureText), { message: `${width} × ${height}, ${seated ? 'am Platz' : 'zuschauend'}` }).toEqual([]);
      }
    }
  });
}

// Bis 3.39.0 stand in diesen neun Spielen nach dem Hinsetzen weiter „Du schaust zu“, und der Start blieb gesperrt. Alle Spiele prüft der
// wöchentliche Langzeitlauf mit denselben Knöpfen (fullTable und startRound).
for (const game of ['skat', 'doppelkopf', 'hearts', 'scrabble', 'story-chaos', 'five-card-draw', 'omaha-hi-lo', 'short-deck', 'seven-card-stud']) {
  test(`${game}: Die Leiste zeigt gleich, dass man mitspielt, und der Start geht, sobald genug am Tisch sind`, async ({ page, app }) => {
    await hostRoom(page, app, game);
    const dock = page.locator('#kg-dock'), start = dock.locator('[data-kit="start"]');
    await expect(dock).toContainText('Du spielst mit.'); await expect(start).toBeDisabled();
    for (let seats = 1; seats < GAMES[game].minPlayers; seats++) expect((await emit(page, 'addBot')).ok).toBe(true);
    await startRound(page);
  });
}

// Bis 3.39.0 stand das Match still, wenn der Host nur zuschaute: „Der Host gibt als Nächstes neu“, aber den Knopf dafür hatten nur Mitspieler.
test.describe('Host schaut zu', () => {
  test.use({ botDelay: 15 });
  // Backgammon: Auf drei Punkte ist ein Match manchmal schon nach dem ersten Spiel entschieden, auf sieben ohne Würfel nie
  for (const [game, bots, between, settings] of [['skat', 3, 'deal-over'], ['doppelkopf', 4, 'deal-over'], ['hearts', 4, 'deal-over'], ['stichmeister', 3, 'deal-over'], ['backgammon', 2, 'between', { matchTo: 7, doubling: false }]]) {
    test(`${game}: Auch ein Host, der nur zuschaut, bringt das Match weiter`, async ({ page, app }) => {
      test.setTimeout(90_000);
      await hostRoom(page, app, game, { sit: false, settings, bots: Array(bots).fill('easy'), start: true }); // leichte Computer ziehen ohne Bedenkzeit
      const stage = () => page.evaluate(() => lastState.g.stage), deal = () => page.evaluate(() => lastState.g.dealNo ?? lastState.g.gameNo);
      await expect.poll(stage, { timeout: 60_000 }).toBe(between);
      const before = await deal(); expect(before).toBeGreaterThan(0);
      await page.locator('#kg-dock [data-g$="-next"]').click();
      await expect.poll(deal, { message: 'das nächste Spiel' }).toBeGreaterThan(before); // die Computer sind damit vielleicht schon wieder fertig
    });
  }
});

test('Ob die Runde zählt, steht in der Kopfleiste und mit Grund zum Vorlesen am Tisch, in beiden Sprachen', async ({ page, app }) => {
  await hostRoom(page, app, 'maumau', { bots: 1 });
  const chip = page.locator('#kg-meta .rank-chip'), note = page.locator('#kg-main > [data-ranked]');
  await expect(chip).toHaveText('Nicht gewertet');
  await expect(note).toHaveText('Nicht gewertet · Computer-Mitspieler dabei · zählt nur für die Statistik');
  // Die Kopfleiste meldet jede Änderung vorlesenden Hilfen. Das Schild bleibt dabei stumm, sonst käme der Satz bei jedem Zug.
  await expect(chip).toHaveAttribute('aria-hidden', 'true');
  await expect(chip).toHaveAttribute('title', /Computer-Mitspieler dabei/);
  await page.evaluate(() => I18n.select('en'));
  await expect(chip).toHaveText('Not ranked');
  await expect(note).toContainText('computer players present');
});

test('Lange Statuszeilen nehmen am Handy eine zweite Zeile, die Restzeit bleibt zu sehen und die Leiste gleich hoch', async ({ page, app }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await hostRoom(page, app, 'zahlenreihe', { bots: 1, settings: { turnTime: 60 }, start: true });
  await expect(page.locator('#kg-clock')).toHaveText(/^noch \d+ s$/);
  const view = () => page.evaluate(() => {
    const bar = document.querySelector('.topbar').offsetHeight, sub = document.querySelector('#kg-meta .meta-sub').getBoundingClientRect(), clock = document.querySelector('#kg-clock').getBoundingClientRect();
    return { bar, clock: clock.width > 0 && clock.left >= sub.left - 1 && clock.right <= sub.right + 1 && clock.bottom <= sub.bottom + 1 };
  });
  const long = await view();
  expect(long.clock).toBe(true);
  await page.evaluate(() => { document.querySelector('#kg-meta .meta-sub').textContent = 'Kurz'; });
  expect(await page.evaluate(() => document.querySelector('.topbar').offsetHeight)).toBe(long.bar);
});

test('Die Spielerleiste rückt zu dem, der dran ist, und lässt sich dazwischen frei schieben', async ({ page, app }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await hostRoom(page, app, 'maumau', { bots: 3, settings: { turnTime: 0 }, start: true });
  const turnInView = () => page.evaluate(() => {
    const strip = document.querySelector('#kg-players'), chip = strip.querySelector('.kp.turn'), s = strip.getBoundingClientRect(), c = chip?.getBoundingClientRect();
    return !!c && c.left >= s.left - 1 && c.right <= s.left + strip.clientWidth + 1;
  });
  const seen = new Set();
  // Bots ziehen von selbst; bin ich dran, ziehe oder passe ich.
  await expect.poll(async () => {
    const { turn, me } = await roomState(page);
    if (turn && await turnInView()) seen.add(turn);
    if (turn === me) await emit(page, 'draw').then(() => emit(page, 'pass'));
    return seen.size;
  }, { timeout: 30_000, message: 'alle vier waren sichtbar an der Reihe' }).toBe(4);
  await emit(page, 'gamePause', { paused: true });
  await page.locator('#kg-players').evaluate((strip) => { strip.scrollLeft = strip.scrollWidth; });
  const free = await page.locator('#kg-players').evaluate((strip) => strip.scrollLeft);
  await page.evaluate(() => I18n.select('en')); // zeichnet neu, ohne dass der Zug wechselt
  await expect(page.locator('#kg-players')).toContainText('Bot 3');
  expect(Math.abs(await page.locator('#kg-players').evaluate((strip) => strip.scrollLeft) - free)).toBeLessThan(40);
});

test('Lange Namen stehen am großen Tisch ganz da, Bots mit ihrer Stärke', async ({ page, app }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await hostRoom(page, app, 'reversi', { name: 'Wolfgang-Maximil', bots: ['hard'], start: true });
  await expect(page.locator('.kt-top .bot-difficulty-badge')).toHaveText('Bot · Schwer');
  const cut = await page.locator('.ks .kp-name, .ks .bot-difficulty-badge').evaluateAll((els) => els.filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > e.closest('.ks').getBoundingClientRect().right).map((e) => e.textContent));
  expect(cut).toEqual([]);
});
