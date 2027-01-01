// Fresh games only: no save injection or fabricated end screens. Only Solitaire gets its seed from the test: a random deal that can be won.
import {test,expect,login} from './release-helpers.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import {selection} from './long-audit.js';
import * as nonogram from '../../public/singleplayer/nonogramm-logic.js';
import * as block from '../../public/singleplayer/blockpuzzle-logic.js';
import * as sol from '../../public/singleplayer/solitaire-logic.js';
import {run} from '../../public/singleplayer/solitaire-solver.js';
import * as mahjong from '../../public/singleplayer/mahjong-logic.js';
import * as match from '../../public/singleplayer/match3-logic.js';
import { randomInt } from 'node:crypto';
test.describe.configure({mode:'parallel'});
test.skip(process.env.RELEASE_AUDIT !== '1','Long fresh-game release audit; enable explicitly with RELEASE_AUDIT=1.');
const ids=['sudoku','2048','wellenwacht','snake','memory','minesweeper','nonogramm','sokoban','block-puzzle','solitaire','mahjong-solitaire','match-3'].filter(selection('RELEASE_GAMES'));
// Neun Sudoku-Felder passen am Handy nicht mit je 44 px nebeneinander. Nur im kompakten Modus (.fit) gilt für sie eine kleinere Grenze, ungerundet gemessen:
// docs/design/RESPONSIVE.md, „Felder unter 44 Pixeln“. Die große Ansicht und alles andere erreichen 44 px.
const denseBoardCell=(id,{cls,fit,edge})=>id==='sudoku'&&/\bsdk-cell\b/.test(cls)&&fit&&edge>=35;
const tooSmall=(id,sample)=>sample.small.filter((c)=>!denseBoardCell(id,c));
const saved=(p,id)=>p.evaluate(id=>JSON.parse(localStorage.getItem('poker:singleplayer:'+id))?.state,id);
async function measure(p){return p.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,small:[...document.querySelectorAll('[data-solo] button:not(:disabled),[data-solo] summary,[data-solo] select')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{const b=e.getBoundingClientRect();return {label:e.getAttribute('aria-label')||e.textContent.trim().slice(0,60),width:Math.round(b.width),height:Math.round(b.height),cls:e.className,fit:!!e.closest('.solo-logic.fit'),edge:Math.min(b.width,b.height)};}).filter(b=>b.width<44||b.height<44)}));}
const tap=async(p,selector,options)=>{const target=p.locator(selector).first();await (p._releaseTouch?target.tap(options):target.click(options));};
async function start(p,difficulty){if(difficulty&&await p.locator('[name=difficulty]').count())await p.locator('[name=difficulty]').selectOption(difficulty);await tap(p,'[data-setup] button[type=submit]');await expect(p.locator('[data-setup]')).toHaveCount(0);/* ein Fingertipp wirkt erst nach tap(): Bis dahin steht im localStorage noch die vorige Partie */}
// Beide Ansichten des Sudoku-Bretts am Handy: kompakt mindestens 35 px, groß mindestens 44 px. Wo 35 px nicht hineinpassen, beginnt das Spiel groß.
async function sudokuViews(p,id){
 const phone=p.viewportSize(),board=p.locator('.solo-sudoku'),whole=p.locator('[data-fit]'),narrow={...phone,width:320,height:568};
 await expect(board,'Bei dieser Breite steht das ganze Brett da').toHaveClass(/\bfit\b/);
 await p.setViewportSize(narrow);await expect(whole,'Bei 320 px beginnt die große Ansicht').not.toBeChecked();
 for(const size of [narrow,phone]){
  await p.setViewportSize(size);
  await whole.uncheck();await expect(board).not.toHaveClass(/\bfit\b/);const large=await measure(p);expect(large.small,`Große Ansicht bei ${size.width} px: alles mindestens 44 px`).toEqual([]);expect(large.overflow).toBe(false);
  await whole.check();await expect(board).toHaveClass(/\bfit\b/);const compact=await measure(p);expect(tooSmall(id,compact),`Kompakt bei ${size.width} px: Felder mindestens 35 px, der Rest 44 px`).toEqual([]);expect(compact.overflow).toBe(false);
 }
}
const position=s=>JSON.stringify([s.tableau,s.stock,s.waste,s.foundations]);
// Liegt alles offen und ist der Vorrat leer, legt die Seite von selbst ab, was passt. Das kann mittendrin aufhören, wenn auf der Ablage noch Karten liegen.
const putsAway=s=>sol.canAutoFinish(s)&&!!sol.autoSource(s);
/** Startwert und Zugfolge eines Blatts, das nachweislich aufgeht: das genannte oder ein zufälliges */
function winnable(fixed){
 for(let tries=0;tries<200;tries++){
  const seed=fixed??randomInt(2**32),way=run(sol.search(sol.create({difficulty:'easy',seed}),4000));if(way)return {seed,way};
 }throw Error('kein Blatt gefunden');
}
async function solitaireMove(p,s,h){
 if(h.draw)return tap(p,'[data-sol=stock]');
 const from=h.from.k==='waste'?'[data-sol=waste]':h.from.k==='found'?`[data-sol=found][data-suit="${h.from.suit}"]`:`[data-sol=tab][data-col="${h.from.col}"][data-index="${h.from.index}"]`;
 await tap(p,from,{position:{x:8,y:6}});
 if(h.to.k==='found')await tap(p,`[data-sol=found][data-suit="${sol.SUITS.indexOf(sol.cardsAt(s,h.from)[0][1])}"]`);
 else await p.locator(`[data-sol=tab][data-col="${h.to.col}"],[data-sol=col][data-col="${h.to.col}"]`).last().click({position:{x:8,y:6}});
}
async function finish(p,id,fixed){
 if(id==='snake'){await expect(p.locator('.sp-result')).toBeVisible({timeout:15000});return;}
 if(id==='sudoku'){
  const s=await saved(p,id);for(let i=0;i<81;i++)if(!s.givens[i]){await tap(p,`[data-cell="${i}"]`);await tap(p,`[data-action=digit-${s.solution[i]}]`);}return;
 }
 if(id==='memory'){
  const s=await saved(p,id);for(const value of new Set(s.cards))for(const i of s.cards.flatMap((v,i)=>v===value?[i]:[]))await tap(p,`[data-cell="${i}"]`);return;
 }
 if(id==='minesweeper'){
  // Das Startfeld ist beim Spiel ohne Raten schon offen
  const s=await saved(p,id);expect(s.opened.some(Boolean)).toBe(true);
  for(let i=0;i<s.opened.length;i++){const t=await saved(p,id);if(t.status!=='playing')break;if(!t.opened[i]&&!s.mines.includes(i))await tap(p,`[data-cell="${i}"]`);}return;
 }
 if(id==='nonogramm'){const s=await saved(p,id),level=nonogram.LEVELS.find(l=>l.id===s.level);for(const [i,v]of level.solution.entries())if(v)await tap(p,`[data-cell="${i}"]`);return;}
 if(id==='sokoban'){await tap(p,'[data-dir=right]');await tap(p,'[data-dir=up]');return;}
 if(id==='2048'){
  const dirs=['left','down','right','up'];for(let n=0;n<3000;n++){if((await saved(p,id)).status!=='playing')return;await tap(p,`[data-dir="${dirs[n%4]}"]`);}throw Error('2048 move budget exhausted');
 }
 if(id==='wellenwacht'){
  await tap(p,'[data-action=speed]');
  for(let i=0;i<600;i++){const s=await saved(p,id);if(s.status!=='playing')return;if(!s.active)await tap(p,'[data-action=wave]');await p.waitForTimeout(300);/* bewusst: Takt einer in Echtzeit laufenden Simulation (Stand nur im localStorage, kein Serverzustand) */}throw Error('Defense time budget exhausted');
 }
 if(id==='block-puzzle'){
  for(let step=0;step<500;step++){
   const s=await saved(p,id);if(s.status!=='playing')return;let h;
   outer:for(let piece=0;piece<3;piece++)if(s.pieces[piece]!==null)for(let r=0;r<block.size(s);r++)for(let c=0;c<block.size(s);c++)if(block.canPlace(s,s.pieces[piece],r,c)){h={piece,r,c};break outer;}
   expect(h).toBeTruthy();await tap(p,`[data-piece="${h.piece}"]`);const cell=`[data-cell="${h.r*block.size(s)+h.c}"]`;
   await tap(p,cell);if((await saved(p,id)).placed===s.placed)await tap(p,cell);
  }throw Error('Block-puzzle move budget exhausted');
 }
 if(id==='mahjong-solitaire'){
  const s=await saved(p,id),order=mahjong.solution(s);for(const pair of order)for(const i of pair)await tap(p,`[data-cell="${i}"]`);return;
 }
 if(id==='match-3'){
  for(let i=0;i<60;i++){await expect(p.locator('.m3-show')).toHaveCount(0);const s=await saved(p,id);if(s.status!=='playing')return;const best=match.best(s);expect(best).toBeTruthy();for(const cell of [best.a,best.b])await tap(p,`[data-cell="${cell}"]`);}throw Error('Match-3 move budget exhausted');
 }
 if(id==='solitaire'){
  // Nicht jedes gemischte Blatt geht auf. Die Seite teilt eines aus, für das der Löser einen Weg kennt.
  let {seed,way}=winnable(fixed),expected,searches=0;await tap(p,'.sp-common [data-action=new]');
  await p.evaluate(seed=>{const real=crypto.getRandomValues.bind(crypto);crypto.getRandomValues=array=>{crypto.getRandomValues=real;array[0]=seed;return array;};},seed);
  await start(p,'easy');expect((await saved(p,id)).seed).toBe(seed);
  for(let n=0;n<=way.length;n++){
   // Erst weiterspielen, wenn die Seite nichts mehr von selbst ablegt. Vorher gilt der gelesene Stand nur bis zu ihrem nächsten Schritt.
   let s;await expect.poll(async()=>putsAway(s=await saved(p,id)),{message:'Die Seite ist mit dem Abräumen fertig',timeout:15000}).toBe(false);
   if(s.status==='won'){await expect(p.locator('.sp-result')).toBeVisible({timeout:15000});return searches;}
   // Hat sie etwas abgelegt, passt die alte Zugfolge nicht mehr: neu suchen
   if(expected&&position(s)!==expected){way=run(sol.search(structuredClone(s)));expect(way,'Auch nach dem Abräumen geht das Blatt auf').toBeTruthy();n=0;searches++;}
   const h=way[n];await solitaireMove(p,s,h);await expect.poll(async()=>position(await saved(p,id)),{message:'Zug ist angekommen'}).not.toBe(position(s));
   if(h.draw)sol.draw(s);else sol.move(s,h.from,h.to);expected=position(s);
  }throw Error('Das Blatt, das aufgehen sollte, ging nicht auf');
 }
}
for(const id of ids)test(`Release solo ${id}: fresh game to natural end, pause, reload, English and phone layout`,async({page,app},info)=>{
 test.setTimeout(300000);const dir=`artifacts/release/${info.project.name}/${id}`;mkdirSync(dir,{recursive:true});
 page._releaseTouch=info.project.name==='mobil';
 const r={id,project:info.project.name,checks:{},errors:[],samples:[]};page.on('pageerror',e=>r.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')r.errors.push(m.text());});
 try{
  await login(page,app);await page.evaluate(id=>{location.hash='#solo/'+id;},id);await expect(page.locator(`[data-solo="${id}"]`)).toBeVisible();
  await start(page,id==='block-puzzle'?'hard':id==='wellenwacht'?'hard':'easy');r.checks.started=true;
  await tap(page,'.sp-common [data-action=pause]');const before=await saved(page,id);await page.waitForTimeout(250);/* bewusst: Negativnachweis – in der Pause ändert sich nichts */expect(await saved(page,id)).toEqual(before);r.checks.pause=true;
  await page.reload();await expect(page.locator('.sp-paused')).toBeVisible();const after=await saved(page,id);expect(after.paused).toBe(true);r.checks.reconnect=true;
  await page.evaluate(()=>I18n.select('en'));await tap(page,'.sp-paused [data-action=pause]');r.englishText=await page.locator('[data-solo]').innerText();
  r.samples.push({stage:'playing',...await measure(page)});await page.screenshot({path:dir+'/playing.png',fullPage:true});
  if(info.project.name==='mobil')expect(tooSmall(id,r.samples.at(-1)),'All measured solo controls and board cells are at least 44px').toEqual([]);
  if(info.project.name==='mobil'&&id==='sudoku'){await sudokuViews(page,id);r.checks.boardViews=true;}
  await page.locator('.sp-details').first().locator('summary').click();r.rulesText=await page.locator('.sp-details').first().innerText();r.checks.rulesVisible=!!r.rulesText;await page.locator('.sp-details').first().locator('summary').click();
  await finish(page,id);await expect(page.locator('.sp-result')).toBeVisible();r.checks.ended=(await saved(page,id)).status!=='playing';r.checks.resultVisible=true;
  r.resultText=await page.locator('[data-solo]').innerText();r.samples.push({stage:'result',...await measure(page)});await page.screenshot({path:dir+'/result.png',fullPage:true});
  expect(r.errors).toEqual([]);expect(r.samples.every(s=>!s.overflow)).toBe(true);
 }catch(e){r.failure=e.message;r.failureState=await saved(page,id).catch(()=>null);await page.screenshot({path:dir+'/failure.png',fullPage:true}).catch(()=>{});throw e;}finally{writeFileSync(dir+'/report.json',JSON.stringify(r,null,2));}
});
// Bei diesem Blatt legt die Seite mitten in der Partie genau eine Karte selbst ab. Ein zufälliges Blatt trifft das nur ungefähr bei jedem fünften Mal.
if(ids.includes('solitaire'))test('Release solo solitaire: the page puts a card away by itself in the middle of a game',async({page,app},info)=>{
 test.setTimeout(300000);page._releaseTouch=info.project.name==='mobil';
 await login(page,app);await page.evaluate(()=>{location.hash='#solo/solitaire';});await start(page,'easy');
 expect(await finish(page,'solitaire',1174990022),'Die Seite hat zwischendurch selbst abgelegt').toBeGreaterThan(0);expect((await saved(page,'solitaire')).status).toBe('won');
});
