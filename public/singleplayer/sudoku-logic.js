import {rng,shuffle,integer} from './random.js';
import {ALL,box,bits,TECHNIQUES,PEERS,candidatesOf,findStep,grade} from './sudoku-solver.js';
import {ask as askHelp,reveal as revealHelp,restoreHelp} from './hints.js';
export {box};
// tier: schwerstes nötiges Verfahren (siehe sudoku-solver.js), clues: Mindestzahl der Vorgaben, dazu das Hilfebudget
export const DIFFICULTIES={
  beginner:{tier:1,clues:40,hints:12,direct:4},easy:{tier:2,clues:33,hints:10,direct:3},medium:{tier:3,clues:27,hints:5,direct:2},
  hard:{tier:4,clues:26,hints:3,direct:1},expert:{tier:5,clues:25,hints:1,direct:0},master:{tier:6,clues:24,hints:0,direct:0},
};
export const peers=(a,b)=>Math.floor(a/9)===Math.floor(b/9)||a%9===b%9||box(a)===box(b);
const validArray=(a)=>Array.isArray(a)&&a.length===81&&a.every((v)=>integer(v,0,9));
export function candidates(grid,index){
  if(!validArray(grid)||!integer(index,0,80)||grid[index])return 0;
  let used=0;for(let j=0;j<81;j++)if(peers(index,j)&&grid[j])used|=1<<(grid[j]-1);return ALL&~used;
}
export function conflicts(grid){
  if(!validArray(grid))return [];
  return grid.map((v,i)=>v&&grid.some((w,j)=>j!==i&&w===v&&peers(i,j))?i:-1).filter((i)=>i>=0);
}
export function solve(grid,limit=2){
  if(!validArray(grid)||conflicts(grid).length)return {count:0,solution:null};
  const a=[...grid],rows=Array(9).fill(0),cols=Array(9).fill(0),boxes=Array(9).fill(0);let count=0,solution=null,nodes=0,aborted=false;
  for(let i=0;i<81;i++)if(a[i]){const bit=1<<(a[i]-1);rows[Math.floor(i/9)]|=bit;cols[i%9]|=bit;boxes[box(i)]|=bit;}
  function search(){
    if(++nodes>250000){aborted=true;return true;}
    let at=-1,mask=0,best=10;
    for(let i=0;i<81;i++)if(!a[i]){const m=ALL&~(rows[Math.floor(i/9)]|cols[i%9]|boxes[box(i)]),n=bits(m);if(!n)return;if(n<best){best=n;at=i;mask=m;if(n===1)break;}}
    if(at<0){count++;solution||=[...a];return count>=limit;}
    const r=Math.floor(at/9),c=at%9,b=box(at);
    for(let bit=1;bit<=256;bit<<=1)if(mask&bit){a[at]=Math.log2(bit)+1;rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;const stop=search();a[at]=0;rows[r]^=bit;cols[c]^=bit;boxes[b]^=bit;if(stop)return true;}
    return false;
  }
  search();return {count:aborted?0:count,solution:aborted?null:solution};
}
// Vollständig gefülltes Gitter in zufälliger Reihenfolge
function filled(random){
  const values=Array(81).fill(0),cand=Array(81).fill(ALL);
  const search=()=>{
    let at=-1,best=10;for(let i=0;i<81;i++)if(!values[i]){const n=bits(cand[i]);if(!n)return false;if(n<best){best=n;at=i;}}
    if(at<0)return true;
    for(const d of shuffle([0,1,2,3,4,5,6,7,8],random))if(cand[at]&(1<<d)){
      const changed=PEERS[at].filter((j)=>cand[j]&(1<<d));values[at]=d+1;for(const j of changed)cand[j]&=~(1<<d);
      if(search())return true;
      values[at]=0;for(const j of changed)cand[j]|=1<<d;
    }
    return false;
  };
  search();return values;
}
// Sucht, bis die gewünschte Stufe am Rätsel nachgewiesen ist. Jeder Versuch ist kurz; dazwischen kann der Browser zeichnen.
// Bleibt die Suche erfolglos, trägt das Ergebnis die tatsächlich nachgewiesene, leichtere Stufe.
export function* attempts(seed,difficulty='medium',limit=4000){
  if(!Object.hasOwn(DIFFICULTIES,difficulty))difficulty='medium';
  const names=Object.keys(DIFFICULTIES),want=DIFFICULTIES[difficulty],random=rng(Math.imul(seed^0x9e3779b9,2654435761)>>>0);let easier=null;
  for(let n=0;n<limit;n++){
    const solution=filled(random),givens=[...solution];let clues=81;
    for(const i of shuffle(solution.map((_,k)=>k),random)){
      if(clues<=want.clues)break;const old=givens[i];givens[i]=0;
      if(solve(givens,2).count===1)clues--;else givens[i]=old;
    }
    const {tier}=grade(givens,want.tier);
    if(tier===want.tier)return {givens,solution,difficulty};
    if(tier&&tier>(easier?.tier||0))easier={tier,givens,solution};
    yield n;
  }
  if(!easier)throw Error('no puzzle');
  return {givens:easier.givens,solution:easier.solution,difficulty:names[easier.tier-1]};
}
export function generate(seed,difficulty){const run=attempts(seed,difficulty);let step;do step=run.next();while(!step.done);return step.value;}
// puzzle: fertiges Rätsel (Kampagne, Tagesrätsel); sonst wird eines erzeugt
export function create({seed=1,difficulty='medium',puzzle=generate(seed,difficulty),level='',training=false}={}){
  return {id:`sdk-${seed>>>0}`,difficulty:puzzle.difficulty,rated:true,level,seed:seed>>>0,givens:[...puzzle.givens],solution:[...puzzle.solution],values:[...puzzle.givens],notes:Array(81).fill(0),selected:puzzle.givens.indexOf(0),pencil:false,showErrors:false,
    hints:0,direct:0,training:!!training,tip:null,excluded:Array(81).fill(0),started:false,elapsedMs:0,paused:false,status:'playing',undo:[],redo:[]};
}
export const limits=(s)=>s.training?null:DIFFICULTIES[s.difficulty];
const snapshot=(s)=>({values:[...s.values],notes:[...s.notes]});
function remember(s){s.undo.push(snapshot(s));if(s.undo.length>100)s.undo.shift();s.redo=[];s.started=true;}
function finish(s){s.status=s.values.every((v,i)=>v===s.solution[i])?'won':'playing';}
export function input(s,n){
  if(s.paused||s.status!=='playing'||!integer(n,0,9)||!integer(s.selected,0,80)||s.givens[s.selected])return false;
  const i=s.selected;remember(s);
  if(s.pencil&&n){s.values[i]=0;s.notes[i]^=1<<(n-1);}else {s.values[i]=n;s.notes[i]=0;}
  finish(s);return true;
}
export function undo(s,redo=false){
  const from=redo?s.redo:s.undo,to=redo?s.undo:s.redo;if(!from.length||s.paused)return false;
  to.push(snapshot(s));if(to.length>100)to.shift();const a=from.pop();s.values=[...a.values];s.notes=[...a.notes];finish(s);return true;
}
const playing=(s)=>!s.paused&&s.status==='playing';
export const mistakes=(s)=>s.values.map((v,i)=>v&&v!==s.solution[i]?i:-1).filter((i)=>i>=0);
// Gewertet zeigt die Fehleranzeige nur Regelverstöße. Der Vergleich mit der Lösung wäre eine unbegrenzte Hilfe.
export const marked=(s)=>s.training?mistakes(s):conflicts(s.values);
const settled=(s)=>(tip)=>tip.tech==='mistake'?s.values[tip.at]===0||s.values[tip.at]===s.solution[tip.at]:tip.place?s.values[tip.place[0]]===tip.place[1]:tip.stage===2;
// Der Hinweis entsteht aus dem sichtbaren Gitter. Nur ein falscher Eintrag wird mit der Lösung erkannt, sonst wäre jeder weitere Hinweis falsch.
function find(s){
  const [at]=mistakes(s);if(at!==undefined)return {tech:'mistake',unit:18+box(at),cells:[],at};
  return findStep(s.values,candidatesOf(s.values,s.excluded));
}
export function hint(s){return playing(s)&&askHelp(s,limits(s),{find:()=>find(s),settled:settled(s),wins:(t)=>!!t.place&&s.values.filter((v)=>!v).length===1});}
// Erklärte Ausschlüsse bleiben bekannt, damit der nächste Hinweis darauf aufbaut
export function explain(s){
  if(!playing(s)||s.tip?.stage!==1)return false;s.tip.stage=2;
  for(const [i,m]of s.tip.elim||[])s.excluded[i]|=m;return true;
}
// Löst genau das gewählte Feld auf und springt nie weiter: Ein Doppelklick kostet nur einmal.
// Gewertet muss das Feld leer sein. Sonst verriete die Antwort kostenlos, ob ein ausprobierter Eintrag stimmt.
export function reveal(s){
  if(!playing(s))return false;const i=s.selected;if(s.givens[i]||s.values[i]===s.solution[i]||s.values[i]&&!s.training)return 'pick';
  return revealHelp(s,limits(s),()=>{remember(s);s.values[i]=s.solution[i];s.notes[i]=0;finish(s);return true;});
}
export function fillNotes(s){if(s.paused||s.status!=='playing')return false;remember(s);s.notes=s.values.map((v,i)=>v?0:candidates(s.values,i));return true;}
const cell=(i)=>integer(i,0,80),pairs=(a)=>Array.isArray(a)&&a.length<=81&&a.every((p)=>Array.isArray(p)&&p.length===2&&cell(p[0])&&integer(p[1],1,511));
function isTip(t){
  if(!integer(t.unit,-1,26)||!Array.isArray(t.cells)||t.cells.length>81||!t.cells.every(cell))return false;
  if(t.tech==='mistake')return cell(t.at);
  if(!Object.hasOwn(TECHNIQUES,t.tech)||(t.units!==undefined&&!(Array.isArray(t.units)&&t.units.length<=9&&t.units.every((u)=>integer(u,0,26))))||(t.unit2!==undefined&&!integer(t.unit2,0,26)))return false;
  return t.place?Array.isArray(t.place)&&cell(t.place[0])&&integer(t.place[1],1,9):pairs(t.elim)&&integer(t.mask,1,511);
}
export function restore(x){
  try {
    if(!x||!Object.hasOwn(DIFFICULTIES,x.difficulty)||!validArray(x.givens)||!validArray(x.values)||!validArray(x.solution)||conflicts(x.solution).length||x.solution.includes(0))return null;
    if(x.givens.some((v,i)=>v&&(v!==x.solution[i]||v!==x.values[i]))||solve(x.givens,2).count!==1)return null;
    const notes=(a)=>Array.isArray(a)&&a.length===81&&a.every((n)=>integer(n,0,511));
    if(!notes(x.notes)||!integer(x.selected,0,80)||!Number.isFinite(x.elapsedMs)||x.elapsedMs<0||x.elapsedMs>1e12||!['playing','won'].includes(x.status))return null;
    const help=restoreHelp(x,isTip);if(!help)return null;
    const excluded=notes(x.excluded)&&!x.excluded.some((m,i)=>m&(1<<(x.solution[i]-1)))?[...x.excluded]:Array(81).fill(0);
    const history=(a)=>Array.isArray(a)&&a.length<=100&&a.every((v)=>validArray(v.values)&&notes(v.notes)&&!x.givens.some((n,i)=>n&&n!==v.values[i]));
    if(!history(x.undo)||!history(x.redo))return null;
    const copy=(h)=>h.map((a)=>({values:[...a.values],notes:[...a.notes]}));
    const s={id:typeof x.id==='string'?x.id.slice(0,60):'sdk-restored',difficulty:x.difficulty,rated:x.rated===true,level:typeof x.level==='string'?x.level.slice(0,40):'',seed:x.seed>>>0,givens:[...x.givens],solution:[...x.solution],values:[...x.values],notes:[...x.notes],selected:x.selected,pencil:!!x.pencil,showErrors:!!x.showErrors,...help,excluded,started:x.started!==false,elapsedMs:x.elapsedMs,paused:true,status:x.status,undo:copy(x.undo),redo:copy(x.redo)};finish(s);return s;
  }catch{return null;}
}
