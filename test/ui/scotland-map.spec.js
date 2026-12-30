// Stadtplan von Scotland Yard: Größe, Ausschnitt und Vorschau. Alles bleibt in diesem Browser und übersteht jedes Neuzeichnen.
import { test, expect } from './helpers.js';
import { hostRoom } from './table.js';
import { eachScreen, fitsWidth } from './screens.js';

const state = (page) => page.evaluate(() => {
  const view = document.querySelector('.sy-viewport'), map = document.querySelector('.sy-map');
  return { width: map.offsetWidth, x: (view.scrollLeft + view.clientWidth / 2) / map.offsetWidth, y: (view.scrollTop + view.clientHeight / 2) / map.offsetHeight, whole: map.offsetWidth <= view.clientWidth + 1 && map.offsetHeight <= view.clientHeight + 1 };
});
const myTurn = (page) => expect.poll(() => page.evaluate(() => lastState.turnId === lastState.you.id && lastState.g.legal.length > 0), { timeout: 20000 }).toBe(true);
const open = async (page, app) => {
  await hostRoom(page, app, 'scotland-yard', { settings: { turnTime: 0 }, bots: 2 });
  await page.evaluate(() => new Promise((done) => socket.emit('syRole', { target: lastState.players.find((p) => p.bot).id }, done)));
  await page.locator('#kg-dock [data-kit="start"]').click(); await myTurn(page);
};

test('Stadtplan: ganze Stadt, Vergrößern und Ausschnitt bleiben nach Ticketwahl und Zug erhalten', async ({ page, app }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, app);
  const whole = page.locator('[data-g="sy-zoom"][data-way="0"]'), into = page.locator('[data-g="sy-zoom"][data-way="1"]'), out = page.locator('[data-g="sy-zoom"][data-way="-1"]');
  if (await whole.getAttribute('aria-pressed') !== 'true') await whole.click();
  await expect(whole).toHaveAttribute('aria-pressed', 'true'); await expect(out).toBeDisabled();
  const city = await state(page); expect(city.whole).toBe(true);
  await into.click(); await into.click(); await into.click();
  await expect(whole).toHaveAttribute('aria-pressed', 'false');
  const near = await state(page); expect(near.width).toBeGreaterThan(city.width * 2);
  await page.locator('.sy-viewport').evaluate((el) => el.scrollTo(el.scrollWidth * 0.3, el.scrollHeight * 0.4));
  const held = await state(page), same = async (text) => { const now = await state(page); expect(Math.abs(now.x - held.x), text).toBeLessThan(0.02); expect(Math.abs(now.y - held.y), text).toBeLessThan(0.02); expect(Math.abs(now.width - held.width) / held.width, text).toBeLessThan(0.12); };
  const other = page.locator('.sy-ticket:not([disabled])[aria-pressed="false"]').first();
  if (await other.count()) { await other.click(); await same('nach der Ticketwahl'); }
  const from = await page.evaluate(() => lastState.g.detectives.find((d) => d.id === lastState.you.id).station);
  await page.locator('.sy-destination').first().click();
  await expect.poll(() => page.evaluate((s) => lastState.phase === 'over' || lastState.g.detectives.find((d) => d.id === lastState.you.id).station !== s, from)).toBe(true);
  await same('nach dem eigenen Zug');
  // Größe und Ausschnitt sind reine Anzeige: Der Browser speichert davon nichts.
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }).match(/zoom|scroll|station|xPosition/i))).toBeNull();
});

