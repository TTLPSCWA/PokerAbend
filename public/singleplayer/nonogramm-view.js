// Nonogramm-Ansicht: Raster, Hinweistexte und die Galerie der gelösten Motive
import * as engine from './nonogramm-logic.js';
import {PALETTE} from './nonogramm-levels.js';

export function nonogramView({tx,esc}){
  const NAMES={easy:'5 × 5',normal:'10 × 10',hard:'15 × 15'};
  const CHAPTER={small:[tx('Kleine Zeichen','Small signs'),tx('5 × 5 Felder zum Warmwerden.','5 × 5 cells to warm up.')],garden:[tx('Garten','Garden'),tx('10 × 10: Obst, Blumen und kleine Krabbler.','10 × 10: fruit, flowers and small crawlers.')],animals:[tx('Tiere und Wesen','Creatures'),tx('10 × 10 mit Augen, Ohren und Schwänzen.','10 × 10 with eyes, ears and tails.')],home:[tx('Zuhause','At home'),tx('10 × 10: Dinge, die herumstehen.','10 × 10: things lying around.')],travel:[tx('Unterwegs','On the road'),tx('10 × 10 zu Land, zu Wasser und in der Luft.','10 × 10 by land, sea and air.')],large:[tx('Große Bilder','Large pictures'),tx('15 × 15: Zeilen und Spalten helfen sich gegenseitig.','15 × 15: rows and columns unlock each other.')]};
  const place=(l)=>l.retired?tx('Älteres Motiv','Earlier picture'):`${CHAPTER[l.chapter][0]} ${l.number}`;
  const line=(n,k)=>k<n?tx(`Zeile ${k+1}`,`row ${k+1}`):tx(`Spalte ${k-n+1}`,`column ${k-n+1}`);
  // Das Motiv verrät die Lösung. Vor dem Lösen erscheint nur eine leere Kachel.
  const picture=(l)=>`<svg class="ng-picture" viewBox="0 0 ${l.size} ${l.size}" shape-rendering="crispEdges" aria-hidden="true">${Object.keys(PALETTE).filter((c)=>l.colors.includes(c)).map((c)=>`<path fill="${PALETTE[c]}" d="${[...l.colors].map((v,i)=>v===c?`M${i%l.size} ${Math.floor(i/l.size)}h1v1h-1z`:'').join('')}"/>`).join('')}</svg>`;
  function tipText(s,t){
    const n=engine.level(s).size,where=line(n,t.line),clue=engine.lineClue(s,t.line).join(' ');
    if(t.tech==='mistake')return t.stage===1?tx(`In ${where} stimmt eine Markierung nicht.`,`One mark in ${where} is wrong.`):tx(`Die Markierung in ${where}, Spalte ${t.at%n+1} ist falsch. Nimm sie zurück und zähle die Blöcke neu.`,`The mark in ${where}, column ${t.at%n+1} is wrong. Undo it and count the blocks again.`);
    if(t.stage===1)return tx(`Schau dir ${where} mit dem Hinweis ${clue} an. Dort steht mindestens ein Feld fest.`,`Look at ${where} with the clue ${clue}. At least one cell is certain there.`);
    const why={full:tx('Mit den nötigen Lücken gibt es nur eine einzige Anordnung.','With the required gaps there is only one arrangement.'),overlap:tx('Schiebe die Blöcke einmal ganz an den Anfang und einmal ganz ans Ende. Was dabei beide Male bedeckt ist, ist sicher gefüllt.','Push the blocks all the way to the start, then all the way to the end. Whatever is covered both times is certainly filled.'),done:tx('Alle Blöcke sind schon gesetzt. Der Rest der Linie bleibt leer.','All blocks are already placed. The rest of the line stays empty.'),marks:tx('Zusammen mit den Feldern, die schon feststehen, passen nur noch wenige Anordnungen. Was in allen gleich ist, ist sicher.','Together with the cells already known, only a few arrangements still fit. Whatever they all share is certain.')}[t.tech];
    const facts=[t.fill.length&&tx(`${t.fill.length} gefüllt`,`${t.fill.length} filled`),t.empty.length&&tx(`${t.empty.length} leer`,`${t.empty.length} empty`)].filter(Boolean).join(', ');
    return `${where[0].toUpperCase()+where.slice(1)} (${clue}): ${why} ${tx('Daraus folgt','This gives')}: ${facts}.`;
  }
  function boardHTML(s){
    const l=engine.level(s),n=l.size,won=s.status==='won',c=engine.clues(l.solution,n),t=s.tip,at=(k)=>`${engine.lineDone(s,k)?' done':''}${t?.line===k?' tip-line':''}`;
    return `<div class="ng-field${won?' won':''}" style="--columns:${n}" data-size="${n}" role="group" aria-label="${tx('Raster','Grid')} ${n}×${n}" ${s.paused?'inert':''}><span></span>${c.columns.map((a,x)=>`<div class="ng-clue vertical${at(n+x)}" aria-label="${tx('Spalte','Column')} ${x+1}: ${a.join(', ')}">${a.map((v)=>`<span>${v}</span>`).join('')}</div>`).join('')}${c.rows.map((r,y)=>`<div class="ng-clue${at(y)}" aria-label="${tx('Zeile','Row')} ${y+1}: ${r.join(', ')}">${r.map((v)=>`<span>${v}</span>`).join('')}</div>${s.cells.slice(y*n,(y+1)*n).map((v,x)=>{const i=y*n+x,tip=t&&(t.line===y||t.line===n+x);return `<button type="button" data-cell="${i}" ${won&&v===1?`style="--motif:${PALETTE[l.colors[i]]}" `:''}tabindex="${s.selected===i?0:-1}" class="ng-cell${v===1?' filled':v===-1?' cross':''}${tip?' tip-unit':''}${t?.tech==='mistake'&&t.stage===2&&t.at===i?' tip-cell':''}${x%5===4&&x<n-1?' five-right':''}${y%5===4&&y<n-1?' five-bottom':''}" aria-label="${tx('Zeile','Row')} ${y+1}, ${tx('Spalte','column')} ${x+1}: ${v===1?tx('gefüllt','filled'):v===-1?tx('leer markiert','marked empty'):tx('offen','open')}"></button>`;}).join('')}`).join('')}</div>`;
  }
  let mode='paint';
  const value=(s,i,other)=>{const want=(mode==='mark')!==!!other?-1:1;return s.cells[i]===want?0:want;};
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id)}));
  return {
    engine,chapters,tipText,boardHTML,title:tx('Nonogramm','Nonogram'),
    rules:tx('Die Zahlen nennen die gefüllten Blöcke einer Zeile oder Spalte in dieser Reihenfolge. Zwischen zwei Blöcken bleibt mindestens ein Feld frei, 0 heißt ganz leer. Ziehe über mehrere Felder, um sie auf einmal zu füllen. Die rechte Maustaste oder X markiert leere Felder. Pfeiltasten wählen ein Feld, Eingabe oder Leertaste füllt, H fragt nach einem Denkanstoß. Jedes Motiv hat genau eine Lösung und braucht kein Raten.','The numbers list the filled blocks of a row or column in that order. At least one cell stays empty between two blocks, 0 means entirely empty. Drag across cells to fill several at once. Right-click or X marks empty cells. Arrow keys select a cell, Enter or Space fills it, H asks for a nudge. Every picture has exactly one solution and never needs guessing.'),
    legacy:(stats)=>Object.fromEntries(engine.LEVELS.flatMap((l)=>{const t=stats.records?.[`${l.difficulty}:${l.id}`]?.timeMs;return Number.isFinite(t)&&t>=0?[[l.id,{medal:3,runs:1,best:{timeMs:Math.round(t)}}]]:[];})),
    preview:(l,solved)=>solved?picture(l):'<span class="ng-picture empty" aria-hidden="true"></span>',
    label:(s)=>{const l=engine.level(s);return `${NAMES[s.difficulty]} · ${place(l)}`;},
    metric:(s)=>{const n=engine.level(s).size;return `<span>${tx('Linien fertig','Lines done')}: ${Array.from({length:2*n},(_,k)=>engine.lineDone(s,k)).filter(Boolean).length}/${2*n}</span>`;},
    solved:(s)=>`${tx('Geschafft','Solved')}: ${esc(tx(...engine.level(s).name))}`,width:(s)=>engine.level(s).size,freeId:(s)=>s.level,
    formHTML:(draft,state)=>{const d=draft.difficulty||state?.difficulty||'normal',levels=engine.LEVELS.filter((l)=>l.difficulty===d&&!l.retired);return `<label>${tx('Raster','Grid')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label><label>${tx('Motiv','Picture')}<select name="level">${levels.map((l)=>`<option value="${l.id}" ${l.id===(draft.level||state?.level)?'selected':''}>${place(l)}</option>`).join('')}</select></label>`;},
    free:(form,seed,training)=>({build:()=>engine.create({...form,seed,training})}),
    level:(l,training)=>engine.create({difficulty:l.difficulty,level:l.id,training}),
    toolsHTML:(s,locked,button)=>`<div class="ng-modes" role="group" aria-label="${tx('Werkzeug','Tool')}">${button('paint',`<i class="ng-swatch filled" aria-hidden="true"></i>${tx('Füllen','Fill')}`,locked,`aria-pressed="${mode==='paint'}"`)}${button('mark',`<i class="ng-swatch cross" aria-hidden="true"></i>${tx('Leer markieren','Mark empty')}`,locked,`aria-pressed="${mode==='mark'}"`)}</div><div class="sp-actions">${button('undo',tx('Zurück','Undo'),locked||!s.undo.length)}</div>`,
    paint:value,repaint:(el,v)=>{el.classList.toggle('filled',v===1);el.classList.toggle('cross',v===-1);},
    press:(s,i)=>{engine.begin(s,i,value(s,i));engine.end(s);},
    action:(s,a)=>['paint','mark'].includes(a)?void(mode=a):false,
    key:(s,event)=>[' ','Enter'].includes(event.key)&&event.target.closest('[data-cell]')?()=>engine.mark(s,s.selected,1):['x','f'].includes(event.key.toLowerCase())?()=>engine.mark(s,s.selected,-1):null,
    tick:engine.tick,
    celebrate:(root)=>root.querySelectorAll('.ng-cell.filled').forEach((c)=>{const i=Number(c.dataset.cell);c.animate([{transform:'scale(.4)',opacity:.2},{transform:'scale(1)',opacity:1}],{duration:280,delay:(i%7)*45,fill:'backwards',easing:'cubic-bezier(.2,.9,.3,1.3)'});}),
  };
}
