import { contrastProblems } from './a11y-measure.js';
import { swipe } from './arena-input.js';
import { expect, expectRoomAction, login, test } from './helpers.js';
import { resize, VIEWPORTS } from './responsive-measure.js';
import { holdStates, releaseStates, roomState } from './room-state.js';
import { drawn, hostRoom, openTable, startRound } from './table.js';
import { pair, spoken } from '../../public/message.js';

const TRACK = '#kg-players';
const SEAT = '.kg-seat[data-pid]';
const seatAt = (page, id) => page.locator(`${SEAT}[data-pid="${id}"]`);
const screens = [
  ...VIEWPORTS.filter(({ key }) => ['320x568', '360x800', '390x844', '768x1024', '900x450'].includes(key)),
  { key: '1366x768', width: 1366, height: 768 },
  ...VIEWPORTS.filter(({ key }) => ['1920x1080', '2560x1440', '3440x1440', '5120x1440'].includes(key)),
];

const scrollLeft = (track) => track.evaluate((node) => node.scrollLeft);
const scrollEnd = (track) => track.evaluate((node) => node.scrollWidth - node.clientWidth - node.scrollLeft);
const documentOverflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

function inTrack(seat) {
  return seat.evaluate((node) => {
    const track = node.closest('#kg-players');
    const bounds = node.getBoundingClientRect();
    const left = track.getBoundingClientRect().left + track.clientLeft;
    return bounds.left >= left - 1 && bounds.right <= left + track.clientWidth + 1;
  });
}

async function sizeOf(seat) {
  return seat.evaluate((node) => {
    const height = (element) => element.getBoundingClientRect().height;
    return {
      seat: height(node),
      track: height(node.closest('#kg-players')),
      slot: height(node.querySelector('.kp-action-slot')),
    };
  });
}

test('Compact Seat zeigt Namen, Zug und Kartenzahl am gemeinsamen UNO-Tisch', async ({ page, browser, app }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  test.setTimeout(60_000);
  const host = 'Charlotte-Magdal';
  await login(page, app, host);
  const table = await openTable(page, app, browser, 'farbenchaos', { guests: ['Ben', 'Cem', 'Dana'], settings: { startAction: false } });
  try {
    const track = page.locator(TRACK);
    await expect(track.locator(SEAT)).toHaveCount(4);
    await startRound(page);
    await drawn(page);

    const { turn, me, players } = await roomState(page);
    const active = seatAt(page, turn);
    await expect(seatAt(page, me).locator('.kp-name')).toHaveText(host);
    await expect(seatAt(page, me)).toHaveClass(/\bme\b/);
    await expect(active.locator('.kp-turn')).toContainText('am Zug');
    await expect(track.locator('.kp-seat-no')).toHaveCount(0);
    for (const player of players.filter((p) => p.inRound)) {
      await expect(seatAt(page, player.id).locator('[data-hand-count]')).toHaveText(String(player.cards));
    }

    const sizes = info.project.use.isMobile ? screens.slice(0, 3) : screens;
    for (const { key, width, height } of sizes) {
      await test.step(key, async () => {
        await resize(page, { width, height });
        await expect(track).toBeVisible();
        await expect(track.locator(`${SEAT}.turn`)).toHaveCount(1);
        await expect(active.locator('.kp-turn')).toBeVisible();
        await expect.poll(() => inTrack(active)).toBe(true);
        expect(await documentOverflow(page)).toBeLessThanOrEqual(1);
      });
    }
  } finally {
    await table.close();
  }
});

