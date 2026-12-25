// Geprüfte Sicherungen für Admin-Aktionen und Wiederherstellungen im Offline-Betrieb.
import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync, copyFileSync, fsyncSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync,
  readdirSync, readlinkSync, realpathSync, rmdirSync, rmSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { hostname } from 'node:os';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { renameWithRetry, writeFileAtomic } from './atomic-file.js';
import { refused } from './refused.js';
import { msg } from '../public/message.js';

const MANIFEST = 'MANIFEST.json';
const WORK = '.restore-operation';
const JOURNAL = 'journal.json';
const SHA256 = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const retired = /^\.restore-finished-[a-f0-9-]{36}$/i;
const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
const hashOf = (file) => digest(readFileSync(file));
const slash = (path) => path.split(sep).join('/');
const within = (parent, path) => {
  const rel = relative(parent, path);
  return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep));
};

function stat(path) {
  try { return lstatSync(path); }
  catch (error) { if (error.code !== 'ENOENT') throw error; return null; }
}

function directory(path) {
  if (!stat(path)?.isDirectory()) throw refused(409, msg`Erwartetes Verzeichnis fehlt oder ist kein reguläres Verzeichnis: ${basename(path)}`);
  return realpathSync(path);
}

function safeName(name) {
  return typeof name === 'string' && name.normalize('NFC') === name &&
    name.split('/').every((part) => part && !/[\\:<>|"*?\x00-\x1f\x7f]/u.test(part) &&
      !/[ .]$/.test(part) && !/^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(part));
}

function mountedBelow(root) {
  if (process.platform !== 'linux') return new Set();
  return new Set(readFileSync('/proc/self/mountinfo', 'utf8').trimEnd().split('\n')
    .map((line) => line.split(' ')[4].replace(/\\([0-7]{3})/g, (_, octal) => String.fromCharCode(parseInt(octal, 8))))
    .filter((mount) => mount !== root && within(root, mount)));
}

function scan(root, excluded = () => false, sameDevice = false) {
  const files = new Map(), dirs = [];
  const device = lstatSync(root).dev;
  const mounts = sameDevice ? mountedBelow(root) : new Set();
  function collect(dir, prefix) {
    const seen = new Set();
    for (const entry of readdirSync(dir).sort()) {
      const path = prefix + entry;
      if (excluded(path)) continue;
      const key = entry.toLowerCase();
      if (!safeName(path) || seen.has(key)) throw refused(400, 'Uneindeutiger oder ungültiger Dateiname im Datenbestand');
      seen.add(key);
      const full = join(dir, entry), info = lstatSync(full);
      if (sameDevice && (info.dev !== device || mounts.has(full))) throw refused(409, 'Unerwartete Dateisystemgrenze im Datenbestand');
      if (info.isFile()) files.set(path, full);
      else if (info.isDirectory()) { collect(full, path + '/'); dirs.push(path); }
      else throw refused(409, msg`Nur reguläre Dateien und Verzeichnisse sind zulässig: ${path}`);
    }
  }
  collect(root, '');
  return { files, dirs };
}

export function backupRoot(dataDir, root = process.env.BACKUP_DIR) {
  if (!root) return join(dataDir, 'backups');
  if (!isAbsolute(root)) throw refused(500, 'BACKUP_DIR muss ein absoluter Pfad sein');
  return resolve(root);
}

function dataExclusions(data, base) {
  const configured = within(data, base) ? slash(relative(data, base)).toLowerCase() : null;
  if (within(base, data)) throw refused(400, 'Das Sicherungsverzeichnis darf den Datenordner nicht enthalten');
  const first = configured?.split('/')[0];
  if (first === WORK || retired.test(first ?? '')) throw refused(400, 'Sicherung und Wiederherstellungsverzeichnis überschneiden sich');
  return (path) => {
    const lower = path.toLowerCase(), top = lower.split('/')[0];
    return top === 'backups' || top === WORK || retired.test(top) ||
      (configured !== null && (lower === configured || lower.startsWith(configured + '/')));
  };
}

function sync(path, dir = false) {
  // Node does not expose a directory flush on Windows. The file contents are still flushed.
  if (dir && process.platform === 'win32') return;
  const fd = openSync(path, process.platform === 'win32' ? 'r+' : 'r');
  try { fsyncSync(fd); } finally { closeSync(fd); }
}

function syncParents(path, root) {
  if (process.platform === 'win32') return;
  if (!within(root, path)) throw refused(409, 'Restore directory is outside its expected root');
  for (let dir = dirname(path); ; dir = dirname(dir)) {
    sync(dir, true);
    if (dir === root) return;
  }
}

function readPlan(dir) {
  const base = directory(dir);
  const manifest = join(base, MANIFEST);
  if (!stat(manifest)?.isFile()) throw refused(400, 'Kein reguläres Manifest – das ist keine geprüfte Sicherung');
  const bytes = readFileSync(manifest);
  let entries;
  try {
    const value = JSON.parse(bytes.toString('utf8'));
    if (value?.version !== 1 || !value.files || Array.isArray(value.files) || typeof value.files !== 'object') throw new Error();
    entries = Object.entries(value.files);
  } catch { throw refused(400, 'Ungültiges Sicherungsmanifest'); }
  const normalized = new Set();
  for (const [name, hash] of entries) {
    const key = name.toLowerCase();
    if (!safeName(name) || key === MANIFEST.toLowerCase() || normalized.has(key) || typeof hash !== 'string' || !SHA256.test(hash)) {
      throw refused(400, 'Ungültiger Dateiname oder SHA-256-Wert im Manifest');
    }
    normalized.add(key);
  }
  const files = new Map(entries);
  verifyFiles(scan(base, (name) => name === MANIFEST).files, files);
  return { base, bytes, sha: digest(bytes), files };
}

function activePlan(verified) {
  // Older external backups could include the in-volume backup history. It is
  // verified above, but belongs to the operator's archives, outside active data.
  const files = new Map([...verified.files].filter(([name]) => !name.toLowerCase().startsWith('backups/')));
  if (files.size === verified.files.size) return verified;
  const bytes = Buffer.from(JSON.stringify({ version: 1, files: Object.fromEntries(files) }));
  return { ...verified, bytes, files, sha: digest(bytes) };
}

function verifyFiles(actual, expected) {
  for (const [name, hash] of expected) {
    if (!actual.has(name) || hashOf(actual.get(name)) !== hash) throw refused(409, msg`Die Sicherung ist beschädigt: ${name}`);
  }
  for (const name of actual.keys()) {
    if (!expected.has(name)) throw refused(409, msg`Die Sicherung enthält unerwartete Dateien: ${name}`);
  }
}

export function verifyBackup(dir) {
  return [...readPlan(dir).files.keys()];
}

function copyChecked(source, target, hash, durable) {
  if (!stat(source)?.isFile()) throw refused(409, 'Erwartete Sicherungsdatei fehlt oder wurde ersetzt');
  const canonical = realpathSync(source);
  if (relative(resolve(source), canonical) !== '') throw refused(409, 'Sicherungspfad wurde umgeleitet');
  copyFileSync(source, target);
  const copied = hashOf(target);
  if (copied !== (hash ?? hashOf(source))) throw refused(409, msg`Datei hat sich während der Sicherung geändert: ${basename(source)}`);
  if (durable) sync(target);
  return copied;
}

function copyPlan(plan, target) {
  mkdirSync(target, { mode: 0o700 });
  for (const [name, hash] of plan.files) {
    const dest = join(target, name);
    mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
    copyChecked(join(plan.base, name), dest, hash, true);
  }
  writeFileSync(join(target, MANIFEST), plan.bytes, { mode: 0o600, flush: true });
  for (const dir of scan(target).dirs) sync(join(target, dir), true);
  sync(target, true);
  return readPlan(target);
}

function ensureBackupRoot(data, root, durable = false) {
  const base = resolve(backupRoot(data, root));
  dataExclusions(data, base);
  // An existing mount is supported. A link or junction in the configured backup path is not.
  for (let candidate = base; ; candidate = dirname(candidate)) {
    if (!stat(candidate)) continue;
    if (relative(directory(candidate), candidate) !== '') throw refused(409, 'Der Sicherungspfad wurde umgeleitet');
    break;
  }
  const created = mkdirSync(base, { recursive: true, mode: 0o700 });
  if (durable && created) syncParents(join(base, '.restore-root'), dirname(created));
  return directory(base);
}

function createBackup(data, label, now, base, durable = false) {
  const excluded = dataExclusions(data, base);
  const { files, dirs } = scan(data, excluded, true);
  if ([...files.keys(), ...dirs].some((name) => name.toLowerCase() === MANIFEST.toLowerCase())) {
    throw refused(400, 'Der Datenordner enthält einen reservierten Manifestnamen');
  }
  const created = now().toISOString();
  const stamp = created.replace(/[:.]/g, '-');
  let target = join(base, label + '-' + stamp);
  for (let n = 2; stat(target); n++) target = join(base, label + '-' + stamp + '-' + n);
  const temp = mkdtempSync(join(base, '.backup-'));
  const manifest = { version: 1, label, created, files: Object.create(null) };
  try {
    for (const [name, source] of files) {
      const dest = join(temp, name);
      mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
      manifest.files[name] = copyChecked(source, dest, null, durable);
    }
    writeFileSync(join(temp, MANIFEST), JSON.stringify(manifest, null, 2), { mode: 0o600, flush: durable });
    if (durable) {
      for (const dir of scan(temp).dirs) sync(join(temp, dir), true);
      sync(temp, true);
    }
    renameWithRetry(temp, target);
    if (durable) sync(base, true);
  } catch (error) {
    rmSync(temp, { recursive: true, force: true });
    throw error.status ? error : refused(503, msg`Die vorherige Sicherung konnte nicht angelegt werden: ${String(error.code ?? 'EIO')}`);
  }
  return { path: target, count: files.size };
}

export function assertNoPendingRestore(dataDir) {
  if (stat(join(dataDir, WORK))) {
    throw refused(409, 'Wiederherstellung unvollständig. Server offline lassen und restore-data-backup.mjs mit --resume oder --rollback ausführen.');
  }
}

export function createDataBackup(dataDir, label = 'admin', { now = () => new Date(), root = process.env.BACKUP_DIR } = {}) {
  if (!/^[a-z0-9-]{1,40}$/.test(label)) throw refused(400, 'Ungültiger Sicherungsname');
  if (!stat(dataDir)) return { ok: true, files: 0, dir: null, empty: true };
  const data = directory(dataDir);
  assertNoPendingRestore(data);
  const base = ensureBackupRoot(data, root);
  const { path, count } = createBackup(data, label, now, base);
  return { ok: true, files: count, dir: slash(relative(root ? base : data, path)), path, verified: true };
}

function readJournal(work) {
  const path = join(work, JOURNAL);
  try {
    if (!stat(path)?.isFile()) throw new Error();
    const j = JSON.parse(readFileSync(path, 'utf8'));
    if (j?.version !== 1 || typeof j.id !== 'string' || !uuid.test(j.id) ||
        typeof j.sourceSha !== 'string' || !SHA256.test(j.sourceSha)) throw new Error();
    if (j.phase === 'prepare' && Object.keys(j).length === 4) return j;
    if (!['apply', 'rollback'].includes(j.phase) ||
        typeof j.targetSha !== 'string' || !SHA256.test(j.targetSha) ||
        typeof j.previousSha !== 'string' || !SHA256.test(j.previousSha) ||
        !safeName(j.previous) || !j.previous.startsWith('vor-wiederherstellung-') || j.previous.includes('/')) throw new Error();
    return j;
  } catch { throw refused(409, 'Journal fehlt oder ist beschädigt. Daten und Arbeitsverzeichnis erhalten und den Ausgangsstand manuell prüfen.'); }
}

function writeJournal(work, journal) {
  const temp = join(work, 'journal-' + randomUUID() + '.tmp');
  writeFileSync(temp, JSON.stringify(journal), { flag: 'wx', mode: 0o600, flush: true });
  renameWithRetry(temp, join(work, JOURNAL));
  sync(work, true);
}

function retire(data, work, id) {
  const completed = join(data, '.restore-finished-' + id);
  scan(work, undefined, true);
  renameWithRetry(work, completed);
  sync(data, true);
  // The retired directory belongs to this operation and is outside the active file set.
  try { rmSync(completed, { recursive: true, force: true }); sync(data, true); } catch { /* a retired copy can be cleaned offline */ }
}

function lockWorker(work, workerStopped) {
  const scope = process.platform === 'linux' ? hostname() + '/' + readlinkSync('/proc/self/ns/pid') : hostname();
  const names = readdirSync(work).filter((name) => /^worker-[1-9]\d*$/.test(name));
  const last = Math.max(0, ...names.map((name) => Number(name.slice(7))));
  if (last) {
    const previousPath = join(directory(join(work, 'worker-' + last)), 'owner.json');
    let owner;
    try {
      if (!stat(previousPath)?.isFile()) throw new Error();
      owner = JSON.parse(readFileSync(previousPath, 'utf8'));
    } catch { throw refused(409, 'Status der letzten Restore-Ausführung ist unklar'); }
    if (owner?.released !== true) {
      if (!Number.isSafeInteger(owner?.pid) || owner.pid < 1 || typeof owner.scope !== 'string') throw refused(409, 'Ungültiger Restore-Prozessnachweis');
      if (owner.scope === scope) {
        let alive = true;
        try { process.kill(owner.pid, 0); }
        catch (error) { if (error.code === 'ESRCH') alive = false; else if (error.code !== 'EPERM') throw error; }
        if (alive) throw refused(409, 'Eine Restore-Ausführung verwendet den Datenordner');
      } else if (!workerStopped) {
        throw refused(409, 'Restore-Prozess in anderer Umgebung. Stillstand prüfen, dann --worker-stopped angeben.');
      }
    }
  }
  // An attempt has an immutable generation. Concurrent retries cannot both acquire it.
  const worker = join(work, 'worker-' + (last + 1));
  mkdirSync(worker, { mode: 0o700 });
  const ownerFile = join(worker, 'owner.json');
  writeFileAtomic(ownerFile, JSON.stringify({ scope, pid: process.pid }), { mode: 0o600, flush: true });
  sync(worker, true);
  sync(work, true);
  return () => {
    writeFileAtomic(ownerFile, '{"released":true}', { mode: 0o600, flush: true });
    sync(worker, true);
  };
}

function parents(name) {
  const parts = name.split('/');
  return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('/'));
}

