// 50 Solitär-Verteilungen, alle nachweislich lösbar: node scripts/solitaire-levels.mjs löst jede und spielt die Lösung mit den echten Regeln nach.
// Eintrag: „Startwert kürzeste gefundene Zugzahl“, innerhalb eines Kapitels von leicht nach schwer. Ein geänderter Eintrag bekommt eine neue ID.
const ROWS={
 salon:['20291 123','20264 118','20300 126','20273 135','20306 109','20311 117','20274 136','20317 123','20324 128','20296 152'],
 library:['20349 108','20364 98','20352 102','20370 106','20369 94','20355 104','20383 108','20375 117','20372 125','20344 136'],
 garden:['20417 117','20412 114','20409 131','20437 112','20398 136','20420 128','20411 117','20415 132','20394 138','20386 155'],
 train:['20520 86','20505 103','20451 99','20525 101','20474 104','20465 107','20449 108','20491 111','20518 113','20515 121'],
 tower:['20609 106','20576 98','20653 104','20611 106','20883 107','20574 110','20664 111','20818 112','20902 115','20881 119'],
};
// draw: Karten je Aufdecken, passes: Durchgänge durch den Vorrat, limited: mit Zuggrenze
const KIND={salon:{difficulty:'easy',draw:1,passes:Infinity},library:{difficulty:'normal',draw:3,passes:Infinity},garden:{difficulty:'easy',draw:1,passes:Infinity,limited:true},train:{difficulty:'hard',draw:3,passes:3},tower:{difficulty:'hard',draw:1,passes:1}};
export const CHAPTERS=Object.keys(ROWS);
export const LEVELS=Object.entries(ROWS).flatMap(([chapter,rows])=>rows.map((row,i)=>{const [seed,best]=row.split(' ').map(Number),{limited,...kind}=KIND[chapter],up=(f)=>Math.ceil(best*f);
  return {id:`sol-${chapter}-${String(i+1).padStart(2,'0')}`,chapter,number:i+1,...kind,seed,best,gold:up(limited?1.1:1.15),silver:up(limited?1.2:1.4),limit:limited?up(1.35):0};}));
