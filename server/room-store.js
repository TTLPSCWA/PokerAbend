// Datei-Persistenz der Tische (aus server/index.js herausgelöst, QC-FULL-AUDIT-REFACTOR-01 / QC-07).
// Zuständig nur für Dateien: Tischstände in rooms.json, Verlauf je Tisch in history-<CODE>.json, Sicherung unlesbarer Dateien
// und das Aufräumen verwaister Verlaufsdateien. Was ein Tischstand fachlich bedeutet (Spiel, Ranked, Programme, Konten),
// entscheidet weiterhin server/index.js. Alle Schreibvorgänge sind atomar (temporäre Datei, dann Umbenennen).
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync } from 'node:fs';
import { writeFileAtomic } from './atomic-file.js';
import { join } from 'node:path';

// Die alte Checkpoint-Referenz erst nach erfolgreichem Schreiben der Raumdatei ersetzen.
export function writeAccountRoomState(accounts, roomStore, rooms, snapshotFor) {
  const updates = [...rooms].map(room => ({ room, snapshot: snapshotFor(room) }));
  accounts.save({ flush: true });
  roomStore.writeSnapshots(updates.map(({ snapshot }) => snapshot).filter(Boolean));
  for (const { room, snapshot } of updates) room.lastSnapshot = snapshot;
}

export function createRoomStore(dir, { file = 'rooms.json', log = console } = {}) {
  const saveFile = join(dir, file);
  const historyFile = (code) => join(dir, `history-${code}.json`); // Codes bestehen nur aus A–Z und 2–9
  const atomic = (path, value) => writeFileAtomic(path, JSON.stringify(value));
  return {
    saveFile,
    /** Tischstände schreiben (bereits fertige Snapshots, in Reihenfolge) */
    writeSnapshots(list) { mkdirSync(dir, { recursive: true }); atomic(saveFile, list); },
    /**
     * Tischstände lesen. Ergebnis: { ok, list }. Fehlt die Datei, ist das kein Fehler (leere Liste).
     * Ist sie unlesbar, wird sie vor dem nächsten Überschreiben gesichert und ok ist false.
     */
    readSnapshots() {
      if (!existsSync(saveFile)) return { ok: true, existed: false, list: [] };
      try { return { ok: true, existed: true, list: JSON.parse(readFileSync(saveFile, 'utf8')) }; }
      catch (e) { this.preserveUnreadable(e); return { ok: false, existed: true, list: [] }; }
    },
    /** Eine nur teilweise verwertbare rooms.json vor dem nächsten Speichern sichern */
    preserveUnreadable(error) {
      log.error('Laden fehlgeschlagen:', error.message);
      try { copyFileSync(saveFile, `${saveFile}.unlesbar-${new Date().toISOString().replace(/[:.]/g, '-')}`); }
      catch (e) { log.error('Sicherung von rooms.json fehlgeschlagen:', e.message); }
    },
    /** Verlauf eines Tischs nur schreiben, wenn er sich geändert hat */
    writeHistory(room) {
      if (!room.historyDirty) return;
      atomic(historyFile(room.code), room.log);
      room.historyDirty = false;
    },
    /** Verlauf lesen; fehlende Datei → null, unlesbare Datei wird gemeldet und übersprungen */
    readHistory(code) {
      if (!existsSync(historyFile(code))) return null;
      try { return JSON.parse(readFileSync(historyFile(code), 'utf8')); }
      catch (e) { log.error(`Verlauf ${code} nicht lesbar:`, e.message); return null; }
    },
    dropHistory(code) { try { unlinkSync(historyFile(code)); } catch { /* gab keine */ } },
    /** Verlaufsdateien ohne zugehörigen Tisch (nach Absturz oder Schließen mitten im Speichern) beim Start entfernen */
    removeOrphans(hasRoom) {
      try {
        for (const name of readdirSync(dir)) {
          const m = /^history-([A-Z0-9]+)\.json(\.tmp)?$/.exec(name);
          if (m && (m[2] || !hasRoom(m[1]))) unlinkSync(join(dir, name));
        }
      } catch { /* Datenordner fehlt noch: nichts aufzuräumen */ }
    },
  };
}
