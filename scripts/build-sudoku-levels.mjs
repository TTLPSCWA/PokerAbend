// Erzeugt public/singleplayer/sudoku-levels.js: 6 Kapitel mit je 20 geprüften Rätseln, innerhalb eines Kapitels nach Lösungsaufwand steigend.
//   node scripts/build-sudoku-levels.mjs            schreibt die Datei (nur vor der ersten Veröffentlichung eines Kapitels)
//   node scripts/build-sudoku-levels.mjs --pruefen  vergleicht nur
// Veröffentlichte Rätsel behalten ID und Inhalt. Neue Rätsel bekommen neue IDs.
import {readFileSync,writeFileSync} from 'node:fs';
import {DIFFICULTIES,generate} from '../public/singleplayer/sudoku-logic.js';
import {grade} from '../public/singleplayer/sudoku-solver.js';
const FILE=new URL('../public/singleplayer/sudoku-levels.js',import.meta.url),POOL=60,PER_CHAPTER=20;
const lines=Object.keys(DIFFICULTIES).map((difficulty,chapter)=>{
  const pool=Array.from({length:POOL},(_,n)=>generate(1000*(chapter+1)+n,difficulty)).map((p)=>({p,...grade(p.givens)}));
  if(pool.some(({p})=>p.difficulty!==difficulty))throw Error(`Stufe ${difficulty} nicht belegt`);
  pool.sort((a,b)=>a.effort-b.effort);
  const picked=Array.from({length:PER_CHAPTER},(_,k)=>pool[Math.round(k*(POOL-1)/(PER_CHAPTER-1))]);
  return `  ${difficulty}:[\n${picked.map(({p})=>`    '${p.givens.join('')}',`).join('\n')}\n  ],`;
});
const text=`// Erzeugt mit scripts/build-sudoku-levels.mjs. Reihenfolge und Inhalt veröffentlichter Rätsel nicht ändern: Die Position ist Teil der Level-ID.
export const GIVENS={
${lines.join('\n')}
};
export const LEVELS=Object.entries(GIVENS).flatMap(([difficulty,list])=>list.map((givens,i)=>({id:\`sdk-\${difficulty}-\${String(i+1).padStart(2,'0')}\`,difficulty,number:i+1,givens})));
`;
if(process.argv.includes('--pruefen')){const same=readFileSync(FILE,'utf8').replaceAll('\r\n','\n')===text;console.log(same?'Rätsel stimmen mit der Erzeugung überein.':'Rätsel weichen ab.');process.exitCode=same?0:1;}
else{writeFileSync(FILE,text);console.log('120 Rätsel geschrieben.');}
