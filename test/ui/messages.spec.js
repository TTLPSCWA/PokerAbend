// Meldungen des Servers am Tisch auf Deutsch und Englisch: Sprechblase, Zugliste, Verlauf, Rundenende, abgelehnte Aktion.
// Welche Meldungen es gibt und ob jede eine englische Fassung hat, prüft test/messages.test.js; hier geht es um die Seite selbst.
import { test, expect } from './helpers.js';
import { expectRoomAction as emit } from './room-action.js';
import { holdStates, roomState } from './room-state.js';
import { openTable, takeTurns } from './table.js';
import { fitsWidth, takeShot } from './screens.js';

const GUEST = '<b>Rot</b> & {0}', LONG = 'Wolfgang-Maximilian von Übersee'; // sieht aus wie Farbe, HTML und Platzhalter zugleich
async function speak(page, language) {
  await page.locator('[data-kit-panel="me"]').click();
  await page.locator('#kg-panel [data-language]').selectOption(language);
  await page.locator('.panel-head [data-kit="close"]').click();
  await expect(page.locator('html')).toHaveAttribute('lang', language);
}
/** Verlauf öffnen, Zeilen lesen, wieder schließen */
async function log(page, { full = false } = {}) {
  await page.locator('[data-kit-panel="log"]').click();
  if (full) { await page.locator('#kg-panel-body [data-kit="history"]').click(); await expect(page.locator('#kg-panel-body [data-kit="history"]')).toHaveCount(0); }
  const lines = await page.locator('#kg-panel-body .log li:not(.hand)').allTextContents();
  await page.locator('.panel-head [data-kit="close"]').click();
  return lines;
}

test('Ein Tisch, zwei Sprachen: Züge, Verlauf und Ergebnis stehen für jeden in seiner Sprache da, auch nach Sprachwechsel und Neuladen', async ({ page, app, browser }, info) => {
  const table = await openTable(page, app, browser, 'viergewinnt', { guests: [GUEST] }), [guest] = table.others;
  try {
    const watcher = await table.add(LONG, 'watch');
    for (const viewer of [guest, watcher]) await speak(viewer, 'en');
    await emit(page, 'start');
    const names = await page.evaluate(() => Object.fromEntries(lastState.players.map((p) => [p.id, p.name]))), first = names[(await roomState(page)).turn];
    expect(Object.values(names)).toContain(GUEST);
    await takeTurns(table.pages, 3, (at, n) => emit(at, 'drop', { col: n % 2 }));
    await expect(page.locator('#kg')).toContainText('Spalte 2');
    for (const viewer of [guest, watcher]) { await expect(viewer.locator('#kg')).toContainText('Column 2'); await expect(viewer.locator('#kg')).not.toContainText('Spalte'); }
    expect(await log(page)).toEqual(expect.arrayContaining([`${first} fängt an`, `${first} wirft in Spalte 1`]));
    const lines = await log(guest), english = [`${first} goes first`, `${first} drops into column 1`, `${GUEST} is here`];
    expect(lines).toEqual(expect.arrayContaining(english));
    expect(lines.join('\n')).not.toMatch(/fängt|wirft|ist da|Spalte|Runde/);
    await expect(guest.locator('#kg b', { hasText: /^Rot$/ })).toHaveCount(0); // der Name ist Text, kein HTML

    // Mitten in der Partie umschalten: ohne Neuladen, ohne Zug
    const before = await roomState(guest);
    await speak(guest, 'de');
    await expect(guest.locator('#kg')).toContainText('Spalte 1');
    expect(await log(guest)).toContain(`${first} wirft in Spalte 1`);
    await speak(guest, 'en');
    await expect(guest.locator('#kg')).toContainText('Column 1');
    expect(await roomState(guest)).toEqual(before);
    // Neu verbinden: auch der ganze gespeicherte Verlauf
    await guest.reload();
    await expect(guest.locator('#kg')).toContainText('Column 1');
    expect(await log(guest, { full: true })).toEqual(expect.arrayContaining(english));

    await takeTurns(table.pages, 4, (at, n) => emit(at, 'drop', { col: (n + 1) % 2 }));
    await expect(page.locator('#kg')).toContainText(`${first} hat 4 in einer Reihe und gewinnt!`);
    for (const viewer of [guest, watcher]) {
      await expect(viewer.locator('#kg')).toContainText(`${first} has 4 in a row and wins!`);
      expect(await fitsWidth(viewer), 'ohne seitliches Überlaufen').toBe(true);
    }
    await takeShot(guest, info, 'zugmeldungen-englisch', { keep: 'MESSAGE_SHOTS', dir: 'artifacts/language' });
  } finally { await table.close(); }
});

