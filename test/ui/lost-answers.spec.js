// RF-15: Die Verbindung reißt im ungünstigsten Moment ab. Niemand landet auf einer leeren Seite, verliert seinen Platz oder steht vor toten Knöpfen.
import { test, expect, expectRoomAction, login } from './helpers.js';
import { badLine, reconnectFast } from './bad-line.js';
import { hostRoom, inGame, openTable, watch } from './table.js';
import { latestFrame, recordFrames, tapCell } from './arena-input.js';

test.use({ expectedErrors: /WebSocket/ });
const atTable = (page) => expect.poll(() => page.evaluate(() => typeof socket !== 'undefined' && socket.connected && !!session && !parked && !!lastState && !document.querySelector('#game-root').hidden)).toBe(true);
const twoFrames = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

test('Neu laden oder Link öffnen: Geht die Antwort verloren, steht der Tisch nach dem Wiederverbinden trotzdem da', async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, 'maumau');
  const lost = line.loseAnswer('join');
  await page.reload(); await lost.happened();
  await atTable(page);
});

test('Zurück und wieder vor: Geht die Antwort verloren, steht der Tisch nach dem Wiederverbinden trotzdem da', async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, 'maumau'); await reconnectFast(page);
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
  const lost = line.loseAnswer('join');
  await page.goForward(); await lost.happened();
  await atTable(page);
});

test('Zurück, solange die Seite noch lädt: kein Fehler, danach steht die Startseite da', async ({ page, app }) => {
  await hostRoom(page, app, 'maumau');
  let release; const held = new Promise((done) => { release = done; });
  await page.route('**/hub.js', async (route) => { await held; await route.continue(); });
  await page.reload({ waitUntil: 'commit' }); // core.js hört schon auf „Zurück“, die Startseite fehlt noch
  await expect.poll(() => page.evaluate(() => typeof parkRoom).catch(() => '')).toBe('function');
  expect(await page.evaluate(() => typeof showHub)).toBe('undefined');
  await page.evaluate(() => new Promise((done) => { addEventListener('popstate', () => setTimeout(done), { once: true }); history.back(); }));
  release();
  await expect(page.locator('#hub')).toBeVisible(); await expect(page.locator('#game-root')).toBeHidden();
});

test('Vor und gleich wieder zurück: Eine späte Antwort holt niemanden von der Startseite an den Tisch', async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, 'maumau');
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
  const late = line.holdAnswer('join');
  await page.goForward(); await late.happened();
  await page.goBack();
  await page.evaluate(() => { window.__sent = []; socket.onAnyOutgoing((event) => window.__sent.push(event)); });
  late.release();
  await expect.poll(() => page.evaluate(() => window.__sent), 'der Server erfährt, dass der Platz nur geparkt ist').toContain('park');
  await twoFrames(page);
  await expect(page.locator('#hub')).toBeVisible(); await expect(page.locator('#game-root')).toBeHidden();
  expect(new URL(page.url()).search).toBe('');
});

test('Klick ohne Verbindung: Die Seite sagt es sofort und schickt ihn nicht später nach', async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, 'maumau', { bots: 1, start: true }); await reconnectFast(page);
  await line.block();
  await expect(page.locator('#offline')).toBeVisible();
  expect(await page.evaluate(() => send('draw'))).toMatchObject({ ok: false });
  await expect(page.locator('#toast')).toHaveText('Keine Verbindung. Versuch es gleich noch einmal.');
  await page.evaluate(() => { window.__sent = []; socket.onAnyOutgoing((event) => window.__sent.push(event)); });
  line.restore();
  await atTable(page);
  expect(await page.evaluate(() => window.__sent)).not.toContain('draw');
  await expect(page.locator('#toast')).not.toHaveText('Du bist an keinem Tisch');
});

test('Zahlenzoo: Kommt die Antwort beim Server nicht an, steht nicht „Abgegeben“ da, und man kann sie noch einmal schicken', async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, 'zahlenzoo', { bots: 1, start: true }); await reconnectFast(page);
  const answer = page.getByLabel('Deine Antwort als Zahl'), submit = page.getByRole('button', { name: 'Antworten' }), mine = () => page.evaluate(() => lastState.g.mine);
  const lost = line.loseRequest('solo');
  await answer.fill('3'); await submit.click(); await lost.happened();
  await atTable(page);
  expect(await mine()).toBeNull();
  await answer.fill('3'); await submit.click();
  await expect.poll(mine).not.toBeNull();
});

