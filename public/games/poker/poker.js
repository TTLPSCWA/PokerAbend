// Texas Hold'em im Browser. Zeigt nur an, was der Server schickt, und sendet Wünsche zurück.
// Läuft nach /core.js (Startseite, Verbindung, Dialoge, Hilfen) und meldet sich am Ende mit registerGame('poker', …) an.
'use strict';

// Oberfläche des Tisches – jedes Spiel bringt seine eigene mit
$('#game-root').innerHTML = I18n.html`<div id="game" class="game" hidden>
  <header class="topbar">
    <div class="top-left">
      ${homeButtonHTML()}
      <button class="code-chip" id="copy-link" title="Einladungslink kopieren" aria-label="Einladungslink kopieren">
        <span class="code-label">Tisch</span> <b id="room-code">-----</b>
        <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>
      </button>
    </div>
    <div class="meta" id="meta"></div>
    <div class="top-right">
      <button type="button" class="btn btn-sm" id="poker-view3d" aria-pressed="false" hidden>3D</button>
      <button class="btn btn-sm freeze-btn" id="freeze-btn" data-do="freeze" hidden></button>
      <nav class="topnav" aria-label="Seitenleisten">
        <button class="nav-btn" data-panel="log"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span>Verlauf</span></button>
        <button class="nav-btn" data-panel="stand"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V5M19 20v-6"/></svg><span>Stand</span></button>
        <button class="nav-btn" data-panel="me"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20a8 8 0 0 1 16 0"/></svg><span>Ich</span></button>
        <button class="nav-btn" data-panel="host" id="nav-host" hidden><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg><span>Host</span></button>
      </nav>
    </div>
    <div id="nudge" class="nudge-pop" hidden>
      <div role="alert" class="nudge-message"><span aria-hidden="true">👉</span> <b></b> <small></small></div>
      <button type="button" class="icon-btn" id="nudge-close" aria-label="Hinweis schließen" title="Hinweis schließen">×</button>
    </div>
  </header>

  <section id="poker-program" hidden></section>
  <main class="table-wrap" aria-label="Spieltisch">
    <button class="help-btn" data-help aria-label="Kurzregeln und Hausregeln" title="Kurzregeln">?</button>
    <section class="poker-3d" id="poker-three" hidden aria-label="3D">
      <div class="td-surface" id="poker-3d-stage"></div>
      <div class="td-controls" id="poker-3d-angles" hidden>
        <button type="button" class="btn btn-sm" data-poker-angle="home">Gesamter Tisch</button>
        <button type="button" class="btn btn-sm" data-poker-angle="seat">Mein Platz</button>
        <button type="button" class="btn btn-sm" data-poker-angle="board">Gemeinschaftskarten</button>
        <button type="button" class="btn btn-sm" data-poker-angle="pot">Pot</button>
        <label class="td-quality"><span>Grafik</span> <select class="input" data-3d-quality>
          <option value="auto">Auto</option><option value="high">Hoch</option>
          <option value="medium">Mittel</option><option value="low">Sparsam</option>
        </select></label>
        <a class="td-credit" href="/assets/3d/credits.html" target="_blank" rel="noopener">Grafiknachweise</a>
      </div>
      <details class="poker-3d-inspect" id="poker-chip-inspect" hidden>
        <summary>Chipstapel ansehen</summary>
        <label><span>Stapel auswählen</span> <select class="input" id="poker-chip-select"></select></label>
        <output id="poker-chip-details"></output>
      </details>
    </section>
    <p class="td-status poker-3d-status" id="poker-3d-status" role="status"></p>
    <div class="table" id="table">
      <div class="rail"></div>
      <div class="felt">
        <div class="pot" id="pot"></div>
        <div class="board" id="board"></div>
        <div class="felt-msg" id="felt-msg"></div>
      </div>
      <div id="seats"></div>
      <div class="dealer" id="dealer" hidden aria-label="Dealer-Button">D</div>
    </div>
  </main>

  <section class="dock" id="dock" aria-label="Deine Aktionen"></section>

  <aside class="panel" id="panel" hidden aria-labelledby="panel-title">
    <button class="grip" id="panel-grip" aria-label="Schließen"></button>
    <div class="panel-head">
      <h2 id="panel-title"></h2>
      <button class="icon-btn" id="panel-close" aria-label="Schließen"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="panel-body" id="panel-body"></div>
  </aside>
</div>

<aside id="seb" class="seb-card" hidden></aside>`;

const REACTIONS = ['👍', '😂', '😮', '😬', '🔥', '🙈', 'GG', 'Nice Hand', 'Glück gehabt', 'Respekt'];
const SUIT = { s: '♠', h: '♥', d: '♦', c: '♣' };
const STREET = { preflop: 'Pre-Flop', flop: 'Flop', turn: 'Turn', river: 'River', done: 'Hand vorbei' };
// Pokerhände von stark nach schwach: [Kategorie, Name, englisch, Erklärung, Beispiel, Anzahl zählender Karten]
const HANDS = [
  [9, 'Royal Flush', 'Royal Flush', 'Ass bis Zehn in einer Farbe', ['As', 'Ks', 'Qs', 'Js', 'Ts'], 5],
  [8, 'Straight Flush', 'Straight Flush', 'Fünf Karten in Folge, alle in einer Farbe', ['Th', '9h', '8h', '7h', '6h'], 5],
  [7, 'Vierling', 'Four of a Kind', 'Vier Karten mit gleichem Wert', ['Qh', 'Qs', 'Qd', 'Qc', '5d'], 4],
  [6, 'Full House', 'Full House', 'Drilling und Paar zusammen', ['Ad', 'As', 'Ah', '7c', '7d'], 5],
  [5, 'Flush', 'Flush', 'Fünf Karten in einer Farbe, egal welche Werte', ['Ad', 'Jd', '8d', '5d', '7d'], 5],
  [4, 'Straße', 'Straight', 'Fünf Karten in Folge, Farben gemischt', ['Th', '9s', '8d', '7c', '6s'], 5],
  [3, 'Drilling', 'Three of a Kind', 'Drei Karten mit gleichem Wert', ['Qh', 'Qs', 'Qd', '7c', '6s'], 3],
  [2, 'Zwei Paare', 'Two Pair', 'Zwei verschiedene Paare', ['Jh', 'Jc', '9d', '9c', '2d'], 4],
  [1, 'Paar', 'One Pair', 'Zwei Karten mit gleichem Wert', ['Qs', 'Qh', '6h', '9c', '2d'], 2],
  [0, 'Höchste Karte', 'High Card', 'Nichts davon – die höchste Karte zählt', ['Ah', 'Qs', '6s', '5d', 'Tc'], 1],
];
// Kleiner Balken: Name, Balken, Prozent – die Zahl steht immer dabei (nicht nur die Länge)
const oddsBar = (name, p) => `<span class="odds-bar"><span class="ob-name">${esc(name)}</span><span class="ob-track"><i style="width:${Math.max(2, Math.min(100, p))}%"></i></span><b>${pct(p)}</b></span>`;
function pct(p) { return p >= 99.95 ? I18n.t('sicher') : p < 1 ? '< 1 %' : Math.round(p) + ' %'; }

// ---------- Persönliche Einstellungen (nur in diesem Browser) ----------
const PREF_DEFAULTS = {
  fourColor: false, strength: true, bb: false, sound: true, calm: false, theme: 'classic', keys: true,
  notify: false,      // Browser-Benachrichtigung, wenn man im Hintergrund dran ist
  foldJokes: true,    // freche Sprüche beim Folden statt Checken
  seatCards: false,   // eigene Karten zusätzlich am eigenen Platz
  cardSize: 'normal', // normal | large | xl
  odds: true,         // eigene Gewinnchancen anzeigen (wenn der Host sie erlaubt)
};
// Standard-Abstände der Blind-Vorlagen – wie BLIND_PRESETS in games/poker/blinds.js
const BLIND_DEFAULTS = { fast: { minutes: 6, hands: 8 }, normal: { minutes: 12, hands: 15 }, long: { minutes: 20, hands: 25 }, custom: { minutes: 12, hands: 15 } };
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
usePrefs(PREF_DEFAULTS);
function applyPrefs() {
  document.body.classList.toggle('four', prefs.fourColor);
  document.body.classList.toggle('cards-l', prefs.cardSize === 'large');
  document.body.classList.toggle('cards-xl', prefs.cardSize === 'xl');
  document.documentElement.dataset.theme = prefs.theme;
}
applyPrefs();

// ---------- Zustand ----------
let S = null;            // letzter Zustand vom Server
let prevS = null;
let raiseValue = null;
let raiseKey = null;
let panel = null;
let actionSeq = 0;

let poker3DView, poker3DFrame, poker3DImport;
let poker3DStatus = 'idle';
let chipSelection = [];
const pokerQualityKey = 'poker:three-d:quality:poker';
const poker3DActive = () => session?.game === 'poker' && !parked && !$('#game-root').hidden &&
  !!S?.code && S.code === session.code && store.get('poker:three-d:poker',false) && !motionOff();

function poker3DLayout(value) {
  poker3DStatus = value;
  const enabled = value === 'ready';
  const button = $('#poker-view3d');
  const supportedGame = session?.game === 'poker';
  button.hidden = !supportedGame;
  button.setAttribute('aria-pressed',String(enabled));
  button.textContent = enabled || value === 'loading' ? '2D' : '3D';
  button.setAttribute('aria-label', enabled || value === 'loading'
    ? I18n.content('Zur 2D-Ansicht','Switch to 2D') : I18n.content('3D-Ansicht öffnen','Open 3D view'));
  $('#game').classList.toggle('poker-3d-live',enabled);
  $('#poker-three').hidden = !enabled && value !== 'loading';
  $('#poker-3d-angles').hidden = !enabled;
  $('#poker-chip-inspect').hidden = !enabled;
  $('#poker-3d-status').textContent = !supportedGame ? '' :
    value === 'loading' ? I18n.content('3D-Ansicht lädt','Loading 3D view') :
    value === 'unavailable' ? I18n.content('3D ist auf diesem Gerät gerade nicht verfügbar. Du kannst in 2D weiterspielen.','3D is unavailable on this device. You can keep playing in 2D.') :
    value === 'reduced' ? I18n.content('3D ist bei reduzierter Bewegung aus.','3D is off while motion is reduced.') : '';
}
function showPokerStack(key, focusCamera = false) {
  const entry = chipSelection.find(stack => stack.key === key);
  const output = $('#poker-chip-details');
  if (!entry) { output.textContent = ''; return; }
  const numbers = entry.values.map(({count,value}) => count.toLocaleString(I18n.locale) + ' × ' + value.toLocaleString(I18n.locale));
  output.textContent = numbers.join(' · ') + ' = ' + entry.amount.toLocaleString(I18n.locale);
  if (focusCamera) poker3DView.action(key);
}
function refreshPokerStacks(model, breakdown) {
  const {view,text} = model;
  const list = [];
  function add(key,caption,amount) {
    if (amount > 0) list.push({key,caption,amount,values:breakdown(amount,view.blind)});
  }
  view.seats.forEach((seat,i) => {
    if (!seat) return;
    add('stack-' + i,seat.name + ' · ' + text.stack,seat.stack);
    add('bet-' + i,seat.name + ' · ' + text.bet,seat.bet);
  });
  view.pots.forEach((amount,i) => add('pot-' + i,i ? text.side + ' ' + i : text.main,amount));
  const select = $('#poker-chip-select');
  const choice = select.value;
  if (JSON.stringify(list) !== JSON.stringify(chipSelection)) {
    chipSelection = list;
    select.replaceChildren(new Option(I18n.content('Stapel auswählen','Choose a stack'),''),
      ...list.map(item => new Option(item.caption + ' · ' + amt(item.amount),item.key)));
    if (list.some(item=>item.key===choice))select.value=choice;
  }
  showPokerStack(select.value);
  $('#poker-3d-angles [data-poker-angle="seat"]').disabled = view.mySeat === null;
}
function syncPoker3D() {
  if (!poker3DActive()) {
    poker3DView?.dispose();
    poker3DLayout(session?.game === 'poker' && store.get('poker:three-d:poker',false) && motionOff() ? 'reduced' : 'idle');
    return;
  }
  if (poker3DStatus === 'unavailable') return;
  if (!poker3DFrame) {
    if (poker3DImport) return;
    poker3DLayout('loading');
    poker3DImport = import('/games/poker/table-3d.js').then(({pokerView,frameForPoker,pokerChips})=>{
      poker3DView = pokerView({
        active:poker3DActive,onStatus:poker3DLayout,onPick(key) {
          if (!chipSelection.some(item=>item.key===key)) return;
          $('#poker-chip-select').value=key;
          $('#poker-chip-inspect').open=true;
          showPokerStack(key,true);
        },
      });
      poker3DFrame = {frameForPoker,pokerChips};
      if (poker3DActive()) syncPoker3D();
    }).catch(()=>{if(poker3DActive())poker3DLayout('unavailable');}).finally(()=>{poker3DImport=null;});
    return;
  }
  const labels = {
    home:['Gesamter Tisch','Whole table'],seat:['Mein Platz','My seat'],
    board:['Gemeinschaftskarten','Community cards'],pot:['Pot','Pot'],
  };
  for (const button of $$('#poker-3d-angles [data-poker-angle]')) button.textContent = I18n.content(...labels[button.dataset.pokerAngle]);
  $('#poker-chip-inspect summary').textContent=I18n.content('Chipstapel ansehen','Inspect chips');
  $('#poker-chip-inspect label span').textContent=I18n.content('Stapel auswählen','Choose a stack');
  const text = {
    main:I18n.content('Hauptpot','Main pot'),side:I18n.content('Nebenpot','Side pot'),
    stack:I18n.content('Guthaben','Stack'),bet:I18n.content('Einsatz','Bet'),
  };
  const model = poker3DFrame.frameForPoker(S,prefs,text);
  refreshPokerStacks(model,poker3DFrame.pokerChips);
  const quality = $('#poker-3d-angles [data-3d-quality]');
  quality.value = store.get(pokerQualityKey,'auto');
  quality.labels[0].querySelector('span').textContent=I18n.content('Grafik','Graphics');
  quality.options[1].textContent=I18n.content('Hoch','High');
  quality.options[2].textContent=I18n.content('Mittel','Medium');
  quality.options[3].textContent=I18n.content('Sparsam','Low');
  $('#poker-3d-angles .td-credit').textContent=I18n.content('Grafiknachweise','Asset credits');
  poker3DView.sync($('#poker-3d-stage'),model,quality.value);
}
$('#poker-view3d').addEventListener('click',()=>{
  const enabled = poker3DStatus !== 'ready' && poker3DStatus !== 'loading';
  if (enabled && poker3DStatus === 'unavailable') { poker3DView?.dispose(); poker3DLayout('idle'); }
  store.set('poker:three-d:poker',enabled);
  syncPoker3D();
});
$('#poker-3d-angles').addEventListener('click',event=>{
  const action=event.target.closest('[data-poker-angle]')?.dataset.pokerAngle;
  if(action)poker3DView?.action(action);
});
document.querySelector('#poker-3d-angles [data-3d-quality]').addEventListener('change',event=>{
  store.set(pokerQualityKey,event.target.value);
  syncPoker3D();
});
$('#poker-chip-select').addEventListener('change',event=>showPokerStack(event.target.value,true));
$('#poker-three').addEventListener('keydown',event=>{
  const details=$('#poker-chip-inspect');
  if(event.key!=='Escape'||!details.open)return;
  event.stopPropagation();
  details.open=false;
  poker3DView?.action('home');
  details.querySelector('summary').focus();
});
matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',syncPoker3D);


