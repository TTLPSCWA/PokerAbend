// 30 Aufgaben für 2048. Eine Zeile je Aufgabe: Ziel, höchstens erlaubte Züge (0 = beliebig), Züge für Gold und Silber, Name, Startbrett.
// Ziel: t<Zahl> eine Kachel erreichen, t<Zahl>x<n> mehrere davon gleichzeitig, s<Punkte> Punkte sammeln.
// Brett: . frei, # Stein (bewegt sich nicht), 1–9 und a = Kachel als Zweierpotenz (1 = 2, 5 = 32, a = 1024).
// Züge stammen aus simulierten Partien (scripts/2048-balance.mjs). Eine geänderte Aufgabe bekommt eine neue ID.
const ROWS={
 start:[
  't64 0 37 46 Erste Schritte|First steps ..../..../..../....',
  't128 0 72 86 Doppelt so weit|Twice as far ..../..../..../....',
  't64x2 0 69 78 Zwillinge|Twins ..../..../..../....',
  't256 0 134 156 Halbzeit|Halfway ..../..../..../....',
  's1500 165 130 142 Punkte sammeln|Collect points ..../..../..../....',
  't256 0 138 156 Viel Platz|Plenty of room ...../...../...../...../.....',
  't256 0 80 140 Guter Anfang|Good start 6543/..../..../....',
  't128x2 0 130 148 Zwei Türme|Two towers ..../..../..../....',
  't512 0 86 190 Endspurt|Final sprint 7..7/..../..../6..6',
  't512 0 264 320 Langer Atem|Staying power ..../..../..../....',
 ],
 grids:[
  't64 0 34 40 Kleine Kammer|Small chamber .../.../...',
  't128 0 66 74 Enge Kammer|Tight chamber .../.../...',
  't256 0 144 185 Breiter Flur|Wide hallway ...../...../.....',
  't128 0 68 90 Zwei Zeilen|Two rows ....../......',
  't512 0 263 290 Großer Saal|Great hall ...../...../...../...../.....',
  't256 0 130 145 Hochkant|Upright .../.../.../...',
  's3000 260 236 242 Punkte im Saal|Points in the hall ...../...../...../...../.....',
  't256x2 0 262 285 Doppelt im Saal|Double in the hall ...../...../...../...../.....',
  't1024 0 514 560 Tanzfläche|Dance floor ....../....../....../....../....../......',
  't1024 0 514 580 Voller Saal|Full hall ...../...../...../...../.....',
 ],
 stones:[
  't128 0 73 92 Ein Stein im Weg|A stone in the way ..../.#../..../....',
  't256 0 134 190 Eckstein|Cornerstone #.../..../..../....',
  't256 240 125 170 Durcheinander|Jumble 1212/2121/..../....',
  't256 0 165 225 Zwei Pfeiler|Two pillars ...../.#.#./...../...../.....',
  't512 0 266 330 Kreuzgang|Cloister ...../...../..#../...../.....',
  't256 0 78 130 Fast voll|Almost full 5432/1..1/2..2/3451',
  't128 150 78 105 Geteilter Raum|Divided room ...../..#../...../..#../.....',
  't512 0 110 210 Verstreut|Scattered 7..5/.3../..3./5..7',
  't512 0 262 290 Vier Ecken|Four corners #...#/...../...../...../#...#',
  't1024 0 166 250 Meisterstück|Masterpiece 8..8/..../..../7..7',
 ],
};
export const CHAPTERS={start:'easy',grids:'normal',stones:'hard'};
const value=(c)=>c==='.'?0:c==='#'?-1:2**parseInt(c,16);
function parse(chapter,row,i){
  const m=row.match(/^(\S+) (\d+) (\d+) (\d+) (.+)\|(.+) (\S+)$/),rows=m[7].split('/'),g=m[1].match(/^([ts])(\d+)(?:x(\d+))?$/);
  return {id:`zz-${chapter}-${String(i+1).padStart(2,'0')}`,chapter,difficulty:CHAPTERS[chapter],number:i+1,name:[m[5],m[6]],w:rows[0].length,h:rows.length,start:[...rows.join('')].map(value),goal:g[1]==='t'?{tile:Number(g[2]),count:Number(g[3]||1)}:{score:Number(g[2])},limit:Number(m[2]),gold:Number(m[3]),silver:Number(m[4])};
}
export const LEVELS=Object.entries(ROWS).flatMap(([c,rows])=>rows.map((r,i)=>parse(c,r,i)));
