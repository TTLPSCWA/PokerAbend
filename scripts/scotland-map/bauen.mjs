// Baut den Stadtplan von Scotland Yard: das Bild public/games/scotland-yard/city-map.svg und die Linien im Client (Block KARTENDATEN in scotland-yard.js).
// Aufruf: node scripts/scotland-map/bauen.mjs   ·   mit --check wird nur geprüft, ob beides zum Generator passt.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { hypot } from './rechnen.mjs';
import { ST, ORTE, W, H, len, sub } from './geometrie.mjs';
import { LINIEN } from './linien.mjs';
import { karte } from './zeichnen.mjs';

const SPIEL = new URL('../../public/games/scotland-yard/', import.meta.url), KURZ = { taxi: 't', bus: 'b', underground: 'u', ferry: 'f' };
const NAMEN = { gericht: ['Stadtgericht', 'City Court'], palmenhaus: ['Palmenhaus', 'Palm House'], bahnhof: ['Hauptbahnhof', 'Central Station'], museum: ['Stadtmuseum', 'City Museum'], halle: ['Landungshalle', 'Landing Hall'], kran: ['Hafenkran', 'Harbour Crane'], altburg: ['Alte Burg', 'Old Castle'],
  rathaus: ['Rathaus', 'City Hall'], theater: ['Rundtheater', 'Round Theatre'], kirche: ['Südkirche', 'South Church'], wasserturm: ['Wasserturm', 'Water Tower'], gasometer: ['Gaswerk', 'Gasworks'], pavillon: ['Pavillon', 'Pavilion'], sternwarte: ['Sternwarte', 'Observatory'] };
const VIERTEL = [['Altburg', 'Old Town', 285, 172], ['Parkviertel', 'Park Quarter', 920, 172], ['Museumsufer', 'Museum Bank', 735, 288], ['Osthafen', 'East Docks', 1030, 690], ['Westend', 'West End', 160, 660], ['Südstadt', 'South Side', 560, 740]];

