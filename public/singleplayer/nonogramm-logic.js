import {base,validBase,restoreBase,playable,clock,array,integer} from './puzzle-base.js';
import {ask as askHelp,reveal as revealHelp,restoreHelp} from './hints.js';
import {PICTURES} from './nonogramm-levels.js';
export const DIFFICULTIES={easy:5,normal:10,hard:15};
export const HELP={easy:{hints:3,direct:1},normal:{hints:5,direct:2},hard:{hints:4,direct:1}};
// Kapitel und ihre Rastergröße
export const CHAPTERS={small:'easy',garden:'normal',animals:'normal',home:'normal',travel:'normal',large:'hard'};
const expand=(rows,scale)=>rows.flatMap(row=>Array(scale).fill([...row].map(v=>v.repeat(scale)).join('')));
// Bis 3.43.0 waren das vergrößerte 5×5-Bilder. Sie stehen nicht mehr in der Auswahl, angefangene und gelöste bleiben gültig.
const RETIRED=[
 ['house','normal',['Giebelhaus','Gabled house'],['..o..','.ooo.','ooooo','o.o.o','ooooo']],
 ['flag','normal',['Wimpel','Pennant'],['yyyy.','y....','yyy..','y....','y....']],
 ['tree','hard',['Tanne','Fir tree'],['..g..','.ggg.','ggggg','..g..','.ggg.']],
 ['castle','hard',['Pixelburg','Pixel castle'],['v.v.v','vvvvv','.vvv.','.v.v.','vvvvv']],
].map(([id,difficulty,name,rows])=>({id,difficulty,name,retired:true,rows:expand(rows,DIFFICULTIES[difficulty]/5)}));
export const LEVELS=[
 ...Object.entries(PICTURES).flatMap(([chapter,list])=>list.map(([id,name,rows],i)=>({id,chapter,number:i+1,difficulty:CHAPTERS[chapter],name,rows:rows.split(' ')}))),
 ...RETIRED,
].map(({rows,...l})=>({...l,size:rows.length,colors:rows.join(''),solution:[...rows.join('')].map(c=>Number(c!=='.'))}));
export function runs(line){const out=[];let n=0;for(const v of [...line,0]){if(v)n++;else if(n){out.push(n);n=0;}}return out.length?out:[0];}
export function clues(solution,n){return {rows:Array.from({length:n},(_,y)=>runs(solution.slice(y*n,(y+1)*n))),columns:Array.from({length:n},(_,x)=>runs(Array.from({length:n},(_,y)=>solution[y*n+x])))};}
export function patterns(n,clue){if(clue.length===1&&clue[0]===0)return [0];const out=[];function add(k,start,mask){if(k===clue.length){out.push(mask);return;}const remaining=clue.slice(k+1).reduce((a,b)=>a+b,0)+clue.length-k-1;for(let i=start;i<=n-clue[k]-remaining;i++)add(k+1,i+clue[k]+1,mask|((1<<clue[k])-1)<<i);}add(0,0,0);return out;}
// Independent row/column constraint solver. The budget is also applied to external inputs.
export function solve(input,limit=2,budget=30000){const n=input?.rows?.length;if(!integer(n,1,15)||!array(input.columns,n,c=>Array.isArray(c))||![...input.rows,...input.columns].every(c=>Array.isArray(c)&&c.length&&c.every(v=>integer(v,0,n))&&(c[0]===0?c.length===1:c.every(v=>v>0))))return {count:0,solution:null,exhausted:false};
 const full=(1<<n)-1;let count=0,solution=null,nodes=0,exhausted=false;
 function search(rows,cols){if(count>=limit)return;if(++nodes>budget){exhausted=true;return;}let changed=true;while(changed){changed=false;if(rows.some(x=>!x.length)||cols.some(x=>!x.length))return;
   for(let y=0;y<n;y++){const yes=rows[y].reduce((a,b)=>a&b,full),no=full^rows[y].reduce((a,b)=>a|b,0);for(let x=0;x<n;x++){if(!((yes|no)&(1<<x)))continue;const next=cols[x].filter(v=>!!(v&(1<<y))===!!(yes&(1<<x)));if(next.length!==cols[x].length){cols[x]=next;changed=true;}}}
   for(let x=0;x<n;x++){if(!cols[x].length)return;const yes=cols[x].reduce((a,b)=>a&b,full),no=full^cols[x].reduce((a,b)=>a|b,0);for(let y=0;y<n;y++){if(!((yes|no)&(1<<y)))continue;const next=rows[y].filter(v=>!!(v&(1<<x))===!!(yes&(1<<y)));if(next.length!==rows[y].length){rows[y]=next;changed=true;}}}
 }
 if(rows.some(x=>!x.length)||cols.some(x=>!x.length))return;let axis=-1,index=-1,best=Infinity;for(const [a,list]of [rows,cols].entries())for(let i=0;i<n;i++)if(list[i].length>1&&list[i].length<best){axis=a;index=i;best=list[i].length;}
 if(axis<0){count++;solution=rows.flatMap(row=>Array.from({length:n},(_,i)=>(row[0]>>i)&1));return;}
 for(const choice of (axis===0?rows:cols)[index]){const a=rows.map(r=>[...r]),b=cols.map(c=>[...c]);(axis===0?a:b)[index]=[choice];search(a,b);if(count>=limit||exhausted)return;}}
 search(input.rows.map(c=>patterns(n,c)),input.columns.map(c=>patterns(n,c)));return {count,solution,exhausted};}
