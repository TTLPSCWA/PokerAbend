// Journal der Bestenliste (server/leaderboard-journal.js): Neue Runden kommen an eine zweite Datei. Maßgeblich ist der bisherige Speicherweg:
// Nach jedem Schritt, jedem Abbruch und jedem Schreibfehler muss derselbe Stand herauskommen wie dort, Zeichen für Zeichen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { createRequire, syncBuiltinESMExports } from 'node:module';
import { basename, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createLeaderboard } from '../server/leaderboard.js';
import { createJournal } from '../server/leaderboard-journal.js';
import { createDataBackup, restoreDataBackup } from '../server/backup.js';
import { testDirectory } from './helpers/temp-dir.js';
import { seeded } from './helpers/seeded-random.js';
import { brokenDisk } from './helpers/broken-disk.js';
import { startServer } from './helpers/server.js';
import { connected, socketClients, until } from './helpers/socket.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const account = (n) => (n + 0xabc).toString(16).padStart(32, '0'), roundId = (n) => (n * 0x9e3779b1).toString(16).padStart(16, '0');
const NAMES = ['Anna', 'Zoë', '🦉 „Uhu“', 'a\\b "c"', '<b>', '__proto__', '17', 'ß\u2028', 'Ben\n2'];
const fullFile = (dir) => (existsSync(join(dir, 'leaderboard.json')) ? readFileSync(join(dir, 'leaderboard.json'), 'utf8') : null);
const journals = (dir) => readdirSync(dir).filter((name) => /^leaderboard\.journal-[a-f0-9]{16}$/.test(name));
const active = (dir) => join(dir, `leaderboard.journal-${JSON.parse(fullFile(dir)).journal}`);
const quiet = (t) => t.mock.method(console, 'error', () => {});
const messages = (log) => log.mock.calls.map((call) => call.arguments.join(' '));

// ---------- Ereignisse als Daten, damit zwei Bestenlisten genau dasselbe erleben ----------
const seat = (n, win, points) => ({ accountId: n === null ? null : account(n), name: NAMES[n ?? 0], bot: false, win, points });
/** Eine Runde wie in server/round-results.js: erst die Zähler, dann das Ergebnis */
const round = (n, seats = [seat(n % 9, true, 40 - n), seat((n + 1) % 9, false, n)], more = {}) => (lb) => {
  const { game = 'poker', variant = 'classic' } = more;
  lb.record(game, seats, variant); lb.recordRound({ id: roundId(n), ranked: true, players: seats, ...more, game });
};
function randomEvents(seed, steps) {
  const rng = seeded(seed), pick = (list) => list[Math.floor(rng() * list.length)], some = () => Math.floor(rng() * 9);
  let next = 1, time = Date.UTC(2026, 9, 20);
  return Array.from({ length: steps }, () => {
    time += rng() < 0.03 ? -9e7 : Math.floor(rng() ** 3 * 9e7);
    const kind = rng(), old = roundId(1 + Math.floor(rng() * next)), a = account(some()), b = account(some()), hidden = rng() < 0.6;
    if (kind < 0.8) {
      const first = some(), size = 2 + Math.floor(rng() * 4), winner = Math.floor(rng() * size);
      const seats = Array.from({ length: size }, (_, i) => seat(rng() < 0.05 ? null : (first + i) % 9, i === winner, Math.floor(rng() * 90) - 20 + (rng() < 0.1 ? 0.1 : 0)));
      if (rng() < 0.05) seats.push({ ...seat(some(), false, 3), bot: true });
      const n = rng() < 0.05 ? Math.max(1, next - 1) : next++, [game, variant] = pick([['poker'], ['poker'], ['farbenchaos', 'flip'], ['farbenchaos'], ['kniffel']]);
      return { time, apply: round(n, seats, { game, variant, ranked: rng() < 0.8, reason: 'gast', program: rng() < 0.2 ? { id: '11111111-1111-4111-8111-111111111111', mode: 'abend', index: 0, total: 2 } : null }) };
    }
    if (kind < 0.83) return { time, apply: (lb) => lb.record('poker', [{ name: 'Alt ' + a.slice(-1), win: true, points: 5 }]) }; // Zähler ohne Ergebnis
    if (kind < 0.89) return { time, apply: (lb) => lb.setRoundHidden(old, hidden) };
    if (kind < 0.91) return { time, apply: (lb) => lb.merge(a, b, 'Zusammen') };
    if (kind < 0.94) return { time, apply: (lb) => (hidden ? lb.claim('Alt ' + a.slice(-1), b, 'Neu') : lb.unclaim('alt ' + a.slice(-1))) };
    if (kind < 0.96) return { time, apply: (lb) => lb.forgetAccounts([a]) };
    const filter = { owners: hidden ? new Set([a]) : null, game: pick(['kniffel', 'farbenchaos', 'farbenchaos~flip']), month: rng() < 0.5 ? '2026-10' : null };
    return { time, apply: (lb) => lb.statsDelete(filter) };
  });
}
/** Runden und alle anderen Eingriffe dicht beieinander; nach je drei Zeilen fasst das Journal zusammen */
const MIXED = [round(1), round(2), round(3), round(4), round(5), (lb) => lb.setRoundHidden(roundId(2), true), round(6), round(7), (lb) => lb.merge(account(3), account(4), 'Zoë'), round(8),
  (lb) => { round(9)(lb); round(10)(lb); }, (lb) => lb.forgetAccounts([account(1)]), round(11), round(12, undefined, { game: 'kniffel' }), round(13), round(14), (lb) => lb.statsDelete({ owners: null, game: 'kniffel' }), round(15), round(16)]
  .map((apply, i) => ({ time: Date.UTC(2026, 9, 1) + i * 6e4, apply }));

