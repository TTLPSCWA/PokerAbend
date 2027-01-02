// Pokertisch in kleinen Fenstern. Bis 3.36.0 blieb vom Namen eines Bots oft nur „B.“, weil seine Stärke danebenstand, am Handy lagen die Schilder
// der Mitspieler über Pot und Karten, und am Handende verdeckte die Wertung den Knopf „Nächste Hand“. Der Tisch füllt jetzt den Platz, den die
// Aktionsleiste lässt; wird es zu eng, werden die Schilder flach.
import { test, expect } from './helpers.js';
import { hostRoom } from './table.js';
import { holdStates, releaseStates } from './room-state.js';
import { expectRoomAction as emit } from './room-action.js';
import { measureText, resize } from './responsive-measure.js';

/** Was am Tisch nicht zu lesen oder zu erreichen ist, als lesbare Liste */
const tableProblems = () => {
  const rect = (e) => e.getBoundingClientRect(), shown = (e) => e.getClientRects().length > 0, found = [];
  const lap = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const plates = [...document.querySelectorAll('.seat .plate')].filter(shown).map((e) => ({ name: e.querySelector('.p-name > span').textContent, me: !!e.closest('.me'), at: rect(e), text: e.querySelector('.p-name > span') }));
  const wrap = rect(document.querySelector('.table-wrap')), dock = document.querySelector('#dock');
  const middle = [...document.querySelectorAll('.pot-box, #board > *')].filter(shown).map((e) => [e.className.split(' ')[0], rect(e)]);
  for (const line of document.querySelectorAll('#felt-msg > *')) { const range = document.createRange(); range.selectNodeContents(line); middle.push(...[...range.getClientRects()].map((r) => ['Meldung', r])); }
  for (const p of plates) {
    if (!p.me && p.text.scrollWidth > p.text.clientWidth) found.push(`Name abgeschnitten: ${p.name}`);
    for (const [what, at] of middle) if (lap(p.at, at) > 4) found.push(`${p.name} über ${what}`);
    if (p.at.left < wrap.left - 1 || p.at.right > wrap.right + 1 || p.at.top < wrap.top - 1 || p.at.bottom > wrap.bottom + 1) found.push(`${p.name} ragt aus dem Tischbereich`);
  }
  plates.forEach((a, i) => plates.slice(i + 1).forEach((b) => { if (lap(a.at, b.at) > 4) found.push(`${a.name} über ${b.name}`); }));
  if (dock.scrollWidth > dock.clientWidth + 1) found.push(`Aktionsleiste breiter als ihr Platz: ${dock.scrollWidth} > ${dock.clientWidth}`);
  for (const e of document.querySelectorAll('#dock .btn, [data-result-stage] .btn')) if (shown(e) && e.scrollWidth > e.clientWidth + 1) found.push(`Knopf zu schmal: ${e.textContent.trim()}`);
  const result = document.querySelector('#game > [data-result-stage]');
  if (result && (lap(rect(result), rect(dock)) > 1 || lap(rect(result), wrap) > 1 || rect(result).bottom > innerHeight + 1)) found.push('Wertung liegt über Tisch oder Aktionsleiste');
  return found;
};
const PHONES = [[360, 800], [390, 664], [390, 844], [412, 780], [844, 390], [900, 450]], WIDE = [[768, 1024], [820, 1180], [960, 540], [1024, 768], [1280, 720], [1440, 900]];

