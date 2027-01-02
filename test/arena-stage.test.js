// RF-03: gemeinsame Bühne der Echtzeit-Arenen (arenaStage in realtime-kit.js) samt den beiden Kits, mit nachgestelltem Browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { i18nContext } from './i18n-harness.js';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

/** Ziel, das seine angemeldeten Zuhörer zählt, auch solche mit AbortSignal. */
function target(extra = {}) {
  const listeners = new Set();
  return Object.assign({
    addEventListener(type, fn, { signal } = {}) { const entry = { type, fn }; listeners.add(entry); signal?.addEventListener('abort', () => listeners.delete(entry)); },
    count: () => listeners.size,
    fire(type, event = {}) { for (const entry of [...listeners]) if (entry.type === type) entry.fn({ preventDefault() { event.prevented = true; }, target: {}, ...event }); return event; },
  }, extra);
}
const element = (extra = {}) => Object.assign(target(), { dataset: {}, style: {}, classList: { toggle() {}, add() {}, remove() {} }, textContent: '', isConnected: true, offsetHeight: 20, clientWidth: 900, clientHeight: 700, querySelector: () => null, ...extra });

function arena({ kit = 'realtime', def = {}, frame = {} } = {}) {
  const seen = { lookups: 0, writes: 0, observed: 0, frames: new Map(), sent: [], sounds: [] }, sockets = {};
  let now = 1000, raf = 0, dialog = false, arenaOpen = true;
  const text = (el) => { let value = ''; return Object.defineProperty(el, 'textContent', { get: () => value, set(next) { seen.writes++; value = next; } }); };
  const context2d = new Proxy({}, { get: (_, name) => (name === 'measureText' ? () => ({ width: 1 }) : typeof name === 'string' ? () => {} : undefined), set: () => true });
  const parts = { canvas: element({ getContext: () => context2d }), state: text(element()), clock: text(element()), jump: element(),
    rows: ['a', 'b'].map((id) => text(element({ dataset: { rtPlayer: id } }))), strip: ['a', 'b'].map(() => text(element())) };
  const seats = ['a', 'b'].map((pid, i) => element({
    dataset: { pid, eliminated: 'false' }, querySelector: (s) => s === '.kp-info' ? parts.strip[i] : null,
  }));
  for (const seat of seats) seat.classList.contains = (name) => name === 'eliminated' && seat.dataset.eliminated === 'true';
  const wrap = element({ querySelector: () => element() }), main = element({ querySelector: (s) => (s === '.rt-wrap' ? wrap : null) });
  const find = (selector) => {
    seen.lookups++;
    if (selector === 'dialog[open]') return dialog ? {} : null;
    if (selector === '#kg-panel') return { hidden: true };
    if (!arenaOpen) return null;
    return { '#rt-canvas': parts.canvas, '#kg-main': main, '#rt-state': parts.state, '#rt-time': parts.clock, '[data-rt-jump]': parts.jump, '#kg': {} }[selector] ?? null;
  };
  const document = target({ hidden: false, body: {}, querySelector: find, createElement: () => element({ getContext: () => context2d }),
    querySelectorAll: (selector) => { seen.lookups++; return !arenaOpen ? [] : selector === '[data-rt-player]' ? parts.rows : selector === '#kg-players .kg-seat[data-pid]' ? [...seats].reverse() : []; } });
  const window = target();
  const context = i18nContext({
    document, $: find, esc: String, uiText: String, parked: false, session: { game: 'arena' }, performance: { now: () => now }, AbortController, setInterval: () => 1, clearInterval() {},
    socket: { connected: true, on: (type, fn) => (sockets[type] ||= []).push(fn), emit: (type, data) => seen.sent.push([type, { ...data }]) },
    requestAnimationFrame: (fn) => { seen.frames.set(++raf, fn); return raf; }, cancelAnimationFrame: (id) => seen.frames.delete(id),
    Responsive: { observe: () => { seen.observed++; return () => { seen.observed--; }; } }, getComputedStyle: () => ({ paddingTop: '0', paddingBottom: '0', rowGap: '0' }),
    GameDesign: { orte: new Set(), sound: (id, name) => seen.sounds.push(name), pulse() {} }, BacklogKit: { name: () => '' },
    kitGame: (options) => { context.kit = { S: null, def: options }; return context.kit; },
  }, 'de');
  Object.assign(context.window, { addEventListener: window.addEventListener });
  vm.runInContext(read('public/games/realtime-kit.js'), context);
  if (kit === 'arcade') vm.runInContext(read('public/games/arcade-kit.js'), context);
  const base = { de: 'Arena', en: 'Arena', name: 'Arena', tag: '', short: [], rules: [], fair: ['', ''], brief: ['', ''], hint: ['', ''], alt: ['', ''], colors: [], scene: '', state: () => 'läuft', row: () => '●', paint() {}, background() {}, body() {}, id: 'arena', kind: frame.kind, ...def };
  if (kit === 'arcade') context.arcadeGame(base); else context.realtimeGame({ ...base, state: def.state });
  const at = (tick, more = {}) => ({ game: 'arena', runId: 'r1', round: 1, tick, elapsed: tick * 50, duration: 60_000, kind: 'floor', tiles: [], total: 1, arena: { width: 900, height: 600, cols: 15, tile: 60 },
    bodies: ['a', 'b'].map((id) => ({ id, x: 0, y: 0, alive: true, points: 0, lives: 1 })), ...frame, ...more });
  const S = (g, more = {}) => ({ phase: 'playing', g, you: { id: 'a', inRound: true }, players: [{ id: 'a', seated: true }, { id: 'zuschauer' }, { id: 'b', seated: true }], ...more });
  const own = document.count() + window.count(); // Zuhörer von i18n.js, gehören nicht zur Arena
  const view = {
    seen, parts, context, document, window, at, S, sockets, seats,
    state(next) { context.kit.S = next; context.kit.def.onState(next); context.kit.def.afterRender(); },
    leave() { context.kit.def.onHide(); }, frame: (next) => sockets.arena.forEach((fn) => fn(next)),
    draw() { const [[id, fn]] = seen.frames; seen.frames.delete(id); fn(now); }, tick: (ms) => { now += ms; }, open: (value) => { arenaOpen = value; }, dialog: (value) => { dialog = value; },
    listeners: () => document.count() + window.count() - own, key: (type, key, more = {}) => document.fire(type, { key, code: key === ' ' ? 'Space' : key, ...more }),
    steer: () => { const last = seen.sent.filter(([type]) => type === 'steer').at(-1)?.[1]; return last && `${last.x}:${last.y}`; },
  };
  return view;
}

