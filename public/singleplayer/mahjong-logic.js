// Mahjong-Solitär mit eigenen Steinmotiven: gleiche, freie Steine paarweise entfernen. Jede Ausgangsanordnung ist lösbar,
// weil sie rückwärts entsteht: Immer zwei gerade freie Plätze bekommen ein Paar.
import {base,validBase,restoreBase,playable,clock,integer} from './puzzle-base.js';
import {next,rng,shuffle} from './random.js';
import {ask as askHelp,reveal as revealHelp,restoreHelp,medal as helpMedal} from './hints.js';
import {LEVELS,TABLES} from './mahjong-layouts.js';
export {LEVELS,TABLES};
export const DIFFICULTIES={easy:1,normal:2,hard:3};
export const KINDS=18;
export const HELP={easy:{hints:5,direct:2,shuffles:3},normal:{hints:5,direct:2,shuffles:2},hard:{hints:4,direct:1,shuffles:1}};
export const limits=(s)=>s.training?null:HELP[s.difficulty];
export const shufflesLeft=(s)=>s.training?Infinity:Math.max(0,HELP[s.difficulty].shuffles-s.shuffles);
export const level=(s)=>LEVELS.find((l)=>l.id===s.level);
export const layout=(s)=>level(s).tiles;
const kindsOf=(l)=>l.tiles.length<50?12:KINDS;

// Wer liegt auf wem, wer liegt links und rechts? Einmal je Aufbau berechnet, danach ist „frei“ nur noch ein Nachschlagen.
const near=new WeakMap();
function neighbours(pos){
  let n=near.get(pos);if(n)return n;const pick=(test)=>pos.map((p)=>pos.flatMap((q,j)=>test(p,q)?[j]:[]));
  n={above:pick((p,q)=>q[0]===p[0]+1&&Math.abs(p[1]-q[1])<2&&Math.abs(p[2]-q[2])<2),left:pick((p,q)=>q[0]===p[0]&&q[1]===p[1]-2&&Math.abs(p[2]-q[2])<2),right:pick((p,q)=>q[0]===p[0]&&q[1]===p[1]+2&&Math.abs(p[2]-q[2])<2)};
  near.set(pos,n);return n;
}
// there: Set oder Feld mit Ja/Nein je Platz
const openAt=(n,there,i)=>!n.above[i].some(there)&&(!n.left[i].some(there)||!n.right[i].some(there));
export const freeIn=(pos,alive,i)=>{const set=new Set(alive);return openAt(neighbours(pos),(j)=>set.has(j),i);};
export const aliveOf=(s)=>s.tiles.flatMap((k,i)=>k===null?[]:[i]);
const present=(tiles)=>(j)=>tiles[j]!==null;
const freeOf=(pos,tiles)=>{const n=neighbours(pos),there=present(tiles);return tiles.flatMap((k,i)=>k!==null&&openAt(n,there,i)?[i]:[]);};
export const free=(s,i)=>s.tiles[i]!==null&&openAt(neighbours(layout(s)),present(s.tiles),i);
export const freeTiles=(s)=>freeOf(layout(s),s.tiles);
export function pairs(s){const f=freeTiles(s),out=[];for(let a=0;a<f.length;a++)for(let b=a+1;b<f.length;b++)if(s.tiles[f[a]]===s.tiles[f[b]])out.push([f[a],f[b]]);return out;}

// ---------- Anordnung erzeugen ----------
function assignOnce(pos,positions,pairKinds,random){
  const n=neighbours(pos),left=new Set(positions),there=(j)=>left.has(j),tiles=Array(pos.length).fill(null),order=[];
  for(const kind of pairKinds){
    const open=[...left].filter((i)=>openAt(n,there,i)),options=[];for(let a=0;a<open.length;a++)for(let b=a+1;b<open.length;b++)options.push([open[a],open[b]]);
    // Danach müssen noch mindestens zwei Steine frei sein, sonst endet der Aufbau in einer Sackgasse
    const good=shuffle(options,random).find(([x,y])=>{left.delete(x);left.delete(y);const fine=!left.size||[...left].filter((i)=>openAt(n,there,i)).length>=2;left.add(x);left.add(y);return fine;});
    if(!good)return null;for(const i of good){tiles[i]=kind;left.delete(i);}order.push([...good]);
  }
  return {tiles,order};
}
function assign(pos,positions,pairKinds,random){for(let t=0;t<200;t++){const r=assignOnce(pos,positions,pairKinds,random);if(r)return r;}return null;}
const pairKindsFor=(count,kinds,random)=>shuffle(Array.from({length:count},(_,i)=>i%kinds),random);
const find=(difficulty,id)=>LEVELS.find((l)=>l.id===id&&(!difficulty||l.difficulty===difficulty))||LEVELS.find((l)=>l.difficulty===(difficulty||'normal'));
function deal(l,seed){const random=rng(seed),r=assign(l.tiles,l.tiles.map((_,i)=>i),pairKindsFor(l.tiles.length/2,kindsOf(l),random),random);if(!r)throw Error(l.id);return r;}
// Für Tests: die Reihenfolge, in der der Aufbau abgeräumt werden kann. Sie beweist die Lösbarkeit.
export const solution=({difficulty='normal',level:id,seed=1}={})=>deal(find(base(difficulty,seed).difficulty,id),seed).order;
export function create({difficulty='normal',level:id,seed=1,training=false,table=null}={}){
  const b=base(difficulty,seed),l=find(b.difficulty,id),{tiles}=deal(l,seed);
  const s={...b,level:l.id,table:Object.hasOwn(TABLES,table)?table:null,tiles,selected:0,picked:null,history:[],hints:0,direct:0,training:!!training,tip:null,shuffles:0,removed:0,notice:'',started:true};
  s.selected=freeTiles(s)[0];return s;
}

