// QC-04: Skat und Doppelkopf teilen Serienablauf, Zugprüfung und Bot-Fälligkeit über games/trick-series-room.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TrickSeriesRoom } from '../games/trick-series-room.js';
import { TurnRoom } from '../server/turn-room.js';
import { Room as Skat } from '../games/skat/room.js';
import { Room as Doppelkopf } from '../games/doppelkopf/room.js';

const SHARED = ['setupRound', 'onTurnStart', 'check', 'bump', 'afterDeal', 'nextDeal', 'onDropOut', 'botDue', 'onAbort'];

test('beide Spiele erben den gemeinsamen Serienablauf und überschreiben ihn nicht still', () => {
  for (const Room of [Skat, Doppelkopf]) {
    assert.ok(Room.prototype instanceof TrickSeriesRoom && Room.prototype instanceof TurnRoom);
    for (const name of SHARED) assert.equal(Object.hasOwn(Room.prototype, name), false, `${Room.name}.${name} gehört in die Basisklasse`);
    assert.equal(Object.hasOwn(Room, 'restore'), false);
    for (const own of ['beginDeal', 'allowed', 'botStep', 'gameView']) assert.equal(typeof Room.prototype[own], 'function', own);
  }
});

test('Zugprüfung lehnt fremde, veraltete und falsche Aktionen in der gewohnten Reihenfolge ab', () => {
  let paused = false;
  const room = Object.create(TrickSeriesRoom.prototype, { gamePaused: { get: () => paused }, currentId: { get: () => 'a' } });
  Object.assign(room, { phase: 'playing', order: ['a', 'b'], dealKey: 'k1', stage: 'play', revision: 3 });
  assert.throws(() => room.check('x', { key: 'k1', revision: 3 }, 'play'), /spielst nicht/);
  assert.throws(() => room.check('a', { key: 'alt', revision: 3 }, 'play'), /nicht mehr aktuell/);
  assert.throws(() => room.check('a', { key: 'k1', revision: 3 }, 'bid'), /geht gerade nicht/);
  assert.throws(() => room.check('b', { key: 'k1', revision: 3 }, 'play'), /nicht dran/);
  assert.throws(() => room.check('a', { key: 'k1', revision: 2 }, 'play'), /Spielstand ist nicht mehr aktuell/);
  assert.doesNotThrow(() => room.check('a', { key: 'k1', revision: 3 }, 'play'));
  paused = true;
  assert.throws(() => room.check('a', { key: 'k1', revision: 3 }, 'play'), /angehalten/);
});

test('Serienende: nach der letzten Runde gewinnen die Punktbesten, vorher wartet die Serie', () => {
  const finished = [];
  const room = Object.assign(Object.create(TrickSeriesRoom.prototype), { settings: { deals: 2 }, dealNo: 1, revision: 0, order: ['a', 'b', 'c'], totals: { a: 5, b: 9, c: 9 }, finishRound: (...args) => finished.push(args) });
  room.afterDeal();
  assert.equal(room.stage, 'deal-over'); assert.equal(finished.length, 0);
  room.dealNo = 2; room.afterDeal();
  assert.equal(room.stage, 'match-over'); assert.deepEqual(finished[0][0], ['b', 'c']);
});
