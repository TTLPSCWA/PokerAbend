// Individuelle Spielwelten (P1-Pakete der visuellen Roadmap): echte Räume mit Bots, alle erreichbaren Zustände, sechs Größen, kein seitliches Überlaufen.
// Screenshots: VIS_P1_CAPTURE=1 legt sie dauerhaft unter docs/design/screenshots/<spiel>/ ab, sonst nur im Testordner.
import { test, expect, login, selectGame } from './helpers.js';
import { mkdirSync } from 'node:fs';
// Zentraler Sende-Helfer: prüft die Antwort (ok) mit Ereignisname und Fehlertext.
import { emit } from './card-ux-helpers.js';

const VIEWPORTS = [[1920, 1080], [1440, 900], [768, 1024], [390, 844], [360, 800], [900, 450]];
const state = (page) => page.evaluate(() => ({ phase: lastState.phase ?? (lastState.started ? 'playing' : 'lobby'), turn: lastState.turnId, me: lastState.you.id, g: lastState.g, players: lastState.players }));
const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);
// Zustandsbasiertes Warten statt fester Pausen: mark() merkt den aktuellen Serverzustand (lastState wird je Sendung ersetzt).
const mark = (page) => page.evaluate(() => { window.__visSeen = lastState; window.__visSeenAt = performance.now(); });
// Nach einer eigenen Serveraktion muss ein neuer Zustand ankommen (sonst schlägt der Test fehl).
const nextState = (page, timeout = 5000) => page.waitForFunction(() => lastState !== window.__visSeen, null, { timeout });
// Eigene Aktion: liefert sie true (Klick erfolgt), muss danach ein neuer Serverzustand ankommen.
const acted = async (page, action) => { await mark(page); if (await action()) await nextState(page); };
// Takt für Schleifen: nächster Serverzustand (Bot-Zug, Timer, eigene Aktion) oder spätestens nach `ms` erneut prüfen.
const nextTick = (page, ms = 2000) => page.waitForFunction((ms) => lastState !== window.__visSeen || performance.now() - window.__visSeenAt > ms, ms);
// Ruhiges Bild für Aufnahmen: kurze, endliche Übergänge sind beendet (Endlos- und lange Zeitbalken-Animationen zählen nicht).
// Höchstens 3 s: die Aufnahmen sind kein Prüfkriterium, und laufend neu gesendete Zustände dürfen den Test nicht blockieren.
const calm = async (page) => {
  const t0 = await page.evaluate(() => performance.now());
  await page.waitForFunction((t0) => performance.now() - t0 > 3000 || document.getAnimations().every((a) => { const t = a.effect?.getComputedTiming?.(); return a.playState !== 'running' || !t || !Number.isFinite(t.endTime) || t.endTime > 3000; }), t0);
};
// Klick, der gelingen muss, sobald das Element vorhanden ist (Fehler werden nicht verschluckt).
const clickIf = async (page, selector) => { const l = page.locator(selector).first(); if (!(await l.count())) return false; await l.click(); return true; };
// Echtzeitspiele: erst wenn die Spielschleife läuft (Countdown vorbei, Zustand mit Takt > 0), zählt eine Taste.
const realtimeKey = async (page, key) => {
  await expect.poll(() => page.evaluate(() => lastState.g?.tick || 0)).toBeGreaterThan(0);
  await page.keyboard.press(key);
};
// Spiele ohne eigenen Zug für die Aufnahme „waiting“: nur das ruhige Bild (calm im Testablauf).
const noAction = async () => {};
// Ergebnisfenster muss vollständig im Bild liegen und darf nicht hinter/unter der Aktionsleiste stecken.
const resultClear = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' ? r : null; };
  const cards = [...document.querySelectorAll('.kg-over-card, #game > [data-result-stage]')].map(vis).filter(Boolean);
  const docks = [...document.querySelectorAll('#kg-dock, #dock')].map(vis).filter(Boolean);
  const problems = [];
  for (const c of cards) {
    if (c.top < -1 || c.bottom > innerHeight + 1 || c.left < -1 || c.right > innerWidth + 1) problems.push(`außerhalb ${JSON.stringify([c.left, c.top, c.right, c.bottom].map(Math.round))}`);
    for (const d of docks) if (c.bottom > d.top + 1 && c.top < d.bottom - 1 && c.right > d.left && c.left < d.right) problems.push(`überlappt Leiste ${Math.round(c.bottom - d.top)}px`);
  }
  return { cards: cards.length, problems };
});
// Hilfen für die Wege bis zum Ergebnis: der Mensch handelt über die echte Oberfläche, Bots über den Server
async function loop(page, step, max = 400) {
  const until = Date.now() + 150000;
  for (let i = 0; i < max && Date.now() < until; i++) {
    const s = await state(page); if (s.phase !== 'playing') return;
    await mark(page);
    // bewusst ohne Abbruch: Schaltflächen verschwinden, sobald Bots oder Timer weiterschalten; das Ende prüft danach expect.poll auf „over“.
    await step(s).catch(() => {});
    await nextTick(page);
  }
}
// Je Spiel: Bots (zusätzlich zum Menschen), Einstellungen, eine eigene Aktion für „nach dem Zug“ und – wo schnell erreichbar – der Weg bis zum Ergebnis
const GAMES = {
  chicago: {
    bots: 2, settings: { turnTime: 0 }, scene: '.ch-stage',
    async act(page) { await page.locator('[data-g=throw]').click(); await expect.poll(() => state(page).then((s) => Object.keys(s.g.rolled).length)).toBeGreaterThan(0); },
    async finish(page) { await loop(page, async (s) => { if (s.turn === s.me && await page.locator('[data-g=throw]').count()) await page.locator('[data-g=throw]').click({ timeout: 2000 }); }, 300); },
  },
};
const answer = async (page, text) => {
  const input = page.locator('#pk-in'); if (!(await input.count())) return false;
  await mark(page); await input.fill(text); await page.locator('form[data-pk] button[type=submit]').click(); await nextState(page); return true;
};
const myTurn = (page) => expect.poll(() => state(page).then((s) => s.turn === s.me), { timeout: 30000 }).toBe(true);
const lastTurn = async (page, ms = 30000) => { await expect.poll(() => state(page).then((s) => s.turn === s.me || s.phase !== 'playing'), { timeout: ms }).toBe(true); };
// Nur für die Takt-Schleifen bis zum Ergebnis: Klick, falls noch möglich (bewusst nachsichtig, siehe loop).
const tryClick = async (page, selector, timeout = 1500) => { const l = page.locator(selector).first(); if (await l.count()) { await l.click({ timeout }).catch(() => {}); return true; } return false; };
Object.assign(GAMES, {
  'tickendes-paket': {
    bots: 2, settings: { turnTime: 0, rounds: 1 }, scene: '.tp-stage',
    async act(page) { const input = page.locator('#tp-in'); if (await input.count()) { const letter = await page.evaluate(() => lastState.g.prompt.letter); await acted(page, async () => { await input.fill(letter + 'aaa'); await page.locator('form[data-tp] button[type=submit]').click(); return true; }); } },
  },
  wuerfelduell: {
    bots: 2, settings: { turnTime: 0, health: 5 }, scene: '.wd-stage',
    async act(page) { await acted(page, async () => { await page.locator('[data-g=wd-attack]').first().click(); return true; }); },
    async finish(page) { await loop(page, async (s) => { if (s.turn === s.me && await page.locator('[data-g=wd-attack]').count()) await page.locator('[data-g=wd-attack]').first().click({ timeout: 1500 }); }); },
  },
  wuerfelpoker: {
    bots: 2, settings: { turnTime: 0, strikes: 1 }, scene: '.wp-stage',
    async act(page) { await acted(page, async () => { await page.locator('[data-g=throw]').click(); return true; }); await page.locator('[data-g=keep]').first().click(); },
  },
  mogeln: {
    bots: 2, settings: { turnTime: 0 }, scene: '.mg-stage',
    async act(page) { await myTurn(page); await page.locator('[data-g=pick]:not([disabled])').last().click(); await acted(page, async () => { await page.locator('[data-g=play]').click(); return true; }); },
  },
  pfeilfieber: {
    bots: 1, settings: { turnTime: 0, rounds: 1, writeSecs: 20 }, scene: '.pf-wrap', watchScene: '[data-scene=pfeilfieber]',
    // Eingaben bleiben bis zum Rundenende auf dem Gerät (keine Serversendung); die Bühne zeichnet sofort neu.
    async act(page) { for (const k of ['ArrowUp', 'ArrowLeft']) { await page.keyboard.press(k); } },
  },
  schaetzmeister: {
    bots: 2, settings: { turnTime: 0, rounds: 1, writeSecs: 20 }, scene: '.sm-card',
    async act(page) { await answer(page, '42'); },
    async finish(page) { await loop(page, async () => {}, 600); },
  },
  shutthebox: {
    bots: 1, settings: { turnTime: 0, rounds: 1 }, scene: '.sb-table',
    async act(page) { await myTurn(page); await acted(page, async () => { await page.locator('[data-g=roll]').first().click(); return true; }); await clickIf(page, '[data-g=flap]:not([disabled])'); },
    async finish(page) { await loop(page, async (s) => { if (s.turn !== s.me) return; const q = (x) => page.locator(x); if (await q('[data-g=roll]').count()) await q('[data-g=roll]').first().click({ timeout: 1500 }); else if (await q('[data-g=close]:not([disabled])').count()) await q('[data-g=close]').click({ timeout: 1500 }); else await q('[data-g=flap]:not(.sel):not([disabled])').first().click({ timeout: 1500 }); }, 600); },
  },
  'gedaechtnis-kueche': {
    bots: 1, settings: { turnTime: 0, rounds: 1, writeSecs: 20 }, scene: '.gk-stage', watchScene: '[data-scene=gedaechtnis-kueche]',
    act: noAction,
    async finish(page) { await loop(page, async () => { if (await page.locator('[data-g=gk-tap]').count()) await page.locator('[data-g=gk-tap]').first().click({ timeout: 1000 }); }, 600); },
  },
  maumau: {
    bots: 2, settings: { turnTime: 0 }, scene: '.kg-piles',
    async act(page) {
      await myTurn(page);
      await acted(page, async () => {
        const card = page.locator('[data-g=card].can').last();
        if (!(await card.count())) { await page.locator('[data-g=draw]').click(); return true; }
        // Antippen spielt die Karte direkt aus; ein Bube fragt vorher nach dem Wunsch.
        await card.click();
        const wish = page.locator('[data-g=wish]').first(); if (await wish.count()) await wish.click();
        return true;
      });
    },
  },
  werhatdasgesagt: {
    bots: 2, settings: { turnTime: 0, rounds: 1, writeSecs: 20, voteSecs: 20 }, scene: '.pk-q',
    async act(page) { await answer(page, 'Pizza mit Ananas'); },
    async finish(page) { await loop(page, async () => { const g = page.locator('[data-g=wh-guess]'); if (await g.count()) await g.first().click({ timeout: 1000 }); }, 600); },
  },
});

