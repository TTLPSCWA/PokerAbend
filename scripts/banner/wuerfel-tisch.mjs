// Banner der übrigen Würfelspiele. Jede Szene hat einen eigenen Ort und eine eigene Kamera (kam), alle Würfel sind echte Körper im Raum.
import { F, an, g, kreis, mische, oval, pfad, recht, reihe, strich, ton, wert, wuerfel, zufall } from './zeichnen.mjs';

const G = Math.PI / 180, z1 = (v) => Math.round(v * 10) / 10, z3 = (v) => Math.round(v * 1000) / 1000;
// Kamera: X nach rechts, Y nach hinten, Z nach oben. nick ist der Blick von oben (90 = senkrecht), gier dreht um die Hochachse, fern gibt Fluchtung.
function kam({ x, y, m = 1, nick = 35, gier = 0, fern = 0 }) {
  const c = Math.cos(gier * G), s = Math.sin(gier * G), sn = Math.sin(nick * G), cn = Math.cos(nick * G);
  const K = (X, Y, Z = 0) => { const a = X * c - Y * s, t = X * s + Y * c, f = fern ? fern / (fern + t * cn - Z * sn) : 1; return [x + a * m * f, y - (Z * cn + t * sn) * m * f]; };
  // Helligkeit einer Fläche aus ihrer Richtung, Licht von links oben vorn.
  K.licht = ([a, b, d]) => { const w = (a * c - b * s) * -.46 + (a * s + b * c) * -.34 + d * .82; return w > .42 ? 1 + (w - .42) * .85 : w > -.46 ? .74 + (w + .46) * .295 : Math.max(.55, .74 + (w + .46) * .4); };
  // Schatten eines Punktes auf der Ebene boden: nach rechts und leicht nach vorn.
  K.fall = (X, Y, Z, boden = 0) => { const h = Z - boden, a = h * .6, b = -h * .16; return K(X + a * c + b * s, Y - a * s + b * c, boden); };
  return Object.assign(K, { m, sn, cn });
}
const flaeche = (p) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
function huelle(p) { const q = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]), halb = (l) => { const h = []; for (const e of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (e[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (e[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(e); } return h.slice(0, -1); }; return [...halb(q), ...halb([...q].reverse())]; }
// Vieleck mit gerundeten Ecken, rad in Bildpunkten.
const rund = (p, rad, fuell, extra = '') => pfad(p.map((e, i) => { const zu = (o) => { const l = Math.hypot(o[0] - e[0], o[1] - e[1]) || 1, t = Math.min(.5, rad / l); return [z1(e[0] + (o[0] - e[0]) * t), z1(e[1] + (o[1] - e[1]) * t)]; }; return `${i ? 'L' : 'M'}${zu(p[(i + p.length - 1) % p.length]).join(' ')}Q${z1(e[0])} ${z1(e[1])} ${zu(p[(i + 1) % p.length]).join(' ')}`; }).join('') + 'z', fuell, extra);
// Bild auf eine Fläche im Raum legen: Ursprung p, u und v als Punkte eine Einheit weiter.
const auf = (p, u, v, inhalt) => g(inhalt, `matrix(${[u[0] - p[0], u[1] - p[1], v[0] - p[0], v[1] - p[1]].map(z3).join(' ')} ${z1(p[0])} ${z1(p[1])})`);
// Licht auf Holz und Metall: hellt warm auf statt nach Weiß.
const warm = (farbe, w) => w > 1 ? mische(farbe, '#ffe2a8', w - 1) : ton(farbe, w);
// Quader im Raum, nur sichtbare Seiten.
function block(K, x, y, z, b, t, h, farbe, oben) {
  const e = (i, j, k) => K(x + i * b, y + j * t, z + k * h), seiten = [[[0, 1, 0], [[1, 1, 0], [0, 1, 0], [0, 1, 1], [1, 1, 1]]], [[-1, 0, 0], [[0, 1, 0], [0, 0, 0], [0, 0, 1], [0, 1, 1]]], [[1, 0, 0], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]], [[0, -1, 0], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [[0, 0, 1], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]]];
  return seiten.map(([n, p]) => { const q = p.map((w) => e(...w)); return flaeche(q) < -.5 ? F(q, n[2] && oben || warm(farbe, K.licht(n))) : ''; }).join('');
}
const wurfschatten = (K, x, y, z, b, t, h, st = .3) => F(huelle([0, 1].flatMap((i) => [0, 1].flatMap((j) => [K(x + i * b, y + j * t, z), K.fall(x + i * b, y + j * t, z + h, z)]))), '#000', `opacity="${st}"`);
const ACHSE = { 1: [1, 0, 0], 6: [-1, 0, 0], 2: [0, 1, 0], 5: [0, -1, 0], 3: [0, 0, 1], 4: [0, 0, -1] };
const AUGEN = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
const kreuzp = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d], punktp = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
// Würfel im Raum: Mitte der Unterseite bei x/y/z, Kante k, Augen oben und vorn. dreh = [Hochachse, nach vorn, zur Seite] in Grad; alle sechs Seiten folgen dem echten Würfel.
function wurf(K, x, y, z, k, [o, v], { d = [0, 0, 0], farbe = '#f4ecd9', auge = '#2b2622', st = .3, boden = z, eins = auge } = {}) {
  wuerfel(0, 0, 1, [o, v]); // wirft einen Fehler, wenn oben und vorn nicht nebeneinander liegen
  const re = kreuzp(ACHSE[o], ACHSE[v]), [A, N, R] = d.map((w) => w * G);
  const D = ([a, b, c]) => { [a, c] = [a * Math.cos(R) + c * Math.sin(R), c * Math.cos(R) - a * Math.sin(R)]; [b, c] = [b * Math.cos(N) - c * Math.sin(N), c * Math.cos(N) + b * Math.sin(N)]; return [a * Math.cos(A) - b * Math.sin(A), b * Math.cos(A) + a * Math.sin(A), c]; };
  const P = (p, q = p) => { const [a, b, c] = D(q); return [x + a * k / 2, y + b * k / 2, z + k / 2 + c * k / 2]; }, ecken = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => P([a, b, c]))));
  const seiten = Object.entries(ACHSE).map(([n, w]) => ({ n: Number(n), r: [punktp(w, re), -punktp(w, ACHSE[v]), punktp(w, ACHSE[o])] }));
  return (st ? rund(huelle(ecken.map((e) => K.fall(...e, boden))), k * K.m * .08, '#000', `opacity="${st}"`) : '') + rund(huelle(ecken.map((e) => K(...e))), k * K.m * .09, ton(farbe, .97)) + seiten.map(({ n, r }) => {
    const u = r[0] ? [0, 1, 0] : [1, 0, 0], w = kreuzp(r, u), pt = (a, b) => K(...P(r.map((q, i) => q + u[i] * a + w[i] * b))), eck = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => pt(a * .97, b * .97));
    if (flaeche(eck) > -1) return '';
    const rad = n === 1 ? .27 : .185;
    return rund(eck, k * K.m * .1, ton(farbe, K.licht(D(r)))) + AUGEN[n].map(([a, b]) => { const m = pt(a * .52, b * .52), i = pt(a * .52 + rad, b * .52), j = pt(a * .52, b * .52 + rad); return `<ellipse rx="1" ry="1" fill="${n === 1 ? eins : auge}" transform="matrix(${[i[0] - m[0], i[1] - m[1], j[0] - m[0], j[1] - m[1], m[0], m[1]].map((q) => Math.round(q * 100) / 100).join(' ')})"/>`; }).join('');
  }).join('');
}
// Stehende Walze: Mitte des Bodens x/y/z, Radius rad, Höhe h.
function walze(K, x, y, z, rad, h, farbe, oben = ton(farbe, 1.25)) {
  const [a, b] = K(x, y, z), c = K(x, y, z + h)[1], q = rad * K.m, s = q * K.sn;
  return pfad(`M${z1(a - q)} ${z1(c)}V${z1(b)}A${z1(q)} ${z1(s)} 0 0 0 ${z1(a + q)} ${z1(b)}V${z1(c)}z`, ton(farbe, .95)) + pfad(`M${z1(a + q * .35)} ${z1(c)}V${z1(b + s * .937)}A${z1(q)} ${z1(s)} 0 0 0 ${z1(a + q)} ${z1(b)}V${z1(c)}z`, ton(farbe, .74)) + oval(a, c, q, s, oben);
}

