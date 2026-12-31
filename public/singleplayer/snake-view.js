// Snake-Ansicht: fünf Kartenwelten auf einer Zeichenfläche. Zwischen zwei Schritten gleitet die Schlange, gerechnet wird nur im Takt.
import * as engine from './snake-logic.js';
import {padHTML,directionOf} from './campaign-ui.js';
import {recordFor,withRecord} from './storage.js';
const {DIRECTIONS}=engine;
// Boden, Gitter, Wand, Wandkante, Schlange, Schwanz, Punkt
const LOOK={
  neon:{bg:'#150d2e',roofs:['#1b1239','#181033','#1f1541'],grid:'#2b1c55',wall:'#5b2d9c',edge:'#c08bff',body:'#38f2d0',tail:'#1c7f93',food:'#ff5fa8'},
  chip:{bg:'#0b2a22',grid:'#14443a',wall:'#a87a26',edge:'#ffd872',body:'#8dff7a',tail:'#2f8a4a',food:'#ffb03b'},
  tunnel:{bg:'#0b1f3a',grid:'#17365e',wall:'#2f5f96',edge:'#8fc7ff',body:'#ffd23b',tail:'#b0701f',food:'#ff6d5a'},
  mine:{bg:'#241812',grid:'#3b281d',wall:'#6b4a35',edge:'#b98b66',body:'#ff9d4a',tail:'#9c4322',food:'#6fe0ff'},
  storm:{bg:'#161c26',grid:'#273142',wall:'#4d5b72',edge:'#a4b6d2',body:'#9be8ff',tail:'#3f7fa8',food:'#ffe15a'},
};
const SCENE={neon:'stadtregen',chip:null,tunnel:null,mine:'kamin',storm:'stadtregen'},RING=['#ff7ad9','#7affb2'];
const time=(sec)=>`${Math.floor(sec/60)}:${String(Math.floor(sec)%60).padStart(2,'0')}`;

