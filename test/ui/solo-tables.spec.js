// Block-Puzzle und Solitär als Kampagnen im echten Browser (SINGLEPLAYER-EXPANSION-01, S5)
import {test,expect,login} from './helpers.js';
import {fitsWidth,takeShot,SCREENS} from './screens.js';
import * as bp from '../../public/singleplayer/blockpuzzle-logic.js';
import * as sol from '../../public/singleplayer/solitaire-logic.js';
import {run} from '../../public/singleplayer/solitaire-solver.js';

const key=(id)=>'poker:singleplayer:'+id,act=(page,name)=>page.locator(`[data-action="${name}"]`),cell=(page,i)=>page.locator(`[data-cell="${i}"]`);
const saved=(page,id)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k))?.state,key(id)),progress=(page,id)=>page.evaluate((k)=>JSON.parse(localStorage.getItem(k+':progress'))?.levels,key(id));
const shot=(page,info,name)=>takeShot(page,info,name,{keep:'SOLO_TABLES_CAPTURE',dir:'docs/solo-games/collection-screenshots',jpeg:72});
const go=(page,id)=>page.evaluate((id)=>{location.hash='#solo/'+id;},id);
async function open(page,app,id){await login(page,app);await go(page,id);await expect(page.locator('.cp')).toBeVisible();}
async function put(page,id,state,resume=true){await page.evaluate(()=>{location.hash='#spiele/einzelspieler';});await expect(page.locator(`[data-solo-start="${id}"]`)).toBeVisible();await page.evaluate(([k,id,s])=>localStorage.setItem(k,JSON.stringify({version:1,id,updatedAt:1,state:s})),[key(id),id,state]);await page.reload();await go(page,id);if(resume)await page.locator('.sp-paused [data-action=pause]').click();}
const middle=async(locator)=>{const b=await locator.boundingBox();return [b.x+b.width/2,b.y+b.height/2];};
async function drag(page,from,to){await page.mouse.move(...from);await page.mouse.down();await page.mouse.move((from[0]+to[0])/2,(from[1]+to[1])/2,{steps:3});await page.mouse.move(...to,{steps:3});}
const BP='block-puzzle',SOL='solitaire',RULES={[BP]:'A full row or column disappears',[SOL]:'alternating red and black'};

