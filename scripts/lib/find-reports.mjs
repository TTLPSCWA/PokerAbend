// Teilberichte eines Laufs einsammeln: alle Dateien mit diesem Namen unter root, gelesen als JSON. Unlesbare zählen als nicht vorhanden.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export function findReports(root, name) {
  let files = [];
  try { files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile() && entry.name === name).map((entry) => join(entry.parentPath, entry.name)).sort(); } catch { /* Ordner fehlt */ }
  return files.flatMap((file) => { try { return [{ file, data: JSON.parse(readFileSync(file, 'utf8')) }]; } catch { return []; } });
}
