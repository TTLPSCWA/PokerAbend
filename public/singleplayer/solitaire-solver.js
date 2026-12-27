// Löser für Klondike. Er kennt das ganze Blatt, auch verdeckte Karten, und sucht einen Weg bis zum letzten Ass-König-Stapel.
// Karten als Zahl 0–51: Farbe*13+Rang, Farben in der Reihenfolge c d h s (d und h sind rot).
const RANKS='A23456789TJQK',SUITS='cdhs';
const code=(c)=>SUITS.indexOf(c[1])*13+RANKS.indexOf(c[0]),rank=(c)=>c%13,suit=(c)=>c/13|0,red=(c)=>{const s=suit(c);return s===1||s===2;};
const chr=(c)=>String.fromCharCode(c+40);
// Vorrat als feste Reihenfolge des Aufdeckens: q[0..w-1] liegen auf der Ablage, q[w] kommt als Nächste. Zurücklegen ändert nur w.
function* reachable(q,w,draw,passes){
  let cost=0,at=w,left=passes;if(at)yield [at,0,left];
  for(let turn=0;turn<2;turn++){
    while(at<q.length){at=Math.min(q.length,at+draw);cost++;yield [at,cost,left];}
    if(left<=0||!q.length||turn)return;left--;at=0;cost++;
  }
}
class Heap{
  constructor(){this.a=[];}
  push(x){const a=this.a;let i=a.length;a.push(x);while(i){const p=(i-1)>>1;if(a[p].f<=x.f)break;a[i]=a[p];i=p;}a[i]=x;}
  pop(){const a=this.a,top=a[0],x=a.pop();if(a.length){let i=0;for(;;){let c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1].f<a[c].f)c++;if(a[c].f>=x.f)break;a[i]=a[c];i=c;}a[i]=x;}return top;}
}
/**
 * Bester-zuerst-Suche. Gibt nach je 200 Stellungen die Kontrolle ab. Ergebnis: Liste von Zügen für die Regeln, [] wenn schon gewonnen, null ohne Fund.
 * rules: {draw, redeals}, options: {nodes, weight} – weight gewichtet kurze Wege höher.
 */
