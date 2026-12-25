import { extent, size } from '../../public/singleplayer/blockpuzzle-logic.js';
import { contrastProblems } from './a11y-measure.js';
import {test,expect,login} from './release-helpers.js';
import { fitsWidth } from './screens.js';
import { hostRoom } from './table.js';
async function start(page,app,id){
 await hostRoom(page,app,id,{bots:1,start:true});
 await page.evaluate(()=>window.gameRulesReady);await page.evaluate(()=>I18n.select('en'));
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
  const touch = Boolean(info.project.use.hasTouch);

  for (const id of ['sudoku', 'block-puzzle']) await test.step(id, async () => {
    await page.evaluate(game => { location.hash = '#solo/' + game; }, id);
    const game = page.locator('[data-solo="' + id + '"]');
    await expect(game).toBeVisible();
    const sudoku = id === 'sudoku';
    if (!sudoku) await game.locator('[name=difficulty]').selectOption('hard');
    await game.locator('[data-setup] button[type=submit]').click();
    const save = () => page.evaluate(gameId => JSON.parse(localStorage.getItem('poker:singleplayer:' + gameId)).state, id);
    const state = await save();
    const cell = sudoku
      ? state.givens.findIndex((value, i) => !value && i % 9 >= 7)
      : size(state) - extent(state.pieces[0]).cols;
    expect(cell).toBeGreaterThan(0);
    const boardSelector = sudoku ? '.sp-board-wrap' : '.solo-scroll';
    const cellSelector = boardSelector + ' [data-cell="' + cell + '"]';
    const target = game.locator(cellSelector);
    const piece = game.locator('[data-piece="0"]');

    if (!sudoku) {
      await piece.click();
      await expect(piece).toHaveAttribute('aria-pressed', 'true');
      // Off the board: scrolling it under the pointer would redraw the preview in the middle of the measurement. click() leaves a mouse there, on phones too.
      await page.mouse.move(2, 2);
    }
    await target.scrollIntoViewIfNeeded();
    // Measured from the game, which stays: every redraw replaces the board, and one that is already gone always reports 0.
    const offset = await game.evaluate((root, selector) => {
      const board = root.querySelector(selector);
      board.scrollLeft = board.scrollWidth;
      return board.scrollLeft;
    }, boardSelector);
    expect(offset).toBeGreaterThan(0);

    async function visiblePoint() {
      const point = await game.evaluate((root, selector) => {
        const el = root.querySelector(selector), box = el.getBoundingClientRect();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        return { x, y, onTop: el.contains(document.elementFromPoint(x, y)) };
      }, cellSelector);
      expect(point.onTop).toBe(true);
      return point;
    }
    const assertOffset = async () => expect(await game.evaluate((root, selector) => root.querySelector(selector).scrollLeft, boardSelector)).toBe(offset);
    const clickCell = async () => {
      const { x, y } = await visiblePoint();
      if (touch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };

    if (sudoku) {
      await clickCell();
      await expect(target).toHaveAttribute('aria-selected', 'true');
      await assertOffset();
      await page.keyboard.press('1');
      expect((await save()).values[cell]).toBe(1);
    } else {
      // Hover creates a new board before the mouse can place the shape.
      // Touch shows the same preview on the first tap.
      if (touch) await clickCell();
      else {
        const { x, y } = await visiblePoint();
        await page.mouse.move(x, y);
      }
      await expect(target).toHaveAttribute('tabindex', '0');
      await assertOffset();
      await clickCell();
      expect((await save()).placed).toBe(state.placed + 1);
    }
    await assertOffset();
    expect(await fitsWidth(page)).toBe(true);
  });
});
