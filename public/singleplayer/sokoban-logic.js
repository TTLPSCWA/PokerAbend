import {base,validBase,restoreBase,playable,clock,indices,integer} from './puzzle-base.js';
import {ask as askHelp,reveal as revealHelp,trial,restoreHelp} from './hints.js';
import {search,walk} from './sokoban-solver.js';
import {HALLS} from './sokoban-levels.js';
export const DIFFICULTIES={easy:1,normal:3,hard:4};
export const HELP={easy:{hints:5,direct:2},normal:{hints:5,direct:2},hard:{hints:4,direct:1}};
// Fünf Welten zu je 20 Lagern. Die sechs ältesten Lager behalten ihre ID und stehen vorn.
export const WORLDS={harbor:'easy',garden:'normal',kiln:'normal',ice:'hard',stars:'hard'};
const MAX_UNDO=400;
export const DIRECTIONS={up:[0,-1],right:[1,0],down:[0,1],left:[-1,0]};
const designs=[
 ['first','harbor',1,['#######','#  .  #','#  $  #','# @   #','#######']],
 ['corner','harbor',3,['#######','#     #','# .$. #','#  $  #','#  @  #','#######']],
 ['courtyard','garden',7,['########','#  . . #','#      #','#  $$  #','#  $ . #','# @    #','#      #','########']],
 ['wings','kiln',7,['#########','# . # . #','#   #   #','# $   $ #','#   $   #','# . # @ #','#   #   #','#########']],
 ['pillars','ice',8,['#########','#.  #  .#','# $ # $ #','#   #   #','### @ ###','#   #   #','# $ # $ #','#.  #  .#','#########']],
 ['workshop','ice',8,['#########','#  .#.  #','# $ # $ #','#   #   #','### @ ###','#   #   #','# $ # $ #','#  .#.  #','#########']],
];
export function parse(rows){const width=rows[0]?.length,height=rows.length;if(!integer(width,3,20)||!integer(height,3,20)||!rows.every(r=>r.length===width&&/^[# .$@*+]+$/.test(r)))throw Error('Invalid warehouse');let player=-1;const walls=[],goals=[],crates=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const at=y*width+x,c=rows[y][x];if((x===0||y===0||x===width-1||y===height-1)&&c!=='#')throw Error('Open boundary');if(c==='#')walls.push(at);if('.+*'.includes(c))goals.push(at);if('$*'.includes(c))crates.push(at);if('@+'.includes(c)){if(player>=0)throw Error('Two workers');player=at;}}
 if(player<0||!goals.length||goals.length!==crates.length)throw Error('Missing worker/crate/goal');return {width,height,walls,goals,crates,player};}
const two=(n)=>String(n).padStart(2,'0');
export const LEVELS=Object.entries(WORLDS).flatMap(([world,difficulty])=>[
 ...designs.filter((d)=>d[1]===world).map(([id,,par,rows])=>({id,par,rows})),
 ...HALLS[world].map((line,i)=>{const [par,rows]=line.split(' ');return {id:`sok-${world}-${two(i+1)}`,par:Number(par),rows:rows.replaceAll('-',' ').split('|')};}),
].map(({id,par,rows},i)=>({id,world,difficulty,par,number:i+1,...parse(rows)})));
export const level=s=>LEVELS.find(l=>l.id===s.level);
export function destination(l,i,direction){const d=DIRECTIONS[direction];if(!d)return -1;const x=i%l.width+d[0],y=Math.floor(i/l.width)+d[1];return x<0||y<0||x>=l.width||y>=l.height?-1:y*l.width+x;}
export function legal(l,player,crates,dir){const to=destination(l,player,dir);if(to<0||l.walls.includes(to))return null;const next=[...crates],at=next.indexOf(to);if(at>=0){const beyond=destination(l,to,dir);if(beyond<0||l.walls.includes(beyond)||next.includes(beyond))return null;next[at]=beyond;}return {player:to,crates:next.sort((a,b)=>a-b),push:at>=0};}
export const complete=(s)=>s.crates.every(i=>level(s).goals.includes(i));
export function create({difficulty='normal',level:id,seed=1,training=false}={}){const b=base(difficulty,seed),l=LEVELS.find(l=>l.id===id&&l.difficulty===b.difficulty)||LEVELS.find(l=>l.difficulty===b.difficulty);return {...b,level:l.id,player:l.player,crates:[...l.crates].sort((a,b)=>a-b),moves:0,pushes:0,hints:0,direct:0,training:!!training,tip:null,undo:[]};}
const snapshot=s=>({player:s.player,crates:[...s.crates],moves:s.moves,pushes:s.pushes});
export function move(s,dir){if(!playable(s))return false;const next=legal(level(s),s.player,s.crates,dir);if(!next)return false;s.undo.push(snapshot(s));if(s.undo.length>MAX_UNDO)s.undo.shift();s.player=next.player;s.crates=next.crates;s.moves++;s.pushes+=Number(next.push);if(next.push)s.tip=null;s.started=true;if(complete(s))s.status='won';return true;}
export function undo(s){if(!s.undo.length||s.paused&&s.status==='playing')return false;const at=s.pushes;Object.assign(s,s.undo.pop(),{status:'playing',paused:false});if(s.pushes!==at)s.tip=null;return true;}
export function tick(s,ms){clock(s,ms);return false;}
export function restore(x){if(!validBase(x)||x.status==='lost')return null;const l=level(x);if(!l||l.difficulty!==x.difficulty||!Array.isArray(x.undo)||x.undo.length>MAX_UNDO)return null;
 const valid=a=>a&&integer(a.player,0,l.width*l.height-1)&&!l.walls.includes(a.player)&&indices(a.crates,l.width*l.height)&&a.crates.length===l.goals.length&&!a.crates.includes(a.player)&&!a.crates.some(i=>l.walls.includes(i))&&integer(a.moves,0,1e9)&&integer(a.pushes,0,a.moves);
 if(!valid(x)||!x.undo.every(valid)||(x.status==='won')!==complete(x)||!x.started&&(x.elapsedMs||x.moves||x.undo.length||x.player!==l.player||JSON.stringify(x.crates)!==JSON.stringify([...l.crates].sort((a,b)=>a-b))))return null;
 const chain=[...x.undo,x];for(let i=1;i<chain.length;i++){const a=chain[i-1],b=chain[i];if(!Object.keys(DIRECTIONS).some(d=>{const n=legal(l,a.player,a.crates,d);return n&&n.player===b.player&&JSON.stringify(n.crates)===JSON.stringify(b.crates)&&a.moves+1===b.moves&&a.pushes+Number(n.push)===b.pushes;}))return null;}
 // Ältere Spielstände kannten noch keine Hilfe
 const size=l.width*l.height,help=restoreHelp({...x,hints:x.hints??0,direct:x.direct??0},(t)=>t.tech==='back'?integer(t.count,1,MAX_UNDO):t.tech==='push'&&integer(t.at,0,size-1)&&Object.hasOwn(DIRECTIONS,t.dir)&&integer(t.count,1,20));
 return help&&{...restoreBase(x),level:l.id,...snapshot(x),...help,undo:x.undo.map(snapshot)};}
// Bis vor den letzten Schub zurück, samt der Schritte danach
export function undoPush(s){const at=s.pushes;if(!undo(s))return false;while(s.pushes===at&&s.undo.length)undo(s);return true;}
// Zurück an den Anfang. Zeit und verbrauchte Hilfen bleiben, der Verlauf beginnt neu.
export function reset(s){if(!playable(s)||!s.undo.length)return false;const l=level(s);Object.assign(s,{player:l.player,crates:[...l.crates].sort((a,b)=>a-b),moves:0,pushes:0,undo:[],tip:null});return true;}
// Läuft zu einem Feld. Steht dort eine Kiste direkt neben der Figur, wird sie geschoben.
export function go(s,i){
 if(!playable(s))return false;const l=level(s),near=Object.keys(DIRECTIONS).find((d)=>destination(l,s.player,d)===i);if(near)return move(s,near);
 const path=walk(l,s.player,s.crates,i);if(!path?.length)return false;
 for(const to of path)move(s,Object.keys(DIRECTIONS).find((d)=>destination(l,s.player,d)===to));return true;}
// ---------- Hilfe ----------
export const limits=(s)=>s.training?null:HELP[s.difficulty];
const named=(l,d)=>({[-1]:'left',1:'right',[-l.width]:'up',[l.width]:'down'})[d];
// Sucht von der jetzigen Stellung aus. Geht nichts mehr, ermittelt es, wie viele Schübe zurück das Lager noch lösbar war.
// Was einmal unlösbar ist, bleibt es bei jedem weiteren Zug. Deshalb genügt eine Halbierungssuche.
export const signature=(s)=>JSON.stringify([s.player,s.crates]);
export function* think(s){
 const l=level(s),now=yield* search(l,s);if(now.exhausted)return null;
 if(now.solution){const [first]=now.solution;let count=0,at=first.at;while(now.solution[count]?.at===at&&now.solution[count].d===first.d){count++;at+=first.d;}return {tech:'push',at:first.at,dir:named(l,first.d),count};}
 const before=[...s.undo,s].filter((x,i,all)=>i<all.length-1&&all[i+1].pushes>x.pushes);let low=0,high=before.length;
 while(low<high){const mid=low+high>>1,r=yield* search(l,before[mid]);if(r.exhausted)return null;if(r.solution)low=mid+1;else high=mid;}
 return low?{tech:'back',count:before.length-low+1}:null;}
const finish=(run)=>{let step;do step=run.next();while(!step.done);return step.value;};
// Führt einen empfohlenen Schub aus, bei Bedarf mit dem Weg hinter die Kiste
function follow(s,p){
 const behind=destination(level(s),p.at,{up:'down',down:'up',left:'right',right:'left'}[p.dir]);if(s.player!==behind)go(s,behind);
 for(let i=0;i<p.count;i++)move(s,p.dir);return true;}
export function hint(s,plan){return playable(s)&&askHelp(s,limits(s),{find:()=>{const p=plan===undefined?finish(think(s)):plan;return p&&{...p,since:s.pushes};},settled:(t)=>t.since!==s.pushes,wins:(t)=>t.tech==='push'&&trial(s,(c)=>follow(c,t))});}
export function explain(s){if(!playable(s)||s.tip?.stage!==1)return false;s.tip.stage=2;return true;}
export function reveal(s,plan){
 if(!playable(s))return false;const p=plan===undefined?finish(think(s)):plan;
 return revealHelp(s,limits(s),()=>{
  if(!p)return false;if(p.tech==='back'){for(let i=0;i<p.count;i++)undoPush(s);return true;}
  return follow(s,p);});}