// ---------- Spielzüge ----------
const settle=(s)=>{s.notice=aliveOf(s).length&&!pairs(s).length?'stuck':'';if(!aliveOf(s).length)s.status='won';};
// Der Auswahlrahmen springt zum nächstgelegenen freien Stein
function moveCursor(s,from){const pos=layout(s),[,x,y]=pos[from],all=freeTiles(s);if(all.length)s.selected=all.reduce((a,b)=>Math.hypot(pos[b][1]-x,pos[b][2]-y)<Math.hypot(pos[a][1]-x,pos[a][2]-y)?b:a);}
export function press(s,i){
  if(!playable(s)||!integer(i,0,s.tiles.length-1)||!free(s,i))return false;s.selected=i;
  if(s.picked===null||s.picked!==i&&s.tiles[s.picked]!==s.tiles[i]){s.picked=i;return true;}
  if(s.picked===i){s.picked=null;return true;}
  s.history.push([s.picked,i,s.tiles[i]]);s.tiles[s.picked]=s.tiles[i]=null;s.picked=null;s.removed++;s.tip=null;settle(s);if(s.status==='playing')moveCursor(s,i);return true;
}
export function undo(s){
  if(s.paused&&s.status==='playing'||!s.history.length)return false;const [a,b,kind]=s.history.pop();
  s.tiles[a]=s.tiles[b]=kind;s.picked=null;s.tip=null;s.removed--;s.selected=b;s.status='playing';settle(s);return true;
}
// Mischt die übrigen Steine zu einer wieder lösbaren Anordnung. Danach beginnt der Verlauf neu, denn alte Plätze stimmen nicht mehr.
export function mix(s){
  if(!playable(s)||!shufflesLeft(s))return false;const alive=aliveOf(s),counts=new Map();alive.forEach((i)=>counts.set(s.tiles[i],(counts.get(s.tiles[i])||0)+1));
  const r=next(s.seed);s.seed=r.seed;const random=rng(s.seed^0x9e3779b9),made=assign(layout(s),alive,shuffle([...counts].flatMap(([k,n])=>Array(n/2).fill(k)),random),random);
  if(!made){s.notice='fixed';return true;} // Diese Restform lässt sich nicht mehr abbauen, egal wie gemischt wird
  s.tiles=made.tiles;s.picked=null;s.tip=null;s.history=[];s.shuffles++;s.notice='mixed';moveCursor(s,s.selected);return true;
}

