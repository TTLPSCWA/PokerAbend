import {neighbours as adjacent,path} from '../grid.js';
export {adjacent};
// Each clear lane has two crates. Solve the farther crate first, then the nearer.
// Only connecting corridors receive random walls; the certificate is independent
// of those walls and the mirrored orientation. Other players may interfere later.
export function warehouse(ids,rng=Math.random){const cols=11,rows=ids.length*2+1,mirror=rng()<.5,walls=[],crates=[],goals=[],starts={},solutions={};const at=(x,y)=>y*cols+(mirror?cols-1-x:x);
 for(let x=1;x<cols-1;x++)if(rng()<.48)walls.push(at(x,rows-1));
 ids.forEach((id,i)=>{const y=1+i*2,near=2+Math.floor(rng()*2),far=6,nearGoal=4+Math.floor(rng()*2),farGoal=8+Math.floor(rng()*2);starts[id]=at(0,y);crates.push({id:id+':0',owner:id,cell:at(near,y),start:at(near,y)},{id:id+':1',owner:id,cell:at(far,y),start:at(far,y)});goals.push({owner:id,cell:at(nearGoal,y)},{owner:id,cell:at(farGoal,y)});
 solutions[id]=[{stand:at(far-1,y),target:at(farGoal,y),dir:mirror?-1:1},{stand:at(near-1,y),target:at(nearGoal,y),dir:mirror?-1:1}];});
 const field={cols,rows,walls,crates,goals,starts,solutions};
 for(const id of ids){const copy=structuredClone(field),positions={...starts},moves=[];for(const step of solutions[id]){const route=walk(copy,positions[id],step.stand,new Set(copy.crates.map(c=>c.cell)));if(!route)throw Error('Unsolvable warehouse');for(const cell of route){move(copy,positions,id,cell);moves.push(cell);}while(positions[id]!==step.target-step.dir){const cell=positions[id]+step.dir;if(!move(copy,positions,id,cell))throw Error('Invalid warehouse certificate');moves.push(cell);}}solutions[id]=moves;}
 return field;
}
export function move(field,positions,id,to){const from=positions[id];if(!adjacent(from,field.cols,field.rows).includes(to)||field.walls.includes(to))return false;
 const crate=field.crates.find(c=>c.cell===to);if(crate){if(crate.locked)return false;const beyond=to+(to-from);if(!adjacent(to,field.cols,field.rows).includes(beyond)||field.walls.includes(beyond)||field.crates.some(c=>c.cell===beyond)||Object.entries(positions).some(([p,cell])=>p!==id&&cell===beyond))return false;crate.cell=beyond;crate.locked=field.goals.some(g=>g.owner===crate.owner&&g.cell===beyond);}
 // Players can share cells: prevents permanent body-blocking of corridors.
 positions[id]=to;return true;
}
/** Laufweg ohne das Startfeld, null ohne Weg. */
export function walk(field,from,to,blocked=new Set()){const way=path(from,n=>n===to,n=>adjacent(n,field.cols,field.rows).filter(next=>!field.walls.includes(next)&&!blocked.has(next)));return way&&way.slice(1);}
/** Nächstes Feld für den Bot: zu der eigenen Kiste, deren Schub am wenigsten kostet. undefined, wenn nichts mehr zu schieben ist. */
export function botTarget(view, id) {
  const { cols, rows, crates, walls } = view, around = (cell) => adjacent(cell, cols, rows), occupied = new Set(crates.map((c) => c.cell));
  const goals = view.goals.filter((g) => g.owner === id && !crates.some((c) => c.cell === g.cell && c.locked));
  const distance = (cell) => Math.min(...goals.map((g) => Math.abs(cell % cols - g.cell % cols) + Math.abs(Math.floor(cell / cols) - Math.floor(g.cell / cols))));
  let best = null;
  for (const crate of crates.filter((c) => c.owner === id && !c.locked)) for (const to of around(crate.cell)) {
    const stand = 2 * crate.cell - to; // von der gegenüberliegenden Seite schieben
    if (!around(crate.cell).includes(stand) || walls.includes(to) || occupied.has(to)) continue;
    const way = walk(view, view.positions[id], stand, occupied);
    if (way === null) continue;
    const cost = distance(to) * 10 + way.length + (distance(to) >= distance(crate.cell) ? 40 : 0); // Umwege nur, wenn sonst nichts geht
    if (!best || cost < best.cost) best = { cost, cell: way[0] ?? crate.cell };
  }
  return best?.cell;
}
