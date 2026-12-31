// Umgebungen und Böden der Expeditions- und Knobelspiele: Lagerhof bei Nacht, Mauerwerk, Frachthof, Werkbank, Mosaiktisch, Setzerei.
// Das Raster von Labyrinth, Kisten, Puzzle und Wörtern hängt vom Raum ab und steht deshalb nicht im Boden, sondern im Spiel (paint).
import { F, an, g, kreis, oval, pfad, recht, reihe, strich, ton, wert, zufall } from './zeichnen.mjs';

const R = Math.round;
// Harter Schatten eines Körpers der Höhe h, der von oben gesehen auf dem Boden steht. Licht von links oben.
const wurf = (x, y, b, h, hoch, staerke = .28) => F([[x + b, y], [x + b + hoch, y + hoch], [x + b + hoch, y + h + hoch], [x + hoch, y + h + hoch], [x, y + h], [x + b, y + h]], '#000', `opacity="${staerke}"`);
// Kasten schräg von oben: Deckel, darunter die Vorderseite.
const kasten = (x, y, b, h, vorn, farbe, schatten = 14) => wurf(x, y, b, h + vorn, schatten) + recht(x, y, b, h, ton(farbe, 1.14)) + recht(x, y + h, b, vorn, ton(farbe, .74));
// Palette oder Holzkiste aus Brettern.
const bretter = (x, y, b, h, n, farbe, vorn = 0) => kasten(x, y, b, h, vorn, farbe) + reihe(n - 1, (i) => strich(`M${R(x + b * (i + 1) / n)} ${y + 2}V${y + h - 2}`, ton(farbe, .72), 3)) + (vorn ? strich(`M${x} ${y + h}H${x + b}`, ton(farbe, 1.3), 3) : '');
const holzkiste = (x, y, b, h, vorn, farbe) => bretter(x, y, b, h, 4, farbe, vorn) + strich(`M${x + 6} ${y + 6}H${x + b - 6}V${y + h - 6}H${x + 6}z`, ton(farbe, .86), 9) + strich(`M${x + 14} ${y + h - 14}L${x + b - 14} ${y + 14}`, ton(farbe, .86), 9);
// Seecontainer von oben mit Sicken.
const container = (x, y, b, h, farbe) => kasten(x, y, b, h, 34, farbe, 22) + reihe(Math.floor(h / 22) - 1, (i) => strich(`M${x + 12} ${y + 22 + i * 22}H${x + b - 12}`, farbe, 7)) + reihe(Math.floor(b / 20) - 1, (i) => strich(`M${x + 20 + i * 20} ${y + h + 6}v22`, ton(farbe, .6), 5)) + [[0, 0], [b - 16, 0], [0, h - 16], [b - 16, h - 16]].map(([a, c]) => recht(x + a, y + c, 16, 16, ton(farbe, .62))).join('');
// Zahnrad mit n Zähnen, von oben, mit Dicke d.
const zahnrad = (x, y, r, n, farbe, dreh = 0, d = 12) => {
  // Zähne als gestrichelter Ring: gleiche Form, ein Bruchteil der Punkte.
  const zaehne = 2 * Math.PI * r * .92 / n, ring = (dx, dy, f, extra = '') => g(kreis(0, 0, r * .87, f) + kreis(0, 0, r * .92, 'none', `stroke="${f}" stroke-width="${R(r * .17)}" stroke-dasharray="${R(zaehne * 50) / 100} ${R(zaehne * 50) / 100}"`), an(x + dx, y + dy, dreh * 360 / n), extra);
  return ring(d + 10, d + 14, '#000', 'opacity=".3"') + ring(0, d, ton(farbe, .55)) + ring(0, 0, farbe) + kreis(x, y, r * .72, ton(farbe, .8)) + kreis(x, y + 3, r * .68, ton(farbe, .5))
    + reihe(5, (i) => { const a = (i / 5 + dreh / n) * Math.PI * 2; return strich(`M${R(x)} ${R(y)}L${R(x + Math.cos(a) * r * .72)} ${R(y + Math.sin(a) * r * .72)}`, farbe, r * .15); }) + kreis(x, y, r * .27, ton(farbe, 1.12)) + kreis(x, y, r * .15, ton(farbe, .5)) + kreis(x - r * .03, y - r * .03, r * .09, ton(farbe, 1.3));
};
const schraube = (x, y, r, farbe, w = 40) => kreis(x + 2, y + 3, r, '#000', 'opacity=".3"') + kreis(x, y, r, farbe) + g(recht(-r * .7, -r * .14, r * 1.4, r * .28, ton(farbe, .5)), an(x, y, w));

