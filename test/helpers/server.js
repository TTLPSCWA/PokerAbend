// T-01: gemeinsamer Testserver für Node- und Browser-Tests. Ersetzt die in vielen Testdateien kopierte Start-Logik.
// Der Server startet auf einem vom System vergebenen Port (PORT=0, keine Port-Kollisionen), meldet seine Bereitschaft über
// eine Marke auf stdout, bricht bei Absturz oder Zeitüberschreitung mit der Serverausgabe ab, räumt beim Stoppen auf und
// endet mit dem Testprozess.
import { spawn } from 'node:child_process';
import { rmSync, readFileSync, watch } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tempDir } from './temp-dir.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const BOOT = `
  (await import('./test/helpers/replace-export.mjs')).shortenBotDelay();
  const { http } = await import('./server/index.js');
  const ready = () => console.log('TEST_SERVER_READY:' + http.address().port);
  if (http.listening) ready(); else http.once('listening', ready);
`;

const readRooms = (dir) => { try { return JSON.parse(readFileSync(join(dir, 'rooms.json'), 'utf8')); } catch { return null; } };
// Wartet, bis der Server einen Stand in rooms.json geschrieben hat, der check(rooms) erfüllt, und gibt die Liste zurück.
// Nicht im Takt lesen: Unter Windows scheitert sonst das atomare Umbenennen von rooms.json.tmp (EPERM) und der Server verwirft
// die Speicherung. Gelesen wird nach einem Änderungsereignis von rooms.json selbst und im 1-s-Notfalltakt.
export async function savedRooms(dir, check, { timeout = 8000, message = 'Stand wird nicht gespeichert' } = {}) {
  let dirty = true, wake = null;
  const watcher = watch(dir, (_event, name) => { if (name === 'rooms.json') { dirty = true; wake?.(); } });
  try {
    const end = Date.now() + timeout;
    for (;;) {
      dirty = false;
      const rooms = readRooms(dir);
      if (rooms && check(rooms)) return rooms;
      const left = end - Date.now();
      if (left <= 0) throw new Error(`${message} (nach ${timeout} ms)`);
      if (!dirty) await new Promise((resolve) => { wake = resolve; setTimeout(resolve, Math.min(left, 1000)); });
      wake = null;
    }
  } finally { watcher.close(); }
}

// env: zusätzliche Umgebung (überschreibt die sicheren Vorgaben); dataDir: vorhandenes Datenverzeichnis (z. B. für Neustarts)
// entry: eigener Start als Argumente für node – eine Datei oder Startcode, der sich ebenfalls mit TEST_SERVER_READY:<Port> meldet
// ipc: Nachrichtenkanal für server.ask(): schickt { request, … } und wartet auf die Antwort mit derselben Nummer
// botDelay: Denkpause der Bots in ms (0: wie im Betrieb, 800 ms), für Tests, die auf den Verlauf einer Partie warten, nicht auf das Tempo
export async function startServer({ env = {}, dataDir, prefix = 'poker-test-', timeoutMs = 30000, entry = ['--input-type=module', '-e', BOOT], ipc = false, botDelay = 0 } = {}) {
  const ownDir = !dataDir;
  const dir = dataDir || tempDir(prefix);
  const child = spawn(process.execPath, ['--import', './test/helpers/end-with-parent.mjs', ...entry], {
    cwd: root, stdio: ipc ? ['pipe', 'pipe', 'pipe', 'ipc'] : 'pipe',
    env: { ...process.env, PORT: '0', DATA_DIR: dir, POKER_NO_DOTENV: '1', SITE_PASSWORD: '', CREATE_LIMIT: '500', TEST_BOT_DELAY: String(botDelay), ...env },
  });
  let output = '';
  child.stdout.on('data', (d) => { output += d; });
  child.stderr.on('data', (d) => { output += d; });
  const exited = new Promise((resolve) => child.once('exit', (code, signal) => resolve({ code, signal })));
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { child.kill(); reject(new Error(`Testserver startet nicht in ${timeoutMs} ms:\n${output}`)); }, timeoutMs);
    const onData = () => { const m = output.match(/TEST_SERVER_READY:(\d+)/); if (m) { clearTimeout(timer); child.stdout.off('data', onData); resolve(Number(m[1])); } };
    child.stdout.on('data', onData);
    child.once('error', (e) => { clearTimeout(timer); reject(e); });
    exited.then(({ code, signal }) => { clearTimeout(timer); reject(new Error(`Testserver beendet (${code ?? signal}):\n${output}`)); });
  });
  const pending = new Map(); let requests = 0;
  child.on('message', (reply) => pending.get(reply?.request)?.(reply));
  exited.then(() => { for (const answer of pending.values()) answer({ error: 'Testserver beendet' }); });
  const server = {
    url: `http://localhost:${port}`, port, dataDir: dir, process: child,
    output: () => output,
    ask: (message, { timeout = 10_000 } = {}) => new Promise((resolve, reject) => {
      const request = ++requests, timer = setTimeout(() => pending.get(request)({ error: `keine Antwort des Testservers nach ${timeout} ms` }), timeout);
      pending.set(request, (reply) => { clearTimeout(timer); pending.delete(request); if (reply.error) reject(new Error(reply.error)); else resolve(reply); });
      child.send({ request, ...message });
    }),
    // Beendet den Server und wartet auf das Prozessende (Ports und Dateien sind danach frei); löscht ein selbst angelegtes Datenverzeichnis
    async stop({ keepData = !ownDir } = {}) {
      if (child.exitCode === null && child.signalCode === null) child.kill();
      await exited;
      if (!keepData) rmSync(dir, { recursive: true, force: true });
    },
    // Neustart mit denselben Daten (z. B. Wiederherstellung nach Serverneustart prüfen)
    async restart(more = {}) {
      await server.stop({ keepData: true });
      const next = await startServer({ env: { ...env, ...more.env }, dataDir: dir, timeoutMs, entry, ipc, botDelay });
      if (ownDir) next.stop = ((stop) => (opts = {}) => stop({ keepData: false, ...opts }))(next.stop);
      return next;
    },
  };
  return server;
}
