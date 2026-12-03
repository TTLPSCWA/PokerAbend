import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export function testDirectory(t, prefix) {
  const root = realpathSync(tmpdir());
  const directory = mkdtempSync(join(root, prefix));
  assert.equal(dirname(directory), root);
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}
