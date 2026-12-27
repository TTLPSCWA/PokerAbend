// Block-Puzzle, Solitär und Slot Arcade: Aufgaben, Lösbarkeit, Hilfe, Bewertung und alte Spielstände (SINGLEPLAYER-EXPANSION-01, S5)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as bp from '../public/singleplayer/blockpuzzle-logic.js';
import * as sol from '../public/singleplayer/solitaire-logic.js';
import {run,solve} from '../public/singleplayer/solitaire-solver.js';
import {MACHINES} from '../public/singleplayer/slots-logic.js';
import {symbolSvg} from '../public/singleplayer/slots-art.js';
import {middle} from '../public/singleplayer/solitaire-art.js';
import {measure} from '../scripts/blockpuzzle-balance.mjs';

const clone=(x)=>JSON.parse(JSON.stringify(x));
const five=(engine,prefix)=>{assert.equal(engine.LEVELS.length,50);assert.equal(new Set(engine.LEVELS.map((l)=>l.id)).size,50);for(const c of engine.CHAPTERS){const own=engine.LEVELS.filter((l)=>l.chapter===c);assert.deepEqual(own.map((l)=>l.id),Array.from({length:10},(_,i)=>`${prefix}-${c}-${String(i+1).padStart(2,'0')}`));}};

