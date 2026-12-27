// Löst Sudoku mit den Verfahren, die auch Menschen benutzen. Liefert die Hinweise und die nachgewiesene Schwierigkeit.
// Ein Schritt nennt das Verfahren, die beteiligten Felder und entweder eine Zahl (place) oder Ausschlüsse (elim).
export const ALL=511;
export const box=(i)=>Math.floor(i/27)*3+Math.floor(i%9/3);
const nine=Array.from({length:9},(_,i)=>i);
// 0–8 Zeilen, 9–17 Spalten, 18–26 Blöcke
export const UNITS=[...nine.map((r)=>nine.map((c)=>r*9+c)),...nine.map((c)=>nine.map((r)=>r*9+c)),...nine.map((b)=>nine.map((k)=>Math.floor(b/3)*27+b%3*3+Math.floor(k/3)*9+k%3))];
const UNITS_OF=Array.from({length:81},(_,i)=>[Math.floor(i/9),9+i%9,18+box(i)]);
export const PEERS=Array.from({length:81},(_,i)=>[...new Set(UNITS_OF[i].flatMap((u)=>UNITS[u]))].filter((j)=>j!==i));
const BITS=Array.from({length:512},(_,m)=>m.toString(2).replaceAll('0','').length);
export const bits=(m)=>BITS[m];
export const digits=(m)=>nine.filter((d)=>m&(1<<d)).map((d)=>d+1);
const sees=(a,b)=>a!==b&&PEERS[a].includes(b);
// Die Stufe eines Rätsels ist das schwerste Verfahren, das der jeweils einfachste nächste Schritt verlangt.
export const TECHNIQUES={full:1,'hidden-box':1,'hidden-line':2,naked:2,locked:3,'naked-pair':4,'hidden-pair':4,'naked-triple':5,'hidden-triple':5,'x-wing':5,'xy-wing':6,swordfish:6};
const WEIGHT=[0,1,3,12,25,45,80];

export function candidatesOf(values,excluded){
  return values.map((v,i)=>{if(v)return 0;let used=0;for(const j of PEERS[i])if(values[j])used|=1<<(values[j]-1);return ALL&~used&~(excluded?.[i]||0);});
}
function* choose(list,n,start=0,picked=[]){
  if(picked.length===n){yield picked;return;}
  for(let i=start;i<=list.length-(n-picked.length);i++)yield* choose(list,n,i+1,[...picked,list[i]]);
}
const union=(cells,cand)=>cells.reduce((m,i)=>m|cand[i],0);
const remove=(cells,mask,cand)=>cells.filter((i)=>cand[i]&mask).map((i)=>[i,cand[i]&mask]);