const clock = { time: 0 };
const open = (dir, more = {}) => createLeaderboard(dir, { now: () => new Date(clock.time), maxRounds: 40, journal: true, compactAfter: 3, ...more });
/** Was der nächste Start in diesem Ordner vorfindet, als vollständige Datei des bisherigen Speicherwegs */
function stateOf(dir, more) {
  const copy = dir + '-kopie';
  rmSync(copy, { recursive: true, force: true }); cpSync(dir, copy, { recursive: true });
  open(copy, { ...more, journal: false }).close();
  const state = fullFile(copy);
  rmSync(copy, { recursive: true });
  return state;
}
/** Die Datei des bisherigen Speicherwegs nach jedem Ereignis, davor der leere Stand */
function expectedStates(t, events, more) {
  const dir = testDirectory(t, 'lb-bisher-'), lb = open(dir, { ...more, journal: false });
  return [null, ...events.map(({ time, apply }) => { clock.time = time; apply(lb); lb.save(); return fullFile(dir); })];
}

test('QC-FINAL-01: Ein gespülter Schnappschuss bleibt für den atomaren Austausch frei', (t) => {
  const dir = testDirectory(t, 'lb-journal-replace-');
  const board = join(dir, 'leaderboard.json');
  const fs = createRequire(import.meta.url)('node:fs');
  const openFile = fs.open, write = fs.writeFileSync;
  const opened = [], snapshots = [], headers = [];
  t.mock.method(fs, 'open', (path, ...args) => {
    opened.push(path);
    return openFile(path, ...args);
  });
  t.mock.method(fs, 'writeFileSync', (path, data, options) => {
    if (path === board + '.tmp') snapshots.push(options?.flush);
    else if (typeof path === 'string' && /^leaderboard\.journal-[a-f0-9]{16}$/.test(basename(path))) headers.push(options?.flush);
    return write(path, data, options);
  });
  syncBuiltinESMExports();
  try {
    const lb = open(dir, { compactAfter: 1 });
    round(1)(lb); lb.save();
    assert.ok(!opened.includes(board), 'Der Hintergrund darf das Ziel der nächsten Rotation nicht offen halten');
    round(2)(lb); lb.save(); lb.close();
    assert.deepEqual(snapshots, [true, true, true], 'Spülen, solange die Datei noch den temporären Namen hat');
    assert.deepEqual(headers, [true, true], 'Die neue Generation muss vor ihrer Referenzierung dauerhaft vorliegen');
    assert.equal(createLeaderboard(dir).roundCount(), 2);
    assert.ok(!('journal' in JSON.parse(fullFile(dir))), 'Ein regulärer Abschluss ist ohne Journal lesbar');
  } finally {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  }
});

