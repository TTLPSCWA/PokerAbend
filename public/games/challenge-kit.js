'use strict';
// Composition around the established realtime canvas and room shell.
function challengeGame(def){
 const t=I18n.content,kind=def.kind;
 let seq=0,run=null,zoom=false,pressed=false,selection=[],current=()=>kit.S?.g,active=()=>false,fit=()=>{},pump=()=>{};
 const me=g=>g?.bodies.find(p=>p.id===kit.S?.you?.id);
 const action=async(data)=>{const g=current();if(!g||!active()||!kit.S.you?.inRound||me(g)?.finished)return;seq=Math.max(seq,kit.S.g?.commandSeq||0)+1;return sendExpeditionAction({runId:g.runId,round:g.round,seq,...data});};
 const release=()=>{pressed=false;document.querySelector('[data-ch-hold]')?.setAttribute('aria-pressed','false');};
 let bandKeys;
 function stopBandKeys(){
  bandKeys?.abort();
  bandKeys=undefined;
 }
 function bandKeyDown(e){
  if(e.code!=='Space'||e.repeat||!active()||e.target.closest?.('input,textarea,select,dialog,.panel'))return;
  e.preventDefault();
  pressed=true;
  document.querySelector('[data-ch-hold]')?.setAttribute('aria-pressed','true');
  pump(true);
 }
 function bandKeyUp(e){
  if(e.code!=='Space'||!pressed)return;
  release();
  pump(true);
 }
 const illustration=()=>`<svg class="game-art" viewBox="0 0 240 150" aria-hidden="true"><rect x="4" y="4" width="232" height="142" rx="20" fill="${def.bg}" stroke="${def.accent}" stroke-width="2"/>${def.art}</svg>`;
 function paint(ctx,g,S){ctx.fillStyle=def.bg;ctx.fillRect(0,0,900,600);ctx.textAlign='center';ctx.textBaseline='middle';
  if(kind==='puzzle'||kind==='words'){
   if(!g.board.length){ctx.fillStyle='#f5e3ba';ctx.font='28px system-ui';ctx.fillText(t('Privates Spielfeld','Private board'),450,300);return;}
   const w=900/g.size,h=(kind==='words'?500:600)/g.size;ctx.font=`bold ${kind==='words'?60:74}px system-ui`;
   g.board.forEach((v,i)=>{const x=i%g.size*w,y=Math.floor(i/g.size)*h;ctx.fillStyle=kind==='puzzle'?(v?'#e6cc9a':'#253852'):selection.includes(i)?'#e2bb70':'#e8ddbc';ctx.fillRect(x+5,y+5,w-10,h-10);ctx.strokeStyle=def.accent;ctx.lineWidth=2;ctx.strokeRect(x+10,y+10,w-20,h-20);if(v){ctx.fillStyle=def.bg;ctx.fillText(String(v),x+w/2,y+h/2);}});
   if(kind==='words'){ctx.fillStyle='#f5e6c8';ctx.font='24px system-ui';ctx.fillText((g.accepted||[]).slice(-4).join(' · ')||t('Wörter bleiben bis zum Ende privat','Words stay private until the end'),450,550);ctx.font='18px system-ui';ctx.fillText(g.language==='de'?'DE · CC0':'EN · Unlicense',450,585);}
  }else if(kind==='band'){
   const x=80,y=235,w=740;ctx.fillStyle='#244a43';ctx.fillRect(x,y,w,110);ctx.fillStyle='#78ad84';ctx.fillRect(x+g.zone.low/100*w,y,(g.zone.high-g.zone.low)/100*w,110);ctx.strokeStyle='#dce6c9';ctx.lineWidth=3;ctx.strokeRect(x,y,w,110);for(let n=0;n<=100;n+=10){ctx.fillStyle='#eadbc1';ctx.font='20px system-ui';ctx.fillText(String(n),x+n/100*w,y+145);}ctx.fillStyle='#f1d295';ctx.font='32px system-ui';ctx.fillText(t('Zielzone','Target zone'),x+(g.zone.low+g.zone.high)/200*w,y-45);
   if(g.band){const px=x+g.band.tension/100*w;ctx.strokeStyle=g.band.broken?'#ed8a82':'#f5dc9a';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(x,440);ctx.lineTo(px,y+55);if(!g.band.broken)ctx.lineTo(820,440);ctx.stroke();ctx.fillStyle='#fff3d1';ctx.beginPath();ctx.arc(px,y+55,15,0,Math.PI*2);ctx.fill();ctx.font='30px system-ui';ctx.fillText(`${Math.round(g.band.tension)} / 96 · ${(g.band.time/1000).toFixed(2)} s`,450,105);ctx.fillText(g.band.broken?t('Gerissen – Punkte bleiben erhalten','Snapped — earned time is retained'):t('Halten dehnt · Loslassen entspannt','Hold to stretch · release to relax'),450,525);}
  }else{
   const cw=900/g.cols,ch=600/g.rows,palette=['#f4c95b','#5fc8ee','#ef8196','#9bdb8d','#bc9af4','#ffa86b','#75ddc1','#e8e1c8'];
   for(let i=0;i<g.cols*g.rows;i++){ctx.fillStyle=g.walls.includes(i)?'#334b50':(i+Math.floor(i/g.cols))%2?'#9d825f':'#b69b72';ctx.fillRect(i%g.cols*cw+1,Math.floor(i/g.cols)*ch+1,cw-2,ch-2);}
   const color=id=>palette[g.bodies.findIndex(p=>p.id===id)%palette.length],num=id=>g.bodies.findIndex(p=>p.id===id)+1;
   for(const goal of g.goals){const x=goal.cell%g.cols*cw,y=Math.floor(goal.cell/g.cols)*ch;ctx.strokeStyle=color(goal.owner);ctx.lineWidth=6;ctx.strokeRect(x+6,y+6,cw-12,ch-12);ctx.fillStyle='#182d36';ctx.font='bold 18px system-ui';ctx.fillText(String(num(goal.owner)),x+cw/2,y+ch/2);}
   for(const crate of g.crates){const x=crate.cell%g.cols*cw,y=Math.floor(crate.cell/g.cols)*ch;ctx.fillStyle='#684b35';ctx.fillRect(x+7,y+7,cw-14,ch-14);ctx.strokeStyle=color(crate.owner);ctx.lineWidth=5;ctx.strokeRect(x+9,y+9,cw-18,ch-18);ctx.fillStyle='#fff0cd';ctx.font='bold 22px system-ui';ctx.fillText(`${num(crate.owner)}${crate.locked?' ✓':''}`,x+cw/2,y+ch/2);}
  }
 }
 const kit=realtimeGame({id:def.id,get name(){return t(def.name,def.en);},tag:def.tag,get hint(){return t(...def.hint);},get short(){return def.rules.slice(0,3).map(r=>t(...r));},get rules(){return `<h3>${esc(t(def.name,def.en))}</h3><ul>${def.rules.map(r=>`<li>${esc(t(...r))}</li>`).join('')}</ul>${kind==='words'?'<p>DE: enz/german-wordlist · CC0-1.0. EN: dwyl/english-words · Unlicense.</p>':''}`;},
  lobby(){return `<section class="ch-lobby" style="--ch-bg:${def.bg};--ch-accent:${def.accent}">${illustration()}<p>${esc(def.tag)}</p><h2>${esc(t(def.name,def.en))}</h2><p>${esc(t(...def.hint))}</p><small>${t('Tastatur und Touch · Server-Schiedsrichter','Keyboard and touch · server referee')}</small></section>`;},
  state(g){if(g.elapsed<0)return `${t('Start in','Starting in')} ${Math.ceil(-g.elapsed/1000)}`;if(kind==='words')return `${g.language.toUpperCase()} · ${g.accepted.length} ${t('Wörter angenommen – Wertung am Ende','words accepted — scored at the end')}`;if(kind==='puzzle')return `${t('Züge','Moves')}: ${me(g)?.moves||0} · ${t('Lücke','Blank')}: ${g.board.indexOf(0)+1}`;if(kind==='band')return g.band?.broken?t('Band gerissen','Band snapped'):t('In der Zielzone bleiben','Stay in the target zone');return `${t('Kisten auf Ziel','Crates on goals')}: ${g.crates.filter(c=>c.owner===kit.S?.you?.id&&c.locked).length}/2`;},
  paint,body:(ctx,p,i,{palette,isMe})=>{if(kind!=='crates')return;ctx.fillStyle=palette[i%palette.length];ctx.strokeStyle=isMe?'#fff':'#172d36';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p.x,p.y,Math.min(12,250/(current()?.rows||7)),0,Math.PI*2);ctx.fill();ctx.stroke();ctx.font='bold 17px system-ui';ctx.fillStyle='#172d36';ctx.fillText(String(i+1),p.x,p.y);},
  canInput:g=>['puzzle','crates','band'].includes(kind)&&!me(g)?.finished,vector:()=>({x:pressed?1:0,y:0}),release,
  fit:({wrap,canvas,frame:g})=>{if(!zoom)return false;canvas.style.width=Math.max(wrap.clientWidth*1.6,(kind==='crates'?g?.cols:g?.size||4)*48,(kind==='crates'?g?.rows:g?.size||4)*72)+'px';},
  dock(S,controls){if(kind==='words')return `<form class="ch-word-form" autocomplete="off"><label for="ch-word">${t('Wort','Word')} (${S.g?.language.toUpperCase()})</label><input id="ch-word" maxlength="16" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="btn btn-brass" type="submit">${t('Wort prüfen','Check word')}</button><button class="btn" data-g="ch-clear" type="button">${t('Löschen','Clear')}</button></form>`;return `<div class="ch-dock">${kind==='band'?`<button type="button" class="btn btn-brass ch-hold" data-ch-hold aria-pressed="false">${t('Dehnen halten','Hold to stretch')} / Space</button>`:controls}${kind!=='band'?`<button class="btn" data-g="ch-zoom" aria-pressed="${zoom}">Zoom ${zoom?'−':'+'}</button>`:''}${kind==='crates'?`<button class="btn" data-g="ch-reset">${t('Eigene freie Kisten zurück','Reset own free crates')}</button>`:''}</div>`;},
  onClick(el){if(el.dataset.g==='ch-zoom'){zoom=!zoom;fit();el.setAttribute('aria-pressed',String(zoom));el.textContent='Zoom '+(zoom?'−':'+');}if(el.dataset.g==='ch-reset')action({action:'reset'});if(el.dataset.g==='ch-clear'){selection=[];const input=document.querySelector('#ch-word');if(input)input.value='';}},
  onHide: stopBandKeys,
  bind(S,api){
   if(kind==='band'){
    if(S.phase!=='playing'||!api.canvas)stopBandKeys();
    else if(!bandKeys){
     bandKeys=new AbortController();
     const options={signal:bandKeys.signal};
     document.addEventListener('keydown',bandKeyDown,options);
     document.addEventListener('keyup',bandKeyUp,options);
    }
   }
   current=api.frame;active=api.active;fit=api.fit;pump=api.pump;const g=current();if(g?.runId!==run){run=g?.runId;seq=0;selection=[];release();}seq=Math.max(seq,S.g?.commandSeq||0);
   if(S.phase==='over'){const title=document.querySelector('#kg-over-title');if(title&&S.result?.text==='Die höchste Punktzahl gewinnt.')title.textContent=t('Die höchste Punktzahl gewinnt.','The highest score wins.');document.querySelectorAll('#kg [data-kit=start]').forEach(b=>{if(b.textContent.trim()==='Nochmal')b.textContent=t('Nochmal','Play again');});}
   if(kind==='words'&&S.phase==='over'&&S.g?.wordResults&&!document.querySelector('.ch-word-results')){const box=document.createElement('section');box.className='ch-word-results';box.innerHTML=`<h3>${t('Wortauswertung','Word results')}</h3>`+Object.entries(S.g.wordResults).map(([id,words])=>`<details${id===S.you?.id?' open':''}><summary>${esc(S.players.find(p=>p.id===id)?.name||'?')}</summary><p>${words.map(w=>`<span${w.points===0?' class="ch-duplicate"':''}>${esc(w.word)} (${w.points})</span>`).join(' · ')||t('Keine Wörter','No words')}</p></details>`).join('');document.querySelector('.kg-over-card')?.append(box);}
   const c=api.canvas;if(c&&!c.dataset.chBound){c.dataset.chBound='1';c.addEventListener('click',e=>{const f=current();if(!active()||!kit.S.you?.inRound||f?.elapsed<0)return;const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
    if(kind==='puzzle')action({action:'tile',cell:Math.floor(y*f.size)*f.size+Math.floor(x*f.size)});
    if(kind==='crates')action({action:'cell',cell:Math.floor(y*f.rows)*f.cols+Math.floor(x*f.cols)});
    if(kind==='words'){if(y>=5/6)return;const i=Math.floor(y*1.2*f.size)*f.size+Math.floor(x*f.size),last=selection.at(-1);if(selection.includes(i)||last!==undefined&&(Math.abs(i%f.size-last%f.size)>1||Math.abs(Math.floor(i/f.size)-Math.floor(last/f.size))>1))selection=[];selection.push(i);document.querySelector('#ch-word').value=selection.map(i=>f.board[i]).join('');}
   });}
   const form=document.querySelector('#kg .ch-word-form');if(form&&!form.dataset.bound){form.dataset.bound='1';form.addEventListener('submit',async e=>{e.preventDefault();const input=form.querySelector('input'),r=await action({action:'word',word:input.value});if(r?.ok){input.value='';selection=[];}});}
   const button=document.querySelector('[data-ch-hold]');if(button&&!button.dataset.bound){button.dataset.bound='1';button.addEventListener('pointerdown',e=>{if(!active())return;e.preventDefault();button.setPointerCapture(e.pointerId);pressed=true;button.setAttribute('aria-pressed','true');pump(true);});for(const name of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(name,()=>{release();pump(true);});}
  }
 });
 return kit;
}
