// Match-3 im Garten: Nachbarn tauschen, Reihen räumen, Spezialpflanzen züchten. Ziele, Hindernisse und Brettform stehen im Level.
import {base,validBase,restoreBase,playable,clock,integer,array} from './puzzle-base.js';
import {next} from './random.js';
import {ask as askHelp,reveal as revealHelp,trial,restoreHelp,medal as helpMedal} from './hints.js';
import {LEVELS,CHAPTERS} from './match3-levels.js';
export {LEVELS,CHAPTERS};
export const SIZE=8,CELLS=64,MAX_CASCADE=40;
export const DIFFICULTIES={easy:1,normal:2,hard:3};
export const HELP={easy:{hints:5,direct:2},normal:{hints:4,direct:1},hard:{hints:3,direct:1}};
// Eine Pflanze ist kind + 10·Sorte. Die Sonnenblume hat keine Art und passt zu allem.
export const EMPTY=-1,HOLE=-2,STONE=-3,ROW=1,COLUMN=2,BURST=3,SUN=40;
export const sortOf=(v)=>v>=SUN?4:v>=0?Math.floor(v/10):0;
export const kindOf=(v)=>v<0||v>=SUN?-1:v%10;
export const level=(s)=>LEVELS.find((l)=>l.id===s.level);
export const limits=(s)=>s.training?null:HELP[s.difficulty];
const range=Array.from({length:CELLS},(_,i)=>i);
const count=(a)=>a.reduce((n,v)=>n+v,0);

// ---------- Reihen erkennen ----------
function runs(g){
  const out=[];
  for(const [step,line]of [[1,SIZE],[SIZE,1]])for(let l=0;l<SIZE;l++)for(let p=0;p<SIZE;){
    const start=l*line+p*step,k=kindOf(g[start]);let n=1;while(k>=0&&p+n<SIZE&&kindOf(g[start+n*step])===k)n++;
    if(k>=0&&n>=3)out.push({cells:Array.from({length:n},(_,i)=>start+i*step),row:step===1,kind:k});p+=n;
  }
  return out;
}
export const matches=(g)=>new Set(runs(g).flatMap((r)=>r.cells));
// Reicht für die Frage „bringt der Tausch etwas?“ und ist viel schneller als das ganze Brett
function inRun(g,i){
  const k=kindOf(g[i]);if(k<0)return false;const x=i%SIZE,y=Math.floor(i/SIZE);let a=1,b=1;
  for(let c=x-1;c>=0&&kindOf(g[y*SIZE+c])===k;c--)a++;for(let c=x+1;c<SIZE&&kindOf(g[y*SIZE+c])===k;c++)a++;
  for(let r=y-1;r>=0&&kindOf(g[r*SIZE+x])===k;r--)b++;for(let r=y+1;r<SIZE&&kindOf(g[r*SIZE+x])===k;r++)b++;
  return a>=3||b>=3;
}
export const adjacent=(a,b)=>integer(a,0,CELLS-1)&&integer(b,0,CELLS-1)&&Math.abs(Math.floor(a/SIZE)-Math.floor(b/SIZE))+Math.abs(a%SIZE-b%SIZE)===1;
export const movable=(s,i)=>s.grid[i]>=0&&!s.vine[i];
export function useful(s,a,b){
  if(!movable(s,a)||!movable(s,b))return false;const x=s.grid[a],y=s.grid[b];
  if(x>=SUN||y>=SUN||sortOf(x)&&sortOf(y))return true;
  if(x===y)return false;const g=s.grid;g[a]=y;g[b]=x;const hit=inRun(g,a)||inRun(g,b);g[a]=x;g[b]=y;return hit;
}
export function validSwaps(s){const out=[];for(let i=0;i<CELLS;i++){if(i%SIZE<SIZE-1&&useful(s,i,i+1))out.push([i,i+1]);if(i<CELLS-SIZE&&useful(s,i,i+SIZE))out.push([i,i+SIZE]);}return out;}