test('Mit Journal entsteht nach jedem Ereignis dieselbe Datei wie ohne, auch nach Neustart, Absturz und Umschalten', (t) => {
  const seen = { angehängt: 0, übernommen: 0 };
  for (const [seed, maxRounds, compactAfter] of [[1, 40, 1], [2, 12, 5], [3, 400, 5], [4, 400, 1000], [5, 25, 1000]]) {
    const events = randomEvents(seed, 300), expected = expectedStates(t, events, { maxRounds }), rng = seeded(seed + 100);
    const dir = testDirectory(t, 'lb-journal-');
    let lb = open(dir, { maxRounds, compactAfter });
    events.forEach(({ time, apply }, i) => {
      clock.time = time; apply(lb);
      const before = fullFile(dir);
      lb.save();
      if (fullFile(dir) === before) seen.angehängt++;
      assert.equal(stateOf(dir, { maxRounds }), expected[i + 1], `Startwert ${seed}, Schritt ${i}`);
      const x = rng();
      if (x > 0.15) return;
      if (x < 0.05) { lb.close(); assert.equal(fullFile(dir), expected[i + 1], `Startwert ${seed}, Schritt ${i}: regulär beendet`); }
      lb = open(dir, { maxRounds, compactAfter, journal: x < 0.12 });
      seen.übernommen += lb.recovered;
    });
  }
  assert.ok(seen.angehängt > 300 && seen.übernommen > 100, JSON.stringify(seen));
});

test('Im Betrieb wächst nur das Journal, zusammengefasst wird nach der festgelegten Zahl von Runden', (t) => {
  const dir = testDirectory(t, 'lb-journal-'), lb = open(dir, { compactAfter: 10 });
  const sizes = [];
  for (let n = 1; n <= 32; n++) { round(n)(lb); lb.save(); sizes.push([JSON.parse(fullFile(dir)).journal, readFileSync(active(dir), 'utf8').split('\n').length - 2]); }
  assert.deepEqual([...new Set(sizes.map(([id]) => id))].map((id) => sizes.filter((row) => row[0] === id).map((row) => row[1])), [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [0, 1]]);
  assert.equal(journals(dir).length, 4, 'die vorigen bleiben für eine laufende Sicherung liegen');
  lb.save(); assert.equal(readFileSync(active(dir), 'utf8').split('\n').length, 3, 'ohne neue Runde keine neue Zeile');
  clock.time += 11 * 6e4; lb.setRoundHidden(roundId(1), true); lb.save();
  assert.equal(journals(dir).length, 2, 'nach zehn Minuten sind sie weg, bis auf das gerade ersetzte');
  lb.close();
  assert.equal('journal' in JSON.parse(fullFile(dir)), false, 'nach regulärem Beenden sieht die Datei aus wie ohne Journal');
  open(dir); assert.deepEqual(readdirSync(dir), ['leaderboard.json'], 'der nächste Start räumt auf');
});

test('Ohne den Schalter entsteht kein Journal und kein neues Feld', (t) => {
  const dir = testDirectory(t, 'lb-journal-'), lb = createLeaderboard(dir);
  for (let n = 1; n <= 5; n++) { round(n)(lb); lb.save(); }
  lb.close();
  assert.deepEqual(readdirSync(dir), ['leaderboard.json']);
  assert.deepEqual(Object.keys(JSON.parse(fullFile(dir))), ['players', 'rounds', 'alias', 'schemaVersion']);
});

/** Spielt alle Ereignisse. Nach dem zehnten startet der Server neu, ohne beendet worden zu sein. done zählt, was bestätigt ist. */
function live(dir, disk, { events = MIXED, retry = 0 } = {}) {
  const done = { events: 0 };
  try {
    let lb = open(dir);
    for (const { time, apply } of events) {
      if (done.events === 10) lb = open(dir);
      clock.time = time;
      for (let tries = 0, applied = false; ; tries++) { // statsDelete schreibt selbst und lässt bei einem Fehler alles, wie es war
        try { if (!applied) apply(lb); applied = true; lb.save(); break; } catch (error) { if (tries >= retry) throw error; }
      }
      if (disk.failed && !retry) return done;
      done.events++;
    }
    lb.close();
  } catch (error) { if (!disk.failed) throw error; }
  return done;
}

