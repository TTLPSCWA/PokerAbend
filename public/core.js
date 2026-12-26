// Spieleabend – gemeinsamer Teil im Browser: Startseite mit Spielauswahl, Lobby, Verbindung, Dialoge.
// Die Spiele selbst liegen unter /games/<id>/<id>.js (+ .css) und melden sich mit registerGame() an.
// Alles hier ist für die Spiele sichtbar ($, esc, store, prefs, socket, send, toast, ask, beep …).
'use strict';
const $ = (sel, el = document) => el.querySelector(sel);
// ADMIN-GAMES-01: eine Sortierung für alle Spielelisten (deutsch, Zahlen numerisch); Kategorien bleiben getrennt
const GAME_COLLATOR = new Intl.Collator('de', { sensitivity: 'base', numeric: true });
const byGameName = (a, b) => GAME_COLLATOR.compare(I18n.t(a.name || a.id), I18n.t(b.name || b.id));
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Use only for system labels. Player-supplied text must continue to use esc().
const uiText = (source) => esc(I18n.t(source));

const AVATARS = ['🦊', '🐻', '🐼', '🐸', '🦉', '🐯', '🐙', '🦄', '🐺', '🐧', '🦁', '🐢'];
const store = {
  get(k, d) {
    try {
      const raw = localStorage.getItem(k), value = raw === null ? d : JSON.parse(raw);
      // Old or damaged caches must not turn an object/array preference into a scalar.
      if (d && typeof d === 'object' && (!value || typeof value !== 'object' || Array.isArray(value) !== Array.isArray(d))) return d;
      return value;
    } catch { return d; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privater Modus */ } },
};

// ---------- Persönliche Einstellungen (nur in diesem Browser) ----------
// Jedes Spiel bringt seine Standardwerte mit (usePrefs), gespeichert wird alles zusammen.
const prefs = store.get('poker:prefs', {});
function usePrefs(defaults) { for (const [k, v] of Object.entries(defaults)) if (!(k in prefs)) prefs[k] = v; }
usePrefs({ sound: true, calm: false, cardSize: 'normal' });
function savePrefs() { store.set('poker:prefs', prefs); if (session) current?.onPrefs?.(); window.UITheme?.apply(); window.__settingsFromPrefs?.(); }

let renderedLanguage = I18n.language;
window.addEventListener('languagechange', () => {
  // Repaint existing state only: do not reconnect, reset a round or reload local games.
  const previousLanguage = renderedLanguage;
  renderedLanguage = I18n.language;
  const active = document.activeElement;
  const drafts = [...document.querySelectorAll('input[id]:not([type=checkbox]):not([type=radio]):not([data-language]), textarea[id], select[id]:not([data-language])')]
    .map((el) => ({ id: el.id, value: el.inputMode === 'decimal' ? I18n.numberDraft(el.value, previousLanguage, renderedLanguage) : el.value, focus: el === active, start: el.selectionStart, end: el.selectionEnd }));
  if (typeof hubVisible === 'function' && hubVisible()) renderHub();
  if (session) current?.onPrefs?.();
  for (const [dialog, refill] of filled) if (dialog.open) keepChoices(dialog, refill);
  if (typeof renderProfileChip === 'function') renderProfileChip();
  if (typeof syncSideToggle === 'function') syncSideToggle();
  if ($('#profile-dlg')?.open) {
    $('#profile-title').textContent = I18n.t($('#profile-dlg').dataset.first ? 'Wie heißt du?' : 'Ich');
    if (!(typeof hubVisible === 'function' && hubVisible())) $('#p-preferences').innerHTML = UITheme.preferences(); // im Hub steht dort der Verweis auf die Einstellungen
  }
  I18n.staticText(document);
  for (const draft of drafts) {
    const el = document.getElementById(draft.id);
    if (!el) continue;
    el.value = draft.value;
    if (draft.focus) {
      el.focus({ preventScroll: true });
      if (draft.start !== null && typeof el.setSelectionRange === 'function') el.setSelectionRange(draft.start, draft.end);
    }
  }
});

// Das Wörterbuch kam nicht an. Wer Englisch wählt, soll es auf Englisch lesen können.
window.addEventListener('languageerror', () => toast('English could not be loaded. Please check your connection.', true));

// ---------- Zustand ----------
let session = null;                       // { code, token, game }
let account = { mode: 'open', games: [] }; // aus /me: Passwort oder offen, und welche Spiele es gibt
const socket = io({ transports: ['websocket', 'polling'] });
let lastServerVersion = null;
socket.on('version', (version) => { lastServerVersion = version; });
const roomViewAudit = globalThis.__pokerRoomViewAudit; // present only in instrumented browser tests

// Die Server-Spielzeit steht während einer gemeinsamen Pause; die Browseruhr läuft weiter.
const receivedGameTimes = new WeakMap();
function gameNow(st) {
  if (!st) return Date.now();
  if (!receivedGameTimes.has(st)) receivedGameTimes.set(st, Date.now());
  return (st.now ?? Date.now()) + (st.gamePaused ? 0 : Date.now() - receivedGameTimes.get(st));
}
const gamePauseButtonHTML = (st) => st?.you?.isHost ? `<button type="button" class="btn btn-sm ${st.gamePaused ? 'btn-brass' : ''}" data-game-pause="${!st.gamePaused}" ${!st.gamePaused && st.phase !== 'playing' && !st.started ? 'disabled' : ''} aria-label="${st.gamePaused ? I18n.t('Spiel fortsetzen') : I18n.t('Spiel für alle pausieren')}" title="${st.gamePaused ? I18n.t('Spiel fortsetzen') : I18n.t('Spiel für alle pausieren')}">${st.gamePaused ? ICON.play : ICON.pause}<span class="game-pause-label">${st.gamePaused ? I18n.t('Fortsetzen') : I18n.t('Pause')}</span></button>` : '';
let observedGameHeader = null;
const gameHeaderObserver = new ResizeObserver(() => {
  if (observedGameHeader?.isConnected) document.documentElement.style.setProperty('--topbar', observedGameHeader.offsetHeight + 'px');
});
function renderGamePause(st) {
  const root = $('#game-root');
  if (!root || !st) return;
  const header = root.querySelector('.topbar');
  if (header && header !== observedGameHeader) { gameHeaderObserver.disconnect(); observedGameHeader = header; gameHeaderObserver.observe(header); }
  const wasPaused = root.classList.contains('game-paused');
  root.classList.toggle('game-paused', !!st.gamePaused);
  if (wasPaused !== !!st.gamePaused) soundEngine?.refresh();
  root.querySelectorAll('#kg-main, #kg-dock, .table-wrap, #dock').forEach((el) => { el.inert = !!st.gamePaused; });
  let banner = $('#game-pause-banner');
  if (st.gamePaused && !banner) {
    banner = document.createElement('section'); banner.id = 'game-pause-banner';
    banner.className = 'game-pause-banner'; banner.setAttribute('aria-label', I18n.t('Gemeinsame Spielpause'));
    root.append(banner);
  }
  if (banner) {
    banner.hidden = !st.gamePaused;
    const content = I18n.html`<div role="status"><b>${ICON.pause} Spiel pausiert</b><span>Für alle angehalten. ${st.you?.isHost ? I18n.t('Du kannst das Spiel fortsetzen.') : I18n.t('Der Host setzt das Spiel fort.')}</span></div>${gamePauseButtonHTML(st)}`;
    if (banner.innerHTML !== content) banner.innerHTML = content;
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-game-pause]');
  if (button) send('gamePause', { paused: button.dataset.gamePause === 'true' });
});