// ---- P2 (erste Hälfte): 16 weitere Spielwelten ----
Object.assign(GAMES, {
  domino: {
    bots: 2, settings: { turnTime: 0 }, scene: '.dn-stage',
    async act(page) { await lastTurn(page); await acted(page, async () => { if (await clickIf(page, '.dn-hand .dn-tile.can')) { await clickIf(page, '[data-g=side]'); return true; } return clickIf(page, '[data-g=draw],[data-g=pass]'); }); },
    async finish(page) { await loop(page, async (s) => { if (s.turn !== s.me) return; if (await tryClick(page, '[data-g=side]')) return; if (await tryClick(page, '.dn-hand .dn-tile.can')) return; await tryClick(page, '[data-g=draw],[data-g=pass]'); }, 700); },
  },
  luegenwuerfel: {
    bots: 2, settings: { turnTime: 0, dice: 1 }, scene: '.lw-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=bid]')); },
    async finish(page) { await loop(page, async (s) => { if (s.turn !== s.me) return; if (!(await tryClick(page, '[data-g=doubt]'))) await tryClick(page, '[data-g=bid]'); }, 600); },
  },
  maexchen: {
    bots: 2, settings: { turnTime: 0, lives: 1 }, scene: '.mx-table',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=roll]')); await clickIf(page, '[data-g=lift]'); },
  },
  praesident: {
    bots: 3, settings: { turnTime: 0 }, scene: '.pr-stage',
    async act(page) { await lastTurn(page); await clickIf(page, '[data-g=pick]'); await acted(page, async () => (await clickIf(page, '[data-g=play]:not([disabled])')) || clickIf(page, '[data-g=pass]')); },
  },
  schlagfertig: {
    bots: 2, settings: { turnTime: 0, rounds: 1, writeSecs: 20, voteSecs: 20 }, scene: '.pk-q', watchScene: '[data-scene=schlagfertig]',
    async act(page) { await answer(page, 'Ein sehr schlagfertiger Gedanke'); },
    async finish(page) { await loop(page, async () => { await answer(page, 'Noch eine Pointe'); await tryClick(page, '[data-g=sl-vote]:not([disabled])'); await tryClick(page, '[data-g=sl-confirm]:not([disabled])'); }, 700); },
  },
  schwimmen: {
    bots: 2, settings: { turnTime: 0, lives: 3 }, scene: '.sw-stage',
    async act(page) { await lastTurn(page); await acted(page, async () => (await clickIf(page, '[data-g=knock]:not([disabled])')) || clickIf(page, '[data-g=pass]:not([disabled])')); },
  },
  sortierstation: {
    bots: 1, settings: { turnTime: 0, rounds: 1, writeSecs: 120 }, scene: '.ss-stage', watchScene: '[data-scene=sortierstation]',
    // Die Kiste wird erst auf dem Gerät gewählt (keine Serversendung).
    async act(page) { await expect(page.locator('.ss-box').first()).toBeVisible(); await page.locator('.ss-box').first().click(); },
    async finish(page) { await loop(page, async () => { await tryClick(page, '.ss-box', 800); }, 900); },
  },
  viergewinnt: {
    bots: 1, settings: { turnTime: 0 }, scene: '.vg-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, 'button.vg-col')); },
    async finish(page) { await loop(page, async (s) => { if (s.turn === s.me) await tryClick(page, 'button.vg-col'); }, 400); },
  },
  zahlenzoo: {
    bots: 1, settings: { turnTime: 0, rounds: 1 }, scene: '[data-scene=zahlenzoo]',
    act: noAction,
    async finish(page) { await loop(page, async () => { await answer(page, '3'); }, 700); },
  },
  reversi: {
    bots: 1, settings: { turnTime: 0 }, scene: '.rv-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '.rv-cell.can')); },
    async finish(page) { await loop(page, async (s) => { if (s.turn === s.me) await tryClick(page, '.rv-cell.can'); }, 500); },
  },
  schocken: {
    bots: 2, settings: { turnTime: 0 }, scene: '.sc-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=roll]')); },
  },
  zehntausend: {
    bots: 2, settings: { turnTime: 0, target: 2000 }, scene: '.zt-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=roll]')); },
  },
  dame: {
    bots: 1, settings: { turnTime: 0 }, scene: '.dm-stage',
    async act(page) { await lastTurn(page); await clickIf(page, '.dm-cell.can'); await acted(page, () => clickIf(page, '.dm-cell.can .dm-hint')); },
  },
  hex: {
    bots: 1, settings: { turnTime: 0, size: '9', swap: true }, scene: '.hx-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '.hx-cell:not(.blue):not(.red)')); },
    async finish(page) { await loop(page, async (s) => { if (s.turn === s.me) { const free = page.locator('.hx-cell:not(.blue):not(.red)'); const n = await free.count(); if (n) await free.nth(Math.floor(n / 2)).click({ timeout: 1200 }); } }, 700); },
  },
  kniffel: {
    bots: 1, settings: { turnTime: 0 }, scene: '.kn-stage',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=roll]')); },
  },
  kritzelpost: {
    bots: 0, humans: 2, settings: { rounds: 1, writeSecs: 20 }, scene: '[data-scene=kritzelpost]',
    async act(page) { await page.locator('#pk-in').fill('Ein Hund auf dem Mond'); },
  },
});