test('Der Prozess stirbt bei jedem einzelnen Schreibschritt: Bestätigte Runden bleiben, die laufende steht ganz oder gar nicht da', (t) => {
  quiet(t);
  const expected = expectedStates(t, MIXED), after = { bestätigt: 0, 'eins mehr': 0 };
  const { steps } = brokenDisk({}, (disk) => assert.equal(live(testDirectory(t, 'lb-journal-'), disk).events, MIXED.length));
  assert.ok(steps > 50, `${steps} Schritte`);
  for (let at = 0; at < steps; at++) for (const share of [0, 0.5, 1]) {
    const dir = testDirectory(t, 'lb-journal-'), label = `Schritt ${at}, Anteil ${share}`;
    let done;
    brokenDisk({ at, share, lasts: Infinity }, (disk) => { done = live(dir, disk); });
    const found = expected.indexOf(stateOf(dir));
    assert.ok(found === done.events || found === done.events + 1, `${label}: ${done.events} Ereignisse bestätigt, gefunden der Stand nach ${found}`);
    after[found === done.events ? 'bestätigt' : 'eins mehr']++;
    const lb = open(dir);
    for (const { time, apply } of MIXED.slice(found)) { clock.time = time; apply(lb); lb.save(); }
    lb.close();
    assert.equal(fullFile(dir), expected.at(-1), `${label}: von dort geht es zum selben Ende weiter`);
  }
  assert.ok(after.bestätigt > 50 && after['eins mehr'] > 50, JSON.stringify(after));
});

test('Jeder einzelne Schreibschritt scheitert: Der Server spielt weiter, holt es nach und zählt nichts doppelt', (t) => {
  quiet(t);
  const expected = expectedStates(t, MIXED), { steps } = brokenDisk({}, (disk) => live(testDirectory(t, 'lb-journal-'), disk));
  for (let at = 0; at < steps; at++) for (const [share, lasts, code] of [[0, 1, 'ENOSPC'], [0.5, 1, 'ENOSPC'], [0.9, 3, 'ENOSPC'], [1, 1, 'EIO']]) {
    const dir = testDirectory(t, 'lb-journal-');
    let done;
    brokenDisk({ at, share, lasts, code }, (disk) => { done = live(dir, disk, { retry: 5 }); });
    // Scheitert gerade das letzte Schreiben beim Beenden, bleibt das Journal liegen, und der nächste Start übernimmt es
    assert.equal(done.events, MIXED.length); assert.equal(stateOf(dir), expected.at(-1), `Schritt ${at}, Anteil ${share}, ${lasts}-mal ${code}`);
  }
});

/** Ordner nach n Runden ohne Zusammenfassen: Die erste steht in leaderboard.json, jede weitere in einer Zeile des Journals */
function afterRounds(t, n, more = {}) {
  const events = MIXED.slice(0, 5).concat(MIXED.slice(6, 8)).slice(0, n), dir = testDirectory(t, 'lb-journal-'), lb = open(dir, { compactAfter: 1000, ...more });
  for (const { time, apply } of events) { clock.time = time; apply(lb); lb.save(); }
  return { dir, lb, expected: expectedStates(t, events), rows: readFileSync(active(dir), 'utf8').split('\n').slice(0, -1) };
}

test('Unfertige letzte Zeile: Bei jeder möglichen Länge gelten genau die vollständigen Zeilen davor', (t) => {
  const { dir, expected, rows } = afterRounds(t, 4), file = active(dir), bytes = readFileSync(file), log = quiet(t);
  assert.equal(rows.length, 4, 'Kopf und drei Runden');
  const start = bytes.indexOf('\n') + 1;
  for (let length = start; length <= bytes.length; length++) {
    writeFileSync(file, bytes.subarray(0, length));
    const whole = bytes.subarray(start, length).toString('latin1').split('\n').length - 1, almost = bytes[length] === 10; // nur das Zeilenende fehlt
    assert.equal(stateOf(dir), expected[1 + whole + almost], `${length} von ${bytes.length} Bytes`);
  }
  assert.deepEqual(messages(log), [], 'ein Abbruch beim Schreiben ist kein Schaden');
});

test('Wiederholte und vertauschte Zeilen zählen einmal und in der richtigen Reihenfolge', (t) => {
  const { dir, expected, rows } = afterRounds(t, 5), file = active(dir), [head, ...lines] = rows;
  for (const content of [[head, ...lines, ...lines], [head, ...lines.flatMap((row) => [row, row])], [head, ...lines.toReversed()], [head, lines[0], ...rows, lines[3]]]) {
    writeFileSync(file, content.join('\n') + '\n');
    assert.equal(stateOf(dir), expected.at(-1));
  }
});

