
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { GAMES } from '../games/index.js';
import { PLATFORM_EVENTS, assertOwnEvents, createSocketActionRegistrar } from '../server/socket-actions.js';

function setup() {
  const handlers = new Map(), calls = [];
  const socket = { data: { code: 'current', playerId: 'player' }, on: (event, fn) => handlers.set(event, fn) };
  const player = { id: 'player' };
  const room = {
    game: 'example',
    players: new Map([[player.id, player]]),
    afterChange() { calls.push(['afterChange', this]); },
  };
  const rooms = new Map([['current', room]]);
  const register = createSocketActionRegistrar(socket, {
    rooms, games: {}, broadcast: (target) => calls.push(['broadcast', target]), save: () => calls.push(['save']),
  });
  const send = (event, data) => handlers.get(event)(data, (reply) => calls.push(['ack', reply]));
  return { calls, handlers, room, rooms, player, register, send };
}

test('socket action applies the current room and player, runs side effects in order, then acknowledges', () => {
  const { calls, room, player, register, send } = setup();
  const payload = { count: 2 };
  register('roll', (data, current, actor) => {
    calls.push(['action', data, current, actor]);
    return { reply: { count: data.count } };
  });
  send('roll', payload);
  assert.deepEqual(calls, [
    ['action', payload, room, player], ['afterChange', room], ['broadcast', room], ['save'], ['ack', { ok: true, count: 2 }],
  ]);
});

test('socket action handles a replacement room, frame-only output and persistence choices', () => {
  const { calls, register, send } = setup();
  const replacement = { busy: true, afterChange() { calls.push(['afterChange', this]); } };
  let result = { room: replacement, frameOnly: true };
  register('roll', () => result);
  send('roll');
  assert.deepEqual(calls.splice(0), [['afterChange', replacement], ['ack', { ok: true }]]);
  replacement.persistMidGame = true;
  send('roll');
  assert.deepEqual(calls.splice(0), [['afterChange', replacement], ['save'], ['ack', { ok: true }]]);
  result = { ...result, closed: true };
  send('roll');
  assert.deepEqual(calls, [['ack', { ok: true }]]);
});

test('socket action checks live membership and pause before calling a handler', () => {
  const { calls, room, rooms, register, send } = setup();
  register('roll', () => assert.fail('no action permitted'));
  room.gamePaused = true;
  send('roll', {});
  assert.deepEqual(calls.splice(0), [['ack', { ok: false, error: 'Das Spiel ist angehalten – der Host setzt es fort' }]]);
  rooms.clear();
  send('roll', {});
  assert.deepEqual(calls, [['ack', { ok: false, error: 'Du bist an keinem Tisch' }]]);
});

test('room-free actions normalize incoming values and preserve ordinary error details', () => {
  const { calls, handlers, room, register, send } = setup();
  room.gamePaused = true;
  register('lobby', (data, current, actor) => {
    assert.deepEqual(data, {});
    assert.equal(current, null);
    assert.equal(actor, null);
    throw Object.assign(new Error('Example'), { extra: { suggestion: 'A' } });
  }, { needRoom: false });
  for (const payload of [null, [], 42, 'text', undefined])send('lobby', payload);
  assert.deepEqual(calls, Array(5).fill(['ack', { ok: false, error: 'Example', suggestion: 'A' }]));
  assert.doesNotThrow(() => handlers.get('lobby')([], 'invalid callback'));
});

test('internal exceptions are logged and reduced to a generic response', (t) => {
  const { calls, register, send } = setup();
  const log = t.mock.method(console, 'error', () => {});
  register('roll', () => { throw new TypeError('details'); });
  send('roll', {});
  assert.deepEqual(calls, [['ack', { ok: false, error: 'Ungültige Eingabe' }]]);
  assert.equal(log.mock.callCount(), 1);
});

test('Ereignisse der Plattform sind vollständig geschützt; kein Spiel belegt eines davon', () => {
  const source = readFileSync(new URL('../server/index.js', import.meta.url), 'utf8');
  const handled = new Set([...source.matchAll(/(?<![.\w])(?:socket\.)?on\('([a-zA-Z]+)'/g)].map((match) => match[1]));
  assert.ok(handled.size > 25, `nur ${handled.size} Ereignisse gefunden`);
  assert.deepEqual([...handled].filter((event) => !PLATFORM_EVENTS.includes(event)), []);
  assert.doesNotThrow(() => assertOwnEvents(GAMES));
  assert.throws(() => assertOwnEvents({ frech: { id: 'frech', events: { ziehen() {}, gamePause() {}, kick() {} } } }), { message: 'Spiel frech: Ereignisse gamePause, kick gehören der Plattform' });
});
