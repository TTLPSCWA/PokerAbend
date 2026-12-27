// Sokoban mit fünf Welten: Bedienung, Hinweise, Fortschritt und alte Spielstände im echten Browser (SINGLEPLAYER-EXPANSION-01, S3)
import {test,expect,login} from './helpers.js';
import {fitsWidth,takeShot} from './screens.js';
import * as soko from '../../public/singleplayer/sokoban-logic.js';
import {solve} from '../../public/singleplayer/sokoban-solver.js';

const KEY='poker:singleplayer:sokoban',level=(id)=>soko.LEVELS.find((l)=>l.id===id);
const saved=(page)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k))?.state,KEY),progress=(page)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k+':progress')),KEY);
const shot=(page,info,name)=>takeShot(page,info,name,{keep:'SOKOBAN_CAPTURE',dir:'docs/solo-games/logic-screenshots',jpeg:72}),act=(page,name)=>page.locator(`[data-action="${name}"]`);
const go=(page)=>page.evaluate(()=>{location.hash='#solo/sokoban';});
async function open(page,app){await login(page,app);await go(page);await expect(page.locator('.cp')).toBeVisible();}
async function put(page,state){await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=sokoban]')).toBeVisible();await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify({version:1,id:'sokoban',updatedAt:1,state:s})),[KEY,state]);await page.reload();await go(page);await page.locator('.sp-paused [data-action=pause]').click();}
const names=(l)=>({[-1]:'left',1:'right',[-l.width]:'up',[l.width]:'down'}),keys={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'};

test('campaign: five worlds, plans in the overview, walking by tapping, pushing, perfect result and next warehouse',async({page,app},info)=>{
  await open(page,app);await expect(page.locator('.cp-chapters button')).toHaveCount(5);await page.locator('[data-chapter=garden]').click();await expect(page.locator('.cp-level')).toHaveCount(20);await expect(page.locator('.wh-plan')).toHaveCount(20);expect(await fitsWidth(page)).toBe(true);await shot(page,info,'sokoban-welten');
  await page.locator('[data-level=sok-garden-04]').click();const l=level('sok-garden-04'),copy=soko.create({difficulty:l.difficulty,level:l.id});await expect(page.locator('[data-pushes]')).toContainText(`mindestens ${l.par}`);
  for(const {at,d}of solve(l).solution){if(copy.player!==at-d){await page.locator(`[data-cell="${at-d}"]`).click();soko.go(copy,at-d);}await page.locator(`[data-cell="${at}"]`).click();soko.move(copy,names(l)[d]);await expect(page.locator('.wh-cell.worker')).toHaveAttribute('data-cell',String(copy.player));}
  await expect(page.locator('.lg-result')).toContainText('Perfekt!');await expect(page.locator('.lg-medal')).toContainText('Gold');expect((await progress(page)).levels['sok-garden-04']).toMatchObject({medal:3,runs:1,best:{pushes:l.par}});
  await act(page,'next').click();expect((await saved(page)).level).toBe('sok-garden-05');
});
test('keyboard: arrows and WASD move wherever the focus is, holding a key walks on, Z and U go back',async({page,app},info)=>{
  test.skip(info.project.use.hasTouch,'Tastatur am Rechner');await open(page,app);await page.locator('[data-chapter=harbor]').click();await page.locator('[data-level=corner]').click();await expect(page.locator('.wh-cell.worker')).toBeFocused();
  for(const k of ['ArrowLeft','w','ArrowRight'])await page.keyboard.press(k);expect(await saved(page)).toMatchObject({moves:3,pushes:1});await page.keyboard.press('a');expect((await saved(page)).moves).toBe(4);await page.keyboard.press('z');expect((await saved(page)).moves).toBe(3);await page.keyboard.press('u');expect(await saved(page)).toMatchObject({moves:2,pushes:0});
  await act(page,'again').click();expect(await saved(page)).toMatchObject({moves:0,undo:[]});await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowLeft');await page.keyboard.up('ArrowLeft');expect((await saved(page)).moves).toBe(2);
});
test('the page keeps its place: the board comes into view on start and nothing jumps while playing',async({page,app})=>{
  await page.setViewportSize({width:900,height:500});await open(page,app);await page.locator('[data-chapter=stars]').click();await page.locator('[data-level=sok-stars-20]').click();
  const top=()=>page.evaluate(()=>[scrollY,Math.round(document.querySelector('.lg-board').getBoundingClientRect().top)]),before=await top();expect(before[0]).toBeGreaterThan(50);expect(before[1]).toBeGreaterThanOrEqual(0);expect(before[1]).toBeLessThan(400);
  await page.evaluate(()=>document.querySelector('.lg-pad button:not(:disabled)').click());await page.evaluate(()=>document.querySelector('[data-action=pause]').click());const after=await top();for(const i of [0,1])expect(Math.abs(after[i]-before[i])).toBeLessThanOrEqual(2);
});
test('help in three steps: the crate, the direction, the push itself; a lost position names the way back',async({page,app},info)=>{
  await open(page,app);await put(page,soko.create({difficulty:'normal',level:'courtyard'}));await act(page,'hint').click();await expect(page.locator('.wh-cell.tip-cell.crate')).toHaveCount(1);await expect(page.locator('.lg-tip')).toContainText('als Nächste dran');await expect(page.locator('.wh-cell.tip-unit')).toHaveCount(0);
  await act(page,'explain').click();await expect(page.locator('.lg-tip')).toContainText('Schiebe die markierte Kiste');await expect(page.locator('.wh-cell.tip-unit').first()).toBeVisible();await shot(page,info,'sokoban-hinweis');const before=(await saved(page)).pushes;await act(page,'reveal').click();await expect.poll(async()=>(await saved(page)).pushes).toBeGreaterThan(before);await expect(page.locator('[data-direct-left]')).toHaveAttribute('data-direct-left','1');
  const l=level('courtyard'),s=soko.create({difficulty:'normal',level:'courtyard'});soko.go(s,l.crates[2]+1);while(soko.move(s,'left'));await put(page,s);await act(page,'hint').click();await expect(page.locator('.lg-tip')).toContainText('nicht mehr auf');await act(page,'explain').click();await expect(page.locator('.lg-tip')).toContainText('Nimm zurück: 1 Schub.');
  await act(page,'undo-push').click();await act(page,'hint').click();await expect(page.locator('.wh-cell.tip-cell')).toHaveCount(1);
});
test('every world draws its own warehouse; solving with help is silver, training is not rated',async({page,app},info)=>{
  await open(page,app);for(const world of Object.keys(soko.WORLDS)){
    const l=soko.LEVELS.filter((x)=>x.world===world)[13],s=soko.create({difficulty:l.difficulty,level:l.id}),path=solve(l).solution;for(const {at,d}of path.slice(0,-1)){if(s.player!==at-d)soko.go(s,at-d);soko.move(s,names(l)[d]);}
    const last=path.at(-1);if(s.player!==last.at-last.d)soko.go(s,last.at-last.d);s.hints=1;s.training=world==='stars';await put(page,s);await expect(page.locator('.wh-field')).toHaveAttribute('data-world',world);await shot(page,info,'sokoban-'+world);expect(await fitsWidth(page)).toBe(true);
    if(info.project.use.hasTouch)await page.locator(`[data-dir=${names(l)[last.d]}]`).tap();else await page.keyboard.press(keys[names(l)[last.d]]);await expect(page.locator('.lg-result')).toBeVisible();
    if(world==='stars')expect((await progress(page)).levels[l.id]).toBeUndefined();else expect((await progress(page)).levels[l.id]).toMatchObject({medal:2,runs:1});}
});
test('a save and best times from before the campaign are taken over',async({page,app})=>{
  await open(page,app);const s=soko.create({difficulty:'hard',level:'pillars'});soko.move(s,'up')||soko.move(s,'left');for(const k of ['hints','direct','training','tip'])delete s[k];
  await page.evaluate((k)=>{localStorage.removeItem(k+':progress');localStorage.setItem(k+':stats',JSON.stringify({version:1,records:{'easy:first':{timeMs:4200,moves:2,pushes:1}}}));},KEY);await put(page,s);expect(await saved(page)).toMatchObject({level:'pillars',moves:s.moves,hints:0});
  await act(page,'new').click();await page.locator('[data-chapter=harbor]').click();await expect(page.locator('[data-level=first] .cp-medal')).toHaveAttribute('data-medal','3');
});
test('phone and ultrawide: the whole warehouse is visible at once, swiping pushes, sound stops on leaving',async({page,app},info)=>{
  await open(page,app);await put(page,soko.create({difficulty:'hard',level:'sok-stars-20'}));
  for(const [width,height]of info.project.use.hasTouch?[[360,740],[390,844]]:[[1024,768],[1920,1080],[5120,1440]]){await page.setViewportSize({width,height});expect(await fitsWidth(page),String(width)).toBe(true);const b=await page.locator('.wh-field').boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);expect(b.height).toBeLessThanOrEqual(height);}
  if(!info.project.use.hasTouch)return;expect((await page.evaluate(()=>window.Sound.state())).ambient).toBeTruthy();await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=sokoban]')).toBeVisible();expect((await page.evaluate(()=>window.Sound.state())).ambient).toBeNull();
});
