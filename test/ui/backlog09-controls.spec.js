import { expectRoomAction as emit } from './room-action.js';
import {test,expect} from './helpers.js';
import { eachScreen, takeShot, fitsWidth } from './screens.js';
import { hostRoom } from './table.js';
for(const id of ['minenlauf','labyrinth-chaos'])test(`BACKLOG-09 ${id}: zoom/flag affordances, readable clue layout and six viewport bounds`,async({page,app},info)=>{
 test.setTimeout(50000);await hostRoom(page, app, id, { sit: false });await emit(page,'settings',{playSecs:180,flags:true,rounds:2});await emit(page,'sit');await emit(page,'addBot');await page.evaluate(()=>{window.f=null;socket.on('arena',g=>f=g);});await emit(page,'start');await expect.poll(()=>page.evaluate(()=>f?.elapsed??-3000),{timeout:14000}).toBeGreaterThanOrEqual(0);await page.evaluate(()=>I18n.select('en'));
 const zoom=page.locator('[data-g=ex-zoom]');await zoom.click();await expect(zoom).toHaveAttribute('aria-pressed','true');await expect(zoom).toContainText('−');expect(await fitsWidth(page)).toBe(true);await zoom.click();await expect(zoom).toHaveAttribute('aria-pressed','false');await expect(zoom).toContainText('+');
 if(id==='minenlauf'){const flags=page.locator('[data-g=ex-flag]');await flags.click();await expect(flags).toHaveAttribute('aria-pressed','true');const c=page.locator('#rt-canvas'),b=await c.boundingBox(),g=await page.evaluate(()=>f),position={x:1.5*b.width/g.cols,y:.5*b.height/g.rows};if(info.project.name==='mobil')await c.tap({position});else await c.click({position});await expect.poll(()=>page.evaluate(()=>f.flags.includes(1))).toBe(true);await flags.click();await expect(flags).toHaveAttribute('aria-pressed','false');}
 if(info.project.name==='desktop')await eachScreen(page);await page.setViewportSize(info.project.name==='desktop'?{width:1440,height:900}:{width:390,height:844});await zoom.click();await takeShot(page,info,'zoom-controls',{keep:'BACKLOG09_CAPTURE',dir:`docs/backlog/screenshots/backlog09/${id}`});
});
