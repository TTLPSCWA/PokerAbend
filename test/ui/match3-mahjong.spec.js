// Match-3 mit 150 Leveln und Mahjong mit 30 Aufbauten im echten Browser (SINGLEPLAYER-EXPANSION-01, S4)
import {test,expect,login} from './helpers.js';
import {fitsWidth,takeShot} from './screens.js';
import * as m3 from '../../public/singleplayer/match3-logic.js';
import * as mj from '../../public/singleplayer/mahjong-logic.js';

const key=(id)=>'poker:singleplayer:'+id,MA='mahjong-solitaire',M3='match-3',act=(page,name)=>page.locator(`[data-action="${name}"]`),cell=(page,i)=>page.locator(`[data-cell="${i}"]`);
const saved=(page,id)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k))?.state,key(id)),progress=(page,id)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k+':progress')),key(id));
const shot=(page,info,name)=>takeShot(page,info,name,{keep:'MATCH3_MAHJONG_CAPTURE',dir:'docs/solo-games/puzzle-screenshots',jpeg:72});
const go=(page,id)=>page.evaluate((id)=>{location.hash='#solo/'+id;},id);
async function open(page,app,id){await login(page,app);await go(page,id);await expect(page.locator('.cp')).toBeVisible();}
async function put(page,id,state){await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator(`[data-solo-start="${id}"]`)).toBeVisible();await page.evaluate(([k,id,s])=>localStorage.setItem(k,JSON.stringify({version:1,id,updatedAt:1,state:s})),[key(id),id,state]);await page.reload();await go(page,id);await page.locator('.sp-paused [data-action=pause]').click();}
const garden=(id,seed=4242,extra)=>{const l=m3.LEVELS.find((x)=>x.id===id);return m3.create({difficulty:l.difficulty,level:id,seed,...extra});},table=(id,seed=4242,extra)=>{const l=mj.LEVELS.find((x)=>x.id===id);return {difficulty:l.difficulty,level:id,seed,...extra};};
const still=(page)=>expect(page.locator('.m3-show')).toHaveCount(0);
function almost(id,left=1){const o=table(id),s=mj.create(o),order=mj.solution(o);for(const [a,b]of order.slice(0,-left)){mj.press(s,a);mj.press(s,b);}return {s,rest:order.slice(-left)};}

