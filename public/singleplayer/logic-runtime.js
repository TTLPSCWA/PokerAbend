// Oberfläche der Spiele mit Kampagne: Start, Hilfe, Fortschritt. Brett, Regeln und Texte liefert die Ansicht des Spiels (ctx.createView).
import * as saves from './storage.js';
import {keepScroll} from './scroll.js';
import {left,medal} from './hints.js';
import {readProgress,recordResult,nextOpen} from './progress.js';
import {campaignHTML,medalHTML,medalName} from './campaign-ui.js';

const {formatTime}=saves;
export function mount(root,id,memory,ctx){
  const {tx}=ctx,view=ctx.createView(ctx),{engine}=view,rate=engine.medal||medal,abort=new AbortController(),storage=saves.openStorage(()=>localStorage);
  const loaded=memory?{state:memory.state,status:memory.saveStatus}:saves.load(storage,id,engine.restore);
  let state=loaded.state,saveStatus=loaded.status,setup=memory?.setup??!state,draft=memory?.draft||{},progress=readProgress(storage,id,legacy),message='',result=null,last=performance.now(),lastSave=last,dead=false,search=0,searches=0,stroke=null,strokeEnd=-1e9,tapped=-1e9;
  const words=view.words||{reveal:tx('Feld auflösen','Reveal cell'),direct:(n)=>tx(`davon <b>${n}</b> zum Auflösen`,`<b>${n}</b> to reveal a cell`),used:tx('aufgelöst','revealed')};
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:abort.signal}),q=(s)=>root.querySelector(s);
  const button=(action,text,disabled=false,extra='')=>`<button type="button" class="btn btn-ghost" data-action="${action}" ${disabled?'disabled':''} ${extra}>${text}</button>`;
  const playing=()=>!!state&&!setup&&!state.paused&&state.status==='playing';
  // Bestzeiten aus der Zeit vor der Kampagne
  function legacy(){return view.legacy?.(saves.readStats(storage,id))||{};}
  let stats=saves.readStats(storage,id);
  const levels=view.chapters.flatMap((c)=>c.levels),wished=levels.find((l)=>l.id===ctx.level);if(wished){setup=true;draft.wish=wished.id;draft.chapter=chapterOf(wished).id;draft.filter='all';}
  function persist(){
    if(!state)return;saveStatus=saves.save(storage,id,state)?'saved':'unavailable';lastSave=performance.now();
    // Highscores gelten auch ohne Sieg. Die Ansicht liefert den neuen Stand oder null.
    const next=view.highscore?.(state,stats);if(next){stats=next;saves.writeStats(storage,id,stats);}updateSave();
  }
  function updateSave(){const el=q('[data-save]');if(el)el.textContent=saveStatus==='unavailable'||progress.status==='unavailable'?tx('Speichern nicht verfügbar – halte diesen Tab offen.','Saving unavailable — keep this tab open.'):state?tx('Automatisch in diesem Browser gespeichert','Automatically saved in this browser'):tx('Private Spielstände in diesem Browser','Private saves in this browser');}
  function frame(){
    root.innerHTML=`<section class="singleplayer solo-${id} solo-logic" aria-label="${view.title}" data-solo="${id}"><header class="sp-heading"><div><a href="#spiele/einzelspieler">← ${tx('Einzelspieler','Single player')}</a><h1>${view.title}</h1></div><div class="sp-common sp-actions">${button('pause',tx('Pause','Pause'),!state)}${button('new',tx('Übersicht','Overview'))}</div></header><p data-save class="sp-save" role="status"></p><div data-content></div><details class="sp-details"><summary>${tx('Regeln & Bedienung','Rules & controls')}</summary><p>${view.rules}</p><p>${view.noHelp?view.rating:`${view.rating||tx('Gold gibt es ohne Hilfe, Silber mit Hinweisen, Bronze, wenn dir das Spiel einen Zug abgenommen hat.','Gold means no help, silver used hints, bronze means the game made a move for you.')} ${tx('Verbrauchte Hilfen kommen in derselben Partie nicht zurück. Ein Neustart zählt als neuer Versuch. Im Training ist alles unbegrenzt, dafür gibt es keine Bewertung.','Help you have used does not come back in the same game. Restarting counts as a new attempt. Training has no limits and no rating.')}`}</p></details><details class="sp-details"><summary>${tx('Einstellungen','Settings')}</summary><div class="sp-settings">${ctx.preferences()}</div></details><p class="sp-footnote">${tx('Spielstände, Bewertungen und Bestzeiten bleiben in diesem Browser. Keine öffentliche Rangliste. Beim Verlassen oder im Hintergrund pausiert das Spiel.','Saves, ratings and best times stay in this browser. No public leaderboard. Leaving or hiding the page pauses the game.')}</p></section>`;
    updateSave();
  }
  function render(){syncTimer();keepScroll(paintPage);if(!setup)view.painted?.(root,state,ctx.calm());}
  function paintPage(){
    const scroller=q('.sp-board-wrap'),scroll=scroller&&[scroller.scrollLeft,scroller.scrollTop],focus=document.activeElement?.closest?.('[data-cell],[data-action],[data-chapter],[data-filter]');
    const selector=focus&&root.contains(focus)?['cell','action','chapter','filter'].filter((k)=>focus.dataset[k]!==undefined).map((k)=>`[data-${k}="${focus.dataset[k]}"]`)[0]:null;
    const pause=q('.sp-heading [data-action="pause"]');pause.disabled=setup||state?.status!=='playing';pause.textContent=!setup&&state?.paused?tx('Fortsetzen','Resume'):tx('Pause','Pause');
    q('.sp-heading [data-action="new"]').disabled=setup;
    root.firstElementChild.classList.toggle('fit',fit());q('[data-content]').innerHTML=setup?startHTML():gameHTML();
    globalThis.Sound?.ambient(playing()&&view.scene?.(state)||null);
    const next=q('.sp-board-wrap');if(next&&scroll)[next.scrollLeft,next.scrollTop]=scroll;
    if(selector)q(selector)?.focus({preventScroll:true});
    // Ein eben gesperrter Knopf nimmt keinen Fokus an. Ohne Fokus im Spiel wären die Tasten tot.
    if(selector&&playing()&&!root.contains(document.activeElement))q('.lg-board [tabindex="0"]')?.focus({preventScroll:true});
  }
  function startHTML(){
    const warning={corrupt:tx('Der gespeicherte Spielstand ist beschädigt. Du kannst ein neues Spiel starten.','The saved game is damaged. You can start a new game.'),version:tx('Dieser Spielstand hat eine andere Version. Er wird erst beim Start eines neuen Spiels ersetzt.','This save uses a different version. It is replaced only when you start a new game.'),unavailable:tx('Browserspeicher ist gesperrt. Spielen ist möglich, Speichern derzeit nicht.','Browser storage is blocked. You can play, but saving is unavailable.')}[saveStatus]
      ||{corrupt:tx('Der gespeicherte Fortschritt ist nicht lesbar. Beim nächsten gelösten Rätsel beginnt er neu, der alte Stand bleibt als Kopie liegen.','Your saved progress cannot be read. It starts over with the next solved puzzle; the old data is kept as a copy.'),version:tx('Der Fortschritt stammt aus einer neueren Version und wird nicht verändert.','Progress comes from a newer version and stays untouched.')}[progress.status]||'';
    const active=state?.status==='playing';
    return `<div class="lg-start">${warning?`<p class="error" role="status">${warning}</p>`:''}${active?`<div class="lg-resume"><p><b>${view.label(state)}</b><span>${formatTime(state.elapsedMs)} · ${tx('wartet auf dich. Ein neues Spiel ersetzt es.','is waiting. A new game replaces it.')}</span></p>${button('cancel-new',tx('Fortsetzen','Continue'))}</div>`:''}${wishHTML()}
${view.noHelp?'':`<label class="sp-check lg-training"><input type="checkbox" data-training ${draft.training?'checked':''}><span><b>${tx('Training','Training')}</b> ${tx('Unbegrenzte Hilfen, keine Bewertung','Unlimited help, no rating')}</span></label>`}
<div class="lg-columns">${campaignHTML({chapters:view.chapters,done:progress.levels,view:draft,tx,formatTime,preview:view.preview})}<div class="lg-side"><form data-setup class="lg-card"><h2>${tx('Freies Spiel','Free play')}</h2>${view.formHTML(draft,state,progress,stats)}<button type="submit" class="btn btn-brass" ${search?'disabled':''}>${search?tx('Rätsel wird gesucht …','Finding a puzzle …'):tx('Spiel starten','Start game')}</button></form>${view.challenges?`<section class="lg-card"><h2>${tx('Für alle gleich','Same for everyone')}</h2>${view.challenges(new Date()).map((c)=>{const e=progress.days[c.key];return `<button type="button" class="lg-challenge" data-challenge="${c.key}" ${search?'disabled':''}><b>${c.name}</b><span>${c.text}</span>${e?`${medalHTML(e.medal)}<span class="sr-only">${medalName(e.medal,tx)}</span>`:''}</button>`;}).join('')}<p>${tx('Kein Zwang zur Serie: Ein ausgelassener Tag kostet nichts.','No streaks: skipping a day costs nothing.')}</p></section>`:''}</div></div></div>`;
  }
  function wishHTML(){const l=levels.find((x)=>x.id===draft.wish);return l?`<div class="lg-resume lg-wish"><p><b>${tx('Aus den Herausforderungen','From the challenges')}</b><span>${chapterOf(l).name} · ${tx('Level','Level')} ${l.number}</span></p><button type="button" class="btn btn-brass" data-level="${l.id}">${tx('Level starten','Start level')}</button></div>`:'';}
  // Die Knöpfe stehen über dem Text: Sonst rutschen sie beim Wechsel weg, und ein Doppelklick trifft etwas anderes
  function helpHTML(){
    if(view.noHelp)return '';const s=state,limits=engine.limits(s),rest=left(s,limits),locked=!playing(),tip=s.tip,text=message||(tip?view.tipText(s,tip):tx('Ein Denkanstoß zeigt, wo du hinschauen solltest. Die Erklärung dazu kostet nichts extra.','A nudge shows where to look. Its explanation costs nothing extra.'));
    if(limits&&!limits.hints)return `<section class="lg-help"><h2>${tx('Hilfe','Help')}</h2><p>${tx('Auf dieser Stufe gibt es keine Hinweise.','This level has no hints.')}</p></section>`;
    return `<section class="lg-help" aria-label="${tx('Hilfe','Help')}"><h2>${tx('Hilfe','Help')}</h2><p class="lg-budget">${limits?`<span data-hints-left="${rest.hints}">${tx(`Noch <b>${rest.hints}</b> von ${limits.hints} Hinweisen`,`<b>${rest.hints}</b> of ${limits.hints} hints left`)}</span>${limits.direct?`<span data-direct-left="${rest.direct}">${words.direct(rest.direct)}</span>`:''}`:tx('Training: unbegrenzt','Training: unlimited')}</p><div class="sp-actions">${button('hint',tx('Denkanstoß','Nudge'),locked)}${button('explain',tx('Erklärung','Explain'),locked||tip?.stage!==1)}${!limits||limits.direct?button('reveal',words.reveal,locked):''}</div><p class="lg-tip" role="status" data-stage="${tip?.stage||0}">${text}</p></section>`;
  }
  function resultHTML(){
    if(state.status==='lost'){const l=view.lost(state);return `<section class="sp-result lg-result lost" role="status"><h2>${l.title}</h2><p>${l.text}</p><div class="sp-actions">${view.extras?.(state,button)||''}${currentLevel()||view.again?button('retry',tx('Noch einmal versuchen','Try again')):''}${button('new',tx('Zur Übersicht','Back to overview'))}</div></section>`;}
    const m=rate(state),level=currentLevel(),next=level&&nextOpen(chapterOf(level).levels,progress.levels,level.id),best=result?.entry?.best?.timeMs;
    return `<section class="sp-result lg-result" role="status"><h2>${view.solved(state)}</h2>${m?`<p class="lg-medal">${medalHTML(m)}<b>${medalName(m,tx)}</b></p>`:''}<p>${view.note?view.note(state,m):state.training?tx('Trainingsrunde, ohne Bewertung.','Training round, not rated.'):m===3?tx('Ganz ohne Hilfe.','Without any help.'):`${tx('Hinweise','Hints')}: ${state.hints} · ${words.used}: ${state.direct}${view.usage?.(state)||''}`}</p><p>${tx('Zeit','Time')} ${formatTime(state.elapsedMs)}${best===undefined?'':` · ${view.noHelp?tx('Bestzeit','best time'):tx('Bestzeit ohne Hilfe','best without help')} ${formatTime(best)}`}</p><div class="sp-actions">${view.extras?.(state,button)||''}${next?button('next',tx('Nächstes Level','Next level')):''}${level||view.again?button('retry',tx('Noch einmal','Play again')):''}${level&&level.id===draft.wish?`<a class="btn btn-brass" href="#spiele/einzelspieler">${tx('Zu den Herausforderungen','To the challenges')}</a>`:''}${button('new',tx('Zur Übersicht','Back to overview'))}</div></section>`;
  }
  // Ohne eigene Wahl steht das ganze Brett da, sobald es mit der Mindestbreite des Spiels hineinpasst
  const fit=()=>draft.fit??q('[data-content]').clientWidth>=view.fit;
  const currentLevel=()=>levels.find((l)=>l.id===state?.level);
  function chapterOf(level){return view.chapters.find((c)=>c.levels.includes(level));}
  function gameHTML(){
    const s=state,locked=!playing();
    return `<div class="sp-metrics"><span>${view.label(s)}</span><span data-clock${view.untimed?.(s)?' hidden':''}>${formatTime(s.elapsedMs)}</span>${view.metric(s,stats)}</div><div class="lg-layout"><div class="lg-board">${s.status==='playing'?`<label class="sp-check lg-fit"><input type="checkbox" data-fit ${fit()?'checked':''}>${tx('Ganzes Brett zeigen','Show the whole board')}</label>`:''}<div class="sp-board-wrap">${view.boardHTML(s,locked)}${s.paused&&s.status==='playing'?`<div class="sp-paused"><h2>${tx('Spiel pausiert','Game paused')}</h2><p>${tx('Dein Fortschritt wartet auf dich.','Your progress is waiting for you.')}</p>${button('pause',tx('Fortsetzen','Resume'))}</div>`:''}</div></div><div class="lg-tools">${s.status!=='playing'?resultHTML():`${view.toolsHTML(s,locked,button)}`}</div>${s.status!=='playing'?'':helpHTML()}</div>`;
  }
  function open(next){state=next;setup=false;message='';result=null;last=performance.now();ctx.recent();persist();render();q('.lg-board [tabindex="0"]')?.focus({preventScroll:true});
    showSelected();
    // Wer weiter unten auf der Seite startet, soll das Brett sehen
    const box=q('.lg-board')?.getBoundingClientRect();if(box&&(box.top<0||box.bottom>innerHeight))q('.sp-metrics').scrollIntoView({block:'start',behavior:'instant'});}
  // Passt das Brett nicht auf den Schirm, beginnt der Blick beim gewählten Feld
  function showSelected(){const wrap=q('.sp-board-wrap'),at=q('.lg-board [data-cell][tabindex="0"]');if(at&&wrap.scrollWidth>wrap.clientWidth)wrap.scrollLeft+=at.getBoundingClientRect().left-wrap.getBoundingClientRect().left-wrap.clientWidth/2;}
  const training=()=>!!draft.training;
  // Schwere Rätsel brauchen einige Hundert Versuche. Gesucht wird in kurzen Stücken, damit der Browser bedienbar bleibt.
  function find(run,build){
    if(!run){open(build());return;}
    const mine=search=++searches;render();slices(run,()=>mine===search,(value)=>{search=0;open(build(value));});
  }
  function slices(run,wanted,done){
    (function slice(){
      if(dead||!wanted())return;const end=performance.now()+12;let step;
      do step=run.next();while(!step.done&&performance.now()<end);
      if(step.done)done(step.value);else setTimeout(slice);
    })();
  }
  const startLevel=(level)=>open(view.level(level,training()));
  // Jede gelöste Partie zählt genau einmal, beim Übergang von „läuft“ zu „gelöst“
  function change(fn){
    if(!state||setup||view.busy?.())return;const before=state.status,mark=view.mark?.(state);message='';if(fn()===false)return;settle(before,mark);
  }
  function settle(before,mark){
    // In Echtzeitspielen ändert ein Zug nur das Brett. Die Knöpfe bleiben stehen, sonst ginge ein Fingerdruck darauf verloren.
    if(view.quick&&before==='playing'&&state.status==='playing'){persist();view.refresh(root,state,stats);return;}
    if(before==='playing'&&state.status==='won'&&!state.training){
      const name=state.level||view.freeId(state);progress=recordResult(storage,id,name,{medal:rate(state),best:state.hints?{}:view.best?.(state)||{timeMs:state.elapsedMs}},legacy);result={entry:progress.levels[name]||progress.days[name]};
    }
    persist();render();view.after?.(root,state,mark,ctx.calm());if(before==='playing'&&state.status==='won'&&!ctx.calm())view.celebrate(root);
  }
  const NOTES={again:tx('Der letzte Hinweis gilt noch und kostet nichts.','Your last hint still applies and costs nothing.'),empty:tx('Dein Hilfebudget ist aufgebraucht.','You have used all your help.'),none:words.none||tx('Hier hilft gerade kein Verfahren weiter.','No technique applies right now.'),pick:tx('Wähle zuerst ein leeres Feld.','Select an empty cell first.'),last:tx('Den letzten Zug machst du selbst.','The final move is yours.')};
  const help=(fn)=>change(()=>{const r=fn(state);if(r===false)return false;message=r==='again'?`${NOTES.again} ${view.tipText(state,state.tip)}`:NOTES[r]||'';});
  // Manche Hilfe rechnet erst. Hat sich das Spiel inzwischen verändert, verfällt das Ergebnis.
  let thinking=0;
  function think(name){
    if(!playing()||!engine.think)return help(engine[name]);
    const mine=++thinking,game=state,at=engine.signature(state);
    slices(engine.think(state),()=>mine===thinking&&game===state&&playing(),(plan)=>{if(engine.signature(state)===at)help((s)=>engine[name](s,plan));});
  }
  function togglePause(){if(!state||setup||state.status!=='playing')return;state.paused=!state.paused;last=performance.now();persist();render();if(view.quick)q(state.paused?'.sp-paused button':'.lg-board [tabindex="0"]')?.focus({preventScroll:true});}
  function overview(){search=0;if(state?.status==='playing')state.paused=true;persist();progress=readProgress(storage,id,legacy);if(currentLevel())draft.chapter=chapterOf(currentLevel()).id;setup=true;message='';render();}
  const ACTIONS={
    pause:togglePause,new:overview,'cancel-new':()=>{search=0;setup=false;if(state.status==='playing')state.paused=false;last=performance.now();persist();render();},
    next:()=>startLevel(nextOpen(chapterOf(currentLevel()).levels,progress.levels,state.level)),retry:()=>{draft.training=state.training;const level=currentLevel();if(level)startLevel(level);else open(view.again(state));},
    hint:()=>think('hint'),explain:()=>help(engine.explain),reveal:()=>think('reveal'),undo:()=>change(()=>engine.undo(state)),
  };
  // Eigene Zeigergesten der Ansicht, zum Beispiel Ziehen und Ablegen. drop() verhindert, dass das Loslassen noch als Klick zählt.
  view.bind?.({root,on,change,state:()=>state,playing,drop:()=>{strokeEnd=performance.now()-540;}});
  on(root,'submit',(event)=>{if(!event.target.matches('[data-setup]'))return;event.preventDefault();const seed=crypto.getRandomValues(new Uint32Array(1))[0],plan=view.free(Object.fromEntries(new FormData(event.target)),seed,training());find(plan.run,plan.build);});
  on(root,'change',(event)=>{
    const t=event.target;if(t.matches('[data-training]'))draft.training=t.checked;
    else if(t.matches('[data-fit]')){draft.fit=t.checked;render();showSelected();}
    else if(t.matches('[data-filter]')){draft.filter=t.value;render();}
    else if(t.closest('[data-setup]')){draft[t.name]=t.value;if(t.name==='difficulty')draft.level=null;if(t.matches('select')){render();q(`[data-setup] [name="${t.name}"]`)?.focus();}}
    else if(state&&!setup&&view.changed?.(state,t)){persist();render();}
  });
  on(root,'click',(event)=>{
    const t=event.target.closest('button,[data-cell]');if(!t||t.disabled||!root.contains(t)||performance.now()-tapped<500&&(t.dataset.dir||t.dataset.cell===heldCell))return;press(t);
  });
  function press(t){
    const {action,chapter,level,challenge,cell}=t.dataset;
    t.focus({preventScroll:true}); // Safari gibt angeklickten Knöpfen keinen Fokus, die Zifferntasten liefen sonst ins Leere
    if(chapter){draft.chapter=chapter;render();}
    else if(level)startLevel(levels.find((l)=>l.id===level));
    else if(challenge){const plan=view.challenge(challenge,training());find(plan.run,plan.build);}
    else if(cell!==undefined){// Dem Strich folgt oft noch ein Klick auf dasselbe Feld
      if(playing()&&performance.now()-strokeEnd>600)change(()=>view.press(state,Number(cell)));}
    else if(action&&ACTIONS[action])ACTIONS[action]();
    else if(action)change(()=>view.action(state,action));
  }
  on(root,'keydown',(event)=>{
    // P pausiert jedes Spiel, in Echtzeitspielen auch die Leertaste
    if(state?.status==='playing'&&!setup&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.target.closest('input,select,textarea,summary,.sp-settings')&&(event.key.toLowerCase()==='p'||view.quick&&event.key===' '&&!event.target.closest('button'))){event.preventDefault();if(!event.repeat)togglePause();return;}
    if(!playing()||event.ctrlKey||event.metaKey||event.altKey||event.target.closest('input,select,textarea,summary,.sp-settings'))return;
    // Der Fokus kann auch ohne Pfeiltasten auf ein anderes Feld gelangt sein
    const focused=event.target.closest('[data-cell]');if(focused&&state.selected!==undefined)state.selected=Number(focused.dataset.cell);
    const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(step&&focused&&state.selected!==undefined){
      event.preventDefault();if(view.busy?.())return;if(view.step)state.selected=view.step(state,...step);else{const n=view.width(state),x=Math.max(0,Math.min(n-1,state.selected%n+step[0])),y=Math.max(0,Math.min(n-1,Math.floor(state.selected/n)+step[1]));state.selected=y*n+x;}
      persist();render();const at=q(`[data-cell="${state.selected}"]`);at?.focus({preventScroll:true});at?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});return;
    }
    if(event.key.toLowerCase()==='h'){event.preventDefault();if(!event.repeat)ACTIONS.hint();return;}
    const act=view.key(state,event);if(act){event.preventDefault();if(!event.repeat||act.repeat)change(act);}
  });
  // Ziehen über mehrere Felder. Passt das Brett nicht auf den Schirm, gehört die Wischgeste dem Verschieben.
  const cellAt=(event)=>document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-cell]');
  // Nach einem schnellen Wischen lässt Chromium den Klick des nächsten Antippens manchmal aus. Die Richtungsknöpfe handeln daher schon beim Loslassen.
  let swipe=null,pad=null;
  on(root,'pointerdown',(event)=>{pad=event.pointerType==='touch'&&event.target.closest('[data-dir]');swipe=view.swipe&&playing()&&event.target.closest('.sp-board-wrap')?{id:event.pointerId,x:event.clientX,y:event.clientY,cell:Number(event.target.closest('[data-cell]')?.dataset.cell??-1)}:null;});
  // In Echtzeit zählt schon das Aufsetzen und das Wischen selbst, nicht erst das Loslassen
  if(view.quick){
    on(root,'pointerdown',(event)=>{if(!pad)return;const t=pad;pad=null;if(!t.disabled){press(t);tapped=performance.now();}});
    on(document,'pointermove',(event)=>{if(!swipe||swipe.id!==event.pointerId)return;const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;swipe.x=event.clientX;swipe.y=event.clientY;change(()=>view.swipe(state,Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up',-1));});
  }
  on(document,'pointerup',(event)=>{
    if(pad){const t=pad;pad=null;if(!t.disabled&&document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-dir]')===t){press(t);tapped=performance.now();}return;}
    if(!swipe||swipe.id!==event.pointerId)return;const dx=event.clientX-swipe.x,dy=event.clientY-swipe.y,{cell}=swipe;swipe=null;if(!playing()||Math.max(Math.abs(dx),Math.abs(dy))<24)return;
    strokeEnd=performance.now();change(()=>view.swipe(state,Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up',cell));
  });
  on(root,'pointerdown',(event)=>{
    const cell=view.paint&&event.target.closest('[data-cell]'),wrap=q('.sp-board-wrap');stroke=null;if(!cell||!playing()||![0,2].includes(event.button))return;
    if(event.pointerType==='touch'&&wrap.scrollWidth>wrap.clientWidth+1)return;
    const i=Number(cell.dataset.cell),value=view.paint(state,i,event.button===2);if(!engine.begin(state,i,value))return;
    stroke={id:event.pointerId,value,at:i};event.target.releasePointerCapture?.(event.pointerId);view.repaint(cell,value);
  });
  on(root,'pointermove',(event)=>{
    if(!stroke||stroke.id!==event.pointerId)return;const cell=cellAt(event);if(!cell||!root.contains(cell))return;const i=Number(cell.dataset.cell);
    if(i!==stroke.at&&engine.stroke(state,i,stroke.value)){stroke.at=i;view.repaint(cell,stroke.value);}
  });
  const finishStroke=(event)=>{if(!stroke||stroke.id!==event.pointerId)return;stroke=null;strokeEnd=performance.now();change(()=>{engine.end(state);});q(`[data-cell="${state.selected}"]`)?.focus({preventScroll:true});};
  on(document,'pointerup',finishStroke);on(document,'pointercancel',finishStroke);on(document,'pointercancel',()=>{swipe=pad=null;});
  // Zweite Aktion auf einem Feld (Flagge): Rechtsklick oder langes Drücken. Das Loslassen danach zählt nicht mehr als Tippen.
  let hold=null,held=false,heldCell='',touch=false,tapAt=[0,0],finger=-1;const release=()=>{clearTimeout(hold);hold=null;};
  on(root,'contextmenu',(event)=>{const cell=event.target.closest('[data-cell]');if(!cell||!view.paint&&!view.alternate)return;event.preventDefault();if(view.alternate&&!touch&&playing())change(()=>view.alternate(state,Number(cell.dataset.cell)));});
  on(root,'pointerdown',(event)=>{
    release();held=false;touch=event.pointerType==='touch';const cell=view.alternate&&touch&&playing()&&event.target.closest('[data-cell]');if(!cell)return;const at=Number(cell.dataset.cell);
    hold=setTimeout(()=>{hold=null;if(!playing())return;held=true;heldCell=String(at);globalThis.navigator?.vibrate?.(15);change(()=>view.alternate(state,at));},420);tapAt=[event.clientX,event.clientY];finger=event.pointerId;
  });
  on(document,'pointermove',(event)=>{if(hold&&event.pointerId===finger&&Math.hypot(event.clientX-tapAt[0],event.clientY-tapAt[1])>10)release();});
  on(document,'pointerup',(event)=>{if(event.pointerId!==finger)return;release();if(held)tapped=performance.now();held=false;});on(document,'pointercancel',release);
  on(document,'visibilitychange',()=>{if(document.hidden&&playing()){state.paused=true;persist();render();}else syncTimer();});
  // Drehen oder Vergrößern kann ändern, ob das ganze Brett hineinpasst
  on(window,'resize',()=>{if(view.fit&&!setup&&root.firstElementChild.classList.contains('fit')!==fit()){render();showSelected();}});
  on(window,'pagehide',()=>{if(state){state.paused=true;persist();}});
  // Die Uhr läuft nur, solange gespielt wird.
  // Meldet der Takt eine Änderung (Schritt, zuklappende Karten), wird gezeichnet: nur das Brett, solange das Spiel läuft, sonst alles.
  let timer=null;
  function syncTimer(){const run=!dead&&playing()&&!document.hidden;if(run&&timer===null){last=performance.now();timer=setInterval(beat,view.pace||250);}else if(!run&&timer!==null){clearInterval(timer);timer=null;}}
  function beat(){
    const now=performance.now(),passed=Math.min(1000,now-last);last=now;if(dead||!playing()||document.hidden){syncTimer();return;}
    const mark=view.mark?.(state);if(view.tick(state,passed)){if(state.status!=='playing'){settle('playing',mark);return;}if(view.refresh)view.refresh(root,state,stats);else{persist();render();}}
    const clock=q('[data-clock]');if(clock)clock.textContent=formatTime(state.elapsedMs);if(now-lastSave>1500)persist();
  }
  frame();render();
  return {destroy(pause=true){dead=true;abort.abort();syncTimer();release();globalThis.Sound?.ambient(null);if(state){if(pause)state.paused=true;persist();}return {state,saveStatus,setup,draft};}};
}
