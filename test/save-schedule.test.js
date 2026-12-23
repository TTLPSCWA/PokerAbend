// QC-07: Zeitplan des Speicherns (server/save-schedule.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaveSchedule } from '../server/save-schedule.js';

/** Zeitplan mit künstlicher Uhr; s.broken = true lässt das Schreiben scheitern */
function schedule(t) {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const s = { writes: 0, failures: [], broken: false, wait: (ms) => t.mock.timers.tick(ms) };
  return Object.assign(s, createSaveSchedule({ write() { if (s.broken) throw new Error('Platte voll'); s.writes++; }, onFailure: (error) => s.failures.push(error.message) }));
}

test('Änderungen kurz hintereinander werden ein Schreibvorgang, der erst nach der letzten beginnt', (t) => {
  const s = schedule(t);
  s.soon(); s.wait(200); s.soon(); s.wait(299);
  assert.equal(s.writes, 0);
  s.wait(1);
  assert.equal(s.writes, 1);
  s.wait(60_000);
  assert.equal(s.writes, 1, 'ohne neue Änderung wird nicht geschrieben');
});

test('sofort schreiben erledigt auch eine vorgemerkte Änderung', (t) => {
  const s = schedule(t);
  s.soon();
  s.now();
  s.wait(1000);
  assert.equal(s.writes, 1);
});

test('nach einem Fehler: eine Meldung, neuer Versuch alle 2 Sekunden, auch wenn weiter gespielt wird', (t) => {
  const s = schedule(t);
  s.broken = true;
  assert.throws(() => s.now(), /Platte voll/, 'wer sofort speichern will, erfährt vom Fehler');
  for (let i = 0; i < 3; i++) { s.soon(); s.wait(1999); s.soon(); s.wait(1); } // Änderungen verschieben den neuen Versuch nicht
  assert.deepEqual([s.writes, s.failures], [0, ['Platte voll']]);
  s.broken = false;
  s.wait(1999);
  assert.equal(s.writes, 0);
  s.wait(1);
  assert.equal(s.writes, 1);
  s.soon(); s.wait(300);
  assert.equal(s.writes, 2, 'danach gilt wieder der normale Abstand');
  s.broken = true;
  assert.throws(() => s.now());
  assert.equal(s.failures.length, 2, 'eine neue Störung wird wieder gemeldet');
});

test('beim Beenden wird nach einem Fehler nichts mehr geplant', (t) => {
  const s = schedule(t);
  s.broken = true;
  s.close();
  assert.throws(() => s.now());
  s.broken = false;
  s.wait(60_000);
  assert.equal(s.writes, 0);
});
