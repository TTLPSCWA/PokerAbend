// Banner der Brettspiele.
import { F, an, g, iso, kreis, oval, pfad, platte, quader, recht, reihe, schlag, strich, ton, wert, wuerfel, zufall } from './zeichnen.mjs';

// Militärperspektive: Grundriss bleibt winkeltreu und ist um grad gedreht, Höhen stehen senkrecht.
const milit = (ox, oy, grad, mass = 1) => { const c = Math.cos(grad * Math.PI / 180) * mass, s = Math.sin(grad * Math.PI / 180) * mass; return (x, y, z = 0) => [ox + x * c - y * s, oy + x * s + y * c - z * mass]; };
// Haus mit Satteldach, First längs x oder längs y.
const haus = (P, x, y, b, t, h, dach, wand, rot, first = 'x') => {
  const s = h + dach, X = x + b, Y = y + t, mx = x + b / 2, my = y + t / 2;
  const waende = F([P(x, Y), P(X, Y), P(X, Y, h), P(x, Y, h)], wand) + F([P(X, y), P(X, Y), P(X, Y, h), P(X, y, h)], ton(wand, .74));
  return waende + (first === 'x'
    ? F([P(x, y, h), P(X, y, h), P(X, my, s), P(x, my, s)], ton(rot, 1.18)) + F([P(X, y, h), P(X, Y, h), P(X, my, s)], ton(wand, .74)) + F([P(x, Y, h), P(X, Y, h), P(X, my, s), P(x, my, s)], rot)
    : F([P(x, y, h), P(x, Y, h), P(mx, Y, s), P(mx, y, s)], ton(rot, 1.18)) + F([P(x, Y, h), P(X, Y, h), P(mx, Y, s)], wand) + F([P(X, y, h), P(X, Y, h), P(mx, Y, s), P(mx, y, s)], ton(rot, .76)));
};
// Stern mit n Zacken.
const stern = (x, y, n, aussen, innen, dr = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = (i * 180 / n + dr) * Math.PI / 180, q = i % 2 ? innen : aussen; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; });

// Dampfer von oben, Bug rechts, Mitte bei 0/0, 400 lang.
const dampfer = (sx = 14, sy = 18) => {
  const s = '#8f9dab', aufbau = (x, b, t, f) => recht(x + 6, -t / 2 + 8, b, t, '#000', 4, 'opacity=".25"') + recht(x, -t / 2, b, t, ton(f, .78), 4) + recht(x, -t / 2, b, t * .8, f, 4);
  const turm = (x, w) => g(recht(10, -7, 40, 5, '#4d5a68') + recht(10, 3, 40, 5, '#4d5a68') + kreis(3, 4, 17, '#000', 'opacity=".25"') + kreis(0, 0, 17, '#6c7a88') + kreis(-2, -3, 12, '#a9b5c0'), an(x, 0, w));
  return pfad('M-196 6C-196-14-172-34-128-36H96C150-36 188-16 208 0 188 18 150 36 96 36H-128C-172 36-196 22-196 6z', '#0b2c40', `opacity=".5" transform="translate(${sx} ${sy})"`)
    + pfad('M-198 0C-196-20-172-36-128-37H96C150-37 188-17 208 0 188 17 150 37 96 37H-128C-172 36-196 20-198 0z', ton(s, .66)) + pfad('M-190-3C-186-20-166-32-126-33H96C146-33 180-16 198-3 180 10 146 25 96 25H-126C-166 25-186 14-190-3z', ton(s, 1.32))
    + strich('M-150-26V18M-122-29V21M104-29V21M132-25V17', s, 3) + turm(-128, 180) + turm(118, 0) + aufbau(-88, 172, 42, '#b9c4cd') + aufbau(-70, 50, 30, '#d9e0e5') + aufbau(36, 38, 34, '#e8edf0') + reihe(4, (i) => recht(66, -12 + i * 7, 5, 4, '#3b4855'))
    + [-52, -10].map((x) => oval(x + 9, 7, 17, 12, '#000', 'opacity=".28"') + oval(x, -2, 17, 13, '#b4432f') + oval(x, -4, 13, 9, '#26313b')).join('');
};
// Ermittler mit Hut, Füße des Mantels bei 0/0, Höhe rund 104.
const ermittler = (mantel) => oval(18, 0, 42, 11, '#000', 'opacity=".35"') + pfad('M-34 0C-36-32-26-48-12-52H12C26-48 36-32 34 0 20 8-20 8-34 0z', mantel) + pfad('M12-52C26-48 36-32 34 0 28 4 18 6 8 6 16-14 16-36 4-52z', ton(mantel, .7)) + recht(-13, -74, 26, 26, '#e2b48a', 9) + pfad('M4-74H13V-52C13-48 8-48 6-50z', '#bd8a62') + F([[-20, -56], [-2, -44], [-8, -26], [-24, -42]], ton(mantel, 1.25)) + F([[20, -56], [2, -44], [8, -26], [24, -42]], ton(mantel, .9)) + oval(0, -74, 32, 8.5, '#1d232b') + pfad('M-19-76C-20-98-14-106-7-104-3-102 3-102 7-104 14-106 20-98 19-76 8-71-8-71-19-76z', '#2b333d') + pfad('M-19.500-84C-8-79 8-79 19.500-84L19-76C8-71-8-71-19-76z', mantel);

// Kamera mit echter Perspektive: von und auf sind Raumpunkte (x rechts, y nach hinten, z oben), brenn die Brennweite in Bildpunkten.
const kamera = (von, auf, brenn, mx = 320, my = 180) => {
  const v = auf.map((c, i) => c - von[i]), l = Math.hypot(...v), f = v.map((c) => c / l), e = Math.hypot(f[0], f[1]), r = [f[1] / e, -f[0] / e, 0], o = [r[1] * f[2], -r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const P = (x, y, z = 0) => { const d = [x - von[0], y - von[1], z - von[2]], t = d[0] * f[0] + d[1] * f[1] + d[2] * f[2], s = brenn / t; return [mx + (d[0] * r[0] + d[1] * r[1]) * s, my - (d[0] * o[0] + d[1] * o[1] + d[2] * o[2]) * s]; };
  return Object.assign(P, { r, vor: [r[1] * -1, r[0], 0], tief: (p) => p.reduce((s, c, i) => s + (c - von[i]) * f[i], 0) });
};
const plus = (a, b, s = 1) => a.map((c, i) => c + b[i] * s);
const huelle = (p) => { const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), k = (l) => { const s = []; for (const c of l) { while (s.length > 1 && (s.at(-1)[0] - s.at(-2)[0]) * (c[1] - s.at(-2)[1]) - (s.at(-1)[1] - s.at(-2)[1]) * (c[0] - s.at(-2)[0]) <= 0) s.pop(); s.push(c); } return s.slice(0, -1); }; return [...k(q), ...k(q.reverse())]; };
const rund2 = (v) => Math.round(v * 100) / 100;
// Kreis im Raum als Ellipse: Mitte m, Halbachsen u und v.
const rundung = (P, m, u, v, fuell, extra = '') => { const a = P(...plus(m, u)), b = P(...plus(m, u, -1)), c = P(...plus(m, v)), d = P(...plus(m, v, -1)); return `<ellipse rx="1" ry="1" fill="${fuell}" transform="matrix(${[(a[0] - b[0]) / 2, (a[1] - b[1]) / 2, (c[0] - d[0]) / 2, (c[1] - d[1]) / 2, (a[0] + b[0] + c[0] + d[0]) / 4, (a[1] + b[1] + c[1] + d[1]) / 4].map(rund2).join(' ')})"${extra && ' ' + extra}/>`; };
const kranz = (P, m, u, v, von = 0, bis = 360, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const a = (von + (bis - von) * i / n) * Math.PI / 180; return P(...plus(plus(m, u, Math.cos(a)), v, Math.sin(a))); });
// Liegender Spielstein mit Schatten, Rille und heller Oberseite.
const stein = (P, x, y, z, rad, h, farbe, { schatten = .3, rille = true, oben = ton(farbe, 1.12), boden = z } = {}) => {
  const u = P.r.map((c) => c * rad), v = P.vor.map((c) => c * rad), m = [x, y, z], t = [x, y, z + h], s = plus(plus([x, y, boden], u, h * .7 / rad + (z - boden) * .4 / rad), v, -h * .35 / rad);
  return (schatten ? F(huelle([...(z === boden ? kranz(P, m, u, v) : []), ...kranz(P, s, u, v)]), '#000', `opacity="${schatten}"`) : '') + F(huelle([...kranz(P, m, u, v), ...kranz(P, t, u, v)]), ton(farbe, .78)) + F([...kranz(P, m, u, v, -62, 0, 7), ...kranz(P, t, u, v, 0, -62, 7)], ton(farbe, .58))
    + rundung(P, t, u, v, oben) + (rille ? rundung(P, t, u.map((c) => c * .74), v.map((c) => c * .74), ton(farbe, .8)) + rundung(P, t, u.map((c) => c * .64), v.map((c) => c * .64), ton(farbe, 1.05)) : '');
};
// Fläche aus Raumpunkten; was hinter der Kamera liegt, wird abgeschnitten.
const flaeche = (P, p, farbe, extra = '') => { const q = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], s = P.tief(a) - .4, t = P.tief(b) - .4, schnitt = plus(a, plus(b, a, -1), s / (s - t)); return s >= 0 ? t >= 0 ? [a] : [a, schnitt] : t >= 0 ? [schnitt] : []; }); return q.length ? F(q.map((c) => P(...c)), farbe, extra) : ''; };
const feld = (P, x, y, b, t, farbe, z = 0, extra = '') => flaeche(P, [[x, y, z], [x + b, y, z], [x + b, y + t, z], [x, y + t, z]], farbe, extra);
// Kegelfigur, Fuß bei 0/0, Höhe 100: Kugel auf geschwungenem Kegel mit Sockel.
const kegel = (f) => pfad('M-30-6C-30-14-12-34-9-62H9C12-34 30-14 30-6V0C30 13-30 13-30 0z', f) + pfad('M9-62C12-34 30-14 30-6V0C30 8 14 11 2 10 14-12 10-36 3-62z', ton(f, .7)) + oval(0, -62, 14, 5, ton(f, .84)) + kreis(0, -78, 21, f) + pfad('M8-97A21 21 0 0 1 4-57.500C16-66 18-86 8-97z', ton(f, .72)) + oval(-8, -86, 5.500, 7, ton(f, 1.55), 'transform="rotate(28 -8 -86)"');

