// Kartenbilder für Solitär: Farbzeichen, Augen, Hofkarten und Tischornamente, alles eigene Zeichnungen
const G='#e0b04a',SKIN='#f1cfa6',LINE='#33261d';
const SHAPE={
  h:'M12 21C5 15.5 2 12.2 2 8.2 2 5.2 4.3 3 7 3c2.1 0 3.9 1.2 5 3.2C13.1 4.2 14.9 3 17 3c2.7 0 5 2.2 5 5.2 0 4-3 7.3-10 12.8Z',
  d:'M12 2 20.5 12 12 22 3.5 12Z',
  s:'M12 2c4 4.6 9.5 7.4 9.5 12 0 2.8-2.1 4.7-4.5 4.7-1.6 0-2.9-.7-3.8-1.9.3 2.2 1 3.8 2.3 5.2h-7c1.3-1.4 2-3 2.3-5.2-.9 1.2-2.2 1.9-3.8 1.9-2.4 0-4.5-1.9-4.5-4.7C2.5 9.4 8 6.6 12 2Z',
  c:'M12 2a4.6 4.6 0 0 1 4.2 6.5 4.7 4.7 0 1 1-2.9 8.3c.3 2.2 1 3.8 2.3 5.2H8.4c1.3-1.4 2-3 2.3-5.2a4.7 4.7 0 1 1-2.9-8.3A4.6 4.6 0 0 1 12 2Z',
};
// Halbe Hofkarte, 52 × 50. Die andere Hälfte ist dieselbe, auf den Kopf gestellt.
const BODY=`<path d="M4 50c1-13 9-19 22-19s21 6 22 19Z" fill="currentColor"/><path d="M19 31.5 26 43l7-11.5-7 2.5Z" fill="#fff"/><path d="M12 50V39M40 50V39" stroke="${G}" stroke-width="2.5"/>`,HEAD=`<ellipse cx="26" cy="21" rx="8.5" ry="10" fill="${SKIN}" stroke="${LINE}"/><path d="M22 20h1.5M28.5 20H30M24 26.5q2 1.3 4 0" stroke="${LINE}" stroke-width="1.4" stroke-linecap="round" fill="none"/>`;
const COURT={
  J:`<path d="M16 19c-2 6-1 11 1 14h18c2-3 3-8 1-14Z" fill="#8a5a2c"/>${BODY}${HEAD}<path d="M13 14c0-8 24-10 27-2l-2 4H15Z" fill="currentColor"/><path d="M15 16h23" stroke="${G}" stroke-width="2.5"/><path d="M36 9c3-7 9-7 12-4-3 1-5 5-10 6Z" fill="${G}"/>`,
  Q:`<path d="M14 15c-4 10-3 17 0 22h24c3-5 4-12 0-22Z" fill="#7b3f22"/>${BODY}${HEAD}<path d="M15 14 13 4l6.5 4L26 2l6.5 6L39 4l-2 10Z" fill="${G}" stroke="${LINE}" stroke-width=".8"/><circle cx="26" cy="9" r="2" fill="currentColor"/><path d="M20 35q6 5 12 0" stroke="${G}" stroke-width="2" fill="none"/>`,
  K:`<path d="M15 16v11h22V16Z" fill="#c9c1b4"/>${BODY}${HEAD}<path d="M17.5 23c0 9 3 15 8.5 17 5.5-2 8.5-8 8.5-17-3 3-5.5 2-8.5 2s-5.5 1-8.5-2Z" fill="#d9d2c6" stroke="${LINE}" stroke-width=".7"/><path d="M14 14V3l6 5 6-7 6 7 6-5v11Z" fill="${G}" stroke="${LINE}" stroke-width=".8"/><path d="M14 14.5h24" stroke="currentColor" stroke-width="3"/>`,
};
const L=32,M=50,R=68,PIPS={2:[[M,34],[M,106]],3:[[M,34],[M,70],[M,106]],4:[[L,34],[R,34],[L,106],[R,106]],5:[[L,34],[R,34],[M,70],[L,106],[R,106]],6:[[L,34],[R,34],[L,70],[R,70],[L,106],[R,106]],7:[[L,34],[R,34],[M,52],[L,70],[R,70],[L,106],[R,106]],8:[[L,34],[R,34],[M,52],[L,70],[R,70],[M,88],[L,106],[R,106]],9:[[L,32],[R,32],[L,57],[R,57],[M,70],[L,83],[R,83],[L,108],[R,108]],T:[[L,32],[R,32],[M,44],[L,57],[R,57],[L,83],[R,83],[M,96],[L,108],[R,108]]};
/** Einmal je Brett: Zeichen und Hofkarten, auf die die Karten verweisen */
export const defs=()=>`<svg class="sol-defs" aria-hidden="true"><defs>${Object.entries(SHAPE).map(([k,d])=>`<symbol id="sol-${k}" viewBox="0 0 24 24"><path d="${d}" fill="currentColor"/></symbol>`).join('')}${Object.entries(COURT).map(([k,v])=>`<symbol id="sol-${k}" viewBox="0 0 52 50">${v}</symbol>`).join('')}</defs></svg>`;
export const sign=(suit,cls='')=>`<svg class="sol-sign ${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#sol-${suit}"/></svg>`;
const use=(id,x,y,w,h=w,turn=false)=>`<use href="#sol-${id}" x="${x-w/2}" y="${y-h/2}" width="${w}" height="${h}"${turn?` transform="rotate(180 ${x} ${y})"`:''}/>`;
/** Mitte der Karte: Augen, Hofkarte im Rahmen oder ein großes Ass */
export function middle(card){
  const [rank,suit]=card;let inside;
  if(COURT[rank])inside=`<rect x="20" y="17" width="60" height="106" rx="4" fill="#fff8e6" stroke="${G}" stroke-width="1.5"/>${use(rank,50,43.5,55,53)}${use(rank,50,96.5,55,53,true)}<path d="M20 70h60" stroke="${G}" stroke-width="2.5"/>${use(suit,29,27,12)}${use(suit,71,113,12,12,true)}`;
  else inside=rank==='A'?`<circle cx="50" cy="70" r="31" fill="none" stroke="${G}" stroke-width="1.5"/><circle cx="50" cy="70" r="35" fill="none" stroke="${G}" stroke-width=".7"/>${use(suit,50,70,40)}`:PIPS[rank].map(([x,y])=>use(suit,x,y,19,19,y>70)).join('');
  return `<svg class="sol-middle" viewBox="12 14 76 112" aria-hidden="true">${inside}</svg>`;
}
// Ornament in der Tischmitte
export const ORNAMENT={
  salon:'<ellipse cx="200" cy="80" rx="190" ry="70"/><ellipse cx="200" cy="80" rx="178" ry="60"/><path d="m200 48 22 32-22 32-22-32ZM80 80l14-18 14 18-14 18ZM292 80l14-18 14 18-14 18Z"/>',
  library:'<path d="M30 140V40h22v100M52 140V28h16v112M68 140V48h26v92M94 140V34h18v106M112 140V52h24v88M150 140l28-104 18 5-28 99M214 140V38h20v102M234 140V50h26v90M260 140V30h16v110M276 140V44h22v96M298 140V56h28v84M326 140V34h20v106M10 142h380"/>',
  garden:'<path d="M200 150C190 100 200 60 200 10M200 120c-30 0-50-14-60-36 30-2 52 10 60 36ZM200 120c30 0 50-14 60-36-30-2-52 10-60 36ZM200 80c-24 0-40-12-48-32 24 0 42 10 48 32ZM200 80c24 0 40-12 48-32-24 0-42 10-48 32ZM60 150c-4-40 10-70 40-90M60 110c-18-4-28-16-30-32 18 2 30 14 30 32ZM340 150c4-40-10-70-40-90M340 110c18-4 28-16 30-32-18 2-30 14-30 32Z"/>',
  train:'<rect x="60" y="16" width="280" height="110" rx="26"/><path d="M200 16v110M60 96c40-20 70-4 100-18s60 12 90-4 60-4 90 8"/><circle cx="286" cy="46" r="14"/><path d="M100 40h.1M130 60h.1M160 36h.1M230 38h.1M320 70h.1" stroke-width="5"/><path d="M20 146h360M50 138v14M110 138v14M170 138v14M230 138v14M290 138v14M350 138v14"/>',
  tower:'<circle cx="200" cy="80" r="70"/><circle cx="200" cy="80" r="60"/><path d="M200 80V38M200 80l30 18M200 24v10M200 126v10M144 80h10M246 80h10M160 40l6 6M234 114l6 6M160 120l6-6M234 46l6-6"/><circle cx="66" cy="96" r="34" stroke-dasharray="9 7"/><circle cx="334" cy="96" r="34" stroke-dasharray="9 7"/><circle cx="66" cy="96" r="10"/><circle cx="334" cy="96" r="10"/>',
};