test('Compact Seat hält am Handy die Höhe und übersetzt die letzte UNO-Aktion', async ({ page, browser, app }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const table = await openTable(page, app, browser, 'farbenchaos', { guests: ['Ben'], settings: { startAction: false } });
  try {
    await startRound(page);
    await drawn(page);
    const { turn, me } = await roomState(page);
    const actor = turn === me ? page : table.others[0];
    const seat = seatAt(page, turn);
    const action = seat.locator('.kp-act');
    const initialSize = await sizeOf(seat);
    expect(initialSize.slot).toBeGreaterThan(0);

    await expectRoomAction(actor, 'draw');
    await expect(action).toHaveText('zieht');
    // Nach dem Zug ist am anderen Platz „am Zug“ sichtbar. Verglichen wird
    // die Höhe des Platzes, an dem die Meldung tatsächlich eingetroffen ist.
    const shortSize = await sizeOf(seat);
    expect(shortSize.slot).toBeCloseTo(initialSize.slot, 0);
    expect(shortSize.track).toBeCloseTo(initialSize.track, 0);

    await page.evaluate(() => I18n.select('en'));
    await expect(action).toHaveText('draws');
    await expect(page.locator(`${TRACK} ${SEAT}.turn .kp-turn`)).toContainText(/turn/i);
    await page.evaluate(() => I18n.select('de'));
    await expect(action).toHaveText('zieht');

    await expectRoomAction(page, 'gamePause', { paused: true });
    await expect(page.locator('#game-pause-banner')).toBeVisible();
    // Nur den Text einer bereits empfangenen öffentlichen Meldung verlängern.
    // Zug, Spieler, Handkarten und sämtliche übrigen Raumdaten kommen vom Server.
    const long = 'Zieht die letzte Karte vom Nachziehstapel und wartet auf die Bestätigung der Spielleitung.';
    const translated = 'Draws the last card from the pile and waits for confirmation from the table host.';
    await holdStates(page);
    try {
      await page.evaluate(({ id, message }) => {
        const view = structuredClone(lastState);
        view.acts[id] = { ...view.acts[id], ...message };
        current.onState(view);
      }, { id: turn, message: spoken(pair(long, translated)) });
      await expect(action).toHaveText(long);
      await expect(action).toHaveAttribute('title', long);
      const wrapping = await action.evaluate((node) => {
        const text = document.createRange();
        text.selectNodeContents(node);
        const bounds = node.getBoundingClientRect();
        const slot = node.closest('.kp-action-slot').getBoundingClientRect();
        return {
          lines: new Set([...text.getClientRects()].map((rect) => rect.top)).size,
          inside: bounds.top >= slot.top - 1 && bounds.bottom <= slot.bottom + 1 && bounds.right <= slot.right + 1,
        };
      });
      expect(wrapping.lines).toBeGreaterThan(1);
      expect(wrapping.inside).toBe(true);
      const longSize = await sizeOf(seat);
      for (const key of ['seat', 'slot', 'track']) expect(longSize[key]).toBeCloseTo(shortSize[key], 0);

      await page.evaluate(() => I18n.select('en'));
      await expect(action).toHaveText(translated);
      await expect(action).toHaveAttribute('title', translated);
      expect((await sizeOf(seat)).track).toBeCloseTo(shortSize.track, 0);
      await page.evaluate(() => I18n.select('de'));
      await expect(action).toHaveText(long);
    } finally {
      await releaseStates(page);
    }
    await expectRoomAction(page, 'gamePause', { paused: false });
    await expect(page.locator('#game-pause-banner')).toBeHidden();
    expect(await contrastProblems(page, TRACK)).toEqual([]);
  } finally {
    await table.close();
  }
});