test('Match-3 campaign: six gardens, level plans, goals, a move plays out and is counted once',async({page,app},info)=>{
  await open(page,app,M3);await expect(page.locator('.cp-chapters button')).toHaveCount(6);for(const chapter of Object.keys(m3.CHAPTERS)){await page.locator(`[data-chapter=${chapter}]`).click();await expect(page.locator('.cp-level')).toHaveCount(25);}
  expect(await fitsWidth(page)).toBe(true);await shot(page,info,'match-3-gaerten');await page.locator('[data-level=m3-night-05]').click();await expect(page.locator('.m3-goals li').first()).toBeVisible();
  const s=await saved(page,M3),valid=m3.validSwaps(s),bad=[...Array(63).keys()].find((i)=>i%8<7&&m3.movable(s,i)&&m3.movable(s,i+1)&&!valid.some(([a,b])=>a===i&&b===i+1));
  await cell(page,bad).click();await cell(page,bad+1).click();await expect(page.locator('.m3-note')).toContainText('keine Reihe');expect((await saved(page,M3)).movesLeft).toBe(s.movesLeft);
  const [a,b]=valid[0];await cell(page,a).click();await cell(page,b).click();await expect(page.locator('.m3-show')).toHaveCount(1);await expect.poll(async()=>(await saved(page,M3)).movesLeft).toBe(s.movesLeft-1);await still(page);await shot(page,info,'match-3-spiel');
});
test('Match-3: winning opens the next level, losing names what was missing, help caps the medal',async({page,app},info)=>{
  await open(page,app,M3);const win=garden('m3-bed-05');while(true){const t=structuredClone(win),b=m3.best(t);m3.swap(t,b.a,b.b);if(t.status!=='playing')break;Object.assign(win,t);}
  const b=m3.best(win);await put(page,M3,win);await cell(page,b.a).click();await cell(page,b.b).click();await expect(page.locator('.lg-result')).toContainText('Geschafft');await still(page);await shot(page,info,'match-3-gewonnen');expect((await progress(page,M3)).levels['m3-bed-05'].runs).toBe(1);
  await act(page,'next').click();await expect.poll(async()=>(await saved(page,M3)).level).toBe('m3-bed-06');
  const lost=garden('m3-moor-05');lost.moves+=lost.movesLeft-1;lost.movesLeft=1;await put(page,M3,lost);const v=m3.validSwaps(lost)[0];await cell(page,v[0]).click();await cell(page,v[1]).click();await expect(page.locator('.lg-result.lost')).toContainText('Es fehlten');await shot(page,info,'match-3-verloren');expect((await progress(page,M3)).levels['m3-moor-05']).toBeUndefined();
  await act(page,'retry').click();await act(page,'hint').click();await expect(page.locator('.tip-cell')).toHaveCount(1);await act(page,'explain').click();await expect(page.locator('.tip-cell')).toHaveCount(2);await act(page,'reveal').click();await still(page);expect(await saved(page,M3)).toMatchObject({moves:1,hints:2,direct:1});await act(page,'reveal').click();await expect(page.locator('.lg-tip')).toContainText('aufgebraucht');expect((await saved(page,M3)).moves).toBe(1);
});
test('Match-3: swiping swaps, arrow keys jump over gaps, reduced motion skips the playback',async({page,app},info)=>{
  await open(page,app,M3);const s=garden('m3-glass-08');await put(page,M3,s);const [a,b]=m3.validSwaps(s).find(([x,y])=>y===x+1),box=await cell(page,a).boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
  for(const [type,dx]of [['pointerdown',0],['pointerup',box.width]])await cell(page,a).dispatchEvent(type,{pointerId:7,pointerType:'touch',clientX:x+dx,clientY:y,bubbles:true});await expect.poll(async()=>(await saved(page,M3)).moves).toBe(1);await still(page);expect(b).toBe(a+1);
  await page.emulateMedia({reducedMotion:'reduce'});const now=await saved(page,M3),next=m3.validSwaps(now)[0];await cell(page,next[0]).click();await cell(page,next[1]).click();expect(await page.locator('.m3-show').count()).toBe(0);expect((await saved(page,M3)).moves).toBe(2);
  if(info.project.use.hasTouch)return;const start=garden('m3-bed-05');await put(page,M3,start);await cell(page,start.grid.findIndex((v)=>v>=0)).focus();for(const k of ['ArrowRight','ArrowDown','ArrowDown','ArrowLeft']){await page.keyboard.press(k);const at=(await saved(page,M3)).selected;expect(start.grid[at]).not.toBe(m3.HOLE);await expect(cell(page,at)).toBeFocused();}
});
test('Mahjong campaign: three tables, plans, taking pairs with pointer and keyboard, undo, gold and next layout',async({page,app},info)=>{
  await open(page,app,MA);await expect(page.locator('.cp-chapters button')).toHaveCount(3);await page.locator('[data-chapter=lacquer]').click();await expect(page.locator('.mj-plan')).toHaveCount(10);expect(await fitsWidth(page)).toBe(true);await shot(page,info,'mahjong-tische');
  await page.locator('[data-chapter=wood]').click();await page.locator('[data-level=mj-boot]').click();const s=await saved(page,MA),[a,b]=mj.pairs(s)[0],blocked=s.tiles.findIndex((_,i)=>!mj.free(s,i));await cell(page,a).click();await expect(cell(page,a)).toHaveClass(/picked/);
  await cell(page,blocked).dispatchEvent('click');expect((await saved(page,MA)).picked).toBe(a);await cell(page,b).click();await expect(page.locator('.mj-tile:not(.leaving)')).toHaveCount(26);expect((await saved(page,MA)).removed).toBe(1);await act(page,'undo').click();await expect(page.locator('.mj-tile:not(.leaving)')).toHaveCount(28);
  if(!info.project.use.hasTouch){await cell(page,(await saved(page,MA)).selected).focus();for(const k of ['ArrowRight','ArrowDown','ArrowLeft','ArrowUp']){await page.keyboard.press(k);const now=await saved(page,MA);expect(mj.free(now,now.selected)).toBe(true);await expect(cell(page,now.selected)).toBeFocused();}await page.keyboard.press('Enter');expect((await saved(page,MA)).picked).not.toBeNull();}
  const {s:end,rest}=almost('mj-boot',2);await put(page,MA,end);for(const i of rest.flat())await cell(page,i).click();await expect(page.locator('.lg-medal')).toContainText('Gold');await expect(page.locator('.lg-result')).toContainText('Tisch abgeräumt');await shot(page,info,'mahjong-gewonnen');
  expect((await progress(page,MA)).levels['mj-boot']).toMatchObject({medal:3,runs:1});await act(page,'next').click();await expect.poll(async()=>(await saved(page,MA)).level).toBe('mj-bluete');
});
test('Mahjong: shuffles are limited, a dead end waits for you, the hint finds the way back, another table keeps the game',async({page,app},info)=>{
  await open(page,app,MA);let dead=null;for(let seed=1;!dead;seed++){const s=mj.create(table('turm',seed));for(let n=seed,p;(p=mj.pairs(s)).length;){n=n*48271%2147483647;const [a,b]=p[n%p.length];s.picked=null;mj.press(s,a);mj.press(s,b);}if(s.status==='playing')dead=s;}
  await put(page,MA,dead);await expect(page.locator('.mj-note')).toContainText('Kein freies Paar');await act(page,'hint').click();await expect(page.locator('.lg-tip')).toContainText('keinen Weg');await act(page,'explain').click();await expect(page.locator('.lg-tip')).toContainText('Nimm zurück');await act(page,'reveal').click();await expect.poll(async()=>mj.pairs(await saved(page,MA)).length).toBeGreaterThan(0);
  const before=await saved(page,MA);await act(page,'mix').click();expect(await saved(page,MA)).toMatchObject({shuffles:1,history:[],removed:before.removed});await expect(act(page,'mix')).toBeDisabled();await expect(act(page,'undo')).toBeDisabled();
  await page.locator('.mj-tools [name=table]').selectOption('stone');await expect(page.locator('.mj-table')).toHaveAttribute('data-table','stone');expect((await saved(page,MA)).table).toBe('stone');await shot(page,info,'mahjong-anderer-tisch');
});
test('saves and records from before both campaigns are taken over',async({page,app})=>{
  await open(page,app,M3);const s=garden('n2',4),pair=m3.validSwaps(s)[0];s.selected=pair[0];for(const k of ['stone','dry','vine','got','made','picked','direct','training','tip'])delete s[k];
  await page.evaluate(([a,b])=>{for(const k of [a,b])localStorage.removeItem(k+':progress');localStorage.setItem(a+':stats',JSON.stringify({version:1,records:{'easy:e1':{score:900,cleared:true},'easy:e2':{score:300}}}));localStorage.setItem(b+':stats',JSON.stringify({version:1,records:{easy:{timeMs:65000}}}));},[key(M3),key(MA)]);
  await put(page,M3,s);expect(await saved(page,M3)).toMatchObject({level:'n2',picked:pair[0]});await act(page,'new').click();await page.locator('[data-chapter=bed]').click();await expect(page.locator('[data-level=e1]')).toHaveClass(/done|solved/);await expect(page.locator('[data-level=e2]')).not.toHaveClass(/done|solved/);
  const o=table('pyramide'),old=mj.create(o),order=mj.solution(o);for(const i of order[0])mj.press(old,i);old.selected=order[1][0];old.history=old.history.map((h)=>[...h,h[2]]);for(const k of ['level','table','picked','direct','training','tip'])delete old[k];
  await put(page,MA,old);await expect(page.locator('.mj-tile')).toHaveCount(34);await cell(page,order[1][1]).click();expect((await saved(page,MA)).removed).toBe(2);await act(page,'new').click();await page.locator('[data-chapter=wood]').click();await expect(page.locator('[data-level=pyramide] .cp-medal')).toHaveAttribute('data-medal','2');
});
test('phone and ultrawide: both boards fit the screen, sound stops on leaving',async({page,app},info)=>{
  test.setTimeout(60000);await open(page,app,M3);
  for(const [id,state,field]of [[M3,garden('m3-night-22'),'.m3-field'],[MA,mj.create(table('mj-zitadelle')),'.mj-area']]){await put(page,id,state);
    for(const [width,height]of info.project.use.hasTouch?[[360,740],[390,844]]:[[1024,768],[1920,1080],[5120,1440]]){await page.setViewportSize({width,height});expect(await fitsWidth(page),`${id} ${width}`).toBe(true);const b=await page.locator(field).boundingBox();expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(width);expect(b.height,`${id} ${width}`).toBeLessThanOrEqual(height);const small=await page.locator('[data-cell]').first().boundingBox();expect(Math.min(small.width,small.height)).toBeGreaterThanOrEqual(24);await shot(page,info,`${id}-${width}`);}
    expect((await page.evaluate(()=>window.Sound.state())).ambient).toBeTruthy();}
  await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=match-3]')).toBeVisible();expect((await page.evaluate(()=>window.Sound.state())).ambient).toBeNull();
});
