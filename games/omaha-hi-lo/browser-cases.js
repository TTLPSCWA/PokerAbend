import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import {test,expect,openRoomPeer} from '../../test/ui/helpers.js';
import { eachScreen, takeShot } from '../../test/ui/screens.js';
import { mark, nextTick, roomState } from '../../test/ui/room-state.js';
import { hostRoom } from '../../test/ui/table.js';
export { emit };
export function pokerBrowserCases(id,settings={}){
  const EVIDENCE={keep:'CLASSIC_CAPTURE_EVIDENCE',dir:`public/games/${id}/evidence`};
  test(`${id}: real private/public cards, betting, pause/reconnect, six viewports and showdown`,async({page,browser,app},info)=>{
    test.setTimeout(100000);await hostRoom(page, app, id, { sit: false });await emit(page,'settings',{startStack:1000,smallBlind:5,bigBlind:10,turnTime:0,...settings});await emit(page,'sit');const code=await page.evaluate(()=>lastState.code),contexts=[];
    async function add(name, sit = true) {
      const { page: peer, context } = await openRoomPeer(browser, app, {
        code, name, mode: sit ? 'sit' : 'watch', contextOptions: info.project.use,
      });
      contexts.push(context);
      return peer;
    }
    try{const b=await add('Ben',true),w=await add('Watcher',false);await emit(page,'start');await expect(page.locator('.pw-table')).toBeVisible();const peers=[page,b],ids=await Promise.all(peers.map(p=>p.evaluate(()=>lastState.you.id)));let S=await page.evaluate(()=>lastState);const actor=peers[ids.indexOf(S.turnId)];await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeVisible();
      const checkPrivacy=async()=>{const publicView=await w.evaluate(()=>lastState),allowed=new Set([...(publicView.g.board||[]),...Object.values(publicView.g.openCards||{}).flat(),...Object.values(publicView.g.shown||{}).flat()]);expect(publicView.g.hand).toBe(null);const raw=JSON.stringify(publicView);for(const p of peers)for(const card of await p.evaluate(()=>lastState.g.hand||[]))if(!allowed.has(card))expect(raw).not.toContain(JSON.stringify(card));};
      await checkPrivacy();const amount=actor.locator('#pw-amount');if(await amount.count())await amount.fill('77');await emit(page,'gamePause',{paused:true});await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeDisabled();await emit(page,'gamePause',{paused:false});await actor.evaluate(()=>{socket.disconnect();socket.connect();});await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeEnabled();if(await amount.count())await expect(amount).toHaveValue('77');await takeShot(actor,info,'playing',{...EVIDENCE,projectLast:true});
      if(info.project.name==='desktop')await eachScreen(actor, async (size) => { await expect(actor.locator('[data-g=pw-call],[data-g=pw-bring]').first()).toBeInViewport();await takeShot(actor,info,size,{...EVIDENCE,project:false}); });
      let steps=0,middle=false;S=await actor.evaluate(()=>lastState);while(S.phase==='playing'&&steps++<120){const p=peers[ids.indexOf(S.turnId)];await p.waitForFunction(revision=>lastState?.g?.revision===revision,S.g.revision);await p.locator('[data-g=pw-call],[data-g=pw-bring]').first().click();await expect.poll(()=>p.evaluate(()=>lastState.g.revision)).toBeGreaterThan(S.g.revision);S=await p.evaluate(()=>lastState);await expect.poll(()=>w.evaluate(()=>lastState.g.revision)).toBe(S.g.revision);await checkPrivacy();if(!middle&&['flop','fourth'].includes(S.g.street)){await takeShot(page,info,'middle',{...EVIDENCE,projectLast:true});middle=true;}}
      expect(S.phase).toBe('over');expect(S.players.filter(p=>p.seated).reduce((n,p)=>n+p.chips,0)).toBe(2000);expect(Object.values(S.result.points).reduce((a,b)=>a+b,0)).toBe(0);await takeShot(page,info,'showdown',{...EVIDENCE,projectLast:true});
    }finally{for(const c of contexts)await c.close();}
  });
  test(`${id}: real optional bots complete a hand through the existing runner`,async({page,app},info)=>{
    test.setTimeout(70000);await hostRoom(page, app, id, { sit: false });await emit(page,'settings',{startStack:300,smallBlind:5,bigBlind:10,turnTime:0,...settings});await emit(page,'sit');for(let n=0;n<2;n++)await emit(page,'addBot');await emit(page,'start');
    for(let i=0;i<400;i++){
      await mark(page);const {phase,turn,me,g}=await roomState(page);if(phase!=='playing')break;
      if(turn===me)await emit(page,'action',{revision:g.revision,handKey:g.handKey,type:g.legal.bringInRequired?'bringIn':g.legal.canCheck?'check':'call'});
      await nextTick(page);
    }
    expect(await page.evaluate(()=>lastState.phase)).toBe('over');expect(await page.evaluate(()=>lastState.players.filter(p=>p.seated).reduce((n,p)=>n+p.chips,0))).toBe(900);expect(await page.evaluate(()=>lastState.players.filter(p=>p.bot).length)).toBe(2);await takeShot(page,info,'bots',{...EVIDENCE,projectLast:true});
  });
}
