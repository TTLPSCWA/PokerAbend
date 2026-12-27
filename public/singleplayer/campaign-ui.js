// Levelauswahl für Spiele mit Kampagne. Gezeichnet wird immer nur das offene Kapitel.
import {summary,nextOpen} from './progress.js';
export const medalName=(m,tx)=>[tx('gelöst','solved'),tx('Bronze','Bronze'),tx('Silber','Silver'),tx('Gold','Gold')][m];
// Drei Punkte statt nur einer Farbe: Die Bewertung bleibt auch ohne Farbsehen lesbar
export const medalHTML=(m)=>`<span class="cp-medal" data-medal="${m}" aria-hidden="true">${[1,2,3].map((n)=>`<i${n<=m?' class="on"':''}></i>`).join('')}</span>`;
export const FILTERS=['all','open','gold'];
export function campaignHTML({chapters,done,view,tx,formatTime,preview}){
  const all=chapters.flatMap((c)=>c.levels),total=summary(all,done),open=chapters.find((c)=>c.id===view.chapter)||chapters.find((c)=>nextOpen(c.levels,done))||chapters[0];
  const next=nextOpen(open.levels,done),shown=open.levels.filter((l)=>view.filter==='open'?!done[l.id]:view.filter==='gold'?done[l.id]&&done[l.id].medal<3:true);
  const filterName={all:tx('Alle Level','All levels'),open:tx('Noch offen','Unsolved'),gold:tx('Gold fehlt noch','Gold missing')};
  return `<section class="cp" aria-label="${tx('Kampagne','Campaign')}"><header class="cp-head"><h2>${tx('Kampagne','Campaign')}</h2><p>${total.solved}/${total.total} ${tx('gelöst','solved')} · ${total.gold} × ${tx('Gold','gold')}</p></header>
<div class="cp-chapters" role="group" aria-label="${tx('Kapitel','Chapters')}">${chapters.map((c)=>{const s=summary(c.levels,done);return `<button type="button" data-chapter="${c.id}" aria-pressed="${c===open}"><b>${c.name}</b><span>${s.solved}/${s.total}</span><span class="cp-bar" aria-hidden="true"><i style="width:${100*s.solved/s.total}%"></i></span></button>`;}).join('')}</div>
<div class="cp-row"><p>${open.text}</p><label>${tx('Anzeigen','Show')} <select data-filter>${FILTERS.map((f)=>`<option value="${f}" ${f===(view.filter||'all')?'selected':''}>${filterName[f]}</option>`).join('')}</select></label></div>
<div class="cp-levels">${shown.map((l)=>{const e=done[l.id],time=e?.best?.timeMs;return `<button type="button" class="cp-level${e?' solved':''}${l===next?' next':''}" data-level="${l.id}" aria-label="${tx('Level','Level')} ${l.number}${l.title?`, ${l.title}`:''}${e?`, ${medalName(e.medal,tx)}${time===undefined?'':`, ${tx('Bestzeit','best time')} ${formatTime(time)}`}`:l===next?`, ${tx('als Nächstes','up next')}`:''}"><b>${l.number}</b>${l.title?`<span class="cp-name">${l.title}</span>`:''}${preview?.(l,!!e)||''}${medalHTML(e?.medal||0)}<small>${time===undefined?'':formatTime(time)}</small></button>`;}).join('')||`<p>${tx('Hier ist nichts mehr offen.','Nothing left here.')}</p>`}</div></section>`;
}
// Richtungsknöpfe für Sokoban, 2048 und Snake
const ARROWS={up:'↑',left:'←',down:'↓',right:'→'};
export const KEYS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
export const directionOf=(event)=>KEYS[event.key.length===1?event.key.toLowerCase():event.key];
export function padHTML(tx,button,locked){
  const name={up:tx('Hoch','Up'),down:tx('Runter','Down'),left:tx('Links','Left'),right:tx('Rechts','Right')};
  return `<div class="lg-pad" role="group" aria-label="${tx('Richtung','Direction')}">${Object.keys(ARROWS).map((d)=>button(d,`<span aria-hidden="true">${ARROWS[d]}</span><span class="sr-only">${name[d]}</span>`,locked,`data-dir="${d}"`)).join('')}</div>`;
}
// Hängt ein schwebendes Element an eine feste Stelle des Fensters. Ältere Browser messen `position:fixed` ab dem Größen-Container, der Versatz wird hier ausgeglichen.
export function floatAt(parent,el,x,y){el.style.left=`${x}px`;el.style.top=`${y}px`;parent.append(el);const r=el.getBoundingClientRect();el.style.left=`${2*x-r.left}px`;el.style.top=`${2*y-r.top}px`;}