// ---------- Hilfen ----------
const avatarHTML = (p) => esc(p?.avatar || '🙂');
const motionOff = () => prefs.calm || matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastTimer;
// Meldung vom Server in der Sprache der Seite: Sprechblase, Verlauf, Zugliste, Rundenende, abgelehnte Aktion. entry: { text, m? } wie in message.js,
// game nur bei Einträgen aus einem früheren Spiel am selben Tisch
const messageText = (entry, fallback) => {
  const now = lastState?.game, game = entry?.game || now;
  return I18n.message(entry, { game, words: game === now ? current?.words : null, fallback });
};
// Eine Übersetzungsstelle für alle Meldungen, auch für die deutschen Fehlertexte des Servers. Nur ein exakt bekannter,
// von uns verfasster Text wird übersetzt; Meldungen mit Namen oder fremdem Text bleiben, wie sie sind.
function toast(text, bad = false) {
  const t = $('#toast'), shown = I18n.t(text);
  t.textContent = shown; t.classList.toggle('bad', bad); t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), Math.min(8000, Math.max(2600, (shown?.length || 0) * 60))); // wer langsamer liest, soll einen langen Satz schaffen
}
// Für Bildschirmleser: was man gerade tun kann. Der Bereich bleibt stehen, nur sein Text wechselt. Ein Hinweis, der mit dem Tisch neu gezeichnet
// wird, bliebe dort stumm oder käme bei jedem Stand noch einmal.
function announce(text) {
  const say = $('#say'), plain = (text || '').replace(/\s+/g, ' ').trim();
  if (say && say.textContent !== plain) say.textContent = plain;
}
// Ein Wort oder fester Satz vom Server (Punktename, Farbe, Phase) in der Sprache der Seite, fertig für HTML
const serverText = (text) => esc(messageText({ text }));
// Grund einer abgelehnten Aktion in der Sprache der Seite, ohne Antwort des Servers der Ersatztext. Nie r.error direkt zeigen, das ist immer Deutsch.
const refusalText = (r, fallback = 'Das hat nicht geklappt') => (r?.error ? messageText({ text: r.error, m: r.m }) : I18n.t(fallback));
// Dasselbe für einen Fehler aus einer Anfrage an den Hub (profileRequest, DiscordAccess.json) oder aus der Seite selbst
const errorText = (e, fallback) => refusalText({ error: e?.message, m: e?.m }, fallback);
// Abgelehnte Aktion melden. send() ruft das selbst auf – danach keine zweite Meldung ausgeben.
const toastFailure = (r, fallback) => toast(refusalText(r, fallback), true);
// Anfrage an den Server. Reißt die Verbindung vor der Antwort ab, kommt diese nie mehr: dann { ok: false, lost: true }, und ob die Anfrage
// noch angekommen ist, zeigt erst der nächste Stand. Eine Anfrage ohne Verbindung geht mit der nächsten Verbindung hinaus.
const unanswered = new Map(); // abbrechen → ist die Anfrage schon unterwegs?
let offline = false; // Verbindung verloren. Gleich nach dem Laden der Seite steht sie auch noch nicht, dann geht eine Anfrage einfach mit ihr hinaus.
socket.on('connect', () => { offline = false; for (const lose of unanswered.keys()) unanswered.set(lose, true); });
socket.on('disconnect', () => { offline = true; for (const [lose, sent] of unanswered) if (sent) lose(); });
function request(event, data = {}) {
  return new Promise((resolve) => {
    const finish = (r) => { unanswered.delete(lose); resolve(r); }, lose = () => finish({ ok: false, lost: true });
    unanswered.set(lose, socket.connected);
    socket.emit(event, data, finish);
  });
}
// Anfrage auf einen Klick hin. Ohne Verbindung gleich ablehnen: Gesammelte Klicks kämen beim Wiederverbinden alle auf einmal und vor der Rückkehr
// an den Tisch an. Ab 40 bremst der Server, und man verlöre den Platz.
const attempt = (event, data) => (offline ? Promise.resolve({ ok: false, error: 'Keine Verbindung. Versuch es gleich noch einmal.' }) : request(event, data));
// Aktion am Tisch, jede Absage wird gemeldet
async function send(event, data = {}) {
  const r = await attempt(event, data);
  if (r?.lost) socket.once('connect', () => toast('Verbindung war kurz weg. Schau nach, ob deine Aktion angekommen ist.', true));
  else if (!r?.ok) toastFailure(r);
  return r;
}
/** Nach der Zusage: Abgeschickter Text verschwindet aus dem Feld, inzwischen Weitergetipptes bleibt. Das Feld vorher frisch suchen, es kann ein neues sein. */
function clearSent(field, text) {
  const now = field?.value.trimStart();
  if (now?.startsWith(text)) field.value = now.slice(text.length).trimStart();
}

// Kleine Symbole als Inline-SVG – nur wo sie Bedeutung tragen
const svg = (d, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  pause: svg('<path d="M9 5v14M15 5v14"/>'),
  play: svg('<path d="M7 5l12 7-12 7z"/>', 'fill'),
  offline: svg('<path d="M3 3l18 18"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M5 12.6a10 10 0 0 1 4.3-2.4M14.7 10.2A10 10 0 0 1 19 12.6"/><path d="M12 20h.01"/>'),
  crown: svg('<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>', 'crown fill'),
  more: svg('<circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/>', 'fill'),
};

// Eigener Bestätigungsdialog (statt confirm/prompt): Titel, ein Satz, Abbrechen links, Aktion rechts.
// <dialog> hält den Fokus im Dialog, Esc schließt. Ergebnis: false, true oder der eingegebene Wert.
// cancel/cancelValue: eigener Text für den linken Knopf; wer ihn drückt, bekommt cancelValue (Esc bleibt „nichts tun“).
// content() liefert alles, auch noch einmal nach einem Sprachwechsel bei offener Frage. Dann ändern sich nur die Texte.
let questions = 0;
function ask(content) {
  const first = content(), { danger = false, input = null, cancelValue } = first;
  if (!danger && !input && prefs.confirmations === false) return Promise.resolve(true); // V2-15: Alltagsbestätigungen abschaltbar; Gefährliches fragt immer
  const d = $('#dlg');
  if (d.open) d.close();
  const extra = $('#dlg-extra'), okBtn = $('#dlg-ok');
  extra.innerHTML = '';
  extra.hidden = !input;
  let field = null;
  if (input) {
    field = document.createElement('input');
    field.className = 'input';
    field.type = input.type || 'text';
    field.value = input.value ?? '';
    field.readOnly = !!input.readOnly;
    if (input.maxLength) field.maxLength = input.maxLength;
    // Enter = Aktion (sonst würde das Formular den ersten Knopf, also „Abbrechen“, auslösen)
    field.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) d.close('ok'); } }); // gehalten hat Enter die Rückfrage erst geöffnet
    extra.append(field);
  }
  okBtn.className = 'btn ' + (danger ? 'btn-danger' : 'btn-brass');
  $('#dlg-cancel').hidden = !!input?.noCancel;
  const fill = ({ title, text = '', ok = 'OK', cancel = I18n.t('Abbrechen'), input: words }) => { // feste Texte; wer Werte einsetzt, übersetzt vorher
    $('#dlg-title').textContent = I18n.t(title); $('#dlg-text').textContent = I18n.t(text); okBtn.textContent = I18n.t(ok); $('#dlg-cancel').textContent = cancel;
    if (field) { field.setAttribute('aria-label', words.label || I18n.t(title)); if (words.placeholder) field.placeholder = words.placeholder; }
  };
  fill(first); filled.set(d, () => fill(content()));
  const number = ++questions;
  return new Promise((res) => {
    d.returnValue = '';
    d.addEventListener('close', function closed() {
      const newest = number === questions;
      if (newest && d.open) return; // „close“ der vorigen Frage. Es kommt erst an, wenn diese hier schon offen ist
      d.removeEventListener('close', closed);
      if (newest && d.returnValue === 'ok') res(field && !field.readOnly ? field.value : true);
      else res(newest && d.returnValue === 'cancel' && cancelValue !== undefined ? cancelValue : false);
    });
    d.showModal();
    if (field && !field.readOnly) { field.focus(); field.select(); }
    else if (field) { okBtn.focus(); field.select(); }
    else (danger ? $('#dlg-cancel') : okBtn).focus();
  });
}

// Link in die Zwischenablage. Wo der Browser das nicht erlaubt (ohne HTTPS, abgelehnt), steht er zum Selbstkopieren im Dialog.
async function copyLink(link, { title = 'Einladungslink', done = 'Link kopiert – schick ihn in eure Gruppe' } = {}) {
  try { await navigator.clipboard.writeText(link); toast(done); }
  catch { ask(() => ({ title: I18n.t(title), text: I18n.t('Kopieren hat nicht geklappt. Markier den Link und kopier ihn selbst.'), ok: I18n.t('Fertig'), input: { value: link, readOnly: true, noCancel: true, label: I18n.t(title) } })); }
}

