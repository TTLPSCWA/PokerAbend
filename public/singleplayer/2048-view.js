// 2048-Ansicht: vier Farbwelten, bewegliche Kacheln, Ziele und Startbretter der Aufgaben
import * as engine from './2048-logic.js';
import {padHTML,directionOf} from './campaign-ui.js';
import {recordFor,withRecord} from './storage.js';
// Je Welt zwölf Kachelfarben von 2 bis 4096, danach gilt die letzte. [Fläche, Schrift], Kontrast mindestens 4,5:1 (geprüft im Test)
export const TONES={
  sunset:[['#f6e7cf','#4a2f1d'],['#f3d3a4','#4a2f1d'],['#f2b56b','#3d2210'],['#ee9450','#331a0b'],['#e5743f','#2a1006'],['#c94a33','#fff'],['#a93545','#fff'],['#862a56','#fff'],['#66275f','#fff'],['#4b2563','#fff'],['#ffd34d','#3a2300'],['#fff3c2','#5a2a00']],
  sea:[['#e3f4f2','#16404a'],['#bfe6e4','#123a44'],['#8fd3d6','#0e333d'],['#5dbcc6','#082b35'],['#33a0b5','#04222c'],['#1a7796','#fff'],['#175f8c','#fff'],['#1b4a80','#fff'],['#263a73','#fff'],['#33306a','#fff'],['#ffd08a','#3b2206'],['#fff0d6','#0f3550']],
  forest:[['#eef0d6','#33401d'],['#dbe3ab','#2f3d18'],['#bdd07a','#273413'],['#94b655','#1f2c0e'],['#6e9a43','#121d06'],['#437533','#fff'],['#2f6040','#fff'],['#275048','#fff'],['#6b4a2b','#fff'],['#8b4a22','#fff'],['#f0b73f','#33220a'],['#fff2c9','#3b4a12']],
  night:[['#2c3358','#dfe6ff'],['#363c74','#e6eaff'],['#463f91','#f0ecff'],['#6242ab','#fff'],['#8440b5','#fff'],['#a938a9','#fff'],['#c33186','#fff'],['#d3345b','#fff'],['#f0763f','#2a0d00'],['#f7a63a','#2c1500'],['#f9e04e','#2f2500'],['#8ff5d2','#06302a']],
};
const SCENE={sunset:null,sea:'meer',forest:'wald-nacht',night:null},LOOK={start:'sunset',grids:'sea',stones:'forest'};
const DIR={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]};
const tone=(v,world)=>TONES[world][Math.min(TONES[world].length,Math.log2(v))-1];
const play=(kind,freq,ms,vol,to=1)=>globalThis.Sound?.tone(`zz-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type:'sine',releaseLevel:.0005,releaseMs:ms},{game:'2048'});

export function createView({tx}){
  const CHAPTER={
    start:[tx('Sonnenhang','Sunny slope'),tx('Ziele auf dem gewohnten Raster, erst klein, dann größer.','Goals on the familiar grid, small ones first.')],
    grids:[tx('Meeresräume','Sea rooms'),tx('Andere Raster: enge Kammern, Flure und große Säle.','Other grids: tight chambers, hallways and large halls.')],
    stones:[tx('Waldlichtung','Forest clearing'),tx('Steine bewegen sich nicht und teilen das Feld. Manche Bretter sind schon halb voll.','Stones never move and divide the board. Some boards start half full.')],
  };
  const WORLD={sunset:tx('Abendrot','Sunset'),sea:tx('Meer','Sea'),forest:tx('Wald','Forest'),night:tx('Nachtlicht','Night light')};
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id).map((l)=>({...l,title:tx(...l.name)}))}));
  let chosen=null,last=null;
  const look=(s)=>s.world||LOOK[engine.level(s)?.chapter]||'sunset';
  const goalText=(g)=>g.score?tx(`${g.score} Punkte`,`${g.score} points`):g.count>1?tx(`${g.count} Kacheln mit ${g.tile}`,`${g.count} tiles of ${g.tile}`):tx(`Kachel ${g.tile}`,`Tile ${g.tile}`);
  const tileHTML=(v,world,extra='')=>{const [bg,ink]=tone(v,world);return `<span class="zz-tile len${String(v).length}${v>=2048?' top':''}${extra}" data-value="${v}" style="--tile:${bg};--ink:${ink}">${v}</span>`;};
  function boardHTML(s,locked){
    const world=look(s);chosen=s.world;
    return `<div class="zz-grid" data-world="${world}" data-size="${Math.max(s.w,s.h)}" style="--w:${s.w};--h:${s.h}" tabindex="0" role="group" aria-label="${tx('2048-Spielfeld; Pfeiltasten oder wischen','2048 board; arrow keys or swipe')}" ${locked&&s.status==='playing'?'inert':''}>${s.board.map((v,i)=>`<div class="zz-cell${v===engine.STONE?' stone':''}" role="img" data-number="${i}" aria-label="${tx('Zeile','Row')} ${Math.floor(i/s.w)+1}, ${tx('Spalte','column')} ${i%s.w+1}: ${v===engine.STONE?tx('Stein','stone'):v||tx('leer','empty')}">${v>0?tileHTML(v,world):''}</div>`).join('')}</div>`;
  }
  function preview(l){
    const world=LOOK[l.chapter],k=12,g=l.goal;
    return `<svg class="zz-plan" viewBox="0 0 ${l.w*k+2} ${l.h*k+2}" aria-hidden="true">${l.start.map((v,i)=>`<rect x="${i%l.w*k+2}" y="${Math.floor(i/l.w)*k+2}" width="10" height="10" rx="2" fill="${v>0?tone(v,world)[0]:v<0?'#8b93a0':'#ffffff26'}"/>`).join('')}</svg><span class="zz-goal">${g.score?`★ ${g.score}`:g.count>1?`${g.count} × ${g.tile}`:g.tile}</span>`;
  }
  const best=(s,stats)=>{const v=s.w===4?stats.highscore:recordFor(stats,{difficulty:`size${s.w}`}).score;return Number.isSafeInteger(v)&&v>0?v:0;};
  const goalHTML=(s)=>{const {have,need}=engine.toGoal(s),g=engine.goal(s);return `<span class="zz-target" data-goal>${tx('Ziel','Goal')}: <b>${goalText(g)}</b><i class="cp-bar" aria-hidden="true"><i style="width:${Math.min(100,g.tile&&g.count===1?100*Math.log2(have)/Math.log2(need):100*have/need)}%"></i></i></span>`;};
  const worldSelect=(value,shown=value)=>`<label class="zz-world">${tx('Farbwelt','Colour world')}<select name="world"><option value="">${tx('Passend zum Kapitel','Matching the chapter')}</option>${engine.WORLDS.map((k)=>`<option value="${k}" ${k===value?'selected':''}>${WORLD[k]}</option>`).join('')}</select>${shown?`<span class="zz-probe" aria-hidden="true">${[2,8,32,128,512].map((v)=>{const [bg,ink]=tone(v,shown);return `<i style="background:${bg};color:${ink}">${v}</i>`;}).join('')}</span>`:''}</label>`;
  const known=(v)=>engine.WORLDS.includes(v)?v:null;
  const random=()=>crypto.getRandomValues(new Uint32Array(1))[0];
  const make=(options,world=chosen)=>Object.assign(engine.create(options),{world});
  const go=(s,dir)=>{last=engine.move(s,dir);return last.changed||s.status==='lost';};
  return {
    engine,chapters,boardHTML,preview,noHelp:true,title:'2048',
    rules:tx('Schiebe alle Kacheln mit Pfeiltasten, WASD, den Richtungsknöpfen oder einer Wischgeste. Gleiche Nachbarn verbinden sich einmal pro Zug. Nach jedem Zug, der etwas bewegt, erscheint eine neue 2 oder 4. Steine bleiben liegen, Kacheln rutschen nur bis zu ihnen. Im freien Spiel geht es nach dem Ziel weiter, und Rückgängig nimmt bis zu 20 Züge samt neuer Kachel zurück. In den Aufgaben sind drei Rücknahmen erlaubt. Z nimmt einen Zug zurück.','Slide all tiles with the arrow keys, WASD, the direction buttons or a swipe. Equal neighbours merge once per move. After every move that shifts something a new 2 or 4 appears. Stones stay put and tiles only slide up to them. Free play continues after the goal, and undo takes back up to 20 moves including the new tile. Challenges allow three undos. Z takes back a move.'),
    rating:tx('Jede gelöste Aufgabe gibt mindestens Bronze. Für Silber und Gold zählen die Züge.','Every solved challenge earns at least bronze. Silver and gold depend on the number of moves.'),
    scene:(s)=>SCENE[look(s)],best:(s)=>({score:s.score,moves:s.moves,timeMs:s.elapsedMs}),
    label:(s)=>{chosen=s.world;const l=engine.level(s);return l?`${CHAPTER[l.chapter][0]} ${l.number} · ${tx(...l.name)}`:`${tx('Freies Spiel','Free play')} · ${s.w} × ${s.h}`;},
    metric(s,stats){const l=engine.level(s);return `${goalHTML(s)}<span>${tx('Punkte','Score')}: <b data-score>${s.score}</b></span><span data-moves>${tx('Züge','Moves')}: <b>${s.moves}</b>${l?.limit?`/${l.limit}`:''}</span>${l?`<span>${tx(`Gold bis ${l.gold}, Silber bis ${l.silver} Züge`,`Gold up to ${l.gold}, silver up to ${l.silver} moves`)}</span>`:`<span data-best>${tx('Bestwert','Personal best')}: <b>${Math.max(best(s,stats),s.score)}</b></span>`}`;},
    highscore(s,stats){if(s.level||s.score<=best(s,stats))return null;return s.w===4?{...stats,highscore:s.score}:{...stats,...withRecord(stats,{difficulty:`size${s.w}`},{score:s.score})};},
    solved:(s)=>`${tx('Geschafft','Done')}: ${goalText(engine.goal(s))}`,
    note:(s)=>`${tx('Punkte','Score')}: ${s.score} · ${tx('Züge','Moves')}: ${s.moves}${s.undone?` · ${tx('Zurückgenommen','Taken back')}: ${s.undone}`:''}`,
    lost(s){const l=engine.level(s),{have,need}=engine.toGoal(s),out=l?.limit&&s.moves>=l.limit;return {title:out?tx('Zuggrenze erreicht','Out of moves'):tx('Keine Züge mehr','No moves left'),text:s.won?`${tx('Endstand','Final score')}: ${s.score}`:`${tx('Ziel','Goal')}: ${goalText(engine.goal(s))}. ${tx('Erreicht','Reached')}: ${have}/${need}`};},
    extras:(s,button)=>`${s.status==='won'&&!s.level?button('continue',tx('Weiterspielen','Keep playing')):''}${engine.undosLeft(s)&&(!s.level||s.status==='lost')?button('undo',`${tx('Zug zurück','Undo move')}${s.level?` (${engine.undosLeft(s)})`:''}`):''}`,
    again:(s)=>make({seed:random(),size:s.w},s.world),
    width:(s)=>s.w,freeId:(s)=>`free-${s.w}`,
    formHTML:(draft,state,progress,stats)=>{const size=Number(draft.size)||(!state?.level&&state?.w)||4;return `<label>${tx('Raster','Grid')}<select name="size">${Object.entries(engine.GRIDS).map(([n,g])=>`<option value="${n}" ${Number(n)===size?'selected':''}>${n} × ${n} · ${tx('Ziel','goal')} ${g}</option>`).join('')}</select></label>${worldSelect(draft.world??state?.world)}<p>${tx('Bestwert','Personal best')} 4 × 4: <b>${best({w:4},stats)}</b></p>`;},
    free:(form,seed)=>({build:()=>make({seed,size:Number(form.size)},known(form.world))}),
    level:(l)=>make({level:l.id,seed:random()}),
    toolsHTML:(s,locked,button)=>`${padHTML(tx,button,locked)}<div class="sp-actions">${button('undo',`${tx('Zug zurück','Undo move')}${s.level?` (${engine.undosLeft(s)})`:''}`,locked||!s.undo.length||!engine.undosLeft(s))}${button('again',tx('Von vorn','Start over'),locked||!s.moves)}</div>${worldSelect(s.world,look(s))}`,
    changed:(s,t)=>t.name==='world'&&(s.world=known(t.value),true),
    press:()=>false,swipe:go,
    action(s,a){if(DIR[a])return go(s,a);last=null;return a==='continue'?engine.continueGame(s):a==='again'?!!Object.assign(s,make({level:s.level,size:s.w,seed:random()},s.world)):false;},
    key(s,event){const dir=directionOf(event);if(dir)return ()=>go(s,dir);return event.key.toLowerCase()==='z'?()=>{last=null;return engine.undo(s);}:null;},
    tick:engine.tick,mark:(s)=>s.moves,
    // Das neue Brett steht sofort. Kacheln rutschen von ihrem alten Platz, zwei gleiche treffen sich und springen auf.
    after(root,s,moves,calm){
      const m=last;last=null;if(!m?.changed||s.moves!==moves+1)return;const big=Math.max(0,...m.merged.map((i)=>s.board[i]));
      if(big)play('merge',220+Math.min(11,Math.log2(big))*48,120,.06,1.35);else play('slide',190,50,.03,.9);
      if(calm)return;const cell=(i)=>root.querySelector(`[data-number="${i}"]`),world=look(s),W=s.w;
      const path=({from,to})=>[{transform:`translate(calc(${from%W-to%W}*(100% + var(--gap))),calc(${Math.floor(from/W)-Math.floor(to/W)}*(100% + var(--gap))))`},{transform:'none'}],slide={duration:120,easing:'cubic-bezier(.3,.1,.2,1)'};
      for(const x of m.motions){
        const box=cell(x.to),pair=m.merged.includes(x.to);if(!box||!pair&&x.from===x.to)continue;
        if(!pair){box.firstElementChild?.animate(path(x),slide);continue;}
        box.insertAdjacentHTML('beforeend',tileHTML(x.value,world,' ghost'));const el=box.lastElementChild;el.setAttribute('aria-hidden','true');el.animate(path(x),slide).finished.then(()=>el.remove(),()=>el.remove());
      }
      for(const i of m.merged)cell(i)?.firstElementChild.animate([{transform:'scale(.6)',opacity:0},{transform:'scale(1.14)',opacity:1,offset:.55},{transform:'none',opacity:1}],{duration:170,delay:100,fill:'backwards',easing:'ease-out'});
      cell(m.spawned)?.firstElementChild?.animate([{transform:'scale(.3)',opacity:0},{transform:'none',opacity:1}],{duration:150,delay:90,fill:'backwards',easing:'ease-out'});
    },
    celebrate(root){
      [0,130,260].forEach((d,i)=>setTimeout(()=>play('home',[392,494,659][i],200,.06),d));
      root.querySelectorAll('.zz-tile').forEach((el,i)=>el.animate([{transform:'none'},{transform:'translateY(-9%)'},{transform:'none'}],{duration:300,delay:260+i*25,easing:'ease-out'}));
    },
  };
}