test('Beschädigtes Journal: Was lesbar ist, bleibt; der Rest wird gemeldet und aufgehoben', (t) => {
  const { dir, rows } = afterRounds(t, 6), file = active(dir), log = quiet(t);
  const ids = () => { const lb = open(dir, { journal: false }); return [1, 2, 3, 4, 5, 6].map((n) => (lb.round(roundId(n)) ? n : 0)).filter(Boolean); };
  const broken = rows.with(3, rows[3].replace('"win":true', '"win":false'));
  const other = afterRounds(t, 2).rows[0]; // lesbarer Kopf eines anderen Journals
  for (const [content, kept, message] of [[broken, [1, 2, 3, 5, 6], '1 beschädigte Zeilen'], [rows.toSpliced(2, 2), [1, 2, 5, 6], '2 beschädigte Zeilen'],
    [rows.with(0, 'x'), [1, 2, 3, 4, 5, 6], '1 beschädigte Zeilen'], [rows.with(0, other), [1], 'unbekanntes Format'], [['x'], [1], '1 beschädigte Zeilen'], [['', ...rows], [1, 2, 3, 4, 5, 6], '1 beschädigte Zeilen']]) {
    writeFileSync(file, content.join('\n') + '\n'); log.mock.resetCalls();
    assert.deepEqual(ids(), kept);
    assert.deepEqual(messages(log), [`Journal der Bestenliste nicht lesbar: ${message}`]);
    const aside = readdirSync(dir).filter((name) => name.includes('.unlesbar-'));
    assert.equal(readFileSync(join(dir, aside.at(-1)), 'utf8'), content.join('\n') + '\n', 'Kopie für die Untersuchung');
    for (const name of aside) rmSync(join(dir, name));
  }
  rmSync(file); log.mock.resetCalls();
  assert.deepEqual(ids(), [1]); assert.deepEqual(messages(log), ['Journal der Bestenliste nicht lesbar: Datei fehlt (ENOENT)']);
});

test('Ist leaderboard.json selbst unlesbar oder weg, bleibt das Journal unter anderem Namen erhalten', (t) => {
  quiet(t);
  for (const damage of [(file) => writeFileSync(file, '{'), (file) => rmSync(file), (file) => writeFileSync(file, readFileSync(file, 'utf8').replace(/"journal":"\w+"/, '"journal":"../x"'))]) {
    const { dir } = afterRounds(t, 4), content = readFileSync(active(dir), 'utf8');
    damage(join(dir, 'leaderboard.json'));
    const lb = open(dir); round(9)(lb); lb.save(); lb.close(); open(dir);
    const [aside, ...more] = readdirSync(dir).filter((name) => /^leaderboard\.journal-.*\.unlesbar-/.test(name));
    assert.deepEqual([readFileSync(join(dir, aside), 'utf8'), more, journals(dir)], [content, [], []]);
  }
});

test('Meldet die Festplatte beim Sichern einen Fehler, schreibt der Server auch ohne neue Runde die ganze Datei', async (t) => {
  const { dir, lb } = afterRounds(t, 3), log = quiet(t), first = active(dir), fs = createRequire(import.meta.url)('node:fs');
  await new Promise((resolve) => setImmediate(() => setImmediate(resolve)));
  let failed; const done = new Promise((resolve) => { failed = resolve; }), original = fs.fdatasync;
  fs.fdatasync = (fd, callback) => { callback(Object.assign(new Error('Lesekopf klemmt'), { code: 'EIO' })); setImmediate(failed); };
  syncBuiltinESMExports();
  t.after(() => { fs.fdatasync = original; syncBuiltinESMExports(); });
  round(8)(lb); lb.save(); await done;
  for (let n = 0; n < 500 && !messages(log).length; n++) await wait(10); // Die Meldung kommt erst, wenn die Datei wieder geschlossen ist
  assert.equal(active(dir), first, 'das Rundenende hat nicht gewartet');
  lb.save(); // kommt mit der nächsten Änderung an irgendeinem Tisch
  assert.notEqual(active(dir), first); assert.deepEqual(messages(log), ['Journal der Bestenliste nicht gesichert: Lesekopf klemmt']);
  assert.equal(JSON.parse(fullFile(dir)).rounds[roundId(8)].id, roundId(8), 'alles steht in der neuen Datei');
});

