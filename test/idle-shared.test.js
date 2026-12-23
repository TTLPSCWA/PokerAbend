// Gemeinsame Technik der Idle-Spiele (server/idle/shared.js) und die Meldung unerwarteter Fehler (server/idle/api.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import { createIdleAPI } from '../server/idle/api.js';
import { amount, brokenRule, confirmMilestones, distinct, exactly, flag, has, integer, list, moment, noStepSkipped, oneOf, openMilestones, optional, phaseNumber, prestigeFactor, record, table, text, validPrestige, whole } from '../server/idle/shared.js';

const ladders = { hit: [1, 5], sales: [1000] };

test('Prestige: beginnt ohne Bonus, wächst mit jedem Punkt und bleibt unter der Obergrenze des Spiels', () => {
  for (const limit of [0.3, 0.4, 0.5]) {
    assert.equal(prestigeFactor(0, limit), 1);
    for (let points = 1; points <= 100; points++) {
      assert.ok(prestigeFactor(points, limit) > prestigeFactor(points - 1, limit) && prestigeFactor(points, limit) < 1 + limit, `${points} Punkte`);
    }
  }
  assert.equal(prestigeFactor(1, 0.4), 1 + 0.4 * (1 - 0.95));
});

test('Meilensteine: nur erreichte und noch nicht eingelöste, in fester Reihenfolge', () => {
  assert.deepEqual(openMilestones(ladders, { hit: 5n, sales: 999n }, []), ['hit-1', 'hit-5']);
  assert.deepEqual(openMilestones(ladders, { hit: 4n, sales: 1000n }, ['hit-1']), ['sales-1000']);
  assert.deepEqual(openMilestones(ladders, { hit: 0n, sales: 0n }, []), []);
});

test('Prestige-Stand: ein Punkt je bekanntem Meilenstein, keiner doppelt', () => {
  assert.equal(validPrestige({ points: 0, claimed: [] }, ladders), true);
  assert.equal(validPrestige({ points: 2, claimed: ['sales-1000', 'hit-1'] }, ladders), true);
  for (const [points, claimed] of [[1, []], [1, ['hit-2']], [2, ['hit-1', 'hit-1']], [-1, []], [1.5, ['hit-1']], ['1', ['hit-1']], [1, [1]]]) {
    assert.equal(validPrestige({ points, claimed }, ladders), false, JSON.stringify([points, claimed]));
  }
});

test('Neustart: nur mit genau der bestätigten Liste', () => {
  assert.deepEqual(confirmMilestones(['hit-1', 'hit-5'], ['hit-1', 'hit-5']), ['hit-1', 'hit-5']);
  for (const [open, confirmed] of [[[], []], [['hit-1'], []], [['hit-1'], ['hit-5']], [['hit-1', 'hit-5'], ['hit-5', 'hit-1']], [['hit-1'], 'hit-1'], [['hit-1'], undefined], [['hit-1'], ['hit-1', 'hit-5']]]) {
    assert.throws(() => confirmMilestones(open, confirmed), { code: 'prestige-conflict' }, JSON.stringify([open, confirmed]));
  }
});

test('Wertebereiche: ganze Zahlen, eigene Tabelleneinträge, Phasennummer', () => {
  assert.deepEqual([1, 5, 0, 6, 1.5, '3', NaN, null].map((value) => integer(value, 1, 5)), [true, true, false, false, false, false, false, false]);
  assert.deepEqual(['a', 'b', 'constructor', '__proto__', 5, null].map((id) => has({ a: undefined }, id)), [true, false, false, false, false, false]);
  assert.deepEqual([distinct([1, 2]), distinct([1, 1]), distinct([{ id: 1 }, { id: 2 }], (row) => row.id), distinct([{ id: 1 }, { id: 1 }], (row) => row.id)], [true, false, true, false]);
  assert.equal(phaseNumber('FE-P3'), 3);
});

test('Spielstände prüfen: Eine Beschreibung nennt den Pfad der ersten falschen Stelle', () => {
  const check = record({ name: text(4), on: flag, count: whole(1, 9), at: moment, money: amount(50n), kind: oneOf(['a', 'b']), fixed: exactly(3), rest: optional(whole(0)), rows: list(record({ id: whole(1) }), 1, 2), flags: table(['x', 'y'], exactly(true)) });
  const good = { name: 'Halle'.slice(0, 4), on: false, count: 9, at: 0, money: '50', kind: 'b', fixed: 3, rest: null, rows: [{ id: 1 }], flags: { y: true } };
  assert.equal(check(good, 'data'), '');
  for (const [change, path] of [[{ name: '  ' }, 'name'], [{ name: '<b>' }, 'name'], [{ name: 'a\u0007' }, 'name'], [{ name: 'zu lang' }, 'name'], [{ on: 1 }, 'on'], [{ count: 10 }, 'count'], [{ count: '9' }, 'count'], [{ at: -1 }, 'at'], [{ money: '51' }, 'money'], [{ money: 50 }, 'money'], [{ money: '05' }, 'money'], [{ money: '-1' }, 'money'],
    [{ kind: 'c' }, 'kind'], [{ fixed: '3' }, 'fixed'], [{ rest: -1 }, 'rest'], [{ rows: [] }, 'rows'], [{ rows: [{ id: 1 }, { id: 0 }] }, 'rows.1.id'], [{ rows: [{ id: 1, extra: 1 }] }, 'rows.0'], [{ rows: { 0: { id: 1 } } }, 'rows'], [{ flags: { z: true } }, 'flags.z'], [{ flags: { x: false } }, 'flags.x'], [{ flags: [] }, 'flags']]) assert.equal(check({ ...good, ...change }, 'data'), 'data.' + path);
  const { on, ...incomplete } = good; assert.equal(on, false);
  for (const wrong of [incomplete, { ...good, more: 1 }, null, [], 'x']) assert.equal(check(wrong, 'data'), 'data');
});

test('Spielstände prüfen: Zusammenhänge melden die erste verletzte Regel, Meilensteine lassen keine Stufe aus', () => {
  const rules = { klein: (n) => n < 10, gerade: (n, step) => n % step === 0 };
  assert.deepEqual([brokenRule(rules, 4, 2), brokenRule(rules, 5, 2), brokenRule(rules, 11, 2)], ['', 'gerade', 'klein']);
  assert.deepEqual([[], ['hit-1'], ['hit-5', 'hit-1'], ['hit-5'], ['hit-1', 'sales-1000']].map((claimed) => noStepSkipped(claimed, ladders)), [true, true, true, false, true]);
});

test('ein Widerspruch in der Berechnung steht im Serverprotokoll; der Spieler sieht nur, dass es gerade nicht geht', async (t) => {
  const logged = [], account = 'a'.repeat(32), app = express();
  t.mock.method(console, 'error', (...text) => logged.push(text.join(' ')));
  app.use((req, _res, next) => { req.accountId = account; next(); });
  app.use('/api/idle', createIdleAPI({ games: ['factory'], accounts: { get: () => ({ id: account }) }, service: { preview() { throw new Error('Negative factory amount: stock:7'); } } }));
  const server = app.listen(0, '127.0.0.1');
  t.after(() => server.close());
  await once(server, 'listening');
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/idle/factory`, { headers: { connection: 'close' } });
  assert.deepEqual([res.status, await res.json()], [503, { code: 'storage-unavailable', error: 'Der Spielstandspeicher ist vorübergehend nicht verfügbar.' }]);
  assert.deepEqual(logged, ['Idle-Anfrage fehlgeschlagen: Negative factory amount: stock:7']);
});