test('Stadtplan: Zeigen und Tastaturfokus heben nur erlaubte Fahrten hervor, Ziehen löst keinen Zug aus', async ({ page, app }, info) => {
  test.skip(info.project.name === 'mobil', 'Maus und Tastatur');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, app);
  const to = await page.locator('.sy-destination').first().getAttribute('data-to');
  await expect(page.locator('#kg .is-look')).toHaveCount(0);
  await page.locator(`.sy-destination[data-to="${to}"]`).focus();
  await expect(page.locator(`.sy-road.is-look[data-ride="${to}"]`).first()).toBeAttached();
  await expect(page.locator(`.sy-stop.is-look[data-to="${to}"]`)).toBeVisible();
  await expect(page.locator(`#kg .is-look:not([data-ride="${to}"], [data-to="${to}"])`)).toHaveCount(0);
  await page.locator(`.sy-stop[data-to="${to}"]`).hover(); await expect(page.locator(`.sy-road.is-look[data-ride="${to}"]`).first()).toBeAttached();
  await page.locator('.sy-map-head').hover(); await expect(page.locator('#kg .is-look')).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.locator('[data-g="sy-zoom"][data-way="1"]').click();
  // Auf einer erlaubten Station gedrückt und gezogen: Der Plan wandert, die Figur bleibt.
  const before = await page.evaluate(() => lastState.g.detectives.map((d) => d.station).join()), box = await page.locator('.sy-viewport').boundingBox();
  await page.evaluate((id) => document.querySelector(`.sy-stop[data-to="${id}"]`).scrollIntoView({ block: 'center', inline: 'center' }), to);
  const start = await state(page), stop = await page.locator(`.sy-stop[data-to="${to}"]`).boundingBox();
  const dx = stop.x > box.x + box.width / 2 ? 90 : -90; // weg vom Rand, an dem der Plan schon anliegt
  await page.mouse.move(stop.x + stop.width / 2, stop.y + stop.height / 2); await page.mouse.down(); await page.mouse.move(stop.x + stop.width / 2 + dx, stop.y + stop.height / 2 - 20, { steps: 6 }); await page.mouse.up();
  const moved = await state(page); expect(Math.abs(moved.x - start.x) + Math.abs(moved.y - start.y)).toBeGreaterThan(0.01);
  expect(await page.evaluate(() => lastState.g.detectives.map((d) => d.station).join())).toBe(before);
  expect(await page.evaluate(() => lastState.turnId === lastState.you.id)).toBe(true);
  // Nach dem Ziehen zieht die Tastatur sofort wieder.
  await page.locator(`.sy-destination[data-to="${to}"]`).focus(); await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => lastState.g.detectives.map((d) => d.station).join())).not.toBe(before);
});

test('Stadtplan: Eine öffentliche Sichtung außerhalb des Ausschnitts wird kurz gezeigt, danach steht der alte Ausschnitt wieder da', async ({ page, app }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, app);
  for (let i = 0; i < 3; i++) await page.locator('[data-g="sy-zoom"][data-way="1"]').click();
  // Der Ausschnitt steht oben links, gemeldet wird Station 49 unten rechts.
  await page.locator('.sy-viewport').evaluate((el) => el.scrollTo(0, 0));
  const home = await state(page), draw = (change) => page.evaluate((change) => { const v = JSON.parse(JSON.stringify(lastState)); Object.assign(v.g, change); for (const f of socket.listeners('state')) f(v); }, change);
  const seen = () => page.evaluate(() => { const v = document.querySelector('.sy-viewport').getBoundingClientRect(), s = document.querySelector('.sy-stop[data-to="49"]').getBoundingClientRect(); return s.left > v.left && s.right < v.right && s.top > v.top && s.bottom < v.bottom; });
  await draw({ move: 2, candidates: [48, 49] }); expect(await seen(), 'ein verdeckter Zug bewegt den Plan nicht').toBe(false); expect(Math.abs((await state(page)).x - home.x)).toBeLessThan(0.02);
  await draw({ move: 3, lastSeen: { move: 3, station: 49 } }); await expect.poll(seen).toBe(true);
  await draw({ move: 3, lastSeen: { move: 3, station: 49 } }); expect(await seen(), 'auch nach einem Neuzeichnen').toBe(true);
  await expect.poll(async () => Math.abs((await state(page)).x - home.x) + Math.abs((await state(page)).y - home.y), { timeout: 6000 }).toBeLessThan(0.03);
  // Wer währenddessen selbst rollt, behält den eigenen Ausschnitt.
  await draw({ move: 8, lastSeen: { move: 8, station: 49 } }); await expect.poll(seen).toBe(true);
  await page.locator('.sy-viewport').evaluate((el) => { el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: -60 })); el.scrollBy(0, -60); });
  const own = await state(page); await page.waitForTimeout(3200); // bewusst: Die Rückkehr käme nach 2,4 s, sie darf nicht kommen
  const later = await state(page); expect(Math.abs(later.x - own.x) + Math.abs(later.y - own.y)).toBeLessThan(0.02);
});

test('Reiseverlauf bleibt nach einer Größenänderung am letzten Zug, zurückgerollt bleibt er stehen', async ({ page, app }, info) => {
  test.skip(info.project.name === 'mobil', 'breite Fenster');
  await page.setViewportSize({ width: 1366, height: 768 }); await open(page, app);
  const draw = (count) => page.evaluate((count) => { const v = JSON.parse(JSON.stringify(lastState)); v.g.move = count; v.g.travel = Array.from({ length: count }, (_, i) => ({ move: i + 1, ticket: 'taxi', station: null })); for (const f of socket.listeners('state')) f(v); }, count);
  const rows = () => page.evaluate(() => { const box = document.querySelector('.sy-log ol').getBoundingClientRect(), seen = [...document.querySelectorAll('.sy-log-entry')].filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > box.top + 3 && r.top < box.bottom - 3; }); return { last: seen.at(-1)?.querySelector('b').textContent, cut: seen[0]?.getBoundingClientRect().top < box.top - 3 }; });
  await draw(17); await expect.poll(rows).toEqual({ last: '17', cut: false });
  for (const [width, height] of [[1366, 700], [820, 1180], [1180, 820]]) await page.setViewportSize({ width, height });
  await expect.poll(rows).toEqual({ last: '17', cut: false });
  await draw(18); await expect.poll(rows).toEqual({ last: '18', cut: false });
  await page.locator('.sy-log ol').evaluate((el) => el.scrollTo(0, 0)); await expect.poll(async () => (await rows()).last).not.toBe('18');
  await page.waitForTimeout(100); // bewusst: das Rollereignis kommt erst mit dem nächsten Bild
  const held = (await rows()).last; await draw(19);
  await page.waitForTimeout(100); // bewusst: Der Verlauf darf nicht ans Ende springen
  expect((await rows()).last).toBe(held);
});