test('Verschwindet das Journal im Betrieb oder wird es gekürzt, steht nach der nächsten Runde wieder alles da', (t) => {
  for (const damage of [(file) => rmSync(file), (file) => writeFileSync(file, readFileSync(file).subarray(0, -5)), (file) => writeFileSync(file, '')]) {
    const { dir, lb } = afterRounds(t, 4), log = quiet(t);
    damage(active(dir)); round(9)(lb); lb.save();
    assert.equal(messages(log).length, 1); assert.match(messages(log)[0], /^Journal der Bestenliste ersetzt: /);
    assert.equal(createLeaderboard(dir).roundCount(), 5);
    log.mock.restore();
  }
});

test('Wird leaderboard.json im Betrieb von außen gelöscht, gekürzt oder ersetzt, geht wie ohne Journal keine Runde verloren', (t) => {
  const older = (file) => { const { journal, ...rest } = JSON.parse(readFileSync(file, 'utf8')); void journal; writeFileSync(file, JSON.stringify(rest)); };
  const script = (file) => { assert.equal(spawnSync(process.execPath, ['scripts/leaderboard-journal.mjs', join(file, '..')], { cwd: root }).status, 0); };
  const sameTime = (file) => { const { atime, mtime } = statSync(file); older(file); utimesSync(file, atime, mtime); };
  for (const damage of [(file) => rmSync(file), (file) => writeFileSync(file, readFileSync(file).subarray(0, 100)), older, sameTime, script]) {
    const { dir, lb } = afterRounds(t, 4), log = quiet(t);
    damage(join(dir, 'leaderboard.json')); round(9)(lb); lb.save();
    assert.deepEqual(messages(log), ['Journal der Bestenliste ersetzt: leaderboard.json wurde von außen verändert']);
    round(8)(lb); lb.save(); assert.equal(messages(log).length, 1, 'danach geht es normal weiter');
    assert.equal(open(dir).roundCount(), 6, 'auch nach einem Absturz'); // ohne lb.close()
    log.mock.restore();
  }
});

test('Von einer gescheiterten Zeile bleibt nichts übrig, auch wenn die nächste kürzer ist', (t) => {
  for (const share of [0.9, 1]) { // abgebrochen oder ganz geschrieben und trotzdem als Fehler gemeldet
    const dir = testDirectory(t, 'lb-journal-'), journal = createJournal(dir), id = journal.create();
    journal.use(id); journal.append(['kurz']);
    brokenDisk({ at: 0, share, code: 'EIO' }, () => assert.throws(() => journal.append(['lang'.repeat(50)]), { code: 'EIO' }));
    journal.append(['auch kurz']);
    assert.deepEqual(journal.read(id), { entries: [['kurz'], ['auch kurz']], problem: null });
    assert.doesNotMatch(readFileSync(join(dir, `leaderboard.journal-${id}`), 'utf8'), /lang/);
  }
});

test('Gelöschte Konten und Statistiken stehen danach in keiner Datei mehr', (t) => {
  const everything = (dir) => readdirSync(dir).map((name) => readFileSync(join(dir, name), 'utf8')).join('\n');
  for (const [erase, trace] of [[(lb) => { lb.forgetAccounts([account(1)]); lb.save(); }, account(1)], [(lb) => lb.statsDelete({ owners: null, game: 'poker' }), roundId(3)]]) {
    const { dir, lb } = afterRounds(t, 7, { compactAfter: 3 });
    assert.ok(journals(dir).length >= 2); assert.ok(everything(dir).includes(trace));
    erase(lb);
    assert.ok(!everything(dir).includes(trace)); assert.equal(journals(dir).length, 1);
  }
  // Auch nach einem Absturz und ohne Schalter: Das übernommene Journal nennt das Konto noch
  const { dir } = afterRounds(t, 7), lb = open(dir, { journal: false });
  assert.ok(lb.recovered && everything(dir).includes(account(1)));
  lb.forgetAccounts([account(1)]); lb.save();
  assert.ok(!everything(dir).includes(account(1))); assert.deepEqual(readdirSync(dir), ['leaderboard.json']);
});

