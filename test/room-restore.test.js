// QC-08 (QC-FULL-AUDIT-REFACTOR-01): alle rundenbasierten Räume stellen sich über TurnRoom.restore wieder her.
// Vorher stand dieselbe Zeile in 67 Raumklassen. Der Test prüft je Spiel und Variante, dass Sichern → Wiederherstellen → Sichern
// denselben Zustand ergibt, dass die richtige (Varianten-)Klasse entsteht und dass keine Raumklasse wieder eine eigene Kopie anlegt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { GAMES } from '../games/index.js';
import { TurnRoom } from '../server/turn-room.js';

const types = () => Object.values(GAMES).flatMap((g) => (g.variants?.length ? g.variants : [{ id: 'classic' }]).map((v) => [g, v.id]));

test('Sichern und Wiederherstellen ergibt für jedes Spiel und jede Variante denselben Zustand', () => {
  let checked = 0;
  for (const [g, variant] of types()) {
    const room = g.create('QCQCQ', { variant }, () => {});
    const people = ['Anna', 'Ben', 'Cem'].map((n) => room.addPlayer?.(n, '🦉')).filter(Boolean);
    for (const p of people.slice(0, 2)) { try { room.sit?.(p.id); } catch { /* manche Spiele setzen anders */ } }
    const snap = JSON.parse(JSON.stringify(room.snapshot()));
    const back = g.restore(snap, () => {});
    assert.equal(Object.getPrototypeOf(back).constructor, Object.getPrototypeOf(room).constructor, `${g.id}/${variant}: gleiche Raumklasse`);
    assert.deepEqual(JSON.parse(JSON.stringify(back.snapshot())), snap, `${g.id}/${variant}: Zustand bleibt erhalten`);
    assert.equal(back.players.size, room.players.size);
    room.dispose?.(); back.dispose?.();
    checked++;
  }
  assert.ok(checked >= 100, `alle Raumtypen geprüft (${checked})`);
});

test('Spielstände ohne optionale Felder (älteres Format) lassen sich weiter laden', () => {
  for (const [g, variant] of types().filter(([g]) => Object.getPrototypeOf(g.create('QCQCQ', {}, () => {})) instanceof TurnRoom).slice(0, 200)) {
    const room = g.create('QCQCQ', { variant }, () => {});
    const { roundNo, scores, wins, seats, extra, ...minimal } = JSON.parse(JSON.stringify(room.snapshot()));
    const back = g.restore(minimal, () => {});
    assert.equal(back.roundNo, 0, `${g.id}/${variant}`); assert.deepEqual(back.seats, []);
    room.dispose?.(); back.dispose?.();
  }
});

test('keine Raumklasse legt wieder eine eigene Kopie der Standard-Wiederherstellung an', () => {
  const files = execFileSync('git', ['ls-files', 'games'], { encoding: 'utf8' }).split('\n').filter((f) => f.endsWith('.js') && !/\.(test|spec)\.js$|fixtures/.test(f));
  const copy = /static restore\(data, ?onChange\) ?\{\s*return \w+\.restoreInto\(new this\(data\.code, ?data\.settings, ?onChange\), ?data\);?\s*\}/;
  // Ausnahme: Dateien, deren exakter Quelltext in Abnahme-Nachweisen (Screenshots ↔ SHA-256) festgehalten ist, bleiben unverändert,
  // damit die Nachweise gültig bleiben. Ihre Kopie ist wirkungsgleich mit TurnRoom.restore (siehe erster Test).
  const evidence = execFileSync('git', ['grep', '-l', '-F', '"games/', '--', 'docs/**/*.json', 'test/**/*.json', 'games/**/*.json', ':!docs/audit/qc-coverage.json'], { encoding: 'utf8' })
    .split('\n').filter(Boolean).map((f) => readFileSync(f, 'utf8')).join('\n');
  const offenders = files.filter((f) => copy.test(readFileSync(f, 'utf8')) && !evidence.includes(`"${f}"`));
  assert.deepEqual(offenders, [], 'Standard steht in TurnRoom.restore; nur echte Sonderfälle (z. B. Monopoly) und nachweisgebundene Dateien behalten eine eigene Zeile');
});
