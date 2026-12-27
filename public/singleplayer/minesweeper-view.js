// Minesweeper-Ansicht: sechs Gelände, Flaggen und Minen, Eingabemodi und die Begründungen der Hinweise
import * as logic from './minesweeper-logic.js';
// Zahlenfarben auf dem hellen offenen Boden, Kontrast mindestens 4,5:1 (geprüft im Test)
export const INK=['','#1a4b9c','#17602f','#a8231b','#582888','#7d3500','#00575f','#222222','#5a3d00'];
export const GROUND={meadow:'#efe8d2',beach:'#e2f2f1',canyon:'#f5e3ce',moor:'#e3e7d3',ice:'#f1f8fc',lava:'#f3decd'};
const COVER={meadow:'#68a548',beach:'#e0b96f',canyon:'#bf683d',moor:'#5b7050',ice:'#7db4dc',lava:'#574a54'};
const SCENE={meadow:null,beach:'meer',canyon:null,moor:'wald-nacht',ice:'stadtregen',lava:'kamin'};
const FLAG='<svg class="ms-flag" viewBox="0 0 40 40" aria-hidden="true"><path d="M13 35V6" stroke="#2b2018" stroke-width="4" stroke-linecap="round"/><path d="M14 6c8-4 12 5 20 1v14c-8 4-12-5-20-1z" fill="#d7263d" stroke="#fff" stroke-width="2" stroke-linejoin="round"/><path d="M7 35h13" stroke="#2b2018" stroke-width="4" stroke-linecap="round"/></svg>';
const MINE='<svg class="ms-mine" viewBox="0 0 40 40" aria-hidden="true"><g stroke="#191d24" stroke-width="3.6" stroke-linecap="round"><path d="M20 4v32M4 20h32M9 9l22 22M31 9 9 31"/></g><circle cx="20" cy="20" r="10.5" fill="#2b323d" stroke="#191d24" stroke-width="2"/><circle cx="16.5" cy="16.5" r="3" fill="#fff"/></svg>';
const engine={...logic,reveal:logic.revealSafe};

