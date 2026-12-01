// SEC-XSS-01 (Kategorie A): hint() eines Spiel-Clients liefert HTML (public/games/kit.js setzt es unverändert ein).
// Spielernamen darin müssen escapt sein. Geprüft wird der echte Client-Code in einer vm mit einem bösartigen Namen;
// Regressionstest für die Korrekturen in Gebietskampf (3.34.7), Städtehandel und Wer bin ich? (3.34.8).
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { backlogKitFor } from './helpers/client-helpers.js';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
// Das echte esc() aus public/core.js
const esc = vm.runInNewContext(`(${read('public/core.js').match(/const esc = (\([^\n]*);/)[1]})`);
const EVIL = '<img src=x onerror=alert(1)>';

// Lädt einen Client und liefert die an kitGame übergebene Definition. Unbekannte Browser-Globals sind harmlose Platzhalter.
function definitionOf(id) {
  let def = null;
  const stub = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => '' : stub), apply: () => stub });
  const I18n = { lang: 'de', content: (de) => de, t: (s) => s, html: (parts, ...values) => parts.reduce((s, part, i) => s + part + (i < values.length ? String(values[i] ?? '') : ''), '') };
  const base = { esc, I18n, console, BacklogKit: backlogKitFor({ esc }), kitGame: (d) => { def = d; return stub; } };
  const sandbox = new Proxy(base, { has: () => true, get: (t, k) => (k in t ? t[k] : k in globalThis ? globalThis[k] : stub) });
  vm.runInNewContext(read(`public/games/${id}/${id}.js`), sandbox);
  assert.ok(def?.hint, `${id}: Definition mit hint() gefunden`);
  return def;
}

const players = [{ id: 'me', name: 'Anna' }, { id: 'evil', name: EVIL }];

test('BacklogKit escapes player names and preserves both existing fallback policies', () => {
  const window = {};
  vm.runInNewContext(read('public/games/backlog-kit.js'), { window, esc });
  const S = { players: [...players, { id: 'empty', name: '' }] };
  for (const getName of [window.BacklogKit.name, window.BacklogKit.nameOf]) {
    assert.equal(getName(S, 'me'), 'Anna');
    assert.equal(getName(S, 'evil'), esc(EVIL));
    assert.equal(getName(S, 'missing'), '?');
  }
  assert.equal(window.BacklogKit.name(S, 'empty'), '?');
  assert.equal(window.BacklogKit.nameOf(S, 'empty'), '');
});

const noRawTag = (html, label) => { assert.doesNotMatch(String(html), /<img/i, label); assert.match(String(html), /&lt;img/, `${label}: Name erscheint escapt`); };

test('Gebietskampf: Name des Spielers am Zug wird escapt', () => {
  const def = definitionOf('gebietskampf');
  noRawTag(def.hint({ players, turnId: 'evil', you: { id: 'me' }, g: {} }, false), 'gebietskampf am Zug');
});

test('Städtehandel: Namen in „am Zug“ und „macht dir ein Angebot“ werden escapt', () => {
  const def = definitionOf('staedtehandel');
  noRawTag(def.hint({ players, turnId: 'evil', you: { id: 'me' }, g: { stage: 'main' } }, false), 'staedtehandel am Zug');
  noRawTag(def.hint({ players, turnId: 'evil', you: { id: 'me' }, g: { stage: 'main', offer: { from: 'evil', res: { me: null } } } }, false), 'staedtehandel Angebot');
});

test('Wer bin ich?: Namen in „Begriff schreiben“ und „Tipp schreiben“ werden escapt', () => {
  const def = definitionOf('wer-bin-ich');
  const S = (g) => ({ players, phase: 'playing', turnId: 'me', you: { id: 'me', inRound: true }, g });
  noRawTag(def.hint(S({ stage: 'words', myTarget: 'evil' }), true), 'wer-bin-ich Begriff');
  noRawTag(def.hint(S({ stage: 'play', hintReq: { by: 'me', for: 'evil' } }), true), 'wer-bin-ich Tipp');
});
