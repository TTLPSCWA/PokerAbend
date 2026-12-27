import * as number from './2048-logic.js';
import * as saves from './storage.js';
import {keepScroll} from './scroll.js';

// Oberfläche von 2048
export function mount(root,id,memory,ctx){
  const {tx}=ctx,abort=new AbortController(),storage=saves.openStorage(()=>localStorage);
  const loaded=memory?{state:memory.state,status:memory.saveStatus}:saves.load(storage,id,number.restore);
  let state=loaded.state,saveStatus=loaded.status,stats=saves.readStats(storage,id),setup=memory?.setup??!state,pointer=null;
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:abort.signal});
  const q=(s)=>root.querySelector(s);
  const button=(action,text,disabled=false,extra='')=>`<button type="button" class="btn btn-ghost" data-action="${action}" ${disabled?'disabled':''} ${extra}>${text}</button>`;
  function persist(){
    if(!state)return;saveStatus=saves.save(storage,id,state)?'saved':'unavailable';updateSave();
    stats.highscore=Math.max(Number.isSafeInteger(stats.highscore)&&stats.highscore>=0?stats.highscore:0,state.score);saves.writeStats(storage,id,{highscore:stats.highscore});
  }
  function updateSave(){const el=q('[data-save]');if(el)el.textContent=!state?tx('Private Spielstände in diesem Browser','Private saves in this browser'):saveStatus==='unavailable'?tx('Speichern nicht verfügbar – halte diesen Tab offen.','Saving unavailable — keep this tab open.'):tx('Automatisch in diesem Browser gespeichert','Automatically saved in this browser');}
  function rules(){
    return tx('Schiebe alle Kacheln mit Pfeiltasten, WASD, den Richtungstasten unten oder einer Wischgeste. Gleiche benachbarte Werte verbinden sich einmal pro Zug. Nur nach einer Veränderung erscheint eine neue 2 oder 4. Erreiche 2048 und spiele bei Bedarf weiter. Rückgängig nimmt auch die neue Kachel zurück.','Slide all tiles using arrow keys, WASD, the direction buttons below or a swipe. Equal adjacent values merge once per move. A new 2 or 4 appears only after a changed board. Reach 2048 and continue if you wish. Undo also removes the spawned tile.');
  }
  function frame(){
    root.innerHTML=`<section class="singleplayer solo-${id}" aria-label="2048" data-solo="${id}"><header class="sp-heading"><div><a href="#spiele/einzelspieler">← ${tx('Einzelspieler','Single player')}</a><p class="eyebrow">${tx('Dein Spiel. Dein Tempo.','Your game. Your pace.')}</p><h1>2048</h1></div><span class="sp-private">${tx('Lokal · nur für dich','Local · just for you')}</span></header><div class="sp-common"><span data-save class="sp-save" role="status"></span><div class="sp-actions">${button('pause',tx('Pause','Pause'),!state)}${button('new',tx('Neues Spiel','New game'))}</div></div><div data-content></div><details class="sp-details"><summary>${tx('Regeln & Bedienung','Rules & controls')}</summary><p>${rules()}</p></details><details class="sp-details"><summary>${tx('Einstellungen','Settings')}</summary><div class="sp-settings">${ctx.preferences()}</div><p>${tx('Die gemeinsamen Anzeigeeinstellungen gelten auch hier. Die neuen Spiele verwenden keine eigenen Töne.','Shared display preferences apply here too. The new games have no custom sounds.')}</p></details><p class="sp-footnote">${tx('Spielstände und Bestleistungen bleiben in diesem Browser. Keine öffentliche Rangliste. Beim Verlassen oder im Hintergrund pausiert das Spiel.','Saves and personal bests stay in this browser. No public leaderboard. Leaving or hiding the tab pauses the game.')}</p></section>`;
    updateSave();
  }
  function render(){keepScroll(paintPage);}
  function paintPage(){
    const focus=document.activeElement?.closest('[data-action],[data-dir]');const focusSelector=focus?.hasAttribute('data-action')?`[data-action="${focus.dataset.action}"]`:null;
    if(setup){renderSetup();return;}
    q('[data-content]').innerHTML=numberHTML();
    const pause=q('[data-action="pause"]');pause.disabled=!state||state.status!=='playing';pause.textContent=state.paused?tx('Fortsetzen','Resume'):tx('Pause','Pause');
    if(focusSelector)q(focusSelector)?.focus({preventScroll:true});
  }
  function renderSetup(){
    const warning=saveStatus==='corrupt'?tx('Der gespeicherte Spielstand ist beschädigt. Du kannst ein neues Spiel starten.','The saved game is damaged. You can start a new game.'):saveStatus==='version'?tx('Dieser Spielstand hat eine andere Version. Er wird erst beim Start eines neuen Spiels ersetzt.','This save uses a different version. It is replaced only when you start a new game.'):saveStatus==='unavailable'?tx('Browserspeicher ist gesperrt. Spielen ist möglich, Speichern derzeit nicht.','Browser storage is blocked. You can play, but saving is unavailable.'):'';
    q('[data-content]').innerHTML=`<div class="sp-setup"><div class="sp-emblem" aria-hidden="true">2 → 2048</div><h2>${tx('Bereit für eine Runde?','Ready for a round?')}</h2><p>${tx('Aus kleinen Zahlen wird ein großer Plan.','Small numbers. Big plans.')}</p>${warning?`<p class="error" role="status">${warning}</p>`:''}${state?`<p>${tx('Dein bisheriges Spiel bleibt bis zum Neustart erhalten.','Your current game stays saved until you start a new one.')}</p>${button('cancel-new',tx('Vorhandenes Spiel fortsetzen','Continue existing game'))}`:''}<form data-setup><button class="btn btn-brass" type="submit">${tx('Neues Spiel starten','Start new game')}</button></form></div>`;
    q('[data-action="pause"]').disabled=true;
  }
  const pausedHTML=()=>state.paused&&state.status==='playing'?`<div class="sp-paused"><h2>${tx('Spiel pausiert','Game paused')}</h2><p>${tx('Dein Fortschritt wartet auf dich.','Your progress is waiting for you.')}</p>${button('pause',tx('Fortsetzen','Resume'))}</div>`:'';
  function numberHTML(){
    const s=state;return `<div class="sp-metrics"><span>${tx('Punkte','Score')} <b>${s.score}</b></span><span>${tx('Bestwert','Personal best')} <b>${Math.max(Number.isSafeInteger(stats.highscore)?stats.highscore:0,s.score)}</b></span></div><div class="number-stage"><div class="sp-board-wrap"><div class="number-grid" tabindex="0" role="group" aria-label="${tx('2048-Spielfeld; Pfeiltasten oder wischen','2048 board; arrow keys or swipe')}" ${s.paused?'inert':''}>${s.board.map((n,i)=>`<div class="number-tile ${n?'filled':''}" data-value="${n}" data-number="${i}" style="--tile-tone:${n?Math.min(78,22+Math.log2(n)*4):15}%" aria-label="${tx('Feld','Cell')} ${i+1}: ${n||tx('leer','empty')}">${n||''}</div>`).join('')}</div>${pausedHTML()}</div><div class="number-controls"><p>${tx('Pfeiltasten · WASD · Wischen','Arrow keys · WASD · Swipe')}</p><div class="number-pad">${['up','left','down','right'].map((d)=>`<button type="button" class="btn btn-ghost" data-dir="${d}" aria-label="${({up:tx('Oben','Up'),down:tx('Unten','Down'),left:tx('Links','Left'),right:tx('Rechts','Right')})[d]}" ${s.paused||s.status!=='playing'?'disabled':''}>${({up:'↑',left:'←',down:'↓',right:'→'})[d]}</button>`).join('')}</div>${button('undo',tx('Zurück','Undo'),s.paused&&s.status==='playing'||!s.undo.length)}${s.status!=='playing'?`<div class="sp-result" role="status"><h2>${s.status==='won'?tx('2048 erreicht!','2048 reached!'):tx('Keine Züge mehr','No moves left')}</h2>${s.status==='won'?button('continue',tx('Weiterspielen','Keep playing')):''}${button('new',tx('Neues Spiel','New game'))}</div>`:''}</div></div>`;
  }
  function change(fn){if(!state||setup)return;const result=fn();if(result===false)return;persist();render();}
  function togglePause(){if(!state||setup||state.status!=='playing')return;state.paused=!state.paused;persist();render();}
  on(root,'submit',(event)=>{if(!event.target.matches('[data-setup]'))return;event.preventDefault();const seed=crypto.getRandomValues(new Uint32Array(1))[0];state=number.create({seed});setup=false;ctx.recent();persist();render();});
  on(root,'click',(event)=>{
    const dir=event.target.closest('[data-dir]');if(dir){playNumber(dir.dataset.dir);return;}
    const b=event.target.closest('[data-action]');if(!b)return;const action=b.dataset.action;
    if(action==='new'){if(state&&!state.paused){state.paused=true;persist();}setup=true;render();return;}
    if(action==='cancel-new'){setup=false;if(state.status==='playing')state.paused=false;persist();render();return;}
    if(action==='pause'){togglePause();return;}
    if(!state||setup)return;
    if(action==='undo')change(()=>{if(state.status!=='playing')state.paused=false;return number.undo(state);});
    else if(action==='continue')change(()=>{state.paused=false;return number.continueGame(state);});
  });
  function playNumber(dir){if(setup||!state)return;const result=number.move(state,dir);if(!result.changed){persist();render();return;}persist();render();const grid=q('.number-grid');grid?.focus({preventScroll:true});if(!ctx.calm()){
    for(const motion of result.motions){if(motion.from===motion.to)continue;const tile=q(`[data-number="${motion.to}"]`);if(!tile)continue;const w=tile.getBoundingClientRect().width+8;tile.animate([{transform:`translate(${(motion.from%4-motion.to%4)*w}px,${(Math.floor(motion.from/4)-Math.floor(motion.to/4))*w}px)`},{transform:'translate(0,0)'}],{duration:130,easing:'ease-out'});}
    q(`[data-number="${result.spawned}"]`)?.animate([{transform:'scale(.6)',opacity:.3},{transform:'scale(1)',opacity:1}],{duration:160});
  }}
  on(root,'keydown',(event)=>{
    if(!state||setup||state.paused||event.target.closest('input,select,textarea,summary,.sp-settings')||event.ctrlKey||event.metaKey||event.altKey)return;
    const dirs={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'};
    // Ein Zug gilt je Tastendruck einmal
    if(dirs[event.key]){event.preventDefault();if(!event.repeat)playNumber(dirs[event.key]);return;}
  });
  on(root,'pointerdown',(e)=>{if(e.target.closest('.number-grid'))pointer={x:e.clientX,y:e.clientY,id:e.pointerId};});
  on(root,'pointerup',(e)=>{if(!pointer||pointer.id!==e.pointerId)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;pointer=null;if(Math.max(Math.abs(dx),Math.abs(dy))>=25)playNumber(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');});
  on(root,'pointercancel',()=>{pointer=null;});
  on(document,'visibilitychange',()=>{if(document.hidden&&state&&!setup&&!state.paused){state.paused=true;persist();render();}});
  on(window,'pagehide',()=>{if(state){state.paused=true;persist();}});
  frame();render();
  return {destroy(pause=true){abort.abort();if(state){if(pause)state.paused=true;persist();}return {state,saveStatus,setup};}};
}