export function level(s){return LEVELS.find(l=>l.id===s.level);}
export const complete=(s,cells=s.cells)=>cells.every((v,i)=>(v===1)===!!level(s).solution[i]);
export function create({difficulty='normal',level:id,seed=1,training=false}={}){const b=base(difficulty,seed),l=LEVELS.find(l=>l.id===id&&l.difficulty===b.difficulty)||LEVELS.find(l=>l.difficulty===b.difficulty);return {...b,level:l.id,cells:Array(l.size*l.size).fill(0),selected:0,hints:0,direct:0,training:!!training,tip:null,known:[],undo:[]};}
export function mark(s,i,value=1){if(!playable(s)||!integer(i,0,s.cells.length-1)||![1,-1].includes(value))return false;s.undo.push([...s.cells]);if(s.undo.length>100)s.undo.shift();s.cells[i]=s.cells[i]===value?0:value;s.selected=i;s.started=true;if(complete(s))s.status='won';return true;}
// Ein Strich über mehrere Felder ist ein einziger Schritt für Rückgängig. value: 1 gefüllt, -1 leer markiert, 0 frei
export function begin(s,i,value){if(!playable(s)||!integer(i,0,s.cells.length-1)||![-1,0,1].includes(value))return false;s.undo.push([...s.cells]);if(s.undo.length>100)s.undo.shift();s.started=true;return stroke(s,i,value);}
export function stroke(s,i,value){if(!playable(s)||!integer(i,0,s.cells.length-1))return false;s.selected=i;s.cells[i]=value;return true;}
export function end(s){if(playable(s)&&complete(s))s.status='won';}
export const limits=s=>s.training?null:HELP[s.difficulty];
// Linie 0…n-1 sind Zeilen, n…2n-1 Spalten
export const lineCells=(n,k)=>Array.from({length:n},(_,i)=>k<n?k*n+i:i*n+k-n);
export const lineClue=(s,k)=>{const l=level(s);return runs(lineCells(l.size,k).map(i=>l.solution[i]));};
export const lineDone=(s,k)=>{const n=level(s).size;return runs(lineCells(n,k).map(i=>s.cells[i]===1?1:0)).join()===lineClue(s,k).join();};
const amiss=(s,i)=>s.cells[i]!==0&&(s.cells[i]===1)!==!!level(s).solution[i];
const wrong=s=>s.cells.findIndex((_,i)=>amiss(s,i));
// Was folgt aus einer einzelnen Linie und den sichtbaren Markierungen? Die Lösung wird dafür nicht gelesen.
export function deduce(clue,cells){
 const n=cells.length,all=patterns(n,clue),fits=all.filter(p=>cells.every((v,i)=>v===0||(v===1)===!!(p>>i&1)));if(!fits.length)return null;
 const fill=fits.reduce((a,b)=>a&b),empty=~fits.reduce((a,b)=>a|b),fixed=all.reduce((a,b)=>a&b);
 const pick=mask=>cells.flatMap((v,i)=>v===0&&mask>>i&1?[i]:[]);
 const tech=all.length===1?'full':clue.reduce((a,b)=>a+b)===cells.filter(v=>v===1).length?'done':pick(fill).some(i=>fixed>>i&1)?'overlap':'marks';
 return {tech,fill:pick(fill),empty:pick(empty)};
}
function find(s){
 const l=level(s),n=l.size,at=wrong(s);if(at>=0)return {tech:'mistake',line:Math.floor(at/n),at,fill:[],empty:[]};
 const seen=s.cells.map((v,i)=>v||(s.known.includes(i)?-1:0)),steps=[];
 for(let k=0;k<2*n;k++){const cells=lineCells(n,k),d=deduce(lineClue(s,k),cells.map(i=>seen[i]));if(d&&(d.fill.length||d.empty.length))steps.push({tech:d.tech,line:k,fill:d.fill.map(i=>cells[i]),empty:d.empty.map(i=>cells[i])});}
 const rank=['full','overlap','done','marks'];
 return steps.sort((a,b)=>!!b.fill.length-!!a.fill.length||rank.indexOf(a.tech)-rank.indexOf(b.tech)||b.fill.length-a.fill.length)[0]||null;
}
const settled=s=>tip=>tip.tech==='mistake'?!amiss(s,tip.at):tip.fill.length?tip.fill.every(i=>s.cells[i]===1):tip.stage===2;
export function hint(s){return playable(s)&&askHelp(s,limits(s),{find:()=>find(s),settled:settled(s),wins:t=>complete(s,s.cells.map((v,i)=>t.fill.includes(i)?1:v))});}
// Erklärte leere Felder bleiben bekannt, auch wenn sie niemand ankreuzt
export function explain(s){if(!playable(s)||s.tip?.stage!==1)return false;s.tip.stage=2;s.known=[...new Set([...s.known,...s.tip.empty])];return true;}
// Gewertet nur auf leeren Feldern: Sonst verriete die Antwort kostenlos, ob eine Markierung stimmt
export function reveal(s){if(!playable(s))return false;const i=s.selected,want=level(s).solution[i]?1:-1;if(s.cells[i]===want||s.cells[i]&&!s.training)return 'pick';return revealHelp(s,limits(s),()=>{begin(s,i,want);end(s);return true;});}
export function undo(s){if(!s.undo.length||s.paused&&s.status==='playing')return false;s.cells=s.undo.pop();s.status='playing';s.paused=false;return true;}
export function tick(s,ms){clock(s,ms);return false;}
export function restore(x){if(!validBase(x)||x.status==='lost')return null;const l=level(x),n=l?.size**2;if(!l||l.difficulty!==x.difficulty||!array(x.cells,n,v=>[-1,0,1].includes(v))||!integer(x.selected,0,n-1)||!Array.isArray(x.undo)||x.undo.length>100||!x.undo.every(a=>array(a,n,v=>[-1,0,1].includes(v)))||(x.status==='won')!==complete(x)||!x.started&&(x.elapsedMs||x.hints||x.undo.length||x.cells.some(Boolean)))return null;
 const help=restoreHelp(x,t=>['full','overlap','done','marks','mistake'].includes(t.tech)&&integer(t.line,0,2*l.size-1)&&[t.fill,t.empty].every(a=>Array.isArray(a)&&a.length<=l.size&&a.every(i=>integer(i,0,n-1)))&&(t.tech!=='mistake'||integer(t.at,0,n-1)));if(!help)return null;
 const known=Array.isArray(x.known)&&x.known.length<=n&&x.known.every(i=>integer(i,0,n-1)&&!l.solution[i])?[...x.known]:[];
 return {...restoreBase(x),level:l.id,cells:[...x.cells],selected:x.selected,...help,known,undo:x.undo.map(a=>[...a])};}
