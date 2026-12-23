import { expectRoomAction as emit } from './room-action.js';
import { test, expect, openRoomPeer } from './helpers.js';
import { takeShot } from './screens.js';
import { holdDirection } from './arena-input.js';
import { hostRoom } from './table.js';
test('BACKLOG-09 virtual stick/keyboard: network loss stops a held input, reconnect keeps ID and requires fresh input',async({page,app,browser},info)=>{
 test.setTimeout(65000);await hostRoom(page, app, 'schubsarena', { sit: false });await emit(page,'settings',{playSecs:180});await emit(page,'sit');const code=await page.evaluate(()=>lastState.code),{ page: watch, context } = await openRoomPeer(browser, app, { code, name: 'Watcher', contextOptions: {viewport:page.viewportSize()} });
 try {for(const p of [page,watch])await p.evaluate(()=>{window.f=null;socket.on('arena',g=>f=g);});await page.bringToFront();await emit(page,'start');await expect.poll(()=>page.evaluate(()=>f?.elapsed??-3000),{timeout:14000}).toBeGreaterThanOrEqual(0);const you=await page.evaluate(()=>lastState.you.id),start=await page.evaluate(id=>f.bodies.find(p=>p.id===id).y,you);
  const press=()=>holdDirection(page,'up',info.project.name==='mobil');
  const release=await press();await expect.poll(()=>page.evaluate(id=>f.bodies.find(p=>p.id===id).y,you)).toBeLessThan(start-20);const tick=await watch.evaluate(()=>f.tick);await page.evaluate(()=>socket.disconnect());await expect.poll(()=>watch.evaluate(()=>f.tick)).toBeGreaterThan(tick+12);const stopped=await watch.evaluate(id=>f.bodies.find(p=>p.id===id).y,you);
  await page.evaluate(()=>socket.connect());await expect.poll(()=>page.evaluate(()=>socket.connected&&lastState?.you?.id)).toBe(you);const resumed=await watch.evaluate(()=>f.tick);await expect.poll(()=>watch.evaluate(()=>f.tick)).toBeGreaterThan(resumed+6);expect(await watch.evaluate(id=>f.bodies.find(p=>p.id===id).y,you)).toBeCloseTo(stopped,3);if(info.project.name==='mobil')await expect(page.locator('[data-ex-stick] i')).toHaveAttribute('style','transform: translate(-50%, -50%);');await release();
  await takeShot(page,info,'network-reconnect',{keep:'BACKLOG09_CAPTURE',dir:'docs/backlog/screenshots/backlog09/schubsarena'});const again=await press();await expect.poll(()=>page.evaluate(id=>f.bodies.find(p=>p.id===id).y,you)).toBeLessThan(stopped-12);await again();
 }finally{await context.close();}
});