export default {
  // Scheinwerfer-Flucht: Lagerhof bei Nacht. Hinter dem Zaun links die Halle, rechts Wachturm und die Straße hinaus.
  'scheinwerfer-flucht': { grund: '#1c2836', bild: () => {
    const Z = zufall(909), dach = '#2f3d52', turm = '#4a3d46';
    const tanne = (x, y, r) => oval(x + r * .5, y + r * .5, r * 1.1, r * .8, '#0f1722') + reihe(3, (i) => { const q = r * (1 - i * .3), n = 9; return F(Array.from({ length: n * 2 }, (_, k) => { const a = k / n * Math.PI + i * .4, m = k % 2 ? .68 : 1; return [x - i * 3 + Math.cos(a) * q * m, y - i * 7 + Math.sin(a) * q * m]; }), ['#1b3337', '#23413f', '#2d5049'][i]); });
    const fass = (x, y, f) => oval(x + 14, y + 40, 36, 20, '#000', 'opacity=".3"') + recht(x - 27, y, 54, 38, ton(f, .7)) + oval(x, y + 38, 27, 14, ton(f, .7)) + strich(`M${x - 27} ${y + 18}q27 14 54 0`, ton(f, .5), 4) + oval(x, y, 27, 14, ton(f, 1.12)) + oval(x, y, 20, 9, ton(f, .84)) + kreis(x + 9, y + 1, 3, ton(f, .5));
    return reihe(80, () => oval(Z(230, 1400), Z(10, 990), Z(2, 5), Z(1.5, 3), '#273648'))
      // Straße zum Tor
      + F([[1240, 440], [1600, 430], [1600, 622], [1240, 612]], '#25323f') + strich('M1240 440 1600 430M1240 612 1600 622', '#3a4857', 6) + reihe(5, (i) => recht(1290 + i * 74, 521, 40, 8, '#5d6660'))
      // Halle
      + F([[232, 110], [286, 164], [286, 700], [40, 700], [0, 640], [232, 640]], '#000', 'opacity=".3"') + recht(0, 60, 232, 480, dach) + recht(0, 60, 104, 480, ton(dach, 1.12)) + reihe(16, (i) => strich(`M0 ${88 + i * 29}H232`, ton(dach, .84), 4)) + recht(96, 56, 16, 488, ton(dach, 1.3)) + recht(228, 60, 10, 484, ton(dach, .66))
      + reihe(2, (i) => recht(140, 160 + i * 190, 58, 76, ton(dach, .55)) + recht(146, 166 + i * 190, 46, 64, '#5b6f86') + strich(`M169 ${166 + i * 190}v64M146 ${198 + i * 190}h46`, ton(dach, .55), 5))
      + recht(0, 540, 232, 112, '#3b3542') + recht(0, 540, 232, 14, '#292532') + recht(30, 572, 104, 80, '#26222e') + reihe(5, (i) => strich(`M34 ${584 + i * 15}H130`, '#4a4454', 5)) + recht(160, 574, 44, 34, '#e9c46f') + strich('M182 574v34M160 591h44', '#3b3542', 5) + F([[158, 652], [208, 652], [236, 724], [152, 724]], '#e9c46f', 'opacity=".2"')
      + fass(66, 742, '#5b6b45') + fass(132, 764, '#7a4b3a') + fass(84, 800, '#5b6b45') + holzkiste(170, 806, 84, 66, 34, '#5e5044') + holzkiste(34, 892, 92, 60, 30, '#5e5044')
      + tanne(290, 40, 62) + tanne(400, 975, 58) + tanne(1330, 40, 70) + tanne(1440, 80, 56) + tanne(1560, 40, 76) + tanne(1330, 960, 72) + tanne(1580, 930, 84) + tanne(1180, 990, 46) + tanne(270, 975, 40)
      // Wachturm: Beine, Kanzel, Dach
      + F([[1580, 880], [1600, 880], [1600, 760], [1500, 700]], '#000', 'opacity=".28"') + strich('M1462 730V884M1572 730V884', '#2c2430', 13) + strich('M1462 750 1572 830M1572 750 1462 830', '#2c2430', 7) + recht(1440, 682, 154, 66, ton(turm, .8)) + recht(1440, 682, 154, 10, ton(turm, 1.25)) + reihe(6, (i) => strich(`M${1464 + i * 25} 698v46`, ton(turm, .62), 4)) + recht(1454, 640, 126, 44, '#17202c') + recht(1454, 640, 8, 44, turm) + recht(1514, 640, 8, 44, turm) + recht(1572, 640, 8, 44, ton(turm, .7)) + recht(1468, 652, 34, 32, '#e9c46f') + kreis(1486, 664, 8, '#17202c') + recht(1476, 671, 20, 13, '#17202c') + F([[1428, 644], [1516, 590], [1606, 644]], ton(turm, 1.2)) + F([[1516, 590], [1606, 644], [1516, 644]], ton(turm, .82))
      + strich('M1396 652V800', '#141c27', 7) + strich('M1396 654q-2-14-22-14', '#141c27', 7) + oval(1370, 645, 14, 7, '#e9c46f');
  }, feld: { bild: () => {
    const Z = zufall(1717), a = '#263545', draht = '#5d7188';
    const pfosten = (x, y) => F([[x + 5, y + 3], [x + 19, y + 13], [x + 14, y + 17], [x, y + 7]], '#000', 'opacity=".34"') + recht(x - 5, y - 6, 10, 12, '#7b8ca1') + recht(x - 5, y + 2, 10, 5, '#46566a');
    let platten = '';
    for (let y = 8, i = 0; y < 590; i++) { const h = [118, 104, 126, 112, 124][i]; for (let x = 8; x < 880;) { const b = Math.min(892 - x, Z(120, 210)), rest = 892 - x - b < 60 ? 892 - x : b; platten += recht(x + 2, y + 2, rest - 4, h - 4, ton(a, Z(.93, 1.06)), 3); x += rest; } y += h; }
    return recht(8, 8, 884, 584, '#1b2735') + platten
      + strich('M180 60l22 30-6 26 24 22M640 470l-26 20 4 30-18 24M330 420l26 12 10 28', '#1b2735', 3)
      + [[262, 512], [700, 74]].map(([x, y]) => kreis(x, y, 23, '#1b2735') + kreis(x, y, 19, '#33455a') + strich(`M${x - 11} ${y - 7}h22M${x - 14} ${y}h28M${x - 11} ${y + 7}h22`, '#1b2735', 3)).join('')
      + reihe(16, () => { const x = Z(30, 860), y = Z(30, 570); return strich(`M${R(x)} ${R(y)}l-4-9M${R(x)} ${R(y)}l1-11M${R(x)} ${R(y)}l6-8`, '#38543f', 2.5); })
      // Torplatz rechts: Kreis = Ausgangszone des Servers
      + F([[784, 248], [892, 248], [892, 352], [784, 352]], '#2d3d4d') + reihe(4, (i) => F([[868, 252 + i * 26], [892, 252 + i * 26], [892, 264 + i * 26], [868, 264 + i * 26]], '#a98f4a')) + kreis(830, 300, 38, '#35564b') + kreis(830, 300, 38, 'none', 'stroke="#8fc3a4" stroke-width="4" stroke-dasharray="14 8"')
      // Zaun ringsum, Lücke am Tor
      + strich('M8 8H892M8 592H892M8 8V592M892 8V240M892 360V592', '#121b26', 7) + strich('M8 5H892M8 589H892M5 8V592M889 8V240M889 360V592', draht, 2.5) + strich('M8 11H892M8 595H892M11 8V592M895 8V240M895 360V592', '#3f5065', 2)
      + reihe(10, (i) => pfosten(10 + i * 97.7, 9) + pfosten(10 + i * 97.7, 588)) + [108, 204, 300, 396, 492].map((y) => pfosten(9, y)).join('') + [80, 160, 440, 516].map((y) => pfosten(890, y)).join('')
      + [236, 358].map((y) => F([[898, y + 4], [900, y + 26], [884, y + 24], [876, y + 14]], '#000', 'opacity=".3"') + recht(872, y - 10, 24, 22, '#8794a5', 2) + recht(872, y + 6, 24, 9, '#4c5a6c')).join('')
      // Mast des Scheinwerfers
      + F([[462, 14], [486, 34], [474, 38], [446, 18]], '#000', 'opacity=".34"') + recht(434, 0, 32, 20, '#5b6779', 3) + recht(434, 14, 32, 8, '#39434f') + kreis(450, 10, 7, '#39434f');
  } } },

  // Labyrinth-Chaos: Maschinenhalle. Zahnräder und Schienen am Rand bewegen die Mauern.
  'labyrinth-chaos': { grund: '#2a383d', bild: () => {
    const p = '#2a383d', messing = '#a07f45', stahl = '#70858c', stein = '#a9a48f';
    const schiene = (y, x0, x1) => recht(x0, y, x1 - x0, 46, '#1f2b30') + reihe(Math.floor((x1 - x0) / 38), (i) => recht(x0 + 8 + i * 38, y - 5, 14, 56, '#4a4034')) + strich(`M${x0} ${y + 9}H${x1}M${x0} ${y + 37}H${x1}`, '#8c9ca1', 5) + strich(`M${x0} ${y + 13}H${x1}M${x0} ${y + 41}H${x1}`, '#4d5d63', 4);
    const block = (x, y, b, h) => wurf(x, y, b, h + 26, 16) + recht(x, y + h, b, 26, ton(stein, .62)) + strich(`M${R(x + b * .4)} ${y + h}v26`, ton(stein, .5), 3) + recht(x, y, b, h, stein) + F([[x, y], [x + b, y], [x + b - 9, y + 9], [x + 9, y + 9], [x + 9, y + h - 9], [x, y + h]], ton(stein, 1.3)) + strich(`M${R(x + b * .3)} ${y + 22}l12 12-4 12`, ton(stein, .8), 3);
    const platte = (x, y, b, h, t) => recht(x + 3, y + 3, b - 6, h - 6, ton(p, t)) + [[14, 14], [b - 14, 14], [14, h - 14], [b - 14, h - 14]].map(([u, v]) => kreis(x + u, y + v, 4, ton(p, 1.22))).join('');
    return reihe(8, (i) => reihe(5, (j) => platte(i * 200, j * 200, 200, 200, [1.05, .94, 1, 1.08, .97][(i * 2 + j * 3) % 5])))
      + schiene(236, 0, 420) + schiene(748, 0, 420) + schiene(604, 1180, 1600) + schiene(196, 1180, 1600)
      + zahnrad(92, 440, 128, 16, messing) + zahnrad(236, 590, 78, 10, stahl, .3) + zahnrad(60, 640, 62, 8, messing, .2)
      + block(214, 214, 70, 78) + block(26, 214, 84, 78) + block(150, 726, 118, 78) + block(24, 890, 96, 72)
      + zahnrad(1512, 440, 116, 14, stahl, .1) + zahnrad(1376, 482, 34, 6, messing, .3, 8) + zahnrad(1500, 790, 136, 16, messing, .25) + zahnrad(1350, 860, 62, 8, stahl, .1)
      + block(1322, 582, 86, 78) + block(1540, 174, 60, 78) + block(1330, 174, 74, 78)
      // Kette und Hebel
      + reihe(13, (i) => strich(`M${430 + i * 58} 946h30`, '#8c9ca1', 13) + strich(`M${434 + i * 58} 946h22`, p, 5) + strich(`M${462 + i * 58} 946h24`, '#5f7076', 7))
      + zahnrad(1230, 946, 56, 8, messing) + zahnrad(360, 946, 56, 8, messing, .4) + strich('M300 60h1000', '#1f2b30', 26) + strich('M300 54h1000', '#5f7076', 14) + strich('M300 50h1000', '#8c9ca1', 4) + reihe(7, (i) => recht(340 + i * 150, 38, 22, 36, messing, 3) + recht(340 + i * 150, 62, 22, 12, ton(messing, .6), 3));
  }, feld: { bild: () => {
    const Z = zufall(313), f = '#3d4e53', wand = '#c6bfa6'; let platten = '';
    // Bruchsteinpflaster ohne Raster: Reihen und Fugen passen absichtlich zu keiner Feldgröße.
    for (let y = 0; y < 600;) { const h = Z(46, 74); for (let x = -Z(0, 60); x < 900;) { const b = Z(50, 124), q = () => Z(-5, 5); platten += F([[x + 3 + q(), y + 3 + q()], [x + b - 3 + q(), y + 3 + q()], [x + b - 3 + q(), y + h - 3 + q()], [x + 3 + q(), y + h - 3 + q()]], ton(f, Z(.93, 1.05))); x += b; } y += h; }
    return recht(0, 0, 900, 600, ton(f, .86)) + platten
      + F([[0, 0], [900, 0], [900, 7], [7, 7], [7, 600], [0, 600]], ton(wand, 1.12)) + F([[7, 7], [893, 7], [893, 22], [14, 22], [14, 593], [7, 593]], '#000', 'opacity=".34"') + recht(7, 7, 886, 9, ton(wand, .55)) + F([[893, 7], [900, 0], [900, 600], [0, 600], [7, 593], [893, 593]], wand)
      + reihe(14, (i) => strich(`M${40 + i * 63} 0v7M${20 + i * 63} 593v7`, ton(wand, .74), 2)) + reihe(9, (i) => strich(`M0 ${46 + i * 63}h7M893 ${30 + i * 63}h7`, ton(wand, .74), 2));
  } } },

  // Kistenchaos: Frachthof aus Beton mit Containern, Stapler, Paletten und gelben Bodenmarken.
  kistenchaos: { grund: '#646e70', bild: () => {
    const Z = zufall(55), b = '#646e70', gelb = '#d8a63a';
    const stapler = (x, y) => g(F([[62, -40], [90, -22], [90, 110], [-30, 110], [-48, 88], [62, 88]], '#000', 'opacity=".28"') + recht(-34, -150, 14, 96, '#3b4144') + recht(20, -150, 14, 96, '#3b4144') + recht(-34, -150, 5, 96, '#7b8589') + recht(20, -150, 5, 96, '#7b8589') + recht(-54, -60, 108, 16, '#2a3033') + recht(-62, -34, 16, 40, '#1e2224', 4) + recht(46, -34, 16, 40, '#1e2224', 4) + recht(-60, 48, 16, 36, '#1e2224', 4) + recht(44, 48, 16, 36, '#1e2224', 4) + recht(-50, -44, 100, 132, gelb, 8) + recht(-50, -44, 100, 22, ton(gelb, 1.3), 6) + recht(-40, 52, 80, 34, ton(gelb, .66), 8) + recht(-38, -14, 76, 60, '#2d3437', 5) + kreis(0, 20, 18, '#4b5559') + recht(-15, 26, 30, 14, '#59646a', 5) + strich('M-38-14 38 46M38-14-38 46', ton(gelb, .8), 5), an(x, y, 24));
    const palette = (x, y, w) => g(kasten(-60, -46, 120, 92, 12, '#a98657', 10) + reihe(5, (i) => recht(-60, -46 + i * 20, 120, 13, ['#c09a66', '#b38f5d'][i % 2])) + strich('M-50-46v92M0-46v92M50-46v92', '#8a6b43', 3), an(x, y, w));
    return reihe(5, (i) => reihe(3, (j) => recht(i * 320 + 3, j * 334 + 3, 314, 328, ton(b, [1, .97, 1.03][(i + j * 2) % 3])))) + reihe(26, () => oval(Z(250, 1350), Z(20, 980), Z(8, 34), Z(4, 14), ton(b, .93)))
      + strich('M292 0V1000M1308 0V1000', gelb, 12) + strich('M292 180v60M292 560v40M1308 330v44M1308 720v60', b, 13)
      + reihe(9, (i) => F([[1308, 700 + i * 36], [1600, 560 + i * 36], [1600, 576 + i * 36], [1308, 716 + i * 36]], gelb, 'opacity=".55"'))
      + container(0, 96, 118, 320, '#a5483a') + container(142, 40, 112, 264, '#3c6f8a') + container(-30, 470, 130, 200, '#4f7a58')
      + stapler(196, 792) + holzkiste(142, 604, 78, 64, 24, '#b98a55') + holzkiste(40, 900, 96, 70, 28, '#a87c4a')
      + palette(1396, 216, 4) + holzkiste(1500, 130, 90, 76, 30, '#b98a55') + holzkiste(1530, 260, 70, 60, 24, '#a87c4a')
      + container(1474, 420, 126, 300, '#c07a35') + palette(1392, 846, -8) + holzkiste(1352, 800, 74, 58, 26, '#b98a55') + holzkiste(1504, 838, 100, 78, 34, '#a87c4a')
      + reihe(16, (i) => F([[420 + i * 48, 902], [444 + i * 48, 902], [432 + i * 48, 926], [408 + i * 48, 926]], i % 2 ? gelb : '#3b4144')) + strich('M404 930H1168', '#454e50', 6)
      + [[352, 60], [352, 940], [1250, 940], [1250, 60]].map(([x, y]) => F([[x + 14, y + 6], [x + 34, y + 24], [x + 6, y + 30]], '#000', 'opacity=".28"') + kreis(x, y, 23, '#8f3d24') + kreis(x, y - 3, 20, '#d4603a') + kreis(x, y - 6, 13, '#f1e6d2') + kreis(x, y - 8, 7, '#d4603a')).join('');
  }, feld: { bild: () => {
    const Z = zufall(88), b = '#727c7d', gelb = '#d8a63a';
    return recht(0, 0, 900, 600, b) + reihe(18, () => oval(Z(40, 860), Z(40, 560), Z(16, 60), Z(8, 24), ton(b, Z(.94, 1.04))))
      + strich('M60 420C220 380 300 470 470 430S760 330 850 380M70 446C230 406 310 496 480 456S770 356 856 406', ton(b, .92), 9) + strich('M520 60l26 30-8 24 30 26M150 150l-22 26 10 20', ton(b, .82), 3)
      // Schrammbord ringsum
      + F([[0, 0], [900, 0], [900, 6], [6, 6], [6, 600], [0, 600]], ton(gelb, 1.25)) + F([[6, 6], [894, 6], [894, 14], [14, 14], [14, 594], [6, 594]], '#000', 'opacity=".26"') + F([[900, 0], [900, 600], [0, 600], [6, 594], [894, 594], [894, 6]], gelb)
      + reihe(15, (i) => recht(18 + i * 60, 0, 28, 6, '#33393b') + recht(18 + i * 60, 594, 28, 6, '#33393b')) + reihe(10, (i) => recht(0, 16 + i * 60, 6, 28, '#33393b') + recht(894, 16 + i * 60, 6, 28, '#33393b'));
  } } },

  // Gummiband: Werkbank mit Schraubstock, Schere, Zange und einem Ball aus Gummibändern.
  'gummiband-challenge': { grund: '#b88f5e', bild: () => {
    const Z = zufall(404), h = '#b88f5e', eisen = '#3f6478', farben = ['#c8503c', '#3f86a0', '#e0b13e', '#5f9458', '#d98a7a'];
    const ball = (x, y, r) => oval(x + r * .35, y + r * .5, r * 1.05, r * .8, '#000', 'opacity=".28"') + kreis(x, y, r, '#8f3a2c') + g(reihe(11, (i) => { const w = i * 47, k = r * [.96, .5, .8, .24, .68][i % 5]; return g(oval(0, 0, r * .97, k, 'none', `stroke="${farben[i % 5]}" stroke-width="${R(r * .11)}"`), `rotate(${w})`); }), an(x, y)) + pfad(`M${x - r * .6} ${y - r * .5}q${r * .3}-${r * .3} ${r * .6}-${r * .2}`, 'none', `stroke="#fff" stroke-opacity=".4" stroke-width="${R(r * .1)}" stroke-linecap="round"`);
    const gummi = (x, y, w, f, a = 46, b = 24) => g(oval(5, 8, a, b, 'none', 'stroke="#000" stroke-opacity=".22" stroke-width="8"') + oval(0, 0, a, b, 'none', `stroke="${f}" stroke-width="8"`) + strich(`M${-a * .8} ${-b * .62}q${a * .4}-${b * .36} ${a * .8}-${b * .38}`, ton(f, 1.45), 3), an(x, y, w));
    return reihe(6, (i) => recht(0, i * 170 - 10, 1600, 166, ton(h, [1.05, .97, 1.02, .95, 1.04, .98][i])) + strich(`M0 ${i * 170 - 12}H1600`, ton(h, .7), 4)) + reihe(34, () => { const x = Z(0, 1500), y = Z(10, 990), l = Z(60, 240); return strich(`M${R(x)} ${R(y)}q${R(l / 2)} ${R(Z(-7, 7))} ${R(l)} 0`, ton(h, .87), 3); }) + [[380, 96], [1260, 905], [700, 940]].map(([x, y]) => oval(x, y, 26, 11, ton(h, .74)) + oval(x, y, 14, 5, ton(h, .56))).join('')
      // Schraubstock links
      + wurf(-20, 330, 214, 176, 26) + recht(-20, 330, 160, 170, eisen, 10) + recht(-20, 330, 160, 20, ton(eisen, 1.35), 8) + recht(-20, 474, 160, 26, ton(eisen, .66), 8) + recht(140, 344, 26, 142, '#8fa0a7') + recht(140, 344, 26, 12, '#c3ced2') + recht(176, 344, 22, 142, '#8fa0a7') + recht(196, 330, 44, 170, ton(eisen, .9), 8) + recht(196, 330, 44, 18, ton(eisen, 1.3), 8) + recht(238, 398, 32, 34, '#79898f') + recht(262, 366, 14, 98, '#5b6a70', 6) + kreis(269, 366, 12, '#a7b4b8') + kreis(269, 464, 12, '#a7b4b8') + kreis(30, 372, 11, ton(eisen, .5)) + kreis(30, 458, 11, ton(eisen, .5)) + recht(166, 380, 10, 70, '#e9ddc2')
      // Schere, Bänder, Schrauben
      + g(g(strich('M0 0 92-74M0 0 104-20', '#000', 17), 'translate(9 13)', 'opacity=".22"') + F([[-6, 8], [104, -92], [112, -84], [12, 14]], '#c9d3d5') + F([[-4, 14], [124, -30], [122, -42], [-8, -4]], '#9fadb1') + g(oval(0, 0, 36, 25, 'none', 'stroke="#c8503c" stroke-width="13"'), an(-74, 40, -18)) + g(oval(0, 0, 36, 25, 'none', 'stroke="#b04433" stroke-width="13"'), an(-44, 100, -58)) + strich('M-40 28 2 4', '#c8503c', 13) + strich('M-22 68 4 8', '#b04433', 13) + kreis(4, 4, 8, '#5b6a70'), an(140, 760, -12, 1.12))
      + gummi(236, 236, 24, '#c8503c') + gummi(84, 218, -30, '#3f86a0', 40, 26) + gummi(262, 618, 60, '#e0b13e', 38, 20) + schraube(60, 600, 14, '#a7b4b8') + schraube(110, 626, 11, '#a7b4b8', 80) + schraube(66, 912, 12, '#a7b4b8', 10) + gummi(226, 920, 8, '#5f9458')
      // Ball, Zange, Bleistift, Zollstock rechts
      + ball(1492, 700, 92) + gummi(1366, 806, -16, '#c8503c') + gummi(1366, 590, 40, '#5f9458', 34, 20) + gummi(1452, 880, 12, '#3f86a0', 44, 22)
      + g(recht(-150, -10, 300, 24, '#000', 0, 'opacity=".22"') + recht(-156, -22, 260, 11, '#e0b13e') + recht(-156, -11, 260, 11, ton('#e0b13e', .78)) + F([[104, -22], [146, -11], [104, 0]], '#ecd3a6') + F([[132, -15], [146, -11], [132, -7]], '#33302c') + recht(-176, -22, 22, 22, '#d98a7a'), an(1508, 520, -68))
      + g(strich('M8 12 20 150M-8 12-30 150', '#000', 26, 'opacity=".2"') + strich('M12 0C40 40 26 100 28 146', '#c8503c', 24) + strich('M-12 0C-40 40-26 100-28 146', ton('#c8503c', .76), 24) + F([[-20, 6], [-16, -72], [-3, -84], [-2, 6]], '#8fa0a7') + F([[20, 6], [16, -72], [3, -84], [2, 6]], '#b9c5c9') + kreis(0, 6, 19, '#5b6a70') + kreis(-2, 3, 9, '#a7b4b8'), an(1560, 250, 28))
      + schraube(1390, 480, 13, '#a7b4b8', 20) + schraube(1348, 452, 11, '#a7b4b8', 70) + gummi(560, 952, 6, '#c8503c', 52, 22) + gummi(980, 944, -14, '#3f86a0', 46, 24) + schraube(760, 958, 12, '#a7b4b8') + schraube(812, 936, 10, '#a7b4b8', 15) + gummi(1120, 50, 20, '#e0b13e') + schraube(420, 40, 12, '#a7b4b8', 60);
  }, feld: { bild: () => {
    const latte = '#e9d3a4', x = (n) => 80 + n * 7.4;
    // Messbrett: Rinne von 0 bis 100, darunter die Skala. Rechts ab 96 die rote Reißgrenze.
    return g(F([[34, 184], [886, 184], [886, 462], [54, 462], [34, 442]], '#000', 'opacity=".26"') + recht(20, 170, 852, 278, ton(latte, .74), 12) + recht(20, 170, 852, 266, latte, 12) + recht(20, 170, 852, 9, ton(latte, 1.4), 5) + strich('M40 192H300M420 196H700M60 424H240M520 420H850', ton(latte, .9), 3)
      + recht(74, 220, 752, 126, ton(latte, .5), 6) + recht(80, 226, 740, 114, '#5d4b39') + recht(80, 226, 740, 12, '#43362a')
      + recht(x(96), 226, x(100) - x(96), 114, '#a63a2c') + reihe(5, (i) => F([[x(96), 246 + i * 22], [x(100), 230 + i * 22], [x(100), 240 + i * 22], [x(96), 256 + i * 22]], '#e8c7a0')) + strich(`M${x(96)} 214V352`, '#a63a2c', 5)
      + reihe(101, (i) => strich(`M${Math.round(x(i) * 10) / 10} 350v${i % 10 ? i % 5 ? 11 : 17 : 26}`, '#4a3728', i % 10 ? 1.6 : 3.4)) + reihe(11, (i) => wert(i * 10, x(i * 10), 397, 23, '#3a2a1e', 1.7))
      + [[42, 194], [850, 194], [42, 422], [854, 424]].map(([a, b], i) => schraube(a, b, 9, '#a7b4b8', i * 50)).join(''), an(0, 30));
  } } },

  // Puzzle-Panik: Mosaiktisch mit Steinchen, Schalen, Zange und Fugenmasse.
  'puzzle-panik': { grund: '#6f8a92', bild: () => {
    const Z = zufall(2024), t = '#6f8a92', f = ['#e8dcc0', '#d2704f', '#2e6f86', '#e0ac49', '#4fa39a', '#24475e', '#c3d8d2'];
    const vorrat = '<defs>' + f.map((c, i) => g(recht(-9, -8, 26, 26, '#000', 0, 'opacity=".25"') + recht(-13, -13, 26, 26, ton(c, .76)) + recht(-13, -13, 22, 22, c) + F([[-13, -13], [9, -13], [-13, 0]], ton(c, 1.35)), '', `id="s${i}"`)).join('') + '</defs>';
    const steinchen = (x, y, w, i) => `<use href="#s${i}" transform="translate(${R(x)} ${R(y)}) rotate(${R(w)})"/>`;
    const haufen = (x, y, rx, ry, n, w) => reihe(n, () => { const a = Z(0, 6.28), m = Math.sqrt(Z(0, 1)); return steinchen(x + Math.cos(a) * rx * m, y + Math.sin(a) * ry * m, Z(0, 90), w[Math.floor(Z(0, w.length))]); });
    const schale = (x, y, r, aussen, w) => oval(x + r * .22, y + r * .28, r * 1.02, r * 1.02, '#000', 'opacity=".25"') + kreis(x, y, r, ton(aussen, .74)) + kreis(x - 3, y - 4, r, aussen) + kreis(x, y, r * .84, ton(aussen, .52)) + haufen(x, y, r * .6, r * .6, 20, w);
    return vorrat + reihe(20, (i) => strich(`M${i * 84 - 20} 0V1000`, ton(t, .95), 3)) + reihe(13, (i) => strich(`M0 ${i * 84 - 20}H1600`, ton(t, .95), 3)) + reihe(30, () => oval(Z(250, 1350), Z(10, 990), Z(4, 22), Z(3, 9), ton(t, 1.09)))
      + schale(112, 246, 104, '#d9cbb0', [2, 5, 4]) + schale(196, 474, 80, '#b9694e', [3, 1]) + schale(74, 668, 92, '#d9cbb0', [0, 6]) + haufen(236, 640, 40, 60, 9, [1, 3, 0, 2])
      // Kelle und Fugenmasse
      + g(recht(-20, 14, 190, 16, '#000', 8, 'opacity=".22"') + F([[-128, 0], [-20, -46], [2, 0], [-20, 46]], '#c5cfd1') + F([[-128, 0], [2, 0], [-20, 46]], '#99a7aa') + strich('M-4 0H44', '#7a878b', 10) + recht(40, -14, 116, 28, '#8a5a3a', 13) + recht(44, -12, 106, 10, ton('#8a5a3a', 1.3), 5), an(176, 850, -28))
      + schale(1506, 292, 96, '#5d7f63', [0, 4, 6]) + haufen(1366, 214, 38, 50, 8, [2, 4, 5])
      // Mosaikzange
      + g(strich('M16 20C60 80 46 150 52 214M-8 20C-50 80-36 150-44 214', '#000', 24, 'opacity=".22"') + strich('M8 0C52 60 38 130 44 194', '#d2704f', 24) + strich('M-8 0C-52 60-38 130-44 194', ton('#d2704f', .76), 24) + kreis(-20, -30, 26, '#8d9a9d') + kreis(20, -30, 26, '#b9c4c6') + kreis(-20, -30, 8, '#5b686b') + kreis(20, -30, 8, '#5b686b') + kreis(0, 4, 16, '#5b686b') + kreis(-2, 1, 7, '#b9c4c6'), an(1476, 510, 22))
      + kreis(1528, 822, 112, '#000', 'opacity=".22"') + kreis(1508, 800, 110, '#44606a') + kreis(1504, 795, 110, '#5b7c88') + kreis(1508, 800, 92, '#364e57') + pfad('M1424 790C1440 740 1500 720 1560 738S1606 830 1560 868 1440 868 1424 790z', '#cfc5b0') + pfad('M1450 790C1466 760 1510 746 1546 762 1510 772 1480 776 1450 790z', '#ece4d3') + haufen(1352, 740, 34, 44, 8, [3, 1, 0])
      + haufen(1340, 940, 40, 24, 7, [2, 4, 0]) + haufen(330, 950, 60, 26, 10, [1, 0, 5]) + haufen(640, 950, 90, 18, 8, [2, 6, 3]) + haufen(1010, 958, 70, 16, 7, [4, 1, 0]) + haufen(420, 40, 40, 16, 5, [3, 5]) + haufen(1180, 46, 60, 16, 6, [4, 0, 1]);
  }, feld: { bild: () => {
    const h = '#9c6b3f';
    // Schiebekasten: schmaler Holzrahmen am Rand, innen der dunkle Kastenboden. Teile und Lücke malt das Spiel.
    return recht(0, 0, 900, 600, h, 8) + recht(13, 13, 874, 574, '#22313a') + F([[13, 13], [887, 13], [887, 25], [25, 25], [25, 587], [13, 587]], '#131d24')
      + F([[4, 0], [896, 0], [887, 13], [13, 13], [13, 587], [0, 596], [0, 4]], ton(h, 1.24)) + F([[900, 4], [900, 596], [896, 600], [4, 600], [13, 587], [887, 587], [887, 13]], ton(h, .76)) + strich('M0 0 13 13M900 0 887 13M0 600 13 587M900 600 887 587', ton(h, .52), 2.5)
      + strich('M60 5H340M420 8H760M80 593H420M560 595H840', h, 2) + reihe(40, (i) => strich(`M${40 + i * 21.4} ${60 + (i * 137) % 480}h14`, '#2b3c46', 2));
  } } },

  // Wortjagd: Setzerei. Grüner Arbeitstisch mit Farbwalze, Bögen, Winkelhaken und losen Lettern.
  wortjagd: { grund: '#35513f', bild: () => {
    const Z = zufall(1450), t = '#35513f', holz = '#8c5f38', blei = '#9aa3a6';
    const bogen = (x, y, w, b, h, n) => g(recht(-b / 2 + 10, -h / 2 + 13, b, h, '#000', 0, 'opacity=".25"') + recht(-b / 2, -h / 2, b, h, '#e9dfc6') + F([[b / 2 - 34, h / 2], [b / 2, h / 2 - 34], [b / 2, h / 2]], t) + F([[b / 2 - 34, h / 2], [b / 2, h / 2 - 34], [b / 2 - 30, h / 2 - 30]], '#c4b795') + recht(-b / 2 + 24, -h / 2 + 24, b * .56, 15, '#3a3630') + reihe(n, (i) => recht(-b / 2 + 24, -h / 2 + 58 + i * 19, (b - 48) * [1, .94, .98, .6][i % 4], 6, '#8d846f')), an(x, y, w));
    const letter = (x, y, w, gr = 40, z = '') => g(recht(-gr * .38 + 6, -gr / 2 + 8, gr * .76, gr * 1.24, '#000', 0, 'opacity=".28"') + recht(-gr * .38, -gr / 2, gr * .76, gr * 1.24, ton(blei, .62)) + recht(-gr * .38, -gr / 2, gr * .76, gr, ton(blei, 1.2)) + (z ? g(wert(z, 0, 0, gr * .56, '#3d4447', 1.9), 'scale(-1 1)') : recht(-gr * .2, -gr * .28, gr * .4, gr * .5, ton(blei, .72))), an(x, y, w));
    const lade = (x, y, b, h, n) => wurf(x, y, b, h, 18) + recht(x, y, b, h, holz) + F([[x, y], [x + b, y], [x + b - 10, y + 10], [x + 10, y + 10], [x + 10, y + h - 10], [x, y + h]], ton(holz, 1.26)) + recht(x + 12, y + 12, b - 24, h - 24, ton(holz, .46)) + reihe(n * 2, (i) => { const bb = (b - 24) / 2, hh = (h - 24) / n, u = x + 12 + (i % 2) * bb, v = y + 12 + Math.floor(i / 2) * hh; return recht(u + 3, v + 3, bb - 6, hh - 6, ton(holz, .58)) + reihe(5, () => g(recht(-6, -9, 12, 18, ton(blei, Z(.8, 1.15))), an(Z(u + 16, u + bb - 14), Z(v + 16, v + hh - 14), Z(-40, 40)))); });
    return reihe(3, (i) => strich(`M0 ${250 + i * 250}H1600`, ton(t, .88), 5)) + reihe(60, () => { const x = Z(0, 1590), y = Z(0, 990); return strich(`M${R(x)} ${R(y)}l${R(Z(6, 18))} ${R(Z(-4, 4))}`, ton(t, 1.07), 2.5); })
      + lade(16, 120, 236, 380, 5)
      // Farbplatte und Walze
      + wurf(24, 560, 226, 250, 14) + recht(24, 560, 226, 250, '#aab5b0') + recht(24, 560, 226, 9, '#dbe2dc') + pfad('M52 612C110 588 190 596 224 616L218 768C160 786 90 780 50 764z', '#23272a') + pfad('M66 632C110 616 160 618 196 628L192 652C150 640 104 642 66 656z', '#3f464a')
      + g(recht(-88, 14, 190, 46, '#000', 8, 'opacity=".3"') + recht(-90, -24, 180, 48, '#2b3033', 12) + recht(-86, -20, 172, 12, '#596268', 6) + strich('M-104 0V46H104V0M0 46V80', '#8b979b', 9) + recht(-14, 76, 28, 104, holz, 12) + recht(-12, 78, 9, 98, ton(holz, 1.3), 4), an(170, 756, -24))
      + letter(52, 902, -12, 46, 'A') + letter(110, 934, 16, 46, 'B') + letter(222, 950, -30, 42, 'K')
      + bogen(1480, 270, 5, 190, 268, 9) + bogen(1444, 552, -7, 200, 236, 8)
      // Winkelhaken mit gesetzter Zeile
      + g(recht(-150, -26, 314, 74, '#000', 0, 'opacity=".28"') + recht(-160, -40, 314, 74, '#7d888b') + recht(-160, -40, 314, 10, '#b9c2c4') + recht(-160, -30, 14, 64, '#b9c2c4') + recht(-146, -26, 290, 46, '#4c5558') + recht(-160, 22, 314, 12, '#b9c2c4') + reihe(9, (i) => recht(-142 + i * 25, -24, 22, 44, ton(blei, i % 3 ? 1.2 : .95)) + recht(-137 + i * 25, -14, 12, 22, '#4c5558')) + recht(88, -34, 16, 60, '#5e696d'), an(1450, 800, -14))
      + letter(1330, 690, 24, 44, 'D') + letter(1360, 900, -14, 44, 'Q') + letter(1540, 924, 34, 44, 'J')
      + letter(470, 950, -8, 44, 'A') + letter(530, 960, 14, 44) + letter(1080, 948, 20, 44, 'K') + letter(1130, 962, -16, 44) + g(recht(-140, -9, 300, 26, '#000', 0, 'opacity=".22"') + recht(-150, -20, 300, 26, '#c9a35c') + recht(-150, -20, 300, 6, ton('#c9a35c', 1.4)) + reihe(24, (i) => strich(`M${-142 + i * 12.4}-14v${i % 4 ? 7 : 13}`, '#5b4322', 2)), an(800, 956, -2)) + bogen(420, 10, -5, 220, 120, 2) + letter(1200, 40, 12, 44, 'B') + letter(1254, 54, -20, 44);
  }, feld: { bild: () => {
    const h = '#8c5f38';
    // Setzkasten bis y 500, darunter die Leiste mit angenommenen Wörtern. Fächer malt das Spiel, denn es gibt 4 × 4 und 5 × 5.
    return recht(0, 0, 900, 500, h) + recht(8, 8, 884, 484, ton(h, .42)) + F([[0, 0], [900, 0], [892, 8], [8, 8], [8, 492], [0, 500]], ton(h, 1.28)) + F([[900, 0], [900, 500], [0, 500], [8, 492], [892, 492], [892, 8]], ton(h, .74)) + strich('M0 0 8 8M900 0 892 8M0 500 8 492M900 500 892 492', ton(h, .5), 2)
      + F([[20, 512], [888, 512], [894, 590], [26, 600]], '#000', 'opacity=".28"') + F([[12, 510], [884, 506], [888, 584], [15, 590]], '#e9dfc6') + F([[12, 510], [884, 506], [884, 509], [12, 514]], '#fbf5e6') + strich('M40 582 860 577', '#c4b795', 2);
  } } },
};