export function createView({tx}){
  const CHAPTER={
    meadow:[tx('Wiese','Meadow'),tx('Kleine Felder. Oft reicht eine Zahl allein.','Small fields. Often a single number is enough.')],
    beach:[tx('Strand','Beach'),tx('Dichter belegt: Vergleiche zwei benachbarte Zahlen.','More mines: compare two neighbouring numbers.')],
    canyon:[tx('Canyon','Canyon'),tx('Felder mit Löchern und ungewöhnlichen Formen.','Fields with gaps and unusual shapes.')],
    moor:[tx('Moor','Moor'),tx('Lange Ketten von Zahlenvergleichen.','Long chains of comparing numbers.')],
    ice:[tx('Gletscher','Glacier'),tx('Mindestens einmal musst du alle Möglichkeiten durchgehen.','At least once you have to work through every possibility.')],
    lava:[tx('Vulkan','Volcano'),tx('Große, dichte Felder für lange Abende.','Large, dense fields for long evenings.')],
  };
  const NAMES={easy:tx('Leicht','Easy'),normal:tx('Mittel','Medium'),hard:tx('Schwer','Hard')};
  const chapters=Object.entries(CHAPTER).map(([id,[name,text]])=>({id,name,text,levels:logic.LEVELS.filter((l)=>l.chapter===id).map((l)=>({...l,title:tx(...l.name)}))}));
  const look=(s)=>logic.level(s)?.chapter||{easy:'meadow',normal:'moor',hard:'ice'}[s.difficulty];
  let mode='open';
  const mines=(n)=>I18n.count(n,'Minen','mine|mines');
  function tipText(s,t){
    if(t.stage===1)return {count:tx('Schau dir die markierte Zahl an. Mehr brauchst du hier nicht.','Look at the marked number. That is all you need here.'),pair:tx('Vergleiche die beiden markierten Zahlen. Sie teilen sich verdeckte Felder.','Compare the two marked numbers. They share covered cells.'),cases:tx('Rund um die markierten Zahlen gibt es nur wenige mögliche Verteilungen. Geh sie durch.','Around the marked numbers only a few arrangements are possible. Go through them.'),total:tx('Zähle, wie viele Minen insgesamt noch fehlen.','Count how many mines are still missing in total.')}[t.tech];
    const why={count:tx('Rund um die markierte Zahl stehen alle ihre Minen schon fest.','Every mine around the marked number is already certain.'),pair:tx('Rechne aus, wie viele Minen den beiden Zahlen noch fehlen. Es geht nur auf, wenn die gemeinsamen Felder alle fehlenden Minen der einen Zahl enthalten.','Work out how many mines each of the two numbers still needs. It only adds up if the shared cells hold every missing mine of one of them.'),cases:tx('In keiner möglichen Verteilung liegt dort eine Mine.','No possible arrangement puts a mine there.'),total:tx('Die restlichen Minen müssen alle an anderen Stellen liegen.','All remaining mines must lie elsewhere.')}[t.tech];
    return `${why} ${tx('Die hell umrandeten Felder sind sicher.','The brightly outlined cells are safe.')}${t.safe.some((i)=>s.flags[i])?` ${tx('Auf einem davon steht eine Flagge, die nicht stimmt.','One of them carries a flag that is wrong.')}`:''}`;
  }
  function boardHTML(s,locked){
    const f=logic.field(s),num=logic.numbers(s),lost=s.status==='lost',won=s.status==='won',t=s.tip,from=new Set(t?.from),safe=new Set(t?.stage===2?t.safe:[]),bomb=new Set(s.mines);
    const cells=s.opened.map((open,i)=>{
      if(f.hole?.[i])return '<span class="ms-gap"></span>';
      const mine=(lost||won)&&bomb.has(i),wrong=lost&&s.flags[i]&&!mine,flagged=s.flags[i]||won&&mine,v=open&&!mine?num[i]:0;
      const label=lost&&mine?i===s.exploded?tx('getroffene Mine','mine that went off'):s.flags[i]?tx('Mine, richtig markiert','mine, correctly flagged'):tx('Mine','mine'):wrong?tx('falsche Flagge','wrong flag'):flagged?tx('Flagge','flag'):open?v?I18n.count(v,'benachbarte Minen','adjacent mine|adjacent mines'):tx('leer','empty'):tx('verdeckt','covered');
      return `<button type="button" data-cell="${i}" tabindex="${s.selected===i?0:-1}" class="ms-cell${open&&!mine?' open':''}${i===s.exploded?' hit':''}${wrong?' wrong':''}${from.has(i)?' tip-from':''}${safe.has(i)?' tip-safe':''}"${v?` data-number="${v}"`:''} aria-label="${tx('Zeile','Row')} ${Math.floor(i/f.w)+1}, ${tx('Spalte','column')} ${i%f.w+1}: ${label}">${flagged?FLAG:lost&&mine?MINE:v||''}</button>`;
    }).join('');
    return `<div class="ms-field${f.w>16?' wide':''}" data-look="${look(s)}" data-mode="${mode}" style="--w:${f.w}" role="group" aria-label="Minesweeper" ${locked&&s.status==='playing'?'inert':''}>${cells}</div>`;
  }
  const preview=(l)=>`<svg class="ms-plan" viewBox="0 0 ${l.w} ${l.h}" aria-hidden="true"><path fill="${COVER[l.chapter]}" d="${l.hole.map((v,i)=>v?'':`M${i%l.w+.06} ${Math.floor(i/l.w)+.06}h.88v.88h-.88z`).join('')}"/></svg><span class="ms-size">${l.w} × ${l.h} · ${l.mines}<span aria-hidden="true"> ⚑</span></span>`;
  const tone=(kind,freq,ms,vol,to=1,type='sine')=>globalThis.Sound?.tone(`ms-${kind}`,{freq,glideTo:freq*to,glideMs:ms,ms:ms+40,vol,type,releaseLevel:.0005,releaseMs:ms},{game:'minesweeper'});
  const step=(s,dx,dy)=>{const f=logic.field(s);let x=s.selected%f.w,y=Math.floor(s.selected/f.w);for(;;){x+=dx;y+=dy;if(x<0||y<0||x>=f.w||y>=f.h)return s.selected;if(!f.hole?.[y*f.w+x])return y*f.w+x;}};
  const free=(kind,difficulty)=>`${kind==='fair'?'fair':'free'}-${difficulty}`;
  const clock=(ms)=>`${Math.floor(ms/60000)}:${String(Math.floor(ms/1000)%60).padStart(2,'0')}`;
  return {
    engine,chapters,tipText,boardHTML,preview,step,title:'Minesweeper',
    words:{reveal:tx('Sicheres Feld öffnen','Open a safe cell'),direct:(n)=>tx(`davon <b>${n}</b> zum Öffnen`,`<b>${n}</b> can open a cell`),used:tx('geöffnet','opened'),none:tx('Aus den offenen Zahlen folgt gerade kein sicheres Feld. Hier hilft nur Raten.','The open numbers do not prove any safe cell right now. You can only guess here.')},
    rules:tx('Öffne alle Felder ohne Mine. Eine Zahl sagt, wie viele Minen in den acht Nachbarfeldern liegen. Leere Flächen öffnen sich zusammen. Tippe auf eine offene Zahl, wenn um sie herum genug Flaggen stehen: Dann öffnen sich die übrigen Nachbarn. Flaggen schützen vor Versehen, für den Sieg brauchst du sie nicht. Alle Level und das Spiel „Ohne Raten“ sind mit Nachdenken lösbar, das prüft ein Lösungsprogramm. Im klassischen Spiel ist nur der erste Klick garantiert sicher. Bedienung: tippen, lange drücken oder rechts klicken für eine Flagge. Pfeiltasten wählen, Eingabe öffnet, F setzt eine Flagge, H fragt nach einem Denkanstoß.','Open every cell without a mine. A number tells how many mines lie in the eight neighbouring cells. Empty areas open together. Tap an open number once enough flags surround it to open its other neighbours. Flags prevent slips; you do not need them to win. All levels and the “No guessing” game can be solved by thinking, checked by a solver. In the classic game only the first click is guaranteed safe. Controls: tap, long-press or right-click for a flag. Arrow keys select, Enter opens, F sets a flag, H asks for a nudge.'),
    rating:tx('Gold gibt es ohne Hilfe und innerhalb der Goldzeit. Langsamer oder mit Hinweisen ist es Silber, mit einem geöffneten Feld Bronze.','Gold means no help and within the gold time. Slower or with hints earns silver, a cell opened for you earns bronze.'),
    legacy:(stats)=>Object.fromEntries(Object.keys(NAMES).flatMap((d)=>{const t=stats.records?.[d]?.timeMs;return Number.isFinite(t)&&t>=0?[[`free-${d}`,{medal:0,runs:1,best:{timeMs:Math.round(t)}}]]:[];})),
    scene:(s)=>SCENE[look(s)],
    label:(s)=>{const l=logic.level(s);return l?`${CHAPTER[l.chapter][0]} ${l.number} · ${tx(...l.name)}`:`${s.kind==='fair'?tx('Ohne Raten','No guessing'):tx('Klassisch','Classic')} · ${NAMES[s.difficulty]}`;},
    metric:(s)=>{const l=logic.level(s);return `<span data-flags>${FLAG} <b>${logic.flagsLeft(s)}</b><span class="sr-only"> ${tx('Flaggen übrig','flags left')}</span></span>${l?`<span>${tx('Goldzeit','Gold time')}: <b>${clock(l.gold*1000)}</b></span>`:''}`;},
    solved:()=>tx('Alle Minen gefunden!','All mines found!'),
    note:(s,m)=>s.training?tx('Trainingsrunde, ohne Bewertung.','Training round, not rated.'):s.hints?`${tx('Hinweise','Hints')}: ${s.hints} · ${tx('geöffnet','opened')}: ${s.direct}`:m===2?tx('Ohne Hilfe, aber über der Goldzeit.','Without help, but over the gold time.'):tx('Ganz ohne Hilfe.','Without any help.'),
    lost:(s)=>({title:tx('Das war eine Mine','That was a mine'),text:`${s.kind==='fair'?tx('Es gab einen sicheren Weg. Mit einem Denkanstoß findest du ihn beim nächsten Mal.','There was a safe way. A nudge will help you find it next time.'):tx('Im klassischen Spiel gehört manchmal Glück dazu.','In the classic game you sometimes need luck.')} ${tx('Auf dem Feld lagen','The field held')} ${mines(s.mines.length)}.`}),
    again:(s)=>engine.create({difficulty:s.difficulty,training:s.training,kind:s.kind,seed:s.kind==='fair'?fairSeed(s.difficulty):crypto.getRandomValues(new Uint32Array(1))[0]}),
    width:(s)=>logic.field(s).w,freeId:(s)=>free(s.kind,s.difficulty),
    formHTML:(draft,state,progress)=>{const d=draft.difficulty||(!state?.level&&state?.difficulty)||'normal',kind=draft.kind||(!state?.level&&state?.kind)||'fair',t=progress.levels[free(kind,d)]?.best?.timeMs;return `<label>${tx('Art','Type')}<select name="kind"><option value="fair" ${kind==='fair'?'selected':''}>${tx('Ohne Raten','No guessing')}</option><option value="classic" ${kind==='classic'?'selected':''}>${tx('Klassisch, mit Glück','Classic, with luck')}</option></select></label><label>${tx('Schwierigkeit','Difficulty')}<select name="difficulty">${Object.entries(logic.DIFFICULTIES).map(([k,f])=>`<option value="${k}" ${k===d?'selected':''}>${NAMES[k]} · ${f.w} × ${f.h} · ${mines(f.mines)}</option>`).join('')}</select></label>${t===undefined?'':`<p>${tx('Bestzeit ohne Hilfe','Best without help')}: <b>${clock(t)}</b></p>`}`;},
    free:(form,seed,training)=>form.kind==='classic'?{build:()=>engine.create({difficulty:form.difficulty,seed,training})}:{run:logic.search(form.difficulty,seed),build:(found)=>engine.create({difficulty:form.difficulty,kind:'fair',seed:found,training})},
    level:(l,training)=>engine.create({level:l.id,training}),
    toolsHTML:(s,locked,button)=>`<div class="ms-modes" role="group" aria-label="${tx('Werkzeug','Tool')}">${button('open',`<i class="ms-spade" aria-hidden="true"></i>${tx('Aufdecken','Open')}`,locked,`aria-pressed="${mode==='open'}"`)}${button('flag',`${FLAG}${tx('Flagge','Flag')}`,locked,`aria-pressed="${mode==='flag'}"`)}</div><p class="ms-note">${tx('Lange drücken oder rechts klicken setzt immer eine Flagge.','Long-press or right-click always sets a flag.')}</p>`,
    press:(s,i)=>mode==='flag'&&!s.opened[i]?logic.flag(s,i):logic.press(s,i),alternate:(s,i)=>s.opened[i]?logic.chord(s,i):logic.flag(s,i),
    action:(s,a)=>['open','flag'].includes(a)?void(mode=a):false,
    key:(s,event)=>{const k=event.key.toLowerCase();return ['f','x'].includes(k)?()=>logic.flag(s,s.selected):[' ','enter'].includes(k)&&event.target.closest('[data-cell]')?()=>logic.press(s,s.selected):null;},
    tick:logic.tick,mark:(s)=>({opened:[...s.opened],flags:[...s.flags]}),
    after(root,s,before,calm){
      const field=root.querySelector('.ms-field');if(!field)return;const fresh=s.opened.flatMap((v,i)=>v&&!before.opened[i]?[i]:[]),flags=s.flags.flatMap((v,i)=>v!==before.flags[i]?[i]:[]);
      if(s.status==='lost')tone('boom',95,420,.12,.35,'triangle');else if(fresh.length)tone(fresh.length>4?'field':'open',fresh.length>4?300:420,fresh.length>4?170:55,.05,fresh.length>4?1.6:1.1);else if(flags.length)tone('flag',s.flags[flags[0]]?560:380,70,.05,1.2);
      if(calm)return;const W=logic.field(s).w,far=(i)=>Math.hypot(i%W-s.selected%W,Math.floor(i/W)-Math.floor(s.selected/W)),cell=(i)=>field.querySelector(`[data-cell="${i}"]`);
      if(s.status==='lost'){
        field.animate([{transform:'none'},{transform:'translate(-6px,3px)'},{transform:'translate(5px,-4px)'},{transform:'translate(-3px,2px)'},{transform:'none'}],{duration:320});
        cell(s.exploded)?.insertAdjacentHTML('beforeend','<i class="ms-blast" aria-hidden="true"></i>');
        for(const i of s.mines)if(i!==s.exploded)cell(i)?.firstElementChild?.animate([{transform:'scale(0)'},{transform:'none'}],{duration:180,delay:120+far(i)*35,fill:'backwards',easing:'ease-out'});return;
      }
      // Der Boden öffnet sich ringförmig um das angetippte Feld
      for(const i of fresh)cell(i)?.animate([{transform:'scale(.72)',filter:'brightness(.6)'},{transform:'scale(1.05)',filter:'none',offset:.7},{transform:'none',filter:'none'}],{duration:190,delay:Math.min(360,far(i)*28),fill:'backwards',easing:'ease-out'});
      for(const i of flags)if(s.flags[i])cell(i)?.firstElementChild?.animate([{transform:'translateY(-60%) rotate(-12deg)',opacity:0},{transform:'none',opacity:1}],{duration:170,easing:'cubic-bezier(.3,1.5,.5,1)'});
    },
    celebrate(root){[0,120,240,380].forEach((d,i)=>setTimeout(()=>tone('home',[392,494,587,784][i],220,.06),d));root.querySelectorAll('.ms-flag').forEach((el,i)=>el.animate([{transform:'none'},{transform:'rotate(-12deg)'},{transform:'rotate(10deg)'},{transform:'none'}],{duration:420,delay:200+(i%20)*30}));},
  };
  function fairSeed(difficulty){const run=logic.search(difficulty,crypto.getRandomValues(new Uint32Array(1))[0]);let r;do r=run.next();while(!r.done);return r.value;}
}
