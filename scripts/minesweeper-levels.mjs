// Sucht für jede Vorgabe ein Minenfeld, das ab dem Startfeld ohne Raten lösbar ist und das gewünschte Verfahren wirklich braucht.
// Aufruf: node scripts/minesweeper-levels.mjs          prüft die veröffentlichten Level
//         node scripts/minesweeper-levels.mjs --neu    erzeugt den Inhalt von ROWS neu (nur vor einer Veröffentlichung, danach neue IDs vergeben)
import {holes} from '../public/singleplayer/minesweeper-levels.js';
import {LEVELS,layout} from '../public/singleplayer/minesweeper-logic.js';
import {solve,clicks,TECHS} from '../public/singleplayer/minesweeper-solver.js';
// Breite, Höhe, Minen, Form, leichtestes und schwerstes Verfahren, Name
const PLAN={
  meadow:[[6,6,4,'full',0,0,'Erster Spatenstich|First dig'],[7,6,5,'full',0,0,'Maulwurfshügel|Molehill'],[7,7,6,'full',0,0,'Kleeblatt|Clover'],[8,7,8,'full',0,0,'Trampelpfad|Beaten track'],[8,8,9,'full',0,1,'Obstwiese|Orchard'],[9,8,10,'full',0,1,'Hasenbau|Rabbit burrow'],[9,9,11,'full',1,1,'Weidezaun|Pasture fence'],[9,9,12,'corners',1,1,'Runde Lichtung|Round clearing'],[10,9,13,'full',1,1,'Bienenstock|Beehive'],[10,10,15,'full',1,1,'Sommerheu|Summer hay']],
  beach:[[8,8,10,'full',1,1,'Sandburg|Sandcastle'],[9,9,12,'full',1,1,'Muschelbank|Shell bank'],[10,8,13,'full',1,1,'Strandkorb|Beach chair'],[12,8,15,'full',1,1,'Spülsaum|Tideline'],[10,10,16,'corners',1,1,'Lagune|Lagoon'],[11,10,17,'full',1,1,'Dünengras|Dune grass'],[12,10,19,'full',1,1,'Priel|Tidal creek'],[11,11,20,'diamond',1,1,'Seestern|Starfish'],[13,10,21,'full',1,1,'Bootssteg|Jetty'],[12,12,24,'full',1,1,'Leuchtturm|Lighthouse']],
  canyon:[[9,9,10,'ring',1,2,'Felsenring|Rock ring'],[10,9,12,'hourglass',1,2,'Sanduhr|Hourglass'],[11,9,14,'split',1,2,'Schlucht|Gorge'],[11,11,16,'cross',1,2,'Vier Arme|Four arms'],[11,11,18,'windows',1,2,'Felsfenster|Rock windows'],[12,10,19,'heart',1,2,'Herzstein|Heart stone'],[13,10,20,'split',1,2,'Zwei Ufer|Two banks'],[13,11,22,'ring',1,2,'Kraterrand|Crater rim'],[13,13,24,'diamond',1,2,'Tafelberg|Table mountain'],[14,12,27,'windows',1,2,'Steinbrücken|Stone bridges']],
  moor:[[10,10,17,'full',1,1,'Irrlicht|Will-o’-the-wisp'],[11,10,19,'full',1,2,'Torfstich|Peat cut'],[12,10,21,'corners',1,2,'Knüppeldamm|Log road'],[12,12,25,'full',1,2,'Nebelbank|Fog bank'],[13,12,27,'full',1,2,'Wollgras|Cottongrass'],[13,13,29,'hourglass',1,2,'Wasserauge|Moor pool'],[14,12,29,'full',1,2,'Schilfgürtel|Reed belt'],[14,14,34,'corners',1,2,'Moorinsel|Moor island'],[16,12,33,'full',1,2,'Bohlenweg|Boardwalk'],[15,14,37,'full',1,2,'Alter Damm|Old dam']],
  ice:[[9,9,15,'full',2,3,'Eisblume|Ice flower'],[10,10,19,'full',2,3,'Schneewehe|Snowdrift'],[12,10,23,'full',2,3,'Zapfen|Icicles'],[12,12,27,'corners',2,3,'Zugefrorener See|Frozen lake'],[13,12,30,'full',2,3,'Gletscherspalte|Crevasse'],[14,12,32,'full',2,3,'Harsch|Crusted snow'],[14,14,36,'windows',2,3,'Eishöhle|Ice cave'],[16,12,37,'full',2,3,'Packeis|Pack ice'],[16,14,43,'full',2,3,'Polarlicht|Polar lights'],[16,16,48,'corners',2,3,'Gipfelgrat|Summit ridge']],
  lava:[[12,12,28,'ring',2,3,'Schlot|Vent'],[14,12,33,'full',2,3,'Aschefeld|Ash field'],[16,12,38,'hourglass',2,3,'Lavarinne|Lava channel'],[16,14,44,'full',2,3,'Obsidian|Obsidian'],[18,12,42,'split',2,3,'Bruchkante|Fault line'],[16,16,50,'full',2,3,'Glutkammer|Ember chamber'],[18,14,49,'heart',2,3,'Heißes Herz|Hot heart'],[20,14,54,'windows',2,3,'Fumarolen|Fumaroles'],[22,14,60,'full',2,3,'Feuerfeld|Field of fire'],[24,16,76,'full',2,3,'Vulkankern|Volcano core']],
};
// So oft muss ein Verfahren je Kapitel mindestens nötig sein: Zahlenvergleich, Fallunterscheidung
const NEEDS={meadow:[0,0],beach:[1,0],canyon:[3,0],moor:[5,0],ice:[4,1],lava:[6,1]};
const gold=(f)=>5*Math.ceil((12+clicks(f)*2.4)/5);
function find([w,h,mines,shape,low,high,name],salt,[pairs,cases]){
  const hole=holes(shape,w,h),mid=Math.floor(h/2)*w+Math.floor(w/2),first=hole[mid]?[...hole.keys()].filter((i)=>!hole[i]&&i%w>0&&i%w<w-1&&i>=w&&i<w*h-w).sort((a,b)=>Math.abs(a-mid)-Math.abs(b-mid))[0]:mid,f={w,h,mines,hole};
  for(let n=1;n<200000;n++){const seed=salt*100003+n,bombs=layout(seed,f,first),r=solve({w,h,hole,mines:bombs,first});if(r.solved&&r.hardest>=low&&r.hardest<=high&&(r.used.pair||0)>=pairs&&(r.used.cases||0)>=cases)return {row:`${w} ${h} ${mines} ${shape} ${first} ${seed} ${gold({...f,mines:bombs})} ${name}`,tries:n,used:r.used};}
  throw Error('Kein Feld gefunden: '+name);
}
if(process.argv.includes('--neu')){
  let salt=0;for(const [chapter,list]of Object.entries(PLAN)){console.log(` ${chapter}:[`);for(const p of list){const r=find(p,++salt,NEEDS[chapter]);console.log(`  '${r.row}',`);console.error(chapter,p.at(-1),'Versuche',r.tries,JSON.stringify(r.used));}console.log(' ],');}
}else{
  let bad=0;for(const l of LEVELS){const mines=layout(l.seed,l,l.first),r=solve({...l,mines});if(!r.solved){bad++;console.log(l.id,'braucht Raten');}else console.log(l.id.padEnd(14),`${l.w}×${l.h}, ${l.mines} Minen (${Math.round(100*l.mines/l.hole.filter((v)=>!v).length)} %)`.padEnd(28),`schwerstes Verfahren ${TECHS[r.hardest]}`,JSON.stringify(r.used));}
  console.log(bad?`${bad} Level sind nicht ohne Raten lösbar.`:`Alle ${LEVELS.length} Level sind ohne Raten lösbar.`);if(bad)process.exitCode=1;
}