// ---------- Hilfen ----------
function amt(n) {
  if (prefs.bb && S?.settings?.bigBlind) {
    const v = n / S.settings.bigBlind;
    return (Number.isInteger(v) ? v : v.toFixed(1)).toLocaleString(I18n.locale) + ' BB';
  }
  return Number(n).toLocaleString(I18n.locale);
}
function cardHTML(c, extra = '') {
  if (!c || c === '??') return I18n.html`<div class="card back ${extra}" aria-label="verdeckte Karte"></div>`;
  const r = c[0] === 'T' ? '10' : c[0];
  const s = c[1];
  const red = s === 'h' || s === 'd' ? 'red' : '';
  return `<div class="card ${red} ${s} ${extra}"${'JQK'.includes(c[0]) ? ' data-face' : ''} aria-label="${r}${SUIT[s]}"><span class="r">${r}</span><span class="s">${SUIT[s]}</span></div>`;
}
const {chipStack,animateChips}=PokerChips.create({getState:()=>S,$,$$}), {handText}=PokerChips;

// ---------- Töne ----------
const sounds = {
  // B07: Der zweite Ton folgt nur, wenn Verbindung, Tisch, Hand und eigener Zug noch gelten.
  turn: () => { beep(740, 140, 0.06); const code = S?.code, no = S?.hand?.no; setTimeout(() => { if (socket.connected && S?.code === code && S?.hand?.no === no && S?.legal) beep(988, 160, 0.05); }, 140); },
  chips: () => { beep(2200, 40, 0.03, 'triangle'); setTimeout(() => beep(1800, 50, 0.025, 'triangle'), 50); },
  win: () => { [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 180, 0.05), i * 110)); },
  bigWin: () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 220, 0.055), i * 120)); },
  nudge: () => { [880, 660, 880].forEach((f, i) => setTimeout(() => beep(f, 110, 0.07, 'square'), i * 150)); },
};

// EXP-002: Erlebnis-Modul für Texas Hold'em (Klang, Bewegung, Highlight); die übrigen Varianten behalten die Töne unten.
// ART-002: neue Tisch- und Chip-Optik nur für Texas Hold'em; Omaha nutzt dieselben Dateien und bleibt wie bisher.
function artPoker() {
  const on = S?.game !== 'omaha' && S?.settings?.variant !== 'omaha';
  $('#game')?.toggleAttribute('data-art-poker', on);
  document.body.classList.toggle('art-poker', on);
}
let pokerXp = null;
import('/games/poker/experience.js').then((m) => { pokerXp = window.__pokerXp = m.default; if (S) pokerXp.enter(S); }).catch(() => {});

socket.on('reaction', ({ seat, id, text }) => showReaction(seat, id, text));
socket.on('nudge', (n) => { if (session?.game === 'poker' || session?.game === 'omaha') showNudge(n); });


// ---------- Darstellung ----------
// Hochformat (Handy, Tablet hochkant): hoher Tisch. Kleine Schilder am Handy, hochkant und quer. Beides muss zu den Media-Queries in poker.css passen.
const PORTRAIT = '(max-width: 1100px) and (orientation: portrait)';
const COMPACT = '(max-width: 640px), (max-width: 1100px) and (max-height: 560px) and (orientation: landscape)';
// In flachen Fenstern wäre ein Knopf auf dem Filz abgeschnitten, nach einer Hand auch in schmalen: Dann stehen dort schon Karten und eine lange Meldung.
const FLAT = '(max-height: 560px)', SMALL = `(max-width: 900px), ${FLAT}`;
// Punkte auf einer leicht eckigen Ellipse, gleichmäßig nach Bogenlänge verteilt (unten beginnend, im Uhrzeigersinn).
// So liegen die Panels überall gleich weit auseinander statt sich oben und unten zu drängen.
function ringPoints(n, aspect) {
  const P = 2.5, M = 360, pts = [];
  for (let k = 0; k <= M; k++) {
    const a = Math.PI / 2 + (k * 2 * Math.PI) / M;
    const c = Math.cos(a), s = Math.sin(a);
    pts.push([Math.sign(c) * Math.abs(c) ** (2 / P), Math.sign(s) * Math.abs(s) ** (2 / P)]);
  }
  const len = [0];
  for (let k = 1; k <= M; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], (pts[k][1] - pts[k - 1][1]) * aspect));
  const out = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const t = (len[M] * i) / n;
    while (len[j + 1] < t) j++;
    out.push(pts[j]);
  }
  return out;
}
const onTable = (r, T) => ({ l: r.left - T.left, t: r.top - T.top, r: r.right - T.left, b: r.bottom - T.top });
/** Was in der Tischmitte zu lesen ist: Pot, Gemeinschaftskarten, „Du bist dran“ und, wenn message gesetzt ist, die Zeilen der Meldung.
 *  Neben kurzen Zeilen ist am kleinen Tisch oft der einzige freie Platz. */
function tableMiddle(T, message = true) {
  const lift = 5; // So weit rücken Gewinnkarten nach oben (.card.win in poker.css). Gemessen wären sie anfangs noch unterwegs.
  const found = $$('#board, .pot-box, .turn-banner').map((e) => { const r = e.getBoundingClientRect(); return $('.card.win', e) ? new DOMRect(r.x, r.y - lift, r.width, r.height + lift) : r; });
  if (message) for (const e of $$('#felt-msg > *')) { const lines = document.createRange(); lines.selectNodeContents(e); found.push(...lines.getClientRects()); }
  return found.filter((r) => r.width && r.left < T.right && r.right > T.left).map((r) => onTable(r, T));
}
/** Die gezeigten Plätze im Uhrzeigersinn, man selbst zuerst (unten). Zuschauer sehen auch die freien, um sich hinzusetzen. */
function seatList() {
  const mySeat = S.you?.seat, iAmSeated = mySeat !== null && mySeat !== undefined;
  const showEmpty = !iAmSeated && S.seats.filter(Boolean).length < S.settings.maxPlayers;
  return Array.from({ length: 9 }, (_, k) => ((iAmSeated ? mySeat : 0) + k) % 9).filter((i) => S.seats[i] || showEmpty);
}
/** Die beiden oberen Plätze und je drei am linken/rechten Rand, in derselben Tischreihenfolge. */
function fitTightSeats(seats, center, room, middle, help) {
  const [leftTop, rightTop] = seats.slice(3, 5);
  const positions = [
    { seat: leftTop, x: center - leftTop.w - 1, y: room.t + leftTop.h },
    { seat: rightTop, x: center + rightTop.w + 1, y: room.t + rightTop.h },
  ];
  const topBottom = room.t + 2 * Math.max(leftTop.h, rightTop.h);
  for (const side of ['left', 'right']) {
    const column = side === 'left' ? seats.slice(0, 3).reverse() : seats.slice(5);
    let y = Math.max(topBottom + 1, side === 'right' ? help.b + 1 : room.t);
    const gap = (room.b - y - column.reduce((height, seat) => height + 2 * seat.h, 0)) / (column.length - 1);
    if (gap < 0) return false;
    for (const seat of column) {
      positions.push({ seat, x: side === 'left' ? room.l + seat.w : room.r - seat.w, y: y + seat.h });
      y += 2 * seat.h + gap;
    }
  }
  const obstacles = [...middle, help];
  const blocked = positions.some(({ seat, x, y }) => obstacles.some((r) =>
    Math.min(x + seat.w, r.r) - Math.max(x - seat.w, r.l) > 1 && Math.min(y + seat.h, r.b) - Math.max(y - seat.h, r.t) > 1));
  if (blocked) return false;
  for (const { seat, x, y } of positions) { seat.x = x; seat.y = y; }
  return true;
}
/** Plätze rund um den Tisch: auf einer Ellipse und von dort so weit verschoben, dass kein Schild über einem anderen, über dem „?“ oder über der Tischmitte liegt
 *  und jedes ganz im Tischbereich bleibt. Es zählt die gezeichnete Größe: Wer Karten zeigt, braucht mehr Platz. Liefert false, wenn es nicht passt. */
function spreadSeats(message) {
  const t = $('#table'), T = t.getBoundingClientRect(), width = Math.max(1, t.offsetWidth), height = Math.max(1, t.offsetHeight), aspect = height / width;
  // Auf dem kleinsten Tisch liegen Meldungen und Gewinne im Schild. Seine Unterkante darf bis an die Tischfläche rücken.
  const tight = $('#game').hasAttribute('data-crowded') && matchMedia('(max-width: 340px)').matches;
  const seatGap = tight ? 2 : 18;
  const area = t.parentElement, room = { l: -t.offsetLeft, r: area.clientWidth - t.offsetLeft, t: -t.offsetTop, b: area.clientHeight - t.offsetTop - (tight ? 0 : 10) };
  // Hochkant liegen die Schilder am Tablet auf dem Tisch. Je breiter er ist, desto weiter rücken sie an den Rand wie im Querformat.
  const upright = matchMedia(PORTRAIT).matches && !matchMedia(COMPACT).matches;
  const rx = width * (upright ? .42 + .08 * Math.min(1, Math.max(0, (1 - aspect) / .35)) : .5), ry = height * (upright ? .47 : .51);
  const list = seatList(), points = ringPoints(list.length, aspect), middle = tableMiddle(T, message);
  const all = list.map((i, k) => { const el = $(`#seats > [data-place="${i}"]`), [ux, uy] = points[k]; return { el, ux, uy, w: el.offsetWidth / 2 + 1, h: el.offsetHeight / 2, x: width / 2 + rx * ux, y: height / 2 + ry * uy }; });
  const seats = all.filter((p) => p.el.offsetWidth), pairs = seats.flatMap((a, k) => seats.slice(k + 1).map((b) => [a, b]));
  const put = (p, x, y) => {
    p.x = Math.max(0, room.l + p.w, Math.min(width, room.r - p.w, x));
    p.y = Math.max(room.t + p.h, Math.min(room.b - p.h, y));
  };
  const over = (p, m) => ({ x: Math.min(p.x + p.w, m.r) - Math.max(p.x - p.w, m.l), y: Math.min(p.y + p.h, m.b) - Math.max(p.y - p.h, m.t) });
  const around = (p, gap) => ({ l: p.x - p.w, r: p.x + p.w, t: p.y - p.h - gap, b: p.y + p.h + gap });
  const mark = $('.table-wrap > .help-btn'), rim = mark.clientLeft > 2 ? mark.clientLeft : 0, m = onTable(mark.getBoundingClientRect(), T), help = { l: m.l + rim, r: m.r - rim, t: m.t + rim, b: m.b - rim };
  for (const p of seats) put(p, p.x, p.y);
  const packed = tight && S.you?.seat != null && all.length === 9 && seats.length === 8 && fitTightSeats(seats, width / 2, room, middle, help);
  for (let round = 0; !packed && round < (tight ? 24 : 10); round++) {
    // Aus der Tischmitte: links und rechts nach außen, oben nach oben, unten nach unten, in den Ecken auf dem kürzeren Weg
    for (const p of seats) for (const m of middle) {
      const { x, y } = over(p, m); if (x <= 0 || y <= 0) continue;
      if (Math.abs(p.ux) > .3 && (x <= y || Math.abs(p.uy) <= .3)) put(p, p.ux < 0 ? m.l - p.w : m.r + p.w, p.y); else put(p, p.x, p.uy < 0 ? m.t - p.h : m.b + p.h);
    }
    // Nachbarn rücken auf dem kürzeren Weg auseinander.
    for (const [a, b] of pairs) {
      const { x, y } = over(a, around(b, seatGap)); if (x <= 0 || y <= 0) continue;
      const dx = x < y ? (x + 2) / 2 * (a.x < b.x ? 1 : -1) : 0, dy = x < y ? 0 : (y + 2) / 2 * (a.y < b.y ? 1 : -1);
      put(a, a.x - dx, a.y - dy); put(b, b.x + dx, b.y + dy);
    }
    for (const p of seats) { const { x, y } = over(p, help); if (x > 0 && y > 0) put(p, x < y ? p.x - x : p.x, x < y ? p.y : p.y + y); }
  }
  for (const p of all) { p.el.style.left = `${p.x / width * 100}%`; p.el.style.top = `${p.y / height * 100}%`; }
  const clash = (p, m) => { const { x, y } = over(p, m); return x > 4 && y > 4; };
  return !pairs.some(([a, b]) => clash(a, around(b, tight ? 0 : 12))) && !seats.some((p) => middle.some((m) => clash(p, m)));
}

// Einsätze, Blind-Chips und Dealer-Puck an den gemessenen Panels ausrichten – ohne Überlappung mit Board, Pot,
// Text, Karten oder anderen Panels. Für jedes Teil gibt es mehrere Ausweichpositionen, die erste freie gewinnt.
function placeExtras(h) {
  const T = $('#table').getBoundingClientRect();
  const rel = (r) => onTable(r, T);
  const obstacles = tableMiddle(T);
  const addObs = (sel) => $$(sel).forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && getComputedStyle(e).display !== 'none') obstacles.push(rel(r)); });
  addObs('.seat .plate'); addObs('.seat-cards .card'); addObs('.empty-seat');
  // Der Gewinn über dem Schild steigt gerade erst auf. Es zählt, wo er ankommt.
  for (const e of $$('.seat .plate > .p-win')) { const p = e.offsetParent.getBoundingClientRect(); obstacles.push(rel(new DOMRect(p.x + e.offsetLeft, p.y + e.offsetTop, e.offsetWidth, e.offsetHeight))); }
  const pad = 3;
  // Wie viel eine Stelle verdecken würde: 0 = frei, unendlich = neben dem Tisch
  const hidden = (c, w, hh) => {
    const b = { l: c.x - w / 2 - pad, r: c.x + w / 2 + pad, t: c.y - hh / 2 - pad, b: c.y + hh / 2 + pad };
    if (b.l < 6 || b.t < 6 || b.r > T.width - 6 || b.b > T.height - 6) return Infinity;
    return obstacles.reduce((sum, o) => sum + Math.max(0, Math.min(b.r, o.r) - Math.max(b.l, o.l)) * Math.max(0, Math.min(b.b, o.b) - Math.max(b.t, o.t)), 0);
  };
  const take = (c, w, hh) => obstacles.push({ l: c.x - w / 2, r: c.x + w / 2, t: c.y - hh / 2, b: c.y + hh / 2 });
  const cx = T.width / 2, cy = T.height / 2;
  // Die erste freie Stelle, sonst die nächste freie auf dem Filz, sonst die, an der am wenigsten verdeckt wird
  const pick = (cands, w, hh) => {
    const cost = cands.map((c) => hidden(c, w, hh)), least = Math.min(...cost), best = cands[Math.max(0, cost.indexOf(least))];
    if (!least) return best;
    let near = null;
    for (let x = 20; x < T.width; x += 10) for (let y = 20; y < T.height; y += 10) {
      const away = Math.hypot(x - cands[0].x, y - cands[0].y);
      if (((x - cx) / (cx - 14)) ** 2 + ((y - cy) / (cy - 14)) ** 2 < 1 && (!near || away < near.away) && !hidden({ x, y }, w, hh)) near = { x, y, away };
    }
    return near || best;
  };
  const anchors = {}; // Platz → { px, py, ux, uy, e, bet }
  for (const plate of $$('.seat .plate')) {
    const seatEl = plate.closest('[data-seat]');
    if (getComputedStyle(seatEl).display === 'none') {
      // eigenes Panel am Handy ausgeblendet: Anker ist trotzdem sein Platz
      const px = (parseFloat(seatEl.style.left) / 100) * T.width, py = (parseFloat(seatEl.style.top) / 100) * T.height;
      const d = Math.hypot(px - cx, py - cy) || 1;
      anchors[seatEl.dataset.seat] = { px, py, ux: (px - cx) / d, uy: (py - cy) / d, hw: 10, hh: 10 };
      continue;
    }
    const r = rel(plate.getBoundingClientRect());
    const px = (r.l + r.r) / 2, py = (r.t + r.b) / 2;
    const d = Math.hypot(px - cx, py - cy) || 1;
    anchors[seatEl.dataset.seat] = { px, py, ux: (px - cx) / d, uy: (py - cy) / d, hw: (r.r - r.l) / 2, hh: (r.b - r.t) / 2 };
  }
  // Abstand vom Panel-Mittelpunkt bis zum Rand in Richtung Tischmitte
  const edge = (a) => Math.min(a.hw / Math.max(1e-3, Math.abs(a.ux)), a.hh / Math.max(1e-3, Math.abs(a.uy)));
  const inward = (a, w, hh, extra) => {
    const D = edge(a) + 10 + Math.abs(a.ux) * w / 2 + Math.abs(a.uy) * hh / 2 + extra;
    return { x: a.px - a.ux * D, y: a.py - a.uy * D };
  };
  const sideOf = (a, w, hh) => [
    { x: a.px, y: a.py - Math.sign(a.uy || 1) * (a.hh + hh / 2 + 8) },
    { x: a.px - Math.sign(a.ux || 1) * (a.hw + w / 2 + 8), y: a.py },
    { x: a.px + Math.sign(a.ux || 1) * 0, y: a.py + Math.sign(a.uy || 1) * (a.hh + hh / 2 + 8) },
    // Neben der inneren Ecke des Schilds, falls darunter schon der Pot liegt
    ...[1, -1].map((side) => ({ x: a.px + side * (a.hw + w / 2 + 8), y: a.py - Math.sign(a.uy || 1) * a.hh })),
  ];
  // 1. Einsätze
  for (const el of $$('#seats .bet')) {
    const a = anchors[el.dataset.bet]; if (!a) continue;
    const w = el.offsetWidth, hh = el.offsetHeight;
    const c = pick([0, 16, 34, 56, 80].map((x) => inward(a, w, hh, x)).concat(sideOf(a, w, hh)), w, hh);
    take(c, w, hh); a.bet = c;
    el.style.left = (c.x / T.width) * 100 + '%'; el.style.top = (c.y / T.height) * 100 + '%'; el.style.visibility = '';
  }
  // 2. Dealer neben dem Einsatz (oder wo er wäre)
  const nearBet = (a, s) => {
    const b = a.bet || inward(a, 60, 24, 0);
    const px = -a.uy, py = a.ux; // senkrecht zur Richtung zur Tischmitte
    const out = [];
    for (const k of [1, -1]) for (const dist of [48, 66, 86, 110, 140]) out.push({ x: b.x + px * dist * k, y: b.y + py * dist * k });
    out.push(inward(a, s, s, 0), inward(a, s, s, 30), ...sideOf(a, s, s));
    return out;
  };
  const dealer = $('#dealer');
  const a = h ? anchors[h.button] : null;
  if (a) {
    dealer.hidden = false;
    const s = dealer.offsetWidth || 26;
    const c = pick(nearBet(a, s), s, s);
    take(c, s, s);
    dealer.style.left = (c.x / T.width) * 100 + '%'; dealer.style.top = (c.y / T.height) * 100 + '%';
  } else dealer.hidden = true;
}
function blindMarker(hand, seat) {
  if (!hand || hand.done) return '';
  const role = seat === hand.bb ? 'BB' : seat === hand.sb ? 'SB' : null;
  if (!role) return '';
  const label = role === 'BB' ? 'Big Blind' : 'Small Blind';
  return `<abbr class="p-blind" data-blind="${role}" title="${label}">${role}</abbr>`;
}
const RING = 138.2; // Umfang des Timer-Rings (r = 22)
const ringSVG = '<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle class="ring-bg" cx="24" cy="24" r="22"/><circle class="ring-fg" cx="24" cy="24" r="22" stroke-dasharray="138.2" stroke-dashoffset="0"/></svg>';

