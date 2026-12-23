import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { GAMES } from '../games/index.js';
import { backlogKitFor, kitStub } from './helpers/client-helpers.js';

const variants = { farbenchaos: ['classic', 'flip', 'no-mercy', 'all-wild'], stapelrennen: ['classic', 'short', 'team'], zehnetappen: ['classic', 'short', 'team'] };
function renderer(game, language = 'de', prepare) {
  let def;
  const html = (s, ...values) => typeof s === 'string' ? s : s.reduce((out, part, i) => out + part + (values[i] ?? ''), '');
  const context = vm.createContext({
    I18n: { language, html, t: (s) => s, content: (de, en) => (language === 'en' ? en : de) },
    esc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    colorMark: (c) => `<i data-colour="${c}"></i>`, svg: (s) => `<svg>${s}</svg>`, backCard: (n) => `<span>${n}</span>`,
    kitShedding: (d) => { def = d; }, prefs: {}, usePrefs() {}, messageText: ({ text }) => text ?? '',
  });
  context.window=context;context.BacklogKit=backlogKitFor(context);
  const capture = () => { context.kitGame = (d) => { def = d; return kitStub(); }; }; capture();
  vm.runInContext(readFileSync(new URL('../public/games/card-interaction.js',import.meta.url),'utf8'),context);
  prepare?.(context); capture();
  vm.runInContext(readFileSync(new URL(`../public/games/${game}/${game}.js`, import.meta.url), 'utf8'), context);
  return def;
}
function room(t, game, variant) {
  const r = GAMES[game].create('KARTEN', { variant, turnTime: 0, startAction: false }, () => {});
  t.after(() => r.dispose());
  const ids = ['Anna', 'Ben', ...(variant === 'team' ? ['Cem', 'Dana'] : [])].map((name) => { const p = r.addPlayer(name, null); r.sit(p.id); return p.id; });
  const watcher = r.addPlayer('Robin', null).id;
  r.start(ids[0]); return { r, ids, watcher };
}
// Der gemeinsame Tisch der Ablegespiele: card-shedding.js für UNO, kitShedding in kit.js für Mau-Mau
const kit = readFileSync(new URL('../public/games/kit.js', import.meta.url), 'utf8'), shedding = readFileSync(new URL('../public/games/card-shedding.js', import.meta.url), 'utf8');
const simpleShedding = kit.slice(kit.indexOf('function kitShedding(opts)'));
const cardHelpers = (context) => vm.runInContext(kit.slice(kit.indexOf('const MARK_SHAPE'), kit.indexOf('function kitGame(def)')), context);
const sharedTable = (game, language = 'de') => renderer(game, language, (context) => { cardHelpers(context); vm.runInContext(simpleShedding + shedding, context); });
const surface = (def, s) => def.main ? def.main(s) : def.tableIntro(s) + def.extraMain(s);

for (const [game, modes] of Object.entries(variants)) for (const variant of modes) {
  test(`Card design ${game}/${variant}: private cards cannot change other viewers' rendered workspace`, (t) => {
    const { r, ids: [owner, other], watcher } = room(t, game, variant), def = renderer(game);
    for (const viewer of [other, watcher]) {
      const before = surface(def, r.view(viewer));
      if (game === 'stapelrennen') {
        r.hand[owner][0] = (r.hand[owner][0] + 5) % 13;
        r.stock[owner][0] = (r.stock[owner][0] + 7) % 13;
      } else if (game === 'zehnetappen') r.hands[owner][0] = { ...r.hands[owner][0], c: 'r', n: 11 };
      else if (variant === 'classic') r.hands[owner][0] = r.hands[owner][0] === '9r' ? '8g' : '9r';
      else r.hands[owner][0].faces[r.side || 0] = r.hands[owner][0].faces[r.side || 0] === '9r' ? '8g' : '9r';
      assert.equal(surface(def, r.view(viewer)), before);
      if (viewer === watcher) assert.equal(r.view(viewer).g.hand, null);
    }
    const s = r.view(owner); s.players[1].name = '"><img src=x onerror=alert(1)>';
    for (const output of [def.lobby(s), surface(def, s)]) {
      assert.ok(!output.includes('<img src=x'));
    }
    assert.match(def.lobby(s), /&lt;img/);
    const en = renderer(game, 'en').lobby(s);
    assert.match(en, /Players/); assert.ok(!en.includes('Warten auf Mitspieler'));
    assert.equal(def.ring, false);
  });
}

test('UNO design: active Flip side and inactive public faces are labelled separately', (t) => {
  const { r, ids: [owner, other] } = room(t, 'farbenchaos', 'flip'), def = renderer('farbenchaos', 'en');
  r.side = 0;
  let s = r.view(owner);
  assert.match(def.tableIntro(s), /Light side/);
  for (const c of s.g.inactiveHands[other]) assert.ok(def.extraMain(s).includes(`fc-${c[1]}`));
  r.side = 1; s = r.view(owner);
  assert.match(def.tableIntro(s), /Dark side/);
  assert.ok(!def.extraMain(s).includes('undefined'));
});

test('Skip-Bo design: only open partner sources are interactive and retain their owner', (t) => {
  const { r, ids: [owner, other, partner] } = room(t, 'stapelrennen', 'team'), def = renderer('stapelrennen');
  const own = def.main(r.view(owner));
  assert.match(own, new RegExp(`data-kind="stock" data-owner="${partner}"`));
  assert.ok(!own.includes(`data-owner="${other}"`));
  assert.ok(!own.includes('data-kind="hand" data-owner='));
  r.turn = 1;
  assert.ok(!def.main(r.view(owner)).includes(`data-owner="${partner}"`));
});

// 3.34.35: Die Ablegespiele lesen ihre Texte aus den Optionen des Spiels. Fehlt einer, zeichnet der Tisch nicht mehr.
test('UNO und Mau-Mau: offene Strafkarten stehen am Tisch, auf Deutsch und Englisch', (t) => {
  const { r, ids: [owner] } = room(t, 'farbenchaos', 'classic');
  for (const [language, expected] of [['de', '+4: der Nächste zieht 4, außer er legt eine Plus-Karte drauf'], ['en', '+4: the next player draws 4 unless they stack a draw card']]) {
    const s = r.view(owner); s.g.pending = 4;
    assert.ok(sharedTable('farbenchaos', language).main(s).includes(`<div class="kg-chip warn">${expected}</div>`), language);
  }
  const { r: mau, ids: [first] } = room(t, 'maumau', 'classic'), s = mau.view(first); s.g.pending = 2;
  assert.match(sharedTable('maumau').main(s), /<div class="kg-chip warn">der Nächste zieht 2, außer er legt eine 7<\/div>/);
});

test('Ablegespiele: Jede Option, die der gemeinsame Tisch ohne Rückfallwert liest, ist im Spiel vorhanden', () => {
  const optional = new Set(['backCard', 'pileClass', 'wishBadge', 'cardLabel', 'filter']); // im Kit mit Rückfallwert
  for (const [game, source] of [['farbenchaos', shedding], ['maumau', simpleShedding]]) {
    const read = new Set([...source.matchAll(/\bopts\.(\w+)\(/g)].map((m) => m[1])), given = renderer(game, 'de', cardHelpers);
    assert.ok(read.size >= 5, game);
    for (const name of read) if (!optional.has(name) && !(name === 'wishes' && Array.isArray(given.wishes))) assert.equal(typeof given[name], 'function', `${game}: ${name}`);
  }
});