// ---- P2 (zweite Hälfte) und P3 ----
// relaxed: Spiele mit eigener, intern scrollbarer Tischgeometrie (Poker, Monopoly) – Aufnahme in allen Größen, aber ohne Passform-Prüfung (dafür gibt es die eigenen Specs).
// Poker/Omaha: erst handeln, wenn die eigene Aktionsleiste da ist (die Bots vor dem Menschen sind zuerst dran).
const pokerAct = async (page) => { const act = page.locator('[data-act=call],[data-act=check]').first(); await expect(act).toBeVisible({ timeout: 15000 }); await acted(page, async () => { await act.click(); return true; }); };
Object.assign(GAMES, {
  bildunterschrift: { bots: 0, humans: 2, settings: { rounds: 1, writeSecs: 20 }, scene: '[data-scene=bildunterschrift]', act: noAction },
  'malen-raten': { bots: 0, humans: 2, settings: { rounds: 1, writeSecs: 20 }, scene: '[data-scene=malen-raten]', act: noAction },
  'wer-bin-ich': { bots: 0, humans: 2, settings: { turnTime: 0 }, scene: '.wb-stage', act: noAction },
  kronenjagd: { bots: 1, settings: {}, scene: '#rt-canvas', async act(page) { await realtimeKey(page, 'ArrowRight'); } },
  'laser-huepfer': { bots: 1, settings: {}, scene: '#rt-canvas', async act(page) { await realtimeKey(page, 'ArrowRight'); } },
  broeckelboden: { bots: 3, settings: { playSecs: 20 }, scene: '#rt-canvas', async act(page) { await realtimeKey(page, 'ArrowLeft'); } },
  'sechs-nimmt': { bots: 2, settings: { turnTime: 0 }, scene: '.sn-table', async act(page) { await acted(page, () => clickIf(page, '[data-g=choose]:not([disabled])')); } },
  durak: { bots: 1, settings: { turnTime: 0 }, scene: '.du-wrap', async act(page) { await lastTurn(page); await clickIf(page, '.kg-hand .kc:not([disabled])'); await acted(page, () => clickIf(page, '[data-g=attack]')); } },
  muehle: { bots: 1, settings: { turnTime: 0 }, scene: '.mu-stage', async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '.mu-pt.can')); } },
  huetchen: { bots: 1, settings: { turnTime: 0 }, scene: '.hb-stage', async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=roll]')); await acted(page, () => clickIf(page, '[data-g=pick]')); } },
  schiffe: { bots: 1, settings: { turnTime: 0 }, scene: '.sv-stage', async act(page) { await clickIf(page, '[data-g=random]'); await acted(page, () => clickIf(page, '[data-g=ready]')); } }, // Zufallsaufstellung bleibt bis „Bereit“ auf dem Gerät
  werwolf: { bots: 5, settings: { turnTime: 0 }, scene: '.ww-village', act: noAction },
  blackjack: { bots: 2, settings: { turnTime: 0 }, scene: '.bj-table', async act(page) { await acted(page, () => clickIf(page, '[data-g=bet]')); } },
  'monopoly-deal': { bots: 2, settings: { turnTime: 0 }, scene: '.md-table', async act(page) { await lastTurn(page); await clickIf(page, '[data-g=card]'); } }, // die Karte öffnet zuerst die Auswahl auf dem Gerät
  poker: { relaxed: true, sit: { seat: 0 }, help: '[data-help]', bots: 2, settings: {}, scene: '.table', act: pokerAct },
  omaha: { relaxed: true, sit: { seat: 0 }, help: '[data-help]', bots: 2, settings: {}, scene: '.table', act: pokerAct },
  'spiel-des-lebens': { bots: 1, settings: { turnTime: 0 }, scene: '.life-table', async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=spin]')); } },
  monopoly: { relaxed: true, bots: 1, settings: { turnTime: 0 }, scene: '.mo-board', act: noAction },
  'risiko-wuerfeln': {
    bots: 2, settings: { turnTime: 0, target: 40 }, scene: '.risk-table',
    async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=risk-roll]')); },
    async finish(page) { await loop(page, async (s) => { if (s.turn !== s.me) return; if (s.g.pot >= 8 && await tryClick(page, '[data-g=risk-bank]:not([disabled])')) return; await tryClick(page, '[data-g=risk-roll]:not([disabled])'); }, 800); },
  },
  'story-chaos': { bots: 2, settings: { turnTime: 0 }, scene: '.story-table', async act(page) { await lastTurn(page, 20000); await answer(page, 'Es war einmal ein Pinguin'); } },
  zahlenreihe: { bots: 2, settings: { turnTime: 0, rounds: 1 }, scene: '.sequence-question', async act(page) { await answer(page, '5'); } },
  wuerfeljagd: { bots: 2, settings: { turnTime: 0, rounds: 1 }, scene: '.dg-target', async act(page) { await acted(page, () => clickIf(page, '[data-g=hunt-roll]')); } },
  monsterwuerfel: { bots: 1, settings: { turnTime: 0 }, scene: '.dg-health', async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=monster-roll]')); } },
  'wuerfel-auktion': { bots: 2, settings: { turnTime: 0 }, scene: '.pk-q', async act(page) { await answer(page, '3'); } },
});
// ---- after_gameplay: Skat und Doppelkopf (die übrigen Pakete haben eigene Specs: visual-solo, gebietskampf, staedtehandel) ----
Object.assign(GAMES, {
  skat: { bots: 2, settings: { turnTime: 0 }, scene: '.sk-world', async act(page) { await lastTurn(page); await acted(page, async () => (await clickIf(page, '[data-g=sk-pass]')) || clickIf(page, '[data-g=sk-hold]')); } },
  doppelkopf: { bots: 3, settings: { turnTime: 0 }, scene: '.dk-world', async act(page) { await lastTurn(page); await acted(page, () => clickIf(page, '[data-g=dk-reserve][data-choice=healthy]')); } },
});
const only = process.env.VIS_P1_ONLY ? process.env.VIS_P1_ONLY.split(',') : Object.keys(GAMES);