// ---------- Brett ----------
const draw=(s,n)=>{const r=next(s.seed);s.seed=r.seed;return Math.floor(r.value*n);};
function plant(s,kinds){
  for(const i of range)if(s.grid[i]>=0||s.grid[i]===EMPTY){
    let k;do k=draw(s,kinds);while(i%SIZE>=2&&kindOf(s.grid[i-1])===k&&kindOf(s.grid[i-2])===k||i>=2*SIZE&&kindOf(s.grid[i-SIZE])===k&&kindOf(s.grid[i-2*SIZE])===k);s.grid[i]=k;
  }
}
function firstBoard(s,l){for(let t=0;t<400;t++){plant(s,l.kinds);if(validSwaps(s).length)return;}throw Error('Kein spielbares Brett');}
// Kein Zug mehr: Die Pflanzen tauschen ihre Plätze, Spezialpflanzen und Ranken bleiben erhalten
function reshuffle(s,l){
  const spots=range.filter((i)=>movable(s,i)),plants=spots.map((i)=>s.grid[i]);
  for(let t=0;t<200;t++){
    for(let i=plants.length-1;i>0;i--){const j=draw(s,i+1);[plants[i],plants[j]]=[plants[j],plants[i]];}
    spots.forEach((at,i)=>{s.grid[at]=plants[i];});if(!matches(s.grid).size&&validSwaps(s).length)return;
  }
  const keep=[...s.grid];for(let t=0;t<400;t++){for(const i of spots)s.grid[i]=EMPTY;for(const i of spots){let k,n=0;do k=draw(s,l.kinds);while(n++<30&&(s.grid[i]=k,inRun(s.grid,i)));s.grid[i]=k;}if(!matches(s.grid).size&&validSwaps(s).length)return;}
  s.grid=keep;s.status='lost';
}
export function create({difficulty='normal',level:id,seed=1,training=false}={}){
  const b=base(difficulty,seed),l=LEVELS.find((x)=>x.id===id&&x.difficulty===b.difficulty)||LEVELS.find((x)=>x.difficulty===b.difficulty);
  const s={...b,level:l.id,grid:l.cells.map((c)=>c==='#'?HOLE:'sS'.includes(c)?STONE:EMPTY),stone:l.cells.map((c)=>c==='S'?2:c==='s'?1:0),dry:l.cells.map((c)=>c==='D'?2:'dw'.includes(c)?1:0),vine:l.cells.map((c)=>'vw'.includes(c)?1:0),
    got:Array(6).fill(0),made:0,score:0,movesLeft:l.moves,moves:0,selected:0,picked:null,hints:0,direct:0,training:!!training,tip:null,combo:0,notice:'',started:true};
  firstBoard(s,l);s.selected=range.find((i)=>s.grid[i]>=0);return s;
}
// Ziele in fester Reihenfolge: {type, kind, have, need}
export function goals(s,l=level(s)){
  const g=l.goals,out=[];if(g.score)out.push({type:'score',have:s.score,need:g.score});
  for(const [k,n]of Object.entries(g.collect||{}))out.push({type:'collect',kind:Number(k),have:s.got[k],need:n});
  if(g.dry)out.push({type:'dry',have:l.dry-count(s.dry),need:l.dry});if(g.stone)out.push({type:'stone',have:l.stones-count(s.stone),need:l.stones});if(g.vine)out.push({type:'vine',have:l.vines-count(s.vine),need:l.vines});
  if(g.made)out.push({type:'made',have:s.made,need:g.made});return out;
}
export const reached=(s,l)=>goals(s,l).every((g)=>g.have>=g.need);

