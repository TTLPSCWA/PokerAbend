// Auf den Raumzustand warten statt auf feste Pausen: lastState wird bei jeder Sendung des Servers durch ein neues Objekt ersetzt.
import { expect } from './helpers.js';

/** Stand des Raums, wie ihn die Seite kennt. Poker nennt keine Phase, nur, ob der Abend läuft. */
export const roomState = (page) => page.evaluate(() => ({ code: lastState.code, phase: lastState.phase ?? (lastState.started ? 'playing' : 'lobby'), turn: lastState.turnId, me: lastState.you.id, round: lastState.roundNo, g: lastState.g, players: lastState.players }));

/** Den aktuellen Stand merken. nextState() und nextTick() warten von hier aus. */
export const mark = (page) => page.evaluate(() => { window.__seenState = lastState; window.__seenAt = performance.now(); });
/** Nach einer eigenen Serveraktion muss ein neuer Stand ankommen, sonst scheitert der Test. */
export const nextState = (page, timeout = 5000) => page.waitForFunction(() => lastState !== window.__seenState, null, { timeout });
/** Takt für Schleifen: nächster Stand (Bot-Zug, Uhr, eigene Aktion) oder spätestens nach ms erneut prüfen. */
export const nextTick = (page, ms = 2000) => page.waitForFunction((ms) => lastState !== window.__seenState || performance.now() - window.__seenAt > ms, ms);
/** Dasselbe ab jetzt, wenn vorher kein Stand gemerkt wurde. */
export async function tick(page, ms) { await mark(page); await nextTick(page, ms); }

/** Aktion am Server, danach haben alle Seiten den neuen Stand. Liefert die Antwort; eine Ablehnung ändert nichts. */
export async function forEveryone(pages, action) {
  for (const page of pages) await mark(page);
  const reply = await action();
  if (reply.ok) for (const page of pages) await nextState(page);
  return reply;
}

/** Für reine Darstellungstests: Ab jetzt ersetzt kein Serverstand (Bot-Zug, Uhr, verspätete Verbindungsmeldung) mehr einen gezeigten, erfundenen.
 *  releaseStates() holt den letzten verpassten nach, Neuladen hebt das Anhalten ebenfalls auf. */
export const holdStates = (page) => page.evaluate(() => {
  if (window.__held) return;
  window.__held = { listeners: socket.listeners('state').slice(), missed: null };
  socket.off('state'); socket.on('state', (state) => { window.__held.missed = state; });
});
export const releaseStates = (page) => page.evaluate(() => {
  const { listeners, missed } = window.__held; delete window.__held;
  socket.off('state'); for (const listener of listeners) { socket.on('state', listener); if (missed) listener(missed); }
});

/** Klick, der gelingen muss, sobald es das Element gibt (Fehler werden nicht verschluckt). false: Es gibt keines. */
export async function clickIf(page, selector) {
  const target = page.locator(selector).first();
  if (!(await target.count())) return false;
  await target.click(); return true;
}
/** Eigene Aktion: Liefert action true (geklickt), muss danach ein neuer Stand ankommen. */
export async function acted(page, action) { await mark(page); if (await action()) await nextState(page); }

/**
 * Der Mensch spielt über die echte Oberfläche mit, die Bots antworten über den Server – bis done(stand) gilt.
 * step(stand) handelt höchstens einmal je Spielstand und nur im eigenen Zug; watch(stand) sieht jeden Stand, z. B. für ein Bild.
 */
export async function playAlong(page, { step, done, watch = async () => {}, limit = 900 }) {
  const handled = new Set();
  for (let i = 0; i < limit; i++) {
    await mark(page);
    const s = await roomState(page), tag = `${s.g?.key}:${s.g?.revision}`;
    await watch(s);
    if (s.phase !== 'playing' || done(s)) return s;
    if (s.turn === s.me && !handled.has(tag)) { handled.add(tag); await step(s); } else await nextTick(page);
  }
  throw new Error(`Nach ${limit} Schritten nicht am Ziel`);
}

const budgets = new WeakMap();
/** Vor jeder Aktion langer Partien: Der Server erlaubt je Verbindung 40 Ereignisse auf Vorrat und 8 je Sekunde (server/index.js).
 *  Gewartet wird nur, wenn diese Seite sonst darüber läge. */
export async function pace(page, { stock = 30, perSecond = 7 } = {}) {
  const now = performance.now(), budget = budgets.get(page) || { left: stock, at: now };
  budget.left = Math.min(stock, budget.left + (now - budget.at) * perSecond / 1000); budget.at = now;
  budgets.set(page, budget);
  if (budget.left < 1) await new Promise((resolve) => { setTimeout(resolve, (1 - budget.left) * 1000 / perSecond); });
  budget.left -= 1;
}
/** Knopf drücken, sobald er bedienbar ist. */
export async function press(page, selector) { const button = page.locator(selector).first(); await expect(button).toBeEnabled({ timeout: 5000 }); await button.click(); }