for (const id of ['kronenjagd', 'rhythmus-rausch', 'maumau']) test(`${id}: Wer ohne Verbindung weiter drückt, behält seinen Platz`, async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, id, { bots: 1, start: true }); await reconnectFast(page);
  await expect.poll(() => page.evaluate(() => lastState.phase)).toBe('playing');
  if (id !== 'maumau') { await recordFrames(page); await expect.poll(async () => (await latestFrame(page)).elapsed, { message: 'der Countdown ist vorbei' }).toBeGreaterThan(0); }
  await line.block();
  await expect(page.locator('#offline')).toBeVisible();
  for (let i = 0; i < 45; i++) { if (id === 'maumau') await page.evaluate(() => { send('draw'); }); else await page.keyboard.press(i % 2 ? 'ArrowLeft' : 'ArrowRight'); }
  expect(await page.evaluate(() => socket.sendBuffer.length), 'nichts sammelt sich an').toBe(0);
  line.restore();
  await atTable(page);
  await expect(page.locator('#toast')).not.toHaveText('Langsam – zu viele Anfragen');
  await expect.poll(() => page.evaluate(() => { const { connected, seated } = lastState.players.find((p) => p.id === lastState.you.id) || {}; return { connected: connected !== false, seated, playing: lastState.you.playing }; })).toEqual({ connected: true, seated: true, playing: true });
});

test('Startseite ohne Verbindung: Erstellen und Beitreten sagen es gleich; später kommt niemand von selbst an einen Tisch', async ({ page, app }) => {
  const line = await badLine(page);
  await login(page, app); await reconnectFast(page); await page.evaluate(() => { location.hash = '#spiele'; });
  await line.block(); await expect.poll(() => page.evaluate(() => socket.connected)).toBe(false);
  await page.evaluate(() => { window.__sent = []; socket.onAnyOutgoing((event) => window.__sent.push(event)); });
  for (const game of ['maumau', 'schach']) {
    await page.locator(`[data-host="${game}"]`).first().click();
    await page.locator('#host-form button[type=submit]').click();
    await expect(page.locator('#host-error')).toHaveText('Keine Verbindung. Versuch es gleich noch einmal.');
    if (game === 'maumau') await page.locator('#host-dlg [data-host-close]').first().click();
  }
  expect(await page.evaluate(() => joinAndEnter('ABCDE'))).toBe(false);
  await expect(page.locator('#toast')).toHaveText('Keine Verbindung. Versuch es gleich noch einmal.');
  line.restore(); await expect.poll(() => page.evaluate(() => socket.connected)).toBe(true);
  expect((await page.evaluate(() => window.__sent)).filter((event) => ['create', 'join'].includes(event))).toEqual([]);
  await page.locator('#host-form button[type=submit]').click(); // der Dialog ist noch offen: jetzt klappt es
  await atTable(page);
  expect(await page.evaluate(() => session.game)).toBe('schach');
});

test('Trennt der Server nach zu vielen Anfragen, verbindet sich die Seite wieder, und der Platz bleibt', async ({ page, app }) => {
  await hostRoom(page, app, 'maumau', { bots: 1, start: true });
  const ended = page.evaluate(() => new Promise((resolve) => socket.once('disconnect', resolve)));
  await page.evaluate(() => { for (let i = 0; i < 200; i++) socket.emit('history', {}, () => {}); });
  expect(await ended).toBe('io server disconnect');
  await expect(page.locator('#offline')).toBeVisible();
  await expect.poll(() => page.evaluate(() => socket.connected), { timeout: 15_000 }).toBe(true);
  await atTable(page); await expect(page.locator('#offline')).toBeHidden();
  await expect.poll(() => page.evaluate(() => [lastState.you.playing, lastState.phase])).toEqual([true, 'playing']);
});

const outgoing = (page) => page.evaluate(() => { window.__sent = []; socket.onAnyOutgoing((event) => window.__sent.push(event)); });
const sent = (page, event) => page.evaluate((event) => window.__sent.filter((x) => x === event).length, event);
const playTimeOver = (page) => expect.poll(() => page.evaluate(() => gameNow(lastState) - lastState.g.t0 - lastState.g.playMs), { timeout: 30_000, message: 'die Spielzeit ist um' }).toBeGreaterThan(1500);

