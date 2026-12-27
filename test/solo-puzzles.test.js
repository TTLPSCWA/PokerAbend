// Solo-Paket B: Block-Puzzle und Solitär – reine Logik, Lösbarkeit, Speicherstände.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as bp from '../public/singleplayer/blockpuzzle-logic.js';
import * as sol from '../public/singleplayer/solitaire-logic.js';
import * as mj from '../public/singleplayer/mahjong-logic.js';
import * as m3 from '../public/singleplayer/match3-logic.js';
import * as saves from '../public/singleplayer/storage.js';

const engines={'block-puzzle':bp,solitaire:sol,'mahjong-solitaire':mj,'match-3':m3};
const clone=x=>JSON.parse(JSON.stringify(x));

// ---------- Block-Puzzle ----------
test('Block-Puzzle: Formenliste ist gültig, eindeutig und ohne Drehung',()=>{
  assert.ok(bp.SHAPES.length>=20);
  const keys=new Set();
  for(const [i,cells] of bp.SHAPES.entries()){
    assert.ok(cells.length>=1&&cells.length<=9,String(i));assert.equal(new Set(cells.map(c=>c.join(','))).size,cells.length);
    assert.ok(cells.every(([r,c])=>r>=0&&c>=0));assert.ok(cells.some(c=>c[0]===0)&&cells.some(c=>c[1]===0),'Form liegt an der Ecke');
    const key=cells.map(c=>c.join(',')).sort().join(';');assert.ok(!keys.has(key),'doppelte Form '+i);keys.add(key);
  }
  for(const d of Object.keys(bp.DIFFICULTIES)){const s=bp.create({difficulty:d,seed:3});assert.equal(s.grid.length,bp.size(s)**2);assert.equal(s.pieces.length,3);}
  assert.ok(bp.create({difficulty:'easy',seed:1}).pieces.every(p=>bp.SHAPES[p].length<=4),'leicht: nur kleine Formen');
  assert.deepEqual(bp.create({seed:9}),bp.create({seed:9}));
});
test('Block-Puzzle: Setzen prüft Rand und Belegung, räumt Reihe und Spalte gleichzeitig und bucht Punkte',()=>{
  const s=bp.create({difficulty:'normal',seed:2}),n=bp.size(s);
  s.pieces=[0,0,0]; // drei Einzelfelder
  for(let c=0;c<n;c++)if(c!==3)s.grid[c]=1;      // Reihe 0 bis auf Spalte 3
  for(let r=1;r<n;r++)s.grid[r*n+3]=1;             // Spalte 3 bis auf Reihe 0
  assert.equal(bp.place(s,0,-1,0),false);assert.equal(bp.place(s,0,0,n),false);assert.equal(bp.place(s,0,1,3),false,'belegtes Feld');
  assert.equal(bp.place(s,0,0,3),true);
  assert.equal(s.lastCleared.length,2*n-1,'Reihe und Spalte zusammen');
  assert.ok(s.grid.every(v=>v===0));
  assert.equal(s.score,1+10*2*2,'ein Feld plus 10 × Linien²');
  assert.equal(s.combo,1);assert.deepEqual(s.pieces,[null,0,0]);
  assert.equal(bp.place(s,0,0,0),false,'benutzte Form lässt sich nicht nochmals setzen');
});
test('Block-Puzzle: nach drei gesetzten Formen kommen drei neue, Rückgängig stellt alles genau wieder her',()=>{
  const s=bp.create({seed:5}),before=clone(s);
  assert.equal(bp.undo(s),false);
  for(let i=0;i<3;i++){const h=bp.hint(s);assert.ok(h);assert.ok(bp.place(s,h.piece,h.row,h.col));}
  assert.ok(s.pieces.every(p=>p!==null),'neue Formen');assert.equal(s.history.length,3);
  assert.ok(bp.undo(s)&&bp.undo(s)&&bp.undo(s));
  const after=clone(s);delete after.history;delete before.history;delete after.lastCleared;delete before.lastCleared;assert.deepEqual(after,before);
});
test('Block-Puzzle: Ende nur, wenn keine angebotene Form mehr passt',()=>{
  const s=bp.create({difficulty:'hard',seed:4}),n=bp.size(s);
  s.pieces=[0,9,null];s.grid=Array(n*n).fill(1);s.grid[0]=0; // genau ein freies Feld: das Einzelfeld passt
  assert.equal(bp.fitsAnywhere(s,0),true);assert.equal(bp.fitsAnywhere(s,9),false);
  assert.equal(bp.place(s,0,0,0),true);
  assert.equal(s.status==='lost'||s.pieces.some(p=>p!==null),true);
  const t=bp.create({seed:8});t.pieces=[9,9,9];t.grid=Array(100).fill(1);t.grid[0]=0;
  const u=bp.restore(clone({...t,status:'playing'}));assert.equal(u,null,'ein Stand ohne möglichen Zug darf nicht „läuft“ heißen');
  let g=0;const r=bp.create({seed:11});while(r.status==='playing'&&g++<2000){const h=bp.hint(r);if(!h)break;bp.place(r,h.piece,h.row,h.col);}
  assert.equal(r.status,'lost');assert.ok(r.score>0);assert.ok(!r.pieces.some(p=>p!==null&&bp.fitsAnywhere(r,p)));
});

