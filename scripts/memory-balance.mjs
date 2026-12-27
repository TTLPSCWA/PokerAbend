// Spielt die Memory-Aufgaben mit unterschiedlich gutem Gedächtnis durch und schlägt Züge für Gold, Silber und Zuggrenze vor.
// Aufruf: node scripts/memory-balance.mjs [Partien je Aufgabe, Vorgabe 200] [--pruefen]
import {fileURLToPath} from 'node:url';
import * as m from '../public/singleplayer/memory-logic.js';
import {rng} from '../public/singleplayer/random.js';
// forget: Wahrscheinlichkeit, mit der eine gemerkte Karte je Zug wieder vergessen wird. glance: Anteil der Karten, der vom kurzen Blick am Anfang hängen bleibt
export function play(l,seed,forget,glance=0){
  const s=m.create({level:l.id,seed}),r=rng(seed*31+7),known=new Map(),g=l.group;s.peekMs=0;s.cards.forEach((v,i)=>{if(l.peek&&r()<glance)known.set(i,v);});
  const see=(i)=>known.set(i,s.cards[i]),pick=(list)=>list[Math.floor(r()*list.length)];
  while(s.status==='playing'){
    for(const i of [...known.keys()])if(s.matched[i]||r()<forget)known.delete(i);
    const open=()=>s.cards.flatMap((_,i)=>s.matched[i]||s.opened.includes(i)?[]:[i]),sets=new Map();for(const [i,v]of known)sets.set(v,[...(sets.get(v)||[]),i]);
    const full=[...sets.values()].find((a)=>a.length===g);let first=full?.[0]??pick(open().filter((i)=>!known.has(i)))??pick(open());
    const before=s.moves;m.flip(s,first);see(first);
    while(s.status==='playing'&&s.moves===before){const v=s.cards[first],mate=[...known].find(([i,k])=>k===v&&!s.opened.includes(i)&&!s.matched[i]);const i=mate?.[0]??pick(open().filter((j)=>!known.has(j)))??pick(open());m.flip(s,i);see(i);}
    if(s.pendingMs){const cards=[...s.cards];m.tick(s,1000);cards.forEach((v,i)=>{if(s.cards[i]!==v)known.delete(i);});}
  }
  return s;
}
export function measure(l,count){
  const run=(forget,glance)=>Array.from({length:count},(_,i)=>play(l,(i+1)*7907,forget,glance)),moves=(list)=>list.map((s)=>s.moves).sort((a,b)=>a-b),at=(a,p)=>a[Math.floor((a.length-1)*p)],good=run(.03,.55),fair=run(.12,.3);
  return {gold:at(moves(good),.6),silver:at(moves(fair),.6),limit:at(moves(fair),.93)+1,won:Math.round(100*good.filter((s)=>s.status==='won').length/count),fair:Math.round(100*fair.filter((s)=>s.status==='won').length/count),medals:Math.round(100*good.filter((s)=>m.medal(s)===3).length/count)};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const count=Number(process.argv[2])||200;let bad=0;
  for(const l of m.LEVELS){const r=measure(l,count),hard=r.won<85||r.fair<55;bad+=Number(hard);console.log(`${l.id.padEnd(14)} ${l.w}×${l.h}  Vorschlag Gold ${r.gold}, Silber ${r.silver}, Grenze ${r.limit}  gelöst: gutes Gedächtnis ${r.won} %, mittleres ${r.fair} %  Gold ${r.medals} %${hard?'  zu schwer':''}`);}
  console.log(bad?`${bad} Aufgaben sind zu schwer.`:'Alle Aufgaben sind fair.');if(bad&&process.argv.includes('--pruefen'))process.exitCode=1;
}