test('Compact Seat macht bei Werwolf alle 18 Plätze per Leiste erreichbar', async ({ page, app }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await hostRoom(page, app, 'werwolf', { bots: 8, settings: { revealRole: false } });
  const track = page.locator(TRACK);
  await expect(track.locator(SEAT)).toHaveCount(9);
  for (let i = 9; i < 18; i++) await expectRoomAction(page, 'addBot');
  await expect(track.locator(SEAT)).toHaveCount(18);
  await startRound(page);
  await drawn(page);

  await expect(track).toHaveAttribute('tabindex', '0');
  await expect(track).toHaveAccessibleName(/Mitspieler|Spielerleiste/);
  await expect(track.locator('.bot-difficulty-badge')).toHaveCount(17);
  await expect(track.locator('.kp-seat-no')).toHaveCount(0);
  const labels = await track.locator(SEAT).allTextContents();
  expect(labels.join(' ')).not.toMatch(/Werwolf|Seherin|Hexe|Amor|Jäger|Dorfbewohner/);
  expect(await documentOverflow(page)).toBeLessThanOrEqual(1);

  await track.focus();
  await page.keyboard.press('Home');
  await expect(track).toBeFocused();
  await expect.poll(() => scrollLeft(track)).toBeLessThanOrEqual(1);
  const focusOutline = await track.evaluate((node) => {
    const style = getComputedStyle(node);
    return node.matches(':focus-visible') && !['none', 'hidden'].includes(style.outlineStyle) && parseFloat(style.outlineWidth) > 0;
  });
  expect(focusOutline).toBe(true);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => scrollLeft(track)).toBeGreaterThan(0);
  await page.keyboard.press('End');
  await expect.poll(() => scrollEnd(track)).toBeLessThanOrEqual(1);
  await expect.poll(() => inTrack(track.locator(SEAT).last())).toBe(true);

  await expectRoomAction(page, 'gamePause', { paused: true });
  await expect(page.locator('#game-pause-banner')).toBeVisible();
  await expect(track).toBeFocused();
  await expect.poll(() => scrollEnd(track)).toBeLessThanOrEqual(1);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => scrollEnd(track)).toBeGreaterThan(1);
  await page.keyboard.press('Home');
  await expect.poll(() => scrollLeft(track)).toBeLessThanOrEqual(1);

  if (info.project.use.hasTouch) {
    await expectRoomAction(page, 'gamePause', { paused: false });
    await expect(page.locator('#game-pause-banner')).toBeHidden();
    const bounds = await track.boundingBox();
    await swipe(page, { x: bounds.x + bounds.width * .65, y: bounds.y + bounds.height / 2 }, { dx: -bounds.width * .5 });
    await expect.poll(() => scrollLeft(track)).toBeGreaterThan(1);
  } else {
    await resize(page, { width: 1366, height: 768 });
    await expect(track).toBeHidden();
    await expect(page.locator(`.kt-rail > ${SEAT}`)).toHaveCount(18);
    await expect(page.locator('.kt-rail .kp-seat-no')).toHaveCount(0);
    expect(await documentOverflow(page)).toBeLessThanOrEqual(1);
  }
});

test('Compact Seat behält den öffentlichen Platz nach Reconnect in einer Draw-Poker-Hand', async ({ page, app, browser }) => {
  const table = await openTable(page, app, browser, 'five-card-draw', { guests: ['Ben'] });
  try {
    const guest = table.others[0];
    const { me } = await roomState(guest);
    const number = seatAt(guest, me).locator('.kp-seat-no');
    await expect(number).toHaveCount(0);
    await startRound(page);
    await expect.poll(async () => (await roomState(guest)).phase).toBe('playing');
    const before = await roomState(guest);
    const publicSeat = before.players.find((p) => p.id === me).seat;
    expect(publicSeat).toBeGreaterThanOrEqual(0);
    await expect(number).toHaveAttribute('data-seat-number', String(publicSeat + 1));
    await expect(seatAt(page, me).locator('.kp-seat-no')).toHaveAttribute('data-seat-number', String(publicSeat + 1));

    await guest.reload();
    await expect.poll(() => guest.evaluate(() => lastState?.code)).toBe(table.code);
    const after = await roomState(guest);
    expect(after.me).toBe(me);
    expect(after.g.handKey).toBe(before.g.handKey);
    expect(after.players.find((p) => p.id === me).seat).toBe(publicSeat);
    await expect(number).toHaveAttribute('data-seat-number', String(publicSeat + 1));
  } finally {
    await table.close();
  }
});