// Isometrisches Raster mit denselben Achsen wie die Kamera, damit stein() und rundung() auch dort liegen.
const isoRaum = (ox, oy, mass) => Object.assign(iso(ox, oy, mass), { r: [Math.SQRT1_2, -Math.SQRT1_2, 0], vor: [-Math.SQRT1_2, -Math.SQRT1_2, 0] });
const PUNKTE = { 0: [], 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
// Dominostein von oben, Breite b, erste Zahl oben. hoch hebt ihn vom Tisch.
const domino = (x, y, b, grad, a, c, hoch = 4) => g(recht(-b / 2, -b, b, b * 2, '#000', b * .14), an(x + hoch, y + hoch * 1.4, grad), 'opacity=".32"') + g(recht(-b / 2, -b, b, b * 2, '#cdbf9f', b * .14) + recht(-b / 2, -b, b - 3, b * 2 - 3, '#fbf4e2', b * .13) + recht(-b * .38, -1.500, b * .76, 3, '#8d7f63') + kreis(0, 0, b * .07, '#b98a3a') + [[a, -.5], [c, .5]].map(([n, m]) => PUNKTE[n].map(([u, v]) => kreis(u * b * .26, m * b + v * b * .26, b * .085, '#2a2522')).join('')).join(''), an(x, y, grad));
// Herbstblatt, Stiel nach unten.
const blatt = (x, y, grad, s, f) => g(pfad('M0 22C-20 14-20-10 0-28 20-10 20 14 0 22z', f) + pfad('M0 22C20 14 20-10 0-28z', ton(f, .8)) + strich('M0 32V-16', ton(f, .6), 2), an(x, y, grad, s));

// Buchstaben für Holzsteine im selben Feld 6 × 10 wie wert(), flach auf die Ebene z gelegt. s ist die Höhe in Feldern.
const LETTER = { A: 'M0 10 3 0 6 10M1.2 6.6H4.8', B: 'M.6 0V10H3.2C6.6 10 6.6 4.8 3.2 4.8H.6 3C5.8 4.8 5.8 0 3 0z', D: 'M.6 0V10H2.4C6.8 10 6.8 0 2.4 0z', E: 'M5.600 0H.8V10H5.600M.8 4.800H4.800', H: 'M.4 0V10M5.600 0V10M.4 4.900H5.600', I: 'M3 0V10', L: 'M.8 0V10H5.600', N: 'M.4 10V0L5.600 10V0', P: 'M.7 10V0H3.200C6.800 0 6.800 5.600 3.200 5.600H.7', S: 'M5.500 1.800C4.600-.6.6-.5.6 2.400.6 5.400 5.700 4.300 5.700 7.500 5.700 10.700 1 10.700.3 7.900', U: 'M.4 0V6.500C.4 11.200 5.600 11.200 5.600 6.500V0' };
const flach = (P, x, y, z, inhalt) => { const o = P(x, y, z), a = P(x + .5, y, z), b = P(x - .5, y, z), c = P(x, y - .5, z), d = P(x, y + .5, z); return `<g transform="matrix(${[(a[0] - b[0]) / 100, (a[1] - b[1]) / 100, (c[0] - d[0]) / 100, (c[1] - d[1]) / 100, o[0], o[1]].map((v) => Math.round(v * 1000) / 1000).join(' ')})">${inhalt}</g>`; };
const messe = (P, x, y) => P(x + .5, y)[0] - P(x - .5, y)[0];
// Schachfiguren von der Seite, Fuß bei 0/0, Bauer rund 80, König rund 150 hoch.
const fuss = (f, b) => pfad(`M${-b} 0C${-b}-12 ${-b + 6}-16 ${-b + 6}-22H${b - 6}C${b - 6}-16 ${b}-12 ${b} 0 ${b} 11 ${-b} 11 ${-b} 0z`, f) + pfad(`M${b * .3}-22H${b - 6}C${b - 6}-16 ${b}-12 ${b} 0 ${b} 5 ${b * .7} 7 ${b * .3} 8z`, ton(f, .68)) + oval(0, -22, b - 6, 5, ton(f, 1.25));
const bauer = (f) => fuss(f, 28) + pfad('M-17-23C-10-34-9-42-9-52H9C9-42 10-34 17-23z', f) + pfad('M4-52H9C9-42 10-34 17-23H6z', ton(f, .68)) + oval(0, -53, 16, 5, ton(f, 1.15)) + kreis(0, -70, 17, f) + pfad('M6-86A17 17 0 0 1 4-53.500C13-62 14-77 6-86z', ton(f, .68));
const koenig = (f) => fuss(f, 36) + pfad('M-22-23C-13-46-12-66-14-88H14C12-66 13-46 22-23z', f) + pfad('M5-88H14C12-66 13-46 22-23H8z', ton(f, .68)) + oval(0, -89, 24, 6, ton(f, 1.2)) + pfad('M-15-93-24-124C-12-134 12-134 24-124L15-93z', f) + pfad('M5-93 8-130C15-129 20-127 24-124L15-93z', ton(f, .68)) + oval(0, -126, 23, 6, ton(f, 1.25)) + recht(-4, -156, 8, 28, f) + recht(-12, -149, 24, 8, f);
const springer = (f) => fuss(f, 38) + pfad('M-25-23C-32-50-34-78-18-104-12-114-6-119-3-122L-2-138 10-125C26-121 38-110 46-94 52-86 56-80 55-72 53-64 44-62 38-66 30-72 20-72 12-70 18-58 28-44 26-23z', f) + pfad('M12-70C18-58 28-44 26-23H8C12-40 8-56 2-66z', ton(f, .68)) + pfad('M46-94C52-86 56-80 55-72 53-64 44-62 38-66 30-72 20-72 12-70L8-76C22-82 36-82 44-78z', ton(f, .78)) + pfad('M-3-122-2-138 10-125z', ton(f, .8)) + strich('M-8-114C-22-98-27-76-24-54M2-106C-10-94-14-78-13-62', ton(f, .7), 4) + kreis(22, -103, 4.500, '#2a2320') + kreis(48, -78, 2.500, '#2a2320');

export default {
  // Schiffe versenken: Seekarte von oben, der Dampfer ist am Bug getroffen, daneben schlägt eine Granate ins Wasser.
  schiffe: { grund: '#1c5878', bild: () => {
    const Z = zufall(31), k = 80, zelle = (i, j) => [i * k + k / 2, j * k + k / 2];
    // Fontäne von oben: zackig aufspritzender Schaum, einzelne Tropfen, dunkles Loch in der Mitte.
    const fontaene = ([x, y], w = 0) => { const p = [34, 15, 27, 13, 36, 16, 24, 12, 32, 14, 29, 15].map((q, i) => { const a = (i * 30 + w) * Math.PI / 180; return [x + Math.sin(a) * q, y - Math.cos(a) * q]; }); return oval(x + 6, y + 8, 30, 26, '#0b2c40', 'opacity=".35"') + pfad('M' + p.map((c, i) => { const n = p[(i + 1) % p.length]; return i % 2 ? `Q${c.map(Math.round).join(' ')} ${n.map(Math.round).join(' ')}` : (i ? '' : c.map(Math.round).join(' ')); }).join('') + 'z', '#e9f6f8') + oval(x + 1, y + 1, 9, 8, '#6fb3c8') + [[40, 20, 4], [38, 130, 5], [41, 250, 3.500]].map(([q, a, c]) => kreis(x + Math.sin((a + w) * Math.PI / 180) * q, y - Math.cos((a + w) * Math.PI / 180) * q, c, '#e9f6f8')).join(''); };
    const [tx, ty] = zelle(4, 1), [zx, zy] = zelle(5, 1);
    return g(recht(-90, -90, 900, 620, '#1c5878') + reihe(26, () => { const x = Z(0, 680), y = Z(0, 400); return strich(`M${Math.round(x)} ${Math.round(y)}q8-7 16 0t16 0`, '#3f86a3', 3); })
      + strich(reihe(10, (i) => `M${i * k} 0V500`) + reihe(6, (i) => `M0 ${i * k}H800`), '#4f91ab', 2, 'opacity=".75"')
      + g(dampfer(), 'translate(278 120) scale(.96)') + g(dampfer(-18, 14), 'translate(440 398) rotate(-90) scale(.76)')
      + F(stern(tx, ty, 9, 56, 27, 5), '#d9541e') + F(stern(tx - 2, ty - 2, 8, 38, 18, 20), '#f6b23c') + F(stern(tx - 2, ty - 2, 7, 19, 9), '#fdf0c4')
      + fontaene(zelle(2, 2)) + fontaene(zelle(6, 2), 50) + fontaene(zelle(0, 3), 95)
      + kreis(zx, zy, 25, 'none', 'stroke="#f7cf5e" stroke-width="6"') + strich(`M${zx} ${zy - 38}v20M${zx} ${zy + 18}v20M${zx - 38} ${zy}h20M${zx + 18} ${zy}h20`, '#f7cf5e', 6)
      + recht(-120, -120, 960, 118, '#ead9ae') + recht(-120, -120, 118, 700, '#ead9ae') + recht(-6, -6, 860, 6, '#b48a3c') + recht(-6, -6, 6, 600, '#b48a3c')
      + reihe(5, (i) => wert(i + 3, -28, i * k + 40, 26, '#4a3a22', 1.6)), 'translate(50 74) rotate(-9)');
  } },

  // Scotland Yard: Stadtplan von Aure, der Schatten von Mr. X fällt über Fluss und Dächer, zwei Ermittler rücken an.
  'scotland-yard': { grund: '#e9dcbd', bild: () => {
    const P = milit(300, 60, 24, 1), Z = zufall(1249), daecher = ['#b9654a', '#a9563f', '#c27b58', '#8a8f94'];
    const block = (x, y, nx, ny) => platte(P, x - 6, y - 6, 0, nx * 48 + 10, ny * 40 + 10, '#d3c190') + reihe(ny, (j) => reihe(nx, (i) => { const [u, v] = P(x + i * 48 + 24, y + j * 40 + 20), h = Z(14, 24), rot = daecher[Math.floor(Z(0, 3.999))]; return u < -40 || u > 680 || v < -30 || v > 396 ? '' : haus(P, x + i * 48, y + j * 40, 45, 36, h, 11, '#ecdcb6', rot); }));
    const st = { a: [150, 318, 17], b: [300, 262, 25], c: [462, 326, 26], d: [440, 60, 19], e: [160, 74, 10] };
    const linie = (p, q, f, bieg = 0, zusatz = '') => { const d = `M${p[0]} ${p[1]}Q${(p[0] + q[0]) / 2} ${(p[1] + q[1]) / 2 + bieg} ${q[0]} ${q[1]}`; return strich(d, '#fbf5e4', 12) + strich(d, f, 7, zusatz); };
    const park = F([[-10, 104], [66, 124], [178, 160], [150, 206], [70, 200], [-10, 186]], '#a9c08a') + [[24, 150], [62, 172], [96, 152], [134, 180]].map(([x, y]) => oval(x + 7, y + 4, 14, 7, '#000', 'opacity=".2"') + kreis(x, y - 6, 13, '#66874f') + kreis(x - 3, y - 9, 8, '#86a566')).join('');
    return park + block(-250, 6, 3, 2) + block(-90, -22, 3, 2) + block(74, -72, 3, 3) + block(236, -140, 2, 4) + block(350, -200, 3, 5)
      + pfad('M-20 214C120 128 250 214 372 176 480 142 560 176 660 236V306C560 242 470 214 380 244 250 284 120 206-20 292z', '#f4ead0') + pfad('M-20 224C120 138 250 224 372 186 480 152 560 186 660 246V296C560 232 470 204 380 234 250 274 120 196-20 282z', '#7fb0bd') + strich('M30 232q30-16 60-18M196 226q40 14 80 12M470 196q40-2 70 14', '#a9ccd3', 3)
      + block(-20, 256, 3, 2) + block(142, 214, 2, 3) + block(258, 160, 2, 4) + block(374, 104, 3, 5)
      + pfad('M172 372C178 304 206 268 262 250L286 246 290 226C276 224 268 218 268 208L272 196 256 188C254 184 262 174 268 160L270 142C232 140 206 132 196 120 194 112 204 108 216 108L276 98C280 62 296 30 322 28 336 28 344 36 356 32 384 28 404 56 408 90L462 98C474 100 480 106 474 114 462 128 438 136 410 140 414 158 410 176 402 190L436 180 428 250C468 264 494 306 500 372z', '#1b2340', 'opacity=".74"')
      + linie(st.a, st.b, '#a35c12', -14) + linie(st.b, st.c, '#a35c12', 18) + linie(st.b, st.d, '#5d2f7c', 26, 'stroke-dasharray="1 11"') + linie(st.e, st.b, '#a35c12', 10) + linie(st.d, st.c, '#1f7a5c', 12)
      + Object.values(st).map(([x, y, n]) => kreis(x + 3, y + 4, 21, '#000', 'opacity=".3"') + kreis(x, y, 21, '#22252a') + kreis(x, y, 17.500, '#fffaf0') + wert(n, x, y, 16, '#22252a', 1.8)).join('')
      + g(ermittler('#b33a2c'), an(150, 296, 0, 1.2)) + g(ermittler('#2a64a0'), an(464, 304, 0, 1.2));
  } },

  // Monopoly: Stadtmodell auf der Blaupause, farbige Häuserzeilen säumen die Ringstraße, auf dem Platz liegen zwei Würfel.
  monopoly: { grund: '#d3e0e4', bild: () => {
    const m = 33, P = iso(320, 74, m), n = 9, farben = ['#d06a3c', '#e2b23f', '#5a9a6a', '#4a83b5', '#b8506a'];
    const fenster = (Q, f, reihen, spalten) => reihe(reihen, (i) => reihe(spalten, (j) => { const u = (j + .5) / spalten, w = .15 / spalten * 1.6, z = .5 + i * .62; return F([Q(u - w, z), Q(u + w, z), Q(u + w, z + .36), Q(u - w, z + .36)], f); }));
    const links = (y, t, h, f) => quader(P, .15, y, 0, 1.25, t, h, f) + quader(P, .1, y - .04, h, 1.4, t + .08, .16, ton(f, 1.4)) + fenster((u, z) => P(1.4, y + u * t, z), '#ffe9ae', Math.floor((h - .3) / .62), 2);
    const rechts = (x, b, h, f) => quader(P, x, .15, 0, b, 1.25, h, f) + quader(P, x - .04, .1, h, b + .08, 1.4, .16, ton(f, 1.4)) + fenster((u, z) => P(x + u * b, 1.4, z), '#fff3cf', Math.floor((h - .3) / .62), 2);
    const auto = (x, y) => schlag(P, x, y, 0, 1.3, .7, .5) + quader(P, x, y, .12, 1.3, .7, .34, '#c8372d') + quader(P, x + .3, y + .06, .46, .66, .58, .3, '#e8f0f2', '#c8372d');
    return strich('M-10 96 210-30M-10 330 90 388M560 380 660 322M480-20 660 84', '#6fa0bd', 3) + strich('M20 300 120 358M28 294l-12 12M600 60 650 88M40 40H150V104H40zM150 72H40', '#8fb6cb', 2.500)
      + F([P(n + .3, -.3, -.3), P(n + 1.2, .3, -.3), P(n + 1.2, n + 1, -.3), P(1, n + 1, -.3), P(-.3, n + .3, -.3)], '#000', 'opacity=".3"') + quader(P, -.3, -.3, -.3, n + .6, n + .6, .3, '#e8dcc0') + platte(P, 0, 0, 0, n, n, '#cfd3cc')
      + platte(P, 1.5, 1.5, 0, n - 1.5, n - 1.5, '#5b6670') + platte(P, 3, 3, 0, n - 4.5, n - 4.5, '#a9cda4') + platte(P, 3.3, 3.3, 0, n - 5.1, n - 5.1, '#c4dfb9')
      + strich(`M${[P(2.25, 2.25), P(8.25, 2.25), P(8.25, 8.25), P(2.25, 8.25)].map((p) => p.map(Math.round).join(' ')).join('L')}z`, '#f3ead0', 3, 'stroke-dasharray="12 12"')
      + schlag(P, .15, .15, 0, n - .3, 1.25, 1.2, .25) + schlag(P, .15, .15, 0, 1.25, n - .3, 1.2, .25)
      + rechts(.15, 1.25, 2.9, '#7b6a8c') + [[1.5, 1.2, 2.2, 0], [2.75, 1.2, 2.5, 0], [4.05, 1.15, 1.9, 1], [5.25, 1.15, 2.2, 1], [6.5, 1.15, 1.6, 2], [7.7, 1.15, 1.9, 2]].map(([x, b, h, f]) => rechts(x, b, h, farben[f])).join('')
      + [[1.5, 1.2, 2.2, 3], [2.75, 1.2, 2.5, 3], [4.05, 1.15, 1.9, 4], [5.25, 1.15, 2.2, 4], [6.5, 1.15, 1.6, 1], [7.7, 1.15, 1.9, 1]].map(([y, t, h, f]) => links(y, t, h, farben[f])).join('')
      + auto(4.2, 7.9) + wuerfel(...P(6.500, 4.300), 54, [4, 2]) + wuerfel(...P(4.300, 6.300), 54, [5, 3]);
  } },

  // Spiel des Lebens: Familie im offenen Auto an der Weggabelung, links die Universität, rechts die Werkstatt, das Glücksrad steht hinter dem Hügel.
  'spiel-des-lebens': { grund: '#bfe3e6', bild: () => {
    const rad = ['#d9553f', '#eeb23c', '#5fa35a', '#3f86b0', '#9a5a96'], Rx = 320, Ry = 124, R = 106;
    const teil = (i) => { const a = (i * 36 - 90) * Math.PI / 180, b = a + Math.PI / 5; return pfad(`M${Rx} ${Ry}L${Math.round(Rx + Math.sin(a) * R)} ${Math.round(Ry - Math.cos(a) * R)}A${R} ${R} 0 0 1 ${Math.round(Rx + Math.sin(b) * R)} ${Math.round(Ry - Math.cos(b) * R)}z`, rad[i % 5]) + wert(i + 1, Rx + Math.sin((a + b) / 2) * 78, Ry - Math.cos((a + b) / 2) * 78, 22, '#fff8e6', 1.9); };
    const kopf = (x, y, s, haar, haut, form) => g(recht(-9, 8, 18, 26, ton(haut, .86)) + kreis(0, 0, 21, haut) + form(haar), an(x, y, 0, s));
    const kurz = (f) => pfad('M-22 4C-28-32 28-32 22 4 16 12-16 12-22 4z', f), lang = (f) => pfad('M-22-2C-28-34 28-34 22-2 24 16 28 28 26 38 10 44-10 44-26 38-28 28-24 16-22-2z', f), zopf = (f) => kurz(f) + kreis(-24, 6, 9, f) + kreis(24, 6, 9, f);
    return kreis(Rx, Ry, R + 9, '#fff8e6') + reihe(5, teil) + kreis(Rx, Ry, 20, '#fff8e6') + F([[Rx - 9, Ry - 6], [Rx + 14, Ry - 58], [Rx + 9, Ry - 6]], '#33302c')
      + pfad('M-10 150C70 112 190 116 320 122 440 114 560 104 650 146V370H-10z', '#8fc17a') + pfad('M-10 190C100 150 230 160 320 176 430 150 560 160 650 196V370H-10z', '#6fae62')
      + pfad('M112 370C190 300 236 262 228 236 210 210 150 198 96 186L122 172C200 176 290 186 320 220 350 186 440 176 518 172L544 186C490 198 430 210 412 236 404 262 450 300 528 370z', '#5d6468') + strich('M140 360C206 300 246 266 242 236M500 360C434 300 394 266 398 236', '#f5ecd0', 4) + [[14, 214, 1.1], [606, 220, 1.25], [560, 262, 1.7], [64, 266, 1.8]].map(([x, y, m]) => g(oval(12, 2, 24, 7, '#000', 'opacity=".22"') + recht(-4, -20, 8, 22, '#7a5234') + kreis(0, -36, 22, '#3f7d46') + kreis(-5, -41, 14, '#5b9a58'), an(x, y, 0, m))).join('')
      // Universität mit Säulen
      + F([[40, 178], [172, 178], [190, 188], [58, 188]], '#000', 'opacity=".2"') + recht(44, 118, 122, 62, '#e9d6ae') + recht(148, 118, 18, 62, '#c4ab7c') + reihe(5, (i) => recht(54 + i * 21, 124, 9, 50, '#fbf3dd')) + F([[34, 118], [105, 78], [176, 118]], '#b5583f') + F([[62, 112], [105, 88], [148, 112]], '#e9d6ae') + recht(36, 172, 138, 9, '#fbf3dd') + kreis(105, 103, 6, '#8a4430')
      // Werkstatt mit Tor und Schornstein
      + F([[476, 178], [612, 178], [630, 188], [496, 188]], '#000', 'opacity=".2"') + recht(580, 84, 16, 50, '#9a4a38') + recht(478, 120, 126, 60, '#4f86a4') + F([[474, 122], [516, 94], [516, 122], [558, 94], [558, 122], [608, 94], [608, 122]], '#39647d') + recht(494, 136, 52, 44, '#2a3b46') + reihe(3, (i) => recht(494, 140 + i * 11, 52, 5, '#c9d4d8')) + recht(560, 138, 30, 20, '#ffe39a')
      // Auto von hinten
      + oval(338, 340, 150, 22, '#000', 'opacity=".3"') + recht(212, 306, 40, 48, '#22252a', 10) + recht(388, 306, 40, 48, '#22252a', 10)
      + pfad('M232 254 252 186C254 180 260 178 266 178H374C380 178 386 180 388 186L408 254H396L378 192H262L244 254z', '#d5dadb') + pfad('M262 192H378L396 254H244z', '#cfeaf0')
      + kopf(284, 214, 1.05, '#4a2d1c', '#e6b48c', kurz) + kopf(354, 212, 1.05, '#c9803a', '#f0c8a4', lang) + kopf(320, 236, .8, '#2b211c', '#e6b48c', zopf)
      + pfad('M200 282C200 258 216 250 240 250H400C424 250 440 258 440 282V320C440 332 434 336 426 336H214C206 336 200 332 200 320z', '#d8402f') + pfad('M208 270C212 258 222 254 240 254H400C418 254 428 258 432 270 380 264 260 264 208 270z', '#ee7a5c') + pfad('M200 306H440V320C440 332 434 336 426 336H214C206 336 200 332 200 320z', '#a62c20')
      + recht(214, 280, 34, 18, '#ffd36a', 6) + recht(392, 280, 34, 18, '#ffd36a', 6) + recht(284, 288, 72, 26, '#fbf6e6', 4) + zweiHerzen() + recht(206, 322, 228, 9, '#cfd6d8', 4);
  } },

  // Mensch ärgere Dich nicht: die rote Figur landet auf dem Feld und stößt die gelbe in hohem Bogen vom Brett.
  huetchen: { grund: '#3d7a86', bild: () => {
    const P = kamera([-2.6, -7.2, 5.8], [.5, .3, 0], 640, 258, 216), F1 = ['#cf3b2e', '#2f6bb0', '#e5b02c', '#3f9356'];
    const loch = (x, y, f = '#fffaf0') => rundung(P, [x, y, 0], [.41, 0, 0], [0, .41, 0], '#4a3626') + rundung(P, [x, y, 0], [.36, 0, 0], [0, .36, 0], f);
    const weg = []; for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) if (Math.abs(x) === 1 && Math.abs(y) >= 1 || Math.abs(y) === 1 && Math.abs(x) >= 1 || Math.abs(x) === 5 && y === 0 || Math.abs(y) === 5 && x === 0) weg.push([x, y]);
    const steht = (x, y, f, h = 96) => { const [u, v] = P(x, y), s = (P(x + .5, y)[0] - P(x - .5, y)[0]) / 62 * h / 100; return F([[u - 24 * s, v + 8 * s], [u + 20 * s, v - 8 * s], [u + 74 * s, v + 10 * s], [u + 66 * s, v + 22 * s], [u + 20 * s, v + 14 * s]], '#000', 'opacity=".28"') + g(kegel(f), an(u, v, 0, s)); };
    const karo = reihe(17, (i) => feld(P, -12 + i * 1.5, -6, .75, 18, '#2f6672') + feld(P, -12, -6 + i, 24, .5, '#2f6672', 0, 'opacity=".7"'));
    const [ex, ey] = P(1, -1);
    return karo + F([P(6.200, -6.2, -.4), P(6.9, -6.6, -.4), P(6.9, 5.6, -.4), P(6.2, 6.2, -.4)], '#000', 'opacity=".3"') + F([P(-6.1, -6.1, -.4), P(6.1, -6.1, -.4), P(6.1, -6.1, 0), P(-6.1, -6.1, 0)], '#6d4527') + feld(P, -6.1, -6.1, 12.2, 12.2, '#8a5a34') + feld(P, -5.7, -5.7, 11.4, 11.4, '#f1dfb6')
      + weg.map(([x, y]) => loch(x, y, x === -5 && y === 1 ? F1[0] : x === 1 && y === 5 ? F1[1] : x === 5 && y === -1 ? F1[3] : x === -1 && y === -5 ? F1[2] : undefined)).join('') + [1, 2, 3, 4].map((i) => loch(-i, 0, F1[0]) + loch(0, i, F1[1]) + loch(i, 0, F1[3]) + loch(0, -i, F1[2])).join('')
      + [[-1, 1, 0], [1, 1, 1], [1, -1, 3], [-1, -1, 2]].map(([x, y, f]) => [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => loch(x * (4 + a), y * (4 + b), ton(F1[f], 1.1))).join('')).join('')
      + steht(-4, 5, F1[0]) + steht(-5, 4, F1[0]) + steht(4, 5, F1[1]) + steht(5, 5, F1[1]) + steht(5, 4, F1[1]) + steht(-1, 4, F1[3])
      + oval(ex + 168, ey + 20, 50, 14, '#000', 'opacity=".25"') + strich(`M${ex + 34} ${ey - 92}Q${ex + 44} ${ey - 160} ${ex + 78} ${ey - 186}M${ex + 58} ${ey - 50}Q${ex + 64} ${ey - 104} ${ex + 92} ${ey - 136}`, '#b8452f', 6)
      + steht(1, -1, F1[0], 140) + g(kegel(F1[2]), an(ex + 128, ey - 128, 42, 1.5));
  } },

  // Vier gewinnt: Blick auf den blauen Steckrahmen, der rote Stein fällt in die Lücke der waagerechten Viererreihe.
  viergewinnt: { grund: '#e9ddc6', bild: () => {
    const k = 74, x0 = 58, y0 = 106, blau = '#2358b0', rot = '#d23b2f', gelb = '#f0b92f', plan = ['.......', '.R..Y..', 'YRR.RY.', 'RYYRYRY'].map((z) => [...z]);
    plan[0] = [...'....Y..'];
    const spiel = (c) => ({ R: rot, Y: gelb })[c], scheibe = (x, y, f) => kreis(x, y, 33, ton(f, .8)) + kreis(x, y, 27, f) + kreis(x, y, 18, ton(f, .84)) + kreis(x + 1.500, y + 1.500, 16.500, ton(f, 1.08));
    const mitte = (i, j) => [x0 + i * k + k / 2, y0 + j * k + k / 2];
    const loecher = (rad) => plan.map((z, j) => z.map((_, i) => { const [x, y] = mitte(i, j); return `M${x - rad} ${y}a${rad} ${rad} 0 1 0 ${rad * 2} 0a${rad} ${rad} 0 1 0-${rad * 2} 0z`; }).join('')).join('');
    return recht(0, 0, 640, 300, '#e9ddc6') + F([[0, 0], [150, 0], [60, 300], [0, 300]], '#f6eedd') + F([[260, 0], [420, 0], [330, 300], [170, 300]], '#f6eedd') + recht(0, 250, 640, 110, '#cfa974') + recht(0, 250, 640, 6, '#e2c08c')
      + F([[592, 270], [650, 300], [650, 360], [592, 360]], '#000', 'opacity=".25"') + recht(x0 + 8, y0 + 8, 7 * k - 16, 330, '#16305f')
      + plan.map((z, j) => z.map((c, i) => { const [x, y] = mitte(i, j); return kreis(x, y, 31, spiel(c) ? '#16305f' : j < 2 ? '#e4d6bb' : '#b99868') + (spiel(c) ? scheibe(x, y, spiel(c)) : ''); }).join('')).join('')
      + scheibe(mitte(3, 0)[0], 58, rot) + strich(`M${mitte(3, 0)[0] - 24} 22V8M${mitte(3, 0)[0]} 14V2M${mitte(3, 0)[0] + 24} 22V8`, '#b9a98a', 5)
      + pfad(`M${x0} ${y0}H${x0 + 7 * k}V370H${x0}z${loecher(30)}`, blau, 'fill-rule="evenodd"') + F([[x0 + 7 * k, y0], [x0 + 7 * k + 16, y0 - 8], [x0 + 7 * k + 16, 370], [x0 + 7 * k, 370]], ton(blau, .62)) + F([[x0, y0], [x0 + 16, y0 - 8], [x0 + 7 * k + 16, y0 - 8], [x0 + 7 * k, y0]], ton(blau, 1.35))
      + strich(plan.map((z, j) => z.map((_, i) => { const [x, y] = mitte(i, j); return `M${x - 23} ${y + 23}A32.500 32.500 0 0 0 ${x + 23} ${y - 23}`; }).join('')).join(''), ton(blau, 1.3), 4) + strich(plan.map((z, j) => z.map((_, i) => { const [x, y] = mitte(i, j); return `M${x - 23} ${y + 23}A32.500 32.500 0 0 1 ${x + 23} ${y - 23}`; }).join('')).join(''), ton(blau, .66), 4);
  } },

  // Mühle: Steinbank im Klostergarten, drei helle Steine stehen in einer Reihe, der geschlagene schwarze liegt neben dem Brett.
  muehle: { grund: '#9cc3c9', bild: () => {
    const P = kamera([-1, -8.4, 5.1], [.3, -.35, 0], 640, 320, 226), holz = '#a8693a', elfen = '#f1e6cd', schwarz = '#33302f';
    const L = (p, q, b = .09) => { const [x, y] = p, [X, Y] = q; return x === X ? feld(P, x - b, Math.min(y, Y) - b, b * 2, Math.abs(Y - y) + b * 2, '#f0d6a0') : feld(P, Math.min(x, X) - b, y - b, Math.abs(X - x) + b * 2, b * 2, '#f0d6a0'); };
    const ringe = [3, 2, 1].map((a) => L([-a, -a], [a, -a]) + L([-a, a], [a, a]) + L([-a, -a], [-a, a]) + L([a, -a], [a, a])).join('') + L([-3, 0], [-1, 0]) + L([1, 0], [3, 0]) + L([0, -3], [0, -1]) + L([0, 1], [0, 3]);
    const s = (x, y, f) => stein(P, x, y, 0, .48, .34, f), bogen = (x) => { const o = `M${x} 128V66C${x} 8 ${x + 132} 8 ${x + 132} 66V128z`; return pfad(o, '#bfe0dd') + F([[x + 18, 128], [x + 34, 52], [x + 50, 128]], '#3f6b4e') + F([[x + 34, 52], [x + 50, 128], [x + 36, 128]], '#31563f') + F([[x + 76, 128], [x + 88, 74], [x + 100, 128]], '#4a7a58') + recht(x, 98, 132, 30, '#6d9a63') + recht(x, 98, 132, 5, '#8db77d') + strich(`M${x} 128V66C${x} 8 ${x + 132} 8 ${x + 132} 66V128`, '#eadab5', 9) + recht(x + 138, 62, 20, 66, '#dccaa2') + recht(x + 150, 62, 8, 66, '#b39f77') + recht(x + 132, 52, 32, 11, '#efe2c2'); };
    return recht(0, 0, 640, 130, '#cdb98f') + reihe(5, (i) => bogen(-88 + i * 164)) + recht(0, 122, 640, 26, '#e0cfa8') + recht(0, 142, 640, 14, '#a08e68')
      + recht(0, 154, 640, 210, '#b9b3a3') + F([[0, 154], [640, 154], [640, 160], [0, 160]], '#d7d2c4') + strich('M30 200l50-6M560 190l60 5M24 320l40 8M590 300l40-6', '#9b9586', 3)
      + F([P(3.7, -3.7, -.35), P(4.5, -4, -.35), P(4.5, 3.4, -.35), P(3.7, 3.7, -.35)], '#000', 'opacity=".3"') + F([P(-3.7, -3.7, -.35), P(3.7, -3.7, -.35), P(3.7, -3.7), P(-3.7, -3.7)], ton(holz, .62)) + feld(P, -3.7, -3.7, 7.4, 7.4, holz) + feld(P, -3.7, -3.7, 7.4, .16, ton(holz, 1.3)) + ringe
      + [[-3, 3, schwarz], [0, 3, elfen], [2, 2, schwarz], [-1, 1, elfen], [1, 0, schwarz], [-3, 0, schwarz], [3, 0, elfen]].map((a) => s(...a)).join('') + s(-2, -2, elfen) + s(0, -2, elfen) + s(2, -2, elfen) + stein(P, 4.55, -1.5, -.35, .48, .34, schwarz);
  } },

  // Reversi: eine Reihe kippt wie eine Welle von Schwarz nach Weiß, der mittlere Stein steht gerade hochkant.
  reversi: { grund: '#4b545c', bild: () => {
    const P = kamera([-2.700, -5.1, 3.1], [.1, -.45, .2], 690, 312, 222), S = '#23262a', W = '#f4efe2';
    const kipp = (x, y, grad, z = 0) => { const a = grad * Math.PI / 180, R = .43, d = .075, u = [0, R, 0], v = [-Math.cos(a) * R, 0, Math.sin(a) * R], n = [Math.sin(a) * d, 0, Math.cos(a) * d], m = [x, y, z + Math.abs(Math.sin(a)) * R + d + .01];
      const oben = n[0] * (-2.7 - x) + n[2] * (3.1 - m[2]) > 0, vorn = plus(m, n, oben ? 1 : -1), mitte = [...m], schw = [0, 1].map((q) => kranz(P, [x + (q ? .16 + Math.abs(Math.sin(a)) * .5 : 0), y - (q ? .1 : 0), 0], u, [Math.max(.12, Math.abs(v[0])), 0, 0])).flat();
      return F(huelle(schw), '#000', 'opacity=".3"') + F(huelle([...kranz(P, plus(m, n), u, v), ...kranz(P, mitte, u, v)]), ton(S, 1)) + F(huelle([...kranz(P, mitte, u, v), ...kranz(P, plus(m, n, -1), u, v)]), ton(W, .8)) + rundung(P, vorn, u, v, oben ? ton(S, 1.14) : W) + rundung(P, vorn, u.map((c) => c * .72), v.map((c) => c * .72), oben ? ton(S, 1.02) : ton(W, .93)); };
    const gitter = reihe(9, (i) => feld(P, i - 4.52, -4, .04, 8, '#175038') + feld(P, -4.5, i - 4.02, 8, .04, '#175038'));
    return feld(P, -4.9, -4.4, 8.8, 8.8, '#2b2f33', -.02) + feld(P, -4.500, -4, 8, 8, '#2c8a5c') + gitter
      + reihe(5, (i) => kipp(5.3, 3.4, i % 2 * 180, i * .16)) + [[2, 2, 0], [0, 1, 180], [1, 1, 0], [2, 1, 0]].map(([x, y, a]) => kipp(x, y + .5, a)).join('')
      + [[3, 180], [2, 0], [1, 32], [0, 90], [-1, 140], [-2, 180], [-3, 180]].map(([x, a]) => kipp(x, -.5, a)).join('');
  } },

  // Dame: ein heller Stein springt im Bogen über zwei dunkle, auf einem Tisch im herbstlichen Park.
  dame: { grund: '#c9973f', bild: () => {
    const m = 68, P = isoRaum(346, -46, m), hell = '#ecd5a4', dunkel = '#7a4526', W = '#f6ecd6', S = '#3a2a24', mitte = (i, j) => [i + .5, j + .5];
    const st = (i, j, f, z = 0) => { const [x, y] = mitte(i, j); return stein(P, x, y, z, .43, .24, f); }, dame = (i, j, f) => st(i, j, f) + stein(P, ...mitte(i, j), .24, .43, .24, f, { schatten: 0 });
    const felder = Array.from({ length: 64 }, (_, n) => [n % 8, n >> 3]).filter(([i, j]) => (i + j) % 2).map(([i, j]) => platte(P, i, j, 0, 1, 1, dunkel)).join('');
    const [ax, ay] = P(3.5, 4.5, .2), [bx] = P(5.5, 2.5, .2), [sx] = P(1.5, 6.5, .2), [fx, fy] = [ax + (bx - ax) * .56, ay - 116];
    return [[30, 60, 40, 1.1, '#b5532a'], [96, 24, -30, .9, '#8f3f22'], [590, 100, 70, 1.2, '#b5532a'], [618, 30, 10, .9, '#e2b552'], [540, 22, 120, .8, '#8f3f22'], [20, 130, 100, .8, '#e2b552']].map((b) => blatt(b[0] + 4, b[1] + 6, b[2], b[3], '#000000').replace('<g ', '<g opacity=".18" ') + blatt(...b)).join('')
      + platte(P, -1, -1, -.6, 10, 10, '#4a2c1b') + quader(P, -.55, -.55, -.35, 9.1, 9.1, .35, '#5b3320', '#8a5230') + platte(P, 0, 0, 0, 8, 8, hell) + felder
      + st(4, 1, S) + st(6, 1, S) + st(1, 2, S) + dame(7, 2, S) + st(6, 3, S) + st(2, 5, S) + st(4, 3, S) + st(6, 5, W) + st(3, 6, W) + st(5, 6, W) + st(4, 7, W)
      + strich(`M${sx} ${ay - 10}Q${(sx + ax) / 2} ${ay - 170} ${ax} ${ay - 14}`, '#fff6dd', 5, 'stroke-dasharray="1 13"') + strich(`M${ax} ${ay - 14}Q${ax + 26} ${ay - 88} ${fx - 34} ${fy + 6}`, '#fff6dd', 5, 'stroke-dasharray="1 13"')
      + oval(bx, ay + 13, 37, 18.500, 'none', 'stroke="#fff6dd" stroke-width="4" stroke-dasharray="9 7"') + oval(fx + 40, ay + 34, 44, 22, '#000', 'opacity=".28"')
      + g(oval(0, 15, 49, 25, ton(W, .62)) + recht(-49, 0, 98, 15, ton(W, .72)) + oval(0, 0, 49, 25, W) + oval(0, 0, 37, 18.500, ton(W, .82)) + oval(0, 0, 32, 16, ton(W, 1.2)), an(fx, fy, 14, 1.2));
  } },

  // Domino: die Kette biegt auf dem roten Cafétisch um die Ecke, am offenen Ende wird gerade die Fünf angelegt.
  domino: { grund: '#d3c8b2', bild: () => {
    const b = 62, y = 118, rot = '#bb412d', x6 = 262;
    return strich(reihe(6, (i) => `M${i * 128 - 20} 0V360`) + reihe(4, (i) => `M0 ${i * 110 + 20}H640`), '#b3a68c', 5) + kreis(336, 296, 384, '#000', 'opacity=".25"') + kreis(322, 276, 384, '#b98a3a') + kreis(322, 276, 374, '#d9b264') + kreis(322, 276, 366, rot) + pfad('M-30 180C40 20 180-70 322-78V-66C190-58 60 30-18 190z', ton(rot, 1.18))
      + [[40, 300, 30, 2.2], [92, 340, -20, 2.4], [10, 230, 80, 1.9], [150, 366, 60, 2], [600, 60, 200, 2], [640, 120, 240, 2.200]].map(([p, q, w, s]) => g(pfad('M0 22C-20 14-20-10 0-28 20-10 20 14 0 22z', '#7a2418'), an(p, q, w, s), 'opacity=".55"')).join('')
      + domino(x6 - b * 3.5 - 4, y, b, 90, 3, 1) + domino(x6 - b * 1.5 - 2, y, b, 90, 6, 3) + domino(x6, y, b, 0, 6, 6) + domino(x6 + b * 1.5 + 2, y, b, 90, 2, 6) + domino(x6 + b * 2 + 2, y + b * 1.5 + 2, b, 0, 2, 5)
      + domino(x6 + b * .42, y + b * 2.75, b * 1.08, 76, 5, 4, 15)
      + kreis(554, 268, 70, '#000', 'opacity=".25"') + kreis(544, 256, 70, '#f3ede0') + kreis(544, 256, 52, '#dcd3c0') + recht(584, 238, 40, 16, '#f3ede0', 8, 'transform="rotate(-24 544 256)"') + kreis(547, 260, 43, '#000', 'opacity=".18"') + kreis(544, 256, 43, '#fffaf0') + kreis(544, 256, 35, '#5a3320') + pfad('M544 226C560 226 574 240 574 256 560 250 548 240 530 246 520 250 518 262 526 270 512 262 512 226 544 226z', '#c79a6a');
  } },

  // Hex: Blau und Rot treffen auf dem Rautenbrett zusammen, der blaue Stein über der letzten Lücke entscheidet.
  hex: { grund: '#e0ab3c', bild: () => {
    const P = kamera([7.6, -12.8, 7.4], [7.6, -6.7, 0], 640, 320, 200), ort = (z, s) => [s + z / 2, -z * .866], blau = '#2f66b3', rot = '#cc4431';
    const sechs = (x, y, q, z = 0) => Array.from({ length: 6 }, (_, i) => { const a = (i * 60 + 30) * Math.PI / 180; return P(x + Math.cos(a) * q, y + Math.sin(a) * q, z); });
    const prisma = ([x, y], z, h, f) => { const u = sechs(x, y, .5, z), o = sechs(x, y, .5, z + h); return F(huelle([...u, ...o]), ton(f, .74)) + F([u[5], o[5], o[0], u[0]], ton(f, .52)) + F([u[4], u[5], o[5], o[4]], ton(f, .62)) + F(o, f) + F(sechs(x, y, .32, z + h), ton(f, 1.2)); };
    const schatten = ([x, y], h, s) => F(huelle([...sechs(x + h * .5, y - h * .3, .5), ...(h < .5 ? sechs(x, y, .5) : [])]), '#000', `opacity="${s}"`);
    const B = [[0, 8], [1, 7], [2, 7], [3, 6], [4, 6], [5, 5], [6, 5], [8, 4], [9, 3], [10, 3]], R = [[4, 10], [5, 9], [5, 8], [6, 7], [6, 6], [7, 1], [7, 2], [7, 3], [7, 5], [8, 0]];
    const ecke = (z, s, a, b) => { const [x, y] = ort(z, s); return [x + a, y + b]; }, rand = (p, q, dx, dy, f) => F([P(...p), P(...q), P(q[0] + dx, q[1] + dy), P(p[0] + dx, p[1] + dy)], f);
    const lo = ecke(0, 0, -.55, .62), ro = ecke(0, 10, .85, .62), ru = ecke(10, 10, .55, -.62), lu = ecke(10, 0, -.85, -.62);
    const frei = []; for (let z = 0; z < 11; z++) for (let s = 0; s < 11; s++) frei.push([z, s]);
    return feld(P, -6, -14, 14, 20, ton('#e0ab3c', 1.14)) + F([[lo, 0, 0], [ro, 0, 0], [ro, .9, -.5], [ru, .9, -.5], [lu, .5, -.7], [lu, 0, 0]].map(([p, a, b]) => P(p[0] + a, p[1] + b, -.3)), '#000', 'opacity=".28"')
      + F([P(...lu, -.3), P(...ru, -.3), P(...ru), P(...lu)], '#b8b0a0') + F([P(...ru, -.3), P(...ro, -.3), P(...ro), P(...ru)], '#9c9484') + F([lo, ro, ru, lu].map((p) => P(...p)), '#f1ece0')
      + rand(lu, ru, .1, .2, blau) + rand(lo, ro, 0, -.2, blau) + rand(lo, lu, .22, 0, rot) + rand(ro, ru, -.22, 0, rot)
      + frei.map(([z, s]) => { const q = ort(z, s), [u, v] = P(...q); return u < -50 || u > 690 || v < -30 || v > 390 ? '' : F(sechs(...q, .535), '#d9d1bf'); }).join('') + F(sechs(...ort(7, 4), .56), '#f6cf62')
      + [...B.map((c) => [c, blau]), ...R.map((c) => [c, rot])].sort((a, b) => a[0][0] - b[0][0]).map(([c, f]) => schatten(ort(...c), .26, .28) + prisma(ort(...c), 0, .26, f)).join('') + schatten(ort(7, 4), .5, .3) + prisma(ort(7, 4), .5, .28, ton(blau, 1.12));
  } },

  // Backgammon: aufgeklappter Holzkoffer im Teehaus, mit dem Wurf 3 und 1 schließen zwei helle Steine den fünften Punkt.
  backgammon: { grund: '#1f7a78', bild: () => {
    const d = 58, W = '#f3e6c8', S = '#2c2422', holz = '#8f5230', unten = 306, px = (n) => n <= 6 ? 566 - (n - .5) * d : 566 - (n - .5) * d - 50;
    const scheibe = (x, y, f) => kreis(x + 5, y + 7, 27, '#000', 'opacity=".32"') + kreis(x, y, 27, ton(f, .74)) + kreis(x - 1, y - 1.500, 25, f) + kreis(x, y, 18, ton(f, f === S ? 1.25 : .82)) + kreis(x, y, 15, ton(f, 1.06));
    const saeule = (n, k, f) => reihe(k, (i) => scheibe(px(n), unten - 28 - i * 55, f)), zunge = (n) => F([[px(n) - d / 2 + 2, unten], [px(n) + d / 2 - 2, unten], [px(n), unten - 236]], n % 2 ? '#c05a34' : '#e6cc93') + F([[px(n) - d / 2 + 2, -190], [px(n) + d / 2 - 2, -190], [px(n), 24]], n % 2 ? '#e6cc93' : '#c05a34');
    const plan = (x, y, w, n) => g(recht(-19, -15, 42, 42, '#000', 7, 'opacity=".35"') + recht(-22, -22, 44, 44, '#cfc3a8', 7) + recht(-22, -22, 41, 41, '#fff9ea', 7) + PUNKTE[n].map(([a, b]) => kreis(a * 11 - 1, b * 11 - 1, 4.300, '#a8322d')).join(''), an(x, y, w));
    return g(reihe(12, (i) => F([[-60 + i * 66, 372], [-27 + i * 66, 344], [6 + i * 66, 372], [-27 + i * 66, 400]], i % 2 ? '#e6cc93' : '#c05a34')) + recht(-100, 410, 900, 14, '#e6cc93') + reihe(7, (i) => F([[640, i * 66 - 40], [668, i * 66 - 7], [640, i * 66 + 26], [612, i * 66 - 7]], i % 2 ? '#e6cc93' : '#c05a34'))
      + recht(-200, -260, 806, 606, '#000', 6, 'opacity=".3"') + recht(-200, -260, 794, 594, ton(holz, .66), 6) + recht(-200, -260, 790, 590, holz, 6) + recht(-200, -260, 766, 566, '#5a3422') + recht(-200, unten, 766, 5, '#6d3d23') + recht(-200, -190, 766, 8, '#000', 0, 'opacity=".25"')
      + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(zunge).join('') + recht(168, -200, 50, 506, holz) + recht(168, -200, 6, 506, ton(holz, 1.25)) + recht(212, -200, 6, 506, ton(holz, .7)) + recht(180, 216, 26, 44, '#d9b264', 4) + recht(191, 216, 4, 44, '#8f6a2a') + g(plan(0, 0, 0, 0) + wert('64', -1, -1, 19, '#2c2422', 1.8), an(193, 96, 90))
      + saeule(1, 2, S) + saeule(6, 4, W) + saeule(8, 2, W) + scheibe(px(5), unten - 28, W) + strich(`M${px(8)} ${unten - 122}C${px(8) + 10} 20 ${px(5) - 6} 0 ${px(5)} ${unten - 122}`, '#fff6dd', 5, 'stroke-dasharray="1 13"') + scheibe(px(5) + 3, unten - 86, W)
      + plan(420, 118, 14, 3) + plan(492, 160, -20, 1), 'rotate(-6 320 180)');
  } },

  // Scrabble: in der Setzerwerkstatt kreuzen sich drei Wörter am Brettrand, der leere Jokerstein wird gerade angelegt.
  scrabble: { grund: '#34506b', bild: () => {
    const P = kamera([13.3, -19.6, 7.9], [11.75, -11.5, 0], 790, 296, 162), holz = '#e8c078', tinte = '#33251a', werte = { H: 2, A: 1, U: 1, S: 1, P: 4, I: 1, E: 1, L: 2, B: 3, N: 1 };
    const block = (x, y, z, f, inhalt = '') => { const a = .46, h = .3, q = (dx, dy, dz) => P(x + dx * a, y + dy * a, z + dz); return F([q(-1, -1, 0), q(1, -1, 0), q(1, -1, h), q(-1, -1, h)], ton(f, .72)) + F([q(1, -1, 0), q(1, 1, 0), q(1, 1, h), q(1, -1, h)], ton(f, .54)) + F([q(-1, -1, 0), q(-1, 1, 0), q(-1, 1, h), q(-1, -1, h)], ton(f, .9)) + F([q(-1, -1, h), q(1, -1, h), q(1, 1, h), q(-1, 1, h)], ton(f, 1.25)) + (inhalt && flach(P, x, y, z + h, inhalt)); };
    const wurf = (x, y, h, s) => F(huelle([[-.46, -.46], [.46, -.46], [.46, .46], [-.46, .46]].flatMap(([a, b]) => [...(h < .5 ? [P(x + a, y + b)] : []), P(x + a + h * .7, y + b - h * .3)])), '#000', `opacity="${s}"`);
    const letter = (c) => `<path d="${LETTER[c]}" transform="translate(-19 -27) scale(5)" fill="none" stroke="${tinte}" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round"/>` + wert(werte[c], 31, 29, 17, tinte, 2);
    const legen = (wort, z, s, runter) => [...wort].map((c, i) => [c, s + (runter ? 0 : i), z + (runter ? i : 0)]), steine = [...legen('HAUS', 8, 9, 1), ...legen('PIEL', 11, 10, 0), ...legen('AB', 9, 12, 1), ['N', 12, 12]].sort((a, b) => a[2] - b[2] || a[1] - b[1]);
    const bonus = { '14,14': 'r', '13,13': 'p', '12,12': 'p', '11,11': 'p', '14,7': 'r', '7,14': 'r', '10,10': 'p', '9,9': 'b', '13,9': 'b', '9,13': 'b', '8,8': 'h', '14,11': 'h', '11,14': 'h', '12,8': 'h', '8,12': 'h' }, farbe = { r: '#c4553f', p: '#e79a86', b: '#4c86ad', h: '#a5cbd8' };
    const felder = []; for (let z = 4; z < 15; z++) for (let s = 6; s < 15; s++) felder.push(feld(P, s - .46, -z - .46, .92, .92, farbe[bonus[z + ',' + s]] || '#f3e8cc'));
    const sack = pfad('M-88 30C-104-20-70-62-30-70L-44-104C-20-96 20-98 42-108L28-70C72-60 100-16 86 32 40 52-50 50-88 30z', '#d8c7a2') + pfad('M28-70C72-60 100-16 86 32 66 41 42 45 18 46 50 14 46-36 10-70z', '#b09b72') + pfad('M-34-74C-14-68 14-68 32-74L30-64C12-58-14-58-32-64z', '#b5472f') + strich('M-52 14C-58-14-44-38-26-50M-10 28C-14-6-8-34 0-52', '#b09b72', 4);
    return reihe(4, (i) => strich(`M${470 + i * 66} -10L${560 + i * 190} 370`, '#28415a', 4)) + F([P(14.700, 4, -.3), P(15.150, 3.500, -.3), P(15.150, -15.100, -.3), P(0, -15.300, -.3), P(0, -14.700, -.3)], '#000', 'opacity=".35"')
      + F([P(-1, -14.800, -.3), P(14.800, -14.800, -.3), P(14.800, -14.800), P(-1, -14.800)], '#6b3f24') + F([P(14.800, -14.800, -.3), P(14.800, 1, -.3), P(14.800, 1), P(14.800, -14.800)], '#4d2c18') + feld(P, -1, -14.800, 15.800, 16, '#a8703f') + feld(P, -1, -14.550, 15.550, 16, '#c9b58c') + felder.join('')
      + steine.map(([c, s, z]) => wurf(s, -z, .3, .25) + block(s, -z, 0, holz, letter(c))).join('') + oval(640, 306, 84, 26, '#000', 'opacity=".3"') + g(sack, an(606, 262, -4, 1.05)) + wurf(12, -13, .8, .3) + g(block(12.14, -13.42, .4, holz), dreh8(P(12.14, -13.42, .4)));
  } },

  // Schach: im Café gibt der weiße Springer Schach, der schwarze König steht hinter seinen Bauern, links läuft die Uhr.
  schach: { grund: '#7a3b38', bild: () => {
    const P = kamera([2.1, 3.5, 2.3], [5.85, 7.200, .55], 720, 320, 190), W = '#f3e7cd', S = '#3b3540';
    const steht = (i, j, form, f, m = 1) => { const x = i + .5, y = j + .5, [u, v] = P(x, y), s = messe(P, x, y) / 92 * m * 1.15; return F(huelle([...kranz(P, [x, y, 0], [.33, 0, 0], [0, .33, 0], 0, 360, 12), ...kranz(P, [x + .95, y - .25, 0], [.2, 0, 0], [0, .2, 0], 0, 360, 10)]), '#000', 'opacity=".3"') + g(form(f), an(u, v, 0, s)); };
    const felder = []; for (let i = 0; i < 8; i++) for (let j = 4; j < 8; j++) if ((i + j) % 2 === 0) felder.push(feld(P, i, j, 1, 1, '#8a5433'));
    const uhr = pfad('M-64 0V-62C-64-76 64-76 64-62V0z', '#a8693a') + pfad('M50 0V-70C60-68 64-66 64-62V0z', '#6d4225') + [-31, 27].map((x) => kreis(x, -36, 23, '#d9b264') + kreis(x, -36, 19, '#fbf4e2')).join('') + strich('M-31-36V-50M-31-36-22-31M27-36 27-51M27-36 16-41', '#33251a', 3) + recht(-42, -84, 20, 12, '#d9b264', 3) + recht(16, -78, 20, 6, '#d9b264', 3);
    return F([[330, 0], [470, 0], [640, 176], [640, 260], [150, 260], [150, 190]], '#b56a4a') + F([[372, 0], [428, 0], [560, 200], [240, 200]], '#d08d5c') + recht(396, -4, 8, 14, '#3a2320') + pfad('M352 34C352 6 448 6 448 34z', '#d9b264') + pfad('M412 14C436 16 448 24 448 34H420z', '#a67f35') + oval(400, 34, 48, 6, '#fff3c9')
      + feld(P, -8, -4, 34, 17, '#5a3524', -.25) + g(uhr, an(88, 164, 0, 1.15)) + flaeche(P, [[8.4, 8.4, -.25], [9.1, 8.1, -.25], [9.1, 0, -.25], [8.4, 0, -.25]], '#000', 'opacity=".3"') + feld(P, -.4, -.4, 8.8, 8.8, '#6d3f24') + feld(P, 0, 0, 8, 8, '#ecd3a0') + felder.join('')
      + steht(6, 7, koenig, S) + steht(7, 6, bauer, S) + steht(6, 6, bauer, S) + steht(4, 6, springer, W, 1.12);
  } },

  // Labyrinth-Brett: ein Steinplättchen schiebt sich von rechts ins Labyrinth, die Gestalt mit der Laterne wartet auf den Weg zum Kelch.
  'labyrinth-brett': { grund: '#46534f', bild: () => {
    const m = 106, P = isoRaum(148, -66, m), wand = '#7c8a72', h = .2, a = .27, plan = { 0: ['ES', 'EW', 'NEW', 'ESW', 'SW'], 1: ['NS', 'NE', 'EW', 'SW', 'NS'], 2: ['NE', 'EW', 'ESW', 'NW', 'NW'], 3: ['ES', 'SW', 'NES', 'EW', 'SW'], 4: ['NS', 'NE', 'NW', 'ES', 'NW'] };
    const tafel = (x, y, o, stein = wand, z = 0) => { const auf = (s) => o.includes(s), q = (u, v, b, t) => quader(P, x + u, y + v, z, b, t, h, stein); return platte(P, x, y, z, 1, 1, '#e6cd95') + F([P(x, y, z), P(x + 1, y, z), P(x + 1, y + .06, z), P(x, y + .06, z)], '#000', 'opacity=".15"') + (auf('N') ? q(0, 0, a, a) + q(1 - a, 0, a, a) : q(0, 0, 1, a)) + (auf('W') ? '' : q(0, a, a, 1 - 2 * a)) + (auf('E') ? '' : q(1 - a, a, a, 1 - 2 * a)) + (auf('S') ? q(0, 1 - a, a, a) + q(1 - a, 1 - a, a, a) : q(0, 1 - a, 1, a)) + strich(`M${[P(x + 1, y, z + h), P(x + 1, y + 1, z + h), P(x, y + 1, z + h)].map((p) => p.map(Math.round).join(' ')).join('L')}`, '#4d5a4a', 2); };
    const [gx, gy] = P(3.5, .5, 0), [kx, ky] = P(3.5, 2.5, 0);
    const gestalt = oval(16, 0, 34, 11, '#000', 'opacity=".32"') + pfad('M-25 0C-26-34-20-62 0-90 20-62 26-34 25 0 18 9-18 9-25 0z', '#a63c2e') + pfad('M0-90C20-62 26-34 25 0 20 6 12 7 6 7 14-30 10-62 0-90z', '#702419') + oval(-3, -55, 11, 14, '#2a1a18') + strich('M14-36 34-42', '#702419', 8) + strich('M34-42V-32', '#d9b264', 3) + recht(26, -32, 16, 21, '#ffd86a', 3) + recht(24, -34, 20, 4, '#6d4a1e') + recht(24, -12, 20, 4, '#6d4a1e');
    const kelch = oval(12, 0, 28, 9, '#000', 'opacity=".32"') + pfad('M-18 0C-18-8-5-8-5-20V-28H5V-20C5-8 18-8 18 0 18 7-18 7-18 0z', '#e0a92e') + pfad('M-24-68C-24-40-14-28 0-28S24-40 24-68z', '#f0bf45') + pfad('M6-68H24C24-40 14-28 2-28 8-40 8-54 6-68z', '#b57f1c') + oval(0, -68, 24, 8, '#ffe08a') + oval(0, -67, 18, 5, '#8a5c14') + kreis(-6, -50, 5, '#a63c2e');
    let bild = ''; for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { if (y === 1) bild += x < 4 ? tafel(x - .55, 1, plan[1][x]) : ''; else if (x < 4) bild += tafel(x, y, plan[y][x]); if (y === 0 && x === 3) bild += g(gestalt, an(gx, gy + 6, 0, 1.25)); if (y === 1 && x === 3) bild += schlag(P, 3.45, 1, -.3, 1, 1, .5, .3) + tafel(3.45, 1, 'NS', '#c2a46c'); }
    return reihe(7, (i) => strich([[P(3 + i, -4, -.3), P(3 + i, 7, -.3)], [P(3, -3.6 + i * 1.2, -.3), P(11, -3.6 + i * 1.2, -.3)]].map((l) => 'M' + l.map((p) => p.map(Math.round).join(' ')).join('L')).join(''), '#36423f', 5)) + F([[5.35, 1.36], [4.95, 1.36], [4.95, 1.14], [4.62, 1.5], [4.95, 1.86], [4.95, 1.64], [5.35, 1.64]].map(([x, y]) => P(x, y, -.3)), '#d9a441') + F([P(4, -.2, -.3), P(4.500, 0, -.3), P(4.500, 6, -.3), P(4, 6, -.3)], '#000', 'opacity=".35"') + F([P(4, 0, -.3), P(4, 6, -.3), P(4, 6), P(4, 0)], '#4a5748') + bild + g(kelch, an(kx, ky + 8, 0, 1.3));
  } },

  // Schatzinsel: Schaufel und halb freigelegte Truhe im Sand, dahinter die türkise Lagune mit Ruderboot, Riff und Wrack.
  schatzinsel: { grund: '#f3dca4', bild: () => {
    const palme = (x, y, s, w) => g(pfad('M-9 4C-4-40 0-80 16-122L26-118C14-78 12-40 12 4z', '#9a6b3d') + pfad('M3 4C8-40 10-80 21-120L26-118C14-78 12-40 12 4z', '#6f4826') + [[-128, 1], [-84, .92], [-34, .95], [18, 1], [62, .9], [150, .8]].map(([a, m], i) => g(pfad('M0 0C22-24 58-24 84 8 60-4 44-4 34 6 24 0 12 4 0 0z', i % 2 ? '#2f7d4f' : '#4a9a5c'), an(21, -120, a + 40, m))).join('') + kreis(16, -112, 7, '#6f4826') + kreis(27, -110, 7, '#5a3a1f'), an(x, y, w, s));
    const gold = '#f2bf3f', muenze = (x, y) => oval(x, y + 3, 13, 7, '#b07a1d') + oval(x, y, 13, 7, gold) + oval(x, y, 8, 4, '#d99a28');
    const boot = pfad('M-62-14C-40-20 40-20 66-18 58 6 40 18 0 18-34 18-54 6-62-14z', '#8a4b2a') + pfad('M-62-14C-40-24 40-24 66-18 40-8-36-6-62-14z', '#4f2a18') + strich('M-58-9C-34 0 36-2 62-12', '#d8a469', 4) + strich('M-20-14 -4-7M18-16 30-8', '#c08a52', 7) + strich('M-34-12 -78 10', '#d8a469', 5);
    const wrack = pfad('M-60 6-48-26-20-14-8-30 20-16 48-34 60 6z', '#5b4334') + pfad('M20-16 48-34 60 6H16z', '#443126') + strich('M4-18 22-84', '#5b4334', 7) + pfad('M18-76C42-70 48-52 38-34 32-44 24-48 12-46z', '#e9dcc0') + strich('M-2-54 36-44', '#5b4334', 4);
    return recht(0, 0, 640, 84, '#bfe6ec') + pfad('M40 40C44 24 66 26 72 34 84 26 104 34 102 44H40zM420 34C426 18 452 20 458 30 474 24 490 32 488 42H420z', '#f4fbfb') + recht(0, 82, 640, 130, '#1f9aa6') + pfad('M0 112C160 100 420 126 640 108V230H0z', '#3fbdbd') + g(wrack, an(214, 96, -5, 1)) + pfad('M130 108C170 98 200 102 226 100 260 98 300 104 316 112 270 118 180 120 130 108z', '#f0f8f2') + pfad('M146 110C190 104 262 104 300 112 250 116 190 116 146 110z', '#d9b26c')
      + strich('M40 134h54M350 132h70M516 126h60M300 152h40', '#9fe0dc', 4) + pfad('M0 196C70 172 130 188 210 176 320 160 430 190 520 168 570 158 610 160 640 152V240H0z', '#9fe0dc') + pfad('M0 212C80 186 140 204 220 190 330 174 430 206 530 182 580 172 612 174 640 166V360H0z', '#f3dca4') + pfad('M0 226C80 200 140 218 220 204 330 188 430 220 530 196 580 186 612 188 640 180V166C612 174 580 172 530 182 430 206 330 174 220 190 140 204 80 186 0 212z', '#dcbf80')
      + oval(488, 212, 76, 12, '#b9944f', 'opacity=".6"') + g(boot, an(476, 196, -4, 1.050))
      + [[524, 232, 100], [546, 246, 96], [532, 264, 100], [556, 282, 104], [536, 302, 112], [552, 324, 116]].map(([x, y, w]) => oval(x, y, 9, 5, '#c39f5c', `transform="rotate(${w - 90} ${x} ${y})"`)).join('')
      + oval(76, 272, 66, 14, '#b9944f', 'opacity=".6"') + palme(46, 264, 1.500, -2) + palme(612, 250, 1.1, 8)
      // Grube, Truhe und Schaufel
      + pfad('M128 316C150 282 240 268 322 270 414 270 488 288 500 318 508 352 440 372 312 372 186 372 116 350 128 316z', '#e0bf7c') + pfad('M150 322C172 294 250 284 322 284 404 284 470 298 478 322 480 350 420 366 312 366 200 366 142 350 150 322z', '#8f6a38')
      + pfad('M222 214C222 166 246 150 268 148L424 156C446 160 458 182 456 220z', '#a8602f') + pfad('M238 214C238 178 254 164 272 162L416 169C432 172 442 190 440 219z', '#5a2f18') + strich('M222 214C222 166 246 150 268 148L424 156C446 160 458 182 456 220', '#e0b04a', 7)
      + pfad('M214 226 464 232 452 344H226z', '#a8602f') + pfad('M430 231 464 232 452 344H424z', '#743e1d') + strich('M222 264 456 268M226 304 452 306', '#743e1d', 4) + pfad('M222 226C236 196 262 206 276 198 300 184 322 200 340 192 366 182 384 204 404 200 428 196 446 212 456 232z', gold) + pfad('M340 192C366 182 384 204 404 200 428 196 446 212 456 232H380C372 214 356 204 340 192z', '#d99a28') + [[262, 214], [300, 208], [344, 212], [388, 216], [424, 222], [324, 222], [282, 224]].map((p) => muenze(...p)).join('') + F([[366, 206], [380, 190], [396, 206], [381, 222]], '#c8372d') + F([[381, 222], [396, 206], [380, 190], [383, 206]], '#8f2018')
      + F([[212, 224], [466, 230], [465, 244], [213, 238]], '#e0b04a') + F([[250, 239], [270, 239], [271, 344], [253, 344]], '#e0b04a') + F([[404, 242], [424, 243], [419, 344], [401, 344]], '#b98528') + recht(316, 232, 44, 44, '#e0b04a', 5) + kreis(338, 250, 7, '#3b2413') + F([[335, 250], [341, 250], [343, 267], [333, 267]], '#3b2413')
      + pfad('M140 330C190 314 226 338 280 326 340 314 380 340 430 326 460 320 484 324 496 330 508 366 440 380 312 380 186 380 120 366 140 330z', '#f3dca4') + pfad('M140 330C190 314 226 338 280 326 340 314 380 340 430 326 460 320 484 324 496 330L494 340C460 330 436 338 424 342 380 350 340 326 280 338 226 350 190 326 142 342z', '#dcbf80')
      + g(recht(-6, -176, 12, 130, '#c08a52') + recht(1, -176, 5, 130, '#8f6032') + recht(-22, -188, 44, 13, '#a8602f', 6) + pfad('M-24-50H24V-10C24 6 14 20 0 28-14 20-24 6-24-10z', '#aab6bc') + pfad('M4-50H24V-10C24 6 14 20 4 26z', '#77858c') + recht(-9, -60, 18, 30, '#77858c', 3), an(186, 312, -14, 1.100)) + pfad('M138 346C146 326 172 318 192 322 214 324 232 334 240 348 214 358 160 358 138 346z', '#f7e4b4') + pfad('M192 322C214 324 232 334 240 348 222 355 202 356 186 355 208 346 210 334 192 322z', '#dcbf80');
  } },

  // Gebietskampf: an der Landenge zwischen zwei Küsten von Meridia stoßen rote und blaue Fahnen zusammen, am Kartenrand liegen die Würfel.
  gebietskampf: { grund: '#4b3a2a', bild: () => {
    const P = kamera([.2, -7.4, 5.6], [0, .35, 0], 560, 320, 196), rot = '#c23a30', blau = '#2d62a8', gelb = '#d99f2b';
    const land = (p, f) => { const oben = p.map(([x, y]) => P(x, y, .16)); return F(huelle([]).concat(p.map(([x, y]) => P(x + .16, y - .12, 0))), '#000', 'opacity=".28"') + p.map((a, i) => { const b = p[(i + 1) % p.length]; return b[0] > a[0] || b[1] > a[1] ? '' : ''; }).join('') + F(p.map(([x, y]) => P(x, y, 0)), ton(f, .55)) + p.map((a, i) => { const b = p[(i + 1) % p.length]; return (b[0] - a[0]) * -1 < 0 ? F([P(...a, 0), P(...b, 0), P(...b, .16), P(...a, .16)], ton(f, .62)) : ''; }).join('') + F(oben, f); };
    const linie = (p) => strich('M' + p.map(([x, y]) => P(x, y, .16).map(Math.round).join(' ')).join('L'), '#4b3a2a', 3, 'stroke-dasharray="8 7"');
    const fahne = (x, y, f, zahl, s = 1, links = false) => { const [u, v] = P(x, y, .16), q = messe(P, x, y) / 86 * s, k = links ? -1 : 1; return g(F([[0, 0], [58, -10], [98, -8], [60, 0], [6, 6]], '#000', 'opacity=".28"') + recht(-3, -118, 7, 118, '#e8d9b0') + recht(1, -118, 3, 118, '#a58c5a') + kreis(0, -120, 6, '#d9b264') + g(pfad('M3-114C24-126 42-102 78-114L68-90 80-64C44-52 26-76 3-64z', f) + pfad('M42-109C54-107 64-109 78-114L68-90 80-64C64-59 54-60 42-62z', ton(f, .76)), '', k < 0 ? 'transform="scale(-1 1)"' : '') + oval(0, 2, 15, 6, ton(f, .7)) + oval(0, -2, 15, 6, f) + wert(zahl, k * 32, -87, 24, '#fff6df', 2), an(u, v, 0, q)); };
    const west = [[-4.6, 2.5], [-3.2, 3], [-1.7, 2.7], [-1, 1.9], [-1.2, 1.1], [-.5, .65], [.1, .55], [.1, -.1], [-.6, -.25], [-1.1, -.9], [-1.5, -1.8], [-2.7, -2.1], [-3.8, -1.5], [-4.8, -.6], [-5, 1]], ost = [[.1, .55], [.8, .75], [1.2, 1.5], [2, 2.6], [3.4, 2.9], [4.7, 2.2], [5, .9], [4.4, -.5], [3.6, -1.6], [2.3, -1.9], [1.4, -1.2], [.9, -.3], [.1, -.1]], nord = [[-.6, 4.6], [.6, 4.8], [1.4, 4.1], [.7, 3.3], [-.3, 3.5]];
    return pfad('M0 0H640V120H0z', '#7f7a4c') + reihe(6, (i) => pfad(`M${i * 122 - 40} 0L${i * 122 - 14} 0 ${i * 116 - 6} 120H${i * 116 - 46}z`, '#6b673f')) + pfad('M250 0H390L430 120H210z', '#e8d59e') + pfad('M250 0H266L236 120H210z', '#5a5634') + pfad('M374 0H390L430 120H404z', '#5a5634')
      + feld(P, -14, -8, 28, 15, '#5f4029', -.1) + F([P(-6.3, -3.4, -.1), P(6.700, -3.500, -.1), P(6.700, 5, -.1), P(6, 5.2, -.1)], '#000', 'opacity=".3"') + feld(P, -6.3, -3.2, 12.6, 8.5, '#ecdcae') + feld(P, -5.95, -2.850, 11.9, 7.8, '#7fa89f')
      + reihe(7, (i) => { const [x, y] = P(-5.200 + i * 1.7, i % 2 ? -2.4 : 3.7); return strich(`M${Math.round(x)} ${Math.round(y)}q8-6 16 0t16 0`, '#b4d0c4', 3); })
      + land(nord, '#b7b56c') + land(west, '#d9b577') + land(ost, '#c9c08a') + linie([[-1.2, 1.1], [-2.6, .8], [-3.2, 3]]) + linie([[-2.6, .8], [-3, -.4], [-4.8, -.6]]) + linie([[-3, -.4], [-1.1, -.9]]) + linie([[1.2, 1.5], [2.5, .9], [3.4, 2.9]]) + linie([[2.5, .9], [2.7, -.4], [4.4, -.5]]) + linie([[2.7, -.4], [1.4, -1.2]]) + strich('M' + [P(.1, .55, .16), P(.1, -.1, .16)].map((p) => p.map(Math.round).join(' ')).join('L'), '#4b3a2a', 5)
      + fahne(.5, 3.9, gelb, 2, .9) + fahne(-2.6, 1.9, rot, 3, .95) + fahne(3.1, 1.700, blau, 4, .95, true) + fahne(-4, .3, rot, 2) + fahne(4.1, .400, blau, 1, 1, true) + fahne(-1, .1, rot, 8, 1.55) + fahne(1.35, .1, blau, 5, 1.55, true)
      + wuerfel(...P(-2.35, -2.9), 40, [6, 3], '#c8463a', '#fff3dd') + wuerfel(...P(-1.300, -3), 40, [5, 3], '#c8463a', '#fff3dd') + wuerfel(...P(1.3, -2.9), 40, [4, 5], '#3b74bd', '#fff3dd');
  } },

  // Städtehandel: Insel Aurelia aus der Luft, zwischen Kornfeld, Wald und Lehmgrube verbindet eine Straße zwei Städte, am Steg liegt ein Handelsschiff.
  staedtehandel: { grund: '#2487a8', bild: () => {
    const P = kamera([-.6, -8.6, 7.8], [0, -.75, 0], 820, 320, 176), w = Math.sqrt(3), Z = zufall(4711);
    const hex = (x, y, q = 1, z = 0) => Array.from({ length: 6 }, (_, i) => { const a = (i * 60 + 30) * Math.PI / 180; return [x + Math.cos(a) * q, y + Math.sin(a) * q, z]; });
    const orte = [[-w, 1.5, 'berg'], [0, 1.5, 'wald'], [w, 1.5, 'berg'], [-1.5 * w, 0, 'wald'], [-w / 2, 0, 'wiese'], [w / 2, 0, 'korn'], [1.5 * w, 0, 'wald'], [-w, -1.5, 'korn'], [0, -1.5, 'lehm'], [w, -1.5, 'wiese']], farben = { berg: '#8e94a0', wald: '#2f7044', wiese: '#8fc46a', korn: '#e6bd46', lehm: '#c4683f' };
    const bild = (x, y, inhalt, s = 1) => { const [u, v] = P(x, y); return g(inhalt, an(u, v, 0, messe(P, x, y) / 72 * s)); };
    const baum = oval(8, 1, 16, 5, '#000', 'opacity=".25"') + F([[-13, 0], [0, -40], [13, 0]], '#4f9a5c') + F([[0, -40], [13, 0], [1, 0]], '#245a36'), schaf = oval(5, 1, 14, 5, '#000', 'opacity=".22"') + oval(0, -9, 13, 9, '#fbf6ea') + oval(12, -12, 5, 6, '#3a3330') + strich('M-6-2v4M5-2v4', '#3a3330', 3), gipfel = F([[24, 6], [70, 8], [20, -4]], '#000', 'opacity=".2"') + F([[-44, 6], [-8, -58], [34, 6]], '#a7adb8') + F([[-8, -58], [34, 6], [2, 6]], '#666c7a') + F([[-8, -58], [-19, -38], [-8, -42], [-3, -36], [4, -40]], '#f6f7f5');
    const inhalt = { berg: (x, y) => bild(x - .1, y - .25, gipfel, 1.15), wiese: (x, y) => bild(x - .35, y + .25, schaf) + bild(x + .3, y - .05, schaf, 1.1) + bild(x - .2, y - .45, schaf, 1.15), wald: (x, y) => [[-.35, .5], [.2, .45], [-.6, .1], [0, .1], [.55, .1], [-.3, -.35], [.3, -.38]].map(([a, b]) => bild(x + a, y + b, baum, 1.1)).join(''),
      korn: (x, y) => reihe(5, (i) => F([P(x - .62 + i * .28, y + .42 - Math.abs(i - 2) * .05), P(x - .5 + i * .28, y + .42), P(x - .5 + i * .28, y - .45), P(x - .62 + i * .28, y - .45)], i % 2 ? '#c4952c' : '#f5d877')), lehm: (x, y) => [[.66, '#9c4a2a'], [.44, '#7d3820'], [.2, '#5e2816']].map(([q, f]) => F(hex(x, y, q).map((p) => P(...p)), f)).join('') + F([P(x - .05, y + .65), P(x + .1, y + .65), P(x + .08, y), P(x - .02, y)], '#d98a5c') };
    const stadt = (f) => { const Q = isoRaum(0, 0, 30); return schlag(Q, -.9, -.9, 0, 2, 1.8, 1, .28) + haus(Q, -.9, -.9, 1, .9, .9, .6, '#f3e6c8', f, 'y') + quader(Q, .25, -.9, 0, .7, .7, 1.7, '#efe0be') + F([Q(.25, -.2, 1.7), Q(.95, -.2, 1.7), Q(.6, -.55, 2.7)], f) + F([Q(.95, -.9, 1.7), Q(.95, -.2, 1.7), Q(.6, -.55, 2.7)], ton(f, .7)) + haus(Q, -.2, .1, 1.2, .85, .8, .6, '#f3e6c8', f); };
    const schiff = oval(14, 8, 66, 12, '#0c4a63', 'opacity=".5"') + pfad('M-58-16C-20-10 30-10 62-24 56 2 40 14 20 14H-34C-50 12-56 0-58-16z', '#8a4b2a') + pfad('M30-13C44-16 54-20 62-24 56 2 40 14 20 14 28 6 30-4 30-13z', '#5f3019') + recht(-3, -100, 6, 90, '#5f3019') + pfad('M4-94C36-84 42-54 34-26 24-30 14-30 4-28z', '#f6ecd4') + pfad('M-5-88C-30-74-40-48-38-26-26-30-14-30-5-28z', '#d9c9a2') + F([[-3, -100], [-26, -108], [-3, -114]], '#c23a30') + recht(-34, -28, 18, 14, '#c79a55') + recht(-14, -26, 16, 12, '#a8763a');
    const kueste = huelle(orte.flatMap(([x, y]) => hex(x, y, 1.300))), pz = (p) => p.map(([x, y]) => P(x, y)), strasse = [[-w / 2, -1], [0, -.5], [w / 2, -1], [w, -.5]];
    const weg = (f, b) => strich('M' + strasse.map((p) => P(...p).map(Math.round).join(' ')).join('L'), f, b);
    return reihe(18, () => { const x = Z(0, 620), y = Z(6, 350); return strich(`M${Math.round(x)} ${Math.round(y)}q9-7 18 0t18 0`, '#5bb0c9', 3); }) + F(pz(huelle(orte.flatMap(([x, y]) => hex(x, y, 1.62)))), '#54b9c9') + F(pz(kueste.map(([x, y]) => [x + .1, y - .16])), '#0c4a63', 'opacity=".4"') + F(pz(kueste), '#f0d9a0')
      + orte.map(([x, y, a]) => F(hex(x, y, .985).map((p) => P(...p)), farben[a])).join('') + weg('#6b4a2c', 13) + weg('#e7cf9b', 8)
      + [...orte].map(([x, y, a]) => inhalt[a](x, y)).join('') + bild(-w / 2, -1, stadt('#c23a30'), 1.05) + bild(w, -.5, stadt('#2d62a8'), 1.05)
      + F([P(-.62, -2.55), P(-.32, -2.55), P(-.32, -3.500), P(-.62, -3.500)], '#c08a52') + F([P(-.42, -2.55), P(-.32, -2.55), P(-.32, -3.500), P(-.42, -3.500)], '#8a5c34') + bild(-1.65, -3.300, schiff, 1);
  } },
};

// Drehung für den angehobenen Jokerstein.
function dreh8([x, y]) { return `rotate(9 ${Math.round(x)} ${Math.round(y)})`; }
// Kennzeichen am Lebensauto: zwei kleine Herzen statt Buchstaben.
function zweiHerzen() { return [306, 334].map((x) => pfad('M0 8C-12-1-9-8-4-8-1.500-8 0-6.500 0-4.500 0-6.500 1.500-8 4-8 9-8 12-1 0 8z', '#d8402f', `transform="${an(x, 301)}"`)).join(''); }
