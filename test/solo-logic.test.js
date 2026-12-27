// Hilfesystem, nachgewiesene Schwierigkeit, Kampagne und Fortschritt der Logikrätsel (SINGLEPLAYER-EXPANSION-01, S1)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as sdk from '../public/singleplayer/sudoku-logic.js';
import * as solver from '../public/singleplayer/sudoku-solver.js';
import {LEVELS} from '../public/singleplayer/sudoku-levels.js';
import * as nono from '../public/singleplayer/nonogramm-logic.js';
import {medal,left} from '../public/singleplayer/hints.js';
import * as progress from '../public/singleplayer/progress.js';
import {campaignHTML} from '../public/singleplayer/campaign-ui.js';
import {key} from '../public/singleplayer/storage.js';

const puzzleOf=(l)=>{const givens=[...l.givens].map(Number);return {givens,solution:sdk.solve(givens).solution,difficulty:l.difficulty};};
const level=(difficulty,extra={})=>{const l=LEVELS.find((x)=>x.difficulty===difficulty);return sdk.create({puzzle:puzzleOf(l),level:l.id,...extra});};
const memory=()=>{const m=new Map();return {m,getItem:(k)=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const reload=(s,engine=sdk)=>{const r=engine.restore(JSON.parse(JSON.stringify(s)));assert.ok(r);r.paused=false;return r;};
function follow(s){if(s.tip.place){s.selected=s.tip.place[0];sdk.input(s,s.tip.place[1]);}}

test('120 campaign puzzles: unique, distinct, and each level proven by its hardest required technique',()=>{
  assert.equal(LEVELS.length,120);assert.equal(new Set(LEVELS.map((l)=>l.id)).size,120);assert.equal(new Set(LEVELS.map((l)=>l.givens)).size,120);
  // Gedrehte oder umbenannte Kopien hätten dieselbe Verteilung der Vorgaben je Zahl, Zeile und Spalte
  const shape=(g)=>[[...Array(9)].map((_,d)=>[...g].filter((c)=>c===String(d+1)).length).sort().join(''),...[0,1].map((k)=>[...Array(9)].map((_,n)=>[...g].filter((c,i)=>c!=='0'&&(k?i%9:Math.floor(i/9))===n).length).sort().join(''))].join('|');
  assert.equal(new Set(LEVELS.map((l)=>{const [d,a,b]=shape(l.givens).split('|');return [d,...[a,b].sort()].join('|');})).size,120);
  for(const l of LEVELS){
    const p=puzzleOf(l),want=sdk.DIFFICULTIES[l.difficulty].tier,g=solver.grade(p.givens);
    assert.equal(sdk.solve(p.givens).count,1,l.id);assert.equal(g.tier,want,l.id);assert.deepEqual(g.solution,p.solution,l.id);
    if(want>2)assert.equal(solver.grade(p.givens,want-1).tier,0,`${l.id} geht auch einfacher`);
  }
});
test('hints alone explain every campaign puzzle to the end; no step reads the stored solution',()=>{
  for(const l of LEVELS){
    const s=sdk.create({puzzle:puzzleOf(l),training:true}),real=s.solution;
    for(let n=0;s.status==='playing';n++){
      assert.ok(n<400,l.id);
      // Mit verdeckter Lösung muss derselbe Schritt herauskommen
      const blind=solver.findStep(s.values,solver.candidatesOf(s.values,s.excluded));
      assert.equal(sdk.hint(s),'new',l.id);const {stage,...step}=s.tip;assert.equal(stage,1);assert.deepEqual(step,blind);
      if(step.place)assert.equal(real[step.place[0]],step.place[1]);else for(const [i,m]of step.elim)assert.equal(m&(1<<(real[i]-1)),0,`${l.id}: ${step.tech}`);
      assert.equal(sdk.explain(s),true);follow(s);
    }
    assert.equal(s.direct,0);
  }
});
test('hint budgets: clicking help over and over can no longer solve a rated Sudoku',()=>{
  for(const [difficulty,limit]of Object.entries(sdk.DIFFICULTIES)){
    const s=level(difficulty),empty=s.values.filter((v)=>!v).length;
    for(let n=0;n<500;n++){sdk.hint(s);sdk.explain(s);const i=s.values.findIndex((v,k)=>v!==s.solution[k]);s.selected=i;sdk.reveal(s);}
    assert.equal(s.status,'playing',difficulty);assert.ok(s.hints<=limit.hints);assert.ok(s.direct<=limit.direct);assert.ok(s.values.filter((v)=>!v).length>=empty-limit.direct);
    assert.deepEqual(left(s,sdk.limits(s)),{hints:limit.hints-s.hints,direct:Math.min(limit.direct-s.direct,limit.hints-s.hints)});
  }
  const s=level('hard',{training:true});for(let n=0;n<81&&s.status==='playing';n++){s.selected=s.values.findIndex((v,k)=>v!==s.solution[k]);assert.equal(sdk.reveal(s),'done');}
  assert.equal(s.status,'won');assert.equal(medal(s),0,'Training zählt nicht');
});
test('used help survives double clicks, undo, redo, notes, reload and pause',()=>{
  let s=level('medium');assert.equal(sdk.hint(s),'new');assert.equal(sdk.hint(s),'again');assert.equal(s.hints,1);
  s=reload(s);assert.equal(s.tip.stage,1);assert.equal(sdk.hint(s),'again');sdk.explain(s);assert.equal(sdk.explain(s),false);s=reload(s);assert.equal(s.tip.stage,2);assert.equal(s.hints,1);
  s.selected=s.values.indexOf(0);const at=s.selected;assert.equal(sdk.reveal(s),'done');assert.equal(sdk.reveal(s),'pick','Der zweite Klick springt nicht weiter');assert.equal(s.direct,1);assert.equal(s.hints,2);
  sdk.undo(s);assert.equal(s.values[at],0);assert.deepEqual([s.hints,s.direct],[2,1]);sdk.undo(s,true);assert.deepEqual([s.hints,s.direct],[2,1]);
  s.selected=s.givens.findIndex(Boolean);assert.equal(sdk.reveal(s),'pick');s.pencil=true;s.selected=s.values.indexOf(0);sdk.input(s,1);assert.equal(s.hints,2);
  s.paused=true;assert.equal(sdk.hint(s),false);assert.equal(sdk.reveal(s),false);assert.equal(sdk.explain(s),false);
  assert.equal(level('medium').hints,0,'Ein Neustart ist ein neuer Versuch');
});
test('the error display cannot be used to try out digits in a rated game',()=>{
  const s=level('hard');s.selected=s.values.indexOf(0);const possible=solver.digits(sdk.candidates(s.values,s.selected)).filter((d)=>d!==s.solution[s.selected]);assert.ok(possible.length);
  sdk.input(s,possible[0]);assert.deepEqual(sdk.marked(s),[],'regelkonform, aber falsch: keine Auskunft');
  s.training=true;assert.deepEqual(sdk.marked(s),[s.selected]);
  s.training=false;assert.equal(sdk.hint(s),'new');assert.equal(s.tip.tech,'mistake');sdk.input(s,0);assert.notEqual(sdk.hint(s),'again');
});
test('older Sudoku saves keep running: used help counts as revealed cells and the old level is labelled as such',()=>{
  const s=level('easy');sdk.reveal(s);const old=JSON.parse(JSON.stringify(s));for(const k of ['direct','training','tip','excluded','started','rated','level'])delete old[k];
  const r=sdk.restore(old);assert.ok(r);assert.deepEqual([r.hints,r.direct,r.rated,r.level],[1,1,false,'']);assert.deepEqual(r.values,s.values);
  old.hints=40;const many=sdk.restore(old);assert.equal(many.hints,40);many.paused=false;assert.equal(sdk.hint(many),'empty');
  for(const bad of [{...s,direct:5},{...s,hints:-1},{...s,hints:1.5}])assert.equal(sdk.restore(bad),null);
  assert.equal(sdk.restore({...s,tip:{stage:1,tech:'<img>',unit:0,cells:[]}}).tip,null);assert.equal(sdk.restore({...s,tip:{stage:2,tech:'locked',unit:0,cells:[1],mask:1,elim:[[99,1]]}}).tip,null);
  const forged=Array(81).fill(0);forged[0]=1<<(s.solution[0]-1);assert.deepEqual(sdk.restore({...s,excluded:forged}).excluded,Array(81).fill(0));
});
test('Nonogram hints come from one visible line, solve every picture and respect the budget',()=>{
  for(const l of nono.LEVELS){
    const s=nono.create({difficulty:l.difficulty,level:l.id,training:true});
    for(let n=0;s.status==='playing';n++){assert.ok(n<400,l.id);assert.equal(nono.hint(s),'new',l.id);for(const i of s.tip.fill)assert.equal(l.solution[i],1);for(const i of s.tip.empty)assert.equal(l.solution[i],0);nono.explain(s);for(const i of s.tip.fill)nono.mark(s,i);}
    const r=nono.create({difficulty:l.difficulty,level:l.id}),limit=nono.HELP[l.difficulty];
    for(let n=0;n<300;n++){nono.hint(r);nono.explain(r);r.selected=r.cells.findIndex((v,i)=>(v===1)!==!!l.solution[i]);nono.reveal(r);}
    assert.equal(r.status,'playing',l.id);assert.ok(r.hints<=limit.hints&&r.direct<=limit.direct);
  }
  assert.deepEqual(nono.deduce([3],[0,0,0,0,0]),{tech:'overlap',fill:[2],empty:[]});assert.deepEqual(nono.deduce([1],[0,1,0]),{tech:'done',fill:[],empty:[0,2]});assert.equal(nono.deduce([3],[0,-1,0]),null);
});
test('Nonogram: one drag is one undo step, wrong marks are found, old saves and used help survive',()=>{
  let s=nono.create({difficulty:'easy',level:'gem'});nono.begin(s,10,1);nono.stroke(s,11,1);nono.stroke(s,12,1);nono.end(s);assert.equal(s.undo.length,1);nono.undo(s);assert.ok(s.cells.every((v)=>!v));
  nono.mark(s,0,1);assert.equal(nono.hint(s),'new');assert.equal(s.tip.tech,'mistake');s=reload(s,nono);assert.equal(nono.hint(s),'again');nono.undo(s);assert.equal(s.hints,1);
  const old=JSON.parse(JSON.stringify(s));for(const k of ['direct','training','tip','known'])delete old[k];const r=nono.restore(old);assert.deepEqual([r.hints,r.direct],[1,1]);
  assert.deepEqual(nono.restore({...s,known:[2]}).known,[],'Ein gefülltes Feld darf nicht als leer gelten');
});
test('medals: gold without help, silver with hints, bronze with revealed cells',()=>{
  const won={status:'won',training:false,hints:0,direct:0};assert.equal(medal(won),3);assert.equal(medal({...won,hints:2}),2);assert.equal(medal({...won,hints:1,direct:1}),1);assert.equal(medal({...won,status:'playing'}),0);
});
test('progress: keeps the best result, separates it from saves, and survives damaged, newer and blocked storage',()=>{
  const store=memory(),at=key('sudoku')+':progress';
  progress.recordResult(store,'sudoku','sdk-easy-01',{medal:3,best:{timeMs:90000}});progress.recordResult(store,'sudoku','sdk-easy-01',{medal:1,best:{}});
  let p=progress.recordResult(store,'sudoku','sdk-easy-01',{medal:2,best:{timeMs:60000.4}});{const {on,...rest}=p.levels['sdk-easy-01'];assert.deepEqual(rest,{medal:3,runs:3,best:{timeMs:60000}});assert.ok(on>20200101);};assert.equal(store.m.has(key('sudoku')),false);
  // Ein zweiter Tab hat inzwischen etwas anderes gelöst
  progress.recordResult(store,'sudoku','sdk-easy-02',{medal:2});p=progress.recordResult(store,'sudoku','d2026-12-27',{medal:3});assert.ok(p.levels['sdk-easy-02']);assert.ok(p.days['d2026-12-27']);
  progress.recordResult(store,'sudoku','__proto__',{medal:3});assert.equal({}.medal,undefined);
  store.m.set(at,'{kaputt');assert.equal(progress.readProgress(store,'sudoku').status,'corrupt');progress.recordResult(store,'sudoku','sdk-easy-03',{medal:1});assert.equal(store.m.get(at+':corrupt'),'{kaputt');assert.deepEqual(Object.keys(progress.readProgress(store,'sudoku').levels),['sdk-easy-03']);
  const newer=JSON.stringify({version:2,levels:{}});store.m.set(at,newer);assert.equal(progress.recordResult(store,'sudoku','sdk-easy-04',{medal:1}).status,'version');assert.equal(store.m.get(at),newer);
  const denied={getItem(){throw Error();},setItem(){throw Error();}};assert.equal(progress.recordResult(denied,'sudoku','sdk-easy-01',{medal:3}).status,'unavailable');
  for(const bad of [{medal:9,runs:1},{medal:1,runs:0},'x',null]){store.m.set(at,JSON.stringify({version:1,levels:{a:bad}}));assert.deepEqual(progress.readProgress(store,'sudoku').levels,{});}
});
test('progress has room for hundreds of levels and only the newest daily results stay',()=>{
  const store=memory();let p;const full={version:1,levels:Object.fromEntries(Array.from({length:400},(_,i)=>[`level-mit-langem-namen-${i}`,{medal:3,runs:999,best:{timeMs:123456789,moves:12345,pushes:12345}}])),days:{}};
  store.m.set(key('sokoban')+':progress',JSON.stringify(full));p=progress.recordResult(store,'sokoban','noch-eins',{medal:1});assert.equal(p.status,'ok');assert.equal(Object.keys(progress.readProgress(store,'sokoban').levels).length,401);
  for(let i=0;i<150;i++)p=progress.recordResult(store,'sudoku',progress.dayKey(new Date(2026,0,1+i)),{medal:1});assert.equal(Object.keys(p.days).length,120);assert.ok(p.days['d2026-05-30']);assert.equal(p.days['d2026-01-01'],undefined);
});
test('earlier Nonogram best times become campaign progress',()=>{
  const store=memory(),legacy=()=>({gem:{medal:3,runs:1,best:{timeMs:4200}}});assert.equal(progress.readProgress(store,'nonogramm',legacy).levels.gem.best.timeMs,4200);
  progress.recordResult(store,'nonogramm','heart',{medal:2},legacy);assert.deepEqual(Object.keys(progress.readProgress(store,'nonogramm',legacy).levels),['gem','heart']);
});
test('daily and weekly keys follow the local calendar and always give the same puzzle',()=>{
  assert.equal(progress.dayKey(new Date(2027,0,3,23,59)),'d2027-01-03');assert.equal(progress.weekKey(new Date(2027,0,3)),'w2026-53');assert.equal(progress.weekKey(new Date(2027,0,4)),'w2027-01');assert.equal(progress.weekKey(new Date(2025,11,29)),'w2026-01');
  const seeds=Array.from({length:400},(_,i)=>progress.seedOf('sudoku:'+progress.dayKey(new Date(2026,0,1+i))));assert.equal(new Set(seeds).size,400);assert.deepEqual(sdk.generate(seeds[0],'medium'),sdk.generate(seeds[0],'medium'));assert.notDeepEqual(sdk.generate(seeds[0],'medium').givens,sdk.generate(seeds[1],'medium').givens);
});
test('the level selection draws only the open chapter and recommends the next open level',()=>{
  const chapters=['a','b'].map((id)=>({id,name:id,text:'',levels:Array.from({length:20},(_,i)=>({id:`${id}-${i+1}`,number:i+1}))})),done={'a-1':{medal:3,runs:1},'a-2':{medal:1,runs:1}},html=(view)=>campaignHTML({chapters,done,view,tx:(de)=>de,formatTime:String});
  // Ein Nonogramm-Motiv steht im Feld name und darf vor dem Lösen nirgends in der Auswahl stehen
  assert.doesNotMatch(campaignHTML({chapters:[{...chapters[0],levels:[{id:'x',number:1,name:['Raute','Diamond']}]}],done:{},view:{},tx:(de)=>de,formatTime:String}),/Raute/);
  const count=(h)=>h.match(/data-level=/g)?.length||0;assert.equal(count(html({})),20);assert.match(html({}),/class="cp-level next" data-level="a-3"/);assert.equal(count(html({filter:'open'})),18);assert.equal(count(html({filter:'gold'})),1);assert.ok(!html({chapter:'b'}).includes('data-level="a-'));
  assert.equal(progress.nextOpen(chapters[0].levels,done,'a-20').id,'a-3');assert.equal(progress.nextOpen([{id:'x'}],{x:{}}),null);
});
