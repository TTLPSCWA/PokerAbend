// Sokoban-Ansicht: fünf Lagerwelten, Figur, Kisten und Hinweistexte
import * as engine from './sokoban-logic.js';
import {walk} from './sokoban-solver.js';
// Farben der Lagerpläne in der Levelauswahl, die großen Lager färbt sokoban.css
const PLAN={harbor:['#5d7891','#d9a35f'],garden:['#5f8a5a','#d98b5b'],kiln:['#9b5f4a','#e0b060'],ice:['#4f7f9f','#a9e0f5'],stars:['#6a5aa8','#e59ad0']};
const SCENE={harbor:'meer',garden:'wald-nacht',kiln:'kamin',ice:'stadtregen',stars:'wald-nacht'};
const CRATE={
  harbor:'<rect x="8" y="10" width="84" height="80" rx="6" fill="#8a5a30"/><rect x="8" y="10" width="84" height="66" rx="6" fill="#c98d4e"/><path d="M8 32h84M8 54h84" stroke="#8a5a30" stroke-width="4"/><path d="M20 10v66M80 10v66" stroke="#e3b277" stroke-width="9"/>',
  garden:'<path d="M12 44h76l-7 46H19z" fill="#a8542f"/><rect x="8" y="34" width="84" height="16" rx="5" fill="#cf7446"/><g fill="#4f9a4c"><circle cx="30" cy="28" r="16"/><circle cx="68" cy="28" r="16"/></g><circle cx="50" cy="18" r="16" fill="#74bd62"/><g fill="#ffe08a"><circle cx="50" cy="16" r="5"/><circle cx="29" cy="27" r="4"/><circle cx="70" cy="27" r="4"/></g>',
  kiln:'<rect x="8" y="78" width="84" height="12" rx="3" fill="#6b4a2c"/><g fill="#c8623f"><rect x="10" y="56" width="38" height="20" rx="3"/><rect x="52" y="56" width="38" height="20" rx="3"/><rect x="10" y="12" width="38" height="20" rx="3"/><rect x="52" y="12" width="38" height="20" rx="3"/></g><g fill="#e08a5f"><rect x="10" y="34" width="18" height="20" rx="3"/><rect x="31" y="34" width="38" height="20" rx="3"/><rect x="72" y="34" width="18" height="20" rx="3"/></g>',
  ice:'<rect x="9" y="12" width="82" height="78" rx="12" fill="#6fb2d6"/><rect x="9" y="12" width="82" height="62" rx="12" fill="#bfe8f8"/><path d="M22 58 46 22M36 64l28-42" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M70 66l10-14" stroke="#8fcbe6" stroke-width="5" stroke-linecap="round"/>',
  stars:'<rect x="8" y="22" width="84" height="68" rx="8" fill="#4b3a86"/><path d="M8 48V30a18 18 0 0 1 18-18h48a18 18 0 0 1 18 18v18z" fill="#7a63c4"/><path d="M8 48h84" stroke="#f0c95c" stroke-width="7"/><path d="m50 34 6 12 13 2-10 9 3 13-12-6-12 6 3-13-10-9 13-2z" fill="#f0c95c"/>',
};
const CHECK='<circle cx="78" cy="22" r="17" fill="#1f5b34" stroke="#fff" stroke-width="4"/><path d="m70 22 6 7 11-13" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>';
const svg=(cls,inner)=>`<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">${inner}</svg>`;
// Von vorn, von hinten und von der Seite. Links ist die gespiegelte rechte Seite.
function worker(dir){
  const back=dir==='up',side=dir==='left'||dir==='right';
  return svg('wh-worker',`<g${dir==='left'?' transform="matrix(-1 0 0 1 100 0)"':''}><path d="M34 92V74h12v18zM54 92V74h12v18z" fill="#2c3550"/><path d="M28 78V56a22 16 0 0 1 44 0v22z" fill="var(--wh-coat)"/>${back?'':`<path d="M${side?56:44} 48h12v30H${side?56:44}z" fill="#fff5" />`}<path d="${side?'M56 58h26':'M26 60v14M74 60v14'}" stroke="var(--wh-coat)" stroke-width="11" stroke-linecap="round"/><circle cx="50" cy="32" r="19" fill="#f0c39a"/><path d="M29 30a21 20 0 0 1 42 0${back?'v10a21 10 0 0 1-42 0':''}z" fill="var(--wh-cap)"/>${back?'':side?'<path d="M66 28h14v6H62z" fill="var(--wh-cap)"/><circle cx="61" cy="38" r="3" fill="#2a2320"/>':'<path d="M27 28h46v6H27z" fill="var(--wh-cap)"/><circle cx="43" cy="40" r="3" fill="#2a2320"/><circle cx="57" cy="40" r="3" fill="#2a2320"/>'}</g>`);
}

