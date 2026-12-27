import test from 'node:test';import assert from 'node:assert/strict';
import * as nonogram from '../public/singleplayer/nonogramm-logic.js';import * as soko from '../public/singleplayer/sokoban-logic.js';import * as storage from '../public/singleplayer/storage.js';
const engines={nonogramm:nonogram,sokoban:soko};
test('Nonogram: the independent solver finds exactly one solution for every picture',()=>{
 for(const l of nonogram.LEVELS){const hints=nonogram.clues(l.solution,l.size),solved=nonogram.solve(hints);assert.equal(solved.exhausted,false,l.id);assert.equal(solved.count,1,l.id);assert.deepEqual(solved.solution,l.solution,l.id);}assert.deepEqual(nonogram.runs([0,1,1,0,1]),[2,1]);assert.deepEqual(nonogram.runs([0,0]),[0]);
 assert.equal(nonogram.solve({rows:[[1],[1]],columns:[[1],[1]]}).count,2);assert.equal(nonogram.solve({rows:[[2],[0]],columns:[[0],[0]]}).count,0);
});
test('Nonogram: marks, exact undo, retained assistance count, pause and completion for every published level',()=>{
 for(const l of nonogram.LEVELS){const s=nonogram.create({difficulty:l.difficulty,level:l.id});nonogram.mark(s,0,-1);assert.equal(s.cells[0],-1);nonogram.undo(s);assert.equal(s.cells[0],0);nonogram.hint(s);assert.equal(s.hints,1);nonogram.undo(s);assert.equal(s.hints,1);s.paused=true;assert.equal(nonogram.hint(s),false);assert.equal(nonogram.mark(s,0),false);s.paused=false;for(let i=0;i<l.solution.length;i++)if(l.solution[i])nonogram.mark(s,i);assert.equal(s.status,'won');assert.ok(nonogram.restore(s));nonogram.undo(s);assert.equal(s.status,'playing');}
});
test('Sokoban: walls/double crates, pause, restart, valid geometry and forged history rejection',()=>{
 const s=soko.create({difficulty:'easy'});assert.equal(soko.move(s,'down'),false);s.paused=true;const before=structuredClone(s);assert.equal(soko.move(s,'right'),false);assert.deepEqual(s,before);s.paused=false;soko.move(s,'right');const r=soko.restore(s);assert.equal(r.paused,true);r.undo[0].crates[0]=0;assert.equal(soko.restore(r),null);
 const l=soko.LEVELS[0];assert.equal(soko.legal(l,10,[11,12],'right'),null);assert.throws(()=>soko.parse(['###','#@@','###']));
});
for(const [id,engine]of Object.entries(engines))test(`${id}: strict bounded restore and corrupt/unknown-version saves never overwrite the original bytes`,()=>{
 const s=engine.create({seed:31}),r=engine.restore(s);assert.ok(r);assert.equal(r.paused,true);assert.equal(r.poison,undefined);
 for(const bad of [{...s,elapsedMs:Infinity},{...s,elapsedMs:-1},{...s,difficulty:'forged'},{...s,status:'unknown'},{...s,seed:-3}])assert.equal(engine.restore(bad),null);
 const data=new Map(),store={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)},key=storage.key(id);
 for(const raw of ['broken',JSON.stringify({version:888,id,updatedAt:0,state:s}),JSON.stringify({version:1,id,updatedAt:0,state:{...s,status:'unknown'}}),'x'.repeat(250001)]){data.set(key,raw);assert.ok(['corrupt','version'].includes(storage.load(store,id,engine.restore).status));assert.equal(data.get(key),raw);}
 assert.ok(storage.save(store,id,s));assert.ok(storage.load(store,id,engine.restore).state);
 const denied={getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}};assert.equal(storage.load(denied,id,engine.restore).status,'unavailable');assert.equal(storage.save(denied,id,s),false);
});
