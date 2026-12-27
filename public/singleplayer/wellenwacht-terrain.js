// Gelände der zehn Welten. Eigene Zeichnungen, einmal je Karte und Größe auf eine Hintergrundfläche gemalt.
import {rng} from './random.js';
import {seedOf} from './progress.js';
export const WORLDS={
  meadow:{ground:['#6f9a55','#587f47'],spot:'#87b066',road:['#cfae78','#a98755'],fluid:['#4f9fb8','#d9cfa0'],rock:'boulder',stone:['#a8aa9c','#6d7168'],decor:['tuft','flower','tuft'],slab:['#c3b592','#8a7c5c'],high:['#88ad62','#5e6f45']},
  delta:{ground:['#5f9a72','#467a5c'],spot:'#7bb488',road:['#d0b684','#a08857'],fluid:['#3f8fb5','#e0d3a2'],rock:'boulder',stone:['#a7b0ae','#66716f'],decor:['reed','tuft','flower'],slab:['#c3b592','#84795d'],high:['#78a66f','#546a49']},
  forest:{ground:['#3f6a45','#2f5437'],spot:'#4f7f52',road:['#b4936a','#80643f'],fluid:['#3b7f8f','#8a8a5c'],rock:'tree',stone:['#5c9a58','#2f5f3a'],decor:['tuft','mushroom','tuft'],slab:['#b3a27a','#75674a'],high:['#6e9358','#4a5b39']},
  swamp:{ground:['#5d6d4a','#46543b'],spot:'#73835a',road:['#8f7d57','#665839'],fluid:['#3d6b62','#6f7a4c'],rock:'stump',stone:['#8a7a5a','#54482f'],decor:['reed','reed','mushroom'],slab:['#a89a72','#6b6045'],high:['#7f8c5b','#525a3c'],mud:['#5a4a34','#43361f']},
  mountain:{ground:['#8a8f86','#6f756f'],spot:'#a0a599',road:['#c8b594','#93836a'],fluid:['#5f9cba','#c7cfcb'],rock:'peak',stone:['#b9bdb8','#6b716f'],decor:['pebble','tuft','pebble'],slab:['#c9c1ae','#857d6b'],high:['#b4b7a6','#6c6c5f']},
  desert:{ground:['#dcb878','#c49a5b'],spot:'#ebcb90',road:['#f0d9a6','#b98d52'],fluid:['#38a3a5','#f0dfb0'],rock:'mesa',stone:['#c97f4c','#8a4f30'],decor:['cactus','bone','pebble'],slab:['#e8d5ab','#a48450'],high:['#e0a868','#9c6236'],mud:['#c79f63','#b08a50']},
  winter:{ground:['#dfeaf2','#bdd0df'],spot:'#f2f8fc',road:['#a9b7c4','#7b8b9b'],fluid:['#7fb7d6','#ffffff'],rock:'pine',stone:['#f1f7fb','#43705f'],decor:['snow','pebble','snow'],slab:['#93a3b3','#5f7081'],high:['#f5fafd','#8ba0b5']},
  ruins:{ground:['#7d7a6a','#625f52'],spot:'#918d7a',road:['#b9ad90','#877c62'],fluid:['#4b7d82','#a59f86'],rock:'wall',stone:['#c4bba2','#756d59'],decor:['tuft','slabs','pebble'],slab:['#b8ad92','#6f6652'],high:['#a7a289','#5f5a49']},
  volcano:{ground:['#4c3d3f','#372b2e'],spot:'#5d4a4a',road:['#8a7068','#5a4642'],fluid:['#ff7a2e','#ffd166'],rock:'basalt',stone:['#5b4c50','#251c20'],decor:['ember','pebble','ember'],slab:['#8d7b74','#4b3f3d'],high:['#7b5f57','#3b2c2b']},
  arena:{ground:['#585a86','#43456b'],spot:'#6b6da0',road:['#a5a3cf','#6d6b9b'],fluid:['#5ec5d6','#c3bfe8'],rock:'pillar',stone:['#cfcbe8','#6f6b99'],decor:['slabs','rune','slabs'],slab:['#b9b5de','#6a6796'],high:['#9a97cc','#55527f']},
};
const TAU=Math.PI*2;
const round=(c,x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,r);};
function poly(c,points,fill,stroke,width=.03){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
const dot=(c,x,y,rx,ry,fill)=>{c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();};
// Zusammenhängende Flächen (Wege, Wasser, Morast): gleiche Nachbarn verschmelzen, der Rand bleibt rund
function area(c,m,chars,grow,color,drop=0){
  const has=(x,y)=>x<0||y<0||x>=m.width||y>=m.height?chars.includes('S')&&false:chars.includes(m.terrain[y*m.width+x]);
  c.fillStyle=color;c.beginPath();
  for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)if(has(x,y)){
    const g=grow;c.roundRect(x+.1-g,y+.1-g+drop,.8+2*g,.8+2*g,.24);
    if(has(x+1,y))c.rect(x+.5,y+.1-g+drop,1,.8+2*g);if(has(x,y+1))c.rect(x+.1-g,y+.5+drop,.8+2*g,1);if(has(x+1,y)&&has(x,y+1)&&has(x+1,y+1))c.rect(x+.5,y+.5+drop,1,1);
  }
  c.fill();
}
const ROCK={
  boulder(c,x,y,r,[light,dark]){dot(c,x+.5,y+.78,.42,.16,'#0003');poly(c,[[x+.1,y+.75],[x+.08,y+.42],[x+.3,y+.12+r*.08],[x+.66,y+.1],[x+.92,y+.4],[x+.9,y+.76],[x+.5,y+.88]],dark);poly(c,[[x+.1,y+.5],[x+.3,y+.12+r*.08],[x+.66,y+.1],[x+.78,y+.36],[x+.44,y+.5]],light);poly(c,[[x+.44,y+.5],[x+.78,y+.36],[x+.9,y+.7],[x+.55,y+.84]],'#ffffff18');},
  tree(c,x,y,r,[light,dark]){dot(c,x+.5,y+.86,.36,.12,'#0004');c.fillStyle='#5b432c';c.fillRect(x+.45,y+.6,.1,.28);const h=y+.06+r*.12;dot(c,x+.5,h+.42,.42,.36,dark);dot(c,x+.36,h+.34,.24,.22,light);dot(c,x+.62,h+.26,.24,.2,light);dot(c,x+.46,h+.16,.18,.14,'#ffffff1f');},
  pine(c,x,y,r,[light,dark]){dot(c,x+.5,y+.88,.32,.1,'#24425a33');c.fillStyle='#5a4a3c';c.fillRect(x+.46,y+.7,.08,.2);const w=.34+r*.06;for(let i=0;i<3;i++){const b=y+.8-i*.22,k=w-i*.08;poly(c,[[x+.5-k,b],[x+.5+k,b],[x+.5,b-.42]],dark);poly(c,[[x+.5-k*.72,b-.12],[x+.5+k*.3,b-.12],[x+.5,b-.42]],light);}},
  stump(c,x,y,r,[light,dark]){dot(c,x+.5,y+.8,.36,.13,'#0003');c.fillStyle=dark;c.fillRect(x+.26,y+.4,.48,.38);dot(c,x+.5,y+.78,.24,.1,dark);dot(c,x+.5,y+.4,.24,.12,light);dot(c,x+.5,y+.4,.13,.06,dark);dot(c,x+.5,y+.4,.05,.025,light);},
  peak(c,x,y,r,[light,dark]){const t=y-.12+r*.16;poly(c,[[x-.12,y+.95],[x+.44,t],[x+1.12,y+.95]],dark);poly(c,[[x-.12,y+.95],[x+.44,t],[x+.5,y+.55],[x+.38,y+.95]],light);poly(c,[[x+.26,t+.32],[x+.44,t],[x+.7,t+.36],[x+.56,t+.27],[x+.45,t+.4],[x+.36,t+.28]],'#fff');},
  mesa(c,x,y,r,[light,dark]){dot(c,x+.5,y+.84,.46,.12,'#5a351c33');poly(c,[[x+.04,y+.84],[x+.16,y+.24],[x+.84,y+.24],[x+.96,y+.84]],dark);poly(c,[[x+.16,y+.24],[x+.3,y+.1],[x+.74,y+.1],[x+.84,y+.24]],light);c.strokeStyle='#ffffff2e';c.lineWidth=.04;for(const k of [.4,.56,.7]){c.beginPath();c.moveTo(x+.14-(k-.4)*.2,y+k);c.lineTo(x+.86+(k-.4)*.2,y+k);c.stroke();}},
  wall(c,x,y,r,[light,dark],below){if(below){c.fillStyle=light;c.fillRect(x+.02,y,.96,1.02);c.strokeStyle='#0000001f';c.lineWidth=.03;c.strokeRect(x+.16,y+.1+r*.1,.66,.36);c.fillStyle='#ffffff1c';c.fillRect(x+.02,y,.1,1.02);if(r>.7)dot(c,x+.6,y+.7,.2,.12,'#6f8a4f90');return;}c.fillStyle='#0003';c.fillRect(x,y+.86,1,.12);c.fillStyle=dark;c.fillRect(x+.02,y+.2,.96,.74);c.fillStyle=light;c.fillRect(x+.02,y+.02+r*.1,.96,.3);c.strokeStyle='#0000002e';c.lineWidth=.03;c.beginPath();for(const k of [.5,.72]){c.moveTo(x+.02,y+k);c.lineTo(x+.98,y+k);}c.moveTo(x+.35,y+.32);c.lineTo(x+.35,y+.5);c.moveTo(x+.7,y+.5);c.lineTo(x+.7,y+.72);c.moveTo(x+.3,y+.72);c.lineTo(x+.3,y+.94);c.stroke();if(r>.6)dot(c,x+.2,y+.3,.16,.07,'#6f8a4f');},
  basalt(c,x,y,r,[light,dark]){for(const [i,[a,h]]of [[.06,.34],[.36,.08],[.66,.26]].entries()){const t=y+h+(i===1?r*.14:0);c.fillStyle=dark;c.fillRect(x+a,t+.1,.3,y+.92-t-.1);poly(c,[[x+a,t+.1],[x+a+.08,t],[x+a+.24,t],[x+a+.3,t+.1],[x+a+.22,t+.2],[x+a+.08,t+.2]],light);}if(r>.55){c.strokeStyle='#ff7a2e';c.lineWidth=.035;c.beginPath();c.moveTo(x+.36,y+.9);c.lineTo(x+.42,y+.7);c.lineTo(x+.36,y+.55);c.stroke();}},
  pillar(c,x,y,r,[light,dark]){dot(c,x+.5,y+.86,.4,.14,'#0004');c.fillStyle=dark;c.fillRect(x+.24,y+.12,.52,.7);c.fillStyle=light;c.fillRect(x+.24,y+.12,.2,.7);c.fillRect(x+.16,y+.02,.68,.14);c.fillStyle=dark;c.fillRect(x+.16,y+.76,.68,.12);c.fillStyle='#7fe3ef';c.fillRect(x+.46,y+.3,.08,.3);},
};
const DECOR={
  tuft(c,x,y){c.strokeStyle='#ffffff30';c.lineWidth=.035;c.beginPath();for(const d of [-.08,0,.08]){c.moveTo(x+d*.4,y);c.lineTo(x+d,y-.16+Math.abs(d));}c.stroke();},
  flower(c,x,y,r){c.fillStyle=['#ffe08a','#ffb3c7','#e9f0ff'][Math.floor(r*3)];for(const [a,b]of [[0,0],[.12,.07],[-.1,.09]]){c.beginPath();c.arc(x+a,y+b,.035,0,TAU);c.fill();}},
  reed(c,x,y){c.strokeStyle='#2f4a2c90';c.lineWidth=.035;c.beginPath();for(const d of [-.09,0,.1]){c.moveTo(x+d,y);c.lineTo(x+d*1.3,y-.26+Math.abs(d));}c.stroke();dot(c,x,y-.26,.028,.07,'#6d4a2c');},
  mushroom(c,x,y){c.fillStyle='#efe2c6';c.fillRect(x-.02,y-.08,.045,.09);c.fillStyle='#c9563f';c.beginPath();c.arc(x,y-.08,.08,Math.PI,0);c.fill();},
  pebble(c,x,y,r){dot(c,x,y,.07+r*.03,.045,'#0000002e');dot(c,x-.01,y-.015,.06+r*.03,.035,'#ffffff40');},
  cactus(c,x,y){c.strokeStyle='#4f8152';c.lineWidth=.08;c.lineCap='round';c.beginPath();c.moveTo(x,y);c.lineTo(x,y-.26);c.moveTo(x,y-.1);c.lineTo(x+.11,y-.13);c.lineTo(x+.11,y-.2);c.stroke();c.lineCap='butt';},
  bone(c,x,y){c.strokeStyle='#fff6df';c.lineWidth=.04;c.beginPath();c.moveTo(x-.1,y);c.lineTo(x+.1,y-.05);c.stroke();dot(c,x-.1,y,.035,.035,'#fff6df');dot(c,x+.1,y-.05,.035,.035,'#fff6df');},
  snow(c,x,y,r){dot(c,x,y,.18+r*.1,.07,'#ffffff90');dot(c,x+.05,y+.04,.16,.04,'#9fb6c830');},
  slabs(c,x,y){c.strokeStyle='#00000022';c.lineWidth=.03;c.strokeRect(x-.14,y-.1,.24,.18);c.fillStyle='#ffffff12';c.fillRect(x-.14,y-.1,.24,.18);},
  rune(c,x,y){c.strokeStyle='#7fe3ef66';c.lineWidth=.03;c.beginPath();c.arc(x,y,.13,0,TAU);c.moveTo(x-.13,y);c.lineTo(x+.13,y);c.stroke();},
  ember(c,x,y,r){dot(c,x,y,.03+r*.02,.03,'#ff9b4a');dot(c,x+.12,y+.06,.02,.02,'#ffd166');},
};
function base(c,x,y,world){
  dot(c,x+.5,y+.86,.5,.16,'#0004');c.fillStyle='#6b5a44';c.fillRect(x+.12,y+.3,.76,.56);c.fillStyle='#e9d9b0';c.fillRect(x+.12,y+.24,.76,.5);
  c.fillStyle='#cdb988';for(const a of [.12,.39,.66])c.fillRect(x+a,y+.12,.22,.16);c.fillStyle='#4d3b2a';c.beginPath();c.roundRect(x+.39,y+.46,.22,.32,[.1,.1,0,0]);c.fill();
  c.strokeStyle='#5c4631';c.lineWidth=.04;c.beginPath();c.moveTo(x+.5,y+.14);c.lineTo(x+.5,y-.3);c.stroke();poly(c,[[x+.5,y-.3],[x+.84,y-.2],[x+.5,y-.08]],world==='volcano'?'#ffd166':'#d8483f');
}
function gate(c,x,y){
  dot(c,x+.5,y+.6,.46,.36,'#1d132bcc');dot(c,x+.5,y+.6,.34,.26,'#5b2f7d');dot(c,x+.5,y+.6,.2,.15,'#b06be0');
  c.strokeStyle='#e4c6ff';c.lineWidth=.035;c.beginPath();c.ellipse(x+.5,y+.6,.42,.32,0,.4,4.2);c.stroke();
}
export function paintTerrain(c,map,m){
  const W=WORLDS[m.theme],random=rng(seedOf('ww:'+map)),w=m.width,h=m.height,open=[],solid=[];
  const g=c.createLinearGradient(0,0,w*.4,h);g.addColorStop(0,W.ground[0]);g.addColorStop(1,W.ground[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<w*h*.5;i++)dot(c,random()*w,random()*h,.3+random()*.9,.2+random()*.5,W.spot+(random()<.5?'26':'14'));
  if(m.theme==='desert'){c.strokeStyle='#fff3d22e';c.lineWidth=.05;for(let y=.4;y<h;y+=.8){c.beginPath();for(let x=0;x<=w;x+=.5)c.lineTo(x,y+Math.sin(x*1.3+y*2)*.14);c.stroke();}}
  // Bebaubare freie Felder: sehr zartes Raster
  for(let i=0;i<w*h;i++){const x=i%w,y=Math.floor(i/w),t=m.terrain[i];if(t==='.'){open.push([x,y]);c.fillStyle=(x+y)%2?'#00000009':'#ffffff0b';c.fillRect(x+.02,y+.02,.96,.96);}if(t==='#')solid.push([x,y]);}
  if(m.terrain.includes('~')){area(c,m,'~',.14,W.fluid[1]+'b0');area(c,m,'~',.06,'#00000033');area(c,m,'~',.03,W.fluid[0]);
    c.strokeStyle='#ffffff50';c.lineWidth=.035;for(let i=0;i<w*h;i++)if(m.terrain[i]==='~'){const x=i%w+.2+random()*.3,y=Math.floor(i/w)+.25+random()*.5;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+.12,y-.07,x+.24,y);c.quadraticCurveTo(x+.32,y+.05,x+.4,y);c.stroke();}}
  if(m.terrain.includes(',')){const mud=W.mud||W.road;area(c,m,',',.08,mud[1]);area(c,m,',',0,mud[0]);for(let i=0;i<w*h;i++)if(m.terrain[i]===',')for(let k=0;k<3;k++)dot(c,i%w+.2+random()*.6,Math.floor(i/w)+.2+random()*.6,.1+random()*.08,.05,k%2?'#ffffff1c':'#0000002b');}
  if(m.terrain.includes('=')){area(c,m,'=SG',.09,W.road[1],.05);area(c,m,'=SG',.02,W.road[0]);for(let i=0;i<w*h;i++)if(m.terrain[i]==='=')for(let k=0;k<3;k++)dot(c,i%w+.15+random()*.7,Math.floor(i/w)+.15+random()*.7,.035,.025,W.road[1]+'80');}
  for(let i=0;i<w*h;i++){const x=i%w,y=Math.floor(i/w),t=m.terrain[i];
    if(t==='+'){c.fillStyle='#00000030';round(c,x+.07,y+.12,.86,.86,.14);c.fill();c.fillStyle=W.slab[1];round(c,x+.07,y+.08,.86,.86,.14);c.fill();c.fillStyle=W.slab[0];round(c,x+.07,y+.04,.86,.8,.14);c.fill();c.strokeStyle='#0000001f';c.lineWidth=.03;round(c,x+.18,y+.14,.64,.58,.08);c.stroke();}
    if(t==='^'){c.fillStyle='#00000040';round(c,x+.02,y+.18,.96,.86,.16);c.fill();c.fillStyle=W.high[1];round(c,x+.02,y-.02,.96,1,.16);c.fill();c.fillStyle=W.high[0];round(c,x+.02,y-.14,.96,.86,.16);c.fill();c.strokeStyle='#ffffff70';c.lineWidth=.045;c.beginPath();c.moveTo(x+.34,y+.36);c.lineTo(x+.5,y+.2);c.lineTo(x+.66,y+.36);c.moveTo(x+.34,y+.5);c.lineTo(x+.5,y+.34);c.lineTo(x+.66,y+.5);c.stroke();}}
  for(const [x,y]of open)if(random()<.34)DECOR[W.decor[Math.floor(random()*W.decor.length)]](c,x+.2+random()*.6,y+.35+random()*.45,random());
  // Leicht versetzt und verschieden groß, damit Wald und Gebirge nicht wie ein Raster wirken
  const loose=['tree','pine','peak','boulder','stump'].includes(W.rock);
  for(const [x,y]of solid){const r=random(),k=loose?.9+random()*.42:1,below=m.terrain[(y+1)*w+x]==='#';c.save();c.translate(x+.5+(loose?(random()-.5)*.3:0),y+.9+(loose?(random()-.5)*.24:0));c.scale(loose&&random()<.5?-k:k,k);c.translate(-.5,-.9);ROCK[loose&&W.rock==='tree'&&r>.9?'boulder':W.rock](c,0,0,r,r>.9&&W.rock==='tree'?['#8d9484','#565e50']:W.stone,below);c.restore();}
  for(const i of m.starts)gate(c,i%w,Math.floor(i/w));for(const i of m.goals)base(c,i%w,Math.floor(i/w),m.theme);
  const v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.45,w/2,h/2,Math.max(w,h)*.7);v.addColorStop(0,'#0000');v.addColorStop(1,'#00000052');c.fillStyle=v;c.fillRect(0,0,w,h);
}
