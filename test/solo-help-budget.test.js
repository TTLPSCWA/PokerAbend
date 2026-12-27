// Kein gewertetes Kampagnenlevel geht allein mit der Hilfe auf (SINGLEPLAYER-FINAL-01). Geprüft wird jedes Level der Spiele mit Hilfe, bei Solitaire eine Stichprobe.
import test from 'node:test';import assert from 'node:assert/strict';
import * as sdk from '../public/singleplayer/sudoku-logic.js';import {LEVELS as SUDOKUS} from '../public/singleplayer/sudoku-levels.js';
import * as nono from '../public/singleplayer/nonogramm-logic.js';import * as soko from '../public/singleplayer/sokoban-logic.js';
import * as mj from '../public/singleplayer/mahjong-logic.js';import * as ms from '../public/singleplayer/minesweeper-logic.js';
import * as m3 from '../public/singleplayer/match3-logic.js';import * as sol from '../public/singleplayer/solitaire-logic.js';import * as bp from '../public/singleplayer/blockpuzzle-logic.js';
const run=(it)=>{let r;do r=it.next();while(!r.done);return r.value;},clone=(s)=>JSON.parse(JSON.stringify(s));
const make=(e)=>(l,more)=>e.create({level:l.id,difficulty:l.difficulty,seed:5,...more});
const sudoku=(l,more)=>{const givens=[...l.givens].map(Number);return sdk.create({puzzle:{givens,solution:sdk.solve(givens).solution,difficulty:l.difficulty},level:l.id,...more});};
const back={up:'down',down:'up',left:'right',right:'left'},open=(s,i)=>{nono.begin(s,i,1);nono.end(s);};
// follow: genau das tun, was die Erklärung sagt. aim: das Feld wählen, das am meisten bringt
const GAMES={
  sudoku:{e:sdk,levels:SUDOKUS,make:sudoku,aim:(s)=>s.selected=s.values.findIndex((v,i)=>v!==s.solution[i]),follow:(s,t)=>{if(t.place){s.selected=t.place[0];sdk.input(s,t.place[1]);}}},
  nonogramm:{e:nono,levels:nono.LEVELS,aim:(s)=>s.selected=s.cells.findIndex((v,i)=>v!==1&&nono.level(s).solution[i]),follow:(s,t)=>t.fill.forEach((i)=>open(s,i))},
  sokoban:{e:soko,levels:soko.LEVELS,follow:(s,t)=>{if(t.tech!=='push')return;const at=soko.destination(soko.level(s),t.at,back[t.dir]);if(s.player!==at)soko.go(s,at);for(let i=0;i<t.count;i++)soko.move(s,t.dir);}},
  mahjong:{e:mj,levels:mj.LEVELS,follow:(s,t)=>{s.picked=null;mj.press(s,t.a);mj.press(s,t.b);}},
  minesweeper:{e:{...ms,reveal:ms.revealSafe},levels:ms.LEVELS,follow:(s,t)=>t.safe.forEach((i)=>s.opened[i]||ms.reveal(s,i))},
  match3:{e:m3,levels:m3.LEVELS,seeds:6,follow:(s,t)=>m3.swap(s,t.a,t.b)},
  // 52 Karten sind mit höchstens fünf Hilfen nicht abzulegen, darum genügt je Raum eine Stichprobe
  solitaire:{e:sol,levels:sol.LEVELS.filter((l)=>l.number%5===1),follow:(s,t)=>t.draw?sol.draw(s):sol.move(s,t.from,t.to)},
  blockpuzzle:{e:bp,levels:bp.LEVELS,seeds:3,follow:(s,t)=>bp.place(s,t.piece,t.row,t.col)}
};
for(const [name,g]of Object.entries(GAMES))test(`${name}: neither the buttons nor following every explanation wins a rated level, and spent help never comes back`,()=>{
  const {e}=g,create=g.make||make(e);
  for(const l of g.levels)for(let seed=1;seed<=(g.seeds||1);seed++)for(const mode of ['reveal','follow']){
    let s=create(l,{seed:seed*7919});const limit=e.limits(s);let hints=0,direct=0;
    for(let n=0;n<30&&s.status==='playing'&&s.hints<limit.hints;n++){
      const spent=mode==='reveal'&&s.direct>=limit.direct;if(spent)break;const plan=e.think?run(e.think(s)):undefined;
      if(mode==='reveal'){g.aim?.(s);if(e.reveal(s,plan)!=='done')break;}
      else{const r=e.hint(s,plan);if(r==='last'||r==='none')break;e.explain(s);g.follow(s,s.tip);}
      if(n%3===0&&s.status==='playing'){s=e.restore(clone(s));assert.ok(s,l.id);s.paused=false;}
      assert.ok(s.hints>=hints&&s.direct>=direct&&s.hints<=limit.hints&&s.direct<=limit.direct,l.id);({hints,direct}=s);
    }
    assert.equal(s.status,'playing',`${l.id} geht allein mit der Hilfe auf (${mode})`);
    if(e.undo)while(e.undo(s));assert.deepEqual([s.hints,s.direct],[hints,direct],`${l.id}: Rückgängig gibt Hilfe zurück`);
  }
});
test('the answer of the reveal button does not tell whether a tried digit or mark is right',()=>{
  const s=sudoku(SUDOKUS.find((l)=>l.difficulty==='medium')),at=s.selected,right=s.solution[at],ask=()=>[sdk.reveal(s),s.hints,s.direct];
  for(const used of [0,99]){s.hints=used;const answers=new Set();for(let d=1;d<=9;d++){s.selected=at;sdk.input(s,d);answers.add(JSON.stringify(ask()));}assert.equal(answers.size,1,'Alle neun Ziffern bekommen dieselbe Antwort');}
  assert.ok(right);s.training=true;s.selected=at;sdk.input(s,right%9+1);assert.equal(sdk.reveal(s),'done','im Training wird auch ein falsches Feld aufgelöst');
  const l=nono.LEVELS.find((x)=>x.id==='parasol'),n=make(nono)(l);for(const used of [0,99]){n.hints=used;const answers=new Set();for(let i=0;i<n.cells.length-1;i++){nono.begin(n,i,1);n.selected=i;answers.add(nono.reveal(n));nono.begin(n,i,0);}assert.deepEqual([...answers],['pick']);}
});
test('Nonogram: an open mistake hint cannot be used to check other cells',()=>{
  const l=nono.LEVELS.find((x)=>x.id==='parasol'),s=make(nono)(l),last=l.solution.lastIndexOf(0);nono.begin(s,last,1);assert.equal(nono.hint(s),'new');assert.equal(s.tip.tech,'mistake');s.hints=99;
  for(let i=0;i<last;i++){nono.begin(s,i,1);assert.equal(nono.hint(s),'again',`Feld ${i}`);nono.begin(s,i,0);}
});
test('the winning step stays with the player: no charge, and training may still show it',()=>{
  const l=soko.LEVELS.find((x)=>x.id==='first'),s=make(soko)(l);assert.equal(soko.hint(s),'last');assert.equal(soko.reveal(s),'last');assert.deepEqual([s.hints,s.direct,s.tip,s.pushes],[0,0,null,0]);
  const t=make(soko)(l,{training:true});assert.equal(soko.hint(t),'new');assert.equal(soko.reveal(t),'done');assert.equal(t.status,'won');
});
