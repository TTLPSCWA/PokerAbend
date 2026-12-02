import {test,expect,login,openRoomPeer,selectGame} from '../../test/ui/helpers.js';
import {mkdirSync} from 'node:fs';
export const emit=async(p,event,data={})=>{const r=await p.evaluate(({event,data})=>send(event,data),{event,data});expect(r.ok,r.error).toBe(true);return r;};
export function pokerBrowserCases(id,settings={}){
  const dir=process.env.CLASSIC_CAPTURE_EVIDENCE==='1'?`public/games/${id}/evidence`:`games/${id}/_artifacts/screenshots`;
  test(`${id}: real private/public cards, betting, pause/reconnect, six viewports and showdown`,async({page,browser,app},info)=>{
    test.setTimeout(100000);mkdirSync(dir,{recursive:true});await login(page,app);await selectGame(page,id);await page.locator('#host-form button[type=submit]').click();await emit(page,'settings',{startStack:1000,smallBlind:5,bigBlind:10,turnTime:0,...settings});await emit(page,'sit');const code=await page.evaluate(()=>lastState.code),contexts=[];
    async function add(name, sit = true) {
      const { page: peer, context } = await openRoomPeer(browser, app, {
        code, name, mode: sit ? 'sit' : 'watch', contextOptions: info.project.use,
      });
      contexts.push(context);
      return peer;
    }
    try{const b=await add('Ben',true),w=await add('Watcher',false);await emit(page,'start');await expect(page.locator('.pw-table')).toBeVisible();const peers=[page,b],ids=await Promise.all(peers.map(p=>p.evaluate(()=>lastState.you.id)));let S=await page.evaluate(()=>lastState);const actor=peers[ids.indexOf(S.turnId)];await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeVisible();
      const checkPrivacy=async()=>{const publicView=await w.evaluate(()=>lastState),allowed=new Set([...(publicView.g.board||[]),...Object.values(publicView.g.openCards||{}).flat(),...Object.values(publicView.g.shown||{}).flat()]);expect(publicView.g.hand).toBe(null);const raw=JSON.stringify(publicView);for(const p of peers)for(const card of await p.evaluate(()=>lastState.g.hand||[]))if(!allowed.has(card))expect(raw).not.toContain(JSON.stringify(card));};
      await checkPrivacy();const amount=actor.locator('#pw-amount');if(await amount.count())await amount.fill('77');await emit(page,'gamePause',{paused:true});await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeDisabled();await emit(page,'gamePause',{paused:false});await actor.evaluate(()=>{socket.disconnect();socket.connect();});await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeEnabled();if(await amount.count())await expect(amount).toHaveValue('77');await actor.screenshot({path:`${dir}/playing-${info.project.name}.png`,fullPage:true});
      if(info.project.name==='desktop')for(const [width,height]of [[1920,1080],[1440,900],[768,1024],[390,844],[360,800],[900,450]]){await actor.setViewportSize({width,height});expect(await actor.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeInViewport();await actor.screenshot({path:`${dir}/${width}x${height}.png`,fullPage:true});}
      let steps=0,middle=false;S=await actor.evaluate(()=>lastState);while(S.phase==='playing'&&steps++<120){const p=peers[ids.indexOf(S.turnId)];await p.waitForFunction(revision=>lastState?.g?.revision===revision,S.g.revision);await p.locator('[data-g=pw-call],[data-g=pw-bring]').first().click();await expect.poll(()=>p.evaluate(()=>lastState.g.revision)).toBeGreaterThan(S.g.revision);S=await p.evaluate(()=>lastState);await expect.poll(()=>w.evaluate(()=>lastState.g.revision)).toBe(S.g.revision);await checkPrivacy();if(!middle&&['flop','fourth'].includes(S.g.street)){await page.screenshot({path:`${dir}/middle-${info.project.name}.png`,fullPage:true});middle=true;}}
      expect(S.phase).toBe('over');expect(S.players.filter(p=>p.seated).reduce((n,p)=>n+p.chips,0)).toBe(2000);expect(Object.values(S.result.points).reduce((a,b)=>a+b,0)).toBe(0);await page.screenshot({path:`${dir}/showdown-${info.project.name}.png`,fullPage:true});
    }finally{for(const c of contexts)await c.close();}
  });
  test(`${id}: real optional bots complete a hand through the existing runner`,async({page,app},info)=>{
    test.setTimeout(70000);mkdirSync(dir,{recursive:true});await login(page,app);await selectGame(page,id);await page.locator('#host-form button[type=submit]').click();await emit(page,'settings',{startStack:300,smallBlind:5,bigBlind:10,turnTime:0,...settings});await emit(page,'sit');for(let n=0;n<2;n++)await emit(page,'addBot');await emit(page,'start');
    const deadline=Date.now()+55000;while(Date.now()<deadline&&await page.evaluate(()=>lastState.phase==='playing')){if(await page.evaluate(()=>lastState.turnId===lastState.you.id)){const d=await page.evaluate(()=>({revision:lastState.g.revision,handKey:lastState.g.handKey,type:lastState.g.legal.bringInRequired?'bringIn':lastState.g.legal.canCheck?'check':'call'}));await emit(page,'action',d);}else await page.waitForTimeout(150);}
    expect(await page.evaluate(()=>lastState.phase)).toBe('over');expect(await page.evaluate(()=>lastState.players.filter(p=>p.seated).reduce((n,p)=>n+p.chips,0))).toBe(900);expect(await page.evaluate(()=>lastState.players.filter(p=>p.bot).length)).toBe(2);await page.screenshot({path:`${dir}/bots-${info.project.name}.png`,fullPage:true});
  });
}
