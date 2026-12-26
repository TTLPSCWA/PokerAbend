// Die gemeinsamen Testhelfer selbst: Was hier falsch läuft, würde viele Tests still aussagelos machen oder Reste hinterlassen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../games/index.js';
import { BOTS } from '../games/bots.js';
import { stepBot } from '../server/bot-play.js';
import { cpuTime, fakeClock, settle, within } from './helpers/clock.js';
import { contrast, luminance } from './helpers/contrast.js';
import { setup } from './helpers/leak-audit.js';
import { rolls } from './helpers/rooms.js';
import { seedAll } from './helpers/seeded-random.js';
import { startServer } from './helpers/server.js';
import { until } from './helpers/socket.js';
import { tempDir, testDirectory } from './helpers/temp-dir.js';

const root = fileURLToPath(new URL('../', import.meta.url));
// Kleiner Prozess, der einen Testhelfer nutzt; liefert ihn und seine erste Ausgabezeile
async function helperProcess(code) {
  const child = spawn(process.execPath, ['--input-type=module', '-e', code], { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] });
  const [line] = await once(child.stdout, 'data');
  return { child, line: String(line).trim() };
}
const reachable = (port) => new Promise((resolve) => { const s = connect(port, '127.0.0.1', () => { s.destroy(); resolve(true); }); s.on('error', () => resolve(false)); });

test('Testserver: endet mit dem Testprozess, auch wenn dieser hart beendet wird', async () => {
  const { child, line } = await helperProcess("import { startServer } from './test/helpers/server.js'; const s = await startServer(); console.log(s.port);");
  assert.equal(await reachable(Number(line)), true);
  child.kill('SIGKILL'); await once(child, 'exit');
  await until(async () => !(await reachable(Number(line))), { timeout: 10_000, message: 'der Server läuft nach dem Testprozess weiter' });
});

test('Testserver: Rechenprozesse laufen, Fragen über den Nachrichtenkanal werden beantwortet oder scheitern mit Grund', async () => {
  const entry = ['--input-type=module', '-e', `
    import { Worker } from 'node:worker_threads';
    process.on('message', ({ request, ask }) => { if (ask !== 'nichts') process.send(ask === 'fehler' ? { request, error: 'abgelehnt' } : { request, answer: ask * 2 }); });
    new Worker("import { parentPort } from 'node:worker_threads'; setTimeout(() => parentPort.postMessage('lebt'), 100)", { eval: true }).on('message', () => console.log('TEST_SERVER_READY:1'));
  `];
  const server = await startServer({ entry, ipc: true });
  try {
    assert.equal((await server.ask({ ask: 21 })).answer, 42);
    await assert.rejects(server.ask({ ask: 'fehler' }), /abgelehnt/);
    await assert.rejects(server.ask({ ask: 'nichts' }, { timeout: 50 }), /keine Antwort/);
    const open = assert.rejects(server.ask({ ask: 'nichts' }), /beendet/);
    await server.stop(); await open;
    assert.equal(existsSync(server.dataDir), false, 'der Datenordner ist weg');
  } finally { await server.stop(); }
});

test('Ordner für Testdaten verschwinden: nach dem Test und spätestens mit dem Prozess', async (t) => {
  let dir;
  await t.test('ein Test mit eigenem Ordner', (inner) => { dir = testDirectory(inner, 'helfer-'); writeFileSync(join(dir, 'daten.json'), '{}'); });
  assert.equal(existsSync(dir), false);
  const { child, line } = await helperProcess("import { tempDir } from './test/helpers/temp-dir.js'; import { writeFileSync } from 'node:fs'; const d = tempDir('helfer-'); writeFileSync(d + '/x', ''); console.log(d); setTimeout(() => { throw new Error('Absicht'); }, 50);");
  await once(child, 'exit');
  assert.equal(existsSync(line), false, 'auch nach einem Absturz');
  const own = tempDir('helfer-'); assert.deepEqual(readdirSync(own), []);
});

test('Fester Zufall: Jede Testdatei beginnt immer an derselben Stelle, TEST_SEED wählt andere Partien, unmögliche Grenzen fallen auf', (t) => {
  const dir = testDirectory(t, 'zufall-'), code = "import { randomInt } from 'node:crypto'; const limits = [[0], [5, 5], [1.5], [-1]].map((a) => { try { return randomInt(...a); } catch (e) { return e instanceof Error; } }); console.log(JSON.stringify([Array.from({ length: 200 }, () => randomInt(3, 9)), [0].map(Math.random)[0], limits]));";
  for (const name of ['eins', 'zwei']) writeFileSync(join(dir, `${name}.test.mjs`), code);
  const run = (name, seed) => { const { TEST_SEED, ...env } = process.env; return JSON.parse(spawnSync(process.execPath, ['--import', './test/helpers/fixed-random.js', join(dir, `${name}.test.mjs`)], { cwd: root, encoding: 'utf8', env: seed ? { ...env, TEST_SEED: seed } : env }).stdout); };
  const first = run('eins');
  assert.deepEqual(run('eins'), first); assert.notDeepEqual(run('zwei'), first); assert.notDeepEqual(run('eins', '2'), first); assert.deepEqual(run('eins', '2'), run('eins', '2'));
  assert.deepEqual([...new Set(first[0])].sort(), [3, 4, 5, 6, 7, 8]); assert.ok(first[1] >= 0 && first[1] < 1); assert.deepEqual(first[2], [true, true, true, true]);
});

