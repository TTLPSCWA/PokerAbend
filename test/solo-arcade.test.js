// 2048, Minesweeper, Memory und Snake: Aufgaben, Regeln, Lösbarkeit und alte Spielstände (SINGLEPLAYER-EXPANSION-01, S5)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as zz from '../public/singleplayer/2048-logic.js';
import * as ms from '../public/singleplayer/minesweeper-logic.js';
import * as solver from '../public/singleplayer/minesweeper-solver.js';
import * as mm from '../public/singleplayer/memory-logic.js';
import * as sn from '../public/singleplayer/snake-logic.js';
import {MOTIFS,motif,nameOf} from '../public/singleplayer/memory-art.js';
import {TONES} from '../public/singleplayer/2048-view.js';
import {INK,GROUND} from '../public/singleplayer/minesweeper-view.js';
import {rng} from '../public/singleplayer/random.js';
import * as storage from '../public/singleplayer/storage.js';
import {measure as measure2048} from '../scripts/2048-balance.mjs';
import {measure as measureMemory} from '../scripts/memory-balance.mjs';
import {play as playSnake} from '../scripts/snake-balance.mjs';

const light=(hex)=>{const h=hex.length===4?[...hex.slice(1)].map((c)=>c+c):hex.slice(1).match(/../g),[r,g,b]=h.map((x)=>parseInt(x,16)/255).map((v)=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*r+.7152*g+.0722*b;};
const contrast=(a,b)=>{const [x,y]=[light(a),light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};
const ids=(levels,n)=>{assert.equal(levels.length,n);assert.equal(new Set(levels.map((l)=>l.id)).size,n);assert.equal(new Set(levels.map((l)=>l.name[0])).size,n,'Namen doppelt');for(const l of levels)assert.ok(l.name.every((t)=>t.length>2&&t.length<25),l.id);};

// ---------- 2048 ----------
test('2048: 30 challenges with valid boards, stones that never move and goals that start open',()=>{
  ids(zz.LEVELS,30);for(const l of zz.LEVELS){assert.equal(l.start.length,l.w*l.h);assert.ok(l.gold<l.silver&&(!l.limit||l.silver<l.limit),l.id);const s=zz.create({level:l.id,seed:9});assert.ok(!zz.reached(s),l.id);assert.ok(zz.canMove(s.board,s.w));
    const r=rng(5);for(let i=0;i<60&&s.status==='playing';i++){zz.move(s,['left','right','up','down'][Math.floor(r()*4)]);for(const [k,v]of l.start.entries())assert.equal(s.board[k]===zz.STONE,v===zz.STONE);}assert.deepEqual(zz.restore(structuredClone(s))?.board,s.board,l.id);}
});
test('2048: stones split a line, tiles never jump or merge across them',()=>{
  const s=zz.create({level:'zz-stones-01',seed:1});s.board=[2,0,0,2, 0,-1,0,0, 4,0,0,4, 0,0,0,0];s.board[4]=8;s.board[6]=8;const r=zz.move(s,'left');assert.ok(r.changed);assert.deepEqual(s.board.slice(4,7),[8,-1,8]);assert.equal(s.board[0],4);assert.equal(s.board[8],8);assert.deepEqual(r.merged,[0,8]);
  for(const m of r.motions)assert.ok(Math.floor(m.from/4)===Math.floor(m.to/4)&&m.from>=m.to);
});
test('2048: goals for tiles, several tiles and points; move limit, three undos and medals',()=>{
  const s=zz.create({level:'zz-start-03',seed:1});s.board=[32,32,64,0,...Array(12).fill(0)];zz.move(s,'left');assert.equal(s.status,'won');assert.equal(zz.medal(s),3);s.moves=zz.level(s).gold+1;assert.equal(zz.medal(s),2);s.moves=999;assert.equal(zz.medal(s),1);assert.equal(zz.undo(s),false);assert.equal(zz.continueGame(s),false);
  const p=zz.create({level:'zz-start-05',seed:3});p.moves=zz.level(p).limit-1;p.board=[2,2,0,0,...Array(12).fill(0)];zz.move(p,'left');assert.equal(p.status,'lost');for(let i=0;i<3;i++){assert.ok(zz.undo(p));assert.equal(p.status,'playing');assert.ok([true,false].includes(Boolean(zz.move(p,'left'))));if(p.status==='playing')p.undo.length||zz.move(p,'right');}assert.equal(zz.undo(p),false);
});
test('2048: free grids keep their own size and target; old saves continue on 4 × 4',()=>{
  for(const [size,target]of Object.entries(zz.GRIDS)){const s=zz.create({size:Number(size),seed:4});assert.equal(s.board.length,size*size);assert.equal(zz.goal(s).tile,target);assert.ok(zz.restore(s));}
  const now=zz.create({seed:8});for(let i=0;i<12;i++)zz.move(now,['left','down'][i%2]);const old={id:'2048',board:now.board,seed:now.seed,score:now.score,won:false,continued:false,status:'playing',paused:false,undo:now.undo.map(({moves,...u})=>(assert.ok(moves>=0),u))};
  const r=zz.restore(old);assert.deepEqual(r.board,now.board);assert.equal(r.undo.length,now.undo.length);assert.equal(r.paused,true);assert.equal(r.level,null);r.paused=false;assert.ok(zz.undo(r));assert.ok(zz.restore(r));
  for(const bad of [{...now,w:7},{...now,level:'fremd'},{...now,world:'fremd'},{...now,board:now.board.map(()=>3)},{...now,board:now.board.with(0,-1)},{...now,moves:-1}])assert.equal(zz.restore(bad),null);
});
test('2048: a player who looks one move ahead solves every challenge',()=>{for(const l of zz.LEVELS){const r=measure2048(l,6);assert.ok(r.careful>=50,`${l.id} ${r.careful} %`);}});
test('2048 and Minesweeper: numbers stay readable in every colour world',()=>{
  for(const [world,list]of Object.entries(TONES)){assert.equal(list.length,12);list.forEach(([bg,ink],i)=>assert.ok(contrast(bg,ink)>=4.5,`${world} ${2**(i+1)}: ${contrast(bg,ink).toFixed(2)}`));}
  for(const [ground,bg]of Object.entries(GROUND))INK.slice(1).forEach((ink,i)=>assert.ok(contrast(bg,ink)>=4.5,`${ground} ${i+1}`));
});

// ---------- Minesweeper ----------
test('Minesweeper: all 60 fields are solvable from the opened start without guessing',()=>{
  ids(ms.LEVELS,60);const need={meadow:0,beach:1,canyon:1,moor:1,ice:2,lava:2};
  for(const l of ms.LEVELS){const s=ms.create({level:l.id}),r=solver.solve({...l,mines:s.mines});assert.ok(r.solved,l.id);assert.ok(r.hardest>=need[l.chapter],l.id);assert.equal(s.mines.length,l.mines);assert.ok(s.mines.every((i)=>!l.hole[i]));assert.ok(s.opened[l.first]&&ms.count(s,l.first)===0);assert.ok(l.gold>=15&&l.gold<=400);assert.deepEqual(ms.restore(s)?.mines,s.mines,l.id);}
});
test('Minesweeper: the solver never calls a mine safe, checked against every possible arrangement of small fields',()=>{
  const r=rng(77);let checked=0;
  for(let round=0;round<160;round++){
    const w=4,h=4,near=solver.around(w,h),k=2+round%4,mines=[...Array(16).keys()].sort(()=>r()-.5).slice(0,k),num=(i,set)=>near[i].filter((j)=>set.includes(j)).length,opened=Array(16).fill(false);for(let i=0;i<16;i++)if(!mines.includes(i)&&r()<.35)opened[i]=true;
    // Alle Verteilungen, die zu den offenen Zahlen passen
    const fits=[];(function pick(from,set){if(set.length===k){if(opened.every((o,i)=>!o||num(i,set)===num(i,mines)))fits.push([...set]);return;}for(let i=from;i<16;i++)if(!opened[i])pick(i+1,[...set,i]);})(0,[]);
    const safe=opened.flatMap((o,i)=>!o&&fits.every((f)=>!f.includes(i))?[i]:[]),s=solver.step({w,h,opened,num:(i)=>num(i,mines),mines:k});
    assert.equal(!!s,safe.length>0,'findet genau dann einen Schritt, wenn einer beweisbar ist');if(s){checked++;for(const i of s.safe)assert.ok(safe.includes(i));}
  }
  assert.ok(checked>40);
});
test('Minesweeper: hints explain a proven safe cell, respect the budget and lead to the end',()=>{
  for(const id of ['ms-meadow-05','ms-canyon-06','ms-ice-01','ms-lava-01']){const s=ms.create({level:id});assert.equal(ms.hint(s),'new');assert.ok(s.tip.safe.every((i)=>!s.mines.includes(i)));assert.equal(ms.hint(s),'again');assert.equal(s.hints,1);assert.ok(ms.explain(s));assert.equal(ms.explain(s),false);assert.ok(ms.restore(s).tip);
    s.flags[s.tip.safe[0]]=true;assert.equal(ms.revealSafe(s),'done');assert.equal(s.direct,1);assert.equal(ms.medal({...s,status:'won'}),1);}
  const t=ms.create({level:'ms-moor-10',training:true});let n=0;while(t.status==='playing'&&n++<400)assert.equal(ms.revealSafe(t),'done');assert.equal(t.status,'won');assert.equal(ms.medal(t),0);
  const l=ms.create({level:'ms-lava-03'});for(let i=0;i<9;i++)ms.revealSafe(l);assert.equal(ms.revealSafe(l),'empty');assert.equal(l.direct,1);
});
test('Minesweeper: opening a satisfied number opens its neighbours, a wrong flag costs the game',()=>{
  const s=ms.create({level:'ms-meadow-05'}),num=ms.numbers(s),near=solver.around(8,8),at=s.opened.findIndex((o,i)=>o&&num[i]>0&&near[i].some((j)=>!s.opened[j]&&!s.mines.includes(j)));assert.ok(at>=0);assert.equal(ms.chord(s,at),false);
  for(const j of near[at])if(s.mines.includes(j))ms.flag(s,j);const wrong=structuredClone(s);assert.ok(ms.press(s,at));assert.ok(near[at].every((j)=>s.opened[j]||s.flags[j]));assert.notEqual(s.status,'lost');
  const mine=near[at].find((j)=>wrong.mines.includes(j)),free=near[at].find((j)=>!wrong.opened[j]&&!wrong.mines.includes(j));wrong.flags[mine]=false;wrong.flags[free]=true;assert.ok(ms.chord(wrong,at));assert.equal(wrong.status,'lost');assert.ok(ms.restore(wrong));
});
test('Minesweeper: classic first click is always safe and zero; free fields without guessing are proven too',()=>{
  for(const difficulty of Object.keys(ms.DIFFICULTIES))for(let seed=1;seed<=3;seed++){const f=ms.DIFFICULTIES[difficulty];for(let i=0;i<f.w*f.h;i++){const s=ms.create({difficulty,seed});assert.equal(s.started,false);ms.reveal(s,i);assert.ok(!s.mines.includes(i));assert.equal(ms.count(s,i),0);assert.equal(s.mines.length,f.mines);assert.deepEqual(s.mines,ms.layout(seed,f,i));}}
  for(const difficulty of Object.keys(ms.DIFFICULTIES)){const run=ms.search(difficulty,99);let r;do r=run.next();while(!r.done);const s=ms.create({difficulty,kind:'fair',seed:r.value});assert.ok(solver.solve({...ms.DIFFICULTIES[difficulty],mines:s.mines,first:s.first}).solved);assert.ok(ms.restore(s));}
});
test('Minesweeper: old saves continue, forged ones are rejected, flags and pause behave',()=>{
  const s=ms.create({seed:4});ms.flag(s,0);assert.equal(s.started,false);assert.equal(ms.reveal(s,0),false);ms.flag(s,0);ms.reveal(s,0);const old=structuredClone(s);for(const k of ['level','kind','hints','direct','training','tip'])delete old[k];
  const r=ms.restore(old);assert.equal(r.kind,'classic');assert.deepEqual(r.opened,s.opened);assert.equal(r.paused,true);const before=structuredClone(r);assert.equal(ms.flag(r,14),false);assert.equal(ms.press(r,12),false);assert.equal(ms.hint(r),false);ms.tick(r,500);assert.deepEqual(r,before);
  const lost=structuredClone(s);ms.reveal(lost,lost.mines[0]);assert.equal(lost.status,'lost');assert.ok(ms.restore(lost));for(let i=0;i<s.opened.length;i++)if(!s.mines.includes(i)&&s.status==='playing')ms.reveal(s,i);assert.equal(s.status,'won');assert.ok(ms.restore(s));
  const l=ms.create({level:'ms-canyon-01'});for(const bad of [{...lost,mines:lost.mines.with(0,lost.first)},{...l,seed:5},{...l,first:0},{...l,kind:'classic'},{...l,level:'fremd'},{...l,mines:l.mines.slice(1)},{...l,opened:l.opened.map(()=>true)},{...l,direct:3,hints:1}])assert.equal(ms.restore(bad),null);
});

// ---------- Memory ----------
test('Memory: 48 own pictures in four worlds, 40 challenges and five free sizes with exact groups',()=>{
  assert.equal(MOTIFS.length,48);assert.equal(new Set(MOTIFS.map((_,v)=>nameOf(v)[0])).size,48);assert.equal(new Set(MOTIFS.map((_,v)=>motif(v))).size,48);ids(mm.LEVELS,40);
  for(const l of mm.LEVELS){assert.equal(l.w*l.h%l.group,0);assert.ok(l.gold<l.silver&&(!l.limit||l.silver<l.limit),l.id);for(const seed of [1,2]){const s=mm.create({level:l.id,seed});for(const v of new Set(s.cards))assert.equal(s.cards.filter((x)=>x===v).length,l.group);const own=mm.WORLDS.indexOf(l.chapter)*12;assert.equal(new Set(s.cards.filter((v)=>v>=own&&v<own+12)).size,Math.min(12,s.cards.length/l.group));assert.deepEqual(s,mm.create({level:l.id,seed}));assert.ok(mm.restore(s));}}
  for(const size of Object.keys(mm.SIZES))assert.ok(mm.restore(mm.create({size,seed:3,world:'sea'})));
});
test('Memory: a miss blocks further cards and survives pause and reload; triples need all three',()=>{
  const s=mm.create({size:'easy',seed:15}),j=s.cards.findIndex((v)=>v!==s.cards[0]);mm.flip(s,0);mm.flip(s,j);assert.equal(s.moves,1);const before=structuredClone(s);assert.equal(mm.flip(s,s.cards.findIndex((_,i)=>i&&i!==j)),false);assert.deepEqual(s,before);s.paused=true;mm.tick(s,1000);assert.equal(s.pendingMs,850);
  const r=mm.restore(s);r.paused=false;mm.tick(r,849);assert.equal(r.opened.length,2);assert.equal(mm.tick(r,1),true);assert.deepEqual(r.opened,[]);assert.equal(r.misses,1);
  const t=mm.create({level:'mm-kitchen-03',seed:2}),v=t.cards[0],three=t.cards.flatMap((x,i)=>x===v?[i]:[]);assert.equal(three.length,3);mm.flip(t,three[0]);mm.flip(t,three[1]);assert.equal(t.moves,0);assert.ok(mm.restore(t));mm.flip(t,three[2]);assert.equal(t.moves,1);assert.ok(three.every((i)=>t.matched[i]));
});
test('Memory: the current swaps two covered cards after every third miss, the glance hides itself, limits end the game',()=>{
  const s=mm.create({level:'mm-sea-03',seed:6}),miss=()=>{const a=s.matched.indexOf(false),b=s.cards.findIndex((v,i)=>v!==s.cards[a]&&!s.matched[i]);mm.flip(s,a);mm.flip(s,b);mm.tick(s,850);};const cards=[...s.cards];miss();miss();assert.deepEqual(s.cards,cards);miss();assert.equal(s.drifts,1);assert.equal(s.cards.filter((v,i)=>v!==cards[i]).length,2);assert.deepEqual([...s.cards].sort(),cards.sort());assert.ok(mm.restore(s));
  const p=mm.create({level:'mm-space-01',seed:1});assert.equal(mm.flip(p,0),false);assert.equal(mm.tick(p,3999),false);assert.equal(mm.tick(p,1),true);assert.equal(p.elapsedMs,0);assert.ok(mm.flip(p,0));
  const l=mm.create({level:'mm-garden-04',seed:1}),limit=mm.level(l).limit;while(l.status==='playing'){const b=l.cards.findIndex((v)=>v!==l.cards[0]);mm.flip(l,0);mm.flip(l,b);if(l.moves===limit)assert.equal(l.status,'playing');mm.tick(l,850);}assert.equal(l.moves,limit);assert.equal(l.status,'lost');assert.ok(mm.restore(l));
});
test('Memory: old saves keep cards and moves, forged ones are rejected, medals follow the moves',()=>{
  const cards=[0,1,2,3,4,5,0,1,2,3,4,5],old={difficulty:'easy',seed:3,status:'playing',paused:false,elapsedMs:900,started:true,cards,matched:cards.map((v)=>v===2),opened:[0],pendingMs:0,moves:4,selected:0,timed:false},r=mm.restore(old);
  assert.deepEqual([r.cards,r.moves,r.misses,r.timed,r.size,r.world],[cards,4,3,false,'easy','garden']);assert.ok(mm.restore(r));r.paused=false;assert.ok(mm.flip(r,6));assert.equal(r.matched[0],true);
  const s=mm.create({level:'mm-garden-01',seed:1});for(const bad of [{...s,cards:s.cards.with(0,s.cards.find((v)=>v!==s.cards[0]))},{...s,w:9},{...s,moves:3},{...s,opened:[0,0]},{...s,world:'sea'},{...s,peekMs:50},{...s,level:'fremd'}])assert.equal(mm.restore(bad),null);
  for(const v of new Set(s.cards))for(const i of s.cards.flatMap((x,k)=>x===v?[k]:[]))mm.flip(s,i);assert.equal(s.status,'won');assert.equal(mm.medal(s),3);assert.equal(mm.medal({...s,moves:mm.level(s).silver}),2);assert.equal(mm.medal({...s,moves:99}),1);
});
test('Memory: a good memory solves every challenge within its limits',()=>{for(const l of mm.LEVELS){const r=measureMemory(l,40);assert.ok(r.won>=85&&r.medals>=30,`${l.id} ${JSON.stringify(r)}`);}});

// ---------- Snake ----------
test('Snake: 50 missions on connected maps with free start, reachable portals and free drone lanes',()=>{
  ids(sn.LEVELS,50);for(const f of [...sn.LEVELS,...Object.values(sn.MAPS)]){const s=sn.create(f.number?{level:f.id,seed:5}:{map:f.id,seed:5}),seen=new Set([s.body[0]]),queue=[s.body[0]];
    while(queue.length){const at=queue.pop();for(const d of Object.keys(sn.DIRECTIONS)){const to=sn.ahead(f,at,d);if(to!==null&&!seen.has(to)){seen.add(to);queue.push(to);}}}assert.equal(seen.size,f.wall.filter((v)=>!v).length,f.id);
    assert.ok(f.drones.every((d)=>d.path.every((i)=>!f.wall[i]))&&Object.keys(f.jump).every((i)=>!f.wall[i]),f.id);assert.equal(s.gems.length,f.goal==='gems'?f.need:0);assert.ok(sn.restore(s),f.id);if(f.number)assert.ok(f.goal==='live'?f.gold>f.silver:f.gold<f.silver&&(!f.limit||f.silver<f.limit),f.id);}
});
test('Snake: the bot completes every mission, and a finished run can be restored',()=>{for(const l of sn.LEVELS){let done=null;for(const seed of [6151,12302,18453,24604])if((done=playSnake(l.id,seed)).status==='won')break;assert.equal(done.status,'won',l.id);assert.ok(sn.medal(done)>=1);assert.ok(sn.restore(done),l.id);}});
test('Snake: fixed ticks, queued turns, growth, vacating tail and collisions on the classic map',()=>{
  const a=sn.create({seed:48});assert.deepEqual(a,sn.create({seed:48}));assert.equal(sn.turn(a,'left'),false);assert.ok(sn.turn(a,'up'));assert.equal(sn.turn(a,'down'),false);assert.ok(sn.turn(a,'left'));assert.equal(sn.turn(a,'down'),false);sn.tick(a,160);assert.equal(a.direction,'up');sn.tick(a,160);assert.equal(a.direction,'left');
  const c=sn.create({seed:8}),d=structuredClone(c);for(let i=0;i<4;i++)sn.tick(c,40);sn.tick(d,160);assert.deepEqual(c,d);const tail=sn.create();Object.assign(tail,{body:[17,18,34,33],direction:'down',food:100,eaten:1,score:10});sn.step(tail);assert.equal(tail.status,'playing');assert.deepEqual(tail.body,[33,17,18,34]);
  const s=sn.create();s.food=s.body[0]+1;sn.tick(s,160);assert.equal(s.score,10);assert.equal(s.body.length,4);assert.equal(s.star,null);s.paused=true;const before=structuredClone(s);sn.tick(s,1000);assert.equal(sn.turn(s,'up'),false);assert.deepEqual(s,before);
  const wall=sn.create();Object.assign(wall,{body:[15,14,13]});sn.step(wall);assert.deepEqual([wall.status,wall.cause],['lost','wall']);assert.ok(sn.restore(wall));
  const full=sn.create(),cycle=Array.from({length:16},(_,x)=>x);for(let y=1;y<16;y++)for(let x=0;x<15;x++)cycle.push(y*16+(y%2?15-x:x+1));for(let y=15;y>0;y--)cycle.push(y*16);full.body=cycle.slice(0,-1);full.food=cycle.at(-1);full.direction='down';full.eaten=full.body.length-3;full.score=full.eaten*10;sn.step(full);assert.equal(full.status,'won');assert.equal(full.food,null);assert.ok(sn.restore(full));
});
test('Snake: open edges, portals, stars, drones, time limit and survival',()=>{
  const wrap=sn.LEVELS.find((l)=>l.id==='sn-tunnel-01');assert.equal(sn.ahead(wrap,11,'right'),0);assert.equal(sn.ahead(wrap,0,'up'),11*12);const gate=sn.LEVELS.find((l)=>l.id==='sn-tunnel-03'),[from,to]=Object.entries(gate.jump)[0];assert.equal(sn.ahead(gate,Number(from)-1,'right'),to);assert.equal(sn.ahead(gate,to-1,'right'),Number(from));
  const s=sn.create({level:'sn-neon-10',seed:3});s.eaten=4;s.score=40;s.body.push(s.body.at(-1)+14,s.body.at(-1)+18+14,s.body.at(-1)+18*2,s.body.at(-1)+18*3);s.food=s.body[0]+1;s.star=null;sn.step(s);assert.equal(s.eaten,5);assert.equal(s.star.left,sn.STAR_STEPS);s.star.at=s.body[0]+1;s.food=0;sn.step(s);assert.equal(s.score,80);assert.equal(s.star,null);
  const d=sn.create({level:'sn-storm-01',seed:1}),f=sn.field(d),path=f.drones[0].path;assert.equal(sn.drones(f,0)[0],path[0]);assert.equal(sn.drones(f,(path.length-1)*3)[0],path.at(-1));assert.equal(sn.drones(f,(path.length-1)*6)[0],path[0]);Object.assign(d,{body:[path[1]+14,path[1]+28,path[1]+42],direction:'up',steps:2,food:0});sn.step(d);assert.deepEqual([d.status,d.cause],['lost','drone']);
  // Der Körper darf unter einer Drohne liegen
  const b=sn.create({level:'sn-storm-01',seed:1});Object.assign(b,{body:[path[1]-14,path[1],path[1]+14],direction:'up',steps:2,food:0});sn.step(b);assert.equal(b.status,'playing');
  const t=sn.create({level:'sn-neon-05',seed:1});t.elapsedMs=sn.field(t).limit*1000-50;sn.tick(t,60);assert.equal(t.cause,'time');const v=sn.create({level:'sn-storm-01',seed:1});v.elapsedMs=44980;v.accumulator=0;sn.tick(v,30);assert.equal(v.status,'won');assert.equal(sn.medal({...v,score:sn.field(v).gold}),3);
  const w=sn.create({level:'sn-neon-01',seed:1,ready:1200});sn.tick(w,1199);assert.equal(w.steps+w.elapsedMs,0);assert.equal(sn.tick(w,1),true);assert.equal(w.readyMs,0);
});
test('Snake: old saves and results continue, forged ones are rejected',()=>{
  const now=sn.create({seed:31});now.food=now.body[0]+1;sn.tick(now,160);const old=Object.fromEntries(['difficulty','seed','status','paused','elapsedMs','started','body','direction','queue','food','score','accumulator'].map((k)=>[k,now[k]])),r=sn.restore(old);assert.equal(r.map,'classic');assert.equal(r.eaten,1);assert.deepEqual(r.body,now.body);assert.ok(sn.restore(r));
  const over={...old,body:[15,14,13,12],status:'lost'};assert.equal(sn.restore(sn.restore(over)).status,'lost');
  const s=sn.create({level:'sn-chip-01',seed:2}),block=sn.field(s).wall.indexOf(true);for(const bad of [{...s,score:50},{...s,food:block},{...s,body:[block,...s.body.slice(1)]},{...s,body:[s.body[0],s.body[1],0]},{...s,level:'fremd'},{...s,map:'chip'},{...s,queue:['left']},{...s,star:{at:s.food,left:99}},{...s,status:'won'},{...s,steps:-1}])assert.equal(sn.restore(bad),null);
});

for(const [id,engine]of Object.entries({'2048':zz,minesweeper:ms,memory:mm,snake:sn}))test(`${id}: strict bounded restore, damaged and unknown saves keep their bytes`,()=>{
  const s=engine.create({seed:31}),r=engine.restore({...s,poison:1});assert.equal(r.paused,true);assert.equal(r.poison,undefined);for(const bad of [null,5,{...s,elapsedMs:Infinity},{...s,elapsedMs:-1},{...s,status:'unknown'},{...s,seed:-3}])if(!(id==='2048'&&bad?.status))assert.equal(engine.restore(bad),null);
  const data=new Map(),store={getItem:(k)=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},key=storage.key(id);for(const raw of ['broken',JSON.stringify({version:888,id,updatedAt:0,state:s}),JSON.stringify({version:1,id,updatedAt:0,state:{...s,seed:-1}}),'x'.repeat(250001)]){data.set(key,raw);assert.ok(['corrupt','version'].includes(storage.load(store,id,engine.restore).status));assert.equal(data.get(key),raw);}
  assert.ok(storage.save(store,id,s));assert.ok(storage.load(store,id,engine.restore).state);
});
