import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { dirname, join, sep } from 'node:path';
import test from 'node:test';
import { assertNoPendingRestore, createDataBackup, recoverDataRestore, restoreDataBackup } from '../server/backup.js';
import { startServer } from './helpers/server.js';
import { testDirectory } from './helpers/temp-dir.js';

const workName = '.restore-operation';
const beforeData = {
  'accounts.json': '{"generation":"before","account":"synthetic"}',
  'rooms.json': '{"generation":"before","account":"synthetic"}',
  'stats/leaderboard.json': '{"generation":"before","account":"synthetic"}',
  'only-a.json': 'before-a',
  'only-b.json': 'before-b',
};
const targetData = {
  'accounts.json': '{"generation":"target","account":"synthetic"}',
  'rooms.json': '{"generation":"target","account":"synthetic"}',
  'stats/leaderboard.json': '{"generation":"target","account":"synthetic"}',
};
const digest = (content) => createHash('sha256').update(content).digest('hex');
const hashes = (data) => Object.fromEntries(Object.entries(data).map(([name, content]) => [name, digest(content)]));

function writeTree(root, entries) {
  fs.mkdirSync(root, { recursive: true });
  for (const [name, contents] of Object.entries(entries)) {
    const file = join(root, name);
    fs.mkdirSync(dirname(file), { recursive: true });
    fs.writeFileSync(file, contents, { mode: 0o600 });
  }
}

function fileHashes(root, ignore = []) {
  const result = {};
  for (const name of fs.readdirSync(root, { recursive: true })) {
    const [top] = name.split(sep);
    const file = join(root, name);
    if (!ignore.includes(top) && fs.lstatSync(file).isFile()) result[name.split(sep).join('/')] = digest(fs.readFileSync(file));
  }
  return result;
}

function fixture(t, { external = false, before = beforeData, target = targetData } = {}) {
  const sandbox = testDirectory(t, 'poker-restore-transaction-');
  const data = join(sandbox, 'active'), original = join(sandbox, 'target');
  const root = external ? join(sandbox, 'separate-backups') : join(data, 'backups');
  writeTree(data, before);
  writeTree(original, target);
  const source = createDataBackup(original, 'restore-fixture').path;
  return { data, source, root, work: join(data, workName), journal: join(data, workName, 'journal.json') };
}

function active(fixture) {
  return fileHashes(fixture.data, ['backups', workName]);
}

function previous(fixture) {
  const matches = fs.readdirSync(fixture.root).filter((entry) => entry.startsWith('vor-wiederherstellung-'));
  assert.equal(matches.length, 1, 'genau dieselbe Vorsicherung');
  return fileHashes(join(fixture.root, matches[0]), ['MANIFEST.json']);
}

function withFsFault(method, intercept, action) {
  const original = fs[method];
  fs[method] = (...args) => { intercept(...args); return original(...args); };
  syncBuiltinESMExports();
  try { return action(); }
  finally { fs[method] = original; syncBuiltinESMExports(); }
}

function failWith(code) { throw Object.assign(new Error('synthetic I/O failure: ' + code), { code }); }

const node = (args, env = process.env) => spawnSync(process.execPath, args, { env, encoding: 'utf8', timeout: 15_000 });

function cli(f, ...args) {
  return node(['scripts/restore-data-backup.mjs', f.data, ...args], { ...process.env, BACKUP_DIR: f.root });
}

async function startWhileBlocked(f) {
  const files = active(f);
  await assert.rejects(async () => {
    const server = await startServer({ dataDir: f.data });
    await server.stop();
  }, /Testserver beendet \(1\):[\s\S]*Wiederherstellung unvollständig/);
  assert.deepEqual(active(f), files, 'Serverstart hat keine Daten geschrieben');
}

