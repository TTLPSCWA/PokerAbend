// Modulgrenzen des Servers: keine Kreise zwischen Modulen, und nur server/index.js setzt sie zusammen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..'), name = (file) => relative(root, file).replaceAll('\\', '/');
const files = ['server', 'games'].flatMap((folder) => readdirSync(join(root, folder), { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && /\.js$/.test(entry.name) && !/\.(test|spec)\.js$/.test(entry.name)).map((entry) => join(entry.parentPath, entry.name));
/** Datei → alle Dateien, die sie mit import oder export … from einbindet */
const imports = new Map(files.map((file) => [file, [...readFileSync(file, 'utf8').matchAll(/(?:^|[;}])\s*(?:import|export)\s(?:[^'"`;]*?from\s*)?['"](\.[^'"]+)['"]/gm)]
  .map((match) => resolve(dirname(file), match[1])).filter(existsSync)]));

test('kein Modul bindet sich über Umwege selbst ein', () => {
  const done = new Set(), circles = [];
  const visit = (file, path) => {
    if (path.includes(file)) { circles.push([...path.slice(path.indexOf(file)), file].map(name).join(' → ')); return; }
    if (done.has(file)) return;
    for (const next of imports.get(file) || []) visit(next, [...path, file]);
    done.add(file);
  };
  assert.ok([...imports.values()].flat().length > 500, 'Einbindungen werden erkannt');
  for (const file of files) visit(file, []);
  assert.deepEqual(circles, []);
});

test('server/index.js setzt die Module zusammen und wird von keinem gebraucht', () => {
  const users = [...imports].filter(([, targets]) => targets.some((target) => name(target) === 'server/index.js')).map(([file]) => name(file));
  assert.deepEqual(users, []);
});
