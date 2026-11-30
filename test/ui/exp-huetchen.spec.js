// EXP-007 Mensch ärgere Dich nicht: Würfel, hüpfende Figuren, Rauswurf im Bogen, drei Sechsen als Highlight.
import { test, expect, expectSound, expectNoLeak, waitForServerView } from './helpers.js';
import { openTable, watch, ok, send, soundLog, sounds, evidence, recordAnimations, animations, expectOnlyTransformOpacity, smoothReplay, fpsEvidence, settled } from './exp-helpers.js';

const turnPage = async (pages) => { for (const p of pages) if (await p.evaluate(() => lastState.turnId === lastState.you.id)) return p; return null; };
// Würfelt reihum, bis jemand eine Figur ziehen darf, und zieht sie. Liefert die Seite, die gezogen hat.
async function playUntilMove(pages, onRoll) {
  for (let i = 0; i < 80; i++) {
    let p; await expect.poll(async () => !!(p = await turnPage(pages))).toBe(true);
    const g = await p.evaluate(() => lastState.g);
    if (g.rolled && g.options.length) { await ok(p, 'move', { piece: g.options[0] }); return p; }
    // Der Wurf kommt als neuer Serverzustand an, bevor reihum weiter geprüft wird.
    await p.evaluate(() => { window.__hbSeen = lastState; });
    await ok(p, 'roll'); await onRoll?.(p);
    await p.waitForFunction(() => lastState !== window.__hbSeen);
  }
  throw Error('Keine Sechs in 80 Würfen');
}
const start = async (page, app, browser, options = {}) => {
  const table = await openTable(page, app, browser, 'huetchen', { guests: ['Ben'], ...options });
  await ok(page, 'start'); await expect(page.locator('.hb-board')).toBeVisible();
  return table;
};
// Aktueller Tisch, als käme er von einem früheren Stand (nur Darstellung): Figur zieht drei Felder und schlägt.
const captureScene = (page) => page.evaluate(() => {
  const view = lastState, prev = JSON.parse(JSON.stringify(view)), ids = Object.keys(view.g.pieces), me = ids.find((id) => view.g.pieces[id].some((p) => p >= 0));
  if (!me) return false;
  const other = ids.find((id) => id !== me), i = view.g.pieces[me].findIndex((p) => p >= 0), k = view.g.pieces[other].findIndex((p) => p === -1);
  if (i < 0 || k < 0) return false;
  prev.g.pieces[me][i] = Math.max(-1, view.g.pieces[me][i] - 3); prev.g.pieces[other][k] = 12;
  return __experiences.huetchen.present(prev);
});
const sixScene = (page, times) => page.evaluate(async (times) => {
  const view = JSON.parse(JSON.stringify(lastState)), me = view.you.id; let n = Math.max(0, ...Object.values(view.acts).map((a) => a.n));
  for (let i = 0; i < times; i++) { const prev = JSON.parse(JSON.stringify(view)); view.acts[me] = { text: 'würfelt 6', n: ++n }; __experiences.huetchen.present(prev, view); await new Promise((r) => setTimeout(r, 30)); }
}, times);

test('EXP-007: Würfel- und Figurenklang, Hüpfen nur mit transform, Rauswurf im Bogen, Bewegungsbudget', async ({ page, app, browser }, info) => {
  test.setTimeout(120000);
  const { others, close } = await start(page, app, browser);
  try {
    await expect(page.locator('#kg')).toHaveAttribute('data-xp-kit', 'huetchen');
    await soundLog(page); await recordAnimations(page);
    let rolled = false;
    await playUntilMove([page, others[0]], async () => { if (!rolled) { rolled = true; await expectSound(page, { event: 'dice', palette: 'huetchen', game: 'huetchen' }); } });
    await expectSound(page, 'piece');
    await expect.poll(async () => (await animations(page)).some((a) => /hb-piece/.test(a.target))).toBe(true);
    expect((await animations(page)).some((a) => /die/.test(a.target))).toBe(true);
    expect(await sounds(page)).not.toContain('beep');
    const real = await animations(page);
    // Rauswurf (Darstellung auf dem bestätigten Tisch): schlagende Figur hüpft, geschlagene fliegt zurück, Plopp und Grummeln.
    await settled(page); await soundLog(page); await recordAnimations(page);
    expect(await captureScene(page)).toBe(true);
    await expectSound(page, 'plop'); await expectSound(page, 'grumble');
    const seen = await animations(page);
    expect(seen.filter((a) => /hb-piece/.test(a.target)).length).toBe(2);
    expect(Math.max(...seen.map((a) => a.delay))).toBeGreaterThan(0); // der Bogen startet erst nach der Landung
    expectOnlyTransformOpacity([...seen, ...real]);
    await expectNoLeak(page, { requireSecrets: false });
    await close(); // Messung ohne zweiten Browser
    await fpsEvidence(info, 'EXP-007', await smoothReplay(page, 'huetchen', { gap: 1000 }));
  } finally { await close(); }
});

