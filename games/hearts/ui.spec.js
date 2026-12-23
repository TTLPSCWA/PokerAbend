import { expectRoomAction as emit } from '../../test/ui/room-action.js';
import {test,expect,login,openRoomPeer,selectGame} from '../../test/ui/helpers.js';
import {chooseCard,choosePass} from './rules.js';
import { eachScreen, expectDockInView, takeShot } from '../../test/ui/screens.js';
import { pace } from '../../test/ui/room-state.js';
import { hostRoom } from '../../test/ui/table.js';
const EVIDENCE = { keep: 'CLASSIC_CAPTURE_EVIDENCE', dir: 'public/games/hearts/evidence' };
test.use({createLimit:'100'});
test('Hearts: four private hands, deliberate passing, public tricks, pause, reconnect, scores and six viewports',async({page,browser,app},info)=>{
  test.setTimeout(240000);await hostRoom(page, app, 'hearts');await emit(page,'settings',{turnTime:0});
  const code=await page.evaluate(()=>lastState.code),contexts=[],peers=[page],errors=[];
  async function add(name, sit = true) {
    const { page: peer, context } = await openRoomPeer(browser, app, {
      code, name, mode: sit ? 'sit' : 'watch', contextOptions: info.project.use,
      onPageError: (error) => errors.push(error.message),
    });
    contexts.push(context);
    if (sit) peers.push(peer);
    return peer;
  }
  try{await add('Ben');await add('Carla');await add('Dora');const w=await add('Robin',false);await emit(page,'start');await expect(page.locator('[data-g=hr-card]')).toHaveCount(13);expect(await w.evaluate(()=>lastState.g.hand)).toBeNull();const old=await peers[1].evaluate(()=>lastState.g.hand),sent=await page.evaluate(()=>lastState.g.hand.slice(0,3));for (const c of sent) { const card = page.locator(`[data-g=hr-card][data-card="${c}"]`); await card.focus(); await card.press('Space'); await expect(card).toBeFocused(); }await expect(page.locator('[data-g=hr-pass]')).toBeEnabled();await page.evaluate(()=>{socket.disconnect();socket.connect();});await expect(page.locator('[data-g=hr-pass]')).toBeEnabled();await expect(page.locator('.hr-selected')).toHaveCount(3);await emit(page,'gamePause',{paused:true});await expect(page.locator('[data-g=hr-pass]')).toBeDisabled();await emit(page,'gamePause',{paused:false});await expect(page.locator('.hr-selected')).toHaveCount(3);await page.locator('[data-g=hr-pass]').click();await expect(page.locator('.hr-actions')).toContainText('Abgegeben');expect(await peers[1].evaluate(()=>lastState.g.hand)).toEqual(old);const observer=JSON.stringify(await w.evaluate(()=>lastState));for(const c of sent)expect(observer).not.toContain(JSON.stringify(c));await page.reload();await expect(page.locator('.hr-actions')).toContainText('Abgegeben');
    for(const p of peers.slice(1)){const cards=await p.evaluate(()=>lastState.g.hand.slice(0,3));for(const c of cards)await p.locator(`[data-g=hr-card][data-card="${c}"]`).click();await p.locator('[data-g=hr-pass]').click();}
    await expect.poll(()=>page.evaluate(()=>lastState.g.stage)).toBe('play');const ids=await Promise.all(peers.map(p=>p.evaluate(()=>lastState.you.id))),actor=peers[ids.indexOf(await page.evaluate(()=>lastState.turnId))];await expect(actor.locator('[data-g=hr-card]:enabled')).toHaveCount(1);await actor.locator('[data-g=hr-card]:enabled').click();await actor.locator('[data-g=hr-play]').click();await expect(w.locator('.hr-trick')).toBeVisible();await takeShot(page,info,'playing',{...EVIDENCE,projectLast:true});
    if(info.project.name==='desktop')await eachScreen(page, async (size) => { await expectDockInView(page);await takeShot(page,info,size,{...EVIDENCE,project:false}); });
    let S=await page.evaluate(()=>lastState),steps=0,dealShot=false;
    while(S.phase==='playing'&&steps++<4000){const p=S.g.stage==='play'?peers[ids.indexOf(S.turnId)]:S.g.stage==='pass'?peers.find((_,i)=>!S.players.find(p=>p.id===ids[i]).ready):page;if(!p)throw Error('No acting player');await p.waitForFunction(rev=>lastState?.g?.revision===rev,S.g.revision);S=await p.evaluate(()=>lastState);let event,data={dealKey:S.g.dealKey,revision:S.g.revision};if(S.g.stage==='pass'){event='pass';data.cards=choosePass(S.g.hand);}else if(S.g.stage==='deal-over'){if(!dealShot){await takeShot(page,info,'deal-scored',{...EVIDENCE,projectLast:true});dealShot=true;}event='nextDeal';}else{event='play';data.card=chooseCard(S.g);}
      await pace(p);S=await p.evaluate(async({event,data})=>{const changed=new Promise(resolve=>{const f=st=>{socket.off('state',f);resolve(st);};socket.on('state',f);});const reply=await send(event,data);if(!reply.ok)throw Error(reply.error);return changed;},{event,data});
    }expect(S.phase).toBe('over');await expect(w.locator('.kg-over')).toBeVisible();await takeShot(page,info,'match-end',{...EVIDENCE,projectLast:true});expect(errors).toEqual([]);
  }finally{for(const c of contexts)await c.close();}
});
test('Hearts house games: 3/5 participants, live bots and jack bonus use the correct private hand sizes',async({page,app},info)=>{
  test.setTimeout(60000);await login(page,app);
  for(const n of [3,5]){if(n===5)await page.goto(app.url);await selectGame(page,'hearts');await page.locator('#host-form button[type=submit]').click();await emit(page,'sit');await emit(page,'settings',{turnTime:0,jackBonus:true});for(let i=1;i<n;i++)await emit(page,'addBot');await emit(page,'start');await expect(page.locator('[data-g=hr-card]')).toHaveCount(n===3?17:10);const cards=await page.evaluate(()=>lastState.g.hand.slice(0,3));for(const c of cards)await page.locator(`[data-g=hr-card][data-card="${c}"]`).click();await page.locator('[data-g=hr-pass]').click();await expect.poll(()=>page.evaluate(()=>lastState.g.stage),{timeout:15000}).toBe('play');await emit(page,'gamePause',{paused:true});await expect(page.locator('.hr-heading')).toContainText('−10');expect(await page.evaluate(()=>lastState.players.filter(p=>p.bot).length)).toBe(n-1);await takeShot(page,info,`house-${n}`,{...EVIDENCE,projectLast:true});await emit(page,'closeTable');}
});