for (const [game, players, sizes] of [
  ['poker', 4, [[320, 568], [375, 553], [640, 360], [641, 720], [667, 331], ...PHONES, ...WIDE]],
  ['poker', 6, [[640, 360], [641, 720], [667, 331], ...PHONES, ...WIDE]],
  ['poker', 9, [...PHONES, ...WIDE]],
  ['omaha', 6, [[640, 360], [641, 720], ...PHONES, ...WIDE]],
]) test(`${game} zu ${players}: Namen, Pot, Karten und Knöpfe bleiben im Zug, in der Pause und am Handende frei`, async ({ page, app }) => {
  test.setTimeout(120_000);
  const check = async (when) => {
    for (const [width, height] of sizes) {
      await resize(page, { width, height });
      await expect.poll(async () => [...await page.evaluate(tableProblems), ...await page.evaluate(measureText)], { message: `${when}, ${width} × ${height}` }).toEqual([]);
    }
  };
  await page.setViewportSize({ width: 1280, height: 720 });
  await hostRoom(page, app, game, { name: 'Wolfgang-Maximil', sit: { seat: 0 }, bots: players - 1, settings: { turnTime: 60, autoNext: false }, start: true });
  await expect(page.locator('#dock [data-act=fold]')).toBeVisible({ timeout: 30_000 });
  await check('eigener Zug');
  await emit(page, 'gamePause', { paused: true });
  await expect(page.locator('body')).toHaveClass(/frozen/);
  const seats = () => page.locator('.seat').evaluateAll((els) => els.map((e) => [e.offsetLeft, e.offsetTop, !!e.closest('#table') && e.offsetParent === document.querySelector('#table')]));
  // Bis 3.36.0 rutschten in der Pause alle Plätze an den oberen Rand: Ein Filter machte ihren leeren Behälter zum Bezugsrahmen.
  expect((await seats()).every(([, , onTable]) => onTable), 'Plätze richten sich nach dem Tisch').toBe(true);
  for (const [width, height] of sizes) { await resize(page, { width, height }); await expect.poll(() => page.evaluate(tableProblems), { message: `Pause, ${width} × ${height}` }).toEqual([]); }
  await emit(page, 'gamePause', { paused: false });
  await emit(page, 'action', { type: 'fold', id: 'klein-aus' });
  await expect(page.locator('#game > [data-result-stage]')).toBeVisible({ timeout: 40_000 });
  await check('Handende');
  // Gewinnkarten rücken ein Stück nach oben, eine lange Meldung schiebt die Reihe noch höher. Wann beides zusammenkommt, entscheidet das Blatt; hier immer.
  await page.evaluate(() => {
    const { hand } = S, [pot] = hand.result.pots;
    hand.board = [...hand.board, '2s', '7d', '3h', '2d', '9s'].slice(0, 5);
    hand.result.pots = [{ ...pot, cards: hand.board, winners: [1], names: ['Bot 1'], amount: 200, hand: 'Zwei Paare, Dreien und Zweien' }];
    render();
  });
  await check('Handende, alle Karten gewinnen');
  await page.locator('[data-do=nextHand]').click();
  await expect(page.locator('#game > [data-result-stage]')).toHaveCount(0);
});

test('Die Liste der Pokerhände steht neben dem Tisch: Am Handende liegt die Wertung unter beiden, nicht hinter der Liste', async ({ page, app }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 3, settings: { turnTime: 60, autoNext: false }, start: true });
  await expect(page.locator('#dock [data-act=fold]')).toBeVisible({ timeout: 30_000 });
  await page.locator('.hands-btn').click();
  await expect(page.locator('#panel .hands-table')).toBeVisible();
  await emit(page, 'action', { type: 'fold', id: 'liste-aus' });
  await expect(page.locator('#game > [data-result-stage]')).toHaveCount(1, { timeout: 40_000 });
  for (const [width, height] of [[1100, 700], [1280, 720], [1440, 900], [1920, 1080]]) {
    await resize(page, { width, height });
    await expect.poll(() => page.evaluate(() => {
      const [top, panel, table, result, dock] = ['.topbar', '#panel', '.table-wrap', '[data-result-stage]', '#dock'].map((s) => document.querySelector('#game > ' + s).getBoundingClientRect());
      const close = (a, b) => Math.abs(a - b) <= 1;
      return { liste: close(panel.top, top.bottom) && close(panel.bottom, result.top) && close(panel.right, table.left), wertung: result.height >= 40 && close(result.width, innerWidth) && close(result.bottom, dock.top), tisch: table.height > innerHeight * .4 };
    }), { message: `${width} × ${height}` }).toEqual({ liste: true, wertung: true, tisch: true });
  }
  await page.getByRole('button', { name: 'Ergebnis schließen' }).click();
  await expect(page.locator('#game > [data-result-stage]')).toHaveCount(0);
});

