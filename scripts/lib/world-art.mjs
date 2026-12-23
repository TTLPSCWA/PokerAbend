// Gemeinsame Werkzeuge der Zeichenskripte für die Themenwelten (scripts/build-*-art.mjs): SVG-Hülle, wiederholbarer Zufall, Ausgabe.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const svg = (w, h, body, { defs = '', extra = '' } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"${extra}>${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>\n`;
/** Zufallsfolge aus einem Startwert: gleiche Zahl, gleiches Bild */
export const lcg = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
export const f1 = (n) => +n.toFixed(1);

/** Schreibt { Dateiname: Inhalt } nach public/games/theme-worlds/<world>/ oder in den Ordner, der beim Aufruf angegeben ist. */
export function writeArt(world, files) {
  const out = process.argv[2] ? resolve(process.argv[2]) : join(import.meta.dirname, '..', '..', 'public', 'games', 'theme-worlds', world);
  mkdirSync(out, { recursive: true });
  for (const [name, content] of Object.entries(files)) writeFileSync(join(out, name), content);
  console.log(`${Object.keys(files).length} Dateien in ${out}`);
}
