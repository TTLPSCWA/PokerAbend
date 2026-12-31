import { expectRoomAction as emit } from './room-action.js';
import { test, expect, openRoomPeer } from './helpers.js';
import {route} from '../../games/labyrinth-chaos/logic.js';import {Room as MineRoom} from '../../games/minenlauf/room.js';
import { eachScreen, takeShot, fitsWidth } from './screens.js';
import { holdDirection, tapCell } from './arena-input.js';
import { hostRoom } from './table.js';
const games={'schubsarena':{secs:10,rules:'shrinking platform'},'scheinwerfer-flucht':{secs:10,rules:'Heat rises'},minenlauf:{secs:20,rules:'Mines stay on the server'},'labyrinth-chaos':{secs:20,rules:'connected base route'}};
const own=page=>page.evaluate(()=>{const g=arenaFrame||lastState.g;return g.bodies.find(p=>p.id===lastState.you.id);});
const frame=page=>page.evaluate(()=>arenaFrame||lastState.g);
const capture = (page, info, id, name) => takeShot(page, info, name, { keep: 'BACKLOG09_CAPTURE', dir: `docs/backlog/screenshots/backlog09/${id}` });
async function verifyShoveArenaControls(page, touch, saved) {
  await expect.poll(() => page.evaluate(({ runId, round, tick }) =>
    !lastState.gamePaused && arenaFrame?.runId === runId && arenaFrame?.round === round
      && arenaFrame.tick > tick, saved.g)).toBe(true);

  // Move across the bot's approach before firing a shove, which changes the collision path. Steering starts during the
  // countdown: the bot attacks at once, and on a slow machine a later reaction means Anna is already off the platform.
  const start = await frame(page);
  const player = start.bodies.find(p => p.id === saved.id);
  expect(player.alive).toBe(true);
  const release = await holdDirection(page, 'up', touch);
  try {
    await page.waitForFunction(({ runId, round, tick, id, y }) => packets.some(g =>
      g.runId === runId && g.round === round && g.tick > tick && g.bodies.some(p =>
        p.id === id && p.alive && p.facing?.x === 0 && p.facing.y === -1 && p.y < y - 20)),
    { runId: start.runId, round: start.round, tick: start.tick, id: player.id, y: player.y },
    { polling: 25, timeout: 5500 }); // up to three seconds of countdown, then the same 2.5 seconds to move
  } finally {
    await release();
  }

  if (touch) await page.locator('[data-g=ex-push]').tap();
  else await page.keyboard.press('Space');
  await expect.poll(async () => (await own(page)).readyAt).toBeGreaterThan(player.readyAt);
}
async function solveVisible(page,id){let seq=await page.evaluate(()=>lastState.g.commandSeq||0),maxStage=1;const you=await page.evaluate(()=>lastState.you.id);for(let step=0;await page.evaluate(()=>lastState.phase==='playing');step++){if(step>400)throw Error(`${id}: nach 400 Schritten nicht am Ziel`);const g=await frame(page),me=g.bodies.find(p=>p.id===you);maxStage=Math.max(maxStage,g.stage);let next,after=g.tick;
 if(!me.finished&&g.advanceAt===null){if(id==='labyrinth-chaos'){const r=route(g,g.passages,me.cell,g.cols*g.rows-1);next=r?.[1];}else MineRoom.prototype.botStep.call({bodies:g.bodies,gameView:()=>g,elapsed:g.elapsed,visit:(_p,to)=>{next=to;}},me.id);if(next!==undefined){const ack=await page.evaluate(d=>send('expeditionAction',d),{runId:g.runId,round:g.round,seq:++seq,action:'cell',cell:next});if(!ack.ok&&await page.evaluate(()=>lastState.phase!=='playing'))break;expect(ack.ok,ack.error).toBe(true);after=ack.tick;}}
 await page.waitForFunction(({tick,stage})=>lastState.phase!=='playing'||arenaFrame?.stage!==stage||(arenaFrame?.tick||0)>=tick+4,{tick:after,stage:g.stage},{polling:40,timeout:12000});
 }return maxStage;}