test('Karten heißen wie das gewählte Blatt, und eine abgelehnte Aktion nennt ihren Grund in der Sprache der Seite', async ({ page, app, browser }) => {
  const table = await openTable(page, app, browser, 'maumau', { guests: ['Pik Dame'] }), [guest] = table.others;
  try {
    await emit(guest, 'stand');
    // Ein Grund mit eingesetzter Zahl und ein fester
    for (const [language, few, idle] of [['de', 'Es müssen mindestens 2 mitspielen', 'Gerade läuft keine Runde'], ['en', 'At least 2 players are needed', 'No round is running right now']]) {
      if (language !== 'de') await speak(page, language);
      await emit(page, 'start', {}, { ok: false });
      await expect(page.locator('#toast')).toHaveText(few);
      await emit(page, 'draw', {}, { ok: false });
      await expect(page.locator('#toast')).toHaveText(idle);
    }
    await speak(page, 'de');
    await emit(guest, 'sit');
    await speak(guest, 'en');
    await guest.evaluate(() => { prefs.deck = 'de'; });
    await emit(page, 'start');
    const card = await page.evaluate(() => lastState.log.findLast((entry) => /^Erste Karte/.test(entry.text)).m[1][0]);
    expect(await log(page)).toContain(`Erste Karte: ${card}`);
    // Die erste Karte ist zufällig, und „Herz 9“ heißt in beiden Blättern gleich. Deshalb gehört eine feste Karte dazu.
    const [first, queen] = await guest.evaluate((card) => [card, 'Pik Dame'].map((name) => messageText({ text: `Erste Karte: ${name}`, m: ['Erste Karte: {0}', [name]] })), card);
    expect(queen).toBe('First card: Ober of Leaves');
    expect(await log(guest)).toContain(first);
    expect(await log(guest)).toEqual(expect.arrayContaining(['Pik Dame joins the game'])); // der Mitspieler behält seinen Namen
  } finally { await table.close(); }
});

// Die Absage steht nicht nur kurz als Hinweis da, sondern bleibt in der Leiste stehen: eigene Kartenbedienung (UNO) und Bedienleiste der übrigen Spiele
for (const [game, notice, act] of [
  ['farbenchaos', '.cix-error', async (page) => { await page.locator('.kg-hand [data-card="5r"]').click(); await page.locator('.kg-acts [data-g=play-selected]').click(); }],
  ['risiko-wuerfeln', '.bg-error', (page) => page.locator('[data-g=risk-roll]').click()],
]) test(`${game}: Die Begründung in der Leiste steht in der Sprache der Seite, auch nach dem Umschalten`, async ({ page, app, browser }) => {
  const table = await openTable(page, app, browser, game, { guests: ['Ben'] });
  try {
    await emit(page, 'start');
    const states = await Promise.all(table.pages.map(roomState)), waiting = table.pages[states.findIndex((s) => s.turn !== s.me)];
    await speak(waiting, 'en');
    await holdStates(waiting);
    // Veraltete Seite: Sie hält sich noch für am Zug, der Server lehnt ab
    await waiting.evaluate(() => current.onState({ ...lastState, turnId: lastState.you.id, g: { ...lastState.g, hand: ['5r'], playable: ['5r'] } }));
    await act(waiting);
    await expect(waiting.locator(notice)).toHaveText('It is not your turn');
    await speak(waiting, 'de');
    await expect(waiting.locator(notice)).toHaveText('Du bist nicht dran');
  } finally { await table.close(); }
});

test('Alte, unbekannte und unlesbare Meldungen bleiben lesbar: kein Absturz, kein HTML, notfalls der deutsche Satz', async ({ page, app, browser }) => {
  const table = await openTable(page, app, browser, 'viergewinnt', { guests: ['Ben'] }), [guest] = table.others;
  try {
    await speak(guest, 'en');
    await emit(page, 'start');
    await takeTurns(table.pages, 1, (at) => emit(at, 'drop', { col: 0 }));
    await holdStates(guest);
    const entries = [
      { text: 'Ben wirft in Spalte 1' }, // Verlauf aus einer Version ohne Vorlagen
      { text: 'Ben ist wieder online' },
      { text: 'Ben jongliert mit 3 Steinen', m: ['{0} jongliert mit {1} Steinen', 'Ben', 3] }, // neuerer Server
      { text: 'Ben wirft in Spalte 9', m: ['{0} wirft in Spalte {1}', 'Ben'] },
      { text: 'Ben wirft in Spalte 8', m: { l: 7 } }, { text: 'Ben wirft in Spalte 7', m: 'x' }, { text: 'Ben wirft in Spalte 6', m: [null] },
      { text: '<img src=x onerror="window.hacked = 1"> ist da', m: ['{0} ist da', '<img src=x onerror="window.hacked = 1">'] },
    ];
    await guest.evaluate((entries) => {
      const id = lastState.players[0].id;
      current.onState({ ...lastState, log: entries.map((entry, i) => ({ n: i + 1, kind: 'info', cat: 'action', hand: 1, at: 1, ...entry })), acts: { [id]: { ...entries[2], n: 99 } }, moves: [{ n: 1, t: entries[2].text, m: entries[2].m }] });
    }, entries);
    expect(await log(guest)).toEqual(['Ben wirft in Spalte 1', 'Ben ist wieder online', 'Ben jongliert mit 3 Steinen', 'Ben wirft in Spalte 9', 'Ben wirft in Spalte 8', 'Ben wirft in Spalte 7', 'Ben wirft in Spalte 6',
      '<img src=x onerror="window.hacked = 1"> is here']);
    await expect(guest.locator('#kg')).toContainText('Ben jongliert mit 3 Steinen');
    expect(await guest.evaluate(() => [document.querySelectorAll('#kg img[src="x"]').length, window.hacked ?? null])).toEqual([0, null]);
  } finally { await table.close(); }
});
