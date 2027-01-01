import { REPEATED, contrastProblems } from './a11y-measure.js';
import {test,expect,login} from './release-helpers.js';
import { fitsWidth } from './screens.js';
import { resize } from './responsive-measure.js';
import { hostRoom, fullTable, startRound, drawn } from './table.js';
import { holdStates } from './room-state.js';
async function start(page,app,id){
 await hostRoom(page,app,id,{bots:1,start:true});
 await page.evaluate(()=>I18n.select('en'));
}
test('Release regression: Kniffel score labels and kept dice switch from German to English in the running game',async({page,app})=>{
 await start(page,app,'kniffel');await expect(page.locator('.kn-sheet')).toContainText('Ones');await expect(page.locator('.kn-sheet')).toContainText('Upper total');await expect(page.locator('.kn-sheet')).not.toContainText('Einser');
 await page.locator('[data-g=roll]').click();await expect(page.locator('[data-g=keep]').first()).toBeVisible();await page.locator('[data-g=keep]').first().click();await expect(page.locator('.kn-slot.kept small').first()).toHaveText('kept');
 await expect(page.locator('#kg-dock')).toContainText('Tap dice to keep');await expect(page.locator('[data-g=roll]')).toContainText('Roll again');
 await page.evaluate(()=>I18n.select('de'));await expect(page.locator('.kn-sheet')).toContainText('Einser');await expect(page.locator('.kn-slot.kept small').first()).toHaveText('bleibt');
});
test('Release regression: Connect Four colours and move instructions switch language without changing the position',async({page,app})=>{
 await start(page,app,'viergewinnt');const before=await page.evaluate(()=>lastState.g.board);await expect(page.locator('#game-root')).toContainText('Red');await expect(page.locator('#kg-dock')).toContainText('Tap a column');
 await page.evaluate(()=>I18n.select('de'));await expect(page.locator('#game-root')).toContainText('Rot');expect(await page.evaluate(()=>lastState.g.board)).toEqual(before);
});
test('Release regression: paused local puzzles keep Rules and Resume reachable by pointer',async({page,app})=>{
 test.setTimeout(60000);await login(page,app);
 for(const id of ['block-puzzle','solitaire','mahjong-solitaire','match-3']){
  await page.evaluate(id=>{location.hash='#solo/'+id;},id);await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible();await page.locator('[data-setup] button[type=submit]').click();
  await page.locator('.sp-common [data-action=pause]').click();await expect(page.locator('.sp-paused')).toBeVisible();
  await page.locator('.sp-details').first().locator('summary').click({timeout:2500});await expect(page.locator('.sp-details').first()).toHaveAttribute('open','');
  await page.locator('.sp-paused [data-action=pause]').click();await expect(page.locator('.sp-paused')).toHaveCount(0);
 }
});
// Bis 3.37.1 gewann die Farbe der gemeinsamen Knopfreihe (.so-btns): Die Namen der Zutaten standen dunkel auf Dunkelgrün.
test('Release regression: Memory Kitchen shows readable ingredient names while cooking',async({page,app})=>{
 await hostRoom(page,app,'gedaechtnis-kueche',{bots:1,start:true});
 await expect(page.locator('.gk-ing')).toHaveCount(8,{timeout:20000});
 await expect.poll(()=>contrastProblems(page,'#kg-main')).toEqual([]);
});
test('Release regression: the unranked notice does not cover the UNO table heading',async({page,app})=>{
 await start(page,app,'farbenchaos');
 const boxes=await page.evaluate(()=>{const notice=document.querySelector('#game-root .rank-chip').getBoundingClientRect(),heading=document.querySelector('#game-root .cw-table-head').getBoundingClientRect();return {bottom:notice.bottom,top:heading.top};});
 expect(boxes.bottom).toBeLessThanOrEqual(boxes.top);
});
test('Release regression: enlarged phone boards retain horizontal position when selecting and editing cells', async ({ page, app }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, app);
  await page.evaluate(() => { location.hash = '#solo/sudoku'; });
  const game = page.locator('[data-solo="sudoku"]');
  await expect(game).toBeVisible();
  await game.locator('[data-setup] button[type=submit]').click();
  await game.locator('[data-fit]').uncheck(); // am Handy steht zuerst das ganze Brett da, vergrößert rollt es
  const save = () => page.evaluate(() => JSON.parse(localStorage.getItem('poker:singleplayer:sudoku')).state);
  const cell = (await save()).givens.findIndex((value, i) => !value && i % 9 >= 7);
  expect(cell).toBeGreaterThan(0);
  const boardSelector = '.sp-board-wrap', cellSelector = boardSelector + ' [data-cell="' + cell + '"]';
  const target = game.locator(cellSelector);
  await target.scrollIntoViewIfNeeded();
  // Measured from the game, which stays: every redraw replaces the board, and one that is already gone always reports 0.
  const offset = await game.evaluate((root, selector) => {
    const board = root.querySelector(selector);
    board.scrollLeft = board.scrollWidth;
    return board.scrollLeft;
  }, boardSelector);
  expect(offset).toBeGreaterThan(0);
  const assertOffset = async () => expect(await game.evaluate((root, selector) => root.querySelector(selector).scrollLeft, boardSelector)).toBe(offset);
  const { x, y, onTop } = await game.evaluate((root, selector) => {
    const el = root.querySelector(selector), box = el.getBoundingClientRect(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    return { x, y, onTop: el.contains(document.elementFromPoint(x, y)) };
  }, cellSelector);
  expect(onTop).toBe(true);
  if (info.project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(target).toHaveAttribute('aria-selected', 'true');
  await assertOffset();
  await page.keyboard.press('1');
  expect((await save()).values[cell]).toBe(1);
  await assertOffset();
  expect(await fitsWidth(page)).toBe(true);
});
/** Zeichnet den Tisch mit einem abgewandelten Stand: change bekommt window.changed, eine Kopie. Neue Stände vom Server warten so lange. */
async function show(page, change, value) {
  await drawn(page); await holdStates(page);
  await page.evaluate(() => { window.changed = structuredClone(lastState); });
  await page.evaluate(change, value);
  await page.evaluate(() => current.onState(window.changed));
}
// Bis 3.50.0 ragte „ausgeschieden“ auf schmalen Handys aus seinem Schild, weil die Herzen in derselben Zeile standen.
test('Release regression: Dice duel keeps "eliminated" inside its chip on narrow phones', async ({ page, app }) => {
  await hostRoom(page, app, 'wuerfelduell', { bots: 2, start: true });
  await show(page, () => { const s = window.changed; s.g.health[s.players.find((p) => p.id !== s.you.id).id] = 0; });
  for (const width of [320, 360, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const over = await page.locator('.wd-roster li.out .wk-chip').first().evaluate((chip) => { const text = document.createRange(); text.selectNodeContents(chip); return text.getBoundingClientRect().right - chip.getBoundingClientRect().right; });
    expect(over, `${width} px`).toBeLessThanOrEqual(0);
  }
});
// Der Platz neben der angesteuerten Karte verschwand beim Drücken: Die Reihe rutschte weg und der Tipp traf keine Karte.
test('Release regression: President shows keyboard focus and keeps the next click on a card', async ({ page, app }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await hostRoom(page, app, 'praesident', { bots: 2, start: true });
  const hand = ['3s', '4h', '5d', '6c', '7s', '9h', 'Ts', 'Td', 'Qh', 'Kc', 'Ad', 'As', '2h', '3h', '3d', '6h', 'Kd', '9d'];
  await show(page, (hand) => { const s = window.changed; s.turnId = s.you.id; s.g.hand = hand; s.g.table = { count: 1, rank: '8', by: s.players.find((p) => p.id !== s.you.id).id, cards: ['8s'] }; }, hand);
  const card = (c) => page.locator(`.kg-hand [data-c="${c}"]`), look = (c) => card(c).evaluate((e) => { const s = getComputedStyle(e); return [s.outlineStyle, s.outlineWidth, s.boxShadow].join(); });
  const focused = '9h', next = 'Kc', before = await look(focused);
  await page.keyboard.press('Shift'); await card(focused).focus();
  expect(await look(focused), 'Der Rahmen kommt mit dem Fokus dazu').not.toBe(before);
  const at = await card(next).evaluate((e) => { const r = e.getBoundingClientRect(), y = r.top + r.height / 2, xs = []; for (let x = r.left + 1; x < r.right; x++) if (document.elementFromPoint(x, y)?.closest('.kc') === e) xs.push(x); return { x: xs[xs.length >> 1], y }; });
  await page.mouse.click(at.x, at.y);
  await expect(card(next)).toHaveClass(/\bsel\b/);
});
// Die helle Kleinschrift dunkler Tische stand auf dem hellen Zettel.
test('Release regression: Draw and guess shows a readable message after a wrong guess', async ({ page, app, browser }) => {
  const table = await fullTable(page, app, browser, 'malen-raten');
  try {
    await startRound(page);
    await show(page, () => { const s = window.changed; Object.assign(s.g, { stage: 'write', artist: s.players.find((p) => p.id !== s.you.id).id, prompt: null, draw: false, canWrite: true, mine: 'Boot', ready: false }); });
    await expect(page.locator('.pk-q small')).toContainText('Boot');
    expect(await contrastProblems(page, '.pk-q')).toEqual([]);
  } finally { await table.close(); }
});
// In 3.50.0 lag der Schein am Spielende als Fläche über dem ganzen Tisch und hellte auch die Knöpfe und Texte auf.
for (const winner of ['dorf', 'wolf']) test(`Release regression: Werewolf ending (${winner}) tints the scene, not the buttons and texts`, async ({ page, app }) => {
  await hostRoom(page, app, 'werwolf', { bots: 5, start: true });
  await show(page, (winner) => { Object.assign(window.changed, { phase: 'over', turnId: null }); window.changed.g.winner = winner; }, winner);
  const effect = winner === 'wolf' ? 'vollmond' : 'sonne', table = page.locator('#kg');
  await expect(table).toHaveAttribute('data-xp', effect);
  // Der Schein steht nur 2,5 s. Für die Messung bleibt er an, auch auf langsamen Rechnern.
  await table.evaluate((e, effect) => new MutationObserver(() => { if (e.dataset.xp !== effect) e.dataset.xp = effect; }).observe(e, { attributes: true, attributeFilter: ['data-xp'] }), effect);
  await expect(page.locator('#kg > .xp-layer')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(page.locator('#kg-dock [data-kit=start]')).toBeVisible();
  expect(await contrastProblems(page, '#kg-dock')).toEqual([]);
  await expect(table).toHaveAttribute('data-xp', effect);
});
/** Pokertisch am Handende mit festen Karten: Platz 0 und 1 teilen sich den Pot, alle anderen verlieren. Außen liegen abgedunkelte Tischkarten. */
const endHand = (page, winners) => show(page, (winners) => {
  const s = window.changed, deck = 'KhQd5cAsJh4d6c9hTh8d2cKs3h5dJc2h6dAc4hQcAd8h3dKc9cTd7sAh5sJs4c6hKd3c8s9s'.match(/../g), board = ['7h', '8c', '9d', 'Tc', 'Jd'];
  Object.assign(s, { legal: null, strength: null, nextAt: null });
  for (const p of s.seats.filter(Boolean)) Object.assign(p, { cards: deck.splice(0, s.game === 'omaha' ? 4 : 2), folded: false, allIn: false, bet: 0 });
  const cards = ['8c', '9d', ...winners.flatMap((seat) => s.seats[seat].cards.slice(0, 2))], hand = 'Zwei Paare, Dreien und Zweien';
  Object.assign(s.hand, { done: true, toAct: -1, street: 'done', board, pots: [], result: { showdown: true, hands: {}, pots: [{ amount: 1200, winners, names: winners.map((seat) => s.seats[seat].name), cards, hand }] } });
}, winners).then(() => expect(page.locator('#game > [data-result-stage]')).toBeVisible()); // danach ist die Aufteilung fertig
// Der Schatten der Spielerschilder fiel auf die äußeren Tischkarten. Abgedunkelte Karten hatten dort zu wenig Kontrast, bei vier Farben auch sonst.
for (const [id, bots] of [['omaha', 8], ['poker', 5]]) test(`Release regression: ${id} cards of winners and losers stay readable at the end of a hand`, async ({ page, app }) => {
  await hostRoom(page, app, id, { sit: { seat: 0 }, bots, start: true });
  await endHand(page, [0, 1]);
  const colour = (card) => page.locator(`.board .card.${card}`).evaluate((e) => getComputedStyle(e).color.match(/\d+/g).map(Number));
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 640, height: 360 }, { width: 1440, height: 900 }]) {
    for (const four of [false, true]) {
      // Angehalten wird der ganze Tisch noch einmal dunkler
      for (const frozen of id === 'poker' && size.width >= 390 ? [{}, null] : [null]) {
        await page.evaluate(([four, frozen]) => { prefs.fourColor = four; S.frozen = frozen; current.onPrefs(); }, [four, frozen]); await resize(page, size);
        expect(await contrastProblems(page, '#game'), `${size.width} px${four ? ', vier Farben' : ''}${frozen ? ', angehalten' : ''}`).toEqual([]);
      }
      await expect(page.locator('.board .card.win'), 'Gemessen wurden Gewinnkarten').toHaveCount(2);
      await expect(page.locator('.board .card.dim'), 'und abgedunkelte').toHaveCount(3);
      const [red, , blue] = await colour('d.dim');
      expect(four ? blue > red : red > blue, 'Karo ist nur bei vier Farben blau, auch abgedunkelt').toBe(true);
    }
  }
});
// Zu zweit reicht das obere Schild auf dem kleinsten Handy bis zu den Tischkarten, am weitesten mit sehr großen eigenen Karten. Sie dürfen „Gewinnt“ nicht verdecken und müssen neben dem Schein lesbar bleiben.
test('Release regression: Poker heads-up shows the winner in front of the board on the smallest phone', async ({ page, app }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await hostRoom(page, app, 'poker', { sit: { seat: 0 }, bots: 1, start: true });
  await page.evaluate(() => { prefs.cardSize = 'xl'; current.onPrefs(); }); // größere eigene Karten, noch weniger Platz am Tisch
  await endHand(page, [1]);
  await resize(page, { width: 320, height: 568 });
  const free = await page.locator('.seat.winner .plaque').evaluate((tag) => { const r = tag.getBoundingClientRect(); return [.1, .3, .5, .7, .9].map((x) => tag.parentElement.contains(document.elementsFromPoint(r.left + r.width * x, r.top + r.height * .7)[0])); });
  expect(free).toEqual([true, true, true, true, true]);
  expect(await contrastProblems(page, '#game')).toEqual([]);
});
test('Release regression: Kniffel names the last open box in the singular', async ({ page, app }) => {
  await hostRoom(page, app, 'kniffel', { bots: 1, start: true });
  await show(page, () => { const s = window.changed, sheet = s.g.sheets[s.you.id]; for (const field of Object.keys(sheet).slice(1)) sheet[field] = 5; });
  await expect(page.locator('.kn-stage')).toContainText('1 Feld offen');
  await page.evaluate(() => I18n.select('en'));
  await expect(page.locator('.kn-stage')).toContainText('1 box open');
});
// Nach jeder 7 steht der Räuber auf einer Zahl. Durchscheinend war sie auf dem Gelände kaum zu lesen.
test('Release regression: Trading towns keeps the number under the robber readable', async ({ page, app }) => {
  await hostRoom(page, app, 'staedtehandel', { bots: 2, start: true });
  await show(page, () => {});
  const fields = await page.evaluate(() => [...new Map(lastState.g.board.hexes.filter((h) => h.num).map((h) => [`${h.terrain} ${h.num === 6 || h.num === 8}`, h.id])).values()]);
  expect(fields.length).toBeGreaterThan(4);
  for (const id of fields) {
    await page.evaluate((id) => { window.changed = structuredClone(window.changed); window.changed.g.robber = id; current.onState(window.changed); }, id);
    await expect(page.locator('.st-token.dim')).toHaveCount(1);
    expect(await contrastProblems(page, '#kg-main'), `Feld ${id}`).toEqual([]);
  }
});
// Die Farbe für „Maus darauf“ gewann gegen die für „gewählt“: dunkle Schrift auf dunklem Grund, solange die Maus nach dem Klick liegen blieb.
test('Release regression: Skat shows the chosen suit readable while the mouse rests on it', async ({ page, app }) => {
  await hostRoom(page, app, 'skat', { bots: 2, start: true });
  await show(page, () => { const s = window.changed; s.turnId = s.you.id; Object.assign(s.g, { stage: 'declare', declarer: s.you.id, bd: null, game: null, isHand: false }); });
  for (const suit of ['s', 'c']) {
    const chip = page.locator(`.sk-chip[data-t="suit"][data-s="${suit}"]`);
    await chip.click(); await chip.hover();
    await expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(await contrastProblems(page, '.sk-games')).toEqual([]);
  }
});
test('Release regression: Scotland Yard keeps the active map size readable under the mouse', async ({ page, app }) => {
  await hostRoom(page, app, 'scotland-yard', { bots: 2, start: true });
  const whole = page.locator('[data-g="sy-zoom"][data-way="0"]');
  if (await whole.getAttribute('aria-pressed') !== 'true') await whole.click(); // am Handy beginnt die Karte vergrößert
  await whole.hover();
  await expect(whole).toHaveAttribute('aria-pressed', 'true');
  expect(await contrastProblems(page, '.sy-zoom')).toEqual([]);
});
// Die Karten der Spieler waren so niedrig wie ihre Leiste. Der Rest des Textes stand darunter auf der Wiese.
test('Release regression: Game of life keeps the player texts inside their cards on phones', async ({ page, app }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await hostRoom(page, app, 'spiel-des-lebens', { bots: 3, start: true });
  await show(page, () => {});
  await expect(page.locator('.life-player')).toHaveCount(4);
  expect(await page.locator('.life-player').evaluateAll((all) => all.map((e) => e.scrollHeight - e.clientHeight))).toEqual([0, 0, 0, 0]);
  await page.locator('.life-stats').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  expect(await contrastProblems(page, '.life-stats')).toEqual([]);
});
// Karten, die gerade nicht passen, sind abgeblendet. Ihre großen Zahlen sollen trotzdem zu lesen sein: Rot im Grundspiel, Blau bei No Mercy.
for (const [variant, hand] of [['classic', ['3r@12', '7r@15', '9r@19', 'Dr@27', '8g@88']], ['no-mercy', ['Fb@141', 'Db@134', 'Fr@33', 'Ay@65', '8g@88']]]) test(`Release regression: UNO (${variant}) keeps cards readable that cannot be played`, async ({ page, app }) => {
  await hostRoom(page, app, 'farbenchaos', { variant, bots: 2, start: true });
  await show(page, (hand) => { const s = window.changed; s.turnId = s.you.id; Object.assign(s.g, { hand, playable: ['8g@88'] }); }, hand);
  await expect(page.locator('#kg-dock .kg-hand .kc:not(.can)')).toHaveCount(4);
  expect(await contrastProblems(page, '#kg-dock .kg-hand', { skip: REPEATED })).toEqual([]);
});
// Wer aussetzen muss, verblasst kurz. Name und Stand am Platz bleiben dabei lesbar, gemessen in der Mitte der Bewegung.
for (const [id, effect] of [['maumau', 'schlaf'], ['farbenchaos', 'aussetzen']]) test(`Release regression: ${id} keeps the seat readable while it skips a turn`, async ({ page, app }) => {
  await hostRoom(page, app, id, { bots: 3, start: true });
  await show(page, () => {});
  const moving = await page.evaluate((effect) => {
    for (const seat of document.querySelectorAll('#kg [data-pid]')) seat.dataset.xp = effect;
    const all = document.getAnimations().filter((a) => a.animationName?.startsWith('xp-') && a.effect.target.closest(`[data-xp='${effect}']`));
    for (const a of all) { a.playbackRate = 0; a.currentTime = a.effect.getComputedTiming().duration / 2; } // steht, auch für die Aufnahme
    return all.length;
  }, effect);
  expect(moving, 'Der Platz verblasst').toBeGreaterThan(1);
  expect(await contrastProblems(page, '#kg', { skip: REPEATED })).toEqual([]);
});
// Die Karte lag über ihrem Knopf und fing den Tipp ab: Mit mehreren offenen Angriffskarten blieb nur „Aufnehmen“.
test('Release regression: Durak takes the tap on the attacking card you want to beat', async ({ page, app }) => {
  await hostRoom(page, app, 'durak', { bots: 1, start: true });
  await show(page, () => { const s = window.changed, me = s.you.id; s.turnId = me; Object.assign(s.g, { defender: me, attacker: s.players.find((p) => p.id !== me).id, taking: false, trump: 's', hand: ['9h', '9d', 'Ks'], table: [{ a: '7h' }, { a: '7d' }] }); });
  await page.evaluate(() => { window.sent = []; socket.onAnyOutgoing((event, data) => window.sent.push([event, data?.card, data?.index])); });
  await page.locator('.kg-hand [data-c="9d"]').click();
  await expect(page.locator('.du-atk[data-g=hit]')).toHaveCount(2);
  await page.locator('.du-pair').nth(1).locator('.kc').click({ force: true }); // genau auf die Karte
  await expect.poll(() => page.evaluate(() => window.sent)).toContainEqual(['defend', '9d', 1]);
});
