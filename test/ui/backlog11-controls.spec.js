import { expectRoomAction as emit } from './room-action.js';
import { test, expect, openRoomPeer } from './helpers.js';
import { eachScreen, takeShot, textColours } from './screens.js';
import { recordFrames, holdDirection } from './arena-input.js';
import { contrast } from '../helpers/contrast.js';
import { hostRoom } from './table.js';
// Laufen, vollständig im Browser gesteuert: Jede Entscheidung folgt direkt auf ein Serverbild. Mit einem Playwright-Umweg je Schritt
// liefe die Figur unter Last mehrere Takte weiter und stünde neben oder hinter dem Ziel.
// near: so dicht herangehen und dort stehen bleiben; ohne near nur einen Takt in die Richtung gehen, damit die Figur hinschaut.
const walk = (page, target, near) => page.evaluate(({ target, near }) => new Promise((done, fail) => {
  const me = () => wsFrame.bodies.find((b) => b.id === lastState.you.id);
  let sent = null, from = null, stopped = null;
  const finish = (error) => { clearTimeout(limit); socket.off('arena', look); if (error) fail(Error(error)); else done(); };
  const limit = setTimeout(() => finish('Ziel nicht erreicht'), 15000);
  const steer = (x, y) => {
    if (sent !== `${x} ${y}`) from = wsFrame.tick;
    sent = `${x} ${y}`; // jede Eingabe gilt nur kurz und wird deshalb mit jedem Serverbild erneuert
    const seq = window.wsInputSeq = Math.max(window.wsInputSeq || 100000, lastState.g.inputSeq || 0) + 1;
    socket.emit('steer', { runId: wsFrame.runId, round: wsFrame.round, seq, x, y, jump: false }, (reply) => { if (!reply?.ok) finish(reply?.error || 'steer'); });
  };
  function look() {
    const { x, y } = me(), dx = target.x - x, dy = target.y - y;
    if (near === undefined) { if (sent === null) steer(dx >= 0 ? 1 : -1, Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0); else if (sent !== '0 0' && wsFrame.tick > from) steer(0, 0); }
    else if (Math.hypot(dx, dy) < near) steer(0, 0);
    else steer(Math.abs(dx) > 9 ? Math.sign(dx) : 0, Math.abs(dy) > 9 ? Math.sign(dy) : 0);
    if (sent === '0 0' && stopped?.x === x && stopped?.y === y) finish(); // zwei Bilder lang am selben Platz
    stopped = { x, y };
  }
  socket.on('arena', look); look();
}), { target: { x: target.x, y: target.y }, near });
for(const id of ['turmbauer','fallenbauer','geschenkdiebe'])test(`BACKLOG-11 controls ${id}: maximum lobby, live six-size layouts, contrast, actual transfer and held-input reconnect`,async({page,app,browser},info)=>{
 test.setTimeout(90000);await hostRoom(page, app, id, { sit: false });await page.evaluate(()=>I18n.select('en'));await emit(page,'settings',{playSecs:60,...(id==='fallenbauer'?{rounds:1,buildSecs:30}:{})});await emit(page,'sit');let otherContext=null,guest=null;
 try{if(id==='geschenkdiebe'){const code=await page.evaluate(()=>lastState.code);({page:guest,context:otherContext}=await openRoomPeer(browser,app,{code,name:'Ben'}));}else for(let i=0;i<(id==='turmbauer'?9:7);i++)await emit(page,'addBot');await recordFrames(page);if(guest)await recordFrames(guest);await emit(page,'start');await expect.poll(()=>page.evaluate(()=>wsFrame?.elapsed??-3000),{timeout:12000}).toBeGreaterThanOrEqual(0);
  if(id==='turmbauer'){expect(await page.evaluate(()=>wsFrame.bodies.length)).toBe(10);await page.locator('[data-g=ws-drop]').click();await expect.poll(()=>page.evaluate(()=>wsFrame.tower.height)).toBe(1);}
  if(id==='fallenbauer'){expect(await page.evaluate(()=>wsFrame.bodies.length)).toBe(8);const cell=await page.evaluate(()=>wsFrame.sites[0]);await page.locator('#ws-site').selectOption(String(cell));await expect(page.locator('[data-g=ws-place]')).toBeEnabled();const count=await page.evaluate(()=>wsFrame.traps.length);await page.evaluate(()=>I18n.select('de'));await expect(page.locator('#ws-site')).toHaveValue(String(cell));expect(await page.evaluate(()=>wsFrame.traps.length)).toBe(count);await page.evaluate(()=>I18n.select('en'));await expect(page.locator('#ws-site')).toHaveValue(String(cell));}
  if(id==='geschenkdiebe'){const target=await page.evaluate(()=>{const g=wsFrame,p=g.bodies.find(b=>b.id===lastState.you.id);return [...g.gifts].sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];});await walk(page,target,20);await expect.poll(()=>page.evaluate(()=>wsFrame.bodies.find(b=>b.id===lastState.you.id).bag)).toBeGreaterThan(0);const host=await page.evaluate(()=>wsFrame.bodies.find(b=>b.id===lastState.you.id)),guestId=await guest.evaluate(()=>lastState.you.id);await walk(guest,{x:host.x<80?host.x+45:host.x-45,y:host.y},20);await walk(guest,host);const g=await guest.evaluate(()=>wsFrame),before=g.bodies.find(b=>b.id===guestId).bag,hostBefore=g.bodies.find(b=>b.id===host.id).bag;await guest.locator('[data-g=ws-steal]').click();await expect.poll(()=>guest.evaluate(id=>wsFrame.bodies.find(b=>b.id===id).bag,guestId)).toBe(before+1);await expect.poll(()=>page.evaluate(id=>wsFrame.bodies.find(b=>b.id===id).bag,host.id)).toBe(hostBefore-1);
   // The production stick must release when the transport disconnects.
   await emit(page,'gamePause',{paused:true});await emit(page,'gamePause',{paused:false});await page.bringToFront();const beforeX=await page.evaluate(()=>wsFrame.bodies.find(b=>b.id===lastState.you.id).x);let release;if(info.project.name==='mobil')release=await holdDirection(page,'left',true);else{const box=await page.locator('[data-ws-stick]').boundingBox();await page.mouse.move(box.x+box.width/2-30,box.y+box.height/2);await page.mouse.down();release=()=>page.mouse.up();}try{await expect.poll(()=>page.evaluate(()=>wsFrame.bodies.find(b=>b.id===lastState.you.id).x)).toBeLessThan(beforeX-10);await page.evaluate(()=>socket.disconnect());await expect(page.locator('[data-ws-stick] i')).toHaveAttribute('style','transform: translate(-50%, -50%);');}finally{await release();}await page.evaluate(()=>socket.connect());await expect.poll(()=>page.evaluate(()=>socket.connected)).toBe(true);await recordFrames(page);

  }
  const kept={keep:'BACKLOG11_CAPTURE',dir:`artifacts/backlog11-ui/${id}`};await eachScreen(page, async (size) => { await takeShot(page,info,`layout-${size}`,kept); });
  await page.setViewportSize(info.project.name==='mobil'?{width:390,height:844}:{width:1440,height:900});if(id==='fallenbauer'){await page.locator('[data-g=ws-zoom]').click();await expect(page.locator('[data-g=ws-zoom]')).toHaveAttribute('aria-pressed','true');expect(await page.evaluate(()=>{const w=document.querySelector('.rt-wrap');return w.scrollWidth>w.clientWidth;})).toBe(true);await takeShot(page,info,'zoom-controls',kept);}
  const primary=page.locator(id==='fallenbauer'?'[data-g=ws-place]':'button.ws-primary');expect(contrast(...await textColours(primary)),`${id}: Hauptknopf`).toBeGreaterThanOrEqual(4.5);
 }finally{await otherContext?.close();}
});
