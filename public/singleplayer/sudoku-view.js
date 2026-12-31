// Sudoku-Ansicht: Brett, Zahlenfeld und die Texte der Hinweise
import * as engine from './sudoku-logic.js';
import {digits} from './sudoku-solver.js';
import {LEVELS} from './sudoku-levels.js';
import {dayKey,weekKey,seedOf} from './progress.js';
// Ganzes Brett am Handy: neun Felder zu 35 px, acht Linien und der Rand. Auf schmaleren Schirmen beginnt es mit der verschiebbaren Ansicht.
const WHOLE_BOARD=9*35+8+6;
const WEEKDAYS=['expert','easy','medium','hard','medium','hard','expert'];

export function createView({tx}){
  const NAMES={beginner:tx('Einsteiger','Beginner'),easy:tx('Leicht','Easy'),medium:tx('Mittel','Medium'),hard:tx('Schwer','Hard'),expert:tx('Experte','Expert'),master:tx('Meister','Master')};
  const TEXTS={
    beginner:tx('Jede Zahl hat im Block nur einen Platz. Gut für den Einstieg.','Every digit has just one place in its box. A gentle start.'),
    easy:tx('Zusätzlich zählen Zeilen, Spalten und Felder mit nur einer möglichen Zahl.','Adds rows, columns and cells with a single possible digit.'),
    medium:tx('Kandidaten, die in einem Block auf einer Linie liegen, schließen andere aus.','Candidates lined up inside a box rule out others.'),
    hard:tx('Hier brauchst du nackte und versteckte Paare. Notizen helfen.','You need naked and hidden pairs here. Notes help.'),
    expert:tx('Drillinge und X-Wings. Ohne Notizen kaum zu schaffen.','Triples and X-Wings. Hard to do without notes.'),
    master:tx('XY-Wings und Schwertfische, ganz ohne Hinweise.','XY-Wings and swordfish, with no hints at all.'),
  };
  const row=(i)=>Math.floor(i/9)+1,col=(i)=>i%9+1,cell=(i)=>tx(`Zeile ${row(i)}, Spalte ${col(i)}`,`row ${row(i)}, column ${col(i)}`);
  const unit=(u)=>u<9?tx(`Zeile ${u+1}`,`row ${u+1}`):u<18?tx(`Spalte ${u-8}`,`column ${u-8}`):tx(`Block ${u-17}`,`box ${u-17}`);
  const list=(a)=>a.length<2?a.join(''):`${a.slice(0,-1).join(', ')} ${tx('und','and')} ${a.at(-1)}`;
  function tipText(s,t){
    if(t.tech==='mistake')return t.stage===1?tx(`In ${unit(t.unit)} stimmt ein Eintrag nicht.`,`One entry in ${unit(t.unit)} is wrong.`):tx(`Der Eintrag in ${cell(t.at)} ist falsch. Lösche ihn und prüfe, was dort wirklich möglich ist.`,`The entry in ${cell(t.at)} is wrong. Clear it and check what really fits there.`);
    if(t.stage===1)return t.tech==='naked'?tx('Schau dir das markierte Feld an: Es lässt nur eine Zahl zu.','Look at the marked cell: only one digit fits.'):t.place?tx(`Schau dir ${unit(t.unit)} genau an. Dort lässt sich eine Zahl sicher setzen.`,`Take a close look at ${unit(t.unit)}. One digit can be placed there.`):t.unit<0?tx('Schau dir die markierten Felder an. Zusammen schließen sie einen Kandidaten aus.','Look at the marked cells. Together they rule out a candidate.'):tx(`In ${unit(t.unit)} steckt ein Muster, das Kandidaten ausschließt.`,`${unit(t.unit)} holds a pattern that rules out candidates.`);
    const d=t.mask?digits(t.mask):[],all=list(d),v=t.place?.[1];
    return {
      full:()=>tx(`Letztes freies Feld: In ${unit(t.unit)} fehlt nur noch eine Zahl. Zähle durch, welche.`,`Last free cell: ${unit(t.unit)} is missing just one digit. Count which one.`),
      'hidden-box':()=>tx(`Einziger Platz: Die ${v} passt in ${unit(t.unit)} nur noch in ein Feld. Die markierten Felder sperren alle anderen.`,`Only place: ${v} fits just one cell in ${unit(t.unit)}. The marked cells block all others.`),
      'hidden-line':()=>tx(`Einziger Platz: Die ${v} hat in ${unit(t.unit)} nur noch ein mögliches Feld. Die markierten Felder und die Blöcke sperren den Rest.`,`Only place: ${v} has one possible cell left in ${unit(t.unit)}. The marked cells and boxes block the rest.`),
      naked:()=>tx('Einzige Zahl: Zeile, Spalte und Block zusammen enthalten schon acht verschiedene Zahlen. Die neunte gehört in das markierte Feld.','Only digit: row, column and box together already hold eight different digits. The ninth belongs in the marked cell.'),
      locked:()=>tx(`Gebundene Kandidaten: Die ${all} kann in ${unit(t.unit)} nur in den markierten Feldern stehen. Die liegen alle in ${unit(t.unit2)}, also scheidet sie dort überall sonst aus.`,`Locked candidates: in ${unit(t.unit)}, ${all} fits only in the marked cells. They all lie in ${unit(t.unit2)}, so it is ruled out everywhere else there.`),
      'naked-pair':()=>tx(`Nacktes Paar: Die beiden markierten Felder in ${unit(t.unit)} lassen nur ${all} zu. Beide Zahlen scheiden im Rest von ${unit(t.unit)} aus.`,`Naked pair: the two marked cells in ${unit(t.unit)} allow only ${all}. Both digits are ruled out in the rest of ${unit(t.unit)}.`),
      'hidden-pair':()=>tx(`Verstecktes Paar: ${all} passen in ${unit(t.unit)} nur in die beiden markierten Felder. Andere Kandidaten scheiden dort aus.`,`Hidden pair: in ${unit(t.unit)}, ${all} fit only in the two marked cells. Other candidates are ruled out there.`),
      'naked-triple':()=>tx(`Nackter Drilling: Die drei markierten Felder in ${unit(t.unit)} teilen sich ${all}. Diese Zahlen scheiden im Rest von ${unit(t.unit)} aus.`,`Naked triple: the three marked cells in ${unit(t.unit)} share ${all}. These digits are ruled out in the rest of ${unit(t.unit)}.`),
      'hidden-triple':()=>tx(`Versteckter Drilling: ${all} passen in ${unit(t.unit)} nur in die drei markierten Felder. Andere Kandidaten scheiden dort aus.`,`Hidden triple: in ${unit(t.unit)}, ${all} fit only in the three marked cells. Other candidates are ruled out there.`),
      'x-wing':()=>tx(`X-Wing: In ${list(t.units.map(unit))} hat die ${all} nur Plätze auf denselben zwei Linien. Auf diesen beiden Linien scheidet sie sonst überall aus.`,`X-Wing: in ${list(t.units.map(unit))}, ${all} only fits on the same two lines. It is ruled out everywhere else on those two lines.`),
      swordfish:()=>tx(`Schwertfisch: In ${list(t.units.map(unit))} liegen alle Plätze der ${all} auf denselben drei Linien. Auf diesen Linien scheidet sie sonst überall aus.`,`Swordfish: in ${list(t.units.map(unit))}, every place for ${all} lies on the same three lines. It is ruled out everywhere else on those lines.`),
      'xy-wing':()=>tx(`XY-Wing: Egal welche Zahl in ${cell(t.cells[0])} steht, eines der beiden anderen markierten Felder wird zur ${all}. Felder, die beide sehen, können keine ${all} sein.`,`XY-Wing: whichever digit goes in ${cell(t.cells[0])}, one of the other two marked cells becomes ${all}. Cells that see both cannot be ${all}.`),
    }[t.tech]();
  }
  const inUnit=(i,u)=>u>=0&&(u<9?row(i)-1===u:u<18?col(i)-1===u-9:engine.box(i)===u-18);
  // Beim Denkanstoß ist nur die Einheit markiert, bei der Erklärung zusätzlich die Belege
  function tipClass(i,t){
    if(!t)return '';const own=t.stage===2||t.unit<0,target=t.tech==='naked'&&t.place[0]===i||t.tech==='mistake'&&t.stage===2&&t.at===i;
    return target||own&&t.tech!=='naked'&&t.cells.includes(i)||t.stage===2&&t.cells.includes(i)?'tip-cell':[t.unit,...(t.stage===2?t.units||[]:[])].some((u)=>inUnit(i,u))?'tip-unit':'';
  }
  function notesHTML(s,i,t){
    const shown=t?.stage===2&&t.elim,keep=shown&&t.cells.includes(i)?t.mask:0,cut=shown?t.elim.find((e)=>e[0]===i)?.[1]||0:0,all=s.notes[i]|keep|cut;
    return `<span class="sdk-notes">${Array.from({length:9},(_,n)=>{const b=1<<n;return `<span${cut&b?' class="cut"':keep&b?' class="keep"':''}>${all&b?n+1:''}</span>`;}).join('')}</span>`;
  }
  function boardHTML(s){
    const wrong=new Set(s.showErrors||s.values.every(Boolean)?engine.marked(s):[]),same=s.values[s.selected],t=s.tip;
    return `<div class="sdk-grid" role="grid" aria-label="Sudoku" ${s.paused?'inert':''}>${s.values.map((v,i)=>{
      const notes=!v&&s.notes[i]?digits(s.notes[i]):[],classes=['sdk-cell',s.givens[i]&&'given',engine.peers(i,s.selected)&&'peer',v&&v===same&&'same',wrong.has(i)&&'wrong',tipClass(i,t)].filter(Boolean).join(' ');
      return `<button type="button" role="gridcell" data-cell="${i}" tabindex="${s.selected===i?0:-1}" aria-selected="${s.selected===i}" aria-label="${cell(i)}: ${v||tx('leer','empty')}${s.givens[i]?`, ${tx('Vorgabe','given')}`:''}${wrong.has(i)?`, ${tx('Fehler','error')}`:''}${notes.length?`, ${tx('Notizen','notes')}: ${notes.join(', ')}`:''}" class="${classes}">${v||notesHTML(s,i,t)}</button>`;}).join('')}</div>`;
  }
  function toolsHTML(s,locked,button){
    const full=s.values.every(Boolean),count=(n)=>9-s.values.filter((v)=>v===n).length;
    return `<div class="sdk-keys">${Array.from({length:9},(_,k)=>{const n=k+1,rest=count(n);return button(`digit-${n}`,`<b>${n}</b><small aria-hidden="true">${rest>0?rest:'✓'}</small>`,locked,`aria-label="${n}, ${rest>0?tx(`noch ${rest}`,`${rest} left`):tx('vollständig','complete')}"`);}).join('')}</div>${full?`<p class="lg-note" role="status">${tx('Alle Felder sind gefüllt, aber etwas stimmt noch nicht.','Every cell is filled, but something is still wrong.')}</p>`:''}
<div class="sdk-actions">${button('pencil',tx('Notizen','Notes'),locked,`aria-pressed="${s.pencil}"`)}${button('erase',tx('Löschen','Clear'),locked)}${button('undo',tx('Zurück','Undo'),locked||!s.undo.length)}${button('redo',tx('Wiederholen','Redo'),locked||!s.redo.length)}${button('candidates',tx('Alle Notizen','Fill notes'),locked)}</div>
<label class="sp-check"><input type="checkbox" data-errors ${s.showErrors?'checked':''}>${s.training?tx('Falsche Zahlen anzeigen','Show wrong digits'):tx('Doppelte Zahlen anzeigen','Show duplicate digits')}</label>`;
  }
  const chapters=Object.keys(engine.DIFFICULTIES).map((d)=>({id:d,name:NAMES[d],text:TEXTS[d],levels:LEVELS.filter((l)=>l.difficulty===d)}));
  const fromLevel=(l)=>{const givens=[...l.givens].map(Number);return {givens,solution:engine.solve(givens).solution,difficulty:l.difficulty};};
  const challenge=(key,day)=>key[0]==='w'?'master':WEEKDAYS[day];
  return {
    engine,chapters,tipText,boardHTML,toolsHTML,title:'Sudoku',fit:WHOLE_BOARD,
    rules:tx('Fülle jede Zeile, Spalte und jeden 3×3-Block mit den Zahlen 1 bis 9. Jede Aufgabe hat genau eine Lösung und lässt sich ohne Raten lösen. Pfeiltasten bewegen die Auswahl, 1–9 trägt ein, Rücktaste löscht, N schaltet Notizen um, H fragt nach einem Denkanstoß. Die Stufe richtet sich nach dem schwersten Verfahren, das du brauchst.','Fill each row, column and 3×3 box with digits 1 to 9. Every puzzle has exactly one solution and never needs guessing. Arrow keys move the selection, 1–9 enters a digit, Backspace clears it, N toggles notes, H asks for a nudge. The level reflects the hardest technique you need.'),
    label:(s)=>{const l=LEVELS.find((x)=>x.id===s.level),name=NAMES[s.difficulty];return l?`${name} · ${tx('Level','Level')} ${l.number}`:s.level?`${s.level[0]==='w'?tx('Wochenrätsel','Weekly puzzle'):tx('Tagesrätsel','Daily puzzle')} · ${name}`:s.rated?name:`${name} (${tx('alte Einstufung','old rating')})`;},
    metric:(s)=>`<span>${s.values.filter(Boolean).length}/81</span>`,
    solved:()=>tx('Sudoku gelöst!','Sudoku solved!'),width:()=>9,freeId:(s)=>`frei-${s.difficulty}`,
    formHTML:(draft,state,progress)=>{const d=draft.difficulty||(state&&!state.level?state.difficulty:'medium'),e=progress.levels[`frei-${d}`],h=engine.DIFFICULTIES[d],minutes=e?.best?.timeMs;return `<label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label><p>${tx('Jedes Mal ein neues Rätsel.','A new puzzle every time.')} ${draft.training?tx('Hilfen: unbegrenzt.','Help: unlimited.'):h.hints?tx(`${h.hints} Hinweise, davon ${h.direct||'keine'} zum Auflösen.`,`${h.hints} hints, ${h.direct||'none'} of them to reveal a cell.`):tx('Ohne Hinweise.','No hints.')}</p>${e?`<p>${tx('Gelöst','Solved')}: ${e.runs}${minutes===undefined?'':` · ${tx('Bestzeit','best time')} ${Math.floor(minutes/60000)}:${String(Math.floor(minutes/1000)%60).padStart(2,'0')}`}</p>`:''}`;},
    free:(form,seed,training)=>({run:engine.attempts(seed,form.difficulty),build:(puzzle)=>engine.create({seed,puzzle,training})}),
    level:(l,training)=>engine.create({puzzle:fromLevel(l),level:l.id,training}),
    challenges:(date)=>[[dayKey(date),tx('Tagesrätsel','Daily puzzle')],[weekKey(date),tx('Wochenrätsel','Weekly puzzle')]].map(([key,name])=>({key,name,text:NAMES[challenge(key,date.getDay())]})),
    challenge:(key,training)=>{const seed=seedOf('sudoku:'+key),day=key[0]==='d'?new Date(`${key.slice(1)}T12:00`).getDay():0;return {run:engine.attempts(seed,challenge(key,day)),build:(puzzle)=>engine.create({seed,puzzle,level:key,training})};},
    press:(s,i)=>{s.selected=i;},
    action:(s,a)=>a.startsWith('digit-')?engine.input(s,Number(a.slice(6))):a==='erase'?engine.input(s,0):a==='redo'?engine.undo(s,true):a==='candidates'?engine.fillNotes(s):a==='pencil'?void(s.pencil=!s.pencil):false,
    changed:(s,t)=>t.matches('[data-errors]')&&(s.showErrors=t.checked,true),
    key:(s,event)=>/^[1-9]$/.test(event.key)?()=>engine.input(s,Number(event.key)):['Backspace','Delete','0'].includes(event.key)?()=>engine.input(s,0):event.key.toLowerCase()==='n'?()=>{s.pencil=!s.pencil;}:null,
    tick:(s,ms)=>{s.elapsedMs+=ms;},
    celebrate:(root)=>root.querySelectorAll('.sdk-cell').forEach((c,i)=>c.animate([{opacity:.25},{opacity:1}],{duration:260,delay:(Math.floor(i/9)+i%9)*28,fill:'backwards'})),
  };
}