test('Zeitspiel auf der Startseite: Der Platz ist sofort frei, und nach dem Ende der Zeit geht von dort nichts hinaus', async ({ page, app }) => {
  await hostRoom(page, app, 'pfeilfieber', { name: 'Anna', bots: 1, start: true, settings: { writeSecs: 15, rounds: 1 } });
  await expect.poll(() => page.evaluate(() => lastState.g?.stage)).toBe('write'); await outgoing(page);
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
  expect(await sent(page, 'park')).toBe(1);
  await playTimeOver(page);
  expect([await sent(page, 'solo'), await sent(page, 'park'), await page.evaluate(() => socket.connected)]).toEqual([0, 1, true]);
  await page.goForward(); await atTable(page);
});

test('Zeitspiel: Wer rechtzeitig von der Startseite zurück ist, spielt mit demselben Stand weiter und gibt am Ende genau einmal ab', async ({ page, app }) => {
  await hostRoom(page, app, 'pfeilfieber', { name: 'Anna', bots: 1, start: true, settings: { writeSecs: 15, rounds: 1 } });
  await expect.poll(() => page.evaluate(() => lastState.g?.stage)).toBe('write'); await outgoing(page);
  const progress = () => page.evaluate(() => `${document.querySelectorAll('.pf-seq .done').length} richtig, ${document.querySelector('.pf-info').textContent.match(/(\d+) Fehler/)[1]} falsch`);
  await page.locator('.pf-btn').first().dispatchEvent('pointerdown');
  await expect.poll(progress).not.toBe('0 richtig, 0 falsch'); const before = await progress();
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
  await page.goForward(); await atTable(page); await expect.poll(progress).toBe(before);
  expect(await sent(page, 'solo')).toBe(0);
  await expect.poll(() => page.evaluate(() => lastState.g?.mine ?? null), { timeout: 30_000, message: 'der Server hat gewertet' }).not.toBe(null);
  expect(await sent(page, 'solo')).toBe(1);
});

// Bis 3.40.2 blieb der Platz bis zum Ende der Spielzeit besetzt. Wer vorher an einen anderen Tisch ging, saß am ersten für immer, und alle warteten jede Runde auf ihn.
test('Zeitspiel, Startseite, anderer Tisch: Am ersten ist man offline', async ({ page, app, browser }) => {
  const { others: [ben], close } = await openTable(page, app, browser, 'pfeilfieber', { guests: ['Ben'], settings: { writeSecs: 60, rounds: 3 } });
  const anna = () => ben.evaluate(() => { const { seated, connected } = lastState.players.find((p) => p.name === 'Anna') || {}; return { seated, connected }; });
  await expectRoomAction(page, 'start');
  await expect.poll(() => page.evaluate(() => lastState.g?.stage)).toBe('write'); expect(await anna()).toEqual({ seated: true, connected: true });
  await page.locator('[data-home="open"]').click(); await page.locator('#home-dlg [data-home-do="park"]').click();
  await expect(page.locator('#hub')).toBeVisible();
  await page.evaluate(() => { location.hash = '#spiele'; });
  await page.locator('[data-host="maumau"]').first().click(); await page.locator('#host-form button[type=submit]').click();
  await inGame(page, 'maumau');
  await expect.poll(anna).toEqual({ seated: true, connected: false });
  await close();
});

test('Halb getippt, Verbindung weg, in der nächsten Partie zurück: Das Feld der neuen Frage ist leer', async ({ page, app, browser }) => {
  const { others: [ben], close } = await openTable(page, app, browser, 'schaetzmeister', { guests: ['Ben'], settings: { rounds: 1, writeSecs: 120 } });
  const field = ben.locator('#pk-in'), phase = () => page.evaluate(() => `${lastState.roundNo} ${lastState.phase} ${lastState.g?.stage}`);
  await expectRoomAction(page, 'start'); await expect(field).toBeVisible();
  await field.fill('4711'); await ben.evaluate(() => { socket.disconnect(); });
  await expect.poll(() => page.evaluate(() => lastState.players.find((p) => p.name === 'Ben').connected)).toBe(false);
  await page.locator('#pk-in').fill('12'); await page.locator('#pk-in').press('Enter');
  await expect.poll(phase).toBe('1 playing reveal'); await expectRoomAction(page, 'next'); await expect.poll(phase).toContain('1 over');
  await expectRoomAction(page, 'start'); await expect.poll(phase).toBe('2 playing write');
  await ben.evaluate(() => { socket.connect(); });
  await expect.poll(() => ben.evaluate(() => lastState.roundNo)).toBe(2);
  await expect(field).toHaveValue('');
  await close();
});

