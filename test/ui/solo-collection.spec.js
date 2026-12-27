import {test,expect,login} from './helpers.js';
import * as snake from '../../public/singleplayer/snake-logic.js';
import * as memory from '../../public/singleplayer/memory-logic.js';
import * as mines from '../../public/singleplayer/minesweeper-logic.js';
import * as nonogram from '../../public/singleplayer/nonogramm-logic.js';
import * as soko from '../../public/singleplayer/sokoban-logic.js';
import { SCREENS, takeShot, fitsWidth } from './screens.js';
import { swipe } from './arena-input.js';
const engines={snake,memory,minesweeper:mines,nonogramm:nonogram,sokoban:soko},ids=Object.keys(engines);
const key=id=>'poker:singleplayer:'+id;
async function saved(page,id){return page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.state,key(id));}
const shot = (page, info, name) => takeShot(page, info, name, { keep: 'SOLO_FIVE_CAPTURE', dir: 'docs/solo-games/collection-screenshots', projectLast: true });
const progress=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:nonogramm:progress')).levels);
async function route(page,id){await page.evaluate(id=>{location.hash='#solo/'+id;},id);await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible();}
async function start(page,difficulty='easy',level){await page.locator('[name=difficulty]').selectOption(difficulty);if(level)await page.locator('[name=level]').selectOption(level);await page.locator('[data-setup] button[type=submit]').click();}
async function pauseReload(page,id,info){await page.locator('.sp-common [data-action=pause]').click();const before=await saved(page,id);await page.waitForTimeout(220);/* bewusst: Negativnachweis – in der Pause ändert sich der Spielstand nicht */expect(await saved(page,id)).toEqual(before);await shot(page,info,id+'-paused');await page.reload();await expect(page.locator('.sp-paused')).toBeVisible();const after=await saved(page,id);expect(after).toEqual(before);await page.locator('.sp-paused [data-action=pause]').click();return before;}
async function english(page,id,info,text){await page.evaluate(()=>I18n.select('en'));await page.locator('.sp-details').first().locator('summary').click();await expect(page.locator('.sp-details').first()).toContainText(text);await shot(page,info,id+'-english');expect(await fitsWidth(page)).toBe(true);}

test('Solo Snake: real fixed ticks, food, highscore, persistent keyboard focus, pause/reload and game over',async({page,app},info)=>{
 await login(page,app);let seed=1;while(snake.create({difficulty:'easy',seed}).food!==136)seed++;const initial=snake.create({difficulty:'easy',seed});
 await page.evaluate(({key,state})=>localStorage.setItem(key,JSON.stringify({version:1,id:'snake',updatedAt:0,state})),{key:key('snake'),state:initial});await route(page,'snake');await expect(page.locator('.sp-paused')).toBeVisible();await shot(page,info,'snake-start');await page.locator('.sp-paused [data-action=pause]').click();
 await expect.poll(async()=>(await saved(page,'snake')).score).toBeGreaterThanOrEqual(10);await page.locator('.snake-field').focus();await page.keyboard.press('ArrowUp');await expect.poll(async()=>(await saved(page,'snake')).direction).toBe('up');await shot(page,info,'snake-playing');await pauseReload(page,'snake',info);
 await expect(page.locator('.sp-result')).toBeVisible({timeout:12000});expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:snake:stats')).records.easy.score)).toBeGreaterThanOrEqual(10);await shot(page,info,'snake-result');await english(page,'snake',info,'Immediate reversal');
});

test('Solo Memory: original motifs, real mismatch lock, retained reveal across pause/reload, pairs and local bests',async({page,app},info)=>{
 await login(page,app);await route(page,'memory');await shot(page,info,'memory-start');await start(page);const s=await saved(page,'memory'),other=s.cards.findIndex(v=>v!==s.cards[0]);
 await page.locator('[data-cell="0"]').click();await page.locator(`[data-cell="${other}"]`).click();await page.locator('.sp-common [data-action=pause]').click();const pending=await saved(page,'memory');expect(pending.opened).toHaveLength(2);await page.waitForTimeout(900);/* bewusst: Negativnachweis – in der Pause klappen die offenen Karten nicht zurück */expect((await saved(page,'memory')).opened).toEqual(pending.opened);await page.reload();await expect(page.locator('.sp-paused')).toBeVisible();await shot(page,info,'memory-paused');await page.locator('.sp-paused [data-action=pause]').click();await expect.poll(async()=>(await saved(page,'memory')).opened.length).toBe(0);
 await page.locator('[data-cell="0"]').focus();await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');await shot(page,info,'memory-playing');
 const visible=(await saved(page,'memory')).opened[0];const pair=s.cards.findIndex((v,i)=>i!==visible&&v===s.cards[visible]);await page.locator(`[data-cell="${pair}"]`).click();
 for(let value=0;value<s.cards.length/2;value++){const current=await saved(page,'memory');if(current.matched[s.cards.indexOf(value)])continue;for(const i of s.cards.flatMap((v,i)=>v===value?[i]:[]))await page.locator(`[data-cell="${i}"]`).click();}
 await expect(page.locator('.sp-result')).toBeVisible();await expect(page.locator('.memory-card.matched')).toHaveCount(12);expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:memory:stats')).records.easy.moves)).toBeGreaterThanOrEqual(6);await shot(page,info,'memory-result');await english(page,'memory',info,'no third card');
});

