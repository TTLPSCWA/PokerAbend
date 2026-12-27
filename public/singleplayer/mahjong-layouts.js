// Aufbauten für Mahjong-Solitär. Ein Stein belegt 2×2 Einheiten.
// Jeder Block: Ebene x y Spalten Zeilen. Ungerade Werte setzen Steine auf die Fuge darunter.
// Reihenfolge und IDs bleiben. Ein geänderter Aufbau bekommt eine neue ID.
const block=(text)=>{const [z,x0,y0,cols,rows]=text.split(' ').map(Number);return Array.from({length:cols*rows},(_,i)=>[z,x0+2*(i%cols),y0+2*Math.floor(i/cols)]);};
const L=(id,de,en,blocks)=>({id,name:[de,en],tiles:blocks.split(';').flatMap(block)});
export const TABLES={wood:'easy',stone:'normal',lacquer:'hard'};
const GROUPS={
  wood:[
    L('pyramide','Pyramide','Pyramid','0 0 0 6 4;1 2 2 4 2;2 4 2 2 2'),
    L('mj-raute','Raute','Diamond','0 4 0 2 1;0 2 2 4 1;0 0 4 6 1;0 2 6 4 1;0 4 8 2 1;1 4 2 2 1;1 2 4 4 1;1 4 6 2 1;2 4 4 2 1'),
    L('mj-boot','Boot','Boat','0 6 0 2 2;0 0 4 8 1;0 2 6 6 1;1 6 1 2 1;1 2 5 6 1;2 6 5 2 1'),
    L('mj-bluete','Blüte','Blossom','0 2 0 4 1;0 0 2 6 3;0 2 8 4 1;1 3 3 3 2;2 4 4 2 1'),
    L('mj-fisch','Fisch','Fish','0 0 0 1 2;0 0 6 1 2;0 2 2 6 3;0 14 4 1 1;1 4 3 4 2;2 9 4 1 1'),
    L('mj-tor','Tor','Gate','0 0 0 7 2;0 0 4 2 3;0 10 4 2 3;1 1 1 6 1;1 1 5 1 2;1 11 5 1 2'),
    L('mj-kiste','Kiste','Chest','0 0 0 5 4;1 1 1 4 3;2 2 2 3 2'),
    L('mj-weg','Wegkreuz','Crossroads','0 4 0 3 2;0 0 4 7 3;0 4 10 3 2;1 4 4 3 3'),
    L('mj-zwillinge','Zwillinge','Twins','0 0 0 3 4;0 10 0 3 4;0 6 2 2 2;1 1 1 2 3;1 11 1 2 3;2 2 2 1 2;2 12 2 1 2'),
    L('mj-treppe','Treppe','Stairs','0 0 0 7 4;1 4 0 5 4;2 8 0 3 4;3 12 0 1 4'),
  ],
  stone:[
    L('bruecke','Brücke','Bridge','0 0 0 8 5;1 2 2 6 3;2 4 4 4 1'),
    L('mj-insel','Inseln','Islands','0 0 0 3 3;0 8 0 3 3;0 0 8 3 3;0 8 8 3 3;0 6 2 1 5;1 1 1 2 2;1 9 1 2 2;1 1 9 2 2;1 9 9 2 2;1 6 5 1 2;2 2 2 1 1;2 10 2 1 1;2 2 10 1 1;2 10 10 1 1;2 6 6 1 1'),
    L('mj-garten','Steingarten','Rock garden','0 0 0 8 6;1 1 1 2 2;1 11 1 2 2;1 1 7 2 2;1 11 7 2 2;1 6 4 2 2;2 6 4 2 2'),
    L('mj-mauer','Ringmauer','Ring wall','0 0 0 8 1;0 0 12 8 1;0 0 2 1 5;0 14 2 1 5;1 0 0 8 1;1 0 12 8 1;1 0 2 1 5;1 14 2 1 5;0 4 4 4 3;1 5 5 3 2'),
    L('mj-pfeil','Pfeil','Arrow','0 0 4 5 2;0 10 0 1 6;0 12 2 1 4;0 14 4 1 2;1 0 4 5 2;1 10 2 1 4;1 12 4 1 2;2 2 4 4 2;2 10 4 1 2;3 4 5 2 1'),
    L('mj-stufen','Stufentempel','Stepped temple','0 0 0 7 6;1 2 2 5 4;2 4 4 3 2'),
    L('mj-schmetterling','Schmetterling','Butterfly','0 0 0 3 2;0 10 0 3 2;0 2 4 6 2;0 0 8 3 2;0 10 8 3 2;0 7 0 1 2;0 7 8 1 2;1 1 1 2 1;1 11 1 2 1;1 3 4 5 2;1 1 9 2 1;1 11 9 2 1;2 5 5 3 1;3 7 5 1 1'),
    L('mj-anker','Anker','Anchor','0 6 0 2 2;0 2 4 6 1;0 6 6 2 2;0 0 8 2 2;0 12 8 2 2;0 2 12 6 1;0 6 10 2 1;1 6 0 2 2;1 3 4 5 1;1 6 6 2 3;1 0 9 2 1;1 12 9 2 1;1 3 12 5 1;2 6 4 2 1;2 6 8 2 1;2 6 12 2 1'),
    L('mj-sanduhr','Sanduhr','Hourglass','0 0 0 8 1;0 2 2 6 1;0 4 4 4 1;0 6 6 2 1;0 4 8 4 1;0 2 10 6 1;0 0 12 8 1;1 1 0 7 1;1 3 2 5 1;1 5 4 3 1;1 5 8 3 1;1 3 10 5 1;1 1 12 7 1;2 4 1 4 1;2 4 11 4 1'),
    L('mj-krone','Krone','Crown','0 0 8 8 2;0 0 4 2 2;0 6 4 2 2;0 12 4 2 2;0 1 2 1 1;0 7 2 1 1;0 13 2 1 1;1 0 8 8 2;1 0 5 2 1;1 6 5 2 1;1 12 5 2 1;2 1 8 7 1;2 7 10 1 1;2 1 5 1 1;2 13 5 1 1;2 7 5 1 1'),
  ],
  lacquer:[
    L('turm','Turm','Tower','0 0 0 10 6;1 4 2 6 4;2 6 4 4 2;3 8 4 2 2'),
    L('mj-pagode','Pagode','Pagoda','0 0 8 10 3;0 2 6 8 1;0 4 2 6 2;0 6 0 4 1;1 2 8 8 2;1 4 4 6 2;1 6 2 4 1;2 4 8 6 1;2 6 4 4 2;3 6 8 4 1;3 8 5 2 1'),
    L('mj-drache','Drache','Dragon','0 0 0 4 3;0 8 2 3 3;0 14 4 3 3;0 6 10 7 2;0 0 8 3 4;1 1 1 3 2;1 9 3 2 2;1 15 5 2 2;1 6 10 6 2;1 0 9 3 2;2 2 2 2 1;2 9 4 2 1;2 15 6 2 1;2 7 10 5 1;2 1 10 2 1;3 8 10 3 1'),
    L('mj-festung','Festung','Fortress','0 0 0 9 7;1 0 0 2 2;1 14 0 2 2;1 0 10 2 2;1 14 10 2 2;1 5 5 4 2;2 0 0 2 2;2 14 0 2 2;2 0 10 2 2;2 14 10 2 2;2 6 5 3 2;3 1 1 1 1;3 15 1 1 1;3 1 11 1 1;3 15 11 1 1;3 7 5 2 2;4 8 6 1 1'),
    L('mj-welle','Welle','Wave','0 0 0 5 4;0 10 2 5 4;0 0 8 5 2;0 10 10 5 2;1 1 1 4 3;1 11 3 4 3;1 1 8 4 2;1 11 10 4 2;2 2 2 3 2;2 12 4 3 2;2 2 9 3 1;2 12 11 3 1;3 3 3 2 1;3 13 5 2 1'),
    L('mj-spinne','Spinne','Spider','0 0 0 3 1;0 14 0 3 1;0 4 2 6 1;0 2 4 8 4;0 4 12 6 1;0 0 14 3 1;0 14 14 3 1;1 4 4 6 4;1 1 0 2 1;1 15 0 2 1;1 1 14 2 1;1 15 14 2 1;1 6 2 4 1;1 6 12 4 1;2 5 5 5 3;3 6 6 4 2;4 7 7 3 1'),
    L('mj-lotus','Lotus','Lotus','0 8 0 2 1;0 4 2 6 1;0 2 4 8 1;0 0 6 10 2;0 2 10 8 1;0 4 12 6 1;0 8 14 2 1;1 8 2 2 1;1 4 4 6 1;1 2 6 8 2;1 4 10 6 1;1 8 12 2 1;2 6 4 4 1;2 4 6 6 2;2 6 10 4 1;3 6 6 4 2;4 8 6 2 2'),
    L('mj-labyrinth','Irrgarten','Maze','0 0 0 10 1;0 0 14 10 1;0 0 2 1 6;0 18 2 1 6;0 4 4 6 1;0 4 10 6 1;0 4 6 1 2;0 14 6 1 2;0 8 6 2 2;1 0 0 10 1;1 0 14 10 1;1 0 2 1 6;1 18 2 1 6;1 4 4 6 1;1 4 10 6 1;1 8 6 2 2;2 1 0 9 1;2 1 14 9 1;2 5 4 5 1;2 5 10 5 1;2 8 7 2 1'),
    L('mj-zitadelle','Zitadelle','Citadel','0 0 0 10 7;1 2 2 8 5;2 4 4 6 3;3 6 5 4 2;4 8 6 2 1'),
    L('mj-himmel','Himmelstreppe','Sky stairs','0 0 0 10 6;1 2 0 9 4;2 6 0 7 2;3 10 0 5 2;4 14 0 3 2'),
  ],
};
export const LEVELS=Object.entries(GROUPS).flatMap(([table,list])=>list.map((l,i)=>({...l,table,difficulty:TABLES[table],number:i+1,height:Math.max(...l.tiles.map((t)=>t[0]))+1})));
