// Spielbanner und Umgebungen: vollständig, eigenständig, klein und ohne fremde Inhalte. Regeln: docs/design/BANNER.md
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { GAMES, SINGLEPLAYER_GAMES } from '../games/index.js';

const lies = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const ids = [...Object.keys(GAMES), ...Object.keys(SINGLEPLAYER_GAMES)].sort();
const dateien = (ordner) => readdirSync(new URL(`../public/games/${ordner}/`, import.meta.url)).sort();
function pruefe(pfad, mass, grenze) {
  const svg = lies(pfad);
  assert.ok(svg.startsWith(`<svg xmlns="http://www.w3.org/2000/svg" `) && svg.includes(`viewBox="0 0 ${mass}"`), `${pfad}: Maße ${mass}`);
  assert.ok(Buffer.byteLength(svg) <= grenze, `${pfad}: höchstens ${grenze / 1024} KB`);
  assert.doesNotMatch(svg, /<(text|script|foreignObject|image|style|filter|linearGradient|radialGradient|animate)|href="(?!#)|url\((?!#)|\bon\w+=|NaN|undefined/i, `${pfad}: nur Flächen und Linien`);
  return svg;
}

test('jedes Spiel hat ein eigenes Banner', () => {
  assert.deepEqual(dateien('banners'), ids.map((id) => id + '.svg').sort());
  const bilder = ids.map((id) => pruefe(`public/games/banners/${id}.svg`, '640 360', 40 * 1024));
  assert.equal(new Set(bilder).size, ids.length, 'kein Bild doppelt');
});

test('Umgebungen: Liste der Oberfläche und Dateien stimmen überein', () => {
  const liste = lies('public/game-design.js').match(/const orte = new Set\('([^']+)'/)[1].split(' ').sort();
  assert.equal(new Set(liste).size, liste.length);
  assert.deepEqual(liste.filter((id) => !ids.includes(id)), []);
  assert.deepEqual(dateien('orte').filter((n) => !n.endsWith('-feld.svg')), liste.map((id) => id + '.svg').sort());
  for (const datei of dateien('orte')) {
    const feld = datei.endsWith('-feld.svg');
    if (feld) assert.ok(liste.includes(datei.slice(0, -9)), datei);
    pruefe('public/games/orte/' + datei, feld ? '900 600' : '1600 1000', 40 * 1024);
  }
  // Arenaspiele laden immer auch ihren Boden
  for (const id of liste.filter((name) => existsSync(new URL(`../public/games/${name}/${name}.js`, import.meta.url)))) if (/(realtime|partyArena|expedition|workshop|challenge|arcade)Game\(/.test(lies(`public/games/${id}/${id}.js`))) assert.ok(dateien('orte').includes(id + '-feld.svg'), id + ': Boden fehlt');
});

test('Bilder und Bestandsübersicht passen zu ihren Quellen', () => {
  for (const skript of ['banner/bauen.mjs', 'build-design-bestand.mjs']) execFileSync(process.execPath, [`scripts/${skript}`, '--check'], { cwd: new URL('../', import.meta.url), stdio: 'pipe' });
  const bestand = JSON.parse(lies('docs/design/design-bestand.json')).spiele;
  assert.deepEqual(bestand.map((s) => s.id).sort(), ids);
});
