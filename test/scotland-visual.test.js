import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Room } from '../games/scotland-yard/room.js';
import { CITY } from '../games/scotland-yard/map.js';
import { backlogKitFor, i18nFor, kitStub } from './helpers/client-helpers.js';

const file = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

function renderer(language = 'de') {
  let definition;
  const context = vm.createContext({
    I18n: i18nFor(language), document: { addEventListener() {}, querySelector() { return null; } },
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    kitGame: (def) => { definition = def; return kitStub(); },
  });
  context.BacklogKit = backlogKitFor(context);
  vm.runInContext(readFileSync(new URL('../public/games/scotland-yard/scotland-yard.js', import.meta.url), 'utf8'), context);
  return definition;
}
function table(t) {
  const r = new Room('STADT', { turnTime: 0 }, () => {});
  t.after(() => r.dispose());
  const ids = ['Morgan', 'Ada', 'Noah'].map((name) => { const p = r.addPlayer(name, null); r.sit(p.id); return p.id; });
  r.chooseX(ids[0], ids[0]); r.start(ids[0]);
  r.positions = { [ids[0]]: 9, [ids[1]]: 1, [ids[2]]: 49 };
  return { r, ids };
}
const markerCount = (html, kind) => (html.match(new RegExp(`class="sy-stop [^"]*\\b${kind}\\b`, 'g')) || []).length;

