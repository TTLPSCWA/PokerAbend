// Bridge between the classic hub and isolated ESM game views. No sockets or public score submission.
'use strict';
window.Singleplayer=(()=>{
  const ids=['sudoku','2048','wellenwacht','snake','memory','minesweeper','nonogramm','sokoban','block-puzzle','solitaire','mahjong-solitaire','match-3','slot-arcade'],campaigns={sudoku:'sudoku-view',nonogramm:'nonogramm-view',sokoban:'sokoban-view','match-3':'match3-view','mahjong-solitaire':'mahjong-view','2048':'2048-view',minesweeper:'minesweeper-view',memory:'memory-view',snake:'snake-view','block-puzzle':'blockpuzzle-view',solitaire:'solitaire-view'},memory=new Map();let current=null,generation=0,pending=null;
  function leave(next=''){
    generation++;pending=null;
    if(current){memory.set(current.id,current.view.destroy(next!==current.id));current=null;}
  }
  // level: Aus einem Link wie #solo/sudoku/sdk-easy-01. Das Spiel zeigt es auf seiner Startseite an und startet nichts von selbst.
  async function mount(root,id,level=''){
    if(!ids.includes(id))return;const token=++generation;pending=id;
    try {
      const modulePath = id === 'slot-arcade' ? '/singleplayer/slots-runtime.js'
        : id === 'wellenwacht' ? '/singleplayer/wellenwacht-runtime.js'
          : '/singleplayer/logic-runtime.js';
      const [{mount},game]=await Promise.all([import(modulePath),campaigns[id]&&import(`/singleplayer/${campaigns[id]}.js`)]);
      if(token!==generation||!root.isConnected)return;
      const view=mount(root,id,memory.get(id),{tx:(de,en)=>I18n.content(de,en),esc,preferences:()=>UITheme.preferences(),calm:()=>motionOff(),recent:()=>markPlayed(id),createView:game?.createView,level});
      current={id,view};pending=null;
    }catch{if(token===generation){root.textContent=I18n.content('Das Spiel konnte nicht geladen werden. Bitte lade die Seite neu.','The game could not load. Please reload the page.');pending=null;}}
  }
  async function challenges(root,games){
    try{const view=await import('/singleplayer/challenges-view.js');if(root.isConnected)view.show(root,{tx:(de,en)=>I18n.content(de,en),esc,games});}catch{root.remove();}
  }
  const hasSave=(id)=>{try{return ids.includes(id)&&!!localStorage.getItem(`poker:singleplayer:${id}`);}catch{return false;}};
  return {ids,mount,leave,challenges,hasSave,get active(){return current?.id||pending;}};
})();