function validatePlacement(data, base, plan) {
  const excluded = dataExclusions(data, base);
  const configured = within(data, base) ? slash(relative(data, base)).toLowerCase() : '';
  const current = scan(data, excluded, true);
  const existing = new Map([...current.files.keys(), ...current.dirs].map((name) => [name.toLowerCase(), name]));
  const parentsOfTarget = new Set();
  for (const name of plan.files.keys()) {
    if (excluded(name) || configured.startsWith(name.toLowerCase() + '/')) {
      throw refused(400, 'Das Manifest schneidet einen reservierten Sicherungs- oder Restore-Pfad');
    }
    const ancestors = parents(name);
    for (const path of [name, ...ancestors]) {
      const match = existing.get(path.toLowerCase());
      if (match && match !== path) throw refused(409, msg`Dateinamen unterscheiden sich nur in der Großschreibung: ${path}`);
    }
    for (const path of ancestors) parentsOfTarget.add(path);
  }
  return { excluded, current, parentsOfTarget };
}

function applyPlan(data, work, plan, base) {
  const { excluded, current, parentsOfTarget } = validatePlacement(data, base, plan);
  const remove = (name) => { const path = join(data, name); unlinkSync(path); sync(dirname(path), true); };
  const unused = [...current.files.keys()].filter((name) => !plan.files.has(name));
  const belowTargetFile = (name) => parents(name).some((path) => plan.files.has(path));
  const blocks = (name) => parentsOfTarget.has(name) || belowTargetFile(name);
  for (const name of unused.filter(blocks)) remove(name);
  for (const name of current.dirs) {
    if (plan.files.has(name) || belowTargetFile(name)) {
      rmdirSync(join(data, name));
      sync(dirname(join(data, name)), true);
    }
  }
  const temporary = join(work, 'publish-file');
  if (stat(temporary)) {
    if (!stat(temporary).isFile()) throw refused(409, 'Unerwartete temporäre Restore-Datei');
    unlinkSync(temporary);
  }
  for (const [name, hash] of plan.files) {
    const dest = join(data, name);
    const staged = join(plan.base, name);
    if (current.files.has(name) && hashOf(dest) === hash &&
        (process.platform === 'win32' || (lstatSync(dest).mode & 0o777) === (lstatSync(staged).mode & 0o777))) continue;
    copyChecked(staged, temporary, hash, true);
    mkdirSync(dirname(dest), { recursive: true, mode: 0o700 });
    renameWithRetry(temporary, dest);
    syncParents(dest, data);
    sync(work, true);
  }
  for (const name of unused.filter((name) => !blocks(name))) remove(name);
  const verified = scan(data, excluded, true);
  verifyFiles(verified.files, plan.files);
  // Re-flush directory entries even for files verified after resuming an interrupted publish.
  for (const dir of verified.dirs) sync(join(data, dir), true);
  sync(data, true);
}