// Klicks, die gelingen müssen, scheitern nach 15 s mit klarer Meldung statt erst am Testende (420 s).
test.use({ createLimit: '100', actionTimeout: 15000 });
for (const id of only) {
  const cfg = GAMES[id];
  test(`${id}: Spielwelt – Lobby, eigene Aktion, Zuschauer, Pause, Wiederverbindung, Ergebnis, Englisch und sechs Größen`, async ({ page, app, browser }, info) => {
    test.setTimeout(420000);
    const shot = async (p, name) => {
      let path = info.outputPath(`${id}-${name}.jpg`);
      if (process.env.VIS_P1_CAPTURE === '1') { const dir = `docs/design/screenshots/${id}`; mkdirSync(dir, { recursive: true }); path = `${dir}/${info.project.name}-${name}.jpg`; }
      await p.screenshot({ path, fullPage: true, type: 'jpeg', quality: 70 }); // JPEG: kleine Dateien im Repository
    };
    await login(page, app); await selectGame(page, id);
    await page.locator('#host-form button[type=submit]').click();
    await expect(page.locator('[data-scene]')).toHaveAttribute('data-scene', id);
    await shot(page, 'lobby');
    await emit(page, 'sit', cfg.sit || {});
    for (let i = 0; i < cfg.bots; i++) await emit(page, 'addBot');
    // Spiele ohne Computerspieler (z. B. Kritzelpost): weitere echte Mitspieler in eigenen Kontexten
    const guestContexts = [];
    // Gastkontexte schließen, auch wenn der Test unterwegs scheitert
    try {
      for (let i = 0; i < (cfg.humans || 0); i++) {
        const gc = await browser.newContext({ viewport: page.viewportSize() || undefined }); guestContexts.push(gc);
        const gp = await gc.newPage(); await login(gp, app, `Gast${i + 1}`);
        await gp.evaluate((c) => joinAndEnter(c, 'sit'), await page.evaluate(() => lastState.code));
      }
      if (cfg.humans) await expect.poll(() => page.evaluate(() => lastState.players.filter((p) => p.seated).length)).toBe(1 + cfg.humans);
      await emit(page, 'settings', cfg.settings);
      await emit(page, 'start');
      await expect.poll(() => state(page).then((s) => s.phase)).toBe('playing');
      await expect(page.locator(cfg.scene)).toBeVisible();
      await shot(page, 'own-action');
      // Zuschauer sieht dieselbe öffentliche Darstellung ohne Aktionen
      const code = await page.evaluate(() => lastState.code), context = await browser.newContext({ viewport: page.viewportSize() || undefined });
      try {
        const watcher = await context.newPage(); await login(watcher, app, 'Zuschauer'); await watcher.evaluate((c) => joinAndEnter(c, 'watch'), code);
        await expect(watcher.locator(cfg.watchScene || cfg.scene)).toBeVisible(); await shot(watcher, 'spectator');
      } finally { await context.close(); }
      if (cfg.act) { await cfg.act(page); await calm(page); await shot(page, 'waiting'); }
      await emit(page, 'gamePause', { paused: true }); await shot(page, 'paused');
      await emit(page, 'gamePause', { paused: false });
      await page.reload(); await expect(page.locator(cfg.scene)).toBeVisible(); await shot(page, 'reconnect');
      if (info.project.name === 'desktop') for (const [width, height] of VIEWPORTS) {
        await page.setViewportSize({ width, height });
        if (!cfg.relaxed) {
          // Solo scenes can replace their DOM between handle resolution and boundingBox().
          let bounds;
          const label = `${id} ${width}x${height} nach Reconnect`;
          await expect.poll(async () => {
            bounds = await page.evaluate(selector => {
              const scene = document.querySelector(selector);
              if (!scene) return null;
              const { left, right, width, height } = scene.getBoundingClientRect();
              if (width <= 0 || height <= 0 || getComputedStyle(scene).visibility !== 'visible') return null;
              return { left, right, fitsViewport: document.documentElement.scrollWidth <= innerWidth + 1 };
            }, cfg.scene);
            return !!bounds;
          }, { message: label + ': sichtbares Spielfeld' }).toBe(true);
          expect(bounds.fitsViewport, label).toBe(true);
          expect(bounds.left, label).toBeGreaterThanOrEqual(-1);
          expect(bounds.right, label).toBeLessThanOrEqual(width + 1);
        }
        await shot(page, `table-${width}x${height}`);
      } else if (!cfg.relaxed) expect(await overflow(page)).toBe(true);

      if (id === 'broeckelboden') {
        // Die Echtzeitrunde endet auch während der Bildschirmaufnahmen.
        // Das Ergebnis über die echte Schließen-Schaltfläche verlassen, bevor die Hilfe geprüft wird.
        await expect.poll(() => state(page).then((s) => s.phase), { timeout: 45000 }).toBe('over');
        const result = page.locator('.kg-over');
        await expect(result).toBeVisible();
        await shot(page, 'result');
        await result.locator('[data-kit=closeResult]').click();
        await expect(result).toBeHidden();
      }
      // Englisch: Kurzregeln im Hilfedialog prüfen.
      await page.evaluate(() => I18n.select('en')); await page.locator(cfg.help || '[data-kit=help]').first().click();
      await expect(page.locator('#help-dlg')).toBeVisible(); await shot(page, 'english-rules'); await page.keyboard.press('Escape');
      if (cfg.finish) { await page.setViewportSize(info.project.name === 'desktop' ? { width: 1440, height: 900 } : page.viewportSize()); await cfg.finish(page); await expect.poll(() => state(page).then((s) => s.phase), { timeout: 60000 }).toBe('over'); await shot(page, 'result');
        await expect.poll(() => resultClear(page).then((r) => r.cards)).toBeGreaterThan(0);
        const clear = await resultClear(page); expect(clear.problems, `${id} Ergebnisfenster`).toEqual([]); }
    } finally { for (const gc of guestContexts) await gc.close(); }
  });
}
