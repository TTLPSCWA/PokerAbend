// Kampagne, Bauen und Ablauf von Wellenwacht im echten Browser (SINGLEPLAYER-EXPANSION-01, S2)
import {test,expect,login} from './helpers.js';
import {fitsWidth,takeShot} from './screens.js';
import * as td from '../../public/singleplayer/wellenwacht-logic.js';
import {planner} from '../helpers/wellenwacht-bot.js';

const KEY='poker:singleplayer:wellenwacht';
const saved=(page)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k))?.state,KEY);
const progress=(page)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k)),KEY+':progress');
const shot=(page,info,name)=>takeShot(page,info,name,{keep:'WELLENWACHT_CAPTURE',dir:'docs/solo-games/wellenwacht-screenshots',jpeg:72});
const go=(page)=>page.evaluate(()=>{location.hash='#solo/wellenwacht';});
async function open(page,app){await login(page,app);await go(page);await expect(page.locator('.ww-brief')).toBeVisible();}
// Mitten in eine Mission springen: Der Testspieler hat sie bis dahin wirklich gespielt
async function put(page,state){
  await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=wellenwacht]')).toBeVisible();
  await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({version:1,id:'wellenwacht',updatedAt:Date.now(),state:s})),[KEY,state]);await page.reload();await go(page);await expect(page.locator('.ww-hud')).toBeVisible();
}
function at(mission,waves,seconds=0){const s=td.create({mission});for(let i=0;i<waves;i++){planner(s);td.startWave(s);while(s.active)td.advance(s,1);}planner(s);if(seconds){td.startWave(s);td.advance(s,seconds);}return s;}
const resume=(page)=>page.locator('.sp-paused [data-action=pause]').click();

