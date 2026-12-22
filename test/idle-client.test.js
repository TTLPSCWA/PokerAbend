// RF-02: gemeinsame technische Teile der Idle-Oberflächen (public/idle/client.js) mit nachgestellter Browserumgebung.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { confirmDialog, createLease, createRequest, downloadFile, focusMark, hasUnsaved, importFile, markup, moveTab, pollSession,
  requestId, restoreFocus, restoreQuestion, warnBeforeLeaving } from '../public/idle/client.js';

const GAMES = ['factory', 'spielhalle', 'studio'];
const names = ['window', 'document', 'sessionStorage', 'fetch'];
const original = Object.fromEntries(names.map((name) => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
const define = (name, descriptor) => Object.defineProperty(globalThis, name, { configurable: true, ...descriptor });

function storage() {
  const values = new Map();
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, String(value)); }, removeItem: (key) => { values.delete(key); }, values };
}
beforeEach(() => {
  define('window', { value: Object.assign(new EventTarget(), { name: '' }) });
  define('document', { value: Object.assign(new EventTarget(), { hidden: false, activeElement: null }) });
  define('sessionStorage', { value: storage() });
});
afterEach(() => {
  mock.timers.reset();
  for (const name of names) if (original[name]) Object.defineProperty(globalThis, name, original[name]); else delete globalThis[name];
});