// Becher als Kegelstumpf: Mitte der Öffnung x/y/z, Radius der Öffnung a, des Bodens b, Höhe h. kipp legt ihn nach hinten, d dreht ihn; baender = Lage der Zierringe.
function becher(K, x, y, z, a, b, h, farbe, { kipp = 0, d = 0, baender = [], ring = '#c9793f', st = .3 } = {}) {
  const k = kipp * G, w = d * G, kr = (t, rad, P = K) => Array.from({ length: 36 }, (_, i) => { const p = rad * Math.cos(i * 10 * G), q = rad * Math.sin(i * 10 * G), v = q * Math.cos(k) + t * Math.sin(k), o = t * Math.cos(k) - q * Math.sin(k); return P(x + p * Math.cos(w) - v * Math.sin(w), y + p * Math.sin(w) + v * Math.cos(w), z + o); }), R = (t) => a + (b - a) * t;
  const halb = huelle, leib = halb([...kr(0, a), ...kr(h, b)]), offen = flaeche(kr(0, a)) > 0, teil = (t, u) => F(halb([...kr(h * t, R(t)), ...kr(h * u, R(u))]), ring);
  return (st ? F(halb([...kr(0, a, K.fall), ...kr(h, b, K.fall), ...(kipp ? [] : kr(0, a))]), '#000', `opacity="${st}"`) : '') + F(leib, farbe) + (offen ? '' : [...baender].map(([t, u]) => teil(t, u) + F(halb([...kr(h * u, R(u) - .5), ...kr(h, b)]), farbe)).join('')) + (offen ? baender.map(([t, u]) => teil(t, u) + F(halb([...kr(h * t, R(t) + .5), ...kr(0, a)]), farbe)).join('') : '') + (() => { const s1 = kr(0, a), s2 = kr(h, b), n = offen ? [30, 31, 32, 33, 34, 35, 0, 1, 2, 3] : [31, 32, 33, 34, 35, 0, 1, 2]; return F([...n.map((i) => s1[i]), ...[...n].reverse().map((i) => s2[i])], '#000', 'opacity=".26"'); })()
    + (offen ? F(kr(0, a), ton(farbe, 1.35)) + F(kr(0, a * .88), '#17110f') : F(kr(h, b), ton(farbe, 1.3)) + F(kr(h, b * .84), ton(farbe, 1.12)));
}