test('Block-Puzzle: hint matches the best real placement and leaves the saved game untouched', () => {
  for (const difficulty of Object.keys(bp.DIFFICULTIES)) {
    const s = bp.create({ difficulty, seed: 9 });
    const n = bp.size(s);
    s.pieces = [0, 0, null];
    s.combo = 3;
    for (let col = 1; col < n; col++) s.grid[col] = 1;
    for (let row = 1; row < n; row++) s.grid[row * n] = 1;
    s.history = Array.from({ length: bp.HISTORY }, () => ({
      grid: s.grid.slice(), pieces: s.pieces.slice(), score: s.score, combo: s.combo, placed: s.placed, seed: s.seed,
    }));
    const before = structuredClone(s);
    for (const state of [s, { ...s, pieces: [null, 9, null] }]) {
      let best = null, most = -Infinity;
      for (let piece = 0; piece < state.pieces.length; piece++) {
        for (let row = 0; row < n; row++) {
          for (let col = 0; col < n; col++) {
            const trial = structuredClone(state);
            if (bp.place(trial, piece, row, col) && trial.score > most) {
              most = trial.score;
              best = { piece, row, col };
            }
          }
        }
      }
      assert.deepEqual(bp.hint(state), best);
    }
    assert.deepEqual(bp.hint(s), { piece: 0, row: 0, col: 0 }, 'preserves tie order');
    assert.deepEqual(s, before);
    assert.equal(bp.hint({ ...s, paused: true }), null);
  }
});

