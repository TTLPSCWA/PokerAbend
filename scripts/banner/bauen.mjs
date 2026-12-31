// Schreibt Spielbanner (public/games/banners) und Umgebungen am Tisch (public/games/orte) als SVG.
// Aufruf: node scripts/banner/bauen.mjs [spiel …] · --orte baut nur Umgebungen, --banner nur Banner · --check vergleicht nur.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { banner, feld, ort } from './zeichnen.mjs';

const HIER = new URL('./', import.meta.url), ARTEN = { banner: { ziel: 'banners', rahmen: banner, szenen: {} }, orte: { ziel: 'orte', rahmen: ort, szenen: {} }, feld: { ziel: 'orte', rahmen: feld, szenen: {}, endung: '-feld' } };
for (const datei of readdirSync(HIER).filter((n) => n.endsWith('.mjs') && !['zeichnen.mjs', 'bauen.mjs'].includes(n)).sort()) {
  const { szenen } = ARTEN[datei.startsWith('ort-') ? 'orte' : 'banner'];
  for (const [id, szene] of Object.entries((await import(new URL(datei, HIER))).default)) { if (szenen[id]) throw new Error(`${id} steht zweimal in scripts/banner (${datei})`); szenen[id] = szene; if (szene.feld) ARTEN.feld.szenen[id] = szene.feld; }
}
const pruefen = process.argv.includes('--check'), wahl = process.argv.slice(2).filter((a) => !a.startsWith('--')), nur = Object.keys(ARTEN).filter((a) => process.argv.includes('--' + a));
let falsch = 0;
for (const [art, { ziel, rahmen, szenen, endung = '' }] of Object.entries(ARTEN)) {
  if (nur.length && !nur.includes(art === 'feld' ? 'orte' : art)) continue;
  for (const id of wahl.length ? wahl.filter((w) => szenen[w]) : Object.keys(szenen)) {
    const { grund, bild } = szenen[id], svg = rahmen(bild(), grund) + '\n', datei = new URL(`../../public/games/${ziel}/${id}${endung}.svg`, HIER);
    if (!pruefen) { writeFileSync(datei, svg); console.log(art, id, Math.round(svg.length / 102.4) / 10, 'KB'); continue; }
    let ist = ''; try { ist = readFileSync(datei, 'utf8').replaceAll('\r\n', '\n'); } catch { /* fehlt */ }
    if (ist !== svg) { falsch++; console.error(`${ziel}/${id}${endung}.svg passt nicht zum Generator: node scripts/banner/bauen.mjs ${id}`); }
  }
}
for (const id of wahl) if (!Object.values(ARTEN).some((a) => a.szenen[id])) { console.error('Keine Szene ' + id); falsch++; }
if (pruefen && !falsch) console.log('Bilder passen zum Generator.');
process.exitCode = falsch ? 1 : 0;
