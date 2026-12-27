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