test('Eine ältere Version schreibt zwischendurch weiter: Beim nächsten Start kommt aus dem Journal dazu, was ihr fehlte', (t) => {
  // Ältere Versionen lesen das Journal nicht, behalten aber unbekannte Felder. Nachgestellt mit der Datei selbst.
  const { dir } = afterRounds(t, 4), file = join(dir, 'leaderboard.json'), old = testDirectory(t, 'lb-alt-');
  const { journal, ...before } = JSON.parse(fullFile(dir));
  writeFileSync(join(old, 'leaderboard.json'), JSON.stringify(before));
  const previous = open(old, { journal: false });
  round(20)(previous); round(3)(previous); previous.save(); // eine neue Runde, und die unterbrochene dritte noch einmal zu Ende gespielt
  writeFileSync(file, JSON.stringify({ ...JSON.parse(fullFile(old)), journal }));
  const lb = open(dir);
  assert.equal(lb.recovered, 2, 'Runde 2 und 4');
  assert.deepEqual([1, 2, 3, 4, 20].map((n) => !!lb.round(roundId(n))), [true, true, true, true, true]);
  assert.equal(lb.table('poker').reduce((sum, row) => sum + row.played, 0), 10, 'fünf Runden zu zweit, keine doppelt');
  lb.close(); assert.equal(fullFile(dir), stateOf(dir));
});

// ---------- Sicherung und Wiederherstellung ----------
test('Eine Sicherung im laufenden Betrieb ergibt immer einen Stand, den es gab, egal welche Datei sie zuerst liest', (t) => {
  quiet(t); // Beginnt mittendrin ein neues Journal, kann es in der Sicherung fehlen. Dann ist es noch leer.
  const events = Array.from({ length: 14 }, (_, i) => ({ time: Date.UTC(2026, 9, 1) + i * 6e4, apply: round(i + 1) })), expected = expectedStates(t, events);
  const dir = testDirectory(t, 'lb-journal-'), lb = open(dir), seen = [new Map()], backup = testDirectory(t, 'lb-sicherung-');
  for (const { time, apply } of events) { clock.time = time; apply(lb); lb.save(); seen.push(new Map(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name))]))); }
  for (let from = 1; from < seen.length; from++) for (let to = from; to < seen.length && to <= from + 9; to++) for (const boardFirst of [true, false]) {
    for (const name of readdirSync(backup)) rmSync(join(backup, name));
    for (const name of seen[from].keys()) { // das Verzeichnis liest sie am Anfang, die Dateien nacheinander
      const content = seen[(name === 'leaderboard.json') === boardFirst ? from : to].get(name);
      if (content) writeFileSync(join(backup, name), content);
    }
    const found = expected.indexOf(stateOf(backup));
    assert.ok(found >= from && found <= to, `gelesen zwischen Runde ${from} und ${to}, wiederhergestellt Runde ${found}`);
  }
});

test('Sicherung der Adminseite: Zurückgespielt ist der Stand von damals wieder da, spätere Journale stören nicht', (t) => {
  const { dir, lb, expected } = afterRounds(t, 5), root = testDirectory(t, 'lb-sicherung-');
  const { path } = createDataBackup(dir, 'admin', { root });
  for (let n = 20; n < 30; n++) { round(n)(lb); lb.save(); }
  restoreDataBackup(dir, path, { root });
  assert.equal(stateOf(dir), expected.at(-1));
  const again = open(dir); assert.equal(again.recovered, 4); round(20)(again); again.save(); assert.equal(again.roundCount(), 6);
});

// ---------- Echte Prozesse ----------
test('Vor dem Wechsel zu einer älteren Version nach einem Absturz: Das Skript bringt alles in eine Datei', (t) => {
  const { dir, expected } = afterRounds(t, 5);
  const run = (...args) => { const { status, stdout, stderr } = spawnSync(process.execPath, ['scripts/leaderboard-journal.mjs', ...args], { cwd: root, encoding: 'utf8' }); return [status, stdout + stderr]; };
  assert.deepEqual(run(dir), [0, '4 Runden aus dem Journal übernommen. leaderboard.json ist jetzt vollständig: 5 Runden.\n']);
  assert.equal(fullFile(dir), expected.at(-1));
  assert.deepEqual(run(dir), [0, 'leaderboard.json ist schon vollständig, es gibt kein Journal.\n']);
  assert.equal(run()[0], 2); assert.equal(run(join(dir, 'fehlt'))[0], 1);
  const damaged = afterRounds(t, 5);
  writeFileSync(active(damaged.dir), damaged.rows.toSpliced(2, 1).join('\n') + '\n');
  const [status, output] = run(damaged.dir);
  assert.equal(status, 1); assert.match(output, /nicht lesbar: 1 beschädigte Zeilen/); assert.match(output, /vollständig: 4 Runden/);
});

