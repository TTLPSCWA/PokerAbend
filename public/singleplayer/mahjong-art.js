// Steinmotive für Mahjong-Solitär: 18 eigene Zeichnungen. Jedes Motiv unterscheidet sich schon am Umriss, die Farbe hilft nur zusätzlich.
const RED='#a8322a',GREEN='#2c6b45',BLUE='#27548a',GOLD='#a26a12';
export const MOTIFS=[
  {name:['Sonne','Sun'],color:GOLD,art:'<circle cx="16" cy="16" r="6" fill="#f0b83c"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3.5 3.5M21.5 21.5 25 25M25 7l-3.5 3.5M10.5 21.5 7 25"/>'},
  {name:['Mond','Moon'],color:BLUE,art:'<path d="M22 5a11 11 0 1 0 5 17A9 9 0 0 1 22 5z" fill="#a9c6ea"/><circle cx="24" cy="12" r="1.2" fill="#27548a"/>'},
  {name:['Blatt','Leaf'],color:GREEN,art:'<path d="M6 26C6 12 14 6 27 5c0 13-6 21-19 21z" fill="#9fd3a2"/><path d="M5 28 20 12M11 21v-7M15 17h7"/>'},
  {name:['Welle','Wave'],color:BLUE,art:'<path d="M3 10c4-5 6 5 10 0s6 5 10 0 4 0 6-1M3 17c4-5 6 5 10 0s6 5 10 0 4 0 6-1M3 24c4-5 6 5 10 0s6 5 10 0 4 0 6-1"/>'},
  {name:['Flamme','Flame'],color:RED,art:'<path d="M16 3c3 6 9 9 9 16a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 3 4 0-4-1-8 2-12z" fill="#f0a08a"/><path d="M16 27a4 4 0 0 1-4-4c0-3 3-4 4-7 2 3 4 4 4 7a4 4 0 0 1-4 4z" fill="#f7d16a"/>'},
  {name:['Stern','Star'],color:GOLD,art:'<path d="m16 3 3.7 8.6 9.3.8-7 6.1 2.1 9.1L16 22.8l-8.1 4.8L10 18.5l-7-6.1 9.3-.8z" fill="#f3cf6b"/>'},
  {name:['Schlüssel','Key'],color:RED,art:'<circle cx="10" cy="10" r="6" fill="#f0c1b6"/><circle cx="10" cy="10" r="1.6"/><path d="M14.5 14.5 27 27m-5-5 3-3m-7-1 3-3"/>'},
  {name:['Glocke','Bell'],color:GOLD,art:'<path d="M8 23V14a8 8 0 0 1 16 0v9l3 3H5z" fill="#f3cf6b"/><path d="M13 28a3 3 0 0 0 6 0M16 6V3M8 19h16"/>'},
  {name:['Anker','Anchor'],color:BLUE,art:'<circle cx="16" cy="7" r="3" fill="#a9c6ea"/><path d="M16 10v18M9 15h14M5 19c1 6 5 9 11 9s10-3 11-9M3 21l2-3 3 2M29 21l-2-3-3 2"/>'},
  {name:['Tasse','Cup'],color:GREEN,art:'<path d="M6 13h17v7a7 7 0 0 1-17 0z" fill="#9fd3a2"/><path d="M23 15h3a4 4 0 0 1 0 8h-4M4 29h21M10 4v5M15 3v6M20 4v5"/>'},
  {name:['Tanne','Fir'],color:GREEN,art:'<path d="M16 3 8 14h4l-6 9h20l-6-9h4z" fill="#8cc48f"/><path d="M16 23v6"/>'},
  {name:['Fisch','Fish'],color:RED,art:'<path d="M3 16c5-8 14-9 20-3l6-5v16l-6-5c-6 6-15 5-20-3z" fill="#f0a08a"/><circle cx="9" cy="15" r="1.3" fill="#a8322a"/><path d="M15 11c2 3 2 7 0 10"/>'},
  {name:['Tropfen','Drop'],color:BLUE,art:'<path d="M16 3C10 12 7 16 7 20a9 9 0 0 0 18 0c0-4-3-8-9-17z" fill="#a9c6ea"/><path d="M11 20a5 5 0 0 0 5 5"/>'},
  {name:['Blüte','Flower'],color:RED,art:'<g fill="#f0b5c0"><path d="M16 4a4 4 0 0 1 0 9 4 4 0 0 1 0-9zM16 19a4 4 0 0 1 0 9 4 4 0 0 1 0-9zM4 16a4 4 0 0 1 9 0 4 4 0 0 1-9 0zM19 16a4 4 0 0 1 9 0 4 4 0 0 1-9 0z"/></g><circle cx="16" cy="16" r="3" fill="#f3cf6b"/>'},
  {name:['Raute','Diamond'],color:BLUE,art:'<path d="M16 3 28 16 16 29 4 16z" fill="#c4d8f0"/><path d="M4 16h24M16 3l-5 13 5 13 5-13z"/>'},
  {name:['Wolke','Cloud'],color:BLUE,art:'<path d="M9 21a6 6 0 0 1-1-12 8 8 0 0 1 15-2 7 7 0 0 1 1 14z" fill="#dce7f4"/><path d="M10 25v3M16 25v4M22 25v3"/>'},
  {name:['Blitz','Bolt'],color:GOLD,art:'<path d="M18 3 7 18h8l-2 11 12-16h-8z" fill="#f3cf6b"/>'},
  {name:['Pilz','Mushroom'],color:RED,art:'<path d="M12 17v7a4 4 0 0 0 8 0v-7" fill="#f5ead0"/><path d="M4 17a12 11 0 0 1 24 0z" fill="#e8806c"/><circle cx="12" cy="12" r="1.6" fill="#fff"/><circle cx="19" cy="11" r="1.6" fill="#fff"/>'},
];
export const motifSvg=(k)=>`<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" fill="none" stroke="${MOTIFS[k].color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${MOTIFS[k].art}</svg>`;
// Aufbau von oben, je höher desto heller. Motive zeigt der Plan nicht.
export function layoutPlan(l){
  const w=Math.max(...l.tiles.map((t)=>t[1]))+2,h=Math.max(...l.tiles.map((t)=>t[2]))+2,d=Array.from({length:l.height},(_,z)=>l.tiles.filter((t)=>t[0]===z).map(([,x,y])=>`M${(x-z*.22+.08).toFixed(2)} ${((y-z*.22)*1.2+.08).toFixed(2)}h1.84v2.24h-1.84z`).join(''));
  return `<svg class="mj-plan" viewBox="-1 -1.2 ${w+1.4} ${(h*1.2+1.6).toFixed(1)}" aria-hidden="true">${d.map((p,z)=>`<path class="z${z}" d="${p}"/>`).join('')}</svg>`;
}
