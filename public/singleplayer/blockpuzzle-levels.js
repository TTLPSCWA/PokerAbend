// 50 Block-Puzzle-Aufgaben. Zeile: Größe Formen Ziel Formengrenze(0 = keine) Gold Silber Name Startfeld.
// Ziel: lines<n> Linien räumen, score<n> Punkte, gems alle Kristalle, stones alle Steine, multi<k>x<n> n-mal mindestens k Linien zugleich, chain<k> k Züge hintereinander räumen.
// Startfeld: „.“ = leer, sonst das obere linke Viertel, an beiden Mittelachsen gespiegelt. x Block, g Kristall, s Stein (zerfällt beim zweiten Räumen).
// Gold und Silber: so viele Formen dürfen es höchstens sein, aus scripts/blockpuzzle-balance.mjs. Eine geänderte Zeile bekommt eine neue ID.
const ROWS={
 wood:[
  '10 small lines3 0 15 21 Erste Bretter|First boards .',
  '10 small lines6 0 26 33 Werkbank|Workbench .',
  '8 small score150 0 22 25 Kleine Kiste|Small box .',
  '10 small lines8 0 29 37 Eckregal|Corner shelf xx.../x..../...../...../.....',
  '9 small lines10 0 35 39 Setzkasten|Type case ...../...../..x../...../.....',
  '10 normal lines8 0 30 35 Holzscheite|Firewood ...../...../..x../...x./....x',
  '8 small score400 58 49 52 Schublade|Drawer x.../..../..../....',
  '10 normal score450 0 62 65 Dielenboden|Floorboards .',
  '10 normal lines14 60 46 53 Bilderrahmen|Picture frame x.x.x/...../x..../...../x....',
  '9 normal score500 0 63 66 Meisterstück|Masterpiece ...../.x.../...../...../....x',
 ],
 tile:[
  '10 small gems 0 19 26 Vier Kacheln|Four tiles ...../...../..g../...../.....',
  '10 small gems 0 25 32 Eckfliesen|Corner tiles g..../...../...../...../....g',
  '8 small gems 0 9 16 Küchenspiegel|Splashback ..../.xg./..../....',
  '10 small gems 0 28 37 Diagonale|Diagonal g..../.x.../..g../...../.....',
  '9 small gems 0 22 26 Badezimmer|Bathroom ...../.g.../...x./...../....g',
  '10 normal gems 0 28 36 Fensterbank|Window sill ..g../...../x..../...../g....',
  '10 normal gems 0 30 35 Mosaik|Mosaic ...../.g.x./...../.x.g./.....',
  '8 small gems 36 19 26 Brunnenrand|Fountain rim .g../g.../..x./....',
  '10 normal gems 0 37 40 Sternfliese|Star tile ....g/...x./..g../.x.../g....',
  '9 normal gems 0 27 37 Prunksaal|Grand hall g...g/...../..g../...../g....',
 ],
 glass:[
  '10 small multi2x1 0 14 21 Zwei auf einmal|Two at once .',
  '10 small multi2x2 0 25 30 Doppelfenster|Double window .',
  '10 small chain2 0 26 29 Schlag auf Schlag|One after another .',
  '10 small multi2x2 0 18 25 Glasrahmen|Glass frame xxx../x..../x..../...../.....',
  '8 small multi2x2 30 18 23 Enge Vitrine|Tight display case .',
  '10 normal multi2x3 0 32 39 Spiegelsaal|Hall of mirrors .',
  '10 small multi3x1 0 19 22 Drei Scheiben|Three panes ...../...../...../..xxx/..xx.',
  '10 small chain3 0 29 32 Lichtkette|Chain of lights .',
  '9 small multi2x3 0 28 35 Wintergarten|Winter garden .',
  '10 normal multi3x1 0 17 20 Kathedrale|Cathedral xxx../xx.../x..../...../.....',
 ],
 stone:[
  '10 small stones 0 30 37 Vier Brocken|Four boulders ...../...../..s../...../.....',
  '10 small stones 0 37 43 Bruchkante|Quarry edge s..../...../...../...../s....',
  '8 small stones 0 19 26 Schmale Rinne|Narrow channel ..../.s../..../....',
  '10 small stones 0 45 57 Findlinge|Erratic blocks ...../..s../...../...../s....',
  '9 small stones 0 39 44 Steinkreis|Stone circle ....s/...../...../...../s....',
  '10 normal lines12 0 43 48 Stützen|Pillars ...../.s.../...../...s./.....',
  '10 small stones 52 14 34 Mauerrest|Ruined wall sss../...../...../...../.....',
  '9 small stones 0 24 32 Schacht|Shaft ...../.s.../...x./...../.....',
  '10 normal score400 0 52 56 Geröllfeld|Scree ..s../...../s..../...../...x.',
  '10 normal stones 0 40 47 Felsentor|Rock gate ....s/..s../...../...../.....',
 ],
 metal:[
  '8 all lines5 0 15 18 Amboss|Anvil .',
  '8 all score300 0 31 34 Funkenflug|Sparks .',
  '9 all lines10 39 29 34 Stahlträger|Steel girder .',
  '10 all score500 0 56 59 Walzwerk|Rolling mill .',
  '9 all gems 0 21 26 Goldschmied|Goldsmith ...../.g.../...../...../....g',
  '10 all multi2x3 44 27 34 Doppelschlag|Double strike .',
  '10 all lines12 0 39 42 Erzader|Ore vein ...../..s../...../...../.....',
  '10 all lines18 0 54 59 Schichtbetrieb|Shift work x..../...../...../...../....x',
  '9 all score500 0 53 56 Hochofen|Blast furnace .',
  '10 all gems 0 25 28 Königskrone|Royal crown g...g/x...x/...../g..../.....',
 ],
};
const VALUE={'.':0,x:1,s:8,g:9};
function board(n,text){if(text==='.')return Array(n*n).fill(0);const q=text.split('/'),at=(i)=>Math.min(i,n-1-i);return Array.from({length:n*n},(_,i)=>{const r=Math.floor(i/n),c=i%n,v=VALUE[q[at(r)][at(c)]];return v===1?1+(at(r)+at(c))%6:v;});}
function goal(text){const [,kind,a,b]=text.match(/^([a-z]+)(\d*)x?(\d*)$/);return kind==='multi'?{kind,k:Number(a),need:Number(b)}:{kind,need:Number(a)||0};}
export const CHAPTERS=Object.keys(ROWS);
export const LEVELS=Object.entries(ROWS).flatMap(([chapter,rows])=>rows.map((row,i)=>{
  const p=row.split(' '),n=Number(p[0]),start=board(n,p.at(-1)),g=goal(p[2]);if(g.kind==='gems'||g.kind==='stones')g.need=start.filter((v)=>v===(g.kind==='gems'?9:8)).length;
  return {id:`bp-${chapter}-${String(i+1).padStart(2,'0')}`,chapter,number:i+1,size:n,pool:p[1],goal:g,limit:Number(p[3]),gold:Number(p[4]),silver:Number(p[5]),name:p.slice(6,-1).join(' ').split('|'),start,difficulty:{wood:'easy',tile:'easy',glass:'normal',stone:'normal',metal:'hard'}[chapter]};
}));
