// Fixed-step simulation. Reverse breadth-first search is shortest-path finding on this unit-cost grid.
import {integer,rng} from './random.js';
import {MAPS,MISSIONS,mission} from './wellenwacht-maps.js';
import {seedOf} from './progress.js';
export {MAPS,MISSIONS,mission};
export const STEP=.05,WAVES=12,MAX_WAVE=999,CLASSIC=['meadow','delta'],SELL=.65;
export const TOWERS={
  bolt:{name:['Nadelwerk','Needlework'],cost:45,range:3,damage:10,interval:.6,air:true,color:'#f5c56b',branches:{a:{name:['Schnellfeuer','Rapid fire'],text:['Schießt fast doppelt so schnell','Fires almost twice as fast'],interval:.55},b:{name:['Durchschlag','Piercing'],text:['Mehr Schaden, ignoriert Panzerung','More damage, ignores armour'],damage:1.5,pierce:true}}},
  cannon:{name:['Glutkessel','Ember cannon'],cost:80,range:3.2,damage:28,interval:1.35,splash:1.2,color:'#f69b72',branches:{a:{name:['Großkaliber','Heavy shell'],text:['Größere Explosion','Larger blast'],damage:1.3,splash:1.9},b:{name:['Flak','Flak'],text:['Trifft auch Flieger, mehr Reichweite','Also hits flyers, more range'],damage:1.15,range:.8,air:true}}},
  frost:{name:['Raureif','Rime spire'],cost:65,range:2.8,damage:5,interval:.85,slow:.5,air:true,color:'#7ddde3',branches:{a:{name:['Tiefkühlung','Deep freeze'],text:['Bremst stärker und länger','Slows harder and longer'],slow:.3,chill:2.6},b:{name:['Frostwelle','Frost wave'],text:['Bremst alle in Reichweite','Slows everything in range'],nova:true,damage:1.6}}},
  arc:{name:['Funkenmast','Spark mast'],cost:100,range:3.1,damage:19,interval:1,chain:3,air:true,color:'#bbadff',branches:{a:{name:['Gewitter','Thunderstorm'],text:['Springt auf bis zu sieben Gegner','Jumps to up to seven enemies'],chain:7},b:{name:['Überladung','Overcharge'],text:['Deutlich mehr Schaden','Much more damage'],damage:1.8}}},
  lance:{name:['Sonnenlinse','Sun lens'],cost:120,range:4.6,damage:62,interval:2.1,pierce:true,air:true,aim:'strong',color:'#ffe58a',branches:{a:{name:['Brennglas','Burning glass'],text:['Doppelter Schaden an Endgegnern','Double damage to bosses'],boss:2,damage:1.2},b:{name:['Weitblick','Far sight'],text:['Viel mehr Reichweite','Much more range'],range:2,damage:1.25}}},
  venom:{name:['Giftdorn','Venom thorn'],cost:75,range:2.9,damage:4,interval:1.1,poison:11,air:true,aim:'fresh',color:'#a8d957',branches:{a:{name:['Seuche','Plague'],text:['Vergiftet die ganze Gruppe','Poisons the whole group'],splash:1.3},b:{name:['Nervengift','Nerve toxin'],text:['Vergiftete nehmen 25 % mehr Schaden','Poisoned enemies take 25% more damage'],poison:1.5,frail:true}}},
  beacon:{name:['Signalturm','Signal tower'],cost:90,range:1.6,damage:0,interval:1,boost:.2,color:'#ff9fbe',branches:{a:{name:['Kriegstrommel','War drum'],text:['Stärkerer Schub','Stronger boost'],boost:.45},b:{name:['Goldader','Gold vein'],text:['Bringt nach jeder Welle 25 Münzen','Earns 25 coins after every wave'],income:25}}},
};
// armor: fester Abzug je Treffer. harm: Verlust an der Basis. Flieger ignorieren Wege, Glutläufer lassen sich nicht bremsen.
export const ENEMIES={
  crawler:{name:['Kriecher','Crawler'],hp:38,speed:1.05,reward:7,color:'#dbb76b'},
  sprinter:{name:['Flitzer','Sprinter'],hp:25,speed:1.85,reward:7,color:'#86d4b5'},
  armored:{name:['Panzerling','Armoured beetle'],hp:100,speed:.65,reward:14,color:'#e69382'},
  swarm:{name:['Schwärmer','Swarm mote'],hp:17,speed:1.4,reward:4,color:'#b5a0e5'},
  shell:{name:['Bollwerk','Bulwark'],hp:75,speed:.8,reward:13,armor:7,color:'#9fb4c4'},
  glider:{name:['Segler','Glider'],hp:34,speed:1.25,reward:9,fly:true,color:'#8fd0ff'},
  mender:{name:['Heiler','Mender'],hp:60,speed:.95,reward:14,heal:6,color:'#f2f0d8'},
  splitter:{name:['Knospe','Budling'],hp:62,speed:.9,reward:6,split:3,color:'#f2a7cf'},
  ember:{name:['Glutläufer','Ember runner'],hp:48,speed:1.25,reward:9,warm:true,color:'#ff7a45'},
  colossus:{name:['Koloss','Colossus'],hp:820,speed:.5,reward:120,armor:5,harm:6,boss:true,color:'#c98f5a'},
  brood:{name:['Brutmutter','Broodmother'],hp:700,speed:.55,reward:120,brood:2.6,harm:6,boss:true,color:'#d07adf'},
  kite:{name:['Sturmdrache','Storm kite'],hp:560,speed:.6,reward:120,fly:true,stun:4,harm:6,boss:true,color:'#6fa8ff'},
};
export const DIFFICULTIES={easy:{hp:.8,lives:20,money:210},normal:{hp:1,lives:15,money:180},hard:{hp:1.25,lives:10,money:165}};
const LIVES={easy:1.3,normal:1,hard:.7},AIMS=['first','strong','near','fresh'];
export const maxLives=(s)=>s.mission?Math.round(mission(s.mission).lives*LIVES[s.difficulty]):DIFFICULTIES[s.difficulty].lives;
export const lastWave=(s)=>s.mission?mission(s.mission).waves:s.endless?MAX_WAVE:WAVES;
export const allowed=(s)=>s.mission?mission(s.mission).towers:Object.keys(TOWERS);
export const goalOf=(s)=>s.mission?mission(s.mission).goal:{type:'hold'};
const adjacentOn=(m,i)=>[i-m.width,i+1,i+m.width,i-1].filter((j)=>j>=0&&j<m.width*m.height&&Math.abs(j%m.width-i%m.width)+Math.abs(Math.floor(j/m.width)-Math.floor(i/m.width))===1);
export const adjacent=(i,map='meadow')=>adjacentOn(MAPS[map],i);
const at=(m,i)=>({x:i%m.width+.5,y:Math.floor(i/m.width)+.5}),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function distances(map,towers=[]){
  const m=MAPS[map];if(!m)return [];
  const blocked=new Set(towers.map((t)=>t.cell)),d=Array(m.width*m.height).fill(-1),queue=[...m.goals];m.goals.forEach((g)=>{d[g]=0;});
  for(let head=0;head<queue.length;head++)for(const n of adjacentOn(m,queue[head]))if(d[n]<0&&!blocked.has(n)&&'.=,SG'.includes(m.terrain[n])){d[n]=d[queue[head]]+1;queue.push(n);}
  return d;
}
export function route(s,start=MAPS[s.map].starts[0]){
  const m=MAPS[s.map],d=distances(s.map,s.towers),out=[start];if(d[start]<0)return [];
  while(d[out.at(-1)]>0){const n=adjacentOn(m,out.at(-1)).find((n)=>d[n]===d[out.at(-1)]-1);if(n===undefined||out.length>m.width*m.height)return [];out.push(n);}return out;
}
const goalFor=(m,e)=>m.goals[e.id%m.goals.length];
export function flight(m,e){const a=at(m,e.cell),b=at(m,goalFor(m,e));return {a,b,length:distance(a,b)};}
export function create({map='meadow',difficulty='normal',seed=1,mission:id,endless=false}={}){
  const M=mission(id);if(M)map=M.map;
  if(!Object.hasOwn(MAPS,map))map='meadow';if(!Object.hasOwn(DIFFICULTIES,difficulty))difficulty='normal';
  const s={id:`ww-${seed>>>0}`,map,difficulty,coins:DIFFICULTIES[difficulty].money,lives:DIFFICULTIES[difficulty].lives,wave:0,status:'playing',paused:false,speed:1,time:0,carry:0,nextId:1,towers:[],enemies:[],queue:[],spawnIn:0,active:false,kills:0,shots:[],selected:-1};
  if(M){s.mission=M.id;s.coins=Math.round(M.coins*(difficulty==='easy'?1.15:difficulty==='hard'?.92:1));s.lives=maxLives(s);if(M.goal.type==='storm'){s.auto=true;s.rest=M.goal.rest;}}
  else if(endless){s.endless=true;s.coins+=80;}
  return s;
}
export function position(s,e){
  const m=MAPS[s.map];
  if(ENEMIES[e.kind].fly){const {a,b}=flight(m,e);return {x:a.x+(b.x-a.x)*e.progress,y:a.y+(b.y-a.y)*e.progress};}
  const p=e.next===null?0:e.progress,a=at(m,e.cell),b=e.next===null?a:at(m,e.next);return {x:a.x+(b.x-a.x)*p,y:a.y+(b.y-a.y)*p};
}
// Stufe 4 ist eine von zwei Spezialisierungen und kostet das Doppelte des Grundpreises
const STEPS=[0,1,.8,1.2,2];
export const upgradeCost=(t)=>Math.round(TOWERS[t.kind].cost*(STEPS[t.level+1]||0));
export const investment=(t)=>STEPS.slice(1,t.level+1).reduce((sum,f)=>sum+Math.round(TOWERS[t.kind].cost*f),0);
export const sellValue=(t)=>Math.floor(investment(t)*SELL);
export function towerStats(t,s){
  const {branches,...k}=TOWERS[t.kind],b=t.level>3?branches[t.branch]:{},n=Math.min(3,t.level)-1,grow=1+n*.65,high=s&&MAPS[s.map].terrain[t.cell]==='^'?.7:0;
  return {...k,range:k.range+n*.3+(b.range||0)+high,damage:k.damage*grow*(b.damage||1),interval:k.interval/(1+n*.12)*(b.interval||1),
    ...(k.slow&&{slow:b.slow||k.slow,chill:b.chill||1.6}),...(k.poison&&{poison:k.poison*grow*(b.poison||1)}),...(k.boost&&{boost:(b.boost||k.boost+n*.05)}),
    ...(b.splash&&{splash:b.splash}),...(b.chain&&{chain:b.chain}),...(b.pierce&&{pierce:true}),...(b.air&&{air:true}),...(b.nova&&{nova:true}),...(b.boss&&{boss:b.boss}),...(b.frail&&{frail:true}),...(b.income&&{income:b.income})};
}
// Abgeleitete Werte je Aufstellung. Sie stehen nicht im Spielstand und werden nur nach einer Änderung neu berechnet.
const cache=new WeakMap();
function layout(s){
  const sig=s.map+s.towers.map((t)=>`${t.cell}${t.kind}${t.level}${t.branch||''}`).join();let c=cache.get(s);
  if(c?.sig!==sig){
    const m=MAPS[s.map],stats=new Map(s.towers.map((t)=>[t.cell,towerStats(t,s)])),beacons=s.towers.filter((t)=>t.kind==='beacon');
    // Mehrere Signaltürme addieren sich nicht: Es zählt der stärkste in Reichweite
    for(const t of s.towers)if(t.kind!=='beacon'){const k=stats.get(t.cell),boost=Math.max(0,...beacons.filter((b)=>distance(at(m,b.cell),at(m,t.cell))<=stats.get(b.cell).range).map((b)=>stats.get(b.cell).boost));if(boost){k.boosted=boost;k.damage*=1+boost;if(k.poison)k.poison*=1+boost;}}
    c={sig,d:distances(s.map,s.towers),stats};cache.set(s,c);
  }
  return c;
}
export const statsOf=(s,t)=>layout(s).stats.get(t.cell)||towerStats(t,s);
export function placement(s,cell,kind){
  if(s.paused||s.status!=='playing')return 'inactive';
  const m=MAPS[s.map];if(!Object.hasOwn(TOWERS,kind)||!allowed(s).includes(kind)||!integer(cell,0,m.width*m.height-1)||!'.+^'.includes(m.terrain[cell])||s.towers.some((t)=>t.cell===cell))return 'occupied';
  const walkers=s.enemies.filter((e)=>!ENEMIES[e.kind]?.fly);
  if(walkers.some((e)=>e.cell===cell||e.next===cell))return 'enemy';
  const goal=goalOf(s);if(goal.type==='towers'&&s.towers.length>=goal.max)return 'limit';
  if(s.coins<TOWERS[kind].cost)return 'money';
  if(m.terrain[cell]!=='.')return null;
  const d=distances(s.map,[...s.towers,{cell}]);
  if([...m.starts,...walkers.flatMap((e)=>[e.cell,...(e.next===null?[]:[e.next])])].some((i)=>d[i]<0))return 'blocked';return null;
}
export function buy(s,cell,kind){const error=placement(s,cell,kind);if(error)return {ok:false,error};s.coins-=TOWERS[kind].cost;s.towers.push({cell,kind,level:1,cooldown:0});return {ok:true};}
const towerAt=(s,cell)=>s.paused||s.status!=='playing'?null:s.towers.find((t)=>t.cell===cell);
export function upgrade(s,cell,branch){
  const t=towerAt(s,cell);if(!t||t.level>=4||t.level===3&&!['a','b'].includes(branch)||s.coins<upgradeCost(t))return false;
  s.coins-=upgradeCost(t);t.level++;if(t.level===4)t.branch=branch;return true;
}
export function sell(s,cell){const t=towerAt(s,cell);if(!t)return false;s.coins+=sellValue(t);s.towers=s.towers.filter((x)=>x!==t);return true;}
export function aim(s,cell,mode){const t=towerAt(s,cell);if(!t||!AIMS.includes(mode)||t.kind==='beacon')return false;t.aim=mode;return true;}
export function waveQueue(wave){const kinds=['crawler','sprinter','swarm','armored'];return Array.from({length:6+wave*2},(_,i)=>wave<2?'crawler':kinds[(i+wave)%Math.min(4,wave)]);}
const ENDLESS=[['crawler',1],['sprinter',2],['swarm',4],['armored',5],['splitter',8],['glider',10],['shell',12],['ember',14],['mender',16]].map(([kind,from])=>({kind,from,weight:1})),BOSSES=['colossus','brood','kite'];
// Zusammensetzung hängt nur von Mission und Welle ab. Jeder Versuch ist gleich und die Vorschau stimmt.
export function planWave(s,wave=s.wave+1){
  if(wave>lastWave(s))return [];
  if(!s.mission&&!s.endless)return waveQueue(wave);
  const M=mission(s.mission),pool=(M?M.pool:ENDLESS).filter((p)=>p.from<=wave),random=rng(seedOf(`${s.mission||'endless'}:${wave}`)),boss=M?M.bosses[wave]:wave%10===0&&BOSSES[(wave/10-1)%3];
  const total=Math.min(54,Math.round((7+wave)*(boss?.55:1))),fresh=pool.filter((p)=>p.from===wave),out=[];
  // Bis zu drei Gruppen, neue Gegnerarten kommen immer sofort vor
  const kinds=[...fresh.map((p)=>p.kind)];while(kinds.length<Math.min(3,pool.length)){let r=random()*pool.reduce((n,p)=>n+p.weight,0);const p=pool.find((p)=>(r-=p.weight)<=0)||pool[0];kinds.push(p.kind);}
  const weight={swarm:1.7,armored:.6,shell:.65,splitter:.7,mender:.3,glider:.8},each=total/kinds.length;
  for(const kind of kinds)out.push(...Array(Math.max(1,Math.round(each*(weight[kind]||1)))).fill(kind));
  if(boss){out.splice(Math.floor(out.length/2),0,boss);if(!M&&wave>30)out.push(boss);}
  return out;
}
export function strength(s,wave=s.wave){
  const w=wave-1,base=DIFFICULTIES[s.difficulty].hp;
  return base*(s.mission?(mission(s.mission).power||1)*(1+w*.105+w*w*.0022):s.endless?(1+w*.13)*1.045**Math.max(0,w-14):1+w*.17);
}
export function startWave(s){if(s.paused||s.status!=='playing'||s.active||s.wave>=lastWave(s))return false;s.queue=planWave(s);s.wave++;s.spawnIn=0;s.active=true;if(s.auto)s.rest=goalOf(s).rest||3;return true;}
export function setAuto(s,on){if(s.status!=='playing'||goalOf(s).type==='storm')return false;if(on){s.auto=true;s.rest=3;}else{delete s.auto;delete s.rest;}return true;}
const spacing=(s,kind)=>s.mission||s.endless?({swarm:.3,sprinter:.5,ember:.55,armored:.9,shell:.8,colossus:1.6,brood:1.6,kite:1.6}[kind]||.65)*Math.max(.62,1-s.wave*.008):Math.max(.35,.85-s.wave*.025);
export function spawn(s,kind,from){const hp=ENEMIES[kind].hp*strength(s)*(from?.65:1),m=MAPS[s.map],e={id:s.nextId++,kind,cell:from?from.cell:m.starts[(s.nextId-2)%m.starts.length],next:from?from.next:null,progress:from?from.progress:0,hp,maxHp:hp,slowUntil:0};s.enemies.push(e);return e;}
function hurt(s,e,amount,k){
  const {armor=0,boss}=ENEMIES[e.kind];let n=k.pierce||!armor?amount:Math.max(amount*.25,amount-armor);
  if(boss&&k.boss)n*=k.boss;if(e.frailUntil>s.time)n*=1.25;e.hp-=n;
}
function tick(s,dt){
  s.time+=dt;s.shots=s.shots.filter((p)=>(p.ttl-=dt)>0);
  const m=MAPS[s.map];
  if(s.queue.length){s.spawnIn-=dt;if(s.spawnIn<=0){const kind=s.queue.shift();spawn(s,kind);s.spawnIn+=spacing(s,kind);}}
  const {d,stats}=layout(s),left=(e)=>ENEMIES[e.kind].fly?(1-e.progress)*flight(m,e).length:d[e.cell]-e.progress;
  for(const t of s.towers){
    const k=stats.get(t.cell);if(k.boost)continue;
    if(t.stunUntil>s.time)continue;
    t.cooldown=Math.max(0,t.cooldown-dt);if(t.cooldown>1e-9)continue;
    const origin=at(m,t.cell),mode=t.aim||k.aim||'first',rank={first:left,strong:(e)=>-e.hp,near:(e)=>distance(origin,position(s,e)),fresh:(e)=>(e.poisonUntil>s.time?1000:0)+left(e)}[mode];
    const can=(e)=>e.hp>0&&(k.air||!ENEMIES[e.kind].fly),targets=s.enemies.filter((e)=>can(e)&&distance(origin,position(s,e))<=k.range).map((e)=>[rank(e),e]).sort((a,b)=>a[0]-b[0]||a[1].id-b[1].id).map((x)=>x[1]);
    if(!targets.length)continue;const first=targets[0],p=position(s,first);let hits=[first];
    if(k.nova)hits=targets;else if(k.splash)hits=s.enemies.filter((e)=>can(e)&&distance(p,position(s,e))<=k.splash);
    if(k.chain){for(const e of targets.slice(1))if(hits.length<k.chain&&distance(position(s,hits.at(-1)),position(s,e))<=2.4)hits.push(e);}
    hits.forEach((e,i)=>{
      const E=ENEMIES[e.kind];hurt(s,e,k.damage*(k.chain?(.7**i):1),k);
      if(k.slow&&!E.warm){const by=E.boss?(1+k.slow)/2:k.slow;if(by!==.5||e.slowBy)e.slowBy=e.slowUntil>s.time?Math.min(by,e.slowBy||.5):by;e.slowUntil=Math.max(e.slowUntil,s.time+k.chill);}
      if(k.poison){e.poison=e.poisonUntil>s.time?Math.max(e.poison,k.poison):k.poison;e.poisonUntil=s.time+4;if(k.frail)e.frailUntil=s.time+4;}
      s.shots.push({from:origin,to:position(s,e),kind:t.kind,ttl:.18,...(k.splash&&i===0&&{splash:k.splash}),...(e!==first&&!k.chain&&{side:true})});
    });
    t.cooldown=k.interval;
  }
  const alive=[],born=[];
  for(const e of s.enemies){
    const E=ENEMIES[e.kind];
    if(e.poisonUntil>s.time)hurt(s,e,e.poison*dt,{pierce:true});
    if(e.hp<=0){s.coins+=E.reward;s.kills++;if(E.split)born.push(e);continue;}
    if(E.heal)for(const o of s.enemies)if(o!==e&&o.hp>0&&o.hp<o.maxHp&&distance(position(s,e),position(s,o))<=1.6)o.hp=Math.min(o.maxHp,o.hp+E.heal*strength(s)*dt);
    if(E.brood){e.timer=(e.timer??E.brood)-dt;if(e.timer<=0){e.timer+=E.brood;if(s.enemies.length+born.length<250)born.push(e);}}
    if(E.stun){e.timer=(e.timer??E.stun)-dt;if(e.timer<=0){e.timer+=E.stun;const p=position(s,e),t=s.towers.filter((t)=>distance(at(m,t.cell),p)<=2.6).sort((a,b)=>distance(at(m,a.cell),p)-distance(at(m,b.cell),p)||a.cell-b.cell)[0];if(t){t.stunUntil=s.time+2.2;s.shots.push({from:p,to:at(m,t.cell),kind:'stun',ttl:.18});}}}
    let travel=dt*E.speed*(e.slowUntil>s.time?e.slowBy||.5:1),escaped=false;
    if(E.fly){e.progress=Math.min(1,e.progress+travel/flight(m,e).length);escaped=e.progress>=1-1e-9;}
    else{
      if(m.terrain[e.cell]===',')travel*=.6;
      // A tick cannot traverse more than one edge with current speeds; the bound also guards malformed future data.
      for(let n=0;n<m.width*m.height&&travel>0;n++){
        if(m.goals.includes(e.cell)){escaped=true;break;}
        if(e.next===null){e.next=adjacentOn(m,e.cell).find((i)=>d[i]===d[e.cell]-1)??null;if(e.next===null)break;}
        const step=Math.min(travel,1-e.progress);e.progress+=step;travel-=step;
        if(e.progress>=1-1e-9){e.cell=e.next;e.next=null;e.progress=0;if(m.goals.includes(e.cell)){escaped=true;break;}}
      }
    }
    if(!escaped){alive.push(e);continue;}
    s.lives-=E.harm||1;if(E.boss&&goalOf(s).type==='guard'&&s.wave>=lastWave(s))s.lives=0;
  }
  s.enemies=alive;
  for(const e of born){const n=ENEMIES[e.kind].split||1;for(let i=0;i<n;i++){const c=spawn(s,'swarm',e);c.progress=e.next===null?0:Math.max(0,e.progress-i*.18);}}
  s.shots=s.shots.slice(-256);
  if(s.lives<=0){s.lives=0;s.status='lost';s.active=false;s.queue=[];s.shots=[];}
  else if(!s.queue.length&&!s.enemies.length)endWave(s);
}
function endWave(s){
  s.active=false;const goal=goalOf(s);
  s.coins+=(s.mission?30+3*s.wave:s.endless?34+4*s.wave:40+6*s.wave)+[...layout(s).stats.values()].reduce((n,k)=>n+(k.income||0),0);
  if(goal.type==='hoard'&&s.coins>=goal.coins)s.status='won';
  else if(s.wave>=lastWave(s)){if(goal.type==='hoard'){s.status='lost';s.lives=0;}else s.status='won';}
}
// realSeconds is capped by the renderer when a frame stalls; pure callers may advance arbitrary spans.
export const running=(s)=>!s.paused&&s.status==='playing'&&(s.active||!!s.auto&&s.wave>0);
export function advance(s,realSeconds){
  if(!running(s)||!Number.isFinite(realSeconds)||realSeconds<=0)return 0;
  s.carry+=Math.min(realSeconds,30)*s.speed;let ticks=0;
  while(s.carry+1e-9>=STEP&&running(s)){
    s.carry=Math.max(0,s.carry-STEP);ticks++;
    if(s.active)tick(s,STEP);else{s.rest-=STEP;s.shots=[];if(s.rest<=1e-9)startWave(s);}
  }
  if(!running(s)||s.carry<1e-9)s.carry=0;return ticks;
}
// Anteil der Basis, der noch steht. Auf „Leicht“ gibt es höchstens Silber.
export function rating(s){
  if(s.endless)return s.wave>30?3:s.wave>20?2:s.wave>10?1:0;
  if(s.status!=='won')return 0;const part=s.lives/maxLives(s);return part>=.9&&s.difficulty!=='easy'?3:part>=.5?2:1;
}
export function restore(x){
  try {
    const finite=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max,opt=(v,min,max)=>v===undefined||finite(v,min,max);
    if(!x||!Object.hasOwn(MAPS,x.map)||!Object.hasOwn(DIFFICULTIES,x.difficulty)||x.mission!==undefined&&mission(x.mission)?.map!==x.map||![undefined,true].includes(x.endless)||x.endless&&x.mission)return null;
    const last=lastWave(x),storm=goalOf(x).type==='storm',hoard=goalOf(x).type==='hoard',modern=!!(x.mission||x.endless);
    if(!integer(x.wave,0,last)||!integer(x.coins,0,1e8)||!integer(x.lives,0,maxLives(x))||!['playing','won','lost'].includes(x.status)||![1,2,3].includes(x.speed)||!finite(x.time,0,1e9)||!finite(x.carry,0,STEP)||!integer(x.nextId,1,1e7)||!integer(x.kills,0,1e6)||typeof x.active!=='boolean'||!finite(x.spawnIn,-STEP,2)||![undefined,true].includes(x.auto)||storm&&!x.auto||x.auto&&!finite(x.rest,-STEP,60))return null;
    const m=MAPS[x.map],size=m.width*m.height;
    if(!Array.isArray(x.towers)||x.towers.length>size||!Array.isArray(x.enemies)||x.enemies.length>300||!Array.isArray(x.queue)||x.queue.length>(modern?120:30)||!x.queue.every((v)=>Object.hasOwn(ENEMIES,v)))return null;
    const used=new Set(),towers=[];
    for(const t of x.towers){
      if(!t||!Object.hasOwn(TOWERS,t.kind)||!allowed(x).includes(t.kind)||!integer(t.cell,0,size-1)||!'.+^'.includes(m.terrain[t.cell])||used.has(t.cell)||!integer(t.level,1,4)||(t.level===4)!==['a','b'].includes(t.branch)||!finite(t.cooldown,0,3)||t.aim!==undefined&&!AIMS.includes(t.aim)||!opt(t.stunUntil,0,x.time+3))return null;
      used.add(t.cell);towers.push({kind:t.kind,cell:t.cell,level:t.level,cooldown:t.cooldown,...(t.branch&&{branch:t.branch}),...(t.aim&&{aim:t.aim}),...(t.stunUntil!==undefined&&{stunUntil:t.stunUntil})});
    }
    if(goalOf(x).type==='towers'&&towers.length>goalOf(x).max)return null;
    const d=distances(x.map,towers);if(m.starts.some((i)=>d[i]<0))return null;
    const ids=new Set(),enemies=[];
    for(const e of x.enemies){
      const E=e&&Object.hasOwn(ENEMIES,e.kind)&&ENEMIES[e.kind];if(!E||!integer(e.id,1,x.nextId-1)||ids.has(e.id)||!integer(e.cell,0,size-1)||!finite(e.progress,0,1)||!finite(e.hp,.00001,1e7)||!finite(e.maxHp,e.hp,1e7)||!finite(e.slowUntil,0,x.time+4)||!opt(e.slowBy,.1,1)||!opt(e.poison,0,1e4)||!opt(e.poisonUntil,0,x.time+5)||!opt(e.frailUntil,0,x.time+5)||!opt(e.timer,0,10))return null;
      if(E.fly?e.next!==null||!m.starts.includes(e.cell):d[e.cell]<0||!(e.next===null||adjacentOn(m,e.cell).includes(e.next)&&d[e.next]>=0)||e.next===null&&e.progress!==0)return null;
      ids.add(e.id);const out={id:e.id,kind:e.kind,cell:e.cell,next:e.next,progress:e.progress,hp:e.hp,maxHp:e.maxHp,slowUntil:e.slowUntil};
      for(const k of ['slowBy','poison','poisonUntil','frailUntil','timer'])if(e[k]!==undefined)out[k]=e[k];enemies.push(out);
    }
    const early=x.status==='won'&&hoard&&x.wave>0&&x.coins>=goalOf(x).coins;
    if(x.active&&(x.wave===0||!enemies.length&&!x.queue.length)||!x.active&&(enemies.length||x.queue.length)&&x.status!=='lost'||x.status!=='playing'&&x.active||x.status==='won'&&(x.wave!==last&&!early||x.lives===0)||x.status==='lost'&&x.lives!==0||x.status==='playing'&&(x.lives===0||x.wave===last&&!x.active))return null;
    return {id:typeof x.id==='string'?x.id.slice(0,60):'ww-restored',map:x.map,difficulty:x.difficulty,coins:x.coins,lives:x.lives,wave:x.wave,status:x.status,paused:true,speed:x.speed,time:x.time,carry:x.carry,nextId:x.nextId,towers,enemies,queue:[...x.queue],spawnIn:x.spawnIn,active:x.active,kills:x.kills,shots:[],selected:integer(x.selected,-1,size-1)?x.selected:-1,...(x.mission&&{mission:x.mission}),...(x.endless&&{endless:true}),...(x.auto&&{auto:true,rest:x.rest})};
  }catch{return null;}
}