export function sokobanView({tx}){
  const WORLD={harbor:[tx('Hafenspeicher','Harbour store'),tx('Zwei Kisten, kurze Wege.','Two crates, short routes.')],garden:[tx('Gewächshaus','Greenhouse'),tx('Die Reihenfolge wird wichtig.','Order starts to matter.')],kiln:[tx('Ziegelei','Brickworks'),tx('Mehr Kisten, enge Gänge.','More crates, narrow aisles.')],ice:[tx('Eiskeller','Ice cellar'),tx('Kisten müssen erst aus dem Weg.','Crates must first get out of the way.')],stars:[tx('Sternwarte','Observatory'),tx('Fünf und sechs Kisten, viele Umwege.','Five and six crates, many detours.')]};
  const NAMES={easy:tx('Leicht','Easy'),normal:tx('Mittel','Medium'),hard:tx('Schwer','Hard')};
  const DIR={up:tx('nach oben','up'),down:tx('nach unten','down'),left:tx('nach links','to the left'),right:tx('nach rechts','to the right')};
  const chapters=Object.entries(WORLD).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.world===id)}));
  const plan=(l)=>{const walls=new Set(l.walls),[wall,crate]=PLAN[l.world],box=(i,d)=>`M${i%l.width+d} ${Math.floor(i/l.width)+d}h${1-2*d}v${1-2*d}h${2*d-1}z`;const inner=(i)=>[-1,0,1].some((y)=>[-1,0,1].some((x)=>{const at=i+y*l.width+x,cx=i%l.width+x;return cx>=0&&cx<l.width&&at>=0&&at<l.width*l.height&&!walls.has(at);}));
    return `<svg class="wh-plan" viewBox="0 0 ${l.width} ${l.height}" aria-hidden="true"><path fill="${wall}" d="${l.walls.filter(inner).map((i)=>box(i,0)).join('')}"/><path fill="none" stroke="#fff3c4" stroke-width=".14" d="${l.goals.map((i)=>box(i,.22)).join('')}"/><path fill="${crate}" d="${l.crates.map((i)=>box(i,.12)).join('')}"/></svg>`;};
  // Wohin schaut die Figur? Der letzte Schritt verrät es.
  function facing(s){const last=s.undo.at(-1);if(!last||last.player===s.player)return 'down';const w=engine.level(s).width;return {1:'right',[-1]:'left',[w]:'down',[-w]:'up'}[s.player-last.player]||'down';}
  function boardHTML(s,locked){
    const l=engine.level(s),walls=new Set(l.walls),goals=new Set(l.goals),crates=new Set(s.crates),t=s.tip,push=t?.tech==='push'?t:null,path=new Set();
    if(push&&push.stage===2)for(let i=0,at=push.at;i<push.count;i++)path.add(at=engine.destination(l,at,push.dir));
    const open=(i)=>i>=0&&i<l.width*l.height&&!walls.has(i),cells=[];
    for(let i=0;i<l.width*l.height;i++){
      const x=i%l.width,y=Math.floor(i/l.width);
      if(walls.has(i)){const near=[-1,0,1].some((dy)=>[-1,0,1].some((dx)=>x+dx>=0&&x+dx<l.width&&open(i+dy*l.width+dx)));cells.push(`<span class="wh-${near?'wall':'void'}${near&&open(i+l.width)?' face':''}"></span>`);continue;}
      const crate=crates.has(i),goal=goals.has(i),here=s.player===i,what=here?goal?tx('Figur auf Ziel','Worker on target'):tx('Figur','Worker'):crate?goal?tx('Kiste auf Ziel','Crate on target'):tx('Kiste','Crate'):goal?tx('Ziel','Target'):tx('Boden','Floor');
      cells.push(`<button type="button" data-cell="${i}" tabindex="${here?0:-1}" class="wh-cell${goal?' goal':''}${crate?' crate':''}${here?' worker':''}${push?.at===i?' tip-cell':''}${path.has(i)?' tip-unit':''}" aria-label="${tx('Zeile','Row')} ${y+1}, ${tx('Spalte','column')} ${x+1}: ${what}">${crate?svg('wh-crate',CRATE[l.world]+(goal?CHECK:'')):here?worker(facing(s)):''}</button>`);
    }
    return `<div class="wh-field${s.status==='won'?' won':''}" data-world="${l.world}" style="--columns:${l.width};--rows:${l.height}" role="group" aria-label="${tx('Lager','Warehouse')} ${l.number}" ${locked&&s.status==='playing'?'inert':''}>${cells.join('')}</div>`;
  }
  const pushes=(n)=>I18n.count(n,'Schübe','push|pushes');
  function tipText(s,t){
    if(t.tech==='back')return t.stage===1?tx('So geht das Lager nicht mehr auf. Mindestens eine Kiste kommt nicht mehr an ein Ziel.','The warehouse cannot be solved from here. At least one crate can no longer reach a target.'):`${tx('Bis dahin war es noch lösbar. Nimm zurück','It could still be solved before that. Take back')}: ${pushes(t.count)}.`;
    if(t.stage===1)return tx('Die markierte Kiste ist als Nächste dran. Überlege, von welcher Seite du sie schieben musst.','The marked crate is next. Think about which side you have to push it from.');
    return `${tx('Schiebe die markierte Kiste','Push the marked crate')} ${DIR[t.dir]}: ${I18n.count(t.count,'Felder','cell|cells')}.`;
  }
  function tone(kind,freq,ms,vol){globalThis.Sound?.tone(`wh-${kind}`,{freq,glideTo:freq*(kind==='push'?.8:1.25),glideMs:ms,ms:ms+40,vol,type:kind==='push'?'triangle':'sine',releaseLevel:.0005,releaseMs:ms},{game:'sokoban'});}
  const arrows={up:'↑',left:'←',down:'↓',right:'→'};
  return {
    engine,chapters,tipText,boardHTML,title:'Sokoban',plan,
    words:{reveal:tx('Schub ausführen','Do the push'),direct:(n)=>tx(`davon <b>${n}</b> zum Ausführen`,`<b>${n}</b> can do the push`),used:tx('ausgeführt','carried out')},
    rules:tx('Schiebe jede Kiste auf ein Ziel. Du kannst schieben, aber nicht ziehen, und immer nur eine Kiste. In einer Ecke ohne Ziel ist eine Kiste verloren. Bewegen: Pfeiltasten, WASD, Wischen oder die Richtungsknöpfe. Tippe auf ein freies Feld, um dorthin zu laufen, und auf eine Kiste neben dir, um sie zu schieben. Z nimmt einen Schritt zurück, U den letzten Schub, H fragt nach einem Denkanstoß. Jedes Lager ist nachweislich lösbar, die kleinste Zahl an Schüben steht über dem Feld.','Push every crate onto a target. You can push but never pull, and only one crate at a time. A crate in a corner without a target is lost. Move with the arrow keys, WASD, swipes or the direction buttons. Tap a free cell to walk there, or a crate next to you to push it. Z takes back one step, U the last push, H asks for a nudge. Every warehouse is proven solvable; the lowest number of pushes is shown above the board.'),
    legacy:(stats)=>Object.fromEntries(engine.LEVELS.flatMap((l)=>{const r=stats.records?.[`${l.difficulty}:${l.id}`],n=(v)=>Number.isFinite(v)&&v>=0;return n(r?.timeMs)?[[l.id,{medal:3,runs:1,best:{timeMs:Math.round(r.timeMs),...(n(r.pushes)?{pushes:r.pushes}:{}),...(n(r.moves)?{moves:r.moves}:{})}}]]:[];})),
    preview:plan,scene:(s)=>SCENE[engine.level(s).world],best:(s)=>({timeMs:s.elapsedMs,pushes:s.pushes,moves:s.moves}),
    label:(s)=>{const l=engine.level(s);return `${WORLD[l.world][0]} · ${tx('Lager','Warehouse')} ${l.number}`;},
    metric:(s)=>{const l=engine.level(s);return `<span data-pushes>${tx('Schübe','Pushes')} (${tx('mindestens','at least')} ${l.par}): <b>${s.pushes}</b></span><span>${tx('Schritte','Steps')}: <b>${s.moves}</b></span><span>${tx('Am Ziel','On target')}: ${s.crates.filter((i)=>l.goals.includes(i)).length}/${l.goals.length}</span>`;},
    solved:(s)=>s.pushes<=engine.level(s).par?tx('Perfekt! Weniger Schübe gehen nicht.','Perfect! Fewer pushes are impossible.'):`${tx('Lager aufgeräumt','Warehouse tidied')}: ${pushes(s.pushes)}`,
    width:(s)=>engine.level(s).width,freeId:(s)=>s.level,
    formHTML:(draft,state)=>{const d=draft.difficulty||state?.difficulty||'easy',levels=engine.LEVELS.filter((l)=>l.difficulty===d);return `<label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label><label>${tx('Lager','Warehouse')}<select name="level">${levels.map((l)=>`<option value="${l.id}" ${l.id===(draft.level||state?.level)?'selected':''}>${WORLD[l.world][0]} ${l.number}</option>`).join('')}</select></label>`;},
    free:(form,seed,training)=>({build:()=>engine.create({...form,seed,training})}),
    level:(l,training)=>engine.create({difficulty:l.difficulty,level:l.id,training}),
    toolsHTML:(s,locked,button)=>`<div class="wh-pad" role="group" aria-label="${tx('Richtung','Direction')}">${Object.keys(arrows).map((d)=>button(d,`<span aria-hidden="true">${arrows[d]}</span><span class="sr-only">${DIR[d]}</span>`,locked,`data-dir="${d}"`)).join('')}</div><div class="sp-actions">${button('undo',tx('Schritt zurück','Undo step'),locked||!s.undo.length)}${button('undo-push',tx('Schub zurück','Undo push'),locked||!s.pushes||!s.undo.length)}${button('again',tx('Von vorn','Start over'),locked||!s.undo.length)}</div>`,
    press:(s,i)=>engine.go(s,i),swipe:(s,dir)=>engine.move(s,dir),
    // „Von vorn“ behält verbrauchte Hilfen, sonst wäre es ein Weg, das Budget aufzufüllen
    action:(s,a)=>a==='undo-push'?engine.undoPush(s):a==='again'?engine.reset(s):arrows[a]?engine.move(s,a):false,
    key:(s,event)=>{const k=event.key.length===1?event.key.toLowerCase():event.key,dir={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'}[k];const act=dir?()=>engine.move(s,dir):k==='z'?()=>engine.undo(s):k==='u'?()=>engine.undoPush(s):null;return act&&Object.assign(act,{repeat:true});},
    tick:engine.tick,
    mark:(s)=>({player:s.player,crates:[...s.crates],pushes:s.pushes}),
    // Figur und Kiste gleiten vom alten zum neuen Feld
    after(root,s,before,calm){
      const l=engine.level(s),gone=before.crates.filter((i)=>!s.crates.includes(i)).length,moved=gone>0,from=before.crates.find((i)=>!s.crates.includes(i)),to=s.crates.find((i)=>!before.crates.includes(i));
      if(s.pushes>before.pushes)l.goals.includes(to)?tone('home',520,120,.07):tone('push',150,90,.06);
      if(before.player===s.player||calm||gone>1)return;
      const shift=(a,b)=>`translate(${(a%l.width-b%l.width)*100}%,${(Math.floor(a/l.width)-Math.floor(b/l.width))*100}%)`;
      const path=moved?null:walk(l,before.player,s.crates,s.player),steps=[before.player,...(path||[s.player])];
      root.querySelector('.wh-worker')?.animate(steps.map((i)=>({transform:shift(i,s.player)})),{duration:Math.min(420,100*Math.max(1,steps.length-1)),easing:steps.length>2?'linear':'ease-out'});
      if(gone===1)root.querySelector(`[data-cell="${to}"] .wh-crate`)?.animate([{transform:shift(from,to)},{transform:'none'}],{duration:110,easing:'ease-out'});
    },
    celebrate:(root)=>{[0,130,260].forEach((d,i)=>setTimeout(()=>tone('home',[520,660,790][i],160,.07),d));root.querySelectorAll('.wh-crate').forEach((c,i)=>c.animate([{transform:'translateY(0)'},{transform:'translateY(-18%)'},{transform:'translateY(0)'}],{duration:420,delay:120+i*90,easing:'ease-out'}));},
  };
}
