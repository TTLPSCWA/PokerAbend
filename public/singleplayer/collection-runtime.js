import * as snake from './snake-logic.js';
import * as memory from './memory-logic.js';
import * as mines from './minesweeper-logic.js';
import * as saves from './storage.js';
import {keepScroll} from './scroll.js';
import {MOTIFS,motif} from './memory-art.js';

const ENGINES={snake,memory,minesweeper:mines};
const NAMES={snake:'Snake',memory:'Memory',minesweeper:'Minesweeper'};
const DIRECTIONS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
const {formatTime:time,isBest:valid}=saves;
export function mount(root,id,remember,ctx){
 const engine=ENGINES[id],{tx}=ctx,abort=new AbortController(),title=NAMES[id],storage=saves.openStorage(()=>localStorage);
 const loaded=remember?{state:remember.state,status:remember.saveStatus}:saves.load(storage,id,engine.restore);
 let state=loaded.state,saveStatus=loaded.status,setup=remember?.setup??!state,draft=remember?.draft||{},mode=remember?.mode||'paint',zoom=!!remember?.zoom,pointer=null,tapPointer=null,ignoreClickUntil=0,last=performance.now(),lastSave=last,dead=false;
 let stats=saves.readStats(storage,id);const q=s=>root.querySelector(s),on=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal});
 const difficulty=d=>({easy:tx('Leicht','Easy'),normal:tx('Mittel','Medium'),hard:tx('Schwer','Hard')})[d];
 const button=(action,label,disabled=false,extra='')=>`<button class="btn btn-ghost" type="button" data-action="${action}" ${disabled?'disabled':''} ${extra}>${label}</button>`;
 function bestText(s=state){if(!s)return '';const r=saves.recordFor(stats,s);return id==='snake'?`${tx('Highscore','High score')}: ${valid(r.score)?r.score:0}`:`${tx('Bestzeit','Best time')}: ${valid(r.timeMs)?time(r.timeMs):'—'}${id==='memory'?` · ${tx('Beste Züge','Fewest moves')}: ${valid(r.moves)?r.moves:'—'}`:''}`;}
 function persist(){
  if(!state)return;saveStatus=saves.save(storage,id,state)?'saved':'unavailable';lastSave=performance.now();
  if(id==='snake'||state.status==='won'){
   const r={...saves.recordFor(stats,state)};
   if(id==='snake')r.score=Math.max(valid(r.score)?r.score:0,state.score);
   else{r.timeMs=Math.min(valid(r.timeMs)?r.timeMs:Infinity,state.elapsedMs);if(Number.isInteger(state.moves))r.moves=Math.min(valid(r.moves)?r.moves:Infinity,state.moves);}
   stats=saves.withRecord(stats,state,r);
   if(!saves.writeStats(storage,id,stats))saveStatus='unavailable';
  }
  updateSave();
 }
 function updateSave(){q('[data-save]').textContent=saveStatus==='unavailable'?tx('Speichern nicht verfügbar. Halte diesen Tab offen.','Saving unavailable. Keep this tab open.'):state?tx('Automatisch in diesem Browser gespeichert','Automatically saved in this browser'):tx('Privater Spielstand in diesem Browser','Private save in this browser');}
 function rules(){return ({
  snake:tx('Sammle Energiepunkte: jeder gibt 10 Punkte und verlängert die Schlange. Wand oder eigener Körper beenden die Runde. Eine direkte Kehrtwende ist verboten; bis zu zwei Richtungen werden für die nächsten Schritte vorgemerkt. Drei Anfangstempi werden beim Sammeln allmählich schneller. Pfeiltasten, WASD, Wischen oder Richtungsknöpfe steuern. P oder Leertaste pausiert.','Collect energy: each pickup gives 10 points and grows the snake. A wall or your own body ends the round. Immediate reversal is forbidden; up to two turns can be queued for future steps. Three initial speeds gradually increase as you collect. Use arrows, WASD, swipes or direction buttons. P or Space pauses.'),
  memory:tx('Decke zwei Karten auf. Gleiche Motive bleiben sichtbar. Verschiedene Karten schließen nach einer kurzen Denkpause; bis dahin darf keine dritte geöffnet werden. Finde alle Paare mit möglichst wenigen Zügen. Drei Größen: 12, 16 und 24 Karten. Die Uhr lässt sich vor dem Start ausblenden. Pfeile wählen ein Feld, Eingabe oder Leertaste deckt auf.','Reveal two cards. Matching motifs stay visible. Different cards close after a short pause; no third card can be revealed until then. Find every pair using as few moves as possible. Three sizes: 12, 16 and 24 cards. You can hide the clock before starting. Arrows select a card; Enter or Space reveals it.'),
  minesweeper:tx('Decke alle Felder ohne Mine auf. Die Zahl zählt Minen in den acht Nachbarfeldern. Der erste aufgedeckte Bereich ist garantiert minenfrei. Leere Flächen öffnen sich gemeinsam. Flaggen schützen vor versehentlichem Aufdecken, sind aber für den Sieg nicht nötig. Wähle auf dem Handy Aufdecken oder Flagge; am Computer geht auch Rechtsklick. Pfeile wählen, Eingabe/Leertaste deckt auf, F setzt eine Flagge. Weitere Züge können Raten erfordern.','Reveal every cell without a mine. A number counts mines in the eight neighbouring cells. The first revealed area is guaranteed mine-free. Empty areas open together. Flags protect against accidental reveals but are not required to win. On phones select Reveal or Flag; on desktop you can also right-click. Arrows select, Enter/Space reveals, F toggles a flag. Later moves can require guessing.'),
 })[id];}
 function frame(){root.innerHTML=`<section class="singleplayer solo-${id} solo-collection" data-solo="${id}" aria-label="${title}"><header class="sp-heading"><div><a href="#spiele/einzelspieler">← ${tx('Einzelspieler','Single player')}</a><p class="eyebrow">${tx('Dein Spiel. Dein Tempo.','Your game. Your pace.')}</p><h1>${title}</h1></div><span class="sp-private">${tx('Lokal · nur für dich','Local · just for you')}</span></header><div class="sp-common"><span class="sp-save" data-save role="status"></span><div class="sp-actions">${button('pause',tx('Pause','Pause'))}${button('new',tx('Neues Spiel','New game'))}</div></div><div data-content></div><details class="sp-details"><summary>${tx('Regeln & Bedienung','Rules & controls')}</summary><p>${rules()}</p></details><details class="sp-details"><summary>${tx('Einstellungen','Settings')}</summary><div class="sp-settings">${ctx.preferences()}</div></details><p class="sp-footnote">${tx('Nur lokale Bestleistungen. Keine öffentliche Rangliste. Beim Verlassen oder im Hintergrund wird pausiert.','Local personal bests only. No public leaderboard. Leaving or hiding the tab pauses the game.')}</p></section>`;updateSave();}
 function renderSetup(){
  const d=draft.difficulty||state?.difficulty||'normal',warning=saveStatus==='corrupt'?tx('Der gespeicherte Spielstand ist beschädigt und bleibt unverändert, bis du bewusst ein neues Spiel startest.','The saved game is damaged and stays unchanged until you deliberately start a new game.'):saveStatus==='version'?tx('Unbekannte Speicherversion. Sie wird erst durch ein bewusst gestartetes neues Spiel ersetzt.','Unknown save version. It is replaced only by deliberately starting a new game.'):saveStatus==='unavailable'?tx('Browserspeicher gesperrt. Du kannst trotzdem spielen.','Browser storage blocked. You can still play.'):'';
  q('[data-content]').innerHTML=`<div class="sp-setup"><div class="sp-emblem" aria-hidden="true">${({snake:'▰ · ◈',memory:'♧ ♧',minesweeper:'⚑ 1 2'})[id]}</div><h2>${tx('Bereit für eine Runde?','Ready for a round?')}</h2>${warning?`<p class="error" role="status">${warning}</p>`:''}${state?`<p>${tx('Dein bisheriges Spiel bleibt bis zum Neustart erhalten.','Your current game stays saved until you start a new one.')}</p>${button('cancel-new',tx('Vorhandenes Spiel fortsetzen','Continue existing game'))}`:''}<form data-setup><label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(engine.DIFFICULTIES).map(v=>`<option value="${v}" ${v===d?'selected':''}>${difficulty(v)}</option>`).join('')}</select></label>${id==='memory'?`<label class="sp-check"><input name="timed" type="checkbox" ${draft.timed!==false?'checked':''}>${tx('Uhr anzeigen','Show clock')}</label>`:''}<button class="btn btn-brass" type="submit">${tx('Neues Spiel starten','Start new game')}</button></form></div>`;
  q('.sp-common [data-action=pause]').disabled=true;
 }
 const paused=()=>state.paused&&state.status==='playing'?`<div class="sp-paused"><h2>${tx('Spiel pausiert','Game paused')}</h2><p>${tx('Dein Fortschritt wartet auf dich.','Your progress is waiting for you.')}</p>${button('pause',tx('Fortsetzen','Resume'))}</div>`:'';
 function pad(){return `<div class="number-pad" aria-label="${tx('Richtungen','Directions')}">${['up','left','down','right'].map(dir=>`<button type="button" class="btn btn-ghost" data-dir="${dir}" aria-label="${({up:tx('Oben','Up'),left:tx('Links','Left'),down:tx('Unten','Down'),right:tx('Rechts','Right')})[dir]}" ${state.paused||state.status!=='playing'?'disabled':''}>${({up:'↑',left:'←',down:'↓',right:'→'})[dir]}</button>`).join('')}</div>`;}
 function modes(){return `<div class="sp-actions">${button('paint',tx('Aufdecken','Reveal'),false,`aria-pressed="${mode==='paint'}"`)}${button('mark',tx('Flagge','Flag'),false,`aria-pressed="${mode==='mark'}"`)}${button('zoom',zoom?tx('Kompakte Felder','Compact cells'):tx('Große Felder','Large cells'),false,`aria-pressed="${zoom}"`)}</div>`;}
 function cellsHTML(){const s=state,locked=s.paused||s.status!=='playing';
  if(id==='snake'){const occupied=new Set(s.body);return `<div class="sp-board-wrap"><div class="snake-field" data-swipe tabindex="0" role="img" aria-label="${tx('Schlange','Snake')}: ${s.body.length}, ${tx('Punkte','score')}: ${s.score}">${Array.from({length:256},(_,i)=>`<i class="${i===s.body[0]?'head':occupied.has(i)?'body':i===s.food?'food':''}"></i>`).join('')}</div>${paused()}</div>${pad()}<p>${tx('Pfeile · WASD · Wischen · P für Pause','Arrows · WASD · Swipe · P to pause')}</p>`;}
  if(id==='memory'){const n=memory.DIFFICULTIES[s.difficulty].columns;return `<div class="sp-board-wrap"><div class="memory-field solo-cell-grid" style="--columns:${n}" role="grid" aria-label="Memory" ${locked?'inert':''}>${s.cards.map((v,i)=>{const visible=s.matched[i]||s.opened.includes(i);return `<button class="memory-card ${visible?'face':''} ${s.matched[i]?'matched':''}" type="button" data-cell="${i}" tabindex="${s.selected===i?0:-1}" aria-label="${tx('Karte','Card')} ${i+1}: ${visible?tx(...MOTIFS[v]):tx('verdeckt','hidden')}" aria-pressed="${visible}" ${s.matched[i]?'disabled':''}>${visible?motif(v):'<span aria-hidden="true">✧</span>'}</button>`;}).join('')}</div>${paused()}</div>`;}
  if(id==='minesweeper'){const n=mines.DIFFICULTIES[s.difficulty].size;return `${modes()}<div class="sp-board-wrap"><div class="solo-scroll"><div class="mine-field solo-cell-grid ${zoom?'zoom':''}" style="--columns:${n}" role="grid" aria-label="Minesweeper" ${locked?'inert':''}>${s.opened.map((open,i)=>{const hit=s.status==='lost'&&s.mines.includes(i),v=open&&!hit?mines.count(s,i):0,text=hit?'✹':s.flags[i]?'⚑':open?v||'·':'',label=hit?tx('Mine','Mine'):s.flags[i]?tx('Flagge','Flag'):open?v?`${I18n.count(v, 'benachbarte Minen', 'adjacent mine|adjacent mines')}`:tx('leer','empty'):tx('verdeckt','hidden');return `<button type="button" data-cell="${i}" tabindex="${s.selected===i?0:-1}" class="mine-cell ${open?'open':''} ${hit?'hit':''}" data-number="${v}" aria-label="${tx('Zeile','Row')} ${Math.floor(i/n)+1}, ${tx('Spalte','column')} ${i%n+1}: ${label}">${text}</button>`;}).join('')}</div></div>${paused()}</div>`;}
  return '';
 }
 function render(){keepScroll(paintPage);}
 function paintPage(){
  syncTimer();
  const focused=document.activeElement,cell=focused?.closest('[data-cell]')?.dataset.cell,action=focused?.closest('[data-action]')?.dataset.action,dir=focused?.closest('[data-dir]')?.dataset.dir,swipe=focused?.matches('[data-swipe]'),scroll=q('.solo-scroll'),offset=scroll?{x:scroll.scrollLeft,y:scroll.scrollTop}:null;
  if(setup){renderSetup();return;}
  const s=state,count=id==='snake'?`${tx('Punkte','Score')}: ${s.score}`:id==='memory'?`${tx('Züge','Moves')}: ${s.moves} · ${s.matched.filter(Boolean).length/2}/${s.cards.length/2}`:id==='minesweeper'?`${tx('Flaggen','Flags')}: ${s.flags.filter(Boolean).length}/${mines.DIFFICULTIES[s.difficulty].mines}`:'';
  q('[data-content]').innerHTML=`<div class="sp-metrics"><span>${difficulty(s.difficulty)}</span><span>${count}</span>${id!=='memory'||s.timed?`<span data-clock>${time(s.elapsedMs)}</span>`:''}<span data-best>${bestText()}</span></div>${cellsHTML()}${s.status!=='playing'?`<div class="sp-result" role="status"><h2>${s.status==='won'?tx('Geschafft!','Completed!'):tx('Runde beendet','Round over')}</h2><p>${id==='snake'?`${tx('Punkte','Score')}: ${s.score}`:time(s.elapsedMs)} · ${bestText()}</p>${button('new',tx('Neues Spiel','New game'))}</div>`:''}`;
  const pause=q('.sp-common [data-action=pause]');pause.disabled=s.status!=='playing';pause.textContent=s.paused?tx('Fortsetzen','Resume'):tx('Pause','Pause');
  if(offset&&q('.solo-scroll')){q('.solo-scroll').scrollLeft=offset.x;q('.solo-scroll').scrollTop=offset.y;}
  if(cell!==undefined){const target=q(`[data-cell="${cell}"]`);if(target&&!target.disabled)target.focus({preventScroll:true});else q(`[data-cell="${s.selected}"]:not(:disabled)`)?.focus({preventScroll:true});}else if(action)q(`[data-action="${action}"]`)?.focus({preventScroll:true});else if(dir)q(`[data-dir="${dir}"]`)?.focus({preventScroll:true});else if(swipe)q('[data-swipe]')?.focus({preventScroll:true});
 }
 function change(fn){if(!state||setup)return;if(fn()===false)return;persist();render();}
 function pause(){if(!state||setup||state.status!=='playing')return;state.paused=!state.paused;last=performance.now();persist();render();}
 function direction(dir){if(id==='snake')change(()=>snake.turn(state,dir));}
 function cellAction(i,alternate=false){if(!state||setup)return;
  if(id==='memory')change(()=>memory.flip(state,i));
  else if(id==='minesweeper')change(()=>alternate||mode==='mark'?mines.flag(state,i):mines.reveal(state,i));
 }
 on(root,'submit',event=>{if(!event.target.matches('[data-setup]'))return;event.preventDefault();const form=new FormData(event.target);state=engine.create({difficulty:form.get('difficulty'),level:form.get('level'),timed:form.has('timed'),seed:crypto.getRandomValues(new Uint32Array(1))[0]});setup=false;last=performance.now();ctx.recent();persist();render();q('[data-cell], [data-swipe]')?.focus({preventScroll:true});});
 on(root,'change',event=>{if(!event.target.closest('[data-setup]'))return;draft[event.target.name]=event.target.type==='checkbox'?event.target.checked:event.target.value;if(event.target.name==='difficulty'){draft.level=null;renderSetup();q('[name=difficulty]')?.focus();}});
 function activate(target){if(!target||target.disabled)return;
  if(target.hasAttribute('data-cell')){cellAction(Number(target.dataset.cell));return;}if(target.dataset.dir){direction(target.dataset.dir);return;}
  const a=target.dataset.action;if(a==='pause')pause();else if(a==='new'){if(state){state.paused=true;persist();}setup=true;render();}
  else if(a==='cancel-new'){setup=false;render();}
  else if(a==='paint'||a==='mark'){mode=a;render();}
  else if(a==='zoom'){zoom=!zoom;render();}
  else if(a==='undo')change(()=>engine.undo(state));
  else if(a==='restart'){state=engine.create({difficulty:state.difficulty,level:state.level,seed:state.seed});persist();render();}
 }
 on(root,'click',event=>{if(event.detail&&performance.now()<ignoreClickUntil)return;activate(event.target.closest('[data-cell],[data-dir],[data-action]'));});
 on(root,'contextmenu',event=>{const cell=event.target.closest('[data-cell]');if(cell&&id==='minesweeper'){event.preventDefault();cellAction(Number(cell.dataset.cell),true);}});
 on(root,'keydown',event=>{if(!state||setup||event.ctrlKey||event.metaKey||event.altKey||event.target.closest('input,select,textarea,summary,.sp-settings'))return;
  // Gehalten wird nur gelaufen. Alles andere gilt je Tastendruck einmal.
  if(event.key.toLowerCase()==='p'||event.code==='Space'&&id==='snake'&&!event.target.closest('button')){event.preventDefault();if(!event.repeat)pause();return;}
  if(state.paused&&state.status==='playing')return;
  if(event.key.toLowerCase()==='z'&&engine.undo){event.preventDefault();if(!event.repeat)change(()=>engine.undo(state));return;}
  const dir=DIRECTIONS[event.key];if(dir&&id==='snake'){event.preventDefault();direction(dir);return;}
  if(!event.target.closest('[data-cell]'))return;const selected=Number(event.target.closest('[data-cell]').dataset.cell);state.selected=selected;
  if(dir&&event.key.startsWith('Arrow')){event.preventDefault();const n=id==='memory'?memory.DIFFICULTIES[state.difficulty].columns:mines.DIFFICULTIES[state.difficulty].size,len=id==='memory'?state.cards.length:state.opened.length,[dx,dy]=snake.DIRECTIONS[dir],x=Math.max(0,Math.min(n-1,selected%n+dx)),y=Math.max(0,Math.min(len/n-1,Math.floor(selected/n)+dy));let at=y*n+x;if(id==='memory'&&state.matched[at]){const step=dx||dy*n;for(let j=0;j<len;j++){at=(at+step+len)%len;if(!state.matched[at])break;}if(state.matched[at])at=state.selected;}state.selected=at;render();q(`[data-cell="${state.selected}"]`)?.focus({preventScroll:true});}
  else if(['Enter',' '].includes(event.key)||['f','x'].includes(event.key.toLowerCase())&&id!=='memory'){const again=event.repeat||event.defaultPrevented;event.preventDefault();if(again)return;if(['f','x'].includes(event.key.toLowerCase()))cellAction(state.selected,true);else if(id==='minesweeper')change(()=>mines.reveal(state,state.selected));else cellAction(state.selected);}
 });
 on(root,'pointerdown',event=>{
  if(event.target.closest('[data-swipe]'))pointer={x:event.clientX,y:event.clientY,id:event.pointerId};
  if(event.pointerType==='touch'){const target=event.target.closest('[data-cell],[data-dir],[data-action]');if(target&&!target.disabled){const kind=['cell','dir','action'].find(k=>target.hasAttribute('data-'+k));tapPointer={x:event.clientX,y:event.clientY,id:event.pointerId,kind,value:target.dataset[kind]};}if(pointer||tapPointer)root.setPointerCapture(event.pointerId);}
 });
 on(root,'pointerup',event=>{
  const swipe=pointer?.id===event.pointerId?pointer:null,tap=tapPointer?.id===event.pointerId?tapPointer:null;pointer=null;tapPointer=null;
  if(swipe){const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;if(Math.max(Math.abs(dx),Math.abs(dy))>=25){ignoreClickUntil=performance.now()+350;direction(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');return;}}
  if(tap&&Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<12){ignoreClickUntil=performance.now()+350;activate(q(`[data-${tap.kind}="${tap.value}"]`));}
 });
 on(root,'pointercancel',()=>{pointer=null;tapPointer=null;});
 function suspend(){if(state&&state.status==='playing'&&!state.paused){state.paused=true;persist();render();}}
 on(document,'visibilitychange',()=>{if(document.hidden)suspend();syncTimer();});
 on(window,'pagehide',suspend);
 let timer = null;
 const canAdvance = () => !dead && state?.status === 'playing' && !setup && !state.paused && !document.hidden;
 function syncTimer() {
  if (!canAdvance()) { clearInterval(timer); timer = null; }
  else if (timer === null) { last = performance.now(); timer = setInterval(tick, 50); }
 }
 function tick() {
  if (!canAdvance()) { syncTimer(); return; }
  const now = performance.now(), dt = Math.min(250, now - last);
  last = now;
  if (engine.tick(state, dt)) { persist(); render(); }
  else {
   const clock = q('[data-clock]');
   if (clock) clock.textContent = time(state.elapsedMs);
   if (now - lastSave > 1000) persist();
  }
 }
 frame();render();
 return {destroy(shouldPause=true){dead=true;abort.abort();syncTimer();if(state){if(shouldPause)state.paused=true;persist();}return {state,saveStatus,setup,draft,mode,zoom};}};
}
