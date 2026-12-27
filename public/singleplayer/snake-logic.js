// Snake: 50 Missionen und Endlosspiel auf fünf Karten. Fester Takt, gleicher Startwert ergibt immer dieselbe Partie.
import {base,validBase,restoreBase,playable,clock,integer,indices} from './puzzle-base.js';
import {next} from './random.js';
import {LEVELS,MAPS} from './snake-levels.js';
export {LEVELS,MAPS};
export const DIFFICULTIES={easy:240,normal:160,hard:100},STAR_EVERY=5,STAR_STEPS=45;
export const DIRECTIONS={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
const opposite=(a,b)=>{const x=DIRECTIONS[a],y=DIRECTIONS[b];return x[0]===-y[0]&&x[1]===-y[1];};
export const level=(s)=>LEVELS.find((l)=>l.id===s.level)||null;
export const field=(s)=>level(s)||MAPS[s.map]||MAPS.classic;
const classic=(s)=>!s.level&&s.map==='classic';
export const interval=(s)=>level(s)?.speed||Math.max(55,DIFFICULTIES[s.difficulty]-Math.floor(s.score/50)*8);
// Nächstes Feld in einer Richtung: null bei Wand oder Rand, sonst schon mit Portal und offenem Rand
export function ahead(f,cell,dir){const [dx,dy]=DIRECTIONS[dir];let x=cell%f.w+dx,y=Math.floor(cell/f.w)+dy;if(f.wrap){x=(x+f.w)%f.w;y=(y+f.h)%f.h;}if(x<0||y<0||x>=f.w||y>=f.h)return null;const to=y*f.w+x;return f.wall[to]?null:f.jump[to]??to;}
// Drohnen fliegen hin und her. Ihr Platz hängt nur von der Zahl der Schritte ab.
export const drones=(f,steps)=>f.drones.map(({path,slow})=>{const n=path.length-1,t=Math.floor(steps/slow)%(2*n);return path[t<=n?t:2*n-t];});
const paths=new WeakMap(),air=(f)=>{if(!paths.has(f))paths.set(f,new Set(f.drones.flatMap((d)=>d.path)));return paths.get(f);};
function free(s){const f=field(s),used=new Set([...s.body,...s.gems,s.food,s.star?.at]),lanes=air(f);return Array.from({length:f.w*f.h},(_,i)=>i).filter((i)=>!used.has(i)&&!f.wall[i]&&f.jump[i]===undefined&&!lanes.has(i));}
function pick(s){const a=free(s);if(!a.length)return null;const r=next(s.seed);s.seed=r.seed;return a[Math.floor(r.value*a.length)];}
function food(s){s.food=null;s.food=pick(s);if(s.food===null)s.status='won';}
// Start: Mitte links, vier freie Felder voraus
function start(f){for(const dy of [0,1,-1,2,-2,3,-3])for(let x=Math.floor(f.w/2)-1;x>=2;x--){const y=Math.floor(f.h/2)+dy,at=y*f.w+x;if([-2,-1,0,1,2,3,4].every((k)=>x+k<f.w&&!f.wall[at+k]&&f.jump[at+k]===undefined&&!air(f).has(at+k)))return at;}return null;}
export function create({difficulty='normal',seed=1,level:id,map='classic',ready=0}={}){
  const l=LEVELS.find((x)=>x.id===id),m=l?null:Object.hasOwn(MAPS,map)?map:'classic',f=l||MAPS[m],at=m==='classic'?8*16+7:start(f);
  const s={...base(l?.difficulty||difficulty,seed),level:l?.id||null,map:m,body:[at,at-1,at-2],direction:'right',queue:[],food:null,star:null,gems:[],eaten:0,stars:0,score:0,steps:0,accumulator:0,readyMs:ready,cause:null};
  if(f.goal==='gems')for(let i=0;i<f.need;i++)s.gems.push(pick(s));else food(s);s.started=true;return s;
}
export function turn(s,direction){if(!playable(s)||!Object.hasOwn(DIRECTIONS,direction)||s.queue.length>=2)return false;const previous=s.queue.at(-1)||s.direction;if(direction===previous||opposite(direction,previous))return false;s.queue.push(direction);return true;}
const lose=(s,cause)=>{s.status='lost';s.cause=cause;s.accumulator=0;return true;};
export function progress(s){const f=field(s);return {eat:{have:s.eaten+s.stars,need:f.need},gems:{have:f.need-s.gems.length,need:f.need},score:{have:s.score,need:f.need},live:{have:Math.min(f.need,Math.floor(s.elapsedMs/1000)),need:f.need},endless:{have:0,need:0}}[f.goal];}
const reached=(s)=>{const p=progress(s);return p.need>0&&p.have>=p.need;};
export function step(s){
  if(!playable(s))return false;const f=field(s);if(s.queue.length)s.direction=s.queue.shift();
  const to=ahead(f,s.body[0],s.direction),gem=s.gems.indexOf(to),star=to!==null&&s.star?.at===to,grow=to!==null&&(to===s.food||gem>=0||star);
  if(to===null)return lose(s,'wall');if(s.body.slice(0,grow?s.body.length:-1).includes(to))return lose(s,'self');
  const before=drones(f,s.steps);s.steps++;const now=drones(f,s.steps);
  // Empfindlich ist nur der Kopf. Auch ein Platztausch mit einer Drohne ist ein Zusammenstoß.
  if(now.includes(to)||before.some((d,i)=>d===to&&now[i]===s.body[0]))return lose(s,'drone');
  s.body.unshift(to);if(!grow)s.body.pop();
  if(gem>=0){s.gems.splice(gem,1);s.eaten++;s.score+=10;}else if(star){s.star=null;s.stars++;s.score+=30;}else if(grow){s.eaten++;s.score+=10;food(s);if(!classic(s)&&s.status==='playing'&&s.eaten%STAR_EVERY===0&&!s.star){const at=pick(s);if(at!==null)s.star={at,left:STAR_STEPS};}}
  else if(s.star&&--s.star.left<=0)s.star=null;
  if(reached(s))s.status='won';if(s.status==='won')s.accumulator=0;return true;
}
export function tick(s,ms){
  if(s.readyMs>0&&playable(s)&&ms>0){s.readyMs=Math.max(0,s.readyMs-ms);return !s.readyMs;}
  const dt=clock(s,ms);if(!dt)return false;s.accumulator+=dt;let changed=false;while(playable(s)&&s.accumulator>=interval(s)){s.accumulator-=interval(s);changed=step(s)||changed;}
  const f=field(s);if(playable(s)&&f.goal==='live'&&reached(s)){s.status='won';s.accumulator=0;return true;}if(playable(s)&&f.limit&&s.elapsedMs>=f.limit*1000)return lose(s,'time');return changed;
}
// Zeit zählt bei Sammelzielen, Punkte beim Überleben
export const medal=(s)=>{const l=level(s);if(s.status!=='won'||!l)return 0;if(l.goal==='live')return s.score>=l.gold?3:s.score>=l.silver?2:1;const t=s.elapsedMs/1000;return t<=l.gold?3:t<=l.silver?2:1;};
export function restore(x){
  if(!validBase(x))return null;
  // Vor 3.46.0 gab es nur die klassische Karte ohne Sterne, Portale und Drohnen
  const old=x.level===undefined,d=old?{...x,level:null,map:'classic',star:null,gems:[],eaten:x.score/10,stars:0,steps:0,readyMs:0,cause:null}:x,l=LEVELS.find((v)=>v.id===d.level);
  if(d.level!==null&&!l||(l?d.map!==null||d.difficulty!==l.difficulty:!Object.hasOwn(MAPS,d.map)))return null;const f=l||MAPS[d.map],n=f.w*f.h,open=(v)=>integer(v,0,n-1)&&!f.wall[v]&&f.jump[v]===undefined;
  if(!indices(d.body,n)||d.body.length<3||d.body.some((v)=>f.wall[v])||!Object.hasOwn(DIRECTIONS,d.direction)||!Array.isArray(d.queue)||d.queue.length>2||!integer(d.eaten,0,n)||!integer(d.stars,0,n)||d.body.length!==3+d.eaten+d.stars||d.score!==d.eaten*10+d.stars*30||!integer(d.steps,0,1e9)||!d.started||!Number.isFinite(d.readyMs)||d.readyMs<0||d.readyMs>5000)return null;
  if(!Number.isFinite(d.accumulator)||d.accumulator<0||d.accumulator>=interval({...d,level:l?.id||null})||!indices(d.gems,n)||!d.gems.every(open)||d.gems.some((v)=>d.body.includes(v))||(f.goal==='gems'?d.gems.length!==f.need-d.eaten-d.stars||d.food!==null:d.gems.length>0)||d.star!==null&&(!open(d.star?.at)||!integer(d.star.left,1,STAR_STEPS)||d.body.includes(d.star.at)))return null;
  for(let i=1;i<d.body.length;i++)if(!Object.keys(DIRECTIONS).some((k)=>ahead(f,d.body[i],k)===d.body[i-1]))return null;
  let way=d.direction;for(const q of d.queue){if(!Object.hasOwn(DIRECTIONS,q)||q===way||opposite(way,q))return null;way=q;}
  if(d.status!=='lost'&&ahead(f,d.body[1],d.direction)!==d.body[0])return null;
  if(f.goal!=='gems'&&(d.food===null?d.status!=='won':!open(d.food)||d.body.includes(d.food)))return null;
  if(d.cause!==null&&(d.status!=='lost'||!['wall','self','drone','time'].includes(d.cause)))return null;
  const s={...restoreBase(d),level:l?.id||null,map:l?null:d.map,body:[...d.body],direction:d.direction,queue:[...d.queue],food:d.food,star:d.star?{at:d.star.at,left:d.star.left}:null,gems:[...d.gems],eaten:d.eaten,stars:d.stars,score:d.score,steps:d.steps,accumulator:d.accumulator,readyMs:d.status==='playing'?Math.max(d.readyMs,old?0:900):0,cause:d.cause};
  if(s.status!=='lost'&&(reached(s)||f.goal!=='gems'&&s.food===null)!==(s.status==='won'))return null;return s;
}
