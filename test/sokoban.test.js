// Sokoban: 100 Lager, Löser, Hinweise und Spielstände (SINGLEPLAYER-EXPANSION-01, S3)
import test from 'node:test';import assert from 'node:assert/strict';
import * as soko from '../public/singleplayer/sokoban-logic.js';
import {solve,stuck,lost,walk} from '../public/singleplayer/sokoban-solver.js';
const make=(l,extra)=>soko.create({difficulty:l.difficulty,level:l.id,...extra}),name=(l,d)=>({[-1]:'left',1:'right',[-l.width]:'up',[l.width]:'down'})[d];
function replay(l,s,pushes){for(const {at,d}of pushes){if(s.player!==at-d)assert.ok(soko.go(s,at-d),l.id+' Weg');assert.ok(soko.move(s,name(l,d)),l.id+' Schub');}}
// Unabhängiger Gegenbeweis ohne Schätzung und ohne Verlustregeln: Breitensuche über Schübe
function fewest(l,budget){
  const dirs=Object.keys(soko.DIRECTIONS),seen=new Set();let level=[{player:l.player,crates:[...l.crates].sort((a,b)=>a-b)}];
  for(let n=0;level.length;n++){const next=[];for(const s of level){
    if(s.crates.every((i)=>l.goals.includes(i)))return n;
    const reach=new Set([s.player]);for(const i of reach)for(const d of dirs){const to=soko.destination(l,i,d);if(!l.walls.includes(to)&&!s.crates.includes(to))reach.add(to);}
    const key=Math.min(...reach)+':'+s.crates;if(seen.has(key))continue;seen.add(key);if(seen.size>budget)return null;
    for(const i of reach)for(const d of dirs){const r=soko.legal(l,i,s.crates,d);if(r?.push)next.push(r);}
  }level=next;}
  return -1;
}
test('hundert Lager: fünf Welten zu 20, eigene Pläne, die sechs ältesten IDs an ihrem Platz',()=>{
  assert.equal(soko.LEVELS.length,100);assert.equal(new Set(soko.LEVELS.map((l)=>l.id)).size,100);
  for(const [world,difficulty]of Object.entries(soko.WORLDS)){const list=soko.LEVELS.filter((l)=>l.world===world);assert.deepEqual(list.map((l)=>l.number),Array.from({length:20},(_,i)=>i+1));assert.ok(list.every((l)=>l.difficulty===difficulty));}
  assert.deepEqual(['first','corner','courtyard','wings','pillars','workshop'].map((id)=>soko.LEVELS.find((l)=>l.id===id).difficulty),['easy','easy','normal','normal','hard','hard'],'alte Spielstände merken sich diese Stufe');
  // Kein Lager ist nur gedreht oder gespiegelt ein anderes
  const seen=new Map();for(const l of soko.LEVELS){
    const rows=Array.from({length:l.height},(_,y)=>Array.from({length:l.width},(_,x)=>{const i=y*l.width+x;return l.walls.includes(i)?'#':(l.goals.includes(i)?'.':'')+(l.crates.includes(i)?'$':'')||' ';})),forms=[];let r=rows;
    for(let k=0;k<4;k++){forms.push(r.map((x)=>x.join()).join('/'),r.map((x)=>[...x].reverse().join()).join('/'));r=r[0].map((_,x)=>r.map((row)=>row[x]).reverse());}
    const key=forms.sort()[0];assert.equal(seen.get(key),undefined,l.id+' = '+seen.get(key));seen.set(key,l.id);
  }
  assert.ok(soko.LEVELS.every((l)=>l.width<=12&&l.height<=12),'passt auf ein Handy');
});
test('jedes Lager ist lösbar, und die genannte kleinste Schubzahl stimmt',()=>{
  for(const l of soko.LEVELS){const r=solve(l);assert.equal(r.solution?.length,l.par,l.id);const s=make(l);replay(l,s,r.solution);assert.equal(s.status,'won',l.id);assert.equal(s.pushes,l.par,l.id);assert.ok(soko.restore(s),l.id);}
});
test('eine unabhängige Breitensuche kommt auf dieselbe Schubzahl',()=>{
  let checked=0;for(const l of soko.LEVELS){const n=fewest(l,1500);if(n===null)continue;checked++;assert.equal(n,l.par,l.id);}
  assert.ok(checked>=35,`nur ${checked} nachgerechnet`);
});
test('„festgefahren“ und „verloren“ sind nie voreilig: Aus solchen Stellungen führt keine Lösung heraus',()=>{
  let found=0,seed=7;const random=(n)=>(seed=Math.imul(seed,1103515245)+12345>>>0)%n;
  for(const l of soko.LEVELS.filter((x)=>x.crates.length<=3).slice(0,30)){const s=make(l);
    for(let k=0;k<160&&s.status==='playing';k++){const before=s.pushes;soko.move(s,Object.keys(soko.DIRECTIONS)[random(4)]);if(s.pushes===before)continue;
      const at=s.crates.find((i)=>!s.undo.at(-1).crates.includes(i));if(!stuck(l,s.crates,at)&&!lost(l,at))continue;found++;assert.equal(fewest({...l,player:s.player,crates:s.crates},4000)??-1,-1,l.id);soko.undo(s);}
  }
  assert.ok(found>40,`nur ${found} Stellungen`);
});
test('wer den Hinweisen folgt, löst jedes Lager der ersten Welt und je zwei der übrigen',()=>{
  for(const l of soko.LEVELS.filter((x)=>x.world==='harbor'||[10,20].includes(x.number))){const s=make(l,{training:true});
    for(let k=0;k<120&&s.status==='playing';k++){assert.equal(soko.hint(s),'new',l.id);assert.equal(s.tip.tech,'push');const {at,dir,count}=s.tip,d=soko.destination(l,at,dir)-at;if(s.player!==at-d)assert.ok(soko.go(s,at-d));for(let i=0;i<count;i++)assert.ok(soko.move(s,dir));assert.equal(s.tip,null,'der Hinweis endet mit dem Schub');}
    assert.equal(s.status,'won',l.id);assert.equal(s.pushes,l.par,l.id);}
});
test('verfahren: Der Hinweis nennt genau, wie viele Schübe zurück das Lager noch lösbar war',()=>{
  const l=soko.LEVELS.find((x)=>x.id==='courtyard'),s=make(l);soko.hint(s);
  // Erst eine Kiste nach links an die Wand schieben, dort gibt es kein Ziel. Danach noch eine zweite bewegen.
  soko.go(s,l.crates[2]+1);while(soko.move(s,'left'));soko.go(s,l.crates[1]+l.width);assert.ok(soko.move(s,'up'));const pushes=s.pushes;assert.equal(pushes,3);assert.equal(solve(l,s).solution,null);
  assert.equal(soko.hint(s),'new');assert.equal(s.tip.tech,'back');const {count}=s.tip;assert.ok(count>=1&&count<=pushes);
  const copy=structuredClone(s);for(let i=0;i<count-1;i++)soko.undoPush(copy);assert.equal(solve(l,copy).solution,null,'einen Schub weniger zurück reicht nicht');soko.undoPush(copy);assert.ok(solve(l,copy).solution);
  assert.equal(soko.reveal(s),'done');assert.ok(solve(l,s).solution);assert.equal(s.direct,1);
});
test('Hilfebudget: Wiederholen kostet nichts, Rückgängig und „Von vorn“ geben nichts zurück, Training ist frei',()=>{
  const l=soko.LEVELS.find((x)=>x.id==='sok-ice-05'),s=make(l);assert.equal(soko.hint(s),'new');assert.equal(soko.hint(s),'again');assert.equal(s.hints,1);assert.equal(soko.explain(s),true);assert.equal(soko.explain(s),false);
  assert.equal(soko.reveal(s),'done');assert.equal(soko.reveal(s),'empty','auf „Schwer“ nur einmal');assert.deepEqual([s.hints,s.direct],[2,1]);
  while(s.undo.length)soko.undo(s);assert.equal(s.pushes,0);assert.equal(s.hints,2);soko.move(s,'up')||soko.move(s,'left')||soko.move(s,'right')||soko.move(s,'down');assert.equal(soko.reset(s),true);assert.deepEqual([s.moves,s.pushes,s.undo.length,s.hints,s.direct],[0,0,0,2,1]);
  assert.equal(soko.hint(s),'new');assert.equal(soko.hint(s),'again');soko.move(s,'up');const back=soko.restore(structuredClone(s));assert.equal(back.hints,3);
  s.hints=4;s.tip=null;assert.equal(soko.hint(s),'empty');const t=make(l,{training:true});for(let i=0;i<9;i++)assert.equal(soko.reveal(t),'done');assert.equal(soko.limits(t),null);
});
test('Laufen, Schub zurück und Pause',()=>{
  const l=soko.LEVELS.find((x)=>x.id==='courtyard'),s=make(l),free=l.width+1;assert.deepEqual(walk(l,l.player,l.crates,l.walls[0]),null);assert.ok(soko.go(s,free));assert.equal(s.player,free);assert.equal(s.pushes,0);assert.ok(s.moves>1);assert.equal(soko.go(s,l.crates[1]),false,'eine entfernte Kiste ist kein Ziel');
  const moves=s.moves;soko.go(s,l.crates[2]-1);assert.ok(soko.go(s,l.crates[2]),'die Kiste daneben wird geschoben');assert.equal(s.pushes,1);soko.move(s,'left');soko.undoPush(s);assert.equal(s.pushes,0);assert.ok(s.moves>moves);
  s.paused=true;for(const f of [()=>soko.go(s,free),()=>soko.move(s,'left'),()=>soko.undo(s),()=>soko.reset(s),()=>soko.hint(s),()=>soko.reveal(s)])assert.equal(f(),false);
});
test('Spielstände: Stände vor der Kampagne laufen weiter, gefälschte Hilfe wird abgewiesen',()=>{
  const l=soko.LEVELS.find((x)=>x.id==='pillars'),s=make(l);soko.move(s,'up')||soko.move(s,'left');const {hints,direct,training,tip,...old}=s,r=soko.restore(old);assert.ok(r);assert.deepEqual([r.hints,r.direct,r.training,r.tip,r.paused],[0,0,false,null,true]);assert.deepEqual([hints,direct,training,tip],[0,0,false,null]);
  for(const bad of [{hints:-1},{hints:1,direct:2},{level:'sok-moon-01'},{crates:[...s.crates.slice(1),0]},{moves:s.moves+1}])assert.equal(soko.restore({...s,...bad}),null);
  for(const tip of [{tech:'push',at:9999,dir:'up',count:1,stage:1},{tech:'push',at:12,dir:'away',count:1,stage:1},{tech:'back',count:0,stage:1},{tech:'magic',stage:1}])assert.equal(soko.restore({...s,hints:1,tip}).tip,null);
  // Der längste erlaubte Verlauf passt in den Speicher
  const long=make(l);while(long.undo.length<400||long.moves<405)if(!soko.move(long,long.moves%2?'down':'up'))soko.move(long,'left')||soko.move(long,'right');assert.equal(long.undo.length,400);assert.ok(soko.restore(long));assert.ok(JSON.stringify(long).length<60000);
});