export function* solve(s,rules,{nodes=30000,weight=.35,left=Infinity}={}){
  const start={t:s.tableau.map((p)=>p.map((x)=>code(x.c))),d:s.tableau.map((p)=>{const i=p.findIndex((x)=>x.up);return i<0?p.length:i;}),f:s.foundations.map((x)=>x.length),q:[...s.waste,...[...s.stock].reverse()].map(code),w:s.waste.length,r:rules.redeals,g:0,up:null,m:null};
  const estimate=(n)=>{
    let h=52-(n.f[0]+n.f[1]+n.f[2]+n.f[3]);h+=n.q.length*.6;
    for(let c=0;c<7;c++){const p=n.t[c];h+=n.d[c]*3.2;for(let i=0;i<p.length;i++){const k=p[i];for(let j=i+1;j<p.length;j++)if(suit(p[j])===suit(k)&&p[j]>k&&i<n.d[c]){h+=.8;}}}
    return h;
  };
  const key=(n)=>`${n.t.map((p,i)=>String.fromCharCode(33+n.d[i])+p.map(chr).join('')).sort().join('!')}~${n.f}~${n.w}~${rules.redeals===Infinity?'':n.r}~${n.q.length}`;
  const seen=new Map(),heap=new Heap();heap.push({f:estimate(start),n:start});seen.set(key(start),0);
  let count=0;
  while(heap.a.length&&count<nodes){
    const {n}=heap.pop();count++;if(count%200===0)yield count;
    if(n.f[0]+n.f[1]+n.f[2]+n.f[3]===52){const path=[];for(let x=n;x.up;x=x.up)path.unshift(...x.m);return Object.assign(path,{count});}
    const next=(change,m,cost)=>{const g=n.g+cost;if(g>left)return;const x={t:n.t,d:n.d,f:n.f,q:n.q,w:n.w,r:n.r,g,up:n,m};change(x);const k=key(x),old=seen.get(k);if(old!==undefined&&old<=g)return;seen.set(k,g);heap.push({f:estimate(x)+g*weight,n:x});};
    const low=(c)=>{const f=n.f,s1=red(c)?0:1,s2=red(c)?3:2;return rank(c)<=Math.min(f[s1],f[s2])+1;}; // darunter wird diese Karte auf den Reihen nicht mehr gebraucht
    const lift=(x,c,i)=>{x.t=x.t.slice();x.t[c]=x.t[c].slice(0,i);if(x.d[c]>=i&&i>0){x.d=x.d.slice();x.d[c]=i-1;}else if(!i&&x.d[c]){x.d=x.d.slice();x.d[c]=0;}};
    const home=(x,k)=>{x.f=x.f.slice();x.f[suit(k)]++;};
    // Sichere Karten sofort ablegen, dann entfällt jede andere Möglichkeit
    let forced=false;
    for(let c=0;c<7&&!forced;c++){const p=n.t[c],k=p[p.length-1];if(k!==undefined&&n.f[suit(k)]===rank(k)&&low(k)){forced=true;next((x)=>{lift(x,c,p.length-1);home(x,k);},[{from:{k:'tab',col:c,index:p.length-1},to:{k:'found'}}],1);}}
    if(forced)continue;
    for(let c=0;c<7;c++){
      const p=n.t[c];if(!p.length)continue;const k=p[p.length-1];
      if(n.f[suit(k)]===rank(k))next((x)=>{lift(x,c,p.length-1);home(x,k);},[{from:{k:'tab',col:c,index:p.length-1},to:{k:'found'}}],1);
      for(let i=n.d[c];i<p.length;i++){
        const h=p[i];
        // Teilstapel nur, wenn die freigelegte Karte sofort abgelegt werden kann
        if(i>n.d[c]){const u=p[i-1];if(n.f[suit(u)]!==rank(u))continue;}
        if(rank(h)===12&&!i)continue;let empty=false;
        for(let to=0;to<7;to++){
          if(to===c)continue;const q=n.t[to],z=q[q.length-1];
          if(z===undefined){if(rank(h)!==12||empty)continue;empty=true;}else if(rank(z)!==rank(h)+1||red(z)===red(h))continue;
          next((x)=>{const run=p.slice(i);lift(x,c,i);x.t[to]=x.t[to].concat(run);},[{from:{k:'tab',col:c,index:i},to:{k:'tab',col:to}}],1);
        }
      }
    }
    const tried=new Set();
    for(const [w,cost,r]of reachable(n.q,n.w,rules.draw,n.r)){
      const k=n.q[w-1];if(tried.has(w))continue;tried.add(w);
      const draws=Array(cost).fill({draw:true}),take=(x)=>{x.q=n.q.slice(0,w-1).concat(n.q.slice(w));x.w=w-1;x.r=r;};
      if(n.f[suit(k)]===rank(k)){next((x)=>{take(x);home(x,k);},[...draws,{from:{k:'waste'},to:{k:'found'}}],cost+1);if(low(k)&&rules.draw===1&&rules.redeals===Infinity)continue;}
      let empty=false;
      for(let to=0;to<7;to++){const q=n.t[to],z=q[q.length-1];if(z===undefined){if(rank(k)!==12||empty)continue;empty=true;}else if(rank(z)!==rank(k)+1||red(z)===red(k))continue;
        next((x)=>{take(x);x.t=x.t.slice();x.t[to]=x.t[to].concat(k);},[...draws,{from:{k:'waste'},to:{k:'tab',col:to}}],cost+1);}
    }
    // Vom Fundament zurück, wenn dort sonst nichts weitergeht
    for(let u=0;u<4;u++){const r0=n.f[u]-1;if(r0<1)continue;const k=u*13+r0;if(low(k))continue;for(let to=0;to<7;to++){const q=n.t[to],z=q[q.length-1];if(z===undefined||rank(z)!==r0+1||red(z)===red(k))continue;next((x)=>{x.f=x.f.slice();x.f[u]--;x.t=x.t.slice();x.t[to]=x.t[to].concat(k);},[{from:{k:'found',suit:u},to:{k:'tab',col:to}}],1.5);}}
  }
  return null;
}
export function run(gen){let r;do r=gen.next();while(!r.done);return r.value;}
