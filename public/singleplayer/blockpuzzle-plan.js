// Planer für Block-Puzzle: probiert die offenen Formen in jeder Reihenfolge und hält jeweils die besten Stellungen. Er kennt nur, was auf dem Tisch liegt.
import {SHAPES,extent} from './blockpuzzle-shapes.js';
const MASKS=SHAPES.map((cells,id)=>{const {rows,cols}=extent(id),m=Array(rows).fill(0);for(const [r,c]of cells)m[r]|=1<<c;return {m,rows,cols,cells:cells.length};});
const bits=(v)=>{let n=0;for(;v;v&=v-1)n++;return n;};
function put(p,id,row,col,n){
  const {m}=MASKS[id],rows=p.rows.slice();for(let r=0;r<m.length;r++)rows[row+r]|=m[r]<<col;
  const all=(1<<n)-1;let cols=all,full=0,lines=0;for(let r=0;r<n;r++){cols&=rows[r];if(rows[r]===all){full|=1<<r;lines++;}}lines+=bits(cols);
  let hard=p.hard,soft=p.soft,gems=p.gems,hits=0,won=0;
  if(lines){hard=hard.slice();soft=soft.slice();gems=gems.slice();for(let r=0;r<n;r++){const clear=full>>r&1?all:cols,h=hard[r]&clear;hits+=bits(h)+bits(soft[r]&clear);won+=bits(gems[r]&clear);rows[r]=rows[r]&~clear|h;hard[r]&=~clear;soft[r]=soft[r]&~clear|h;gems[r]&=~clear;}}
  return {rows,hard,soft,gems,lines,hits,won};
}
const canPut=(rows,id,row,col)=>{const {m}=MASKS[id];for(let r=0;r<m.length;r++)if(rows[row+r]&m[r]<<col)return false;return true;};
// Zusammenhängender Platz zählt: wenige Kanten, Raum für große Formen, fast volle Linien
function shape(p,n,goal){
  const {rows}=p,all=(1<<n)-1;let edges=0,filled=0,near=0,square=0,wide=0,tall=0,special=0;const heights=Array(n).fill(0);
  for(let r=0;r<n;r++){
    const v=rows[r],free=~v&all;edges+=bits((v<<1|1)^(v|1<<n))+bits(v^(r?rows[r-1]:all));const f=bits(v);filled+=f;near+=(f/n)**4;for(let c=0;c<n;c++)heights[c]+=v>>c&1;
    if(!wide&&free&free>>1&free>>2&free>>3&free>>4)wide=1;
    if(!square&&r>1){const a=~(v|rows[r-1]|rows[r-2])&all;if(a&a>>1&a>>2)square=1;}
    if(!tall&&r>3&&~(v|rows[r-1]|rows[r-2]|rows[r-3]|rows[r-4])&all)tall=1;
    const mark=goal==='gems'?p.gems[r]:goal==='stones'?p.hard[r]|p.soft[r]:0;if(mark)special+=bits(mark)*f/n;
  }
  edges+=bits(rows[n-1]^all);for(const f of heights)near+=(f/n)**4;
  if(goal==='gems'||goal==='stones')for(let c=0;c<n;c++){let k=0;for(let r=0;r<n;r++)k+=(goal==='gems'?p.gems[r]:p.hard[r]|p.soft[r])>>c&1;special+=k*heights[c]/n;}
  return -edges-filled*.35+near*(goal==='multi'||goal==='chain'?7:3)+square*7+wide*4+tall*4+special*4;
}
function reward(q,combo,g,length){
  const L=q.lines,points=length+(L?10*L*L+5*combo:0);
  if(!g)return points*.45;
  if(g.kind==='score')return points*.5;if(g.kind==='lines')return L*12;if(g.kind==='gems')return q.won*45+L*3;if(g.kind==='stones')return q.hits*28+L*2;
  if(g.kind==='multi')return L>=g.k?90:L*2;return L?(combo?25+combo*70:4):0;
}
/** Bester nächster Zug: {piece,row,col,lines} oder null. width: gehaltene Stellungen je Schritt */
export function search(s,n,goal,width=10){
  const all=(v)=>Array.from({length:n},(_,r)=>s.grid.slice(r*n,r*n+n).reduce((m,x,c)=>m|(v(x)?1<<c:0),0));
  let beam=[{p:{rows:all((x)=>x>0),hard:all((x)=>x===8),soft:all((x)=>x===7),gems:all((x)=>x===9)},left:s.pieces.map((id,i)=>[i,id]).filter(([,id])=>id!==null),combo:s.combo,sum:0,first:null}],top=null;
  while(beam.length){
    const next=new Map();
    for(const b of beam){
      let moved=false;
      for(const [i,id]of b.left){
        const {rows,cols,cells}=MASKS[id];
        for(let row=0;row<=n-rows;row++)for(let col=0;col<=n-cols;col++){
          if(!canPut(b.p.rows,id,row,col))continue;moved=true;const q=put(b.p,id,row,col,n),sum=b.sum+reward(q,b.combo,goal,cells),value=sum+shape(q,n,goal?.kind),key=`${q.rows}|${b.left.length>2?i:''}`,have=next.get(key);
          if(have&&have.value>=value)continue;next.set(key,{p:q,left:b.left.filter(([k])=>k!==i),combo:q.lines?b.combo+1:0,sum,value,first:b.first||{piece:i,row,col,lines:q.lines,gems:q.won,stones:q.hits}});
        }
      }
      // Offene Formen ohne Platz kosten viel
      if(!moved&&b.first){const value=b.value-b.left.length*120;if(!top||value>top.value)top={value,first:b.first};}
      if(!b.left.length&&(!top||b.value>top.value))top=b;
    }
    beam=[...next.values()].sort((a,b)=>b.value-a.value).slice(0,width);
  }
  return top?.first||null;
}
