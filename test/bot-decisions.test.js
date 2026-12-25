// Rechenprozesse der Computer-Mitspieler (server/bot-decisions.js): Reihenfolge, Abbruch, Absturz und Zeitgrenze mit kleinen Ersatzprozessen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { fallbackAction } from '../games/bot-strategies/index.js';
import { createDecisionService } from '../server/bot-decisions.js';
import { applyBotAction, botObservation } from '../server/bot-observation.js';
import { within } from './helpers/clock.js';
import { ownRoom } from './helpers/rooms.js';

const drop = (column) => ({ method: 'drop', args: [column] });
/** Ersatzprozess: code bekommt den Auftrag als job und antwortet mit reply({…}) */
const processOf = (code) => new URL(`data:text/javascript,${encodeURIComponent(`
  import { parentPort } from 'node:worker_threads';
  parentPort.on('message', (job) => { const reply = (answer) => parentPort.postMessage({ token: job.token, ...answer }); ${code} });
  parentPort.postMessage({ ready: true });`)}`);
function setup(t, code, options) {
  const room = ownRoom(GAMES.viergewinnt.create('RECHN', { turnTime: 0 }, () => {}));
  room.game = 'viergewinnt';
  for (const name of ['Anna', 'Ben']) room.sit(Object.assign(room.addPlayer(name, null), { connected: true }).id);
  room.start(room.hostId);
  const observation = botObservation(room, room.currentId), service = createDecisionService({ size: 1, wallMs: 5000, workerURL: processOf(code), ...options });
  t.after(() => service.close());
  return { room, observation, service, substitute: fallbackAction(observation), decide: (...rest) => within(6000, service.decide(observation, ...rest)) };
}

test('mehr Aufträge als Prozesse warten der Reihe nach; verspätete Antworten auf fertige Aufträge zählen nicht', async (t) => {
  const { decide } = setup(t, `
    reply({ token: job.token - 1, done: true, action: { method: 'drop', args: [6] } });
    reply({ done: true, action: { method: 'drop', args: [job.seed] } });`);
  assert.deepEqual(await Promise.all([1, 2, 3].map((seed) => decide('easy', { seed }))), [1, 2, 3].map(drop));
});

test('stürzt ein Prozess ab, endet nur sein Auftrag mit einem erlaubten Zug; der nächste rechnet in einem neuen Prozess', async (t) => {
  const { decide, substitute, room } = setup(t, `
    if (job.level === 'hard') throw new Error('abgestürzt');
    reply({ done: true, action: { method: 'drop', args: [3] } });`);
  const [broken, next] = await Promise.all([decide('hard'), decide('easy')]);
  assert.deepEqual([broken, next], [substitute, drop(3)]);
  applyBotAction(room, room.currentId, broken); // wirft bei einem unerlaubten Zug
});

test('beendet sich ein Prozess von selbst, wartet niemand auf die Zeitgrenze; der nächste Auftrag bekommt einen neuen', async (t) => {
  const { decide, substitute } = setup(t, `
    if (job.level === 'hard') process.exit(0);
    reply({ done: true, action: { method: 'drop', args: [3] } });`, { wallMs: 60_000 });
  assert.deepEqual([await decide('hard'), await decide('easy'), await decide('hard'), await decide('easy')], [substitute, drop(3), substitute, drop(3)]);
});

test('lässt sich kein Prozess starten, ziehen alle Bots sofort mit einem erlaubten Zug weiter', async (t) => {
  const log = t.mock.method(console, 'error', () => {}), { decide, substitute, room } = setup(t, '', { workerURL: new URL('https://spieleabend.invalid/bot.js'), wallMs: 60_000 });
  assert.deepEqual(await Promise.all([decide('hard'), decide('easy'), decide('hard')]), [substitute, substitute, substitute]);
  assert.equal(log.mock.callCount(), 3); assert.match(log.mock.calls[0].arguments.join(' '), /^Rechenprozess für Bots startet nicht: /);
  applyBotAction(room, room.currentId, substitute);
});

test('läuft die Zeit ab, gilt der beste bis dahin gemeldete Zug', async (t) => {
  const { decide } = setup(t, `
    if (job.level === 'easy') return reply({ done: true, action: { method: 'drop', args: [1] } });
    reply({ best: { method: 'drop', args: [2] } }); reply({ best: { method: 'drop', args: [5] } }); for (;;);`, { wallMs: 400 });
  // Auch das Starten zählt zur Frist und dauert auf einer ausgelasteten Maschine länger als sie: erst messen, wenn der Prozess bereitsteht
  for (let i = 0; (await decide('easy')).args[0] !== 1; i++) assert.ok(i < 25, 'der Rechenprozess startet nicht');
  assert.deepEqual(await decide('hard'), drop(5));
});

test('ein Abbruch gilt sofort, auch für einen wartenden Auftrag; nach dem Schließen wird nicht mehr gerechnet', async (t) => {
  const { decide, service, substitute } = setup(t, `if (job.level === 'easy') reply({ done: true, action: { method: 'drop', args: [1] } });`, { wallMs: 60_000 }); // die Zeitgrenze soll nicht helfen
  const running = new AbortController(), waiting = new AbortController();
  const answers = [decide('hard', { signal: running.signal }), decide('hard', { signal: waiting.signal }), decide('easy')];
  waiting.abort();
  assert.deepEqual(await answers[1], substitute);
  running.abort();
  assert.deepEqual([await answers[0], await answers[2]], [substitute, drop(1)]);
  assert.deepEqual(await decide('easy', { signal: AbortSignal.abort() }), substitute);
  const open = decide('hard');
  service.close();
  assert.deepEqual([await open, await decide('easy')], [substitute, substitute]);
});

test('Züge aus dem Rechenprozess: nur freigegebene Methoden des Spiels', () => {
  const room = { game: 'viergewinnt', drop: (id, column) => [id, column], start: () => assert.fail('nicht freigegeben') };
  assert.deepEqual(applyBotAction(room, 'a', drop(4)), ['a', 4]);
  for (const bad of [null, {}, { method: 'start', args: [] }, { method: 'constructor', args: [] }, { method: 'drop' }, { method: 'drop', args: 4 }]) {
    assert.throws(() => applyBotAction(room, 'a', bad), { message: 'Ungültige Computeraktion' });
  }
  assert.throws(() => applyBotAction({ ...room, game: 'maumau' }, 'a', drop(4)), { message: 'Ungültige Computeraktion' }, 'Mau-Mau rechnet nicht in einem eigenen Prozess');
});
