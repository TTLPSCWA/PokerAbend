import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {i18nContext} from './i18n-harness.js';
import {backlogKitFor,kitStub} from './helpers/client-helpers.js';
import {copy} from '../public/games/release-rules.js';
import {describe} from '../games/poker/engine/cards.js';
import {GAMES} from '../games/index.js';
import {ownRoom} from './helpers/rooms.js';
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function client(id,globals={}){
 let def;const context=i18nContext({esc,frenchCard:()=>'',backCard:()=>'',setInterval(){},PARTY_IDS:new Set(),matchMedia:()=>({addEventListener(){}}),kitGame:d=>{def=d;return kitStub();},kitShedding:d=>{def=d;},soloGame:d=>{def=d;},WorldKit:{t:(de,en)=>en,head:({title})=>title,chip:()=>''},colorMark:()=>'',isGermanDeck:()=>false,deckCard:()=>'',deckTranslate:s=>s,deckSuitName:s=>s,deckSuitSign:s=>s,deckSuit:s=>s,deckPrefHTML:()=>'',...globals},'en');
 for(const [key,value]of Object.entries(copy))if(!Object.hasOwn(context.EN,key))context.EN[key]=value;
 context.BacklogKit=backlogKitFor(context);vm.runInContext(readFileSync(new URL(`../public/games/${id}/${id}.js`,import.meta.url),'utf8'),context);return {def,context};
}
test('Release English: mill placement, card claims and poker-dice instructions translate their live values',()=>{
 const base={players:[{id:'me',name:'Rot'}],you:{id:'me'},turnId:'me'};
 assert.equal(client('muehle').def.hint({...base,g:{legal:{place:true},inHand:{me:9}}},true),'Place a piece on a free point (9 left)');
 assert.equal(client('mogeln').def.hint({...base,g:{need:'A'}},true),'Your turn: lay cards face down and claim “aces”, whatever they really are');
 assert.equal(client('praesident').def.hint({...base,g:{table:null}},true),'Lead with one to four cards of the same rank');
 assert.equal(client('wuerfelpoker').def.hint({...base,g:{throws:0,maxThrows:3,limit:0}},true),'Roll! You have up to 3 rolls');
 assert.equal(client('maumau').def.playHint({wish:null,top:'Ah',playable:['Ac','Jd']}),'Play a hearts card or an ace or a jack');
});
test('Blackjack betting and dealer status follow the live language', () => {
  const { def, context } = client('blackjack');
  const S = { phase: 'playing', g: { step: 'bet', bets: {}, dealer: { cards: [] } }, you: { id: 'me', inRound: true }, players: [{ id: 'me', decided: true }] };
  assert.equal(def.hint(S, true), 'You are sitting out this hand');
  assert.match(def.dock(S, true), />You are sitting out</);
  assert.match(def.main(S), />Waiting for bets</);
  context.I18n.select('de');
  assert.equal(def.hint(S, true), 'Du setzt diese Hand aus');
  assert.match(def.main(S), />wartet auf die Einsätze</);
});

test('Who am I? translates authored answers without changing answer keys or player input', () => {
  const { def, context } = client('wer-bin-ich');
  const S = { phase: 'playing', turnId: 'other', you: { id: 'me', inRound: true }, players: [], g: { stage: 'play', sub: 'vote', q: { by: 'other' } } };
  assert.equal(def.hint(S, false), 'Answer yes, no or don’t know');
  assert.match(def.dock(S, false), /data-a="weiss"[^>]*>Don’t know</);
  context.I18n.select('de');
  assert.match(def.dock(S, false), /data-a="weiss"[^>]*>Weiß nicht</);
});

test('number formatting preserves existing separators and values when language changes', () => {
  const { I18n } = i18nContext({}, 'en');
  for (const language of ['en', 'de', 'en']) {
    I18n.select(language);
    for (const value of [0, -0, 1234567.89, -6000.5, '2000.375', Infinity, undefined, 'unknown']) {
      assert.equal(I18n.formatNumber(value), Number(value || 0).toLocaleString(I18n.locale));
    }
  }
});