test('Block puzzle: drag with preview, two-tap placement, undo limit, hint, goal and medal',async({page,app},info)=>{
  await open(page,app,BP);for(const c of bp.CHAPTERS){await page.locator(`[data-chapter=${c}]`).click();await expect(page.locator('.cp-level')).toHaveCount(10);}expect(await fitsWidth(page)).toBe(true);await shot(page,info,'block-puzzle-aufgaben');
  // Reihe 1 ist bis auf ein Feld voll: Das Einzelfeld räumt sie
  const s=bp.create({level:'bp-wood-01',seed:4});for(let c=1;c<10;c++)s.grid[c]=1+c%6;s.pieces=[0,1,2];await put(page,BP,s);
  await page.locator('.bp-world').evaluate((el)=>el.scrollIntoView({block:'center',behavior:'instant'}));const piece=page.locator('[data-piece="0"]');await drag(page,await middle(piece),await middle(cell(page,0)));await expect(page.locator('.bp-float')).toBeVisible();await expect(cell(page,0)).toHaveClass(/ghost/);await expect(page.locator('.bp-cell.will')).toHaveCount(9);await shot(page,info,'block-puzzle-ziehen');
  await page.mouse.up();await expect(page.locator('.bp-float')).toHaveCount(0);await expect.poll(async()=>(await saved(page,BP)).lines).toBe(1);expect((await saved(page,BP)).grid.every((v)=>!v)).toBe(true);await expect(page.locator('[data-goal]')).toContainText('1/3');await expect(page.locator('.bp-dust')).toHaveCount(0);
  // Daneben losgelassen: nichts passiert. Danach mit zwei Klicks setzen.
  await drag(page,await middle(page.locator('[data-piece="1"]')),[4,4]);await page.mouse.up();expect((await saved(page,BP)).placed).toBe(1);
  await page.locator('[data-piece="1"]').click();await expect(page.locator('[data-piece="1"]')).toHaveAttribute('aria-pressed','true');
  if(info.project.use.hasTouch){await cell(page,55).tap();expect((await saved(page,BP)).placed).toBe(1);await expect(cell(page,55)).toHaveClass(/ghost/);await cell(page,55).tap();}else{await cell(page,55).hover();await expect(cell(page,55)).toHaveClass(/ghost/);await cell(page,55).click();}
  await expect.poll(async()=>(await saved(page,BP)).placed).toBe(2);
  for(const [left,placed]of [[2,1],[1,0]]){await act(page,'undo').click();await expect.poll(async()=>(await saved(page,BP)).placed).toBe(placed);await expect(act(page,'undo')).toContainText(`(${left})`);}
  await act(page,'hint').click();await expect(page.locator('.bp-piece.tip-cell')).toHaveCount(1);await expect(page.locator('.bp-cell.tip-cell')).toHaveCount(0);await act(page,'explain').click();await expect(page.locator('.bp-cell.tip-cell').first()).toBeVisible();await shot(page,info,'block-puzzle-hinweis');await act(page,'reveal').click();await expect.poll(async()=>(await saved(page,BP)).placed).toBe(1);expect(await saved(page,BP)).toMatchObject({hints:2,direct:1});
  const w=bp.create({level:'bp-tile-01',seed:4});w.grid=Array(100).fill(0);for(let c=1;c<10;c++)w.grid[c]=2;w.grid[5]=bp.GEM;w.pieces=[0,1,2];await put(page,BP,w);await page.locator('[data-piece="0"]').click();await cell(page,0).click();if((await saved(page,BP)).placed===0)await cell(page,0).click();await expect(page.locator('.lg-medal')).toContainText('Gold');expect((await progress(page,BP))['bp-tile-01']).toMatchObject({medal:3,runs:1});await shot(page,info,'block-puzzle-gewonnen');await act(page,'next').click();await expect.poll(async()=>(await saved(page,BP)).level).toBe('bp-tile-02');
});
test('Block puzzle: keyboard, a resting mouse, five materials, a full board and the old save',async({page,app},info)=>{
  await open(page,app,BP);await page.evaluate((k)=>localStorage.setItem(k+':stats',JSON.stringify({records:{normal:{score:777}}})),key(BP));
  const old=bp.create({difficulty:'normal',seed:5});old.grid[7]=1;for(const k of ['level','lines','big','chain','undone','selected','look','hints','direct','training','tip'])delete old[k];await put(page,BP,old);expect((await saved(page,BP)).grid[7]).toBe(1);await expect(page.locator('[data-best]')).toContainText('777');
  // Nach jedem Neuzeichnen meldet der Browser die ruhende Maus erneut. Sie darf die Pfeiltasten nicht überstimmen.
  const redrawn=()=>page.evaluate(()=>new Promise((done)=>requestAnimationFrame(()=>requestAnimationFrame(done))));
  const at=()=>page.locator('.bp-cell[tabindex="0"]').getAttribute('data-cell');await cell(page,55).hover();await cell(page,55).focus();await page.keyboard.press('2');for(const [k,to]of [['ArrowUp','45'],['ArrowLeft','44'],['ArrowDown','54']]){await page.keyboard.press(k);await expect.poll(at).toBe(to);await redrawn();expect(await at(),`nach ${k}`).toBe(to);await expect(page.locator('.ghost').first()).toBeVisible();}
  expect((await saved(page,BP)).placed).toBe(0);await page.keyboard.press('Enter');await expect.poll(async()=>(await saved(page,BP)).placed).toBe(1);await page.keyboard.press('z');await expect.poll(async()=>(await saved(page,BP)).placed).toBe(0);await page.keyboard.press('h');await expect(page.locator('.bp-piece.tip-cell')).toHaveCount(1);
  for(const look of bp.LOOKS){await page.locator('[name=look]').selectOption(look);await expect(page.locator('.bp-world')).toHaveAttribute('data-look',look);}expect(await fitsWidth(page)).toBe(true);
  const full=bp.create({difficulty:'normal',seed:5});full.grid=Array(100).fill(1);full.grid[0]=0;full.pieces=[9,0,9];for(let i=1;i<100;i+=10)full.grid[i]=0;for(let r=2;r<10;r++)full.grid[r*10+(r+3)%10]=0;await put(page,BP,full);await page.locator('[data-piece="1"]').click();await cell(page,1).click();if((await saved(page,BP)).placed===0)await cell(page,1).click();await expect.poll(async()=>(await saved(page,BP)).placed).toBe(1);if((await saved(page,BP)).status==='lost'){await expect(page.locator('.lg-result.lost')).toContainText('Keine Form passt mehr');await page.locator('.lg-result [data-action=undo]').click();expect((await saved(page,BP)).status).toBe('playing');}
});
test('Block puzzle: with a finger the shape floats above the touch point and still lands',async({page,app},info)=>{
  test.skip(!info.project.use.hasTouch,'Nur mit Touch-Bedienung');await open(page,app,BP);await put(page,BP,{...bp.create({level:'bp-wood-02',seed:4}),pieces:[0,0,0]});await page.locator('.bp-tray').scrollIntoViewIfNeeded();
  const from=await middle(page.locator('[data-piece="0"]')),to=await middle(cell(page,44)),fire=(type,[x,y])=>page.locator('[data-piece="0"]').dispatchEvent(type,{pointerId:7,pointerType:'touch',isPrimary:true,bubbles:true,button:type==='pointermove'?-1:0,clientX:x,clientY:y});
  await fire('pointerdown',from);await fire('pointermove',[from[0],from[1]-20]);const h=(await page.locator('.bp-float .bp-shape').boundingBox()).height;await fire('pointermove',[to[0],to[1]+h/2+34]);await expect(cell(page,44)).toHaveClass(/ghost/);await fire('pointerup',[to[0],to[1]+h/2+34]);await expect.poll(async()=>(await saved(page,BP)).grid[44]).toBeGreaterThan(0);
});
test('Dragged shapes and cards follow the pointer, also where a size container anchors fixed elements (older browsers)',async({page,app})=>{
  await open(page,app,BP);const old={content:'[data-content],.sol-table{contain:layout}'},gap=async(locator,[x,y])=>{const [a,b]=await middle(locator);return Math.hypot(a-x,b-y);};
  await put(page,BP,bp.create({level:'bp-wood-01',seed:4}));await page.addStyleTag(old);await page.locator('.bp-world').evaluate((el)=>el.scrollIntoView({block:'center',behavior:'instant'}));const to=await middle(cell(page,44));
  await drag(page,await middle(page.locator('[data-piece="0"]')),to);expect(await gap(page.locator('.bp-float'),to)).toBeLessThan(4);await page.mouse.up();await expect.poll(async()=>(await saved(page,BP)).placed).toBe(1);
  await put(page,SOL,sol.create({level:'sol-salon-01'}));await page.addStyleTag(old);const card=page.locator('.sol-col .sol-card[data-cell]').first();await card.scrollIntoViewIfNeeded();const [x,y]=await middle(card);
  await drag(page,[x,y],[x+30,y+20]);expect(await gap(page.locator('.sol-float .sol-card').first(),[x+30,y+20])).toBeLessThan(6);await page.mouse.up();await expect(page.locator('.sol-float')).toHaveCount(0);
});
test('Solitaire: tap and drag, legal targets light up, double tap, undo and hint',async({page,app},info)=>{
  await open(page,app,SOL);for(const c of sol.CHAPTERS){await page.locator(`[data-chapter=${c}]`).click();await expect(page.locator('.cp-level')).toHaveCount(10);}expect(await fitsWidth(page)).toBe(true);await shot(page,info,'solitaire-aufgaben');
  const s=sol.create({difficulty:'easy',seed:1}),up=(...c)=>c.map((x)=>({c:x,up:true}));s.tableau=[up('Kd'),up('Qc','Jh'),up('As'),up('Ks'),[],up('Qh'),up('3c')];const used=s.tableau.flat().map((x)=>x.c);s.stock=sol.deck().filter((c)=>!used.includes(c));await put(page,SOL,s);
  const card=(c)=>page.locator(`button[data-card="${c}"]`),strip={position:{x:8,y:6}},col=async(i)=>(await saved(page,SOL)).tableau[i].map((x)=>x.c);
  await card('Qc').click(strip);await expect(card('Qc')).toHaveAttribute('aria-pressed','true');await expect(page.locator('.legal')).toHaveCount(1);await expect(card('Kd')).toHaveClass(/legal/);await card('Kd').click(strip);await expect.poll(()=>col(0)).toEqual(['Kd','Qc','Jh']);
  await act(page,'undo').click();await expect.poll(()=>col(0)).toEqual(['Kd']);
  await page.locator('.sol-table').scrollIntoViewIfNeeded();const [x,y]=await middle(card('Qh')),to=await middle(card('Ks'));await drag(page,[x,y],to);await expect(page.locator('.sol-float .sol-card')).toHaveCount(1);await expect(page.locator('.sol-col .legal')).toHaveCount(1);await shot(page,info,'solitaire-ziehen');await page.mouse.up();await expect.poll(()=>col(3)).toEqual(['Ks','Qh']);await expect(page.locator('.sol-float')).toHaveCount(0);
  await drag(page,await middle(card('3c')),await middle(card('Qh')));await page.mouse.up();expect(await col(6)).toEqual(['3c']);await page.waitForTimeout(120);/* bewusst: Direkt nach dem Loslassen zählt kein Klick */
  await card('As').dblclick();await expect.poll(async()=>(await saved(page,SOL)).foundations[3]).toEqual(['As']);
  await act(page,'undo').click();await expect.poll(async()=>(await saved(page,SOL)).foundations[3]).toEqual([]);await card('As').dblclick();await expect.poll(async()=>(await saved(page,SOL)).foundations[3]).toEqual(['As']);
  await page.locator('[data-sol=stock]').click();await expect.poll(async()=>(await saved(page,SOL)).waste.length).toBe(1);
  await act(page,'new').first().click();await page.locator('[data-chapter=salon]').click();await page.locator('[data-level=sol-salon-02]').click();await act(page,'hint').click();await expect(page.locator('.tip-cell')).toHaveCount(1);await act(page,'explain').click();await expect(page.locator('.lg-tip')).toHaveAttribute('data-stage','2');await shot(page,info,'solitaire-hinweis');await act(page,'reveal').click();await expect.poll(async()=>(await saved(page,SOL)).moves).toBe(1);expect(await saved(page,SOL)).toMatchObject({hints:2,direct:1});
});
test('Solitaire: the rest is put away by itself, medal, move limit, five tables and card designs',async({page,app},info)=>{
  await open(page,app,SOL);const s=sol.create({level:'sol-salon-03'});for(const m of run(sol.search(s))){if(sol.canAutoFinish(s)&&!s.waste.length)break;m.draw?sol.draw(s):sol.move(s,m.from,m.to);}expect(s.status).toBe('playing');await put(page,SOL,s);await expect(page.locator('.lg-medal')).toContainText('Gold',{timeout:15000});expect((await progress(page,SOL))['sol-salon-03']).toMatchObject({medal:3,runs:1});await shot(page,info,'solitaire-gewonnen');
  const g=sol.create({level:'sol-garden-02'});while(g.moves<sol.level(g).limit-1)sol.draw(g);await put(page,SOL,g);await expect(page.locator('.sol-table')).toHaveAttribute('data-look','garden');await page.locator('[data-sol=stock]').click();await expect(page.locator('.lg-result.lost')).toContainText('Keine Züge mehr');await page.locator('.lg-result [data-action=undo]').click();expect((await saved(page,SOL)).status).toBe('playing');
  for(const look of sol.LOOKS){await page.locator('[name=look]').selectOption(look);await expect(page.locator('.sol-table')).toHaveAttribute('data-look',look);}await page.locator('[name=back]').selectOption('stars');await page.locator('[name=face]').selectOption('bold');await expect(page.locator('.sol-table[data-back=stars][data-face=bold]')).toHaveCount(1);expect(await fitsWidth(page)).toBe(true);await shot(page,info,'solitaire-gross');
  await act(page,'new').first().click();await page.locator('[data-chapter=tower]').click();await page.locator('[data-level=sol-tower-01]').click();expect(await saved(page,SOL)).toMatchObject({look:'tower',back:'stars',face:'bold'});
});
test('Solitaire: keyboard reaches every pile, best times from before the campaign are kept',async({page,app})=>{
  await open(page,app,SOL);await page.evaluate((k)=>localStorage.setItem(k+':stats',JSON.stringify({records:{normal:{timeMs:90000,moves:140}}})),key(SOL));const old=sol.create({difficulty:'normal',seed:3});for(const k of ['level','undone','selected','look','back','face','hints','direct','training','tip'])delete old[k];await put(page,SOL,old);
  await page.locator('[data-sol=stock]').focus();await page.keyboard.press('Enter');await expect.poll(async()=>(await saved(page,SOL)).waste.length).toBe(3);await page.keyboard.press('d');await expect.poll(async()=>(await saved(page,SOL)).waste.length).toBe(6);
  const at=()=>page.evaluate(()=>document.activeElement?.dataset.sol+(document.activeElement?.dataset.col??''));for(const [k,to]of [['ArrowRight','waste'],['ArrowRight','found'],['ArrowDown','tab3'],['ArrowRight','tab4'],['ArrowLeft','tab3'],['ArrowLeft','tab2'],['ArrowUp','waste'],['ArrowLeft','stock'],['ArrowDown','tab0']]){await page.keyboard.press(k);await expect.poll(at,k).toBe(to);}
  await page.keyboard.press('Enter');await expect(page.locator('[aria-pressed=true].sol-card')).toHaveCount(1);await page.keyboard.press('z');await expect.poll(async()=>(await saved(page,SOL)).waste.length).toBe(3);
  await act(page,'new').first().click();await page.locator('[data-setup] [name=difficulty]').selectOption('normal');await expect(page.locator('[data-setup]')).toContainText('140');
});
test('Block puzzle and solitaire: whole board on every screen, large touch targets, English texts',async({page,app},info)=>{
  test.setTimeout(90000);await open(page,app,SOL);const phone=info.project.name==='mobil';
  for(const [id,level,board,target]of [[SOL,'sol-salon-03','.sol-table','.sol-card[data-cell]'],[BP,'bp-metal-02','.bp-board','.bp-piece[data-piece]']]){
    await go(page,id);await page.locator(`[data-chapter=${level.split('-')[1]}]`).click();await page.locator(`[data-level=${level}]`).click();
    for(const [name,[width,height]]of (phone?[[390,844]]:SCREENS).map((v)=>[v.join("x"),v])){await page.setViewportSize({width,height});const b=await page.locator(board).boundingBox();expect(b.x,`${id} ${name}`).toBeGreaterThanOrEqual(0);expect(b.x+b.width,`${id} ${name}`).toBeLessThanOrEqual(width+1);expect(await fitsWidth(page)).toBe(true);if(width>=390){const t=await page.locator(target).first().boundingBox();expect(Math.min(t.width,t.height),`${id} ${name}`).toBeGreaterThanOrEqual(43.9);}}
    await page.evaluate(()=>I18n.select('en'));await expect(page.locator(`[data-solo="${id}"] h1`)).toHaveText(id===SOL?'Solitaire':'Block puzzle');await page.locator('.sp-details summary').first().click();await expect(page.locator('.sp-details').first()).toContainText(RULES[id]);await page.evaluate(()=>I18n.select('de'));
  }
});
test('Block puzzle and solitaire: a pause and a reload keep the game and its clock exactly',async({page,app})=>{
  await open(page,app,SOL);
  for(const [id,level]of [[SOL,'sol-salon-03'],[BP,'bp-wood-03']]){
    await go(page,id);await page.locator(`[data-chapter=${level.split('-')[1]}]`).click();await page.locator(`[data-level=${level}]`).click();
    await expect.poll(async()=>(await saved(page,id)).elapsedMs,{timeout:8000}).toBeGreaterThan(0);await page.locator('.sp-heading [data-action=pause]').click();await expect(page.locator('.sp-paused')).toBeVisible();
    const before=await saved(page,id);await page.waitForTimeout(300);/* bewusst: Negativnachweis – in der Pause ändert sich nichts */expect(await saved(page,id)).toEqual(before);
    await page.reload();await expect(page.locator('.sp-paused')).toBeVisible();expect(await saved(page,id)).toEqual(before);await page.locator('.sp-paused [data-action=pause]').click();await expect(page.locator(id===SOL?'.sol-table':'.bp-board')).toBeVisible();expect((await saved(page,id)).level).toBe(level);
  }
});
