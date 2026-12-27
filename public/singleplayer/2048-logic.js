// 2048: freies Spiel auf vier Rastern und 30 Aufgaben mit Startbrettern und Steinen
import {next,integer} from './random.js';
import {clock} from './puzzle-base.js';
import {LEVELS,CHAPTERS} from './2048-levels.js';
export {LEVELS,CHAPTERS};
export const STONE=-1,UNDOS=3;
// Freies Spiel: Raster und Ziel. Danach geht es ohne Ende weiter.
export const GRIDS={3:256,4:2048,5:2048,6:4096};
export const WORLDS=['sunset','sea','forest','night'];
const DIRS=['left','right','up','down'];
export function mergeLine(line){
  const a=line.filter(Boolean),result=[],moves=[];let gain=0;
  for(let i=0;i<a.length;i++){if(a[i]===a[i+1]){result.push(a[i]*2);gain+=a[i]*2;i++;}else result.push(a[i]);}
  while(result.length<line.length)result.push(0);return {line:result,gain,moves};
}
export const canMove=(b,w=4)=>b.some((v,i)=>v!==STONE&&(!v||i%w<w-1&&v===b[i+1]||v===b[i+w]));
export const level=(s)=>LEVELS.find((l)=>l.id===s.level)||null;
export const goal=(s)=>level(s)?.goal||{tile:GRIDS[s.w],count:1};
// Stand des Ziels: {have, need}
export function toGoal(s){const g=goal(s);return g.score?{have:s.score,need:g.score}:g.count>1?{have:s.board.filter((v)=>v>=g.tile).length,need:g.count}:{have:Math.max(...s.board),need:g.tile};}
export const reached=(s)=>{const {have,need}=toGoal(s);return have>=need;};
export const undosLeft=(s)=>s.level?Math.max(0,UNDOS-s.undone):s.undo.length;
function spawn(s){const empty=s.board.flatMap((v,i)=>v?[]:[i]);if(!empty.length)return -1;let r=next(s.seed);s.seed=r.seed;const index=empty[Math.floor(r.value*empty.length)];r=next(s.seed);s.seed=r.seed;s.board[index]=r.value<.9?2:4;return index;}
export function create({seed=1,level:id,size=4}={}){
  const l=LEVELS.find((x)=>x.id===id),n=Object.hasOwn(GRIDS,size)?Number(size):4,w=l?.w||n,h=l?.h||n;
  const s={level:l?.id||null,w,h,board:l?[...l.start]:Array(w*h).fill(0),seed:seed>>>0,score:0,moves:0,undone:0,won:false,continued:false,status:'playing',paused:false,elapsedMs:0,started:true,world:null,undo:[]};
  spawn(s);if(s.board.filter((v)=>v>0).length<2)spawn(s);return s;
}
const KEYS=['board','seed','score','moves','won','continued','status'];
const snap=(s)=>Object.fromEntries(KEYS.map((k)=>[k,k==='board'?[...s.board]:s[k]]));
// Felder in Schubrichtung, an Steinen geteilt
function* lanes(s,dir){
  const across=dir==='left'||dir==='right',count=across?s.h:s.w,length=across?s.w:s.h,back=dir==='right'||dir==='down';
  for(let r=0;r<count;r++){let lane=[];for(let c=0;c<length;c++){const p=back?length-1-c:c,i=across?r*s.w+p:p*s.w+r;if(s.board[i]===STONE){if(lane.length)yield lane;lane=[];}else lane.push(i);}if(lane.length)yield lane;}
}
// motions: jede Kachel mit Weg, merged: Felder, auf denen gerade zwei zusammenkamen
export function move(s,dir){
  if(s.paused||s.status!=='playing'||!DIRS.includes(dir))return {changed:false,motions:[]};
  const before=snap(s),motions=[],merged=[];let gain=0;
  for(const lane of lanes(s,dir)){
    const old=lane.filter((i)=>s.board[i]),values=old.map((i)=>s.board[i]),result=mergeLine(lane.map((i)=>s.board[i]));let source=0;
    lane.forEach((to,c)=>{const v=result.line[c];if(v){const pair=values[source]!==v;motions.push({from:old[source],to,value:values[source]});if(pair){motions.push({from:old[source+1],to,value:values[source+1]});merged.push(to);}source+=pair?2:1;}s.board[to]=v;});gain+=result.gain;
  }
  if(s.board.every((v,i)=>v===before.board[i])){if(!canMove(s.board,s.w))s.status='lost';return {changed:false,motions:[]};}
  s.undo.push(before);if(s.undo.length>20)s.undo.shift();s.score=Math.min(Number.MAX_SAFE_INTEGER,s.score+gain);s.moves++;const spawned=spawn(s);
  if(!s.won&&reached(s))s.won=true;if(s.won&&!s.continued)s.status='won';
  if(s.status==='playing'&&(!canMove(s.board,s.w)||level(s)?.limit&&s.moves>=level(s).limit))s.status='lost';
  return {changed:true,motions,merged,spawned,gain,before:before.board};
}
export function undo(s){if(s.paused&&s.status==='playing'||!s.undo.length||!undosLeft(s)||s.level&&s.status==='won')return false;Object.assign(s,s.undo.pop());if(s.level)s.undone++;s.paused=false;return true;}
export function continueGame(s){if(s.status!=='won'||s.level)return false;s.continued=true;s.status=canMove(s.board,s.w)?'playing':'lost';return true;}
export const medal=(s)=>{const l=level(s);return s.status!=='won'||!l?0:s.moves<=l.gold?3:s.moves<=l.silver?2:1;};
export const tick=(s,ms)=>{clock(s,ms);return false;};
export function restore(x){
  if(!x||typeof x!=='object')return null;
  // Vor 3.46.0 gab es nur das Raster 4 × 4 ohne Aufgaben, Zugzähler und Uhr
  const old=x.w===undefined,d=old?{...x,level:null,w:4,h:4,moves:0,undone:0,elapsedMs:0,world:null,undo:Array.isArray(x.undo)?x.undo.map((u)=>u&&{...u,moves:0}):null}:x;
  const l=LEVELS.find((v)=>v.id===d.level);if(d.level!==null&&!l||!(l?d.w===l.w&&d.h===l.h:Object.hasOwn(GRIDS,d.w)&&d.w===d.h)||d.world!==null&&!WORLDS.includes(d.world))return null;
  const n=d.w*d.h,cell=(v,i)=>v===STONE?l?.start[i]===STONE:l?.start[i]!==STONE&&(v===0||integer(v,2,2**40)&&Number.isInteger(Math.log2(v)));
  const valid=(a)=>a&&Array.isArray(a.board)&&a.board.length===n&&a.board.every(cell)&&integer(a.seed,0,2**32-1)&&Number.isSafeInteger(a.score)&&a.score>=0&&integer(a.moves,0,1e9)&&typeof a.won==='boolean'&&typeof a.continued==='boolean'&&['playing','won','lost'].includes(a.status);
  if(!valid(d)||!Array.isArray(d.undo)||d.undo.length>20||!d.undo.every(valid)||!integer(d.undone,0,1e9)||!Number.isFinite(d.elapsedMs)||d.elapsedMs<0||d.elapsedMs>1e12||l&&d.continued)return null;
  const s={level:d.level,w:d.w,h:d.h,...snap(d),undone:d.undone,elapsedMs:d.elapsedMs,started:true,world:d.world,paused:true,undo:d.undo.map(snap)};
  if(reached(s))s.won=true;s.status=s.won&&!s.continued?'won':!canMove(s.board,s.w)||l?.limit&&s.moves>=l.limit?'lost':'playing';return s;
}