test('Scotland visual: every real station and connection is represented once', (t) => {
  const { r, ids: [x] } = table(t), def = renderer(), html = def.main(r.view(x));
  const stations = [...html.matchAll(/class="sy-stop [^"]*"[^>]*data-to="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(stations, CITY.nodes.map((n) => n.id));
  assert.equal((html.match(/class="sy-road /g) || []).length, CITY.edges.length);
  assert.equal(markerCount(html, 'mister'), 1); assert.equal(markerCount(html, 'detective'), 2);
  assert.match(html, /data-agent="1"/); assert.match(html, /data-agent="2"/);
  const dock = def.dock(r.view(x), true);
  for (const match of dock.matchAll(/data-g="sy-stop" data-to="(\d+)"/g)) assert.ok(r.legal(x).some((m) => m.to === Number(match[1]) && m.ticket === 'taxi'));
});

test('Scotland visual: other hidden positions/ticket supplies produce identical detective and spectator HTML', (t) => {
  const { r, ids: [x, detective] } = table(t), watcher = r.addPlayer('Robin', null).id;
  for (const viewer of [detective, watcher]) {
    const def = renderer(), before = def.main(r.view(viewer));
    r.positions[x] = 10; r.tickets[x].taxi = 999; r.tickets[x].black = 0;
    assert.equal(def.main(r.view(viewer)), before);
    assert.equal(markerCount(before, 'mister'), 0); assert.ok(!before.includes('class="sy-private"'));
    assert.ok(!before.includes('sy-wallet-ticket sy-black'));
    r.positions[x] = 9; r.tickets[x].taxi = 4; r.tickets[x].black = 5;
  }
});

test('Scotland visual: last sighting and final reveal use only public server state', (t) => {
  const { r, ids: [x, detective] } = table(t), def = renderer();
  r.lastSeen = { move: 3, station: 17 }; r.travel = [{ move: 3, ticket: 'bus', station: 17 }, { move: 4, ticket: 'taxi' }];
  let html = def.main(r.view(detective));
  assert.equal(markerCount(html, 'ghost'), 1); assert.equal(markerCount(html, 'mister'), 0);
  assert.match(html, /class="sy-clue">Zuletzt gesehen: 17/);
  r.win('x', 'Ende'); html = def.main(r.view(detective));
  assert.equal(markerCount(html, 'mister'), 1);
  assert.match(def.resultExtra(r.view(x)), /Du hast gewonnen/);
  assert.match(def.resultExtra(r.view(detective)), /Du hast verloren/);
});

test('Scotland visual: names stay escaped in roster, marker labels and lobby', (t) => {
  const { r, ids: [x, detective] } = table(t), def = renderer();
  const s = r.view(x); s.players.find((p) => p.id === detective).name = '"><img src=x onerror=alert(1)>';
  for (const html of [def.main(s), def.lobby(s)]) {
    assert.ok(!html.includes('<img src=x')); assert.ok(html.includes('&lt;img'));
  }
});

test('Scotland visual: English briefing, transport controls and public-clue descriptions are authored', (t) => {
  const { r, ids: [x] } = table(t), def = renderer('en'), s = r.view(x);
  assert.match(def.lobby(s), /One city.<br>One secret/);
  assert.match(def.main(s), /You are Mr. X/); assert.match(def.main(s), /Last public clue/);
  assert.match(def.dock(s, true), /Choose transport/); assert.match(def.dock(s, true), /Black ticket/);
  assert.match(def.dock(s, false), /cannot see your stop/);
});

test('Scotland map: drawn lines match every server connection and never run through a foreign station', () => {
  const js = file('public/games/scotland-yard/scotland-yard.js'), layout = JSON.parse(js.match(/const layout = (\[.*?\]);\n/)[1]), lines = JSON.parse(js.match(/const lines = (\{.*?\});\n/)[1]);
  const key = (e) => ({ taxi: 't', bus: 'b', underground: 'u', ferry: 'f' })[e.mode] + e.a + '-' + e.b;
  assert.equal(layout.length, CITY.nodes.length); assert.deepEqual(Object.keys(lines).sort(), CITY.edges.map(key).sort());
  let checked = 0;
  for (const e of CITY.edges) {
    const n = lines[key(e)].match(/-?[\d.]+/g).map(Number);
    assert.deepEqual(n.slice(0, 2), layout[e.a - 1], key(e)); assert.deepEqual(n.slice(-2), layout[e.b - 1], key(e));
    for (let i = 0; i + 7 < n.length && lines[key(e)].includes('C'); i += 6) for (let t = 0.05; t < 1; t += 0.05) {
      const u = 1 - t, at = [0, 1].map((k) => u ** 3 * n[i + k] + 3 * u * u * t * n[i + 2 + k] + 3 * u * t * t * n[i + 4 + k] + t ** 3 * n[i + 6 + k]);
      // Eine Station hat im Plan höchstens 19 Einheiten Radius: Mehr Abstand heißt, die Linie hält dort sichtbar nicht.
      for (const [k, [x, y]] of layout.entries()) if (k + 1 !== e.a && k + 1 !== e.b) { checked++; assert.ok(Math.hypot(at[0] - x, at[1] - y) > 22, `${key(e)} an Station ${k + 1}`); }
    }
  }
  assert.ok(checked > 10000);
});

test('Scotland map: picture and line data come from the generator, without scripts, foreign files or readable data', () => {
  // Der Vergleich läuft Zeichen für Zeichen. Rechenschritte, die Node je nach Version oder System anders rundet, stehen nur in rechnen.mjs.
  for (const name of readdirSync(new URL('../scripts/scotland-map/', import.meta.url)).filter((n) => n !== 'rechnen.mjs')) assert.doesNotMatch(file('scripts/scotland-map/' + name), /Math\.(hypot|pow)\b| \*\* /, name);
  assert.match(execFileSync(process.execPath, [fileURLToPath(new URL('../scripts/scotland-map/bauen.mjs', import.meta.url)), '--check'], { encoding: 'utf8' }), /passt zum Generator/);
  const svg = file('public/games/scotland-yard/city-map.svg');
  assert.ok(!/<script|<image|<foreignObject|<text|<title|<desc|href=|url\((?!#w\))|data-|on\w+=/i.test(svg)); assert.ok(svg.length < 560000);
});

test('Scotland visual: ticket choice and double move change only the own preview, never what others see', (t) => {
  const { r, ids: [x, detective] } = table(t), watcher = r.addPlayer('Robin', null).id, mine = renderer(), other = renderer(), before = [detective, watcher].map((id) => other.main(r.view(id)) + other.dock(r.view(id), false));
  const s = r.view(x), first = mine.main(s);
  assert.match(first, /data-ride="\d+"/); assert.match(first, /class="sy-layer is-front"/);
  mine.onClick({ dataset: { g: 'sy-ticket', ticket: 'black' } });
  const black = mine.main(s), rides = (html) => [...html.matchAll(/data-ride="(\d+)"/g)].map((m) => Number(m[1]));
  assert.equal((black.match(/class="sy-road /g) || []).length, CITY.edges.length);
  assert.deepEqual([...new Set(rides(black))].sort((a, b) => a - b), [...new Set(s.g.legal.filter((m) => m.ticket === 'black').map((m) => m.to))].sort((a, b) => a - b));
  assert.deepEqual([detective, watcher].map((id) => other.main(r.view(id)) + other.dock(r.view(id), false)), before);
  for (const html of before) { assert.ok(!html.includes('data-ride')); assert.ok(!/class="sy-stop can/.test(html)); }
});

test('Scotland visual: banner and player strip never depend on the hidden position', (t) => {
  const { r, ids: [x, detective] } = table(t), def = renderer(), view = r.view(detective), lobby = def.lobby(view), strip = view.players.map((p) => def.playerInfo(p, view)).join('');
  assert.ok(!/· 9</.test(strip));
  r.positions[x] = 10;
  const moved = r.view(detective);
  assert.equal(def.lobby(moved), lobby); assert.equal(moved.players.map((p) => def.playerInfo(p, moved)).join(''), strip);
});

test('Scotland visual: six players keep their own hat colour and initial', () => {
  const r = new Room('SECHS', { turnTime: 0 }, () => {});
  try {
    const ids = ['Xaver', 'Ada', 'Noah', 'Robin', 'Mika', 'Ösi'].map((name) => { const p = r.addPlayer(name, null); r.sit(p.id); return p.id; });
    r.chooseX(ids[0], ids[0]); r.start(ids[0]);
    const html = renderer().main(r.view(ids[1])), pieces = [...html.matchAll(/<small class="sy-piece[^]*?data-agent="(\d)"[^]*?<text[^>]*>([^<]+)</g)].map((m) => m[1] + m[2]).sort();
    assert.deepEqual(pieces, ['1A', '2N', '3R', '4M', '5Ö']);
  } finally { r.dispose(); }
});

test('Scotland visual: equal initials and an X are replaced by the detective number, so pieces never differ by colour alone', () => {
  const r = new Room('GLEICH', { turnTime: 0 }, () => {}), marks = (html) => [...html.matchAll(/class="sy-hat" data-agent="[1-5]"[^]*?<text[^>]*>([^<]+)</g)].map((m) => m[1]);
  try {
    const ids = ['Mika', 'Anna', 'Alex', 'Xaver', 'Bot 7', 'Bot 8'].map((name) => { const p = r.addPlayer(name, null); r.sit(p.id); return p.id; });
    const lobby = marks(renderer().lobby(r.view(ids[0])).match(/<ul class="sy-roster">[^]*?<\/ul>/)[0]);
    assert.deepEqual(lobby, ['M', '2', '3', '4', '5', '6']);
    const bots = r.view(ids[0]); bots.players = bots.players.filter((p) => /^(Mika|Bot)/.test(p.name));
    assert.deepEqual(marks(renderer().lobby(bots).match(/<ul class="sy-roster">[^]*?<\/ul>/)[0]), ['M', '7', '8']);
    r.chooseX(ids[0], ids[0]); r.start(ids[0]);
    const view = r.view(ids[1]), board = marks(renderer().main(view).match(/<div class="sy-viewport"[^]*?<div class="sy-legend">/)[0]).sort();
    assert.deepEqual(board, ['1', '2', '3', '4', '5']);
  } finally { r.dispose(); }
});
