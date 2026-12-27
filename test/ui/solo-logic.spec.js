// Kampagne, Hilfe und Fortschritt von Sudoku und Nonogramm im echten Browser (SINGLEPLAYER-EXPANSION-01, S1)
import {test,expect,login} from './helpers.js';
import {fitsWidth,takeShot} from './screens.js';
import {LEVELS} from '../../public/singleplayer/sudoku-levels.js';
import {solve,generate} from '../../public/singleplayer/sudoku-logic.js';
import {LEVELS as PICTURES} from '../../public/singleplayer/nonogramm-logic.js';

const saved=(page,id)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k))?.state,'poker:singleplayer:'+id);
const progress=(page,id)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k)),`poker:singleplayer:${id}:progress`);
const act=(page,name)=>page.locator(`.lg-layout [data-action=${name}]`);
const shot=(page,info,name)=>takeShot(page,info,name,{keep:'SOLO_LOGIC_CAPTURE',dir:'docs/solo-games/logic-screenshots',jpeg:70});
async function open(page,app,id){await login(page,app);await page.evaluate((x)=>{location.hash='#solo/'+x;},id);await expect(page.locator(`[data-solo=${id}]`)).toBeVisible();}
// Alles bis auf zwei Felder lösen: über den gespeicherten Stand, denn jedes Feld einzeln zu tippen prüft nichts Neues
async function almost(page){
  await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=sudoku]')).toBeVisible();
  await page.evaluate(()=>{const k='poker:singleplayer:sudoku',x=JSON.parse(localStorage.getItem(k)),s=x.state;let open=s.values.filter((v)=>!v).length;s.values=s.values.map((v,i)=>v||(open-->2?s.solution[i]:0));localStorage.setItem(k,JSON.stringify(x));});
  await page.reload();await page.evaluate(()=>{location.hash='#solo/sudoku';});await resume(page);
}
async function resume(page){await page.locator('.sp-paused [data-action=pause]').click();}

