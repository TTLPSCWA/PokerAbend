// Spielt jede Block-Puzzle-Aufgabe mit zwei Testspielern durch. „überlegt“ plant alle offenen Formen, „nebenbei“ setzt meist das Nächstbeste.
// Aufruf: node scripts/blockpuzzle-balance.mjs [Partien je Aufgabe, Vorgabe 100] [--pruefen] [--nur=<Teil der ID>]
import {fileURLToPath} from 'node:url';
import * as b from '../public/singleplayer/blockpuzzle-logic.js';
import {next} from '../public/singleplayer/random.js';
const CAP=400;
export function play(id,seed,careful){
  const s=b.create({level:id,seed});let r={seed:seed^0x5bd1};
  while(s.status==='playing'&&s.placed<CAP){
    r=next(r.seed);let step;
    if(careful)step=b.plan(s,8);
    else{// eine Form nach der anderen, jede fünfte recht beliebig
      const i=s.pieces.findIndex((p)=>p!==null&&b.fitsAnywhere(s,p));if(i<0)break;
      step=b.plan({...s,pieces:s.pieces.map((p,k)=>k===i?p:null)},1);
      if(r.value<.2){const n=b.size(s),spots=[];for(let q=0;q<n*n;q++)if(b.canPlace(s,s.pieces[i],Math.floor(q/n),q%n))spots.push(q);r=next(r.seed);const q=spots[Math.floor(r.value*spots.length)];step={piece:i,row:Math.floor(q/n),col:q%n};}
    }
    if(!step||!b.place(s,step.piece,step.row,step.col))break;
  }
  return s;
}
const part=(list,q)=>list.length?list[Math.min(list.length-1,Math.floor(list.length*q))]:0;
export function measure(l,count){
  const run=(careful)=>{const won=Array.from({length:count},(_,i)=>play(l.id,(i+1)*7919,careful)).filter((s)=>s.status==='won').map((s)=>s.placed).sort((a,b)=>a-b);return {rate:Math.round(100*won.length/count),low:won[0]||0,mid:part(won,.5),high:part(won,.85)};};
  return {careful:run(true),casual:run(false)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const count=Number(process.argv[2])||100,only=process.argv.find((a)=>a.startsWith('--nur='))?.slice(6);let bad=0;
  for(const l of b.LEVELS.filter((x)=>!only||x.id.includes(only))){const {careful:a,casual:c}=measure(l,count),hard=a.rate<80||c.rate<10;bad+=Number(hard);console.log(`${l.id.padEnd(12)} ${`${l.goal.kind} ${l.goal.k?`${l.goal.k}x`:''}${l.goal.need}`.padEnd(11)} überlegt ${String(a.rate).padStart(3)} % ${a.low}/${a.mid}/${a.high}  nebenbei ${String(c.rate).padStart(3)} % ${c.low}/${c.mid}/${c.high}  Gold ${l.gold}, Silber ${l.silver}${hard?'  ← zu schwer':''}`);}
  console.log(bad?`${bad} Aufgaben sind zu schwer.`:'Alle Aufgaben sind fair.');if(bad&&process.argv.includes('--pruefen'))process.exitCode=1;
}
