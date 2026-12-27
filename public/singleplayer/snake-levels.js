// 50 Snake-Missionen in fünf Welten und die Karten des Endlosspiels.
// Zeile: Größe (o = Ränder offen) | Takt in ms | Ziel (eat/gems/score/live, /Zeitgrenze in Sekunden) | Gold,Silber | Wände | Portale | Drohnen | Name
// Wand: x,y,Breite,Höhe, dazu + (an beiden Achsen gespiegelt), h (waagerecht gespiegelt) oder v (senkrecht). Portal: a>b. Drohne: a>b/Schritte je Feld, fliegt hin und her.
// Gold und Silber: Sekunden, bei „live“ Punkte. Geprüft mit scripts/snake-balance.mjs. Eine geänderte Zeile bekommt eine neue ID.
const ROWS={
 neon:[
  '12x12|240|eat5|15,23|||| Erste Lichter|First lights',
  '14x12|220|eat8|22,33|||| Abendstraße|Evening street',
  '10x10|220|eat10|22,33|||| Enge Gasse|Narrow alley',
  '16x12|200|score150|33,50|||| Punktejagd|Point hunt',
  '16x14|190|eat12/70|32,50|||| Ladenschluss|Closing time',
  '9x9|210|eat15|30,46|||| Hinterhof|Back yard',
  '18x14|170|score250|48,75|||| Hauptstraße|Main street',
  '16x16|160|eat20|45,70|||| Lichterkette|String of lights',
  '20x12|150|eat16/75|35,53|||| Eilzustellung|Express delivery',
  '18x16|140|eat30|64,98|||| Neonkönig|Neon king',
 ],
 chip:[
  '14x12|230|eat6|19,29|4,3,2,1+||| Lötpunkte|Solder joints',
  '16x12|220|eat8|24,38|3,3,1,2+;12,0,0,0||| Leiterbahn|Conductor',
  '15x13|210|eat10|29,45|3,3,3,1+||| Kondensator|Capacitor',
  '16x14|200|score180|41,63|7,3,2,2v||| Prozessor|Processor',
  '17x13|190|eat12/70|33,51|4,3,1,2+;8,3,1,1v||| Taktgeber|Clock generator',
  '16x16|190|eat14|39,60|3,3,4,1+||| Speicherbank|Memory bank',
  '18x14|180|eat15|41,63|5,2,1,3+;8,6,0,0||| Steckplatz|Slot',
  '19x15|170|score260|56,86|3,3,2,2+;9,3,1,2v||| Datenbus|Data bus',
  '18x16|160|eat20/110|53,82|4,4,1,3+;4,4,4,1+||| Hauptplatine|Mainboard',
  '20x16|150|eat24|64,98|3,3,3,1+;3,3,1,3+;9,3,2,2v||| Kernspeicher|Core memory',
 ],
 tunnel:[
  '12x12o|230|eat6|14,22|||| Offene Enden|Open ends',
  '14x12o|220|eat8|18,27|0,0,1,1+||| Rundkurs|Loop line',
  '15x13|210|eat8|21,33||2,2>12,10|| Erstes Portal|First portal',
  '16x12o|200|eat12|25,38|7,3,2,1v||| U-Bahn|Underground',
  '16x14|190|eat12/60|28,43|4,3,1,3+|2,2>13,11;13,2>2,11|| Umsteigen|Changing trains',
  '18x12o|180|score220|35,54|4,3,4,1+||| Spurwechsel|Track change',
  '17x15|180|eat15|33,51|8,2,1,4v|2,7>14,2;14,12>2,12|| Seitentunnel|Side tunnel',
  '18x14o|170|eat18|35,54|3,3,1,3+;8,3,2,1v||| Ringbahn|Circle line',
  '18x16o|160|eat20/70|34,53|0,0,2,1+;6,4,1,2+|3,3>14,12;14,3>3,12|| Knotenpunkt|Junction',
  '20x16o|150|eat26|47,72|4,3,3,1+;4,3,1,2+;9,5,2,1v|1,1>18,14;18,1>1,14|| Endstation|Terminus',
 ],
 mine:[
  '14x12|230|gems6|14,22|||| Erste Kristalle|First crystals',
  '16x12|220|gems8|17,26|5,3,1,2+||| Blauer Stollen|Blue gallery',
  '15x13|210|gems10|17,26|3,3,2,1+||| Bohrkern|Drill core',
  '16x14|200|gems10/40|17,27|4,3,2,2+||| Förderband|Conveyor',
  '17x13|190|gems12|18,28|4,2,1,3+||| Stützpfeiler|Support pillars',
  '18x14|180|gems14|19,29|3,3,4,1+;8,3,2,1v||| Tiefer Schacht|Deep shaft',
  '18x14|180|gems14/40|19,29|5,3,1,3+||| Einsturzgefahr|Risk of collapse',
  '18x16|170|gems18|22,34|4,4,3,1+;4,4,1,2+||| Kristallhöhle|Crystal cave',
  '20x14o|160|gems20|19,29|4,3,2,2+;9,2,2,2v||| Goldader|Gold vein',
  '20x16|150|gems24|25,38|3,3,3,1+;3,3,1,3+;8,4,1,2+||| Herz der Mine|Heart of the mine',
 ],
 storm:[
  '14x12|230|live45|170,80|||3,2>10,2/3| Wachdienst|Guard duty',
  '14x14|220|live60|220,110|||3,3>10,3/3;10,10>3,10/3| Doppelstreife|Double patrol',
  '16x12|210|eat10|29,44|4,3,1,2+||7,1>7,10/3| Kreuzfeuer|Crossfire',
  '16x14|200|live60|240,120|||2,3>13,3/2;13,10>2,10/2| Suchlicht|Searchlight',
  '16x14|200|gems12|19,29|4,3,2,1+||7,1>7,12/3;8,12>8,1/3| Schmuggelroute|Smuggling route',
  '17x15|190|live75|260,130|||3,2>3,12/3;13,12>13,2/3;5,3>11,3/3| Dreiklang|Triad',
  '18x14o|180|live75|400,200|0,0,1,1+||4,2>13,2/2;13,11>4,11/2| Offener Himmel|Open sky',
  '18x14|170|eat18/95|46,71|4,3,1,2+||8,1>8,12/2;2,1>15,1/3| Luftbrücke|Airlift',
  '18x16|170|live90|340,170|5,4,1,2+||2,2>15,2/2;15,13>2,13/2;8,2>8,13/3| Gewitterfront|Storm front',
  '20x16|150|live120|480,240|4,4,2,1+||2,2>17,2/2;17,13>2,13/2;2,13>2,3/3;17,3>17,13/3| Auge des Sturms|Eye of the storm',
 ],
};
export const ENDLESS={
 classic:'16x16|0|endless|0,0|||| Klassisch|Classic',
 chip:'18x16|0|endless|0,0|4,4,3,1+;4,4,1,2+||| Platine|Circuit board',
 tunnel:'18x16o|0|endless|0,0|6,4,1,3+|2,2>15,13;15,2>2,13|| Tunnelnetz|Tunnel network',
 mine:'20x14|0|endless|0,0|4,3,2,2+;9,3,2,1v||| Kristallmine|Crystal mine',
 storm:'18x16|0|endless|0,0|5,4,1,1+||2,2>15,2/3;15,13>2,13/3| Drohnensturm|Drone storm',
};
export const CHAPTERS={neon:'easy',chip:'normal',tunnel:'normal',mine:'normal',storm:'hard'};
function parse(row){
  const [size,speed,goal,medals,walls,portals,drones,...name]=row.split('|'),[w,h]=size.replace('o','').split('x').map(Number),wall=Array(w*h).fill(false),cell=(t)=>{const [x,y]=t.split(',').map(Number);return y*w+x;};
  for(const t of walls.split(';').filter(Boolean)){const kind=t.at(-1),[x,y,a,b]=t.replace(/[+hv]$/,'').split(',').map(Number);for(let i=0;i<a;i++)for(let j=0;j<b;j++){const u=x+i,v=y+j;for(const [p,q]of [[u,v],...'+h'.includes(kind)?[[w-1-u,v]]:[],...'+v'.includes(kind)?[[u,h-1-v]]:[],...kind==='+'?[[w-1-u,h-1-v]]:[]])wall[q*w+p]=true;}}
  const g=goal.match(/^([a-z]+)(\d*)(?:\/(\d+))?$/),jump={};for(const t of portals.split(';').filter(Boolean)){const [a,b]=t.split('>').map(cell);jump[a]=b;jump[b]=a;}
  return {w,h,wrap:size.endsWith('o'),speed:Number(speed),goal:g[1],need:Number(g[2]),limit:Number(g[3]||0),gold:Number(medals.split(',')[0]),silver:Number(medals.split(',')[1]),wall,jump,
    drones:drones.split(';').filter(Boolean).map((t)=>{const [path,slow]=t.split('/'),[a,b]=path.split('>').map((p)=>p.split(',').map(Number)),n=Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])),dx=Math.sign(b[0]-a[0]),dy=Math.sign(b[1]-a[1]);return {slow:Number(slow),path:Array.from({length:n+1},(_,i)=>(a[1]+dy*i)*w+a[0]+dx*i)};}),name:name.map((t)=>t.trim())};
}
export const LEVELS=Object.entries(ROWS).flatMap(([chapter,rows])=>rows.map((row,i)=>({id:`sn-${chapter}-${String(i+1).padStart(2,'0')}`,chapter,difficulty:CHAPTERS[chapter],number:i+1,...parse(row)})));
export const MAPS=Object.fromEntries(Object.entries(ENDLESS).map(([id,row])=>[id,{id,chapter:id==='classic'?'neon':id,...parse(row)}]));