// ---------- Solitär ----------
test('Solitär: Blatt hat 52 verschiedene Karten, Austeilung 28 + 24, nur die oberste Karte liegt offen',()=>{
  assert.equal(new Set(sol.deck()).size,52);
  for(const d of Object.keys(sol.DIFFICULTIES)){
    const s=sol.create({difficulty:d,seed:7}),all=[...s.stock,...s.tableau.flat().map(e=>e.c)];
    assert.equal(all.length,52);assert.equal(new Set(all).size,52);assert.equal(s.stock.length,24);
    s.tableau.forEach((p,i)=>{assert.equal(p.length,i+1);assert.equal(p.filter(e=>e.up).length,1);assert.ok(p[i].up);});
  }
  assert.deepEqual(sol.create({seed:3}),sol.create({seed:3}));assert.notDeepEqual(sol.create({seed:3}).stock,sol.create({seed:4}).stock);
});
const bare=(over={})=>({...sol.create({seed:1}),tableau:[[],[],[],[],[],[],[]],stock:[],waste:[],foundations:[[],[],[],[]],...over});
const up=c=>({c,up:true});
test('Solitär: Regeln – wechselnde Farben absteigend, König auf leere Reihe, Fundament aufsteigend je Farbe',()=>{
  const s=bare({tableau:[[up('7s')],[up('6h')],[up('6c')],[up('Kd')],[],[up('Ah')],[]]});
  assert.equal(sol.canMove(s,{k:'tab',col:1,index:0},{k:'tab',col:0}),true,'rot auf schwarz');
  assert.equal(sol.canMove(s,{k:'tab',col:2,index:0},{k:'tab',col:0}),false,'schwarz auf schwarz');
  assert.equal(sol.canMove(s,{k:'tab',col:3,index:0},{k:'tab',col:4}),true,'König auf leere Reihe');
  assert.equal(sol.canMove(s,{k:'tab',col:1,index:0},{k:'tab',col:4}),false,'nur Könige auf leere Reihen');
  assert.equal(sol.canMove(s,{k:'tab',col:5,index:0},{k:'found'}),true,'Ass auf Fundament');
  assert.equal(sol.canMove(s,{k:'tab',col:1,index:0},{k:'found'}),false,'Sechs braucht erst Ass–Fünf');
  assert.equal(sol.move(s,{k:'tab',col:5,index:0},{k:'found'}),true);assert.equal(s.foundations[2].length,1,'Herz hat seine eigene Fundament-Reihe');
  assert.equal(sol.canMove(s,{k:'tab',col:0,index:0},{k:'tab',col:0}),false,'nicht auf dieselbe Reihe');
});
test('Solitär: ganze Folgen werden bewegt, die neue oberste Karte wird aufgedeckt, Rückgängig stellt exakt her',()=>{
  const s=bare({tableau:[[{c:'9d',up:false},up('8s'),up('7h')],[up('9c')],[],[],[],[],[]]});
  const before=clone(s);
  assert.equal(sol.move(s,{k:'tab',col:0,index:1},{k:'tab',col:1}),false,'Acht schwarz auf Neun schwarz');
  assert.deepEqual(s,before,'ein abgelehnter Zug ändert nichts');
  s.tableau[1]=[up('9d')];
  assert.equal(sol.move(s,{k:'tab',col:0,index:1},{k:'tab',col:1}),true);
  assert.deepEqual(s.tableau[1].map(e=>e.c),['9d','8s','7h']);assert.equal(s.tableau[0][0].up,true,'Aufdecken');assert.equal(s.moves,1);
  assert.ok(sol.undo(s));assert.deepEqual(s.tableau.map(p=>p.map(e=>e.c)),[['9d','8s','7h'],['9d'],[],[],[],[],[]]);assert.equal(s.tableau[0][0].up,false);assert.equal(s.moves,0);
});
test('Solitär: Zug 1 und Zug 3, Durchgänge begrenzt in der schweren Stufe, Vorrat dreht die Ablage um',()=>{
  const e=sol.create({difficulty:'easy',seed:2}),n=sol.create({difficulty:'normal',seed:2}),h=sol.create({difficulty:'hard',seed:2});
  sol.draw(e);sol.draw(n);assert.equal(e.waste.length,1);assert.equal(n.waste.length,3);assert.equal(e.stock.length,23);assert.equal(n.stock.length,21);
  for(let i=0;i<120;i++)assert.ok(sol.draw(n));assert.ok(n.passes>=3,'mittel: beliebig viele Durchgänge');assert.equal(sol.redealsLeft(n),Infinity,'mittel: unbegrenzt');
  let draws=0;while(sol.draw(h)&&draws<200)draws++;assert.equal(h.passes,2,'schwer: zwei Wiederholungen, drei Durchgänge');assert.equal(sol.redealsLeft(h),0);
  assert.equal(sol.draw(h),false);
  const order=sol.create({difficulty:'easy',seed:6}),stock=[...order.stock];for(let i=0;i<stock.length;i++)sol.draw(order);sol.draw(order);
  assert.deepEqual(order.stock,stock,'nach dem Umdrehen liegt der Vorrat wieder in derselben Reihenfolge');
});
test('Solitär: automatisches Ablegen – nur wenn alles offen und der Vorrat leer ist, danach gewonnen',()=>{
  const s=bare({foundations:[Array.from('A23456789TJ',r=>r+'c'),Array.from('A23456789TJQ',r=>r+'d'),Array.from('A23456789TJQ',r=>r+'h'),Array.from('A23456789TJ',r=>r+'s')],tableau:[[up('Qc')],[up('Qs')],[up('Kc')],[up('Ks')],[up('Kd')],[up('Kh')],[]]});
  assert.equal(sol.canAutoFinish(s),true);
  assert.ok(sol.autoFinish(s)>0);assert.equal(s.status,'won');assert.ok(s.foundations.every(f=>f.length===13));
  const blocked=sol.create({seed:1});assert.equal(sol.canAutoFinish(blocked),false);
  const covered=bare({stock:['2c']});covered.tableau[0]=[up('Kc')];assert.equal(sol.canAutoFinish(covered),false,'Vorrat nicht leer');
});
test('Solitär: Hilfe nennt nur erlaubte Züge; ein Spiel mit Hilfe bleibt gültig und speicherbar',()=>{
  for(let seed=1;seed<=10;seed++){
    const s=sol.create({difficulty:'easy',seed});let g=0;
    while(s.status==='playing'&&g++<300){
      const h=sol.hint(s);if(!h)break;
      if(h.draw)assert.ok(sol.draw(s));else{assert.ok(sol.canMove(s,h.from,h.to));assert.ok(sol.move(s,h.from,h.to));}
      assert.equal([...s.stock,...s.waste,...s.tableau.flat().map(e=>e.c),...s.foundations.flat()].length,52,'keine Karte geht verloren');
    }
    assert.ok(sol.restore(clone(s)));
  }
});
test('Solitär: Speicherstand mit doppelter Karte, falscher Reihenfolge oder offener Karte unter verdeckter wird abgelehnt',()=>{
  const s=sol.create({seed:12});assert.ok(sol.restore(clone(s)));
  const dup=clone(s);dup.stock[0]=dup.tableau[6][0].c;assert.equal(sol.restore(dup),null);
  const order=clone(s);order.tableau[2][0].up=true;order.tableau[2][1].up=false;assert.equal(sol.restore(order),null);
  const found=clone(s);found.foundations[0]=['2c'];assert.equal(sol.restore(found),null);
  const lost=clone(s);lost.status='lost';assert.equal(sol.restore(lost),null);
  const won=clone(s);won.status='won';assert.equal(sol.restore(won),null,'gewonnen nur mit vollen Fundamenten');
});


