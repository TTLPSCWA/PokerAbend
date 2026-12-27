// Match-3: 150 Level, Spezialpflanzen, Hindernisse, Fairness, Hinweise und Spielstände (SINGLEPLAYER-EXPANSION-01, S4)
import test from 'node:test';import assert from 'node:assert/strict';
import * as m3 from '../public/singleplayer/match3-logic.js';
import {measure} from '../scripts/match3-balance.mjs';
import {PLANTS,plantSvg,bedPlan} from '../public/singleplayer/match3-art.js';
const clone=(x)=>JSON.parse(JSON.stringify(x)),make=(l,seed=1,extra)=>m3.create({difficulty:l.difficulty,level:l.id,seed,...extra}),find=(id)=>m3.LEVELS.find((l)=>l.id===id);
const {ROW,COLUMN,BURST,SUN,STONE,HOLE}=m3;
// Ein Brett ohne Reihen und ohne Zufall: jede Zeile um zwei versetzt
const flat=()=>Array.from({length:64},(_,i)=>(i%8+2*Math.floor(i/8))%5);
function board(changes,level='e1'){const s=make(find(level),3);s.grid=flat();for(const [i,v]of Object.entries(changes))s.grid[i]=v;assert.equal(m3.matches(s.grid).size,0,'Ausgangsbrett ohne fertige Reihe');return s;}

