// QC-07: ein Katalog für Raumspiele, Einzelspieler und Idle-Spiele (server/game-catalog.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, SINGLEPLAYER_GAMES, PLANNED } from '../games/index.js';
import { CATEGORY_LABELS, CATEGORY_ORDER } from '../games/game-sort.js';
import { createFeatures } from '../server/features.js';
import { GAME_IDS, disabledNotice, gameMeta, hostableGame, isGame, roomGame, siteCatalog } from '../server/game-catalog.js';
import { IDLE_GAMES, idleGame } from '../server/idle/catalog.js';

const features = (off = '') => createFeatures({ env: { DISABLED_GAMES: off }, knownGames: GAME_IDS, gameMeta, warn: assert.fail });

test('jede ID kommt genau einmal vor und hat Namen, Kategorie und Art', () => {
  assert.equal(new Set(GAME_IDS).size, GAME_IDS.length);
  assert.equal(GAME_IDS.length, Object.keys(GAMES).length + Object.keys(SINGLEPLAYER_GAMES).length + IDLE_GAMES.length);
  for (const id of GAME_IDS) {
    const meta = gameMeta(id);
    assert.equal(meta.name, (GAMES[id] || SINGLEPLAYER_GAMES[id] || idleGame(id)).name);
    assert.ok(CATEGORY_LABELS[meta.category], id);
    assert.equal(meta.kind, GAMES[id] ? 'multiplayer' : SINGLEPLAYER_GAMES[id] ? 'solo' : 'idle', id);
  }
  assert.deepEqual(gameMeta('farbenchaos'), { name: GAMES.farbenchaos.name, category: 'karten', kind: 'multiplayer', variants: GAMES.farbenchaos.variants.length });
  assert.deepEqual(gameMeta('studio'), { name: 'Game Studio Tycoon', category: 'idle', kind: 'idle' });
});

test('hosten lassen sich nur eingeschaltete Raumspiele; jede Ablehnung nennt ihren Grund', () => {
  const on = features(), off = features('kniffel, sudoku');
  assert.equal(hostableGame('kniffel', on), GAMES.kniffel);
  assert.throws(() => hostableGame('kniffel', off), { message: 'Kniffel ist gerade ausgeschaltet' });
  if (PLANNED.length) assert.throws(() => hostableGame(PLANNED[0].id, on), /noch nicht/);
  for (const id of ['__proto__', 'constructor', 'toString', 'sudoku', 'studio', '', null, undefined, 5, {}, ['poker']]) assert.throws(() => hostableGame(id, on), { message: 'Dieses Spiel gibt es nicht' }, String(id));
  assert.equal(disabledNotice('factory'), 'Factory Empire ist gerade ausgeschaltet');
  assert.deepEqual(['poker', 'sudoku', 'studio', '__proto__', null].map(isGame), [true, true, false, false, false]);
  assert.equal(roomGame('constructor'), null);
});

test('Startseite: nur eingeschaltete Spiele in fester Reihenfolge; Idle-Spiele nur, wenn der Server sie anbietet', () => {
  const all = siteCatalog(features(), ['studio', 'factory']), some = siteCatalog(features('kniffel, sudoku, studio'), ['studio', 'factory']);
  const ids = (list) => list.map((game) => game.id);
  assert.equal(all.games.length, Object.keys(GAMES).length);
  assert.deepEqual(ids(all.idleGames), ['factory', 'studio']);
  assert.deepEqual(ids(siteCatalog(features()).idleGames), []);
  assert.deepEqual(ids(all.games).filter((id) => !ids(some.games).includes(id)), ['kniffel']);
  assert.deepEqual(ids(all.singleplayerGames).filter((id) => !ids(some.singleplayerGames).includes(id)), ['sudoku']);
  assert.deepEqual(ids(some.idleGames), ['factory']);
  const ranks = all.games.map((game) => CATEGORY_ORDER.indexOf(game.category));
  assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
  assert.deepEqual(Object.keys(all.programOptions).sort(), Object.keys(GAMES).sort());
});

test('Voreinstellungen der Varianten stimmen mit echten Räumen überein und werden nur einmal ermittelt', () => {
  const first = siteCatalog(features()).games.filter((game) => game.variants), again = siteCatalog(features()).games.filter((game) => game.variants);
  assert.ok(first.length >= 10);
  for (const [i, { id, variants }] of first.entries()) for (const [k, variant] of variants.entries()) {
    const room = GAMES[id].create('PRUEF', { variant: variant.id }, () => {});
    assert.deepEqual(variant.defaults, { ...room.settings }, `${id} ${variant.id}`);
    room.dispose();
    assert.equal(again[i].variants[k].defaults, variant.defaults);
  }
});
