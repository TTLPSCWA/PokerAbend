// Gemeinsame Hilfe für Logikrätsel in drei Stufen: Denkanstoß, Erklärung, Auflösung.
// Verbrauch steht im Spielstand (hints, direct) und nicht im Verlauf: Rückgängig oder Neuladen gibt nichts zurück.
// limits: {hints, direct} oder null im Training. Eine Auflösung zählt zusätzlich als Hinweis.
export const left=(s,limits)=>limits&&{hints:Math.max(0,limits.hints-s.hints),direct:Math.max(0,Math.min(limits.direct-s.direct,limits.hints-s.hints))};
// Den Schritt, der das Level gewinnt, nennt und macht die Hilfe in einer gewerteten Partie nie (wins, 'last'). Sonst gingen kurze Level allein mit den Hilfeknöpfen auf.
// Solange der letzte Hinweis noch gilt, kostet erneutes Fragen nichts.
export function ask(s,limits,{find,settled,wins}){
  if(s.tip&&!settled(s.tip))return 'again';
  if(limits&&s.hints>=limits.hints)return 'empty';
  const step=find();if(!step)return 'none';
  if(limits&&wins?.(step)){s.tip=null;return 'last';}
  s.hints++;s.started=true;s.tip={...step,stage:1};return 'new';
}
/** Gewinnt dieser Zug? Probiert ihn an einer Kopie aus. */
export const trial=(s,apply)=>{const copy=structuredClone(s);copy.tip=null;apply(copy);return copy.status==='won';};
export function reveal(s,limits,apply){
  if(limits&&(s.direct>=limits.direct||s.hints>=limits.hints))return 'empty';
  const before=limits&&structuredClone(s);if(!apply())return 'none';
  if(limits&&s.status==='won'){Object.assign(s,before);return 'last';}
  s.hints++;s.direct++;s.tip=null;return 'done';
}
// Gold ohne Hilfe, Silber mit Hinweisen, Bronze mit aufgelösten Feldern. Training zählt nicht.
export const medal=(s)=>s.status!=='won'||s.training?0:s.direct?1:s.hints?2:3;
// Ältere Spielstände kannten nur aufgelöste Felder.
export function restoreHelp(x,isTip){
  const count=(v)=>Number.isInteger(v)&&v>=0&&v<=10000;
  const direct=x.direct===undefined?x.hints:x.direct;
  if(!count(x.hints)||!count(direct)||direct>x.hints)return null;
  return {hints:x.hints,direct,training:x.training===true,tip:x.tip&&[1,2].includes(x.tip.stage)&&isTip(x.tip)?structuredClone(x.tip):null};
}
