// Spielt alle Match-3-Level viele Male durch und zeigt, wie oft sie gelingen.
// „überlegt“ nimmt den Zug, der den Zielen am meisten bringt. „nebenbei“ nimmt den besten aus drei zufälligen Zügen.
// Aufruf: node scripts/match3-balance.mjs [Partien je Level, Vorgabe 60] [--pruefen]
import {fileURLToPath} from 'node:url';
import * as m from '../public/singleplayer/match3-logic.js';

export function play(l,seed,careful){
  const s=m.create({difficulty:l.difficulty,level:l.id,seed});let q=seed;const random=()=>{q=(Math.imul(q,1664525)+1013904223)>>>0;return q/4294967296;};
  while(s.status==='playing'){
    let move=careful?m.best(s):null;
    if(!move){const all=m.validSwaps(s);for(let i=0;i<3;i++){const [a,b]=all[Math.floor(random()*all.length)],value=m.worth(s,a,b).value;if(!move||value>move.value)move={a,b,value};}}
    m.swap(s,move.a,move.b);
  }
  return s;
}
export function measure(l,n){
  const run=(careful)=>Array.from({length:n},(_,i)=>play(l,(i+1)*92821,careful)),rate=(all,test)=>Math.round(100*all.filter(test).length/n),a=run(true),b=run(false),won=(s)=>s.status==='won';
  return {careful:rate(a,won),casual:rate(b,won),gold:rate(a,(s)=>won(s)&&s.movesLeft>=l.gold)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const n=Number(process.argv[2])||60,strict=process.argv.includes('--pruefen');let bad=0;
  for(const l of m.LEVELS){const r=measure(l,n),low=r.careful<75||r.casual<15;bad+=Number(low);console.log(`${l.id.padEnd(14)} ${l.moves} Züge  überlegt ${r.careful} %  nebenbei ${r.casual} %  Gold ${r.gold} %${low?'  zu schwer':''}`);}
  console.log(bad?`${bad} Level sind zu schwer.`:'Alle Level sind fair.');if(strict&&bad)process.exitCode=1;
}
