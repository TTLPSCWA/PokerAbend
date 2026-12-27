// Solitär-Ansicht: fünf Tische, eigene Karten, Ziehen und Ablegen, fliegende Karten, Ziele und Begründungen
import * as engine from './solitaire-logic.js';
import {defs,sign,middle,ORNAMENT} from './solitaire-art.js';
import {floatAt} from './campaign-ui.js';
const {SUITS,red}=engine,SCENE={salon:'salon',library:'kamin',garden:'stadtregen',train:null,tower:null},LOOK={easy:'salon',normal:'library',hard:'train'},BACK={salon:'lattice',library:'waves',garden:'leaves',train:'stars',tower:'lattice'};
const tone=(kind,freq,ms,vol,to=1)=>globalThis.Sound?.tone(`sol-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type:'triangle',releaseLevel:.0005,releaseMs:ms},{game:'solitaire'});
const STOCK=0,WASTE=1,FOUND=2,TAB=10,ROW=30;
// Feldnummer für Fokus und Pfeiltasten ↔ Quelle eines Zugs
const idOf=(from)=>from.k==='waste'?WASTE:from.k==='found'?FOUND+from.suit:TAB+from.col*ROW+from.index;
const sourceAt=(i)=>i===WASTE?{k:'waste'}:i>=FOUND&&i<FOUND+4?{k:'found',suit:i-FOUND}:i>=TAB?{k:'tab',col:Math.floor((i-TAB)/ROW),index:(i-TAB)%ROW}:null;

export function createView({tx}){
  const TABLE={
    salon:[tx('Grüner Salon','Green parlour'),tx('Eine Karte ziehen, beliebig oft durch den Vorrat. Zum Ankommen.','Draw one card, as many passes as you like. A gentle start.')],
    library:[tx('Bibliothek','Library'),tx('Drei Karten auf einmal, nur die oberste ist spielbar.','Three cards at a time, only the top one can be played.')],
    garden:[tx('Wintergarten','Winter garden'),tx('Eine Karte ziehen, aber die Züge sind begrenzt.','Draw one card, but your moves are limited.')],
    train:[tx('Nachtzug','Night train'),tx('Drei Karten auf einmal und nur drei Durchgänge.','Three cards at a time and only three passes.')],
    tower:[tx('Uhrturm','Clock tower'),tx('Jede Karte des Vorrats kommt nur ein einziges Mal.','Each card in the stock comes up only once.')],
  };
  const NAMES={easy:tx('Leicht · eine Karte ziehen','Easy · draw one'),normal:tx('Mittel · drei Karten ziehen','Medium · draw three'),hard:tx('Schwer · drei Karten, drei Durchgänge','Hard · draw three, three passes')};
  const BACKS={lattice:tx('Gitter','Lattice'),waves:tx('Wellen','Waves'),stars:tx('Sterne','Stars'),leaves:tx('Blätter','Leaves')},FACES={classic:tx('Klassisch','Classic'),bold:tx('Groß, vier Farben','Large, four colours')};
  const RANK={A:'A',T:'10',J:tx('B','J'),Q:tx('D','Q'),K:'K'},RANK_NAME={A:tx('Ass','ace'),T:'10',J:tx('Bube','jack'),Q:tx('Dame','queen'),K:tx('König','king')},SUIT_NAME={c:tx('Kreuz','clubs'),d:tx('Karo','diamonds'),h:tx('Herz','hearts'),s:tx('Pik','spades')};
  const rank=(c)=>RANK[c[0]]||c[0],nameOf=(c)=>tx(`${SUIT_NAME[c[1]]} ${RANK_NAME[c[0]]||c[0]}`,`${RANK_NAME[c[0]]||c[0]} of ${SUIT_NAME[c[1]]}`),moves=(n)=>I18n.count(n,'Züge','move|moves');
  const chapters=Object.entries(TABLE).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id)}));
  // picked: gewählte Karte. spots, shown: Wo lag welche Karte beim letzten Zeichnen? Daraus entstehen die Flüge.
  let picked=null,style=null,tapped={id:-1,at:0},spots=new Map(),shown=null,game=null,opening=new Map();
  const look=(s)=>s.look||engine.level(s)?.chapter||LOOK[s.difficulty],top=(p)=>p[p.length-1];
  const same=(a,b)=>!!a&&!!b&&idOf(a)===idOf(b);
  const face=(c)=>`<span class="sol-ix">${rank(c)}${sign(c[1])}</span>${middle(c)}${sign(c[1],'sol-big')}`;
  const back='<span class="sol-pattern"></span>';
  // Der Fokus steht immer auf einem Feld, das es gibt
  function focusOf(s){
    const i=s.selected,from=sourceAt(i);if(i<TAB)return i===WASTE&&!s.waste.length||i>=FOUND+4?STOCK:i;if(from.col>6)return STOCK;
    const p=s.tableau[from.col],first=p.findIndex((x)=>x.up);return idOf({...from,index:p.length?Math.max(first,Math.min(p.length-1,from.index)):0});
  }
  function classes(s){
    const legal=picked?engine.targets(s,picked):[],t=s.tip,move=t?.tech==='move',to=move&&t.stage===2&&!t.draw?t.to:null;
    return {
      card:(from,c)=>`${red(c)?' red':''}${same(picked,from)||picked?.k==='tab'&&from.k==='tab'&&from.col===picked.col&&from.index>picked.index?' picked':''}${move&&same(t.from,from)?' tip-cell':''}`,
      goal:(k,col,suit)=>`${legal.some((x)=>x.k===k&&(k==='tab'?x.col===col:SUITS[suit]===engine.cardsAt(s,picked)[0][1]))?' legal':''}${to&&to.k===k&&(k==='tab'?to.col===col:SUITS[suit]===engine.cardsAt(s,t.from)[0]?.[1])?' tip-cell':''}`,
      stock:move&&t.draw?' tip-cell':'',
    };
  }
  function boardHTML(s,locked){
    if(picked&&(s!==game||!engine.cardsAt(s,picked).length))picked=null;style={look:s.look,back:s.back,face:s.face};
    const off=locked&&s.status==='playing',focus=focusOf(s),mark=classes(s),redeal=s.waste.length>0&&engine.redealsLeft(s)>0;
    const at=(i,attrs)=>`data-cell="${i}" tabindex="${i===focus?0:-1}" ${attrs}`;
    const card=(from,c,attrs,cls='',where='',css='')=>`<button type="button" class="sol-card${mark.card(from,c)}${cls}" data-suit-sign="${c[1]}" data-card="${c}" ${at(idOf(from),attrs)} aria-pressed="${same(picked,from)}" aria-label="${nameOf(c)}${where}" style="${css}">${face(c)}</button>`;
    const stock=`<button type="button" class="sol-stock ${s.stock.length?'sol-card down':'sol-slot'}${mark.stock}" ${at(STOCK,'data-sol="stock"')} aria-label="${s.stock.length?`${tx('Vorrat','Stock')}: ${s.stock.length}`:redeal?tx('Vorrat leer, Ablage zurücklegen','Stock empty, recycle waste'):tx('Vorrat leer','Stock empty')}">${s.stock.length?`${back}<b>${s.stock.length}</b>`:redeal?'↺':'∅'}</button>`;
    const open=s.waste.slice(-3),waste=open.map((c,i)=>i===open.length-1?card({k:'waste'},c,'data-sol="waste"','',`, ${tx('Ablage','waste')}`,`--i:${i}`):`<span class="sol-card under${red(c)?' red':''}" data-suit-sign="${c[1]}" data-card="${c}" style="--i:${i}" aria-hidden="true">${face(c)}</span>`).join('')||'<span class="sol-slot" aria-hidden="true"></span>';
    const found=s.foundations.map((f,i)=>{const attrs=`data-sol="found" data-suit="${i}"`,goal=mark.goal('found',0,i),c=top(f);return c?card({k:'found',suit:i},c,attrs,goal,`, ${tx('Fundament','foundation')}`):`<button type="button" class="sol-slot found${goal}" ${at(FOUND+i,attrs)} aria-label="${tx('Leeres Fundament','Empty foundation')} ${SUIT_NAME[SUITS[i]]}">${sign(SUITS[i])}</button>`;}).join('');
    const columns=s.tableau.map((p,col)=>{
      const goal=mark.goal('tab',col),name=`${tx('Reihe','Column')} ${col+1}`,downs=p.filter((x)=>!x.up).length;
      if(!p.length)return `<div class="sol-col" role="group" aria-label="${name}"><button type="button" class="sol-slot${goal}" ${at(TAB+col*ROW,`data-sol="col" data-col="${col}"`)} aria-label="${tx('Leere Reihe, nur für Könige','Empty column, kings only')}">K</button></div>`;
      return `<div class="sol-col" role="group" aria-label="${name}${downs?`, ${downs} ${tx('verdeckt','face down')}`:''}" style="--downs:${downs};--ups:${Math.max(1,p.length-downs-1)};--last:${p.length-downs-1}">${p.map((x,index)=>x.up?card({k:'tab',col,index},x.c,`data-sol="tab" data-col="${col}" data-index="${index}"`,index===p.length-1?goal:'','',`--d:${downs};--u:${index-downs}`):`<span class="sol-card down" style="--d:${index};--u:0" aria-hidden="true">${back}</span>`).join('')}</div>`;
    }).join('');
    return `<div class="sol-table" data-look="${look(s)}" data-back="${s.back||BACK[look(s)]}" data-face="${s.face||'classic'}" ${off?'inert':''}>${defs()}<svg class="sol-art" viewBox="0 0 400 160" aria-hidden="true">${ORNAMENT[look(s)]}</svg><div class="sol-top"><div class="sol-place">${stock}</div><div class="sol-waste" role="group" aria-label="${tx('Ablage','Waste')}">${waste}</div>${found}</div><div class="sol-cols">${columns}</div></div>`;
  }
  function preview(l){
    if(!opening.has(l.id))opening.set(l.id,engine.create({level:l.id}).tableau.map((p)=>top(p).c));
    return `<span class="sol-open" aria-hidden="true">${opening.get(l.id).map((c)=>`<i class="${red(c)?'red':''}">${rank(c)}</i>`).join('')}</span>`;
  }
  function tipText(s,t){
    if(t.tech==='back')return t.stage===1?tx('Von hier aus finde ich keinen Weg mehr bis zum Ende.','From here I can no longer find a way to the end.'):`${tx('Weiter vorn gab es einen. Nimm zurück','There was one earlier. Take back')}: ${moves(t.count)}.`;
    if(t.draw)return t.stage===1?tx('In den Reihen drängt gerade nichts. Schau auf den Vorrat.','Nothing is urgent in the columns. Look at the stock.'):s.stock.length?tx('Decke Karten auf. Von dort führt ein Weg bis zum Ende.','Turn over cards. From there a path leads to the end.'):tx('Lege die Ablage zurück und fang vorn an. Von dort führt ein Weg bis zum Ende.','Recycle the waste and start over. From there a path leads to the end.');
    const c=engine.cardsAt(s,t.from)[0];if(t.stage===1)return `${tx('Die markierte Karte hat einen guten Platz','The marked card has a good spot')}: ${nameOf(c)}. ${tx('Siehst du ihn?','Can you see it?')}`;
    const p=t.from.k==='tab'?s.tableau[t.from.col]:null,where=t.to.k==='found'?tx('auf das Fundament','onto the foundation'):s.tableau[t.to.col].length?tx(`auf ${nameOf(top(s.tableau[t.to.col]).c)}`,`onto the ${nameOf(top(s.tableau[t.to.col]).c)}`):tx('in die leere Reihe','into the empty column');
    const why=p&&t.from.index>0&&!p[t.from.index-1].up?tx('Das deckt eine Karte auf.','That turns over a card.'):p&&!t.from.index?tx('Das macht eine Reihe frei.','That clears a column.'):t.from.k==='waste'?tx('Das macht die nächste Karte der Ablage spielbar.','That frees the next card in the waste.'):tx('Das schafft Platz für die nächsten Züge.','That makes room for the next moves.');
    return `${nameOf(c)} ${where}. ${why}`;
  }
  const known=(v,all)=>all.includes(v)?v:null,styled=(form)=>({look:known(form.look,engine.LOOKS),back:known(form.back,engine.BACKS),face:known(form.face,engine.FACES)});
  const random=()=>crypto.getRandomValues(new Uint32Array(1))[0],make=(options,use=style)=>{picked=null;return Object.assign(engine.create(options),use);};
  const select=(name,title,value,first,options)=>`<label>${title}<select name="${name}"><option value="">${first}</option>${Object.entries(options).map(([k,n])=>`<option value="${k}" ${k===value?'selected':''}>${n}</option>`).join('')}</select></label>`;
  const styleHTML=(v)=>select('look',tx('Tisch','Table'),v?.look,tx('Passend zum Kapitel','Matching the chapter'),Object.fromEntries(Object.entries(TABLE).map(([k,[n]])=>[k,n])))+select('back',tx('Rückseite','Card back'),v?.back,tx('Passend zum Tisch','Matching the table'),BACKS)+`<label>${tx('Kartenbild','Card faces')}<select name="face">${Object.entries(FACES).map(([k,n])=>`<option value="${k}" ${k===(v?.face||'classic')?'selected':''}>${n}</option>`).join('')}</select></label>`;
  // Doppeltippen legt auf das Fundament, sonst auf die beste Reihe
  function send(s,from){const all=engine.targets(s,from),to=all.find((t)=>t.k==='found')||all.find((t)=>s.tableau[t.col].length)||(from.index===0?null:all[0]);picked=null;return !!to&&engine.move(s,from,to);}
  function press(s,i){
    if(i===STOCK){picked=null;engine.draw(s);return true;}
    const from=sourceAt(i),now=performance.now(),twice=tapped.id===i&&now-tapped.at<420;tapped={id:twice?-1:i,at:now};s.selected=i;
    if(twice&&engine.cardsAt(s,from).length&&from.k!=='found'){send(s,from);return true;}
    const to=from.k==='tab'?{k:'tab',col:from.col}:from.k==='found'?{k:'found'}:null;
    if(picked&&to&&!same(picked,from)){const source=picked;if((to.k==='tab'||SUITS[from.suit]===engine.cardsAt(s,source)[0]?.[1])&&engine.move(s,source,to)){picked=null;return true;}}
    picked=!same(picked,from)&&engine.cardsAt(s,from).length?from:null;return true;
  }
  function step(s,dx,dy){
    const i=focusOf(s),from=sourceAt(i),last=(col)=>idOf({k:'tab',col,index:Math.max(0,s.tableau[col].length-1)});
    if(i<TAB){if(dy>0)return last(i<FOUND?i:i+1);const next=i+dx;return dy||next<0||next>=FOUND+4?i:next===WASTE&&!s.waste.length?next+dx:next;}
    if(dx)return last(Math.max(0,Math.min(6,from.col+dx)));
    const p=s.tableau[from.col],index=from.index+dy;if(dy>0)return index<p.length?idOf({...from,index}):i;
    return p[index]?.up?idOf({...from,index}):from.col<1?STOCK:from.col<3?s.waste.length?WASTE:STOCK:from.col-1;
  }
  const point=(el,box)=>{const r=el.getBoundingClientRect();return [r.left-box.left,r.top-box.top];};
  const fly=(el,[x,y],delay=0,ms=210)=>{el.style.zIndex=60;el.animate([{transform:`translate(${x}px,${y}px)`},{transform:'none'}],{duration:ms,delay,fill:'backwards',easing:'cubic-bezier(.2,.7,.3,1)'}).finished.then(()=>{el.style.zIndex='';},()=>{});};
  return {
    engine,chapters,tipText,boardHTML,preview,step,press,title:tx('Solitär','Solitaire'),
    words:{reveal:tx('Zug ausführen','Do the move'),direct:(n)=>tx(`davon <b>${n}</b> zum Ausführen`,`<b>${n}</b> can do the move`),used:tx('ausgeführt','carried out'),none:tx('Ich finde gerade keinen Weg, auch nicht mit Zurücknehmen.','I cannot find a way right now, not even by taking moves back.')},
    rules:tx('Klondike: Baue in den sieben Reihen absteigend und abwechselnd rot und schwarz. In eine leere Reihe darf nur ein König. Die vier Fundamente wachsen je Farbe vom Ass bis zum König. Der Vorrat deckt je nach Tisch eine oder drei Karten auf. Bedienung: Karte ziehen, oder Karte antippen und dann das Ziel. Erlaubte Ziele leuchten. Doppeltippen legt eine Karte auf das Fundament oder die nächste passende Reihe. Liegt alles offen und ist der Vorrat leer, räumt das Spiel den Rest selbst ab. Tasten: Pfeile und Eingabe, D deckt auf, Z nimmt zurück, H fragt nach einem Denkanstoß.','Klondike: build the seven columns downward, alternating red and black. Only a king may go into an empty column. The four foundations grow per suit from ace to king. The stock turns over one or three cards depending on the table. Controls: drag a card, or tap a card and then the target. Legal targets light up. A double tap sends a card to the foundation or the next matching column. Once everything is face up and the stock is empty, the game puts away the rest. Keys: arrows and Enter, D turns over cards, Z takes back, H asks for a nudge.'),
    rating:tx('Alle Verteilungen der Kampagne sind nachweislich lösbar. Es zählt, wie wenige Züge du brauchst. Hinweise deckeln bei Silber, ein ausgeführter Zug bei Bronze. Zurücknehmen kostet nichts. Frei gemischte Spiele können unlösbar sein.','Every campaign deal is proven to be solvable. What counts is how few moves you need. Hints cap at silver, a move made for you at bronze. Taking back is free. Freely shuffled games may be unsolvable.'),
    legacy:(stats)=>Object.fromEntries(Object.keys(NAMES).flatMap((d)=>{const r=stats.records?.[d]||{},best=Object.fromEntries(['timeMs','moves'].filter((k)=>Number.isFinite(r[k])&&r[k]>=0).map((k)=>[k,Math.round(r[k])]));return Object.keys(best).length?[[`free-${d}`,{medal:2,runs:1,best}]]:[];})),
    scene:(s)=>SCENE[look(s)],best:(s)=>({timeMs:s.elapsedMs,moves:s.moves}),
    label:(s)=>{const l=engine.level(s);return l?`${TABLE[l.chapter][0]} ${l.number}`:NAMES[s.difficulty];},
    metric(s){const l=engine.level(s),left=engine.redealsLeft(s),done=s.foundations.reduce((a,f)=>a+f.length,0);return `<span data-moves>${tx('Züge','Moves')}: <b>${s.moves}</b>${l?.limit?`/${l.limit}`:''}</span><span data-home>${tx('Abgelegt','Put away')}: <b>${done}</b>/52</span>${left===Infinity?'':`<span>${tx('Durchgänge','Passes')}: <b>${left+1}</b></span>`}${l?`<span>${tx('Gold bis','Gold up to')} ${l.gold}, ${tx('Silber bis','silver up to')} ${l.silver}</span>`:''}`;},
    solved:()=>tx('Alle Karten abgelegt','All cards put away'),
    note:(s)=>`${moves(s.moves)}${s.hints?` · ${tx('Hinweise','Hints')}: ${s.hints}`:''}${s.undone?` · ${tx('Zurückgenommen','Taken back')}: ${s.undone}`:''}`,
    lost:(s)=>({title:tx('Keine Züge mehr übrig','No moves left'),text:tx(`Nach ${s.moves} Zügen ist hier Schluss. Nimm Züge zurück und suche einen kürzeren Weg.`,`It ends after ${s.moves} moves here. Take moves back and look for a shorter way.`)}),
    extras:(s,button)=>s.status==='lost'?button('undo',tx('Zug zurück','Undo move')):'',
    again:(s)=>make({difficulty:s.difficulty,seed:random(),training:s.training}),
    width:()=>1,freeId:(s)=>`free-${s.difficulty}`,
    formHTML:(draft,state,progress)=>{const d=draft.difficulty||(state&&!state.level?state.difficulty:'easy'),best=progress.levels[`free-${d}`]?.best?.moves;return `<label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label>${styleHTML({...state,...draft})}<p>${tx('Frei gemischt, nicht immer lösbar.','Freely shuffled, not always solvable.')} ${tx('Wenigste Züge','Fewest moves')}: <b>${best??'—'}</b></p>`;},
    free:(form,seed,training)=>({build:()=>make({difficulty:form.difficulty,seed,training},styled(form))}),
    level:(l,training)=>make({level:l.id,training}),
    toolsHTML:(s,locked,button)=>`<div class="sp-actions">${button('undo',tx('Zug zurück','Undo move'),locked||!s.history.length)}</div><div class="sol-style">${styleHTML(s)}</div>`,
    changed(s,t){const all={look:engine.LOOKS,back:engine.BACKS,face:engine.FACES}[t.name];if(!all)return false;s[t.name]=known(t.value,all);return true;},
    action:()=>false,key:(s,event)=>({z:()=>{picked=null;return engine.undo(s);},d:()=>{picked=null;return engine.draw(s);}})[event.key.toLowerCase()]||null,
    // Ist alles offen, legt der Takt Karte um Karte ab
    pace:110,tick(s,ms){engine.tick(s,ms);return engine.canAutoFinish(s)&&s.history.length>0&&engine.autoStep(s);},
    bind({root,on,change,state,playing,drop}){
      let drag=null;
      const goals=(s)=>engine.targets(s,picked).map((to)=>{const el=to.k==='found'?root.querySelector(`[data-sol=found][data-suit="${SUITS.indexOf(engine.cardsAt(s,picked)[0][1])}"]`):[...root.querySelectorAll('.sol-col')][to.col].lastElementChild;return {to,el};});
      const reach=(a,b)=>Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*Math.max(0,Math.min(a.bottom,b.bottom+a.height*.6)-Math.max(a.top,b.top-a.height*.3));
      const end=(place)=>{
        if(!drag)return;const d=drag;drag=null;if(!d.el)return;drop();const s=state(),box=root.querySelector('.sol-table')?.getBoundingClientRect(),first=d.el.firstElementChild.getBoundingClientRect(),from=picked;
        // Der Flug beginnt dort, wo losgelassen wurde, auch zurück an den alten Platz
        if(box)[...d.el.children].forEach((el)=>spots.set(el.dataset.card,point(el,box)));
        const best=place&&playing()&&from?goals(s).map((g)=>({...g,area:reach(first,g.el.getBoundingClientRect())})).filter((g)=>g.area>0).sort((a,b)=>b.area-a.area)[0]:null;
        d.el.remove();change(()=>{picked=null;if(best)engine.move(s,from,best.to);return true;});root.querySelectorAll('.lifted').forEach((el)=>el.classList.remove('lifted'));
      };
      on(root,'pointerdown',(event)=>{
        const t=event.target.closest('.sol-card[data-cell]');if(!t||t.dataset.sol==='stock'||!playing()||event.button||drag?.el)return;if(t.hasPointerCapture(event.pointerId))t.releasePointerCapture(event.pointerId);
        drag={id:event.pointerId,from:sourceAt(Number(t.dataset.cell)),x:event.clientX,y:event.clientY,el:null};
      });
      on(root.ownerDocument,'pointermove',(event)=>{
        if(!drag||event.pointerId!==drag.id)return;if(!playing()){end(false);return;}const s=state(),dx=event.clientX-drag.x,dy=event.clientY-drag.y;
        if(!drag.el){
          if(Math.hypot(dx,dy)<7)return;const cards=engine.cardsAt(s,drag.from).map((c)=>root.querySelector(`button[data-card="${c}"]`)).filter(Boolean);if(!cards.length){drag=null;return;}
          picked=drag.from;const table=root.querySelector('.sol-table'),el=root.ownerDocument.createElement('div'),a=cards[0].getBoundingClientRect();el.className='sol-float';
          for(const c of cards){const copy=c.cloneNode(true),r=c.getBoundingClientRect();copy.removeAttribute('data-cell');copy.removeAttribute('data-sol');copy.tabIndex=-1;copy.style.cssText=`left:0;top:${r.top-a.top}px;width:${r.width}px;height:${r.height}px`;el.append(copy);}
          floatAt(table,el,a.left,a.top);drag.el=el;cards.forEach((c)=>c.classList.add('lifted'));table.querySelectorAll('.legal').forEach((x)=>x.classList.remove('legal'));goals(s).forEach((g)=>g.el.classList.add('legal'));tone('lift',300,40,.025);
        }
        drag.el.style.transform=`translate(${dx}px,${dy}px) rotate(${Math.max(-4,Math.min(4,dx/40))}deg)`;
      });
      on(root.ownerDocument,'pointerup',(event)=>{if(drag?.id===event.pointerId)end(true);});on(root.ownerDocument,'pointercancel',(event)=>{if(drag?.id===event.pointerId)end(false);});
    },
    painted(root,s,calm){
      const table=root.querySelector('.sol-table'),box=table.getBoundingClientRect(),now=new Map([...table.querySelectorAll('[data-card]')].map((el)=>[el.dataset.card,el])),next=new Map([...now].map(([c,el])=>[c,point(el,box)]));
      const count={found:s.foundations.reduce((a,f)=>a+f.length,0),moves:s.moves,undone:s.undone},stock=point(table.querySelector('.sol-stock'),box),old=spots,was=shown,fresh=s!==game;game=s;spots=next;shown=count;
      if(!fresh&&was&&was.moves===count.moves&&was.undone===count.undone&&[...now.keys()].every((c)=>old.has(c)&&Math.hypot(old.get(c)[0]-next.get(c)[0],old.get(c)[1]-next.get(c)[1])<2))return;
      if(!fresh&&was){if(count.found>was.found)tone('home',392*2**((count.found%13)/12),130,.05,1.12);else if(count.moves!==was.moves||count.undone!==was.undone)tone('card',210,55,.045,.8);}
      if(calm)return;
      if(fresh){if(!s.moves)table.querySelectorAll('.sol-col .sol-card').forEach((el,i)=>{const [x,y]=point(el,box);fly(el,[stock[0]-x,stock[1]-y],i*16,260);});return;}
      let n=0;for(const [c,el]of now){
        const [x,y]=next.get(c),from=old.get(c);
        if(from){if(Math.hypot(from[0]-x,from[1]-y)>2)fly(el,[from[0]-x,from[1]-y]);}
        else if(el.closest('.sol-waste')&&s.moves>was.moves)fly(el,[stock[0]-x,stock[1]-y],n++*45);
        else if(el.closest('.sol-col'))el.animate([{transform:'scaleX(0)'},{transform:'none'}],{duration:190,delay:90,fill:'backwards',easing:'ease-out'});
      }
    },
    // Zum Schluss springen die Könige und ihr Gefolge vom Tisch
    celebrate(root){
      [0,140,280,420].forEach((d,i)=>setTimeout(()=>tone('win',[392,494,587,784][i],230,.055),d));const table=root.querySelector('.sol-table'),floor=table.getBoundingClientRect();
      table.querySelectorAll('.sol-top [data-sol=found]').forEach((base,f)=>{const [x,y]=point(base,floor),drop=floor.height-y-base.offsetHeight-14;
        for(let k=0;k<4;k++){const el=base.cloneNode(true);el.removeAttribute('data-cell');el.removeAttribute('data-sol');el.tabIndex=-1;el.classList.add('sol-jump');el.setAttribute('aria-hidden','true');el.style.cssText=`left:${x}px;top:${y}px;width:${base.offsetWidth}px;height:${base.offsetHeight}px`;table.append(el);const way=-(70+k*60)-(f*25);
          el.animate([{transform:'none',easing:'cubic-bezier(.4,0,1,.8)'},{transform:`translate(${way*.45}px,${drop}px)`,offset:.35,easing:'cubic-bezier(0,.3,.6,1)'},{transform:`translate(${way}px,${drop*.45}px)`,offset:.6,easing:'cubic-bezier(.4,0,1,.8)'},{transform:`translate(${way*1.6}px,${drop}px)`,offset:.85},{transform:`translate(${way*2}px,${drop*1.3}px)`,opacity:0}],{duration:1500,delay:k*130+f*70,fill:'both'}).finished.then(()=>el.remove(),()=>el.remove());}
      });
    },
  };
}