test('seedAll: derselbe Startwert ergibt dieselbe Partie, ein anderer eine andere, danach geht es weiter wie davor', async (t) => {
  const play = (inner, id, seed) => {
    const rng = seedAll(inner, seed), { r } = setup(GAMES[id]), seat = (who) => r.order.indexOf(who), course = [];
    r.start(r.hostId);
    for (let step = 0; step < 40 && r.phase === 'playing' && r.currentId; step++) { const who = r.currentId; stepBot(r, who, { rng }); course.push([seat(who), r.view(who).moves?.at(-1)?.t, JSON.stringify(r.view(who).g?.hand ?? null)]); }
    return course;
  };
  const before = [Math.random, (await import('node:crypto')).randomInt];
  for (const id of ['maumau', 'farbenchaos', 'stapelrennen', 'schwimmen', 'kniffel', 'monopoly-deal'].filter((game) => BOTS[game])) {
    await t.test(id, (inner) => {
      const first = play(inner, id, 5);
      assert.ok(first.length > 3); assert.deepEqual(play(inner, id, 5), first); assert.notDeepEqual(play(inner, id, 6), first);
    });
  }
  assert.deepEqual([Math.random, (await import('node:crypto')).randomInt], before);
});

test('Uhr und Rechenzeit: Zeit vergeht nur auf Ansage, Fristen melden sich, Warten zählt nicht als Rechnen', async (t) => {
  await t.test('gestellte Uhr', async (inner) => {
    const advance = fakeClock(inner), start = Date.now(), fired = [];
    setTimeout(() => { fired.push('eins'); setTimeout(() => fired.push('zwei'), 30); }, 20);
    advance(40); assert.deepEqual(fired, ['eins']); advance(10); assert.deepEqual(fired, ['eins', 'zwei']);
    assert.equal(Date.now() - start, 50);
    let done = false; Promise.resolve().then(() => { done = true; }); await settle(); assert.equal(done, true);
  });
  assert.equal(await within(1000, Promise.resolve('da')), 'da');
  await assert.rejects(within(10, new Promise(() => {}), 'Antwort'), /Antwort nach 10 ms nicht da/);
  await assert.rejects(within(1000, Promise.reject(new Error('kaputt'))), /kaputt/);
  const waited = cpuTime(() => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 200));
  assert.ok(waited < 100, `200 ms warten kosten ${waited} ms Rechenzeit`);
  let sum = 0;
  assert.ok(cpuTime(() => { for (let i = 0; i < 2e7; i++) sum += Math.sqrt(i); }) > 1 && sum > 0);
});

test('Kontrast und Würfelfolge', () => {
  assert.equal(contrast('#ffffff', '#000000'), 21); assert.equal(contrast('rgb(0, 0, 0)', [255, 255, 255]), 21); assert.equal(contrast('#777777', '#777777'), 1);
  assert.ok(Math.abs(contrast('#767676', 'rgba(255, 255, 255, 1)') - 4.54) < 0.01); assert.ok(luminance('#00ff00') > luminance('#ff0000'));
  const roll = rolls(3, 1); assert.equal(roll(), 3); assert.equal(roll(), 1); assert.throws(roll, /unerwarteter weiterer Wurf/);
});

test('test:all: TEST_ALL_NODE_GLOB wählt die Dateien aus, ohne Treffer bricht der Lauf ab', async (t) => {
  const reports = testDirectory(t, 'test-all-'), { NODE_TEST_CONTEXT: _nested, ...env } = process.env; // sonst hielte sich der innere Testlauf für einen Teil dieses Tests
  const run = (glob) => spawnSync(process.execPath, ['scripts/test-all.mjs', '--only=node', '--no-coverage', `--reports=${reports}`], { cwd: root, encoding: 'utf8', env: { ...env, TEST_ALL_NODE_GLOB: glob } });
  const one = run('test/room-c*.test.js');
  assert.equal(one.status, 0, one.stdout + one.stderr);
  assert.match(one.stdout, /: 1 Dateien \(test\/room-c\*\.test\.js\)/);
  const none = run('test/gibt-es-nicht*.test.js');
  assert.notEqual(none.status, 0);
  assert.match(none.stderr, /Keine Testdatei passt/);
});
