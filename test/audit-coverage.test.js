
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { fileHash, findingSummary, reviewQueue, sameContent } from '../scripts/audit-coverage.mjs';

const path = 'test/ui/example.spec.js';
const text = 'Kopie eines Quittungshelfers; Feste Wartezeit nach der Aktion';

function fixture(...entries) {
  return {
    files: { [path]: { status: 'refactoring-erforderlich', findings: [text] } },
    findingRegister: Object.fromEntries(entries.map(([source, legacyReview], i) => [
      'QC-F-' + String(i + 1).padStart(3, '0'),
      {
        files: [path], cause: 'Testaufbau', description: 'Erhalt der ursprünglichen Prüfhinweise',
        measure: 'T-02', priority: 'mittel', risk: 'niedrig', status: 'offen',
        sources: [source], remaining: ['Prüfen'], legacyReview,
      },
    ])),
  };
}

test('Teilzuordnungen erhalten unbearbeitete Altbefunde und trennen Prüfnachweis von Zuordnung', () => {
  const acknowledgement = { path, text, excerpt: 'Kopie eines Quittungshelfers' };
  const wait = { path, text, excerpt: 'Feste Wartezeit nach der Aktion' };
  const partial = findingSummary(fixture([acknowledgement, 'delta-erneut-pruefen']));
  assert.equal(partial.unclassifiedLegacyEntries, 1);
  assert.deepEqual(partial.openFileCoverage, { total: 1, linked: 1, verified: 0 });

  const complete = findingSummary(fixture(
    [acknowledgement, 'delta-erneut-pruefen'], [wait, 'quelltext-bestaetigt'],
  ));
  assert.equal(complete.unclassifiedLegacyEntries, 0);
  assert.deepEqual(complete.openFileCoverage, { total: 1, linked: 1, verified: 1 });
  assert.deepEqual(complete.pendingGroups['T-02'], { findings: 2, files: 1 });
});

test('Vollständige Altverweise bleiben gültig und fremde Teiltexte werden erkannt', () => {
  assert.equal(findingSummary(fixture([{ path, text }, 'originaldatei-unveraendert'])).unclassifiedLegacyEntries, 0);
  assert.throws(() => findingSummary(fixture([{ path, text, excerpt: 'Erfunden' }])), /Unbekannter Ursprungsbefund/);
});

test('Review queue keeps source evidence, filters by measure and reads a shared file only once', () => {
  const source = { path, text };
  const matrix = fixture([source, 'originaldatei-unveraendert'], [source, 'delta-erneut-pruefen']);
  matrix.files[path].sha256 = createHash('sha256').update('let ready = false;\n').digest('hex');
  matrix.files[path].checkedCommit = '123abcd';
  let reads = 0;
  const report = reviewQueue(matrix, { measure: 'T-02' }, () => {
    reads++;
    return 'let ready = false;\r\n';
  });
  assert.equal(reads, 1);
  assert.deepEqual(report.findings[0].sources, [source]);
  assert.equal(report.findings[1].review, 'delta-erneut-pruefen');
  assert.deepEqual(report.files[path], { hashStatus: 'matching', checkedCommit: '123abcd' });
  assert.equal(reviewQueue(matrix, {}, () => 'let ready = true;').files[path].hashStatus, 'different');
  assert.deepEqual(reviewQueue(matrix, { measure: 'QC-07' }), { findings: [], files: {} });
});

test('Prüfsummen hängen nicht von den Zeilenenden der Arbeitskopie ab', () => {
  const hash = (value) => createHash('sha256').update(value).digest('hex');
  const linux = 'eins\nzwei\n', windows = 'eins\r\nzwei\r\n';
  assert.equal(fileHash(windows), hash(linux));
  for (const stored of [hash(linux), hash(windows)]) for (const current of [linux, windows]) assert.equal(sameContent(stored, current), true);
  assert.equal(sameContent(hash(linux), 'eins\nzwo\n'), false);
  assert.equal(sameContent(hash('eins\r\nzwei\n'), 'eins\r\nzwei\n'), true, 'gemischte Zeilenenden, unverändert');
});