function singles(values,cand){
  for(let u=0;u<27;u++){const empty=UNITS[u].filter((i)=>!values[i]);if(empty.length===1&&cand[empty[0]])return {tech:'full',unit:u,cells:[],place:[empty[0],digits(cand[empty[0]])[0]]};}
  for(const [from,to,tech]of [[18,27,'hidden-box'],[0,18,'hidden-line']]){
    for(let u=from;u<to;u++)for(let d=0;d<9;d++){
      const at=UNITS[u].filter((i)=>cand[i]&(1<<d));
      if(at.length===1&&!UNITS[u].some((i)=>values[i]===d+1))return {tech,unit:u,cells:blockers(values,u,d+1),place:[at[0],d+1]};
    }
  }
  const i=cand.findIndex((m)=>BITS[m]===1);
  return i<0?null:{tech:'naked',unit:-1,cells:PEERS[i].filter((j)=>values[j]).filter((j,k,all)=>all.findIndex((o)=>values[o]===values[j])===k),place:[i,digits(cand[i])[0]]};
}
// Gesetzte gleiche Zahlen, die in der Einheit die übrigen freien Felder sperren
function blockers(values,u,v){
  const out=new Set();
  for(const i of UNITS[u])if(!values[i]){const j=PEERS[i].find((p)=>values[p]===v);if(j!==undefined)out.add(j);}
  return [...out];
}
function locked(values,cand){
  for(let u=0;u<27;u++)for(let d=0;d<9;d++){
    const bit=1<<d,at=UNITS[u].filter((i)=>cand[i]&bit);if(at.length<2||at.length>3)continue;
    for(const other of UNITS_OF[at[0]]){
      if(other===u||(u<18&&other<18)||!at.every((i)=>UNITS[other].includes(i)))continue;
      const elim=remove(UNITS[other].filter((i)=>!at.includes(i)),bit,cand);
      if(elim.length)return {tech:'locked',unit:u,unit2:other,cells:at,mask:bit,elim};
    }
  }
  return null;
}
function subsets(values,cand,n){
  const name=n===2?'pair':'triple';
  for(let u=0;u<27;u++){
    const open=UNITS[u].filter((i)=>cand[i]);if(open.length<=n)continue;
    for(const cells of choose(open.filter((i)=>BITS[cand[i]]<=n),n)){
      const mask=union(cells,cand);if(BITS[mask]!==n)continue;
      const elim=remove(open.filter((i)=>!cells.includes(i)),mask,cand);
      if(elim.length)return {tech:`naked-${name}`,unit:u,cells,mask,elim};
    }
  }
  for(let u=0;u<27;u++){
    const open=UNITS[u].filter((i)=>cand[i]);if(open.length<=n)continue;
    const free=nine.filter((d)=>{const k=open.filter((i)=>cand[i]&(1<<d)).length;return k>=1&&k<=n;});
    for(const set of choose(free,n)){
      const mask=set.reduce((m,d)=>m|1<<d,0),cells=open.filter((i)=>cand[i]&mask);if(cells.length!==n)continue;
      const elim=remove(cells,ALL&~mask,cand);
      if(elim.length)return {tech:`hidden-${name}`,unit:u,cells,mask,elim};
    }
  }
  return null;
}
// n=2: X-Wing, n=3: Swordfish
function fish(values,cand,n){
  for(const [base,cover]of [[0,9],[9,0]])for(let d=0;d<9;d++){
    const bit=1<<d,lines=nine.map((k)=>({u:base+k,at:UNITS[base+k].filter((i)=>cand[i]&bit)})).filter((l)=>l.at.length>=2&&l.at.length<=n);
    for(const set of choose(lines,n)){
      const cells=set.flatMap((l)=>l.at),across=new Set(cells.map((i)=>cover?i%9:Math.floor(i/9)));if(across.size!==n)continue;
      const elim=remove([...across].flatMap((k)=>UNITS[cover+k]).filter((i)=>!cells.includes(i)),bit,cand);
      if(elim.length)return {tech:n===2?'x-wing':'swordfish',unit:set[0].u,units:set.map((l)=>l.u),cells,mask:bit,elim};
    }
  }
  return null;
}
function xyWing(values,cand){
  const two=nine.flatMap((r)=>UNITS[r]).filter((i)=>BITS[cand[i]]===2);
  for(const p of two){
    const wings=two.filter((i)=>sees(p,i)&&BITS[cand[i]&cand[p]]===1);
    for(const [a,b]of choose(wings,2)){
      const z=cand[a]&cand[b];if((cand[a]&cand[p])===(cand[b]&cand[p])||BITS[z]!==1||z&cand[p])continue;
      const elim=remove(PEERS[a].filter((i)=>i!==p&&sees(b,i)),z,cand);
      if(elim.length)return {tech:'xy-wing',unit:-1,cells:[p,a,b],mask:z,elim};
    }
  }
  return null;
}
// Der einfachste mögliche nächste Schritt oder null
export function findStep(values,cand,maxTier=6){
  return singles(values,cand)||(maxTier>=3&&locked(values,cand))||(maxTier>=4&&subsets(values,cand,2))||(maxTier>=5&&(subsets(values,cand,3)||fish(values,cand,2)))||(maxTier>=6&&(xyWing(values,cand)||fish(values,cand,3)))||null;
}
export function applyStep(values,cand,step){
  if(!step.place){for(const [i,m]of step.elim)cand[i]&=~m;return;}
  const [i,v]=step.place;values[i]=v;cand[i]=0;for(const j of PEERS[i])cand[j]&=~(1<<(v-1));
}
// tier 1–6; 0 heißt: mit diesen Verfahren nicht vollständig lösbar, also ohne belegte Einstufung
export function grade(givens,maxTier=6){
  const values=[...givens],cand=candidatesOf(values);let tier=0,effort=0;const used={};
  for(let left=values.filter((v)=>!v).length;left>0;){
    const step=findStep(values,cand,maxTier);if(!step)return {tier:0,effort,used};
    const t=TECHNIQUES[step.tech];tier=Math.max(tier,t);effort+=WEIGHT[t];used[step.tech]=(used[step.tech]||0)+1;
    applyStep(values,cand,step);if(step.place)left--;
  }
  return {tier,effort,used,solution:values};
}
