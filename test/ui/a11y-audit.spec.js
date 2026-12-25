// Barrierefreiheit aller Oberflächen: jeder Spieltisch vor dem Start und in der laufenden Runde, seine Seitenleisten und Themenwelten, Einzelspiele,
// Idle-Spiele, Startseite und Dialoge. Beim Rundgang spielt ein Roboter mit, damit auch spätere Phasen drankommen (Startwert A11Y_SEED). Lang laufend, daher nur mit A11Y_AUDIT=1 und einmal pro Woche (docs/langzeit-qa.md).
// Was gemessen wird, die Ausnahmen und die Grenzen: docs/barrierefreiheit.md
import { test, expect, login, openRoomPeer } from './helpers.js';
import { GAMES, SINGLEPLAYER_GAMES } from '../../games/index.js';
import { themeRegistry } from '../../public/games/theme-worlds/registry.js';
import { seeded } from '../helpers/seeded-random.js';
import { REPEATED, a11yProblems, contrastProblems, redrawProblems } from './a11y-measure.js';
import { settled } from './exp-helpers.js';
import { selection } from './long-audit.js';
import { resize } from './responsive-measure.js';
import { roam } from './roam.js';
import { expectRoomAction, sendRoomAction } from './room-action.js';
import { drawn, hostRoom } from './table.js';

test.skip(process.env.A11Y_AUDIT !== '1', 'Langer Barrierefreiheits-Audit; mit A11Y_AUDIT=1 aktivieren.');
test.describe.configure({ mode: 'parallel' });
const only = selection('A11Y_GAMES');
const humanOnly = new Set(['wer-bin-ich', 'kritzelpost', 'bildunterschrift', 'malen-raten', 'meme-duell']);
const problems = (page, root, where, options) => a11yProblems(page, root, { skipContrast: REPEATED, ...options }).then((list) => list.map((text) => `${where}: ${text}`));

for (const id of Object.keys(GAMES).filter(only)) test(`Tisch ${id}: Tastatur, Namen, Kontrast und Ansagen`, async ({ page, app, browser }, info) => {
  test.setTimeout(240_000);
  const game = GAMES[id], poker = ['poker', 'omaha'].includes(id), size = page.viewportSize(), contexts = [], found = [];
  try {
    const code = await hostRoom(page, app, id, { name: 'Wolfgang-Maximil', sit: poker ? { seat: 0 } : true, settings: game.options?.some((o) => o.key === 'turnTime') ? { turnTime: 0 } : undefined });
    for (let i = 1; i < Math.max(game.minPlayers, Math.min(4, game.maxPlayers || 4)); i++) {
      if (!humanOnly.has(id)) await expectRoomAction(page, 'addBot');
      else contexts.push((await openRoomPeer(browser, app, { code, name: 'Mitspieler ' + i, contextOptions: { ...info.project.use } })).context);
    }
    await drawn(page); await settled(page);
    found.push(...await problems(page, '#game-root', 'vor dem Start'));
    expect((await sendRoomAction(page, 'start'))?.ok, `${id}: gestartet`).toBe(true);
    await settled(page);
    // Wenn es Züge gibt: auf den eigenen warten, dann ist am meisten zu bedienen
    await expect.poll(() => page.evaluate((poker) => (poker ? !!lastState.legal : lastState.phase === 'over' || !lastState.turnId || lastState.turnId === lastState.you.id), poker), { timeout: 15_000 }).toBe(true).catch(() => {});
    await settled(page);
    await page.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); }); // Einladung, Auswahl und Ähnliches
    found.push(...(await redrawProblems(page)).map((text) => `Partie: ${text}`), ...await problems(page, '#game-root', 'Partie'));
    await resize(page, { width: 640, height: 360 });
    found.push(...await problems(page, '#game-root', 'Partie bei 640 × 360', { live: false, motion: false }));
    await resize(page, size);
    // Plätze, die es am Anfang noch nicht gibt: ausgestiegen, ausgeschieden, in der Pause, ohne Verbindung
    for (const state of ['folded', 'out', 'break', 'is-offline']) {
      const mark = (on) => page.evaluate(([state, on]) => { for (const e of document.querySelectorAll('#game-root :is(.seat, .pw-seat, .kp, .ks)')) e.classList.toggle(state, on); }, [state, on]);
      await mark(true); await settled(page);
      found.push(...(await contrastProblems(page, '#game-root', { skip: REPEATED })).map((text) => `Platz „${state}“: ${text}`));
      await mark(false);
    }
    const nav = poker ? 'panel' : 'kitPanel', panel = poker ? '#panel' : '#kg-panel', attribute = poker ? 'data-panel' : 'data-kit-panel';
    for (const name of await page.locator(`#game-root nav [${attribute}]`).evaluateAll((all, nav) => all.filter((e) => e.getClientRects().length).map((e) => e.dataset[nav]), nav)) {
      await page.locator(`#game-root nav [${attribute}=${name}]`).click(); await settled(page);
      found.push(...await problems(page, panel, `Leiste „${name}“`, { live: false, motion: false }));
      await page.keyboard.press('Escape');
    }
  } finally { for (const context of contexts) await context.close(); }
  expect([...new Set(found)], id).toEqual([]);
});

