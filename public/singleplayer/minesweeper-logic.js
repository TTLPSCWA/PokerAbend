// Minesweeper: 60 feste Felder ohne Raten, freies Spiel mit oder ohne Garantie, Hinweise mit Begründung
import {base,validBase,restoreBase,playable,clock,array,indices,integer} from './puzzle-base.js';
import {rng,shuffle} from './random.js';
import {ask,reveal as spend,trial,restoreHelp,medal as helpMedal} from './hints.js';
import {around,step,solve,TECHS} from './minesweeper-solver.js';
import {ROWS,holes} from './minesweeper-levels.js';
export const DIFFICULTIES={easy:{w:8,h:8,mines:10},normal:{w:12,h:12,mines:22},hard:{w:16,h:16,mines:45}};
export const LIMITS={meadow:{hints:5,direct:2},beach:{hints:5,direct:2},canyon:{hints:4,direct:2},moor:{hints:4,direct:1},ice:{hints:4,direct:1},lava:{hints:3,direct:1}};
const DIFFICULTY={meadow:'easy',beach:'easy',canyon:'normal',moor:'normal',ice:'hard',lava:'hard'};
export function layout(seed,{w,h,mines,hole=[]},first){const safe=new Set([first,...around(w,h,hole)[first]]);return shuffle(Array.from({length:w*h},(_,i)=>i).filter((i)=>!safe.has(i)&&!hole[i]),rng(seed)).slice(0,mines).sort((a,b)=>a-b);}
// Zeile: Breite Höhe Minen Form Startfeld Zufallszahl Goldsekunden Name
export const LEVELS=Object.entries(ROWS).flatMap(([chapter,rows])=>rows.map((row,i)=>{const [w,h,mines,shape,first,seed,gold,...name]=row.split(' '),l={id:`ms-${chapter}-${String(i+1).padStart(2,'0')}`,chapter,difficulty:DIFFICULTY[chapter],number:i+1,w:+w,h:+h,mines:+mines,shape,first:+first,seed:+seed,gold:+gold,name:name.join(' ').split('|')};return {...l,hole:holes(shape,l.w,l.h)};}));
export const level=(s)=>LEVELS.find((l)=>l.id===s.level)||null;
export const field=(s)=>level(s)||DIFFICULTIES[s.difficulty];
export const limits=(s)=>s.training?null:LIMITS[level(s)?.chapter]||{hints:5,direct:2};
const near=(s)=>{const f=field(s);return around(f.w,f.h,f.hole);};
export const count=(s,i)=>near(s)[i].filter((j)=>s.mines.includes(j)).length;
// Alle Zahlen auf einmal, damit das Zeichnen großer Felder schnell bleibt
export function numbers(s){const out=Array(s.opened.length).fill(0),n=near(s);for(const m of s.mines)for(const j of n[m])out[j]++;return out;}
export const flagsLeft=(s)=>field(s).mines-s.flags.filter(Boolean).length;
export function create({difficulty='normal',seed=1,level:id,kind='classic',first,training=false}={}){
  const l=LEVELS.find((x)=>x.id===id),b=base(l?.difficulty||difficulty,l?.seed??seed),f=l||DIFFICULTIES[b.difficulty],n=f.w*f.h;
  const s={...b,level:l?.id||null,kind:l||kind==='fair'?'fair':'classic',mines:[],opened:Array(n).fill(false),flags:Array(n).fill(false),first:-1,exploded:-1,selected:l?.first??0,hints:0,direct:0,training:!!training,tip:null};
  // Ohne Raten geht es nur, wenn der Anfang feststeht: Das Startfeld ist schon offen
  if(s.kind==='fair'){s.first=l?.first??first??Math.floor(f.h/2)*f.w+Math.floor(f.w/2);s.selected=s.first;s.mines=layout(s.seed,f,s.first);dig(s,s.first);s.started=true;}
  return s;
}
// Sucht ein freies Feld ohne Raten, in Stücken für die Oberfläche
export function* search(difficulty,seed){const f=DIFFICULTIES[difficulty]||DIFFICULTIES.normal,first=Math.floor(f.h/2)*f.w+Math.floor(f.w/2);for(let n=0;n<4000;n++){const at=(seed+n*7919)>>>0;if(solve({...f,mines:layout(at,f,first),first}).solved)return at;yield;}return null;}
function dig(s,start){const n=near(s),num=numbers(s),queue=[start],seen=new Set(queue);for(let at=0;at<queue.length;at++){const j=queue[at];if(s.flags[j]||s.opened[j]||s.mines.includes(j))continue;s.opened[j]=true;if(!num[j])for(const k of n[j])if(!seen.has(k)){seen.add(k);queue.push(k);}}}
const usable=(s,i)=>playable(s)&&integer(i,0,s.opened.length-1)&&!field(s).hole?.[i];
const settled=(s)=>(t)=>t.safe.every((i)=>s.opened[i]);
function finish(s){const f=field(s);if(s.opened.filter(Boolean).length===s.opened.length-(f.hole?.filter(Boolean).length||0)-s.mines.length)s.status='won';if(s.tip&&(s.status!=='playing'||settled(s)(s.tip)))s.tip=null;return true;}
const hit=(s,i)=>{s.opened[i]=true;s.exploded=i;s.status='lost';s.tip=null;return true;};
export function flag(s,i){if(!usable(s,i)||s.opened[i]||!s.flags[i]&&flagsLeft(s)<1)return false;s.flags[i]=!s.flags[i];s.selected=i;return true;}
export function reveal(s,i){
  if(!usable(s,i)||s.opened[i]||s.flags[i])return false;s.selected=i;
  if(!s.started){s.first=i;s.mines=layout(s.seed,field(s),i);s.started=true;}
  if(s.mines.includes(i))return hit(s,i);
  dig(s,i);return finish(s);
}
// Offene Zahl mit passend vielen Flaggen: öffnet die übrigen Nachbarn. Eine falsche Flagge kann dabei eine Mine treffen.
export function chord(s,i){
  if(!usable(s,i)||!s.opened[i])return false;const n=near(s)[i],hidden=n.filter((j)=>!s.opened[j]&&!s.flags[j]);s.selected=i;
  if(!hidden.length||n.filter((j)=>s.flags[j]).length!==count(s,i))return false;
  const bad=hidden.find((j)=>s.mines.includes(j));if(bad!==undefined)return hit(s,bad);
  hidden.forEach((j)=>dig(s,j));return finish(s);
}
export const press=(s,i)=>s.opened[i]?chord(s,i):reveal(s,i);
const find=(s)=>{if(!s.started)return null;const f=field(s),num=numbers(s);return step({...f,opened:s.opened,num:(i)=>num[i],mines:f.mines});};
export const hint=(s)=>playable(s)?ask(s,limits(s),{find:()=>find(s),settled:settled(s),wins:(t)=>trial(s,(c)=>{for(const i of t.safe)if(!c.opened[i])reveal(c,i);})}):false;
export function explain(s){if(!playable(s)||!s.tip||s.tip.stage!==1)return false;s.tip.stage=2;return true;}
export function revealSafe(s){return playable(s)?spend(s,limits(s),()=>{const t=s.tip||find(s),i=t?.safe.find((j)=>!s.opened[j]);if(i===undefined)return false;s.flags[i]=false;s.selected=i;dig(s,i);finish(s);return true;}):false;}
// Gold ohne Hilfe und in der Goldzeit, langsamer höchstens Silber
export const medal=(s)=>{const m=helpMedal(s),l=level(s);return m===3&&l&&s.elapsedMs>l.gold*1000?2:m;};
export function tick(s,ms){clock(s,ms);return false;}
export function restore(x){
  if(!validBase(x))return null;const old=x.level===undefined,l=old?null:LEVELS.find((v)=>v.id===x.level);if(!old&&x.level!==null&&!l||l&&(x.seed!==l.seed||x.difficulty!==l.difficulty))return null;
  const kind=old?'classic':x.kind;if(!['classic','fair'].includes(kind)||l&&kind!=='fair')return null;
  const f=l||DIFFICULTIES[x.difficulty],n=f.w*f.h,hole=f.hole||[],bool=(v)=>typeof v==='boolean',help=old?{hints:0,direct:0,training:false,tip:null}:restoreHelp(x,(t)=>TECHS.includes(t.tech)&&indices(t.from,n)&&indices(t.safe,n)&&t.safe.length>0);
  if(!help||!array(x.opened,n,bool)||!array(x.flags,n,bool)||x.flags.filter(Boolean).length>f.mines||x.flags.some((v,i)=>v&&x.opened[i])||hole.some((v,i)=>v&&(x.opened[i]||x.flags[i]))||!indices(x.mines,n)||!integer(x.first,-1,n-1)||!integer(x.exploded,-1,n-1)||!integer(x.selected,0,n-1)||hole[x.selected])return null;
  if(!x.started){if(kind==='fair'||x.first!==-1||x.mines.length||x.opened.some(Boolean)||x.status!=='playing'||x.exploded!==-1||x.elapsedMs)return null;}
  else{
    if(x.first<0||l&&x.first!==l.first||JSON.stringify(x.mines)!==JSON.stringify(layout(x.seed,f,x.first))||!x.opened[x.first])return null;
    const hits=x.mines.filter((i)=>x.opened[i]),won=x.opened.filter(Boolean).length===n-hole.filter(Boolean).length-f.mines;if(x.status==='lost'?hits.length!==1||hits[0]!==x.exploded:hits.length||x.exploded!==-1||(x.status==='won')!==won)return null;
  }
  const s={...restoreBase(x),level:l?.id||null,kind,mines:[...x.mines],opened:[...x.opened],flags:[...x.flags],first:x.first,exploded:x.exploded,selected:x.selected,...help};
  if(s.tip&&(s.status!=='playing'||settled(s)(s.tip)||s.tip.safe.some((i)=>s.mines.includes(i))))s.tip=null;return s;
}
