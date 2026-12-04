import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import {test,expect,login,openRoomPeer,selectGame} from '../../test/ui/helpers.js';
import {mkdirSync} from 'node:fs';
const DIR=process.env.CLASSIC_CAPTURE_EVIDENCE==='1'?'public/games/scrabble/evidence':'games/scrabble/_artifacts/screenshots';
test('Scrabble: private racks, tap/drag drafts, server preview, recall, pause/reconnect, challenge/vote and six sizes',async({page,browser,app},info)=>{
  test.setTimeout(100000);mkdirSync(DIR,{recursive:true});await login(page,app);await selectGame(page,'scrabble');await page.locator('#host-form button[type=submit]').click();await emit(page,'sit');const code=await page.evaluate(()=>lastState.code),contexts=[];
  async function add(name, sit = true) {
    const { page: peer, context } = await openRoomPeer(browser, app, {
      code, name, mode: sit ? 'sit' : 'watch', contextOptions: info.project.use,
    });
    contexts.push(context);
    return peer;
  }
  try{const b=await add('Ben',true),w=await add('Watcher',false);await page.screenshot({path:`${DIR}/lobby-${info.project.name}.png`,fullPage:true});await emit(page,'settings',{turnTime:0,challengeTime:60,voteTime:60});await emit(page,'start');await expect(page.locator('.sc-board')).toBeVisible();
    // The replacement board retains its scroll immediately after zoom renders it.
    const scroll = await page.evaluate(() => {
      const board = document.querySelector('.sc-scroll');
      board.scrollLeft = 100;
      board.scrollTop = 100;
      const before = [board.scrollLeft, board.scrollTop];
      document.querySelector('[data-g=sc-in]').click();
      const replacement = document.querySelector('.sc-scroll');
      return { before, after: [replacement.scrollLeft, replacement.scrollTop] };
    });
    expect(scroll.before.some((position) => position > 0)).toBe(true);
    expect(scroll.after).toEqual(scroll.before);
    await page.locator('[data-g=sc-out]').click();
    const rack=await page.evaluate(()=>lastState.g.rack),foreign=await b.evaluate(()=>lastState.g.rack);for(const t of rack)expect(await w.evaluate(({id})=>JSON.stringify(lastState).includes(JSON.stringify(id)),t)).toBe(false);for(const t of foreign)expect(await page.evaluate(({id})=>JSON.stringify(lastState).includes(JSON.stringify(id)),t)).toBe(false);expect(await w.evaluate(()=>lastState.g.rack)).toBe(null);
    const lay=async()=>{for(let n=0;n<2;n++){const t=page.locator(`[data-g=sc-tile][data-id="${rack[n].id}"]`),square=page.locator(`[data-g=sc-square][data-pos="${112+n}"]`);if(n===0&&info.project.name==='desktop')await t.dragTo(square);else{await t.click();await square.click();}}await page.locator('[data-g=sc-preview]').click();await expect(page.locator('[data-g=sc-confirm]')).toBeEnabled();};
    await lay();await expect(page.locator('.sc-square.sc-draft')).toHaveCount(2);await page.locator('[data-g=sc-recall]').click();await expect(page.locator('.sc-square.sc-draft')).toHaveCount(0);await lay();await emit(page,'gamePause',{paused:true});await expect(page.locator('[data-g=sc-confirm]')).toBeDisabled();await emit(page,'gamePause',{paused:false});await page.evaluate(()=>{socket.disconnect();socket.connect();});await expect(page.locator('[data-g=sc-confirm]')).toBeEnabled();await expect(page.locator('.sc-square.sc-draft')).toHaveCount(2);await page.screenshot({path:`${DIR}/draft-${info.project.name}.png`,fullPage:true});
    if(info.project.name==='desktop')for(const [width,height]of [[1920,1080],[1440,900],[768,1024],[390,844],[360,800],[900,450]]){await page.setViewportSize({width,height});await page.locator('[data-g=sc-centre]').click();await page.locator('#kg-main').evaluate(el=>el.scrollTop=0);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await expect(page.locator('[data-g=sc-confirm]')).toBeInViewport();await page.screenshot({path:`${DIR}/${width}x${height}.png`,fullPage:true});}
    await page.locator('[data-g=sc-confirm]').click();await expect(b.locator('[data-g=sc-challenge]')).toBeVisible();await page.screenshot({path:`${DIR}/review-${info.project.name}.png`,fullPage:true});expect(await page.evaluate(()=>lastState.g.board.filter(Boolean).length)).toBe(0);await b.locator('[data-g=sc-challenge]').click();await expect(b.locator('[data-g=sc-no]')).toBeVisible();await b.screenshot({path:`${DIR}/vote-${info.project.name}.png`,fullPage:true});await b.locator('[data-g=sc-no]').click();await expect.poll(()=>page.evaluate(()=>lastState.g.lastMove?.accepted)).toBe(false);expect(await page.evaluate(()=>lastState.g.rack.length)).toBe(7);expect(await page.evaluate(()=>lastState.g.board.filter(Boolean).length)).toBe(0);
    const peers=[page,b],ids=await Promise.all(peers.map(p=>p.evaluate(()=>lastState.you.id)));for(let n=0;n<5;n++){const turn=await page.evaluate(()=>lastState.turnId),p=peers[ids.indexOf(turn)];await expect.poll(()=>p.evaluate(()=>lastState.turnId===lastState.you.id)).toBe(true);const d=await p.evaluate(()=>({key:lastState.g.key,revision:lastState.g.revision}));await emit(p,'scrabblePass',d);}
    await expect(w.locator('.kg-over')).toBeVisible();await page.screenshot({path:`${DIR}/result-${info.project.name}.png`,fullPage:true});expect(await page.evaluate(()=>lastState.phase)).toBe('over');
  }finally{for(const c of contexts)await c.close();}
});
test('Scrabble: live bots review a human move and play from private racks',async({page,app},info)=>{
  test.setTimeout(45000);mkdirSync(DIR,{recursive:true});await login(page,app);await selectGame(page,'scrabble');await page.locator('#host-form button[type=submit]').click();await emit(page,'sit');await emit(page,'settings',{turnTime:0,challengeTime:60});await emit(page,'addBot');await emit(page,'addBot');await emit(page,'start');
  const d=await page.evaluate(()=>({key:lastState.g.key,revision:lastState.g.revision,placements:lastState.g.rack.slice(0,2).map((t,i)=>({id:t.id,pos:112+i,letter:'E'}))}));await emit(page,'scrabblePlace',d);await expect.poll(()=>page.evaluate(()=>lastState.g.lastMove?.accepted),{timeout:15000}).toBe(true);await emit(page,'gamePause',{paused:true});expect(await page.evaluate(()=>lastState.players.filter(p=>p.bot).length)).toBe(2);expect(await page.evaluate(()=>lastState.g.board.filter(Boolean).length)).toBeGreaterThanOrEqual(2);await page.screenshot({path:`${DIR}/bots-${info.project.name}.png`,fullPage:true});
});
