// Herausforderungen über alle Einzelspiele: Levelliste, Auswahl nach Datum, Zeitraum, Fortschritt
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from '../scripts/build-challenge-catalog.mjs';
import {PLANS,LEVELS,challenge,overview,solvedIn,periodKey} from '../public/singleplayer/challenges.js';
import {recordResult,readProgress} from '../public/singleplayer/progress.js';
import {key} from '../public/singleplayer/storage.js';
import {SINGLEPLAYER_GAMES} from '../games/index.js';
const memory=()=>{const m=new Map();return {m,getItem:(k)=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};},day=(n)=>new Date(2026,0,1+n,12);

test('Die Levelliste passt zu den Spielen und enthält jedes Spiel mit Kampagne',async()=>{
  assert.equal(readFileSync(new URL('../public/singleplayer/challenge-catalog.js',import.meta.url),'utf8').replace(/\r\n/g,'\n'),await build(),'Bitte neu erzeugen: node scripts/build-challenge-catalog.mjs');
  assert.deepEqual(Object.keys(LEVELS).sort(),Object.keys(SINGLEPLAYER_GAMES).filter((id)=>id!=='slot-arcade').sort());
  for(const levels of Object.values(LEVELS))assert.equal(new Set(levels.map((l)=>l.id)).size,levels.length);
});
test('Gleiches Datum, gleiche Aufgaben: verschiedene Spiele, jede Stufe aus ihrem Drittel, in fünf Jahren kommt jedes Spiel und viel Abwechslung vor',()=>{
  for(const kind of ['day','week']){
    const seen=new Set(),games=new Set();let same=0;
    for(let n=0;n<1826;n+=kind==='day'?1:7){
      const c=challenge(kind,day(n));assert.deepEqual(c,challenge(kind,new Date(day(n).getTime()+36e5)));assert.equal(new Set(c.map((l)=>l.game)).size,c.length);assert.deepEqual(c.map((l)=>l.tier),PLANS[kind].tiers);
      for(const l of c){const all=LEVELS[l.game],at=all.findIndex((x)=>x.id===l.id);assert.ok(at>=Math.floor(all.length*l.tier/3)&&at<Math.floor(all.length*(l.tier+1)/3),l.id);games.add(l.game);if(seen.has(l.id))same++;seen.add(l.id);}
      if(kind==='day')assert.ok(c.every((l)=>l.game!=='wellenwacht'));
    }
    assert.equal(games.size,kind==='day'?11:12);assert.ok(seen.size>(kind==='day'?700:450),`${kind}: ${seen.size} verschiedene, ${same} Wiederholungen`);
  }
});
test('Geschafft ist, was im selben Zeitraum gelöst wurde, ein alter Erfolg zählt nicht',()=>{
  const store=memory(),sunday=new Date(2026,11,27,23,50),monday=new Date(2026,11,28,0,10),today=challenge('day',sunday)[0];
  assert.notEqual(periodKey('week',sunday),periodKey('week',monday));
  recordResult(store,today.game,today.id,{medal:3},undefined,new Date(2026,11,20));assert.equal(overview(store,sunday).day[0].solved,false);
  const p=recordResult(store,today.game,today.id,{medal:1},undefined,sunday);assert.equal(p.levels[today.id].on,20261227);assert.equal(p.levels[today.id].medal,3);
  assert.equal(overview(store,sunday).day[0].solved,true);assert.equal(solvedIn('day',p.levels[today.id],monday),false);assert.equal(solvedIn('week',p.levels[today.id],new Date(2026,11,21)),true);assert.equal(solvedIn('week',p.levels[today.id],monday),false);
});
test('Fortschritt aus älteren Versionen ohne Tagesstempel zählt mit, unbrauchbare Stempel und gesperrter Speicher stören nicht',()=>{
  const store=memory(),[first,second]=LEVELS.sudoku,at=key('sudoku')+':progress';
  store.m.set(at,JSON.stringify({version:1,levels:{[first.id]:{medal:3,runs:1},[second.id]:{medal:1,runs:2,on:'gestern'}},days:{}}));
  assert.deepEqual(readProgress(store,'sudoku').levels,{[first.id]:{medal:3,runs:1},[second.id]:{medal:1,runs:2}});
  const o=overview(store,day(0));assert.equal(o.solved,2);assert.equal(o.gold,1);assert.equal(o.total,Object.values(LEVELS).flat().length);
  assert.equal(overview({getItem(){throw Error();}},day(0)).solved,0);
});
test('Zeitzonen und Zeitumstellung: Jeder Kalendertag hat genau eine Aufgabe, jede Woche beginnt am Montag',(t)=>{
  const zone=process.env.TZ;t.after(()=>{if(zone===undefined)delete process.env.TZ;else process.env.TZ=zone;});let berlin;
  // Santiago und Beirut stellen um Mitternacht um, dort gibt es an einem Tag im Jahr kein 0 Uhr
  for(const name of ['Europe/Berlin','America/Santiago','Asia/Beirut','Pacific/Kiritimati','Pacific/Pago_Pago','Asia/Kathmandu']){
    process.env.TZ=name;const days=[];if(name==='Pacific/Kiritimati')assert.equal(new Date().getTimezoneOffset(),-840,'die Zeitzone wirkt');
    for(let n=0;n<800;n++){
      const first=new Date(2026,0,1+n),last=new Date(new Date(2026,0,2+n)-1),store=memory(),[level]=challenge('day',first);
      assert.equal(periodKey('day',first),periodKey('day',last),name);assert.equal(periodKey('week',first),periodKey('week',last));
      assert.equal(periodKey('week',first)===periodKey('week',new Date(2025,11,31+n,12)),first.getDay()!==1,`${name} ${first}`);
      if(n%20===0||last-first!==864e5-1){recordResult(store,level.game,level.id,{medal:1},undefined,last);assert.equal(overview(store,first).day[0].solved,true,`${name} ${first}`);assert.equal(overview(store,new Date(2026,0,2+n,12)).day.filter((l)=>l.id===level.id&&l.solved).length,0);}
      days.push(challenge('day',first).map((l)=>l.id).join());
    }
    berlin||=days;assert.deepEqual(days,berlin,name+' bekommt dieselben Aufgaben');
  }
});
test('Beschädigter, fremder und mehrfacher Fortschritt: nichts zählt doppelt, die anderen Spiele bleiben erhalten',()=>{
  const store=memory(),now=day(0),today=challenge('day',now),[a,b]=today,at=(l)=>key(l.game)+':progress';
  for(let i=0;i<5;i++)recordResult(store,a.game,a.id,{medal:2},undefined,now);recordResult(store,b.game,b.id,{medal:3},undefined,now);
  let o=overview(store,now);assert.deepEqual([o.solved,o.gold,o.day.filter((l)=>l.solved).length],[2,1,2]);
  // Freies Spiel und unbekannte Level stehen im Fortschritt, aber nicht in der Kampagne
  recordResult(store,a.game,'frei-hard',{medal:3},undefined,now);recordResult(store,a.game,'gibt-es-nicht',{medal:3},undefined,now);assert.deepEqual([overview(store,now).solved,overview(store,now).total],[2,801]);
  for(const bad of ['{kaputt','null','[]','{"version":1,"levels":7}','{"version":99,"levels":{}}']){store.m.set(at(a),bad);o=overview(store,now);assert.deepEqual([o.solved,o.day[0].solved,o.day[1].solved],[1,false,true],bad);}
  // Ein unlesbarer Stand wird beim nächsten Sieg ersetzt und einmal aufgehoben, einer aus einer neueren Version nie
  store.m.set(at(a),'{kaputt');recordResult(store,a.game,a.id,{medal:1},undefined,now);assert.equal(overview(store,now).day[0].solved,true);assert.equal(store.m.get(at(a)+':corrupt'),'{kaputt');
  store.m.set(at(a),'{"version":99}');recordResult(store,a.game,a.id,{medal:1},undefined,now);assert.equal(store.m.get(at(a)),'{"version":99}');
});