// ---------- Block-Puzzle ----------
test('Block puzzle: 50 challenges start open, playable, uniquely named and restorable',()=>{
  five(bp,'bp');assert.equal(new Set(bp.LEVELS.map((l)=>l.name[0])).size,50);
  for(const l of bp.LEVELS){const s=bp.create({level:l.id,seed:4}),g=bp.toGoal(s);assert.equal(s.grid.length,l.size**2,l.id);assert.ok(g.have<g.need,l.id);assert.ok(l.gold<l.silver&&(!l.limit||l.silver<=l.limit),l.id);assert.ok(s.pieces.every((p)=>bp.fitsAnywhere(s,p)),l.id);s.paused=true;assert.deepEqual(bp.restore(clone(s)),clone(s),l.id);
    assert.deepEqual(bp.outcome(s,0,0,0).lines,0,l.id);}
});
test('Block puzzle: a planning player wins the longest challenge of each chapter',()=>{
  for(const c of bp.CHAPTERS){const l=bp.LEVELS.filter((x)=>x.chapter===c).sort((a,b)=>b.gold-a.gold)[0],{careful}=measure(l,5);assert.ok(careful.rate>=80,`${l.id}: ${careful.rate} %`);}
});
test('Block puzzle: stones need two clears, crystals one, and the preview tells the truth',()=>{
  const s=bp.create({level:'bp-stone-01',seed:1}),n=bp.size(s);s.grid=Array(n*n).fill(0);for(let c=1;c<n;c++)s.grid[c]=1;s.grid[3]=bp.STONE;s.grid[4]=bp.GEM;s.grid[n*n-1]=bp.STONE;s.pieces=[0,0,0];
  const {clear,lines}=bp.outcome(s,0,0,0);assert.equal(lines,1);assert.ok(bp.place(s,0,0,0));assert.deepEqual(s.lastCleared,clear);assert.equal(s.grid[3],bp.CRACKED);assert.equal(s.grid[4],0);
  for(let c=0;c<n;c++)if(c!==3&&c!==0)s.grid[c]=2;assert.ok(!bp.canPlace(s,0,0,3),'ein gesprungener Stein ist belegt');assert.ok(bp.place(s,1,0,0));assert.equal(s.grid[3],0);
});
test('Block puzzle: every kind of goal counts and wins',()=>{
  const line=(s,row)=>{const n=bp.size(s);for(let c=1;c<n;c++)s.grid[row*n+c]=1;},kinds=new Set(bp.LEVELS.map((l)=>l.goal.kind));assert.deepEqual([...kinds].sort(),['chain','gems','lines','multi','score','stones']);
  for(const kind of kinds){const l=bp.LEVELS.find((x)=>x.goal.kind===kind),s=bp.create({level:l.id,seed:2}),n=bp.size(s);
    for(let i=0;i<400&&s.status==='playing';i++){s.pieces=[0,0,0];s.grid=s.grid.map((v)=>v>=bp.CRACKED?v:0);
      if(kind==='multi'){for(let r=0;r<l.goal.k;r++)for(let c=0;c<n;c++)s.grid[r*n+c]=1;s.grid[0]=0;s.pieces=[bp.SHAPES.findIndex((x)=>x.length===l.goal.k&&x.every(([,c])=>c===0)),0,0];for(let r=0;r<l.goal.k;r++)s.grid[r*n]=0;}
      else{const row=Math.max(0,s.grid.findIndex((v)=>v>=bp.CRACKED));line(s,0);if(row){const y=Math.floor(row/n);s.grid=s.grid.map((v,q)=>q<n&&y&&v<bp.CRACKED?0:v);for(let c=0;c<n;c++)if(!s.grid[y*n+c])s.grid[y*n+c]=1;const free=s.grid.findIndex((v,q)=>v===1&&Math.floor(q/n)===y);s.grid[free]=0;assert.ok(bp.place(s,0,y,free%n));continue;}}
      if(!bp.place(s,0,0,0)){const free=s.grid.findIndex((v)=>!v);assert.ok(bp.place(s,0,Math.floor(free/n),free%n));}
    }
    assert.equal(s.status,'won',kind);assert.ok(bp.restore(clone(s)),kind);}
});
test('Block puzzle: hint, explanation and placed shape use the budget and cap the medal, three undos',()=>{
  const s=bp.create({level:'bp-wood-01',seed:3});assert.equal(bp.hint(s),'new');const tip=s.tip;assert.ok(bp.canPlace(s,s.pieces[tip.piece],tip.row,tip.col));assert.equal(bp.hint(s),'again');assert.equal(s.hints,1);assert.ok(bp.explain(s));assert.equal(bp.explain(s),false);
  assert.equal(bp.reveal(s),'done');assert.equal(s.direct,1);assert.equal(s.hints,2);assert.equal(s.placed,1);assert.equal(bp.reveal(s),'done');assert.equal(bp.reveal(s),'empty');
  for(let i=0;i<2;i++)assert.ok(bp.undo(s));assert.equal(s.hints,3,'Zurücknehmen gibt keine Hilfe zurück');bp.place(s,0,...spot(s,0));assert.ok(bp.undo(s));bp.place(s,0,...spot(s,0));assert.equal(bp.undo(s),false,'nur drei Rücknahmen');
  const t=bp.create({level:'bp-wood-01',seed:3,training:true});for(let i=0;i<6;i++){t.tip=null;assert.equal(bp.hint(t),'new');}assert.equal(bp.medal({...t,status:'won'}),0);
  const l=bp.level(s),won=(x)=>bp.medal({...bp.create({level:l.id}),status:'won',placed:l.gold,...x});assert.deepEqual([won({}),won({placed:l.gold+1}),won({placed:l.silver+1}),won({hints:1}),won({hints:1,direct:1})],[3,2,1,2,1]);
});
const spot=(s,i)=>{const n=bp.size(s);for(let q=0;q<n*n;q++)if(bp.canPlace(s,s.pieces[i],Math.floor(q/n),q%n))return [Math.floor(q/n),q%n];};
test('Block puzzle: a save from before the campaign continues as free play',()=>{
  const s=bp.create({difficulty:'hard',seed:6});bp.place(s,0,...spot(s,0));const old=clone(s);old.grid=old.grid.map((v)=>v?1:0);old.history=old.history.map(({grid,pieces,score,combo,placed,seed})=>({grid,pieces,score,combo,placed,seed}));for(const k of ['level','lines','big','chain','undone','selected','look','hints','direct','training','tip'])delete old[k];
  const back=bp.restore(old);assert.ok(back);assert.equal(back.level,null);assert.deepEqual(back.grid,old.grid);assert.equal(back.score,s.score);assert.ok(bp.undo({...back,paused:false}));
  for(const wrong of [{level:'bp-wood-99'},{look:'lava'},{undone:-1},{selected:900}])assert.equal(bp.restore({...clone(s),...wrong}),null);
  assert.equal(bp.restore({...clone(s),tip:{piece:0,row:0,col:0,stage:3}}).tip,null,'ein ungültiger Hinweis fällt weg');
});

