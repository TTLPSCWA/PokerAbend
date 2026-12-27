// Prüft jedes Kampagnenlevel aller Einzelspiele an seiner echten Definition und schreibt docs/solo-games/LEVEL-NACHWEIS.md.
// Aufruf: node scripts/solo-acceptance.mjs [--schreiben] [--nur=<spiel>]
// „Nachgewiesen“: Eine vollständige Lösung ist gefunden und mit den echten Regeln nachgespielt.
// „Statistisch“: Der Zufall mischt mit. Ein Testspieler hat das Level in vielen Partien oft genug geschafft, eine Garantie für jede Partie ist das nicht.
import {readFileSync,writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import {LEVELS as CATALOG} from '../public/singleplayer/challenges.js';
import {medal as helpMedal} from '../public/singleplayer/hints.js';
import {readProgress,recordResult} from '../public/singleplayer/progress.js';
import * as sdk from '../public/singleplayer/sudoku-logic.js';
import {LEVELS as SUDOKUS} from '../public/singleplayer/sudoku-levels.js';
import {grade} from '../public/singleplayer/sudoku-solver.js';
import * as ng from '../public/singleplayer/nonogramm-logic.js';
import * as soko from '../public/singleplayer/sokoban-logic.js';
import {solve as push,walk} from '../public/singleplayer/sokoban-solver.js';
import * as mj from '../public/singleplayer/mahjong-logic.js';
import * as ms from '../public/singleplayer/minesweeper-logic.js';
import {solve as clear} from '../public/singleplayer/minesweeper-solver.js';
import * as sol from '../public/singleplayer/solitaire-logic.js';
import {run} from '../public/singleplayer/solitaire-solver.js';
import {shortest,KINDS} from './solitaire-levels.mjs';
import * as td from '../public/singleplayer/wellenwacht-logic.js';
import {planner,play as defend} from '../test/helpers/wellenwacht-bot.js';
import * as m3 from '../public/singleplayer/match3-logic.js';
import {play as swap} from './match3-balance.mjs';
import * as zz from '../public/singleplayer/2048-logic.js';
import {play as slide} from './2048-balance.mjs';
import * as mm from '../public/singleplayer/memory-logic.js';
import {play as flip} from './memory-balance.mjs';
import * as sn from '../public/singleplayer/snake-logic.js';
import {play as crawl} from './snake-balance.mjs';
import * as bp from '../public/singleplayer/blockpuzzle-logic.js';
import {play as place} from './blockpuzzle-balance.mjs';

const won=(s)=>s?.status==='won',mean=(list)=>list.reduce((a,b)=>a+b,0)/list.length;
const opt=(l)=>({difficulty:l.difficulty,level:l.id,seed:1});
// Mehrere Partien; besser heißt: mehr Punkte in der Medaille. Schwierigkeit: Anteil verlorener Partien und Aufwand
const sample=(count,play,medal,effort)=>(l)=>{const all=Array.from({length:count},(_,i)=>play(l,(i+1)*7919)),good=all.filter(won);return {end:good.find((s)=>medal(s)===3)||good[0],medal:Math.max(0,...good.map(medal)),rate:Math.round(100*good.length/count),hard:good.length?mean(good.map(effort)):Infinity};};
const sokoban=(l)=>{const s=soko.create(opt(l)),way=push(l,undefined,400000).solution;for(const p of way||[]){for(const to of walk(l,s.player,s.crates,p.at-p.d)||[])step(s,to-s.player,l);step(s,p.d,l);}return {end:s,medal:helpMedal(s),hard:way?.length||0,best:way?.length===l.par};};
// Ein Schritt in Feldnummern: ±1 seitwärts, ±Breite nach oben und unten
const step=(s,d,l)=>soko.move(s,d===1?'right':d===-1?'left':d===l.width?'down':'up');

export const GAMES={
  sudoku:{levels:SUDOKUS,logic:sdk,start:(l)=>sdk.create({puzzle:puzzle(l),level:l.id}),how:'eindeutig; mit den Verfahren der eigenen Stufe ohne Raten gelöst und Feld für Feld eingesetzt',measure:'Lösungsaufwand',check(l){const p=puzzle(l),s=sdk.create({puzzle:p,level:l.id}),g=grade(p.givens);if(!g.tier||sdk.solve(p.givens).count!==1)return {};s.values.forEach((v,i)=>{if(!v){s.selected=i;sdk.input(s,g.solution[i]);}});return {end:s,medal:helpMedal(s),hard:g.effort};}},
  nonogramm:{levels:ng.LEVELS.filter((l)=>!l.retired),logic:ng,how:'nur aus Zeilen- und Spaltenzahlen gefolgert, ohne Blick in die Lösung',measure:'Rasterfelder',check(l){
    const s=ng.create(opt(l)),n=l.size;for(let more=true;more&&s.status==='playing';){more=false;for(let k=0;k<2*n&&s.status==='playing';k++){const at=ng.lineCells(n,k),d=ng.deduce(ng.lineClue(s,k),at.map((i)=>s.cells[i]));for(const [list,v]of [[d.fill,1],[d.empty,-1]])for(const i of list)if(s.status==='playing'&&s.cells[at[i]]!==v){ng.begin(s,at[i],v);ng.end(s);more=true;}}}
    return {end:s,medal:helpMedal(s),hard:n*n};}},
  sokoban:{levels:soko.LEVELS,logic:soko,how:'kürzeste Schubfolge vollständig durchsucht und nachgespielt',measure:'kleinste Schubzahl',check:sokoban},
  'mahjong-solitaire':{levels:mj.LEVELS,logic:mj,how:'Lösungsfolge je Ausgangsanordnung nachgespielt (20 Verteilungen je Aufbau; jede neue Partie entsteht aus einer lösbaren Folge)',measure:'Steine',check(l){
    let s;for(let seed=1;seed<=20;seed++){s=mj.create({...opt(l),seed});for(const pair of mj.solution({...opt(l),seed}))for(const i of pair)mj.press(s,i);if(!won(s))break;}
    return {end:s,medal:mj.medal(s),hard:l.tiles.length};}},
  minesweeper:{levels:ms.LEVELS,logic:ms,how:'ab dem Startfeld ohne Raten gelöst, jedes freie Feld im Spiel geöffnet',measure:'Minen',check(l){
    const mines=ms.layout(l.seed,l,l.first);if(!clear({...l,mines}).solved)return {};const s=ms.create(opt(l)),bomb=new Set(mines);
    for(let i=0;i<l.w*l.h&&s.status==='playing';i++)if(!l.hole[i]&&!bomb.has(i))ms.reveal(s,i);return {end:s,medal:ms.medal(s),hard:l.mines};}},
  solitaire:{levels:sol.LEVELS,logic:sol,how:'Löser gewinnt die feste Verteilung, Zugfolge mit den echten Regeln nachgespielt',measure:'Züge der Lösung',check(l){
    // Reicht der Weg der schnellen Suche nicht für Gold, hilft die gründliche, mit der die Grenzen festgelegt wurden
    const play=(way)=>{const s=sol.create({level:l.id});for(const m of way||[])m.draw?sol.draw(s):sol.move(s,m.from,m.to);return s;};let s=play(run(sol.search(sol.create({level:l.id}))));if(sol.medal(s)<3)s=play(shortest(l.seed,KINDS[l.chapter]));return {end:s,medal:sol.medal(s),hard:s.moves};}},
  wellenwacht:{levels:td.MISSIONS,logic:td,how:'fester Wellenplan; Testspieler gewinnt auf Leicht, Normal und Schwer nur mit dem Missionsgeld',measure:'Wellen',check(l){
    const all=['easy','normal','hard'].map((difficulty)=>defend({mission:l.id,difficulty},planner).s);return all.every(won)?{end:all[1],medal:Math.max(...all.map(td.rating)),hard:l.waves}:{};},start:(l)=>td.create({mission:l.id})},
  'match-3':{levels:m3.LEVELS,luck:60,floor:75,logic:m3,measure:'Verlustquote',check:null},
  2048:{levels:zz.LEVELS,luck:40,floor:60,logic:zz,measure:'Züge',check:null},
  memory:{levels:mm.LEVELS,luck:100,floor:85,logic:mm,measure:'Züge',check:null},
  snake:{levels:sn.LEVELS,luck:20,floor:60,logic:sn,measure:'Verlustquote',check:null},
  'block-puzzle':{levels:bp.LEVELS,luck:100,floor:80,logic:bp,measure:'gesetzte Formen',check:null}
};
function puzzle(l){const givens=[...l.givens].map(Number);return {givens,solution:sdk.solve(givens).solution||grade(givens).solution,difficulty:l.difficulty};}
GAMES['match-3'].check=sample(60,(l,seed)=>swap(l,seed,true),m3.medal,(s)=>s.movesLeft);
GAMES[2048].check=sample(40,(l,seed)=>slide(l,seed,true),zz.medal,(s)=>s.moves);
GAMES.memory.check=sample(100,(l,seed)=>flip(l,seed,.03,.55),mm.medal,(s)=>s.moves);
GAMES.snake.check=sample(20,(l,seed)=>crawl(l.id,seed),sn.medal,(s)=>s.steps);
GAMES['block-puzzle'].check=sample(100,(l,seed)=>place(l.id,seed,true),bp.medal,(s)=>s.placed);

export function inspect(id,from=0,to=Infinity){
  const g=GAMES[id],errors=[],ids=g.levels.map((l)=>l.id),rows=[];
  if(new Set(ids).size!==ids.length)errors.push('doppelte ID');
  if([...ids].sort().join()!==CATALOG[id].map((l)=>l.id).sort().join())errors.push('Fortschrittsübersicht nennt andere Level');
  const store=new Map(),storage={getItem:(k)=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
  for(const l of g.levels.slice(from,to)){
    const fresh=g.start?g.start(l):g.logic.create(opt(l)),r=g.check(l),bad=(text)=>errors.push(`${l.id}: ${text}`),copy=(s)=>g.logic.restore(JSON.parse(JSON.stringify(s)));
    if(!copy(fresh))bad('Anfangsstand lädt nicht');
    if(!won(r.end)){bad('nicht gelöst');rows.push({});continue;}
    if(g.floor&&r.rate<g.floor)bad(`nur ${r.rate} % geschafft`);
    if(r.best===false)bad('kleinste Schubzahl stimmt nicht');
    if(r.medal!==3)bad(`beste gesehene Medaille ${r.medal}`);
    if(!copy(r.end))bad('Endstand lädt nicht');
    recordResult(storage,id,l.id,{medal:r.medal});if(readProgress(storage,id).levels[l.id]?.medal!==r.medal)bad('Fortschritt wird nicht behalten');
    rows.push({ok:1,rate:r.rate??100,hard:r.hard});
  }
  return {rows,errors};
}
// Ohne --nur prüfen mehrere Prozesse kleine Pakete nebeneinander, höchstens so viele wie drei Viertel der Kerne
const here=fileURLToPath(import.meta.url),only=process.argv.find((a)=>a.startsWith('--nur='))?.slice(6);
if(process.argv[1]!==here){/* nur eingebunden */}
else if(only){const [id,from,to]=only.split(':');console.log(JSON.stringify(inspect(id,Number(from)||0,Number(to)||Infinity)));}
else{
  const PACK={'block-puzzle':5,snake:7,2048:6,solitaire:10,wellenwacht:3,sokoban:25,'match-3':50},jobs=Object.entries(GAMES).flatMap(([id,g])=>{const n=PACK[id]||g.levels.length;return Array.from({length:Math.ceil(g.levels.length/n)},(_,i)=>({id,from:i*n,to:(i+1)*n}));}),queue=[...jobs].sort((a,b)=>(PACK[a.id]||999)-(PACK[b.id]||999));
  const work=async()=>{for(let j;(j=queue.shift());)j.result=await new Promise((done,fail)=>execFile(process.execPath,[here,`--nur=${j.id}:${j.from}:${j.to}`],{maxBuffer:1e7},(error,out)=>error?fail(error):done(JSON.parse(out))));};
  await Promise.all(Array.from({length:Math.max(1,Math.floor(availableParallelism()*.75))},work));
  let bad=0,total=0;const lines=[],mean=(l)=>Math.round(l.reduce((a,b)=>a+b,0)/l.length);
  for(const id of Object.keys(CATALOG)){
    const g=GAMES[id],own=jobs.filter((j)=>j.id===id),rows=own.flatMap((j)=>j.result.rows),errors=[...new Set(own.flatMap((j)=>j.result.errors))],value=(r)=>g.measure==='Verlustquote'?100-r.rate:r.hard,n=rows.length,part=(k)=>mean(rows.slice(Math.floor(n*k/3),Math.floor(n*(k+1)/3)).filter((r)=>r.ok).map(value));
    const low=Math.min(...rows.map((r)=>r.rate??0)),proof=g.luck?`statistisch: ${g.luck} Partien je Level, schlechtestes Level ${low} %`:`nachgewiesen: ${g.how}`,steps=[0,1,2].map(part).join(' → ');
    bad+=errors.length;total+=n;console.log(`${id.padEnd(18)} ${rows.filter((r)=>r.ok).length}/${n}  ${g.luck?proof:'nachgewiesen'}  ${g.measure} ${steps}`);for(const e of errors)console.log('   ✗ '+e);
    lines.push(`| ${id} | ${n} | ${new Set(g.levels.map((l)=>l.id)).size} | ${rows.filter((r)=>r.ok).length} | ${proof} | ${g.measure}: ${steps} |`);
  }
  console.log(bad?`${bad} Auffälligkeiten.`:`Alle ${total} Level geprüft, keine Auffälligkeit.`);process.exitCode=bad?1:0;
  if(process.argv.includes('--schreiben')&&!bad){
    const START='<!-- ergebnis:anfang -->',END='<!-- ergebnis:ende -->',file=fileURLToPath(new URL('../docs/solo-games/LEVEL-NACHWEIS.md',import.meta.url)),text=readFileSync(file,'utf8').replaceAll('\r\n','\n');
    writeFileSync(file,`${text.slice(0,text.indexOf(START)+START.length)}\n| Spiel | Level | eindeutige IDs | gelöst | Art des Nachweises | Schwierigkeit je Drittel |\n| --- | --: | --: | --: | --- | --- |\n${lines.join('\n')}\n| **zusammen** | **${total}** | **${total}** | **${total}** | | |\n${text.slice(text.indexOf(END))}`);
  }
}
