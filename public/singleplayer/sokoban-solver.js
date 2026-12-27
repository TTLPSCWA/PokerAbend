// Löser für Sokoban: findet eine Lösung mit den wenigsten Schüben (A*). Dient den Hinweisen und beweist im Test, dass jedes Level lösbar ist.
// Läuft in kurzen Stücken: Jedes next() untersucht eine Handvoll Stellungen, damit der Browser bedienbar bleibt.
const cache=new WeakMap();
export function compile(l){
  if(cache.has(l))return cache.get(l);
  const size=l.width*l.height,wall=new Uint8Array(size),goal=new Uint8Array(size),steps=[-1,-l.width,1,l.width];
  for(const i of l.walls)wall[i]=1;for(const i of l.goals)goal[i]=1;
  // Rückwärts vom Ziel gezogen: Wo eine Kiste nie ankommt, ist sie verloren
  const far=new Int16Array(size).fill(-1),queue=[...l.goals];for(const i of queue)far[i]=0;
  for(let head=0;head<queue.length;head++)for(const d of steps){const to=queue[head]+d;if(far[to]<0&&!wall[to]&&!wall[to+d]){far[to]=far[queue[head]]+1;queue.push(to);}}
  const map={size,wall,goal,steps,far};cache.set(l,map);return map;
}
// Felder, auf denen eine Kiste nie mehr ein Ziel erreicht
export const lost=(l,i)=>{const m=compile(l);return !m.wall[i]&&m.far[i]<0;};
// Eine Kiste steht fest, wenn sie weder waagrecht noch senkrecht beweglich ist. Festgefahren abseits der Ziele heißt: nicht mehr lösbar.
export function stuck(l,crates,at){
  const {wall,goal,steps,far}=compile(l),box=new Set(crates),seen=new Set();let bad=false;
  const fixed=(i)=>{
    if(seen.has(i))return true;seen.add(i);
    for(const d of [steps[0],steps[1]]){
      const a=i-d,b=i+d,held=wall[a]||wall[b]||far[a]<0&&far[b]<0||box.has(a)&&fixed(a)||box.has(b)&&fixed(b);
      if(!held){seen.delete(i);return false;}
    }
    if(!goal[i])bad=true;return true;
  };
  return fixed(at)&&bad;
}
export function* search(l,{player=l.player,crates=l.crates}={},budget=60000){
  const m=compile(l),{size,wall,goal,steps,far}=m,mark=new Int32Array(size);let stamp=0,visited=0;const stack=new Int16Array(size);
  const flood=(from,box)=>{stamp++;let n=0,min=from;stack[n++]=from;mark[from]=stamp;while(n){const at=stack[--n];if(at<min)min=at;for(const d of steps){const to=at+d;if(mark[to]!==stamp&&!wall[to]&&!box[to]){mark[to]=stamp;stack[n++]=to;}}}return min;};
  const guess=(list)=>{let sum=0;for(const i of list){if(far[i]<0)return -1;sum+=far[i];}return sum;};
  const start=[...crates].sort((a,b)=>a-b),h=guess(start);if(h<0)return {solution:null,visited:0};
  const buckets=[],seen=new Map(),add=(f,node)=>(buckets[f]||=[]).push(node),box=new Uint8Array(size);let low=h;
  add(h,{crates:start,player,g:0,from:null,at:-1,d:0});
  for(;;){
    while(low<buckets.length&&!buckets[low]?.length)low++;
    if(low>=buckets.length)return {solution:null,visited};
    const node=buckets[low].pop();
    for(const i of node.crates)box[i]=1;const home=flood(node.player,box),key=String.fromCharCode(home,...node.crates),known=seen.get(key);
    if(known===undefined||known>node.g){
      seen.set(key,node.g);
      if(node.crates.every((i)=>goal[i])){const out=[];for(let n=node;n.from;n=n.from)out.push({at:n.at,d:n.d});return {solution:out.reverse(),visited};}
      if(++visited>budget)return {solution:null,visited,exhausted:true};
      const here=stamp;
      for(const i of node.crates)for(const d of steps){
        const to=i+d;if(mark[i-d]!==here||wall[to]||box[to]||far[to]<0)continue;
        const next=node.crates.map((c)=>c===i?to:c).sort((a,b)=>a-b);if(!goal[to]&&stuck(l,next,to))continue;
        const f=node.g+1+guess(next);add(f,{crates:next,player:i,g:node.g+1,from:node,at:i,d});if(f<low)low=f;
      }
    }
    for(const i of node.crates)box[i]=0;
    if(visited%40===39)yield visited;
  }
}
export function solve(l,from,budget){const run=search(l,from,budget);let step;do step=run.next();while(!step.done);return step.value;}
// Weg der Figur zu einem Feld, ohne etwas zu verschieben. null, wenn es nicht geht.
export function walk(l,player,crates,target){
  const {wall,steps}=compile(l),box=new Set(crates);if(wall[target]||box.has(target))return null;
  const back=new Map([[player,null]]),queue=[player];
  for(let head=0;head<queue.length;head++){
    if(queue[head]===target){const path=[];for(let i=target;i!==player;i=back.get(i))path.push(i);return path.reverse();}
    for(const d of steps){const to=queue[head]+d;if(!back.has(to)&&!wall[to]&&!box.has(to)){back.set(to,queue[head]);queue.push(to);}}
  }
  return null;
}