export function createView({tx}){
  const CHAPTER={
    neon:[tx('Neonstadt','Neon city'),tx('Freie Plätze: sammeln, Punkte holen, schneller werden.','Open squares: collect, score and speed up.')],
    chip:[tx('Platine','Circuit board'),tx('Wände stehen im Weg. Plane die nächste Kurve früh.','Walls get in the way. Plan your next turn early.')],
    tunnel:[tx('Tunnelnetz','Tunnel network'),tx('Offene Ränder führen auf die andere Seite, Portale mitten durchs Feld.','Open edges lead to the other side, portals across the field.')],
    mine:[tx('Kristallmine','Crystal mine'),tx('Alle Kristalle liegen von Anfang an da. Finde einen Weg, der dich nicht einsperrt.','All crystals are there from the start. Find a path that does not trap you.')],
    storm:[tx('Drohnensturm','Drone storm'),tx('Drohnen fliegen feste Bahnen. Nur dein Kopf ist empfindlich.','Drones fly fixed routes. Only your head is vulnerable.')],
  };
  const NAMES={easy:tx('Gemütlich','Relaxed'),normal:tx('Flott','Brisk'),hard:tx('Rasant','Rapid')};
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.chapter===id).map((l)=>({...l,title:tx(...l.name)}))}));
  const look=(s)=>engine.field(s).chapter;
  const goalText=(f)=>({eat:tx(`${f.need} Leuchtpunkte einsammeln`,`Collect ${f.need} dots`),gems:tx(`${f.need} Kristalle holen`,`Get ${f.need} crystals`),score:tx(`${f.need} Punkte erreichen`,`Reach ${f.need} points`),live:tx(`${f.need} Sekunden überleben`,`Survive ${f.need} seconds`),endless:tx('So lang wie möglich','As long as possible')})[f.goal];
  const SHORT={eat:tx('Eingesammelt','Collected'),gems:tx('Kristalle','Crystals'),score:tx('Punkte','Score'),live:tx('Sekunden','Seconds')};
  const key=(s)=>({difficulty:s.difficulty,level:s.map==='classic'?null:s.map}),best=(s,stats)=>{const v=recordFor(stats,key(s)).score;return Number.isSafeInteger(v)&&v>0?v:0;};
  const goalHTML=(s)=>{const p=engine.progress(s);return p.need?`${SHORT[engine.field(s).goal]}: <b>${p.have}</b>/${p.need}<i class="cp-bar" aria-hidden="true"><i style="width:${Math.min(100,100*p.have/p.need)}%"></i></i>`:`${tx('Länge','Length')}: <b>${s.body.length}</b>`;};
  const left=(s)=>Math.max(0,Math.ceil(engine.field(s).limit-s.elapsedMs/1000));

  // ---------- Zeichnen ----------
  let g=null,current=null,tailWas=null,tickAt=0,still=false;
  const center=(f,i,c)=>[(i%f.w+.5)*c,(Math.floor(i/f.w)+.5)*c],near=(f,a,b)=>Math.abs(a%f.w-b%f.w)+Math.abs(Math.floor(a/f.w)-Math.floor(b/f.w))===1;
  // Neonstadt aus der Vogelschau: Jedes Feld ist ein dunkles Dach, die Gitterlinien sind die Straßen dazwischen
  function roofs(x,f,c){for(let i=0;i<f.w*f.h;i++){const k=(i*2654435761>>>0)%97,px=i%f.w*c,py=Math.floor(i/f.w)*c;x.fillStyle=LOOK.neon.roofs[k%3];x.fillRect(px+c*.07,py+c*.07,c*.86,c*.86);x.fillStyle='#0d0820';if(k%4===0)x.fillRect(px+c*.2,py+c*.2,c*.24,c*.24);if(k%5===0)x.fillRect(px+c*.52,py+c*.6,c*.3,c*.14);if(k%11===0){x.fillStyle='#8a6a3c';x.fillRect(px+c*.68,py+c*.2,c*.1,c*.1);}}}
  function setup(canvas,s){
    const f=engine.field(s),L=LOOK[look(s)],dpr=Math.min(2,globalThis.devicePixelRatio||1),width=canvas.clientWidth||480,c=width*dpr/f.w,W=Math.round(c*f.w),H=Math.round(c*f.h);canvas.width=W;canvas.height=H;
    // Boden und Wände ändern sich nie und werden nur einmal gezeichnet
    const back=document.createElement('canvas');back.width=W;back.height=H;const x=back.getContext('2d');x.fillStyle=L.bg;x.fillRect(0,0,W,H);if(L.roofs)roofs(x,f,c);x.strokeStyle=L.grid;x.lineWidth=Math.max(1,c*.05);x.beginPath();
    for(let i=1;i<f.w;i++){x.moveTo(i*c,0);x.lineTo(i*c,H);}for(let i=1;i<f.h;i++){x.moveTo(0,i*c);x.lineTo(W,i*c);}x.stroke();
    f.wall.forEach((v,i)=>{if(!v)return;const px=i%f.w*c,py=Math.floor(i/f.w)*c,q=c*.08;x.fillStyle=L.edge;x.beginPath();x.roundRect(px+q,py+q,c-2*q,c-2*q,c*.2);x.fill();x.fillStyle=L.wall;x.beginPath();x.roundRect(px+q*1.8,py+q*2.8,c-q*3.6,c-q*4.6,c*.14);x.fill();});
    x.setLineDash([c*.18,c*.22]);x.lineWidth=c*.06;x.strokeStyle='#ff7b6b88';for(const d of f.drones){const [a,b]=[d.path[0],d.path.at(-1)].map((i)=>center(f,i,c));x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();}
    g={canvas,x:canvas.getContext('2d'),back,c,f,L,loop:0,width};
  }
  function draw(now=performance.now()){
    const s=current,{x,c,f,L,back}=g,run=s.status==='playing'&&!s.paused&&!s.readyMs,ms=engine.interval(s),t=still?1:run?Math.min(1,(s.accumulator+Math.max(0,now-tickAt))/ms):s.status==='playing'?Math.min(1,s.accumulator/ms):1,beat=still?.5:.5+.5*Math.sin(now/260);
    x.drawImage(back,0,0);
    [...new Set(Object.entries(f.jump).map(([a,b])=>[+a,b].sort((p,q)=>p-q).join()))].forEach((pair,k)=>{for(const i of pair.split(',').map(Number)){const [px,py]=center(f,i,c);x.strokeStyle=RING[k%2];x.lineWidth=c*.12;x.beginPath();x.arc(px,py,c*.36,0,7);x.stroke();x.lineWidth=c*.07;x.beginPath();x.arc(px,py,c*.18,(still?0:now/300)%6.283,(still?0:now/300)%6.283+4.2);x.stroke();}});
    const glow=(color,size)=>{x.shadowColor=color;x.shadowBlur=still?0:c*size;};
    const gem=(i)=>{const [px,py]=center(f,i,c),r=c*.36;glow(L.food,.5);x.fillStyle=L.food;x.beginPath();x.moveTo(px,py-r);x.lineTo(px+r*.8,py-r*.25);x.lineTo(px,py+r);x.lineTo(px-r*.8,py-r*.25);x.closePath();x.fill();x.shadowBlur=0;x.fillStyle='#ffffffa6';x.beginPath();x.moveTo(px,py-r);x.lineTo(px+r*.25,py-r*.25);x.lineTo(px-r*.8,py-r*.25);x.closePath();x.fill();};
    s.gems.forEach(gem);
    if(s.food!==null){const [px,py]=center(f,s.food,c);glow(L.food,.7);x.fillStyle=L.food;x.beginPath();x.arc(px,py,c*(.27+.05*beat),0,7);x.fill();x.shadowBlur=0;x.fillStyle='#fff';x.beginPath();x.arc(px-c*.08,py-c*.09,c*.07,0,7);x.fill();}
    if(s.star){const [px,py]=center(f,s.star.at,c);x.fillStyle='#ffe14d';glow('#ffe14d',.7);x.beginPath();for(let k=0;k<10;k++){const a=k*Math.PI/5-Math.PI/2,r=c*(k%2?.17:.38);x[k?'lineTo':'moveTo'](px+r*Math.cos(a),py+r*Math.sin(a));}x.closePath();x.fill();x.shadowBlur=0;x.strokeStyle='#fff';x.lineWidth=c*.07;x.beginPath();x.arc(px,py,c*.46,-Math.PI/2,-Math.PI/2+6.283*s.star.left/engine.STAR_STEPS);x.stroke();}
    // Schlange: ein durchgehendes Band, unterbrochen an Portalen und offenen Rändern
    const mix=(a,b,k)=>{const [p,q]=[center(f,a,c),center(f,b,c)];return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];},body=s.body,head=s.status!=='lost'&&near(f,body[1],body[0])?mix(body[1],body[0],t):center(f,body[0],c),points=[head,...body.slice(1).map((i)=>center(f,i,c))];
    if(tailWas!==null&&t<1&&near(f,tailWas,body.at(-1)))points.push(mix(tailWas,body.at(-1),t));
    x.lineCap=x.lineJoin='round';const n=points.length;
    for(const [wide,alpha]of [[.86,.28],[.62,1]])for(let i=n-1;i>0;i--){const [a,b]=[points[i],points[i-1]];if(Math.hypot(a[0]-b[0],a[1]-b[1])>c*1.6)continue;x.globalAlpha=alpha;x.strokeStyle=`color-mix(in srgb, ${L.tail} ${Math.round(100*i/n)}%, ${L.body})`;x.lineWidth=c*wide*(1-.35*i/n);x.beginPath();x.moveTo(...a);x.lineTo(...b);x.stroke();}
    x.globalAlpha=1;const [dx,dy]=DIRECTIONS[s.direction],dead=s.status==='lost';glow(dead?'#ff3b3b':L.body,.8);x.fillStyle=dead?'#ff5a4d':L.body;x.beginPath();x.arc(...head,c*.42,0,7);x.fill();x.shadowBlur=0;
    for(const side of [-1,1]){const ex=head[0]+dx*c*.12-dy*side*c*.18,ey=head[1]+dy*c*.12+dx*side*c*.18;x.fillStyle='#fff';x.beginPath();x.arc(ex,ey,c*.12,0,7);x.fill();x.fillStyle='#10131c';x.beginPath();x.arc(ex+dx*c*.04,ey+dy*c*.04,c*.065,0,7);x.fill();}
    engine.drones(f,s.steps).forEach((at,k)=>{const before=engine.drones(f,Math.max(0,s.steps-1))[k],[px,py]=before!==at&&t<1?mix(before,at,t):center(f,at,c),a=still?.6:now/70;x.strokeStyle='#ffb0a5';x.lineWidth=c*.09;for(const r of [a,a+Math.PI/2]){x.beginPath();x.moveTo(px-Math.cos(r)*c*.44,py-Math.sin(r)*c*.44);x.lineTo(px+Math.cos(r)*c*.44,py+Math.sin(r)*c*.44);x.stroke();}glow('#ff4d3d',.6);x.fillStyle='#ff4d3d';x.beginPath();x.arc(px,py,c*.26,0,7);x.fill();x.shadowBlur=0;x.fillStyle='#fff';x.beginPath();x.arc(px,py,c*.1,0,7);x.fill();});
    if(s.readyMs&&!s.paused){x.fillStyle='#000a';x.fillRect(0,0,back.width,back.height);x.fillStyle='#fff';x.font=`800 ${Math.round(c*1.3)}px sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(tx('Bereit?','Ready?'),back.width/2,back.height*.3);}
  }
  function animate(){const mine=g;(function frame(now){if(g!==mine||!mine.canvas.isConnected||still||current.paused||current.status!=='playing'){mine.loop=0;return;}draw(now);mine.loop=requestAnimationFrame(frame);})(performance.now());}
  const tone=(kind,freq,ms,vol,to=1,type='sine')=>globalThis.Sound?.tone(`sn-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type,releaseLevel:.0005,releaseMs:ms},{game:'snake'});
  const preview=(l)=>`<svg class="sn-plan" viewBox="-.4 -.4 ${l.w+.8} ${l.h+.8}" aria-hidden="true"><rect width="${l.w}" height="${l.h}" rx="1" fill="${LOOK[l.chapter].bg}" stroke="${LOOK[l.chapter].edge}" stroke-width=".6"${l.wrap?' stroke-dasharray="1 1"':''}/><path fill="${LOOK[l.chapter].edge}" d="${l.wall.map((v,i)=>v?`M${i%l.w} ${Math.floor(i/l.w)}h1v1h-1z`:'').join('')}"/>${Object.keys(l.jump).map((i)=>`<circle cx="${i%l.w+.5}" cy="${Math.floor(i/l.w)+.5}" r="1" fill="#ff7ad9"/>`).join('')}${l.drones.map((d)=>`<path d="M${d.path[0]%l.w+.5} ${Math.floor(d.path[0]/l.w)+.5}L${d.path.at(-1)%l.w+.5} ${Math.floor(d.path.at(-1)/l.w)+.5}" stroke="#ff6b5b" stroke-width=".7"/>`).join('')}</svg><span class="sn-goal">${{eat:'●',gems:'◆',score:'★',live:'♥'}[l.goal]} ${l.need}${l.goal==='live'?' s':''}${l.limit?` · ${time(l.limit)}`:''}</span>`;
  const random=()=>crypto.getRandomValues(new Uint32Array(1))[0],READY=1200;
  return {
    engine,chapters,preview,noHelp:true,quick:true,pace:40,title:'Snake',
    rules:tx('Steuere die Schlange zu den Leuchtpunkten. Jeder gibt 10 Punkte und macht sie ein Feld länger. Nach fünf Punkten erscheint für kurze Zeit ein Stern mit 30 Punkten. Wände, der eigene Körper und geschlossene Ränder beenden die Runde. Gestrichelte Ränder sind offen: Du kommst auf der anderen Seite wieder heraus. Portale gehören paarweise zusammen. Drohnen fliegen feste Bahnen und schaden nur dem Kopf. Eine Kehrtwende ist nicht möglich, bis zu zwei Richtungen werden vorgemerkt. Bedienung: Pfeiltasten, WASD, wischen oder Richtungsknöpfe. P oder Leertaste pausiert.','Steer the snake to the glowing dots. Each gives 10 points and makes it one cell longer. After five dots a star worth 30 points appears for a short time. Walls, your own body and closed edges end the round. Dashed edges are open: you come out on the other side. Portals work in pairs. Drones fly fixed routes and only hurt your head. You cannot reverse; up to two turns are queued. Controls: arrow keys, WASD, swipes or direction buttons. P or Space pauses.'),
    rating:tx('Jede geschaffte Mission gibt mindestens Bronze. Für Silber und Gold zählt die Zeit, beim Überleben die Punkte.','Every completed mission earns at least bronze. Silver and gold depend on time, in survival missions on points.'),
    boardHTML(s,locked){const f=engine.field(s);return `<canvas class="sn-field${f.wrap?' open':''}" data-look="${look(s)}" style="--ratio:${f.w}/${f.h};--w:${f.w};--h:${f.h}" tabindex="0" role="img" aria-label="${tx('Spielfeld','Board')}: ${goalText(f)}. ${tx('Pfeiltasten, WASD oder wischen','Arrow keys, WASD or swipe')}" ${locked&&s.status==='playing'?'inert':''}></canvas>`;},
    scene:(s)=>SCENE[look(s)],best:(s)=>({score:s.score,timeMs:s.elapsedMs}),
    label:(s)=>{const l=engine.level(s);return l?`${CHAPTER[l.chapter][0]} ${l.number} · ${tx(...l.name)}`:`${tx('Endlos','Endless')} · ${tx(...engine.field(s).name)} · ${NAMES[s.difficulty]}`;},
    metric(s,stats){const f=engine.field(s);return `<span class="sn-target" data-goal>${goalHTML(s)}</span>${f.goal==='score'?'':`<span>${tx('Punkte','Score')}: <b data-score>${s.score}</b></span>`}${f.limit?`<span>${tx('Noch','Left')}: <b data-left>${left(s)}</b> s</span>`:''}${s.level?`<span>Gold ${f.goal==='live'?`${tx('ab','from')} ${f.gold} ${tx('Punkten','points')}`:`${tx('bis','within')} ${time(f.gold)}`}</span>`:`<span data-best>${tx('Bestwert','Personal best')}: <b>${Math.max(best(s,stats),s.score)}</b></span>`}`;},
    highscore:(s,stats)=>s.level||s.score<=best(s,stats)?null:{...stats,...withRecord(stats,key(s),{score:s.score})},
    solved:(s)=>s.level?tx('Mission geschafft!','Mission complete!'):tx('Das ganze Feld ist voll!','The whole field is full!'),
    note:(s)=>`${goalText(engine.field(s))} · ${tx('Punkte','Score')}: ${s.score} · ${tx('Länge','Length')}: ${s.body.length}`,
    lost(s){const p=engine.progress(s);return {title:{wall:tx('Gegen die Wand','Hit the wall'),self:tx('In den eigenen Körper','Ran into yourself'),drone:tx('Von einer Drohne getroffen','Hit by a drone'),time:tx('Zeit abgelaufen','Out of time')}[s.cause]||tx('Runde beendet','Round over'),text:s.level?`${SHORT[engine.field(s).goal]}: ${p.have}/${p.need} · ${tx('Punkte','Score')}: ${s.score}`:`${tx('Punkte','Score')}: ${s.score} · ${tx('Länge','Length')}: ${s.body.length}`};},
    again:(s)=>engine.create({difficulty:s.difficulty,map:s.map,seed:random(),ready:READY}),
    width:(s)=>engine.field(s).w,freeId:(s)=>`free-${s.map}-${s.difficulty}`,
    formHTML(draft,state,progress,stats){const own=state&&!state.level?state:null,d=draft.difficulty||own?.difficulty||'normal',map=draft.map||own?.map||'classic';return `<label>${tx('Karte','Map')}<select name="map">${Object.values(engine.MAPS).map((m)=>`<option value="${m.id}" ${m.id===map?'selected':''}>${tx(...m.name)}</option>`).join('')}</select></label><label>${tx('Tempo','Speed')}<select name="difficulty">${Object.keys(NAMES).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]}</option>`).join('')}</select></label><p>${tx('Endlos: Alle 50 Punkte wird es etwas schneller.','Endless: it gets a little faster every 50 points.')} ${tx('Bestwert','Personal best')}: <b>${best({difficulty:d,map},stats)}</b></p>`;},
    free:(form,seed)=>({build:()=>engine.create({difficulty:form.difficulty,map:form.map,seed,ready:READY})}),
    level:(l)=>engine.create({level:l.id,seed:random(),ready:READY}),
    toolsHTML:(s,locked,button)=>`<p class="sn-task">${goalText(engine.field(s))}${engine.field(s).limit?` ${tx('in','within')} ${engine.field(s).limit} s`:''}</p>${padHTML(tx,button,locked)}<p class="sn-note">${tx('Pfeile, WASD oder wischen. P pausiert.','Arrows, WASD or swipe. P pauses.')}</p>`,
    press:()=>false,swipe:(s,dir)=>engine.turn(s,dir),action:(s,a)=>engine.turn(s,a),
    key:(s,event)=>{const dir=directionOf(event);return dir?()=>engine.turn(s,dir):null;},
    tick(s,ms){const eaten=s.eaten,stars=s.stars,steps=s.steps,tail=s.body.at(-1),grown=s.body.length,r=engine.tick(s,ms);tickAt=performance.now();if(s.steps!==steps)tailWas=s.body.length===grown?tail:null;if(s.stars>stars)tone('star',660,200,.06,1.6);else if(s.eaten>eaten)tone('eat',420+Math.min(20,s.eaten)*14,80,.05,1.4);return r;},
    mark:(s)=>s.status,
    painted(root,s,calm){const canvas=root.querySelector('.sn-field');if(!canvas)return;if(g?.loop)cancelAnimationFrame(g.loop);if(current!==s)tailWas=null;current=s;still=calm;tickAt=performance.now();setup(canvas,s);draw();if(!calm&&s.status==='playing'&&!s.paused)animate();},
    refresh(root,s){
      if(g?.canvas.clientWidth!==g?.width)this.painted(root,s,still);else if(still)draw();
      const set=(sel,html)=>{const el=root.querySelector(sel);if(el&&el.innerHTML!==String(html))el.innerHTML=html;};set('[data-goal]',goalHTML(s));set('[data-score]',s.score);set('[data-left]',left(s));const b=root.querySelector('[data-best] b');if(b&&s.score>Number(b.textContent))b.textContent=s.score;
    },
    after(root,s,before,calm){
      if(s.status!=='lost')return;tone('end',260,360,.08,.4,'triangle');if(calm)return;
      root.querySelector('.sn-field')?.animate([{transform:'none',filter:'brightness(1.8)'},{transform:'translate(5px,-3px)'},{transform:'translate(-4px,3px)'},{transform:'none',filter:'none'}],{duration:300});
    },
    celebrate(root){[0,110,220,330].forEach((d,i)=>setTimeout(()=>tone('home',[440,554,659,880][i],180,.06),d));root.querySelector('.sn-field')?.animate([{boxShadow:'0 0 0 4px #fff'},{boxShadow:'0 0 0 14px #fff0'}],{duration:600,easing:'ease-out'});},
  };
}