// Hook only completed, synthetic filesystem operations in a separate process.
// Exit abruptly so Restore does not execute its failure handler or release the marker.
const interruptedWorker = [
  "import fs from 'node:fs';",
  "import { syncBuiltinESMExports } from 'node:module';",
  "import { dirname, join, relative, sep } from 'node:path';",
  "import { restoreDataBackup, recoverDataRestore } from './server/backup.js';",
  "const [data, source, root, mode, point] = process.argv.slice(1);",
  "const work = join(data, '.restore-operation');",
  "let completed = 0;",
  "const affected = (path) => { const rel = relative(data, Buffer.isBuffer(path) ? path.toString() : path); return rel && !rel.split(sep)[0].startsWith('.'); };",
  "const pause = () => { fs.writeSync(1, 'RESTORE_TEST_WAIT\\n'); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0); };",
  "const after = () => { if (++completed === Number(point)) pause(); };",
  "const rename = fs.renameSync, unlink = fs.unlinkSync;",
  "const copy = fs.copyFileSync, mkdir = fs.mkdirSync, rmdir = fs.rmdirSync;",
  "fs.copyFileSync = (from, to) => { if ((point === 'prepared' && to === join(work, 'publish-file')) || (point === 'target-stage' && to.startsWith(join(work, 'target') + sep)) || (point === 'rollback-stage' && to.startsWith(join(work, 'rollback') + sep))) pause(); copy(from, to); };",
  "fs.mkdirSync = (path, opts) => { const result = mkdir(path, opts); if ((point === 'marker' && path === work) || (point === 'dir-created' && path === join(data, 'c'))) pause(); return result; };",
  "fs.rmdirSync = (path) => { rmdir(path); if (point === 'dir-removed' && path === join(data, 'a')) pause(); };",
  "fs.renameSync = (from, to) => { rename(from, to); if (point === 'journal' && to === join(work, 'journal.json') && JSON.parse(fs.readFileSync(to, 'utf8')).phase !== 'prepare') pause(); else if (from === join(work, 'publish-file') && affected(to)) after(); };",
  "fs.unlinkSync = (path) => { unlink(path); if (affected(path)) after(); };",
  "syncBuiltinESMExports();",
  "if (mode === 'rollback') recoverDataRestore(data, { root, rollback: true }); else restoreDataBackup(data, source, { root });",
].join('\n');

async function interrupt(f, point, mode = 'apply', whileActive) {
  const args = ['--input-type=module', '-e', interruptedWorker, f.data, f.source, f.root, mode, String(point)];
  const child = spawn(process.execPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
  const result = await new Promise((resolve, reject) => {
    let output = '', errors = '', reached = false, callbackError;
    const timeout = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('Restore worker did not reach the checkpoint: ' + errors));
    }, 15_000);
    child.stderr.on('data', (data) => { errors += data; });
    child.stdout.on('data', (data) => {
      output += data;
      if (!reached && output.includes('RESTORE_TEST_WAIT\n')) {
        reached = true;
        try { whileActive?.(); } catch (error) { callbackError = error; }
        child.kill('SIGKILL');
      }
    });
    child.once('error', (error) => { clearTimeout(timeout); reject(error); });
    child.once('close', (code, signal) => { clearTimeout(timeout); resolve({ code, signal, reached, errors, callbackError }); });
  });
  assert.equal(result.reached, true, result.errors);
  assert.notEqual(result.code, 0, 'abrupt worker termination');
  assert.ifError(result.callbackError);
  assert.throws(() => assertNoPendingRestore(f.data), { status: 409 });
}

test('regular restore verifies the full target and preserves the original and selected backups', (t) => {
  const f = fixture(t, { external: true });
  const selected = fileHashes(f.source);
  const preview = cli(f, f.source);
  assert.equal(preview.status, 0, preview.stderr);
  assert.equal(fs.existsSync(f.work), false);
  assert.deepEqual(active(f), hashes(beforeData));
  const result = cli(f, f.source, '--ja');
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(active(f), hashes(targetData));
  assert.deepEqual(previous(f), hashes(beforeData));
  assert.deepEqual(fileHashes(f.source), selected);
  assert.doesNotThrow(() => assertNoPendingRestore(f.data));
  if (process.platform !== 'win32') assert.equal(fs.statSync(join(f.data, 'accounts.json')).mode & 0o777, 0o600);
});

