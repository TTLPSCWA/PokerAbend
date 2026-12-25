// QC-07: die aus server/index.js herausgelöste Liste offener Tische verhält sich wie vorher.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createLobbyFeed, tableCard } from '../server/lobby-feed.js';
import { BaseRoom } from '../server/base-room.js';

const games = { maumau: { name: 'Mau-Mau', category: 'karten' }, kniffel: { name: 'Kniffel', category: 'wuerfel' } };
const accounts = {
  get: (id) => ({ a1: { id: 'a1', gameId: '#ABCD' }, a2: { id: 'a2', gameId: '#WXYZ' } })[id] || null,
  isRegistered: (id) => id === 'a1' || id === 'a2',
  privacyOf: (id) => ({ hidden: id === 'a2' }),
};
const room = (code, game, players, extra = {}) => ({
  code, game, hostId: players[0]?.id, players: new Map(players.map((p) => [p.id, p])), humanOnline: BaseRoom.prototype.humanOnline, ...extra,
  lobbyInfo: () => ({ seats: players.filter((p) => !p.kicked).map((p) => ({ name: p.name, avatar: p.avatar, bot: !!p.bot })), max: 4, watchers: 0, status: 'lobby' }),
});
const human = (id, name, accountId, connected = true) => ({ id, name, avatar: '🦉', accountId, connected });

test('nur öffentliche Tische mit verbundenem Menschen, sortiert, ohne interne Daten; Game-ID nur sichtbar registriert', () => {
  const rooms = new Map([
    ['B', room('BBBBB', 'maumau', [human('p1', 'Anna', 'a1'), { id: 'b1', name: 'Bot', bot: true }])],
    ['A', room('AAAAA', 'kniffel', [human('p2', 'Ben', 'a2')])],
    ['C', room('CCCCC', 'maumau', [human('p3', 'Cem', null)], { unlisted: true })],
    ['D', room('DDDDD', 'maumau', [human('p4', 'Dora', null, false)])],
  ]);
  const feed = createLobbyFeed({ rooms, games, accounts, emit: () => {} });
  const list = feed.list();
  assert.deepEqual(list.map((t) => t.code), ['AAAAA', 'BBBBB'], 'Kniffel vor Mau-Mau; privat und ohne verbundenen Menschen fehlen');
  assert.deepEqual(list[1].seats, [{ name: 'Anna', avatar: '🦉', bot: false, gameId: '#ABCD' }, { name: 'Bot', avatar: undefined, bot: true }]);
  assert.equal(list[0].seats[0].gameId, undefined, 'verstecktes Profil zeigt keine Game-ID');
  assert.ok(!JSON.stringify(list).includes('accountId') && !JSON.stringify(list).includes('"p1"'));
});

test('die Game-ID steht nur bei der Person, der sie gehört, auch wenn jemand gleichen Namens entfernt wurde; gleiche Spiele stehen nach Code', () => {
  const people = [human('p1', 'Ben', 'a1'), { ...human('p2', 'Anna', 'a1'), kicked: true }, human('p3', 'Anna', null), human('p4', 'Cem', 'a2')];
  const rooms = new Map([['B', room('BBBBB', 'maumau', people)], ['A', room('AAAAA', 'maumau', [people[0], { ...people[1], accountId: null }, human('p5', 'Anna', 'a1')])]]);
  const list = createLobbyFeed({ rooms, games, accounts, emit: () => {} }).list(), ids = (table) => Object.fromEntries(table.seats.map((seat) => [seat.name, seat.gameId]));
  assert.deepEqual(list.map((table) => table.code), ['AAAAA', 'BBBBB']);
  assert.deepEqual([ids(list[1]), ids(list[0])], [{ Ben: '#ABCD', Anna: undefined, Cem: undefined }, { Ben: '#ABCD', Anna: '#ABCD' }]);
});

test('„Weiterspielen“ zeigt dieselben Angaben wie die Liste, ohne Profil; ein Spiel ohne Angaben fehlt', () => {
  const table = room('AAAAA', 'kniffel', [human('p2', 'Anna', 'a1')]), feed = createLobbyFeed({ rooms: new Map([['A', table]]), games, accounts, emit: () => {} });
  const [{ seats: [{ gameId, ...seat }], ...listed }] = feed.list();
  assert.equal(gameId, '#ABCD');
  assert.deepEqual(tableCard(table, games), { ...listed, seats: [seat] });
  assert.equal(tableCard({ ...table, hostId: 'weg' }, games).host, null);
  assert.equal(tableCard({ ...table, lobbyInfo: () => null }, games), null);
});

test('Abonnenten erhalten höchstens eine Nachricht je Intervall und nur bei Änderung', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const rooms = new Map([['A', room('AAAAA', 'kniffel', [human('p2', 'Ben', null)])]]);
  const sent = [];
  const feed = createLobbyFeed({ rooms, games, accounts, emit: (l) => sent.push(l), delayMs: 5 });
  feed.schedule(); feed.schedule(); feed.schedule();
  t.mock.timers.tick(4); assert.equal(sent.length, 0, 'erst nach dem Intervall');
  t.mock.timers.tick(1); assert.equal(sent.length, 1);
  feed.schedule(); t.mock.timers.tick(5);
  assert.equal(sent.length, 1, 'unveränderte Liste wird nicht erneut gesendet');
  rooms.delete('A'); feed.schedule(); t.mock.timers.tick(5);
  assert.equal(sent.length, 2); assert.deepEqual(sent[1], []);
});
