// Ein vorausschauender Bot spielt jede Snake-Mission. Damit ist belegt, dass sie zu schaffen ist, und er liefert die Zeiten für Gold und Silber.
// Aufruf: node scripts/snake-balance.mjs [Partien je Mission, Vorgabe 20] [--pruefen]
import {fileURLToPath} from 'node:url';
import * as n from '../public/singleplayer/snake-logic.js';
const DIRS=Object.keys(n.DIRECTIONS);
// Kürzester Weg. Körperfelder zählen als frei, sobald das Schwanzende sie verlassen hat, Drohnen nur zu ihrer Zeit.
function route(f,body,steps,goals,first){
  const leave=new Map(body.map((c,i)=>[c,body.length-i])),seen=new Map([[body[0],null]]),queue=[[body[0],0]];
  while(queue.length){const [at,t]=queue.shift();if(t&&goals.has(at)){const way=[];let c=at;while(seen.get(c)){way.unshift(seen.get(c)[1]);c=seen.get(c)[0];}return way;}
    const here=n.drones(f,steps+t),soon=n.drones(f,steps+t+1),later=n.drones(f,steps+t+2);
    for(const d of DIRS){if(!t&&first&&d===first)continue;const to=n.ahead(f,at,d);if(to===null||seen.has(to)||(leave.get(to)||0)>t+1||soon.includes(to)||later.includes(to)||here.some((x,i)=>x===to&&soon[i]===at))continue;seen.set(to,[at,d]);queue.push([to,t+1]);}}
  return null;
}
function room(f,body,start){const wall=new Set(body),seen=new Set([start]),queue=[start];while(queue.length){const at=queue.pop();for(const d of DIRS){const to=n.ahead(f,at,d);if(to!==null&&!seen.has(to)&&!wall.has(to)){seen.add(to);queue.push(to);}}}return seen.size;}
const back={up:'down',down:'up',left:'right',right:'left'};
export function choose(s){
  const f=n.field(s),lanes=new Set(f.drones.flatMap((d)=>d.path)),goals=new Set([s.food,s.star?.at,...s.gems].filter((v)=>v!==null&&v!==undefined)),way=route(f,s.body,s.steps,goals,back[s.direction]);
  if(way){// Danach muss das Schwanzende noch erreichbar sein, sonst wird nur Zeit gewonnen
    let body=[...s.body];for(const d of way)body=[n.ahead(f,body[0],d),...body.slice(0,-1)];body.push(body.at(-1));
    if(body.length<8||route(f,[...body.slice(0,-1)],s.steps+way.length,new Set([body.at(-1)])))return way[0];
  }
  let top=null;for(const d of DIRS){if(d===back[s.direction])continue;const t=structuredClone(s);t.direction=d;t.queue=[];t.star&&=null;n.step(t);if(t.status==='lost')continue;const soon=n.drones(f,t.steps+1),danger=soon.includes(t.body[0]);const tail=route(f,t.body,t.steps,new Set([t.body.at(-1)]));const v=(danger?-1e6:0)+(tail?500+tail.length*3:0)+Math.min(400,room(f,t.body,t.body[0]))-(lanes.has(t.body[0])?25:0);if(!top||v>top.v)top={d,v};}
  return top?.d||s.direction;
}
export function play(id,seed,cap=6000){const s=n.create({level:id,seed});while(s.status==='playing'&&cap--){const d=choose(s);if(d!==s.direction)n.turn(s,d);n.tick(s,n.interval(s));}return s;}
export function measure(l,count){const all=Array.from({length:count},(_,i)=>play(l.id,(i+1)*6151)),won=all.filter((s)=>s.status==='won'),value=won.map((s)=>l.goal==='live'?s.score:s.elapsedMs/1000).sort((a,b)=>a-b);return {won:Math.round(100*won.length/count),mid:value[Math.floor(value.length/2)],causes:all.map((s)=>s.cause).filter(Boolean)};}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const count=Number(process.argv[2])||20;let bad=0;
  for(const l of n.LEVELS){const r=measure(l,count),hard=r.won<60;bad+=Number(hard);console.log(`${l.id.padEnd(13)} ${`${l.goal} ${l.need}`.padEnd(10)} geschafft ${r.won} %  Mitte ${Math.round(r.mid)}${l.goal==='live'?' Punkte':' s'}  Gold ${l.gold}, Silber ${l.silver}${r.causes.length?`  Abbrüche ${r.causes.join(',')}`:''}${hard?'  zu schwer':''}`);}
  console.log(bad?`${bad} Missionen sind zu schwer.`:'Alle Missionen sind zu schaffen.');if(bad&&process.argv.includes('--pruefen'))process.exitCode=1;
}
