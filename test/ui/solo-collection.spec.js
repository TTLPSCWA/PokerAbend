import {test,expect,login} from './helpers.js';
import * as nonogram from '../../public/singleplayer/nonogramm-logic.js';
import * as soko from '../../public/singleplayer/sokoban-logic.js';
import { SCREENS, takeShot, fitsWidth } from './screens.js';
import { swipe, touchElement } from './arena-input.js';
const engines={nonogramm:nonogram,sokoban:soko},ids=Object.keys(engines);
const key=id=>'poker:singleplayer:'+id;
async function saved(page,id){return page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.state,key(id));}
const shot = (page, info, name) => takeShot(page, info, name, { keep: 'SOLO_FIVE_CAPTURE', dir: 'docs/solo-games/collection-screenshots', projectLast: true });
const progress=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:nonogramm:progress')).levels);
async function route(page,id){await page.evaluate(id=>{location.hash='#solo/'+id;},id);await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible();}
async function start(page,difficulty='easy',level){await page.locator('[name=difficulty]').selectOption(difficulty);if(level)await page.locator('[name=level]').selectOption(level);await page.locator('[data-setup] button[type=submit]').click();}
async function pauseReload(page,id,info){await page.locator('.sp-common [data-action=pause]').click();const before=await saved(page,id);await page.waitForTimeout(220);/* bewusst: Negativnachweis – in der Pause ändert sich der Spielstand nicht */expect(await saved(page,id)).toEqual(before);await shot(page,info,id+'-paused');await page.reload();await expect(page.locator('.sp-paused')).toBeVisible();const after=await saved(page,id);expect(after).toEqual(before);await page.locator('.sp-paused [data-action=pause]').click();return before;}
async function english(page,id,info,text){await page.evaluate(()=>I18n.select('en'));await page.locator('.sp-details').first().locator('summary').click();await expect(page.locator('.sp-details').first()).toContainText(text);await shot(page,info,id+'-english');expect(await fitsWidth(page)).toBe(true);}

test('Solo Nonogram: actual clue puzzle, keyboard crosses, undo, pause/reload, completion and assisted-best policy',async({page,app},info)=>{
 await login(page,app);await route(page,'nonogramm');await shot(page,info,'nonogramm-start');await start(page,'easy','gem');await page.locator('[data-cell="0"]').press('x');expect((await saved(page,'nonogramm')).cells[0]).toBe(-1);await page.locator('[data-action=undo]').click();expect((await saved(page,'nonogramm')).cells[0]).toBe(0);await page.locator('[data-cell="2"]').press('Enter');await shot(page,info,'nonogramm-playing');await pauseReload(page,'nonogramm',info);
 for(const [i,value]of nonogram.LEVELS[0].solution.entries())if(value&&(await saved(page,'nonogramm')).cells[i]!==1)await page.locator(`[data-cell="${i}"]`).click();await expect(page.locator('.sp-result')).toBeVisible();expect((await progress(page)).gem).toMatchObject({medal:3,runs:1});expect((await progress(page)).gem.best.timeMs).toBeGreaterThanOrEqual(0);await shot(page,info,'nonogramm-result');await page.locator('[data-action=next]').click();expect((await saved(page,'nonogramm')).level).toBe('heart');await page.locator('[data-action=reveal]').click();await page.locator('[data-action=undo]').click();expect((await saved(page,'nonogramm')).hints).toBe(1);
 for(const [i,value]of nonogram.LEVELS[1].solution.entries())if(value)await page.locator(`[data-cell="${i}"]`).click();await expect(page.locator('.sp-result')).toBeVisible();expect((await progress(page)).heart).toEqual({medal:1,runs:1});await english(page,'nonogramm',info,'exactly one solution');
});

