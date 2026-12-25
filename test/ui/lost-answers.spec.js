// RF-15: Die Verbindung reißt im ungünstigsten Moment ab. Niemand landet auf einer leeren Seite, verliert seinen Platz oder steht vor toten Knöpfen.
import { test, expect, login } from './helpers.js';
import { badLine, reconnectFast } from './bad-line.js';
import { hostRoom } from './table.js';
import { latestFrame, recordFrames } from './arena-input.js';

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

test('Zeitspiel auf der Startseite: Wer rechtzeitig zurück ist, spielt weiter, sonst gibt die Seite am Ende genau einmal ab', async ({ page, app }) => {
  await hostRoom(page, app, 'pfeilfieber', { name: 'Anna', bots: 1, start: true, settings: { writeSecs: 15, rounds: 1 } });
  await expect.poll(() => page.evaluate(() => lastState.g?.stage)).toBe('write');
  await page.evaluate(() => { window.__sent = []; window.__solo = []; const emit = socket.emit; socket.emit = function (event, data, cb) { window.__sent.push(event); return emit.call(this, event, data, event === 'solo' ? (r) => { window.__solo.push(r?.ok === true); cb(r); } : cb); }; });
  const sent = (event) => page.evaluate((event) => window.__sent.filter((x) => x === event).length, event);
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
  await page.goForward(); await expect(page.locator('#so-area')).toBeVisible();
  expect(await sent('solo'), 'kurz weg: nichts abgegeben').toBe(0);
  await page.goBack(); await expect(page.locator('#hub')).toBeVisible();
  expect(await sent('park'), 'bis zum Ende der Spielzeit bleibt der Platz besetzt').toBe(0);
  await expect.poll(() => sent('park'), { timeout: 25_000 }).toBe(1);
  expect(await page.evaluate(() => window.__solo)).toEqual([true]);
  await page.waitForTimeout(1500); // bewusst: Negativnachweis, danach geht nichts mehr hinaus
  expect([await sent('solo'), await sent('park'), await page.evaluate(() => socket.connected)]).toEqual([1, 1, true]);
  await page.goForward(); await atTable(page);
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