test('Sudoku campaign: hints explain, budgets hold through double clicks, undo and reload, and the result is stored once',async({page,app},info)=>{
  await open(page,app,'sudoku');await expect(page.locator('[data-level]')).toHaveCount(20);await shot(page,info,'sudoku-uebersicht');
  await page.locator('[data-chapter=hard]').click();await expect(page.locator('[data-chapter=hard]')).toBeFocused();await page.locator('[data-level=sdk-hard-01]').click();
  await act(page,'hint').dblclick();expect((await saved(page,'sudoku')).hints).toBe(1);await expect(page.locator('.lg-tip')).toHaveAttribute('data-stage','1');await expect(page.locator('[data-hints-left]')).toHaveAttribute('data-hints-left','2');
  await act(page,'explain').click();await expect(page.locator('.lg-tip')).toHaveAttribute('data-stage','2');await shot(page,info,'sudoku-erklaerung');
  await page.reload();await resume(page);expect((await saved(page,'sudoku')).hints).toBe(1);await expect(page.locator('.lg-tip')).toHaveAttribute('data-stage','2');
  const solution=solve([...LEVELS.find((l)=>l.id==='sdk-hard-01').givens].map(Number)).solution,free=(await saved(page,'sudoku')).values.indexOf(0);
  await page.locator(`[data-cell="${free}"]`).click();await act(page,'reveal').dblclick();let s=await saved(page,'sudoku');expect([s.hints,s.direct,s.values.filter(Boolean).length]).toEqual([2,1,s.givens.filter(Boolean).length+1]);
  await act(page,'undo').click();expect((await saved(page,'sudoku')).direct).toBe(1);await page.locator(`[data-cell="${free}"]`).press('h');await page.locator(`[data-cell="${free}"]`).press('h');expect((await saved(page,'sudoku')).hints).toBeLessThanOrEqual(3);
  await almost(page);s=await saved(page,'sudoku');expect(s.direct).toBe(1);for(let i=0;i<81;i++)if(!s.values[i]){await page.locator(`[data-cell="${i}"]`).click();await page.keyboard.press(String(solution[i]));}
  await expect(page.locator('.lg-result')).toBeVisible();await expect(page.locator('.lg-medal')).toContainText('Bronze');await shot(page,info,'sudoku-ergebnis');
  expect((await progress(page,'sudoku')).levels).toEqual({'sdk-hard-01':{medal:1,runs:1,on:expect.any(Number)}});await page.reload();expect((await progress(page,'sudoku')).levels['sdk-hard-01'].runs).toBe(1);
  await page.locator('.lg-result [data-action=next]').click();s=await saved(page,'sudoku');expect([s.level,s.hints,s.direct]).toEqual(['sdk-hard-02',0,0]);
  await page.locator('.sp-common [data-action=new]').click();await expect(page.locator('[data-level=sdk-hard-01] [data-medal="1"]')).toHaveCount(1);await page.locator('[data-filter]').selectOption('open');await expect(page.locator('[data-level]')).toHaveCount(19);
});
test('Sudoku master has no hints, training is unlimited and unrated, the daily puzzle is the same after a reload',async({page,app})=>{
  test.setTimeout(90000); await open(page,app,'sudoku');await page.locator('[data-chapter=master]').click();await page.locator('[data-level=sdk-master-01]').click();await expect(act(page,'hint')).toHaveCount(0);await page.locator('.sdk-cell[tabindex="0"]').press('h');expect((await saved(page,'sudoku')).hints).toBe(0);
  await page.locator('.sp-common [data-action=new]').click();await page.locator('[data-training]').check();await page.locator('[data-level=sdk-master-01]').click();
  for(let i=0;i<4;i++){await act(page,'hint').click();await act(page,'explain').click();const {tip}=await saved(page,'sudoku');if(tip.place){await page.locator(`[data-cell="${tip.place[0]}"]`).click();await page.keyboard.press(String(tip.place[1]));}}
  expect((await saved(page,'sudoku')).hints).toBe(4);
  await almost(page);for(;;){const s=await saved(page,'sudoku');if(s.status==='won')break;const i=s.values.findIndex((v,k)=>v!==s.solution[k]);await page.locator(`[data-cell="${i}"]`).click();await act(page,'reveal').click();}
  await expect(page.locator('.lg-result')).toContainText('Trainingsrunde');expect(await progress(page,'sudoku')).toBeNull();
  await page.locator('.lg-result [data-action=new]').click();await page.locator('[data-training]').uncheck();await page.locator('[data-challenge^=d]').click();await expect(page.locator('.sdk-grid')).toBeVisible({timeout:20000});const first=await saved(page,'sudoku');expect(first.level).toMatch(/^d\d{4}-\d\d-\d\d$/);
  await page.reload();await page.locator('.sp-common [data-action=new]').click();await page.locator('[data-challenge^=d]').click();await expect.poll(async()=>{const s=await saved(page,'sudoku');return !s.paused&&s.givens.join('');},{timeout:20000}).toBe(first.givens.join(''));
});
test('Sudoku: an earlier save still opens, and leaving while a puzzle is being searched starts nothing',async({page,app})=>{
  await open(page,app,'sudoku');const p=generate(5,'easy'),old={id:'sdk-5',difficulty:'expert',seed:5,givens:p.givens,solution:p.solution,values:[...p.givens],notes:Array(81).fill(0),selected:p.givens.indexOf(0),pencil:false,showErrors:false,hints:2,elapsedMs:1234,paused:true,status:'playing',undo:[],redo:[]};
  await page.evaluate((state)=>{localStorage.setItem('poker:singleplayer:sudoku',JSON.stringify({version:1,id:'sudoku',updatedAt:1,state}));},old);await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await page.reload();await page.evaluate(()=>{location.hash='#solo/sudoku';});
  await expect(page.locator('.sp-metrics')).toContainText('alte Einstufung');await resume(page);expect((await saved(page,'sudoku')).hints).toBe(2);
  await page.locator('.sp-common [data-action=new]').click();await page.locator('[name=difficulty]').selectOption('expert');const before=await saved(page,'sudoku');await page.evaluate(()=>{document.querySelector('[data-setup]').requestSubmit();location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=sudoku]')).toBeVisible();await page.waitForTimeout(1500);/* bewusst: Negativnachweis – die abgebrochene Suche darf kein Spiel starten */expect((await saved(page,'sudoku')).givens).toEqual(before.givens);
});
test('Nonogram: dragging fills a line as one step, unsolved pictures stay hidden, solved ones fill the gallery',async({page,app},info)=>{
  await open(page,app,'nonogramm');await expect(page.locator('.ng-picture path')).toHaveCount(0);await expect(page.locator('.cp')).not.toContainText('Raute');await page.locator('[data-chapter=small]').click();await page.locator('[data-level=gem]').click();
  const box=async(i)=>{const b=await page.locator(`[data-cell="${i}"]`).boundingBox();return [b.x+b.width/2,b.y+b.height/2];};
  if(!info.project.use.hasTouch){await page.mouse.move(...await box(10));await page.mouse.down();await page.mouse.move(...await box(12),{steps:6});await page.mouse.move(...await box(14),{steps:6});await page.mouse.up();let s=await saved(page,'nonogramm');expect(s.cells.slice(10,15)).toEqual([1,1,1,1,1]);expect(s.undo).toHaveLength(1);await act(page,'undo').click();expect((await saved(page,'nonogramm')).cells.some(Boolean)).toBe(false);await page.locator('[data-cell="0"]').click({button:'right'});expect((await saved(page,'nonogramm')).cells[0]).toBe(-1);}
  await act(page,'hint').click();await act(page,'explain').click();await expect(page.locator('.tip-line')).toHaveCount(1);await shot(page,info,'nonogramm-erklaerung');
  for(const [i,v]of PICTURES[0].solution.entries())if(v&&(await saved(page,'nonogramm')).cells[i]!==1)await page.locator(`[data-cell="${i}"]`).click();
  await expect(page.locator('.lg-result')).toContainText('Raute');await expect(page.locator('.lg-medal')).toContainText('Silber');expect((await progress(page,'nonogramm')).levels.gem).toMatchObject({medal:2,runs:1});
  await page.locator('.lg-result [data-action=new]').click();await expect(page.locator('[data-level=gem] .ng-picture path')).toHaveCount(1);await expect(page.locator('[data-level=heart] .ng-picture path')).toHaveCount(0);await expect(page.locator('.cp-chapters button')).toHaveCount(6);await shot(page,info,'nonogramm-galerie');expect(await fitsWidth(page)).toBe(true);
});
test('phone: the whole board fits on request, without sideways scrolling',async({page,app},info)=>{
  test.skip(!info.project.use.hasTouch,'nur mit Touch');await open(page,app,'nonogramm');await page.locator('[name=difficulty]').selectOption('hard');await page.locator('[data-setup] button[type=submit]').click();
  const over=()=>page.locator('.sp-board-wrap').evaluate((e)=>e.scrollWidth-e.clientWidth);expect(await over()).toBeGreaterThan(50);await page.locator('[data-fit]').check();expect(await over()).toBeLessThanOrEqual(1);expect(await fitsWidth(page)).toBe(true);
});
test('leaving and returning thirty times leaves no timer behind and keeps the game',async({page,app},info)=>{
  test.skip(info.project.name!=='desktop','ein Gerät genügt');await page.addInitScript(()=>{const live=window.liveTimers=new Set(),set=window.setInterval,clear=window.clearInterval;window.setInterval=(fn,ms,...a)=>{const id=set(fn,ms,...a);if(ms===250)live.add(id);return id;};window.clearInterval=(id)=>{live.delete(id);clear(id);};});
  await open(page,app,'sudoku');await page.locator('[data-level=sdk-beginner-01]').click();const first=await page.evaluate(()=>window.liveTimers.size);
  for(let i=0;i<30;i++){await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator('[data-solo-start=sudoku]')).toBeVisible();await page.evaluate(()=>{location.hash='#solo/sudoku';});await expect(page.locator('.sdk-grid')).toBeVisible();}
  // In der Pause läuft gar keine Uhr, beim Weiterspielen genau eine
  expect(first).toBe(1);expect(await page.evaluate(()=>window.liveTimers.size)).toBe(0);await page.locator('.sp-paused [data-action=pause]').click();expect(await page.evaluate(()=>window.liveTimers.size)).toBe(1);expect((await saved(page,'sudoku')).level).toBe('sdk-beginner-01');
});
