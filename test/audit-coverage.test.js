
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findingSummary } from '../scripts/audit-coverage.mjs';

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