test('Poker am Handy: Wer Karten zeigt, behält auch zwischen flachen Schildern Name und Karten', async ({ page, app }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 8, start: true });
  await expect.poll(() => page.evaluate(() => !!lastState?.hand)).toBe(true);
  await emit(page, 'gamePause', { paused: true });
  await expect(page.locator('#game')).toHaveAttribute('data-crowded', '');
  await expect(page.locator('.seat:not(.me) .av-wrap').filter({ visible: true })).toHaveCount(0);
  const view = await page.evaluate(() => {
    for (const seat of [2, 5]) S.seats[seat].cards = ['Ah', 'Kd'];
    render();
    return [2, 5].map((seat) => {
      const plate = document.querySelector(`[data-seat="${seat}"]`), box = (sel) => plate.querySelector(sel).getBoundingClientRect();
      const cards = [...plate.querySelectorAll('.seat-cards .card')].map((c) => c.getBoundingClientRect());
      return { cards: cards.length, below: Math.max(...cards.map((c) => c.bottom)) <= box('.p-name').top + 2 };
    });
  });
  expect(view).toEqual([{ cards: 2, below: true }, { cards: 2, below: true }]);
});

/** Meldungen im echten Sitzrenderer prüfen, einschließlich ihrer Grenzen im eigenen Schild. */
const coveredTags = () => {
  const seats = [...document.querySelectorAll('.seat')].filter((e) => e.getClientRects().length);
  const lap = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const name = (seat) => seat.querySelector('.p-name > span').textContent;
  const middle = [...document.querySelectorAll('.pot-box, #board > *')];
  const obstacle = (label, element) => ({ label, rect: element.getBoundingClientRect() });
  return seats.flatMap((seat) => [...seat.querySelectorAll('.p-notes :is(.plaque, .p-turn)')].flatMap((tag) => {
    const rect = tag.getBoundingClientRect(), plate = seat.querySelector('.plate').getBoundingClientRect();
    const overlaps = [
      ...middle.map((e) => obstacle(e.className, e)),
      ...seats.filter((other) => other !== seat).flatMap((other) => [...other.querySelectorAll('.plate, .plaque')].map((e) => obstacle(`${e.className} von ${name(other)}`, e))),
    ].filter((item) => lap(rect, item.rect) > 2).map((item) => item.label);
    if (rect.left < plate.left - 1 || rect.right > plate.right + 1 || rect.top < plate.top - 1 || rect.bottom > plate.bottom + 1) overlaps.unshift('außerhalb des eigenen Schildes');
    return overlaps.map((label) => `${tag.textContent} an ${name(seat)} mit ${label}`);
  }));
};
// In 3.37.0 lagen „Fold“ und „Call“ zu acht und zu neunt bis zu 17 px unter dem nächsten Schild, vor allem sobald „Heute noch?“ dem Tisch Höhe nahm.
test('Poker am Handy zu neunt: „Fold“ und „Call“ bleiben zwischen den Schildern frei, mit und ohne Anstupser', async ({ page, app }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 720 });
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 8, settings: { turnTime: 120, autoNext: false, nudge: false }, start: true });
  await expect(page.locator('#dock [data-act=fold]')).toBeVisible({ timeout: 30_000 });
  await holdStates(page);
  try {
    for (const swap of [0, 1]) {
      // Auf denselben acht öffentlichen Gegnerplätzen abwechselnd Fold und Call darstellen.
      await page.evaluate((swap) => {
        const view = structuredClone(lastState);
        for (const [i, seat] of view.seats.entries()) {
          if (!seat || i === view.you.seat) continue;
          seat.allIn = seat.sittingOut = seat.busted = false;
          seat.connected = true;
          seat.folded = i % 2 === swap;
          seat.lastAction = seat.folded ? 'Fold' : 'Call';
        }
        current.onState(view);
      }, swap);
      await expect(page.locator('.seat:not(.me) .p-notes .plaque.status')).toHaveText(Array(4).fill('Fold'));
      await expect(page.locator('.seat:not(.me) .p-notes .plaque.act')).toHaveText(Array(4).fill('Call'));
      for (const nudge of [false, true]) {
        await page.locator('.nudge-pop').evaluate((e, on) => { e.hidden = !on; }, nudge);
        for (const [width, height] of [[360, 640], [360, 800], [390, 664], [412, 780], [667, 375], [844, 390]]) {
          await resize(page, { width, height });
          await expect.poll(() => page.evaluate(coveredTags), { message: `${width} × ${height}, ${nudge ? 'mit' : 'ohne'} Anstupser` }).toEqual([]);
        }
      }
    }
    const activeAction = (own, action, flop = false) => page.evaluate(({ own, action, flop }) => {
      const view = structuredClone(lastState);
      const seat = own ? view.you.seat : view.seats.findIndex((player, index) => index !== view.you.seat && player?.inHand && !player.folded && !player.allIn);
      if (seat < 0) throw new Error('Kein regulär aktiver Gegenspieler im öffentlichen Stand');
      view.hand.toAct = seat;
      if (!own) view.legal = null;
      if (flop) {
        const cards = new Set(view.seats[view.you.seat].cards);
        view.hand.street = 'flop';
        view.hand.board = ['Ah', 'Kd', '7s', '3c', '5d'].filter((card) => !cards.has(card)).slice(0, 3);
      }
      view.seats[seat].lastAction = action;
      current.onState(view);
    }, { own, action, flop });
    for (const [width, height] of [[320, 568], [390, 844]]) {
      await resize(page, { width, height });
      await activeAction(true, 'Call');
      const own = page.locator('.seat.me.turn');
      await expect(own.locator('.p-notes')).toHaveText('Am ZugCallDu');
      await expect(own).toBeHidden();
      await expect(page.locator('#dock .turn-banner')).toBeVisible();

      const notes = page.locator('.seat.turn:not(.me) .p-notes');
      const panelHeight = () => notes.evaluate((el) => [el.offsetHeight, el.closest('.plate').offsetHeight]);
      await activeAction(false, null);
      await expect(notes).toHaveText('Am Zug');
      const baseline = await panelHeight();
      for (const action of ['Call', 'Raise']) {
        await activeAction(false, action);
        await expect(notes.locator('.plaque.act')).toHaveText(action);
        expect(await panelHeight(), `${action}, ${width} × ${height}`).toEqual(baseline);
        await expect.poll(() => page.evaluate(coveredTags), { message: `${action}, ${width} × ${height}` }).toEqual([]);
      }
      await activeAction(false, 'Call', true);
      await expect(page.locator('#board .card')).toHaveCount(3);
      await expect(page.locator('#pot .pot-box.main')).toBeVisible();
      await expect.poll(() => page.evaluate(coveredTags), { message: `Call mit offenen Karten und Pot, ${width} × ${height}` }).toEqual([]);
    }
  } finally { await releaseStates(page); }
});