test('hundertfünfzig Level in sechs Gärten, eigene Bretter, neun alte IDs auf ihrer Stufe',()=>{
  assert.equal(m3.LEVELS.length,150);assert.equal(new Set(m3.LEVELS.map((l)=>l.id)).size,150);
  for(const [chapter,difficulty]of Object.entries(m3.CHAPTERS)){const list=m3.LEVELS.filter((l)=>l.chapter===chapter);assert.deepEqual(list.map((l)=>l.number),Array.from({length:25},(_,i)=>i+1));assert.ok(list.every((l)=>l.difficulty===difficulty));}
  for(const id of ['e1','e2','e3','n1','n2','n3','h1','h2','h3'])assert.equal(find(id).difficulty,{e:'easy',n:'normal',h:'hard'}[id[0]]);
  assert.equal(new Set(m3.LEVELS.map((l)=>JSON.stringify([l.cells,l.goals,l.moves,l.kinds]))).size,150,'kein Level doppelt');
  for(const l of m3.LEVELS){assert.ok(l.moves>l.gold&&l.gold>l.silver&&l.silver>=0,l.id);assert.ok(m3.goals(make(l)).length>0,l.id);assert.ok(l.cells.filter((c)=>c!=='#').length>=32,l.id);}
  const used=new Set(m3.LEVELS.flatMap((l)=>m3.goals(make(l)).map((g)=>g.type)));assert.deepEqual([...used].sort(),['collect','dry','made','score','stone','vine']);
});
test('jedes Startbrett: keine fertige Reihe, mindestens ein Zug, gleicher Startwert gleiches Brett',()=>{
  for(const l of m3.LEVELS)for(let seed=1;seed<=8;seed++){const s=make(l,seed);assert.equal(m3.matches(s.grid).size,0,l.id);assert.ok(m3.validSwaps(s).length>0,l.id);assert.ok(m3.restore(clone(s)),l.id);assert.deepEqual(s,make(l,seed));}
});
test('kein Level hängt am Glück: Überlegtes Spiel gewinnt meistens, und auch nebenbei geht es auf',()=>{
  // Kleine Stichprobe mit festen Startwerten. Die große liefert scripts/match3-balance.mjs.
  for(const l of m3.LEVELS){const r=measure(l,12);assert.ok(r.careful>=66,`${l.id}: überlegt ${r.careful} %`);}
  const all=m3.LEVELS.map((l)=>measure(l,4).casual);assert.ok(all.reduce((a,b)=>a+b)/150>=30,'nebenbei im Schnitt');
});
test('ein Tausch ohne Reihe kostet nichts, ein gültiger kostet einen Zug',()=>{
  const s=make(find('n1'),6),before=[...s.grid],moves=s.movesLeft,valid=m3.validSwaps(s),bad=[...Array(63).keys()].find((i)=>i%8<7&&!valid.some(([a,b])=>a===i&&b===i+1));
  assert.equal(m3.swap(s,bad,bad+1),true);assert.deepEqual([s.grid,s.movesLeft,s.notice],[before,moves,'invalid']);assert.equal(m3.swap(s,0,9),false,'nicht benachbart');assert.equal(m3.swap(s,7,8),false,'Zeilenumbruch');
  m3.swap(s,...valid[0]);assert.equal(s.movesLeft,moves-1);assert.ok(s.score>0);assert.equal(m3.matches(s.grid).size,0);
});
test('vier in einer Reihe, Ecke und fünf in einer Reihe ergeben die passende Spezialpflanze',()=>{
  // Zeile 3: 9 = Marker für „diese Pflanze wird getauscht“, Art 5 kommt sonst nicht vor
  const l='h1',row=board({24:5,25:5,27:5,18:5},l);m3.swap(row,18,26);assert.equal(m3.trace(row).steps[0].after.grid[26]>=0,true);assert.equal(row.made>=1,true);assert.ok(m3.trace(row).steps[0].born.includes(26));assert.equal(m3.sortOf(m3.trace(row).steps[0].after.grid[26]),ROW);
  const column=board({2:5,10:5,26:5,19:5},l);m3.swap(column,19,18);const after=m3.trace(column).steps[0].after.grid;assert.ok(after.some((v)=>m3.sortOf(v)===COLUMN&&m3.kindOf(v)===5));
  const corner=board({24:5,25:5,34:5,42:5,27:5},l);m3.swap(corner,27,26);assert.ok(m3.trace(corner).steps[0].after.grid.some((v)=>m3.sortOf(v)===BURST));
  const five=board({24:5,25:5,27:5,28:5,18:5},l);m3.swap(five,18,26);assert.ok(m3.trace(five).steps[0].after.grid.includes(SUN));
});
test('Spezialpflanzen und Kombinationen räumen genau, was sie versprechen',()=>{
  const first=(s,a,b)=>{m3.swap(s,a,b);return new Set(m3.trace(s).steps[0].cleared);},row=(y)=>Array.from({length:8},(_,x)=>y*8+x),col=(x)=>Array.from({length:8},(_,y)=>y*8+x),has=(set,list)=>list.every((i)=>set.has(i));
  let c=first(board({27:10,28:21}),27,28);assert.ok(has(c,[...row(3),...col(4)]));assert.equal(c.size,15,'Reihe und Spalte');
  c=first(board({27:30,28:31}),27,28);assert.equal(c.size,25,'zwei Kapseln: fünf mal fünf');
  c=first(board({27:30,28:11}),27,28);assert.equal(c.size,39,'Kapsel und Gießpflanze: drei Reihen und drei Spalten');
  const s=board({27:SUN}),kind=s.grid[28],n=s.grid.filter((v)=>v===kind).length;c=first(s,27,28);assert.equal(c.size,n+1,'Sonnenblume: alle dieser Art');
  assert.equal(first(board({27:SUN,28:SUN}),27,28).size,64,'zwei Sonnenblumen: alles');
});
test('Hindernisse: Steine brechen nur neben Reihen, Ranken halten fest, Erde wird beim Räumen gegossen',()=>{
  let stones=0,vines=0,dry=0;
  for(const l of m3.LEVELS.filter((x)=>['orchard','glass','moor','night'].includes(x.chapter)).filter((_,i)=>i%5===0)){const s=make(l,17);
    s.vine.forEach((v,i)=>{if(!v)return;assert.equal(m3.movable(s,i),false);assert.ok(!m3.validSwaps(s).some((p)=>p.includes(i)));});
    while(s.status==='playing'){const b=m3.best(s),was=clone(s);m3.swap(s,b.a,b.b);for(const k of ['stone','vine','dry'])s[k].forEach((v,i)=>assert.ok(v<=was[k][i],'Hindernisse wachsen nicht nach'));s.grid.forEach((v,i)=>{assert.equal(v===HOLE,l.cells[i]==='#');assert.equal(v===STONE,s.stone[i]>0);});
      stones+=was.stone.filter((v,i)=>v>s.stone[i]).length;vines+=was.vine.filter((v,i)=>v>s.vine[i]).length;dry+=was.dry.filter((v,i)=>v>s.dry[i]).length;assert.ok(m3.restore(clone(s)),l.id);}}
  assert.ok(stones>50&&vines>50&&dry>30,`${stones} ${vines} ${dry}`);
});
test('der gezeigte Ablauf endet genau auf dem gespeicherten Brett',()=>{
  for(const l of m3.LEVELS.filter((_,i)=>i%10===0)){const s=make(l,5);for(let n=0;n<6&&s.status==='playing';n++){const b=m3.best(s);m3.swap(s,b.a,b.b);const {steps}=m3.trace(s);assert.equal(steps.length,s.combo);
    for(let k=1;k<steps.length;k++)assert.deepEqual(steps[k].grid,steps[k-1].after.grid);if(s.notice!=='shuffled')assert.deepEqual(steps.at(-1).after.grid,s.grid);assert.deepEqual(steps.at(-1).after.stone,s.stone);}}
  assert.ok(!JSON.stringify(make(find('e1'))).includes('steps'),'der Ablauf steht nicht im Spielstand');
});
test('Hinweise: gültiger Tausch, der den Zielen hilft; Budget, Medaillen und „Von vorn“ schenken nichts',()=>{
  const s=make(find('h2'),8);assert.equal(m3.hint(s),'new');assert.equal(m3.hint(s),'again');assert.equal(s.hints,1);const t={...s.tip};assert.ok(m3.useful(s,t.a,t.b));assert.ok(m3.worth(s,t.a,t.b).value>0);assert.equal(m3.explain(s),true);
  assert.equal(m3.reveal(s),'done');assert.equal(s.moves,1);assert.equal(m3.reveal(s),'empty','auf „Schwer“ nur einmal');assert.equal(m3.restart(s),true);assert.deepEqual([s.moves,s.hints,s.direct],[0,2,1]);
  const l=find('e1'),w=make(l,2);assert.equal(m3.medal(w),0,'erst nach dem Sieg');w.status='won';w.movesLeft=l.gold;assert.equal(m3.medal(w),3);w.movesLeft=l.silver;assert.equal(m3.medal(w),2);w.movesLeft=0;assert.equal(m3.medal(w),1);w.movesLeft=l.gold;w.hints=1;assert.equal(m3.medal(w),2);w.direct=1;assert.equal(m3.medal(w),1);
});
test('Ende: gewonnen, sobald alle Ziele erreicht sind, verloren mit dem letzten Zug',()=>{
  for(const l of m3.LEVELS.filter((_,i)=>i%7===0)){const s=make(l,11);while(s.status==='playing'){const [a,b]=m3.validSwaps(s)[0];m3.swap(s,a,b);}assert.equal(s.status==='won',m3.goals(s).every((g)=>g.have>=g.need));if(s.status==='lost')assert.equal(s.movesLeft,0);assert.equal(m3.swap(s,...m3.validSwaps(s)[0]||[0,1]),false);assert.ok(m3.restore(clone(s)),l.id);}
});
test('Spielstände: beschädigte werden abgelehnt, solche vor den 150 Leveln übernommen',()=>{
  const bad=(fn)=>{const c=clone(make(find('n2'),8));fn(c);assert.equal(m3.restore(c),null,String(fn));};
  bad((c)=>{c.grid[0]=c.grid[1]=c.grid[2]=0;});bad((c)=>{c.movesLeft=3;});bad((c)=>{c.status='won';});bad((c)=>{c.status='lost';});bad((c)=>{c.grid[5]=9;});bad((c)=>{c.level='e1';});bad((c)=>{c.stone[3]=1;});bad((c)=>{c.vine[3]=1;});bad((c)=>{c.got=[1];});const odd=clone(make(find('n2'),8));odd.tip={tech:'swap',a:0,b:9,bred:0,stage:1};assert.equal(m3.restore(odd).tip,null,'ein unsinniger Hinweis verfällt');
  for(const id of ['e1','n2','h3']){const now=make(find(id),4),pair=m3.validSwaps(now)[0],old={...clone(now),selected:pair[0]};for(const k of ['stone','dry','vine','got','made','picked','direct','training','tip'])delete old[k];
    const s=m3.restore(old);assert.ok(s,id);s.paused=false;assert.deepEqual([s.level,s.picked,s.movesLeft],[id,pair[0],now.movesLeft]);m3.press(s,pair[1]);assert.equal(s.moves,1);}
});
test('sechs eigene Pflanzen, jede auch als Spezialform, ohne fremde Inhalte',()=>{
  assert.equal(PLANTS.length,6);const all=PLANTS.flatMap((_,k)=>[0,1,2,3].map((sort)=>plantSvg(k,sort)));assert.equal(new Set(all).size,24);
  for(const svg of [...all,plantSvg(0,4),...m3.LEVELS.map(bedPlan)])assert.ok(!/<script|<image|href=|on\w+=|<foreignObject|NaN|undefined/i.test(svg));
});
