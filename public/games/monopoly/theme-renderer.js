import {validateManifest,selectVariant,assetForField,assetUrl,imgHTML,loadPlan} from './theme-manifest.js';
import {validateLayout,fieldRect,fieldCenter,project,piecePositions} from './theme-layout.js';
export function createThemeRenderer({esc,redemption,dieHTML,onReady,tx=(de)=>de}){
 let state=null,loaded=null,key='',error='',selected=26,mode='board',overview=false,zoom=1,scale=1,room='',positions=[],previousPositions=[],seenMove=null,generation=0,focusTarget='own';
 const seatPortraits = new WeakMap();
 const asset=id=>loaded?.manifest.assets.find(a=>a.id===id),mobile=()=>matchMedia('(max-width:799px), (max-height:550px)').matches;
 function translatedCard(S){const c=S.g?.card,english=S.monopolyTheme?.cardsEnglish?.[c?.deck]?.[c?.index];return tx(c?.text||'',english?.replace(/\{field:(\d{1,2})\}/g,(_,i)=>S.g.names[Number(i)]||'?'));}
 function image(a,opts={}){return a?imgHTML(loaded.manifest,a,{mobile:mobile(),...opts}):'';}
 function material(id){const a=asset(id);return a?assetUrl(loaded.manifest,selectVariant(a,{mobile:mobile()})):'';}
 function sync(S){state=S;const root=document.querySelector('#kg');if(root&&!S.monopolyTheme)delete root.dataset.moTheme;
  const next=S.variant!=='junior'&&S.monopolyTheme?.manifest;if(!next){loaded=null;key='';error='';generation++;return;}
  if(room!==S.code){room=S.code;selected=26;mode='board';overview=false;zoom=1;focusTarget='own';seenMove=null;previousPositions=[];positions=[];}
  if(focusTarget==='own'&&S.g?.people[S.you?.id])selected=S.g.people[S.you.id].position;
  if(next===key)return;key=next;loaded=null;error='';const current=++generation;
  Promise.all([fetch(next,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Manifest '+r.status);return r.json()}),fetch(S.monopolyTheme.layout,{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Layout '+r.status);return r.json()})]).then(([manifest,layout])=>{const errors=[...validateManifest(manifest),...validateLayout(layout)];if(errors.length)throw Error(errors.join('; '));if(manifest.themeId!==S.monopolyTheme.id)throw Error('Theme mismatch');if(current!==generation)return;loaded={manifest,layout};onReady();}).catch(e=>{if(current===generation){error=e.message;onReady()}});
 }
 const active=S=>!!loaded&&S.variant!=='junior'&&S.monopolyTheme?.manifest===key;
 function portrait(token, size = 40) {
   const figure = loaded.layout.figures[token];
   const picture = figure && image(asset(figure.portraitId), { eager: true });
   if (!picture) return '';
   const dimensions = size ? ` style="width:${size}px;height:${size}px"` : '';
   return `<span class="mo-theme-portrait"${dimensions}>${picture}</span>`;
 }
 function seatPortrait(avatar, markup) {
   const previous = seatPortraits.get(avatar);
   if (markup) {
     if (previous?.markup === markup) return;
     seatPortraits.set(avatar, { original: previous?.original ?? avatar.innerHTML, markup });
     avatar.innerHTML = markup;
   } else if (previous) {
     avatar.innerHTML = previous.original;
     seatPortraits.delete(avatar);
   }
 }
 function picker(S,standard){if(!active(S))return standard;return Object.entries(S.monopolyTheme.tokenNames||{}).map(([slot,label])=>{const taken=Object.entries(S.monopolyTokens||{}).some(([id,t])=>id!==S.you.id&&t===slot&&S.players.some(p=>p.id===id&&p.seated));return `<button class="btn" data-g="token" data-token="${esc(slot)}" aria-pressed="${S.monopolyTokens?.[S.you.id]===slot}" ${taken?'disabled':''}>${portrait(slot,66)}<span>${esc(label)}</span></button>`}).join('');}
 function imageFor(i,use){const a=assetForField(loaded.manifest,use==='board'?'location':'deed',i);if(!a)return '';const focus=a.focus?.[use]||a.focus?.deed||{x:50,y:50};return `<span class="mo-theme-picture" style="--focus:${focus.x}% ${focus.y}%">${image(a,{thumb:use==='board',eager:use==='board'})}</span>`;}
 const who=(S,id)=>esc(S.players.find(p=>p.id===id)?.name||tx('Bank','Bank'));
 function deed(S,i){const f=S.g?S._moData.BOARD[i]:null;if(!f)return '';const q=S.g.owned[i],own=S.g.actor===S.you.id&&!S.g.debt&&!S.g.auction&&!S.g.trade;
  const buy=own&&S.g.step==='buy'&&S.g.people[S.you.id]?.position===i;
  return `<article class="mo-theme-deed">${imageFor(i,mobile()?'mobile':'deed')}<p class="mo-theme-eyebrow">${tx('Feld','Field')} ${i} · ${tx('Grundstücksansicht','Property')}</p><h2>${esc(S.g.names[i])}</h2><p><strong>${f.price?tx('Preis','Price')+' '+f.price:tx('Sonderfeld','Special space')}</strong>${f.price?' · '+tx('Hypothek','Mortgage')+' '+f.price/2+' · '+tx('Auslösen','Redeem')+' '+redemption(i):''}</p>${f.rents?`<table class="mo-rents"><tbody>${f.rents.map((v,n)=>`<tr><td>${[tx('Unbebaut','Undeveloped'),tx('Hütte','Hut'),tx('Fachwerkhaus','Timber house'),tx('Gasthaus','Inn'),tx('Wachturm','Watchtower'),tx('Burg / Hotel','Keep / Hotel')][n]}</td><td>${v}</td></tr>`).join('')}</tbody></table>`:f.type==='rail'?`<p>${tx('Miete: 1 / 2 / 3 / 4 Reisewege → 25 / 50 / 100 / 200','Rent: 1 / 2 / 3 / 4 routes → 25 / 50 / 100 / 200')}</p>`:f.type==='utility'?`<p>${tx('Miete: 4× / 10× Würfelsumme','Rent: 4× / 10× dice total')}</p>`:''}
  <p class="mo-theme-ownership">${tx('Besitzer','Owner')}: <b>${who(S,q?.owner)}</b>${q?.mortgage?' · '+tx('belastet','mortgaged'):''}${q?.level?' · '+tx('Stufe','Level')+' '+q.level:''}${q?.owner?portrait(S.g.tokens[q.owner],32):''}</p>
  ${S.g.board.id!=='default'?`<p class="mo-theme-custom">${tx('Eigenes Brett: Name hat Vorrang; Illustration bleibt thematisch.','Custom board: the name takes precedence; artwork remains thematic.')}</p>`:''}
  <div class="mo-theme-actions">${buy?`<button class="btn btn-brass" data-mo="buy" data-yes="true" ${S.g.people[S.you.id].money>=f.price?'':'disabled'}>${tx('Kaufen','Buy')}</button><button class="btn" data-mo="buy" data-yes="false">${S.settings.noAuction?tx('Nicht kaufen','Decline'):tx('Versteigern','Auction')}</button>`:q?`<button class="btn" data-g="theme-manage" data-field="${i}">${tx('Urkunde / Verwalten','Deed / Manage')}</button>`:''}</div></article>`;
 }
 function html(S,data){if(!active(S))return null;S={...S,_moData:data};state=S;const l=loaded.layout,g=S.g,players=S.players.filter(p=>g.people[p.id]),palette=l.palette||[],color=id=>palette[players.findIndex(p=>p.id===id)%8]||'#ffe279';previousPositions=positions;positions=piecePositions(l,players,g.people,g.tokens,Object.entries(g.owned).filter(([,q])=>q.level>0).map(([i])=>{const f=l.fields.find(f=>f.index===+i),p=project(l,f.buildingArea.anchor.x,f.buildingArea.anchor.y);return {x:p.x-31,y:p.y-58,w:62,h:78}}));
  const tiles=l.fields.map(f=>{const r=fieldRect(l,f.index),d=data.BOARD[f.index],q=g.owned[f.index],zone=(name)=>{const z=f.zones[name];return `left:${z[0]*100}%;top:${z[1]*100}%;width:${z[2]*100}%;height:${z[3]*100}%`};return `<button class="mo-field mo-theme-field ${selected===f.index?'selected':''} ${q?.owner?'mo-owned':''} ${q?.mortgage?'mo-mortgage':''}" data-g="field" data-field="${f.index}" style="left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px;--mo-color:${d.color?data.COLORS[d.color].hex:'#b79554'};--mo-owner:${q?.owner?color(q.owner):'transparent'}" aria-label="${tx('Feld','Field')} ${f.index}: ${esc(g.names[f.index])}${q?.owner?' · '+who(S,q.owner):''}"><span class="mo-color"></span><span class="mo-theme-field-image" style="${zone('image')}">${imageFor(f.index,'board')||`<span class="mo-theme-symbol">${({go:'➜',chest:'◇',event:'✧',tax:'◆',rail:'↗',utility:'⚒',jail:'▥',parking:'♨',gotojail:'⚑'})[d.type]||'◇'}</span>`}</span><b style="${zone('text')};font-size:calc(${f.typography?.namePx||12}px / var(--mo-scale))">${esc(g.names[f.index])}</b><small style="${zone('price')}">${d.price||d.tax||tx('Feld','Field')+' '+f.index}</small><span class="mo-theme-overview-number">${f.index}</span></button>`}).join('');
  const buildings=Object.entries(g.owned).filter(([,q])=>q.level>0).map(([i,q])=>{const f=l.fields.find(f=>f.index===+i),at=project(l,f.buildingArea.anchor.x,f.buildingArea.anchor.y),a=asset('building-'+q.level);return `<div class="mo-theme-building" data-field="${i}" data-level="${q.level}" style="left:${at.x-27}px;top:${at.y-54}px;--mo-owner:${color(q.owner)}">${image(a,{eager:true})}<span>${i} · ${q.level}</span></div>`}).join('');
  const pieces=positions.map((p,n)=>{const f=l.figures[p.slot];return `<span class="mo-token mo-theme-token ${p.id===S.you.id?'own':''} ${p.id===g.actor?'active':''}" data-mo-token="${esc(p.id)}" data-field="${p.field}" style="left:${p.x}px;top:${p.y}px;--mo-owner:${color(p.id)}" aria-label="${who(S,p.id)} · ${esc(g.names[p.field])}"><span class="mo-theme-ring"><span>${players.findIndex(q=>q.id===p.id)+1} · F${p.field}</span></span><span class="mo-theme-sprite" style="left:${-f.anchor.x*p.scale}px;top:${-f.anchor.y*p.scale}px;width:${f.width*p.scale}px">${image(asset(f.assetId),{eager:true})}</span></span>`}).join('');
  const links=positions.map(p=>{const f=fieldCenter(l,p.field);return `<path d="M${f.x} ${f.y} L${p.x} ${p.y+25}" fill="none" stroke="${color(p.id)}" stroke-width="2" stroke-dasharray="5 7"/><circle cx="${f.x}" cy="${f.y}" r="4" fill="${color(p.id)}"/>`}).join('');
  const ownToken=g.tokens[S.you.id]||g.tokens[g.actor],nav=[['board',tx('Brett','Board')],['deed',tx('Urkunde','Deed')],['overview',tx('Übersicht','Overview')],['focus',tx('Zum Feld','To field')]];
  return `<section class="mo-theme-scene" data-view="${mode}" data-overview="${overview}" style="--mo-wood:url('${material('ui-wood')}');--mo-parchment:url('${material('ui-parchment')}')"><div class="mo-theme-toolbar"><nav aria-label="${tx('Brettansichten','Board views')}">${nav.map(([id,n])=>`<button class="btn" data-g="theme-${id}" aria-pressed="${id==='overview'?overview:id===mode&&!overview}">${n}</button>`).join('')}</nav><div class="mo-theme-tools"><button class="btn" data-g="theme-out" aria-label="${tx('Verkleinern','Zoom out')}">−</button><button class="btn" data-g="theme-in" aria-label="${tx('Vergrößern','Zoom in')}">+</button><button class="btn" data-g="theme-own">${tx('Meine Figur','My token')}</button><select class="input" data-g="theme-select" aria-label="${tx('Grundstück auswählen','Select property')}">${data.BOARD.map(f=>`<option value="${f.index}" ${selected===f.index?'selected':''}>${f.index} · ${esc(g.names[f.index])}</option>`).join('')}</select></div></div>
  <div class="mo-theme-grid"><div class="mo-board-viewport mo-theme-viewport" tabindex="0" aria-label="${tx('Verschiebbares Stadtbrett','Pannable board')}"><div class="mo-theme-stage"><div class="mo-board mo-v4-board" style="background-image:url('${material('board')}')">${tiles}${buildings}<svg class="mo-theme-connectors" width="1600" height="1440" aria-hidden="true">${links}</svg>${pieces}<div class="mo-theme-turn"><div class="mo-dice">${g.dice.map(n=>dieHTML(n)).join('')}${g.speedDie?`<span class="mo-speed-die">${esc(g.speedDie)}</span>`:''}</div><p>${who(S,g.actor)} · ${tx('am Zug','to play')}</p>${g.card?`<p class="mo-theme-card">${esc(translatedCard(S))}</p>`:''}</div></div></div></div>
  <aside class="mo-theme-sidebar"><div class="mo-theme-detail">${deed(S,selected)}</div><details class="mo-theme-stages" open><summary>${tx('Ausbauübersicht','Building stages')}</summary><div>${[1,2,3,4,5].map(n=>`<figure>${image(asset('building-'+n))}<figcaption>${n} · ${[tx('Hütte','Hut'),tx('Fachwerkhaus','Timber house'),tx('Gasthaus','Inn'),tx('Wachturm','Watchtower'),tx('Burg / Hotel','Keep / Hotel')][n-1]}</figcaption></figure>`).join('')}</div></details><div class="mo-theme-choice">${portrait(ownToken,130)}<div><b>${esc(S.monopolyTheme.tokenNames?.[ownToken]||'')}</b><p>${tx('Figurenwahl im Reiter „Ich“','Choose a token in the Me panel')}</p></div></div></aside></div><p class="mo-theme-private">${S.monopolyTheme.private?tx('Private lokale Vorschau · nicht veröffentlicht','Private local preview · unpublished'):''}</p></section>`;
 }
 function fit(){const scene=document.querySelector('.mo-theme-scene'),view=scene?.querySelector('.mo-theme-viewport'),board=view?.querySelector('.mo-v4-board');if(!view||!loaded)return;const l=loaded.layout;scale=overview?Math.min(view.clientWidth/l.width,view.clientHeight/l.height):(mobile() ? .9*zoom : Math.max(.65,Math.min(view.clientWidth/l.width,view.clientHeight/l.height))*zoom);scale=Math.max(.15,scale);board.style.transform=`scale(${scale})`;board.style.setProperty('--mo-scale',scale);const stage=view.querySelector('.mo-theme-stage');stage.style.width=l.width*scale+'px';stage.style.height=l.height*scale+'px';
  if(board.dataset.fitScale===String(scale))return;board.dataset.fitScale=String(scale);
  // Fit readable labels inside the actual V4 zones; no unbounded inverse scaling.
  for(const e of board.querySelectorAll('.mo-theme-field>b,.mo-theme-field>small')){let px=e.tagName==='SMALL'?11:12;for(;px>=8;px-=.5){e.style.fontSize=(px/scale)+'px';if(e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1)break;}}
 }
 function focus(own=false){if(!active(state))return;const i=own?state.g?.people[state.you.id]?.position:selected;if(!Number.isInteger(i))return;selected=i;const view=document.querySelector('.mo-theme-viewport');if(!view)return;fit();const token=own&&positions.find(p=>p.id===state.you.id),c=token?{x:token.x,y:token.y-30}:fieldCenter(loaded.layout,i);view.scrollLeft=c.x*scale-view.clientWidth/2;view.scrollTop=token?c.y*scale-view.clientHeight/2:c.y*scale-85;}
 function action(a,i){if(!active(state))return false;if(a==='field'){selected=Number(i);focusTarget='field';mode=mobile()?'deed':mode;onReady();return true;}
  if(!a?.startsWith('theme-'))return false;const id=a.slice(6);if(id==='manage')return false;
  if(id==='board'||id==='deed'){mode=id;overview=false;onReady();}
  if(id==='overview'){mode='board';overview=true;onReady();}
  if(id==='in'||id==='out'){overview=false;mode='board';zoom=Math.max(.8,Math.min(2,zoom+(id==='in'?.2:-.2)));onReady();}
  if(id==='focus'||id==='own'){focusTarget=id==='own'?'own':'field';if(id==='own')selected=state.g?.people[state.you.id]?.position??selected;overview=false;mode='board';onReady();focus(id==='own');}
  if(id==='select'){selected=Number(i);focusTarget='field';mode='deed';overview=false;onReady();}return true;
 }
 function after(S) {
   const root = document.querySelector('#kg');
   if (!root) return;
   const themed = active(S);
   if (themed) {
     if (seenMove === null) seenMove = S.g?.lastMove?.n || 0;
     root.dataset.moTheme = S.monopolyTheme.id;
     if (root.querySelector('.mo-theme-scene')) {
       fit();
       if (!overview && mode === 'board') focus(focusTarget === 'own');
     }
   } else delete root.dataset.moTheme;

   const strip = root.querySelector('#kg-players');
   if (strip) {
     strip.classList.toggle('mo-theme-player-strip', themed);
     for (const seat of strip.querySelectorAll('.kg-seat[data-pid]')) {
       const id = seat.dataset.pid;
       const token = S.g?.tokens[id] || S.monopolyTokens?.[id];
       seatPortrait(seat.querySelector('.kp-av'), themed && token ? portrait(token, null) : '');
       seat.classList.toggle('mo-active-player', themed && id === S.g?.actor);
     }
     let button = root.querySelector(':scope > .mo-theme-scroll');
     if (themed) {
       if (!button) {
         button = document.createElement('button');
         button.type = 'button';
         button.className = 'btn mo-theme-scroll';
         button.textContent = '›';
         button.setAttribute('aria-controls', strip.id);
         button.onclick = () => {
           const end = strip.scrollWidth - strip.clientWidth;
           strip.scrollLeft = strip.scrollLeft >= end - 4 ? 0 : strip.scrollLeft + strip.clientWidth * .65;
         };
         root.querySelector('.help-btn').after(button);
       }
       button.setAttribute('aria-label', tx('Weitere Spieler anzeigen', 'Show more players'));
     } else button?.remove();
   }
   if (!themed) return;
   root.querySelectorAll('img[data-fallback]').forEach(i => {
     i.onerror = () => { const fb = i.dataset.fallback; delete i.dataset.fallback; i.src = fb; };
   });
   root.querySelectorAll('.mo-theme-scene img,.mo-token-picker img').forEach(i => {
     if (!i.onerror) i.onerror = () => { i.classList.add('mo-image-failed'); i.alt = tx('Bild nicht verfügbar', 'Image unavailable'); };
   });
 }
 function decorateDialog(S,k,html){if(!active(S))return html;const field=k.startsWith('property:')?Number(k.split(':')[1]):k.startsWith('pending:buy:')?Number(k.split(':').at(-1)):k.startsWith('pending:auction:')?Number(k.split(':').at(-1)):null;return `<div class="mo-theme-dialog-inner" style="--mo-parchment:url('${material('ui-parchment')}')">${field!==null?imageFor(field,'deed'):''}${html}</div>`;}
 function coordinates(i){const c=fieldCenter(loaded.layout,i);return {left:c.x/loaded.layout.width*100,top:c.y/loaded.layout.height*100};}
 function wantsMovement(move){if(move.n<=seenMove)return false;seenMove=move.n;return true;}
 function movementFrames(move){return move.path.map((i,n)=>{const p=n===0?previousPositions.find(p=>p.id===move.id):n===move.path.length-1?positions.find(p=>p.id===move.id):null;return p?{left:p.x/loaded.layout.width*100+'%',top:p.y/loaded.layout.height*100+'%'}:{left:coordinates(i).left+'%',top:coordinates(i).top+'%'};});}
 return {sync,active,html,after,fit,focus,action,picker,portrait,decorateDialog,coordinates,wantsMovement,movementFrames,get error(){return error},get plan(){return loaded?loadPlan(loaded.manifest,mobile()?'mobile':'desktop'):null}};
}
