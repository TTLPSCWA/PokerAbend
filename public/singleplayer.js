// Bridge between the classic hub and isolated ESM game views. No sockets or public score submission.
'use strict';
window.Singleplayer=(()=>{
  const ids=['sudoku','2048','wellenwacht','snake','memory','minesweeper','nonogramm','sokoban','block-puzzle','solitaire','mahjong-solitaire','match-3','slot-arcade'],puzzles=['block-puzzle','solitaire'],campaigns={sudoku:'sudoku-view',nonogramm:'nonogramm-view',sokoban:'sokoban-view','match-3':'match3-view','mahjong-solitaire':'mahjong-view'},memory=new Map();let current=null,generation=0,pending=null;
  function leave(next=''){
    generation++;pending=null;
    if(current){memory.set(current.id,current.view.destroy(next!==current.id));current=null;}
  }
  async function mount(root,id){
    if(!ids.includes(id))return;const token=++generation;pending=id;
    try {
      const modulePath = id === 'slot-arcade' ? '/singleplayer/slots-runtime.js'
        : campaigns[id] ? '/singleplayer/logic-runtime.js'
        : id === 'wellenwacht' ? '/singleplayer/wellenwacht-runtime.js'
        : id === '2048' ? '/singleplayer/runtime.js'
          : puzzles.includes(id) ? '/singleplayer/puzzles-runtime.js' : '/singleplayer/collection-runtime.js';
      const [{mount},game]=await Promise.all([import(modulePath),campaigns[id]&&import(`/singleplayer/${campaigns[id]}.js`)]);
      if(token!==generation||!root.isConnected)return;
      const view=mount(root,id,memory.get(id),{tx:(de,en)=>I18n.content(de,en),esc,preferences:()=>UITheme.preferences(),calm:()=>motionOff(),recent:()=>markPlayed(id),card:(c,options)=>deckCard(c,options),createView:game?.createView}); // Karten im gewählten Blatt (games/kit.js)
      current={id,view};pending=null;
    }catch{if(token===generation){root.textContent=I18n.content('Das Spiel konnte nicht geladen werden. Bitte lade die Seite neu.','The game could not load. Please reload the page.');pending=null;}}
  }
  const hasSave=(id)=>{try{return ids.includes(id)&&!!localStorage.getItem(`poker:singleplayer:${id}`);}catch{return false;}};
  return {ids,mount,leave,hasSave,get active(){return current?.id||pending;}};
})();