test('Solo Minesweeper: touch flags, keyboard first safe reveal, pause/reload, genuine full clear and best time',async({page,app},info)=>{
 await login(page,app);await route(page,'minesweeper');await shot(page,info,'minesweeper-start');await start(page);await page.locator('[data-action=mark]').click();await page.locator('[data-cell="0"]').click();expect((await saved(page,'minesweeper')).started).toBe(false);await page.locator('[data-cell="0"]').press('f');await page.locator('[data-cell="0"]').press('Enter');const s=await saved(page,'minesweeper');expect(s.first).toBe(0);expect(s.mines).not.toContain(0);expect(mines.count(s,0)).toBe(0);await shot(page,info,'minesweeper-playing');if(s.status==='playing')await pauseReload(page,'minesweeper',info);await page.locator('[data-action=paint]').click();
 for(let i=0;i<s.opened.length;i++){const current=await saved(page,'minesweeper');if(current.status==='won')break;if(!current.opened[i]&&!s.mines.includes(i))await page.locator(`[data-cell="${i}"]`).click();}
 await expect(page.locator('.sp-result')).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:minesweeper:stats')).records.easy.timeMs)).toBeGreaterThanOrEqual(0);await shot(page,info,'minesweeper-result');await english(page,'minesweeper',info,'first revealed area');
});

test('Solo Nonogram: actual clue puzzle, keyboard crosses, undo, pause/reload, completion and assisted-best policy',async({page,app},info)=>{
 await login(page,app);await route(page,'nonogramm');await shot(page,info,'nonogramm-start');await start(page,'easy','gem');await page.locator('[data-cell="0"]').press('x');expect((await saved(page,'nonogramm')).cells[0]).toBe(-1);await page.locator('[data-action=undo]').click();expect((await saved(page,'nonogramm')).cells[0]).toBe(0);await page.locator('[data-cell="2"]').press('Enter');await shot(page,info,'nonogramm-playing');await pauseReload(page,'nonogramm',info);
 for(const [i,value]of nonogram.LEVELS[0].solution.entries())if(value&&(await saved(page,'nonogramm')).cells[i]!==1)await page.locator(`[data-cell="${i}"]`).click();await expect(page.locator('.sp-result')).toBeVisible();expect((await progress(page)).gem).toMatchObject({medal:3,runs:1});expect((await progress(page)).gem.best.timeMs).toBeGreaterThanOrEqual(0);await shot(page,info,'nonogramm-result');await page.locator('[data-action=next]').click();expect((await saved(page,'nonogramm')).level).toBe('heart');await page.locator('[data-action=reveal]').click();await page.locator('[data-action=undo]').click();expect((await saved(page,'nonogramm')).hints).toBe(1);
 for(const [i,value]of nonogram.LEVELS[1].solution.entries())if(value)await page.locator(`[data-cell="${i}"]`).click();await expect(page.locator('.sp-result')).toBeVisible();expect((await progress(page)).heart).toEqual({medal:1,runs:1});await english(page,'nonogramm',info,'exactly one solution');
});

test('Solo Sokoban: keyboard and touch moves, exact undo, pause/reload, two legal moves to victory and next level',async({page,app},info)=>{
 await login(page,app);await route(page,'sokoban');await shot(page,info,'sokoban-start');await start(page,'easy','first');const initial=await saved(page,'sokoban');await page.locator('.warehouse-cell.worker').press('ArrowRight');expect((await saved(page,'sokoban')).moves).toBe(1);await page.locator('.warehouse-cell.worker').press('z');expect((await saved(page,'sokoban')).player).toBe(initial.player);await page.locator('[data-dir=right]').click();await shot(page,info,'sokoban-playing');await pauseReload(page,'sokoban',info);await page.locator('[data-dir=up]').click();await expect(page.locator('.sp-result')).toBeVisible();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('poker:singleplayer:sokoban:stats')).records['easy:first'].moves)).toBe(2);await shot(page,info,'sokoban-result');await page.locator('[data-action=next]').click();expect((await saved(page,'sokoban')).level).toBe('corner');await english(page,'sokoban',info,'never pulled');
});