test('Kniffel score-sheet sections follow the current language in both variants', () => {
  const { def, context } = client('kniffel');
  const classic = { g: { sheets: {}, totals: {} } };
  const triple = { g: { columnSheets: {}, columnTotals: {} } };
  assert.equal(def.look(classic)[0].title, 'Everyone’s score sheets');
  assert.equal(def.look(triple)[0].title, 'All three columns');
  assert.match(def.look(triple)[0].html, /Weighted total/);
  context.I18n.select('de');
  assert.equal(def.look(classic)[0].title, 'Punkteblätter aller');
  assert.equal(def.look(triple)[0].title, 'Alle drei Spalten');
});
test('Kniffel: Steht jemand während der Partie auf, zeichnen beide Blätter mit seinen Punkten weiter', () => {
  const { def } = client('kniffel', { dieHTML: () => '', nameOf: (S, id) => S.players.find((p) => p.id === id)?.name });
  for (const variant of ['classic', 'triple']) {
    const r = ownRoom(GAMES.kniffel.create('BLATT', { variant, turnTime: 0 }, () => {})), people = ['Rot', 'Blau', 'Grün'].map((name) => r.addPlayer(name, null));
    for (const p of people) r.sit(p.id);
    r.start(people[0].id); r.dice = [6, 6, 6, 6, 6]; r.rolls = 1; r.score(people[0].id, 'kniffel');
    r.stand(people[0].id); // sein Blatt bleibt sichtbar, auch wenn er nicht mehr mitspielt
    for (const p of people) {
      const S = r.view(p.id);
      assert.equal(def.main(S).match(/scope="col"/g).length, 3, `${variant}: drei Spalten`);
      assert.match(def.look(S)[0].html, /<b>50<\/b>|>50</, `${variant}: Punkte von Rot`);
    }
  }
});
test('Gedächtnisküche: Zutaten heißen auf Englisch englisch, in der Reihenfolge der Spiellogik',async()=>{
 const L=await import('../public/games/gedaechtnis-kueche/logic.js'),names=['Carrot','Onion','Tomato','Cheese','Egg','Mushroom','Chilli','Potato'];assert.deepEqual(L.INGREDIENTS.map(i=>i.icon),['🥕','🧅','🍅','🧀','🥚','🍄','🌶️','🥔']);
 const {def,context}=client('gedaechtnis-kueche'),c={t:99999,L,round:{seq:[0,1,2],expected:[0,1,2],showMsPerItem:750},local:{taps:[]}},labels=()=>[...def.render(c).matchAll(/data-g="gk-tap" data-i="\d" aria-label="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(labels(),names);context.I18n.select('de');assert.deepEqual(labels(),L.INGREDIENTS.map(i=>i.name));
});
test('Würfelduell: ein Doppelklick schickt nur einen Angriff, bis der Server geantwortet hat',async()=>{
 const sent=[],answers=[],S={phase:'playing',turnId:'me',you:{id:'me'},settings:{health:5},players:[{id:'me',name:'Rot',inRound:true},{id:'other',name:'Blau',inRound:true}],g:{targets:['other'],health:{me:5,other:4}}};
 let def;const socket={connected:true,on(){}},session={game:'wuerfelduell'},context=i18nContext({esc,socket,session,setTimeout,clearTimeout,send:(event,data)=>{sent.push([event,{...data}]);return new Promise(resolve=>answers.push(resolve));},kitGame:d=>{def=d;return kitStub({S});}});
 for(const file of ['card-interaction.js','backlog-kit.js','wuerfelduell/wuerfelduell.js'])vm.runInContext(readFileSync(new URL('../public/games/'+file,import.meta.url),'utf8'),context);
 const button={dataset:{g:'wd-attack',target:'other'}},disabled=()=>/data-g="wd-attack"[^>]*disabled/.test(def.dock(S));
 assert.equal(disabled(),false);def.onClick(button);def.onClick(button);assert.deepEqual(sent,[['duelAttack',{target:'other'}]]);assert.equal(disabled(),true);
 answers.shift()({ok:true});await new Promise(setImmediate);assert.equal(disabled(),false);S.turnId='other';def.onClick(button);assert.equal(sent.length,1,'nicht am Zug');
});
// RF-01: Hinweise, die bis dahin auch auf Englisch deutsch blieben. Jede Zeile: Spiel, Zustand, am Zug, deutsch, englisch.
const table=(g,more={})=>({phase:'playing',settings:{},players:[{id:'me',name:'Rot'},{id:'other',name:'Blau'}],you:{id:'me',inRound:true},turnId:'me',g,...more});
const HINTS=[
 ['chicago',table({stage:'tie'}),'Stechen: würfle – die höhere Summe gewinnt','Tie-break: roll – the higher total wins'],
 ['dame',table({chain:12,legal:{}}),'Weiterspringen mit demselben Stein','Keep jumping with the same piece'],
 ['dame',table({chain:null,mustJump:true}),'Schlagzwang: spring über einen Gegner','You must capture: jump over an opponent'],
 ['domino',table({starter:null,playable:[],canDraw:true}),'Nichts passt – zieh aus dem Vorrat','Nothing fits – draw from the stock'],
 ['durak',table({table:[],defender:'other'}),'Du greifst an: Karte wählen, „Angreifen“','You attack: choose a card, then “Attack”'],
 ['luegenwuerfel',table({bid:null}),'Du fängst an: gib ein Gebot ab','You start: place a bid'],
 ['maexchen',table({last:null,cup:null}),'Würfle und sag an','Roll and announce'],
 ['reversi',table({legal:[1]}),'Tipp ein Feld mit Punkt an','Tap a square with a dot'],
 ['schocken',table({throws:{me:1},maxThrows:3,judged:{}}),'Tipp Würfel an, die liegen bleiben, und würfle nochmal – oder „Fertig“','Tap dice to keep and roll again – or “Done”'],
 ['sechs-nimmt',table({stage:'pick',ready:false}),'Wähle eine Karte. Erst wenn alle fertig sind, wird aufgedeckt.','Choose a card. Cards are revealed once everyone is ready.'],
 ['shutthebox',table({pending:false,canOneDie:true}),'Würfle – mit einem oder zwei Würfeln (7, 8, 9 sind zu)','Roll – with one or two dice (7, 8, 9 are shut)'],
 ['spiel-des-lebens',table({choice:{kind:'route'}}),'Weg wählen','Choose a path'],
 ['viergewinnt',table({colors:{me:1}}),'Tipp eine Spalte an – dein gelber Stein fällt nach unten','Tap a column — your yellow piece falls to the bottom'],
 ['werwolf',table({dead:true}),'Du bist tot – du siehst alles, aber verrate nichts','You are dead – you see everything, but give nothing away'],
 ['zehntausend',table({rolled:false,turnPoints:0,final:{by:'other'}}),'Dein letzter Zug – würfle','Your final turn — roll'],
 ['monopoly-deal',table({pending:null,actor:'me',step:'play'}),'Karte antippen: auslegen, Aktion spielen oder einzahlen','Tap a card: lay it down, play its action or bank it'],
 ['monopoly',table({auction:{}}),'Alle dürfen an der Versteigerung teilnehmen','Everyone may take part in the auction'],
];
test('Hinweise über der eigenen Hand folgen der Sprache, auch nach dem Umschalten',()=>{
 for(const [game,state,german,english]of HINTS){
  const {def,context}=client(game);
  assert.equal(def.hint(state,true),english,`${game}: englisch`);
  context.I18n.select('de');assert.equal(def.hint(state,true),german,`${game}: deutsch`);
 }
});
test('Release English: all three generated zoo question kinds and revealed questions are English',()=>{
 const {def}=client('zahlenzoo');
 for(const [source,english]of [
  ['Wie viele Katzen sind am Ende noch im Bild?','How many cats remain at the end?'],
  ['Wie viele Mäuse mehr als Frösche sind am Ende im Bild?','How many more mice than frogs remain at the end?'],
  ['Wie viele Hunde und Hasen zusammen sind insgesamt hereingekommen?','How many dogs and rabbits entered in total?'],
 ]){assert.ok(def.question({round:{question:{text:source}}}).includes(english));assert.ok(def.solution({answer:3,question:source}).includes(english));}
 assert.ok(def.question({round:{question:{text:'<img src=x onerror=alert(1)>'}}}).includes('&lt;img'));
});
test('Release English: authored template translation preserves names, custom strings and HTML-escaped values verbatim',()=>{
 const {context}=client('zahlenzoo');context.value=esc('Rot <b>Deine Rolle</b>');// eslint-disable-next-line no-template-curly-in-string -- die Vorlage wird erst im Kontext ausgewertet
 const translated=vm.runInContext('I18n.html`Schreib einen Begriff für ${value} – wer ihn bekommt, weiß nicht, von wem er kommt`',context);
 assert.ok(translated.includes('Write a word for Rot &lt;b&gt;Deine Rolle&lt;/b&gt;'));assert.equal(context.value,esc('Rot <b>Deine Rolle</b>'));
 context.I18n.select('de');assert.equal(vm.runInContext("I18n.t('Noch nicht gewürfelt')",context),'Noch nicht gewürfelt');
});
test('Release English: a preserved drawing editor refreshes its live meter after a language switch without rebinding input',()=>{
 let definition;const meter={textContent:'0/60 Striche · 0/800 Punkte'},canvas={width:1000,height:650,getContext:()=>({fillRect(){}})},editor={dataset:{bound:'true'},querySelector:selector=>selector==='canvas'?canvas:meter};
 const state={gamePaused:false,roundNo:1,players:[],g:{key:'round',image:[]}};
 const context=i18nContext({partyGame:d=>{definition=d;return {S:state};},esc,clearTimeout,setTimeout,document:{documentElement:{lang:'en'},addEventListener(){},querySelectorAll:()=>[],querySelector:s=>s==='#kg-main .draw-editor'?editor:null}},'en');
 for(const [key,value]of Object.entries(copy))if(!Object.hasOwn(context.EN,key))context.EN[key]=value;
 vm.runInContext(readFileSync(new URL('../public/games/drawing-kit.js',import.meta.url),'utf8'),context);context.drawingGame({id:'bildunterschrift',name:'Caption',short:[],intro:[]});definition.afterRender(state);
 assert.equal(meter.textContent,'0/60 strokes · 0/800 points');assert.equal(editor.dataset.bound,'true');assert.deepEqual(state.g.image,[]);
});
test('Release English: every poker category and rank plural is translated as a complete word, including full houses and two pairs',()=>{
 const source=readFileSync(new URL('../public/games/poker/poker.js',import.meta.url),'utf8').match(/function pokerHandEnglish\(value\) \{[\s\S]*?\n\}/)[0];const context=vm.createContext({});vm.runInContext(source,context);
 assert.equal(context.pokerHandEnglish(describe([6,14,13])),'Full House, aces over kings');assert.equal(context.pokerHandEnglish(describe([2,14,12])),'Two pair, aces and queens');assert.equal(context.pokerHandEnglish(describe([8,14])),'Straight Flush to Ace');
 for(let category=0;category<=9;category++)for(let rank=2;rank<=14;rank++)assert.doesNotMatch(context.pokerHandEnglish(describe([category,rank,2])),/Höchste|Paar|Drilling|Vierling|Straße|Asse|Könige|Damen|Buben|Zehnen|Zweien| bis | über | hoch/);
});

// Ein deutsches Wort, zwei Bedeutungen: Der Knopf nennt die Handlung am Tisch, nicht den Wörterbucheintrag eines anderen Spiels.
test('Words with two meanings keep the meaning of their own game', () => {
  const blackjack = client('blackjack'), S = { phase: 'playing', turnId: 'me', you: { id: 'me', inRound: true, isHost: false }, players: [{ id: 'me', name: 'Ana' }],
    g: { step: 'play', handIdx: 0, bets: { me: 20 }, stack: 80, hands: { me: [{ cards: ['Ah', '5d'], total: 16, soft: true }] } } };
  assert.match(blackjack.def.dock(S, true), /data-g="hit">Hit<.*data-g="stay"[^>]*>Stand</s, 'not “Map”');
  blackjack.context.I18n.select('de'); assert.match(blackjack.def.dock(S, true), /data-g="hit">Karte<.*data-g="stay"[^>]*>Stehen</s);
  const domino = client('domino'), D = { phase: 'playing', turnId: 'me', you: { id: 'me' }, players: [], g: { playable: [], hand: [], ends: [1, 2], canPass: true } };
  assert.match(domino.def.dock(D, true), /data-g="pass">Pass</);
  const mill = client('muehle'), said = (text, game) => mill.context.I18n.message({ text }, { game });
  assert.deepEqual([said('zieht', 'muehle'), said('zieht', 'dame'), said('zieht', 'maumau'), said('setzt', 'muehle')], ['moves', 'moves', 'draws', 'places']);
  assert.deepEqual(Array.from(mill.def.intro, ([head]) => head), ['Placing', 'Moving', 'Mühle!']);
  mill.context.I18n.select('de'); assert.equal(said('zieht', 'muehle'), 'zieht'); assert.deepEqual(Array.from(mill.def.intro, ([head]) => head), ['Setzen', 'Ziehen', 'Mühle!']);
});

test('First steps: every sentence has an English version, and whole sentences are never translated twice', () => {
  const { I18n, EN } = client('dame').context, core = readFileSync(new URL('../public/core.js', import.meta.url), 'utf8');
  const introText = vm.runInNewContext(core.match(/const introText = .*;/)[0].replace('const introText =', ''), { I18n });
  let games = 0;
  for (const id of readdirSync(new URL('../public/games', import.meta.url))) {
    const file = new URL(`../public/games/${id}/${id}.js`, import.meta.url);
    const source = existsSync(file) ? readFileSync(file, 'utf8') : '', block = (source.match(/\n    (?:intro: |get intro\(\) \{ return )(\[\n[\s\S]*?\n    \])/) || source.match(/"intro":(\[\[.*?\]\])/))?.[1];
    if (!block) continue;
    games++;
    const steps = vm.runInNewContext(block, { I18n, BacklogKit: { tx: I18n.content }, tx: I18n.content, t: I18n.content });
    for (const [head, text] of steps) {
      if (I18n.t(head) === head) assert.doesNotMatch(head, /[äöüß]|^(Ziel|Dein|Der|Die|Das)\b/, `${id}: ${head}`);
      if (Object.hasOwn(EN, text)) { assert.equal(introText(text), EN[text], id); continue; }
      const plain = introText(text).replace(/ data-i18n-source="[^"]*"/g, '');
      assert.doesNotMatch(plain, /\b(der|die|das|und|oder|nicht|Karte|Würfel|wer|dein|deine)\b/i, `${id}: ${plain}`);
    }
  }
  assert.ok(games >= 40, `${games} games`);
  const poker = readFileSync(new URL('../public/games/poker/poker.js', import.meta.url), 'utf8').match(/showIntro\('poker',[\s\S]*?\n {6}\]\)/)[0];
  for (const [, , text] of poker.matchAll(/\[I18n\.t\('([^']+)'\), '([^']+)'\]/g)) assert.ok(Object.hasOwn(EN, text), text);
  const blackjack = 'So nah wie möglich an 21, ohne drüber: <b>Karte</b> oder <b>Stehen</b>. Mit zwei Karten auch <b>Verdoppeln</b>, bei gleichem Wert <b>Teilen</b>.';
  assert.match(introText(blackjack), /<b>Hit<\/b> or <b>Stand<\/b>/);
  I18n.select('de'); assert.equal(introText(blackjack).replace(/ data-i18n-source="[^"]*"/g, ''), blackjack);
});