const seed = Number(process.env.A11Y_SEED) || 1;
for (const id of Object.keys(GAMES).filter(only)) test(`Rundgang ${id}: Namen, Tastatur und Kontrast auf jedem neuen Bildschirm`, async ({ page, app, browser }, info) => {
  test.setTimeout(240_000);
  const game = GAMES[id], poker = ['poker', 'omaha'].includes(id), contexts = [], others = [], found = [];
  try {
    const code = await hostRoom(page, app, id, { name: 'Wolfgang', sit: poker ? { seat: 0 } : true, settings: game.options?.some((o) => o.key === 'turnTime') ? { turnTime: 0 } : undefined });
    for (let i = 1; i < Math.max(game.minPlayers, Math.min(4, game.maxPlayers || 4)); i++) {
      if (!humanOnly.has(id)) await expectRoomAction(page, 'addBot');
      else { const peer = await openRoomPeer(browser, app, { code, name: 'Mitspieler ' + i, contextOptions: { ...info.project.use } }); contexts.push(peer.context); others.push(peer.page); }
    }
    expect((await sendRoomAction(page, 'start'))?.ok, `${id}: gestartet`).toBe(true);
    await drawn(page); await settled(page);
    await roam(page, { seconds: 15, random: seeded(seed), others, onScreen: async (root) => { found.push(...await problems(page, root, 'Rundgang', { live: false, motion: false })); } });
  } finally { for (const context of contexts) await context.close(); }
  expect([...new Set(found)], `${id}, A11Y_SEED=${seed}`).toEqual([]);
});

for (const id of Object.keys(GAMES).filter((id) => only(id) && themeRegistry().worldsForGame(id).length)) test(`Themenwelten ${id}: Kontrast`, async ({ page, app }) => {
  test.setTimeout(240_000);
  const game = GAMES[id], poker = ['poker', 'omaha'].includes(id), found = [];
  await hostRoom(page, app, id, { name: 'Wolfgang-Maximil', sit: poker ? { seat: 0 } : true, bots: Math.max(game.minPlayers, Math.min(4, game.maxPlayers || 4)) - 1, settings: game.options?.some((o) => o.key === 'turnTime') ? { turnTime: 0 } : undefined, start: true });
  await drawn(page);
  for (const { id: world } of themeRegistry().worldsForGame(id)) {
    await expectRoomAction(page, 'setCardWorld', { world });
    await expect.poll(() => page.evaluate(() => lastState.cardWorld)).toBe(world); await settled(page);
    // Oben und unten auf der Seite: Am Handy passt nicht alles auf einen Bildschirm
    for (const end of [false, true]) {
      await page.evaluate((end) => { for (const e of document.querySelectorAll('html, #game-root, #game-root *')) if (e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'hidden') e.scrollTop = end ? e.scrollHeight : 0; }, end);
      found.push(...(await contrastProblems(page, '#game-root', { skip: REPEATED })).map((text) => `${world}: ${text}`));
    }
  }
  expect([...new Set(found)], id).toEqual([]);
});

for (const id of Object.keys(SINGLEPLAYER_GAMES).filter(only)) test(`Einzelspiel ${id}: Tastatur, Namen, Kontrast und Ansagen`, async ({ page, app }) => {
  test.setTimeout(120_000);
  await login(page, app);
  await page.evaluate((id) => { location.hash = '#solo/' + id; }, id);
  await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible(); await settled(page);
  const found = await problems(page, '#hub', 'Einstellungen'), start = page.locator('[data-setup] button[type=submit]');
  if (await start.count()) { await start.click(); await expect(start).toHaveCount(0); }
  await settled(page);
  found.push(...await problems(page, '#hub', 'Partie'));
  expect([...new Set(found)], id).toEqual([]);
});

for (const [id, flag, start] of [['spielhalle', 'idleHall', 'Spiel starten'], ['studio', 'idleStudio', 'Studio starten'], ['factory', 'idleFactory', 'Fabrik starten']].filter(([id]) => only(id))) test.describe(() => {
  test.use({ [flag]: true });
  test(`Idle ${id}: Tastatur, Namen, Kontrast und Ansagen`, async ({ page, app }) => {
    test.setTimeout(120_000);
    await login(page, app);
    await page.evaluate(() => { location.hash = '#spiele/idle'; });
    await page.locator(`li[data-id="${id}"] a`).first().click();
    const button = page.getByRole('button', { name: start, exact: true });
    await button.click({ timeout: 15_000 }); await expect(button).toHaveCount(0); await settled(page);
    expect(await problems(page, '#hub', 'Partie'), id).toEqual([]);
  });
});

test('Startseite, Navigation und Dialoge: Tastatur, Namen, Kontrast und Ansagen', async ({ page, app }) => {
  test.setTimeout(240_000);
  await page.goto(app.url); await settled(page);
  const found = await problems(page, 'body', 'Anmeldung');
  await login(page, app);
  for (const hash of ['#start', '#spiele', '#spiele/karten', '#spiele/einzelspieler', '#spiele/idle', '#tische', '#bestenliste', '#tickets', '#planung', '#rueckblick', '#roadmap', '#einstellungen', ...['anzeige', 'bedienung', 'hub', 'ton', 'datenschutz', 'daten'].map((part) => '#einstellungen/' + part)]) {
    await page.evaluate((hash) => { location.hash = hash; }, hash); await expect(page.locator('#hub-main > *').first()).toBeVisible(); await settled(page);
    found.push(...await problems(page, '#hub', hash));
  }
  await page.evaluate(() => { location.hash = '#spiele'; });
  await page.locator('[data-host=poker]').first().click(); await expect(page.locator('#host-dlg')).toBeVisible(); await settled(page);
  found.push(...await problems(page, '#host-dlg', 'Tisch eröffnen', { live: false }));
  await page.keyboard.press('Escape');
  await page.locator('#profile-chip, #profile-avatar').locator('visible=true').first().click(); await expect(page.locator('#profile-dlg')).toBeVisible(); await settled(page);
  found.push(...await problems(page, '#profile-dlg', 'Profil', { live: false }));
  expect([...new Set(found)]).toEqual([]);
});
