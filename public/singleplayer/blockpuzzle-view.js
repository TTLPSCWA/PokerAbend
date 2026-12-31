// Block-Puzzle-Ansicht: fünf Materialien, Ziehen und Ablegen mit Vorschau, Räumen als Welle, Ziele und Begründungen
import * as engine from './blockpuzzle-logic.js';
import {recordFor,withRecord} from './storage.js';
import {floatAt} from './campaign-ui.js';
const {SHAPES,GEM,STONE,CRACKED}=engine;
const SCENE={wood:'kamin',tile:null,glass:'stadtregen',stone:null,metal:'kamin'},LOOK={easy:'wood',normal:'tile',hard:'metal'};
const RIM='<svg class="bp-gem" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4 34 15 20 37 6 15Z" fill="#7ff0ff" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><path d="M6 15h28M20 4l-7 11 7 22 7-22Z" fill="none" stroke="#1b6d8c" stroke-width="1.8" stroke-linejoin="round"/></svg>';
const CRACK='<svg class="bp-crack" viewBox="0 0 40 40" aria-hidden="true"><path d="m21 2-5 11 7 6-9 8 5 11M16 13 5 17M23 19l12-4M14 27l-8 7" fill="none" stroke="#1d1f24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const tone=(kind,freq,ms,vol,to=1,type='triangle')=>globalThis.Sound?.tone(`bp-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type,releaseLevel:.0005,releaseMs:ms},{game:'block-puzzle'});