test('restore applies regular file/directory changes in both directions', (t) => {
  const before = { 'a/b': 'old', 'c': 'before', 'shared': 'old' };
  const target = { 'a': 'after', 'c/d': 'new', 'shared': 'new' };
  const f = fixture(t, { before, target });
  restoreDataBackup(f.data, f.source);
  assert.deepEqual(active(f), hashes(target));
  assert.deepEqual(previous(f), hashes(before));
});

test('damaged or missing target data leaves the live data untouched', (t) => {
  for (const damage of ['overwrite', 'remove', 'invalid-manifest']) {
    const f = fixture(t);
    const file = join(f.source, damage === 'invalid-manifest' ? 'MANIFEST.json' : 'accounts.json');
    if (damage === 'remove') fs.unlinkSync(file);
    else fs.writeFileSync(file, 'damaged');
    assert.throws(() => restoreDataBackup(f.data, f.source), { status: damage === 'invalid-manifest' ? 400 : 409 });
    assert.deepEqual(active(f), hashes(beforeData));
    assert.doesNotThrow(() => assertNoPendingRestore(f.data));
  }
});

test('a change after source verification is caught while staging', (t) => {
  const f = fixture(t);
  withFsFault('copyFileSync', (source) => {
    if (source === join(f.source, 'rooms.json')) fs.writeFileSync(source, 'changed during copy');
  }, () => assert.throws(() => restoreDataBackup(f.data, f.source), { status: 409 }));
  assert.deepEqual(active(f), hashes(beforeData));
  assert.doesNotThrow(() => assertNoPendingRestore(f.data));
});

for (const stage of ['target', 'before']) {
  test('copy failure during preparation of ' + stage + ' keeps the data usable', (t) => {
    const f = fixture(t);
    for (const code of ['ENOSPC', 'EIO']) {
      const expected = stage === 'target' ? join(f.source, 'rooms.json') : join(f.data, 'rooms.json');
      withFsFault('copyFileSync', (source) => {
        if (source === expected) failWith(code);
      }, () => assert.throws(() => restoreDataBackup(f.data, f.source), new RegExp(code)));
      assert.deepEqual(active(f), hashes(beforeData));
      assert.doesNotThrow(() => assertNoPendingRestore(f.data));
    }
  });
}

for (const [method, code] of [['copyFileSync', 'EIO'], ['copyFileSync', 'ENOSPC'], ['renameSync', 'EACCES'], ['unlinkSync', 'EACCES']]) {
  test(method + ' ' + code + ' during publication can be recovered with the same backup', (t) => {
    const f = fixture(t);
    const failure = method === 'copyFileSync' ? join(f.work, 'target', 'rooms.json') :
      join(f.data, method === 'renameSync' ? 'rooms.json' : 'only-b.json');
    withFsFault(method, (from, to) => {
      if ((method === 'renameSync' ? to : from) === failure) failWith(code);
    }, () => assert.throws(() => restoreDataBackup(f.data, f.source), new RegExp(code)));
    assert.throws(() => assertNoPendingRestore(f.data), { status: 409 });
    assert.deepEqual(previous(f), hashes(beforeData));
    recoverDataRestore(f.data);
    assert.deepEqual(active(f), hashes(targetData));
    assert.deepEqual(previous(f), hashes(beforeData));
  });
}

