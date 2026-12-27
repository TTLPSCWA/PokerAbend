// Journal der Bestenliste, nur mit LEADERBOARD_JOURNAL=on (docs/bestenliste.md).
// leaderboard.json nennt unter „journal“ die Kennung einer zweiten Datei: leaderboard.journal-<Kennung>. Dort steht Zeile für Zeile, was seit
// dem letzten vollständigen Schreiben dazukam. Beide Dateien zusammen sind der aktuelle Stand.
// Eine Zeile gilt ganz oder gar nicht (Prüfsumme, laufende Nummer, Inhalt). Bricht der Server mitten im Schreiben ab, bleibt höchstens eine
// unfertige letzte Zeile, und die war noch niemandem bestätigt.
import { createHash, randomBytes } from 'node:crypto';
import { close, closeSync, copyFileSync, fdatasync, fstatSync, fsync, ftruncateSync, open, openSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync, writeSync } from 'node:fs';
import { join } from 'node:path';

const VERSION = 1;
const NAME = /^leaderboard\.journal-([a-f0-9]{16})$/;
const checksum = (text) => createHash('sha256').update(text).digest('hex').slice(0, 16);
function rowOf(number, content) {
  const text = JSON.stringify([number, content]);
  return Buffer.from(`${checksum(text)} ${text}\n`);
}
const contentOf = (row) => (row[16] === ' ' && checksum(row.slice(17)) === row.slice(0, 16) ? JSON.parse(row.slice(17)) : null);

/** unsafe(): Die Festplatte hat eine schon angehängte Zeile vielleicht nicht angenommen. Dann gehört alles in eine neue Datei. */
export function createJournal(dir, { unsafe = () => {} } = {}) {
  const pathOf = (id) => join(dir, `leaderboard.journal-${id}`);
  let current = null; // { path, length, entries }: hier wird angehängt

  // Das Rundenende wartet nicht auf die Festplatte: Gegen einen Stromausfall sichert der Server jede Datei gleich danach nebenher, eine nach der anderen.
  const due = new Set();
  let syncing = null;
  function syncSoon(path) {
    if (path) due.add(path);
    if (syncing || !due.size) return;
    [syncing] = due; due.delete(syncing);
    const done = (error) => {
      const last = syncing; syncing = null;
      if (error && last !== dir && last === current?.path) { // der Ordner selbst lässt sich nicht überall öffnen
        if (error.code !== 'ENOENT') console.error('Journal der Bestenliste nicht gesichert:', error.message);
        unsafe();
      }
      syncSoon();
    };
    const folder = syncing === dir;
    open(syncing, folder ? 'r' : 'r+', (error, fd) => (error ? done(error) : (folder ? fsync : fdatasync)(fd, (failed) => close(fd, () => done(failed)))));
  }
  /** Ein neues Journal wieder verwerfen, weil es oder leaderboard.json sich nicht schreiben ließ */
  const discard = (id) => { try { rmSync(pathOf(id), { force: true }); } catch { /* verwaist, der nächste Start räumt es weg */ } };
  const names = () => { try { return readdirSync(dir).filter((name) => NAME.test(name)); } catch { return []; } };

  return {
    /** Inhalt aller Zeilen in ihrer Reihenfolge, dazu im Klartext, was fehlt. Wiederholte Zeilen zählen einmal. */
    read(id) {
      let text;
      try { text = readFileSync(pathOf(id), 'utf8'); } catch (error) { return { entries: [], problem: `Datei fehlt (${error.code})` }; }
      const rows = text.split('\n'), unfinished = contentOf(rows.pop()), found = new Map();
      let damaged = 0;
      for (const row of rows) { const content = contentOf(row); if (content) found.set(...content); else damaged++; }
      if (unfinished) found.set(...unfinished); // nur das Zeilenende fehlt
      const head = found.get(0);
      if (head && (head.version !== VERSION || head.id !== id)) return { entries: [], problem: 'unbekanntes Format' };
      if (!head) damaged = Math.max(damaged, 1); // Zu welchem Stand sie gehört, sagt auch der Dateiname. Was lesbar ist, zählt
      const numbers = [...found.keys()].sort((a, b) => a - b).filter(Boolean);
      damaged = Math.max(damaged, (numbers.at(-1) || 0) - numbers.length);
      return { entries: numbers.map((number) => found.get(number)), problem: damaged ? `${damaged} beschädigte Zeilen` : null };
    },
    /** Neue, leere Datei. Sie gilt erst, wenn leaderboard.json ihre Kennung nennt. */
    create() {
      const id = randomBytes(8).toString('hex');
      try { writeFileSync(pathOf(id), rowOf(0, { version: VERSION, id }), { flag: 'wx', flush: true }); }
      catch (error) { discard(id); throw error; }
      return id;
    },
    discard,
    /** Ab jetzt an diese Datei anhängen (null: an keine). leaderboard.json nennt sie seit eben */
    use(id) {
      current = id && { path: pathOf(id), length: rowOf(0, { version: VERSION, id }).length, entries: 0 };
      // Der Schnappschuss wurde vor dem Umbenennen gespült. Das Ziel bleibt für den nächsten Austausch frei.
      if (id) syncSoon(dir);
    },
    entries: () => current?.entries || 0,
    /** Hängt eine Zeile an. Nach einem Fehler gilt sie als nicht geschrieben, der nächste Versuch überschreibt den Rest. */
    append(content) {
      const row = rowOf(current.entries + 1, content), fd = openSync(current.path, 'r+');
      try {
        const { size } = fstatSync(fd);
        if (size < current.length) throw new Error('Journal ist zu kurz');
        if (size > current.length) ftruncateSync(fd, current.length);
        for (let done = 0; done < row.length;) done += writeSync(fd, row, done, row.length - done, current.length + done);
      } finally { closeSync(fd); }
      current.length += row.length; current.entries++;
      syncSoon(current.path);
    },
    /** Löscht alle Journale bis auf die genannten. Was sich nicht löschen lässt, liest trotzdem niemand mehr. */
    remove(keep = []) {
      for (const name of names()) {
        if (keep.includes(NAME.exec(name)[1])) continue;
        try { rmSync(join(dir, name)); } catch (error) { console.error('Altes Journal der Bestenliste bleibt liegen:', error.message); }
      }
    },
    /** Für die Untersuchung aufheben: eine Kopie des beschädigten Journals oder, ohne Kennung, alle verwaisten unter anderem Namen */
    setAside(id = null) {
      const suffix = `.unlesbar-${new Date().toISOString().replace(/[:.]/g, '-')}`;
      try {
        if (id) copyFileSync(pathOf(id), pathOf(id) + suffix);
        else for (const name of names()) renameSync(join(dir, name), join(dir, name + suffix));
      } catch (error) { if (error.code !== 'ENOENT') console.error('Sicherung des Journals fehlgeschlagen:', error.message); }
    },
  };
}