// ---------- gemeinsam ----------
test('Alle vier: Speichern und Wiederherstellen ist verlustfrei, Pause bleibt, defekte Stände bleiben unangetastet',()=>{
  const memory=new Map(),storage={getItem:k=>memory.has(k)?memory.get(k):null,setItem:(k,v)=>{memory.set(k,v);}};
  for(const [id,engine] of Object.entries(engines)){
    assert.ok(saves.IDS.includes(id));
    const s=engine.create({difficulty:'normal',seed:21});
    if(id==='block-puzzle'){const h=bp.hint(s);bp.place(s,h.piece,h.row,h.col);}else if(id==='solitaire')sol.draw(s);else if(id==='mahjong-solitaire')mj.press(s,mj.pairs(s)[0][0]);else m3.swap(s,...m3.validSwaps(s)[0]);
    s.paused=true;
    assert.equal(saves.save(storage,id,s),true);
    const back=saves.load(storage,id,engine.restore);assert.equal(back.status,'saved');assert.equal(back.state.paused,true,'wird pausiert fortgesetzt');
    const again=clone(s);again.paused=true;assert.deepEqual(clone(back.state).tableau??clone(back.state).grid??clone(back.state).tiles,again.tableau??again.grid??again.tiles);
    memory.set(saves.key(id),'{"kaputt":');const damaged=saves.load(storage,id,engine.restore);assert.equal(damaged.status,'corrupt');assert.equal(memory.get(saves.key(id)),'{"kaputt":','das Laden verändert nichts');
    memory.set(saves.key(id),JSON.stringify({version:99,id,updatedAt:1,state:s}));assert.equal(saves.load(storage,id,engine.restore).status,'version');
    memory.set(saves.key(id),JSON.stringify({version:1,id,updatedAt:1,state:{...clone(s),status:'unbekannt'}}));assert.equal(saves.load(storage,id,engine.restore).status,'corrupt');
  }
});
test('Alle vier: die Uhr zählt nur im Spiel, nicht in Pause und nicht nach dem Ende',()=>{
  for(const engine of Object.values(engines)){
    const s=engine.create({difficulty:'easy',seed:3});engine.tick(s,500);assert.equal(s.elapsedMs,500);
    s.paused=true;engine.tick(s,500);assert.equal(s.elapsedMs,500);s.paused=false;s.status='lost';engine.tick(s,500);assert.equal(s.elapsedMs,500);
  }
});