test('stop the actual worker at every apply mutation and just before publication', async (t) => {
  for (const point of ['journal', 'prepared', 1, 2, 3, 4, 5]) {
    const f = fixture(t);
    await interrupt(f, point);
    if (point === 'journal' || point === 'prepared') assert.deepEqual(active(f), hashes(beforeData));
    if (point === 5) assert.deepEqual(active(f), hashes(targetData));
    if (point === 1) {
      await startWhileBlocked(f);
      assert.throws(() => restoreDataBackup(f.data, f.source), { status: 409 });
    }
    const resume = cli(f, '--resume');
    assert.equal(resume.status, 0, resume.stderr);
    assert.deepEqual(active(f), hashes(targetData));
    assert.deepEqual(previous(f), hashes(beforeData));
    assert.doesNotThrow(() => assertNoPendingRestore(f.data));
  }
});

test('rollback can be interrupted twice; resume always uses the persisted rollback direction', async (t) => {
  const f = fixture(t, { external: true });
  await interrupt(f, 2);
  await interrupt(f, 1, 'rollback');
  assert.equal(JSON.parse(fs.readFileSync(f.journal, 'utf8')).phase, 'rollback');
  await interrupt(f, 1, 'rollback');
  const resume = cli(f, '--resume');
  assert.equal(resume.status, 0, resume.stderr);
  assert.deepEqual(active(f), hashes(beforeData));
  assert.deepEqual(previous(f), hashes(beforeData));
  assert.doesNotThrow(() => assertNoPendingRestore(f.data));
});

test('corrupt or absent journals and altered staging fail closed', async (t) => {
  for (const mode of ['corrupt', 'missing', 'stage']) {
    const f = fixture(t);
    await interrupt(f, 1);
    if (mode === 'missing') fs.unlinkSync(f.journal);
    else fs.writeFileSync(mode === 'stage' ? join(f.work, 'target', 'rooms.json') : f.journal, 'damaged');
    const interrupted = active(f);
    assert.throws(() => recoverDataRestore(f.data), { status: 409 });
    assert.deepEqual(active(f), interrupted);
    assert.deepEqual(previous(f), hashes(beforeData));
    assert.throws(() => assertNoPendingRestore(f.data), { status: 409 });
    if (mode === 'stage') {
      recoverDataRestore(f.data, { rollback: true });
      assert.deepEqual(active(f), hashes(beforeData));
    }
  }
});

test('reject an extra non-file entry and a backup path inside active data', (t) => {
  const f = fixture(t);
  const sourceChild = join(f.source, 'stats'), linked = join(f.source, 'alias');
  fs.symlinkSync(sourceChild, linked, process.platform === 'win32' ? 'junction' : 'dir');
  assert.throws(() => restoreDataBackup(f.data, f.source), { status: 409 });
  assert.deepEqual(active(f), hashes(beforeData));
  const internal = createDataBackup(f.data, 'internal', { root: join(f.data, 'already-saved') }).path;
  assert.throws(() => restoreDataBackup(f.data, internal), { status: 400 });
  assert.equal(fs.existsSync(join(internal, 'MANIFEST.json')), true);
  assert.doesNotThrow(() => assertNoPendingRestore(f.data));
});

test('a resumed restore uses the copied target even if the original source changes', async (t) => {
  const f = fixture(t);
  await interrupt(f, 1);
  fs.writeFileSync(join(f.source, 'rooms.json'), 'different source after publication');
  const resume = cli(f, '--resume');
  assert.equal(resume.status, 0, resume.stderr);
  assert.deepEqual(active(f), hashes(targetData));
  assert.deepEqual(previous(f), hashes(beforeData));
});

test('damage to the original safety backup leaves the restore guard in place', async (t) => {
  const f = fixture(t, { external: true });
  await interrupt(f, 1);
  const marker = JSON.parse(fs.readFileSync(f.journal, 'utf8'));
  fs.writeFileSync(join(f.root, marker.previous, 'rooms.json'), 'damaged backup');
  const interrupted = active(f);
  assert.throws(() => recoverDataRestore(f.data, { root: f.root }), { status: 409 });
  assert.throws(() => recoverDataRestore(f.data, { root: f.root, rollback: true }), { status: 409 });
  assert.deepEqual(active(f), interrupted);
  assert.throws(() => assertNoPendingRestore(f.data), { status: 409 });
});