// Eine Figur steht neben ihrer Station, dort, wo die wenigsten Linien ankommen, am liebsten oberhalb. Der Winkel hängt nur von der Station ab.
function platzDerFigur([x0, y0], nr) {
  const richtungen = LINIEN.filter((e) => e.a === nr || e.b === nr).map((e) => { const l = e.a === nr ? e.l : [...e.l].reverse(), p = l.find((q) => len(sub(q, [x0, y0])) > 30) || l.at(-1); return Math.atan2(p[1] - y0, p[0] - x0); });
  let best = null;
  for (let grad = 0; grad < 360; grad += 10) {
    const a = grad * Math.PI / 180, x = x0 + Math.cos(a) * 40, y = y0 + Math.sin(a) * 40, luft = Math.min(1, ...richtungen.map((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))));
    let wert = Math.min(.75, luft) * 10 - Math.sin(a) * 2.2 + Math.abs(Math.cos(a)) * .4;
    if (ST.some((q, j) => j !== nr - 1 && hypot(q[0] - x, q[1] - y) < 34)) wert -= 6;
    if (x < 30 || x > W - 30 || y < 30) wert -= 6;
    if (!best || wert > best.wert) best = { wert, grad };
  }
  return best.grad;
}
const figur = ST.map((s, i) => platzDerFigur(s, i + 1));
// Ortsnamen bleiben nah an ihrem Ort und liegen nie unter einer Station oder Figur. k ist der kleinste Maßstab, bei dem der Name erscheint (Client, fit):
// Schrift und Stationen wachsen langsamer als der Plan, dort sind sie im Verhältnis am größten.
const figuren = ST.map(([x, y], n) => [x + Math.cos(figur[n] * Math.PI / 180), y + Math.sin(figur[n] * Math.PI / 180)]);
const punkte = LINIEN.flatMap((e) => e.l), kaesten = Object.values(ORTE).map((o) => o.frei), belegt = [];
function platzDesNamens([de, en, x0, y0], k, schrift, weit, eigen) {
  const px = Math.sqrt(k) * 1.14 / k * schrift, d = Math.max(27, 38 * Math.sqrt(k)) / k, b = Math.max(de.length, en.length) * px * .54 / 2 + 2, oben = px * .8, unten = px * .28;
  let best = null;
  for (let x = Math.round(x0 - weit); x <= x0 + weit; x += 3) for (let y = Math.round(y0 - weit); y <= y0 + weit; y += 3) {
    if (x - b < 14 || x + b > W - 14 || y - oben < 14 || y + unten > H - 14) continue;
    const trifft = (cx, cy, rx, ry) => Math.abs(cx - x) < b + rx && cy > y - oben - ry && cy < y + unten + ry;
    let wert = hypot(x - x0, (y - y0) * 1.2) * .12;
    for (const [sx, sy] of ST) if (trifft(sx, sy, d / 2 + 5 / k, d / 2 + 5 / k)) wert += 200;
    figuren.forEach(([fx, fy], n) => { if (trifft(ST[n][0] + (fx - ST[n][0]) * d * .98, ST[n][1] + (fy - ST[n][1]) * d * 1.02, d * .5, d * .56)) wert += 90; });
    for (const [bx, by, bb, bo, bu] of belegt) if (Math.abs(bx - x) < b + bb + 6 && y + unten > by - bo - 4 && y - oben < by + bu + 4) wert += 150;
    for (const p of punkte) if (trifft(p[0], p[1], 2, 2)) wert += .5;
    for (const o of kaesten) { const breit = Math.min(x + b, o[2]) - Math.max(x - b, o[0]), hoch = Math.min(y + unten, o[3]) - Math.max(y - oben, o[1]); if (breit > 0 && hoch > 0) wert += (o === eigen ? 4 : 12) + breit * hoch / 60; }
    if (!best || wert < best.wert) best = { wert, x, y };
  }
  if (best.wert >= 90) throw new Error('Kein freier Platz für den Namen ' + de);
  belegt.push([best.x, best.y, b, oben, unten]);
  return [de, en, best.x, best.y];
}
const viertel = VIERTEL.map((v) => platzDesNamens(v, .6, 17, 130));
const orte = Object.entries(ORTE).map(([k, { frei }]) => platzDesNamens([...NAMEN[k], (frei[0] + frei[2]) / 2, frei[3] + 13], 1.02, 14, 75, frei));
const daten = `  const lines = ${JSON.stringify(Object.fromEntries(LINIEN.map((e) => [KURZ[e.mode] + e.a + '-' + e.b, e.d])))};\n  const pieceAngle = [${figur}];\n  const quarters = ${JSON.stringify(viertel)};\n  const landmarks = ${JSON.stringify(orte)};\n`;
const lies = (name) => readFileSync(new URL(name, SPIEL), 'utf8').replaceAll('\r\n', '\n'); // Git legt unter Windows CRLF ab
const bild = karte(), js = lies('scotland-yard.js'), START = '  // KARTENDATEN: erzeugt mit node scripts/scotland-map/bauen.mjs, nicht von Hand ändern.\n', ENDE = '  // ENDE KARTENDATEN\n';
const von = js.indexOf(START), bis = js.indexOf(ENDE);
if (von < 0 || bis < von) throw new Error('Block KARTENDATEN fehlt in scotland-yard.js');
const neu = js.slice(0, von) + START + daten + js.slice(bis), ziel = new URL('city-map.svg', SPIEL);
if (process.argv.includes('--check')) {
  if (neu !== js || lies('city-map.svg') !== bild) { console.error('Stadtplan passt nicht zum Generator: node scripts/scotland-map/bauen.mjs'); process.exitCode = 1; } else console.log('Stadtplan passt zum Generator.');
} else {
  writeFileSync(ziel, bild); if (neu !== js) writeFileSync(new URL('scotland-yard.js', SPIEL), neu);
  console.log(`${ST.length} Stationen, ${LINIEN.length} Linien, Bild ${Math.round(bild.length / 1024)} KB, gepackt ${Math.round(gzipSync(bild).length / 1024)} KB (${W}×${H})`);
}