const WRITER = `
  import { appendFileSync } from 'node:fs';
  import { createLeaderboard } from './server/leaderboard.js';
  const [dir, done, first] = process.argv.slice(1);
  const lb = createLeaderboard(dir, { journal: true, compactAfter: 7 });
  for (let n = Number(first); ; n++) {
    const players = [0, 1, 2].map((k) => ({ accountId: String(k).repeat(32), name: 'P' + k, bot: false, win: k === n % 3, points: n }));
    lb.record('poker', players); lb.recordRound({ id: n.toString(16).padStart(16, '0'), game: 'poker', ranked: true, players });
    lb.save();
    appendFileSync(done, n + ',');
  }`;
test('Hart abgebrochener Prozess: Jede bestätigte Runde ist danach da, jede genau einmal', async (t) => {
  const dir = testDirectory(t, 'lb-journal-'), done = join(testDirectory(t, 'lb-bestaetigt-'), 'runden'), rng = seeded(7);
  const confirmed = () => (existsSync(done) ? readFileSync(done, 'utf8').split(',').filter(Boolean).map(Number) : []);
  let last = 0;
  for (let run = 0; run < 8; run++) {
    const child = spawn(process.execPath, ['--input-type=module', '-e', WRITER, dir, done, String(last + 1)], { cwd: root, stdio: 'ignore' }), exit = once(child, 'exit');
    await until(() => confirmed().length && confirmed().at(-1) > last, { timeout: 10_000, message: 'keine Runde bestätigt' });
    await wait(rng() * 40);
    child.kill('SIGKILL'); await exit;
    const lb = createLeaderboard(dir), rounds = lb.roundCount();
    for (const n of confirmed()) assert.ok(lb.round(n.toString(16).padStart(16, '0')), `Runde ${n} bestätigt, aber weg`);
    assert.ok(rounds - confirmed().length <= run + 1, 'höchstens die gerade laufende Runde je Abbruch kommt dazu');
    assert.deepEqual(lb.table('poker').map((row) => row.played), [rounds, rounds, rounds], 'Zähler und Runden passen zusammen');
    last = rounds;
  }
  assert.ok(last > 50, `${last} Runden`);
});

test('Echter Server: Nach hartem Abbruch und nach regulärem Beenden steht jede Runde genau einmal in der Bestenliste', async (t) => {
  const dataDir = testDirectory(t, 'lb-server-'), env = { LEADERBOARD_JOURNAL: 'on' };
  let server = await startServer({ env, dataDir });
  t.after(() => server.stop());
  const clients = socketClients(() => server.url); t.after(() => clients.closeAll());
  const played = async () => (await (await fetch(`${server.url}/api/leaderboard?game=viergewinnt`)).json()).rows.map((row) => row.played);
  async function play(total) { // Wer anfängt, füllt Spalte 0 und gewinnt
    const [a, b] = await Promise.all([connected(clients()), connected(clients())]), { code } = await a.ask('create', { game: 'viergewinnt', name: 'Anna' });
    await b.ask('join', { code, name: 'Ben' }); await a.ask('sit'); await b.ask('sit'); assert.ok((await a.ask('start')).ok);
    const order = (await a.ask('drop', { col: 0 })).ok ? [a, b] : [b, a];
    if (order[0] === b) assert.ok((await b.ask('drop', { col: 0 })).ok);
    for (let i = 1; i < 7; i++) assert.ok((await order[i % 2].ask('drop', { col: i % 2 })).ok);
    await until(async () => (await played()).join() === `${total},${total}`, { message: `keine ${total} Runden in der Bestenliste` });
    a.close(); b.close();
  }
  await play(1); await play(2); await play(3);
  assert.equal(readFileSync(active(dataDir), 'utf8').split('\n').length, 4, 'zwei Runden stehen nur im Journal');
  server.process.kill('SIGKILL'); await server.stop({ keepData: true });
  server = await startServer({ env, dataDir });
  assert.match(server.output(), /2 Runden aus dem Journal des letzten Laufs übernommen/);
  assert.deepEqual(await played(), [3, 3]);
  await play(4);
  await server.stop({ keepData: true });
  if (process.platform === 'win32') return; // dort gibt es kein reguläres Beenden per Signal
  assert.equal('journal' in JSON.parse(fullFile(dataDir)), false);
  assert.deepEqual(createLeaderboard(dataDir).table('viergewinnt').map((row) => row.played), [4, 4]);
});
