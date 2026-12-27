// Mahjong-Solitär: 30 Aufbauten, Lösbarkeit, Mischen, Hinweise und Spielstände (SINGLEPLAYER-EXPANSION-01, S4)
import test from 'node:test';import assert from 'node:assert/strict';
import * as mj from '../public/singleplayer/mahjong-logic.js';
import {MOTIFS,motifSvg,layoutPlan} from '../public/singleplayer/mahjong-art.js';
import {seededInteger} from './helpers/seeded-random.js';
const clone=(x)=>JSON.parse(JSON.stringify(x)),opt=(l,seed=1,extra)=>({difficulty:l.difficulty,level:l.id,seed,...extra});
const finish=(run)=>{for(;;){const r=run.next();if(r.done)return r.value;}},take=(s,[a,b])=>{s.picked=null;return mj.press(s,a)&&mj.press(s,b);};
// Unabhängig von neighbours(): frei heißt nichts darüber und links oder rechts kein Stein
const openSimple=(pos,tiles,i)=>{const [z,x,y]=pos[i],on=(dz,dx)=>pos.some(([a,b,c],j)=>tiles[j]!==null&&a===z+dz&&Math.abs(c-y)<2&&(dz?Math.abs(b-x)<2:b===x+dx));return !on(1)&&(!on(0,-2)||!on(0,2));};
// Zufällig spielen, bis nichts mehr geht
function stuckGame(l,want=1){for(let seed=1;seed<200;seed++){const s=mj.create(opt(l,seed)),pick=seededInteger(seed);for(let p;(p=mj.pairs(s)).length;)take(s,p[pick(p.length)]);if(s.status==='playing'&&!--want)return s;}throw Error('keine Sackgasse');}

