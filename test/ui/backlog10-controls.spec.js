import { expectRoomAction as emit } from './room-action.js';
import {test,expect} from './helpers.js';
import { eachScreen, takeShot, textColours } from './screens.js';
import { contrast } from '../helpers/contrast.js';
import { touchElement } from './arena-input.js';
import { hostRoom } from './table.js';
const ids=['puzzle-panik','wortjagd','kistenchaos','gummiband-challenge'];
for(const id of ids)test(`BACKLOG-10 controls ${id}: larger variant, final contrast, six layouts and release after reconnect`,async({page,app},info)=>{
 test.setTimeout(60000);await hostRoom(page, app, id, { sit: false });await emit(page,'settings',{playSecs:45,...(id==='puzzle-panik'?{size:'4'}:{}),...(id==='wortjagd'?{large:true,minFour:true,duplicates:true,language:info.project.name==='mobil'?'de':'en'}:{})});await emit(page,'sit');for(let i=0;i<(id==='kistenchaos'?7:1);i++)await emit(page,'addBot');await page.evaluate(()=>I18n.select('en'));await page.evaluate(()=>{window.chControl=null;socket.on('arena',g=>chControl=g);});await emit(page,'start');await expect.poll(()=>page.evaluate(()=>chControl?.elapsed??-3000),{timeout:12000}).toBeGreaterThanOrEqual(0);
 if(id==='wortjagd'){const word=await page.evaluate(()=>chControl.board.slice(0,5).join(''));await page.locator('#ch-word').fill(word);await page.locator('.ch-word-form button[type=submit]').click();await expect.poll(()=>page.evaluate(()=>chControl.accepted.length)).toBe(1);expect((await page.request.get(app.url+'/games/wortjagd/words-en.txt')).status()).toBe(404);}
 if(id==='gummiband-challenge'){
  expect(contrast(...await textColours(page.locator('[data-ch-hold]')))).toBeGreaterThanOrEqual(4.5);
  let release;if(info.project.name==='mobil')release=await touchElement(page,'[data-ch-hold]',{hold:true});else{await page.keyboard.down('Space');release=()=>page.keyboard.up('Space');}
  try{await expect.poll(()=>page.evaluate(()=>chControl.band.time),{intervals:[50]}).toBeGreaterThan(0);await page.evaluate(()=>socket.disconnect());await expect(page.locator('[data-ch-hold]')).toHaveAttribute('aria-pressed','false');}finally{await release();}await page.evaluate(()=>socket.connect());await expect.poll(()=>page.evaluate(()=>socket.connected)).toBe(true);await expect.poll(()=>page.evaluate(()=>chControl?.band.tension??100),{intervals:[150]}).toBeLessThan(10);
 }
 const kept={keep:'BACKLOG10_CAPTURE',dir:`artifacts/backlog10-ui/${id}`};await eachScreen(page, async (size) => { await takeShot(page,info,`layout-${size}`,kept); });
 await page.setViewportSize(info.project.name==='mobil'?{width:390,height:844}:{width:1440,height:900});if(['puzzle-panik','kistenchaos'].includes(id)){await page.locator('[data-g=ch-zoom]').click();await expect(page.locator('[data-g=ch-zoom]')).toHaveAttribute('aria-pressed','true');expect(await page.evaluate(()=>{const e=document.querySelector('.rt-wrap');return e.scrollWidth>e.clientWidth;})).toBe(true);await takeShot(page,info,'zoom-controls',kept);await page.locator('[data-g=ch-zoom]').click();await expect(page.locator('[data-g=ch-zoom]')).toHaveAttribute('aria-pressed','false');}
});
