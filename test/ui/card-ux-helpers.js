import { expectRoomAction as emit } from './room-action.js';
import {test as base,expect,login,openRoomPeer,selectGame} from './helpers.js';
import {startServer} from '../helpers/server.js';
const password='Card-UX-Testpasswort';
// app.fixture(code, data) stellt eine seltene Kartensituation im echten Raum her (nur im Testserver, card-ux-room-fixture.js)
export const test=base.extend({app:async({},use)=>{
  const server=await startServer({entry:['test/ui/card-ux-room-fixture.js'],ipc:true,prefix:'card-ux-',timeoutMs:45_000,env:{SITE_PASSWORD:password,CREATE_LIMIT:'100'}});
  try{await use({url:server.url,password,fixture:async(code,data)=>(await server.ask({code,data})).result});}finally{await server.stop();}
}});
export {expect};
export { emit };
export async function openTable(page,browser,app,info,game,variant='classic',players=2){
  await login(page,app,'Anna');await selectGame(page,game);await page.locator('#host-variant').selectOption(variant);await page.locator('#host-form button[type=submit]').click();await expect(page.locator('#kg')).toBeVisible();await emit(page,'sit');await emit(page,'settings',{turnTime:0,startAction:false});
  const code=await page.evaluate(()=>lastState.code),contexts=[],guests=[],errors=[];
  async function add(name, sit = true) {
    const { page: peer, context } = await openRoomPeer(browser, app, {
      code, name, mode: sit ? 'sit' : 'watch', contextOptions: {
        viewport: page.viewportSize(), reducedMotion: 'reduce',
        ...(info.project.use.isMobile ? { isMobile: true, hasTouch: true } : {}),
      },
      onPageError: (error) => errors.push(error.message),
    });
    contexts.push(context);
    guests.push(peer);
    return peer;
  }
  await add('Sebastian');if(variant==='team'||players>=3)await add('Cem');if(variant==='team'||players>=4)await add('Dana');await emit(page,'start');await expect.poll(()=>page.evaluate(()=>lastState.phase)).toBe('playing');
  return {code,guests,add,async close(){for(const context of contexts)await context.close();expect(errors).toEqual([]);}};
}
/** Tisch fertig gezeichnet statt fester Pause: Schriften geladen, Hintergrundbilder (Kartenwelten) dekodiert,
 *  kurze endliche Übergänge beendet (Endlos- und Zeitbalken-Animationen über 3 s zählen nicht), danach zwei Bilder. */
export async function drawn(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const urls = new Set();
    for (const el of document.querySelectorAll('body, body *')) for (const m of getComputedStyle(el).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)) urls.add(m[1]);
    // Ein nicht ladbares Bild prüft der jeweilige Test selbst; hier geht es nur ums Abwarten.
    await Promise.all([...urls].map((src) => { const img = new Image(); img.src = src; return img.decode().catch(() => null); }));
  });
  await page.waitForFunction(() => document.getAnimations().every((a) => { const t = a.effect?.getComputedTiming?.(); return a.playState !== 'running' || !t || !Number.isFinite(t.endTime) || t.endTime > 3000; }));
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
export async function configure(page,app,code,data){const expected=await app.fixture(code,data);await expect.poll(()=>page.evaluate(()=>JSON.stringify(lastState.g))).toBe(JSON.stringify(expected.g));await expect.poll(()=>page.evaluate(()=>lastState.turnId)).toBe(expected.turn);}