test('Poker am Tablet: Der Tisch bleibt gleich groß, egal wie hoch die Aktionsleiste gerade ist', async ({ page, app }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 3, settings: { turnTime: 60, autoNext: false }, start: true });
  const size = () => page.locator('#table').evaluate((t) => `${t.offsetWidth} × ${t.offsetHeight}`), dock = () => page.locator('#dock').evaluate((d) => d.offsetHeight);
  await expect(page.locator('#dock [data-act=fold]')).toBeVisible({ timeout: 15_000 });
  const mine = { size: await size(), dock: await dock() };
  await emit(page, 'action', { type: 'fold', id: 'klein-1' });
  await expect(page.locator('#dock [data-act=fold]')).toHaveCount(0);
  expect(await dock()).toBeLessThan(mine.dock);
  expect(await size()).toBe(mine.size);
});

test('Poker: In flachen Fenstern steht „Spiel starten“ in der Aktionsleiste, sonst auf dem Filz, und ist überall ganz zu sehen', async ({ page, app }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 8 });
  const start = page.locator('[data-do=start]');
  for (const [width, height, bar] of [[640, 360, true], [844, 390, true], [360, 800, false], [768, 1024, false], [1280, 720, false]]) {
    await resize(page, { width, height });
    await expect(start).toHaveCount(1);
    await expect(page.locator('#dock [data-do=start]')).toHaveCount(bar ? 1 : 0);
    await expect.poll(() => start.evaluate((e) => {
      const b = e.getBoundingClientRect(), clip = (e.closest('.felt') || document.querySelector('#dock')).getBoundingClientRect(), hits = [b.left + 6, b.right - 6].every((x) => [b.top + 6, b.bottom - 6].every((y) => e.contains(document.elementFromPoint(x, y))));
      return hits && b.top >= clip.top && b.bottom <= clip.bottom;
    }), { message: `${width} × ${height}` }).toBe(true);
  }
  await start.click();
  await expect.poll(() => page.evaluate(() => !!lastState?.hand)).toBe(true);
});