test('Solo five: damaged and unknown saves survive mount, language, leave and reload byte-for-byte until explicit new game',async({page,app})=>{
 await login(page,app);for(const [i,id]of ids.entries()){const raw=i%2?JSON.stringify({id,version:999,updatedAt:0,state:engines[id].create()}):'{broken';await page.evaluate(({key,raw})=>localStorage.setItem(key,raw),{key:key(id),raw});await route(page,id);await expect(page.locator('[data-setup]')).toBeVisible();await page.evaluate(()=>I18n.select('en'));await page.locator('.sp-heading a').click();await page.reload();expect(await page.evaluate(key=>localStorage.getItem(key),key(id))).toBe(raw);await route(page,id);await start(page);expect((await saved(page,id)).status).toBe('playing');await page.locator('.sp-heading a').click();}
});

test('Solo five: all boards at six viewport sizes, three difficulties, local-only catalog and no horizontal page overflow',async({page,app},info)=>{
 test.setTimeout(180000);test.skip(info.project.name!=='desktop','The same matrix includes explicit phone and landscape sizes.');await login(page,app);
 const catalog=await page.request.get(app.url+'/me').then(r=>r.json());for(const id of ids){expect(catalog.singleplayerGames.some(g=>g.id===id)).toBe(true);expect(catalog.games.some(g=>g.id===id)).toBe(false);}
 for(const [width,height]of SCREENS){await page.setViewportSize({width,height});for(const id of ids){await route(page,id);if(await page.locator('[data-setup]').isVisible()){await expect(page.locator('[name=difficulty] option')).toHaveCount(3);await start(page,'hard');}if(await page.locator('.sp-paused').count())await page.locator('.sp-paused [data-action=pause]').click();if(['minesweeper','sokoban'].includes(id))await page.locator('[data-action=zoom]').click();expect(await fitsWidth(page),id+' '+width).toBe(true);await shot(page,info,`${id}-${width}x${height}`);}}
});

test('Solo five touch: actual touch swipes and taps drive the snake, crates, pairs, flags and pixel marks',async({page,app},info)=>{
 test.skip(info.project.name!=='mobil','Actual touch emulation belongs to the phone project.');await login(page,app);
 const swipeOn=async(selector,dx,dy)=>{const b=await page.locator(selector).boundingBox();await swipe(page,{x:b.x+b.width/2,y:b.y+b.height/2},{dx,dy,steps:1});};
 await route(page,'snake');await start(page);await swipeOn('.snake-field',0,-50);await expect.poll(async()=>{const s=await saved(page,'snake');return s.direction==='up'||s.queue.includes('up');}).toBe(true);await page.locator('.sp-common [data-action=pause]').tap();expect((await saved(page,'snake')).paused).toBe(true);
 await route(page,'sokoban');await start(page,'easy','first');await swipeOn('.warehouse-field',45,0);expect((await saved(page,'sokoban')).moves).toBe(1);await page.evaluate(()=>{window.touchAudit=[];for(const type of ['pointerdown','pointerup','click'])document.addEventListener(type,e=>window.touchAudit.push({type,dir:e.target.closest('[data-dir]')?.dataset.dir,cell:e.target.closest('[data-cell]')?.dataset.cell}),true);});await page.locator('[data-dir=up]').tap();await expect(page.locator('.sp-result')).toBeVisible();
 await route(page,'memory');await start(page);const m=await saved(page,'memory'),pair=m.cards.findIndex((v,i)=>i>0&&v===m.cards[0]);await page.locator('[data-cell="0"]').tap();await page.locator(`[data-cell="${pair}"]`).tap();await expect(page.locator('.matched')).toHaveCount(2);
 await route(page,'minesweeper');await start(page);await page.locator('[data-action=mark]').tap();await page.locator('[data-cell="0"]').tap();expect((await saved(page,'minesweeper')).flags[0]).toBe(true);await page.locator('[data-cell="0"]').tap();await page.locator('[data-action=paint]').tap();await page.locator('[data-cell="0"]').tap();expect((await saved(page,'minesweeper')).opened[0]).toBe(true);
 await route(page,'nonogramm');await start(page,'easy','gem');await page.locator('[data-cell="2"]').tap();expect((await saved(page,'nonogramm')).cells[2]).toBe(1);await page.locator('[data-action=mark]').tap();await page.locator('[data-cell="0"]').tap();expect((await saved(page,'nonogramm')).cells[0]).toBe(-1);
 await page.locator('.sp-heading a').click();await page.evaluate(()=>I18n.select('en'));await expect(page.locator('[data-id=memory] .gr-desc')).toContainText('Original illustrated motifs');await expect(page.locator('[data-id=nonogramm] .game-title')).toHaveText('Nonogram');
});