export default {
  // Mäxchen: am Tresen hebt eine Hand den Lederbecher an, darunter liegen 2 und 1.
  maexchen: { grund: '#4a2419', bild: () => {
    const K = kam({ x: 320, y: 290, nick: 33 }), leder = '#a4552c', haut = '#d99a6c', flasche = (x, b, h, f) => pfad(`M${x} 128V${128 - h * .62}q0-14 ${b * .3}-20V${128 - h}h${b * .4}V${128 - h * .62 - 20}q${b * .3} 6 ${b * .3} 20V128z`, f) + recht(x + b * .12, 128 - h * .45, b * .14, h * .36, ton(f, 1.25)) + recht(x + b * .7, 128 - h * .6, b * .3, h * .6, ton(f, .75)) + recht(x, 128 - h * .4, b, h * .24, '#d8b98a');
    return recht(0, 0, 640, 140, '#2a1512') + flasche(20, 46, 130, '#3f5a3a') + flasche(86, 40, 104, '#8a4a1e') + flasche(420, 44, 118, '#8a4a1e') + flasche(484, 50, 96, '#3f5a3a') + flasche(556, 42, 88, '#6d3a2a') + recht(0, 128, 640, 14, '#5d3222')
      + recht(0, 142, 640, 218, '#7a3f27') + recht(0, 142, 640, 7, '#a2603c') + strich('M0 196q150 10 320 2t320 6M60 236q120-8 210 0M430 250q90 8 210-2M0 292q90 8 150 2', '#64311e', 3) + recht(0, 330, 640, 30, '#c08a3e') + recht(0, 330, 640, 7, '#e6bd70') + recht(0, 352, 640, 8, '#8a5d26')
      + oval(556, 262, 58, 26, '#000', 'opacity=".25"') + pfad('M498 126H592L584 256C570 268 520 268 506 256z', '#e2a33c') + pfad('M566 126H592L584 256Q576 262 566 264z', '#b87a24') + pfad('M494 118q2-22 24-18 10-14 28-4 22-12 32 4 22 0 18 24-8 14-20 8-10 14-22 2-14 12-26 0-28 12-34-16z', '#f6ead0') + pfad('M514 146h12l4 98h-10z', '#f3c668')
      + oval(330, 280, 168, 40, '#000', 'opacity=".32"')
      + g(oval(0, 92, 116, 44, ton(leder, .7)) + oval(0, 95, 104, 37, '#24100c') + pfad('M-74-108C-74-128 74-128 74-108L116 92C112 62 60 48 0 48-60 48-112 62-116 92z', leder) + pfad('M30-122C60-120 74-116 74-108L116 92C113 74 92 62 66 55z', ton(leder, .72)) + pfad('M-56-110-84 62-70 58-44-114z', ton(leder, 1.22)) + oval(0, -110, 73, 14, ton(leder, 1.3)) + strich('M-104 44C-70 20 70 20 104 44', '#e3b078', 4, 'stroke-dasharray="11 9"') + strich('M-82-66C-50-84 50-84 82-66', '#e3b078', 4, 'stroke-dasharray="11 9"'), an(312, 128, -9))
      + pfad('M0 60 96 72 104 168 0 206z', '#2f5a6b') + pfad('M0 158 101 138 104 168 0 206z', '#214350') + pfad('M88 68 118 72 124 168 96 172z', '#efe4cc') + pfad('M114 76C160 62 204 60 232 72L236 160C200 176 150 172 120 162z', haut) + pfad('M120 140C160 152 200 152 236 140V160C200 176 150 172 120 162z', ton(haut, .82))
      + reihe(4, (i) => strich(`M218 ${80 + i * 25}q44-8 ${[78, 88, 86, 70][i]} 4`, ton(haut, .7), 26) + strich(`M218 ${77 + i * 25}q44-8 ${[78, 88, 86, 70][i]} 4`, i === 3 ? ton(haut, .92) : ton(haut, 1.08), 23))
      + wurf(K, -46, 0, 0, 76, [2, 3], { d: [16, 0, 0] }) + wurf(K, 58, -14, 0, 76, [1, 3], { d: [-14, 0, 0], eins: '#b3322c' });
  } },
  // Schocken: Turm aus zwölf Bierdeckeln, der dreizehnte rutscht herunter; davor liegt Schock aus, drei Einsen.
  schocken: { grund: '#d79a45', bild: () => {
    const K = kam({ x: 320, y: 262, nick: 27 }), Z = zufall(41), pappe = '#efe2c6', druck = (x, y, q) => oval(x, y, q * .84, q * .84 * K.sn, '#b8372d') + oval(x, y, q * .66, q * .66 * K.sn, pappe) + oval(x, y, q * .34, q * .34 * K.sn, '#b8372d');
    return recht(0, 0, 640, 118, '#2d6468') + reihe(9, (i) => recht(i * 74 + 10, 0, 54, 96, '#387a7e') + recht(i * 74 + 10, 0, 6, 96, '#4b9296') + recht(i * 74 + 58, 0, 6, 96, '#24545a')) + recht(0, 96, 640, 12, '#4b9296') + recht(0, 108, 640, 12, '#1d464b')
      + recht(0, 118, 640, 242, '#d79a45') + F([[0, 118], [90, 118], [0, 178]], '#c98b38') + reihe(5, (i) => strich(`M${-120 + i * 210} 360 ${80 + i * 120} 118`, '#b67a2f', 4))
      + pfad('M150 262C150 292 210 304 250 302L520 316C560 300 480 262 330 240z', '#000', 'opacity=".22"')
      + reihe(12, (i) => { const x = -96 + Z(-5, 5), [a, b] = K(x, 0, i * 13); return walze(K, x, 0, i * 13, 92, 12, i % 2 ? '#d9c8a2' : '#e4d5b2', pappe) + (i === 11 ? druck(a, b - 12 * K.cn, 92) : ''); })
      + g(oval(0, 11, 92, 42, '#b99f70') + oval(0, 0, 92, 42, pappe) + g(druck(0, 0, 92)), an(306, 116, 24))
      + wurf(K, 40, -30, 0, 70, [1, 3], { d: [18, 0, 0], eins: '#b8372d' }) + wurf(K, 152, -14, 0, 70, [1, 5], { d: [-20, 0, 0], eins: '#b8372d' }) + wurf(K, 92, -124, 0, 76, [1, 4], { d: [6, 0, 0], eins: '#b8372d' });
  } },
  // Shut the Box: 6 und 2 sind gefallen, also kippt die Klappe 8 gerade um; 9, 5 und 3 liegen schon.
  shutthebox: { grund: '#3c7a57', bild: () => {
    const K = kam({ x: 320, y: 216, nick: 40, fern: 1100 }), holz = '#b0692f', hell = '#cf8a4a', zu = [9, 5, 3], b = 50, f = '#ecc98d';
    const klappe = (n) => { const x = -225 + (n - 1) * b + 3, w = (zu.includes(n) ? 90 : n === 8 ? 36 : -6) * G, q = (u, v, t = 0) => K(x + u, 88 - v * Math.sin(w) + t * Math.cos(w), 16 + v * Math.cos(w) + t * Math.sin(w));
      if (zu.includes(n)) return wurfschatten(K, x, 6, 4, 44, 82, 18, .3) + block(K, x, 6, 14, 44, 82, 9, '#c98f4e', '#dba764');
      return (n === 8 ? F([K(x + 4, 80, 5), K(x + 48, 80, 5), K(x + 70, 22, 5), K(x + 26, 22, 5)], '#000', 'opacity=".32"') : '') + F([q(0, 82), q(44, 82), q(44, 82, 9), q(0, 82, 9)], n === 8 ? '#fff0cc' : '#f8e3b6') + F([q(0, 0), q(44, 0), q(44, 82), q(0, 82)], n === 8 ? ton(f, .86) : f) + auf(q(0, 82), q(1, 82), q(0, 81), wert(n, 22, 41, 46, '#5a2417', 1.9)); };
    return F([[0, 0], [210, 0], [90, 360], [0, 360]], '#468a64') + F([[270, 0], [470, 0], [350, 360], [150, 360]], '#468a64') + F([[530, 0], [640, 0], [640, 210], [590, 360], [410, 360]], '#468a64') + F([[0, 66], [640, 0], [640, 18], [0, 84]], '#3c7a57')
      + wurfschatten(K, -262, -160, 0, 524, 300, 60, .3)
      + block(K, -262, 122, 0, 524, 18, 60, holz, hell) + F([K(-244, -142, 4), K(244, -142, 4), K(244, 122, 4), K(-244, 122, 4)], '#1f4a63') + F([K(-244, 122, 4), K(-244, 122, 58), K(-244, -142, 58), K(-244, -142, 4)], ton(holz, .6)) + F([K(-244, 122, 4), K(-214, 122, 4), K(-214, -142, 4), K(-244, -142, 4)], '#173a4f')
      + block(K, -244, 84, 4, 488, 38, 11, '#7d431f', '#94572b') + block(K, -244, 80, 4, 488, 9, 14, '#d9a441', '#efc873') + [1, 2, 4, 6, 7, 3, 5, 9, 8].map(klappe).join('')
      + block(K, 244, -160, 0, 18, 300, 60, holz, hell) + block(K, -262, -160, 0, 18, 300, 60, holz, hell)
      + wurf(K, -58, -62, 4, 76, [6, 4], { d: [20, 0, 0] }) + wurf(K, 62, -68, 4, 76, [2, 4], { d: [-16, 0, 0] })
      + block(K, -262, -160, 0, 524, 18, 40, holz, hell);
  } },
  // Zehntausend: auf der Seekiste liegen drei Einsen gesichert in der Reihe, drei Würfel rollen noch; der Zählstift steht kurz vor dem Ziel.
  zehntausend: { grund: '#a9dde0', bild: () => {
    const K = kam({ x: 330, y: 206, nick: 42, gier: 24 }), holz = '#8f5730', eisen = '#5c7180', linie = (a, b, f, w) => strich(`M${a.map(z1).join(' ')}L${b.map(z1).join(' ')}`, f, w);
    const band = (x) => F([K(x, -124, 2), K(x + 34, -124, 2), K(x + 34, 156, 2), K(x, 156, 2)], '#7f96a5') + F([K(x, -124, 2), K(x + 34, -124, 2), K(x + 34, -124, -150), K(x, -124, -150)], eisen) + reihe(4, (i) => oval(...K(x + 17, -96 + i * 76, 2), 6, 4.5, '#b9cad3')) + kreis(...K(x + 17, -124, -28), 5.5, '#93a7b3');
    return oval(150, 46, 100, 18, '#dff2ee') + oval(230, 52, 80, 13, '#dff2ee') + recht(0, 52, 640, 60, '#2a8b98') + strich('M150 64h70M240 74h90M400 62h60M540 72h70', '#7cc7cd', 4) + strich('M-10 90 58 0M34 90 74 0M78 90 90 0M14 58H86M36 28H94', '#6b4a2c', 5)
      + recht(0, 78, 640, 13, '#e9c48c') + recht(0, 91, 640, 7, '#a87642') + recht(0, 104, 640, 256, '#d2a267') + reihe(9, (i) => linie([-160 + i * 120, 360], [30 + i * 72, 105], '#bb8850', 4)) + reihe(6, (i) => recht(30 + i * 114, 91, 15, 28, '#e9c48c') + recht(41 + i * 114, 91, 5, 28, '#a87642'))
      + wurfschatten(K, -250, -120, -150, 500, 272, 150, .3)
      + block(K, -250, -120, -150, 500, 272, 150, holz, '#a96d3e') + [-52, 16, 84].map((y) => linie(K(-250, y), K(250, y), '#8f5730', 3)).join('') + linie(K(-250, -120, -46), K(250, -120, -46), '#5f361b', 4) + linie(K(-250, -120, -46), K(-250, 152, -46), '#6d4022', 4) + band(-224) + band(190)
      + F([K(-34, -122, -4), K(34, -122, -4), K(34, -122, -84), K(-34, -122, -84)], '#d9a441') + kreis(...K(0, -122, -34), 6, '#4a2f1a') + linie(K(0, -122, -34), K(0, -122, -54), '#4a2f1a', 5)
      + wurfschatten(K, -176, 92, 0, 352, 46, 14, .3) + block(K, -176, 92, 0, 352, 46, 14, '#e3c48c', '#f2dbab') + reihe(12, (i) => reihe(2, (j) => oval(...K(-158 + i * 26.6, 105 + j * 20, 14), 4.6, 3.2, '#7a4c28'))) + F([K(156, 92, 14), K(176, 92, 14), K(176, 138, 14), K(156, 138, 14)], '#c23b32') + F([K(156, 92, 14), K(176, 92, 14), K(176, 92, 0), K(156, 92, 0)], '#96291f')
      + walze(K, 134, 115, 14, 8, 36, '#c23b32') + oval(...K(134, 115, 54), 12, 11, '#dc5a4a')
      + F([K(-150, -112, 1), K(150, -112, 1), K(150, -24, 1), K(-150, -24, 1)], '#1f6f7c') + F([K(-143, -106, 1), K(143, -106, 1), K(143, -30, 1), K(-143, -30, 1)], '#2f9aa6')
      + wurf(K, -158, 30, 6, 56, [4, 2], { d: [30, 14, 8], boden: 0 }) + wurf(K, -46, 34, 24, 56, [3, 6], { d: [-34, -18, 20], boden: 0 }) + wurf(K, 58, 36, 0, 56, [6, 4], { d: [-50, 0, 0] })
      + [-96, 0, 96].map((x, i) => wurf(K, x, -68, 1, 74, [1, [3, 5, 4][i]], { d: [[2, -2, 3][i], 0, 0], eins: '#c23b32' })).join('');
  } },
  // Würfelpoker: Full House von oben, fünf Würfel liegen wie eine Kartenhand gefächert in der Messingrinne; drei Kreidestriche für drei Würfe.
  wuerfelpoker: { grund: '#141a28', bild: () => {
    const mx = 320, my = 640, K = kam({ x: 320, y: 180, nick: 90, fern: 1000 }), bogen = (r1, r2, a) => { const p = (r, w) => [z1(mx + r * Math.sin(w * G)), z1(my - r * Math.cos(w * G))].join(' '); return `M${p(r1, -a)}A${r1} ${r1} 0 0 1 ${p(r1, a)}L${p(r2, a)}A${r2} ${r2} 0 0 0 ${p(r2, -a)}z`; };
    const chip = (x, y, q, f) => kreis(x + 6, y + 8, q, '#000', 'opacity=".3"') + kreis(x, y, q, f) + reihe(6, (i) => { const p = (r, w) => [x + r * Math.cos((i * 60 + w) * G), y + r * Math.sin((i * 60 + w) * G)]; return F([p(q, -10), p(q, 10), p(q * .74, 10), p(q * .74, -10)], '#f3ead6'); }) + kreis(x, y, q * .66, ton(f, .78)) + kreis(x, y, q * .56, ton(f, 1.12));
    return kreis(320, 720, 700, '#5e3a24') + kreis(320, 720, 690, '#8a5a38') + kreis(320, 720, 662, '#122445') + kreis(320, 726, 656, '#27467c')
      + pfad(bogen(504, 334, 40), '#8f6a2c') + pfad(bogen(508, 338, 40), '#dcb25a') + pfad(bogen(498, 348, 39.2), '#142a50') + pfad(bogen(486, 348, 39.2), '#1c3766')
      + chip(196, 92, 30, '#b3322c') + chip(238, 74, 30, '#b3322c') + chip(290, 88, 30, '#e0a63c') + chip(262, 104, 30, '#3f7f5f') + chip(345, 76, 30, '#b3322c')
      + [5, 5, 5, 2, 2].map((n, i) => { const w = -31 + i * 15.5; return wurf(K, mx - 320 + 418 * Math.sin(w * G), 180 - my + 418 * Math.cos(w * G), 0, 95, [n, n === 5 ? 3 : 4], { d: [-w, 0, 0], auge: n === 2 ? '#b3322c' : '#1f2b45' }); }).join('')
      + strich('M288 313 283 348M320 311 318 349M350 313 355 347', '#e8ecf2', 7);
  } },
  // Lügenwürfel: ein Becher ist umgelegt und zeigt schwarze Würfel, die drei übrigen bleiben zu; auf der Kupferplatte steht das Gebot drei Vieren.
  luegenwuerfel: { grund: '#2a1626', bild: () => {
    const K = kam({ x: 320, y: 206, nick: 42 }), ring = (r, f) => oval(320, 206, r, r * K.sn, f), hut = '#33404f', cu = '#d0824a', zuB = (x, y) => becher(K, x, y, 0, 56, 43, 92, hut, { baender: [[.06, .16], [.78, .87]], ring: cu });
    const schwarz = { farbe: '#2a2d36', auge: '#fff4de', eins: '#fff4de' };
    return ring(410, '#8a4a26') + ring(402, cu) + ring(384, '#5e2a4c') + ring(376, '#90507a') + oval(320, 206, 340, 340 * K.sn, 'none', 'stroke="#d9a6c2" stroke-width="3" stroke-dasharray="12 9"')
      + zuB(58, 190) + zuB(-214, 84) + zuB(236, 84)
      + g(recht(-68, 8, 140, 56, '#000', 8, 'opacity=".3"') + recht(-74, -28, 148, 62, '#9c5528', 8) + recht(-74, -34, 148, 60, cu, 8) + recht(-67, -28, 134, 48, '#f4b77a', 5) + wert('3×', -28, -4, 32, '#4a1f14', 2) + recht(12, -22, 42, 36, '#1a212d', 6) + [[23, -13], [43, -13], [23, 5], [43, 5]].map(([a, b]) => oval(a, b, 5, 4.5, '#fff4de')).join(''), an(290, 130, 0, 1.4))
      + becher(K, 100, -84, 69, 70, 53, 132, hut, { kipp: 97, d: -58, baender: [[.05, .15], [.78, .87]], ring: cu })
      + wurf(K, -122, -82, 0, 78, [4, 1], { d: [24, 0, 0], ...schwarz }) + wurf(K, 6, -98, 0, 78, [4, 5], { d: [-18, 0, 0], ...schwarz }) + wurf(K, -84, -164, 0, 78, [2, 3], { d: [8, 0, 0], ...schwarz });
  } },
  // Chicago: Zielzahl 7, auf dem Fensterbrett liegen 4 und 3; draußen fährt die Hochbahn durch die Abendstadt.
  chicago: { grund: '#f2a267', bild: () => {
    const K = kam({ x: 320, y: 292, nick: 30 }), Z = zufall(23), haus = (x, y, b, f, l) => recht(x, y, b, 190 - y, f) + recht(x + b * .72, y, b * .28, 190 - y, ton(f, .8)) + (l ? reihe(Math.floor((150 - y) / 17), (j) => reihe(Math.floor(b * .7 / 13), (i) => Z() > .45 ? recht(x + 6 + i * 13, y + 9 + j * 17, 6, 9, '#ffd98a') : '')) : '');
    return recht(0, 0, 640, 70, '#ef8b5e') + recht(0, 118, 640, 80, '#f9c987') + kreis(238, 112, 46, '#fff0c4')
      + haus(30, 70, 60, '#c9685a') + haus(196, 88, 46, '#c9685a') + haus(360, 60, 50, '#c9685a') + haus(470, 90, 70, '#c9685a') + haus(560, 66, 50, '#c9685a')
      + haus(64, 34, 74, '#3d3a5e', 1) + haus(282, 22, 66, '#3d3a5e', 1) + recht(292, 8, 46, 14, '#3d3a5e') + strich('M302 8V-10M326 8V-10', '#3d3a5e', 4) + haus(138, 82, 56, '#4a4570', 1) + haus(404, 74, 62, '#4a4570', 1) + haus(508, 100, 84, '#3d3a5e', 1)
      + recht(0, 168, 640, 12, '#26304a') + reihe(9, (i) => F([[20 + i * 78, 180], [30 + i * 78, 180], [30 + i * 78, 230], [20 + i * 78, 230]], '#26304a')) + recht(118, 126, 258, 42, '#a9b9c4', 6) + recht(118, 150, 258, 7, '#b3322c') + recht(118, 126, 258, 6, '#d4dfe5', 3) + reihe(9, (i) => recht(128 + i * 27, 134, 18, 14, i % 4 === 2 ? '#4a5a6e' : '#ffe6a3', 2)) + recht(246, 126, 4, 42, '#5a6a7e')
      + recht(0, 196, 640, 164, '#355063') + recht(0, 196, 640, 6, '#6d8c9f') + strich('M0 262h640', '#2b4354', 3) + recht(0, 344, 640, 16, '#22384a') + recht(0, 0, 26, 200, '#22384a') + recht(26, 0, 7, 200, '#4c6a7d')
      + wurfschatten(K, -264, 90, 0, 528, 22, 14, .3) + block(K, -264, 90, 0, 528, 22, 14, '#a87430', '#e0b25c')
      + reihe(11, (i) => { const n = i + 2, x = -262 + i * 47.8, zi = n === 7, h = zi ? 64 : 44, q = K(x, 96, 14 + h); return block(K, x + 3, 96, 14, 41, 7, h, zi ? '#ffd45e' : n < 7 ? '#8f6b38' : '#c9974a', zi ? '#fff0b8' : '#e6c27c') + wert(n, q[0] + 23.5, q[1] + h * K.cn * .53, zi ? 32 : 20, zi ? '#8a1f1a' : '#3a2412', 1.9); })
      + wurf(K, -62, -50, 0, 82, [4, 6], { d: [18, 0, 0] }) + wurf(K, 58, -60, 0, 82, [3, 6], { d: [-20, 0, 0] });
  } },
  // Würfelduell: roter Angriffswürfel und blauer Schildwürfel prallen in der Sandarena aufeinander.
  wuerfelduell: { grund: '#e3b872', bild: () => {
    const K = kam({ x: 320, y: 214, nick: 34 }), rot = { farbe: '#c23b32', auge: '#fbeedd', eins: '#fbeedd' }, blau = { farbe: '#2f6db0', auge: '#fbeedd', eins: '#fbeedd' };
    const fahne = (x, f, bild) => recht(x + 5, 16, 74, 96, '#000', 0, 'opacity=".22"') + pfad(`M${x} 8h74v88l-37 20-37-20z`, f) + pfad(`M${x + 56} 8h18v88l-18 10z`, ton(f, .8)) + recht(x - 6, 4, 86, 9, '#5e3f28', 4) + g(bild, an(x + 37, 58));
    return recht(0, 0, 640, 140, '#a8835c') + reihe(3, (j) => reihe(9, (i) => recht(i * 80 - (j % 2 ? 40 : 0) + 2, 6 + j * 36, 76, 32, j === 1 ? '#b8926a' : '#b08a62', 3))) + pfad('M0 88C160 134 480 134 640 88V360H0z', '#7f5f40') + pfad('M0 100C160 146 480 146 640 100V360H0z', '#e3b872') + pfad('M0 100C160 146 480 146 640 100V118C480 164 160 164 0 118z', '#c4985a')
      + fahne(112, '#c23b32', F([[0, -38], [6, -28], [6, 10], [-6, 10], [-6, -28]], '#f3ead6') + strich('M-15 10H15', '#f3ead6', 7) + strich('M0 14V30', '#f3ead6', 6)) + fahne(454, '#2f6db0', pfad('M-22-26Q0-20 22-26V0Q20 22 0 32-20 22-22 0z', '#f3ead6') + pfad('M0-22Q12-21 22-26V0Q20 22 0 32z', '#cfd9e6'))
      + oval(320, 252, 280, 92, '#d6a75e') + oval(320, 252, 264, 84, '#e9c283') + F([[320, 160], [328, 344], [316, 344]], '#d6a75e')
      + wurf(K, -206, 34, 0, 66, [4, 1], { d: [18, 0, 0], ...rot }) + wurf(K, 212, 34, 0, 66, [3, 1], { d: [-22, 0, 0], ...blau })
      + wurf(K, -78, -40, 24, 118, [6, 4], { d: [12, 0, 20], boden: 0, ...rot }) + wurf(K, 84, -40, 20, 118, [5, 4], { d: [-12, 0, -16], boden: 0, ...blau })
      + wurf(K, -232, -92, 0, 74, [2, 3], { d: [-10, 0, 0], ...rot }) + wurf(K, 236, -92, 0, 74, [5, 4], { d: [12, 0, 0], ...blau })
      + g(F([[0, -62], [11, -26], [40, -42], [25, -10], [56, 2], [22, 10], [28, 40], [2, 20], [-20, 42], [-16, 10], [-52, 4], [-20, -12], [-36, -44], [-9, -24]], '#fff3d0') + F([[1, -38], [8, -16], [25, -24], [15, -6], [32, 1], [13, 6], [16, 23], [2, 12], [-12, 24], [-10, 6], [-30, 2], [-12, -7], [-21, -26], [-6, -14]], '#f2a33a'), an(323, 152, 0, 1.05));
  } },
  // Risiko-Würfeln: ein Würfel kippelt auf dem schiefen Münzturm, gleich fällt er auf die Eins; im offenen Tresor liegen die sicheren Punkte.
  'risiko-wuerfeln': { grund: '#8fa9ad', bild: () => {
    const K = kam({ x: 250, y: 316, nick: 14 }), gold = '#e0a63c', stahl = '#5f7a86', muenze = (x, y, z, r = 54) => walze(K, x, y, z, r, 15, gold, '#f4cf78') + strich(`M${z1(K(x, y, z)[0] - r + 3)} ${z1(K(x, y, z + 15)[1] + 2)}A${r} ${z1(r * K.sn)} 0 0 0 ${z1(K(x, y, z)[0] + r - 3)} ${z1(K(x, y, z + 15)[1] + 2)}`, '#a8741f', 2);
    return reihe(4, (j) => reihe(8, (i) => recht(i * 84 - 18, j * 66 - 8, 78, 60, '#a3bbbe', 4) + recht(i * 84 - 18, j * 66 + 46, 78, 6, '#7f999d') + kreis(i * 84 + 21, j * 66 + 20, 7, '#6d878c') + recht(i * 84 + 8, j * 66 + 34, 26, 5, '#7f999d', 2)))
      + recht(0, 248, 640, 112, '#3c505a') + recht(0, 248, 640, 7, '#5f7a86')
      + F([[380, 330], [620, 330], [640, 344], [640, 352], [420, 352]], '#000', 'opacity=".28"')
      + recht(374, 130, 186, 204, stahl, 8) + recht(374, 130, 186, 8, ton(stahl, 1.4), 4) + recht(392, 150, 150, 164, '#1f2d34', 4) + recht(392, 236, 150, 7, '#8fa9ad') + recht(392, 243, 150, 5, '#4a626c')
      + reihe(3, (i) => reihe(4 - i, (j) => recht(408 + i * 42, 303 - j * 13, 38, 11, gold, 3) + recht(408 + i * 42, 303 - j * 13, 38, 4, '#f4cf78', 2))) + reihe(2, (i) => reihe(2 + i, (j) => recht(420 + i * 50, 225 - j * 13, 38, 11, gold, 3) + recht(420 + i * 50, 225 - j * 13, 38, 4, '#f4cf78', 2)))
      + F([[560, 132], [636, 112], [636, 358], [560, 332]], '#7c98a4') + F([[572, 150], [624, 138], [624, 330], [572, 314]], ton('#7c98a4', .82)) + oval(598, 232, 17, 24, '#d5e0e2') + oval(598, 232, 9, 13, '#5f7a86') + strich('M598 200V264M577 232H619', '#d5e0e2', 6)
      + walze(K, -136, -40, 0, 46, 13, gold, '#f4cf78')
      + oval(300, 326, 100, 18, '#000', 'opacity=".3"') + [0, 7, 2, -6, 3, 13, 20, 14, 22].map((x, i) => muenze(x, 0, i * 15)).join('')
      + wurf(K, 52, 0, 150, 104, [2, 3], { d: [-24, 0, 21], st: 0, eins: '#c5342b' })
      + strich('M190 98q8-34 36-48M172 82q8-26 24-40M392 112q0 22-10 38', '#f2f6f4', 6);
  } },
  // Würfeljagd: an der Fährtentafel im Wald steckt die 3 schon, die 4 rastet gleich ein, die 5 fliegt noch.
  wuerfeljagd: { grund: '#cfe3d2', bild: () => {
    const platte = '#c98a4b', stamm = (x, b, f) => pfad(`M${x} 0h${b}l6 270q4 20 20 32H${x - 26}q16-12 20-32z`, f) + pfad(`M${x + b * .66} 0h${b * .34}l6 270q4 20 20 32h${-b * .34 - 14}z`, ton(f, .78));
    const pfote = (x, y, w, m) => g(oval(0, 0, 11, 8, '#7d8f5c') + [[-13, -9], [-5, -15], [5, -15], [13, -9]].map(([a, b]) => oval(a, b, 4, 5, '#7d8f5c')).join(''), an(x, y, w, m)), mulde = (x, n) => recht(x - 48, 82, 96, 96, '#6e4320', 10) + recht(x - 42, 90, 88, 86, '#8f5c2e', 8) + AUGEN[n].map(([a, b]) => kreis(x + 2 + a * 23, 133 + b * 23, 8, '#6e4320')).join('');
    return recht(0, 0, 640, 290, '#cfe3d2') + [[70, 26], [170, 20], [246, 24], [400, 22], [486, 28], [590, 22]].map(([x, b]) => stamm(x, b, '#a9cbb4')).join('') + stamm(18, 48, '#5b8a78') + stamm(560, 54, '#5b8a78') + pfad('M0 262Q160 236 330 254T640 246V360H0z', '#9db676') + pfad('M0 300Q200 262 420 288T640 290V360H0z', '#8aa663') + pfad('M150 360Q232 312 196 274 186 262 206 255L222 254Q212 264 236 276 330 312 380 360z', '#b9c58a')
      + pfad('M-10 0H650V22Q560 44 470 24 380 48 300 26 200 50 110 26 50 44-10 26z', '#2f6152') + strich('M156 14 142 66M484 14 498 66', '#e9d5a8', 6)
      + F([[134, 70], [522, 78], [530, 206], [146, 212]], '#000', 'opacity=".22"') + pfad('M118 62 512 56 524 88 514 122 524 196 128 202 116 164 126 128z', platte) + pfad('M128 202 524 196 520 182 124 188z', ton(platte, .72)) + pfad('M118 62 512 56 515 64 121 70z', ton(platte, 1.35)) + strich('M150 78h70M280 74h60M420 76h70M130 176h24', ton(platte, .8), 3) + kreis(142, 72, 6, '#7a4c28') + kreis(498, 68, 6, '#7a4c28')
      + mulde(202, 3) + mulde(322, 4) + mulde(442, 5) + wurf(kam({ x: 203, y: 171, nick: 5 }), 0, 0, 0, 80, [2, 3], { st: 0 })
      + strich('M196 352Q210 262 268 222M226 356Q240 292 286 254M640 214Q580 208 530 224M640 262Q600 252 552 262', '#f4faef', 7) + pfote(70, 330, 20, 1.1) + pfote(130, 300, 30, .9) + pfote(596, 334, -24, 1.1)
      + g(recht(-42, -42, 84, 84, '#000', 12, 'opacity=".25"'), an(350, 176, -10)) + wurf(kam({ x: 326, y: 222, nick: 12 }), 0, 0, 0, 88, [1, 4], { d: [12, 14, -13], st: 0 }) + wurf(kam({ x: 470, y: 322, nick: 16 }), 0, 0, 0, 112, [1, 5], { d: [-20, 16, 17], st: 0 });
  } },
  // Monsterwürfel: ein zottiges Monster beugt sich aus der Höhle über Angriff, Schutz und Heilung; die Gruppe steht mit Fackeln davor.
  monsterwuerfel: { grund: '#2b2747', bild: () => {
    const K = kam({ x: 320, y: 292, nick: 30 }), fell = '#3fa596', dunkel = ton(fell, .7), Z = zufall(91);
    const zottel = (cx, cy, rx, ry, n, tief, f) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * 360 * G, b = (i + .5) / n * 360 * G, w = 1 + Z(.5, 1) * tief; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)], [cx + rx * w * Math.cos(b) + 3, cy + ry * w * Math.sin(b) + tief * 46]); } return F(p, f); };
    const held = (x, y, m, f, haar, seite) => g(strich(`M${26 * seite}-60 ${50 * seite}-92`, ton(f, .8), 17) + strich(`M${52 * seite}-78V-128`, '#7a4c28', 8) + pfad(`M${52 * seite - 15}-128Q${52 * seite - 24}-152 ${52 * seite}-186 ${52 * seite + 24}-152 ${52 * seite + 15}-128z`, '#f08a2c') + pfad(`M${52 * seite - 8}-128Q${52 * seite - 12}-144 ${52 * seite}-162 ${52 * seite + 12}-144 ${52 * seite + 8}-128z`, '#ffd977') + pfad('M-36 20C-42-50-30-76 0-76S42-50 36 20z', f) + pfad('M10-76C32-72 42-46 36 20H14C22-20 22-50 10-76z', ton(f, .72)) + kreis(0, -96, 25, haar) + pfad('M8-120A25 25 0 0 1 8-72C18-84 18-108 8-120z', ton(haar, .72)), an(x, y, 0, m));
    const kralle = (x, s) => g(oval(-10, 28, 58, 13, '#000', 'opacity=".3"') + pfad('M36-140C-4-150-44-118-46-70L-58-52-46-48-60-20-46-20C-54 6-40 24-10 24 18 24 26 8 22-10L34-22 24-36 40-60z', fell) + pfad('M36-128C18-100 6-60 14-14L22-10 34-22 24-36 40-60z', dunkel) + F([[-34, -84], [-20, -80], [-32, -60]], dunkel) + F([[-26, -46], [-10, -44], [-22, -24]], dunkel) + reihe(3, (i) => pfad(`M${-44 + i * 21} 8Q${-46 + i * 21} 28 ${-32 + i * 21} 36 ${-24 + i * 21} 24 ${-25 + i * 21} 8z`, '#f1e6cb')), `translate(${x} 240) scale(${s} 1)`);
    return reihe(9, (i) => kreis([20, 108, 160, 498, 548, 590, 626, 150, 84][i], [22, 34, 14, 12, 40, 20, 54, 36, 12][i], 2.6, '#e9e4ff')) + pfad('M0 360V96L70 40 130 58 190 8 330-14 470 6 540 60 600 44 640 88V360z', '#5a5284') + pfad('M470 6 540 60 600 44 640 88V360H560L520 130z', '#443d68') + pfad('M0 96 70 40 92 110 60 210 0 240z', '#6d649a') + pfad('M112 300C104 120 180 34 322 30S538 120 530 300z', '#15122a') + pfad('M0 270Q160 244 320 250T640 262V360H0z', '#7d6f8f') + pfad('M150 256Q320 236 492 254L540 360H100z', '#94839f')
      + oval(330, 262, 170, 20, '#000', 'opacity=".35"') + zottel(320, 168, 126, 104, 30, .15, dunkel) + zottel(312, 158, 122, 100, 30, .13, fell)
      + pfad('M226 92C186 84 168 50 184 20 194 48 216 58 254 64z', '#f1e6cb') + pfad('M398 86C440 80 460 46 444 16 432 46 408 54 372 62z', '#d8caa8') + reihe(7, (i) => F([[232 + i * 27, 66], [246 + i * 27, 62], [232 + i * 27, 90 + (i % 2) * 8]], i % 2 ? ton(fell, 1.25) : dunkel))
      + oval(268, 126, 31, 33, '#fff6df') + oval(366, 126, 31, 33, '#fff6df') + oval(277, 144, 13, 16, '#1d1a2c') + oval(357, 144, 13, 16, '#1d1a2c') + kreis(273, 138, 4.5, '#fff') + kreis(353, 138, 4.5, '#fff') + F([[230, 88], [306, 108], [300, 122], [230, 106]], dunkel) + F([[404, 88], [328, 108], [334, 122], [404, 106]], dunkel)
      + pfad('M238 176Q318 160 398 176 396 232 318 234 240 232 238 176z', '#4a1626') + pfad('M272 224Q318 204 364 224 344 234 318 234 292 234 272 224z', '#d2576a') + [[250, 174], [286, 169], [330, 169], [366, 174]].map(([x, y]) => F([[x, y], [x + 22, y - 1], [x + 11, y + 25]], '#fff6df')).join('')
      + kralle(186, 1) + kralle(456, -1)
      + wurf(K, -82, -6, 0, 72, [1, 3], { d: [20, 0, 0], eins: '#c23b32' }) + wurf(K, 82, -6, 0, 72, [6, 5], { d: [-20, 0, 0] }) + wurf(K, 0, -44, 0, 78, [4, 2], { d: [4, 0, 0] })
      + held(40, 346, .98, '#b3432f', '#5a3420', 1) + held(600, 348, 1, '#d0a13c', '#33251f', -1);
  } },
  // Würfel-Auktion: der Hammer fällt, in der halb offenen Loskiste warten die Würfel; vorn heben die Bieter ihre Tafeln.
  'wuerfel-auktion': { grund: '#8e2430', bild: () => {
    const K = kam({ x: 288, y: 226, nick: 30, gier: 28 }), maha = '#6d2f1c', kiste = '#c99755', gold = '#dcab4a', B2 = 172, T2 = 122, H2 = 90;
    const latten = (a, b, h) => reihe(2, (i) => { const u = h * (i + 1) / 3, p = K(...a, u), q = K(...b, u); return strich(`M${p.map(z1).join(' ')}L${q.map(z1).join(' ')}`, '#8a5f2c', 3); });
    const kopf = (x, y, m, f) => g(pfad('M-60 90C-60 34-34 24 0 24S60 34 60 90z', f) + kreis(0, 0, 31, f) + pfad('M-30-6A31 31 0 0 1 14-28C-6-26-20-16-30-6z', '#6a3038'), an(x, y, 0, m)), tafel = (x, y, w, f) => g(recht(-5, 20, 10, 80, '#caa06a', 3) + oval(5, 3, 36, 38, '#000', 'opacity=".25"') + oval(0, 0, 36, 38, f) + oval(0, 0, 27, 29, ton(f, 1.28)), an(x, y, w));
    return reihe(11, (i) => pfad(`M${i * 62 - 20} 0h34q8 180-4 360h-34q12-180 4-360z`, '#a92f3c') + pfad(`M${i * 62 + 14} 0h12q8 180-4 360h-12q12-180 4-360z`, '#6b1822')) + pfad('M0 0H640V22Q600 52 560 22 520 56 480 22 440 56 400 22 360 56 320 22 280 56 240 22 200 56 160 22 120 56 80 22 40 56 0 22z', '#c23b48') + strich('M0 22Q40 56 80 22 120 56 160 22 200 56 240 22 280 56 320 22 360 56 400 22 440 56 480 22 520 56 560 22 600 52 640 22', gold, 5)
      + block(K, -190, -140, -200, 480, 270, 200, maha, '#96502f') + block(K, -198, -148, -14, 496, 286, 14, '#7f3a22', '#a55c37')
      + wurfschatten(K, -B2 / 2 - 34, -T2 / 2 + 20, 0, B2, T2, H2, .3)
      + kistenbild();
    function kistenbild() {
      const x = -B2 / 2 - 34, y = -T2 / 2 + 20, X = x + B2, Y = y + T2;
      return F([K(x, Y, 0), K(X, Y, 0), K(X, Y, H2), K(x, Y, H2)], '#6a4520') + F([K(X, y, 0), K(X, Y, 0), K(X, Y, H2), K(X, y, H2)], '#7d5527')
        + F([K(x, Y, H2), K(X, Y, H2), K(X, Y + 52, H2 + 78), K(x, Y + 52, H2 + 78)], '#a87638') + strich(`M${K(x + 6, Y + 26, H2 + 44).map(z1).join(' ')}L${K(X - 6, Y + 26, H2 + 44).map(z1).join(' ')}`, '#7d5527', 3) + F([K(x, Y + 52, H2 + 78), K(X, Y + 52, H2 + 78), K(X, Y + 60, H2 + 72), K(x, Y + 60, H2 + 72)], '#e2b878')
        + wurf(K, x + 44, Y - 36, 46, 60, [5, 4], { d: [12, 0, -8], st: 0 }) + wurf(K, X - 40, Y - 38, 42, 60, [6, 5], { d: [-30, 0, 10], st: 0 }) + wurf(K, x + 86, y + 40, 44, 60, [2, 6], { d: [-14, 8, 0], st: 0 })
        + F([K(x, y, 0), K(X, y, 0), K(X, y, H2), K(x, y, H2)], kiste) + F([K(x, y, 0), K(x, Y, 0), K(x, Y, H2), K(x, y, H2)], '#e0b475') + latten([x, y], [X, y], H2) + latten([x, y], [x, Y], H2) + F([K(x, y, H2), K(X, y, H2), K(X, y + 9, H2), K(x + 9, y + 9, H2), K(x + 9, Y, H2), K(x, Y, H2)], '#f0cd94')
        + walze(K, 152, -56, 0, 52, 16, '#54210f', '#7a3a20')
        + g(strich('M20 0H138', '#7d431f', 18) + strich('M20-4H138', '#a8653a', 6) + recht(-34, -58, 68, 116, '#8a4a26', 10) + recht(12, -58, 22, 116, '#5f2f16', 10) + recht(-34, -30, 68, 9, gold) + recht(-34, 21, 68, 9, gold) + recht(-24, -52, 9, 104, '#b06d42', 4), an(446, 128, -28))
        + strich('M382 84Q374 108 380 134M362 78Q352 108 360 142', '#f6d9c0', 6)
        + tafel(96, 268, -8, '#3f7f9a') + tafel(560, 270, 9, '#dcab4a') + kopf(40, 324, 1, '#2a1418') + kopf(190, 340, 1, '#3a1a1f') + kopf(470, 342, 1, '#2a1418') + kopf(614, 328, 1, '#3a1a1f');
    }
  } },
};