// ---------- Solitär ----------
test('Solitaire: all 50 deals are solved by the solver and the solution holds under the real rules',()=>{
  five(sol,'sol');assert.equal(new Set(sol.LEVELS.map((l)=>l.seed)).size,50);
  for(const l of sol.LEVELS){const s=sol.create({level:l.id}),way=run(sol.search(s));assert.ok(way,l.id);assert.ok(l.best<=l.gold&&l.gold<l.silver&&(!l.limit||l.silver<=l.limit),l.id);for(const m of way)assert.ok(m.draw?sol.draw(s):sol.move(s,m.from,m.to),l.id);assert.equal(s.status,'won',l.id);assert.ok(sol.restore(clone(s)),l.id);}
});
test('Solitaire: following only the hints wins, even with a move limit and a single pass',()=>{
  for(const id of ['sol-garden-03','sol-train-01','sol-tower-04']){const s=sol.create({level:id,training:true});for(let i=0;i<400&&s.status==='playing';i++){const plan=run(sol.think(s));assert.equal(plan?.tech,'move',`${id} Zug ${s.moves}`);assert.equal(sol.reveal(s,plan),'done');}assert.equal(s.status,'won',id);}
});
test('Solitaire: a dead end is recognised and names how far to go back',()=>{
  const s=sol.create({level:'sol-tower-02'});let steps=0;while(sol.draw(s))steps++;assert.equal(steps,24);const plan=run(sol.think(s));assert.equal(plan.tech,'back');assert.ok(plan.count>=1&&plan.count<=24);assert.equal(sol.hint(s,plan),'new');const moves=s.moves;assert.equal(sol.reveal(s,plan),'done');assert.equal(s.moves,moves-plan.count);assert.ok(run(sol.search(s)),'von dort geht es weiter');
});
test('Solitaire: the winter garden ends at its move limit, taking back continues',()=>{
  const s=sol.create({level:'sol-garden-01'}),{limit}=sol.level(s);while(sol.draw(s));assert.equal(s.moves,limit);assert.equal(s.status,'lost');assert.ok(sol.restore(clone(s)));assert.equal(sol.draw(s),false);assert.ok(sol.undo(s));assert.equal(s.status,'playing');assert.equal(s.undone,1);
});
test('Solitaire: targets, medals, unsolvable cards and saves from before the campaign',()=>{
  const s=sol.create({seed:1});s.tableau=[[{c:'7s',up:true}],[{c:'6h',up:true}],[{c:'7c',up:true}],[],[],[],[]];s.stock=[];s.waste=['Kd'];s.foundations=[[],[],[],[]];assert.deepEqual(sol.targets(s,{k:'tab',col:1,index:0}),[{k:'tab',col:0},{k:'tab',col:2}]);assert.deepEqual(sol.targets(s,{k:'waste'}).map((t)=>t.col),[3,4,5,6]);
  const l=sol.LEVELS[0],won=(x)=>sol.medal({...sol.create({level:l.id}),status:'won',moves:l.gold,...x});assert.deepEqual([won({}),won({moves:l.gold+1}),won({moves:l.silver+1}),won({hints:1}),won({hints:1,direct:1})],[3,2,1,2,1]);
  const stuck=sol.create({seed:1});stuck.stock=[];stuck.waste=[];stuck.tableau=[[{c:'Ac',up:false},{c:'Ad',up:false},{c:'2c',up:true}],[],[],[],[],[],[]];assert.equal(run(solve(stuck,{draw:1,redeals:0},{nodes:2000})),null);
  const now=sol.create({difficulty:'normal',seed:8});sol.draw(now);const old=clone(now);for(const k of ['level','undone','selected','look','back','face','hints','direct','training','tip'])delete old[k];const back=sol.restore(old);assert.ok(back);assert.deepEqual(back.waste,now.waste);assert.equal(back.level,null);
  for(const wrong of [{level:'sol-salon-01'},{look:'pub'},{back:'x'},{face:1},{undone:-1}])assert.equal(sol.restore({...clone(now),...wrong}),null);
});
test('Solitaire and slots: every card and every reel symbol has its own drawing',()=>{
  const cards=sol.deck().map(middle);assert.equal(new Set(cards).size,52);for(const c of sol.deck()){const n=Number(c[0]==='T'?10:c[0]);if(n)assert.equal(middle(c).split('<use').length-1,n,c);}
  const symbols=[...new Set(Object.values(MACHINES).flatMap((m)=>m.strips.flat()))],drawn=symbols.map((id)=>symbolSvg(id,(de)=>de));assert.equal(new Set(drawn).size,symbols.length);for(const svg of drawn)assert.ok(!svg.includes('undefined'));
});