for (const kit of ['realtime', 'arcade']) {
  test(`${kit}: Zuhörer, Zeichenschleife und Größenüberwachung gehören der sichtbaren Arena`, () => {
    const view = arena({ kit });
    assert.equal(view.listeners(), 0, 'Laden allein hört noch nicht zu');
    for (let visit = 0; visit < 12; visit++) {
      for (let i = 0; i < 3; i++) view.state(view.S(view.at(visit * 10 + i))); // mehrfaches Zeichnen derselben Ansicht
      assert.deepEqual([view.listeners(), view.seen.frames.size, view.seen.observed], [4, 1, 1], `Besuch ${visit + 1}`);
      view.draw(); assert.equal(view.seen.frames.size, 1, 'eine Schleife');
      view.leave();
      assert.deepEqual([view.listeners(), view.seen.frames.size, view.seen.observed], [0, 0, 0], `nach Besuch ${visit + 1}`);
    }
    // zurück in die Lobby: Die Ansicht bleibt offen, die Arena ist weg
    view.state(view.S(view.at(200))); view.open(false); view.state(view.S(undefined, { phase: 'lobby' }));
    assert.deepEqual([view.listeners(), view.seen.frames.size, view.seen.observed], [0, 0, 0]);
  });

  test(`${kit}: Statuszeilen werden je Aufbau einmal gesucht und nur bei Änderung geschrieben`, () => {
    const view = arena({ kit });
    view.state(view.S(view.at(1)));
    const { rows, strip, clock } = view.parts, lookups = view.seen.lookups, writes = view.seen.writes;
    assert.deepEqual([rows[1].textContent, strip[1].textContent, clock.textContent], ['● · 0 Pkt.', '0 Pkt.', '60 s'], 'Zuschauer verschieben die Leiste nicht');
    for (let tick = 2; tick < 12; tick++) view.frame(view.at(tick));
    assert.equal(view.seen.lookups, lookups, 'keine Suche je Frame'); assert.equal(view.seen.writes, writes, 'nichts geändert, nichts geschrieben');
    const bodies = view.at(12).bodies; Object.assign(bodies[1], { alive: false, points: 300 });
    view.frame(view.at(12, { bodies }));
    assert.deepEqual([rows[1].textContent, strip[1].textContent], ['aus · 300 Pkt.', '300 Pkt. · ausgeschieden']); assert.equal(view.seen.writes, writes + 2);
    assert.equal(strip[0].textContent, '0 Pkt.', 'die Spieler-ID entscheidet auch bei umgekehrter DOM-Reihenfolge');
    view.seats[1].dataset.eliminated = 'true';
    view.state(view.S(view.at(13, { bodies })));
    assert.equal(strip[1].textContent, '300 Pkt.', 'der öffentliche Ausscheiden-Status am Platz wird nicht doppelt gezeigt');
  });

  test(`${kit}: verspätete und fremde Frames ändern nichts, ein neuer Lauf beginnt mit losgelassenen Tasten`, () => {
    const view = arena({ kit }), clock = () => view.parts.clock.textContent;
    view.state(view.S(view.at(40))); assert.equal(clock(), '58 s');
    view.frame(view.at(20)); view.frame(view.at(60, { runId: 'fremd' })); view.frame(view.at(60, { game: 'anderes' })); assert.equal(clock(), '58 s');
    view.key('keydown', 'ArrowUp'); assert.equal(view.steer(), '0:-1');
    view.state(view.S(view.at(0, { runId: 'r2' }))); view.tick(500); view.key('keydown', 'd'); assert.equal(view.steer(), '1:0', 'die alte Richtung gilt nicht weiter');
  });

  test(`${kit}: Browser-Kürzel, Eingabefelder, Dialoge und Pause steuern nicht; Fokusverlust und Verbindungsabbruch halten an`, () => {
    const view = arena({ kit });
    view.state(view.S(view.at(1)));
    for (const more of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { target: { closest: () => ({}) } }]) { assert.equal(view.key('keydown', 'w', more).prevented, undefined); }
    const focusedStrip = { closest: (selector) => selector.includes('#kg-players[tabindex="0"]') ? {} : null };
    assert.equal(view.key('keydown', 'ArrowLeft', { target: focusedStrip }).prevented, undefined, 'Pfeiltasten an der Spielerleiste bewegen keine Figur');
    view.dialog(true); view.key('keydown', 'w'); view.dialog(false); assert.equal(view.steer(), undefined);
    view.key('keydown', 'W'); assert.equal(view.steer(), '0:-1'); view.window.fire('blur'); assert.equal(view.steer(), '0:0');
    view.key('keydown', 'a'); assert.equal(view.steer(), '-1:0'); view.document.hidden = true; view.document.fire('visibilitychange'); assert.equal(view.steer(), '0:0'); view.document.hidden = false;
    view.key('keydown', 's'); assert.equal(view.steer(), '0:1'); view.sockets.disconnect.forEach((fn) => fn()); view.key('keydown', 'd'); assert.equal(view.steer(), '1:0');
    view.context.kit.S.gamePaused = true; view.key('keydown', 'w'); assert.equal(view.steer(), '1:0');
  });
}

