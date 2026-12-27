// Block „Herausforderungen“ auf der Einzelspieler-Seite. games: Name und Zeichnung je Spiel aus der Spielebibliothek, in deren Reihenfolge.
import {openStorage} from './storage.js';
import {medalHTML,medalName} from './campaign-ui.js';
import {overview} from './challenges.js';
export function challengesHTML(o,{tx,esc,games,wide=true}){
  const tiers=[tx('leicht','easy'),tx('mittel','medium'),tx('schwer','hard')],known=new Map(games.map((g)=>[g.id,g]));
  const item=(l)=>{const g=known.get(l.game);return `<li><a class="sc-item${l.solved?' solved':''}" href="#solo/${l.game}/${l.id}"><span class="sc-art" aria-hidden="true">${g.art}</span><span class="sc-text"><b>${esc(g.name)}</b><span>${esc(tx(...l.chapter))} · ${tx('Level','Level')} ${l.number} · ${tiers[l.tier]}</span></span>${l.solved?`<span class="sc-done">${medalHTML(l.medal)}<span>${medalName(l.medal,tx)}</span></span>`:`<span class="sc-go" aria-hidden="true">→</span>`}</a></li>`;};
  const list=(kind,title,text)=>{const items=o[kind].filter((l)=>known.has(l.game)),done=items.filter((l)=>l.solved).length;return `<details class="sc-block" data-challenges="${kind}" ${kind==='day'||wide?'open':''}><summary><h3>${title}</h3><span>${tx(`${done} von ${items.length} geschafft`,`${done} of ${items.length} done`)}</span></summary><p>${text}</p><ul>${items.map(item).join('')}</ul></details>`;};
  return `<div class="hub-block-head"><h2>${tx('Herausforderungen','Challenges')}</h2><span>${tx('Für alle gleich','Same for everyone')}</span></div><div class="sc-columns">${list('day',tx('Heute','Today'),tx('Drei Level aus drei Spielen. Morgen gibt es neue.','Three levels from three games. New ones tomorrow.'))}${list('week',tx('Diese Woche','This week'),tx('Fünf Level aus fünf Spielen, Zeit bis Sonntag.','Five levels from five games, until Sunday.'))}</div>
<p class="sc-note">${tx('Ein ausgelassener Tag kostet nichts. Alle Ergebnisse bleiben in diesem Browser.','Skipping a day costs nothing. All results stay in this browser.')}</p>
<details class="sc-all"><summary>${tx('Dein Fortschritt','Your progress')}: ${tx(`${o.solved} von ${o.total} Leveln gelöst`,`${o.solved} of ${o.total} levels solved`)} · ${o.gold} × ${tx('Gold','gold')}</summary><ul>${games.map((g)=>[g,o.games.find((x)=>x.game===g.id)]).filter(([,p])=>p).map(([g,p])=>`<li><a href="#solo/${g.id}"><b>${esc(g.name)}</b><span>${p.solved}/${p.total} · ${p.gold} × ${tx('Gold','gold')}</span><span class="cp-bar" aria-hidden="true"><i style="width:${100*p.solved/p.total}%"></i></span></a></li>`).join('')}</ul></details>`;
}
// Auf dem Handy ist die Woche zugeklappt, damit die Spiele darunter nicht zu weit wegrutschen
// Bleibt die Seite über Mitternacht offen, erscheinen von selbst die neuen Aufgaben. Es gibt immer nur diesen einen Wecker.
let midnight;
export function show(root,ctx){
  const now=new Date();clearTimeout(midnight);midnight=setTimeout(()=>{if(root.isConnected)show(root,ctx);},new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)-now+1000);
  root.innerHTML=challengesHTML(overview(openStorage(()=>localStorage),now),{...ctx,wide:matchMedia('(min-width:821px)').matches});
}