// ---------- Räumen ----------
const line=(i,row)=>Array.from({length:SIZE},(_,n)=>row?Math.floor(i/SIZE)*SIZE+n:n*SIZE+i%SIZE);
const around=(i,d)=>range.filter((j)=>Math.abs(j%SIZE-i%SIZE)<=d&&Math.abs(Math.floor(j/SIZE)-Math.floor(i/SIZE))<=d);
const mostCommon=(g)=>{const n=Array(6).fill(0);for(const v of g)if(kindOf(v)>=0)n[kindOf(v)]++;return n.indexOf(Math.max(...n));};
// Zwei Spezialpflanzen oder eine Sonnenblume zusammen: {cells, effects}. Ändert bei Sonnenblume + Spezialpflanze das Brett.
function combine(s,a,b){
  const [x,y]=[s.grid[a],s.grid[b]],[p,q]=[sortOf(x),sortOf(y)],cells=new Set([a,b]),effects=[],add=(list)=>list.forEach((i)=>cells.add(i));
  if(p===4&&q===4){add(range);effects.push({type:'all',at:b});return {cells,effects,used:new Set([a,b])};}
  if(p===4||q===4){
    const [sun,other]=p===4?[a,y]:[b,x],kind=kindOf(other),all=range.filter((i)=>kindOf(s.grid[i])===kind);effects.push({type:'sun',at:sun,to:all});
    if(sortOf(other))for(const i of all)if(!sortOf(s.grid[i]))s.grid[i]=kind+10*(sortOf(other)===BURST?BURST:1+i%2);
    add(all);return {cells,effects,used:new Set([sun])};
  }
  if(!p||!q)return null;const used=new Set([a,b]);
  if(p===BURST&&q===BURST){add(around(b,2));effects.push({type:'burst',at:b,size:2});}
  else for(const d of p===BURST||q===BURST?[-1,0,1]:[0])for(const row of [true,false]){const at=b+d*(row?SIZE:1);if(at<0||at>=CELLS||!row&&Math.floor(at/SIZE)!==Math.floor(b/SIZE))continue;add(line(at,row));effects.push({type:row?'row':'column',at});}
  return {cells,effects,used};
}
// Ein Schritt: räumen, Hindernisse abbauen, nachrutschen. grow=false lässt neue Felder leer, damit Vorschau und Hinweis nichts vom Nachschub verraten.
function step(s,l,chain,{swap,start,grow=true,trace}){
  const found=start?[]:runs(s.grid);if(!start&&!found.length)return false;
  const cells=new Set(start?.cells||[]),effects=[...(start?.effects||[])],used=new Set(start?.used||[]),born=new Map(),touched=new Set();
  // Zusammenhängende Reihen derselben Art ergeben zusammen eine Spezialpflanze
  const groups=[];for(const r of found){const near=groups.filter((g)=>g.kind===r.kind&&r.cells.some((i)=>g.cells.has(i)));const g={kind:r.kind,cells:new Set(r.cells),lines:[r]};for(const n of near){n.cells.forEach((i)=>g.cells.add(i));g.lines.push(...n.lines);groups.splice(groups.indexOf(n),1);}groups.push(g);}
  for(const g of groups){
    g.cells.forEach((i)=>{cells.add(i);touched.add(i);});const longest=g.lines.reduce((m,r)=>r.cells.length>m.cells.length?r:m),long=longest.cells.length,cross=g.lines.some((r)=>r.row)&&g.lines.some((r)=>!r.row);
    const sort=long>=5?SUN:cross?BURST*10+g.kind:long===4?(longest.row?ROW:COLUMN)*10+g.kind:null;if(sort===null)continue;
    const spot=swap?.find((i)=>g.cells.has(i))??(cross&&long<5?[...g.cells].find((i)=>g.lines.filter((r)=>r.cells.includes(i)).length>1):null)??longest.cells[Math.floor(long/2)];born.set(spot,sort);
  }
  const queue=[...cells];
  for(let n=0;n<queue.length;n++){
    const i=queue[n],v=s.grid[i],sort=sortOf(v);if(!sort||used.has(i))continue;used.add(i);let hit;
    if(sort===4){const k=mostCommon(s.grid);hit=range.filter((j)=>kindOf(s.grid[j])===k);effects.push({type:'sun',at:i,to:hit});}
    else if(sort===BURST){hit=around(i,1);effects.push({type:'burst',at:i,size:1});}else{hit=line(i,sort===ROW);effects.push({type:sort===ROW?'row':'column',at:i});}
    for(const j of hit)if(!cells.has(j)){cells.add(j);queue.push(j);}
  }
  const plants=[...cells].filter((i)=>s.grid[i]>=0),stones=new Set([...cells].filter((i)=>s.grid[i]===STONE));
  for(const i of touched)for(const j of [i%SIZE?i-1:-1,i%SIZE<SIZE-1?i+1:-1,i-SIZE,i+SIZE])if(s.grid[j]===STONE)stones.add(j);
  const before=trace&&{grid:[...s.grid],stone:[...s.stone],dry:[...s.dry],vine:[...s.vine]};
  for(const i of plants){const k=kindOf(s.grid[i]);if(k>=0)s.got[k]++;if(s.dry[i])s.dry[i]--;s.vine[i]=0;s.grid[i]=born.get(i)??EMPTY;}
  for(const i of stones)if(!--s.stone[i])s.grid[i]=EMPTY;
  s.made+=born.size;const points=plants.length*10*Math.min(chain,3)+Math.max(0,plants.length-3)*20;s.score+=points;
  const from=fall(s,l,grow);trace?.push({...before,cleared:plants,stones:[...stones],effects,born:[...born.keys()],points,from,after:{grid:[...s.grid],stone:[...s.stone],dry:[...s.dry],vine:[...s.vine]}});
  return true;
}
// Pflanzen rutschen durch Lücken hindurch, aber nicht an Steinen und Ranken vorbei. Darunter wächst es an Ort und Stelle nach.
function fall(s,l,grow){
  const from=Array(CELLS).fill(null);
  for(let c=0;c<SIZE;c++){
    let part=[];const settle=(open)=>{const plants=part.filter((i)=>s.grid[i]>=0),gone=part.length-plants.length;if(gone){
      part.forEach((at,n)=>{if(n<plants.length){if(plants[n]!==at){from[at]=plants[n];}}else from[at]=open?-1:-2;});
      const values=plants.map((i)=>s.grid[i]);part.forEach((at,n)=>{s.grid[at]=n<values.length?values[n]:grow?draw(s,l.kinds):EMPTY;});}part=[];};
    for(let r=SIZE-1;r>=0;r--){const i=r*SIZE+c;if(s.grid[i]===HOLE)continue;if(s.grid[i]===STONE||s.vine[i])settle(false);else part.push(i);}
    settle(true);
  }
  return from;
}
function play(s,a,b,l,options){
  let start=combine(s,a,b);[s.grid[a],s.grid[b]]=[s.grid[b],s.grid[a]];
  // Nach dem Tausch sitzt die Wirkung am Zielfeld b
  if(start){start.used=new Set([...start.used].map((i)=>i===a?b:i===b?a:i));start.effects.forEach((e)=>{if(e.type==='sun')e.at=e.at===a?b:a;});}
  let chain=0;while(chain<MAX_CASCADE&&step(s,l,chain+1,{...options,swap:chain?null:[b,a],start})){chain++;start=null;}
  s.combo=chain;return chain;
}
// Der Ablauf des letzten Zugs für die Darstellung. Er gehört nicht in den Spielstand.
const traces=new WeakMap();
export const trace=(s)=>traces.get(s)||null;
export function swap(s,a,b){
  if(!playable(s)||!adjacent(a,b))return false;s.picked=null;s.notice='';traces.delete(s);
  if(!useful(s,a,b)){s.notice='invalid';return true;}
  const l=level(s),steps=[];s.tip=null;play(s,a,b,l,{trace:steps});s.moves++;s.movesLeft--;s.selected=b;traces.set(s,{swap:[a,b],steps});
  if(reached(s,l))s.status='won';else if(s.movesLeft<=0)s.status='lost';else if(!validSwaps(s).length){reshuffle(s,l);if(s.status==='playing')s.notice='shuffled';}
  return true;
}
// Antippen: erste Pflanze merken, die Nachbarin tauscht
export function press(s,i){
  if(!playable(s)||!integer(i,0,CELLS-1))return false;s.selected=i;s.notice='';if(!movable(s,i)){s.picked=null;return true;}
  if(s.picked===i){s.picked=null;return true;}if(s.picked!==null&&adjacent(s.picked,i))return swap(s,s.picked,i);s.picked=i;return true;
}

