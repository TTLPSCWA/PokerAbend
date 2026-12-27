// Block-Puzzle: drei angebotene Formen auf ein Raster setzen, volle Reihen und Spalten verschwinden. Formen werden nicht gedreht.
import {base,validBase,restoreBase,playable,clock,integer} from './puzzle-base.js';
import {next} from './random.js';
import {ask,reveal as resolve,trial,medal as helpMedal,restoreHelp} from './hints.js';
import {LEVELS,CHAPTERS} from './blockpuzzle-levels.js';
import {SHAPES,extent} from './blockpuzzle-shapes.js';
import {search} from './blockpuzzle-plan.js';
export {LEVELS,CHAPTERS,SHAPES,extent};
export const DIFFICULTIES={easy:{size:10,pool:'small'},normal:{size:10,pool:'normal'},hard:{size:8,pool:'all'}};
export const HISTORY=30,UNDOS=3;
// Felder: 0 leer, 1–6 Blockfarbe, 7 gesprungener Stein, 8 Stein, 9 Kristall. Ein Stein zählt als belegt und zerfällt erst beim zweiten Räumen.
export const CRACKED=7,STONE=8,GEM=9;
export const LOOKS=['wood','tile','glass','stone','metal'];
const HELP={wood:{hints:5,direct:2},tile:{hints:5,direct:2},glass:{hints:4,direct:1},stone:{hints:4,direct:1},metal:{hints:3,direct:1}},FREE={hints:8,direct:4};
const POOLS={small:SHAPES.map((s,i)=>s.length<=4?i:-1).filter(i=>i>=0),normal:SHAPES.map((s,i)=>s.length<=5&&i!==19&&i!==20?i:-1).filter(i=>i>=0),all:SHAPES.map((_,i)=>i)};
export const level=s=>LEVELS.find(l=>l.id===s.level)||null;
const field=s=>level(s)||DIFFICULTIES[s.difficulty];
export const size=s=>field(s).size;
export const colorOf=id=>1+id%6;
function deal(s){const pool=POOLS[field(s).pool];s.pieces=[0,1,2].map(()=>{const r=next(s.seed);s.seed=r.seed;return pool[Math.floor(r.value*pool.length)];});}
export function create({difficulty='normal',seed=1,level:id,training=false}={}){
  const l=LEVELS.find(x=>x.id===id),b=base(l?.difficulty||difficulty,seed),s={...b,level:l?.id||null,grid:[],pieces:[],score:0,combo:0,placed:0,lines:0,big:0,chain:0,undone:0,history:[],lastCleared:[],selected:0,look:null,hints:0,direct:0,training:!!training,tip:null};
  s.grid=l?[...l.start]:Array(size(s)**2).fill(0);deal(s);s.started=true;return s;
}
/** Stand des Ziels: {have, need}, im freien Spiel null */
export function toGoal(s){
  const g=level(s)?.goal;if(!g)return null;
  const rest=v=>s.grid.filter(x=>x===v||v===STONE&&x===CRACKED).length;
  return {need:g.need,have:Math.min(g.need,{lines:()=>s.lines,score:()=>s.score,gems:()=>g.need-rest(GEM),stones:()=>g.need-rest(STONE),multi:()=>s.big,chain:()=>s.chain}[g.kind]())};
}
const reached=s=>{const g=toGoal(s);return !!g&&g.have>=g.need;};
const full=s=>!s.pieces.some(p=>p!==null&&fitsAnywhere(s,p)),spent=s=>!!level(s)?.limit&&s.placed>=level(s).limit;
export function canPlace(s,id,row,col){const n=size(s);return integer(id,0,SHAPES.length-1)&&SHAPES[id].every(([r,c])=>{const y=row+r,x=col+c;return y>=0&&x>=0&&y<n&&x<n&&!s.grid[y*n+x];});}
export const fitsAnywhere=(s,id)=>{const n=size(s);for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(canPlace(s,id,r,c))return true;return false;};
const KEYS=['score','combo','placed','seed','lines','big','chain'];
const snapshot=s=>({grid:[...s.grid],pieces:[...s.pieces],...Object.fromEntries(KEYS.map(k=>[k,s[k]]))});
function fullLines(grid, n) {
  const lines = [];
  for (let i = 0; i < n; i++) {
    let row = true, col = true;
    for (let j = 0; j < n && (row || col); j++) {
      row = row && Boolean(grid[i * n + j]);
      col = col && Boolean(grid[j * n + i]);
    }
    if (row) lines.push(['r', i]);
    if (col) lines.push(['c', i]);
  }
  return lines;
}
/** Was ein Zug räumen würde: Felder und Zahl der Linien. Dient auch der Vorschau. */
export function outcome(s,id,row,col){
  const n=size(s),grid=[...s.grid];for(const [r,c]of SHAPES[id])grid[(row+r)*n+col+c]=colorOf(id);
  const lines=fullLines(grid,n),clear=new Set();for(const [k,i]of lines)for(let j=0;j<n;j++)clear.add(k==='r'?i*n+j:j*n+i);
  return {grid,lines:lines.length,clear:[...clear]};
}
export function place(s,piece,row,col){
  if(!playable(s)||!integer(piece,0,2)||s.pieces[piece]===null||!canPlace(s,s.pieces[piece],row,col))return false;
  s.history.push(snapshot(s));if(s.history.length>HISTORY)s.history.shift();
  const id=s.pieces[piece],{grid,lines,clear}=outcome(s,id,row,col);for(const i of clear)grid[i]=grid[i]===STONE?CRACKED:0;
  s.grid=grid;s.lastCleared=clear;s.score+=SHAPES[id].length+(lines?10*lines*lines+5*s.combo:0);s.combo=lines?s.combo+1:0;s.placed++;s.lines+=lines;s.chain=Math.max(s.chain,s.combo);
  const g=level(s)?.goal;if(g?.kind==='multi'&&lines>=g.k)s.big++;
  s.pieces[piece]=null;if(s.pieces.every(p=>p===null))deal(s);
  if(reached(s))s.status='won';else if(full(s)||spent(s))s.status='lost';
  if(s.tip)s.tip=null;return true;
}
// In Aufgaben sind drei Rücknahmen erlaubt, im freien Spiel und im Training alle gespeicherten
export const undosLeft=s=>s.level&&!s.training?Math.min(s.history.length,Math.max(0,UNDOS-s.undone)):s.history.length;
export function undo(s){if(s.paused&&s.status==='playing'||!undosLeft(s)||s.status==='won')return false;Object.assign(s,s.history.pop());s.undone++;s.status='playing';s.lastCleared=[];s.tip=null;return true;}
export const limits=s=>s.training?null:HELP[level(s)?.chapter]||FREE;
export const medal=s=>{const m=helpMedal(s),l=level(s);return m&&l&&s.placed>l.gold?Math.min(m,s.placed>l.silver?1:2):m;};
/** Bester nächster Zug: {piece,row,col,lines,gems,stones} oder null */
export const plan=(s,width)=>search(s,size(s),level(s)?.goal,width);
export const hint=s=>playable(s)&&ask(s,limits(s),{find:()=>plan(s),settled:()=>false,wins:(t)=>trial(s,(c)=>place(c,t.piece,t.row,t.col))});
export function explain(s){if(!playable(s)||s.tip?.stage!==1)return false;s.tip.stage=2;return true;}
export function reveal(s){return playable(s)&&resolve(s,limits(s),()=>{const t=s.tip||plan(s);return !!t&&place(s,t.piece,t.row,t.col);});}
export const tick=(s,ms)=>{clock(s,ms);return false;};
const count=v=>integer(v,0,1e9);
export function restore(x){
  if(!validBase(x))return null;
  // Vor 3.47.0 gab es weder Aufgaben noch Farben, Hilfe war unbegrenzt
  const old=x.level===undefined,more=h=>h&&{lines:0,big:0,chain:0,...h},d=old?{...more(x),level:null,undone:0,selected:0,look:null,hints:0,direct:0,training:false,tip:null,history:Array.isArray(x.history)?x.history.map(more):null}:x;
  const l=LEVELS.find(v=>v.id===d.level);if(d.level!==null&&(!l||l.difficulty!==d.difficulty)||d.look!==null&&!LOOKS.includes(d.look))return null;
  const n=(l||DIFFICULTIES[d.difficulty]).size,cell=v=>l?integer(v,0,9):integer(v,0,6);
  const valid=h=>h&&Array.isArray(h.grid)&&h.grid.length===n*n&&h.grid.every(cell)&&Array.isArray(h.pieces)&&h.pieces.length===3&&h.pieces.every(p=>p===null||integer(p,0,SHAPES.length-1))&&KEYS.every(k=>k==='seed'?integer(h.seed,0,4294967295):count(h[k]));
  if(!valid(d)||!Array.isArray(d.history)||d.history.length>HISTORY||!d.history.every(valid)||!Array.isArray(d.lastCleared)||!d.lastCleared.every(v=>integer(v,0,n*n-1))||!integer(d.selected,0,n*n-1)||!count(d.undone))return null;
  const s={...restoreBase(d),level:d.level,...snapshot(d),undone:d.undone,history:d.history.map(snapshot),lastCleared:[...d.lastCleared],selected:d.selected,look:d.look};
  const help=restoreHelp(d,t=>integer(t.piece,0,2)&&s.pieces[t.piece]!==null&&canPlace(s,s.pieces[t.piece],t.row,t.col));if(!help)return null;
  if((s.status==='won')!==reached(s)||s.status!=='won'&&(s.status==='lost')!==(full(s)||spent(s)))return null;
  return Object.assign(s,help);
}