test('Bomben-Duell: Die Leertaste legt eine Bombe und lässt die gehaltene Richtung bestehen', () => {
  const view = arena({ kit: 'arcade', def: { kind: 'bomb' }, frame: { kind: 'bomb', bombs: [], flames: [] } });
  view.state(view.S(view.at(5)));
  view.key('keydown', 'ArrowUp'); view.key('keydown', ' '); view.key('keydown', ' ', { repeat: true }); view.key('keyup', ' ');
  assert.deepEqual(view.seen.sent.filter(([type]) => type === 'arcAct').length, 1);
  view.tick(300); view.key('keydown', 'ArrowRight'); assert.equal(view.steer(), '1:-1', 'die Figur läuft weiter nach oben');
  view.key('keyup', 'ArrowUp'); assert.equal(view.steer(), '1:0');
});

test('Stillgestanden: Leertaste läuft wie Pfeil nach oben, eine Gegentaste hält nicht an', () => {
  const view = arena({ kit: 'arcade', def: { kind: 'freeze' }, frame: { kind: 'freeze', signal: 'green' } });
  view.state(view.S(view.at(5)));
  view.key('keydown', ' '); assert.equal(view.steer(), '0:-1'); view.key('keydown', 'ArrowDown'); assert.equal(view.steer(), '0:-1');
  view.key('keyup', ' '); assert.equal(view.steer(), '0:0');
});

test('Rhythmus: Bahntasten tippen einmal je Anschlag, andere Tasten bleiben beim Browser', () => {
  const view = arena({ kit: 'arcade', def: { kind: 'rhythm' }, frame: { kind: 'rhythm', lanes: 4, notes: [] } });
  view.state(view.S(view.at(5)));
  for (const [key, repeat] of [['d', false], ['d', true], ['K', false], ['ArrowUp', false], ['w', false]]) view.key('keydown', key, { repeat });
  assert.deepEqual(view.seen.sent.filter(([type]) => type === 'arcTap').map(([, data]) => data.lane), [0, 3, 2]);
  assert.equal(view.key('keydown', 'w').prevented, undefined); assert.equal(view.steer(), undefined);
});

test('Eigene Leertaste eines Spiels: drücken und loslassen je einmal, der Browser scrollt nicht', () => {
  const calls = [], view = arena({ def: { space: (down) => calls.push(down) } });
  view.state(view.S(view.at(5)));
  assert.equal(view.key('keydown', ' ').prevented, true); view.key('keydown', ' ', { repeat: true }); view.key('keyup', ' ');
  assert.deepEqual(calls, [true, false]);
  const jump = arena({ frame: { jumping: true } }); jump.state(jump.S(jump.at(5))); jump.key('keydown', ' ');
  assert.equal(jump.seen.sent.at(-1)[1].jump, true);
  const plain = arena(); plain.state(plain.S(plain.at(5))); assert.equal(plain.key('keydown', ' ').prevented, undefined);
});
