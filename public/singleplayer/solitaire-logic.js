// Solitär (Klondike): sieben Reihen, Vorrat und Ablage, vier Fundamente. Karten sind "Rang+Farbe", z. B. "Td" (Karo-Zehn).
import {base,validBase,restoreBase,playable,clock,integer} from './puzzle-base.js';
import {rng,shuffle} from './random.js';
import {ask as askHelp,reveal as revealHelp,restoreHelp,medal as helpMedal} from './hints.js';
import {LEVELS,CHAPTERS} from './solitaire-levels.js';
import {solve} from './solitaire-solver.js';
export {LEVELS,CHAPTERS};
export const RANKS='A23456789TJQK',SUITS='cdhs';
// leicht: eine Karte ziehen; mittel: drei Karten; schwer: drei Karten und höchstens drei Durchgänge durch den Vorrat
export const DIFFICULTIES={easy:{draw:1,passes:Infinity},normal:{draw:3,passes:Infinity},hard:{draw:3,passes:3}};
export const HISTORY=80;
export const LOOKS=['salon','library','garden','train','tower'],BACKS=['lattice','waves','stars','leaves'],FACES=['classic','bold'];
const HELP={salon:{hints:5,direct:2},library:{hints:5,direct:2},garden:{hints:4,direct:2},train:{hints:4,direct:1},tower:{hints:3,direct:1}},FREE={hints:8,direct:4};
export const level=s=>LEVELS.find(l=>l.id===s.level)||null;
// draw Karten auf einmal, passes Durchgänge durch den Vorrat, limit höchstens erlaubte Züge (0 = beliebig)
const rules=s=>level(s)||DIFFICULTIES[s.difficulty];
export const deck=()=>[...SUITS].flatMap(s=>[...RANKS].map(r=>r+s));
export const rankOf=c=>RANKS.indexOf(c[0]);
export const red=c=>c[1]==='d'||c[1]==='h';
const snapshot=s=>({tableau:s.tableau.map(p=>p.map(x=>({...x}))),stock:[...s.stock],waste:[...s.waste],foundations:s.foundations.map(f=>[...f]),moves:s.moves,passes:s.passes});
export function create({difficulty='normal',seed=1,level:id,training=false}={}){
  const l=LEVELS.find(x=>x.id===id);if(l)seed=l.seed;
  const b=base(l?.difficulty||difficulty,seed),cards=shuffle(deck(),rng(seed)),tableau=[];let at=0;
  for(let i=0;i<7;i++){tableau.push(Array.from({length:i+1},(_,j)=>({c:cards[at++],up:j===i})));}
  return {...b,level:l?.id||null,tableau,stock:cards.slice(at),waste:[],foundations:[[],[],[],[]],moves:0,passes:0,undone:0,history:[],started:true,selected:1,look:null,back:null,face:null,hints:0,direct:0,training:!!training,tip:null};
}
const top=pile=>pile[pile.length-1];
export const drawCount=s=>rules(s).draw;
const push=s=>{s.history.push(snapshot(s));if(s.history.length>HISTORY)s.history.shift();s.tip=null;};
const spent=s=>!!rules(s).limit&&s.moves>=rules(s).limit,home=s=>s.foundations.every(f=>f.length===13);
const settle=s=>{s.moves++;s.status=home(s)?'won':spent(s)?'lost':'playing';return true;};
export function draw(s){
  if(!playable(s))return false;
  if(s.stock.length){push(s);for(let i=0;i<drawCount(s)&&s.stock.length;i++)s.waste.push(s.stock.pop());return settle(s);}
  if(!s.waste.length||redealsLeft(s)<=0)return false;
  push(s);s.stock=s.waste.reverse();s.waste=[];s.passes++;return settle(s);
}
export const redealsLeft=s=>{const p=rules(s).passes;return p===Infinity?Infinity:Math.max(0,p-1-s.passes);};
const canOnFoundation=(s,c)=>{const f=s.foundations[SUITS.indexOf(c[1])];return f.length===rankOf(c);};
const canOnTableau=(s,c,col)=>{const p=s.tableau[col],t=top(p);return t?t.up&&rankOf(t.c)===rankOf(c)+1&&red(t.c)!==red(c):rankOf(c)===12;};
// Quelle: { k:'waste' } | { k:'tab', col, index } | { k:'found', suit }. Ziel: { k:'tab', col } | { k:'found' } (Fundament der Kartenfarbe).
export function cardsAt(s,from){
  if(from.k==='waste')return s.waste.length?[top(s.waste)]:[];
  if(from.k==='found'){const f=s.foundations[from.suit];return f.length?[top(f)]:[];}
  const p=s.tableau[from.col];if(!p||!integer(from.index,0,p.length-1)||!p[from.index].up)return [];
  return p.slice(from.index).map(x=>x.c);
}
export function canMove(s,from,to){
  const cards=cardsAt(s,from);if(!cards.length)return false;
  if(to.k==='found')return cards.length===1&&canOnFoundation(s,cards[0])&&!(from.k==='found');
  if(to.k==='tab'&&integer(to.col,0,6)){if(from.k==='tab'&&from.col===to.col)return false;return canOnTableau(s,cards[0],to.col);}
  return false;
}
export function move(s,from,to){
  if(!playable(s)||!canMove(s,from,to))return false;
  push(s);const cards=cardsAt(s,from);
  if(from.k==='waste')s.waste.pop();else if(from.k==='found')s.foundations[from.suit].pop();else{const p=s.tableau[from.col];p.splice(from.index);const t=top(p);if(t&&!t.up)t.up=true;}
  if(to.k==='found')s.foundations[SUITS.indexOf(cards[0][1])].push(cards[0]);else s.tableau[to.col].push(...cards.map(c=>({c,up:true})));
  return settle(s);
}
export function undo(s){if(s.paused&&s.status==='playing'||!s.history.length||s.status==='won')return false;Object.assign(s,s.history.pop());s.undone++;s.status='playing';s.tip=null;return true;}
// Hinweise kommen vom Löser. Er kennt auch die verdeckten Karten, zeigt aber nur den nächsten Zug.
export const limits=s=>s.training?null:HELP[level(s)?.chapter]||FREE;
export const medal=s=>{const m=helpMedal(s),l=level(s);return m&&l&&s.moves>l.gold?Math.min(m,s.moves>l.silver?1:2):m;};
export const signature=s=>`${s.moves}|${s.undone}`;
/** Weg bis zum Sieg als Zugfolge. Mit Zuggrenze zählt auch die Länge, dann helfen mehrere Suchen mit verschiedenem Gewicht. */
export function* search(s,nodes=15000){
  const {draw:count,limit}=rules(s);let way=null;
  for(const weight of limit?[1,.35,1.6,.7]:[.35]){way=yield* solve(s,{draw:count,redeals:redealsLeft(s)},{nodes,weight,left:limit?limit-s.moves:Infinity});if(way)break;}
  return way;
}
// Geht es von hier weiter? Sonst: Wie weit zurück gab es noch einen Weg?
export function* think(s){
  const way=yield* search(s,15000);if(way?.length)return {tech:'move',...way[0],rest:way.length};
  const n=s.history.length;for(let back=1;back<=n;back=back<n&&back*2>n?n:back*2){const old={...s,...s.history[n-back]},p=yield* search(old,6000);if(p?.length)return {tech:'back',count:back};}
  return null;
}
export const hint=(s,plan)=>playable(s)&&askHelp(s,limits(s),{find:()=>plan,settled:()=>false,wins:(t)=>t.tech==='move'&&t.rest===1});
export const explain=s=>{if(!playable(s)||s.tip?.stage!==1)return false;s.tip.stage=2;return true;};
export const reveal=(s,plan)=>playable(s)&&revealHelp(s,limits(s),()=>{if(!plan)return false;if(plan.tech==='back'){for(let i=0;i<plan.count;i++)undo(s);return true;}return plan.draw?draw(s):move(s,plan.from,plan.to);});
/** Alle Ziele, auf die eine Auswahl gelegt werden darf */
export const targets=(s,from)=>[...cardsAt(s,from).length===1&&canMove(s,from,{k:'found'})?[{k:'found'}]:[],...[0,1,2,3,4,5,6].filter(col=>canMove(s,from,{k:'tab',col})).map(col=>({k:'tab',col}))];
// Automatisches Ablegen: möglich, wenn alle Karten aufgedeckt sind und der Vorrat leer ist
export const canAutoFinish=s=>s.status==='playing'&&!s.stock.length&&s.tableau.every(p=>p.every(x=>x.up));
export function autoSource(s){
  if(!playable(s))return null;
  const sources=[];if(s.waste.length)sources.push({k:'waste'});s.tableau.forEach((p,col)=>{if(p.length)sources.push({k:'tab',col,index:p.length-1});});
  return sources.find(from=>canMove(s,from,{k:'found'}))??null;
}
export function autoStep(s){const from=autoSource(s);return from?move(s,from,{k:'found'}):false;}
export function autoFinish(s){let n=0;while(canAutoFinish(s)&&autoStep(s)&&n++<60);return n;}
export const tick=(s,ms)=>{clock(s,ms);return false;};
const validCard=c=>typeof c==='string'&&c.length===2&&RANKS.includes(c[0])&&SUITS.includes(c[1]);
function validLayout(x){
  if(!Array.isArray(x.tableau)||x.tableau.length!==7||!Array.isArray(x.stock)||!Array.isArray(x.waste)||!Array.isArray(x.foundations)||x.foundations.length!==4)return false;
  const all=[...x.stock,...x.waste];
  for(const p of x.tableau){if(!Array.isArray(p)||p.length>30)return false;let up=false;for(const e of p){if(!e||!validCard(e.c)||typeof e.up!=='boolean')return false;if(up&&!e.up)return false;up=up||e.up;all.push(e.c);}}
  for(let i=0;i<4;i++){const f=x.foundations[i];if(!Array.isArray(f)||f.length>13)return false;for(let j=0;j<f.length;j++){if(f[j]!==RANKS[j]+SUITS[i])return false;all.push(f[j]);}}
  return all.length===52&&all.every(validCard)&&new Set(all).size===52;
}
export function restore(x){
  // Vor 3.47.0 gab es keine Aufgaben, Hilfe war unbegrenzt
  if(x&&x.level===undefined)x={...x,level:null,undone:0,selected:1,look:null,back:null,face:null,hints:0,direct:0,training:false,tip:null};
  const l=LEVELS.find(v=>v.id===x?.level);if(!x||x.level!==null&&(!l||x.difficulty!==l.difficulty||x.seed!==l.seed)||[[x.look,LOOKS],[x.back,BACKS],[x.face,FACES]].some(([v,all])=>v!==null&&!all.includes(v))||!integer(x.undone,0,1e6)||!integer(x.selected,0,999))return null;
  if(!validBase(x)||!validLayout(x)||!integer(x.moves,0,1e6)||!integer(x.passes,0,1e6)||!Array.isArray(x.history)||x.history.length>HISTORY||!x.history.every(h=>validLayout(h)&&integer(h.moves,0,1e6)&&integer(h.passes,0,1e6)))return null;
  if((x.status==='won')!==home(x)||x.status!=='won'&&(x.status==='lost')!==spent(x))return null;
  const place=(p,to)=>p&&(p.k==='waste'&&!to||p.k==='found'&&(to||integer(p.suit,0,3))||p.k==='tab'&&integer(p.col,0,6)&&(to||integer(p.index,0,29)));
  const help=restoreHelp(x,t=>t.tech==='back'?integer(t.count,1,HISTORY):t.tech==='move'&&(t.draw===true||place(t.from)&&place(t.to,true)));if(!help)return null;
  const copy=h=>({tableau:h.tableau.map(p=>p.map(e=>({c:e.c,up:e.up}))),stock:[...h.stock],waste:[...h.waste],foundations:h.foundations.map(f=>[...f]),moves:h.moves,passes:h.passes});
  return {...restoreBase(x),level:x.level,...copy(x),undone:x.undone,selected:x.selected,look:x.look,back:x.back,face:x.face,history:x.history.map(copy),...help};
}