// ---------- Hilfe ----------
// Was bringt ein Tausch für die Ziele? Gerechnet ohne Nachschub, also nur mit dem, was man sieht.
export function worth(s,a,b,l=level(s)){
  const t={...s,grid:[...s.grid],stone:[...s.stone],dry:[...s.dry],vine:[...s.vine],got:[...s.got]},before=goals(s,l),chain=play(t,a,b,l,{grow:false}),after=goals(t,l);
  let value=0;after.forEach((g,i)=>{const gain=Math.min(g.need,g.have)-Math.min(g.need,before[i].have);value+=100*gain/g.need*(g.have>=g.need?1.15:1);});
  const bred=t.made-s.made;return {value:value+(t.score-s.score)/400+bred*2.2,bred,chain,cleared:t.got.reduce((n,v,i)=>n+v-s.got[i],0)};
}
export function best(s){let top=null;for(const [a,b]of validSwaps(s)){const w=worth(s,a,b);if(!top||w.value>top.value)top={a,b,...w};const back=sortOf(s.grid[a])&&sortOf(s.grid[b])?worth(s,b,a):null;if(back&&back.value>top.value)top={a:b,b:a,...back};}return top;}
export const hint=(s)=>playable(s)&&askHelp(s,limits(s),{find:()=>{const m=best(s);return m&&{tech:'swap',a:m.a,b:m.b,bred:m.bred};},settled:(t)=>!useful(s,t.a,t.b),wins:(t)=>trial(s,(c)=>swap(c,t.a,t.b))});
export const explain=(s)=>{if(!playable(s)||s.tip?.stage!==1)return false;s.tip.stage=2;return true;};
export const reveal=(s)=>playable(s)&&revealHelp(s,limits(s),()=>{const m=s.tip||best(s);return !!m&&swap(s,m.a,m.b);});
// Gold und Silber verlangen übrige Züge. Hilfe deckelt die Medaille wie in den anderen Spielen.
export const medal=(s)=>{const l=level(s);return Math.min(helpMedal(s),s.movesLeft>=l.gold?3:s.movesLeft>=l.silver?2:1);};
export function restart(s){if(!playable(s)||!s.moves)return false;const n=create({difficulty:s.difficulty,level:s.level,seed:s.seed,training:s.training});Object.assign(s,n,{hints:s.hints,direct:s.direct,elapsedMs:s.elapsedMs});traces.delete(s);return true;}
export const tick=(s,ms)=>{clock(s,ms);return false;};

