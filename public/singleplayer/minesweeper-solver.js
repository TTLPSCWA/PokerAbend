// Löser für Minesweeper. Er sieht nur, was auch der Spieler sieht: offene Zahlen und die Gesamtzahl der Minen. Nie wird geraten.
// Verfahren: count (eine Zahl reicht), pair (zwei Zahlen vergleichen), cases (alle möglichen Verteilungen), total (Restzahl der Minen).
export const TECHS=['count','pair','cases','total'];
const cache=new Map();
// Nachbarn aller Felder. hole[i]: hier gibt es kein Feld.
export function around(w,h,hole=[]){
  const id=`${w}x${h}:${hole.length?hole.map(Number).join(''):''}`;if(cache.has(id))return cache.get(id);
  const list=Array.from({length:w*h},(_,i)=>{const out=[];if(hole[i])return out;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const x=i%w+dx,y=Math.floor(i/w)+dy,j=y*w+x;if((dx||dy)&&x>=0&&y>=0&&x<w&&y<h&&!hole[j])out.push(j);}return out;});
  if(cache.size>40)cache.clear();cache.set(id,list);return list;
}
// Alle Verteilungen einer Gruppe zusammenhängender Felder: je Minenzahl, welche Felder dabei eine Mine sein oder frei sein können
function cases(group,rules,budget){
  const at=new Map(group.map((c,k)=>[c,k])),of=group.map(()=>[]),need=rules.map((r)=>r.n),open=rules.map((r)=>r.cells.length),set=Array(group.length).fill(0),found=new Map();
  rules.forEach((r,k)=>r.cells.forEach((c)=>of[at.get(c)].push(k)));let nodes=0;
  (function walk(i,sum){
    if(++nodes>budget)return;
    if(i===group.length){const f=found.get(sum)||{mine:Array(group.length).fill(false),free:Array(group.length).fill(false)};set.forEach((v,k)=>{f[v?'mine':'free'][k]=true;});found.set(sum,f);return;}
    for(const v of [0,1]){
      let ok=true;for(const k of of[i]){need[k]-=v;open[k]--;if(need[k]<0||need[k]>open[k])ok=false;}
      set[i]=v;if(ok)walk(i+1,sum+v);for(const k of of[i]){need[k]+=v;open[k]++;}
    }
  })(0,0);
  return nodes>budget?null:found;
}
// Nächster sicherer Schritt: {tech, from: Zahlen, safe: sichere Felder} oder null. num(i) nur für offene Felder.
export function step({w,h,hole=[],opened,num,mines}){
  const near=around(w,h,hole),known=new Set(),size=w*h;
  for(let guard=0;guard<size;guard++){
    let grew=false;const rules=[];
    for(let i=0;i<size;i++){if(!opened[i]||hole[i])continue;let left=num(i);const cells=near[i].filter((j)=>{if(opened[j])return false;if(known.has(j)){left--;return false;}return true;});if(cells.length)rules.push({from:i,cells,n:left});}
    const easy=rules.find((r)=>!r.n);if(easy)return {tech:'count',from:[easy.from],safe:easy.cells};
    for(const r of rules)if(r.n===r.cells.length)for(const c of r.cells)if(!known.has(c)){known.add(c);grew=true;}
    if(grew)continue;
    // Zwei Zahlen: Reichen die Minen, die nur B sieht, gerade für den Unterschied, sind das Minen und der Rest von A ist frei
    for(const a of rules){for(const b of rules){
      if(a===b)continue;const ax=a.from%w,bx=b.from%w;if(Math.abs(ax-bx)>2||Math.abs(a.from-ax-b.from+bx)>2*w)continue;
      const onlyA=a.cells.filter((c)=>!b.cells.includes(c)),onlyB=b.cells.filter((c)=>!a.cells.includes(c));if(onlyA.length===a.cells.length||b.n-a.n!==onlyB.length)continue;
      if(onlyA.length)return {tech:'pair',from:[a.from,b.from],safe:onlyA};
      for(const c of onlyB)if(!known.has(c)){known.add(c);grew=true;}
    }if(grew)break;}
    if(grew)continue;
    // Gruppen von Feldern, die über Zahlen zusammenhängen
    const groups=[],where=new Map();
    for(const r of rules){const hit=[...new Set(r.cells.map((c)=>where.get(c)).filter(Boolean))],g=hit[0]||{cells:[],rules:[]};if(!hit.length)groups.push(g);for(const o of hit.slice(1)){g.cells.push(...o.cells);g.rules.push(...o.rules);o.cells.forEach((c)=>where.set(c,g));groups.splice(groups.indexOf(o),1);}for(const c of r.cells)if(!where.has(c)){where.set(c,g);g.cells.push(c);}g.rules.push(r);}
    const rest=[];for(let i=0;i<size;i++)if(!opened[i]&&!hole[i]&&!known.has(i)&&!where.has(i))rest.push(i);
    const left=mines-known.size,results=groups.map((g)=>cases(g.cells,g.rules,60000));if(results.some((r)=>!r))return null;
    // Welche Minenzahlen passen je Gruppe zur Gesamtzahl?
    const sums=(skip)=>results.reduce((acc,r,k)=>k===skip?acc:new Set([...acc].flatMap((a)=>[...r.keys()].map((b)=>a+b))),new Set([0]));
    const fits=(total)=>total<=left&&left-total<=rest.length;
    let alone=null,withTotal=null;
    for(const [k,g]of groups.entries()){
      const others=[...sums(k)],fit=[...results[k]].filter(([n])=>others.some((o)=>fits(o+n)));if(!fit.length)return null;
      g.cells.forEach((c,i)=>{const any=(list)=>list.some((f)=>f.mine[i]);if(!any(fit.map(([,f])=>f)))(any([...results[k].values()])?withTotal||=[]:alone||=[]).push(c);if(!fit.some(([,f])=>f.free[i])&&!known.has(c)){known.add(c);grew=true;}});
      if(alone)return {tech:'cases',from:g.rules.filter((r)=>r.cells.some((c)=>alone.includes(c))).map((r)=>r.from),safe:alone};
    }
    if(withTotal)return {tech:'total',from:[],safe:withTotal};
    const totals=[...sums(-1)].filter(fits);if(rest.length&&totals.length&&totals.every((t)=>t===left))return {tech:'total',from:[],safe:rest};
    if(!grew)return null;
  }
  return null;
}
// Löst ein ganzes Feld ab dem ersten Klick. hardest: schwerstes nötiges Verfahren
export function solve({w,h,hole=[],mines,first}){
  const near=around(w,h,hole),bomb=new Set(mines),opened=Array(w*h).fill(false),num=(i)=>near[i].filter((j)=>bomb.has(j)).length,used={};let hardest=0;
  const dig=(start)=>{const queue=[start];while(queue.length){const i=queue.pop();if(opened[i])continue;opened[i]=true;if(!num(i))queue.push(...near[i].filter((j)=>!opened[j]));}};
  if(bomb.has(first)||hole[first])return {solved:false,hardest,used};dig(first);const goal=w*h-hole.filter(Boolean).length-mines.length;
  while(opened.filter(Boolean).length<goal){const s=step({w,h,hole,opened,num,mines:mines.length});if(!s)return {solved:false,hardest,used};if(s.safe.some((i)=>bomb.has(i)))throw Error('unsound');hardest=Math.max(hardest,TECHS.indexOf(s.tech));used[s.tech]=(used[s.tech]||0)+1;s.safe.forEach(dig);}
  return {solved:true,hardest,used};
}
// Mindestzahl der Klicks (3BV): Maß für die Goldzeit
export function clicks({w,h,hole=[],mines}){
  const near=around(w,h,hole),bomb=new Set(mines),num=(i)=>near[i].filter((j)=>bomb.has(j)).length,seen=new Set();let n=0;
  for(let i=0;i<w*h;i++){if(hole[i]||bomb.has(i)||num(i)||seen.has(i))continue;n++;const queue=[i];while(queue.length){const j=queue.pop();if(seen.has(j))continue;seen.add(j);if(!num(j))queue.push(...near[j]);}}
  for(let i=0;i<w*h;i++)if(!hole[i]&&!bomb.has(i)&&!seen.has(i))n++;return n;
}
