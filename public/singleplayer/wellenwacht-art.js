// Darstellung von Wellenwacht auf Canvas 2D. Liest den Spielstand nur: Geschosse und Funken sind Schmuck, Treffer entscheidet allein der Spielkern.
import {MAPS,TOWERS,ENEMIES,position,route,flight,statsOf,towerStats,placement} from './wellenwacht-logic.js';
import {paintTerrain,WORLDS} from './wellenwacht-terrain.js';
const TAU=Math.PI*2,at=(m,i)=>[i%m.width+.5,Math.floor(i/m.width)+.5];
const dot=(c,x,y,r,fill,ry=r)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);c.fill();};
function poly(c,points,fill,stroke,width=.035){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
const bar=(c,x,y,w,h,r,fill)=>{c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();};
const INK='#1c2026';

// Türme: gemeinsamer Sockel zeigt die Stufe, der Aufbau die Art. Der Kopf dreht sich zum Ziel (Winkel 0 = rechts).
const HEAD={
  bolt(c,l,k){const n=l>=3?3:l;for(let i=0;i<n;i++){const o=(i-(n-1)/2)*.15;bar(c,-.05,o-.035,.42+l*.03,.07,.02,k);poly(c,[[.36+l*.03,o-.07],[.48+l*.03,o],[.36+l*.03,o+.07]],'#fff3d0');}bar(c,-.2,-.16,.24,.32,.06,'#5a4a36');},
  cannon(c,l,k){const r=.13+l*.018;bar(c,-.12,-r,.5+l*.03,r*2,.05,'#4a3f43');bar(c,.26+l*.03,-r-.03,.12,r*2+.06,.03,k);dot(c,-.08,0,r+.08,'#3a3135');dot(c,-.08,0,r*.6,k);},
  frost(c,l,k,time){c.rotate(time*.5);c.strokeStyle='#eaffff';c.lineWidth=.05;c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6,r=.22+l*.03;c.moveTo(0,0);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);c.moveTo(Math.cos(a)*r*.6,Math.sin(a)*r*.6);c.lineTo(Math.cos(a+.35)*r*.85,Math.sin(a+.35)*r*.85);}c.stroke();poly(c,[[0,-.15],[.12,0],[0,.15],[-.12,0]],k,'#fff',.025);},
  arc(c,l,k,time){for(let i=0;i<Math.min(3,l);i++)bar(c,-.13+i*.03,-.16-i*.13,.26-i*.06,.07,.03,i%2?'#6f63a8':k);dot(c,0,-.2-Math.min(3,l)*.12,.09+l*.012,'#fff');c.strokeStyle='#e9e2ff';c.lineWidth=.025;c.beginPath();const y=-.2-Math.min(3,l)*.12;for(let i=0;i<3;i++){const a=time*3+i*2.1;c.moveTo(0,y);c.lineTo(Math.cos(a)*.1,y+Math.sin(a)*.08);c.lineTo(Math.cos(a+.4)*.2,y+Math.sin(a+.4)*.15);}c.stroke();},
  lance(c,l,k){bar(c,-.16,-.06,.42,.12,.03,'#6b5a3a');c.lineWidth=.05;c.strokeStyle='#8a713d';c.beginPath();c.ellipse(.26,0,.09,.2+l*.025,0,0,TAU);c.fillStyle='#fffbe0';c.fill();c.stroke();c.fillStyle=k+'90';c.beginPath();c.ellipse(.26,0,.05,.13+l*.02,0,0,TAU);c.fill();if(l>=3){c.beginPath();c.ellipse(.02,0,.05,.14,0,0,TAU);c.stroke();}},
  venom(c,l,k){for(let i=0;i<2+l;i++){const a=(i-(1+l)/2)*.42;poly(c,[[Math.cos(a+1.2)*.09,Math.sin(a+1.2)*.09],[Math.cos(a)*(.34+l*.025),Math.sin(a)*(.34+l*.025)],[Math.cos(a-1.2)*.09,Math.sin(a-1.2)*.09]],i%2?'#5f8f2f':k,'#33501c',.02);}dot(c,0,0,.13,'#7a3f8f');dot(c,.02,-.02,.06,'#e8ffb0');},
  beacon(c,l,k,time){bar(c,-.05,-.4,.1,.44,.02,'#6e5160');for(let i=0;i<Math.min(3,l);i++){const w=Math.sin(time*4+i)*.03;poly(c,[[.05,-.4+i*.14],[.34,-.36+i*.14+w],[.05,-.28+i*.14]],k);}dot(c,0,-.44,.07,'#ffe6ef');},
};
const UPRIGHT=new Set(['arc','beacon']);
export function drawTower(c,t,{angle=0,time=0,kick=0,stunned=false}={}){
  const k=TOWERS[t.kind],l=t.level,r=.31+l*.022;
  dot(c,.03,.24,r+.09,'#0005',.2);
  // Sockel: Holz, Stein, Stein mit Zinnen, Meisterstufe mit goldenem Kranz
  const body=l===1?['#7d6748','#a48a62']:l===2?['#6d7178','#9aa0a8']:['#565b66','#8d95a3'];
  bar(c,-r,-.02,r*2,.32,.1,body[0]);dot(c,0,0,r,body[1],r*.78);dot(c,0,0,r-.07,body[0],r*.78-.06);
  if(l>=3){c.fillStyle=body[1];for(let i=0;i<8;i++){const a=i*TAU/8+.4;c.fillRect(Math.cos(a)*r-.045,Math.sin(a)*r*.78-.08,.09,.1);}}
  if(l>=4){c.strokeStyle='#ffd76a';c.lineWidth=.06;c.beginPath();c.ellipse(0,0,r+.03,r*.78+.03,0,0,TAU);c.stroke();}
  c.save();c.translate(0,-.06);if(!UPRIGHT.has(t.kind)){c.rotate(angle);c.translate(-kick*.09,0);}c.scale(1.02+l*.05,1.02+l*.05);HEAD[t.kind](c,l,k.color,time);c.restore();
  if(l>=4){// Krone mit Kennzeichen der Spezialisierung: Raute oder Kreis
    c.fillStyle='#ffd76a';c.strokeStyle=INK;c.lineWidth=.025;c.beginPath();if(t.branch==='a'){c.moveTo(.3,.14);c.lineTo(.41,.25);c.lineTo(.3,.36);c.lineTo(.19,.25);}else c.arc(.3,.25,.1,0,TAU);c.closePath();c.fill();c.stroke();}
  for(let n=0;n<l;n++){bar(c,-.3+n*.12-.005,.3,.1,.075,.02,INK);bar(c,-.3+n*.12+.01,.312,.07,.05,.015,l>=4?'#ffd76a':'#fff');}
  if(stunned){c.strokeStyle='#bfe0ff';c.lineWidth=.04;c.beginPath();for(let i=0;i<3;i++){const a=time*5+i*2.1;c.moveTo(Math.cos(a)*.2,-.34+Math.sin(a)*.08);c.lineTo(Math.cos(a+.5)*.34,-.34+Math.sin(a+.5)*.12);}c.stroke();}
}
const legs=(c,n,len,phase,color)=>{c.strokeStyle=color;c.lineWidth=.045;c.beginPath();for(let i=0;i<n;i++)for(const side of [-1,1]){const x=(i-(n-1)/2)*.13,s=Math.sin(phase+i*2+(side>0?Math.PI:0))*.06;c.moveTo(x,side*.1);c.lineTo(x+s,side*len);}c.stroke();};
const eye=(c,x,y,r=.035)=>{dot(c,x,y,r,'#fff');dot(c,x+.01,y,r*.5,INK);};
// Alle Gegner schauen nach rechts und werden in Laufrichtung gedreht
const FOE={
  crawler(c,k,p){legs(c,3,.25,p,'#6d5527');dot(c,-.02,0,.23,k,.17);dot(c,-.1,0,.13,'#c2984a',.12);dot(c,.18,0,.1,'#8a6a30');eye(c,.22,-.05);eye(c,.22,.05);},
  sprinter(c,k,p){legs(c,2,.24,p*1.5,'#3f7d63');poly(c,[[.32,0],[-.08,-.15],[-.28,-.06],[-.2,0],[-.28,.06],[-.08,.15]],k,'#2f5d4a');c.strokeStyle='#dffff2';c.lineWidth=.03;c.beginPath();c.moveTo(-.12,0);c.lineTo(.16,0);c.stroke();eye(c,.16,-.05,.03);eye(c,.16,.05,.03);},
  armored(c,k,p){legs(c,3,.31,p,'#7d463b');const h=[];for(let i=0;i<6;i++){const a=i*TAU/6;h.push([Math.cos(a)*.3,Math.sin(a)*.27]);}poly(c,h,k,'#6d3a30',.05);poly(c,h.map(([x,y])=>[x*.6-.02,y*.6]),'#f3b3a5');c.strokeStyle='#6d3a30';c.lineWidth=.035;c.beginPath();c.moveTo(-.28,0);c.lineTo(.18,0);c.stroke();eye(c,.25,-.07);eye(c,.25,.07);},
  swarm(c,k,p){const w=Math.sin(p*3)*.05;c.fillStyle='#e6dcff90';c.beginPath();c.ellipse(-.03,-.12,.12,.05+w,-.5,0,TAU);c.ellipse(-.03,.12,.12,.05+w,.5,0,TAU);c.fill();poly(c,[[.17,0],[0,.11],[-.17,0],[0,-.11]],k,'#5b4b8a',.03);eye(c,.07,0,.03);},
  shell(c,k,p){legs(c,2,.3,p,'#55656f');dot(c,.22,0,.1,'#76858f');dot(c,0,0,.29,'#4d5c67',.26);dot(c,-.01,0,.25,k,.22);c.strokeStyle='#4d5c67';c.lineWidth=.04;c.beginPath();c.moveTo(-.02,-.22);c.lineTo(-.02,.22);c.moveTo(-.24,0);c.lineTo(.22,0);c.stroke();for(const [x,y]of [[-.13,-.1],[-.13,.1],[.1,-.1],[.1,.1]])dot(c,x,y,.028,'#eaf3fa');eye(c,.27,-.05,.028);eye(c,.27,.05,.028);},
  glider(c,k,p){const w=Math.sin(p*1.4)*.07;poly(c,[[.1,0],[-.12,-.42+w],[-.2,-.36+w],[-.1,0],[-.2,.36-w],[-.12,.42-w]],k,'#33658a');poly(c,[[.28,0],[.02,-.08],[-.26,0],[.02,.08]],'#e8f6ff','#33658a',.025);eye(c,.13,0,.03);},
  mender(c,k,p){legs(c,2,.24,p,'#9b9674');dot(c,0,0,.23,k,.2);c.fillStyle='#4fae6d';c.fillRect(-.12,-.035,.2,.07);c.fillRect(-.055,-.1,.07,.2);eye(c,.17,-.06,.03);eye(c,.17,.06,.03);c.strokeStyle='#9fe8b450';c.lineWidth=.03;c.beginPath();c.arc(0,0,.34+Math.sin(p)*.05,0,TAU);c.stroke();},
  splitter(c,k,p){for(let i=0;i<5;i++){const a=i*TAU/5+p*.15;dot(c,Math.cos(a)*.15,Math.sin(a)*.15,.13,i%2?k:'#d987b5');}dot(c,0,0,.13,'#ffe3f2');for(const [x,y]of [[-.03,-.04],[.05,.02],[-.02,.06]])dot(c,x,y,.03,'#7b4a92');eye(c,.2,-.05,.028);eye(c,.2,.05,.028);},
  ember(c,k,p){const f=Math.sin(p*4)*.05;poly(c,[[-.1,-.13],[-.38-f,-.05],[-.24,0],[-.4+f,.07],[-.1,.13]],'#ffd166');dot(c,.02,0,.2,k,.16);dot(c,.05,0,.11,'#ffe9a8',.09);eye(c,.13,-.05,.03);eye(c,.13,.05,.03);},
  colossus(c,k,p){legs(c,2,.62,p*.6,'#6b4a2b');bar(c,-.42,-.4,.74,.8,.2,'#7a5432');bar(c,-.36,-.34,.6,.68,.16,k);for(const [x,y]of [[-.2,-.18],[-.2,.18],[.08,-.18],[.08,.18]])dot(c,x,y,.05,'#6b4a2b');c.strokeStyle='#6b4a2b';c.lineWidth=.05;c.beginPath();c.moveTo(-.06,-.34);c.lineTo(-.06,.34);c.stroke();dot(c,.34,0,.17,'#a87443');eye(c,.41,-.07,.045);eye(c,.41,.07,.045);poly(c,[[.36,-.16],[.56,-.3],[.46,-.1]],'#f3e3c0');poly(c,[[.36,.16],[.56,.3],[.46,.1]],'#f3e3c0');},
  brood(c,k,p){legs(c,4,.5,p,'#6d3a7a');const s=.4+Math.sin(p*.8)*.02;dot(c,-.18,0,s,'#8d4a9c',s*.88);dot(c,-.18,0,s-.08,k,s*.88-.08);for(const [x,y]of [[-.34,-.12],[-.12,-.18],[-.3,.14],[-.06,.14],[-.2,0]])dot(c,x,y,.075,'#fff0ff');dot(c,.28,0,.17,'#8d4a9c');for(const y of [-.1,-.03,.04,.11])eye(c,.36,y,.032);},
  kite(c,k,p){const w=Math.sin(p)*.12;poly(c,[[.2,0],[-.1,-.82+w],[-.36,-.6+w],[-.2,-.34],[-.4,-.12],[-.16,0],[-.4,.12],[-.2,.34],[-.36,.6-w],[-.1,.82-w]],k,'#2f4f8f',.045);poly(c,[[.5,0],[.16,-.13],[-.42,0],[.16,.13]],'#dbe8ff','#2f4f8f',.03);c.strokeStyle='#ffe66d';c.lineWidth=.04;c.beginPath();c.moveTo(-.1,-.5+w);c.lineTo(-.02,-.34);c.lineTo(-.1,-.24);c.moveTo(-.1,.5-w);c.lineTo(-.02,.34);c.lineTo(-.1,.24);c.stroke();eye(c,.28,-.05,.04);eye(c,.28,.05,.04);},
};
export function drawEnemy(c,kind,{angle=0,phase=0,flash=0}={}){
  const E=ENEMIES[kind];if(E.fly)dot(c,.12,.52,E.boss?.42:.2,'#0003',E.boss?.2:.09);else dot(c,.02,.12,E.boss?.46:.24,'#0004',E.boss?.34:.17);
  c.save();c.rotate(angle);FOE[kind](c,E.color,phase);if(flash>0){c.globalCompositeOperation='source-atop';c.restore();c.save();c.globalAlpha=flash;dot(c,0,0,E.boss?.4:.2,'#fff');}c.restore();
}
function health(c,e,time){
  const E=ENEMIES[e.kind],w=E.boss?1.1:.5,h=E.boss?.11:.075,y=E.boss?-.72:-.42,part=Math.max(0,e.hp/e.maxHp);if(part>=1&&!E.boss&&!E.armor&&!(e.slowUntil>time)&&!(e.poisonUntil>time))return;
  bar(c,-w/2-.02,y-.02,w+.04,h+.04,.03,'#12161c');bar(c,-w/2,y,w*part,h,.02,part>.5?'#8fd46a':part>.25?'#f4c04e':'#ef6a55');
  if(E.armor)poly(c,[[-w/2-.17,y-.04],[-w/2-.03,y-.04],[-w/2-.03,y+.05],[-w/2-.1,y+.12],[-w/2-.17,y+.05]],'#dfe8ef',INK,.02);
  let x=w/2+.09;if(e.slowUntil>time){c.strokeStyle='#d9fbff';c.lineWidth=.03;c.beginPath();for(let i=0;i<3;i++){const a=i*TAU/6;c.moveTo(x-Math.cos(a)*.07,y+.04-Math.sin(a)*.07);c.lineTo(x+Math.cos(a)*.07,y+.04+Math.sin(a)*.07);}c.stroke();x+=.16;}
  if(e.poisonUntil>time){c.fillStyle='#b8ea5c';c.beginPath();c.moveTo(x,y-.05);c.quadraticCurveTo(x+.09,y+.08,x,y+.11);c.quadraticCurveTo(x-.09,y+.08,x,y-.05);c.fill();}
}
const LIFE={bolt:.16,cannon:.3,frost:.2,arc:.2,lance:.26,venom:.28,stun:.5};
export function createScene({onShot}={}){
  let ground=null,groundKey='',seen=new WeakSet(),fx=[],parts=[],known=new Map(),heads=new Map(),slow=0,lastLives=null,shake=0,lite=false;
  const spark=(x,y,n,color,speed=1.6,size=.05,life=.45)=>{if(lite)n=Math.ceil(n/3);for(let i=0;i<n&&parts.length<260;i++){const a=Math.random()*TAU,v=speed*(.4+Math.random()*.6);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.4,life,max:life,size:size*(.6+Math.random()*.8),color});}};
  function observe(s,calm){
    for(const p of s.shots)if(!seen.has(p)){seen.add(p);onShot?.(p);if(fx.length<160)fx.push({...p,age:0,life:calm?.12:LIFE[p.kind]||.2,wave:Math.random()});const h=[...s.towers].find((t)=>{const [x,y]=at(MAPS[s.map],t.cell);return x===p.from.x&&y===p.from.y;});if(h&&!p.side){heads.set(h.cell,{angle:Math.atan2(p.to.y-p.from.y,p.to.x-p.from.x),kick:1});}}
    const now=new Map();for(const e of s.enemies){const p=position(s,e),o=known.get(e.id);now.set(e.id,{x:p.x,y:p.y,hp:e.hp,kind:e.kind,angle:o&&(Math.abs(p.x-o.x)+Math.abs(p.y-o.y)>.002)?turn(o.angle,Math.atan2(p.y-o.y,p.x-o.x)):o?.angle??Math.PI*0,flash:o&&e.hp<o.hp-.5?1:Math.max(0,(o?.flash||0)-.12)});}
    if(!calm)for(const [id,o]of known)if(!now.has(id)){const E=ENEMIES[o.kind],home=MAPS[s.map].goals.some((g)=>{const [x,y]=at(MAPS[s.map],g);return Math.hypot(x-o.x,y-o.y)<1.2;});if(home&&lastLives!==null&&s.lives<lastLives){spark(o.x,o.y,16,'#ff6b5a',2.4,.07);shake=.25;}else{spark(o.x,o.y,E.boss?46:9,E.color,E.boss?3.4:1.8,E.boss?.12:.06,E.boss?.9:.45);if(E.boss)fx.push({kind:'boom',to:{x:o.x,y:o.y},from:{x:o.x,y:o.y},splash:2.2,age:0,life:.6});}}
    known=now;lastLives=s.lives;
  }
  const turn=(from,to)=>{let d=(to-from)%TAU;if(d>Math.PI)d-=TAU;if(d<-Math.PI)d+=TAU;return from+d*.25;};
  function terrain(m,map,w,h){
    const key=`${map}:${w}x${h}`;if(groundKey===key)return ground;groundKey=key;ground=document.createElement('canvas');ground.width=w;ground.height=h;const c=ground.getContext('2d');c.setTransform(w/m.width,0,0,h/m.height,0,0);paintTerrain(c,map,m);return ground;
  }
  function effect(c,f){
    const p=Math.min(1,f.age/f.life),k=f.kind==='stun'?'#cfe4ff':f.kind==='boom'?'#ffd9a0':TOWERS[f.kind]?.color,{from:a,to:b}=f,x=a.x+(b.x-a.x)*p,y=a.y+(b.y-a.y)*p,ang=Math.atan2(b.y-a.y,b.x-a.x);
    c.globalAlpha=1;
    if(f.kind==='bolt'){c.strokeStyle='#fff3cf';c.lineWidth=.055;c.beginPath();c.moveTo(x-Math.cos(ang)*.32,y-Math.sin(ang)*.32);c.lineTo(x,y);c.stroke();}
    else if(f.kind==='cannon'){const q=Math.min(1,p/.5);if(q<1){const h=Math.sin(q*Math.PI)*.5;dot(c,a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q-h,.1,'#2c2529');dot(c,a.x+(b.x-a.x)*q,a.y+(b.y-a.y)*q-h,.05,k);}else if(!f.side){const r=(p-.5)*2;c.globalAlpha=1-r;dot(c,b.x,b.y,(f.splash||1.2)*r*.8,'#ffb56b55');c.strokeStyle='#ffe2b0';c.lineWidth=.08*(1-r)+.02;c.beginPath();c.arc(b.x,b.y,(f.splash||1.2)*r,0,TAU);c.stroke();}}
    else if(f.kind==='frost'){dot(c,x,y,.06,'#eaffff');if(p>.6){c.globalAlpha=(1-p)*2.5;c.strokeStyle='#d5fbff';c.lineWidth=.035;c.beginPath();for(let i=0;i<6;i++){const t=i*TAU/6;c.moveTo(b.x,b.y);c.lineTo(b.x+Math.cos(t)*.28,b.y+Math.sin(t)*.28);}c.stroke();}}
    else if(f.kind==='arc'){c.globalAlpha=1-p*.7;c.strokeStyle=k;c.lineWidth=.1;for(const w of [.1,.04]){c.lineWidth=w;c.strokeStyle=w>.05?k+'80':'#fff';c.beginPath();c.moveTo(a.x,a.y-.4);for(let i=1;i<6;i++){const t=i/6,o=Math.sin((f.wave*9+i)*7.3+Math.floor(f.age*40))*.16;c.lineTo(a.x+(b.x-a.x)*t-Math.sin(ang)*o,a.y-.4*(1-t)+(b.y-a.y)*t+Math.cos(ang)*o);}c.lineTo(b.x,b.y);c.stroke();}}
    else if(f.kind==='lance'){c.globalAlpha=1-p;for(const [w,col]of [[.2,k+'50'],[.07,'#fffef0']]){c.strokeStyle=col;c.lineWidth=w*(1-p*.6);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}dot(c,b.x,b.y,.2*(1-p)+.05,'#fff7c0');}
    else if(f.kind==='venom'){dot(c,x,y-Math.sin(p*Math.PI)*.25,.075,'#a8d957');if(p>.7){c.globalAlpha=(1-p)*3;for(let i=0;i<4;i++)dot(c,b.x+Math.cos(i*1.7)*.2,b.y+Math.sin(i*1.7)*.14,.05,'#c8f07a');}}
    else if(f.kind==='stun'){c.globalAlpha=1-p;c.strokeStyle=k;c.lineWidth=.07;c.beginPath();c.moveTo(a.x,a.y);c.lineTo((a.x+b.x)/2+.15,(a.y+b.y)/2-.1);c.lineTo((a.x+b.x)/2-.1,(a.y+b.y)/2+.08);c.lineTo(b.x,b.y);c.stroke();}
    else if(f.kind==='boom'){c.globalAlpha=1-p;c.strokeStyle='#fff0c8';c.lineWidth=.16*(1-p)+.02;c.beginPath();c.arc(b.x,b.y,f.splash*p,0,TAU);c.stroke();}
    c.globalAlpha=1;
  }
  return {
    // Läuft noch etwas nach, zeichnet die Oberfläche auch ohne laufende Welle weiter
    get busy(){return fx.length>0||parts.length>0||shake>0;},
    get lite(){return lite;},
    clear(){fx=[];parts=[];known=new Map();lastLives=null;shake=0;},
    draw(canvas,s,{calm=false,dt=0,preview=null}={}){
      const m=MAPS[s.map],rect=canvas.getBoundingClientRect(),dpr=lite?Math.min(1,900/(rect.width||1)):Math.min(2,devicePixelRatio||1),w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);if(!w||!h)return;
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      // Dauerhaft langsame Bilder: weniger Funken und eine kleinere Zeichenfläche
      if(dt>0){slow=slow*.95+(dt>.03?1:0)*.05;if(slow>.6)lite=true;}
      observe(s,calm);
      const c=canvas.getContext('2d'),time=s.time;c.setTransform(1,0,0,1,0,0);c.drawImage(terrain(m,s.map,w,h),0,0);
      c.setTransform(w/m.width,0,0,h/m.height,0,0);if(shake>0&&!calm){c.translate((Math.random()-.5)*.12*shake*4,(Math.random()-.5)*.12*shake*4);}shake=Math.max(0,shake-dt);
      if(!calm&&m.terrain.includes('~')){c.strokeStyle=m.theme==='volcano'?'#ffe08a66':'#ffffff55';c.lineWidth=.04;c.beginPath();for(let i=0;i<m.terrain.length;i++)if(m.terrain[i]==='~'){const [x,y]=at(m,i),o=Math.sin(time*1.2+i*1.7)*.18;c.moveTo(x+o-.14,y+.18);c.quadraticCurveTo(x+o,y+.1,x+o+.14,y+.18);}c.stroke();}
      // Laufwege: am Boden als gestrichelte Linie, Flugrouten dünner und in anderer Farbe
      c.lineWidth=.075;c.setLineDash([.16,.2]);c.lineDashOffset=calm?0:-time*.6;c.strokeStyle=['winter','desert'].includes(m.theme)?'#5a4a3a70':'#fff4d060';c.lineCap='round';
      for(const st of m.starts){c.beginPath();route(s,st).forEach((i,n)=>{const [x,y]=at(m,i);n?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();}
      if(preview?.air){c.lineWidth=.045;c.setLineDash([.06,.2]);c.strokeStyle='#4aa8ff';for(const [i,cell]of m.starts.entries()){const {a,b}=flight(m,{cell,id:i+1});c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();}}
      c.setLineDash([]);c.lineCap='butt';
      const ring=(x,y,r,bad)=>{c.fillStyle=bad?'#ff6b5a1c':'#fff7cf1f';c.strokeStyle=bad?'#ff8a78':'#fff3b8';c.lineWidth=.045;c.setLineDash(bad?[.18,.12]:[]);c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.stroke();c.setLineDash([]);};
      const chosen=s.towers.find((t)=>t.cell===s.selected);
      if(chosen){const [x,y]=at(m,chosen.cell);ring(x,y,statsOf(s,chosen).range);}
      else if(s.selected>=0&&preview?.kind&&'.+^'.includes(m.terrain[s.selected])){const [x,y]=at(m,s.selected),t={kind:preview.kind,cell:s.selected,level:1},error=placement(s,s.selected,preview.kind),bad=!!error&&error!=='inactive';ring(x,y,towerStats(t,s).range,bad);c.save();c.translate(x,y);c.globalAlpha=bad?.35:.7;drawTower(c,t,{time});c.restore();if(bad){c.strokeStyle='#ff6b5a';c.lineWidth=.08;c.beginPath();c.moveTo(x-.2,y-.2);c.lineTo(x+.2,y+.2);c.moveTo(x+.2,y-.2);c.lineTo(x-.2,y+.2);c.stroke();}}
      if(s.selected>=0){const x=s.selected%m.width,y=Math.floor(s.selected/m.width);for(const [col,wd]of [['#1c2026',.11],['#fff1c2',.06]]){c.strokeStyle=col;c.lineWidth=wd;c.beginPath();c.roundRect(x+.05,y+.05,.9,.9,.12);c.stroke();}}
      // Von oben nach unten zeichnen: Was weiter vorn steht, verdeckt
      const items=[...s.towers.map((t)=>({y:Math.floor(t.cell/m.width)+.5,t})),...s.enemies.filter((e)=>!ENEMIES[e.kind].fly).map((e)=>({y:known.get(e.id).y,e}))].sort((a,b)=>a.y-b.y);
      const foe=(e)=>{const o=known.get(e.id);c.save();c.translate(o.x,o.y);drawEnemy(c,e.kind,{angle:o.angle,phase:calm?0:time*9*ENEMIES[e.kind].speed+e.id,flash:calm?0:o.flash*.5});health(c,e,time);c.restore();};
      for(const {t,e}of items){
        if(e){foe(e);continue;}
        const [x,y]=at(m,t.cell),head=heads.get(t.cell)||{angle:-Math.PI/2,kick:0};head.kick=Math.max(0,head.kick-dt*7);
        if(t.kind==='beacon'&&!calm){c.strokeStyle=TOWERS.beacon.color+'55';c.lineWidth=.03;c.beginPath();c.arc(x,y,statsOf(s,t).range*((time*.4+t.cell*.13)%1),0,TAU);c.stroke();}
        c.save();c.translate(x,y);drawTower(c,t,{angle:head.angle,time:calm?0:time,kick:calm?0:head.kick,stunned:t.stunUntil>s.time});c.restore();
      }
      for(const e of s.enemies)if(ENEMIES[e.kind].fly)foe(e);
      for(const f of fx){effect(c,f);f.age+=dt;if(!calm&&!f.hit&&f.age>=f.life*.5&&['cannon','lance'].includes(f.kind)&&!f.side){f.hit=true;spark(f.to.x,f.to.y,f.kind==='cannon'?10:5,f.kind==='cannon'?'#ffb56b':'#fff2a8',2.2);}}
      fx=fx.filter((f)=>f.age<f.life);
      for(const p of parts){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=3*dt;p.life-=dt;c.globalAlpha=Math.max(0,p.life/p.max);dot(c,p.x,p.y,p.size,p.color);}c.globalAlpha=1;parts=parts.filter((p)=>p.life>0);
    },
  };
}
// Kleine Bilder für Missionen, Bauleiste und Gegnerliste
function fit(canvas,w,h,paint){const dpr=Math.min(2,devicePixelRatio||1),r=canvas.getBoundingClientRect(),k=Math.min(r.width/w,r.height/h)*dpr;canvas.width=Math.round(r.width*dpr);canvas.height=Math.round(r.height*dpr);if(!canvas.width)return;const c=canvas.getContext('2d');c.setTransform(k,0,0,k,(canvas.width-w*k)/2,(canvas.height-h*k)/2);paint(c);}
export function paintThumb(canvas){
  const {thumb,turret,foe,step='1'}=canvas.dataset;
  if(thumb)fit(canvas,MAPS[thumb].width,MAPS[thumb].height,(c)=>paintTerrain(c,thumb,MAPS[thumb]));
  else if(turret)fit(canvas,1.3,1.35,(c)=>{c.translate(.62,.82);drawTower(c,{kind:turret,level:+step,branch:canvas.dataset.fork},{angle:-Math.PI/2});});
  else if(foe){const n=ENEMIES[foe].boss?1.9:.95;fit(canvas,n,n,(c)=>{c.translate(n/2,n/2);drawEnemy(c,foe,{phase:1});});}
}
export const worldColor=(map)=>WORLDS[MAPS[map].theme].ground[0];
