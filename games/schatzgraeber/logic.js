// Schatzgräber: Regeln ohne Netzwerk. Das Feld (Schätze/Bomben) bleibt serverseitig und wird nur durch Graben aufgedeckt.
import {clamp,inArena} from '../grid.js';import {shuffle} from '../../server/random.js';
export const COLS=12,ROWS=8,TILE=75,DIG_MS=700,STUN_MS=1500,BOUNCE=95,SPEED=190;
export const tileAt=p=>clamp(Math.floor(p.y/TILE),0,ROWS-1)*COLS+clamp(Math.floor(p.x/TILE),0,COLS-1);
export const center=i=>({x:(i%COLS+.5)*TILE,y:(Math.floor(i/COLS)+.5)*TILE});
export const near=i=>{const x=i%COLS,y=Math.floor(i/COLS),out=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx>=0&&nx<COLS&&ny>=0&&ny<ROWS)out.push(ny*COLS+nx);}return out;};
export function layout(players,rng=Math.random){
 const all=shuffle(Array.from({length:COLS*ROWS},(_,i)=>i),n=>Math.floor(rng()*n));
 const t=Math.min(36,8+players*3),b=Math.min(14,6+players);
 return {treasure:new Set(all.slice(0,t)),bomb:new Set(all.slice(t,t+b))};
}
export const kindOf=(field,i)=>field.treasure.has(i)?'treasure':field.bomb.has(i)?'bomb':'empty';
export function reveal(field,i){const k=kindOf(field,i),around=near(i);return {i,k,t:around.filter(n=>field.treasure.has(n)).length,b:around.filter(n=>field.bomb.has(n)).length};}
export function move(bodies,input,now){for(const p of bodies){if(now<p.digUntil||now<p.stunUntil)continue;const v=input(p),norm=Math.hypot(v?.x||0,v?.y||0)||1;if(!v||(!v.x&&!v.y))continue;p.facing={x:v.x/norm,y:v.y/norm};Object.assign(p,inArena(p.x+v.x/norm*SPEED*.05,p.y+v.y/norm*SPEED*.05));}}
export function bounce(p){Object.assign(p,inArena(p.x-p.facing.x*BOUNCE,p.y-p.facing.y*BOUNCE));}