// ---------- Hilfe ----------
// Sucht einen Weg bis zum letzten Stein: viele zufällige Partien, die sichere Züge sofort machen.
// Sicher ist ein Zug, wenn alle übrigen Steine eines Motivs gerade frei sind.
export function* search(pos,start,rounds=260){
  if(start.every((k)=>k===null))return [];const random=rng(start.reduce((h,k,i)=>Math.imul(h^(k===null?99:k)+i,16777619)>>>0,2166136261)),n=neighbours(pos);
  for(let round=0;round<rounds;round++){
    const tiles=[...start],there=present(tiles),moves=[];let rest=tiles.filter((k)=>k!==null).length;
    while(rest){
      const by=new Map();tiles.forEach((k,i)=>{if(k!==null&&openAt(n,there,i))by.set(k,[...(by.get(k)||[]),i]);});
      const left=new Map();for(const k of tiles)if(k!==null)left.set(k,(left.get(k)||0)+1);
      const options=[...by].filter(([,list])=>list.length>1);if(!options.length)break;
      const sure=options.find(([k,list])=>list.length===left.get(k));let pair;
      if(sure)pair=sure[1].slice(0,2);
      else{const all=options.flatMap(([,l])=>l.flatMap((a,x)=>l.slice(x+1).map((b)=>[a,b])));const weight=([a,b])=>1+[a,b].reduce((v,i)=>v+pos[i][0]*2+n.left[i].filter(there).length+n.right[i].filter(there).length,0);let sum=0;for(const p of all)sum+=weight(p)**2;let at=random()*sum;pair=all.find((p)=>(at-=weight(p)**2)<=0)||all[0];}
      moves.push(pair);tiles[pair[0]]=tiles[pair[1]]=null;rest-=2;
    }
    if(!rest)return moves;yield;
  }
  return null;
}
export const signature=(s)=>JSON.stringify([s.tiles,s.shuffles]);
export function* think(s){
  const pos=layout(s),now=yield* search(pos,s.tiles);
  if(now?.length){const [a,b]=now[0],before=freeTiles(s).length,tiles=[...s.tiles];tiles[a]=tiles[b]=null;return {tech:'pair',a,b,gain:Math.max(0,freeOf(pos,tiles).length-before+2)};}
  // Rückwärts durch den Verlauf, bis wieder ein Weg gefunden ist
  const tiles=[...s.tiles];for(let i=s.history.length-1,n=1;i>=0;i--,n++){const [a,b,k]=s.history[i];tiles[a]=tiles[b]=k;if((yield* search(pos,tiles,120)))return {tech:'back',count:n,left:s.history.length};}
  return null;
}
const settled=(s)=>(t)=>t.tech==='pair'?s.tiles[t.a]===null||s.tiles[t.b]===null:s.history.length!==t.left;
export const hint=(s,plan)=>playable(s)&&askHelp(s,limits(s),{find:()=>plan,settled:settled(s),wins:(t)=>t.tech==='pair'&&s.removed+1===s.tiles.length/2});
export const explain=(s)=>{if(!playable(s)||s.tip?.stage!==1)return false;s.tip.stage=2;return true;};
export const reveal=(s,plan)=>playable(s)&&revealHelp(s,limits(s),()=>{if(!plan)return false;if(plan.tech==='back'){for(let i=0;i<plan.count;i++)undo(s);return true;}s.picked=null;return press(s,plan.a)&&press(s,plan.b);});
export const medal=(s)=>Math.min(helpMedal(s),s.shuffles?2:3);
export const tick=(s,ms)=>{clock(s,ms);return false;};

const FIRST={easy:'pyramide',normal:'bruecke',hard:'turm'};
export function restore(x){
  if(!validBase(x))return null;
  // Vor 3.45.0: kein Level, selected war der gewählte Stein, und bei einer Sackgasse mischte das Spiel selbst
  const old=x.level===undefined,d=old?{...x,level:FIRST[x.difficulty],picked:x.selected,selected:0,table:null,direct:0,history:x.shuffles?[]:x.history,status:x.status==='lost'?'playing':x.status}:x;
  const l=LEVELS.find((v)=>v.id===d.level&&v.difficulty===d.difficulty);if(!l||d.status==='lost')return null;const n=l.tiles.length,kind=(k)=>integer(k,0,KINDS-1);
  if(!Array.isArray(d.tiles)||d.tiles.length!==n||!d.tiles.every((k)=>k===null||kind(k)))return null;
  const counts=new Map();for(const k of d.tiles)if(k!==null)counts.set(k,(counts.get(k)||0)+1);if([...counts.values()].some((c)=>c%2))return null;
  const left=d.tiles.filter((k)=>k!==null).length;if(!integer(d.removed,0,n/2)||d.removed!==(n-left)/2||!integer(d.shuffles,0,1e6)||(d.status==='won')!==!left)return null;
  if(!Array.isArray(d.history)||d.history.length>d.removed||!d.history.every((h)=>Array.isArray(h)&&h.length>=3&&h.length<=4&&integer(h[0],0,n-1)&&integer(h[1],0,n-1)&&h[0]!==h[1]&&kind(h[2])&&d.tiles[h[0]]===null&&d.tiles[h[1]]===null)||new Set(d.history.flatMap((h)=>[h[0],h[1]])).size!==2*d.history.length)return null;
  if(!integer(d.selected,0,n-1)||d.picked!==null&&(!integer(d.picked,0,n-1)||d.tiles[d.picked]===null)||d.table!==null&&!Object.hasOwn(TABLES,d.table))return null;
  const help=restoreHelp(d,(t)=>t.tech==='pair'?integer(t.a,0,n-1)&&integer(t.b,0,n-1)&&integer(t.gain,0,n):t.tech==='back'&&integer(t.count,1,n)&&integer(t.left,1,n));if(!help)return null;
  const s={...restoreBase(d),level:l.id,table:d.table,tiles:[...d.tiles],selected:d.selected,picked:d.picked,history:d.history.map((h)=>h.slice(0,3)),...help,shuffles:d.shuffles,removed:d.removed,notice:''};
  if(left){s.notice=pairs(s).length?'':'stuck';if(!free(s,s.selected))moveCursor(s,s.selected);}return s;
}
