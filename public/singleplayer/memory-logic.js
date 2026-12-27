// Memory: 40 Aufgaben in vier Motivwelten und freies Spiel in fünf Größen
import {base,validBase,restoreBase,playable,clock,array,indices,integer} from './puzzle-base.js';
import {rng,shuffle,next} from './random.js';
import {MOTIFS,WORLDS} from './memory-art.js';
import {LEVELS} from './memory-levels.js';
export {LEVELS,WORLDS};
export const SIZES={easy:[4,3],normal:[4,4],hard:[6,4],large:[6,6],huge:[8,6]},PENDING=850,PEEK_MAX=20000;
export const level=(s)=>LEVELS.find((l)=>l.id===s.level)||null;
export const group=(s)=>level(s)?.group||2;
// Die eigene Welt zuerst. Reichen ihre zwölf Motive nicht, helfen die anderen Welten aus.
function motifs(world,count,random){const at=Math.max(0,WORLDS.indexOf(world))*12,all=Array.from({length:MOTIFS.length},(_,i)=>i);return [...shuffle(all.slice(at,at+12),random),...shuffle([...all.slice(0,at),...all.slice(at+12)],random)].slice(0,count);}
export function create({size='normal',seed=1,level:id,world='garden',timed=true}={}){
  const l=LEVELS.find((x)=>x.id===id),z=Object.hasOwn(SIZES,size)?size:'normal',[w,h]=l?[l.w,l.h]:SIZES[z],n=w*h,g=l?.group||2,s=base(l?.difficulty||(SIZES[z][0]*SIZES[z][1]>24?'hard':z),seed),random=rng(s.seed),where=l?.chapter||(WORLDS.includes(world)?world:'garden');
  const cards=shuffle(motifs(where,n/g,random).flatMap((v)=>Array(g).fill(v)),random);
  return {...s,level:l?.id||null,size:l?null:z,world:where,w,cards,matched:Array(n).fill(false),opened:[],pendingMs:0,peekMs:l?.peek||0,moves:0,misses:0,drifts:0,selected:0,timed:l?true:!!timed};
}
const miss=(s)=>s.opened.length>1&&s.opened.some((i)=>s.cards[i]!==s.cards[s.opened[0]]);
const out=(s)=>{const l=level(s);return !!l?.limit&&s.moves>=l.limit;};
// Eine Runde endet beim ersten falschen oder beim letzten richtigen Bild. Erst dann zählt sie als Zug.
export function flip(s,i){
  if(!playable(s)||s.peekMs>0||s.pendingMs>0||!integer(i,0,s.cards.length-1)||s.matched[i]||s.opened.includes(i))return false;
  s.started=true;s.selected=i;s.opened.push(i);
  if(miss(s)){s.moves++;s.misses++;s.pendingMs=PENDING;return true;}
  if(s.opened.length===group(s)){s.moves++;for(const j of s.opened)s.matched[j]=true;s.opened=[];if(s.matched.every(Boolean))s.status='won';else if(out(s))s.status='lost';}
  return true;
}
// Strömung: Zwei verdeckte Karten tauschen die Plätze
function drift(s){const free=s.matched.flatMap((v,i)=>v?[]:[i]);if(free.length<3)return;const a=next((s.seed+(s.drifts+1)*48271)>>>0),b=next(a.seed),i=Math.floor(a.value*free.length),j=(i+1+Math.floor(b.value*(free.length-1)))%free.length;[s.cards[free[i]],s.cards[free[j]]]=[s.cards[free[j]],s.cards[free[i]]];s.drifts++;}
export function tick(s,ms){
  if(!playable(s)||!Number.isFinite(ms)||ms<=0)return false;
  if(s.peekMs>0){s.peekMs=Math.max(0,s.peekMs-ms);return !s.peekMs;}
  const dt=clock(s,ms);if(!dt||s.pendingMs<=0)return false;s.pendingMs=Math.max(0,s.pendingMs-dt);if(s.pendingMs)return false;
  s.opened=[];const every=level(s)?.drift;if(out(s))s.status='lost';else if(every&&s.misses%every===0)drift(s);return true;
}
export const medal=(s)=>{const l=level(s);return s.status!=='won'||!l?0:s.moves<=l.gold?3:s.moves<=l.silver?2:1;};
export function restore(x){
  if(!validBase(x))return null;
  // Vor 3.46.0: drei Größen, zwölf Motive mit den Nummern 0 bis 11, keine Aufgaben
  const old=x.level===undefined,d=old?{...x,level:null,size:x.difficulty,world:'garden',w:SIZES[x.difficulty][0],peekMs:0,misses:x.moves-(Array.isArray(x.matched)?x.matched.filter(Boolean).length/2:0),drifts:0}:x;
  const l=LEVELS.find((v)=>v.id===d.level);if(d.level!==null&&!l||!l&&!Object.hasOwn(SIZES,d.size)||l&&(d.size!==null||d.difficulty!==l.difficulty||d.world!==l.chapter)||!WORLDS.includes(d.world))return null;
  const [w,h]=l?[l.w,l.h]:SIZES[d.size],n=w*h,g=l?.group||2,bool=(v)=>typeof v==='boolean';
  if(d.w!==w||!array(d.cards,n,(v)=>integer(v,0,MOTIFS.length-1))||!array(d.matched,n,bool)||!indices(d.opened,n)||d.opened.length>g||d.opened.some((i)=>d.matched[i])||!integer(d.moves,0,1e9)||!integer(d.misses,0,d.moves)||!integer(d.drifts,0,d.misses)||!integer(d.selected,0,n-1)||!bool(d.timed)||!Number.isFinite(d.pendingMs)||d.pendingMs<0||d.pendingMs>PENDING||!Number.isFinite(d.peekMs)||d.peekMs<0||d.peekMs>(l?.peek||0))return null;
  for(const v of new Set(d.cards)){const at=d.cards.flatMap((c,i)=>c===v?[i]:[]);if(at.length!==g||at.some((i)=>d.matched[i]!==d.matched[at[0]]))return null;}
  const found=d.matched.filter(Boolean).length/g,s={...restoreBase(d),level:l?.id||null,size:l?null:d.size,world:d.world,w,cards:[...d.cards],matched:[...d.matched],opened:[...d.opened],pendingMs:d.pendingMs,peekMs:d.peekMs,moves:d.moves,misses:d.misses,drifts:d.drifts,selected:d.selected,timed:d.timed};
  if(miss(s)!==(s.pendingMs>0)||!miss(s)&&s.opened.length>=g||s.moves!==found+s.misses||(s.status==='won')!==s.matched.every(Boolean)||s.status==='lost'!==(s.status!=='won'&&!s.pendingMs&&out(s))||!s.started&&(s.moves||s.opened.length||s.elapsedMs)||s.peekMs&&s.started)return null;
  return s;
}