test('Anfrage: GET ohne, POST mit Rumpf und Schutz-Kopfzeile; der Server nennt den Fehlercode', async () => {
  const calls = [], answers = [];
  define('fetch', { value: async (url, options) => { calls.push([url, options]); return answers.shift(); } });
  const request = createRequest('factory'), reply = (status, body) => ({ ok: status < 400, status, json: async () => { if (body === undefined) throw new Error('kein JSON'); return body; } });
  answers.push(reply(200, { revision: 1 }), reply(200, { ok: true }), reply(409, { code: 'lease-conflict' }), reply(502));
  assert.deepEqual(await request('', undefined, 'schluessel'), { revision: 1 });
  assert.deepEqual(calls[0], ['/api/idle/factory', { headers: { Accept: 'application/json', 'X-Idle-Token': 'schluessel' } }]);
  await request('/session', {});
  assert.deepEqual(calls[1], ['/api/idle/factory/session', { method: 'POST', body: '{}', headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-Requested-With': 'spieleabend' } }]);
  await assert.rejects(request('/save', { id: 'a' }), { code: 'lease-conflict', status: 409, path: '/save' });
  await assert.rejects(request('/save', { id: 'a' }), { code: undefined, status: 502 }, 'Antwort ohne JSON, z. B. vom Proxy');
});

test('Anfrage ohne Antwort: Code „network“, damit dieselbe Anfrage wiederholt werden kann', async () => {
  define('fetch', { value: async () => { throw new TypeError('Failed to fetch'); } });
  await assert.rejects(createRequest('studio')('/save', { id: 'a' }), { code: 'network' });
  const client = readFileSync(new URL('../public/idle/client.js', import.meta.url), 'utf8');
  for (const game of GAMES) {
    const source = readFileSync(new URL(`../public/idle/${game}.js`, import.meta.url), 'utf8');
    assert.match(source, /code === 'network'\) \w+ = \{ path, body \}/, game + ' bietet die Wiederholung an');
    assert.doesNotMatch(source, /\bfetch\(|sessionStorage|URL\.createObjectURL|setInterval\(/, game + ' nutzt die gemeinsamen Teile');
  }
  assert.equal(client.match(/\bfetch\(/g).length, 1);
});

test('Schreibsitzung: Schlüssel gilt nur im eigenen Fenster und getrennt je Spiel', () => {
  const lease = createLease('poker:factory:lease'), tab = window.name;
  assert.match(tab, /^poker-hall-[0-9a-f]{32}$/);
  assert.equal(lease.stored(), null);
  lease.keep('eins');
  assert.deepEqual([...sessionStorage.values], [['poker:factory:lease:tab', tab], ['poker:factory:lease', 'eins']]);
  assert.equal(createLease('poker:factory:lease').stored(), 'eins', 'nach dem Neuladen');
  assert.equal(createLease('poker:studio:lease').stored(), null); assert.equal(window.name, tab);
  window.name = ''; // neues Fenster mit kopiertem sessionStorage
  assert.equal(createLease('poker:factory:lease').stored(), null);
  assert.notEqual(window.name, tab);
  window.name = tab; lease.drop(); assert.equal(createLease('poker:factory:lease').stored(), null);
});

test('Gesperrter Browserspeicher: kein Abbruch, kein gemerkter Schlüssel', () => {
  define('sessionStorage', { get() { throw new Error('SecurityError'); } });
  const lease = createLease('poker:studio:lease');
  assert.equal(lease.stored(), null);
  assert.doesNotThrow(() => { lease.keep('eins'); lease.drop(); });
  assert.equal(lease.stored(), null);
});

test('Sicherungsdatei: Größe zuerst, dann prüft der Server, geladen wird erst mit der Bestätigung', async () => {
  const log = [], controller = new AbortController(), session = { token: 't', unsavedActions: true };
  const run = (size) => importFile({ size, text: async () => 'Inhalt' }, { signal: controller.signal, session: () => session,
    request: async (...args) => { log.push(['request', ...args]); return { previewId: 'p', revision: 3 }; },
    active: () => log.push(['active']), ask: (preview, approved) => log.push(['ask', preview.revision, approved]), load: (...args) => log.push(['load', ...args]) });
  await assert.rejects(run(350_001), { code: 'payload-too-large' });
  assert.deepEqual(log, []);
  await run(350_000);
  const [, revision, approved] = log.pop();
  assert.equal(revision, 3);
  assert.deepEqual(log.splice(0), [['request', '/import/preview', { token: 't', file: 'Inhalt' }]], 'ohne Bestätigung nichts geladen');
  session.token = 'neu'; approved();
  assert.deepEqual(log.splice(0), [['load', '/import/confirm', { token: 'neu', previewId: 'p', confirm: true }]]);
  session.unsavedActions = false; await run(1);
  assert.deepEqual(log.splice(0).map(([step]) => step), ['request', 'active'], 'ohne ungespeicherte Aktionen ist die Revision schon aktiv');
  session.unsavedActions = true; controller.abort(); await run(1);
  assert.deepEqual(log.map(([step]) => step), ['request'], 'geschlossene Ansicht fragt nicht mehr nach');
  assert.match(restoreQuestion(false, { revision: 3, savedAt: 0 }).join(' '), /^Bestätigte Revision laden Signatur, Spiel und Konto geprüft\. .* Revision 3 \(.*1970.*\) laden\?$/);
  assert.match(restoreQuestion(true, { revision: 3, savedAt: 0 }).join(' '), /^Restore confirmed revision .* restore revision 3 \(.*1970.*\)\?$/);

  mock.timers.enable({ apis: ['setTimeout'] });
  const links = [], revoked = [], create = URL.createObjectURL, revoke = URL.revokeObjectURL;
  document.createElement = () => { const link = { clicks: 0, click() { this.clicks++; } }; links.push(link); return link; };
  URL.createObjectURL = () => 'blob:1'; URL.revokeObjectURL = (href) => revoked.push(href);
  try {
    downloadFile('Inhalt', 'studio-spielstand.spieleabend');
    assert.deepEqual({ href: links[0].href, download: links[0].download, clicks: links[0].clicks }, { href: 'blob:1', download: 'studio-spielstand.spieleabend', clicks: 1 });
    mock.timers.tick(1499); assert.deepEqual(revoked, []); mock.timers.tick(1); assert.deepEqual(revoked, ['blob:1']);
  } finally { URL.createObjectURL = create; URL.revokeObjectURL = revoke; }
});

test('Rückfrage: Text bleibt Text, nur „Bestätigen“ löst aus, der Fokus kehrt zurück', () => {
  const part = () => ({ textContent: '' }), title = part(), text = part(), no = part(), yes = part(), focused = [];
  const host = Object.assign(new EventTarget(), { innerHTML: '', returnValue: 'alt', opened: 0, showModal() { this.opened++; },
    querySelector: (selector) => ({ h2: title, p: text }[selector]), querySelectorAll: () => [no, yes] });
  const trigger = { isConnected: true, focus: (options) => focused.push(options) };
  let approved = 0;
  const ask = () => confirmDialog(host, { prefix: 'hall', button: 'hall-button', title: 'Neu <b>', text: '&', cancel: 'Abbrechen', confirm: 'Bestätigen' }, () => { approved++; });
  document.activeElement = trigger;
  for (const [answer, expected] of [['cancel', 0], ['', 0], ['confirm', 1]]) {
    ask(); assert.equal(host.returnValue, '');
    host.returnValue = answer; host.dispatchEvent(new Event('close')); assert.equal(approved, expected, answer);
  }
  host.dispatchEvent(new Event('close')); assert.equal(approved, 1, 'ein Zuhörer je Rückfrage');
  assert.deepEqual([title.textContent, text.textContent, no.textContent, yes.textContent], ['Neu <b>', '&', 'Abbrechen', 'Bestätigen']);
  assert.match(host.innerHTML, /id="hall-dialog-title".*id="hall-dialog-description".*class="hall-actions".*class="hall-button" value="cancel" autofocus.*class="hall-button primary" value="confirm"/s);
  assert.deepEqual(focused, Array(3).fill({ preventScroll: true }));
});

test('Fokus und Reiter: gleiches Element nach dem Neuzeichnen, sonst Speichern; Pfeiltasten laufen im Kreis', () => {
  const element = (attributes) => ({ attributes, focused: 0, clicked: 0, hasAttribute: (key) => key in attributes, getAttribute: (key) => attributes[key], focus() { this.focused++; }, click() { this.clicked++; } });
  const save = element({ 'data-x-local': 'save' }), a = element({ name: 'genre' }), b = element({ name: 'topic' });
  const root = { contains: (el) => [save, a, b].includes(el), querySelectorAll: () => [a, b], querySelector: () => save };
  document.activeElement = b;
  const mark = focusMark(root, ['data-x-local', 'name']);
  assert.deepEqual(mark, ['name', 'topic']);
  restoreFocus(root, mark, '[data-x-local="save"]'); assert.deepEqual([a.focused, b.focused, save.focused], [0, 1, 0]);
  restoreFocus(root, ['name', 'weg'], '[data-x-local="save"]'); assert.equal(save.focused, 1);
  document.activeElement = element({ name: 'fremd' }); assert.equal(focusMark(root, ['name']), null);
  restoreFocus(root, null, 'x'); assert.equal(save.focused, 1);

  const tabs = [element({}), element({}), element({})], bar = { querySelectorAll: () => tabs };
  const press = (target, key) => { let prevented = 0; const own = moveTab(bar, { target, key, preventDefault() { prevented++; } }); return [own, prevented, tabs.map((tab) => tab.clicked).join('')]; };
  assert.deepEqual(press(tabs[2], 'ArrowRight'), [true, 1, '100']); assert.deepEqual(press(tabs[0], 'ArrowLeft'), [true, 1, '101']);
  assert.deepEqual(press(tabs[1], 'Home'), [true, 1, '201']); assert.deepEqual(press(tabs[1], 'End'), [true, 1, '202']);
  assert.deepEqual(press(tabs[1], 'x'), [true, 0, '202']); assert.deepEqual(press({}, 'Home'), [false, 0, '202']);
});

test('Verlassen mit ungespeicherten Aktionen fragt nach, die Nur-Ansicht nicht', () => {
  assert.deepEqual([undefined, {}, { unsavedActions: true, readOnly: true }, { unsavedActions: true, readOnly: false }].map(hasUnsaved), [false, false, false, true]);
  const stop = new AbortController(); let unsaved = false;
  warnBeforeLeaving(() => unsaved, stop.signal);
  const leave = () => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented; };
  assert.equal(leave(), false); unsaved = true; assert.equal(leave(), true); stop.abort(); assert.equal(leave(), false);
  assert.notEqual(requestId(), requestId()); assert.match(requestId(), /^[0-9a-f]{32}$/);
});

// ---------- Hintergrundabfrage ----------
function polling({ every = 5000, token = 't' } = {}) {
  mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'], now: 1_000_000 });
  const stop = new AbortController(), log = [], holds = [], state = { busy: false, foreground: 0, dialog: false, editing: false, session: { sessionId: 's', token }, hold: false, error: null };
  const root = Object.assign(new EventTarget(), { contains: () => state.editing, querySelector: () => (state.dialog ? {} : null), closest: () => ({}) });
  document.activeElement = { closest: () => (state.editing ? {} : null) };
  const request = async (path, body, key) => {
    log.push(path || 'view');
    if (path) { assert.deepEqual(body, { token }); return { ok: true }; }
    assert.equal(key, token);
    if (state.hold) await new Promise((resolve) => holds.push(resolve));
    if (state.error) throw state.error;
    return { revision: 1 };
  };
  pollSession({ root, signal: stop.signal, every, fields: 'form', request, session: () => state.session, busy: () => state.busy, foreground: () => state.foreground,
    show: () => log.push('show'), failed: async (error, current) => log.push('failed ' + error.code + ' ' + current()), reopen: () => log.push('reopen') });
  const settle = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
  return { log, state, stop, root, holds, settle, async run(ms, step = every) { for (let t = 0; t < ms; t += step) { mock.timers.tick(step); await settle(); } }, take: () => log.splice(0) };
}
const count = (log, entry) => log.filter((item) => item === entry).length;

for (const every of [5000, 10_000]) test(`Abfrage alle ${every / 1000} s: Ansicht im Takt, Lebenszeichen einmal je Minute`, async () => {
  const poll = polling({ every });
  await poll.run(5 * 60_000);
  assert.equal(count(poll.log, 'show'), 5 * 60_000 / every); assert.equal(count(poll.log, '/session/heartbeat'), 5);
  poll.stop.abort(); poll.take(); await poll.run(60_000); assert.deepEqual(poll.log, [], 'nach dem Verlassen ist Ruhe');
});

test('Verborgener Tab: keine Ansichtsabfragen, aber Lebenszeichen – auch wenn der Browser nur einmal je Minute weckt', async () => {
  const poll = polling();
  document.hidden = true;
  await poll.run(3 * 60_000); assert.equal(count(poll.log, 'view'), 0); assert.equal(count(poll.log, '/session/heartbeat'), 3);
  poll.take(); await poll.run(10 * 60_000, 60_000);
  assert.equal(count(poll.log, 'view'), 0); assert.equal(count(poll.log, '/session/heartbeat'), 10, 'die Schreibsitzung läuft nach fünf Minuten ohne Zeichen ab');
  poll.take(); document.hidden = false; document.dispatchEvent(new Event('visibilitychange')); await poll.settle();
  assert.deepEqual(poll.log, ['view', 'show'], 'beim Zurückkehren sofort aktuell');
});

test('Rückfrage und Eingabefeld halten die Ansicht an, nicht die Schreibsitzung', async () => {
  const poll = polling();
  for (const block of ['dialog', 'editing']) {
    poll.state[block] = true; poll.take(); await poll.run(6 * 60_000);
    assert.deepEqual([count(poll.log, 'view'), count(poll.log, '/session/heartbeat')], [0, 6], block);
    poll.state[block] = false; poll.take(); await poll.run(5000); assert.equal(count(poll.log, 'show'), 1);
  }
});

test('Eigene Aktion während der Abfrage: Die ältere Antwort verfällt', async () => {
  const poll = polling();
  poll.state.hold = true; await poll.run(5000); assert.deepEqual(poll.take(), ['view']);
  await poll.run(20_000); assert.deepEqual(poll.take(), [], 'keine zweite Abfrage, solange die erste läuft');
  poll.state.foreground++; poll.holds.shift()(); await poll.settle(); assert.deepEqual(poll.take(), []);
  poll.state.busy = true; await poll.run(20_000); assert.deepEqual(poll.take(), [], 'eigene Aktionen gehen vor');
});

test('Gedrückter Knopf bleibt bis nach dem Klick stehen; ein anderer Finger ändert nichts', async () => {
  const poll = polling(), pointer = (type, target, pointerId = 1) => target.dispatchEvent(Object.assign(new Event(type), { pointerId, isPrimary: true, button: 0 }));
  poll.state.hold = true; await poll.run(5000); poll.take();
  pointer('pointerdown', poll.root); poll.holds.shift()(); await poll.settle(); assert.deepEqual(poll.take(), []);
  poll.state.hold = false; pointer('pointerup', window, 2); await poll.run(5000); assert.equal(count(poll.take(), 'show'), 0);
  pointer('pointerup', window); mock.timers.tick(0); await poll.run(5000); assert.equal(count(poll.take(), 'show'), 1);
  pointer('pointerdown', poll.root); window.dispatchEvent(new Event('blur')); await poll.run(5000); assert.equal(count(poll.take(), 'show'), 1);
});

test('Fehler der Abfrage gehen an das Spiel; die Nur-Ansicht fragt neu an', async () => {
  const poll = polling();
  poll.state.error = Object.assign(new Error(), { code: 'network' }); await poll.run(5000); assert.deepEqual(poll.take(), ['view', 'failed network true']);
  poll.state.error = null; poll.state.session = { sessionId: 's', readOnly: true }; await poll.run(10_000); assert.deepEqual(poll.take(), ['reopen', 'reopen']);
  document.hidden = true; await poll.run(10_000); assert.deepEqual(poll.take(), []);
  document.hidden = false; poll.state.session = { revision: 3 }; await poll.run(10_000); assert.deepEqual(poll.take(), [], 'noch nicht geöffnet');
});

test('HTML-Bausteine: gleiche Struktur mit dem Präfix des Spiels, Texte sind escapt', () => {
  const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const gs = markup('gs', esc, (key) => 'Name ' + key), evil = '"><img src=x>';
  assert.equal(gs.section('A & B', '<p>Text</p>'), '<section class="gs-card"><h2>A &amp; B</h2><p>Text</p></section>');
  assert.equal(gs.stat('Budget', 5), '<div><dt>Budget</dt><dd>5</dd></div>');
  assert.equal(gs.local('Speichern', 'save'), '<button type="button" data-gs-local="save">Speichern</button>');
  assert.equal(gs.select('Team', 'team', [1, 2], '2'), '<label>Team<select name="team"><option value="1">Name 1</option><option value="2" selected>Name 2</option></select></label>');
  assert.equal(gs.action('Bauen', { type: 'x' }), '<button type="button" data-gs-action="{&quot;type&quot;:&quot;x&quot;}">Bauen</button>');
  assert.equal(gs.action('Bauen', {}, 'zu teuer'), '<button type="button" data-gs-action="{}" aria-disabled="true" title="zu teuer">Bauen</button><small class="gs-lock">zu teuer</small>');
  assert.equal(gs.action('Bauen', {}, '', 'Nur Ansicht'), '<button type="button" data-gs-action="{}" aria-disabled="true" title="Nur Ansicht">Bauen</button>');
  const all = [gs.section(evil, ''), gs.stat(evil, evil), gs.local(evil, evil), gs.select(evil, 'k', [evil], ''), gs.action(evil, { evil }, evil, evil)].join('');
  assert.doesNotMatch(all, /<img/);
});
