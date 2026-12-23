// Ordner für Testdaten: liegen im Temp-Verzeichnis des Systems und verschwinden wieder, auch wenn ein Test scheitert.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const owned = new Set();
const remove = (dir) => { try { rmSync(dir, { recursive: true, force: true, maxRetries: 3 }); owned.delete(dir); } catch { /* unter Windows noch geöffnet: der nächste Versuch folgt beim Prozessende */ } };
process.on('exit', () => { for (const dir of owned) remove(dir); });

/** Eigener Ordner; gelöscht, sobald der Testprozess endet. Für Daten, die mehrere Tests einer Datei oder ein Server im selben Prozess nutzen. */
export function tempDir(prefix) { const dir = mkdtempSync(join(tmpdir(), prefix)); owned.add(dir); return dir; }

/** Eigener Ordner für genau einen Test; gelöscht, sobald er endet. */
export function testDirectory(t, prefix) { const dir = tempDir(prefix); t.after(() => remove(dir)); return dir; }