test('campaign: pick a mission, read the briefing, preview, build with a second tap, choose a specialisation',async({page,app},info)=>{
  await open(page,app);await page.locator('[data-chapter=heights]').click();await page.locator('[data-level=ww-pass]').click();
  await expect(page.locator('.ww-brief h2')).toHaveText('7. Adlerpass');await expect(page.locator('.solo-wellenwacht')).not.toContainText(/undefined|NaN|\[object/);await expect(page.locator('[data-action=start-mission]')).toBeFocused();await expect(page.locator('.ww-brief')).toContainText('Sturmdrache (13)');expect(await fitsWidth(page)).toBe(true);await shot(page,info,'missionen');
  await page.locator('[data-rank=easy]').click();await page.locator('[data-action=start-mission]').click();expect((await saved(page)).difficulty).toBe('easy');
  const plot=td.MAPS.pass.terrain.indexOf('+'),road=td.MAPS.pass.terrain.indexOf('=');
  await page.locator(`[data-cell="${road}"]`).click();await expect(page.locator('[data-message]')).toHaveText('Hier kannst du nicht bauen.');await expect(page.locator('[data-action=build]')).toBeDisabled();
  await page.locator('[data-tower=lance]').click();await page.locator(`[data-cell="${plot}"]`).click();expect((await saved(page)).towers).toHaveLength(0);await expect(page.locator('.ww-card h2').first()).toContainText('Sonnenlinse');
  await page.locator(`[data-cell="${plot}"]`).click();expect((await saved(page)).towers).toMatchObject([{cell:plot,kind:'lance',level:1}]);
  await put(page,{...td.create({mission:'ww-pass'}),coins:2000,towers:[{cell:plot,kind:'lance',level:3,cooldown:0}],selected:plot});await resume(page);
  await expect(page.locator('[data-action=upgrade]')).toHaveCount(2);await page.locator('[data-branch=b]').click();expect((await saved(page)).towers[0]).toMatchObject({level:4,branch:'b'});await expect(page.locator('[data-panel]')).toContainText('Weitblick');
  await page.locator('[data-aim]').selectOption('first');expect((await saved(page)).towers[0].aim).toBe('first');
});
test('a boss wave runs, is announced and drawn, pauses and comes back after a reload',async({page,app},info)=>{
  await open(page,app);await put(page,at('ww-pass',12));await resume(page);await page.locator('[data-action=wave]').click();
  await expect(page.locator('[data-banner]')).toHaveText(/Welle 13.*Sturmdrache greift an/);await expect(page.locator('[data-next]')).toContainText('Noch im Angriff');
  await expect.poll(async()=>(await saved(page)).enemies.length,{timeout:15000}).toBeGreaterThan(3);await shot(page,info,'endgegner');
  await page.locator('.sp-heading [data-action=pause]').click();const before=await saved(page);await page.reload();await expect(page.locator('.sp-paused')).toBeVisible();expect((await saved(page)).enemies).toHaveLength(before.enemies.length);
  await resume(page);await expect.poll(async()=>(await saved(page)).time).toBeGreaterThan(before.time);
});
test('winning gives a medal, unlocks nothing hidden and leads to the next mission',async({page,app},info)=>{
  await open(page,app);const s=at('ww-meadow',19);td.startWave(s);while(s.enemies.length!==1||s.queue.length)td.advance(s,.05);s.enemies[0].hp=1;s.speed=3;await put(page,s);await resume(page);
  await expect(page.locator('.sp-result h2')).toHaveText('Basis gerettet!',{timeout:20000});await expect(page.locator('.sp-result .cp-medal')).toHaveAttribute('data-medal','3');expect((await progress(page)).levels['ww-meadow']).toMatchObject({medal:3,runs:1,best:{lost:0}});await shot(page,info,'gewonnen');
  await expect(page.locator('[data-action=next-mission]')).toHaveText('Weiter mit Zwillingsdelta');await page.locator('[data-action=next-mission]').click();await expect(page.locator('.ww-brief h2')).toHaveText('2. Zwillingsdelta');await expect(page.locator('[data-level=ww-meadow] .cp-medal')).toHaveAttribute('data-medal','3');
  // Noch einmal laden zählt den Sieg nicht doppelt
  await page.reload();await expect(page.locator('[data-solo=wellenwacht]')).toBeVisible();expect((await progress(page)).levels['ww-meadow'].runs).toBe(1);
});
test('endless: defeat records the wave as a personal best',async({page,app})=>{
  await open(page,app);await page.locator('[name=mode]').selectOption('endless');await page.locator('[name=map]').selectOption('delta');await page.locator('[data-setup] button').click();expect(await saved(page)).toMatchObject({map:'delta',endless:true});
  const s=td.create({map:'delta',endless:true});s.wave=17;s.lives=1;s.active=true;s.nextId=2;s.enemies=[{id:1,kind:'sprinter',cell:td.MAPS.delta.goal-1,next:td.MAPS.delta.goal,progress:.5,hp:500,maxHp:500,slowUntil:0}];await put(page,s);await resume(page);
  await expect(page.locator('.sp-result')).toContainText('Erreichte Welle: 17',{timeout:15000});expect((await progress(page)).levels['wwe-delta'].best.wave).toBe(17);await page.locator('.sp-result [data-action=retry]').click();expect(await saved(page)).toMatchObject({map:'delta',endless:true,wave:0});
});
test('keyboard only: choose, move, build, upgrade, start and pause',async({page,app},info)=>{
  test.skip(info.project.use.hasTouch,'Tastatur am Rechner');await open(page,app);await page.locator('[data-action=start-mission]').press('Enter');await page.locator('[data-cell="0"]').focus();
  for(const k of ['ArrowRight','ArrowRight','ArrowDown','ArrowDown'])await page.keyboard.press(k);await expect(page.locator('[data-cell="30"]')).toBeFocused();await page.keyboard.press('1');await page.locator('[data-cell="30"]').focus();await page.keyboard.press('Enter');await expect.poll(async()=>(await saved(page)).towers.length).toBe(1);
  await page.keyboard.press('u');expect((await saved(page)).towers[0].level).toBe(2);await page.keyboard.press('n');expect((await saved(page)).active).toBe(true);await page.keyboard.press('Space');await expect(page.locator('.sp-paused')).toBeVisible();
});
test('phone: large fields by default, the whole map on request, controls stay reachable',async({page,app},info)=>{
  test.skip(!info.project.use.hasTouch,'nur mit Touch');await open(page,app);await page.locator('[data-action=start-mission]').click();
  const over=()=>page.locator('.ww-scroll').evaluate((e)=>e.scrollWidth-e.clientWidth);expect(await over()).toBeGreaterThan(50);expect((await page.locator('[data-cell="0"]').boundingBox()).width).toBeGreaterThanOrEqual(44);await page.locator('[data-zoom]').uncheck();expect(await over()).toBeLessThanOrEqual(1);expect(await fitsWidth(page)).toBe(true);await expect(page.locator('[data-action=wave]')).toBeVisible();
});
test('ultrawide and reduced motion: the board uses the height and nothing overflows',async({page,app},info)=>{
  test.skip(info.project.use.hasTouch,'großer Bildschirm');await page.emulateMedia({reducedMotion:'reduce'});await open(page,app);await put(page,at('ww-caldera',15,8));await resume(page);
  for(const [width,height]of [[5120,1440],[1920,1080],[1024,768]]){await page.setViewportSize({width,height});expect(await fitsWidth(page),`${width}`).toBe(true);const b=await page.locator('.ww-board').boundingBox();expect(b.height).toBeLessThanOrEqual(height);expect(Math.abs(b.width/b.height-18/11)).toBeLessThan(.03);}
});
test('leaving stops the animation and all sound; thirty visits leave nothing running',async({page,app},info)=>{
  test.skip(info.project.name!=='desktop','ein Gerät genügt');test.setTimeout(60000);await page.addInitScript(()=>{window.__soundLog=[];let live=0;const raf=window.requestAnimationFrame;window.frames=()=>live;window.requestAnimationFrame=(fn)=>raf((t)=>{if(String(fn).includes('td.advance'))live++;fn(t);});});
  await open(page,app);await put(page,at('ww-delta',6,4));await resume(page);await expect.poll(()=>page.evaluate(()=>window.frames())).toBeGreaterThan(5);expect((await page.evaluate(()=>window.Sound.state())).ambient).toBe('meer');
  for(let i=0;i<30;i++){await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=wellenwacht]')).toBeVisible();await go(page);await expect(page.locator('.sp-paused')).toBeVisible();}
  await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=wellenwacht]')).toBeVisible();const n=await page.evaluate(()=>window.frames());await page.waitForTimeout(400);/* bewusst: Negativnachweis – nach dem Verlassen läuft kein Bild mehr */expect(await page.evaluate(()=>window.frames())).toBe(n);expect((await page.evaluate(()=>window.Sound.state())).ambient).toBe(null);
});
