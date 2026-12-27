// Fortschritt der Kampagnen und Tagesrätsel, getrennt vom laufenden Spiel. Nur in diesem Browser.
// Level-IDs werden nie neu vergeben: Ein inhaltlich geändertes Level bekommt eine neue ID.
import {key} from './storage.js';
export const VERSION=1;
const MAX_BYTES=120000,MAX_LEVELS=1000,MAX_DAYS=120;
const ID=/^[a-z0-9][a-z0-9-]{0,39}$/,DAY=/^(d\d{4}-\d\d-\d\d|w\d{4}-\d\d)$/;
const isObject=(x)=>!!x&&typeof x==='object'&&!Array.isArray(x);
const count=(v,max=1e12)=>Number.isInteger(v)&&v>=0&&v<=max;
const at=(id)=>key(id)+':progress';
// medal 0–3, runs: gelöste Versuche, on: Tag der letzten Lösung als JJJJMMTT, dazu die jeweils besten Werte
function entry(x){
  if(!isObject(x)||!count(x.medal,3)||!count(x.runs,1e6)||!x.runs)return null;
  const e={medal:x.medal,runs:x.runs};if(count(x.on,99991231)&&x.on>19700101)e.on=x.on;if(isObject(x.best))for(const [k,v]of Object.entries(x.best).slice(0,4))if(/^[a-zA-Z]{1,12}$/.test(k)&&count(v))(e.best||={})[k]=v;
  return e;
}
const entries=(x,test,max)=>Object.fromEntries(Object.entries(isObject(x)?x:{}).filter(([k])=>test.test(k)).map(([k,v])=>[k,entry(v)]).filter(([,v])=>v).slice(-max));
const fresh=()=>({levels:{},days:{}});
export function readProgress(storage,id,legacy){
  let raw;try{raw=storage.getItem(at(id));}catch{return {...fresh(),status:'unavailable'};}
  if(raw===null)return {...fresh(),levels:legacy?entries(legacy(),ID,MAX_LEVELS):{},status:'ok'};
  try{
    if(raw.length>MAX_BYTES)throw Error();
    const x=JSON.parse(raw);if(!isObject(x))throw Error();
    if(x.version!==VERSION)return {...fresh(),status:'version'};
    return {levels:entries(x.levels,ID,MAX_LEVELS),days:entries(x.days,DAY,MAX_DAYS),status:'ok'};
  }catch{return {...fresh(),status:'corrupt'};}
}
// Bei diesen Werten zählt der größte, bei allen anderen der kleinste
const HIGHER=new Set(['wave','score']);
// Liest frisch, damit ein zweiter Tab nichts verliert. Ein Stand aus einer neueren Version wird nie überschrieben.
export function recordResult(storage,id,name,result,legacy,now=new Date()){
  const p=readProgress(storage,id,legacy);if(p.status==='version'||p.status==='unavailable')return p;
  const kind=DAY.test(name)?'days':ID.test(name)?'levels':null;if(!kind)return p;
  const old=p[kind][name],best={...old?.best};
  for(const [k,v]of Object.entries(result.best||{}))if(count(Math.round(v)))best[k]=HIGHER.has(k)?Math.max(best[k]??0,Math.round(v)):Math.min(best[k]??Infinity,Math.round(v));
  const next=entry({medal:Math.max(old?.medal||0,result.medal),runs:(old?.runs||0)+1,on:Number(dayKey(now).replace(/\D/g,'')),best});if(!next)return p;
  delete p[kind][name];p[kind][name]=next;p.days=entries(p.days,DAY,MAX_DAYS);
  try{
    // Ein unlesbarer Stand bleibt einmalig als Kopie liegen
    if(p.status==='corrupt'){const raw=storage.getItem(at(id));if(raw.length<=MAX_BYTES)storage.setItem(at(id)+':corrupt',raw);}
    storage.setItem(at(id),JSON.stringify({version:VERSION,levels:p.levels,days:p.days}));p.status='ok';
  }catch{p.status='unavailable';}
  return p;
}
export const summary=(levels,done)=>({total:levels.length,solved:levels.filter((l)=>done[l.id]).length,gold:levels.filter((l)=>done[l.id]?.medal===3).length});
// Empfehlung: das erste offene Level. Gesperrt ist nichts.
export const nextOpen=(levels,done,after)=>{const start=levels.findIndex((l)=>l.id===after)+1;return [...levels.slice(start),...levels.slice(0,start)].find((l)=>!done[l.id]&&l.id!==after)||null;};

const two=(n)=>String(n).padStart(2,'0');
export const dayKey=(date)=>`d${date.getFullYear()}-${two(date.getMonth()+1)}-${two(date.getDate())}`;
// ISO-Woche: Der Donnerstag bestimmt das Jahr
export function weekKey(date){
  const d=new Date(Date.UTC(date.getFullYear(),date.getMonth(),date.getDate()));d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));
  return `w${d.getUTCFullYear()}-${two(Math.ceil(((d-Date.UTC(d.getUTCFullYear(),0,1))/864e5+1)/7))}`;
}
// Gleicher Schlüssel, gleiche Aufgabe für alle (FNV-1a)
export function seedOf(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;return Math.imul(h,2246822519)>>>0;}
