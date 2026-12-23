import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import {test,expect,openRoomPeer} from '../../test/ui/helpers.js';
import { eachScreen, expectDockInView, takeShot } from '../../test/ui/screens.js';
import { hostRoom } from '../../test/ui/table.js';
const EVIDENCE = { keep: 'CLASSIC_CAPTURE_EVIDENCE', dir: 'public/games/five-card-draw/evidence' };
test.use({createLimit:'100'});
async function host(page,app,settings={}){await hostRoom(page, app, 'five-card-draw', { sit: false });await emit(page,'settings',{turnTime:0,...settings});await emit(page,'sit');return page.evaluate(()=>lastState.code);}
const shot = (page, info, name) => takeShot(page, info, name, { ...EVIDENCE, projectLast: true });
test('Draw poker: private cards, real raise/call, confirmed draw, retained draft, pause/reconnect and six viewports',async({page,browser,app},info)=>{
  test.setTimeout(90000);const code=await host(page,app);
  const {page:b,context:bc}=await openRoomPeer(browser,app,{code,name:'Ben',contextOptions:info.project.use});
  let wc;
  try{
    const watcher = await openRoomPeer(browser, app, { code, name: 'Robin', mode: 'watch', contextOptions: info.project.use });
    const w = watcher.page;
    wc = watcher.context;
    await emit(page,'start');await expect(page.locator('[data-g=fcd-card]')).toHaveCount(5);expect(await w.evaluate(()=>lastState.g.hand)).toBeNull();const initial=await page.evaluate(()=>lastState.players.reduce((n,p)=>n+p.chips,0)+lastState.g.pot);await page.locator('#fcd-amount').fill('250');await page.evaluate(()=>current.onState(structuredClone(lastState)));await expect(page.locator('#fcd-amount')).toHaveValue('250');await emit(page,'gamePause',{paused:true});await expect(page.locator('#fcd-amount')).toBeDisabled();await emit(page,'gamePause',{paused:false});await expect(page.locator('#fcd-amount')).toHaveValue('250');await page.locator('#fcd-raise button').click();await expect(b.locator('[data-g=fcd-call]')).toBeEnabled();await b.locator('[data-g=fcd-call]').click();await expect.poll(()=>b.evaluate(()=>lastState.g.canDraw)).toBe(true);const cards=await b.evaluate(()=>lastState.g.hand.slice(0,2));for(const c of cards)await b.locator(`[data-g=fcd-card][data-card="${c}"]`).click();await expect(b.locator('.fcd-discard')).toHaveCount(2);await b.evaluate(()=>{socket.disconnect();socket.connect();});await expect(b.locator('[data-g=fcd-exchange]')).toBeEnabled();await expect(b.locator('.fcd-discard')).toHaveCount(2);await shot(b,info,'draw-selection');
    const secret=await b.evaluate(()=>lastState.g.hand),json=JSON.stringify(await w.evaluate(()=>lastState));for(const c of secret)expect(json).not.toContain(JSON.stringify(c));
    if(info.project.name==='desktop')await eachScreen(b, async (size) => { await expectDockInView(b);await takeShot(b,info,size,{...EVIDENCE,project:false}); });await b.setViewportSize(info.project.use.viewport);
    await b.locator('[data-g=fcd-exchange]').click();await expect(page.locator('[data-g=fcd-exchange]')).toBeEnabled();await page.locator('[data-g=fcd-exchange]').click();await expect(b.locator('[data-g=fcd-call]')).toBeEnabled();await b.locator('[data-g=fcd-call]').click();await expect(page.locator('[data-g=fcd-call]')).toBeEnabled();await page.locator('[data-g=fcd-call]').click();await expect.poll(()=>page.evaluate(()=>lastState.phase)).toBe('over');expect(await page.evaluate(()=>lastState.players.reduce((n,p)=>n+p.chips,0))).toBe(initial);expect(await w.evaluate(()=>Object.keys(lastState.g.shown).length)).toBe(2);expect(await page.evaluate(()=>Object.values(lastState.result.points).reduce((a,b)=>a+b))).toBe(0);await page.locator('[data-kit=closeResult]').click();await shot(page,info,'showdown');await page.reload();await expect(page.locator('.fcd-showdown')).toBeVisible();
  }finally{await bc.close();await wc?.close();}
});
test('Draw poker: three real unequal buy-ins create visible side pots and conserve all 600 chips',async({page,browser,app},info)=>{
  test.setTimeout(70000);const code=await host(page,app,{startStack:100,smallBlind:5,bigBlind:10});await emit(page,'settings',{startStack:200});const {page:b,context:bc}=await openRoomPeer(browser,app,{code,name:'Ben',contextOptions:info.project.use});
  let cc;
  try{
    await emit(page, 'settings', { startStack: 300 });
    const carla = await openRoomPeer(browser, app, { code, name: 'Carla', contextOptions: info.project.use });
    const c = carla.page;
    cc = carla.context;
    await emit(page,'start');await page.locator('[data-g=fcd-allin]').click();await b.locator('[data-g=fcd-allin]').click();await c.locator('[data-g=fcd-call]').click();await expect(b.locator('[data-g=fcd-exchange]')).toBeEnabled();await b.locator('[data-g=fcd-exchange]').click();await expect(c.locator('[data-g=fcd-exchange]')).toBeEnabled();await c.locator('[data-g=fcd-exchange]').click();await expect(page.locator('[data-g=fcd-exchange]')).toBeEnabled();await shot(page,info,'side-pots');await expect(page.locator('.fcd-sidepots')).toContainText('Side Pot');await page.locator('[data-g=fcd-exchange]').click();await expect.poll(()=>page.evaluate(()=>lastState.phase)).toBe('over');expect(await page.evaluate(()=>lastState.players.reduce((n,p)=>n+p.chips,0))).toBe(600);expect(await page.evaluate(()=>lastState.g.result.pots.map(p=>p.amount))).toEqual([300,200]);await page.locator('[data-kit=closeResult]').click();await shot(page,info,'side-pots-paid');}
  finally{await bc.close();await cc?.close();}
});
test('Draw poker: ante all-ins with 3/6 live players still draw before automatic showdown',async({page,app},info)=>{
  test.setTimeout(70000);await host(page,app,{startStack:100,mode:'ante',ante:100,aceFour:true});
  for(const n of [3,6]){if(n===6){await emit(page,'closeTable');await page.goto(app.url);await host(page,app,{startStack:100,mode:'ante',ante:100,aceFour:true});}for(let i=1;i<n;i++)await emit(page,'addBot');await emit(page,'start');await expect.poll(()=>page.evaluate(()=>lastState.g.canDraw),{timeout:15000}).toBe(true);expect(await page.evaluate(()=>lastState.phase)).toBe('playing');await shot(page,info,`ante-${n}-allin-draw`);await page.locator('[data-g=fcd-exchange]').click();await expect.poll(()=>page.evaluate(()=>lastState.phase),{timeout:15000}).toBe('over');expect(await page.evaluate(()=>lastState.players.reduce((sum,p)=>sum+p.chips,0))).toBe(n*100);await page.locator('[data-kit=closeResult]').click();await shot(page,info,`ante-${n}-showdown`);}
});
