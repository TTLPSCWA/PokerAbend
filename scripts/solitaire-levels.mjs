// Sucht und prüft die 50 Solitär-Verteilungen. Jede muss der Löser gewinnen, und seine Zugfolge wird mit den echten Regeln nachgespielt.
// Aufruf: node scripts/solitaire-levels.mjs            prüft die eingetragenen Level
//         node scripts/solitaire-levels.mjs --neu      sucht neue Verteilungen und gibt die Zeilen aus (neue Zeilen brauchen neue IDs)
import {fileURLToPath} from 'node:url';
import * as sol from '../public/singleplayer/solitaire-logic.js';
import {solve,run} from '../public/singleplayer/solitaire-solver.js';
import {next} from '../public/singleplayer/random.js';
export const KINDS={salon:{difficulty:'easy',draw:1,passes:Infinity},library:{difficulty:'normal',draw:3,passes:Infinity},garden:{difficulty:'easy',draw:1,passes:Infinity,limited:true},train:{difficulty:'hard',draw:3,passes:3},tower:{difficulty:'hard',draw:1,passes:1}};
const found=(s,k,nodes,weight,left)=>run(solve(s,{draw:k.draw,redeals:k.passes-1},{nodes,weight,left}));
/** Kürzeste gefundene Zugfolge aus mehreren Suchen */
export function shortest(seed,k){let best=null;for(const weight of [.35,.8,1.4,2.2]){const p=found(sol.create({difficulty:k.difficulty,seed}),k,15000,weight,best?best.length-1:Infinity);if(p&&(!best||p.length<best.length))best=p;}return best;}
/** Wie oft gewinnt, wer immer irgendeinen brauchbaren Zug macht? */
function casual(seed,k,count){
  let won=0;for(let n=0;n<count;n++){
    const s=sol.create({difficulty:'easy',seed}),after=new Map();let r={seed:seed*31+n},idle=0,passes=0;
    while(s.status==='playing'&&s.moves<400&&idle<60){
      const from=[...s.waste.length?[{k:'waste'}]:[],...s.tableau.flatMap((p,col)=>p.flatMap((x,index)=>x.up?[{k:'tab',col,index}]:[]))],all=from.flatMap((f)=>sol.targets(s,f).filter((to)=>to.k==='found'||f.k==='waste'||(f.index?!s.tableau[f.col][f.index-1].up:s.tableau[f.col][0].c[0]!=='K')).map((to)=>[f,to]));
      r=next(r.seed);
      if(all.length&&r.value<.92){r=next(r.seed);const home=all.filter(([,to])=>to.k==='found'),list=home.length&&r.value<.7?home:all;r=next(r.seed);sol.move(s,...list[Math.floor(r.value*list.length)]);idle=0;continue;}
      idle++;if(!s.stock.length){if(++passes>=k.passes)break;}let ok=false;for(let i=0;i<k.draw&&(i===0||s.stock.length);i++)ok=sol.draw(s)||ok;if(!ok)break;
    }
    won+=Number(s.status==='won');after.clear();
  }
  return Math.round(100*won/count);
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  if(process.argv.includes('--neu')){
    let seed=20260;for(const [id,k]of Object.entries(KINDS)){
      const pool=[];while(pool.length<44){seed++;const p=found(sol.create({difficulty:k.difficulty,seed}),k,9000,.35);if(!p)continue;const best=shortest(seed,k);pool.push({seed,best:best.length,rate:casual(seed,k,60)});}
      // Leicht zuerst: gleichmäßig über die Trefferquote des Gelegenheitsspielers verteilt, bei Gleichstand kürzere zuerst
      pool.sort((a,b)=>b.rate-a.rate||a.best-b.best);const pick=Array.from({length:10},(_,i)=>pool[Math.round(i*(pool.length-1)/9)]);
      console.log(` ${id}:[${pick.map((x)=>`'${x.seed} ${x.best} ${x.rate}'`).join(',')}],`);
    }
  }else{
    let bad=0;for(const l of sol.LEVELS){
      const s=sol.create({level:l.id}),p=run(sol.search(s));let ok=!!p;for(const m of p||[])ok=ok&&(m.draw?sol.draw(s):sol.move(s,m.from,m.to));ok=ok&&s.status==='won';bad+=Number(!ok);
      console.log(`${l.id.padEnd(15)} ${ok?`gelöst in ${s.moves} Zügen, ${p.count} Stellungen`:'NICHT GELÖST'}  Gold ${l.gold}, Silber ${l.silver}${l.limit?`, höchstens ${l.limit}`:''}`);
    }
    console.log(bad?`${bad} Verteilungen ohne Lösung.`:`Alle ${sol.LEVELS.length} Verteilungen sind nachweislich lösbar.`);if(bad)process.exitCode=1;
  }
}