test('the configured backup subtree cannot be replaced by a restore file', (t) => {
  const f = fixture(t, { target: { 'history': 'ordinary file' } });
  const root = join(f.data, 'history', 'backups');
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(join(root, 'keep'), 'previous operator copy');
  assert.throws(() => restoreDataBackup(f.data, f.source, { root }), { status: 400 });
  assert.equal(fs.readFileSync(join(root, 'keep'), 'utf8'), 'previous operator copy');
  assert.doesNotThrow(() => assertNoPendingRestore(f.data));
});

test('a live restore worker excludes a competing resume', async (t) => {
  const f = fixture(t);
  await interrupt(f, 'journal', 'apply', () => {
    const competing = cli(f, '--resume');
    assert.equal(competing.status, 1, competing.stderr);
    assert.match(competing.stderr, /Eine Restore-Ausführung verwendet den Datenordner/);
    assert.deepEqual(active(f), hashes(beforeData));
  });
  assert.equal(cli(f, '--resume').status, 0);
  assert.deepEqual(active(f), hashes(targetData));
});

test('restore preserves the staged file mode when file bytes are already equal', { skip: process.platform === 'win32' }, (t) => {
  const f = fixture(t, { before: targetData });
  const account = join(f.data, 'accounts.json');
  fs.chmodSync(account, 0o644);
  restoreDataBackup(f.data, f.source);
  assert.equal(fs.statSync(account).mode & 0o777, 0o600);
});

test('separate Linux backup filesystem still publishes into the data filesystem', { skip: process.platform !== 'linux' }, (t) => {
  const f = fixture(t);
  if (!fs.existsSync('/dev/shm') || fs.statSync('/dev/shm').dev === fs.statSync(f.data).dev) {
    t.skip('Kein getrenntes /dev/shm im Testsystem');
    return;
  }
  const mount = fs.realpathSync('/dev/shm');
  const root = fs.mkdtempSync(join(mount, 'poker-restore-'));
  assert.equal(dirname(root), mount);
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  const outcome = restoreDataBackup(f.data, f.source, { root });
  assert.equal(dirname(outcome.previous), root);
  assert.deepEqual(active(f), hashes(targetData));
  assert.deepEqual(fileHashes(outcome.previous, ['MANIFEST.json']), hashes(beforeData));
});

test('legacy external backups verify embedded history and preserve local backup history', (t) => {
  const f = fixture(t, { external: true });
  const archived = { ...targetData, 'backups/pre-v2-01/rooms.json': 'legacy history' };
  const manifest = JSON.stringify({ version: 1, files: hashes(archived) });
  writeTree(f.source, { ...archived, 'MANIFEST.json': manifest });
  writeTree(f.data, { 'backups/local/rooms.json': 'local history' });
  assert.equal(restoreDataBackup(f.data, f.source, { root: f.root }).restored, 3);
  assert.deepEqual(active(f), hashes(targetData));
  assert.equal(fs.readFileSync(join(f.source, 'MANIFEST.json'), 'utf8'), manifest);
  assert.deepEqual(fileHashes(join(f.data, 'backups')), hashes({ 'local/rooms.json': 'local history' }));
});

test('a change of restore execution environment requires explicit offline confirmation', async (t) => {
  const f = fixture(t);
  await interrupt(f, 'journal');
  const ownerFile = join(f.work, 'worker-1', 'owner.json');
  const owner = JSON.parse(fs.readFileSync(ownerFile, 'utf8'));
  fs.writeFileSync(ownerFile, JSON.stringify({ ...owner, scope: 'different-test-namespace' }));
  assert.throws(() => recoverDataRestore(f.data), { status: 409 });
  assert.deepEqual(active(f), hashes(beforeData));
  const resumed = cli(f, '--resume', '--worker-stopped');
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.deepEqual(active(f), hashes(targetData));
  assert.deepEqual(previous(f), hashes(beforeData));
});

