// Nonogramm: die gezeichneten Motive (SINGLEPLAYER-EXPANSION-01, S3)
import test from 'node:test';import assert from 'node:assert/strict';
import * as ng from '../public/singleplayer/nonogramm-logic.js';import {PALETTE,PICTURES} from '../public/singleplayer/nonogramm-levels.js';
const active=ng.LEVELS.filter((l)=>!l.retired);
test('über hundert Motive mit eigener ID, zwei Namen und dem Raster ihres Kapitels',()=>{
  assert.ok(active.length>=100);assert.equal(new Set(ng.LEVELS.map((l)=>l.id)).size,ng.LEVELS.length);assert.equal(new Set(active.map((l)=>l.solution.join(''))).size,active.length);
  for(const [chapter,list]of Object.entries(PICTURES))for(const [id]of list){const l=ng.LEVELS.find((x)=>x.id===id);assert.equal(l.size,ng.DIFFICULTIES[ng.CHAPTERS[chapter]],l.id);assert.equal(l.solution.length,l.size**2,l.id);assert.ok(l.name.every((n)=>n?.length>1),l.id);assert.ok([...l.colors].every((c)=>c==='.'||PALETTE[c]),l.id);}
});
test('jedes Motiv geht allein mit Zeilen und Spalten auf, ohne Raten und ohne Blick in die Lösung',()=>{
  for(const l of active){const n=l.size,cells=Array(n*n).fill(0),clue=ng.clues(l.solution,n),lines=[...clue.rows,...clue.columns];let changed=true;
    while(changed){changed=false;for(let k=0;k<2*n;k++){const at=ng.lineCells(n,k),d=ng.deduce(lines[k],at.map((i)=>cells[i]));assert.ok(d,l.id);for(const i of d.fill){cells[at[i]]=1;changed=true;}for(const i of d.empty){cells[at[i]]=-1;changed=true;}}}
    assert.deepEqual(cells.map((v)=>v===1?1:0),l.solution,l.id);assert.ok(!cells.includes(0),l.id+' bleibt offen');}
});
test('die vier archivierten Motive sind unverändert, damit alte Spielstände passen',()=>{
  const old={house:['00100','01110','11111','10101','11111'],flag:['11110','10000','11100','10000','10000'],tree:['00100','01110','11111','00100','01110'],castle:['10101','11111','01110','01010','11111']};
  for(const [id,rows]of Object.entries(old)){const l=ng.LEVELS.find((x)=>x.id===id),k=l.size/5;assert.ok(l.retired);assert.deepEqual(l.solution,rows.flatMap((r)=>Array(k).fill([...r].flatMap((v)=>Array(k).fill(Number(v))))).flat(),id);const s=ng.create({difficulty:l.difficulty,level:id});ng.mark(s,0);assert.equal(ng.restore(s).level,id);}
  assert.ok(!ng.LEVELS.find((l)=>l.difficulty==='normal').retired,'ein neues Spiel beginnt nie mit einem archivierten Motiv');
});