function executeRestore(data, work, base, journal, rollback) {
  const previous = readPlan(join(base, journal.previous));
  if (previous.sha !== journal.previousSha) throw refused(409, 'Manifest der Vorsicherung stimmt nicht mehr');
  let plan;
  if (rollback || journal.phase === 'rollback') {
    validatePlacement(data, base, previous);
    if (journal.phase !== 'rollback') writeJournal(work, { ...journal, phase: 'rollback' });
    const staged = join(work, 'rollback');
    if (stat(staged)) {
      directory(staged);
      rmSync(staged, { recursive: true });
    }
    plan = copyPlan(previous, staged);
  } else {
    plan = readPlan(join(work, 'target'));
    if (plan.sha !== journal.targetSha) throw refused(409, 'Manifest des Staging-Bestands stimmt nicht mehr');
  }
  applyPlan(data, work, plan, base);
  retire(data, work, journal.id);
  return { restored: plan.files.size, previous: previous.base };
}

/** The operator must stop every application instance using this data directory first. */
export function restoreDataBackup(dataDir, backupDir, { now = () => new Date(), root = process.env.BACKUP_DIR } = {}) {
  const data = directory(dataDir);
  assertNoPendingRestore(data);
  const original = readPlan(backupDir);
  const target = activePlan(original);
  const configured = resolve(backupRoot(data, root));
  if (within(target.base, data) || within(target.base, configured) || (within(data, target.base) &&
      (!within(join(data, 'backups'), target.base) && !within(configured, target.base)))) {
    throw refused(400, 'Sicherung und aktiver Datenbestand dürfen sich nicht überschneiden');
  }
  // Validate both trees before acquiring the guard and writing any staged bytes.
  validatePlacement(data, configured, target);
  const base = ensureBackupRoot(data, root, true);
  const excluded = dataExclusions(data, base);
  const work = join(data, WORK), id = randomUUID();
  mkdirSync(work, { mode: 0o700 });
  let release, published = false;
  try {
    sync(data, true);
    release = lockWorker(work, false);
    const prepare = { version: 1, id, phase: 'prepare', sourceSha: original.sha };
    writeJournal(work, prepare);
    const staged = copyPlan(target, join(work, 'target'));
    const previous = readPlan(createBackup(data, 'vor-wiederherstellung', now, base, true).path);
    verifyFiles(scan(data, excluded, true).files, previous.files);
    const journal = { ...prepare, phase: 'apply', targetSha: staged.sha, previous: basename(previous.base), previousSha: previous.sha };
    writeJournal(work, journal);
    published = true;
    return executeRestore(data, work, base, journal, false);
  } catch (error) {
    if (!published) retire(data, work, id);
    else if (stat(work)) release?.();
    throw error;
  }
}

export function recoverDataRestore(dataDir, { rollback = false, workerStopped = false, root = process.env.BACKUP_DIR } = {}) {
  const data = directory(dataDir), work = join(data, WORK);
  directory(work);
  if (lstatSync(work).dev !== lstatSync(data).dev || mountedBelow(data).has(work)) {
    throw refused(409, 'Restore-Arbeitsverzeichnis liegt auf einem anderen Mount');
  }
  scan(work, undefined, true);
  readJournal(work);
  const release = lockWorker(work, workerStopped);
  try {
    const journal = readJournal(work);
    if (journal.phase === 'prepare') {
      retire(data, work, journal.id);
      return { cancelledPreparation: true };
    }
    const base = directory(backupRoot(data, root));
    dataExclusions(data, base);
    return executeRestore(data, work, base, journal, rollback);
  } catch (error) { if (stat(work)) release(); throw error; }
}