export function restore(x){
  if(!validBase(x))return null;const l=LEVELS.find((v)=>v.id===x.level&&v.difficulty===x.difficulty);if(!l)return null;
  // Vor 3.45.0 gab es weder Hindernisse noch Spezialpflanzen, und selected war die gewählte Pflanze
  const old=x.got===undefined,zero=Array(CELLS).fill(0),d=old?{...x,stone:zero,dry:zero,vine:zero,got:Array(6).fill(0),made:0,selected:0,picked:x.selected,direct:0}:x;
  const shape=(v,i)=>l.cells[i]==='#'?v===HOLE:v===STONE?d.stone[i]>0:integer(v,0,3*10+5)&&v%10<l.kinds||v===SUN;
  if(!array(d.stone,CELLS,(v)=>integer(v,0,2))||!array(d.dry,CELLS,(v)=>integer(v,0,2))||!array(d.vine,CELLS,(v)=>integer(v,0,1))||!array(d.grid,CELLS,shape)||matches(d.grid).size)return null;
  const start=create({difficulty:x.difficulty,level:l.id});if(['stone','dry','vine'].some((k)=>d[k].some((v,i)=>v>start[k][i]))||d.stone.some((v,i)=>v>0!==(d.grid[i]===STONE)))return null;
  if(!array(d.got,6,(v)=>integer(v,0,1e6))||!integer(d.made,0,1e6)||!integer(d.score,0,1e9)||!integer(d.moves,0,l.moves)||d.moves+d.movesLeft!==l.moves||!integer(d.movesLeft,0,l.moves)||!integer(d.combo,0,MAX_CASCADE)||!integer(d.selected,0,CELLS-1)||d.picked!==null&&!integer(d.picked,0,CELLS-1))return null;
  const over=d.movesLeft<=0||!validSwaps({grid:[...d.grid],vine:d.vine}).length;if(d.status!==(reached(d,l)?'won':over?'lost':'playing'))return null;
  const help=restoreHelp(d,(t)=>t.tech==='swap'&&adjacent(t.a,t.b)&&integer(t.bred,0,20));if(!help)return null;
  return {...restoreBase(d),level:l.id,grid:[...d.grid],stone:[...d.stone],dry:[...d.dry],vine:[...d.vine],got:[...d.got],made:d.made,score:d.score,moves:d.moves,movesLeft:d.movesLeft,selected:d.selected,picked:d.picked,...help,combo:d.combo,notice:''};
}
