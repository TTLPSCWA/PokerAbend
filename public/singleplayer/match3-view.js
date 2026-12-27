// Match-3-Ansicht: sechs Gärten, Ziele, Hinweistexte und die Darstellung eines Zugs in kurzen Schritten
import * as engine from './match3-logic.js';
import {PLANTS,STONES,VINE,plantSvg,bedPlan} from './match3-art.js';
const {SIZE,HOLE,STONE}=engine;
const SCENE={bed:null,herbs:null,orchard:'meer',glass:'stadtregen',moor:'wald-nacht',night:'wald-nacht'};
const pos=(i)=>[i%SIZE,Math.floor(i/SIZE)];

export function createView({tx}){
  const CHAPTER={
    bed:[tx('Frühbeet','Seedbed'),tx('Reihen bilden und Pflanzen sammeln.','Make lines and collect plants.')],
    herbs:[tx('Kräutergarten','Herb garden'),tx('Gieße die trockene Erde: Räume Pflanzen, die darauf stehen.','Water the dry soil by clearing the plants on it.')],
    orchard:[tx('Obstwiese','Orchard'),tx('Räume Steine: Bilde Reihen direkt daneben.','Clear stones by making lines right next to them.')],
    glass:[tx('Gewächshaus','Greenhouse'),tx('Ranken halten Pflanzen fest, bis sie in einer Reihe stehen.','Vines hold plants until they are part of a line.')],
    moor:[tx('Hochmoor','High moor'),tx('Doppelte Hindernisse und größere Ziele.','Double obstacles and bigger goals.')],
    night:[tx('Nachtgarten','Night garden'),tx('Alles zusammen.','Everything at once.')],
  };
  const NAMES={easy:tx('Leicht','Easy'),normal:tx('Mittel','Medium'),hard:tx('Schwer','Hard')},plant=(k)=>tx(...PLANTS[k].name);
  const SORT=['',tx('gießt die Reihe','waters the row'),tx('gießt die Spalte','waters the column'),tx('Samenkapsel','seed pod'),tx('Sonnenblume','sunflower')];
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id)}));
  const ICON={score:'<b aria-hidden="true">★</b>',dry:'<i class="m3-dry-icon" aria-hidden="true"></i>',stone:STONES[1],vine:VINE,made:plantSvg(1,3)};
  const goalName=(g)=>g.type==='collect'?plant(g.kind):{score:tx('Punkte','Score'),dry:tx('Trockene Erde','Dry soil'),stone:tx('Steine','Stones'),vine:tx('Ranken','Vines'),made:tx('Spezialpflanzen','Special plants')}[g.type];
  const goalsHTML=(s)=>`<ul class="m3-goals" aria-label="${tx('Ziele','Goals')}">${engine.goals(s).map((g)=>{const have=Math.min(g.have,g.need),done=have>=g.need;return `<li class="${done?'done':''}" data-goal="${g.type}">${g.type==='collect'?plantSvg(g.kind):ICON[g.type]}<span>${goalName(g)}</span><b>${done?'✓':`${have}/${g.need}`}</b><i class="m3-bar" aria-hidden="true"><i style="width:${100*have/g.need}%"></i></i></li>`;}).join('')}</ul>`;
  const piece=(v)=>v>=0?`<span class="m3-piece">${plantSvg(engine.kindOf(v)<0?0:engine.kindOf(v),engine.sortOf(v))}</span>`:'';
  const inside=(b,i)=>b.grid[i]===STONE?`<span class="m3-stone">${STONES[b.stone[i]]}</span>`:`${piece(b.grid[i])}${b.vine[i]?VINE:''}`;
  function describe(s,i){
    const [x,y]=pos(i),v=s.grid[i],what=v===STONE?tx('Stein','Stone'):engine.sortOf(v)===4?SORT[4]:`${plant(engine.kindOf(v))}${engine.sortOf(v)?`, ${SORT[engine.sortOf(v)]}`:''}`;
    return `${tx('Zeile','Row')} ${y+1}, ${tx('Spalte','column')} ${x+1}: ${what}${s.vine[i]?`, ${tx('von Ranken gehalten','held by vines')}`:''}${s.dry[i]?`, ${tx('trockene Erde','dry soil')}`:''}`;
  }
  function boardHTML(s,locked){
    const l=engine.level(s),t=s.tip,marked=t?[t.a,...(t.stage===2?[t.b]:[])]:[];
    return `${goalsHTML(s)}<div class="m3-field" data-chapter-look="${l.chapter}" role="group" aria-label="${CHAPTER[l.chapter][0]} ${l.number}" ${locked&&s.status==='playing'?'inert':''}>${s.grid.map((v,i)=>v===HOLE?'<span class="m3-gap"></span>':`<button type="button" class="m3-cell${s.dry[i]?` dry${s.dry[i]}`:''}${s.picked===i?' picked':''}${marked.includes(i)?' tip-cell':''}" data-cell="${i}" tabindex="${i===s.selected?0:-1}" aria-pressed="${s.picked===i}" aria-label="${describe(s,i)}">${inside(s,i)}</button>`).join('')}</div><p class="m3-note" role="status">${s.notice==='invalid'?tx('Dieser Tausch bildet keine Reihe. Er kostet nichts.','That swap makes no line. It costs nothing.'):s.notice==='shuffled'?tx('Kein Zug war mehr möglich. Die Pflanzen haben die Plätze getauscht.','No move was left. The plants have changed places.'):s.status==='playing'&&s.combo>2?`${tx('Kettenreaktion','Chain reaction')} ×${s.combo}`:''}</p>`;
  }
  const missing=(s)=>engine.goals(s).filter((g)=>g.have<g.need).map((g)=>`${goalName(g)} ${g.have}/${g.need}`).join(', ');
  function tipText(s,t){
    if(t.stage===1)return tx('Mit der markierten Pflanze geht etwas. Mit welcher Nachbarin tauschst du sie?','The marked plant can do something. Which neighbour do you swap it with?');
    return `${tx('Tausche die beiden markierten Pflanzen.','Swap the two marked plants.')} ${t.bred?tx('Daraus wächst eine Spezialpflanze.','That grows a special plant.'):tx('Von allem, was gerade zu sehen ist, bringt das deine Ziele am weitesten.','Of everything visible right now, this helps your goals the most.')}`;
  }
  const tone=(kind,freq,ms,vol,to=1.3)=>globalThis.Sound?.tone(`m3-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+50,vol,type:'sine',releaseLevel:.0005,releaseMs:ms},{game:'match-3'});

  // ---------- Ablauf eines Zugs ----------
  // Das Brett zeigt sofort den Endstand. Darüber läuft der Zug in einer eigenen Schicht ab, die danach verschwindet.
  let running=null;
  const busy=()=>!!running?.layer.isConnected;
  const wait=(ms)=>new Promise((done)=>setTimeout(done,ms));
  async function show(root,{swap:[a,b],steps}){
    const field=root.querySelector('.m3-field');if(!field||!steps.length)return;
    const layer=document.createElement('div'),mine={layer};layer.className='m3-show';layer.setAttribute('aria-hidden','true');running=mine;field.append(layer);field.classList.add('playing');
    const alive=()=>running===mine&&layer.isConnected,at=(i)=>`--x:${i%SIZE};--y:${Math.floor(i/SIZE)}`;
    const paint=(board)=>{layer.innerHTML=board.grid.map((v,i)=>v===HOLE?'':`<div class="m3-spot${board.dry[i]?` dry${board.dry[i]}`:''}" data-at="${i}" style="${at(i)}">${inside(board,i)}</div>`).join('');};
    const spot=(i)=>layer.querySelector(`[data-at="${i}"] .m3-piece`),slide=(el,dx,dy,ms,easing='ease-in-out')=>el?.animate([{transform:`translate(${dx*100}%,${dy*100}%)`},{transform:'none'}],{duration:ms,easing,fill:'backwards'});
    const [ax,ay]=pos(a),[bx,by]=pos(b);paint(steps[0]);slide(spot(b),ax-bx,ay-by,130);slide(spot(a),bx-ax,by-ay,130);await wait(130);
    for(const [n,st]of steps.entries()){
      if(!alive())return;const speed=n<3?1:.6;if(n)paint(st);
      for(const e of st.effects)layer.insertAdjacentHTML('beforeend',e.type==='sun'?e.to.slice(0,24).map((i)=>`<i class="m3-ray" style="${at(i)}"></i>`).join(''):`<i class="m3-wave ${e.type}" style="${at(e.at)};--size:${(e.size||0)*2+1}"></i>`);
      for(const i of st.cleared)layer.querySelector(`[data-at="${i}"] .m3-piece`)?.animate(st.born.includes(i)?[{transform:'none'},{transform:'scale(1.25)'}]:[{transform:'none',opacity:1},{transform:'scale(1.12)',opacity:1,offset:.3},{transform:'scale(.2) rotate(35deg)',opacity:0}],{duration:210*speed,fill:'forwards',easing:'ease-in'});
      for(const i of st.stones)layer.querySelector(`[data-at="${i}"] .m3-stone`)?.animate([{transform:'none'},{transform:'translateX(-6%) rotate(-4deg)'},{transform:'translateX(6%) rotate(4deg)'},{transform:st.after.stone[i]?'none':'scale(.4)',opacity:st.after.stone[i]?1:0}],{duration:210*speed,fill:'forwards'});
      const mid=st.cleared[Math.floor(st.cleared.length/2)]??st.stones[0]??b;layer.insertAdjacentHTML('beforeend',`<b class="m3-points" style="${at(mid)}">+${st.points}</b>`);
      tone('clear',330+Math.min(n,8)*70,120,.06);if(st.effects.length)tone('burst',180,260,.07,.5);if(st.born.length)tone('grow',520,220,.06,1.6);
      await wait(220*speed);if(!alive())return;paint(st.after);
      st.from.forEach((src,i)=>{if(src===null)return;const el=spot(i);if(src>=0)slide(el,0,Math.floor(src/SIZE)-Math.floor(i/SIZE),190*speed,'cubic-bezier(.4,0,.7,1)');else if(src===-1)slide(el,0,-Math.floor(i/SIZE)-1,220*speed,'cubic-bezier(.4,0,.7,1)');else el?.animate([{transform:'scale(0)'},{transform:'none'}],{duration:200*speed,easing:'ease-out'});});
      await wait(225*speed);
    }
    if(alive()){layer.remove();field.classList.remove('playing');running=null;}
  }
  const step=(s,dx,dy)=>{let [x,y]=pos(s.selected);for(let n=0;n<SIZE;n++){x+=dx;y+=dy;if(x<0||y<0||x>=SIZE||y>=SIZE)return s.selected;if(s.grid[y*SIZE+x]!==HOLE)return y*SIZE+x;}return s.selected;};
  return {
    engine,chapters,tipText,boardHTML,busy,step,title:'Match-3',preview:bedPlan,
    words:{reveal:tx('Tausch ausführen','Do the swap'),direct:(n)=>tx(`davon <b>${n}</b> zum Ausführen`,`<b>${n}</b> can do the swap`),used:tx('ausgeführt','carried out')},
    rules:tx('Tausche zwei benachbarte Pflanzen, sodass mindestens drei gleiche in einer Reihe oder Spalte stehen. Vier in einer Reihe ergeben eine Pflanze, die ihre ganze Reihe oder Spalte gießt. Eine Ecke oder ein T ergibt eine Samenkapsel, die alles ringsum räumt. Fünf in einer Reihe ergeben eine Sonnenblume: Tausche sie mit einer Pflanze, und alle dieser Art verschwinden. Zwei Spezialpflanzen nebeneinander wirken zusammen stärker. Ein Tausch ohne Reihe kostet nichts. Erfülle alle Ziele, bevor die Züge aufgebraucht sind. Bedienung: tippen, wischen oder mit Pfeiltasten wählen und mit Eingabe tauschen. H fragt nach einem Denkanstoß.','Swap two neighbouring plants so that at least three of a kind line up in a row or column. Four in a line grow a plant that waters its whole row or column. A corner or T shape grows a seed pod that clears everything around it. Five in a line grow a sunflower: swap it with a plant and all of that kind disappear. Two special plants next to each other are stronger together. A swap without a line costs nothing. Reach every goal before you run out of moves. Controls: tap, swipe, or choose with the arrow keys and swap with Enter. H asks for a nudge.'),
    rating:tx('Gold und Silber gibt es, wenn genug Züge übrig sind. Mit Hinweisen ist höchstens Silber möglich, mit einem ausgeführten Tausch höchstens Bronze.','Gold and silver need enough moves left over. With hints the best is silver, with a swap done for you the best is bronze.'),
    legacy:(stats)=>Object.fromEntries(engine.LEVELS.flatMap((l)=>{const r=stats.records?.[`${l.difficulty}:${l.id}`];return r?.cleared===true?[[l.id,{medal:0,runs:1,...(Number.isInteger(r.score)&&r.score>=0?{best:{score:r.score}}:{})}]]:[];})),
    scene:(s)=>SCENE[engine.level(s).chapter],best:(s)=>({score:s.score,moves:s.moves}),
    label:(s)=>{const l=engine.level(s);return `${CHAPTER[l.chapter][0]} · ${tx('Level','Level')} ${l.number}`;},
    metric:(s)=>{const l=engine.level(s);return `<span class="m3-moves${s.movesLeft<=3?' low':''}" data-moves>${tx('Übrige Züge','Moves left')}: <b>${s.movesLeft}</b></span><span>${tx('Punkte','Score')}: <b>${s.score}</b></span><span>${tx(`Gold ab ${l.gold} übrigen`,`Gold with ${l.gold} left`)}</span>`;},
    solved:(s)=>s.movesLeft?`${tx('Geschafft! Übrige Züge','Done! Moves left')}: ${s.movesLeft}`:tx('Geschafft, mit dem letzten Zug!','Done, with the very last move!'),
    lost:(s)=>({title:tx('Keine Züge mehr','Out of moves'),text:`${tx('Es fehlten','Still missing')}: ${missing(s)}`}),
    width:()=>SIZE,freeId:(s)=>s.level,
    formHTML:(draft,state)=>{const d=draft.difficulty||state?.difficulty||'easy';return `<label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label><label>${tx('Beet','Bed')}<select name="level">${chapters.flatMap((c)=>c.levels.filter((l)=>l.difficulty===d).map((l)=>`<option value="${l.id}" ${l.id===(draft.level||state?.level)?'selected':''}>${c.name} ${l.number}</option>`)).join('')}</select></label>`;},
    free:(form,seed,training)=>({build:()=>engine.create({...form,seed,training})}),
    level:(l,training)=>engine.create({difficulty:l.difficulty,level:l.id,training,seed:crypto.getRandomValues(new Uint32Array(1))[0]}),
    toolsHTML:(s,locked,button)=>`<div class="m3-legend"><h2>${tx('Spezialpflanzen','Special plants')}</h2><ul><li>${plantSvg(0,1)}<span>${tx('Vier in einer Reihe: gießt Reihe oder Spalte','Four in a line: waters the row or column')}</span></li><li>${plantSvg(2,3)}<span>${tx('Ecke oder T: räumt alles ringsum','Corner or T: clears everything around')}</span></li><li>${plantSvg(0,4)}<span>${tx('Fünf in einer Reihe: nimmt alle einer Art','Five in a line: takes all of one kind')}</span></li></ul></div><div class="sp-actions">${button('again',tx('Von vorn','Start over'),locked||!s.moves)}</div>`,
    press:(s,i)=>engine.press(s,i),
    swipe:(s,dir,cell)=>{const [dx,dy]={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}[dir],[x,y]=pos(cell);return x+dx>=0&&y+dy>=0&&x+dx<SIZE&&y+dy<SIZE&&engine.swap(s,cell,cell+dx+dy*SIZE);},
    action:(s,a)=>a==='again'?engine.restart(s):false,key:()=>null,tick:engine.tick,
    mark:(s)=>({moves:s.moves}),
    after(root,s,before,calm){
      if(s.notice==='invalid'){tone('no',170,110,.05,.8);if(!calm)root.querySelector(`[data-cell="${s.selected}"] .m3-piece`)?.animate([{transform:'none'},{transform:'translateX(-9%)'},{transform:'translateX(9%)'},{transform:'none'}],{duration:180});return;}
      const t=engine.trace(s);if(s.moves!==before.moves+1||!t)return;if(calm)tone('clear',330,120,.06);else show(root,t);
    },
    celebrate:()=>{[0,140,280,420].forEach((d,i)=>setTimeout(()=>tone('home',[440,554,659,880][i],180,.06,1),d));},
  };
}
