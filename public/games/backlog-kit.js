// Small helpers for the new backlog games; existing game renderers keep their controls.
'use strict';
window.BacklogKit=(()=>{
  const tx=I18n.content; // Textpaare (Deutsch, Englisch): einzige Umsetzung in /i18n.js
  function commands(id,getKit,allowed=()=>true){
    let fresh=socket.connected;
    const active=()=>session?.game===id;
    const render=()=>{if(active())getKit()?.render();};
    const gate=CardInteraction.gate(send,render,()=>{const S=getKit()?.S;return !!(active()&&fresh&&socket.connected&&S&&!S.gamePaused&&S.phase==='playing'&&allowed(S));});
    socket.on('disconnect',()=>{if(active()){fresh=false;gate.invalidate();render();}});
    socket.on('state',(S)=>{if(active()&&S.game===id){const reconnecting=!fresh;fresh=true;if(reconnecting)render();}});
    return {get busy(){return gate.busy;},run:(event,data)=>gate.run(event,data),
      refresh(){socket.disconnect();socket.connect();},
      blocked(S){return !fresh||!socket.connected||S.gamePaused||gate.busy;},
      // Zwischen zwei Blättern eines Matches geht es weiter, wenn der Host es sagt. Auch als watchDock eintragen: Er schaut vielleicht nur zu.
      next(S,action,label){return S.you?.isHost?`<button class="btn btn-brass" data-g="${action}" ${this.blocked(S)?'disabled':''}>${label}</button>`:'';},
      notice(){return `<div class="bg-feedback" role="status" aria-live="polite">${!fresh||!socket.connected?tx('Verbindung wird wiederhergestellt …','Reconnecting …'):gate.busy?tx('Warte auf Serverbestätigung …','Waiting for server confirmation …'):''}</div>${gate.error?`<p class="bg-error" role="alert">${esc(gate.error)}${gate.uncertain?` <button type="button" class="btn" data-g="refresh-state">${tx('Spielstand neu laden','Refresh game state')}</button>`:''}</p>`:''}`;}};
  }
  const playerName = (S, id) => S.players.find((player) => player.id === id)?.name;
  // Für HTML, immer escapt: name ersetzt auch einen leeren Namen durch „?“, nameOf nur einen fehlenden Spieler.
  const name = (S, id) => esc(playerName(S, id) || '?');
  const nameOf = (S, id) => esc(playerName(S, id) ?? '?');
  // Reiner Text für Stellen, die selbst escapen (Dialogtitel, openLook, textContent). Nie direkt in HTML einsetzen.
  const plainName = (S, id) => playerName(S, id) || '?';
  // Nachgeladene Spieldaten (Karten, Brett): Schlägt der Abruf fehl, sagt die Seite es, statt dauerhaft „Lade …“ zu zeigen.
  const loadData = (parts, ready) => Promise.all(parts).then((modules) => ready(...modules), (error) => {
    console.warn('Spieldaten nicht geladen', error);
    toast(tx('Die Spieldaten konnten nicht geladen werden. Bitte lade die Seite neu.', 'The game data could not be loaded. Please reload the page.'), true);
  });
  return {tx,commands,name,nameOf,plainName,loadData};
})();
