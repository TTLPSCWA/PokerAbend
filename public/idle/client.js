// Gemeinsame technische Teile der drei Idle-Oberflächen (factory.js, spielhalle.js, studio.js): Anfragen, Schlüssel der
// Schreibsitzung, Sicherungsdatei, Rückfrage, Fokus und Hintergrundabfrage. Wirtschaft, Texte und Aufbau bleiben im jeweiligen
// Spiel. Die Regeln der Schreibsitzung stehen auf dem Server (server/idle/savepoints.js); hier wird nur ihr Schlüssel
// aufbewahrt und mitgeschickt.

const HEARTBEAT = 60_000; // Lebenszeichen der Schreibsitzung; der Server hält sie ohne Aktion fünf Minuten offen
const MAX_FILE = 350_000;

export const requestId = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(16).padStart(8, '0')).join('');
export const hasUnsaved = (snapshot) => Boolean(snapshot?.unsavedActions && !snapshot.readOnly);

/**
 * Anfragen an die Schnittstelle eines Spiels: ohne body GET, sonst POST. Fehler tragen den Code des Servers.
 * „network“ heißt: Es kam keine Antwort, dieselbe Anfrage darf unverändert wiederholt werden.
 */
export function createRequest(game) {
  return async function request(path = '', body, token) {
    const headers = { Accept: 'application/json' };
    if (token) headers['X-Idle-Token'] = token;
    if (body) Object.assign(headers, { 'Content-Type': 'application/json', 'X-Requested-With': 'spieleabend' });
    let response;
    try { response = await fetch('/api/idle/' + game + path, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers }); }
    catch { throw Object.assign(new Error('network'), { code: 'network' }); }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error('request'), { code: data.code, status: response.status, path });
    return data;
  };
}

/**
 * Schlüssel der Schreibsitzung in diesem Tab. Ein neues Fenster kann den sessionStorage seines Vorgängers als Kopie bekommen;
 * die Kennung in window.name gehört dagegen zum Fenster und bleibt beim Neuladen erhalten. Nur wenn beide zusammenpassen, gilt
 * der gespeicherte Schlüssel. Bei gesperrtem Browserspeicher lebt die Schreibsitzung im Arbeitsspeicher bis zum Neuladen.
 */
export function createLease(key) {
  if (!window.name.startsWith('poker-hall-')) window.name = 'poker-hall-' + requestId(); // eine Kennung für alle Idle-Spiele
  const tab = window.name, marker = key + ':tab';
  const guarded = (access) => { try { return access(); } catch { return null; } };
  return {
    stored: () => guarded(() => (sessionStorage.getItem(marker) === tab ? sessionStorage.getItem(key) : null)),
    keep: (token) => { guarded(() => { sessionStorage.setItem(marker, tab); sessionStorage.setItem(key, token); }); },
    drop: () => { guarded(() => sessionStorage.removeItem(key)); },
  };
}