test('Stadtplan: Das Ergebnis steht neben dem Plan und verdeckt weder ihn noch den Fundort', async ({ page, app }, info) => {
  test.skip(info.project.name === 'mobil', 'breite Fenster');
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, app);
  for (const [width, height] of [[801, 700], [860, 700], [900, 700], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { const v = JSON.parse(JSON.stringify(lastState)), x = v.players.find((p) => p.role === 'x'), team = v.players.filter((p) => p.role !== 'x'); v.phase = 'over'; v.turnId = null; v.g.legal = []; v.g.xPosition = v.g.detectives[0].station = 49; v.g.move = 5; v.result = { winners: team.map((p) => p.id), text: 'Mr. X wurde gefasst.', points: Object.fromEntries(v.players.map((p) => [p.id, p === x ? 0 : 1])) }; for (const f of socket.listeners('state')) f(v); });
    await expect(page.locator('.kg-over-card')).toBeVisible();
    await expect.poll(() => page.evaluate(() => { const card = document.querySelector('.kg-over-card').getBoundingClientRect(), plan = document.querySelector('.sy-map-card').getBoundingClientRect(), view = document.querySelector('.sy-viewport').getBoundingClientRect(), stop = document.querySelector('.sy-stop[data-to="49"]').getBoundingClientRect(); return card.left >= plan.right - 1 && stop.right <= view.right && stop.left >= view.left && stop.bottom <= view.bottom; }), { message: `${width}x${height}` }).toBe(true);
  }
});

test('Stadtplan: zwei Finger vergrößern um ihre Mitte', async ({ page, app }, info) => {
  test.skip(info.project.name !== 'mobil' || info.project.use.browserName === 'firefox', 'Touch');
  await open(page, app);
  const before = await state(page);
  const point = await page.evaluate(() => {
    const view = document.querySelector('.sy-viewport'), r = view.getBoundingClientRect(), y = r.top + r.height / 2, x = r.left + r.width / 2, target = document.elementFromPoint(x, y);
    const fire = (type, gap) => target.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, touches: gap ? [new Touch({ identifier: 1, target, clientX: x - gap, clientY: y }), new Touch({ identifier: 2, target, clientX: x + gap, clientY: y })] : [] }));
    fire('touchstart', 40); fire('touchmove', 60); fire('touchmove', 70); fire('touchend', 0);
    return true;
  });
  expect(point).toBe(true);
  const after = await state(page); expect(after.width / before.width).toBeGreaterThan(1.6); expect(Math.abs(after.x - before.x)).toBeLessThan(0.03); expect(Math.abs(after.y - before.y)).toBeLessThan(0.03);
});

test('Stadtplan: eigene Figur und alle erlaubten Ziele sind am Zuganfang in jeder Fenstergröße zu sehen', async ({ page, app }, info) => {
  test.skip(info.project.name === 'mobil', 'prüft alle Größen selbst'); test.setTimeout(60000);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await open(page, app);
  await eachScreen(page, async (name) => {
    await page.reload(); await expect(page.locator('.sy-map')).toBeVisible(); await myTurn(page);
    expect(await fitsWidth(page), name).toBe(true);
    const seen = await page.evaluate(() => { const r = document.querySelector('.sy-viewport').getBoundingClientRect(), inside = (el) => { const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; return x > r.left && x < r.right && y > r.top && y < r.bottom && y < innerHeight; };
      return { own: inside(document.querySelector(`.sy-stop[data-to="${lastState.g.detectives.find((d) => d.id === lastState.you.id).station}"]`)), taxi: [...document.querySelectorAll('.sy-stop.can')].every(inside), below: document.querySelector('.sy-destinations').getBoundingClientRect().bottom <= innerHeight + 1 }; });
    expect(seen, name).toEqual({ own: true, taxi: true, below: true });
  });
});