/** Eine Datei speichern, die im Browser entstanden ist */
function saveFile(name, blob) {
  const url = URL.createObjectURL(blob), a = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Dialog beim ersten Öffnen anlegen, danach wiederverwenden. closeOn: Auswahl der Schließen-Knöpfe – dann schließt auch ein Klick
// neben den Dialog. setup: Zuhörer, die der Dialog genau einmal braucht.
function dialogElement(id, { className = 'dlg', labelledby = '', closeOn = '', setup } = {}) {
  let d = document.getElementById(id);
  if (d) return d;
  d = document.createElement('dialog');
  d.id = id; d.className = className;
  if (labelledby) d.setAttribute('aria-labelledby', labelledby);
  if (closeOn) d.addEventListener('click', (e) => { if (e.target === d || e.target.closest(closeOn)) d.close(); });
  setup?.(d);
  document.body.append(d);
  return d;
}

// Fenster, deren Inhalt beim Öffnen aus dem Spielstand entsteht: „Kurz erklärt“ und „Ansehen“. Wechselt bei offenem Fenster die Sprache
// (etwa in einem zweiten Tab), wird es neu gefüllt. fill() schreibt den Inhalt, focus nennt den Knopf, der den Fokus bekommt.
const filled = new Map();
/** Ein offenes Fenster neu füllen und behalten, was angekreuzt oder in Felder ohne id getippt ist (die mit id stellt languagechange wieder her).
 *  Felder erkennt es an ihren data-Angaben und Haken auch an ihrem Wert, denn der Stand kann neuer sein: Dann steht an derselben Stelle etwas anderes. */
function keepChoices(dialog, refill) {
  const tick = (el) => /checkbox|radio/.test(el.type), fields = () => [...dialog.querySelectorAll('input:not([id]), textarea:not([id])')].map((el) => [JSON.stringify([el.dataset, tick(el) && el.value]), el]);
  const before = new Map(fields().map(([key, { checked, value }]) => [key, { checked, value }]));
  refill();
  for (const [key, el] of fields()) {
    const { checked, value } = before.get(key) || el;
    if (el.checked !== checked) { el.checked = checked; el.dispatchEvent(new Event('change', { bubbles: true })); }
    else if (!tick(el)) el.value = value;
  }
}
function openFilled(d, fill, focus) {
  filled.set(d, () => { fill(); d.querySelector(focus).focus(); });
  fill();
  if (!d.open) d.showModal();
  d.querySelector(focus).focus();
}

// Kurzregeln („?“ am Tisch): ein paar Zeilen und die Hausregeln, die an diesem Tisch gelten.
// Zeilen sind HTML aus dem Spielcode (keine Eingaben von Spielern).
// content() liefert Titel und Zeilen, auch noch einmal nach einem Sprachwechsel bei offenem Fenster.
function fillHelp(d, content) {
  const { title, short, house = [], more = null } = content();
  d.innerHTML = I18n.html`<div class="help-body"><h2 id="help-title">${esc(title)}</h2>
    <ul class="help-list">${short.map((l) => `<li>${I18n.html(l)}</li>`).join('')}</ul>
    ${house.length ? I18n.html`<h3>Hausregeln an diesem Tisch</h3><ul class="help-list house">${house.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
    <div class="dlg-actions">${more ? I18n.html('<button class="btn btn-ghost" data-help-more>Alle Regeln</button>') : '<span></span>'}<button class="btn btn-brass" data-help-close>Alles klar</button></div></div>`;
  d.querySelector('[data-help-more]')?.addEventListener('click', () => { d.close(); more(); });
}
function showHelp(content) {
  const d = dialogElement('help-dlg', { className: 'dlg help-dlg', labelledby: 'help-title', closeOn: '[data-help-close]' });
  openFilled(d, () => fillHelp(d, content), '[data-help-close]');
}

// ---------- Töne (EXP-F1; alte API bleibt für alle Spiele erhalten) ----------
let soundEngine;
const activeSoundGame = () => window.Singleplayer?.active || (!parked && session?.game) ||
  document.querySelector('#game-root:not([hidden]) [data-scene]')?.dataset.scene || null;
const soundReady = import('/sound/engine.js').then(({ createSoundEngine }) => {
  soundEngine = createSoundEngine({
    settings: () => ({ ...(typeof Settings !== 'undefined' ? Settings.get().sound : {}), enabled: prefs.sound !== false }),
    game: activeSoundGame,
    // EXP-F5: Atmosphäre schweigt während einer gemeinsamen Spielpause.
    paused: () => !!document.querySelector('#game-root.game-paused'),
  });
  return soundEngine;
}).catch(() => null); // fehlendes Web Audio darf ein Spiel nie blockieren
function soundCall(method, ...args) {
  if (soundEngine) return soundEngine[method](...args);
  const requested = performance.now();
  // Nur der erste Modulimport wird abgewartet, keine alten Züge nachladen oder nach einem Seitenwechsel abspielen.
  const game = activeSoundGame();
  return soundReady.then(engine => engine && performance.now() - requested < 600 && activeSoundGame() === game ? engine[method](...args) : false);
}
window.Sound = {
  use: (palette) => soundCall('use', palette),
  prepare: (game) => soundCall('prepare', game),
  play: (event, opts) => soundCall('play', event, opts),
  tone: (event, note, opts) => soundCall('tone', event, note, opts),
  ambient: (name) => soundCall('ambient', name),
  // Nur lesend, für Tests und Einstellungen: welche Atmosphäre der Tisch will und ob sie gerade läuft.
  state: () => ({ ambient: soundEngine?.ambientScene ?? null, playing: !!soundEngine?.ambientPlaying }),
  // Wie viele Aufnahmen (Kenney, CC0) schon dekodiert bereitliegen – für Tests und die Hörprobe.
  samplesReady: () => soundEngine?.samplesReady ?? 0,
};
function beep(freq = 660, ms = 120, vol = 0.05, type = 'sine') { return soundCall('beep', freq, ms, vol, type); }
const SFX = Object.fromEntries(['card', 'draw', 'shuffle', 'dice', 'call', 'catch', 'hit', 'skip', 'drum', 'chips', 'splash', 'done', 'win', 'end'].map(name => [name, () => Sound.play(name)]));
const sfx = (name) => SFX[name]?.();

// ---------- Erste Schritte: beim ersten Spiel einer Art eine kurze Einführung in 3 Schritten ----------
// Wird pro Browser gemerkt (poker:intro); unter „Ich“ abschaltbar (prefs.intros).
usePrefs({ intros: true });
// Einführungstext: Im Wörterbuch steht der ganze Satz samt Auszeichnung. Stück für Stück wäre „<b>Karte</b>“ hier eine Landkarte.
const introText = (text) => { const whole = I18n.t(text); return whole === text ? I18n.html(text) : whole; };
function showIntro(gameId, title, steps, force = false) {
  const seen = store.get('poker:intro', {});
  if (!force && (!prefs.intros || seen[gameId] || !steps?.length)) return;
  seen[gameId] = true;
  store.set('poker:intro', seen);
  const d = dialogElement('intro-dlg', { className: 'dlg help-dlg intro-dlg', labelledby: 'intro-title' });
  let k = 0;
  const draw = () => {
    const [head, text] = steps[k];
    d.innerHTML = I18n.html`<div class="help-body"><small class="intro-step">Erste Schritte · ${esc(I18n.t(title))} · Schritt ${k + 1} von ${steps.length}</small>
      <h2 id="intro-title">${uiText(head)}</h2><p class="intro-text">${introText(text)}</p>
      <div class="intro-dots" aria-hidden="true">${steps.map((_, i) => `<i class="${i === k ? 'on' : ''}"></i>`).join('')}</div>
      <label class="toggle intro-off"><span>Keine Einführungen mehr zeigen<small>Wieder einschalten unter „Ich“</small></span><input type="checkbox" role="switch" data-intro-off ${prefs.intros ? '' : 'checked'}></label>
      <div class="dlg-actions"><button class="btn btn-ghost" data-intro="skip">${k ? I18n.t('Zurück') : I18n.t('Überspringen')}</button>
        <button class="btn btn-brass" data-intro="next">${k === steps.length - 1 ? I18n.t('Los geht’s') : I18n.t('Weiter')}</button></div></div>`;
    d.querySelector('[data-intro="next"]').focus();
  };
  d.onclick = (e) => {
    const b = e.target.closest('[data-intro]');
    if (!b) return;
    if (b.dataset.intro === 'next') { if (k < steps.length - 1) { k++; draw(); } else d.close(); }
    else if (k) { k--; draw(); } else d.close();
  };
  d.onchange = (e) => { if (e.target.matches('[data-intro-off]')) { prefs.intros = !e.target.checked; savePrefs(); } };
  draw();
  if (!d.open) d.showModal();
}
// Alle Einführungen wieder zeigen (Schalter unter „Ich“ wieder an)
function resetIntros() { store.set('poker:intro', {}); }

// ---------- Spielmodule ----------
// Ein Modul ist ein Objekt mit show() (Spiel einblenden), onState(state) (neuer Stand vom Server)
// und optional onPrefs() (persönliche Einstellungen geändert).
const GAME_MODULES = {};
const gameLoads = {};
let current = null;   // laufendes Spielmodul
let mounted = null;   // dessen Oberfläche gerade in #game-root steckt
let lastState = null; // letzter Stand vom Server – kommt oft, bevor das Modul geladen ist
// Zwischen Drücken und Loslassen der Maus- oder Leertaste bleibt die Seite stehen: Tauscht ein neuer Stand den Knopf gerade dann aus, meldet der
// Browser keinen Klick. Der neueste Stand je Ansicht erscheint direkt nach dem Loslassen, beim längeren Halten und Ziehen nach einer halben Sekunde.
const mousePress = (() => {
  const waiting = new Map();
  let pressed = false, limit = 0;
  function release() {
    pressed = false; clearTimeout(limit);
    const views = [...waiting.values()]; waiting.clear();
    for (const show of views) show();
  }
  const press = () => { pressed = true; clearTimeout(limit); limit = setTimeout(release, 500); };
  document.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' && e.button === 0) press(); }, true); // ein Fingertipp trifft den neuen Knopf an derselben Stelle
  // Die Leertaste klickt wie die Maus erst beim Loslassen, Enter dagegen sofort
  document.addEventListener('keydown', (e) => { if (e.key === ' ' && !e.repeat && !e.defaultPrevented && e.target.matches?.('button, summary, [type=checkbox], [type=radio]')) press(); });
  // Der Klick kommt noch vor diesem Aufruf. Wird eine Karte gezogen, meldet der Browser statt pointerup nur dragend
  for (const event of ['pointerup', 'dragend', 'keyup']) document.addEventListener(event, () => { if (pressed) setTimeout(release); }, true);
  return { hold(view, show) { if (pressed) waiting.set(view, show); else show(); } };
})();
// Zweiter Klick eines Doppelklicks: Er träfe nach dem Neuzeichnen oft schon den nächsten Knopf und soll dort nichts auslösen. detail allein
// genügt nicht: Der Browser zählt auch einen ersten Klick mit, der die Seite nie erreicht hat, weil der Knopf gesperrt war oder gerade
// ausgetauscht wurde. Deshalb muss die Seite den ersten an derselben Stelle wirklich gesehen haben.
const repeatedClick = (() => {
  let seen = null, before = null;
  document.addEventListener('click', (e) => { before = seen; seen = e; }, true);
  return (e) => e?.detail > 1 && !!before && e.timeStamp - before.timeStamp < 1000 && Math.hypot(e.clientX - before.clientX, e.clientY - before.clientY) < 40;
})();
function applyRoomView(view) {
  roomViewAudit?.beforeRender(view, socket);
  let applied = false;
  try { current.onState(view); applied = true; }
  finally { roomViewAudit?.afterRender(applied); }
}
function registerGame(id, mod) { GAME_MODULES[id] = mod; }
// Spielarten, die die Oberfläche eines anderen Spiels nutzen (Omaha ist Poker mit vier Karten)
const GAME_FILES = { omaha: 'poker' };
async function loadGame(id) {
  // Ein schneller Reconnect kann schon während des Parsens eintreffen. Erst alle
  // gemeinsamen Bausteine (kitGame/partyGame/soloGame) laden, dann das Spielskript.
  if (document.readyState === 'loading') await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  if (GAME_MODULES[id]) return Promise.resolve(GAME_MODULES[id]);
  if (!/^[a-z0-9-]{1,30}$/.test(id)) return Promise.reject(new Error(I18n.t('Dieses Spiel gibt es nicht')));
  if (GAME_FILES[id]) return loadGame(GAME_FILES[id]).then((m) => (GAME_MODULES[id] = m));
  gameLoads[id] ||= new Promise((res, rej) => {
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = `/games/${id}/${id}.css`;
    const js = document.createElement('script');
    js.src = `/games/${id}/${id}.js`;
    let ready = 0;
    const done = () => {
      if (++ready < 2) return;
      if (GAME_MODULES[id]) res(GAME_MODULES[id]); else { delete gameLoads[id]; rej(new Error(I18n.t('Das Spiel konnte nicht geladen werden'))); }
    };
    css.addEventListener('load', done); css.addEventListener('error', done); // ohne Stylesheet geht es zur Not auch
    js.addEventListener('load', done);
    js.addEventListener('error', () => { delete gameLoads[id]; rej(new Error(I18n.t('Das Spiel konnte nicht geladen werden'))); });
    document.head.append(css);
    document.body.append(js);
  });
  return gameLoads[id];
}

// ---------- Verlauf: Raum = /?t=CODE, Startseite = /#seite ----------
// Ein Raum hat immer die Adresse /?t=CODE, die Startseite nie ein ?t=. Raum betreten = pushState, damit „Zurück“ sauber zur Startseite führt.
// „Zurück“ aus dem Raum parkt den Raum: Wir bleiben am Tisch angemeldet (Platz bleibt), sehen aber die Startseite;
// der Tisch steht dort unter „Weiterspielen“, und „Vor“ führt wieder an den Tisch.
const roomCodeFromUrl = () => (new URLSearchParams(location.search).get('t') || '').toUpperCase();
let parked = false;
function pushRoomUrl(code) {
  if (roomCodeFromUrl() === code) { if (location.hash) history.replaceState({ room: code }, '', '/?t=' + code); return; } // Link oder Neuladen: die Adresse stimmt schon
  history.pushState({ room: code }, '', '/?t=' + code);
}

// Ins Spiel wechseln, sobald das Modul geladen ist
async function enterGame(r) {
  window.Singleplayer?.leave();
  const prev = session;
  const game = r.game || 'poker';
  const reload = (mounted && mounted !== game) || (prev && prev.code !== r.code);
  if (reload && !parked) current?.onHide?.();
  session = { code: r.code, token: r.token, game };
  store.set('poker:session:' + r.code, r.token);
  store.set('poker:last', r.code);
  if (typeof markPlayed === 'function') markPlayed(game); // Startseite: „zuletzt gespielt“
  pushRoomUrl(r.code);
  // Anderes Spiel oder anderer Raum als der, der in dieser Seite hängt: frisch laden (saubere Oberfläche, neue Verbindung).
  // Die Adresse steht schon richtig, und location.reload() legt keinen weiteren Verlaufseintrag an.
  if (reload) { location.reload(); return; }
  try { current = await loadGame(game); } catch (e) { session = null; showLobby(errorText(e)); return; }
  if (!session) return; // inzwischen rausgeflogen
  mounted = game;
  if (roomCodeFromUrl() !== r.code) { parked = true; socket.emit('park', {}); resumeAt = 0; loadResume(); return; } // während des Ladens schon wieder zurück zur Startseite
  showRoom();
}
// Den geladenen Tisch zeigen: beim ersten Öffnen und bei jeder Rückkehr. Gegenstück zu onHide() – das Spiel gibt dort frei, was es hier wieder anmeldet.
function showRoom() {
  if (!parked && !$('#game-root').hidden) return; // schon da, etwa nach zwei schnellen Klicks auf denselben Tisch
  parked = false;
  $('#hub').hidden = true;
  $('#game-root').hidden = false;
  current.show();
  if (typeof CardWorlds !== 'undefined') CardWorlds.reapply(); // der Raumstand kam schon vor der Join-Bestätigung, also vor session
  if (lastState && (!lastState.game || lastState.game === mounted)) applyRoomView(lastState); // nie den Stand eines anderen Spiels in dieses Modul geben
}
// Gemeinsamer Teil des Host-Menüs „Spiel beenden“: zwei Knöpfe mit eigenen Bestätigungsdialogen
function endGameHTML(running, noun = I18n.t('Runde')) {
  return I18n.html`<h3>Spiel beenden</h3>
    <div class="danger-zone">
      <button class="btn btn-outline-red" data-end="abort" ${running ? '' : `disabled title="${I18n.html`Gerade läuft keine ${noun}`}"`}>Aktive ${noun} abbrechen</button>
      <p class="hint" style="margin:0">Die ${noun} endet sofort ohne Wertung. Karten, Einsätze und Chips gehen zurück auf den Stand davor.</p>
      <button class="btn btn-outline-red" data-end="close">Tisch schließen</button>
      <p class="hint" style="margin:0">Alle landen auf der Startseite, der Tisch und sein Code sind danach weg. Schon eingetragene Ergebnisse bleiben in der Bestenliste.</p>
    </div>`;
}
async function endGameClick(kind, roundWord = 'Runde') {
  const noun = () => I18n.t(roundWord);
  if (kind === 'abort') {
    if (await ask(() => ({ title: I18n.html`Aktive ${noun()} abbrechen?`, text: I18n.html`Die ${noun()} endet sofort ohne Wertung. Einsätze und Chips gehen zurück, danach wartet der Tisch auf den Start.`, ok: I18n.html`${noun()} abbrechen`, danger: true }))) {
      if ((await send('abortRound')).ok) toast(I18n.html`${noun()} abgebrochen`);
    }
  } else if (kind === 'close') {
    if (await ask(() => ({ title: I18n.t('Tisch schließen?'), text: I18n.t('Alle gehen zur Startseite, der Tisch wird gelöscht und der Code wird frei. Ergebnisse bleiben in der Bestenliste.'), ok: I18n.t('Tisch schließen'), danger: true }))) {
      send('closeTable');
    }
  }
}
// Der Host hat den Tisch geschlossen (oder man selbst): Token vergessen, zur Startseite
socket.on('closed', (c) => {
  if (!session) return;
  const code = session.code;
  store.set('poker:session:' + code, null);
  if (store.get('poker:last', null) === code) store.set('poker:last', null);
  leaveGame();
  showHub();
  toast(messageText(c) || I18n.t('Der Tisch wurde geschlossen'), true);
});
function leaveGame() {
  roomViewAudit?.invalidate();
  session = null; lastState = null; parked = false;
  current?.onHide?.();
  $('#game-root').hidden = true;
  announce('');
  if (typeof CardWorlds !== 'undefined') CardWorlds.clear();
}
// ---------- „Ansehen“: gemeinsame Ansicht für offene Informationen (Stapel, Züge, Blätter) ----------
// Zeigt nur, was alle am Tisch ohnehin sehen dürfen. Am Handy als Blatt von unten, am großen Bildschirm mittig.
// Schließen: Knopf, Klick daneben oder Esc. sheet() liefert { title, sections: [{ title, note?, html }] } (HTML aus dem Spielcode, Texte von Spielern vorher mit esc())
function openLook(sheet) {
  const d = dialogElement('look-dlg', { className: 'look-dlg', labelledby: 'look-title', closeOn: '[data-look-close]' });
  openFilled(d, () => fillLook(d, sheet()), '[data-look-close]');
}
function fillLook(d, { title = I18n.t('Ansehen'), sections = [] }) {
  d.innerHTML = I18n.html`<div class="look-grip" aria-hidden="true"></div>
    <div class="look-head"><h2 id="look-title">${esc(title)}</h2>
      <button type="button" class="icon-btn" data-look-close aria-label="Schließen">${svg('<path d="M6 6l12 12M18 6L6 18"/>')}</button></div>
    <div class="look-body">${sections.map((s) => `<section class="look-sec"><h3>${esc(s.title)}</h3>${s.note ? `<p class="hint">${esc(s.note)}</p>` : ''}${s.html}</section>`).join('') || I18n.html('<p class="hint">Noch nichts zu sehen.</p>')}</div>`;
}
// Fächer: Karten von unten nach oben, die oberste ist hervorgehoben und beschriftet
function lookFan(cardsHTML, { topLabel = I18n.content('oben', 'top') } = {}) {
  if (!cardsHTML.length) return I18n.html('<p class="hint">leer</p>');
  return `<div class="look-fan" role="list">${cardsHTML.map((c, i) => `<div class="look-card${i === cardsHTML.length - 1 ? ' top' : ''}" role="listitem">${c}${i === cardsHTML.length - 1 ? `<small>${esc(topLabel)}</small>` : ''}</div>`).join('')}</div>`;
}
// Liste der Züge dieser Runde (neuester oben): die letzten n offen, der Rest ausklappbar. detail(m) darf HTML liefern.
function lookMoves(moves, { filter = null, n = 10, detail = null } = {}) {
  const list = (moves || []).filter((m) => (filter ? filter(m) : true)).slice().reverse();
  if (!list.length) return I18n.html('<p class="hint">Noch keine Züge in dieser Runde.</p>');
  const row = (m) => `<li><b>${esc(m.n)}</b> ${esc(messageText({ text: m.t, m: m.m }))}${detail ? ' ' + (detail(m) || '') : ''}</li>`;
  return `<ol class="look-moves">${list.slice(0, n).map(row).join('')}</ol>${list.length > n ? I18n.html`<details><summary>Alle ${list.length} Züge</summary><ol class="look-moves">${list.slice(n).map(row).join('')}</ol></details>` : ''}`;
}

// Home-Knopf oben links in jedem Spiel: Startseite mit Platz behalten, oder den Tisch ganz verlassen
const homeButtonHTML = () => I18n.html`<button class="home-btn" data-home="open" title="Zur Startseite" aria-label="Zur Startseite">${svg('<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/><path d="M10 20v-6h4v6"/>')}<span>Start</span></button>`;
// Platz behalten: der Server behandelt uns wie bei einem Verbindungsabbruch (Zug-Timer, Pause), der Tisch steht unter „Weiterspielen“
function parkRoom() {
  if (!session || parked) return;
  parked = true;
  current?.onHide?.();
  announce('');
  socket.emit('park', {}); // sofort: Der nächste Klick eröffnet vielleicht schon einen anderen Tisch
  showHub();
}
// Tisch endgültig verlassen: Token vergessen, Server räumt die Runde auf (und schließt den Raum, wenn niemand mehr da ist)
function leaveTable() {
  if (!session) return;
  const code = session.code;
  socket.emit('leave', {}, () => {});
  store.set('poker:session:' + code, null);
  if (store.get('poker:last', null) === code) store.set('poker:last', null);
  leaveGame();
  showHub();
}
function openHomeDialog() {
  const d = $('#home-dlg');
  if (d.open) return;
  d.returnValue = '';
  d.showModal();
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-home="open"]')) { openHomeDialog(); return; }
  const a = e.target.closest('#home-dlg [data-home-do]');
  if (!a) return;
  $('#home-dlg').close();
  if (a.dataset.homeDo === 'park') {
    parkRoom();
  } else if (a.dataset.homeDo === 'leave') {
    leaveTable();
  }
});
// Vor/Zurück im Browser: Startseite ↔ Raum
async function returnToRoom() {
  if (mounted !== session.game) { parked = false; location.reload(); return; } // der Host hat das Spiel gewechselt, während wir auf der Startseite waren
  // Zurück an den Tisch: mit dem Token wieder anmelden, der Server schickt den frischen Stand
  const { code, token } = session, r = await joinByUrl({ code, token });
  if (!r || session?.code !== code) return;
  if (!r.ok) { store.set('poker:session:' + code, null); toastFailure(r); leaveGame(); showHub(); return; }
  showRoom();
}
window.addEventListener('popstate', () => {
  if (typeof showHub !== 'function') return; // die Seite lädt noch, hub.js liest die Adresse gleich selbst
  const code = roomCodeFromUrl();
  if (!code) {
    if (hubVisible()) return; // nur eine Seite der Startseite (Hash) – das zeichnet hub.js
    if (session) { parkRoom(); return; } // Platz am Tisch behalten
    showHub('', { keepUrl: true });
    return;
  }
  if (session && session.code === code && mounted) { returnToRoom(); return; }
  openRoomByUrl();
});
// Aus dem Rückwärts-/Vorwärts-Cache (bfcache) zurück: die Verbindung dieser Seite ist tot, also sauber neu laden
window.addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
// Statt eines schwarzen Bildschirms: Ist der Raum sichtbar, aber nichts gemountet oder keine Verbindung da, kommt nach 3 s ein Hinweis
const watchedRoom = $('#game-root'), lostBanner = $('#lost');
let roomNotice = null;
const roomUnavailable = () => watchedRoom.isConnected && !watchedRoom.hidden && (!mounted || !socket.connected || !lastState);
function syncRoomNotice() {
  if (!roomUnavailable()) {
    clearTimeout(roomNotice);
    roomNotice = null;
    lostBanner.hidden = true;
  } else if (roomNotice === null && lostBanner.hidden) {
    roomNotice = setTimeout(() => {
      roomNotice = null;
      if (roomUnavailable()) lostBanner.hidden = false;
    }, 3000);
  }
}
new MutationObserver(syncRoomNotice).observe(watchedRoom, { attributes: true, attributeFilter: ['hidden'] });
$('#lost-reload').addEventListener('click', () => location.reload());

// ---------- Startseite ----------
// Die Startseite (Hub) liegt in hub.js: Profil, Seitenleiste, Tische, Spiele, Hosten, Bestenliste.

// Beitreten, weil die Adresse es sagt. Geht die Antwort verloren, fragt die Seite mit der nächsten Verbindung noch einmal, sonst bliebe sie leer.
// null: Die Adresse steht inzwischen woanders. Dann bleibt der Platz geparkt, und niemand wird an den Tisch zurückgeholt.
async function joinByUrl(data) {
  const address = roomCodeFromUrl();
  for (;;) {
    const r = await request('join', data);
    if (roomCodeFromUrl() !== address) { if (r?.ok) socket.emit('park', {}); return null; }
    if (!r?.lost) return r;
  }
}
// Adresse mit ?t=CODE (Neuladen, Link, „Vor“): mit Token wieder an den Tisch, sonst mit dem Profil beitreten (ohne Profil erst der Profil-Dialog)
async function openRoomByUrl() {
  const code = roomCodeFromUrl();
  if (!code) { showLobby(); return; }
  const token = store.get('poker:session:' + code, null);
  if (!token) { joinFromLink(code); return; }
  const r = await joinByUrl({ code, token });
  if (r?.ok) enterGame(r);
  else if (r) { store.set('poker:session:' + code, null); joinFromLink(code); }
}

// ---------- Verbindung ----------
socket.on('connect', () => {
  $('#offline').hidden = true;
  syncRoomNotice();
  if (session && !parked) socket.emit('join', { code: session.code, token: session.token }, (r) => { if (!r?.ok) { toastFailure(r); leaveGame(); showLobby(); } });
});
let dismissed = false; // diese Seite soll getrennt bleiben: anderer Tab, abgelaufene Anmeldung
socket.on('disconnect', (reason) => {
  roomViewAudit?.invalidate(); if (session) $('#offline').hidden = false; syncRoomNotice();
  // Trennt der Server von sich aus, etwa nach zu vielen Anfragen, verbindet Socket.IO nicht von allein neu
  if (reason === 'io server disconnect') setTimeout(() => { if (!dismissed) socket.connect(); }, 2000);
});
const toLogin = () => { dismissed = true; location.href = '/login?next=' + encodeURIComponent(location.pathname + location.search); };
// Verbindung abgelehnt? Dann ist meist das Passwort-Cookie abgelaufen → zur Passwort-Seite
socket.on('connect_error', async () => {
  try {
    const r = await fetch('/me', { credentials: 'same-origin' });
    if (r.status === 401) toLogin();
  } catch { /* Server nicht erreichbar – Socket.IO versucht es weiter */ }
});
// SEC-SOCKET-01: Anmeldung abgelaufen oder abgemeldet – der Server hat die Verbindung getrennt. Zur Anmeldung; ist der
// Zugang doch noch gültig (z. B. anderes Gerät), schickt /login sofort zurück. Der Platz-Token bleibt gespeichert, damit
// „Weiterspielen“ nach der Neuanmeldung den Platz wiederfindet (innerhalb der Offline-Frist).
socket.on('auth-expired', toLogin);
socket.on('replaced', () => { session = null; if (typeof CardWorlds !== 'undefined') CardWorlds.clear(); dismissed = true; current?.onHide?.(); roomViewAudit?.invalidate(); document.body.innerHTML = I18n.html('<main class="lobby"><div class="lobby-felt"><h1 class="wordmark">Spieleabend</h1><p class="lobby-sub">Du spielst gerade in einem anderen Tab weiter. Diesen Tab kannst du schließen.</p></div></main>'); syncRoomNotice(); });
socket.on('kicked', () => { if (session) store.set('poker:session:' + session.code, null); leaveGame(); toast(I18n.t('Der Host hat dich vom Tisch genommen'), true); showLobby(); });
socket.on('state', (st) => {
  roomViewAudit?.received(st, socket);
  receivedGameTimes.set(st, Date.now());
  lastState = st;
  syncRoomNotice();
  // Der Host hat das Spiel gewechselt: neu laden, das neue Spiel kommt automatisch (gleicher Raum, gleiches Token)
  if (session && st.game && st.game !== session.game) {
    const reload = mounted && !parked;
    if (reload) current?.onHide?.();
    session.game = st.game;
    if (reload) { location.reload(); return; }
  }
  mousePress.hold('table', () => { if (session && current && !parked && (!st.game || !mounted || st.game === mounted)) applyRoomView(st); });
});

// Optionen für Anfragen an die eigene API: eigene Sitzung, nie aus dem Zwischenspeicher. Schreibzugriffe tragen die Schutz-Kopfzeile,
// die der Server verlangt (rejectUnsafeWrite in server/security.js), und immer einen JSON-Rumpf.
function apiOptions(method = 'GET', body = {}) {
  const options = { method, credentials: 'same-origin', cache: 'no-store' };
  if (method !== 'GET') Object.assign(options, { headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'spieleabend' }, body: JSON.stringify(body) });
  return options;
}
// AUTH-01: Serverstatus für geschützte Ansichten. Eine Generation bindet ausstehende Antworten an den Kontokontext.
const DiscordAccess = (() => {
  let current = { required: true, active: false, login: false, code: 'discord-checking', viewer: null };
  let generation = 0, refreshId = 0, started = false, pending = null;
  const allowed = () => !current.required || current.active;
  function update(next) {
    if (!next || typeof next.required !== 'boolean' || typeof next.active !== 'boolean') return;
    if (['required', 'active', 'login', 'code', 'viewer'].every((key) => current[key] === next[key])) return;
    current = next;
    generation++;
    window.dispatchEvent(new Event('discordaccesschange'));
  }
  function invalidate() {
    refreshId++;
    pending = null;
    if (current.required) update({ ...current, active: false, code: 'discord-checking' });
  }
  function refresh(force = false) {
    if (!started || (!force && !current.required)) return;
    if (pending) return pending;
    const id = ++refreshId;
    pending = fetch('/api/discord-access', apiOptions())
      .then((response) => {
        if (!response.ok) throw new Error('Zugangsstatus nicht erreichbar');
        return response.json();
      })
      .then((status) => { if (id === refreshId) update(status); })
      .catch(() => {
        if (id === refreshId && current.required) update({ ...current, active: false, code: 'discord-unavailable' });
      })
      .finally(() => { if (id === refreshId) pending = null; });
    return pending;
  }
  const messages = {
    'discord-required': 'Für diesen Bereich ist eine aktive Discord-Anmeldung erforderlich.',
    'discord-configuration': 'Der Discord-Zugang ist nicht richtig eingerichtet.',
    'discord-checking': 'Discord-Zugang wird geprüft …',
    'discord-unavailable': 'Der Discord-Zugang kann gerade nicht geprüft werden.',
  };
  const message = () => I18n.t(messages[current.code] || messages['discord-required']);
  function notice() {
    const target = location.pathname + location.search + location.hash;
    const signin = current.code === 'discord-required' && current.login
      ? `<a class="btn btn-brass" href="/auth/discord/login?next=${esc(encodeURIComponent(target))}">${I18n.t('Mit Discord anmelden')}</a>` : '';
    return `<p class="notice" role="status">${esc(message())}</p>${signin}`;
  }
  async function json(path, options, protectedRoute = true) {
    if (protectedRoute && !allowed()) throw new Error(message());
    const before = generation;
    const response = await fetch(path, options);
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Bitte melde dich erneut auf der Seite an');
    const payload = await response.json();
    if (before !== generation) throw new Error(message());
    if (!response.ok && ['discord-required', 'discord-configuration'].includes(payload.code)) {
      refreshId++;
      pending = null;
      update({ ...current, required: true, active: false, login: payload.code === 'discord-required', code: payload.code });
    }
    if (!response.ok) throw Object.assign(new Error(payload.error || 'Die Anfrage ist fehlgeschlagen'), { status: response.status, m: payload.m });
    return payload;
  }
  return { allowed, update, invalidate, refresh, notice, json, message, start: () => { started = true; } };
})();
let sawSocketConnect = false;
socket.on('connect', () => {
  if (sawSocketConnect) DiscordAccess.refresh(true);
  sawSocketConnect = true;
});
// Anfrage im Namen des eigenen Profils (Planung, Ticket-Board): Schreibzugriffe tragen Name und Avatar.
const profileRequest = (path, method = 'GET', data = null) =>
  DiscordAccess.json(path, apiOptions(method, { ...data, name: profile.name, avatar: profile.avatar }));
// Blättern in Listen (Tickets, Planungen, Rückblicke). Die Knöpfe tragen data-<name>-page mit der Zielseite.
const pagerHTML = ({ name, className, label, page, pages }) => {
  const button = (target, text, off) => `<button type="button" class="btn" data-${name}-page="${target}" ${off ? 'disabled' : ''}>${text}</button>`;
  return pages > 1 ? I18n.html`<nav class="${className}" aria-label="${label}">${button(page - 1, I18n.t('Zurück'), page <= 1)}<span>Seite ${page} von ${pages}</span>${button(page + 1, I18n.t('Weiter'), page >= pages)}</nav>` : '';
};
// In diesem Browser geöffnete Planungen bzw. Rückblicke (UUIDs): neueste zuerst, höchstens 100
function knownIds(key) {
  const validId = (id) => typeof id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);
  const known = () => { const ids = store.get(key, []); return Array.isArray(ids) ? ids.filter(validId).slice(0, 100) : []; };
  const remember = (id) => { if (validId(id)) store.set(key, [id, ...known().filter((v) => v !== id)].slice(0, 100)); };
  return { validId, known, remember };
}
window.addEventListener('focus', () => DiscordAccess.refresh());
window.addEventListener('pageshow', (event) => { if (event.persisted) { DiscordAccess.invalidate(); DiscordAccess.refresh(true); } });
document.addEventListener('visibilitychange', () => { if (!document.hidden) DiscordAccess.refresh(); });
setInterval(() => { if (!document.hidden) DiscordAccess.refresh(); }, 15_000);

// ---------- Bestenliste über alle Abende ----------
// Daten von /api/ranked (view 'ranked': nur qualifizierte Ergebnisse) oder /api/leaderboard (view 'stats': alte, namensbasierte Statistik)
// Daten holen und als HTML-Teil bauen (Filter + Tabelle) – gleich für den Dialog am Tisch und die Seite #bestenliste der Startseite.
// pre = Präfix der Element-IDs (lb im Dialog, lbp auf der Seite), damit beide nie dieselben IDs haben.
async function fetchLeaderboard(game, period = 'all', view = 'ranked') {
  if (!DiscordAccess.allowed()) return null;
  try {
    const url = view === 'stats' ? '/api/leaderboard' : '/api/ranked';
    const r = await DiscordAccess.json(`${url}?game=${encodeURIComponent(game || '')}&period=${encodeURIComponent(period)}`, { credentials: 'same-origin', cache: 'no-store' });
    r.view = view === 'stats' ? 'stats' : 'ranked';
    return r;
  } catch { if (DiscordAccess.allowed()) toast(I18n.t('Die Bestenliste ist gerade nicht erreichbar'), true); return null; }
}
// Warum eine Runde nicht gewertet wird (Gründe aus server/ranked.js)
function rankedReasonText(reason) {
  return ({ bots: I18n.t('mit Computer-Mitspielern'), gast: I18n.t('ohne durchgehend aktive Discord-Sitzung'), 'zu-wenige': I18n.t('mit zu wenigen registrierten Menschen'), teilnehmer: I18n.t('Teilnehmerkreis änderte sich oder Konto mehrfach besetzt'), unbekannt: I18n.t('ohne gesicherte Wertung'), aus: I18n.t('bei ausgeschalteter Ranked-Wertung') })[reason] || I18n.t('nicht gewertet');
}
function leaderboardInner(r, pre = 'lb') {
  const ranked = r.view === 'ranked';
  const info = r.games.find((g) => g.id === r.game);
  const isPoker = r.game === 'poker' || r.game === 'omaha';
  const monthName = (m) => new Date(m + '-15T12:00:00').toLocaleDateString(I18n.locale, { month: 'long', year: 'numeric' });
  const fmtPoints = (n) => (isPoker ? `${n > 0 ? '+' : n < 0 ? '−' : '±'}${Math.abs(n).toLocaleString(I18n.locale)}` : n.toLocaleString(I18n.locale));
  const periods = ranked
    ? [['week', I18n.t('Diese Woche')], ['month', I18n.t('Dieser Monat')], ['all', I18n.t('Alles')]]
    : [['all', I18n.t('Alle Abende')], ...(r.months.includes(r.current) ? r.months : [r.current, ...r.months]).map((m) => [m, monthName(m)])];
  const games = ranked ? [{ id: 'all', name: I18n.t('Alle Spiele zusammen') }, ...[...r.games].sort(byGameName)] : [...r.games].sort(byGameName);
  const filters = I18n.html`<div class="lb-filters">
      <label class="field lb-wide"><span>Ansicht</span><select id="${pre}-view" class="input" data-${pre}><option value="ranked" ${ranked ? 'selected' : ''}>${I18n.t('Gewertet (Ranked)')}</option><option value="stats" ${ranked ? '' : 'selected'}>${I18n.t('Statistik, unbestätigt (alle Partien)')}</option></select></label>
      <label class="field"><span>Spiel</span><select id="${pre}-game" class="input" data-${pre}>${games.map((g) => `<option value="${esc(g.id)}" ${g.id === r.game ? 'selected' : ''}>${serverText(g.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Zeitraum</span><select id="${pre}-period" class="input" data-${pre}>${periods.map(([v, label]) => `<option value="${v}" ${v === r.period ? 'selected' : ''}>${esc(label)}</option>`).join('')}</select></label>
    </div>`;
  if (ranked) {
    const rows = r.rows.map((x, k) => I18n.html`<tr><td><span class="rank ${k < 3 ? 'r' + (k + 1) : ''}" aria-label="Platz ${k + 1}">${k + 1}</span></td>
      <td>${x.gameId ? `<button type="button" data-profile="${esc(x.gameId)}">${esc(x.name)}</button>` : esc(x.name)}</td><td class="num">${x.played}</td>
      <td class="num">${x.wins} <small>(${Math.round((100 * x.wins) / x.played)} %)</small></td>
      <td class="num">${x.avgPlace.toLocaleString(I18n.locale)}</td>${r.game === 'all' ? '' : `<td class="num ${isPoker ? (x.points > 0 ? 'pos' : x.points < 0 ? 'neg' : '') : ''}">${fmtPoints(x.points)}</td>`}</tr>`).join('');
    const s = r.summary || { ranked: 0, notRanked: 0, reasons: {} };
    const why = Object.entries(s.reasons).map(([k, n]) => `${n}× ${rankedReasonText(k)}`).join(', ');
    return I18n.html`${filters}
      <p class="lb-badge lb-badge-ranked">${I18n.t('Gewertet: beendete Partien mit mindestens zwei verschiedenen Konten und durchgehend aktiver Discord-Sitzung je Teilnehmer. Computer spielen ungewertet.')}</p>
      ${rows ? I18n.html`<div class="lb-scroll"><table class="standings lb-table"><thead><tr><th></th><th>Name</th><th class="num">${I18n.t(isPoker ? 'Hände' : 'Partien')}</th><th class="num">Siege</th><th class="num" title="${I18n.t('Durchschnittliche Platzierung')}">Ø Platz</th>${r.game === 'all' ? '' : `<th class="num">${serverText(info?.scoreLabel || 'Punkte')}</th>`}</tr></thead><tbody>${rows}</tbody></table></div>`
        : I18n.html`<p class="hint lb-empty">${I18n.t('In diesem Zeitraum gibt es noch keine gewerteten Partien. Jede Person braucht eine aktive Discord-Sitzung und ein eigenes Konto.')}</p>`}
      <p class="hint" style="margin:0">${I18n.t('Gewertet')}: ${s.ranked} · ${I18n.t('nicht gewertet')}: ${s.notRanked}${why ? ` (${esc(why)})` : ''}. ${I18n.t('Nicht gewertete Partien zählen weiter in der Statistik.')} ${I18n.t('Sortiert nach Siegen.')}</p>`;
  }
  const rows = r.rows.map((x, k) => I18n.html`<tr><td><span class="rank ${k < 3 ? 'r' + (k + 1) : ''}" aria-label="Platz ${k + 1}">${k + 1}</span></td>
    <td>${esc(x.name)}</td><td class="num">${x.played}</td>
    <td class="num">${x.wins} <small>(${Math.round((100 * x.wins) / x.played)} %)</small></td>
    <td class="num ${isPoker ? (x.points > 0 ? 'pos' : x.points < 0 ? 'neg' : '') : ''}">${fmtPoints(x.points)}</td></tr>`).join('');
  return I18n.html`${filters}
    <p class="lb-badge lb-badge-stats">${I18n.t('Unbestätigt: Statistik aller Partien, auch mit Computern, Gästen und nach altem Namen. Sie bestimmt keine gewertete Rangliste.')}</p>
    ${rows ? I18n.html`<div class="lb-scroll"><table class="standings lb-table"><thead><tr><th></th><th>Name</th><th class="num">${I18n.t(isPoker ? 'Hände' : 'Partien')}</th><th class="num">Siege</th><th class="num">${serverText(info?.scoreLabel || 'Punkte')}</th></tr></thead><tbody>${rows}</tbody></table></div>`
      : I18n.html('<p class="hint">In diesem Zeitraum wurde das noch nicht gespielt.</p>')}
    <p class="hint" style="margin:0">Sortiert nach Siegen. ${isPoker ? I18n.t('Eine Partie ist eine Hand, gezählt werden gewonnene und verlorene Chips.') : I18n.html`Eine Partie ist eine Runde. ${info?.lowWins ? I18n.t('Punkte: wenig ist gut.') : ''}`} Wiedererkannt wird man am Namen.</p>`;
}
let lbView = 'ranked', lbRequest = 0;
async function showLeaderboard(game, period, view = lbView) {
  const request = ++lbRequest;
  lbView = view;
  const d = dialogElement('lb-dlg', { className: 'dlg lb-dlg', labelledby: 'lb-title', closeOn: '[data-lb-close]', setup: (el) => {
    el.addEventListener('close', () => { lbRequest++; }); // eine Antwort, die erst danach kommt, öffnet den Dialog nicht wieder
    el.addEventListener('change', (e) => {
      if (!e.target.matches('[data-lb]')) return;
      const next = $('#lb-view').value;
      showLeaderboard($('#lb-game').value, next === lbView ? $('#lb-period').value : 'all', next);
    });
  } });
  const r = await fetchLeaderboard(game, period || 'all', view);
  if (request !== lbRequest || (!r && DiscordAccess.allowed())) return; // inzwischen etwas anderes gewählt oder geschlossen
  d.innerHTML = I18n.html`<div class="help-body"><h2 id="lb-title">Bestenliste</h2>${r && DiscordAccess.allowed() ? leaderboardInner(r, 'lb') : DiscordAccess.notice()}
    <div class="dlg-actions"><span></span><button class="btn btn-brass" data-lb-close>Schließen</button></div></div>`;
  if (!d.open) d.showModal();
}
window.addEventListener('discordaccesschange', () => {
  const d = $('#lb-dlg');
  if (!d) return;
  if (d.open) d.close();
  d.replaceChildren();
});
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-leaderboard]');
  if (t) showLeaderboard(t.dataset.leaderboard || 'poker');
});

// Optionale Computer-Mitspieler, für Poker und alle Rundenspiele gleich.
const botLevelName=level=>I18n.t(({easy:'Leicht',medium:'Mittel',hard:'Schwer'})[level]||'Mittel');
let addBotDifficulty='medium',botDraftRoom='';
function botBadgeHTML(state,id){
  const bot=(state.bots||[]).find(p=>p.id===id),player=(state.players||state.seats||[]).find(p=>p?.id===id);
  if(!bot&&!player?.bot)return '';
  return '<small class="bot-difficulty-badge"><span>Bot \u00b7 </span>'+esc(botLevelName(bot?.difficulty||player?.botDifficulty||'medium'))+'</small>';
}
function botControlsHTML(state,busy){
  const bots=state.bots||[],levels=state.botLevels||['medium'],single=levels.length===1;
  const key=state.code+':'+state.game+':'+(state.variant||'classic');if(botDraftRoom!==key){addBotDifficulty='medium';botDraftRoom=key;}
  const occupied=state.players?state.players.filter(p=>p.seated).length:state.seats.filter(Boolean).length,full=occupied>=(state.maxPlayers||state.settings.maxPlayers);
  const options=selected=>levels.map(level=>'<option value="'+level+'" '+(level===selected?'selected':'')+'>'+esc(botLevelName(level))+'</option>').join('');
  return '<section class="bot-controls" aria-label="'+I18n.t('Computer-Mitspieler')+'"><h3>'+I18n.t('Mit Bots spielen (optional)')+'</h3><p class="hint">'+(bots.length?I18n.count(bots.length,'Computer-Mitspieler am Tisch.','computer player at the table.|computer players at the table.')+' ':I18n.t('Ohne Bots.')+' ')+I18n.t(busy?'\u00c4nderungen gehen nach dieser Runde.':'Du startest die Runde wie gewohnt.')+'</p>'+(single?'<p class="hint" data-bot-single>'+I18n.t('Nur eine Stufe verf\u00fcgbar')+'</p>':'')+'<label class="bot-add-level">'+I18n.t('Schwierigkeit beim Hinzuf\u00fcgen')+' <select data-add-bot-level aria-label="'+I18n.t('Schwierigkeit beim Hinzuf\u00fcgen')+'" '+(busy||single?'disabled':'')+'>'+options(levels.includes(addBotDifficulty)?addBotDifficulty:'medium')+'</select></label> <button type="button" class="btn" data-add-bot '+(busy||full?'disabled':'')+'>'+I18n.t('Bot hinzuf\u00fcgen')+(full?' \u2013 '+I18n.t('Tisch voll'):'')+'</button>'+bots.map(p=>'<div class="bot-row"><span>'+esc(p.name)+' \u00b7 '+I18n.t('Computer')+'</span><label><span class="sr-only">'+esc(p.name)+': '+I18n.t('Schwierigkeit')+'</span><select data-bot-level="'+esc(p.id)+'" aria-label="'+esc(p.name)+': '+I18n.t('Schwierigkeit')+'" '+(busy||single?'disabled':'')+'>'+options(p.difficulty||'medium')+'</select></label><button type="button" class="btn btn-outline-red" data-remove-bot="'+esc(p.id)+'" aria-label="'+esc(p.name)+' '+I18n.t('entfernen')+'" '+(busy?'disabled':'')+'>'+I18n.t('Entfernen')+'</button></div>').join('')+'</section>';
}
document.addEventListener('change',e=>{
  if(e.target.matches('[data-add-bot-level]'))addBotDifficulty=e.target.value;
  if(e.target.matches('[data-bot-level]:not(:disabled)'))send('setBotDifficulty',{id:e.target.dataset.botLevel,difficulty:e.target.value});
});
document.addEventListener('click',e=>{
  const add=e.target.closest('[data-add-bot]:not(:disabled)');if(add)send('addBot',{difficulty:add.closest('.bot-controls')?.querySelector('[data-add-bot-level]')?.value||'medium'});
  const remove=e.target.closest('[data-remove-bot]:not(:disabled)');if(remove)send('removeBot',{id:remove.dataset.removeBot});
});

// Host-Schalter: Tisch nicht in der Liste der offenen Tische zeigen (privat, nur per Code/Link). Für Poker und alle Rundenspiele gleich.
function unlistedSwitchHTML(state) {
  return I18n.html`<label class="toggle"><span>Tisch nicht in der Liste zeigen<small>Privat: nur per Code oder Link erreichbar</small></span>
    <input type="checkbox" role="switch" data-unlisted ${state.unlisted ? 'checked' : ''}></label>`;
}
document.addEventListener('change', (e) => {
  const t = e.target.closest?.('[data-unlisted]');
  if (t) send('unlisted', { value: t.checked }).then((r) => { if (r?.ok) toast(t.checked ? I18n.t('Tisch ist jetzt privat – nur per Code oder Link') : I18n.t('Tisch steht wieder in der Liste')); else t.checked = !t.checked; });
});

// ADMIN-GAMES-02: Spiele-Auswahlfelder gruppiert nach Kategorie (feste Reihenfolge wie die Bibliothek), darin A–Z
const GAME_CATEGORY_TITLES = [['karten', 'Kartenspiele'], ['wuerfel', 'Würfelspiele'], ['brett', 'Brettspiele'], ['party', 'Partyspiele'], ['einzelspieler', 'Einzelspieler'], ['idle', 'Idle-Games']];
function gameOptionsByCategory(list, selected = '') {
  const known = new Set(GAME_CATEGORY_TITLES.map(([id]) => id));
  return GAME_CATEGORY_TITLES.map(([id, title]) => [id, title, list.filter((g) => (known.has(g.category) ? g.category : 'karten') === id).sort((x, y) => GAME_COLLATOR.compare(I18n.t(x.name), I18n.t(y.name)) || GAME_COLLATOR.compare(x.id, y.id))])
    .filter(([, , games]) => games.length)
    .map(([id, title, games]) => `<optgroup label="${esc(I18n.t(title))}" data-category="${id}">${games.map((g) => `<option value="${esc(g.id)}" ${g.id === selected ? 'selected' : ''}>${esc(I18n.t(g.name))}</option>`).join('')}</optgroup>`).join('');
}
// Host-Menü: in ein anderes Spiel wechseln (gleicher Raum, alle bleiben drin)
function switchGameHTML(currentId, busy) {
  busy ||= ['running', 'between'].includes(lastState?.partyProgram?.status);
  const others = account.games.filter((g) => g.id !== currentId);
  return I18n.html`<h3>Spiel wechseln</h3>
    <div class="switch-game"><select class="input" id="switch-game" aria-label="Neues Spiel">${gameOptionsByCategory(others)}</select>
      <button class="btn" data-switch-game ${busy ? `disabled title="${I18n.t('Geht erst, wenn die Runde vorbei ist')}"` : ''}>Wechseln</button></div>
    <p class="hint" style="margin:0">Gleicher Raum und Code, alle bleiben drin. Wer gerade mitspielt, sitzt im neuen Spiel wieder. Der bisherige Stand kommt in den Verlauf.</p>`;
}
async function askSwitchGame() {
  const id = $('#switch-game')?.value;
  const g = account.games.find((x) => x.id === id);
  if (!g) return;
  if (await ask(() => ({ title: I18n.html`Zu ${I18n.t(g.name)} wechseln?`, text: I18n.t('Die laufende Wertung dieses Spiels endet – sie steht danach im Verlauf. Alle bleiben im Raum.'), ok: I18n.t('Wechseln') }))) send('switchGame', { game: id });
}
document.addEventListener('click', (e) => { if (e.target.closest('[data-switch-game]:not(:disabled)')) askSwitchGame(); });

// Abmelden immer erst bestätigen
document.addEventListener('submit', async (e) => {
  const form = e.target;
  if (!form.matches('form[action="/logout"]') || form.dataset.confirmed) return;
  e.preventDefault();
  if (await ask(() => ({ title: 'Abmelden?', text: I18n.t('Du musst danach das Gruppenpasswort neu eingeben. Am Tisch bleibt dein Platz 5 Minuten frei.'), ok: 'Abmelden', danger: true }))) {
    form.dataset.confirmed = '1';
    form.submit();
  }
});

async function boot() {
  try {
    const r = await fetch('/me', { credentials: 'same-origin' });
    if (r.status === 401) { toLogin(); return; }
    if (r.ok) {
      account = { games: [], ...(await r.json()) };
      DiscordAccess.update(account.discordAccess);
      I18n.configureGames([...account.games, ...(account.singleplayerGames || []), ...(account.planned || [])]);
    }
  } catch { /* offline – Socket.IO versucht es weiter */ }
  DiscordAccess.start();
  // Der Hub und seine Seiten stehen erst nach den gemeinsamen Skripten bereit.
  if (document.readyState === 'loading') await new Promise((resolve) => document.addEventListener('DOMContentLoaded', resolve, { once: true }));
  openRoomByUrl();
}
boot();

// Als App installierbar (Homescreen): kleiner Service Worker ohne Zwischenspeicher
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { /* egal – geht auch ohne */ });
