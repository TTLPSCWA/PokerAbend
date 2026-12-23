import { test, expect, login, selectGame, openRoomPeer } from '../../test/ui/helpers.js';
import { eachScreen, takeShot } from '../../test/ui/screens.js';
import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import { hostRoom } from '../../test/ui/table.js';
const shot = (page, info, name) => takeShot(page, info, name, { keep: 'BACKLOG05_CAPTURE', dir: 'docs/design/screenshots/schach' });

test('Schach: real human/bot moves, SAN/history, rotation, promotion controls, pause, spectator, reconnect and six sizes',async({page,app,browser},info)=>{
  test.setTimeout(120000);await hostRoom(page, app, 'schach', { sit: false });await expect(page.locator('.ch-lobby')).toBeVisible();await shot(page,info,'lobby');
  await emit(page, 'sit');await emit(page, 'addBot', {difficulty:'hard'});await emit(page, 'start');await expect(page.locator('.ch-cell')).toHaveCount(64);await shot(page,info,'own-turn');
  await page.locator('[data-square=e2]').click();await expect(page.locator('[data-square=e4]')).toHaveClass(/legal/);await page.locator('[data-square=e4]').click();await expect.poll(()=>page.evaluate(()=>lastState.g.history.length)).toBeGreaterThanOrEqual(3);await expect(page.locator('.ch-history')).toContainText('e4');await shot(page,info,'bot-reply');
  const key=await page.evaluate(()=>JSON.stringify(lastState.g.position));await page.locator('[data-g=prev]').click();await expect(page.locator('.ch-note').first()).toContainText('Vergangenheit');await expect(page.locator('[data-square=e2]')).toHaveAttribute('aria-disabled','true');expect(await page.evaluate(()=>JSON.stringify(lastState.g.position))).toBe(key);await page.locator('[data-g=live]').click();await page.locator('[data-g=flip]').click();await expect(page.locator('.ch-cell').first()).toHaveAttribute('data-square','h1');await shot(page,info,'history-rotation');
  if(info.project.name==='desktop')await eachScreen(page, async (size) => { await expect(page.locator('.ch-board')).toBeVisible();await shot(page,info,`board-${size}`); });
  const code=await page.evaluate(()=>lastState.code),{ page: watcher, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', mode: 'watch' });try {await expect(watcher.locator('.ch-cell')).toHaveCount(64);expect(await watcher.evaluate(()=>lastState.g.legal)).toEqual([]);await shot(watcher,info,'spectator');}finally{await context.close();}
  await emit(page, 'gamePause', {paused:true});await expect(page.locator('[data-game-pause=false]').first()).toBeVisible();await shot(page,info,'pause');await emit(page, 'gamePause', {paused:false});
  await page.reload();await expect(page.locator('.ch-history')).toContainText('e4');await shot(page,info,'reconnect');await emit(page, 'resign');await expect(page.locator('.kg-over')).toBeVisible();await shot(page,info,'result');
});

test('Schach960: selectable variant, all three levels and English board/rules',async({page,app},info)=>{
  await login(page,app);await page.locator('#hub-language select').selectOption('en');await selectGame(page,'schach');await page.locator('#host-variant').selectOption('chess960');await page.locator('#host-form button[type=submit]').click();await emit(page, 'addBot', {difficulty:'easy'});await emit(page, 'addBot', {difficulty:'medium'});await emit(page, 'start');await expect(page.locator('.ch-board')).toHaveAttribute('aria-label','Chessboard');await expect.poll(()=>page.evaluate(()=>lastState.g.history.length)).toBeGreaterThan(1);await shot(page,info,'chess960-english');
  await page.locator('[data-kit=help]').first().click();await expect(page.locator('#help-dlg')).toContainText('Checkmate wins');await page.locator('[data-help-more]').click();await expect(page.locator('.kg-rules')).toContainText('King safety and special moves');await shot(page,info,'english-rules');
});

test('Schach: real underpromotion through the four-piece touch selector',async({page,app,browser},info)=>{
  await hostRoom(page, app, 'schach');
  const code=await page.evaluate(()=>lastState.code),{ page: other, context } = await openRoomPeer(browser, app, { code, name: 'Ben' });try {await expect.poll(()=>page.evaluate(()=>lastState.players.filter(p=>p.seated).length)).toBe(2);await emit(page, 'start');
    const move=async(target,from,to)=>{await expect.poll(()=>target.evaluate(()=>lastState.turnId===lastState.you.id)).toBe(true);const reply=await target.evaluate(({from,to})=>send('move',{from,to,key:lastState.g.key,revision:lastState.g.revision}),{from,to});expect(reply.ok,reply.error).toBe(true);};
    for(const [w,b]of [[['a2','a4'],['h7','h5']],[['a4','a5'],['h5','h4']],[['a5','a6'],['h4','h3']],[['a6','b7'],['h3','g2']]]){await move(page,...w);await move(other,...b);}
    await page.locator('[data-square=b7]').click();await page.locator('[data-square=a8]').click();await expect(page.locator('.ch-promotion button')).toHaveCount(4);await shot(page,info,'promotion');await page.locator('[data-g=promote][data-piece=n]').click();await expect.poll(()=>page.evaluate(()=>lastState.g.board[0])).toBe('wn');await expect(page.locator('.ch-history')).toContainText('=N');
  }finally{await context.close();}
});
