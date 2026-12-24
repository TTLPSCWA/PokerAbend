// Gemeinsames atomares Schreiben der Datendateien (vorher als eigene Kopie in elf Servermodulen).
// Erst in <datei>.tmp schreiben, dann umbenennen: Lesende sehen nie eine halbe Datei.
// Unter Windows kann das Umbenennen kurz scheitern (EPERM/EACCES/EBUSY), wenn ein anderer Prozess die Zieldatei gerade
// geöffnet hat (Virenscanner, Sicherung, Tests). Dann wird bis zu achtmal mit wachsender Pause erneut versucht, statt
// den Stand bis zur nächsten Änderung ungespeichert zu lassen. Unter Linux tritt das nicht auf, das Verhalten bleibt gleich.
import { writeFileSync, renameSync, unlinkSync } from 'node:fs';

const RETRY = new Set(['EPERM', 'EACCES', 'EBUSY']);
const pause = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export function renameWithRetry(from, to, attempts = 8) {
  for (let i = 0; ; i++) {
    try { return renameSync(from, to); }
    catch (error) { if (i + 1 >= attempts || !RETRY.has(error.code)) throw error; pause(10 * (i + 1)); }
  }
}

// text: fertiger Dateiinhalt; mode (z. B. 0o600 für vertrauliche Daten) und flush wie bei writeFileSync
export function writeFileAtomic(file, text, { mode, flush } = {}) {
  try {
    writeFileSync(file + '.tmp', text, { ...(mode !== undefined ? { mode } : {}), ...(flush ? { flush } : {}) });
    renameWithRetry(file + '.tmp', file);
  } catch (error) {
    // Auf einer vollen Festplatte belegte der Rest sonst den Platz, der für die kleineren Dateien noch reicht.
    try { unlinkSync(file + '.tmp'); } catch { /* nie entstanden oder gesperrt */ }
    throw error;
  }
}
