// Testspieler für Wellenwacht: baut nur mit dem Geld, das die Mission hergibt, und kennt nur, was auch Spielende sehen.
// planner denkt mit (gute Plätze, passende Türme, Ausbau), casual baut wahllos an den Weg und baut kaum aus.
import * as td from '../../public/singleplayer/wellenwacht-logic.js';
const xy=(m,i)=>({x:i%m.width+.5,y:Math.floor(i/m.width)+.5}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function lanes(s){
  const m=td.MAPS[s.map],paths=m.starts.map((st)=>td.route(s,st).map((c)=>({...xy(m,c),w:m.terrain[c]===','?1.6:1})));
  // Schlecht gedeckte Wege zählen mehr
  const guard=paths.map((path)=>s.towers.reduce((n,t)=>{const k=td.towerStats(t,s);return n+cover(path,xy(m,t.cell),k.range)*k.damage/k.interval;},0)),low=Math.min(...guard)+60,ground=paths.flatMap((path,i)=>path.map((c)=>({...c,w:c.w*(low/(guard[i]+60))**1.5})));
  const air=m.starts.flatMap((st,i)=>{const {a,b,length}=td.flight(m,{cell:st,id:i+1});return Array.from({length:Math.round(length)},(_,n)=>({x:a.x+(b.x-a.x)*n/length,y:a.y+(b.y-a.y)*n/length,w:1/m.starts.length}));});
  return {ground,air};
}
const cover=(cells,p,range)=>cells.reduce((n,c)=>n+(dist(c,p)<=range?c.w:0),0);
const flying=(s)=>[1,2,3,4,5].some((n)=>td.planWave(s,s.wave+n).some((k)=>td.ENEMIES[k].fly));
const armored=(s)=>[1,2,3].some((n)=>td.planWave(s,s.wave+n).some((k)=>td.ENEMIES[k].armor));
function value(s,kind,p,L,air,hard){
  const k=td.TOWERS[kind],have=s.towers.filter((t)=>t.kind===kind).length;
  if(kind==='beacon'){const near=s.towers.filter((t)=>t.kind!=='beacon'&&dist(xy(td.MAPS[s.map],t.cell),p)<=k.range).length;return near>=4&&have<s.towers.length/8&&!s.towers.some((t)=>t.kind==='beacon'&&dist(xy(td.MAPS[s.map],t.cell),p)<=2.5)?near*2.2:0;}
  const reach=cover(L.ground,p,k.range)+(air&&k.air?cover(L.air,p,k.range)*1.5:0);
  const dps=(k.damage*(hard&&!k.pierce?.65:1)*(k.splash?2.6:1)*(k.chain?1.9:1)+(k.poison||0)*2.2)/k.interval;
  return reach*(kind==='frost'?(have<1+s.towers.length/6?34:4):dps)*1/(k.cost+20)*(1-Math.min(.5,have*.04));
}
// Beim Vorrat hört der Ausbau nach gut der Hälfte der Wellen auf
const lastSpend=(s)=>Math.round(td.lastWave(s)*.55);
export function planner(s){
  const m=td.MAPS[s.map],kinds=td.allowed(s),goal=td.goalOf(s),saving=goal.type==='hoard'&&s.wave>lastSpend(s)&&s.lives>td.maxLives(s)*.5;
  if(saving)return;
  for(let guard=0;guard<40;guard++){
    const L=lanes(s),air=flying(s),hard=armored(s);let best=null;
    if(s.towers.length<30)for(const kind of kinds)if(s.coins>=td.TOWERS[kind].cost)for(let c=0;c<m.terrain.length;c++){
      if(!'.+^'.includes(m.terrain[c]))continue;const p=xy(m,c);let v=value(s,kind,p,L,air,hard);if(m.terrain[c]==='^')v*=1.15;if(!best||v>best.v)best={v,kind,c,p};
    }
    // Ausbau lohnt sich, sobald ein paar Türme stehen
    const ups=s.towers.filter((t)=>t.level<4&&s.coins>=td.upgradeCost(t)).map((t)=>{const k=td.towerStats(t,s),p=xy(m,t.cell),reach=t.kind==='beacon'?4:cover(L.ground,p,k.range)+(air&&k.air?cover(L.air,p,k.range):0),gain=t.kind==='frost'?6:t.kind==='beacon'?14:((k.damage*(k.splash?2.6:1)*(k.chain?1.9:1)+(k.poison||0)*2.2)/k.interval)*(t.level===3?.8:.5);return {t,v:reach*gain/(td.upgradeCost(t)+5)};}).sort((a,b)=>b.v-a.v)[0];
    if(ups&&(s.towers.length>=5||!best)&&(!best||ups.v>best.v*.8)){const pick=ups.t.kind==='cannon'?(air&&s.towers.filter((t)=>t.branch==='b').length<2?'b':'a'):ups.t.kind==='bolt'?(hard?'b':'a'):ups.t.kind==='lance'?'a':ups.t.kind==='beacon'?'a':'b';if(td.upgrade(s,ups.t.cell,pick))continue;}
    if(!best||best.v<=0)return;
    if(!td.buy(s,best.c,best.kind).ok){// gesperrt oder belegt: nächstbester Platz
      const list=[];for(let c=0;c<m.terrain.length;c++)if('.+^'.includes(m.terrain[c])&&!td.placement(s,c,best.kind))list.push([value(s,best.kind,xy(m,c),L,air,hard),c]);
      list.sort((a,b)=>b[0]-a[0]);if(!list.length||!td.buy(s,list[0][1],best.kind).ok)return;
    }
  }
}
export function casual(s){
  const m=td.MAPS[s.map],kinds=td.allowed(s);
  for(let guard=0;guard<30;guard++){
    const n=s.towers.length,kind=kinds[n%kinds.length],L=lanes(s).ground;if(n>=12){const t=s.towers.find((t)=>t.level<2);if(!t||!td.upgrade(s,t.cell))return;continue;}
    let done=false;for(let i=(n*7)%L.length,k=0;k<L.length&&!done;k++,i=(i+5)%L.length)for(const c of td.adjacent(Math.floor(L[i].y)*m.width+Math.floor(L[i].x),s.map))if(td.buy(s,c,kind).ok){done=true;break;}
    if(!done)return;
  }
}
export function play(options,bot,{until=Infinity}={}){
  const s=td.create(options);let ticks=0;bot(s);const log=[];
  while(s.status==='playing'&&s.wave<until){
    if(!s.active){bot(s);log.push(s.lives);td.startWave(s);}
    for(let i=0;s.active&&s.status==='playing';i++){if(i>600)throw Error(`${s.map} Welle ${s.wave} endet nicht`);ticks+=td.advance(s,2);}
  }
  return {s,ticks,log};
}
