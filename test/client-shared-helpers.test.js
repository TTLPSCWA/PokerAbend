// RF-01: gemeinsame Client-Helfer. Verhalten der zusammengeführten Stellen und Wächter gegen neue Kopien.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { EventEmitter } from 'node:events';
import { readFileSync, readdirSync } from 'node:fs';
import { i18nContext } from './i18n-harness.js';
import { backlogKitFor, i18nFor, kitStub } from './helpers/client-helpers.js';
import { journey } from '../public/games/scotland-yard/experience.js';
import { CITY } from '../games/scotland-yard/map.js';
import { t as pair, spriteCache } from '../public/games/experience-common.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const clients = readdirSync(new URL('../public', import.meta.url), { recursive: true })
  .map((file) => file.replaceAll('\\', '/')).filter((file) => file.endsWith('.js') && !/^assets\/3d\/|\/vendor\//.test(file));
const core = read('public/core.js');
const part = (from, to) => { const a = core.indexOf(from), b = core.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return core.slice(a, b); };

test('Textpaare haben genau eine Umsetzung: I18n.content', () => {
  const copies = clients.filter((file) => /\(\s*de\s*,\s*en\s*\)\s*=>[^;\n]*language/.test(read('public/' + file)));
  // celebrate.js bekommt die Sprache als Wert übergeben und kennt I18n nicht
  assert.deepEqual(copies, ['motion/celebrate.js']);
});

test('Nach send() folgt keine zweite Fehlermeldung', () => {
  for (const file of clients) assert.doesNotMatch(read('public/' + file), /\bsend\([^\n]*\.then\([^\n]*toast\(\s*(?:I18n\.t\()?\w+\??\.error/, file);
});

function messages(language) {
  const shown = [], calls = [], line = new EventEmitter();
  const socket = Object.assign(line, { connected: true, emit: (event, data, reply) => { calls.push({ event, data }); if (context.answer !== 'keine') reply(context.answer); } });
  const context = i18nContext({ $: () => toastBox, lastState: null, current: null, session: {}, parked: false, setTimeout() {}, clearTimeout() {}, socket }, language);
  const toastBox = { classList: { toggle() {}, add() {}, remove() {} }, set textContent(text) { shown.push(text); } };
  vm.runInContext(part('let toastTimer;', '// Kleine Symbole als Inline-SVG'), context);
  const signal = (event) => { socket.connected = event === 'connect'; EventEmitter.prototype.emit.call(line, event); };
  return { context, shown, calls, signal };
}

test('Eine abgelehnte Aktion ergibt genau eine Meldung in der Sprache der Seite', async () => {
  for (const [language, rejected, unknown] of [['de', 'Ungültige Bewegung', 'Das hat nicht geklappt'], ['en', 'Invalid movement', 'That did not work']]) {
    const { context, shown, calls } = messages(language);
    context.answer = { ok: false, error: 'Ungültige Bewegung' };
    assert.equal((await context.send('move', { x: 1 })).ok, false);
    assert.deepEqual(calls, [{ event: 'move', data: { x: 1 } }]);
    context.answer = undefined; await context.send('move');
    context.answer = { ok: true }; await context.send('move');
    assert.deepEqual(shown, [rejected, unknown], language);
  }
});

test('Reißt die Verbindung vor der Antwort ab, endet die Anfrage, und ohne Verbindung geht nichts hinaus', async () => {
  const { context, shown, calls, signal } = messages('de');
  signal('connect'); context.answer = 'keine';
  const open = context.send('move'); signal('disconnect');
  assert.equal((await open).lost, true);
  assert.deepEqual(shown, [], 'erst nach dem Wiederverbinden lässt sich nachsehen');
  assert.equal((await context.send('move')).ok, false);
  assert.equal(calls.length, 1, 'die zweite Aktion wartet nicht auf die Verbindung');
  signal('connect');
  assert.deepEqual(shown, ['Keine Verbindung. Versuch es gleich noch einmal.', 'Verbindung war kurz weg. Schau nach, ob deine Aktion angekommen ist.']);
  context.answer = { ok: true };
  assert.equal((await context.send('move')).ok, true);
});

test('Meldungen mit Namen oder fremdem Text bleiben unverändert', () => {
  const { context, shown } = messages('en');
  for (const text of ['Karten: Regeln', 'Anna hat „Gespeichert“ gesagt', '<b>Regeln</b>', undefined]) context.toast(text);
  assert.deepEqual(shown, ['Karten: Regeln', 'Anna hat „Gespeichert“ gesagt', '<b>Regeln</b>', undefined]);
});

test('Namen: für HTML escapt, als reiner Text unverändert', () => {
  const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
  const kit = backlogKitFor({ esc });
  const S = { players: [{ id: 'a', name: 'Tom & "<b>Jerry</b>"' }, { id: 'leer', name: '' }] };
  assert.equal(kit.plainName(S, 'a'), 'Tom & "<b>Jerry</b>"');
  assert.equal(kit.name(S, 'a'), 'Tom &amp; &quot;&lt;b>Jerry&lt;/b>&quot;');
  assert.deepEqual([kit.plainName(S, 'fehlt'), kit.name(S, 'fehlt'), kit.nameOf(S, 'fehlt'), kit.plainName(S, 'leer')], ['?', '?', '?', '?']);
});

test('Nachgeladene Spieldaten: Fehler wird gemeldet, ein Fehler beim Anzeigen nicht als Ladefehler ausgegeben', async () => {
  const load = async (parts, ready) => {
    const shown = [];
    const kit = backlogKitFor({ esc: String, I18n: i18nFor('en'), toast: (text, bad) => shown.push([text, bad]) });
    let failure = null;
    await kit.loadData(parts, ready).catch((error) => { failure = error; });
    return { shown, failure };
  };
  const seen = [];
  assert.deepEqual(await load([Promise.resolve('Karten'), Promise.resolve('Brett')], (...modules) => { seen.push(modules); }), { shown: [], failure: null });
  assert.deepEqual(seen, [['Karten', 'Brett']]);
  const offline = await load([Promise.resolve('Karten'), Promise.reject(new Error('offline'))], () => assert.fail('nicht aufrufen'));
  assert.deepEqual(offline.shown, [['The game data could not be loaded. Please reload the page.', true]]);
  const broken = new Error('Zeichnen');
  assert.deepEqual(await load([Promise.resolve()], () => { throw broken; }), { shown: [], failure: broken });
});

test('Erlebnis-Module: Textpaare folgen I18n.content, ohne Browser gilt Deutsch', () => {
  assert.equal(pair('Karte', 'Card'), 'Karte');
  try {
    globalThis.I18n = i18nFor('en');
    assert.equal(pair('Karte', 'Card'), 'Card');
    assert.equal(pair('Karte'), 'Karte', 'fehlt der englische Text, bleibt der deutsche');
  } finally { delete globalThis.I18n; }
});

test('Bildspeicher: jedes Bild wird einmal gemalt, die ständig gebrauchte Kulisse fällt nie heraus', () => {
  const painted = [];
  const old = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
  try {
    const sprite = spriteCache(4), draw = (key) => () => painted.push(key);
    const yard = sprite('hof', 900, 600, draw('hof'));
    assert.deepEqual([yard.width, yard.height], [900, 600]);
    for (let points = 0; points < 200; points++) {
      assert.equal(sprite('hof', 900, 600, draw('hof')), yard);
      sprite('n' + points, 84, 34, draw('n' + points)); sprite('n' + points, 84, 34, draw('n' + points));
    }
    assert.equal(painted.filter((key) => key === 'hof').length, 1);
    assert.equal(painted.length, 201);
    sprite('n0', 84, 34, draw('n0')); // längst verdrängt: wird neu gemalt
    assert.equal(painted.length, 202);
  } finally { globalThis.document = old; }
});

test('Scotland Yard: Figuren fahren auf der gezeichneten Linie jedes Verkehrsmittels', () => {
  const context = i18nContext({ esc: String, kitGame: () => kitStub() });
  context.BacklogKit = backlogKitFor(context);
  vm.runInContext(read('public/games/scotland-yard/scotland-yard.js'), context);
  const { point, track, side } = context.ScotlandYardMap, near = (p, q, text) => assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6, text), length = (l) => l.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0);
  for (const e of CITY.edges) {
    const name = `${e.mode} ${e.a}–${e.b}`, there = track(e, e.a), back = track(e, e.b), straight = Math.hypot(point(e.a)[0] - point(e.b)[0], point(e.a)[1] - point(e.b)[1]);
    near(there[0], point(e.a), name); near(there.at(-1), point(e.b), name); near(back[0], point(e.b), name); near(back.at(-1), point(e.a), name);
    assert.ok(length(there) >= straight - 1e-6 && length(there) < straight * 1.7, `${name}: Bogen ohne Schleife`);
    // Die Animation beginnt neben der alten Station, endet ohne Versatz am Ziel und läuft gleichmäßig.
    const frames = journey(there, 0.5, [7, -3]), first = frames[0], last = frames.at(-1);
    near([first.x, first.y], [(there[0][0] - there.at(-1)[0]) / 2 + 7, (there[0][1] - there.at(-1)[1]) / 2 - 3], name); near([last.x, last.y], [0, 0], name);
    assert.equal(first.offset, 0); assert.equal(last.offset, 1); assert.ok(frames.every((p, i) => !i || p.offset > frames[i - 1].offset), name);
  }
  for (const { id } of CITY.nodes) assert.ok(Math.abs(Math.hypot(...side(id)) - 1) < 1e-9);
});

// Die Vorschau im Browser rechnet dieselbe Wertung wie der Server noch einmal, damit sie ohne Rückfrage reagiert. Beide müssen gleich bleiben.
function clientFunctions(game, names) {
  const context = i18nContext({ esc: String, WorldKit: { t: (de) => de }, deckCard: () => '', deckPrefHTML: () => '', deckTranslate: String, kitGame: () => kitStub() });
  context.BacklogKit = backlogKitFor(context);
  const source = read(`public/games/${game}/${game}.js`), at = source.search(/^ {2}(?:const kit = )?kitGame\(/m);
  assert.ok(at > 0, game);
  vm.runInContext(source.slice(0, at) + `globalThis.checked = { ${names.join(', ')} };\n` + source.slice(at), context);
  return context.checked;
}
test('Zehntausend: Vorschau und Server werten jeden Wurf gleich', async () => {
  const server = await import('../games/zehntausend/room.js'), client = clientFunctions('zehntausend', ['scoreDice', 'bestTake']);
  const rolls = [];
  const collect = (dice, from) => { if (dice.length) rolls.push(dice); if (dice.length < 6) for (let n = from; n <= 6; n++) collect([...dice, n], n); };
  collect([], 1);
  assert.equal(rolls.length, 923); // alle Kombinationen aus einem bis sechs Würfeln
  for (const options of [undefined, { straight: 1500, threePairs: false }]) for (const dice of rolls) {
    assert.equal(client.scoreDice(dice, options), server.scoreDice(dice, options), dice.join(''));
    assert.deepEqual(JSON.parse(JSON.stringify(client.bestTake(dice, options))), JSON.parse(JSON.stringify(server.bestTake(dice, options))), dice.join(''));
  }
});
test('Schwimmen: Vorschau und Server bewerten jede Hand gleich', async () => {
  const { SUITS, RANKS, handValue } = await import('../games/schwimmen/room.js'), client = clientFunctions('schwimmen', ['value']);
  const deck = RANKS.flatMap((rank) => SUITS.map((suit) => rank + suit));
  let hands = 0;
  for (let a = 0; a < deck.length; a++) for (let b = a + 1; b < deck.length; b++) for (let c = b + 1; c < deck.length; c++) {
    const hand = [deck[a], deck[b], deck[c]]; hands++;
    for (const fire of [false, true]) assert.equal(client.value(hand, fire).v, handValue(hand, fire), hand.join(' '));
  }
  assert.equal(hands, 4960);
});

test('Virtueller Richtungsstick: Richtung ab 12 Pixeln, Knauf höchstens 34 Pixel vom Mittelpunkt, Loslassen hält an', () => {
  const knob = { style: {} }, listeners = {}, captured = new Set();
  const pad = { dataset: {}, querySelector: () => knob, getBoundingClientRect: () => ({ x: 100, y: 200, width: 112, height: 112 }), // Mitte 156/256
    addEventListener: (type, fn) => { assert.ok(!listeners[type], 'nur ein Zuhörer je Ereignis'); listeners[type] = fn; }, setPointerCapture: (id) => captured.add(id), hasPointerCapture: (id) => captured.has(id) };
  const context = i18nContext({ document: { addEventListener() {}, querySelector: (selector) => ({ '[data-ws-stick]': pad, '[data-ws-stick] i': knob }[selector] || null) } }, 'en');
  vm.runInContext(read('public/games/realtime-kit.js'), context);
  const stick = context.virtualStick('ws'), sent = [], direction = () => ({ ...stick.vector() });
  let allowed = false;
  const at = (clientX, clientY, pointerId = 1) => ({ clientX, clientY, pointerId, prevented: 0, preventDefault() { this.prevented++; } });
  stick.bind(() => allowed, () => sent.push(direction())); stick.bind(() => allowed, () => assert.fail('nicht doppelt binden'));
  const refused = at(200, 256); listeners.pointerdown(refused);
  assert.deepEqual([refused.prevented, captured.size, sent.length], [0, 0, 0], 'Zuschauer steuern nicht');
  allowed = true;
  const press = at(256, 256); listeners.pointerdown(press); assert.equal(press.prevented, 1);
  assert.deepEqual(direction(), { x: 1, y: 0 }); assert.equal(knob.style.transform, 'translate(calc(-50% + 34px),calc(-50% + 0px))');
  listeners.pointermove(at(167, 244)); assert.deepEqual(direction(), { x: 0, y: 0 }, 'innerhalb der Ruhezone');
  listeners.pointermove(at(130, 230)); assert.deepEqual(direction(), { x: -1, y: -1 });
  listeners.pointermove(at(256, 256, 2)); assert.deepEqual(direction(), { x: -1, y: -1 }, 'zweiter Finger ohne Wirkung');
  listeners.pointercancel(); assert.deepEqual(direction(), { x: 0, y: 0 }); assert.equal(knob.style.transform, 'translate(-50%,-50%)');
  assert.deepEqual(sent.map((v) => `${v.x},${v.y}`), ['1,0', '0,0', '-1,-1', '0,0']);
  assert.match(stick.html(), /^<div class="ws-stick" data-ws-stick role="group" aria-label="Virtual direction stick">/);
});

test('Dialoge: einmal angelegt, danach wiederverwendet; schließen nur, wo der Aufrufer es vorsieht', () => {
  const made = [], context = vm.createContext({ document: {
    getElementById: (id) => made.find((el) => el.id === id) || null,
    createElement: (tag) => { const el = { tag, attributes: {}, listeners: {}, closed: 0, setAttribute(k, v) { this.attributes[k] = v; }, addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }, close() { this.closed++; } }; return el; },
    body: { append: (el) => made.push(el) },
  } });
  vm.runInContext(part('function dialogElement(', '// Kurzregeln („?“ am Tisch)'), context);
  let setups = 0;
  const options = { className: 'dlg help-dlg', labelledby: 'help-title', closeOn: '[data-help-close]', setup: () => { setups++; } };
  const dialog = context.dialogElement('help-dlg', options);
  assert.equal(context.dialogElement('help-dlg', options), dialog); assert.equal(made.length, 1); assert.equal(setups, 1);
  assert.deepEqual([dialog.tag, dialog.id, dialog.className, dialog.attributes['aria-labelledby']], ['dialog', 'help-dlg', 'dlg help-dlg', 'help-title']);
  const [click] = dialog.listeners.click, inside = (hit) => ({ closest: (selector) => (hit && selector === '[data-help-close]' ? {} : null) });
  click({ target: inside(false) }); assert.equal(dialog.closed, 0, 'Klick in den Text schließt nicht');
  click({ target: inside(true) }); click({ target: Object.assign(dialog, inside(false)) }); assert.equal(dialog.closed, 2);
  assert.deepEqual(context.dialogElement('intro-dlg', { className: 'dlg' }).listeners, {}, 'ohne closeOn kein Klick-Zuhörer');
  // Eine offene Rückfrage wechselt die Sprache mit, dafür braucht ask() den Inhalt als Funktion
  assert.deepEqual(clients.filter((file) => /(?<![\w.])ask\(\{/.test(read('public/' + file))), []);
});

test('Link kopieren: Meldung nach dem Kopieren, sonst der Link zum Selbstkopieren', async () => {
  for (const allowed of [true, false]) {
    const shown = [], asked = [], copied = [];
    const context = i18nContext({ toast: (text) => shown.push(text), ask: (content) => { asked.push(content()); }, navigator: { clipboard: { writeText: async (text) => { if (!allowed) throw new Error('nicht erlaubt'); copied.push(text); } } } }, 'en');
    vm.runInContext(part('async function copyLink(', '// Dialog beim ersten Öffnen'), context);
    await context.copyLink('https://spiel.test/#planung/1', { title: 'Planungslink', done: 'Planungslink kopiert' });
    assert.deepEqual(copied, allowed ? ['https://spiel.test/#planung/1'] : []);
    assert.deepEqual(shown, allowed ? ['Planungslink kopiert'] : []); // übersetzt in toast()
    assert.equal(asked.length, allowed ? 0 : 1);
    if (!allowed) { assert.equal(asked[0].title, 'Planning link'); assert.deepEqual({ ...asked[0].input }, { value: 'https://spiel.test/#planung/1', readOnly: true, noCancel: true, label: 'Planning link' }); }
  }
});

test('Anfragen an die eigene API: Schutz-Kopfzeile bei jedem Schreibzugriff, nirgends ein eigener Nachbau', () => {
  const context = vm.createContext({});
  vm.runInContext(part('function apiOptions(', '// AUTH-01: Serverstatus'), context);
  assert.deepEqual({ ...context.apiOptions() }, { method: 'GET', credentials: 'same-origin', cache: 'no-store' });
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    const options = context.apiOptions(method);
    assert.deepEqual({ ...options.headers }, { 'Content-Type': 'application/json', 'X-Requested-With': 'spieleabend' }); assert.equal(options.body, '{}');
  }
  assert.equal(context.apiOptions('POST', { a: 1 }).body, '{"a":1}');
  assert.deepEqual(clients.filter((file) => read('public/' + file).includes("'X-Requested-With'")), ['core.js']);
});

test('Planung und Tickets: Schreibzugriffe tragen Profil und Schutz-Kopfzeile, Lesezugriffe nicht', async () => {
  const calls = [], saved = new Map();
  const context = vm.createContext({ DiscordAccess: { json: async (path, options) => { calls.push([path, options]); return {}; } }, profile: { name: 'Anna', avatar: '🦊' },
    store: { get: (key, fallback) => saved.get(key) ?? fallback, set: (key, value) => saved.set(key, structuredClone(value)) } });
  vm.runInContext(part('function apiOptions(', '// AUTH-01: Serverstatus') + part('const profileRequest =', "window.addEventListener('focus'") + ';Object.assign(globalThis, { knownIds, profileRequest });', context);
  await context.profileRequest('/api/tickets?page=1');
  await context.profileRequest('/api/tickets', 'POST', { title: 'Idee', name: 'Fremd' });
  assert.deepEqual(JSON.parse(JSON.stringify(calls[0])), ['/api/tickets?page=1', { method: 'GET', credentials: 'same-origin', cache: 'no-store' }]);
  assert.deepEqual(JSON.parse(JSON.stringify(calls[1][1].headers)), { 'Content-Type': 'application/json', 'X-Requested-With': 'spieleabend' });
  assert.deepEqual(JSON.parse(calls[1][1].body), { title: 'Idee', name: 'Anna', avatar: '🦊' });

  const id = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
  const plans = context.knownIds('poker:planIds');
  for (const bad of ['', '../x', 42, null, id(1).toUpperCase() + 'G']) plans.remember(bad);
  assert.equal(saved.size, 0);
  for (let n = 0; n < 105; n++) plans.remember(id(n));
  plans.remember(id(50));
  assert.equal(plans.known().length, 100); assert.equal(plans.known()[0], id(50)); assert.equal(new Set(plans.known()).size, 100);
  saved.set('poker:planIds', ['kaputt', id(7), { x: 1 }]); assert.deepEqual([...plans.known()], [id(7)]);
  saved.set('poker:planIds', 'kaputt'); assert.deepEqual([...plans.known()], []);
});

test('Poker am Kit-Tisch: Betrag, Nachkauf und Chip-Flüge gelten nur am eigenen Tisch', async () => {
  const listeners = {}, sent = [], runs = [], shown = [], on = (type, fn) => (listeners[type] ||= []).push(fn), fire = (type, event) => listeners[type].forEach((fn) => fn(event));
  let now = 0, blocked = false, answer = { ok: true };
  const timers = [], context = i18nContext({
    session: { game: 'five-card-draw' }, prefs: { calm: true }, matchMedia: () => ({ matches: false }), requestAnimationFrame() {}, setTimeout: (fn, ms) => timers.push([now + ms, fn]), clearTimeout() {},
    socket: { on }, document: { addEventListener: on, querySelector: () => null }, toast: (text, bad) => shown.push([text, bad]),
    send: (event, data) => { sent.push([event, data]); return answer; },
  });
  for (const file of ['card-interaction', 'five-card-draw/poker-chips']) vm.runInContext(read(`public/games/${file}.js`), context);
  const S = (street, minTo, phase = 'playing') => ({ phase, g: { street, no: 3, revision: 7, handKey: 'h', legal: minTo ? { minTo } : null } });
  const owned = [], kit = { S: null, render() {}, on: (target, type, fn) => { owned.push(type); on(type, fn); } }, commands = { blocked: () => blocked, run: (event, data) => runs.push([event, { ...data }]) };
  const table = context.PokerChips.forKit({ id: 'five-card-draw', short: 'fcd', getKit: () => kit, commands });
  table.listen(kit); assert.deepEqual(owned, ['input', 'submit'], 'Eingaben gehören der sichtbaren Ansicht (kit.on)');
  const show = (next) => { const prev = kit.S; kit.S = next; table.update(next, prev); };
  const submit = (id = 'fcd-raise') => { let prevented = false; fire('submit', { target: { id }, preventDefault() { prevented = true; } }); return prevented; };

  show(S('preflop', 20)); assert.equal(table.amount, '20');
  fire('input', { target: { id: 'fcd-amount', value: '55' } }); show(S('preflop', 40)); assert.equal(table.amount, '55', 'gleiche Setzrunde: Eingabe bleibt');
  assert.equal(submit(), true); assert.deepEqual(runs.pop(), ['action', { revision: 7, handKey: 'h', type: 'raise', amount: 55 }]);
  assert.equal(submit('fremd'), false); assert.equal(runs.length, 0);
  show(S('postdraw', 10)); assert.equal(table.amount, '10', 'neue Setzrunde: Mindestwert');

  table.rebuy(kit.S); assert.equal(sent.length, 0, 'während der Hand kein Nachkauf');
  show(S('done', 0, 'over')); blocked = true; table.rebuy(kit.S); assert.equal(sent.length, 0); blocked = false;
  answer = new Promise(() => {}); table.rebuy(kit.S); table.rebuy(kit.S); assert.deepEqual(sent.map(([event]) => event), ['rebuy']); assert.equal(table.rebuying, true);
  now = 12_000; timers.find(([at]) => at <= now)[1](); await new Promise(setImmediate);
  assert.equal(shown.length, 1); assert.match(shown[0][0], /^Keine Bestätigung erhalten/); assert.equal(shown[0][1], true); assert.equal(table.rebuying, true, 'bis der Stand geklärt ist');
  fire('disconnect'); assert.equal(table.rebuying, false);
  for (const file of ['five-card-draw/five-card-draw', 'omaha-hi-lo/poker-world']) assert.doesNotMatch(read(`public/games/${file}.js`), /addEventListener|socket\.on|PokerChips\.create/, file);
});

test('Welt-Auswahl: Themen- und Kartenwelten zeigen dieselben Knöpfe, fremde Zeichen bleiben Text', () => {
  const source = read('public/theme-worlds.js'), from = source.indexOf('  const pickButton = '), to = source.indexOf('  // Host-Menü für Spiele ohne', from);
  assert.ok(from > 0 && to > from);
  for (const [language, current] of [['de', 'Bisheriges Aussehen'], ['en', 'Current look']]) {
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`), context = i18nContext({ esc }, language);
    const { pickButton, standardButton } = vm.runInContext(`(() => { const t = I18n.content; ${source.slice(from, to)} return { pickButton, standardButton }; })()`, context);
    assert.equal(standardButton(true), `<button type="button" class="cwp-pick" data-card-world-pick="" aria-pressed="true"><span class="cwp-card cwp-none"></span><span class="cwp-txt"><b>Standard</b><small>${current}</small></span></button>`);
    assert.equal(pickButton('a"b', '<i>', '&', false, '<em></em>'), '<button type="button" class="cwp-pick" data-card-world-pick="a&#34;b" aria-pressed="false"><em></em><span class="cwp-txt"><b>&#60;i&#62;</b><small>&#38;</small></span></button>');
  }
  for (const file of ['card-worlds', 'theme-worlds']) assert.equal(read(`public/${file}.js`).match(/class="cwp-pick/g)?.length ?? 0, file === 'theme-worlds' ? 1 : 0, file);
});

test('Blättern: eine Umsetzung für Tickets, Planungen und Rückblicke, Randknöpfe gesperrt', () => {
  const source = part('const pagerHTML = ', '// In diesem Browser geöffnete Planungen');
  for (const [language, back, text, next] of [['de', 'Zurück', 'Seite 1 von 3', 'Weiter'], ['en', 'Back', 'Page 1 of 3', 'Next']]) {
    const pager = vm.runInContext(`${source}; pagerHTML`, i18nContext({}, language)), html = (page, pages) => pager({ name: 'plan', className: 'plan-actions', label: 'L', page, pages });
    assert.equal(html(1, 1), ''); assert.equal(html(1, 0), '');
    assert.equal(html(1, 3), `<nav class="plan-actions" aria-label="L"><button type="button" class="btn" data-plan-page="0" disabled>${back}</button><span>${text}</span><button type="button" class="btn" data-plan-page="2" >${next}</button></nav>`);
    assert.deepEqual([...html(3, 3).matchAll(/data-plan-page="(\d+)" (disabled)?/g)].map((m) => [m[1], m[2]]), [['2', undefined], ['4', 'disabled']]);
  }
  for (const file of clients) if (file !== 'core.js') assert.doesNotMatch(read('public/' + file), /data-[a-z]+-page="\$\{/, file);
});

// 3.34.35: Seit 3.34.6 fehlte hier eine Hilfsfunktion. Der Klick auf „Fold“ blieb wirkungslos, wenn auch Checken möglich war.
test('Hold’em: Folden trotz möglichem Check fragt nach, mit eigenem Spruch oder Standardtext', async () => {
  const source = read('public/games/poker/poker.js'), from = source.indexOf('async function doAction(type)'), to = source.indexOf('function closeMenu()', from);
  assert.ok(from > 0 && to > from);
  for (const [language, standard] of [['de', 'Wirklich folden?'], ['en', 'Really fold?']]) {
    const sent = [], asked = [], answers = [true, 'check', false, true], state = (canCheck) => ({ legal: { canCheck }, settings: { foldLines: ['Angsthase?'] } });
    const context = i18nContext({ prefs: { foldJokes: true }, raiseValue: 40, newId: () => 'id', send: (event, data) => sent.push([event, { ...data }]),
      ask: async (content) => { asked.push(content().title); return answers.shift(); } }, language);
    const doAction = vm.runInContext(`let S = null; ${source.slice(from, to)} (type, next, jokes = true) => { S = next; prefs.foldJokes = jokes; return doAction(type); }`, context);
    await doAction('fold', state(true)); await doAction('fold', state(true)); await doAction('fold', state(true)); await doAction('fold', state(true), false);
    assert.deepEqual(asked, ['Angsthase?', 'Angsthase?', 'Angsthase?', standard]);
    assert.deepEqual(sent.map(([, data]) => data.type), ['fold', 'check', 'fold'], 'bestätigt, doch gecheckt, geschlossen, bestätigt');
    await doAction('fold', state(false)); await doAction('raise', state(false)); assert.equal(asked.length, 4, 'ohne Checkmöglichkeit keine Rückfrage');
    assert.deepEqual(sent.slice(-2), [['action', { type: 'fold', id: 'id' }], ['action', { type: 'raise', id: 'id', amount: 40 }]]);
  }
});

test('Zierbilder: Lädt ein Bild nicht, verschwindet es und das Zeichen darunter bleibt', () => {
  const source = read('public/games/kit.js'), from = source.indexOf('  function imageFallback('), to = source.indexOf('  function openView()', from), listeners = [], document = {};
  assert.ok(from > 0 && to > from);
  const imageFallback = vm.runInNewContext(`${source.slice(from, to)} imageFallback`, { document, on: (...args) => listeners.push(args) }), seen = [];
  imageFallback('.bild', (image) => seen.push(['fehlt', image.id]), (image) => seen.push(['geladen', image.id]));
  assert.deepEqual(listeners.map(([target, type, , options]) => [target === document, type, options.capture]), [[true, 'error', true], [true, 'load', true]], 'load und error steigen nicht auf');
  const image = (id, own) => ({ id, matches: (selector) => { assert.equal(selector, '#kg .bild'); return own; }, remove: () => seen.push(['entfernt', id]) }), [failed, loaded] = listeners.map((entry) => entry[2]);
  failed({ target: image('fremd', false) }); failed({ target: {} }); failed({ target: image('a', true) }); loaded({ target: image('b', true) });
  assert.deepEqual(seen, [['fehlt', 'a'], ['entfernt', 'a'], ['geladen', 'b']]);
});

test('Zuhörer und Takte eines Kit-Spiels laufen nur in der sichtbaren Ansicht', () => {
  const source = read('public/games/kit.js'), from = source.indexOf('  const resources = [];'), to = source.indexOf('  // Große Bildschirme: Gegner sitzen rund', from);
  assert.ok(from > 0 && to > from);
  const target = new EventTarget(), intervals = new Map(), heard = []; let id = 0;
  const { on, every, openView, closeView } = vm.runInNewContext(`${source.slice(from, to)} ({ on, every, openView, closeView })`, {
    document: target, AbortController, setInterval: (fn, ms) => { intervals.set(++id, [fn, ms]); return id; }, clearInterval: (n) => intervals.delete(n),
  });
  const press = () => target.dispatchEvent(new Event('taste'));
  on(target, 'taste', () => heard.push('a')); every(500, () => heard.push('takt'));
  press(); assert.deepEqual([heard, intervals.size], [[], 0], 'vor dem Öffnen läuft nichts');
  for (let visit = 0; visit < 10; visit++) {
    openView(); openView(); press(); assert.equal(intervals.size, 1); assert.equal(heard.length, visit + 1);
    closeView(); closeView(); press(); assert.equal(intervals.size, 0); assert.equal(heard.length, visit + 1);
  }
  openView(); on(target, 'taste', () => heard.push('b')); press();
  assert.deepEqual(heard.slice(-2), ['a', 'b'], 'später angemeldet, sofort aktiv');
  closeView(); press(); assert.equal(heard.length, 12);
});

test('Pokerchips: Stapel nach Werten; der Einsatz fliegt in den Pot, bei ruhiger Anzeige und im Hintergrund nicht', () => {
  const flights = [], node = () => ({ style: {}, classList: { add() {}, remove() {} }, remove() {}, getBoundingClientRect: () => ({ left: 10, top: 20, width: 30, height: 10 }) });
  const pot = node(), bet = { ...node(), cloneNode: node };
  const context = i18nContext({ window: {}, prefs: { calm: false }, matchMedia: () => ({ matches: false }), requestAnimationFrame: (run) => run(), setTimeout() {} });
  context.document = { body: { appendChild: (element) => flights.push(element) } };
  vm.runInContext(read('public/games/five-card-draw/poker-chips.js'), context);
  const chips = context.window.PokerChips.create({ getState: () => ({ settings: { bigBlind: 10 } }), $: () => pot, $$: () => [bet] });
  assert.equal(chips.chipClass(50), 'c3'); assert.equal(chips.chipStack(50).match(/class="chip/g).length, 2);
  const street = () => chips.animateChips({ hand: { no: 1, street: 'preflop' } }, { hand: { no: 1, street: 'draw', done: false } });
  street(); assert.equal(flights.length, 1); assert.match(flights[0].style.transform, /translate/);
  context.prefs.calm = true; street();
  context.prefs.calm = false; context.matchMedia = () => ({ matches: true }); street();
  context.matchMedia = () => ({ matches: false }); context.document.hidden = true; street();
  assert.equal(flights.length, 1);
  assert.doesNotMatch(read('public/games/five-card-draw/poker-chips.css'), /\.board \{/);
  assert.doesNotMatch(read('public/games/poker/poker.js'), /function chipStack\(/);
});

// Im Hintergrund liefert der Browser keine Bilder, und keine Animation wird fertig. Was erst danach verschwindet, bleibt dort liegen (QC-F-1225).
test('Fliegende Teile: Wer etwas lose auf die Seite setzt, lässt das im Hintergrund oder räumt es mit einem eigenen Timer weg', () => {
  const ownTimer = ['games/party-kit.js', 'games/poker/poker.js', 'games/schocken/schocken.js'];
  const waits = { 'games/five-card-draw/poker-chips.js': 'games/five-card-draw/poker-chips.js', 'games/sechs-nimmt/sechs-nimmt.js': 'games/sechs-nimmt/sechs-nimmt.js', 'motion/lobby-life.js': 'games/kit.js' }; // Datei: wo die Abfrage steht
  const loose = clients.filter((file) => /^(games|motion)\//.test(file) && /\bbody\.append(Child)?\(/.test(read('public/' + file)));
  assert.deepEqual(loose.sort(), [...ownTimer, ...Object.keys(waits)].sort(), 'Neue Stelle: eine der beiden Arten wählen und hier eintragen');
  for (const file of Object.values(waits)) assert.match(read('public/' + file), /if \(document\.hidden \|\||motionOff\(\) \|\| document\.hidden/, file);
});

test('Bedienleiste: Der erste Stand nach einer Wiederverbindung gibt sie frei, weitere Stände zeichnen nicht neu', () => {
  const handlers = {}, socket = { connected: true, on: (event, run) => { (handlers[event] ||= []).push(run); } }, fire = (event, value) => { for (const run of handlers[event]) run(value); };
  const S = { phase: 'playing', game: 'five-card-draw', gamePaused: false }; let renders = 0;
  const kit = { S, render: () => { renders++; } };
  const context = i18nContext({ window: {}, socket, session: { game: S.game }, send: async () => ({ ok: true }), esc: String, setTimeout, clearTimeout });
  vm.runInContext(read('public/games/card-interaction.js'), context); context.CardInteraction = context.window.CardInteraction;
  vm.runInContext(read('public/games/backlog-kit.js'), context);
  const commands = context.window.BacklogKit.commands(S.game, () => kit);
  socket.connected = false; fire('disconnect'); assert.equal(commands.blocked(S), true);
  const before = renders;
  socket.connected = true; fire('state', S); assert.equal(commands.blocked(S), false); assert.equal(renders, before + 1);
  fire('state', S); assert.equal(renders, before + 1);
});

test('Doppelklick: Der zweite Klick zählt nur dann nicht, wenn die Seite den ersten an derselben Stelle gesehen hat', () => {
  let seen;
  const repeatedClick = vm.runInNewContext(`${part('const repeatedClick', 'function applyRoomView')}; repeatedClick`, { document: { addEventListener: (type, run) => { assert.equal(type, 'click'); seen = run; } } });
  const click = (timeStamp, detail, clientX = 100, clientY = 100) => { const e = { timeStamp, detail, clientX, clientY }; seen(e); return repeatedClick(e); };
  assert.deepEqual([click(1000, 1), click(1200, 2), click(1400, 3)], [false, true, true], 'Doppel- und Dreifachklick');
  assert.equal(click(9000, 2), false, 'Der erste traf einen gesperrten Knopf und kam nie an');
  assert.deepEqual([click(20_000, 1, 300, 500), click(20_200, 2, 100, 100)], [false, false], 'Der letzte gesehene Klick galt einem anderen Knopf');
  assert.deepEqual([click(30_000, 0), click(30_100, 0)], [false, false], 'Enter und Leertaste');
  assert.equal(repeatedClick(undefined), false);
  assert.deepEqual(clients.filter((file) => file !== 'core.js' && /\bdetail\s*(?:[<>]|[!=]==?)\s*\d/.test(read('public/' + file))), [], 'eigene Prüfung statt repeatedClick');
});

test('Absagen des Servers: Die Seite zeigt den Grund nur über refusalText, sonst bliebe er in der englischen Oberfläche deutsch', () => {
  const direct = clients.flatMap((file) => [...read('public/' + file).matchAll(/\b\w+\?\.error\b/g)].map(([use]) => `${file}: ${use}`));
  assert.deepEqual(direct, ['core.js: r?.error', 'games/kniffel/tray-3d.js: reply?.error']); // refusalText selbst und die Meldung des Physik-Rechners
});
