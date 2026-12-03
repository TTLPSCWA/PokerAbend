import { extent, size } from '../../public/singleplayer/blockpuzzle-logic.js';
import {test,expect,login,selectGame} from './release-helpers.js';
async function start(page,app,id){
 await login(page,app);await selectGame(page,id);await page.locator('#host-form button[type=submit]').click();
 await page.evaluate(()=>send('sit'));await page.evaluate(()=>send('addBot'));await page.evaluate(()=>send('start'));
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
    const board = game.locator(sudoku ? '.sp-board-wrap' : '.solo-scroll').first();
    const target = board.locator('[data-cell="' + cell + '"]');
    const piece = game.locator('[data-piece="0"]');

    if (!sudoku) {
      await piece.click();
      await expect(piece).toHaveAttribute('aria-pressed', 'true');
    }
    await target.scrollIntoViewIfNeeded();
    const offset = await board.evaluate(el => {
      el.scrollLeft = el.scrollWidth;
      return el.scrollLeft;
    });
    expect(offset).toBeGreaterThan(0);

    async function visiblePoint() {
      const box = await target.boundingBox();
      expect(box).not.toBeNull();
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      expect(await target.evaluate((el, p) => el.contains(document.elementFromPoint(p.x, p.y)), point)).toBe(true);
      return point;
    }
    const assertOffset = async () => expect(await board.evaluate(el => el.scrollLeft)).toBe(offset);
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
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  });
});
