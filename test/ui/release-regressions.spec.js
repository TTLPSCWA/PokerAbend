import { contrastProblems } from './a11y-measure.js';
import {test,expect,login} from './release-helpers.js';
import { fitsWidth } from './screens.js';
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