export function downloadFile(content, name) {
  const href = URL.createObjectURL(new Blob([content], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = href; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(href), 1500);
}

/**
 * Sicherungsdatei importieren: Der Server prüft Signatur, Spiel und Konto. Ohne ungespeicherte Aktionen ist die geprüfte Revision
 * schon aktiv. Sonst fragt das Spiel nach, und erst die Bestätigung lädt den Stand.
 */
export async function importFile(file, { request, session, signal, active, ask, load }) {
  if (file.size > MAX_FILE) throw Object.assign(new Error('file'), { code: 'payload-too-large' });
  const preview = await request('/import/preview', { token: session().token, file: await file.text() });
  if (signal.aborted) return;
  if (!session().unsavedActions) active();
  else ask(preview, () => load('/import/confirm', { token: session().token, previewId: preview.previewId, confirm: true }));
}
/** Titel und Text dieser Rückfrage in Studio und Factory. */
export const restoreQuestion = (english, { revision, savedAt }) => english
  ? ['Restore confirmed revision', `Signature, game and account verified. Discard unsaved actions and restore revision ${revision} (${new Date(savedAt).toLocaleString('en-GB')})?`]
  : ['Bestätigte Revision laden', `Signatur, Spiel und Konto geprüft. Ungespeicherte Aktionen verwerfen und Revision ${revision} (${new Date(savedAt).toLocaleString('de-DE')}) laden?`];

/** Rückfrage im <dialog> der Ansicht. „Abbrechen“ hat den Fokus; nach dem Schließen bekommt ihn der Auslöser zurück. */
export function confirmDialog(host, { prefix, button = '', title, text, cancel, confirm }, approved) {
  const trigger = document.activeElement;
  host.innerHTML = `<form method="dialog"><h2 id="${prefix}-dialog-title"></h2><p id="${prefix}-dialog-description"></p>
    <div class="${prefix}-actions"><button class="${button}" value="cancel" autofocus></button><button class="${button && button + ' primary'}" value="confirm"></button></div></form>`;
  const [no, yes] = host.querySelectorAll('button');
  host.querySelector('h2').textContent = title; host.querySelector('p').textContent = text;
  no.textContent = cancel; yes.textContent = confirm;
  host.returnValue = '';
  host.addEventListener('close', () => {
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
    if (host.returnValue === 'confirm') approved();
  }, { once: true });
  host.showModal();
}

/** HTML-Bausteine mit dem Präfix eines Spiels (gs, fe). Beschriftungen und Werte werden hier escapt, nur html kommt fertig an. */
export function markup(prefix, esc, name) {
  const option = (value, label, selected) =>
    `<option value="${esc(String(value))}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`;
  return {
    option,
    select: (label, key, values, selected, display = name) => `<label>${esc(label)}<select name="${key}">` +
      values.map((value) => option(value, display(value), selected)).join('') + '</select></label>',
    section: (title, html) => `<section class="${prefix}-card"><h2>${esc(title)}</h2>${html}</section>`,
    stat: (label, value) => `<div><dt>${esc(label)}</dt><dd>${esc(String(value))}</dd></div>`,
    local: (label, key) => `<button type="button" data-${prefix}-local="${esc(key)}">${esc(label)}</button>`,
    // Gesperrte Aktionen bleiben erreichbar: hint steht als Hinweis am Knopf, reason zusätzlich sichtbar darunter
    action: (label, data, reason = '', hint = reason) => `<button type="button" data-${prefix}-action="${esc(JSON.stringify(data))}"` +
      (hint ? ` aria-disabled="true" title="${esc(hint)}"` : '') + `>${esc(label)}</button>` +
      (reason ? `<small class="${prefix}-lock">${esc(reason)}</small>` : ''),
  };
}

/** Fokus über ein Neuzeichnen hinweg: erstes passendes Merkmal des fokussierten Elements samt Wert. */
export function focusMark(root, attributes) {
  const focused = root.contains(document.activeElement) ? document.activeElement : null;
  const attribute = attributes.find((key) => focused?.hasAttribute(key));
  return attribute ? [attribute, focused.getAttribute(attribute)] : null;
}
/** Gibt es das Element nicht mehr, bekommt fallback (Speichern oder Übernehmen) den Fokus. */
export function restoreFocus(root, mark, fallback) {
  if (!mark) return;
  const [attribute, value] = mark;
  const target = [...root.querySelectorAll('[' + attribute + ']')].find((el) => el.getAttribute(attribute) === value);
  (target ?? root.querySelector(fallback))?.focus({ preventScroll: true });
}

/** Pfeiltasten, Pos1 und Ende in einer Reiterleiste. true: Die Taste kam von einem Reiter. */
export function moveTab(root, event) {
  const tabs = [...root.querySelectorAll('[role="tab"]')], i = tabs.indexOf(event.target);
  if (i < 0) return false;
  const next = { ArrowLeft: (i + tabs.length - 1) % tabs.length, ArrowRight: (i + 1) % tabs.length, Home: 0, End: tabs.length - 1 };
  if (Object.hasOwn(next, event.key)) { event.preventDefault(); tabs[next[event.key]].click(); }
  return true;
}

/** Nachfrage des Browsers beim Schließen, solange es ungespeicherte Aktionen gibt. */
export function warnBeforeLeaving(unsaved, signal) {
  window.addEventListener('beforeunload', (event) => { if (unsaved()) { event.preventDefault(); event.returnValue = ''; } }, { signal });
}

/**
 * Hintergrundabfrage eines geöffneten Spiels bis zum Abbruch von signal.
 * - Lebenszeichen der Schreibsitzung einmal je Minute, auch bei offener Rückfrage, im Eingabefeld und im verborgenen Tab. Dort
 *   drosseln Browser die Takte, deshalb zählt die Uhrzeit und nicht die Taktnummer.
 * - Die Ansicht wird nur gelesen, wenn sie jemand sieht und dort gerade nichts drückt, bestätigt oder ausfüllt (fields).
 * - Eigene Aktionen gehen vor: Sie sind während der Abfrage möglich, und deren Antwort verfällt dann (foreground).
 * session(): aktueller Stand · busy(): läuft eine eigene Aktion? · foreground(): Nummer der letzten eigenen Aktion
 * show(stand): Antwort übernehmen und zeichnen · failed(fehler, gilt): Fehler behandeln · reopen(): Nur-Ansicht neu anfragen
 */
export function pollSession({ root, signal, every, fields, request, session, busy, foreground, show, failed, reopen }) {
  let pressed, running = false, lastBeat = Date.now();
  // Der Klick folgt erst nach dem Loslassen: So lange darf der gedrückte Knopf nicht durch ein Neuzeichnen verschwinden
  const release = (event) => {
    const press = pressed;
    if (press?.pointerId === event.pointerId) setTimeout(() => { if (pressed === press) pressed = undefined; }, 0);
  };
  root.addEventListener('pointerdown', (event) => { if (event.isPrimary && event.button === 0 && event.target.closest('button')) pressed = event; }, { signal });
  window.addEventListener('pointerup', release, { capture: true, signal });
  window.addEventListener('pointercancel', release, { capture: true, signal });
  window.addEventListener('blur', () => { pressed = undefined; }, { signal });

  const idle = () => !pressed && !root.querySelector('dialog[open]') &&
    !(root.contains(document.activeElement) && document.activeElement.closest(fields));
  async function tick() {
    if (signal.aborted || running || busy() || !session()?.sessionId) return;
    const { token } = session();
    if (!token) { if (!document.hidden && idle()) reopen(); return; }
    const started = foreground(), current = () => !signal.aborted && started === foreground() && idle();
    running = true;
    try {
      if (Date.now() - lastBeat >= HEARTBEAT - every / 2) {
        await request('/session/heartbeat', { token });
        lastBeat = Date.now();
      }
      if (document.hidden || !current()) return;
      const next = await request('', undefined, token);
      if (current()) show(next);
    } catch (error) { if (current()) await failed(error, current); }
    finally { running = false; }
  }
  const timer = setInterval(tick, every);
  signal.addEventListener('abort', () => clearInterval(timer), { once: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); }, { signal });
}