for(const [id,cfg]of Object.entries(games))test(`BACKLOG-09 ${id}: own scene, DE/EN rules, real keyboard/touch, referee frames, pause/reload, spectators, normal result`,async({page,app,browser},info)=>{
 test.setTimeout(180000);const touch=info.project.name==='mobil',grid=['minenlauf','labyrinth-chaos'].includes(id);await hostRoom(page, app, id, { sit: false });await expect(page.locator('.ex-lobby .game-banner')).toBeVisible();await capture(page,info,id,'lobby');await emit(page,'settings',{playSecs:cfg.secs,...(id==='minenlauf'?{flags:true}:{}),...(id==='labyrinth-chaos'?{rounds:2,wallSecs:2}:{})});await emit(page,'sit');await emit(page,'addBot');
 const code=await page.evaluate(()=>lastState.code),contextOptions={viewport:page.viewportSize()},{page:guest,context:guestContext}=await openRoomPeer(browser,app,{code,name:'Ben',mode:id==='minenlauf'?'sit':'watch',contextOptions}),{page:watch,context:watchContext}=await openRoomPeer(browser,app,{code,name:'Watcher',mode:'watch',contextOptions});try{
  for(const p of [page,guest,watch])await p.evaluate(()=>{window.arenaFrame=null;window.packets=[];socket.on('arena',g=>{arenaFrame=g;packets.push(g);if(packets.length>160)packets.shift();});});
  await page.locator('#kg [data-kit=help]').click();await page.locator('[data-help-more]').click();await expect(page.locator('.kg-rules')).toContainText('Server');await page.locator('#kg-panel .icon-btn[data-kit=close]').click();await page.evaluate(()=>I18n.select('en'));await page.locator('#kg [data-kit=help]').click();await page.locator('[data-help-more]').click();await expect(page.locator('.kg-rules')).toContainText(cfg.rules);await capture(page,info,id,'english-rules');await page.locator('#kg-panel .icon-btn[data-kit=close]').click();
  await page.bringToFront();
  await emit(page,'start');
  // Freeze the countdown for reconnect so setup cannot give the bot a head start.
  if (id === 'schubsarena') await emit(page,'gamePause',{paused:true});
  else await expect.poll(()=>page.evaluate(()=>arenaFrame?.elapsed??-3000),{timeout:14000}).toBeGreaterThanOrEqual(0);
  await expect(page.locator('#kg-meta')).toContainText('Everyone plays simultaneously');
  if(grid){await page.locator('[data-g=ex-zoom]').click();expect(await page.evaluate(()=>{const e=document.querySelector('.rt-wrap');return e.scrollWidth>e.clientWidth;})).toBe(true);expect(await fitsWidth(page)).toBe(true);await capture(page,info,id,'zoom');await page.locator('[data-g=ex-zoom]').click();const g=await frame(page),me=await own(page),to=id==='minenlauf'?me.cell+g.cols:route(g,g.passages,me.cell,g.cols*g.rows-1)[1];await tapCell(page,to,await frame(page),touch);await expect.poll(async()=>(await own(page)).cell).toBe(to);
   if(id==='minenlauf'){await page.locator('[data-g=ex-flag]').click();await tapCell(page,1,await frame(page),touch);await expect.poll(()=>page.evaluate(()=>arenaFrame.flags.includes(1))).toBe(true);await page.locator('[data-g=ex-flag]').click();const other=await guest.evaluate(()=>arenaFrame||lastState.g),observer=await watch.evaluate(()=>arenaFrame||lastState.g);expect(other.flags).toEqual([]);expect(observer.flags).toEqual([]);expect(observer.board.every(n=>n===null)).toBe(true);expect(other.board.filter(n=>n!==null)).toHaveLength(1);}
  }
  if (id !== 'schubsarena') await emit(page,'gamePause',{paused:true});
  const saved=await page.evaluate(()=>({id:lastState.you.id,g:lastState.g}));
  if (id === 'schubsarena') expect(saved.g.elapsed).toBeLessThan(0);
  await capture(watch,info,id,'spectator');await capture(page,info,id,'paused');await page.reload();await expect.poll(()=>page.evaluate(()=>lastState?.gamePaused)).toBe(true);expect(await page.evaluate(()=>lastState.you.id)).toBe(saved.id);expect(await page.evaluate(()=>lastState.g.bodies)).toEqual(saved.g.bodies);if(id==='minenlauf'){expect(await page.evaluate(()=>lastState.g.board)).toEqual(saved.g.board);expect(await page.evaluate(()=>lastState.g.flags)).toEqual(saved.g.flags);}await capture(page,info,id,'reconnect');
  if(info.project.name==='desktop')await eachScreen(page, async (size) => { await capture(page,info,id,size); });await page.setViewportSize(touch?{width:390,height:844}:{width:1440,height:900});
  await page.evaluate(()=>{window.arenaFrame=lastState.g;window.packets=[];socket.on('arena',g=>{arenaFrame=g;packets.push(g);if(packets.length>160)packets.shift();});});
  await page.bringToFront();
  await emit(page,'gamePause',{paused:false});
  await expect(page.locator('#kg-players .bot-difficulty-badge')).toHaveText('Bot · Medium');
  if (id === 'schubsarena') {
    await verifyShoveArenaControls(page, touch, saved);
  } else if (!grid) {
    const before = await own(page), release = await holdDirection(page, 'left', touch);
    try {
      await page.waitForFunction(({you,x})=>arenaFrame.bodies.find(p=>p.id===you).x<x-20,{you:before.id,x:before.x},{polling:25,timeout:2500});
    } finally {
      await release();
    }
  }
  await capture(page,info,id,'playing');
  if(grid){const maxStage=await solveVisible(page,id);if(id==='labyrinth-chaos')expect(maxStage).toBe(2);}else await expect.poll(()=>page.evaluate(()=>lastState.phase),{timeout:24000}).toBe('over');
  await expect(page.locator('.kg-over')).toBeVisible();expect(await page.evaluate(()=>Object.values(lastState.result.points).every(Number.isFinite))).toBe(true);await capture(page,info,id,'result');expect(await fitsWidth(page)).toBe(true);
  if(id==='minenlauf')for(const p of [page,guest,watch])expect(await p.evaluate(()=>packets.every(g=>!('mines'in g)&&!('seed'in g)&&!('numbers'in g)))).toBe(true);
 }finally{await guestContext.close();await watchContext.close();}
});
