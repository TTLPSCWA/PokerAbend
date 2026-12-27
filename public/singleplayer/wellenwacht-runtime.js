// Oberfläche von Wellenwacht: Missionen, Einsatzbesprechung, Spielfeld mit Bauleiste. Regeln stehen in wellenwacht-logic.js.
import * as td from './wellenwacht-logic.js';
import * as saves from './storage.js';
import {keepScroll} from './scroll.js';
import {CHAPTERS} from './wellenwacht-maps.js';
import {createScene,paintThumb} from './wellenwacht-art.js';
import {readProgress,recordResult,nextOpen} from './progress.js';
import {campaignHTML,medalHTML,medalName} from './campaign-ui.js';

const ID='wellenwacht',KINDS=Object.keys(td.TOWERS),endlessId=(map)=>`wwe-${map}`;
// Kurze Töne je Turm: Anfang, Ende, Dauer, Lautstärke
const TONES={bolt:[900,520,45,.012],cannon:[150,48,170,.05],frost:[1250,1700,90,.012],arc:[520,1500,80,.018],lance:[1900,300,190,.02],venom:[330,180,120,.016],stun:[2200,90,260,.03]};
const AMBIENT={delta:'meer',meadow:'wald-nacht',forest:'wald-nacht',swamp:'wald-nacht'};
export function mount(root,id,memory,ctx){
  const {tx}=ctx,abort=new AbortController(),storage=saves.openStorage(()=>localStorage);
  const loaded=memory?{state:memory.state,status:memory.saveStatus}:saves.load(storage,ID,td.restore);
  let state=loaded.state,saveStatus=loaded.status,setup=memory?.setup??!state,chosen=memory?.chosen||'bolt',zoom=memory?.zoom??matchMedia('(max-width:600px),(pointer:coarse)').matches,draft=memory?.draft||{},viewScroll=memory?.viewScroll||{x:0,y:0},progress=readProgress(storage,ID),message='',result=null,raf=0,last=0,lastSave=0,dead=false,observer=null,uiKey='',bannerUntil=0,lastTone={};
  const scene=createScene({onShot:shotSound}),on=(target,type,fn)=>target.addEventListener(type,fn,{signal:abort.signal}),q=(s)=>root.querySelector(s);
  const button=(action,text,disabled=false,extra='')=>`<button type="button" class="btn btn-ghost" data-action="${action}" ${disabled?'disabled':''} ${extra}>${text}</button>`;
  const rank=(d)=>({easy:tx('Leicht','Easy'),normal:tx('Normal','Normal'),hard:tx('Schwer','Hard')})[d],name=(x)=>tx(...x.name);
  const chapters=CHAPTERS.map((c)=>({id:c.id,name:tx(...c.name),text:tx(...c.text),levels:c.maps.map((map)=>{const n=td.MISSIONS.findIndex((m)=>m.map===map);return {id:td.MISSIONS[n].id,number:n+1,title:name(td.MAPS[map]),map};})})),levels=chapters.flatMap((c)=>c.levels);
  const locked=()=>state.paused||state.status!=='playing',tower=()=>state.towers.find((t)=>t.cell===state.selected);
  const thumb=(data,cls='')=>`<canvas class="${cls}" aria-hidden="true" ${Object.entries(data).map(([k,v])=>`data-${k}="${v}"`).join(' ')}></canvas>`;
  const paint=(scope=root)=>scope.querySelectorAll('canvas[data-thumb],canvas[data-turret],canvas[data-foe]').forEach(paintThumb);
  function tone(kind,[from,to,ms,vol]){const now=performance.now();if(now-(lastTone[kind]||0)<110)return;lastTone[kind]=now;globalThis.Sound?.tone(`ww-${kind}`,{freq:from,glideTo:to,glideMs:ms,ms:ms+30,vol,type:kind==='cannon'?'triangle':'sine',releaseLevel:.0005,releaseMs:ms},{game:ID});}
  function shotSound(shot){if(!shot.side&&TONES[shot.kind])tone(shot.kind,TONES[shot.kind]);}
  function ambience(){globalThis.Sound?.ambient(!setup&&state&&!locked()?AMBIENT[td.MAPS[state.map].theme]||null:null);}
  function persist(){if(!state)return;saveStatus=saves.save(storage,ID,state)?'saved':'unavailable';lastSave=performance.now();updateSave();}
  function updateSave(){const el=q('[data-save]');if(el)el.textContent=saveStatus==='unavailable'||progress.status==='unavailable'?tx('Speichern nicht verfügbar – halte diesen Tab offen.','Saving unavailable — keep this tab open.'):state?tx('Automatisch in diesem Browser gespeichert','Automatically saved in this browser'):tx('Private Spielstände in diesem Browser','Private saves in this browser');}
  const special=(k)=>[k.splash&&tx('Flächenschaden','Area damage'),k.slow&&tx(`bremst um ${Math.round((1-k.slow)*100)} %`,`slows by ${Math.round((1-k.slow)*100)}%`),k.chain&&tx(`trifft bis zu ${k.chain} Gegner`,`hits up to ${k.chain} enemies`),k.pierce&&tx('ignoriert Panzerung','ignores armour'),k.poison&&tx(`${Math.round(k.poison)} Giftschaden je Sekunde`,`${Math.round(k.poison)} poison damage per second`),k.boost&&tx(`Nachbartürme +${Math.round(k.boost*100)} % Schaden`,`neighbouring towers +${Math.round(k.boost*100)}% damage`),!k.air&&!k.boost&&tx('trifft keine Flieger','cannot hit flyers')].filter(Boolean).join(' · ');
  const trait=(e)=>[e.boss&&tx('Endgegner','Boss'),e.fly&&tx('fliegt','flies'),e.armor&&tx('gepanzert','armoured'),e.heal&&tx('heilt andere','heals others'),e.split&&tx('teilt sich','splits'),e.warm&&tx('nicht zu bremsen','cannot be slowed'),e.brood&&tx('bringt Schwärmer hervor','releases swarm motes'),e.stun&&tx('lähmt Türme','stuns towers')].filter(Boolean).join(', ');
  function goalText(M,s){
    const g=M.goal;return {hold:tx(`Überstehe ${M.waves} Wellen.`,`Survive ${M.waves} waves.`),towers:tx(`Überstehe ${M.waves} Wellen mit höchstens ${g.max} Türmen.`,`Survive ${M.waves} waves with at most ${g.max} towers.`),hoard:tx(`Besitze am Ende einer Welle ${g.coins} Münzen. Du hast ${M.waves} Wellen Zeit.`,`Hold ${g.coins} coins at the end of a wave. You have ${M.waves} waves.`),storm:tx(`Überstehe ${M.waves} Wellen. Sie kommen von selbst, mit ${g.rest} Sekunden Pause.`,`Survive ${M.waves} waves. They come on their own, ${g.rest} s apart.`),guard:tx(`Überstehe ${M.waves} Wellen. Der letzte Endgegner darf nicht durchkommen.`,`Survive ${M.waves} waves. The final boss must not get through.`)}[g.type]+(s&&g.type==='towers'?` ${s.towers.length}/${g.max}`:'');
  }
  function frame(){
    root.innerHTML=`<section class="singleplayer solo-wellenwacht solo-logic" aria-label="Wellenwacht" data-solo="${ID}"><header class="sp-heading"><div><a href="#spiele/einzelspieler">← ${tx('Einzelspieler','Single player')}</a><h1>Wellenwacht</h1></div><div class="sp-common sp-actions">${button('pause',tx('Pause','Pause'),!state)}${button('new',tx('Übersicht','Overview'))}</div></header><p data-save class="sp-save" role="status"></p><div data-content></div><details class="sp-details"><summary>${tx('Regeln & Bedienung','Rules & controls')}</summary><p>${tx('Wähle einen Turm und tippe auf ein freies Feld. Du siehst Reichweite und Platz, ein zweiter Tipp baut. Auf offenem Gelände suchen die Gegner immer den kürzesten Weg um deine Türme herum. Ganz zumauern kannst du ihn nicht. Flieger nehmen den geraden Weg über alles hinweg.','Pick a tower and tap a free cell. You see its range, a second tap builds. On open ground enemies always take the shortest way around your towers. You cannot wall it off completely. Flyers go straight over everything.')}</p><p>${tx('Jeder Turm hat vier Stufen. Bei der vierten wählst du eine von zwei Spezialisierungen. Verkaufen bringt 65 % zurück. Anhöhen geben mehr Reichweite, Morast bremst die Gegner.','Every tower has four levels. At the fourth you choose one of two specialisations. Selling returns 65%. High ground adds range, mud slows enemies.')}</p><p>${tx('Gold gibt es, wenn noch 90 % der Basis stehen, Silber ab der Hälfte. Auf „Leicht“ ist Silber das Höchste.','Gold needs 90% of the base intact, silver half of it. On Easy, silver is the best rating.')}</p><p>${tx('Tasten: Pfeile bewegen die Auswahl, 1–7 wählt den Turm, Enter baut, U baut aus, N startet die Welle, Leertaste pausiert.','Keys: arrows move the selection, 1–7 pick a tower, Enter builds, U upgrades, N starts the wave, Space pauses.')}</p></details><details class="sp-details"><summary>${tx('Einstellungen','Settings')}</summary><div class="sp-settings">${ctx.preferences()}</div><p>${tx('Effekte und Atmosphäre regelst du getrennt in den allgemeinen Einstellungen unter „Ton“.','Effects and atmosphere have separate volumes in the general settings under “Sound”.')}</p></details><p class="sp-footnote">${tx('Spielstände, Bewertungen und Bestwerte bleiben in diesem Browser. Keine öffentliche Rangliste. Beim Verlassen oder im Hintergrund pausiert das Spiel.','Saves, ratings and bests stay in this browser. No public leaderboard. Leaving or hiding the tab pauses the game.')}</p></section>`;
    updateSave();
  }
  function render(){keepScroll(paintPage);}
  function paintPage(){
    const scroller=q('.ww-scroll');if(scroller)viewScroll={x:scroller.scrollLeft,y:scroller.scrollTop};
    const back=focusBack();cancelAnimationFrame(raf);raf=0;observer?.disconnect();observer=null;uiKey='';
    const pause=q('.sp-heading [data-action="pause"]');pause.disabled=setup||state?.status!=='playing';pause.textContent=!setup&&state?.paused?tx('Fortsetzen','Resume'):tx('Pause','Pause');q('.sp-heading [data-action="new"]').disabled=setup;
    q('[data-content]').innerHTML=setup?startHTML():gameHTML();ambience();
    if(setup)paint();
    else{const scroll=q('.ww-scroll');scroll.scrollLeft=viewScroll.x;scroll.scrollTop=viewScroll.y;observer=new ResizeObserver(()=>{draw();paint();});observer.observe(q('.ww-board'));update();draw();schedule();}
    back();
  }
  function focusBack(){
    const f=document.activeElement,keys=['cell','action','tower','chapter','filter','level','rank','aim'],k=f&&root.contains(f)&&keys.find((k)=>f.dataset?.[k]!==undefined);if(!k)return ()=>{};
    const selector=`button[data-${k}="${f.dataset[k]}"]${f.dataset.branch?`[data-branch="${f.dataset.branch}"]`:''},input[data-${k}="${f.dataset[k]}"],select[data-${k}]`;return ()=>{if(!f.isConnected)q(selector)?.focus({preventScroll:true});};
  }
  // ---------- Start: Missionen, Einsatzbesprechung, freies Spiel ----------
  const currentMission=()=>td.mission(draft.level)||td.mission((nextOpen(levels,progress.levels)||levels[0]).id);
  function briefingHTML(){
    const M=currentMission(),level=levels.find((l)=>l.id===M.id),e=progress.levels[M.id],d=draft.rank||'normal',s=td.create({mission:M.id,difficulty:d}),bosses=Object.entries(M.bosses);
    return `<section class="lg-card ww-brief" aria-label="${tx('Einsatzbesprechung','Briefing')}">${thumb({thumb:M.map},'ww-brief-map')}<div class="ww-brief-text"><h2>${level.number}. ${level.title}</h2><p class="ww-goal">${goalText(M)}</p>
<dl><div><dt>${tx('Münzen','Coins')}</dt><dd>${s.coins}</dd></div><div><dt>${tx('Basis','Base')}</dt><dd>${s.lives}</dd></div><div><dt>${tx('Endgegner','Bosses')}</dt><dd>${bosses.map(([w,k])=>`${name(td.ENEMIES[k])} (${w})`).join(', ')}</dd></div></dl>
<div><h3>${tx('Deine Türme','Your towers')}</h3><ul class="ww-icons">${M.towers.map((k)=>`<li>${thumb({turret:k,step:1})}<span>${name(td.TOWERS[k])}</span></li>`).join('')}</ul></div>
<div><h3>${tx('Gegner','Enemies')}</h3><ul class="ww-icons">${M.pool.map((p)=>`<li>${thumb({foe:p.kind})}<span>${name(td.ENEMIES[p.kind])}</span></li>`).join('')}</ul></div></div>
<div class="ww-brief-go"><div class="ww-ranks" role="group" aria-label="${tx('Schwierigkeit','Difficulty')}">${Object.keys(td.DIFFICULTIES).map((v)=>`<button type="button" data-rank="${v}" aria-pressed="${v===d}">${rank(v)}</button>`).join('')}</div>
${e?`<p class="ww-best">${medalHTML(e.medal)} ${medalName(e.medal,tx)} · ${e.best?.lost===0?tx('ohne Verlust','no losses'):I18n.count(e.best?.lost||0,'Treffer an der Basis','hit on the base|hits on the base')}</p>`:''}<button type="button" class="btn btn-brass" data-action="start-mission">${tx('Einsatz starten','Start mission')}</button></div></section>`;
  }
  function startHTML(){
    const warning={corrupt:tx('Der gespeicherte Spielstand ist beschädigt. Du kannst ein neues Spiel starten.','The saved game is damaged. You can start a new game.'),version:tx('Dieser Spielstand hat eine andere Version. Er wird erst beim Start eines neuen Spiels ersetzt.','This save uses a different version. It is replaced only when you start a new game.'),unavailable:tx('Browserspeicher ist gesperrt. Spielen ist möglich, Speichern derzeit nicht.','Browser storage is blocked. You can play, but saving is unavailable.')}[saveStatus]||'';
    const map=draft.map||(state?.mission?'meadow':state?.map)||'meadow',best=progress.levels[endlessId(map)];
    return `<div class="lg-start">${warning?`<p class="error" role="status">${warning}</p>`:''}${state?.status==='playing'?`<div class="lg-resume"><p><b>${title(state)}</b><span>${tx('Welle','Wave')} ${state.wave} · ${tx('wartet auf dich. Ein neues Spiel ersetzt es.','is waiting. A new game replaces it.')}</span></p>${button('cancel-new',tx('Fortsetzen','Continue'))}</div>`:''}
<div class="lg-columns"><div class="ww-campaign">${campaignHTML({chapters,done:progress.levels,view:{...draft,chapter:draft.chapter||chapters.find((c)=>c.levels.some((l)=>l.id===currentMission().id)).id},tx,formatTime:saves.formatTime,preview:(l)=>thumb({thumb:l.map})})}${briefingHTML()}</div><div class="lg-side">
<form data-setup class="lg-card"><h2>${tx('Freies Spiel','Free play')}</h2><label>${tx('Karte','Map')}<select name="map">${Object.entries(td.MAPS).map(([v,m])=>`<option value="${v}" ${map===v?'selected':''}>${name(m)}</option>`).join('')}</select></label><label>${tx('Dauer','Length')}<select name="mode"><option value="short">${tx('Zwölf Wellen','Twelve waves')}</option><option value="endless" ${draft.mode==='endless'?'selected':''}>${tx('Endlos','Endless')}</option></select></label><label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.keys(td.DIFFICULTIES).map((d)=>`<option value="${d}" ${d===(draft.difficulty||state?.difficulty||'normal')?'selected':''}>${rank(d)}</option>`).join('')}</select></label>${best?`<p>${medalHTML(best.medal)} ${tx('Endlos-Bestwert: Welle','Endless best: wave')} ${best.best?.wave||0}</p>`:''}<button class="btn btn-brass" type="submit">${tx('Neues Spiel starten','Start new game')}</button></form></div></div></div>`;
  }
  // ---------- Spiel ----------
  const title=(s)=>`${name(td.MAPS[s.map])} · ${rank(s.difficulty)}${s.endless?` · ${tx('Endlos','Endless')}`:''}`;
  function cellLabel(i){
    const m=td.MAPS[state.map],t=state.towers.find((t)=>t.cell===i),what=t?`${name(td.TOWERS[t.kind])}, ${tx('Stufe','level')} ${t.level}`:{'.':tx('Freies Feld','Free cell'),'+':tx('Bauplatz','Building plot'),'^':tx('Anhöhe','High ground'),'=':tx('Weg','Path'),',':tx('Morast','Mud'),'#':tx('Hindernis','Obstacle'),'~':tx('Wasser oder Lava','Water or lava'),S:tx('Eingang','Entrance'),G:tx('Basis','Base')}[m.terrain[i]];
    return `${tx('Spalte','Column')} ${i%m.width+1}, ${tx('Zeile','row')} ${Math.floor(i/m.width)+1}, ${what}`;
  }
  function gameHTML(){
    const s=state,m=td.MAPS[s.map];
    return `<div class="ww-hud"><span data-ww="wave"></span><span data-ww="coins"></span><span data-ww="lives"></span><span class="ww-hud-title">${title(s)}</span>${s.mission?`<span class="ww-hud-goal" data-ww="goal"></span>`:''}</div>
<div class="ww-layout"><div class="ww-main"><div class="ww-scroll"><div class="ww-board ${zoom?'zoom':''}" style="--ww-w:${m.width};--ww-h:${m.height}"><canvas aria-hidden="true"></canvas><div class="ww-grid" role="grid" aria-label="${tx('Verteidigungsfeld, Pfeiltasten zur Auswahl','Defence grid, arrow keys to select')}" ${s.paused?'inert':''}>${Array.from({length:m.width*m.height},(_,i)=>`<button type="button" role="gridcell" data-cell="${i}"></button>`).join('')}</div><p class="ww-banner" data-banner hidden></p>${s.paused&&s.status==='playing'?`<div class="sp-paused"><h2>${tx('Spiel pausiert','Game paused')}</h2><p>${tx('Dein Fortschritt wartet auf dich.','Your progress is waiting for you.')}</p>${button('pause',tx('Fortsetzen','Resume'))}</div>`:''}</div></div><p class="sp-message ww-message" role="status" data-message></p><div data-bar></div><label class="sp-check"><input type="checkbox" data-zoom ${zoom?'checked':''}>${tx('Große Felder (verschiebbar)','Large cells (scrollable)')}</label></div><aside class="ww-side" aria-label="${tx('Verteidigung','Defences')}"><div data-panel></div><div data-next></div></aside></div>`;
  }
  function barHTML(){
    const s=state,off=locked();if(s.status!=='playing')return resultHTML();
    const wait=!s.active&&s.auto&&s.wave>0;
    return `<div class="ww-bar"><div class="ww-towers" role="group" aria-label="${tx('Turm wählen','Choose tower')}">${KINDS.filter((k)=>td.allowed(s).includes(k)).map((k)=>`<button type="button" data-tower="${k}" aria-pressed="${chosen===k}" class="${s.coins<td.TOWERS[k].cost?'poor':''}">${thumb({turret:k,step:1})}<b>${name(td.TOWERS[k])}</b><small>${td.TOWERS[k].cost}</small></button>`).join('')}</div><div class="ww-run"><button type="button" class="btn btn-brass" data-action="wave" ${off||s.active?'disabled':''}>${s.active?tx('Welle läuft','Wave running'):wait?tx('Sofort starten','Start now'):tx('Nächste Welle','Next wave')}</button>${button('speed',`${s.speed}× ${tx('Tempo','Speed')}`)}${s.mission&&td.goalOf(s).type==='storm'?'':button('auto',tx('Automatisch','Automatic'),off,`aria-pressed="${!!s.auto}" title="${tx('Wellen starten von selbst','Waves start on their own')}"`)}</div></div>`;
  }
  const line=(label,now,next)=>`<li><span>${label}</span><b>${now}${next!==undefined&&next!==now?` <i>→ ${next}</i>`:''}</b></li>`;
  function statLines(a,b){
    const n=(f)=>[f(a),b?f(b):undefined];
    return `<ul class="ww-stats">${a.damage?line(tx('Schaden','Damage'),...n((k)=>Math.round(k.damage))):''}${a.poison?line(tx('Gift je Sekunde','Poison per second'),...n((k)=>Math.round(k.poison))):''}${a.boost?line(tx('Schub','Boost'),...n((k)=>`${Math.round(k.boost*100)} %`)):line(tx('Alle … Sekunden','Every … seconds'),...n((k)=>I18n.formatNumber(+k.interval.toFixed(2))))}${line(tx('Reichweite','Range'),...n((k)=>I18n.formatNumber(+k.range.toFixed(1))))}</ul>`;
  }
  function panelHTML(){
    const s=state,t=tower(),off=locked();
    if(!t){const k=td.TOWERS[chosen],error=s.selected<0?null:td.placement(s,s.selected,chosen),high=s.selected>=0&&td.MAPS[s.map].terrain[s.selected]==='^';return `<section class="ww-card"><h2>${thumb({turret:chosen,step:1})}${name(k)}</h2>${statLines(td.towerStats({kind:chosen,cell:s.selected,level:1},high?s:undefined))}<p>${special(k)||tx('Schnell und günstig','Fast and cheap')}</p>${button('build',`${tx('Bauen','Build')} · ${k.cost}`,off||s.selected<0||!!error)}<p class="ww-hint">${s.selected<0?tx('Wähle zuerst ein Feld.','Select a cell first.'):`${tx('Feld','Cell')} ${s.selected%td.MAPS[s.map].width+1}, ${Math.floor(s.selected/td.MAPS[s.map].width)+1}`}</p></section>`;}
    const k=td.TOWERS[t.kind],now=td.statsOf(s,t),cost=td.upgradeCost(t),poor=s.coins<cost,aims={first:tx('Vorderster','Furthest ahead'),strong:tx('Stärkster','Strongest'),near:tx('Nächster','Closest'),fresh:tx('Noch nicht vergiftet','Not poisoned yet')};
    return `<section class="ww-card"><h2>${thumb({turret:t.kind,step:t.level,fork:t.branch||''})}${name(k)}</h2><p>${tx('Stufe','Level')} ${t.level}/4${t.branch?` · ${name(k.branches[t.branch])}`:''}${now.boosted?` · ${tx('verstärkt','boosted')} +${Math.round(now.boosted*100)} %`:''}</p>${statLines(td.towerStats(t,s),t.level<3?td.towerStats({...t,level:t.level+1},s):undefined)}<p>${special(now)}</p>${t.kind==='beacon'?'':`<label>${tx('Zielt auf','Targets')}<select data-aim ${off?'disabled':''}>${Object.entries(aims).filter(([v])=>v!=='fresh'||t.kind==='venom').map(([v,n])=>`<option value="${v}" ${v===(t.aim||k.aim||'first')?'selected':''}>${n}</option>`).join('')}</select></label>`}
${t.level<3?button('upgrade',`${tx('Ausbauen','Upgrade')} · ${cost}`,off||poor):t.level===3?`<div class="ww-branches"><p>${tx('Wähle eine Spezialisierung:','Choose a specialisation:')}</p>${['a','b'].map((b)=>`<button type="button" data-action="upgrade" data-branch="${b}" ${off||poor?'disabled':''}>${thumb({turret:t.kind,step:4,fork:b})}<b>${name(k.branches[b])} · ${cost}</b><span>${tx(...k.branches[b].text)}</span></button>`).join('')}</div>`:`<p class="ww-hint">${tx('Voll ausgebaut','Fully upgraded')}</p>`}${button('sell',`${tx('Verkaufen','Sell')} · +${td.sellValue(t)}`,off)}</section>`;
  }
  function nextHTML(){
    const s=state;if(s.status!=='playing')return '';
    const list=s.active?[...s.queue,...s.enemies.map((e)=>e.kind)]:td.planWave(s),count=new Map();for(const k of list)count.set(k,(count.get(k)||0)+1);
    if(!count.size)return '';
    return `<section class="ww-card ww-next"><h2>${s.active?tx('Noch im Angriff','Still attacking'):`${tx('Als Nächstes: Welle','Up next: wave')} ${s.wave+1}`}</h2><ul>${[...count].sort((a,b)=>!!td.ENEMIES[b[0]].boss-!!td.ENEMIES[a[0]].boss).map(([k,n])=>`<li>${thumb({foe:k})}<b>${n} × ${name(td.ENEMIES[k])}</b><span>${trait(td.ENEMIES[k])}</span></li>`).join('')}</ul></section>`;
  }
  function resultHTML(){
    const s=state,m=td.rating(s),won=s.status==='won',after=s.mission&&nextOpen(levels,progress.levels,s.mission);
    return `<div class="sp-result ww-result" role="status"><h2>${won?tx('Basis gerettet!','Base saved!'):tx('Basis gefallen','Base lost')}</h2>${m&&(s.mission||s.endless)?`<p class="lg-medal">${medalHTML(m)}<b>${medalName(m,tx)}</b></p>`:''}<p>${s.endless||!won?`${tx('Erreichte Welle','Wave reached')}: ${s.wave} · `:''}${I18n.count(s.kills,'Gegner gestoppt','enemy stopped|enemies stopped')}</p>${result?.record?`<p><b>${tx('Neuer Bestwert','New best')}</b></p>`:''}${!won&&s.mission?`<p>${tx('Tipp: Schau dir an, welche Gegner durchgekommen sind, und wähle Türme, die sie treffen. Auf „Leicht“ hast du mehr Münzen.','Tip: see which enemies got through and pick towers that hit them. Easy gives you more coins.')}</p>`:''}<div class="sp-actions">${won&&after?`<button type="button" class="btn btn-brass" data-action="next-mission" data-id="${after.id}">${tx('Weiter mit','Continue with')} ${after.title}</button>`:''}${won&&s.mission&&s.mission===draft.wish?`<a class="btn btn-brass" href="#spiele/einzelspieler">${tx('Zu den Herausforderungen','To the challenges')}</a>`:''}${button('retry',tx('Erneut versuchen','Try again'))}${button('new',tx('Übersicht','Overview'))}</div></div>`;
  }
  // Nur ersetzen, was sich geändert hat: Das Spielfeld und seine Knöpfe bleiben während einer Welle stehen
  function set(selector,html){const el=q(selector);if(!el||el.dataset.html===html)return;const back=focusBack();el.dataset.html=html;el.innerHTML=html;paint(el);back();}
  const hud=(key,html)=>{const el=q(`[data-ww="${key}"]`);if(el&&el.dataset.html!==html){el.dataset.html=html;el.innerHTML=html;}};
  function update(){
    const s=state,last=s.endless?'∞':td.lastWave(s),full=td.maxLives(s),goal=td.goalOf(s);
    hud('wave',`<small>${tx('Welle','Wave')}</small> <b>${s.wave}/${last}</b>`);hud('coins',`<small>${tx('Münzen','Coins')}</small> <b>${s.coins}${goal.type==='hoard'?`/${goal.coins}`:''}</b>`);hud('lives',`<small>${tx('Basis','Base')}</small> <b>${s.lives}</b><i class="ww-life" aria-hidden="true"><i style="width:${100*s.lives/full}%"></i></i>`);if(s.mission)hud('goal',goalText(td.mission(s.mission),s));
    const t=tower(),key=[s.selected,chosen,t?.kind,t?.level,t?.aim,s.active,s.auto,s.status,s.paused,s.speed,s.wave,s.towers.length,s.queue.length+s.enemies.length,KINDS.map((k)=>+(s.coins>=td.TOWERS[k].cost)).join(''),t?s.coins>=td.upgradeCost(t):s.selected<0?'':td.placement(s,s.selected,chosen)].join();
    if(key===uiKey)return;uiKey=key;
    set('[data-bar]',barHTML());set('[data-panel]',s.status==='playing'?panelHTML():'');set('[data-next]',nextHTML());q('[data-message]').textContent=message;
    root.querySelectorAll('[data-cell]').forEach((b,i)=>{const label=cellLabel(i),sel=s.selected===i;if(b.getAttribute('aria-label')!==label)b.setAttribute('aria-label',label);b.tabIndex=(s.selected<0?0:s.selected)===i?0:-1;b.setAttribute('aria-selected',sel);});
  }
  const flyersNext=()=>!state.active&&state.status==='playing'&&td.planWave(state).some((k)=>td.ENEMIES[k].fly);
  function draw(dt=0){const canvas=q('.ww-board canvas');if(canvas&&state)scene.draw(canvas,state,{calm:ctx.calm(),dt,preview:{kind:state.status==='playing'?chosen:null,air:flyersNext()}});}
  const live=()=>!dead&&!setup&&state&&!document.hidden&&(td.running(state)||scene.busy&&!state.paused);
  function schedule(){if(!raf&&live()){last=performance.now();raf=requestAnimationFrame(step);}}
  function step(now){
    raf=0;if(!live())return;
    // Höchstens gut 120 Bilder je Sekunde: Ein 240-Hz-Bildschirm soll den Rechner nicht auslasten
    if(now-last<6){raf=requestAnimationFrame(step);return;}
    const wave=state.wave,fighting=state.active,dt=Math.min(.25,(now-last)/1000);last=now;td.advance(state,dt);
    if(state.wave!==wave)announce();if(bannerUntil&&now>bannerUntil){bannerUntil=0;const el=q('[data-banner]');if(el)el.hidden=true;}
    if(state.status!=='playing'&&!result){finish();return;}
    draw(dt);update();if(now-lastSave>1000||fighting!==state.active)persist();
    if(live())raf=requestAnimationFrame(step);else persist();
  }
  function announce(){
    const s=state,boss=s.queue.find((k)=>td.ENEMIES[k].boss),el=q('[data-banner]');if(!el)return;
    el.innerHTML=`<b>${tx('Welle','Wave')} ${s.wave}</b>${boss?`<span>${name(td.ENEMIES[boss])} ${tx('greift an','attacks')}</span>`:''}`;el.classList.toggle('boss',!!boss);el.hidden=false;bannerUntil=performance.now()+(boss?2600:1300);
    tone('wave',boss?[110,70,520,.05]:[330,495,160,.03]);
  }
  function finish(){
    const s=state,m=td.rating(s),won=s.status==='won';result={};
    if(m&&(s.mission||s.endless)){
      const key=s.mission||endlessId(s.map),before=progress.levels[key];
      progress=recordResult(storage,ID,key,{medal:m,best:s.endless?{wave:s.wave}:{lost:td.maxLives(s)-s.lives}});const now=progress.levels[key];
      result.record=!!before&&(now.medal>before.medal||s.endless&&now.best.wave>(before.best?.wave||0));
    }
    tone('end',won?[440,880,420,.05]:[220,90,520,.05]);persist();render();q('.ww-result')?.scrollIntoView({block:'nearest'});
  }
  function begin(options){const seed=crypto.getRandomValues(new Uint32Array(1))[0];state=td.create({seed,...options});if(!td.allowed(state).includes(chosen))chosen=td.allowed(state)[0];setup=false;message='';result=null;bannerUntil=0;scene.clear();viewScroll={x:0,y:0};ctx.recent();persist();render();q('.ww-hud')?.scrollIntoView({block:'start'});}
  const again=(s)=>({difficulty:s.difficulty,...(s.mission?{mission:s.mission}:{map:s.map,endless:!!s.endless})});
  function change(fn){if(!state||setup)return;if(fn()===false)return;persist();update();draw();schedule();}
  function feedback(){
    message='';if(state.selected<0||tower())return;
    message=({occupied:tx('Hier kannst du nicht bauen.','You cannot build here.'),enemy:tx('Hier ist gerade ein Gegner.','An enemy is here right now.'),limit:tx('Mehr Türme erlaubt diese Mission nicht. Verkaufe einen oder baue aus.','This mission allows no more towers. Sell one or upgrade.'),money:tx('Für diesen Turm fehlen noch Münzen.','You need more coins for this tower.'),blocked:tx('Dieser Bau würde den letzten Weg zur Basis sperren.','This tower would block the final route to the base.')})[td.placement(state,state.selected,chosen)]||'';
  }
  function build(){change(()=>{const r=td.buy(state,state.selected,chosen);if(!r.ok){feedback();uiKey='';update();return false;}message='';tone('build',[260,390,90,.04]);return true;});}
  function select(cell){if(state.selected===cell&&!tower()&&!td.placement(state,cell,chosen)){build();return;}change(()=>{state.selected=cell;feedback();});}
  function pick(kind){if(!td.allowed(state).includes(kind))return;chosen=kind;if(tower())state.selected=-1;change(()=>feedback());}
  function togglePause(){if(!state||setup||state.status!=='playing')return;state.paused=!state.paused;last=performance.now();persist();render();}
  if(levels.some((l)=>l.id===ctx.level)){openMission(ctx.level);draft.wish=ctx.level;draft.filter='all';setup=true;}
  function openMission(id){draft.level=id;draft.chapter=chapters.find((c)=>c.levels.some((l)=>l.id===id)).id;}
  on(root,'submit',(event)=>{if(!event.target.matches('[data-setup]'))return;event.preventDefault();const data=new FormData(event.target);begin({difficulty:data.get('difficulty'),map:data.get('map'),endless:data.get('mode')==='endless'});});
  on(root,'click',(event)=>{
    const t=event.target.closest('button');if(!t||!root.contains(t))return;const d=t.dataset;
    if(d.cell!==undefined){if(!setup&&!state.paused&&state.status==='playing'){t.focus({preventScroll:true});select(Number(d.cell));}return;}
    if(d.tower){pick(d.tower);return;}
    if(d.chapter){draft.chapter=d.chapter;render();return;}
    if(d.level){openMission(d.level);render();const b=q('.ww-brief');b.scrollIntoView({block:'nearest',behavior:ctx.calm()?'auto':'smooth'});q('[data-action="start-mission"]').focus({preventScroll:true});return;}
    if(d.rank){draft.rank=d.rank;render();return;}
    const a=d.action;if(!a)return;
    if(a==='new'){if(state&&!state.paused&&state.status==='playing'){state.paused=true;persist();}if(state?.mission)openMission(state.mission);setup=true;render();return;}
    if(a==='cancel-new'){setup=false;state.paused=false;last=performance.now();persist();render();return;}
    if(a==='start-mission'){begin({mission:currentMission().id,difficulty:draft.rank||'normal'});return;}
    if(a==='next-mission'){openMission(d.id);setup=true;render();q('[data-action="start-mission"]').focus();return;}
    if(a==='retry'){begin(again(state));return;}
    if(a==='pause'){togglePause();return;}
    if(!state||setup)return;
    if(a==='wave')change(()=>{if(!td.startWave(state))return false;message='';announce();return true;});
    else if(a==='speed')change(()=>{state.speed=state.speed%3+1;});
    else if(a==='auto')change(()=>td.setAuto(state,!state.auto));
    else if(a==='build')build();
    else if(a==='upgrade')change(()=>{if(!td.upgrade(state,state.selected,d.branch))return false;tone('build',[320,640,130,.04]);return true;});
    else if(a==='sell')change(()=>td.sell(state,state.selected));
  });
  on(root,'change',(event)=>{
    const f=event.target;if(f.closest('[data-setup]')){draft[f.name]=f.value;if(f.name==='map')render();return;}
    if(f.matches('[data-filter]')){draft.filter=f.value;render();return;}
    if(f.matches('[data-aim]')){change(()=>td.aim(state,state.selected,f.value));return;}
    if(f.matches('[data-zoom]')){zoom=f.checked;q('.ww-board')?.classList.toggle('zoom',zoom);}
  });
  on(root,'keydown',(event)=>{
    if(!state||setup||event.target.closest('input,select,textarea,summary,.sp-settings')||event.ctrlKey||event.metaKey||event.altKey)return;
    if(event.code==='Space'&&!event.target.closest('[data-action],[data-tower]')){event.preventDefault();if(!event.repeat)togglePause();return;}
    if(state.paused||state.status!=='playing')return;
    const kinds=td.allowed(state),n=KINDS.filter((k)=>kinds.includes(k))[Number(event.key)-1];
    if(n&&!event.repeat){event.preventDefault();pick(n);return;}
    if(!event.repeat&&event.key.toLowerCase()==='n'){q('[data-action="wave"]')?.click();return;}
    if(!event.repeat&&event.key.toLowerCase()==='u'&&tower()?.level<3){change(()=>td.upgrade(state,state.selected));return;}
    const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(move&&event.target.closest('[data-cell]')){
      event.preventDefault();const m=td.MAPS[state.map],i=Math.max(0,state.selected),x=Math.max(0,Math.min(m.width-1,i%m.width+move[0])),y=Math.max(0,Math.min(m.height-1,Math.floor(i/m.width)+move[1]));
      change(()=>{state.selected=y*m.width+x;feedback();});q(`[data-cell="${state.selected}"]`)?.focus({preventScroll:true});
    }
  });
  on(document,'visibilitychange',()=>{if(document.hidden&&state&&!setup&&!state.paused&&state.status==='playing'){state.paused=true;persist();render();}});
  on(window,'pagehide',()=>{if(state){state.paused=true;persist();}});
  if(state&&state.status!=='playing')result={};
  frame();render();
  return {destroy(pause=true){dead=true;abort.abort();cancelAnimationFrame(raf);observer?.disconnect();globalThis.Sound?.ambient(null);const scroller=q('.ww-scroll');if(scroller)viewScroll={x:scroller.scrollLeft,y:scroller.scrollTop};if(state){if(pause)state.paused=true;persist();}return {state,saveStatus,setup,chosen,zoom,draft,viewScroll};}};
}
