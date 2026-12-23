// QC-07: Prüfkennzeichen für die Leck-Prüfung der Browser-Tests (server/room-view-audit.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRoomViewAudit } from '../server/room-view-audit.js';

const player = (id, socketId = `s-${id}`) => ({ id, socketId });
const seen = (audit, room, id, view = { you: { playing: true } }) => audit.broadcast(room)(player(id), view).__roomViewAudit;

test('im Betrieb bleibt jede Ansicht ohne Kennzeichen', () => {
  const audit = createRoomViewAudit(), room = { phase: 'playing' };
  audit.roundStarted(room);
  assert.deepEqual(audit.broadcast(room)(player('a'), {}), {});
});

test('jeder Rundruf zählt weiter und gilt für alle Empfänger gleich; Verbindung und Person unterscheiden sich', () => {
  const audit = createRoomViewAudit(), room = { phase: 'playing' };
  audit.enable();
  const stamp = audit.broadcast(room), first = stamp(player('a'), { you: { playing: true } }).__roomViewAudit, second = stamp(player('b'), { you: { playing: false } }).__roomViewAudit;
  assert.deepEqual([first.revision, second.revision, seen(audit, room, 'a').revision], [1, 1, 2]);
  assert.deepEqual([first.room, first.round], [second.room, second.round]);
  assert.deepEqual([first, second].map(({ connection, viewer, role }) => [connection, viewer, role]), [['s-a', 'a', 'player'], ['s-b', 'b', 'spectator']]);
  assert.notEqual(seen(audit, { phase: 'playing' }, 'a').room, first.room, 'ein anderer Raum bekommt eine andere Nummer');
});

test('eine neue Runde bekommt ein neues Kennzeichen, eine abgebrochene verliert es, in der Lobby gibt es keins', () => {
  const audit = createRoomViewAudit(), room = { phase: 'lobby' };
  audit.enable();
  assert.equal(seen(audit, room, 'a').round, null);
  audit.roundStarted(room);
  room.phase = 'playing';
  const { round } = seen(audit, room, 'a');
  assert.equal(seen(audit, room, 'a').round, round);
  audit.roundAborted(room);
  assert.notEqual(seen(audit, room, 'a').round, round);
});

test('Pokertische: die Hand zählt als eigenes Kennzeichen; ohne Hand läuft keine Runde', () => {
  const audit = createRoomViewAudit(), room = { table: { hand: null } };
  audit.enable();
  assert.deepEqual([seen(audit, room, 'a').hand, seen(audit, room, 'a').round], [null, null]);
  room.table.hand = {};
  const { hand, round } = seen(audit, room, 'a');
  assert.ok(hand && round && hand !== round);
  room.table.hand = {};
  assert.notEqual(seen(audit, room, 'a').hand, hand);
  assert.equal(seen(audit, room, 'a').round, round);
});

test('Rolle: über das Mitspielen, einen Sitzplatz oder die Spielerliste', () => {
  const audit = createRoomViewAudit(), role = (view) => seen(audit, { phase: 'playing' }, 'a', view).role;
  audit.enable();
  assert.equal(role({ you: { seat: 0 } }), 'player');
  assert.equal(role({ you: { seat: null } }), 'spectator');
  assert.equal(role({ players: [{ id: 'a', seated: true }] }), 'player');
  assert.equal(role({ players: [{ id: 'b', seated: true }] }), 'spectator');
  assert.equal(role({ you: { playing: false, seat: 2 } }), 'spectator', 'die eigene Angabe des Spiels geht vor');
});