// Ob die Runde zählt, hängt von den Mitspielern ab und kann sich mit jedem Stand ändern, das Bild dahinter nicht.
function renderRankNote() {
  const html = GameDesign.rankedHint('sr-only'), note = $('.table-wrap > [data-ranked]');
  if ((note?.outerHTML || '') === html) return;
  note?.remove();
  $('.table-wrap > .scene-backdrop').insertAdjacentHTML('afterend', html);
}
function render() {
  if (!S || S.code !== session?.code || !pokerTableVisible()) return;
  GameDesign.apply($('#game'), session.game);
  $('#game').classList.toggle('has-program', !!S.partyProgram);
  $('#game').toggleAttribute('data-waiting', !S.hand); // vor der ersten Hand
  $('#poker-program').hidden = !S.partyProgram;
  $('#poker-program').innerHTML = programBannerHTML(S);
  document.documentElement.style.setProperty('--program-h', $('#poker-program').offsetHeight + 'px');
  if (!$('.table-wrap > .scene-backdrop')) $('.table-wrap').insertAdjacentHTML('afterbegin', GameDesign.backdrop(session.game));
  renderRankNote();
  document.documentElement.style.setProperty('--topbar', $('.topbar').offsetHeight + 'px');
  $('#room-code').textContent = S.code;
  $('#nav-host').hidden = !S.you?.isHost;
  const h = S.hand;
  const b = S.blinds;
  const levels = b.mode !== 'off';
  GameDesign.head($('#meta'), I18n.html`<small>Blinds${levels ? I18n.html` · Level ${b.level}` : ''}</small>${amt(b.sb)} / ${amt(b.bb)}`,
    `${h ? I18n.html`Hand #${h.no} · ${I18n.language === 'en' && h.street === 'done' ? 'Hand complete' : STREET[h.street]}` : I18n.t('Noch keine Hand')}${S.frozen ? I18n.html(' · <b>Angehalten</b>') : S.paused ? I18n.html(' · <b>Pause</b>') : ''}${levels ? blindNote(b) : ''}`);
  const fb = $('#freeze-btn');
  fb.hidden = !S.you?.isHost || !S.started;
  fb.classList.toggle('btn-brass', !!S.frozen);
  fb.innerHTML = S.frozen ? I18n.html`${ICON.play}<span class="long">Weiterspielen</span>` : I18n.html`${ICON.pause}<span class="long">Alle anhalten</span>`;
  fb.title = S.frozen ? I18n.t('Weiterspielen') : I18n.content('Spiel für alle sofort anhalten', 'Pause the game for everyone now');
  fb.setAttribute('aria-label', fb.title);
  document.body.classList.toggle('frozen', !!S.frozen);
  artPoker();
  // Der Tisch füllt den Platz, den die Aktionsleiste lässt, und verteilt danach die Plätze.
  renderDock();
  document.documentElement.style.setProperty('--dock-h', $('#dock').offsetHeight + 'px');
  renderTable();
  placeSeats();
  announce($(h?.done ? '#felt-msg .big' : '#dock .turn-banner, #dock .act-row .waiting')?.textContent);
  if (panel) renderPanel();
  renderSeb();
  checkGifts();
  renderGamePause(S);
  syncPoker3D();
  startClocks();
}

// Nach dem Showdown: wie die Chancen auf jeder Straße standen (nur gezeigte Hände)
function afterOddsHTML(h) {
  if (!h.afterOdds || !prefs.odds) return '';
  const seats = Object.keys(h.afterOdds[0].odds);
  const streets = h.afterOdds.map((r) => STREET[r.street]).join(' → ');
  const rows = seats.map((s) => `<span>${esc(S.seats[s]?.name ?? '?')} ${h.afterOdds.map((r) => String(r.odds[s]).replace('.', ',')).join(' → ')} %</span>`).join(' · ');
  return I18n.html`<div class="sub after-odds"><small>Chancen ${streets}:</small> ${rows}</div>`;
}
// „Nächstes Level in 4:32 – 100/200“ (die Uhr zählt in tick() weiter)
function blindNote(b) {
  if (b.pending) return I18n.html` · <b>Ab nächster Hand ${amt(b.pending.sb)}/${amt(b.pending.bb)}</b>`;
  if (!b.next) return ` · ${I18n.t('höchstes Level')}`;
  const n = b.next;
  const when = n.handsLeft !== null ? (n.handsLeft === 1 ? I18n.t('in 1 Hand') : I18n.html`in ${n.handsLeft} Händen`)
    : I18n.html`in <span data-blindclock aria-live="off">${mmss(n.msLeft)}</span>${b.running ? '' : ` (${I18n.t('Uhr steht')})`}`;
  return I18n.html` · Nächstes Level ${when} – ${amt(n.sb)}/${amt(n.bb)}`;
}

/** Wie es zwischen den Händen weitergeht: als Text oder als Knopf. inDock: Der Knopf steht in der Aktionsleiste statt auf dem Filz. */
function betweenHands() {
  const h = S.hand, host = S.you?.isHost, inDock = matchMedia(h ? SMALL : FLAT).matches;
  if (S.frozen || (h && !h.done)) return {};
  if (!h) return host && S.seats.filter(Boolean).length >= 2 ? { inDock, button: I18n.html('<button class="btn btn-brass" data-do="start">Spiel starten</button>') } : {};
  const next = S.nextAt ? Math.max(0, Math.ceil((S.nextAt - gameNow(S)) / 1000)) : null, small = inDock ? '' : ' btn-sm';
  if (S.paused) return { text: I18n.t('Pause – der Host macht weiter') };
  if (next !== null) return { text: I18n.html`Nächste Hand in <span data-countdown>${next}</span> s` };
  if (S.partyProgram && S.partyProgram.status !== 'stopped') return { inDock, button: S.partyProgram.status === 'between' && host ? I18n.html`<button class="btn btn-brass${small}" data-program="next">Nächstes Programm-Spiel</button>` : I18n.html`<button class="btn${small}" data-program="stand">Abendwertung</button>` };
  if (host) return { inDock, button: I18n.html`<button class="btn btn-brass${small}" data-do="nextHand">Nächste Hand</button>` };
  return { text: S.settings.autoNext ? '' : I18n.t('Der Host startet die nächste Hand') };
}
function renderTable() {
  const h = S.hand;
  const compact = matchMedia(COMPACT).matches;
  const winning = new Set();
  const winners = new Map(); // Platz → gewonnener Betrag
  if (h?.done && h.result) {
    for (const p of h.result.pots) {
      (p.cards || []).forEach((c) => winning.add(c));
      for (const w of p.winners) winners.set(w, (winners.get(w) || 0) + Math.floor(p.amount / p.winners.length));
    }
  }
  const justDone = !!(h?.done && !(prevS?.hand?.done && prevS.hand.no === h.no));
  const big = bigWin(h);

  // Pot: Main Pot und Side Pots als eigene Panels
  const pots = h && !h.done ? h.pots.filter((p) => p > 0) : [];
  const onTable = h && !h.done ? S.seats.reduce((a, x) => a + (x?.bet || 0), 0) : 0;
  const total = pots.reduce((a, p) => a + p, 0) + onTable;
  // Großer Pot in der Mitte; Side Pots (wenn es welche gibt) klein daneben
  $('#pot').innerHTML = total ? I18n.html`<div class="pot-box main">${chipStack(total, 5)}<span class="pot-text"><small>${onTable && pots.length ? I18n.t('Pot mit Einsätzen') : 'Pot'}</small><b>${amt(total)}</b></span></div>`
    + (pots.length > 1 ? pots.map((p, i) => `<div class="pot-box side">${chipStack(p, 2)}<span class="pot-text"><small>${i ? 'Side Pot' + (pots.length > 2 ? ' ' + i : '') : 'Main Pot'}</small><b>${amt(p)}</b></span></div>`).join('') : '') : '';

  // Board
  const board = h?.board || [];
  const prevBoard = prevS?.hand?.no === h?.no ? prevS?.hand?.board || [] : [];
  let html = '';
  for (let i = 0; i < 5; i++) {
    const c = board[i];
    if (c) html += cardHTML(c, `${i >= prevBoard.length ? 'deal' : ''} ${h.done && winning.size ? (winning.has(c) ? I18n.html`win ${justDone ? 'glow' : ''}` : 'dim') : ''}`);
    else html += '<div class="slot" aria-hidden="true"></div>';
  }
  $('#board').innerHTML = html;

  // Nachricht auf dem Filz
  const step = betweenHands();
  let msg = '';
  if (S.frozen) {
    msg = I18n.html`<div class="big">${ICON.pause} Angehalten</div><div class="sub">${S.you?.isHost ? I18n.html('Mit <b>Weiterspielen</b> oben geht es genau hier weiter.') : I18n.content('Der Host hat das Spiel angehalten. Gleich geht es weiter.', 'The host has paused the game. It will continue shortly.')}</div>`;
  } else if (!h || (!S.started && !h)) {
    const seated = S.seats.filter(Boolean).length;
    msg = S.you?.isHost
      ? `<div class="big">${seated < 2 ? I18n.content('Warte auf Mitspieler', 'Waiting for players') : I18n.content('Alle da?', 'Everyone here?')}</div><div class="sub">${seated < 2 ? I18n.content('Teil den Link oben – sobald 2 sitzen, kannst du starten.', 'Share the link at the top – you can start once 2 are seated.') : step.inDock ? '' : step.button}</div>`
      : I18n.html`<div class="big">Gleich geht’s los</div><div class="sub">Der Host startet das Spiel.</div>`;
  } else if (h.done && h.result) {
    const lines = h.result.pots.map((p, i) => `<div class="${i ? 'sub' : 'big'}">${esc(p.names.join(' & '))} ${I18n.language === 'en' ? (p.winners.length > 1 ? 'share' : 'wins') : (p.winners.length > 1 ? 'teilen sich' : 'gewinnt')} ${amt(p.amount)}${p.hand ? I18n.html` mit ${esc(handText(p.hand))}` : ''}</div>`);
    const sub = step.text || (step.inDock ? '' : step.button);
    msg = lines.join('') + afterOddsHTML(h) + (sub ? `<div class="sub" style="margin-top:6px">${sub}</div>` : '');
  } else if (!h.done && S.paused) {
    msg = I18n.html('<div class="sub">Pause nach dieser Hand</div>');
  }
  $('#felt-msg').innerHTML = msg;

  // Plätze
  const mySeat = S.you?.seat;
  const iAmSeated = mySeat !== null && mySeat !== undefined;
  const seatedCount = S.seats.filter(Boolean).length;
  let seatsHTML = '';
  for (const i of seatList().sort((a, b) => a - b)) {
    const s = S.seats[i];
    if (!s) {
      seatsHTML += `<div class="empty-seat" data-place="${i}">${!iAmSeated && seatedCount < S.settings.maxPlayers ? I18n.html`<button class="sit-btn" data-sit="${i}" aria-label="Hier sitzen" ${S.you?.sitLocked ? `disabled title="${I18n.t('Du setzt noch eine Hand aus')}"` : ''}><span class="plus" aria-hidden="true">+</span><span class="long">Hier sitzen</span></button>` : '<div class="empty-dot"></div>'}</div>`;
      continue;
    }
    const turn = h && !h.done && h.toAct === i;
    const showing = s.cards && s.cards[0] !== '??' && i !== mySeat;
    const won = winners.get(i);
    const prev = prevS?.seats?.[i];
    const fx = (k) => (prev && prev.id === s.id && prev[k] !== s[k] ? 'fx' : '');
    const cls = ['seat', showing && 'showing', turn && 'turn', i === mySeat && 'me', s.folded && 'folded',
      (s.sittingOut || s.busted) && !s.inHand && 'out', s.sittingOut && 'break', !s.connected && 'is-offline',
      s.allIn && 'allin', won && 'winner', won && justDone && 'shine'].filter(Boolean).join(' ');
    let cards = '';
    // Eigene Karten am eigenen Platz nur auf Wunsch (unter „Ich“) – sonst stehen sie unten in der Aktionsleiste
    if (s.cards && (i !== mySeat || prefs.seatCards)) {
      cards = s.cards.map((c) => cardHTML(c, s.folded ? 'dim' : h.done && winning.size ? (winning.has(c) ? 'win' : '') : '')).join('');
    }
    // Anstupsen: am Panel dessen, der gerade dran ist
    const nudge = turn && iAmSeated && i !== mySeat && S.settings.nudge && !S.frozen
      ? I18n.html`<button class="nudge-btn" data-nudge="${s.id}" title="${esc(s.name)} anstupsen" aria-label="${esc(s.name)} anstupsen">👉</button>` : '';
    // Status: immer Symbol bzw. Text, nie nur Farbe
    let status = '';
    if (won) status = I18n.html('<span class="plaque status gold">★ Gewinnt</span>');
    else if (s.allIn) status = I18n.html`<span class="plaque status red ${fx('allIn')}">All-in</span>`;
    else if (!s.connected) status = I18n.html`<span class="plaque status ${fx('connected')}">${ICON.offline}offline</span>`;
    else if (s.sittingOut) status = I18n.html`<span class="plaque status blue ${fx('sittingOut')}" title="${I18n.t(h && !h.done && s.inHand && !s.folded ? 'Macht ab der nächsten Hand Pause' : 'Macht Pause')}">${ICON.pause}Pause</span>`;
    else if (s.folded) status = I18n.html`<span class="plaque status ${fx('folded')}">Fold</span>`;
    else if (s.busted) status = I18n.html('<span class="plaque status">pleite</span>');
    // Letzte Aktion auf dem Schild: Check/Call neutral, Bet/Raise Gold (All-in steht schon als Status da)
    let act = '';
    if (h && !h.done && !s.folded && !s.allIn && ['Check', 'Call', 'Bet', 'Raise'].includes(s.lastAction)) {
      act = `<span class="plaque act ${['Bet', 'Raise'].includes(s.lastAction) ? 'gold' : ''} ${fx('lastAction')}">${esc(s.lastAction)}</span>`;
    }
    const win = won ? `<span class="p-win ${justDone ? 'pop' : ''} ${big ? 'big' : ''}">+${amt(won)}</span>` : '', inPlate = compact || showing; // sonst groß über dem Schild; dort liegen aufgedeckte Karten, und am Handy ist kein Platz
    const handName = h?.done && h.result?.hands?.[i] ? `<div class="p-hand">${esc(handText(h.result.hands[i]))}</div>` : '';
    const turnText = turn ? `<span class="p-turn"><span class="p-turn-label">${I18n.content('Am Zug', 'To act')}</span></span>` : '';
    const self = i === mySeat ? `<span>${I18n.content('Du', 'You')}</span>` : '';
    const seatNumber = i + 1, seatLabel = I18n.content('Sitzplatz', 'Seat');
    seatsHTML += `<div class="${cls}" data-seat="${i}" data-place="${i}">
      <div class="seat-cards">${cards}</div>
      <div class="plate">
        <div class="av-wrap">${ringSVG}<div class="avatar">${avatarHTML(s)}</div></div>
        <div class="p-info">
          <div class="p-heading">
            <div class="p-name"><span>${esc(s.name)}</span>${typeof botBadgeHTML==='function'?botBadgeHTML(S,s.id):''}${s.isHost ? I18n.html`${ICON.crown}<span class="sr-only">(Host)</span>` : ''}</div>
            <div class="p-notes" ${h && !h.done ? 'data-live' : ''}>${turnText}${status}${act}${self}</div>
          </div>
          <div class="p-stack-line"><div class="p-stack"><span class="chip c5" aria-hidden="true"></span>${amt(s.stack)}</div>${inPlate ? win : ''}${blindMarker(h, i)}</div>
          ${compact && s.bet > 0 ? I18n.html`<div class="p-bet" aria-label="Einsatz ${amt(s.bet)}"><span aria-hidden="true">↳ </span>${amt(s.bet)}</div>` : ''}
          ${handName}
        </div>
        <span class="p-seat-no" data-seat-number="${seatNumber}" title="${seatLabel} ${seatNumber}"><span class="sr-only">${seatLabel} </span>${seatNumber}</span>
        ${nudge}
        ${inPlate ? '' : win}
      </div>
    </div>`;
    // Am Handy steht der Einsatz im Namensschild – auf dem kleinen Tisch ist kein Platz für eigene Chips
    if (s.bet > 0 && !compact) seatsHTML += `<div class="bet" style="visibility:hidden" data-bet="${i}">${chipStack(s.bet, 3)}${amt(s.bet)}</div>`;
  }
  $('#seats').innerHTML = seatsHTML;
}

/** Die Meldung unter den Karten endet vor den Schildern und Karten links und rechts davon. */
function fitMessage() {
  const msg = $('#felt-msg'), T = $('#table').getBoundingClientRect(), center = T.left + T.width / 2;
  if (!msg.firstElementChild) return;
  const beside = $$('.seat .plate, .seat-cards .card, .empty-seat').map((e) => e.getBoundingClientRect()).filter((r) => r.width && (r.right < center || r.left > center));
  // Schmaler heißt höher und damit vielleicht neben einem weiteren Schild
  for (let round = 0; round < 3; round++) {
    const m = msg.getBoundingClientRect(), room = 2 * Math.min(...beside.filter((r) => r.top < m.bottom && r.bottom > m.top).map((r) => (r.right < center ? center - r.right : r.left - center))) - 12;
    if (m.width <= room) return;
    msg.style.maxWidth = `${Math.max(120, Math.floor(room))}px`;
  }
}
/** Plätze, Einsätze und Dealer-Puck verteilen, ohne sie neu zu zeichnen: nach jedem Stand und wenn nur der Tisch größer oder kleiner wird, etwa durch die Wertung am Handende */
function placeSeats() {
  if (!S || !pokerTableVisible() || !$('#seats').children.length) return;
  const game = $('#game'), message = $('#felt-msg');
  // Erst die Schilder, dann die Meldung dazwischen. Mit anderen Zeilen liegen auch Karten und Pot woanders, deshalb noch einmal.
  const settle = () => { message.style.maxWidth = ''; spreadSeats(false); fitMessage(); return spreadSeats(true); };
  message.style.maxWidth = ''; game.removeAttribute('data-crowded');
  // Zu wenig Höhe für die Mitspieler am Handy: flache Schilder ohne Bild, damit Name und Chips von allen zu lesen sind
  if (!game.classList.contains('poker-3d-live') && !settle() && matchMedia(COMPACT).matches) { game.setAttribute('data-crowded', ''); settle(); }
  // Der Dealer-Puck bleibt dasselbe Element und gleitet deshalb.
  placeExtras(S.hand && S.seats[S.hand.button] ? S.hand : null);
}

function renderDock() {
  const dock = $('#dock');
  const h = S.hand;
  const mySeat = S.you?.seat;
  const step = betweenHands(), nextStep = step.inDock ? step.button : '';
  if (mySeat === null || mySeat === undefined) {
    const you = S.you;
    let right = '<div></div>';
    let note = I18n.html('Du schaust zu. Klick auf <b>Hier sitzen</b>, um mitzuspielen.');
    if (you?.lastSeat !== null && you?.lastSeat !== undefined) {
      // Nach dem Aufstehen: eine Hand aussetzen, dann wieder rein
      const free = S.seats.filter(Boolean).length < S.settings.maxPlayers;
      note = I18n.t(you.sitLocked ? 'Du setzt eine Hand aus. Sobald die nächste Hand läuft, kannst du wieder einsteigen.' : 'Du schaust zu.');
      if (free) {
        const label = I18n.t(you.sitLocked || (h && !h.done) ? 'Wieder einsteigen ab nächster Hand' : 'Wieder einsteigen');
        right = `<div class="actions"><div class="act-row"><button class="btn btn-brass" data-do="rejoin" ${you.sitLocked ? 'disabled aria-describedby="lock-note"' : ''}>${label}</button></div></div>`;
      }
    }
    if (nextStep) right = right.includes('act-row') ? right.replace('<div class="act-row">', (row) => row + nextStep) : `<div class="actions"><div class="act-row">${nextStep}</div></div>`;
    dock.innerHTML = `<div class="mine">${handsBtn()}<div class="waiting" id="lock-note">${note}</div></div>${right}`;
    return;
  }
  const me = S.seats[mySeat];
  const myCards = me.cards && me.cards[0] !== '??' ? me.cards : null;
  const foldedMine = !!(myCards && me.folded); // nach dem Fold weiter sichtbar, abgedunkelt
  const winning = new Set();
  if (h?.done) h.result?.pots.forEach((p) => (p.cards || []).forEach((c) => winning.add(c)));
  const fresh = prevS?.hand?.no !== h?.no;
  const cardsHTML = myCards ? myCards.map((c) => cardHTML(c, `${fresh ? 'deal' : ''} ${winning.has(c) ? 'win' : ''} ${foldedMine ? 'dim' : ''}`)).join('')
    + (foldedMine ? I18n.html('<span class="folded-tag">gefoldet</span>') : '') : '';
  let chances = '';
  if (prefs.odds && S.odds && S.strengthCat !== null && h && !h.done && h.street !== 'river') {
    const better = HANDS.filter(([cat]) => cat > S.strengthCat && S.odds[cat] >= 1).sort((a, b) => S.odds[b[0]] - S.odds[a[0]]).slice(0, 2);
    if (better.length) chances = I18n.html`<span class="odds-bars" aria-label="Chancen bis zum River">${better.map(([cat, name, en]) => oddsBar(I18n.content(name, en), S.odds[cat])).join('')}</span>`;
  }
  const showName = prefs.strength && S.strength;
  const strength = myCards && !foldedMine && (showName || chances) ? I18n.html`<button class="strength" data-panel-open="hands" title="Alle Pokerhände und deine Chancen"><span>${showName ? esc(handText(S.strength)) : I18n.t('Deine Chancen')}</span><small>${I18n.language === 'en' && h.street === 'done' ? 'Hand complete' : STREET[h.street]}</small>${chances}</button>` : '';
  const myChips = `<span class="me-chips"><span class="chip c5" aria-hidden="true"></span>${amt(me.stack)}${blindMarker(h, mySeat)}</span>`;
  const left = `<div class="mine">${handsBtn()}<div class="cards ${foldedMine ? 'is-folded' : ''}">${cardsHTML}</div><div class="mine-info">${strength}${myChips}</div></div>`;

  let right = '';
  const L = S.legal;
  if (L) {
    const key = `${h.no}:${h.street}:${h.currentBet}`;
    if (raiseKey !== key) { raiseKey = key; raiseValue = L.minTo; }
    raiseValue = Math.min(L.maxTo, Math.max(L.minTo, raiseValue));
    const kb = (k) => (prefs.keys ? `<kbd>${k}</kbd>` : '');
    const callInner = L.canCheck
      ? I18n.html`<span class="amt">Check</span><small>kostet nichts ${kb('C')}</small>`
      : `<small>${L.toCall >= me.stack ? 'All-in' : 'Call'} ${kb('C')}</small><span class="amt">${amt(L.toCall)}</span>`;
    const clock = S.hand.turnTime ? I18n.html('<div class="my-clock" data-myclock><b>–</b><small>Sek.</small></div>') : '';
    right = I18n.html`<div class="turn-banner">Du bist dran</div>
    <div class="actions">
      ${L.canRaise && L.maxTo > L.minTo ? I18n.html`<div class="raise-box">
        <div class="presets">
          <button class="btn btn-sm" data-preset="0.5">½ Pot</button>
          <button class="btn btn-sm" data-preset="0.75">¾ Pot</button>
          <button class="btn btn-sm" data-preset="1">Pot</button>
          <button class="btn btn-sm" data-preset="all">${L.potLimit && L.maxTo < L.stackTo ? 'Max (Pot)' : 'All-in'}</button>
        </div>
        <div class="raise-line">
          <input type="range" id="raise-range" min="${L.minTo}" max="${L.maxTo}" step="${Math.max(1, Math.floor(S.settings.smallBlind))}" value="${raiseValue}" aria-label="Betrag">
          <input type="number" id="raise-num" min="${L.minTo}" max="${L.maxTo}" value="${raiseValue}" aria-label="Betrag eingeben">
        </div>
      </div>` : ''}
      <div class="act-row act-main">
        ${clock}
        <button class="btn btn-outline-red" data-act="fold" ${L.canCheck ? `title="${I18n.t('Du könntest auch checken')}"` : ''}><span class="amt">Fold</span><small>${I18n.t(L.canCheck ? 'statt Check' : 'aussteigen')} ${kb('F')}</small></button>
        <button class="btn" data-act="${L.canCheck ? 'check' : 'call'}">${callInner}</button>
        ${L.canRaise ? `<button class="btn btn-brass" data-act="raise" id="raise-btn">${raiseInner(raiseValue)}</button>` : ''}
      </div>
    </div>`;
  } else {
    const parts = nextStep ? [nextStep] : [];
    if (S.frozen) parts.push(I18n.html`<span class="waiting"><b>${ICON.pause} Angehalten</b> – warte auf den Host</span>`);
    else if (me.sittingOut) parts.push(I18n.html`<span class="waiting break-note">${ICON.pause} ${I18n.t(h && !h.done && me.inHand && !me.folded ? 'Du machst Pause ab der nächsten Hand' : 'Du machst Pause und bekommst keine Karten')}</span>`);
    else if (h && !h.done && h.toAct >= 0) {
      const who = S.seats[h.toAct];
      parts.push(I18n.html`<span class="waiting">${me.folded ? `${I18n.t('Du bist raus.')} ` : ''}<b>${esc(who?.name)}</b> ist dran …</span>`);
    } else if (h?.done && !nextStep) {
      parts.push(I18n.html('<span class="waiting">Hand vorbei</span>'));
    }
    if (S.canShow) parts.push(I18n.html('<button class="btn btn-brass" data-do="show">Karten zeigen</button>'));
    if (me.busted && !(h && !h.done && me.inHand && !me.folded)) {
      parts.push(S.settings.rebuy === 'off' ? I18n.html('<span class="waiting">Keine Chips mehr</span>') : I18n.html`<button class="btn btn-brass" data-do="rebuy">Nachkaufen (${amt(S.settings.startStack)})</button>`);
    }
    parts.push(me.sittingOut ? I18n.html('<button class="btn btn-brass" data-do="back">Bin wieder da</button>') : I18n.html`<button class="btn" data-do="sitout" title="Du bekommst keine Karten, bis du zurück bist">${ICON.pause}<span><span class="long">Ich mache </span>Pause</span></button>`);
    if (me.leaving) parts.push(I18n.html('<span class="waiting">Du stehst nach der Hand auf</span>'), I18n.html('<button class="btn btn-ghost" data-do="stand">Doch sitzen bleiben</button>'));
    else parts.push(`<button class="btn btn-ghost" data-do="stand">${I18n.t(h && !h.done && me.inHand ? 'Nach der Hand aufstehen' : 'Aufstehen')}</button>`);
    right = `<div class="actions">${preActionsHTML(me)}<div class="act-row">${parts.join('')}</div></div>`;
  }
  dock.innerHTML = left + right;
}
// Vorab-Aktionen: gelten nur für die Karten, die man gerade hält – mit der nächsten Hand ist alles zurückgesetzt
const PRE = [['checkfold', 'Check/Fold'], ['check', 'Check'], ['callany', 'Call beliebig'], ['fold', 'Fold']];
function preActionsHTML(me) {
  const h = S.hand;
  if (!h || h.done || S.frozen || !me.inHand || me.folded || me.allIn) return '';
  const pre = S.you.pre;
  const canCheck = h.currentBet <= me.bet;
  const btns = PRE.map(([k, l]) => {
    const off = k === 'check' && !canCheck && pre !== 'check';
    return `<button class="btn btn-sm pre-btn" data-pre="${k}" aria-pressed="${pre === k}" ${off ? `disabled title="${I18n.t('Es wurde gesetzt – Check geht nicht')}"` : ''}>${I18n.t(l)}</button>`;
  }).join('');
  const label = I18n.t(PRE.find(([k]) => k === pre)?.[1] || '');
  const info = pre ? I18n.html`<span class="pre-active">Automatisch: <b>${label}</b></span>`
    : S.you.preNote ? `<span class="pre-note" role="status">${esc(S.you.preNote)}</span>` : I18n.html('<span class="pre-hint">Vorab für diese Hand:</span>');
  return I18n.html`<div class="pre-row ${pre ? 'on' : ''}" role="group" aria-label="Vorab-Aktion für diese Hand">${info}${btns}</div>`;
}
function raiseInner(v) {
  const L = S.legal;
  const val = Math.min(L.maxTo, Math.max(L.minTo, v));
  return `<small>${L.isBet ? 'Bet' : I18n.t('Raise auf')}${val === L.maxTo ? (L.potLimit && L.maxTo < L.stackTo ? ' · Pot-Limit' : ' · All-in') : ''} ${prefs.keys ? I18n.html('<kbd>R</kbd>') : ''}</small><span class="amt">${amt(val)}</span>`;
}

// Timer und Countdown laufen ohne komplettes Neuzeichnen
let clockFrame = null;
function pokerTableVisible() {
  return !!session && !parked && $('#game-root')?.hidden === false && $('#game')?.hidden === false;
}
// Elemente mit laufender Zeit. Nur render() und redrawDock() bauen sie neu auf, deshalb müssen sie nicht in jedem Bild gesucht werden.
const clocks = { seat: null, ring: null, blind: null, mine: null, next: null };
function findClocks() {
  clocks.seat = $('.seat.turn'); clocks.ring = clocks.seat?.querySelector('.ring-fg');
  clocks.blind = $('[data-blindclock]'); clocks.mine = $('[data-myclock]'); clocks.next = $('[data-countdown]');
}
function startClocks() {
  findClocks();
  clockFrame ??= requestAnimationFrame(tick);
}
/** Nur die Aktionsleiste neu zeichnen, etwa nach der Wahl eines Einsatzes. Ihre Uhr ist danach ein neues Element. */
function redrawDock() { renderDock(); startClocks(); }
// Restzeit des laufenden Zugs in ms: angehalten steht sie, ohne Zeitlimit gibt es keine
const turnLeft = () => (S.frozen && S.hand.frozenLeft != null ? S.hand.frozenLeft : S.hand.deadline ? S.hand.deadline - gameNow(S) : null);
function tick() {
  clockFrame = null;
  if (!S || !pokerTableVisible()) return;
  const { seat, ring, blind, mine, next } = clocks, h = S.hand, left = h && !h.done ? turnLeft() : null, put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  if (ring) {
    if (left !== null && h.turnTime) {
      ring.style.strokeDashoffset = String(RING * (1 - Math.max(0, Math.min(1, left / (Math.max(1, h.turnTime) * 1000)))));
      seat.classList.toggle('low', left < 8000);
    } else ring.style.strokeDashoffset = '0'; // ohne Zeitlimit: voller Ring
  }
  if (blind && S.blinds?.running && S.blinds.next?.msLeft != null) put(blind, mmss(S.blinds.next.msLeft - (gameNow(S) - S.now)));
  if (mine && S.legal && left !== null) {
    put(mine.firstChild, String(Math.max(0, Math.ceil(left / 1000))));
    mine.classList.toggle('low', left < 8000);
  }
  if (next && S.nextAt) put(next, String(Math.max(0, Math.ceil((S.nextAt - gameNow(S)) / 1000))));
  // Nächstes Bild nur, solange eine Uhr läuft. Angehalten oder ohne Zeitlimit reicht das eine Bild nach render().
  if (left !== null && !S.frozen && (ring || mine) || blind && S.blinds?.running || next && S.nextAt) clockFrame = requestAnimationFrame(tick);
}

// Töne und Hinweise bei Zustandswechseln
function cues(a, b) {
  if (!b?.hand) return;
  const mine = b.you?.seat;
  const wasMyTurn = a?.hand && !a.hand.done && a.hand.toAct === mine && a.hand.no === b.hand.no && a.hand.street === b.hand.street && a.hand.currentBet === b.hand.currentBet;
  const xp = pokerXp?.enter(b) ? pokerXp : null;
  if (b.legal && !wasMyTurn) {
    if (xp) xp.turn(); else sounds.turn();
    if (document.hidden) { blinkTitle(true); notifyTurn(); }
  }
  if (!b.legal) blinkTitle(false);
  // Neue Hand: mischen; neue Karten in der Mitte: Karten legen
  if (xp) xp.sounds(a, b, { mine, big: bigWin(b.hand) });
  else if (a?.hand && a.hand.no !== b.hand.no) sfx('shuffle');
  else if (a?.hand?.no === b.hand.no && (b.hand.board?.length || 0) > (a.hand.board?.length || 0)) sfx('card');
  const betsBefore = a?.hand && !a.hand.done ? a.hand.bets : 0;
  if (!xp && b.hand.bets > betsBefore) sounds.chips();
  if (a?.hand && b.you?.seat != null && b.hand.done && !(a.hand.done && a.hand.no === b.hand.no)) {
    const big = bigWin(b.hand);
    if (xp) { /* Töne kamen aus dem Erlebnis-Modul */ } else if (b.hand.result?.pots.some((p) => p.winners.includes(mine))) (big ? sounds.bigWin : sounds.win)(); else sounds.chips();
    const winners = [...new Set(b.hand.result?.pots.flatMap((p) => p.winners) || [])];
    // Erst nachdem die Chips in der Mitte angekommen sind
    setTimeout(() => winners.forEach((w) => chipRain(w, big)), 450);
  }
}

// Tab-Titel blinkt, solange man im Hintergrund dran ist
let blinkTimer = null;
function blinkTitle(on) {
  clearInterval(blinkTimer); blinkTimer = null;
  document.title = 'Spieleabend';
  if (!on) return;
  let k = 0;
  blinkTimer = setInterval(() => { document.title = k++ % 2 ? 'Spieleabend' : I18n.t('● Du bist dran – Spieleabend'); }, 900);
}
function notifyTurn() {
  if (!prefs.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const n = new Notification('Spieleabend', { body: I18n.t('Du bist dran!'), tag: 'poker-turn', silent: true });
    n.onclick = () => { window.focus(); n.close(); };
  } catch { /* manche Handys erlauben das nur mit Service Worker */ }
}

// Großer Gewinn: Pot ab 50 Big Blinds oder Hand ab Full House
const FULL_HOUSE = 6;
function bigWin(h) {
  if (!h?.done || !h.result) return false;
  const bb = S?.settings?.bigBlind || 100;
  return h.result.pots.some((p) => p.amount >= 50 * bb || (HANDS.find(([, name]) => name === p.hand)?.[0] ?? -1) >= FULL_HOUSE);
}
// Chips regnen auf das Gewinner-Panel (nur CSS-Animation, nichts Externes)
function chipRain(seat, big) {
  if (motionOff()) return;
  let plate = $(`.seat[data-seat="${seat}"] .plate`);
  if (!plate?.offsetParent) plate = seat === S?.you?.seat ? $('#dock .cards') : null; // eigener Platz am Handy ausgeblendet
  if (!plate) return;
  const r = plate.getBoundingClientRect();
  const box = document.createElement('div');
  box.className = 'chip-rain' + (big ? ' big' : '');
  box.style.left = r.left + 'px'; box.style.top = r.top + 'px'; box.style.width = r.width + 'px'; box.style.height = r.height + 'px';
  const colors = ['c1', 'c2', 'c3', 'c4', 'c5'];
  const n = big ? 26 : 12;
  for (let k = 0; k < n; k++) {
    const c = document.createElement('span');
    c.className = 'chip ' + colors[k % colors.length];
    c.style.left = Math.round(Math.random() * 100) + '%';
    c.style.animationDelay = Math.round(Math.random() * (big ? 700 : 350)) + 'ms';
    box.appendChild(c);
  }
  document.body.appendChild(box);
  setTimeout(() => box.remove(), big ? 2000 : 1500);
}

// ---------- Chips verschenken ----------
const seenGifts = new Set();
async function giftDialog(id) {
  const name = playerName(id);
  const amount = await ask(() => ({
    title: I18n.html`${name} Chips schenken`, text: I18n.html`Nur Spielgeld. ${name} muss zustimmen, das Angebot gilt 60 Sekunden.`, ok: I18n.t('Weiter'),
    input: { type: 'number', value: Math.min(1000, S.standings.find((p) => p.id === S.you?.id)?.chips || 0), label: I18n.content('Wie viele Chips?', 'How many chips?') },
  }));
  if (amount === false) return;
  const message = await ask(() => ({
    title: I18n.content('Nachricht dazu?', 'Add a message?'), text: I18n.content('Optional, höchstens 100 Zeichen.', 'Optional, up to 100 characters.'), ok: I18n.t('Senden'), cancel: I18n.content('Ohne Nachricht', 'No message'), cancelValue: '',
    input: { value: '', label: I18n.content('Nachricht', 'Message'), maxLength: 100, placeholder: I18n.content('z. B. Für die nächste Runde', 'e.g. For the next round') },
  }));
  if (message === false) return;
  send('gift', { id, amount: Number(amount), message }).then((r) => r?.ok && toast(I18n.html`Angebot an ${name} geschickt`));
}
// Neues Angebot für mich: einmal als Dialog zeigen (Esc = später, bleibt unter „Stand“ sichtbar)
async function checkGifts() {
  const g = (S.you?.giftsIn || []).find((x) => !seenGifts.has(x.id));
  if (!g || $('#dlg').open) return;
  seenGifts.add(g.id);
  const r = await ask(() => ({
    title: I18n.html`${g.from} möchte dir ${amt(g.amount)} Chips schenken`, text: g.message ? `„${g.message}“` : I18n.content('Ohne Nachricht.', 'No message.'),
    ok: I18n.content('Annehmen', 'Accept'), cancel: I18n.content('Ablehnen', 'Decline'), cancelValue: 'no',
  }));
  if (r === true) send('giftAnswer', { id: g.id, accept: true }).then((x) => x?.ok && toast('Angenommen 🎁'));
  else if (r === 'no') send('giftAnswer', { id: g.id, accept: false });
  else if (!panel) toast('Das Angebot findest du unter „Stand“');
}

// ---------- Anstupsen ----------
let nudgeTimer = null;
const nudgeNotice = $('#nudge');

function hideNudge() {
  clearTimeout(nudgeTimer);
  nudgeTimer = null;
  nudgeNotice.hidden = true;
}
$('#nudge-close').addEventListener('click', hideNudge);

function showNudge({ from, text }) {
  nudgeNotice.hidden = false;
  nudgeNotice.querySelector('b').textContent = messageText({ text });
  nudgeNotice.querySelector('small').textContent = from ? I18n.html`${from} stupst dich an` : I18n.t('Du bist dran');
  nudgeNotice.classList.remove('go');
  void nudgeNotice.offsetWidth;
  nudgeNotice.classList.add('go');
  sounds.nudge();
  try { navigator.vibrate?.([120, 80, 120]); } catch { /* egal */ }
  if (document.hidden) { blinkTitle(true); notifyTurn(); }
  clearTimeout(nudgeTimer);
  nudgeTimer = setTimeout(hideNudge, 3500);
}

// Einsätze fliegen in die Mitte, Pots fliegen zum Gewinner
function showReaction(seat, id, text) {
  const el = seat !== null && seat !== undefined ? $(`.seat[data-seat="${seat}"]`) : null;
  if (!el) { const who = S?.standings.find((p) => p.id === id); toast(`${who?.name || I18n.content('Jemand', 'Someone')}: ${text}`); return; }
  const b = document.createElement('div');
  b.className = 'reaction'; b.textContent = I18n.t(text); // feste Auswahl (REACTIONS)
  b.style.left = el.style.left; b.style.top = el.style.top;
  $('#seats').appendChild(b);
  setTimeout(() => b.remove(), 2700);
}

// ---------- Easter Egg „Waiting for Sebastian“ ----------
// Der Server schickt in S.sebs, wer gerade als „Sebastian“ Pause macht. Hier nur Anzeige, kein Spielzustand.
const SEB_JOKES = [
  'Er kommt bestimmt gleich raus. Bestimmt.',
  'Tag 37: Sebastian ist immer noch verschwunden.',
  'Vielleicht kommt er nach 18:00 Uhr raus.',
  'Die nächste Jahreszeit beginnt bald …',
  'Sebastian.exe reagiert nicht.',
  'Wir haben mittlerweile den Winter erreicht.',
];
// Pixel-Art: Farmer wartet vor Sebastians Zimmertür, Uhr dreht, Zzz steigt auf
const SEB_SCENE = I18n.html`<svg class="seb-scene" viewBox="0 0 80 46" shape-rendering="crispEdges" aria-hidden="true">
  <rect width="80" height="34" fill="#5b4030"/>
  <g fill="#4e3627"><rect y="8" width="80" height="1"/><rect y="17" width="80" height="1"/><rect y="26" width="80" height="1"/></g>
  <rect y="31" width="80" height="3" fill="#3b2619"/>
  <rect y="34" width="80" height="12" fill="#8a6a45"/>
  <g fill="#7a5c3a"><rect y="38" width="80" height="1"/><rect y="42" width="80" height="1"/><rect x="18" y="34" width="1" height="4"/><rect x="52" y="38" width="1" height="4"/><rect x="34" y="42" width="1" height="4"/></g>
  <!-- Fenster mit Nachthimmel -->
  <rect x="5" y="9" width="12" height="11" fill="#3b2619"/><rect x="6" y="10" width="10" height="9" fill="#1d2a4d"/>
  <rect x="10" y="10" width="1" height="9" fill="#3b2619"/><rect x="6" y="14" width="10" height="1" fill="#3b2619"/>
  <rect x="13" y="11" width="2" height="2" fill="#f4e7a1"/><rect x="7" y="16" width="1" height="1" fill="#f4e7a1"/>
  <!-- Wanduhr -->
  <rect x="23" y="5" width="9" height="9" fill="#3b2619"/><rect x="24" y="6" width="7" height="7" fill="#f3ead2"/>
  <rect x="27" y="6" width="1" height="1" fill="#3b2619"/><rect x="27" y="12" width="1" height="1" fill="#3b2619"/><rect x="24" y="9" width="1" height="1" fill="#3b2619"/><rect x="30" y="9" width="1" height="1" fill="#3b2619"/>
  <g class="seb-hand-h"><rect x="27" y="8" width="1" height="2" fill="#3b2619"/></g>
  <g class="seb-hand-m"><rect x="27" y="7" width="1" height="3" fill="#c8323c"/></g>
  <!-- Sebastians Tür -->
  <rect x="50" y="7" width="16" height="27" fill="#3b2619"/>
  <rect x="51" y="8" width="14" height="26" fill="#8f5f34"/>
  <rect x="53" y="10" width="10" height="9" fill="#7a4f2a"/><rect x="53" y="21" width="10" height="11" fill="#7a4f2a"/>
  <rect x="55" y="12" width="6" height="3" fill="#d9cba3"/><rect x="56" y="13" width="4" height="1" fill="#5b4030"/>
  <rect x="62" y="20" width="2" height="2" fill="#e8b04a"/>
  <rect x="51" y="33" width="14" height="1" fill="#1a110b"/>
  <!-- Wartender Farmer -->
  <g class="seb-farmer">
    <rect x="37" y="17" width="9" height="1" fill="#c9a24e"/>
    <rect x="38" y="15" width="7" height="2" fill="#e3c16f"/><rect x="38" y="16" width="7" height="1" fill="#b5532f"/>
    <rect x="39" y="18" width="5" height="4" fill="#f1c27d"/><rect x="38" y="18" width="2" height="3" fill="#6b3f1f"/>
    <rect x="43" y="19" width="1" height="1" fill="#2a1a10"/>
    <rect x="38" y="22" width="7" height="5" fill="#4a7fc1"/><rect x="40" y="22" width="1" height="5" fill="#3a6aa5"/>
    <rect x="37" y="23" width="1" height="3" fill="#4a7fc1"/><rect x="37" y="26" width="1" height="1" fill="#f1c27d"/>
    <rect x="45" y="23" width="1" height="3" fill="#4a7fc1"/><rect x="45" y="26" width="1" height="1" fill="#f1c27d"/>
    <rect x="39" y="27" width="5" height="4" fill="#3b4f7a"/><rect x="41" y="28" width="1" height="3" fill="#2d3d60"/>
    <rect x="39" y="31" width="2" height="2" fill="#3b2619"/><rect x="42" y="31" width="2" height="2" fill="#3b2619"/>
  </g>
  <g class="seb-z" fill="#e8f0ff" font-family="monospace" font-weight="700">
    <text x="45" y="14" font-size="4">z</text><text x="47" y="10" font-size="5">z</text><text x="44" y="6" font-size="6">Z</text>
  </g>
</svg>`;
let sebKey = null;
let sebRoom = null;
let sebIds = null;
let sebSmall = matchMedia('(max-width: 640px)').matches; // am Handy klein starten
let sebJokeTimer = null;
function stopSebJokes() {
  clearInterval(sebJokeTimer);
  sebJokeTimer = null;
}
function startSebJokes(el) {
  if (sebJokeTimer !== null) return;
  const joke = el.querySelector('.seb-joke');
  if (!joke) return;
  let index = SEB_JOKES.findIndex((text) => I18n.t(text) === joke.textContent);
  sebJokeTimer = setInterval(() => {
    index = (index + 1) % SEB_JOKES.length;
    joke.textContent = I18n.t(SEB_JOKES[index]);
  }, 5000);
}
function sebWho(sebs) {
  const meIn = sebs.some((s) => s.id === S.you?.id);
  const others = sebs.filter((s) => s.id !== S.you?.id).map((s) => esc(s.name));
  const list = others.length > 1 ? others.slice(0, -1).join(', ') + I18n.content(' und ', ' and ') + others[others.length - 1] : others[0];
  if (meIn) return I18n.content('Alle warten darauf, dass du wiederkommst.', 'Everyone is waiting for you to come back.') + (others.length ? I18n.html` Und auf ${list}.` : '');
  return others.length > 1 ? I18n.html`${list} machen gerade Pause.` : I18n.html`${list} macht gerade Pause.`;
}
function renderSeb() {
  const el = $('#seb');
  const sebs = S?.sebs || [];
  const ids = sebs.map((s) => s.id);
  if (sebRoom !== S.code) { sebRoom = S.code; sebIds = null; }
  // Wer nicht mehr pausiert, aber noch am Tisch sitzt, ist zurück
  if (sebIds) {
    const back = sebIds.filter((id) => !ids.includes(id)).map((id) => S.seats.find((s) => s?.id === id)).filter((s) => s && !s.sittingOut);
    if (back.length) toast('Sebastian has finally emerged from his room!');
  }
  const fresh = sebIds !== null && ids.some((id) => !sebIds.includes(id));
  sebIds = ids;
  if (!sebs.length) { el.hidden = true; el.innerHTML = ''; sebKey = null; stopSebJokes(); return; }
  const key = JSON.stringify([S.code, sebs, S.you?.id, sebSmall]);
  if (key === sebKey) {
    // Beim Wiederaufnehmen nur den Witz-Takt neu starten. Die Szene bleibt bestehen.
    startSebJokes(el);
    return;
  }
  stopSebJokes();
  sebKey = key;
  el.hidden = false;
  el.classList.toggle('small', sebSmall);
  if (fresh) { el.classList.remove('intro'); void el.offsetWidth; el.classList.add('intro'); }
  el.innerHTML = I18n.html`<button class="seb-toggle" data-seb-toggle aria-label="${I18n.t(sebSmall ? 'Szene zeigen' : 'Verkleinern')}" title="${I18n.t(sebSmall ? 'Szene zeigen' : 'Verkleinern')}">${sebSmall ? '▴' : '▾'}</button>
    <div class="seb-title">Waiting for Sebastian...</div>
    ${sebSmall ? '' : SEB_SCENE}
    <div class="seb-who" role="status" aria-live="polite">${sebWho(sebs)}</div>
    ${sebSmall ? '' : `<div class="seb-joke">${I18n.t(SEB_JOKES[0])}</div>`}`;
  startSebJokes(el);
}

// ---------- Pokerhände (klappt unten links nach oben auf) ----------
const handsBtn = () => I18n.html`<button class="hands-btn" data-panel-open="hands" aria-expanded="${panel === 'hands'}" title="Welche Pokerhände gibt es?">Hände</button>`;
// Reiter „Hände“: Tabelle der Handwertungen, stärkste zuerst – mit deiner Hand und deinen Chancen, wenn erlaubt
function renderHands(body) {
  const h = S.hand;
  const odds = prefs.odds && h && !h.done && h.street !== 'river' ? S.odds : null;
  const mine = S.strengthCat;
  body.innerHTML = I18n.html`<p class="hint" style="margin:0">Von oben nach unten: die stärkste Hand zuerst. Haben zwei dasselbe, gewinnt die höhere Karte.
      ${odds ? I18n.t('Die Balken zeigen, wie wahrscheinlich das am River deine Hand ist.') : ''}</p>
    <table class="hands-table"><thead><tr><th class="num">#</th><th>Hand</th><th>Beispiel</th>${odds ? I18n.html('<th>Chance</th>') : ''}</tr></thead><tbody>
    ${HANDS.map(([cat, name, en, desc, cards, used], k) => {
      const p = odds ? odds[cat] ?? 0 : null;
      return `<tr class="${mine === cat ? 'now' : ''}"><td class="num">${k + 1}</td>
        <td><b>${I18n.content(name, en)}</b>${en !== name && I18n.language === 'de' ? ` <small class="hr-en">${en}</small>` : ''}${mine === cat ? I18n.html(' <span class="hr-now">Hast du</span>') : ''}<small class="hr-desc">${I18n.t(desc)}</small></td>
        <td><span class="hr-cards">${cards.map((c, i) => cardHTML(c, i >= used ? 'dim' : '')).join('')}</span></td>
        ${odds ? `<td>${p > 0 ? oddsBar('', p) : '<span class="hr-pct none">–</span>'}</td>` : ''}</tr>`;
    }).join('')}</tbody></table>`;
}

// ---------- Seitenleiste ----------
const PANEL_TITLES = { log: 'Verlauf', stand: 'Stand des Abends', hands: 'Pokerhände', me: 'Meine Einstellungen', host: 'Host' };
function openPanel(name) {
  panel = panel === name ? null : name;
  $('#panel').hidden = !panel;
  $('#game').dataset.pokerPanel = panel || '';
  $$('#dock [data-panel-open="hands"]').forEach((button) => button.setAttribute('aria-expanded', String(panel === 'hands')));
  requestAnimationFrame(() => { if (S && !$('#game').hidden) placeExtras(S.hand); });
  $$('.nav-btn').forEach((b) => b.setAttribute('aria-current', String(b.dataset.panel === panel)));
  if (panel) { $('#panel-title').textContent = I18n.t(PANEL_TITLES[panel]); renderPanel(true); }
}
$$('.nav-btn').forEach((b) => b.addEventListener('click', () => openPanel(b.dataset.panel)));
$('#panel-close').addEventListener('click', () => openPanel(null));

let hostTab = 'spiel';
let openMenu = null;          // Spieler-ID, deren ⋯-Menü offen ist
const openGroups = new Set(['blinds']);
// Kartennamen im Verlauf als Mini-Karten („Flop: A♠ K♦ 7♣“). Text ist schon escaped.
const SUIT_KEY = { '♠': 's', '♥': 'h', '♦': 'd', '♣': 'c' };
function miniCards(text) {
  return text.replace(/(^|[\s:(])(10|[2-9JQKA])([♠♥♦♣])/g, (_, pre, r, s) => `${pre}<span class="mc ${s === '♥' || s === '♦' ? 'red' : ''} ${SUIT_KEY[s]}">${r}${s}</span>`);
}

// Host: Blinds erhöhen – Modus, Abstand, Vorlage oder eigene Liste, dazu die Level als Vorschau
function blindsHost(s) {
  const unit = s.blindMode === 'hands' ? I18n.t('Hände') : I18n.t('Minuten');
  const lv = S.blinds.levels;
  const preview = lv.map((l, i) => `<li class="${s.blindMode !== 'off' && i === S.blinds.level - 1 ? 'now' : ''}"><small>${i + 1}</small> ${amt(l.sb)}/${amt(l.bb)}</li>`).join('');
  return I18n.html`<div class="host-grid">
      <label class="field"><span>Blinds erhöhen</span><select data-blind="blindMode">
        ${[['off', 'aus'], ['minutes', 'alle X Minuten'], ['hands', 'alle X Hände']].map(([v, l]) => `<option value="${v}" ${s.blindMode === v ? 'selected' : ''}>${I18n.t(l)}</option>`).join('')}
      </select></label>
      <label class="field"><span>Alle wie viele ${unit}?</span><input type="number" min="1" max="240" data-blind="blindEvery" value="${s.blindEvery}" ${s.blindMode === 'off' ? 'disabled' : ''}></label>
      <label class="field" style="grid-column:1/-1"><span>Vorlage</span><select data-blind="blindPreset">
        ${[['fast', 'Schnell'], ['normal', 'Normal'], ['long', 'Lang'], ['custom', 'Eigene Liste']].map(([v, l]) => `<option value="${v}" ${s.blindPreset === v ? 'selected' : ''}>${I18n.t(l)}</option>`).join('')}
      </select></label>
    </div>
    ${s.blindPreset === 'custom' ? I18n.html`<label class="field"><span>Eigene Liste</span>
      <textarea class="input" data-set="blindList" rows="6" placeholder="50/100&#10;100/200&#10;200/400">${esc(s.blindList.join('\n'))}</textarea>
      <small class="hint">Ein Level pro Zeile, Small/Big Blind, z. B. 100/200. Höchstens 40 Level.</small></label>` : ''}
    <p class="hint" style="margin:0">Ein neues Level greift immer erst mit der nächsten Hand. Die Uhr steht vor dem Start, bei „Sofort anhalten“ und in der Pause.</p>
    <ol class="levels">${preview}</ol>`;
}

// ---------- Verlauf: ganzer Abend, nach Händen gruppiert, mit Filtern ----------
// Der Server schickt mit jedem Zustand die letzten 40 Einträge; den Rest holt „history“ einmal, wenn der Verlauf aufgeht.
const LOG_FILTERS = [['action', 'Aktionen'], ['win', 'Gewinne'], ['cards', 'Karten'], ['system', 'System'], ['react', 'Reaktionen']];
const hist = { code: null, entries: [], loaded: false, loading: false, cats: new Set(LOG_FILTERS.map(([k]) => k)), q: '', toggled: new Map(), key: '' };
function syncHistory(fetchAll = false) {
  if (!S) return;
  const lastN = hist.entries.at(-1)?.n || 0;
  // Anderer Tisch oder Server neu gestartet (Nummern beginnen neu): von vorn
  if (hist.code !== S.code || (S.logSeq ?? 0) < lastN) {
    hist.code = S.code; hist.entries = []; hist.loaded = false; hist.toggled.clear();
    return syncHistory(fetchAll);
  }
  const tail = S.log || [];
  const gap = !hist.loaded || (tail.length && tail[0].n > lastN + 1);
  if (gap) {
    if (!(fetchAll || panel === 'log') || hist.loading) return;
    hist.loading = true;
    socket.emit('history', { after: lastN }, (r) => {
      hist.loading = false;
      if (!r?.ok) return;
      mergeHistory(r.entries);
      hist.loaded = true;
      if (panel === 'log') renderLog();
    });
    return;
  }
  mergeHistory(tail);
}
function mergeHistory(list) {
  let last = hist.entries.at(-1)?.n || 0;
  for (const e of list) if (e.n > last) { hist.entries.push(e); last = e.n; }
}
const logShown = (e) => e.cat !== 'hand' && hist.cats.has(e.cat) && (!hist.q || messageText(e).toLowerCase().includes(hist.q));
const logItems = (list) => list.filter(logShown).map((l) => `<li class="${l.kind}">${miniCards(esc(messageText(l)))}</li>`).join('');
function logGroups() {
  const groups = new Map();
  for (const e of hist.entries) { if (!groups.has(e.hand)) groups.set(e.hand, []); groups.get(e.hand).push(e); }
  return groups;
}
function renderLog(force = false) {
  const body = $('#panel-body');
  if (force || !$('#log-groups', body)) {
    body.innerHTML = I18n.html`<div class="reacts">${REACTIONS.map((r) => `<button class="btn btn-sm" data-react="${esc(r)}">${uiText(r)}</button>`).join('')}</div>
      <div class="log-tools">
        <div class="log-filters" role="group" aria-label="Verlauf filtern">${LOG_FILTERS.map(([k, l]) => `<button class="chip-btn" data-logcat="${k}" aria-pressed="${hist.cats.has(k)}">${I18n.t(l)}</button>`).join('')}</div>
        <input type="search" id="log-search" class="input" placeholder="Spieler suchen" aria-label="Im Verlauf nach Spielername suchen" value="${esc(hist.q)}">
      </div>
      <div id="log-groups" aria-live="off"></div>`;
    hist.key = '';
    if (!hist.loaded) syncHistory(true);
  }
  const key = `${hist.entries.at(-1)?.n || 0}|${[...hist.cats].join()}|${hist.q}|${hist.loaded}`;
  if (key === hist.key) return;
  hist.key = key;
  const box = $('#log-groups');
  const groups = logGroups();
  const newest = Math.max(0, ...groups.keys());
  const filtering = !!hist.q || hist.cats.size < LOG_FILTERS.length;
  let html = '';
  // Neueste Hand oben; eingeklappte Hände werden erst beim Aufklappen gefüllt
  for (const h of [...groups.keys()].sort((a, b) => b - a)) {
    const list = groups.get(h);
    const shown = list.filter(logShown);
    if (filtering && !shown.length) continue;
    const open = hist.q ? true : hist.toggled.has(h) ? hist.toggled.get(h) : h === newest;
    const win = list.find((e) => e.cat === 'win' && / (gewinnt|teilen sich) /.test(e.text));
    html += `<details class="lg" data-hand="${h}" ${open ? 'open' : ''}>
      <summary><b>${h ? I18n.html`Hand #${h}` : I18n.t('Vor der ersten Hand')}</b>${win ? `<small>${miniCards(esc(messageText(win)))}</small>` : ''}<span class="lg-n">${shown.length}</span></summary>
      <ul class="log">${open ? logItems(list) : ''}</ul>
    </details>`;
  }
  const top = box.scrollTop;
  box.innerHTML = html || `<p class="hint">${I18n.t(hist.loaded ? 'Nichts gefunden – Filter oder Suche ändern.' : 'Lade den Verlauf …')}</p>`;
  box.scrollTop = top;
}

function renderPanel(force = false) {
  const body = $('#panel-body');
  // Formulare nicht neu zeichnen, während jemand tippt oder ein Menü offen ist
  if (!force && (panel === 'host' || panel === 'me') && body.contains(document.activeElement) && document.activeElement.matches('input, select, textarea')) return;
  if (!force && panel === 'host' && openMenu) return;
  if (panel === 'hands') {
    renderHands(body);
  } else if (panel === 'log') {
    renderLog(force);
  } else if (panel === 'stand') {
    const st = S.stats;
    const canGift = S.settings.gifts;
    const giftIn = (S.you?.giftsIn || []).map((g) => I18n.html`<div class="notice gift" role="note">
        <b>${esc(g.from)}</b> möchte dir ${amt(g.amount)} Chips schenken${g.message ? ` – „${esc(g.message)}“` : ''}
        <div class="gift-acts"><button class="btn btn-sm" data-gift-answer="${g.id}" data-accept="0">Ablehnen</button><button class="btn btn-sm btn-brass" data-gift-answer="${g.id}" data-accept="1">Annehmen</button></div>
      </div>`).join('');
    const go = S.you?.giftOut;
    const giftOut = go ? I18n.html`<div class="notice" role="note">Dein Geschenk an <b>${esc(go.to)}</b> (${amt(go.amount)} Chips) wartet auf eine Antwort.</div>` : '';
    body.innerHTML = programStandHTML(S) + giftIn + giftOut + I18n.html`<table class="standings"><tbody>${S.standings.map((p, k) => I18n.html`<tr>
        <td><span class="rank ${k < 3 ? 'r' + (k + 1) : ''}" aria-label="Platz ${k + 1}">${k + 1}</span></td>
        <td><span class="mini-av">${avatarHTML(p)}</span> ${esc(p.name)}${p.connected ? '' : I18n.html` <small style="color:var(--text-2)">${ICON.offline} offline</small>`}${p.rebuys ? I18n.html`<br><small style="color:var(--text-2)">${p.rebuys}× nachgekauft</small>` : ''}</td>
        <td class="num">${amt(p.chips)}</td>
        <td class="num ${p.net > 0 ? 'pos' : p.net < 0 ? 'neg' : ''}">${p.net > 0 ? '+' : p.net < 0 ? '−' : '±'}${amt(Math.abs(p.net))}</td>
        <td class="gift-cell">${canGift && p.id !== S.you?.id ? I18n.html`<button class="icon-btn" data-gift="${p.id}" title="${esc(p.name)} Chips schenken" aria-label="${esc(p.name)} Chips schenken">🎁</button>` : ''}</td></tr>`).join('')}</tbody></table>
      ${canGift ? I18n.html('<p class="hint">🎁 = Chips verschenken. Geht nur zwischen zwei Händen, der andere muss zustimmen. Am Plus/Minus ändert das nichts.</p>') : ''}${GameDesign.rankedHint()}
      <div class="facts">
        <div class="fact"><small>Gespielte Hände</small>${st.hands}</div>
        ${st.biggestPot ? I18n.html`<div class="fact"><small>Größter Pot</small>${amt(st.biggestPot.amount)} – ${esc(st.biggestPot.name)}${st.biggestPot.hand ? I18n.html` mit ${esc(handText(st.biggestPot.hand))}` : ''}</div>` : ''}
        ${st.bestHand ? I18n.html`<div class="fact"><small>Beste Hand des Abends</small>${esc(handText(st.bestHand.hand))} – ${esc(st.bestHand.name)}</div>` : ''}
      </div>
      <button class="btn btn-sm btn-ghost" data-leaderboard="poker">Bestenliste aller Abende</button>`;
  } else if (panel === 'me') {
    const t = (k, label, sub = '') => `<label class="toggle"><span>${I18n.t(label)}${sub ? `<small>${I18n.t(sub)}</small>` : ''}</span><input type="checkbox" role="switch" data-pref="${k}" ${prefs[k] ? 'checked' : ''}></label>`;
    body.innerHTML = I18n.html`<div>
      ${t('fourColor', 'Vier-Farben-Deck', 'Karo blau, Kreuz grün')}
      ${t('strength', 'Meine Hand anzeigen', S.settings.handStrength ? 'z. B. „Zwei Paare“ neben deinen Karten' : 'Der Host hat das an diesem Tisch ausgeschaltet')}
      ${t('odds', 'Gewinnchancen anzeigen', { off: 'Der Host hat die Chancen an diesem Tisch ausgeschaltet', own: 'Wie wahrscheinlich deine Hand bis zum River besser wird', after: 'An diesem Tisch erst nach dem Showdown, für alle gezeigten Hände' }[S.settings.oddsMode])}
      ${t('bb', 'Beträge in Big Blinds')}
      ${t('sound', 'Töne', 'Mischen, Karten, Chips und ein Signal, wenn du dran bist')}
      ${GameDesign.soundPreference()}
      ${t('intros', 'Erste Schritte zeigen', 'Kurze Einführung beim ersten Spiel jeder Art. Einschalten zeigt sie wieder.')}
      ${t('keys', 'Tastenkürzel', 'F = Fold, C = Check/Call, R = Raise')}
      ${t('calm', 'Animationen aus')}
      ${I18n.selector()}${UITheme.glassPreference()}
      ${t('notify', 'Benachrichtigung, wenn ich dran bin', 'Nur wenn der Tab im Hintergrund ist. Der Browser fragt einmal nach Erlaubnis.')}
      ${t('foldJokes', 'Freche Sprüche beim Folden', 'Wenn du foldest, obwohl du checken könntest')}
      ${t('seatCards', 'Eigene Karten auch am eigenen Platz', 'Zusätzlich zur Aktionsleiste. Am Handy wird der eigene Platz nicht gezeigt.')}
      </div>
      ${GameDesign.cardPreference()}
      ${padOn ? I18n.html`<div class="notice" role="note"><b>Controller erkannt</b><br>A = Check/Call · B = Fold · X = Raise · LB/RB = Betrag − / + · Start = dieses Menü. Im Dialog: A = OK, B = Abbrechen.</div>` : ''}
      <label class="field"><span>Tisch</span>
        <select data-pref="theme"><option value="classic" ${prefs.theme === 'classic' ? 'selected' : ''}>Klassisch – grüner Filz</option><option value="night" ${prefs.theme === 'night' ? 'selected' : ''}>Nacht – blauer Filz</option></select>
      </label>
      ${account.mode === 'password' ? I18n.html('<form method="post" action="/logout" class="logout-form"><button class="btn btn-ghost" type="submit">Von dieser Seite abmelden</button></form>') : ''}`;
  } else if (panel === 'host') {
    if (!S.you?.isHost) { openPanel(null); return; }
    const s = S.settings;
    const num = (k, label, min, step = 1) => `<label class="field"><span>${I18n.t(label)}</span><input type="number" data-set="${k}" min="${min}" step="${step}" value="${s[k]}"></label>`;
    const sw = (k, label, sub = '') => `<label class="toggle"><span>${I18n.t(label)}${sub ? `<small>${I18n.t(sub)}</small>` : ''}</span><input type="checkbox" role="switch" data-set="${k}" ${s[k] ? 'checked' : ''}></label>`;
    const group = (id, title, inner) => `<details class="group" data-group="${id}" ${openGroups.has(id) ? 'open' : ''}><summary>${I18n.t(title)}</summary><div class="group-body">${inner}</div></details>`;
    const tabs = [['spiel', I18n.t('Spiel')], ['regeln', I18n.t('Regeln')], ['spieler', I18n.t('Spieler')], ['sprueche', I18n.t('Sprüche')]]
      .map(([id, l]) => `<button role="tab" aria-selected="${hostTab === id}" data-host-tab="${id}">${l}</button>`).join('');
    let inner = '';
    if (hostTab === 'spiel') {
      inner = I18n.html`<div class="big-actions">
        ${!S.started || !S.hand ? I18n.html`<button class="btn btn-brass" data-do="start">${ICON.play} Spiel starten</button>` : `
          <button class="btn ${S.frozen ? 'btn-brass' : ''}" data-do="freeze">${S.frozen ? I18n.html`${ICON.play} Weiterspielen` : I18n.html`${ICON.pause} Sofort für alle anhalten`}</button>
          <button class="btn" data-do="pause">${S.paused ? I18n.html`${ICON.play} Weiterspielen` : I18n.t('Pause nach dieser Hand')}</button>`}
        ${S.hand?.done && (!S.partyProgram || S.partyProgram.status === 'stopped') ? I18n.html('<button class="btn" data-do="nextHand">Nächste Hand</button>') : ''}
      </div>
      <div class="danger-zone">
        <button class="btn btn-outline-red" data-new-game ${S.hand && !S.hand.done ? `disabled title="${I18n.t('Geht nur zwischen zwei Händen')}"` : ''}>Neues Spiel starten</button>
        <p class="hint" style="margin:0">Alle wieder auf Startchips, Blinds auf Level 1, Nachkäufe auf 0. Spieler und Plätze bleiben, der alte Abendstand steht im Verlauf.</p>
      </div>
      <p class="hint" style="margin:0">„Sofort anhalten“ friert alles ein, auch den Zug-Timer. „Pause nach dieser Hand“ lässt die laufende Hand zu Ende spielen.</p>
      ${programControlsHTML(S)}
      ${botControlsHTML(S, programBusy(S) || programRunning(S))}
      ${typeof CardWorlds !== 'undefined' ? CardWorlds.controlsHTML(S) : ''}
      ${unlistedSwitchHTML(S)}
      ${switchGameHTML('poker', !!(S.hand && !S.hand.done))}
      ${endGameHTML(!!(S.hand && !S.hand.done))}`;
    } else if (hostTab === 'regeln') {
      inner = I18n.html`<div class="notice" role="note">Änderungen gelten ab der nächsten Hand.</div>
        ${group('blinds', 'Blinds &amp; Chips', I18n.html`<div class="host-grid">
          ${num('smallBlind', 'Small Blind', 1)}
          ${num('bigBlind', 'Big Blind', 2)}
          ${num('startStack', 'Startchips / Nachkauf', 100, 100)}
          ${num('maxPlayers', 'Max. Spieler', 2)}
          <label class="field" style="grid-column:1/-1"><span>Nachkaufen</span><select data-set="rebuy">
            ${[['unlimited', 'unbegrenzt'], ['off', 'aus'], ['1', 'max. 1×'], ['2', 'max. 2×'], ['3', 'max. 3×'], ['5', 'max. 5×']].map(([v, l]) => `<option value="${v}" ${String(s.rebuy) === v ? 'selected' : ''}>${I18n.t(l)}</option>`).join('')}
          </select></label></div>`)}
        ${group('zeit', 'Zeit', I18n.html`<div class="host-grid">
          <label class="field"><span>Zeit pro Zug</span><select data-set="turnTime">
            ${[[0, 'aus'], [15, '15 s'], [30, '30 s'], [45, '45 s'], [60, '60 s'], [90, '90 s']].map(([v, l]) => `<option value="${v}" ${s.turnTime === v ? 'selected' : ''}>${I18n.t(l)}</option>`).join('')}
          </select></label>
          ${num('nextDelay', 'Pause zwischen Händen (s)', 2)}</div>
          ${sw('autoNext', 'Nächste Hand automatisch starten')}`)}
        ${group('levels', 'Blinds erhöhen', blindsHost(s))}
        ${group('komfort', 'Komfort', sw('handStrength', 'Handanzeige erlauben', 'Spieler sehen, was sie gerade haben')
          + I18n.html`<label class="field"><span>Gewinnchancen</span><select data-set="oddsMode">
              ${[['own', 'nur eigene, während der Hand'], ['after', 'nach der Hand, für gezeigte Hände'], ['off', 'aus']].map(([v, l]) => `<option value="${v}" ${s.oddsMode === v ? 'selected' : ''}>${I18n.t(l)}</option>`).join('')}
            </select></label>`
          + sw('gifts', 'Chips verschenken erlauben', 'Nur zwischen zwei Händen, der andere muss zustimmen')
          + sw('nudge', 'Anstupsen erlauben', 'Nach 10 s automatisch, außerdem per 👉 am Panel – höchstens alle 10 s'))}`;
    } else if (hostTab === 'sprueche') {
      const area = (k, label, sub) => `<label class="field"><span>${I18n.t(label)}</span>
        <textarea class="input" data-set="${k}" rows="7" spellcheck="true">${esc(s[k].join('\n'))}</textarea><small class="hint">${I18n.t(sub)}</small></label>`;
      inner = I18n.html`<p class="hint" style="margin:0">Ein Spruch pro Zeile, höchstens 30 Sprüche mit je 80 Zeichen. Leer lassen = Standardsprüche. Gespeichert wird beim Verlassen des Feldes.</p>
        ${area('nudgeLines', 'Anstupsen', 'Zufällig einer, wenn jemand trödelt.')}
        ${area('foldLines', 'Fold statt Check', 'Zufällig einer im Dialog „Trotzdem folden / Doch checken“.')}`;
    } else {
      const others = S.standings.filter((p) => p.id !== S.you.id);
      inner = `<div class="plist">${others.map((p) => I18n.html`<div class="prow">
          <span class="mini-av">${avatarHTML(p)}</span>
          <div class="who"><b>${esc(p.name)}</b><small>${p.seated ? amt(p.chips) + ' Chips' : I18n.t('steht')}${p.connected ? '' : ' · offline'}</small></div>
          <button class="icon-btn" data-menu="${p.id}" aria-haspopup="menu" aria-expanded="${openMenu === p.id}" aria-label="Aktionen für ${esc(p.name)}">${ICON.more}</button>
          ${openMenu === p.id ? I18n.html`<div class="menu" role="menu">
            <button role="menuitem" data-adjust-open="${p.id}">Chips korrigieren</button>
            ${(S.bots || []).some((bot) => bot.id === p.id) ? '' : I18n.html`<button role="menuitem" data-host-open="${p.id}">${ICON.crown} Host weitergeben</button>`}
            <button role="menuitem" class="danger" data-kick-open="${p.id}">Vom Tisch entfernen</button>
          </div>` : ''}
        </div>`).join('') || I18n.html('<p class="hint" style="margin:0">Noch niemand sonst da.</p>')}</div>`;
    }
    body.innerHTML = I18n.html`<div class="seg" role="tablist" aria-label="Host-Menü">${tabs}</div>${inner}`;
  }
}

// Kurzregeln („?“ am Tisch) mit den Hausregeln, die an diesem Tisch gelten
function pokerHelp() {
  const s = S?.settings || {};
  const b = S?.blinds || { sb: s.smallBlind, bb: s.bigBlind, mode: 'off' };
  const rebuy = s.rebuy === 'unlimited' ? I18n.t('unbegrenzt') : s.rebuy === 'off' ? I18n.t('aus') : I18n.html`höchstens ${s.rebuy}×`;
  const onOff = (v) => I18n.t(v ? 'an' : 'aus');
  if (I18n.language === 'en') {
    const omaha = S?.game === 'omaha' || s.variant === 'omaha';
    return {
      title: omaha ? 'Omaha — quick rules' : "Texas Hold’em — quick rules",
      short: [
        omaha ? 'Four private cards and five community cards: flop (three), turn and river. Use exactly two private cards and three community cards.' : 'Two private cards and five community cards: flop (three), turn and river. Your best five-card hand from the seven cards wins.',
        ...(omaha && s.potLimit ? ['Pot limit: the maximum raise is the pot after calling.'] : []),
        'Bet on each street: check, call, raise or fold. Small and big blinds are compulsory and move one seat each hand.',
        'An all-in player can win only the pots they contributed to. Tied pots are split. If everyone else folds, the last player wins without showing.',
      ],
      house: [
        `Blinds: ${amt(b.sb)} / ${amt(b.bb)}${b.mode !== 'off' ? ` — increase every ${s.blindEvery} ${b.mode === 'hands' ? 'hands' : 'minutes'}` : ''}`,
        'At most one bet and three raises per betting round.',
        `Rebuy: ${s.rebuy === 'unlimited' ? 'unlimited' : s.rebuy === 'off' ? 'off' : `at most ${s.rebuy} times`} (${amt(s.startStack)} chips).`,
        `Turn time: ${s.turnTime ? s.turnTime + ' s' : 'unlimited'}.`,
        `Odds display: ${{off:'off',own:'your own only',after:'after the hand'}[s.oddsMode] || 'your own only'}.`,
        `Chip gifts: ${s.gifts ? 'on' : 'off'}; nudging: ${s.nudge ? 'on' : 'off'}.`,
      ],
    };
  } else return {
    title: s.variant === 'omaha' ? 'Omaha – kurz erklärt' : "Texas Hold'em – kurz erklärt",
    short: [
      ...(s.variant === 'omaha' ? [
        'Jeder bekommt 4 verdeckte Karten. In die Mitte kommen nach und nach 5 offene: Flop (3), Turn, River.',
        'Zählen dürfen genau 2 deiner Karten und genau 3 aus der Mitte – die beste solche Hand gewinnt (Reihenfolge unter „Hände“).',
        ...(s.potLimit ? ['Pot-Limit: Du darfst höchstens so hoch erhöhen, wie der Pot nach deinem Mitgehen groß wäre.'] : []),
      ] : [
        'Jeder bekommt 2 verdeckte Karten. In die Mitte kommen nach und nach 5 offene: Flop (3), Turn, River.',
        'Die beste Hand aus 5 der 7 Karten gewinnt – die Reihenfolge zeigt „Hände“ unten links.',
      ]),
      'Vor jeder neuen Karte wird gesetzt: Check (nichts), Call (mitgehen), Raise (erhöhen) oder Fold (aussteigen).',
      'Small und Big Blind sind Pflichteinsätze und wandern jede Hand einen Platz weiter.',
      'Wer All-in ist, spielt nur um den Teil des Pots, den er abdecken kann (Side Pots).',
      'Steigen alle anderen aus, gewinnt der Letzte ohne Aufdecken.',
    ],
    house: [
      I18n.html`Blinds: <b>${amt(b.sb)} / ${amt(b.bb)}</b>${b.mode !== 'off' ? I18n.html` – steigen alle ${s.blindEvery} ${b.mode === 'hands' ? I18n.t('Hände') : I18n.t('Minuten')}` : ''}`,
      'Pro Setzrunde höchstens ein Einsatz und 3 Erhöhungen',
      I18n.html`Nachkaufen: <b>${rebuy}</b> (${amt(s.startStack)} Chips)`,
      I18n.html`Zeit pro Zug: <b>${s.turnTime ? s.turnTime + ' s' : I18n.t('unbegrenzt')}</b>`,
      I18n.html`Gewinnchancen: <b>${{ off: 'aus', own: 'nur eigene', after: 'nach der Hand' }[s.oddsMode] || 'nur eigene'}</b>`,
      I18n.html`Chips verschenken: <b>${onOff(s.gifts)}</b> · Anstupsen: <b>${onOff(s.nudge)}</b>`,
    ],
  };
}

// ---------- Eingaben ----------
function newId() { return Date.now().toString(36) + (actionSeq++).toString(36); }

async function doAction(type) {
  const L = S?.legal; if (!L) return;
  if (type === 'fold' && L.canCheck) {
    const lines = prefs.foldJokes && S.settings.foldLines || [], line = lines[Math.floor(Math.random() * lines.length)];
    const choice = await ask(() => ({
      title: line ? messageText({ text: line }) : I18n.content('Wirklich folden?', 'Really fold?'),
      text: I18n.content('Du könntest kostenlos checken und bleibst trotzdem in der Hand.', 'You could check for free and stay in the hand.'),
      ok: I18n.content('Trotzdem folden', 'Fold anyway'), danger: true, cancel: I18n.content('Doch checken', 'Check instead'), cancelValue: 'check',
    }));
    if (!S?.legal || !choice) return;
    if (choice === 'check') type = 'check';
  }
  const payload = { type, id: newId() };
  if (type === 'raise') payload.amount = raiseValue;
  send('action', payload);
}

function closeMenu() {
  if (!openMenu) return;
  const id = openMenu; openMenu = null;
  renderPanel(true);
  $(`[data-menu="${id}"]`)?.focus();
}
const playerName = (id) => S.standings.find((x) => x.id === id)?.name || I18n.t('Spieler');

document.addEventListener('click', async (e) => {
  // Klick außerhalb schließt das ⋯-Menü
  if (openMenu && !e.target.closest('.menu, [data-menu]')) closeMenu();
  const t = e.target.closest('button, [data-pref], [data-set]');
  if (!t) return;
  if (t.dataset.help !== undefined) showHelp(pokerHelp);
  else if (t.dataset.act) doAction(t.dataset.act);
  else if (t.dataset.pre) send('preAction', { type: S.you?.pre === t.dataset.pre ? null : t.dataset.pre });
  else if (t.dataset.logcat) {
    const k = t.dataset.logcat;
    if (hist.cats.has(k)) hist.cats.delete(k); else hist.cats.add(k);
    t.setAttribute('aria-pressed', String(hist.cats.has(k)));
    renderLog();
  }
  else if (t.dataset.nudge) send('nudge', { id: t.dataset.nudge }).then((r) => r?.ok && toast(I18n.t('Angestupst 👉')));
  else if (t.dataset.gift) giftDialog(t.dataset.gift);
  else if (t.dataset.giftAnswer) { seenGifts.add(t.dataset.giftAnswer); send('giftAnswer', { id: t.dataset.giftAnswer, accept: t.dataset.accept === '1' }); }
  else if (t.dataset.newGame !== undefined) {
    if (await ask(() => ({ title: I18n.t('Neues Spiel starten?'), text: I18n.content('Alle bekommen wieder die Startchips, die Blinds gehen auf Level 1 und Nachkäufe auf 0. Der jetzige Abendstand wird im Verlauf gespeichert.', 'Everyone gets the starting chips again, blinds return to level 1 and rebuys to 0. The current evening standings are saved in the history.'), ok: I18n.t('Neues Spiel'), danger: true }))) {
      send('newGame').then((r) => r?.ok && toast('Neues Spiel – viel Glück!'));
    }
  }
  else if (t.dataset.end) endGameClick(t.dataset.end);
  else if (t.dataset.sit !== undefined) send('sit', { seat: Number(t.dataset.sit) });
  else if (t.dataset.preset) {
    const L = S.legal; const h = S.hand;
    if (t.dataset.preset === 'all') raiseValue = L.maxTo;
    else {
      const pot = h.pots.reduce((a, b) => a + b, 0) + h.bets + L.toCall;
      raiseValue = Math.round(h.currentBet + pot * Number(t.dataset.preset));
    }
    redrawDock();
  } else if (t.dataset.react) socket.emit('react', { text: t.dataset.react });
  else if (t.dataset.panelOpen) { openPanel(t.dataset.panelOpen); $('#panel-body tr.now')?.scrollIntoView({ block: 'center' }); }
  else if (t.dataset.sebToggle !== undefined) { sebSmall = !sebSmall; renderSeb(); }
  else if (t.dataset.hostTab) { hostTab = t.dataset.hostTab; openMenu = null; renderPanel(true); $(`[data-host-tab="${hostTab}"]`)?.focus(); }
  else if (t.dataset.menu) {
    openMenu = openMenu === t.dataset.menu ? null : t.dataset.menu;
    renderPanel(true);
    if (openMenu) $('.menu button')?.focus(); else $(`[data-menu="${t.dataset.menu}"]`)?.focus();
  } else if (t.dataset.kickOpen) {
    const id = t.dataset.kickOpen; openMenu = null; renderPanel(true);
    const name = playerName(id);
    if (await ask(() => ({ title: I18n.html`${name} entfernen?`, text: I18n.html`${name} verliert Platz und Chips an diesem Tisch. Läuft gerade eine Hand, foldet ${name} zuerst.`, ok: I18n.t('Entfernen'), danger: true }))) send('kick', { id });
  } else if (t.dataset.adjustOpen) {
    const id = t.dataset.adjustOpen; openMenu = null; renderPanel(true);
    const p = S.standings.find((x) => x.id === id);
    const v = await ask(() => ({ title: I18n.content('Chips korrigieren', 'Adjust chips'), text: I18n.html`Neuer Chipstand für ${p?.name || I18n.t('Spieler')}. Die Korrektur steht im Verlauf.`, ok: I18n.t('Speichern'), input: { type: 'number', value: p?.chips ?? 0, label: I18n.content('Neuer Chipstand', 'New chip count') } }));
    if (v !== false) send('adjust', { id, amount: v }).then((r) => r?.ok && toast('Chips korrigiert'));
  } else if (t.dataset.hostOpen) {
    const id = t.dataset.hostOpen; openMenu = null; renderPanel(true);
    const name = playerName(id);
    if (await ask(() => ({ title: I18n.t('Host weitergeben?'), text: I18n.html`${name} wird Host und kann das Spiel steuern. Du bist danach normaler Spieler.`, ok: I18n.content('Weitergeben', 'Hand over') }))) send('makeHost', { id });
  } else if (t.dataset.do) {
    const map = { start: 'start', nextHand: 'nextHand', pause: 'pause', freeze: 'freeze', show: 'show', rebuy: 'rebuy', stand: 'stand' };
    if (t.dataset.do === 'sitout') send('sitOut', { value: true });
    else if (t.dataset.do === 'rejoin') {
      // Am liebsten wieder auf den alten Platz, sonst auf den ersten freien
      const last = S.you?.lastSeat;
      const seat = last !== null && last !== undefined && !S.seats[last] ? last : S.seats.findIndex((x) => !x);
      if (seat >= 0) send('sit', { seat });
    }
    else if (t.dataset.do === 'back') send('sitOut', { value: false });
    else send(map[t.dataset.do]);
  }
});

$('#panel-grip').addEventListener('click', () => openPanel(null));
document.addEventListener('toggle', (e) => {
  const g = e.target.closest?.('details[data-group]');
  if (g) { if (g.open) openGroups.add(g.dataset.group); else openGroups.delete(g.dataset.group); }
  const lg = e.target.matches?.('details[data-hand]') ? e.target : null;
  if (lg) {
    const h = Number(lg.dataset.hand);
    hist.toggled.set(h, lg.open);
    const ul = lg.querySelector('ul');
    if (lg.open && !ul.children.length) ul.innerHTML = logItems(logGroups().get(h) || []);
  }
}, true);

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'log-search') { hist.q = t.value.trim().toLowerCase(); renderLog(); return; }
  if (t.id === 'raise-range' || t.id === 'raise-num') {
    raiseValue = Number(t.value) || 0;
    const other = t.id === 'raise-range' ? $('#raise-num') : $('#raise-range');
    if (other) other.value = raiseValue;
    const L = S.legal; const btn = $('#raise-btn');
    if (btn && L) {
      const v = Math.min(L.maxTo, Math.max(L.minTo, raiseValue));
      btn.innerHTML = raiseInner(v);
    }
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'raise-num') { const L = S.legal; raiseValue = Math.min(L.maxTo, Math.max(L.minTo, Number(t.value) || L.minTo)); redrawDock(); }
  if (t.dataset.pref) {
    prefs[t.dataset.pref] = t.type === 'checkbox' ? t.checked : t.value;
    if (t.dataset.pref === 'notify' && t.checked) askNotify();
    if (t.dataset.pref === 'intros' && t.checked) resetIntros();
    savePrefs();
  }
  if (t.dataset.blind) {
    const s = S.settings;
    const k = t.dataset.blind;
    const payload = { [k]: k === 'blindEvery' ? Number(t.value) : t.value };
    // Modus oder Vorlage gewechselt: passenden Abstand gleich mitschicken
    const mode = k === 'blindMode' ? t.value : s.blindMode;
    const preset = k === 'blindPreset' ? t.value : s.blindPreset;
    if (k !== 'blindEvery' && mode !== 'off') payload.blindEvery = BLIND_DEFAULTS[preset][mode];
    send('settings', payload).then((r) => r?.ok && toast('Gespeichert – gilt ab der nächsten Hand'));
  }
  if (t.dataset.set) {
    const v = t.type === 'checkbox' ? t.checked : t.tagName === 'SELECT' && t.dataset.set === 'turnTime' ? Number(t.value) : t.value;
    const fun = ['nudge', 'nudgeLines', 'foldLines', 'gifts', 'oddsMode'].includes(t.dataset.set);
    send('settings', { [t.dataset.set]: v }).then((r) => r?.ok && toast(fun ? 'Gespeichert' : 'Gespeichert – gilt ab der nächsten Hand'));
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#dlg').open) {
    if (openMenu) { closeMenu(); return; }
    if (panel) { openPanel(null); return; }
  }
  if ($('#dlg').open) return;
  // Gehalten gilt eine Taste nur einmal, sonst spielte sie gleich die nächste Straße mit. Strg, Cmd und Alt gehören dem Browser (Alt+F öffnet sein Menü).
  if (!prefs.keys || !S?.legal || e.repeat || e.target.matches('input, select, textarea') || e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === 'f') doAction('fold');
  else if (k === 'c') doAction(S.legal.canCheck ? 'check' : 'call');
  else if (k === 'r' && S.legal.canRaise) doAction('raise');
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) blinkTitle(false); });
// Erlaubnis für Benachrichtigungen erst, wenn jemand den Schalter umlegt
async function askNotify() {
  if (!('Notification' in window)) { prefs.notify = false; savePrefs(); toast('Dein Browser kann keine Benachrichtigungen', true); return; }
  let p = Notification.permission;
  if (p === 'default') { try { p = await Notification.requestPermission(); } catch { p = 'denied'; } }
  if (p !== 'granted') { prefs.notify = false; savePrefs(); toast('Benachrichtigungen sind im Browser blockiert', true); }
}

// ---------- Controller (Gamepad-API) – nur aktiv, wenn einer erkannt wird ----------
let padOn = false;
const padPrev = {};
window.addEventListener('gamepadconnected', () => {
  if (!padOn) { padOn = true; startPad(); toast('Controller erkannt – Hilfe unter „Ich“'); }
  if (panel === 'me') renderPanel(true);
});
window.addEventListener('gamepaddisconnected', () => {
  padOn = [...(navigator.getGamepads?.() || [])].some(Boolean);
  if (panel === 'me') renderPanel(true);
});
// Nur am sichtbaren Tisch: Sonst würde ein Knopfdruck in der Übersicht oder in einem anderen Spiel hier eine Aktion auslösen.
let padFrame = null;
function startPad() { if (padOn) padFrame ??= requestAnimationFrame(pollPad); }
function pollPad() {
  padFrame = null;
  if (!padOn || !pokerTableVisible()) return;
  for (const gp of navigator.getGamepads?.() || []) {
    if (!gp) continue;
    gp.buttons.forEach((b, i) => {
      const k = gp.index + ':' + i;
      if (b.pressed && !padPrev[k]) padPress(i);
      padPrev[k] = b.pressed;
    });
  }
  startPad();
}
// Standard-Belegung: 0 = A, 1 = B, 2 = X, 4 = LB, 5 = RB, 9 = Start
function padPress(i) {
  const dlg = $('#dlg');
  if (dlg.open) { if (i === 0) $('#dlg-ok').click(); else if (i === 1) dlg.close(''); return; }
  if (i === 9) { openPanel('me'); return; }
  const L = S?.legal; if (!L) return;
  if (i === 0) doAction(L.canCheck ? 'check' : 'call');
  else if (i === 1) doAction('fold');
  else if (i === 2 && L.canRaise) doAction('raise');
  else if ((i === 4 || i === 5) && L.canRaise) {
    const step = S.settings.bigBlind;
    raiseValue = Math.min(L.maxTo, Math.max(L.minTo, (raiseValue ?? L.minTo) + (i === 5 ? step : -step)));
    redrawDock();
  }
}
// B24: gemeinsamer, pro Bildschirmbild gedrosselter Größentakt statt Neuzeichnen bei jedem resize-Ereignis
if (window.Responsive) { Responsive.onResize(() => render()); Responsive.observe($('.table-wrap'), placeSeats); } else window.addEventListener('resize', () => render());

$('#copy-link').addEventListener('click', () => copyLink(`${location.origin}/?t=${S?.code || ''}`));

// ---------- Anmelden bei core.js ----------
let pokerIntroTimer = null;
registerGame('poker', {
  words: handText, // auch im Verlauf
  onHide() {
    stopSebJokes();
    if (!session) { sebKey = null; sebRoom = null; sebIds = null; }
    clearTimeout(pokerIntroTimer);
    pokerIntroTimer = null;
    $('#intro-dlg[open]')?.close();
    hideNudge();
    if (clockFrame !== null) cancelAnimationFrame(clockFrame);
    clockFrame = null;
    poker3DView?.dispose();
  },
  show() {
    $('#game').hidden = false; render(); startPad();
    // Erste Schritte beim ersten Poker-Abend in diesem Browser
    const { code, game } = session;
    clearTimeout(pokerIntroTimer);
    pokerIntroTimer = setTimeout(() => {
      pokerIntroTimer = null;
      if (!pokerTableVisible() || session.code !== code || session.game !== game || $('#dlg').open) return;
      showIntro('poker', game === 'omaha' ? 'Omaha' : "Texas Hold'em", [
        [I18n.t('Am Tisch'), 'Tipp auf einen freien Platz, um dich hinzusetzen. Der Host startet die Hand.'],
        [I18n.t('Am Zug'), 'Unten stehen deine Karten und was du tun kannst: Fold, Check oder Call, Raise. Die Uhr zeigt, wie lange du noch hast.'],
        [I18n.t('Hilfe'), '„Hände“ unten links zeigt alle Pokerhände von Royal Flush bis High Card, „?“ die Kurzregeln. Deine Einstellungen findest du unter „Ich“.'],
      ]);
    }, 400);
  },
  onState(st) {
    window.finishWinnerStages?.();
    prevS = S; S = st;
    if (poker3DStatus !== 'ready') animateChips(prevS, S);
    syncHistory(); render(); cues(prevS, S);
    if (pokerXp?.enter(S)) pokerXp.motion(prevS, S);
    window.showWinnerStage?.($('#game'), S, { poker: true, fresh: !!prevS?.hand && !prevS.hand.done && !!S.hand?.done });
  },
  onPrefs() {
    applyPrefs(); render();
    const result = $('#game [data-result-stage]');
    if (result && result.dataset.language !== I18n.language) window.showWinnerStage($('#game'), S, { poker: true });
    if (panel) { $('#panel-title').textContent = I18n.t(PANEL_TITLES[panel]); renderPanel(true); }
  },
});
