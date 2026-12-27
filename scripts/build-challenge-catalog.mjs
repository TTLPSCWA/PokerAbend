// Schreibt public/singleplayer/challenge-catalog.js: Kapitel und Level-IDs aller Spiele mit Kampagne. So braucht die Übersicht keine Spieldatei zu laden.
// Nach jeder Änderung an Leveln neu erzeugen: node scripts/build-challenge-catalog.mjs (test/solo-challenges.test.js prüft, ob die Datei passt)
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {CHAPTERS} from '../public/singleplayer/wellenwacht-maps.js';
import {MISSIONS} from '../public/singleplayer/wellenwacht-logic.js';
const VIEWS={sudoku:'sudoku',nonogramm:'nonogramm',sokoban:'sokoban','match-3':'match3','mahjong-solitaire':'mahjong','2048':'2048',minesweeper:'minesweeper',memory:'memory',snake:'snake','block-puzzle':'blockpuzzle',solitaire:'solitaire'};
const TARGET=fileURLToPath(new URL('../public/singleplayer/challenge-catalog.js',import.meta.url));
export async function build(){
  const games={wellenwacht:CHAPTERS.map((c)=>({name:c.name,levels:c.maps.map((map)=>{const n=MISSIONS.findIndex((m)=>m.map===map);return {id:MISSIONS[n].id,number:n+1};})}))};
  const before=globalThis.I18n;globalThis.I18n={count:(n,de)=>`${n} ${de}`}; // Die Ansichten bauen beim Anlegen Texte, gebraucht werden hier nur die Kapitelnamen
  try{for(const [id,file]of Object.entries(VIEWS))games[id]=(await import(`../public/singleplayer/${file}-view.js`)).createView({tx:(...pair)=>pair,esc:String,calm:()=>true}).chapters;}
  finally{globalThis.I18n=before;}
  const line=(id,c)=>{const first=c.levels[0].number;if(c.levels.some((l,i)=>l.number!==first+i))throw Error(`${id}: Nummern in „${c.name[0]}“ haben Lücken`);return `[${JSON.stringify(c.name[0])},${JSON.stringify(c.name[1])},${first},${JSON.stringify(c.levels.map((l)=>l.id).join(' '))}]`;};
  return `// Erzeugt mit node scripts/build-challenge-catalog.mjs, nicht von Hand ändern. Kapitel: Name deutsch, Name englisch, erste Levelnummer, Level-IDs\nexport const GAMES={\n${Object.entries(games).map(([id,chapters])=>` ${JSON.stringify(id)}:[\n${chapters.map((c)=>`  ${line(id,c)},`).join('\n')}\n ],`).join('\n')}\n};\n`;
}
if(process.argv[1]===fileURLToPath(import.meta.url))writeFileSync(TARGET,await build());
