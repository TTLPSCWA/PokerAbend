// Memory-Ansicht: vier Motivwelten, umdrehende Karten, kurzer Blick am Anfang und wandernde Karten
import * as engine from './memory-logic.js';
import {motif,nameOf,BACKS} from './memory-art.js';
const SCENE={garden:null,sea:'meer',space:null,kitchen:'kamin'};
// Breite Raster stehen am Handy hochkant, damit die Karten groß genug bleiben
const narrow=()=>globalThis.matchMedia?.('(max-width:600px)').matches;
const columns=(s)=>narrow()?Math.min(s.w,s.cards.length/s.w):s.w;

export function createView({tx}){
  const CHAPTER={
    garden:[tx('Garten','Garden'),tx('Paare finden, von sechs bis 28 Karten.','Find pairs, from six to 28 cards.')],
    sea:[tx('Meer','Sea'),tx('Die Strömung zieht: Nach jedem dritten Fehlversuch tauschen zwei verdeckte Karten die Plätze.','Mind the current: after every third miss two covered cards swap places.')],
    space:[tx('Weltall','Space'),tx('Am Anfang siehst du alle Karten kurz. Danach zählen die Züge.','You see all cards briefly at the start. After that, moves count.')],
    kitchen:[tx('Küche','Kitchen'),tx('Hier gehören immer drei gleiche Karten zusammen.','Here three identical cards belong together.')],
  };
  const SIZE={easy:tx('Klein','Small'),normal:tx('Mittel','Medium'),hard:tx('Groß','Large'),large:tx('Sehr groß','Very large'),huge:tx('Riesig','Huge')};
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id).map((l)=>({...l,title:tx(...l.name)}))}));
  const sets=(s)=>s.cards.length/engine.group(s),found=(s)=>s.matched.filter(Boolean).length/engine.group(s);
  const shown=(s,i)=>s.matched[i]||s.opened.includes(i)||s.peekMs>0;
  function boardHTML(s,locked){
    const wrong=s.pendingMs>0;
    return `${s.peekMs>0?`<p class="mm-peek" role="status">${tx('Präg dir die Karten ein. Gleich drehen sie sich um.','Memorise the cards. They turn over in a moment.')}<i aria-hidden="true" style="--left:${(s.peekMs/engine.level(s).peek).toFixed(3)};animation-duration:${Math.round(s.peekMs)}ms${s.paused?';animation-play-state:paused':''}"></i></p>`:''}<div class="mm-field" data-world="${s.world}" style="--w:${s.w};--n:${Math.min(s.w,s.cards.length/s.w)}" role="group" aria-label="Memory" ${locked&&s.status==='playing'?'inert':''}>${s.cards.map((v,i)=>{const open=shown(s,i),state=s.matched[i]?` · ${tx('gefunden','found')}`:'';return `<button type="button" class="mm-card${open?' face':''}${s.matched[i]?' matched':''}${wrong&&s.opened.includes(i)?' miss':''}" data-cell="${i}" tabindex="${s.selected===i?0:-1}" aria-label="${tx('Karte','Card')} ${i+1}: ${open?tx(...nameOf(v))+state:tx('verdeckt','hidden')}">${open?motif(v):`<svg viewBox="0 0 64 64" aria-hidden="true">${BACKS[s.world]}</svg>`}</button>`;}).join('')}</div>`;
  }
  const preview=(l)=>`<span class="mm-plan" data-world="${l.chapter}" style="--w:${l.w}" aria-hidden="true">${'<i></i>'.repeat(l.w*l.h)}</span><span class="mm-size">${l.w*l.h} ${tx('Karten','cards')}${l.limit?` · ≤ ${l.limit}`:''}</span>`;
  const tone=(kind,freq,ms,vol,to=1)=>globalThis.Sound?.tone(`mm-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type:'sine',releaseLevel:.0005,releaseMs:ms},{game:'memory'});
  const worldSelect=(value)=>`<label>${tx('Motive','Motifs')}<select name="world">${engine.WORLDS.map((k)=>`<option value="${k}" ${k===value?'selected':''}>${CHAPTER[k][0]}</option>`).join('')}</select></label>`;
  const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const step=(s,dx,dy)=>{const n=columns(s),rows=s.cards.length/n,x=Math.max(0,Math.min(n-1,s.selected%n+dx)),y=Math.max(0,Math.min(rows-1,Math.floor(s.selected/n)+dy));return y*n+x;};
  const best=(e)=>e?.best?`<p>${tx('Beste Züge','Fewest moves')}: <b>${e.best.moves??'–'}</b> · ${tx('Bestzeit','Best time')}: <b>${e.best.timeMs===undefined?'–':`${Math.floor(e.best.timeMs/60000)}:${String(Math.floor(e.best.timeMs/1000)%60).padStart(2,'0')}`}</b></p>`:'';
  return {
    engine,chapters,boardHTML,preview,step,noHelp:true,pace:100,title:'Memory',
    rules:tx('Decke Karten auf und finde gleiche Bilder. Passen sie, bleiben sie offen. Passen sie nicht, drehen sie sich nach einer kurzen Denkpause wieder um, bis dahin geht keine weitere Karte auf. In der Küche gehören drei gleiche Karten zusammen. Im Meer tauschen nach jedem dritten Fehlversuch zwei verdeckte Karten die Plätze. Im Weltall siehst du am Anfang alles kurz offen. Manche Aufgaben haben eine Zuggrenze. Bedienung: tippen, oder mit Pfeiltasten wählen und mit Eingabe oder Leertaste aufdecken.','Turn over cards and find identical pictures. If they match they stay open. If not, they turn back after a short pause; until then no other card opens. In the kitchen three identical cards belong together. In the sea two covered cards swap places after every third miss. In space you see everything for a moment at the start. Some challenges have a move limit. Controls: tap, or choose with the arrow keys and turn over with Enter or Space.'),
    rating:tx('Jede gelöste Aufgabe gibt mindestens Bronze. Für Silber und Gold zählen die Züge.','Every solved challenge earns at least bronze. Silver and gold depend on the number of moves.'),
    legacy:(stats)=>Object.fromEntries(['easy','normal','hard'].flatMap((d)=>{const r=stats.records?.[d],ok=(v)=>Number.isFinite(v)&&v>=0;return r&&(ok(r.moves)||ok(r.timeMs))?[[`free-${d}`,{medal:0,runs:1,best:{...(ok(r.moves)?{moves:Math.round(r.moves)}:{}),...(ok(r.timeMs)?{timeMs:Math.round(r.timeMs)}:{})}}]]:[];})),
    scene:(s)=>SCENE[s.world],best:(s)=>({moves:s.moves,timeMs:s.elapsedMs}),untimed:(s)=>!s.timed,
    label:(s)=>{const l=engine.level(s);return l?`${CHAPTER[l.chapter][0]} ${l.number} · ${tx(...l.name)}`:`${tx('Freies Spiel','Free play')} · ${SIZE[s.size]}`;},
    metric:(s)=>{const l=engine.level(s);return `<span data-moves>${tx('Züge','Moves')}: <b>${s.moves}</b>${l?.limit?`/${l.limit}`:''}</span><span data-found>${engine.group(s)===3?tx('Drillinge','Triples'):tx('Paare','Pairs')}: <b>${found(s)}</b>/${sets(s)}</span>${l?`<span>${tx(`Gold bis ${l.gold}, Silber bis ${l.silver} Züge`,`Gold up to ${l.gold}, silver up to ${l.silver} moves`)}</span>`:''}`;},
    solved:()=>tx('Alles gefunden!','Everything found!'),
    note:(s)=>`${tx('Züge','Moves')}: ${s.moves} · ${tx('Fehlversuche','Misses')}: ${s.misses}`,
    lost:(s)=>({title:tx('Zuggrenze erreicht','Out of moves'),text:`${tx('Gefunden','Found')}: ${found(s)}/${sets(s)}. ${tx('Die Karten werden beim nächsten Versuch neu gemischt.','The cards are shuffled again for the next try.')}`}),
    again:(s)=>engine.create({size:s.size,world:s.world,timed:s.timed,seed:random()}),
    width:(s)=>columns(s),freeId:(s)=>`free-${s.size}`,
    formHTML:(draft,state,progress)=>{const own=state&&!state.level?state:null,size=draft.size||own?.size||'normal',clock=draft.timed||(own&&!own.timed?'off':'on');return `<label>${tx('Größe','Size')}<select name="size">${Object.entries(engine.SIZES).map(([k,[w,h]])=>`<option value="${k}" ${k===size?'selected':''}>${SIZE[k]} · ${w*h} ${tx('Karten','cards')}</option>`).join('')}</select></label>${worldSelect(draft.world||own?.world||'garden')}<label>${tx('Uhr','Clock')}<select name="timed"><option value="on" ${clock==='on'?'selected':''}>${tx('anzeigen','show')}</option><option value="off" ${clock==='off'?'selected':''}>${tx('ausblenden','hide')}</option></select></label>${best(progress.levels[`free-${size}`])}`;},
    free:(form,seed)=>({build:()=>engine.create({size:form.size,world:form.world,timed:form.timed!=='off',seed})}),
    level:(l)=>engine.create({level:l.id,seed:random()}),
    toolsHTML:(s,locked,button)=>`<div class="mm-found"><h2>${tx('Gefunden','Found')}</h2><p>${[...new Set(s.cards.filter((_,i)=>s.matched[i]))].map((v)=>`<span role="img" aria-label="${tx(...nameOf(v))}">${motif(v)}</span>`).join('')||tx('Noch nichts. Merk dir, was du aufdeckst.','Nothing yet. Remember what you turn over.')}</p></div><div class="sp-actions">${button('again',tx('Neu mischen','Shuffle again'),locked||!s.started)}</div>`,
    press:(s,i)=>engine.flip(s,i),
    action:(s,a)=>a==='again'?!!Object.assign(s,engine.create({level:s.level,size:s.size||undefined,world:s.world,timed:s.timed,seed:random()})):false,
    key:(s,event)=>[' ','Enter'].includes(event.key)&&event.target.closest('[data-cell]')?()=>engine.flip(s,s.selected):null,
    tick:engine.tick,mark:(s)=>({cards:[...s.cards],open:s.cards.map((_,i)=>shown(s,i)),found:found(s),misses:s.misses}),
    after(root,s,before,calm){
      const field=root.querySelector('.mm-field');if(!field||before.cards.length!==s.cards.length)return;const cell=(i)=>field.querySelector(`[data-cell="${i}"]`);
      const turned=s.cards.flatMap((_,i)=>shown(s,i)!==before.open[i]?[i]:[]),moved=s.cards.flatMap((v,i)=>v!==before.cards[i]?[i]:[]);
      if(found(s)>before.found)tone('match',523,190,.06,1.5);else if(s.misses>before.misses)tone('miss',240,170,.05,.75);else if(turned.length)tone('flip',360,60,.04,1.15);
      if(calm)return;
      for(const i of turned)cell(i)?.animate([{transform:'perspective(600px) rotateY(88deg) scale(1.06)'},{transform:'none'}],{duration:190,easing:'ease-out'});
      if(found(s)>before.found)field.querySelectorAll(`[data-cell="${s.selected}"],.matched`).forEach((el)=>{if(before.open[el.dataset.cell]&&s.cards[el.dataset.cell]!==s.cards[s.selected])return;if(s.cards[el.dataset.cell]===s.cards[s.selected])el.animate([{transform:'none'},{transform:'scale(1.1) rotate(-3deg)'},{transform:'scale(1.06) rotate(3deg)'},{transform:'none'}],{duration:320,delay:150,easing:'ease-in-out'});});
      if(moved.length===2){const [a,b]=moved.map((i)=>cell(i)),x=b.offsetLeft-a.offsetLeft,y=b.offsetTop-a.offsetTop;a.animate([{transform:`translate(${x}px,${y}px)`,zIndex:3},{transform:'none',zIndex:3}],{duration:620,delay:160,fill:'backwards',easing:'ease-in-out'});b.animate([{transform:`translate(${-x}px,${-y}px)`,zIndex:3},{transform:'none',zIndex:3}],{duration:620,delay:160,fill:'backwards',easing:'ease-in-out'});tone('drift',200,420,.05,1.4);}
    },
    celebrate(root){[0,120,240,360].forEach((d,i)=>setTimeout(()=>tone('home',[523,659,784,1047][i],200,.06),d));root.querySelectorAll('.mm-card').forEach((el,i)=>el.animate([{transform:'none'},{transform:'translateY(-10%)'},{transform:'none'}],{duration:340,delay:320+i*22,easing:'ease-out'}));},
  };
}
