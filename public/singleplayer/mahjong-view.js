// Mahjong-Ansicht: drei Tische, gestapelte Steine, Hinweistexte
import * as engine from './mahjong-logic.js';
import {MOTIFS,motifSvg,layoutPlan} from './mahjong-art.js';
const SCENE={wood:'kamin',stone:'stadtregen',lacquer:'salon'};

export function createView({tx}){
  const TABLE={wood:[tx('Holztisch','Wooden table'),tx('Niedrige Aufbauten mit wenigen Steinen.','Low layouts with few tiles.')],stone:[tx('Steingarten','Stone garden'),tx('Mehr Steine, mehr Fugen, mehr Reihenfolge.','More tiles, more joints, more order.')],lacquer:[tx('Lacktisch','Lacquer table'),tx('Hohe Aufbauten mit bis zu fünf Lagen.','Tall layouts with up to five layers.')]};
  const chapters=Object.entries(TABLE).map(([id,[name,text]])=>({id,name,text,levels:engine.LEVELS.filter((l)=>l.table===id).map((l)=>({...l,title:tx(...l.name)}))}));
  const motif=(k)=>tx(...MOTIFS[k].name),look=(s)=>s.table||engine.level(s).table,pairsWord=(n)=>I18n.count(n,'Paare','pair|pairs');
  const size=(l)=>({w:Math.max(...l.tiles.map((t)=>t[1]))+2,h:Math.max(...l.tiles.map((t)=>t[2]))+2});
  const place=([z,x,y])=>`--x:${x};--y:${y};--z:${z}`;
  // Von hinten nach vorn und von unten nach oben, damit Kanten und Schatten richtig übereinander liegen
  const order=(l)=>l.tiles.map((_,i)=>i).sort((a,b)=>{const p=l.tiles[a],q=l.tiles[b];return p[0]-q[0]||p[2]-q[2]||p[1]-q[1];});
  function boardHTML(s,locked){
    const l=engine.level(s),free=new Set(engine.freeTiles(s)),t=s.tip,{w,h}=size(l),marked=t?.tech==='pair'?t.stage===2?[t.a,t.b]:[t.a]:[];
    const tiles=order(l).map((i)=>{const k=s.tiles[i];if(k===null)return '';const open=free.has(i),height=l.tiles[i][0]+1;return `<button type="button" class="mj-tile ${open?'free':'blocked'}${s.picked===i?' picked':''}${marked.includes(i)?' tip-cell':''}" style="${place(l.tiles[i])}" data-cell="${i}" tabindex="${i===s.selected&&open?0:-1}" aria-pressed="${s.picked===i}" ${open?'':'aria-disabled="true"'} aria-label="${motif(k)}, ${tx('Lage','layer')} ${height}${open?'':`, ${tx('blockiert','blocked')}`}">${motifSvg(k)}</button>`;}).join('');
    const note={stuck:tx('Kein freies Paar mehr. Mische die Steine oder nimm Paare zurück.','No free pair left. Shuffle the tiles or take pairs back.'),fixed:tx('Diese Restform lässt sich durch Mischen nicht mehr retten. Nimm Paare zurück.','Shuffling cannot save this shape any more. Take pairs back.'),mixed:tx('Neu gemischt. Es gibt wieder einen Weg bis zum letzten Stein.','Shuffled. There is a way to the last tile again.')}[s.notice]||'';
    return `<div class="mj-table" data-table="${look(s)}"><div class="mj-area" style="--w:${w};--h:${h};--top:${l.height-1}" role="group" aria-label="${tx(...l.name)}" ${locked&&s.status==='playing'?'inert':''}>${tiles}</div></div><p class="mj-note" role="status">${note}</p>`;
  }
  function tipText(s,t){
    if(t.tech==='back')return t.stage===1?tx('Von hier aus finde ich keinen Weg mehr bis zum letzten Stein.','From here I can no longer find a way to the last tile.'):`${tx('Weiter vorn gab es einen. Nimm zurück','There was one earlier. Take back')}: ${pairsWord(t.count)}. ${tx('Oder mische neu.','Or shuffle.')}`;
    if(t.stage===1)return tx('Der markierte Stein hat gerade einen freien Partner. Findest du ihn?','The marked tile has a free partner right now. Can you find it?');
    return `${motif(s.tiles[t.a])}: ${tx('Nimm die beiden markierten Steine. Von dort führt ein Weg bis zum Ende.','Take the two marked tiles. From there a path leads to the end.')} ${t.gain?`${tx('Neu frei werden','Newly free tiles')}: ${t.gain}.`:''}`;
  }
  const tone=(kind,freq,ms,vol,to=1)=>globalThis.Sound?.tone(`mj-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type:'triangle',releaseLevel:.0005,releaseMs:ms},{game:'mahjong-solitaire'});
  function step(s,dx,dy){
    const pos=engine.layout(s),[,x,y]=pos[s.selected];let best=s.selected,score=Infinity;
    for(const i of engine.freeTiles(s)){const ax=pos[i][1]-x,ay=(pos[i][2]-y)*1.25,along=ax*dx+ay*dy,side=Math.abs(ax*dy)+Math.abs(ay*dx);if(i===s.selected||along<=0)continue;const v=along+side*2.2;if(v<score){score=v;best=i;}}
    return best;
  }
  return {
    engine,chapters,tipText,boardHTML,step,title:tx('Mahjong-Solitär','Mahjong solitaire'),preview:layoutPlan,
    words:{reveal:tx('Zug ausführen','Do the move'),direct:(n)=>tx(`davon <b>${n}</b> zum Ausführen`,`<b>${n}</b> can do the move`),used:tx('ausgeführt','carried out'),none:tx('Ich finde gerade keinen Weg. Mische oder nimm Paare zurück.','I cannot find a way right now. Shuffle or take pairs back.')},
    rules:tx('Entferne Paare gleicher Steine, bis der Tisch leer ist. Ein Stein ist frei, wenn nichts auf ihm liegt und links oder rechts kein Stein anstößt. Freie Steine sind hell, blockierte dunkel und schraffiert. Jeder Aufbau ist am Anfang lösbar, aber nicht jede Reihenfolge führt zum Ziel. Geht nichts mehr, nimm Paare zurück oder mische. Mischen ist begrenzt und löscht den Verlauf. Bedienung: tippen, oder mit Pfeiltasten wählen und mit Eingabe nehmen. Z nimmt ein Paar zurück, M mischt, H fragt nach einem Denkanstoß.','Remove pairs of identical tiles until the table is empty. A tile is free when nothing lies on it and there is no tile touching its left or its right side. Free tiles are bright, blocked ones dark and hatched. Every layout can be solved at the start, but not every order leads there. When you are stuck, take pairs back or shuffle. Shuffles are limited and clear the history. Controls: tap, or choose with the arrow keys and take with Enter. Z takes back a pair, M shuffles, H asks for a nudge.'),
    rating:tx('Gold gibt es ohne Hilfe und ohne Mischen, Silber mit Hinweisen oder Mischen, Bronze, wenn dir das Spiel einen Zug abgenommen hat.','Gold means no help and no shuffle, silver used hints or shuffles, bronze means the game made a move for you.'),
    legacy:(stats)=>Object.fromEntries([['easy','pyramide'],['normal','bruecke'],['hard','turm']].flatMap(([d,id])=>{const t=stats.records?.[d]?.timeMs;return Number.isFinite(t)&&t>=0?[[id,{medal:2,runs:1,best:{timeMs:Math.round(t)}}]]:[];})),
    scene:(s)=>SCENE[look(s)],
    label:(s)=>{const l=engine.level(s);return `${TABLE[l.table][0]} · ${tx(...l.name)}`;},
    metric:(s)=>`<span data-pairs>${tx('Paare','Pairs')}: <b>${s.removed}</b>/${s.tiles.length/2}</span><span>${tx('Gerade frei','Free now')}: <b>${engine.pairs(s).length}</b></span>`,
    solved:(s)=>`${tx('Tisch abgeräumt','Table cleared')}: ${tx(...engine.level(s).name)}`,
    usage:(s)=>s.shuffles?` · ${tx('gemischt','shuffles')}: ${s.shuffles}`:'',
    width:()=>1,freeId:(s)=>s.level,
    formHTML:(draft,state)=>{const d=draft.difficulty||state?.difficulty||'easy',names={easy:TABLE.wood[0],normal:TABLE.stone[0],hard:TABLE.lacquer[0]};return `<label>${tx('Aufbauten','Layouts')}<select name="difficulty">${Object.keys(names).map((k)=>`<option value="${k}" ${k===d?'selected':''}>${names[k]}</option>`).join('')}</select></label><label>${tx('Aufbau','Layout')}<select name="level">${engine.LEVELS.filter((l)=>l.difficulty===d).map((l)=>`<option value="${l.id}" ${l.id===(draft.level||state?.level)?'selected':''}>${tx(...l.name)} · ${l.tiles.length} ${tx('Steine','tiles')}</option>`).join('')}</select></label>${tableSelect(draft.table||'')}`;},
    free:(form,seed,training)=>({build:()=>engine.create({...form,seed,training})}),
    level:(l,training)=>engine.create({difficulty:l.difficulty,level:l.id,training,seed:crypto.getRandomValues(new Uint32Array(1))[0]}),
    toolsHTML:(s,locked,button)=>{const left=engine.shufflesLeft(s);return `<div class="mj-tools">${tableSelect(s.table||'')}<div class="sp-actions">${button('undo',tx('Paar zurück','Undo pair'),locked||!s.history.length)}${button('mix',`${tx('Mischen','Shuffle')}${left===Infinity?'':` (${left})`}`,locked||!left)}</div></div>`;},
    changed:(s,t)=>t.name==='table'&&(s.table=Object.hasOwn(engine.TABLES,t.value)?t.value:null,true),
    press:(s,i)=>engine.press(s,i),action:(s,a)=>a==='mix'?engine.mix(s):false,
    key:(s,event)=>({z:()=>engine.undo(s),m:()=>engine.mix(s)})[event.key.toLowerCase()]||null,tick:engine.tick,
    mark:(s)=>({tiles:[...s.tiles],shuffles:s.shuffles}),
    after(root,s,before,calm){
      const area=root.querySelector('.mj-area'),pos=engine.layout(s);if(!area)return;
      const gone=before.tiles.flatMap((k,i)=>k!==null&&s.tiles[i]===null?[i]:[]),back=before.tiles.flatMap((k,i)=>k===null&&s.tiles[i]!==null?[i]:[]);
      if(gone.length===2)tone('pair',620,130,.06,1.25);else if(s.shuffles>before.shuffles)tone('mix',240,260,.06,1.4);else if(s.picked!==null)tone('pick',300,50,.045);
      if(calm)return;
      if(s.shuffles>before.shuffles){area.querySelectorAll('.mj-tile').forEach((el,i)=>el.animate([{transform:'rotateY(90deg)'},{transform:'none'}],{duration:220,delay:(i%12)*14,fill:'backwards',easing:'ease-out'}));return;}
      for(const i of back)area.querySelector(`[data-cell="${i}"]`)?.animate([{transform:'translateY(-30%)',opacity:0},{transform:'none',opacity:1}],{duration:200,easing:'ease-out'});
      if(gone.length!==2)return;
      // Das Paar hebt ab, trifft sich in der Mitte und verschwindet
      const [a,b]=gone.map((i)=>pos[i]),mx=(a[1]+b[1])/2,my=(a[2]+b[2])/2;
      for(const i of gone){const el=document.createElement('span');el.className='mj-tile free leaving';el.style.cssText=place([9,pos[i][1]-1,pos[i][2]-1]);el.style.setProperty('--z',pos[i][0]);el.style.setProperty('--x',pos[i][1]);el.style.setProperty('--y',pos[i][2]);el.setAttribute('aria-hidden','true');el.innerHTML=motifSvg(before.tiles[i]);area.append(el);
        const side=pos[i][1]<mx||pos[i][1]===mx&&i===gone[0]?-52:52;el.animate([{transform:'none',opacity:1},{transform:`translate(calc(${(mx-pos[i][1])*50}% + ${side}%),${(my-pos[i][2])*50-20}%) scale(1.08)`,opacity:1,offset:.7},{transform:`translate(${(mx-pos[i][1])*50}%,${(my-pos[i][2])*50-30}%) scale(.5)`,opacity:0}],{duration:360,easing:'ease-in-out'}).finished.then(()=>el.remove(),()=>el.remove());}
    },
    celebrate:()=>{[0,150,300].forEach((d,i)=>setTimeout(()=>tone('home',[392,523,784][i],240,.06),d));},
  };
  function tableSelect(value){return `<label>${tx('Tisch','Table')}<select name="table"><option value="">${tx('Passend zum Aufbau','Matching the layout')}</option>${Object.entries(TABLE).map(([k,[n]])=>`<option value="${k}" ${k===value?'selected':''}>${n}</option>`).join('')}</select></label>`;}
}
