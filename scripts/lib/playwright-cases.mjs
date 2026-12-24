// Liest den JSON-Bericht von Playwright als flache Liste. Jeder Test zählt einmal, egal wie viele Versuche er brauchte.
const STATUS = { expected: 'passed', unexpected: 'failed', flaky: 'retried', skipped: 'skipped' };
const plain = (text) => text.replace(/\u001b\[[0-9;]*m/g, '');

/** { project, file, title, label, status: passed | retried | failed | skipped, seconds, error, reason, slow } je Test */
export function readCases(report) {
  const cases = [];
  (function walk(suites, path) {
    for (const suite of suites || []) {
      const here = suite.title === suite.file ? path : [...path, suite.title];
      for (const spec of suite.specs || []) for (const t of spec.tests || []) {
        const title = [...here, spec.title].filter(Boolean).join(' › '), results = t.results || [];
        const text = (stream) => results.flatMap((r) => r[stream] || []).map((chunk) => chunk.text || '').join('');
        cases.push({
          project: t.projectName, file: spec.file, title, label: `${t.projectName} › ${spec.file}:${spec.line} › ${title}`,
          status: STATUS[t.status] || t.status, seconds: results.reduce((sum, r) => sum + (r.duration || 0), 0) / 1000,
          error: plain(results.find((r) => r.error)?.error?.message || ''), reason: t.annotations?.find((a) => a.type === 'skip')?.description || '',
          slow: text('stdout').split('\n').filter((line) => line.startsWith('[langsam] ')).map((line) => line.slice('[langsam] '.length)),
        });
      }
      walk(suite.suites, here);
    }
  })(report?.suites, []);
  return cases;
}
