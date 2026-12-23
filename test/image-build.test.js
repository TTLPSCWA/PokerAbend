// Der Image-Bau kopiert je Stufe einzelne Dateien und Ordner. Bindet ein Skript etwas ein, das nicht dabei ist, scheitert der Bau erst in der CI
// und der Server erst beim Start. Hier fällt es vorher auf.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..'), name = (file) => relative(root, file).replaceAll('\\', '/');
const stages = readFileSync(join(root, 'Dockerfile'), 'utf8').split(/^FROM /m).slice(1).map((text) => ({
  stage: text.split('\n')[0].trim(),
  copied: [...text.matchAll(/^COPY (?!--from)(.+)$/gm)].flatMap(([, line]) => line.trim().split(/\s+/).slice(0, -1)).map((entry) => resolve(root, entry)),
}));
const filesIn = (path) => (statSync(path).isDirectory()
  ? readdirSync(path, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name)) : [path]);
/** Testdateien und Browser-Einstellungen liegen mit im Image, laufen dort aber nie */
const runs = (file) => /\.m?js$/.test(file) && !/(?:\.(?:test|spec)|browser-cases|playwright\.config)\.js$/.test(file);
/** Eingebundene eigene Dateien, auch mit import(); Pakete und erst beim Bau erzeugte Dateien zählen nicht */
const importsOf = (file) => [...readFileSync(file, 'utf8').matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.{1,2}\/[^'"]+)['"]/g)].map((match) => resolve(dirname(file), match[1])).filter(existsSync);

test('Dockerfile: jede Stufe enthält alles, was ihr Code einbindet', () => {
  assert.ok(stages.length >= 2 && stages.every(({ copied }) => copied.length), 'Stufen und COPY-Zeilen werden erkannt');
  const missing = [];
  let checked = 0;
  for (const { stage, copied } of stages) {
    const inside = (file) => copied.some((entry) => file === entry || file.startsWith(entry + sep));
    for (const file of copied.flatMap(filesIn).filter(runs)) {
      for (const target of importsOf(file)) { checked++; if (!inside(target)) missing.push(`${stage}: ${name(file)} braucht ${name(target)}`); }
    }
  }
  assert.ok(checked > 1000, `nur ${checked} Einbindungen gefunden`);
  assert.deepEqual(missing, []);
});
