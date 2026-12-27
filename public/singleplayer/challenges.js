// Spielübergreifende Herausforderungen: drei Level am Tag, fünf in der Woche, jedes aus einem anderen Spiel. Das Datum bestimmt sie, darum sind sie für alle gleich.
// Es sind gewöhnliche Kampagnenlevel. Geschafft ist, was im selben Zeitraum gelöst wurde (Tagesstempel in progress.js). Keine Serien, keine Strafe.
import {GAMES} from './challenge-catalog.js';
import {readProgress,summary,dayKey,weekKey,seedOf} from './progress.js';
// Stufe 0–2 = erstes, mittleres, letztes Drittel der Kampagne. Wellenwacht dauert lange und kommt nur in der Woche vor.
export const PLANS={day:{tiers:[0,1,2],skip:['wellenwacht']},week:{tiers:[0,1,1,2,2],skip:[]}};
const flat=(game)=>GAMES[game].flatMap(([de,en,first,ids])=>ids.split(' ').map((id,i)=>({game,id,chapter:[de,en],number:first+i})));
export const LEVELS=Object.fromEntries(Object.keys(GAMES).map((g)=>[g,flat(g)]));
export const periodKey=(kind,date)=>kind==='day'?dayKey(date):weekKey(date);
export function challenge(kind,date){
  const {tiers,skip}=PLANS[kind],at=periodKey(kind,date),order=(list,of)=>list.map((x)=>[seedOf(`${at}:${of(x)}`),x]).sort((a,b)=>a[0]-b[0]).map(([,x])=>x);
  const games=order(Object.keys(GAMES).filter((g)=>!skip.includes(g)),String);
  return tiers.map((tier,i)=>{const all=LEVELS[games[i]],third=all.slice(Math.floor(all.length*tier/3),Math.floor(all.length*(tier+1)/3));return {...order(third,(l)=>l.id)[0],tier};});
}
// on: Tag der letzten Lösung als JJJJMMTT
const dateOf=(on)=>new Date(Math.floor(on/1e4),Math.floor(on/100)%100-1,on%100);
export const solvedIn=(kind,entry,date)=>!!entry?.on&&periodKey(kind,dateOf(entry.on))===periodKey(kind,date);
export function overview(storage,date){
  const done=Object.fromEntries(Object.keys(GAMES).map((g)=>[g,readProgress(storage,g).levels])),marked=(kind)=>challenge(kind,date).map((l)=>{const entry=done[l.game][l.id];return {...l,solved:solvedIn(kind,entry,date),medal:entry?.medal||0};});
  const games=Object.keys(GAMES).map((game)=>({game,...summary(LEVELS[game],done[game])})),sum=(k)=>games.reduce((n,g)=>n+g[k],0);
  return {day:marked('day'),week:marked('week'),games,total:sum('total'),solved:sum('solved'),gold:sum('gold')};
}
