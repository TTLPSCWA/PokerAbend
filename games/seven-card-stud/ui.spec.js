import {emit,pokerBrowserCases} from '../omaha-hi-lo/browser-cases.js';
import {test,expect,login,openRoomPeer,selectGame} from '../../test/ui/helpers.js';
import {mkdirSync} from 'node:fs';
pokerBrowserCases('seven-card-stud',{ante:1,bringIn:2,smallBet:10,bigBet:20});
test('Stud: seven real players reach one common seventh card without revealing their down cards',async({page,browser,app},info)=>{
  test.setTimeout(110000);await login(page,app);await selectGame(page,'seven-card-stud');await page.locator('#host-form button[type=submit]').click();await emit(page,'settings',{startStack:300,ante:1,bringIn:2,smallBet:10,bigBet:20,turnTime:0});await emit(page,'sit');const code=await page.evaluate(()=>lastState.code),contexts=[],peers=[page];
  async function add(name, sit = true) {
    const { page: peer, context } = await openRoomPeer(browser, app, {
      code, name, mode: sit ? 'sit' : 'watch', contextOptions: info.project.use,
    });
    contexts.push(context);
    return peer;
  }
  try{for(const name of ['Ben','Carla','Dora','Eli','Finn','Gina'])peers.push(await add(name,true));const watcher=await add('Watcher',false),extra=await page.evaluate(()=>send('addBot'));expect(extra.ok).toBe(false);await emit(page,'start');const ids=await Promise.all(peers.map(p=>p.evaluate(()=>lastState.you.id)));let S=await page.evaluate(()=>lastState),shot=false,steps=0;
    while(S.phase==='playing'&&steps++<100){const p=peers[ids.indexOf(S.turnId)];await p.waitForFunction(rev=>lastState?.g?.revision===rev,S.g.revision);const d=await p.evaluate(()=>({revision:lastState.g.revision,handKey:lastState.g.handKey,type:lastState.g.legal.bringInRequired?'bringIn':lastState.g.legal.canCheck?'check':'call'}));await emit(p,'action',d);await expect.poll(()=>p.evaluate(()=>lastState.g.revision)).toBeGreaterThan(S.g.revision);S=await p.evaluate(()=>lastState);
      if(S.g.street==='seventh'&&!shot){await expect.poll(()=>watcher.evaluate(()=>lastState.g.street)).toBe('seventh');const publicView=await watcher.evaluate(()=>lastState);expect(publicView.g.board).toHaveLength(1);expect(publicView.g.hand).toBe(null);expect(Object.values(publicView.g.openCards).every(cards=>cards.length===4)).toBe(true);const raw=JSON.stringify(publicView);for(const peer of peers){await expect.poll(()=>peer.evaluate(()=>lastState.g.street)).toBe('seventh');const hand=await peer.evaluate(()=>lastState.g.hand);expect(hand).toHaveLength(6);for(const card of hand.slice(0,2))expect(raw).not.toContain(JSON.stringify(card));}const dir=process.env.CLASSIC_CAPTURE_EVIDENCE==='1'?'public/games/seven-card-stud/evidence':'games/seven-card-stud/_artifacts/screenshots';mkdirSync(dir,{recursive:true});await page.screenshot({path:`${dir}/seven-common-${info.project.name}.png`,fullPage:true});shot=true;}
    }expect(S.phase).toBe('over');expect(shot).toBe(true);expect(S.players.filter(p=>p.seated).reduce((n,p)=>n+p.chips,0)).toBe(2100);
  }finally{for(const c of contexts)await c.close();}
});