test('Solo Sokoban: keyboard and touch moves, exact undo, pause/reload, two legal moves to victory and next level',async({page,app},info)=>{
 await login(page,app);await route(page,'sokoban');await shot(page,info,'sokoban-start');await start(page,'easy','first');const initial=await saved(page,'sokoban');await page.locator('.wh-cell.worker').press('ArrowRight');expect((await saved(page,'sokoban')).moves).toBe(1);await page.locator('.wh-cell.worker').press('z');expect((await saved(page,'sokoban')).player).toBe(initial.player);await page.locator('[data-dir=right]').click();await shot(page,info,'sokoban-playing');await pauseReload(page,'sokoban',info);await page.locator('[data-dir=up]').click();await expect(page.locator('.sp-result')).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:sokoban:progress')).levels.first)).toMatchObject({medal:3,best:{pushes:1,moves:2}});await shot(page,info,'sokoban-result');await page.locator('[data-action=next]').click();expect((await saved(page,'sokoban')).level).toBe('corner');await english(page,'sokoban',info,'never pull');
});

test('Solo logic: damaged and unknown saves survive mount, language, leave and reload byte-for-byte until explicit new game',async({page,app})=>{
 await login(page,app);for(const [i,id]of ids.entries()){const raw=i%2?JSON.stringify({id,version:999,updatedAt:0,state:engines[id].create()}):'{broken';await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:key(id),raw});await route(page,id);await expect(page.locator('[data-setup]')).toBeVisible();await page.evaluate(()=>I18n.select('en'));await page.locator('.sp-heading a').click();await page.reload();expect(await page.evaluate(key=>localStorage.getItem(key),key(id))).toBe(raw);await route(page,id);await start(page);expect((await saved(page,id)).status).toBe('playing');await page.locator('.sp-heading a').click();}
});

test('Solo logic: all boards at six viewport sizes, three difficulties, local-only catalog and no horizontal page overflow',async({page,app},info)=>{
 test.setTimeout(180000);test.skip(info.project.name!=='desktop','The same matrix includes explicit phone and landscape sizes.');await login(page,app);
 const catalog=await page.request.get(app.url+'/me').then(r=>r.json());for(const id of ids){expect(catalog.singleplayerGames.some(g=>g.id===id)).toBe(true);expect(catalog.games.some(g=>g.id===id)).toBe(false);}
 for(const [width,height]of SCREENS){await page.setViewportSize({width,height});for(const id of ids){await route(page,id);if(await page.locator('[data-setup]').isVisible()){await expect(page.locator('[name=difficulty] option')).toHaveCount(3);await start(page,'hard');}if(await page.locator('.sp-paused').count())await page.locator('.sp-paused [data-action=pause]').click();expect(await fitsWidth(page),id+' '+width).toBe(true);await shot(page,info,`${id}-${width}x${height}`);}}
});

test('Solo logic touch: actual touch swipes and taps drive the crates and pixel marks',async({page,app},info)=>{
 test.skip(info.project.name!=='mobil','Actual touch emulation belongs to the phone project.');await login(page,app);
 const swipeOn=async(selector,dx,dy)=>{const b=await page.locator(selector).boundingBox();await swipe(page,{x:b.x+b.width/2,y:b.y+b.height/2},{dx,dy,steps:1});};
 await route(page,'sokoban');await start(page,'easy','first');await swipeOn('.wh-field',45,0);expect((await saved(page,'sokoban')).moves).toBe(1);await touchElement(page,'[data-dir=up]');await expect(page.locator('.sp-result')).toBeVisible();
 await route(page,'nonogramm');await start(page,'easy','gem');await page.locator('[data-cell="2"]').tap();expect((await saved(page,'nonogramm')).cells[2]).toBe(1);await page.locator('[data-action=mark]').tap();await page.locator('[data-cell="0"]').tap();expect((await saved(page,'nonogramm')).cells[0]).toBe(-1);
 await page.locator('.sp-heading a').click();await page.evaluate(()=>I18n.select('en'));await expect(page.locator('[data-id=memory] .gr-desc')).toContainText('Original illustrated motifs');await expect(page.locator('[data-id=nonogramm] .game-title')).toHaveText('Nonogram');
});
