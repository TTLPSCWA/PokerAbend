import test from 'node:test';
import assert from 'node:assert/strict';
import * as td from '../public/singleplayer/wellenwacht-logic.js';
import {CHAPTERS} from '../public/singleplayer/wellenwacht-maps.js';
import {planner,casual,play} from './helpers/wellenwacht-bot.js';
import * as progress from '../public/singleplayer/progress.js';

const foe=(s,kind,cell,more={})=>{const e={id:s.nextId++,kind,cell,next:null,progress:0,hp:1000,maxHp:1000,slowUntil:0,...more};s.enemies.push(e);return e;};
const lab=(towers,options={mission:'ww-arena'})=>{const s=td.create(options);s.coins=100000;for(const [cell,kind,level=1,branch]of towers){assert.deepEqual(td.buy(s,cell,kind),{ok:true});for(let i=1;i<level;i++)assert.ok(td.upgrade(s,cell,branch));}s.wave=1;s.active=true;return s;};
const at=(x,y)=>y*16+x;

test('15 maps: ids, chapters and terrain fit together, every start reaches a base',()=>{
  assert.equal(td.MISSIONS.length,15);assert.equal(new Set(td.MISSIONS.map((m)=>m.id)).size,15);assert.deepEqual(CHAPTERS.flatMap((c)=>c.maps).sort(),Object.keys(td.MAPS).sort());assert.deepEqual(td.MISSIONS.map((m)=>m.map),CHAPTERS.flatMap((c)=>c.maps));
  // Bestehende IDs bleiben für immer an derselben Karte
  assert.deepEqual(td.MISSIONS.map((m)=>m.id),['ww-meadow','ww-delta','ww-birch','ww-mire','ww-crossing','ww-grove','ww-pass','ww-quarry','ww-dunes','ww-oasis','ww-icegate','ww-glacier','ww-ruins','ww-caldera','ww-arena']);
  for(const [id,m]of Object.entries(td.MAPS)){
    assert.equal(m.terrain.length,m.width*m.height,id);const s=td.create({map:id});
    for(const start of m.starts){const r=td.route(s,start);assert.ok(r.length>=6,`${id}: Weg zu kurz`);assert.ok(m.goals.includes(r.at(-1)));}
    assert.ok([...m.terrain].filter((c)=>'.+^'.includes(c)).length>=30,`${id}: zu wenig Bauplätze`);
  }
  for(const M of td.MISSIONS){assert.ok(M.waves>=20&&M.waves<=50);assert.ok(M.bosses[M.waves],`${M.id}: kein Endgegner zum Schluss`);assert.ok(M.towers.some((k)=>td.TOWERS[k].air)||!M.pool.some((p)=>td.ENEMIES[p.kind].fly));}
});
test('waves are fixed per mission: same preview every time, new kinds appear when announced, sizes stay bounded',()=>{
  for(const M of td.MISSIONS){const a=td.create({mission:M.id,seed:1}),b=td.create({mission:M.id,seed:99});for(let w=1;w<=M.waves;w++){const plan=td.planWave(a,w);assert.deepEqual(plan,td.planWave(b,w));assert.ok(plan.length>0&&plan.length<=100,`${M.id} Welle ${w}: ${plan.length}`);for(const p of M.pool)if(p.from===w)assert.ok(plan.includes(p.kind));if(M.bosses[w])assert.ok(plan.includes(M.bosses[w]));}assert.deepEqual(td.planWave(a,M.waves+1),[]);td.startWave(a);assert.deepEqual(a.queue,td.planWave(b));}
});
for(const M of td.MISSIONS)test(`${M.id} can be won on every difficulty with nothing but its own coins`,()=>{
  for(const difficulty of ['easy','normal','hard']){const {s}=play({mission:M.id,difficulty},planner);assert.equal(s.status,'won',`${difficulty}: verloren in Welle ${s.wave}`);assert.ok(td.rating(s)>=1);assert.ok(difficulty!=='easy'||td.rating(s)<3);}
});
test('planning matters: building at random loses the later missions',()=>{
  const lost=td.MISSIONS.filter((M)=>play({mission:M.id},casual).s.status==='lost').map((M)=>M.id);
  for(const id of ['ww-glacier','ww-oasis','ww-ruins','ww-caldera','ww-arena'])assert.ok(lost.includes(id),id);
  assert.ok(!lost.includes('ww-meadow')&&!lost.includes('ww-birch'));
});
test('endless grows until even good play falls, and counts the wave',()=>{
  const {s}=play({map:'delta',endless:true},planner,{until:200});assert.equal(s.status,'lost');assert.ok(s.wave>20);assert.equal(td.rating(s),s.wave>30?3:2);assert.ok(td.restore(s));
});
test('armour, flying, slowing, poison and boosts work as described',()=>{
  let s=lab([[at(5,5),'bolt']]);foe(s,'shell',at(5,4));td.advance(s,.05);assert.equal(1000-s.enemies[0].hp,3);
  s=lab([[at(5,5),'bolt',4,'b']]);foe(s,'shell',at(5,4));td.advance(s,.05);assert.ok(1000-s.enemies[0].hp>30);
  s=lab([[at(5,5),'cannon']]);foe(s,'glider',td.MAPS.arena.starts[0],{progress:.5});td.advance(s,2);assert.equal(s.enemies[0].hp,1000);
  s=lab([[at(4,6),'cannon',4,'b']]);foe(s,'glider',td.MAPS.arena.starts[0],{progress:.45});td.advance(s,2);assert.ok(s.enemies[0].hp<1000);
  s=lab([[at(5,5),'frost']]);foe(s,'ember',at(5,4));foe(s,'colossus',at(5,3));td.advance(s,.9);assert.equal(s.enemies.find((e)=>e.kind==='ember').slowUntil,0);
  s=lab([[at(5,5),'frost']]);foe(s,'colossus',at(5,4));td.advance(s,.05);assert.equal(s.enemies[0].slowBy,.75);
  s=lab([[at(5,5),'venom']]);foe(s,'shell',at(5,4));td.advance(s,1);assert.ok(1000-s.enemies[0].hp>10);assert.ok(s.enemies[0].poisonUntil>s.time);
  s=lab([[at(5,5),'bolt'],[at(6,5),'beacon'],[at(4,5),'beacon']]);assert.equal(td.statsOf(s,s.towers[0]).damage,12);assert.equal(td.statsOf(s,s.towers[0]).boosted,.2);
  const plain=td.towerStats({kind:'bolt',cell:at(5,5),level:1},s),high=td.towerStats({kind:'bolt',cell:at(2,2),level:1},s);assert.ok(high.range>plain.range);
});
test('budlings split, broodmothers release motes, kites stun a tower, bosses hurt the base more',()=>{
  let s=lab([]);foe(s,'splitter',at(3,4),{hp:.0001});s.enemies[0].hp=0;td.advance(s,.05);assert.deepEqual(s.enemies.map((e)=>e.kind),['swarm','swarm','swarm']);assert.equal(s.kills,1);
  s=lab([]);foe(s,'brood',at(3,4));td.advance(s,3);assert.ok(s.enemies.some((e)=>e.kind==='swarm'));
  s=lab([[at(4,5),'bolt']]);foe(s,'kite',td.MAPS.arena.starts[0],{progress:.4,timer:.05});td.advance(s,.1);assert.ok(s.towers[0].stunUntil>s.time);
  s=lab([]);const before=s.lives;foe(s,'colossus',td.MAPS.arena.goal);foe(s,'crawler',at(3,4));td.advance(s,.05);assert.equal(before-s.lives,6);
});
test('towers: only allowed kinds, four levels with one choice, targeting, refunds follow the investment',()=>{
  const s=td.create({mission:'ww-birch'});s.coins=100000;const plot=td.MAPS.birch.terrain.indexOf('+'),road=td.MAPS.birch.terrain.indexOf('=');
  assert.equal(td.buy(s,plot,'arc').ok,false);assert.equal(td.buy(s,road,'bolt').error,'occupied');assert.ok(td.buy(s,plot,'bolt').ok);
  for(const n of [36,54]){assert.equal(td.upgradeCost(s.towers[0]),n);assert.ok(td.upgrade(s,plot));}assert.equal(td.upgrade(s,plot),false);assert.equal(td.upgrade(s,plot,'c'),false);assert.ok(td.upgrade(s,plot,'a'));assert.equal(td.upgrade(s,plot,'b'),false);assert.equal(td.sellValue(s.towers[0]),Math.floor((45+36+54+90)*.65));
  assert.ok(td.aim(s,plot,'strong'));assert.equal(td.aim(s,plot,'nonsense'),false);
  const t=lab([[at(5,5),'bolt']]);foe(t,'crawler',at(5,4),{hp:10,maxHp:10});foe(t,'crawler',at(6,5),{hp:500,maxHp:500});td.aim(t,at(5,5),'strong');td.advance(t,.05);assert.equal(t.enemies.find((e)=>e.id===2).hp,490);
});
test('mission goals: tower limit, coin store, storm timer and the guarded gate',()=>{
  let s=td.create({mission:'ww-grove'});s.coins=100000;const plots=[...td.MAPS.grove.terrain].flatMap((c,i)=>c==='+'?[i]:[]);for(const p of plots.slice(0,12))assert.ok(td.buy(s,p,'cannon').ok);assert.equal(td.buy(s,plots[12],'cannon').error,'limit');assert.ok(td.sell(s,plots[0]));assert.ok(td.buy(s,plots[12],'cannon').ok);
  const end=(state)=>{state.active=true;state.queue=[];state.enemies=[];td.advance(state,.05);return state;};
  s=td.create({mission:'ww-quarry'});s.wave=5;s.coins=2599;assert.equal(end(s).status,'won');assert.ok(td.restore(s));
  s=td.create({mission:'ww-quarry'});s.wave=28;s.coins=5;assert.equal(end(s).status,'lost');assert.ok(td.restore(s));
  s=td.create({mission:'ww-caldera'});assert.equal(td.advance(s,5),0);assert.equal(td.setAuto(s,false),false);s.wave=3;end(s);assert.equal(s.active,false);td.advance(s,7);assert.equal(s.wave,3);td.advance(s,1.2);assert.equal(s.wave,4);assert.equal(s.active,true);
  s=td.create({mission:'ww-ruins'});s.wave=36;s.active=true;foe(s,'colossus',td.MAPS.ruins.goal);td.advance(s,.05);assert.equal(s.status,'lost');
  s=td.create({mission:'ww-ruins'});s.wave=35;s.active=true;foe(s,'colossus',td.MAPS.ruins.goal);foe(s,'crawler',at(1,1));td.advance(s,.05);assert.equal(s.status,'playing');
});
test('automatic waves can be switched on and off and stay deterministic at every speed',()=>{
  const run=(speed,step)=>{const s=td.create({mission:'ww-delta'});planner(s);td.setAuto(s,true);s.speed=speed;td.startWave(s);while(s.time<60)td.advance(s,step);return {wave:s.wave,coins:s.coins,lives:s.lives,kills:s.kills};};
  assert.deepEqual(run(1,.05),run(3,1/60));const s=td.create();assert.ok(td.setAuto(s,true));assert.ok(td.restore(s).auto);assert.ok(td.setAuto(s,false));assert.equal('auto'in s,false);
});
test('a mission resumes mid-wave exactly where it stopped; forged states are refused',()=>{
  const s=td.create({mission:'ww-glacier'});for(let i=0;i<9;i++){planner(s);td.startWave(s);while(s.active)td.advance(s,1);}planner(s);td.startWave(s);td.advance(s,6);
  const r=td.restore(JSON.parse(JSON.stringify(s)));assert.ok(r);assert.equal(r.paused,true);r.paused=false;const a=structuredClone(s);for(const x of [a,r]){while(x.active)td.advance(x,1);}a.shots=r.shots=[];assert.deepEqual(r,a);
  const tower=s.towers[0];for(const bad of [{mission:'ww-delta'},{mission:'nope'},{endless:true},{wave:99},{lives:999},{speed:4},{towers:[{...tower,kind:'arc'}]},{towers:[{...tower,level:4,branch:undefined}]},{towers:[{...tower,level:2,branch:'a'}]},{towers:[{...tower,cell:td.MAPS.glacier.starts[0]}]},{enemies:[{...s.enemies[0],slowBy:0}]},{enemies:[{...s.enemies[0],kind:'constructor'}]},{auto:true}])assert.equal(td.restore({...s,...bad}),null,JSON.stringify(bad).slice(0,80));
});
test('saves from before the campaign still open and keep their twelve waves',()=>{
  const old={id:'ww-1',map:'delta',difficulty:'hard',coins:120,lives:8,wave:4,status:'playing',paused:true,speed:2,time:88.5,carry:0,nextId:40,towers:[{cell:44,kind:'arc',level:3,cooldown:.4}],enemies:[{id:39,kind:'armored',cell:30,next:31,progress:.5,hp:90,maxHp:180,slowUntil:89}],queue:['swarm'],spawnIn:.2,active:true,kills:30,shots:[],selected:44};
  const s=td.restore(old);assert.ok(s);assert.equal(td.lastWave(s),12);assert.equal(td.rating(s),0);s.paused=false;while(s.active)td.advance(s,1);assert.ok(s.wave===4);
});
test('endless keeps the highest wave, missions the fewest losses',()=>{
  const m=new Map(),store={getItem:(k)=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};for(const wave of [14,31,22])progress.recordResult(store,'wellenwacht','wwe-delta',{medal:1,best:{wave}});for(const lost of [4,0,2])progress.recordResult(store,'wellenwacht','ww-delta',{medal:2,best:{lost}});
  const p=progress.readProgress(store,'wellenwacht');assert.equal(p.levels['wwe-delta'].best.wave,31);assert.equal(p.levels['ww-delta'].best.lost,0);
});