test('dreißig Aufbauten auf drei Tischen: eigene Formen, gerade Steinzahl, nichts überlappt oder schwebt, drei alte IDs vorn',()=>{
  assert.equal(mj.LEVELS.length,30);assert.equal(new Set(mj.LEVELS.map((l)=>l.id)).size,30);assert.equal(new Set(mj.LEVELS.map((l)=>JSON.stringify(l.tiles))).size,30);
  for(const [table,difficulty]of Object.entries(mj.TABLES)){const list=mj.LEVELS.filter((l)=>l.table===table);assert.deepEqual(list.map((l)=>l.number),Array.from({length:10},(_,i)=>i+1));assert.ok(list.every((l)=>l.difficulty===difficulty));}
  assert.deepEqual(Object.keys(mj.TABLES).map((t)=>mj.LEVELS.find((l)=>l.table===t).id),['pyramide','bruecke','turm']);
  for(const l of mj.LEVELS){
    assert.equal(l.tiles.length%2,0,l.id);assert.equal(Math.max(...l.tiles.map((t)=>t[0]))+1,l.height,l.id);
    l.tiles.forEach(([z,x,y],i)=>{assert.ok(!l.tiles.some(([a,b,c],j)=>j>i&&a===z&&Math.abs(b-x)<2&&Math.abs(c-y)<2),`${l.id} überlappt bei ${z},${x},${y}`);
      if(z)for(const [dx,dy]of [[0,0],[1,0],[0,1],[1,1]])assert.ok(l.tiles.some(([a,b,c])=>a===z-1&&b<=x+dx&&x+dx<b+2&&c<=y+dy&&y+dy<c+2),`${l.id} schwebt bei ${z},${x},${y}`);});
  }
  const heights=new Set(mj.LEVELS.map((l)=>l.height)),sizes=mj.LEVELS.map((l)=>l.tiles.length);assert.ok(heights.size>=3);assert.ok(Math.min(...sizes)<=30&&Math.max(...sizes)>=130);
});
test('jede Ausgangsanordnung ist lösbar: Die Erzeugungsreihenfolge räumt den Tisch, geprüft mit einer unabhängigen Regel',()=>{
  for(const l of mj.LEVELS)for(let seed=1;seed<=20;seed++){
    const s=mj.create(opt(l,seed*7919)),tiles=[...s.tiles],counts=new Map();for(const k of tiles)counts.set(k,(counts.get(k)||0)+1);assert.ok([...counts.values()].every((n)=>n%2===0));
    for(const [a,b]of mj.solution(opt(l,seed*7919))){assert.equal(tiles[a],tiles[b]);assert.ok(openSimple(l.tiles,tiles,a)&&openSimple(l.tiles,tiles,b),l.id);tiles[a]=tiles[b]=null;assert.ok(take(s,[a,b]));}
    assert.ok(tiles.every((k)=>k===null));assert.equal(s.status,'won',l.id);
  }
});
test('frei heißt: nichts darauf und links oder rechts offen',()=>{
  const pos=[[0,0,0],[0,2,0],[0,4,0],[1,2,0],[0,0,2]],all=[0,1,2,3,4],free=(alive,i)=>mj.freeIn(pos,alive,i);
  assert.deepEqual(all.map((i)=>free(all,i)),[true,false,true,true,true]);assert.equal(free([0,1,2,4],1),false,'links und rechts belegt');assert.equal(free([0,1,4],1),true);
});
test('Paare nehmen, abwählen, umwählen und zurücknehmen; blockierte Steine reagieren nicht',()=>{
  const s=mj.create({difficulty:'easy',seed:4}),blocked=s.tiles.findIndex((_,i)=>!mj.free(s,i));assert.equal(mj.press(s,blocked),false);assert.equal(s.picked,null);
  const [a,b]=mj.pairs(s)[0],other=mj.freeTiles(s).find((i)=>s.tiles[i]!==s.tiles[a]);mj.press(s,a);mj.press(s,a);assert.equal(s.picked,null);mj.press(s,a);mj.press(s,other);assert.equal(s.picked,other);assert.equal(s.removed,0);
  const before=[...s.tiles];mj.press(s,a);mj.press(s,b);assert.equal(s.removed,1);assert.ok(mj.free(s,s.selected),'der Rahmen steht auf einem freien Stein');assert.equal(mj.undo(s),true);assert.deepEqual(s.tiles,before);assert.equal(mj.undo(s),false);
});
test('Sackgasse: nichts passiert von selbst; Mischen ist begrenzt, leert den Verlauf und führt nachweislich weiter',()=>{
  const l=mj.LEVELS.find((x)=>x.id==='mj-treppe');let mixed=0;
  for(let n=1;n<=6;n++){const s=stuckGame(l,n),left=mj.aliveOf(s).length;assert.equal(s.notice,'stuck');assert.equal(s.shuffles,0);const kinds=[...s.tiles].filter((k)=>k!==null).sort();assert.equal(mj.mix(s),true);
    if(s.notice==='fixed'){assert.equal(s.shuffles,0,'eine unlösbare Form kostet nichts');assert.ok(s.history.length);continue;}
    mixed++;assert.deepEqual([s.shuffles,s.history.length,mj.aliveOf(s).length],[1,0,left]);assert.deepEqual([...s.tiles].filter((k)=>k!==null).sort(),kinds,'dieselben Steine');
    const path=finish(mj.search(mj.layout(s),s.tiles,2000));assert.ok(path,'nach dem Mischen gibt es einen Weg');for(const p of path)assert.ok(take(s,p));assert.equal(s.status,'won');assert.equal(mj.medal(s),2,'mit Mischen höchstens Silber');}
  assert.ok(mixed>=2);
  const h=mj.create({difficulty:'hard',seed:2});assert.equal(mj.mix(h),true);assert.equal(mj.mix(h),false,'auf dem Lacktisch nur einmal');const t=mj.create({difficulty:'hard',seed:2,training:true});for(let i=0;i<5;i++)assert.equal(mj.mix(t),true);
});
test('wer den Hinweisen folgt, räumt jeden Aufbau ab',()=>{
  for(const l of mj.LEVELS){const s=mj.create(opt(l,31,{training:true}));while(s.status==='playing'){const plan=finish(mj.think(s));assert.equal(plan?.tech,'pair',l.id);assert.equal(mj.hint(s,plan),'new');assert.ok(mj.free(s,s.tip.a)&&mj.free(s,s.tip.b));take(s,[plan.a,plan.b]);}assert.equal(s.status,'won');}
});
test('in der Sackgasse nennt der Hinweis einen Weg zurück, und von dort geht es wirklich weiter',()=>{
  const s=stuckGame(mj.LEVELS.find((x)=>x.id==='mj-insel')),plan=finish(mj.think(s)),n=s.history.length;assert.equal(plan.tech,'back');assert.ok(plan.count>=1&&plan.count<=n);
  assert.equal(mj.hint(s,plan),'new');assert.equal(mj.explain(s),true);assert.equal(mj.reveal(s,plan),'done');assert.equal(s.history.length,n-plan.count);assert.ok(finish(mj.search(mj.layout(s),s.tiles)));
});
test('Hilfebudget und Medaillen: Wiederholen kostet nichts, ausgeführter Zug heißt Bronze',()=>{
  const s=mj.create({difficulty:'hard',seed:9}),plan=finish(mj.think(s)),medal=()=>mj.medal({...s,status:'won'});assert.equal(medal(),3);assert.equal(mj.medal(s),0,'erst nach dem Sieg');assert.equal(mj.hint(s,plan),'new');assert.equal(mj.hint(s,plan),'again');assert.equal(s.hints,1);assert.equal(medal(),2);
  assert.equal(mj.reveal(s,plan),'done');assert.equal(s.removed,1);assert.equal(medal(),1);assert.equal(mj.reveal(s,finish(mj.think(s))),'empty');
});
test('Spielstände: jeder Zwischenstand lädt, beschädigte nicht',()=>{
  const l=mj.LEVELS.find((x)=>x.id==='mj-pagode'),s=mj.create(opt(l,5));for(const p of mj.solution(opt(l,5)).slice(0,-1)){take(s,p);const r=mj.restore(clone(s));assert.ok(r);assert.deepEqual(r.tiles,s.tiles);}
  const bad=(fn)=>{const c=clone(mj.create({difficulty:'normal',seed:3}));fn(c);assert.equal(mj.restore(c),null,String(fn));};
  bad((c)=>{c.tiles[0]=null;});bad((c)=>{c.tiles[0]=99;});bad((c)=>{c.history=[[0,1,2]];});bad((c)=>{c.status='won';});bad((c)=>{c.level='turm';});bad((c)=>{c.level='gibtsnicht';});bad((c)=>{c.table='gold';});bad((c)=>{c.picked=999;});const odd=clone(s);odd.tip={tech:'pair',a:-1,b:2,gain:0,stage:1};assert.equal(mj.restore(odd).tip,null,'ein unsinniger Hinweis verfällt');
});
test('Spielstände aus der Zeit vor den 30 Aufbauten werden übernommen',()=>{
  for(const [difficulty,id]of [['easy','pyramide'],['normal','bruecke'],['hard','turm']]){
    const now=mj.create({difficulty,seed:12}),order=mj.solution({difficulty,seed:12});for(const p of order.slice(0,3))take(now,p);
    const old={...clone(now),selected:order[3][0],hints:2,history:now.history.map((h)=>[...h,h[2]])};for(const k of ['level','table','picked','direct','training','tip'])delete old[k];
    const s=mj.restore(old);assert.ok(s,difficulty);s.paused=false;assert.deepEqual([s.level,s.picked,s.removed,s.hints,s.history.length],[id,order[3][0],3,2,3]);assert.equal(mj.undo(s),true);
    assert.equal(mj.restore({...clone(old),shuffles:2}).history.length,0,'nach dem alten Mischen passt der Verlauf nicht mehr');
  }
  const dead=stuckGame(mj.LEVELS.find((x)=>x.id==='bruecke')),old={...clone(dead),status:'lost',selected:null};for(const k of ['level','table','picked','direct','training','tip'])delete old[k];
  const s=mj.restore(old);assert.equal(s.status,'playing');assert.equal(s.notice,'stuck');
});
test('achtzehn eigene Motive und Vorschaubilder ohne fremde Inhalte; die Vorschau verrät keine Steine',()=>{
  assert.equal(MOTIFS.length,mj.KINDS);assert.equal(new Set(MOTIFS.map((m)=>m.art)).size,18);assert.equal(new Set(MOTIFS.map((m)=>m.name[1])).size,18);
  for(const svg of [...MOTIFS.map((_,k)=>motifSvg(k)),...mj.LEVELS.map(layoutPlan)]){assert.match(svg,/^<svg /);assert.ok(!/<script|<image|href=|on\w+=|<foreignObject|NaN/i.test(svg));}
  assert.equal(layoutPlan(mj.LEVELS[4]),layoutPlan({...mj.LEVELS[4],name:['x','x']}));
});