export function createView({tx}){
  const CHAPTER={
    wood:[tx('Holzwerkstatt','Wood workshop'),tx('Reihen und Punkte, zum Einspielen.','Lines and points to warm up.')],
    tile:[tx('Fliesenhaus','Tile house'),tx('Räume alle Kristalle. Ein Kristall verschwindet mit seiner Reihe oder Spalte.','Clear all crystals. A crystal disappears with its row or column.')],
    glass:[tx('Glashütte','Glassworks'),tx('Hier zählen mehrere Linien auf einmal oder Züge, die nacheinander räumen.','Several lines at once or clears in a row count here.')],
    stone:[tx('Steinbruch','Quarry'),tx('Steine zerfallen erst, wenn ihre Linie zum zweiten Mal geräumt wird.','Stones only crumble when their line is cleared a second time.')],
    metal:[tx('Schmiede','Forge'),tx('Große Formen auf engem Raum.','Large shapes in tight spaces.')],
  };
  const NAMES={easy:tx('Leicht · 10×10, kleine Formen','Easy · 10×10, small shapes'),normal:tx('Mittel · 10×10, alle Formen','Medium · 10×10, all shapes'),hard:tx('Schwer · 8×8, große Formen','Hard · 8×8, large shapes')};
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id).map((l)=>({...l,title:tx(...l.name)}))}));
  const lines=(n)=>I18n.count(n,'Linien','line|lines'),shapes=(n)=>I18n.count(n,'Formen','shape|shapes');
  const goalText=(g)=>({lines:()=>tx(`${g.need} Linien räumen`,`Clear ${g.need} lines`),score:()=>tx(`${g.need} Punkte erreichen`,`Reach a score of ${g.need}`),gems:()=>tx(`Alle ${g.need} Kristalle räumen`,`Clear all ${g.need} crystals`),stones:()=>tx(`Alle ${g.need} Steine brechen`,`Break all ${g.need} stones`),multi:()=>g.need>1?tx(`${g.need}-mal mindestens ${g.k} Linien zugleich`,`Clear at least ${g.k} lines at once, ${g.need} times`):tx(`${g.k} Linien zugleich räumen`,`Clear ${g.k} lines at once`),chain:()=>tx(`Mit ${g.need} Formen hintereinander räumen`,`Clear with ${g.need} shapes in a row`)})[g.kind]();
  const mark=(g)=>({lines:`${g.need} ▭`,score:`★ ${g.need}`,gems:`◆ ${g.need}`,stones:`⬢ ${g.need}`,multi:`${g.need} × ${g.k}▭`,chain:`${g.need} ⇉`})[g.kind];
  // picked: gewählte Form, at: Feld ihrer linken oberen Ecke. Beides gehört nicht in den Spielstand.
  let picked=null,at=null,chosen=null,api=null;
  const look=(s)=>s.look||engine.level(s)?.chapter||LOOK[s.difficulty];
  const clamp=(s,id,row,col)=>{const n=engine.size(s),e=engine.extent(id);return Math.max(0,Math.min(n-e.rows,row))*n+Math.max(0,Math.min(n-e.cols,col));};
  const kind=(v)=>!v?tx('frei','empty'):v===GEM?tx('Kristall','crystal'):v===STONE?tx('Stein','stone'):v===CRACKED?tx('gesprungener Stein','cracked stone'):tx('belegt','filled');
  const cellClass=(v)=>!v?'':v===GEM?' full gem':v===STONE?' full rock':v===CRACKED?' full rock cracked':' full';
  const inner=(v)=>v===GEM?RIM:v===CRACKED?CRACK:'';
  const shapeHTML=(id)=>{const e=engine.extent(id),set=new Set(SHAPES[id].map(([r,c])=>r*e.cols+c));return `<span class="bp-shape" style="--cols:${e.cols};--rows:${e.rows}">${Array.from({length:e.rows*e.cols},(_,k)=>`<i${set.has(k)?` class="full" data-c="${engine.colorOf(id)}"`:''}></i>`).join('')}</span>`;};
  // Vorschau: Felder der Form und die Linien, die damit voll würden
  function ghost(s){
    if(picked===null||at===null||s.pieces[picked]===null)return null;const n=engine.size(s),id=s.pieces[picked],row=Math.floor(at/n),col=at%n,ok=engine.canPlace(s,id,row,col);
    return {ok,id,row,col,cells:SHAPES[id].map(([r,c])=>(row+r)*n+col+c),clear:ok?engine.outcome(s,id,row,col).clear:[]};
  }
  function paintGhost(root,s){
    const g=ghost(s),cells=new Set(g?.cells),clear=new Set(g?.clear);
    root.querySelectorAll('.bp-cell').forEach((el,i)=>{el.classList.toggle('ghost',cells.has(i)&&g.ok);el.classList.toggle('bad',cells.has(i)&&!g.ok);el.classList.toggle('will',clear.has(i)&&!cells.has(i));if(cells.has(i)&&g.ok)el.style.setProperty('--ghost',`var(--c${engine.colorOf(g.id)})`);});
  }
  function boardHTML(s,locked){
    const n=engine.size(s),t=s.tip,off=locked&&s.status==='playing';chosen=s.look;if(picked!==null&&s.pieces[picked]===null)picked=null;
    const tip=new Set(t?.stage===2&&s.pieces[t.piece]!==null?SHAPES[s.pieces[t.piece]].map(([r,c])=>(t.row+r)*n+t.col+c):[]);
    const cells=s.grid.map((v,i)=>`<div role="button" class="bp-cell${cellClass(v)}${tip.has(i)?' tip-cell':''}" data-cell="${i}"${v>0&&v<CRACKED?` data-c="${v}"`:''} tabindex="${s.selected===i&&!off?0:-1}" aria-label="${tx('Zeile','Row')} ${Math.floor(i/n)+1}, ${tx('Spalte','column')} ${i%n+1}: ${kind(v)}">${inner(v)}</div>`).join('');
    const tray=s.pieces.map((id,i)=>{if(id===null)return '<div class="bp-piece used" aria-hidden="true"></div>';const fits=engine.fitsAnywhere(s,id);return `<button type="button" class="bp-piece${fits?'':' stuck'}${t?.piece===i?' tip-cell':''}" data-action="piece-${i}" data-piece="${i}" aria-pressed="${picked===i}" aria-label="${tx('Form','Shape')} ${i+1}, ${SHAPES[id].length} ${tx('Felder','cells')}${fits?'':`, ${tx('passt nirgends','fits nowhere')}`}">${shapeHTML(id)}</button>`;}).join('');
    return `<div class="bp-world" data-look="${look(s)}" ${off?'inert':''}><div class="bp-board" style="--n:${n}" role="group" aria-label="${tx('Spielfeld','Board')}, ${n} × ${n}">${cells}</div><div class="bp-tray" role="group" aria-label="${tx('Angebotene Formen','Offered shapes')}">${tray}</div></div>`;
  }
  function preview(l){const k=9;return `<svg class="bp-plan" viewBox="0 0 ${l.size*k+1} ${l.size*k+1}" aria-hidden="true"><rect width="100%" height="100%" rx="5" fill="#0004"/>${l.start.map((v,i)=>v?`<rect x="${i%l.size*k+1}" y="${Math.floor(i/l.size)*k+1}" width="8" height="8" rx="2" fill="${v===GEM?'#7ff0ff':v===STONE?'#aab0ba':'#e2a75c'}"/>`:'').join('')}</svg><span class="bp-mark">${mark(l.goal)}</span>`;}
  function tipText(s,t){
    if(t.stage===1)return tx('Die markierte Form solltest du als Nächste setzen. Siehst du, wo sie am meisten bringt?','Place the marked shape next. Can you see where it helps most?');
    const spot=`${tx('Zeile','Row')} ${t.row+1}, ${tx('Spalte','column')} ${t.col+1}`;
    const why=t.gems?tx('Dort nimmt sie einen Kristall mit.','There it takes a crystal along.'):t.stones?tx('Dort trifft sie einen Stein.','There it hits a stone.'):t.lines?`${tx('Dort räumt sie','There it clears')}: ${lines(t.lines)}.`:tx('Dort bleibt am meisten zusammenhängender Platz für die nächsten Formen.','There it leaves the most connected space for the next shapes.');
    return `${tx('Der markierte Platz passt','The marked spot fits')} (${spot}). ${why}`;
  }
  const best=(s,stats)=>{const v=recordFor(stats,{difficulty:s.difficulty}).score;return Number.isSafeInteger(v)&&v>0?v:0;};
  const goalHTML=(s)=>{const g=engine.level(s)?.goal;if(!g)return '';const {have,need}=engine.toGoal(s);return `<span class="bp-target" data-goal><b>${goalText(g)}</b> ${have}/${need}<i class="cp-bar" aria-hidden="true"><i style="width:${100*have/need}%"></i></i></span>`;};
  const known=(v)=>engine.LOOKS.includes(v)?v:null,random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const lookSelect=(value,shown=value)=>`<label class="bp-material">${tx('Material','Material')}<select name="look"><option value="">${tx('Passend zum Kapitel','Matching the chapter')}</option>${engine.LOOKS.map((k)=>`<option value="${k}" ${k===value?'selected':''}>${CHAPTER[k][0]}</option>`).join('')}</select>${shown?`<span class="bp-probe" data-look="${shown}" aria-hidden="true">${[1,2,3,4,5,6].map((c)=>`<i class="full" data-c="${c}"></i>`).join('')}</span>`:''}</label>`;
  const make=(options,style=chosen)=>{picked=at=null;return Object.assign(engine.create(options),{look:style});};
  const undoText=(s)=>`${tx('Zug zurück','Undo move')}${s.level&&!s.training?` (${engine.UNDOS-s.undone})`:''}`;
  function choose(s,i){if(s.pieces[i]===null)return false;picked=picked===i?null:i;at=picked===null?null:clamp(s,s.pieces[picked],Math.floor(s.selected/engine.size(s)),s.selected%engine.size(s));}
  function put(s){const g=ghost(s);if(!g?.ok)return false;const i=picked;picked=at=null;return engine.place(s,i,g.row,g.col);}
  function press(s,i){
    const n=engine.size(s);if(picked===null){picked=s.pieces.findIndex((p)=>p!==null);at=null;}
    const spot=clamp(s,s.pieces[picked],Math.floor(i/n),i%n);s.selected=i;if(spot===at&&put(s))return true;at=spot;
  }
  return {
    engine,chapters,tipText,boardHTML,preview,title:tx('Block-Puzzle','Block puzzle'),
    words:{reveal:tx('Form setzen lassen','Place it for me'),direct:(n)=>tx(`davon <b>${n}</b> zum Setzen`,`<b>${n}</b> can place it`),used:tx('gesetzt','placed'),none:tx('Keine der Formen passt noch.','None of the shapes fits any more.')},
    rules:tx('Setze die drei angebotenen Formen auf das Raster. Gedreht wird nicht. Eine volle Reihe oder Spalte verschwindet. Mehrere Linien auf einmal geben deutlich mehr Punkte, und wer mit jeder Form räumt, bekommt einen Bonus. Danach kommen drei neue Formen. Steine brauchen zwei Räumungen, Kristalle eine. Schluss ist, wenn keine Form mehr passt. Bedienung: Form auf das Feld ziehen. Oder Form antippen, Feld antippen und zum Setzen noch einmal tippen. Tasten: 1 bis 3 wählt die Form, Pfeile bewegen sie, Eingabe setzt, Z nimmt zurück, H fragt nach einem Denkanstoß.','Place the three offered shapes on the grid. Shapes do not rotate. A full row or column disappears. Several lines at once score much more, and clearing with every shape earns a bonus. Then three new shapes arrive. Stones need two clears, crystals one. The game ends when no shape fits. Controls: drag a shape onto the board. Or tap a shape, tap a cell and tap again to place it. Keys: 1 to 3 choose the shape, arrows move it, Enter places it, Z takes back, H asks for a nudge.'),
    rating:tx('In Aufgaben zählt, wie wenige Formen du brauchst. Hinweise deckeln bei Silber, eine gesetzte Form bei Bronze. Drei Rücknahmen sind erlaubt.','Challenges count how few shapes you need. Hints cap at silver, a shape placed for you at bronze. Three undos are allowed.'),
    scene:(s)=>SCENE[look(s)],best:(s)=>({score:s.score,placed:s.placed,timeMs:s.elapsedMs}),
    label:(s)=>{const l=engine.level(s);return l?`${CHAPTER[l.chapter][0]} ${l.number} · ${tx(...l.name)}`:NAMES[s.difficulty];},
    metric(s,stats){const l=engine.level(s);return `${goalHTML(s)}${l?.goal.kind==='score'?'':`<span>${tx('Punkte','Score')}: <b data-score>${s.score}</b></span>`}<span data-placed>${tx('Formen','Shapes')}: <b>${s.placed}</b>${l?.limit?`/${l.limit}`:''}</span>${l?`<span>${tx('Gold bis','Gold up to')} ${l.gold}, ${tx('Silber bis','silver up to')} ${l.silver}</span>`:`<span data-best>${tx('Bestwert','Personal best')}: <b>${Math.max(best(s,stats),s.score)}</b></span>`}`;},
    highscore:(s,stats)=>s.level||s.training||s.score<=best(s,stats)?null:{...stats,...withRecord(stats,{difficulty:s.difficulty},{...recordFor(stats,{difficulty:s.difficulty}),score:s.score})},
    solved:(s)=>`${tx('Geschafft','Done')}: ${goalText(engine.level(s).goal)}`,
    note:(s)=>`${tx('Punkte','Score')}: ${s.score} · ${shapes(s.placed)}${s.hints?` · ${tx('Hinweise','Hints')}: ${s.hints}`:''}${s.undone?` · ${tx('Zurückgenommen','Taken back')}: ${s.undone}`:''}`,
    lost(s){const l=engine.level(s);if(!l)return {title:tx('Keine Form passt mehr','No shape fits any more'),text:`${tx('Punkte','Score')}: ${s.score} · ${tx('Linien','Lines')}: ${s.lines}`};const {have,need}=engine.toGoal(s);return {title:l.limit&&s.placed>=l.limit?tx('Keine Formen mehr übrig','No shapes left'):tx('Keine Form passt mehr','No shape fits any more'),text:`${goalText(l.goal)}: ${have}/${need}`};},
    extras:(s,button)=>s.status==='lost'&&engine.undosLeft(s)?button('undo',undoText(s)):'',
    again:(s)=>make({difficulty:s.difficulty,seed:random(),training:s.training},s.look),
    width:(s)=>engine.size(s),freeId:(s)=>`free-${s.difficulty}`,
    formHTML:(draft,state,progress,stats)=>{const d=draft.difficulty||(state&&!state.level?state.difficulty:'normal');return `<label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label>${lookSelect(draft.look??state?.look)}<p>${tx('Endlos, bis nichts mehr passt.','Endless until nothing fits.')} ${tx('Bestwert','Personal best')}: <b>${best({difficulty:d},stats)}</b></p>`;},
    free:(form,seed,training)=>({build:()=>make({difficulty:form.difficulty,seed,training},known(form.look))}),
    level:(l,training)=>make({level:l.id,seed:random(),training}),
    toolsHTML:(s,locked,button)=>`<div class="sp-actions">${button('undo',undoText(s),locked||!engine.undosLeft(s))}</div>${lookSelect(s.look,look(s))}`,
    changed:(s,t)=>t.name==='look'&&(s.look=known(t.value),true),
    press,action:(s,a)=>a.startsWith('piece-')?choose(s,Number(a.at(-1))):false,
    key(s,event){
      const k=event.key.toLowerCase();if(['1','2','3'].includes(k))return ()=>choose(s,Number(k)-1);
      if((k==='enter'||k===' ')&&event.target.closest('.bp-cell'))return ()=>press(s,s.selected);
      return k==='z'?()=>{picked=at=null;return engine.undo(s);}:null;
    },
    tick:engine.tick,mark:(s)=>({grid:s.grid,placed:s.placed,score:s.score,pieces:[...s.pieces],combo:s.combo}),
    painted(root,s){
      // Beim Weg mit den Pfeiltasten folgt die Form dem Feld
      if(picked!==null&&s.pieces[picked]!==null&&root.ownerDocument.activeElement?.closest('.bp-cell'))at=clamp(s,s.pieces[picked],Math.floor(s.selected/engine.size(s)),s.selected%engine.size(s));
      paintGhost(root,s);
    },
    // Ziehen: Die Form schwebt über dem Finger, damit man sie sieht. Das Raster zeigt den nächsten Platz, auf den sie passt.
    bind({root,on,change,state,playing,drop}){
      api={root,state};let drag=null;
      const near=(s,id,x,y)=>{
        const board=root.querySelector('.bp-board'),cell=board.firstElementChild.getBoundingClientRect(),step=board.children[1].getBoundingClientRect().left-cell.left,n=engine.size(s),e=engine.extent(id);
        const col=(x-cell.left)/step-e.cols/2,row=(y-cell.top)/step-e.rows/2;if(col<-1.2||row<-1.2||col>n-e.cols+1.2||row>n-e.rows+1.2)return null;
        // Passt der genaue Platz nicht, zieht ein freier Nachbar im Umkreis von einem Feld die Form an
        let spot=clamp(s,id,Math.round(row),Math.round(col)),far=Infinity;const r0=Math.round(row),c0=Math.round(col);if(engine.canPlace(s,id,r0,c0))return r0*n+c0;
        for(let r=r0-1;r<=r0+1;r++)for(let c=c0-1;c<=c0+1;c++){const d=Math.hypot(r-row,c-col);if(d<far&&d<1.15&&engine.canPlace(s,id,r,c)){far=d;spot=r*n+c;}}return spot;
      };
      const end=(place)=>{if(!drag)return;const d=drag;drag=null;d.el?.remove();root.querySelector('.bp-tray .lifted')?.classList.remove('lifted');if(!d.el)return;drop();change(()=>{if(place&&at!==null&&ghost(state())?.ok)return put(state());picked=at=null;});};
      on(root,'pointerdown',(event)=>{
        const t=event.target.closest('.bp-piece[data-piece]');if(!t||!playing()||event.button)return;if(t.hasPointerCapture(event.pointerId))t.releasePointerCapture(event.pointerId);
        drag={id:event.pointerId,piece:Number(t.dataset.piece),x:event.clientX,y:event.clientY,touch:event.pointerType!=='mouse',el:null};
      });
      on(root.ownerDocument,'pointermove',(event)=>{
        const s=state();
        if(!drag){// Ohne Ziehen folgt die Vorschau der Maus
          if(event.pointerType!=='mouse'||picked===null||!playing())return;const c=event.target.closest?.('.bp-cell');if(!c||!root.contains(c))return;const n=engine.size(s),i=Number(c.dataset.cell),spot=clamp(s,s.pieces[picked],Math.floor(i/n),i%n);if(spot!==at){at=spot;paintGhost(root,s);}return;
        }
        if(event.pointerId!==drag.id)return;if(!playing()){end(false);return;}
        const id=s.pieces[drag.piece];
        if(!drag.el){
          if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)<6)return;
          picked=drag.piece;const cell=root.querySelector('.bp-cell').getBoundingClientRect().width,el=root.ownerDocument.createElement('div');el.className='bp-float';el.style.setProperty('--cell',`${cell}px`);el.innerHTML=shapeHTML(id);floatAt(root.querySelector('.bp-world'),el,0,0);drag.el=el;root.querySelector(`[data-piece="${drag.piece}"]`)?.classList.add('lifted');tone('lift',330,40,.03);
        }
        const x=event.clientX,y=event.clientY-(drag.touch?engine.extent(id).rows*drag.el.firstElementChild.getBoundingClientRect().height/engine.extent(id).rows/2+34:0);
        drag.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;const spot=near(s,id,x,y);if(spot!==at){at=spot;paintGhost(root,s);}
      });
      on(root.ownerDocument,'pointerup',(event)=>{if(drag?.id===event.pointerId)end(true);});on(root.ownerDocument,'pointercancel',(event)=>{if(drag?.id===event.pointerId)end(false);});
    },
    // Gesetzte Felder federn ein, geräumte lösen sich von der Mitte des Zugs aus auf
    after(root,s,before,calm){
      if(s.placed!==before.placed+1)return;const n=engine.size(s),gone=s.lastCleared,fresh=before.pieces.flatMap((id,i)=>id!==null&&s.pieces[i]!==id?[id]:[])[0],gain=s.score-before.score,lined=gone.length>0;
      if(lined)tone('clear',300+Math.min(6,s.combo)*55,190,.07,1.5);else tone('put',190,70,.05,.8);
      if(calm)return;const board=root.querySelector('.bp-board'),cell=(i)=>board?.children[i];if(!board)return;
      if(before.pieces.filter((p)=>p!==null).length===1)root.querySelectorAll('.bp-piece').forEach((el,i)=>el.animate([{transform:'translateY(40%) scale(.7)',opacity:0},{transform:'none',opacity:1}],{duration:220,delay:i*50,fill:'backwards',easing:'ease-out'}));
      s.grid.forEach((v,i)=>{if(v&&!before.grid[i])cell(i).animate([{transform:'scale(.72)'},{transform:'scale(1.07)',offset:.6},{transform:'none'}],{duration:180,easing:'ease-out'});});
      if(!lined)return;
      const cx=gone.reduce((a,i)=>a+i%n,0)/gone.length,cy=gone.reduce((a,i)=>a+Math.floor(i/n),0)/gone.length;
      for(const i of gone){const v=before.grid[i]||engine.colorOf(fresh??0),el=document.createElement('span');el.className=`bp-cell bp-dust${cellClass(v)}`;if(v<CRACKED)el.dataset.c=v;el.innerHTML=inner(v);el.setAttribute('aria-hidden','true');el.style.gridArea=`${Math.floor(i/n)+1}/${i%n+1}`;board.append(el);
        el.animate([{transform:'none',opacity:1,filter:'brightness(1)'},{transform:'scale(1.12)',opacity:1,filter:'brightness(1.7)',offset:.35},{transform:'scale(.2) rotate(35deg)',opacity:0,filter:'brightness(1.4)'}],{duration:330,delay:Math.hypot(i%n-cx,Math.floor(i/n)-cy)*22,fill:'both',easing:'ease-in'}).finished.then(()=>el.remove(),()=>el.remove());}
      const pop=document.createElement('b');pop.className='bp-pop';pop.setAttribute('aria-hidden','true');pop.textContent=`+${gain}`;pop.style.gridArea=`${Math.round(cy)+1}/${Math.round(cx)+1}`;board.append(pop);
      pop.animate([{transform:'translate(-50%,0) scale(.6)',opacity:0},{transform:'translate(-50%,-30%) scale(1.15)',opacity:1,offset:.25},{transform:'translate(-50%,-150%) scale(1)',opacity:0}],{duration:850,easing:'ease-out'}).finished.then(()=>pop.remove(),()=>pop.remove());
    },
    celebrate(root){
      [0,130,260].forEach((d,i)=>setTimeout(()=>tone('home',[349,440,587][i],210,.06),d));
      root.querySelectorAll('.bp-board>[data-cell]').forEach((el)=>{const i=Number(el.dataset.cell),n=engine.size(api.state());el.animate([{filter:'none'},{filter:'brightness(1.6)'},{filter:'none'}],{duration:320,delay:300+(i%n+Math.floor(i/n))*28});});
    },
  };
}