test('an interrupted marker creation before staging blocks startup and preserves active files', async (t) => {
  const f = fixture(t);
  await interrupt(f, 'marker');
  assert.equal(fs.existsSync(f.journal), false);
  assert.deepEqual(active(f), hashes(beforeData));
  assert.throws(() => recoverDataRestore(f.data), { status: 409 });
  await startWhileBlocked(f);
});

test('both directory shape changes can be interrupted and resumed', async (t) => {
  const before = { 'a/b': 'old', 'c': 'before', 'shared': 'old' };
  const target = { 'a': 'after', 'c/d': 'new', 'shared': 'new' };
  for (const point of ['dir-removed', 'dir-created']) {
    const f = fixture(t, { before, target });
    await interrupt(f, point);
    assert.deepEqual(previous(f), hashes(before));
    const resumed = cli(f, '--resume');
    assert.equal(resumed.status, 0, resumed.stderr);
    assert.deepEqual(active(f), hashes(target));
    assert.deepEqual(previous(f), hashes(before));
  }
});

test('a rollback resumes after the direction change and after each of its five publications', async (t) => {
  for (const point of ['journal', 1, 2, 3, 4, 5]) {
    const f = fixture(t, { external: true });
    await interrupt(f, 5);
    await interrupt(f, point, 'rollback');
    assert.equal(JSON.parse(fs.readFileSync(f.journal, 'utf8')).phase, 'rollback');
    assert.deepEqual(previous(f), hashes(beforeData));
    const resumed = cli(f, '--resume');
    assert.equal(resumed.status, 0, resumed.stderr);
    assert.deepEqual(active(f), hashes(beforeData));
    assert.deepEqual(previous(f), hashes(beforeData));
  }
});

test('noncanonical manifest paths and unlisted regular files are rejected before restore', (t) => {
  for (const problem of ['noncanonical', 'unlisted']) {
    const f = fixture(t);
    if (problem === 'unlisted') fs.writeFileSync(join(f.source, 'not-listed.json'), 'synthetic');
    else {
      const file = join(f.source, 'MANIFEST.json');
      const manifest = JSON.parse(fs.readFileSync(file, 'utf8'));
      manifest.files['stats//extra.json'] = digest('synthetic');
      fs.writeFileSync(file, JSON.stringify(manifest));
    }
    assert.throws(() => restoreDataBackup(f.data, f.source), { status: problem === 'noncanonical' ? 400 : 409 });
    assert.deepEqual(active(f), hashes(beforeData));
    assert.doesNotThrow(() => assertNoPendingRestore(f.data));
  }
});

test('a stopped worker during verified preparation can be cleared without changing active files', async (t) => {
  const f = fixture(t);
  await interrupt(f, 'target-stage');
  assert.equal(JSON.parse(fs.readFileSync(f.journal, 'utf8')).phase, 'prepare');
  assert.deepEqual(active(f), hashes(beforeData));
  const resumed = cli(f, '--resume');
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.match(resumed.stdout, /Unterbrochene Vorbereitung beendet/);
  assert.deepEqual(active(f), hashes(beforeData));
  assert.doesNotThrow(() => assertNoPendingRestore(f.data));
  const retried = cli(f, f.source, '--ja');
  assert.equal(retried.status, 0, retried.stderr);
  assert.deepEqual(active(f), hashes(targetData));
  assert.deepEqual(previous(f), hashes(beforeData));
});

test('a stop during rollback staging keeps the accepted rollback direction', async (t) => {
  const f = fixture(t, { external: true });
  await interrupt(f, 5);
  await interrupt(f, 'rollback-stage', 'rollback');
  assert.equal(JSON.parse(fs.readFileSync(f.journal, 'utf8')).phase, 'rollback');
  assert.deepEqual(active(f), hashes(targetData));
  const resumed = cli(f, '--resume');
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.deepEqual(active(f), hashes(beforeData));
  assert.deepEqual(previous(f), hashes(beforeData));
});
