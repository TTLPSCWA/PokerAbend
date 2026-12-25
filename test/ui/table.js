// Ein Tisch mit mehreren echten Browser-Sitzungen: Gastgeber auf der Seite des Tests, jeder Gast in einem eigenen Kontext.
import { BOTS } from '../../games/bots.js';
import { GAMES } from '../../games/index.js';
import { expect, login, openRoomPeer, selectGame } from './helpers.js';
import { expectRoomAction } from './room-action.js';
import { roomState } from './room-state.js';

/** „Animationen reduzieren“ über den echten Schalter in den Einstellungen setzen (vor dem Öffnen eines Tisches). */
export async function calm(page) {
  await page.evaluate(() => { location.hash = '#einstellungen/anzeige'; });
  await page.locator('[data-set="display.calm"]').check();
}

/** Anmelden (falls nötig), Spiel wählen und den Tisch eröffnen. Liefert den Raumcode.
 *  dialog(page) stellt vorher im Host-Dialog etwas ein; settings, sit, bots und start wirken danach über den Server. */
export async function hostRoom(page, app, game, { name, variant, dialog, settings, sit = true, bots = 0, start = false } = {}) {
  if (page.url() === 'about:blank') await login(page, app, name);
  await selectGame(page, game);
  if (variant) await page.locator('#host-variant').selectOption(variant);
  await dialog?.(page);
  await page.locator('#host-form button[type=submit]').click();
  await expect.poll(() => page.evaluate(() => lastState?.game)).toBe(game);
  if (sit) await expectRoomAction(page, 'sit', typeof sit === 'object' ? sit : {});
  if (settings) await expectRoomAction(page, 'settings', settings);
  for (const difficulty of Array.isArray(bots) ? bots : Array(bots).fill()) await expectRoomAction(page, 'addBot', difficulty ? { difficulty } : {});
  if (start) { await expectRoomAction(page, 'start'); await expect.poll(async () => (await roomState(page)).phase).toBe('playing'); }
  return (await roomState(page)).code;
}

/** Voller Tisch für die langen Prüfungen, ohne Zuguhr und noch nicht gestartet: Computer, wo das Spiel welche hat, sonst weitere Browser.
 *  Liefert { others (Seiten der Mitspieler), close() }. */
export async function fullTable(page, app, browser, id, { name = 'Wolfgang', contextOptions } = {}) {
  const game = GAMES[id], contexts = [], others = [], close = async () => { for (const context of contexts) await context.close(); };
  const code = await hostRoom(page, app, id, { name, sit: ['poker', 'omaha'].includes(id) ? { seat: 0 } : true, settings: game.options?.some((o) => o.key === 'turnTime') ? { turnTime: 0 } : undefined });
  try {
    for (let i = 1; i < Math.max(game.minPlayers, Math.min(4, game.maxPlayers || 4)); i++) {
      if (BOTS[id]) await expectRoomAction(page, 'addBot');
      else { const peer = await openRoomPeer(browser, app, { code, name: 'Mitspieler ' + i, contextOptions }); contexts.push(peer.context); others.push(peer.page); }
    }
  } catch (error) { await close(); throw error; }
  return { others, close };
}

/** Der Tisch sieht aus, wie er bleibt: Er ist gezeichnet, sein Erlebnis-Paket und alle Stildateien sind geladen. Vor jedem Vergleich des
 *  Aussehens nötig: lastState kann der Anzeige kurz voraus sein, und ein Erlebnis-Paket kommt erst nach dem ersten Bild. */
export async function drawn(page) {
  await expect.poll(() => page.evaluate(async () => {
    const { EXPERIENCES } = await import('/games/experience-index.js'), { game } = session;
    return !!document.querySelector('#kg .kg-main > *, #game .table-wrap > *') && (!EXPERIENCES.includes(game) || !!window.__experiences?.[game])
      && [...document.querySelectorAll('link[rel=stylesheet]')].every((link) => link.sheet);
  }), { message: 'Tisch fertig gezeichnet' }).toBe(true);
}

/**
 * Der Host eröffnet den Tisch und setzt sich; guests kommen dazu und setzen sich. Eine schon angemeldete Seite beginnt wieder auf der Startseite.
 * Die Zuguhr ist aus, damit kein Automatikzug dazwischenkommt. Liefert { code, pages (Host und Gäste), others (Gäste), add(name, mode), close() };
 * close() meldet auch Seitenfehler der Gäste.
 */
export async function openTable(page, app, browser, game, { guests = [], settings, sit = {}, reduced = false, contextOptions = { viewport: page.viewportSize() || undefined } } = {}) {
  if (page.url() === 'about:blank') await login(page, app);
  else { await page.goto(app.url); await expect(page.locator('#hub')).toBeVisible(); }
  if (reduced) await calm(page);
  const code = await hostRoom(page, app, game, { sit, settings: { turnTime: 0, ...settings } }), contexts = [], errors = [], others = [];
  await expect(page.locator(`[data-scene="${game}"]`)).toBeVisible();
  const close = async () => { for (const context of contexts) await context.close(); expect.soft(errors, 'Seitenfehler der Gäste').toEqual([]); };
  const add = async (name, mode = 'sit') => {
    const { page: other, context } = await openRoomPeer(browser, app, { code, name, mode, contextOptions, onPageError: (error) => errors.push(`${name}: ${error.message}`) });
    contexts.push(context); if (mode === 'sit') others.push(other);
    return other;
  };
  try {
    for (const name of guests) await add(name);
    if (guests.length) await expect.poll(async () => (await roomState(page)).players.filter((p) => p.seated).length).toBe(1 + guests.length);
  } catch (error) { await close(); throw error; }
  return { code, others, pages: [page, ...others], add, close };
}

/** Der Host wechselt das Spiel. Die Seite lädt dabei neu, oft noch vor der Bestätigung; danach ist sie im neuen Spiel. */
export async function switchGame(page, game) {
  await page.evaluate((game) => send('switchGame', { game }), game).catch(() => {});
  await expect.poll(() => page.evaluate(() => (typeof lastState === 'undefined' ? null : lastState?.game)).catch(() => null), { message: `Wechsel zu ${game}`, timeout: 20_000 }).toBe(game);
  await page.waitForLoadState('load');
}

/** Zuschauer in eigenem Kontext; liefert die Seite und eine Aufräumfunktion. */
export async function watch(page, app, browser, name = 'Zuschauer') {
  const { code } = await roomState(page);
  const { page: watcher, context } = await openRoomPeer(browser, app, { code, name, mode: 'watch', contextOptions: { viewport: page.viewportSize() || undefined } });
  return { watcher, close: () => context.close() };
}

/** Reihum ziehen: act(seite, n) handelt für den, der am Zug ist. Danach muss der Zug auf jeder Seite gewechselt haben oder die Runde vorbei sein. */
export async function takeTurns(pages, count, act) {
  const ids = await Promise.all(pages.map(async (page) => (await roomState(page)).me));
  for (let n = 0; n < count; n++) {
    const { turn } = await roomState(pages[0]);
    await act(pages[ids.indexOf(turn)], n);
    for (const page of pages) await page.waitForFunction((turn) => lastState.turnId !== turn || lastState.phase !== 'playing', turn);
  }
}
/** Vier gewinnt zu zweit bis zum Sieg dessen, der beginnt: er wirft viermal links, der andere daneben. */
export const winFourInARow = (pages) => takeTurns(pages, 7, (page, n) => expectRoomAction(page, 'drop', { col: n % 2 }));