test('Wortjagd: Setzt sich jemand dazu, während das Wort geprüft wird, ist es danach trotzdem aus dem Feld', async ({ page, app, browser }) => {
  const line = await badLine(page), { close } = await openTable(page, app, browser, 'wortjagd', { guests: ['Ben'] }), { watcher, close: leave } = await watch(page, app, browser);
  await expectRoomAction(page, 'start'); await recordFrames(page);
  await expect.poll(async () => (await latestFrame(page)).elapsed, { message: 'der Countdown ist vorbei' }).toBeGreaterThan(0);
  const field = page.locator('#ch-word'), word = await page.evaluate(() => lastState.g.board.slice(0, lastState.g.size).join('')); // die oberste Zeile ist immer ein Wort
  const answer = line.holdAnswer('expeditionAction');
  await field.fill(word); await field.press('Enter'); await answer.happened();
  await field.evaluate((el) => { window.__taken = el; });
  await watcher.locator('#kg-dock [data-kit="sit"]').click();
  await expect.poll(() => page.evaluate(() => window.__taken.isConnected), { message: 'die Leiste hat sich neu gezeichnet' }).toBe(false);
  await field.press('End'); await page.keyboard.type('AB'); // schon das nächste Wort
  answer.release();
  await expect.poll(async () => (await latestFrame(page)).accepted).toEqual([word]);
  await expect(field).toHaveValue('AB');
  await leave(); await close();
});

test('Wortjagd: Ein Buchstabe, den man während der Prüfung antippt, gehört schon zum nächsten Wort', async ({ page, app }) => {
  const line = await badLine(page);
  await hostRoom(page, app, 'wortjagd', { bots: 1, start: true }); await recordFrames(page);
  await expect.poll(async () => (await latestFrame(page)).elapsed, { message: 'der Countdown ist vorbei' }).toBeGreaterThan(0);
  const { board, size } = await page.evaluate(() => lastState.g), field = page.locator('#ch-word'), tap = (cell) => tapCell(page, cell, { cols: size, rows: size }, false, 5 / 6);
  for (let cell = 0; cell < size; cell++) await tap(cell); // die oberste Zeile ist immer ein Wort
  await expect(field).toHaveValue(board.slice(0, size).join(''));
  const answer = line.holdAnswer('expeditionAction'), [next, over] = [2 * size - 1, 2 * size - 2];
  await page.locator('.ch-word-form button[type=submit]').click(); await answer.happened();
  await tap(next); answer.release();
  await expect(field).toHaveValue(board[next]);
  await tap(over); await expect(field).toHaveValue(board[next] + board[over]);
});

test('Löst eine Rückfrage eine andere ab, ist die erste verneint, und die Antwort gilt der zweiten', async ({ page, app }) => {
  await login(page, app);
  await page.evaluate(() => { window.__answers = {}; for (const title of ['Eins?', 'Zwei?']) ask(() => ({ title, danger: true })).then((answer) => { window.__answers[title] = answer; }); });
  const answers = () => page.evaluate(() => window.__answers);
  await expect(page.locator('#dlg-title')).toHaveText('Zwei?');
  await expect.poll(answers).toEqual({ 'Eins?': false }); // „close“ der ersten kommt erst an, wenn die zweite schon offen ist
  await page.locator('#dlg-ok').click();
  await expect.poll(answers).toEqual({ 'Eins?': false, 'Zwei?': true });
});

test('Zwei schnelle Klicks auf „Tisch erstellen“ bei langsamer Leitung eröffnen nur einen Tisch', async ({ page, app }) => {
  const line = await badLine(page);
  await login(page, app); await page.evaluate(() => { location.hash = '#spiele'; });
  await page.locator('[data-host="maumau"]').first().click();
  await page.evaluate(() => { window.__sent = []; socket.onAnyOutgoing((event) => window.__sent.push(event)); });
  const slow = line.holdAnswer('create');
  await page.locator('#host-form button[type=submit]').dblclick(); await slow.happened();
  slow.release();
  await atTable(page);
  expect((await page.evaluate(() => window.__sent)).filter((event) => event === 'create')).toHaveLength(1);
});
