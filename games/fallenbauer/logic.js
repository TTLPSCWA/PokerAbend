import {neighbours,path} from '../grid.js';
export const COLS=11,ROWS=9,START=44,GOAL=54;
export const adjacent=i=>neighbours(i,COLS,ROWS);
/** Sicherer Weg zum Ziel ohne das Startfeld, null ohne Weg. */
export function route(from,traps){const blocked=new Set(traps),way=path(from,n=>n===GOAL,n=>adjacent(n).filter(next=>!blocked.has(next)));return way&&way.slice(1);}
export const legalSites=traps=>Array.from({length:COLS*ROWS},(_,i)=>i).filter(i=>i%COLS>0&&i%COLS<COLS-1&&!traps.includes(i)&&route(START,[...traps,i])!==null);
