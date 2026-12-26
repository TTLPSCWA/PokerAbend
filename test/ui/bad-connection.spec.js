// RF-15: Jedes Spiel bei schlechter Verbindung. Nachrichten kommen verspätet, die Leitung reißt ab, jemand klickt wild durcheinander, geht zur
// Startseite und zurück und wechselt die Sprache. Danach muss die Seite wieder am Tisch sein und dasselbe zeigen wie frisch geladen.
// Lang laufend, daher nur mit RELEASE_AUDIT=1 und einmal pro Woche (docs/langzeit-qa.md). Gezielte Fälle: lost-answers.spec.js.
import { test, expect } from './helpers.js';
import { GAMES } from '../../games/index.js';
import { seededRandom } from '../../games/bot-strategies/index.js';
import { badLine, reconnectFast } from './bad-line.js';
import { hostRoom } from './table.js';
import { selection } from './long-audit.js';

test.skip(process.env.RELEASE_AUDIT !== '1', 'Lange Prüfung bei schlechter Verbindung; mit RELEASE_AUDIT=1 aktivieren.');
test.describe.configure({ mode: 'parallel' });
test.use({ expectedErrors: /WebSocket|ERR_/, botDelay: '150' });

const SECONDS = 9;
const PEOPLE_ONLY = new Set(['wer-bin-ich', 'kritzelpost', 'bildunterschrift', 'malen-raten', 'meme-duell']); // ohne Computer bleibt es bei der Lobby

/** Mittelpunkte von allem, was man auf dem Tisch oder in einem offenen Dialog antippen kann. Kein Ausgang, keine Leisten, kein Rundenabbruch. */
const targets = (page) => page.evaluate(() => {
  const open = [...document.querySelectorAll('dialog[open], .kg-over')].filter((e) => e.getClientRects().length), out = [];
  const other = '[data-home], [data-end], [data-game-pause], [data-switch-game], [data-kit-panel], [data-panel], [data-help], .nav-btn, .help-btn, a[href], [inert]';
  for (const root of open.length ? open : document.querySelectorAll('#kg-main, #kg-dock, .table-wrap, #dock')) for (const e of root.querySelectorAll('button:not(:disabled), [role=button], input:not([type=hidden]), textarea, select, .kc')) {
    const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (!e.closest(other) && r.width > 4 && r.height > 4 && e.contains(document.elementFromPoint(x, y))) out.push({ x, y, text: e.matches('textarea, input[type=text]') }); // nur was wirklich oben liegt
  }
  return out;
}).catch(() => []); // die Seite lädt gerade neu
/** Was am Tisch gilt und wer wie dasteht. Eigene Auswahl und Ansicht (gewählte Karten, Zoom) gehören nicht dazu, die sind nach dem Laden weg. */
const shown = (page) => page.evaluate(() => {
  const text = (selector) => [...document.querySelectorAll(selector)].filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim());
  const S = lastState;
  const people = (S.players || S.seats).filter(Boolean).map((p) => [p.id, p.seated, p.score ?? p.stack]);
  return { phase: S.phase, started: S.started, round: S.roundNo, turn: S.turnId ?? S.hand?.toAct, paused: S.gamePaused, people, seats: text('#kg-players, #game .seat'), arena: text('.rt-head, .rt-scores') };
});
const backAtTable = (page) => expect.poll(() => page.evaluate(() => typeof socket !== 'undefined' && socket.connected && !!session && !parked && !!lastState && !document.querySelector('#game-root').hidden).catch(() => false), { message: 'wieder am Tisch', timeout: 20_000 }).toBe(true);

for (const [index, id] of Object.keys(GAMES).entries()) if (selection('RELEASE_GAMES')(id)) test(`Schlechte Verbindung ${id}`, async ({ page, app }) => {
  test.setTimeout(90_000);
  const random = seededRandom(701 + index), pick = (list) => list[Math.floor(random() * list.length)], line = await badLine(page);
  const bots = PEOPLE_ONLY.has(id) ? 0 : Math.max(GAMES[id].minPlayers, 2) - 1;
  await hostRoom(page, app, id, { sit: ['poker', 'omaha'].includes(id) ? { seat: 0 } : true, settings: GAMES[id].options?.some((o) => o.key === 'turnTime') ? { turnTime: 0 } : undefined, bots, start: bots > 0 });
  await reconnectFast(page);
  line.random = random; line.delay = 350;
  for (const end = Date.now() + SECONDS * 1000; Date.now() < end;) {
    const x = random();
    if (x < 0.03) await line.cut();
    else if (x < 0.05) { await page.goBack(); await page.waitForTimeout(random() * 300); await page.goForward(); } // bewusst: mal vor, mal nach der Antwort des Servers
    else if (x < 0.07) await page.evaluate(() => I18n.select(I18n.language === 'en' ? 'de' : 'en')).catch(() => {});
    else if (x < 0.15) await page.keyboard.press(pick(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Enter', 'Escape']));
    else {
      const target = pick(await targets(page));
      if (target?.text) { await page.mouse.click(target.x, target.y); await page.keyboard.type('Test'); }
      else if (target) await page.mouse.click(target.x, target.y, { clickCount: random() < 0.2 ? 2 : 1 });
    }
    await page.waitForTimeout(60 + random() * 160); // bewusst: unregelmäßiges Tempo eines ungeduldigen Menschen
  }
  line.delay = 0;
  await backAtTable(page);
  await page.evaluate(() => { for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close(); I18n.select('de'); });
  // In der gemeinsamen Pause verändert sich nichts mehr, der Vergleich mit einer frisch geladenen Seite ist also fair. Nach dem Ende einer Runde ruht der Tisch ohnehin
  // Dreimal nacheinander: Der letzte Klick von oben kann noch unterwegs sein und gleich die nächste Runde starten
  let resting = 0;
  await expect.poll(async () => {
    resting = await page.evaluate(async () => {
      if (lastState.gamePaused || !(lastState.phase === 'playing' || lastState.started)) return true;
      await request('gamePause', { paused: true });
      return false;
    }) ? resting + 1 : 0;
    return resting;
  }, { message: 'Tisch ruht', intervals: [300], timeout: 20_000 }).toBeGreaterThanOrEqual(3);
  const before = await shown(page);
  await page.reload(); await backAtTable(page);
  await expect.poll(() => shown(page)).toEqual(before);
});