test('EXP-007: drei Sechsen – Konfetti am eigenen Haus und „Glückspilz“-Plakette; reduziert ohne Konfetti', async ({ page, app, browser }, info) => {
  const { close } = await start(page, app, browser);
  try {
    await soundLog(page);
    await sixScene(page, 2);
    await expect(page.locator('.xp-plaque')).toHaveCount(0);
    await sixScene(page, 1);
    await expect(page.locator('.xp-plaque')).toContainText('Glückspilz');
    await expect(page.locator('.xp-confetti').first()).toBeAttached();
    await expectSound(page, 'highlight'); await expectSound(page, 'six');
    await expect(page.locator('.hb-board')).toHaveAttribute('data-xp', 'glueckspilz');
    await expect(page.locator('.xp-plaque svg')).toBeVisible();
    await settled(page);
    await evidence(page, info, 'EXP-007', 'glueckspilz');
    // Der nächste bestätigte Zustand räumt alles weg (kein Rückstau).
    await ok(page, 'gamePause', { paused: true });
    await expect(page.locator('.xp-plaque')).toHaveCount(0); await expect(page.locator('.xp-confetti')).toHaveCount(0);
    await ok(page, 'gamePause', { paused: false });
  } finally { await close(); }
});

test('EXP-007: „Animationen reduzieren“, Neuladen und Zuschauen ohne Rückstau', async ({ page, app, browser }) => {
  test.setTimeout(120000);
  const { others, close } = await start(page, app, browser, { reduced: true });
  try {
    await soundLog(page); await recordAnimations(page);
    await playUntilMove([page, others[0]]);
    await expectSound(page, 'piece');
    for (const a of await animations(page)) expect(a.duration, JSON.stringify(a)).toBeLessThanOrEqual(150);
    await sixScene(page, 3);
    await expect(page.locator('.xp-plaque')).toHaveCount(1);
    await expect(page.locator('.xp-confetti')).toHaveCount(0);
    await page.reload(); await expect(page.locator('.hb-board')).toBeVisible();
    await soundLog(page); await recordAnimations(page); await page.waitForTimeout(400); // bewusst: Negativnachweis – in dieser Zeit kommt kein (verzögerter) Ton und keine neue Bewegung
    expect(await sounds(page)).toEqual([]); expect(await animations(page)).toEqual([]);
    const { watcher, close: leave } = await watch(page, app, browser);
    try { await expect(watcher.locator('.hb-board')).toBeVisible(); await expect(watcher.locator('.xp-plaque')).toHaveCount(0); } finally { await leave(); }
  } finally { await close(); }
});

test('EXP-007: reconnect on the active turn stays silent while experience loads', async ({ page, app, browser }) => {
  const { close } = await start(page, app, browser);
  const experience = Promise.withResolvers();
  try {
    const before = await waitForServerView(page, view => view.phase === 'playing' && view.turnId === view.you?.id);
    await page.route('**/games/experience-kit.js', async route => {
      await experience.promise;
      await route.continue();
    });
    // Count calls to the actual fallback independently of AudioContext and asset load times.
    await page.route('**/core.js', async route => {
      const response = await route.fetch();
      const source = await response.text();
      await route.fulfill({ response, body: source + '\n' + [
        'window.testFallbackBeeps = 0;',
        'const realBeep = beep;',
        'beep = (...args) => { window.testFallbackBeeps++; return realBeep(...args); };',
      ].join('\n') });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForServerView(page, view => view.code === before.code && view.roundNo === before.roundNo && view.turnId === before.turnId);
    await expect(page.locator('.hb-board')).toBeVisible();
    expect(await page.evaluate(() => window.testFallbackBeeps)).toBe(0);
  } finally {
    experience.resolve();
    await close();
  }
});

test('EXP-007: a live turn change plays the palette cue while same-page reconnect stays silent', async ({ page, app, browser }) => {
  const { others: [guest], close } = await start(page, app, browser, {
    settings: { threeTries: false, sixAgain: false, turnTime: 0 },
  });

  async function finishTurn(actor, before) {
    await ok(actor, 'roll');
    const after = await waitForServerView(actor, view => view.__roomViewAudit.revision > before.__roomViewAudit.revision &&
      (view.turnId !== before.turnId || view.g.rolled !== null));
    if (after.turnId === before.turnId) await ok(actor, 'move', { piece: after.g.options[0] });
  }

  try {
    const hostFirst = await waitForServerView(page, view => view.phase === 'playing' && view.turnId === view.you.id);
    const guestWaiting = await waitForServerView(guest, view => view.turnId === hostFirst.you.id);
    await expect(guest.locator('#kg')).toHaveAttribute('data-xp-kit', 'huetchen');
    await soundLog(guest);
    await finishTurn(page, hostFirst);

    const guestLive = await waitForServerView(guest, view => view.turnId === view.you.id);
    expect(guestLive.__roomViewAudit.connection).toBe(guestWaiting.__roomViewAudit.connection);
    await expectSound(guest, { event: 'turn', palette: 'huetchen' });

    await finishTurn(guest, guestLive);
    const hostAgain = await waitForServerView(page, view => view.turnId === view.you.id);
    const guestAgain = await waitForServerView(guest, view => view.turnId === hostAgain.you.id);
    await guest.evaluate(() => { socket.disconnect(); });
    await finishTurn(page, hostAgain);
    await soundLog(guest);
    await guest.evaluate(() => { socket.connect(); });

    const restored = await waitForServerView(guest, view => view.you.id === guestLive.you.id && view.turnId === view.you.id);
    expect(restored.roundNo).toBe(guestAgain.roundNo);
    expect(restored.__roomViewAudit.connection).not.toBe(guestAgain.__roomViewAudit.connection);
    expect(await sounds(guest)).not.toContain('turn');
  } finally { await close(); }
});
