// QC-12: gemeinsame Pausenregel. Was die Pause erlaubt, steht nur in server/pause-policy.js;
// Verlassen und Entfernen sind erlaubt, ihre Spielwirkung wartet aber bis zum Fortsetzen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PAUSE_ALLOWED, pauseAllows, assertAllowedDuringPause } from '../server/pause-policy.js';
import { GAMES } from '../games/index.js';

test('Ausnahmeliste: nur Verwaltung, Navigation und das Aufheben der Pause', () => {
  assert.deepEqual([...PAUSE_ALLOWED].sort(), ['abortRound', 'closeTable', 'gamePause', 'kick', 'leave', 'makeHost', 'park', 'setCardWorld', 'unlisted']);
  // Spielverändernde und regelverändernde Ereignisse bleiben für jedes Spiel gesperrt
  for (const [id, game] of Object.entries(GAMES)) {
    for (const event of Object.keys(game.events || {})) {
      if (pauseAllows(event, game)) assert.ok(PAUSE_ALLOWED.includes(event) || game.pauseSafe?.includes(event), `${id}: ${event}`);
    }
    for (const event of ['start', 'sit', 'stand', 'settings', 'newGame', 'addBot', 'removeBot', 'switchGame']) assert.equal(pauseAllows(event, game), false, `${id}: ${event}`);
  }
});

test('„freeze“ ist nur dort frei, wo das Spiel es ausdrücklich als pausensicher erklärt (Poker und das darauf aufbauende Omaha)', () => {
  const free = Object.entries(GAMES).filter(([, game]) => pauseAllows('freeze', game)).map(([id]) => id).sort();
  assert.deepEqual(free, ['omaha', 'poker']);
  // Ein künftiges Spiel mit eigenem „freeze“, das es nicht freigibt, bleibt gesperrt; eine Freigabe ohne Ereignis zählt nicht
  assert.equal(pauseAllows('freeze', { events: { freeze() {} } }), false);
  assert.equal(pauseAllows('freeze', { pauseSafe: ['freeze'], events: {} }), false);
});

test('assertAllowedDuringPause: lehnt nur bei aktiver Pause ab und nennt den Grund', () => {
  const paused = { gamePaused: true }, running = { gamePaused: false };
  assert.throws(() => assertAllowedDuringPause(paused, 'play', GAMES.maumau), /angehalten/);
  assert.doesNotThrow(() => assertAllowedDuringPause(paused, 'leave', GAMES.maumau));
  assert.doesNotThrow(() => assertAllowedDuringPause(running, 'play', GAMES.maumau));
  assert.doesNotThrow(() => assertAllowedDuringPause(null, 'join', null));
});

function maumau() {
  const r = GAMES.maumau.create('PAUSE', {}, () => {});
  const ids = ['Anna', 'Ben'].map((n) => { const p = r.addPlayer(n, null); p.connected = true; r.sit(p.id); return p.id; });
  r.start(ids[0]);
  return { r, ids };
}

test('Verlassen in der Pause: sofort vom Tisch, aber Runde und Wertung erst nach dem Fortsetzen (Mau-Mau)', (t) => {
  const { r, ids: [anna, ben] } = maumau(); t.after(() => r.dispose());
  const results = []; r.onChange = (kind) => { if (kind === 'result') results.push(kind); };
  r.setGamePaused(anna, true);
  r.remove(ben, 'Ben hat den Tisch verlassen');
  assert.equal(r.players.get(ben).kicked, true, 'Ben ist sofort weg');
  assert.equal(r.phase, 'playing', 'die Runde läuft in der Pause weiter (keine Spielwirkung)');
  assert.ok(r.order.includes(ben)); assert.deepEqual(results, []);
  r.remove(ben); // doppeltes Verlassen bleibt wirkungslos
  r.setGamePaused(anna, false);
  assert.equal(r.phase, 'over', 'nach dem Fortsetzen greift der Abgang: Anna bleibt übrig');
  assert.ok(!r.players.has(ben) || r.players.get(ben).kicked);
  assert.equal(r.players.get(ben)?.leaveOnResume, undefined);
});

test('Abbrechen in der Pause: aufgeschobener Abgang landet in der Lobby, ohne Wertung', (t) => {
  const { r, ids: [anna, ben] } = maumau(); t.after(() => r.dispose());
  r.setGamePaused(anna, true);
  r.remove(ben);
  r.abortRound(anna); r.setGamePaused(anna, false);
  assert.notEqual(r.phase, 'playing');
  assert.equal(r.players.has(ben), false);
});

test('Verlassen in der Pause bei Poker: kein Zwangs-Fold, Hand und Pot bleiben bis zum Fortsetzen', (t) => {
  const r = GAMES.poker.create('POKER', {}, () => {}); t.after(() => r.dispose());
  const ids = ['Anna', 'Ben', 'Carla'].map((n, i) => { const p = r.addPlayer(n, null); p.connected = true; r.sit(p.id, i); return p.id; });
  r.start(ids[0]);
  assert.equal(r.handRunning, true);
  r.setGamePaused(ids[0], true);
  const before = JSON.stringify(r.table.hand);
  r.remove(ids[2], 'Carla hat den Tisch verlassen');
  assert.equal(JSON.stringify(r.table.hand), before, 'Hand unverändert, solange pausiert');
  assert.equal(r.handRunning, true);
  r.setGamePaused(ids[0], false);
  const seat = 2;
  assert.ok(!r.handRunning || r.table.hand.players[seat]?.folded || !r.table.hand.players[seat], 'nach dem Fortsetzen ist Carla ausgestiegen');
});

test('Wegbleiben: die Pause zählt nicht als Abwesenheit', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: 1_000_000 });
  const { r, ids: [anna, ben] } = maumau(); t.after(() => r.dispose());
  const p = r.players.get(ben); p.connected = false; p.offlineSince = Date.now();
  r.setGamePaused(anna, true);
  t.mock.timers.tick(10 * 60_000);
  r.setGamePaused(anna, false);
  assert.equal(r.dropAway(5 * 60_000), 0, 'zehn Minuten Pause sind keine fünf Minuten Abwesenheit');
  t.mock.timers.tick(5 * 60_000);
  assert.equal(r.dropAway(5 * 60_000), 1, 'echte Abwesenheit nach der Pause zählt weiter');
});
