// Spielt die 2048-Aufgaben viele Male durch und schlägt Züge für Gold und Silber vor.
// „überlegt“ schaut einen Zug und die neue Kachel voraus. „nebenbei“ schiebt in fester Reihenfolge in eine Ecke.
// Aufruf: node scripts/2048-balance.mjs [Partien je Aufgabe, Vorgabe 40] [--pruefen]
import {fileURLToPath} from 'node:url';
import * as n from '../public/singleplayer/2048-logic.js';
const DIRS=['left','down','right','up'];
const copy=(s)=>({...s,board:[...s.board],undo:[]});
// Freie Felder, gleiche Nachbarn und große Kacheln am Rand sind gut
function rate(s){
  let v=0;const b=s.board,big=Math.max(...b);b.forEach((x,i)=>{if(x<0)return;if(!x){v+=26;return;}const c=i%s.w,r=Math.floor(i/s.w),l=Math.log2(x);
    if(x===big&&(c===0||c===s.w-1)&&(r===0||r===s.h-1))v+=l*9;
    for(const j of [c<s.w-1?i+1:-1,r<s.h-1?i+s.w:-1])if(j>=0&&b[j]>0)v-=Math.abs(l-Math.log2(b[j]))*4-(b[j]===x?l*3:0);});return v;
}
export function best(s){
  let top=null;for(const d of DIRS){const t=copy(s);if(!n.move(t,d).changed)continue;let v=0;if(t.status==='won')v=1e6;else if(t.status==='lost')v=-1e6;else{let low=Infinity;for(const e of DIRS){const u=copy(t);if(n.move(u,e).changed)low=Math.min(low,-rate(u));}v=rate(t)*.5+(low===Infinity?-500:-low*.5);}if(!top||v>top.v)top={d,v};}
  return top?.d;
}
export function play(l,seed,careful){const s=n.create({level:l.id,seed});while(s.status==='playing'){const d=careful?best(s):DIRS.find((x)=>n.move(copy(s),x).changed);if(!d)break;n.move(s,d);}return s;}
export function measure(l,count){
  const run=(careful)=>Array.from({length:count},(_,i)=>play(l,(i+1)*92821,careful)),a=run(true),b=run(false),won=a.filter((s)=>s.status==='won').map((s)=>s.moves).sort((x,y)=>x-y),at=(p)=>won[Math.min(won.length-1,Math.floor(won.length*p))];
  return {careful:Math.round(100*won.length/count),casual:Math.round(100*b.filter((s)=>s.status==='won').length/count),median:at(.5),p90:at(.9),gold:Math.round(100*a.filter((s)=>n.medal(s)===3).length/count)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const count=Number(process.argv[2])||40;let bad=0;
  for(const l of n.LEVELS){const r=measure(l,count),low=r.careful<60;bad+=Number(low);console.log(`${l.id.padEnd(13)} ${JSON.stringify(l.goal).padEnd(24)} überlegt ${r.careful} %  nebenbei ${r.casual} %  Züge Mitte ${r.median} 90 % ${r.p90}  Gold ${r.gold} %${low?'  zu schwer':''}`);}
  console.log(bad?`${bad} Aufgaben sind zu schwer.`:'Alle Aufgaben sind fair.');if(bad&&process.argv.includes('--pruefen'))process.exitCode=1;
}
