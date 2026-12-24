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
  await expect.poll(() => page.evaluate(() => lastState.you.id === lastState.players.find((p) => p.id === lastState.you.id)?.id && lastState.players.find((p) => p.id === lastState.you.id).connected !== false)).toBe(true);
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
