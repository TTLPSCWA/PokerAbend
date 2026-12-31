// Umgebungen und Böden der Echtzeit- und Party-Arenen. Blick leicht schräg von oben: helle Oberseite, dunkle Vorderkante unten, Schatten nach rechts unten.
import { F, an, g, kreis, mische, oval, pfad, pkt, recht, reihe, strich, ton, zufall } from './zeichnen.mjs';

const R = Math.round;
const schatten = (inhalt, staerke = .22) => g(inhalt, '', `opacity="${staerke}"`);
// Unregelmäßiger Umriss um x/y als Punktliste.
const rund = (Z, x, y, rx, ry, n = 9, rau = .16) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, m = Z(1 - rau, 1 + rau * .5); return [x + Math.cos(a) * rx * m, y + Math.sin(a) * ry * m]; });
const weg = (p, dx, dy) => p.map(([x, y]) => [x + dx, y + dy]);
// Kasten von schräg oben: Deckel b × h, Vorderkante t.
const kasten = (x, y, b, h, t, farbe, eck = 0) => recht(x + 12, y + 12, b, h + t, '#000', eck, 'opacity=".22"') + recht(x, y + h - eck * 2, b, t + eck * 2, ton(farbe, .64), eck) + recht(x, y, b, h, farbe, eck);
// Fass oder Tonne von schräg oben.
const tonne = (x, y, r, t, farbe, deckel = ton(farbe, 1.2)) => oval(x + 12, y + t + 6, r, r * .8, '#000', 'opacity=".22"') + pfad(`M${x - r} ${y}V${y + t}A${r} ${R(r * .8)} 0 0 0 ${x + r} ${y + t}V${y}z`, ton(farbe, .7)) + oval(x, y, r, r * .8, farbe) + oval(x, y, r * .76, r * .6, deckel);
const brocken = (Z, x, y, r, farbe) => {
  const p = rund(Z, x, y, r, r * .72, 8), t = r * .28, l = [...p].sort((a, b) => a[0] - b[0]);
  return schatten(F(weg(p, r * .22, t + r * .16), '#000')) + F(weg(p, 0, t), ton(farbe, .62)) + F([l[0], weg([l[0]], 0, t)[0], weg([l[7]], 0, t)[0], l[7]], ton(farbe, .62)) + F(p, farbe) + F([p[4], p[5], p[6], [x + r * .2, y - r * .1], [x - r * .25, y + r * .16]], ton(farbe, 1.16));
};
// Ring aus Rand und unregelmäßiger Öffnung in der Mitte.
const ring = (oeffnung, farbe) => pfad(`M0 0H1600V1000H0zM${pkt(oeffnung.map(([x, y]) => [R(x), R(y)]))}z`, farbe, 'fill-rule="evenodd"');
const schacht = (Z, hw, hh, n = 34) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = 1 / Math.max(Math.abs(c) ** 5 + Math.abs(s) ** 5, .001) ** .2, m = Z(.965, 1.03); return [800 + c * k * hw * m, 500 + s * k * hh * m]; });
// Vom Wind nach rechts gelegtes Gras.
const sturmgras = (x, y, s, farbe, breite) => strich(`M${R(x)} ${R(y)}q${R(s * .2)} ${R(-s * .8)} ${R(s * 1.1)} ${R(-s * .8)}M${R(x + 7)} ${R(y)}q${R(s * .3)} ${R(-s * .5)} ${R(s * 1.2)} ${R(-s * .45)}`, farbe, breite);

export default {
  // Bröckelboden: Steinplatten auf Pfeilern über einem Felsschacht. Links endet der alte Steinweg im Leeren.
  broeckelboden: { grund: '#15222b', bild: () => {
    const Z = zufall(4242), lagen = [[430, 330, '#1b2b35'], [470, 372, '#25383f'], [502, 408, '#344a4c'], [532, 444, '#4a605a'], [560, 474, '#5f7f55']];
    const kante = (hw, hh, farbe) => { const o = schacht(Z, hw, hh); return ring(weg(o, 12, 20), ton(farbe, .66)) + ring(o, farbe); };
    const farn = (x, y, s, farbe) => strich(reihe(7, (i) => { const a = -2.9 + i * .44; return `M${x} ${y}q${R(Math.cos(a) * s * .6)} ${R(Math.sin(a) * s * .8 - s * .1)} ${R(Math.cos(a) * s)} ${R(Math.sin(a) * s * .55)}`; }), farbe, 7);
    const plattenweg = (l) => l.map(([x, y, b, h]) => { const p = [[x + 4, y + 2], [x + b * .4, y], [x + b - 3, y + 4], [x + b, y + h - 6], [x + b * .6, y + h], [x + 2, y + h - 3]]; return F(weg(p, 6, 18), '#1b2b2c') + F(weg(p, 0, 11), '#56665a') + F(p, '#93a48e') + F([p[0], p[1], [x + b * .5, y + h * .4], [x + b * .16, y + h * .55]], '#a3b29c'); }).join('');
    return lagen.map((l) => kante(...l)).join('')
      + reihe(12, () => oval(Z() > .5 ? Z(20, 180) : Z(1420, 1580), Z(40, 960), Z(26, 50), Z(14, 24), '#6f9060'))
      + reihe(46, () => { const x = R(Z() > .5 ? Z(8, 190) : Z(1410, 1590)), y = R(Z(20, 980)); return strich(`M${x} ${y}l6-13 6 13`, '#4c6a47', 4); })
      + plattenweg([[-20, 452, 74, 62], [58, 448, 72, 66], [134, 456, 70, 58], [208, 446, 62, 64], [-14, 522, 70, 60], [62, 522, 74, 58], [142, 522, 60, 58]])
      + brocken(Z, 96, 250, 66, '#8a9790') + brocken(Z, 172, 306, 34, '#7d8b85') + brocken(Z, 70, 790, 84, '#8a9790') + brocken(Z, 176, 850, 40, '#7d8b85')
      + brocken(Z, 1540, 610, 62, '#8a9790') + brocken(Z, 1470, 800, 80, '#8a9790') + brocken(Z, 1566, 190, 58, '#7d8b85') + brocken(Z, 1560, 866, 38, '#7d8b85')
      + farn(150, 720, 58, '#86a968') + farn(40, 376, 48, '#86a968') + farn(1430, 560, 54, '#86a968') + farn(1558, 720, 46, '#86a968') + farn(214, 180, 44, '#6f9458') + farn(1400, 900, 50, '#6f9458')
      + strich('M236 640q34 20 40 66M1366 640q-30 26 -26 74M250 330q40 6 52 44', '#6b4f38', 8);
  }, feld: { bild: () => {
    // Abgebrochene Pfeiler tief unter den Platten: Wo eine Platte fehlt, sieht man sie im Dunkeln.
    const Z = zufall(99);
    return reihe(150, (i) => { const x = i % 15 * 60 + 30 + Z(-5, 5), y = Math.floor(i / 15) * 60 + 34 + Z(-4, 4), p = rund(Z, x, y, 15, 10, 6, .2).map((q) => q.map(R)); return Z() < .2 ? '' : F([p[0], p[3], [p[3][0] + 3, R(y) + 20], [p[0][0] - 3, R(y) + 20]], '#101b22') + F(p, '#2b3f49'); });
  } } },

  // Laser-Hüpfer: Trainingshalle mit Schaltschrank, Mattenstapel und Regiepult. Schienen an allen vier Seiten tragen die Laser.
  'laser-huepfer': { grund: '#6d8792', bild: () => {
    const kabel = (d, farbe) => strich(d, ton(farbe, .55), 14) + strich(d, farbe, 8);
    const luefter = (x, y) => recht(x, y, 60, 44, '#3a4a52', 5) + strich(reihe(4, (i) => `M${x + 10} ${y + 9 + i * 9}h40`), '#243138', 4);
    const matten = (x, y, l) => l.map((f, i) => kasten(x + (i % 2 ? 7 : 0), y - i * 16, 150, 92, 14, f, 10)).join('') + strich(`M${x + 57} ${y - (l.length - 1) * 16 + 8}v76M${x + 100} ${y - (l.length - 1) * 16 + 8}v76`, ton(l[l.length - 1], .84), 4);
    const warn = (x) => recht(x, 0, 20, 1000, '#2a3338') + reihe(25, (i) => F([[x, i * 40 + 20], [x + 20, i * 40], [x + 20, i * 40 + 20], [x, i * 40 + 40]], '#e3b341'));
    return reihe(9, (i) => recht(i * 200 - 100, 0, 100, 1000, '#728c97')) + strich(reihe(6, (i) => `M0 ${i * 200 - 20}H1600`) + reihe(17, (i) => `M${i * 100} 0V1000`), '#617a85', 3)
      + warn(262) + warn(1318)
      + kabel('M150 300C250 300 210 420 330 420', '#d8743c') + kabel('M150 330C240 340 200 470 330 470', '#39505b') + kabel('M1450 660C1360 640 1400 560 1270 560', '#d8743c')
      + kasten(30, 180, 150, 170, 46, '#8fa3ab', 6) + luefter(46, 200) + luefter(112, 200) + recht(46, 262, 118, 70, '#7d929b', 4) + reihe(3, (i) => kreis(68 + i * 36, 284, 8, ['#6fbf73', '#e3b341', '#d5533f'][i])) + strich('M62 312h84', '#5b6f78', 6)
      + matten(44, 590, ['#c4513d', '#35618a', '#c4513d', '#35618a'])
      + kasten(40, 770, 190, 40, 16, '#b98d58', 5) + strich('M46 783h178M46 797h178', '#9c7444', 3) + recht(56, 828, 12, 26, '#3a4a52') + recht(202, 828, 12, 26, '#3a4a52')
      + kasten(1392, 610, 150, 78, 40, '#8fa3ab', 6) + recht(1406, 620, 62, 40, '#1f2c33', 4) + strich('M1414 648l12-14 10 8 16-16', '#7fd0c0', 4) + reihe(6, (i) => kreis(1486 + i % 3 * 18, 632 + Math.floor(i / 3) * 20, 6, i === 1 ? '#d5533f' : '#dfe6e4'))
      + kreis(1478, 758, 34, '#000', 'opacity=".2"') + kreis(1468, 746, 34, '#39505b') + kreis(1468, 746, 25, '#4d6773')
      + tonne(1394, 838, 26, 22, '#d8743c') + tonne(1452, 852, 26, 22, '#d8743c')
      + kasten(1524, 200, 90, 260, 30, '#7a919b', 4) + strich('M1524 286h80M1524 372h80', '#5b6f78', 4) + kreis(1546, 244, 5, '#39505b') + kreis(1546, 330, 5, '#39505b') + kreis(1546, 416, 5, '#39505b')
      + kasten(560, 940, 480, 40, 20, '#8fa3ab', 6);
  }, feld: { bild: () => {
    const schraube = (x, y) => kreis(x, y, 3.4, '#9db0b8');
    return recht(0, 0, 900, 600, '#41545e', 14) + recht(2, 2, 896, 590, '#8297a1', 13) + recht(17, 17, 866, 566, '#16232b', 5) + recht(19, 22, 862, 560, '#24353f', 4)
      + reihe(6, (i) => reihe(4, (j) => ((i + j) % 2 ? recht(20 + i * 143.3, 23 + j * 139.5, 143.3, 139.5, '#283a45') : '')))
      + strich(reihe(5, (i) => `M${R(163 + i * 143.3)} 23V581`) + reihe(3, (i) => `M20 ${R(162 + i * 139.5)}H880`), '#1d2c35', 2)
      // Laufschienen für die Laserwagen
      + recht(12, 7, 876, 5, '#33444d', 2) + recht(12, 584, 876, 5, '#33444d', 2) + recht(7, 12, 5, 572, '#33444d', 2) + recht(888, 12, 5, 572, '#33444d', 2)
      + '<circle cx="450" cy="302" r="88" fill="none" stroke="#3a515e" stroke-width="5"/>' + strich('M450 60v90M450 454v90M60 302h90M750 302h90M56 110V60h50M794 60h50v50M844 494v50h-50M106 544H56v-50', '#3a515e', 5)
      + schraube(6, 6) + schraube(894, 6) + schraube(6, 588) + schraube(894, 588);
  } } },

  // Kronenjagd: Burghof am Abend. Wehrgang mit Zinnen, Ecktürme, Brunnen und Heukarren. Den Hof selbst zeichnet experience.js.
  kronenjagd: { grund: '#4a4263', bild: () => {
    const Z = zufall(1742), stein = '#958aa6', dunkel = '#2e2742';
    const mauer = (x, s) => recht(x + (s > 0 ? 18 : -8), 0, 122, 1000, '#000', 0, 'opacity=".24"') + recht(x, 0, 104, 1000, '#7a6f8e') + strich(reihe(17, (i) => `M${x + 22} ${i * 62 + 14}h60`) + reihe(16, (i) => `M${x + (i % 2 ? 40 : 64)} ${i * 62 + 14}v62`), '#6b617f', 3)
      + reihe(15, (i) => kasten(x - 6, i * 70 + 4, 28, 38, 9, stein, 2) + kasten(x + 82, i * 70 + 4, 28, 38, 9, stein, 2)) + recht(s > 0 ? x + 110 : x - 20, 0, 14, 1000, dunkel, 0, 'opacity=".55"');
    const turm = (x, y, r) => { const p = (rr, i) => [x + Math.cos(i * Math.PI / 4 + .39) * rr, y + Math.sin(i * Math.PI / 4 + .39) * rr]; return kreis(x + 16, y + 22, r, '#000', 'opacity=".26"') + kreis(x, y + 12, r, ton(stein, .62)) + kreis(x, y, r, stein) + reihe(8, (i) => F([p(r * .84, i), p(r * .84, i + 1), [x, y - 4]], ['#6d2b3c', '#5e2433', '#6d2b3c', '#86384a', '#9a4557', '#a85166', '#9a4557', '#7d3345'][i])) + kreis(x, y - 4, 7, '#d9a520'); };
    const fahne = (x, y, f) => oval(x + 6, y + 2, 14, 6, '#000', 'opacity=".25"') + strich(`M${x} ${y}v-92`, '#3a2f2b', 7) + F([[x + 3, y - 92], [x + 66, y - 82], [x + 44, y - 66], [x + 66, y - 48], [x + 3, y - 46]], f) + F([[x + 3, y - 56], [x + 56, y - 56], [x + 66, y - 48], [x + 3, y - 46]], '#d9a520');
    const kuebel = (x, y) => tonne(x, y, 26, 20, '#8a5b3a', '#4b3524') + kreis(x - 8, y - 14, 22, '#4b7350') + kreis(x + 12, y - 10, 17, '#3d6246') + kreis(x - 2, y - 26, 16, '#5f8a5d');
    return reihe(150, () => { const x = R(Z(150, 1450)), y = R(Z(6, 990)), b = R(Z(28, 54)), h = R(Z(18, 28)); return recht(x, y, b, h, Z() > .5 ? '#514969' : '#443c5b', 7); })
      + mauer(20, 1) + mauer(1476, -1) + turm(72, 190, 92) + turm(72, 850, 92) + turm(1528, 160, 92) + turm(1528, 850, 92)
      + tonne(196, 420, 30, 30, '#8a5b3a', '#a8754d') + tonne(250, 446, 26, 28, '#8a5b3a', '#a8754d') + tonne(196, 482, 28, 28, '#7a4f33', '#99693f')
      + fahne(222, 330, '#7a1f2b') + fahne(1386, 600, '#7a1f2b') + fahne(214, 910, '#7a1f2b')
      // Brunnen
      + oval(1412, 754, 62, 50, '#000', 'opacity=".24"') + oval(1398, 742, 60, 48, ton(stein, .62)) + oval(1398, 728, 60, 48, stein) + oval(1398, 728, 42, 32, '#1f1b30') + oval(1402, 734, 34, 24, '#35506b') + strich('M1342 716h112', '#6b4630', 10)
      // Heukarren
      + kasten(170, 640, 96, 116, 16, '#7a4f33', 4) + F(rund(Z, 218, 694, 46, 54, 11, .14), '#d3ab55') + strich('M196 672l22 8M214 700l26-6M200 722l18 8M226 662l14 12', '#b18a3c', 4) + recht(158, 662, 12, 62, '#3f2a1f', 5) + recht(266, 662, 12, 62, '#3f2a1f', 5) + strich('M184 768v46M252 768v46', '#5c3b27', 8)
      + kuebel(1420, 480) + kuebel(1364, 884) + kuebel(250, 560);
  }, feld: { bild: () => '' } },

  // Infektionsjagd: Quarantänestation. Heller Flur, Betten, Schleusentor mit Warnstreifen, gelbe Tonnen.
  infektionsjagd: { grund: '#c6d5cc', bild: () => {
    const band = (x, y, b, h) => recht(x, y, b, h, '#e8bd3a') + reihe(Math.floor((b > h ? b : h) / 44), (i) => (b > h ? F([[x + i * 44, y + h], [x + i * 44 + h, y], [x + i * 44 + h + 22, y], [x + i * 44 + 22, y + h]], '#2e3434') : F([[x, y + i * 44 + 22], [x + b, y + i * 44], [x + b, y + i * 44 + 22], [x, y + i * 44 + 44]], '#2e3434')));
    const bett = (x, y, decke) => recht(x + 12, y + 14, 104, 178, '#000', 8, 'opacity=".16"') + recht(x, y + 6, 104, 176, '#7e9591', 8) + recht(x + 4, y, 96, 170, '#f2f5ef', 8) + recht(x + 16, y + 12, 72, 36, '#dbe5de', 9) + recht(x + 4, y + 62, 96, 108, decke, 6) + recht(x + 4, y + 62, 96, 18, ton(decke, 1.35), 4) + strich(`M${x + 24} ${y + 100}l12 50M${x + 74} ${y + 96}l-8 60`, ton(decke, .86), 4) + strich(`M${x + 2} ${y - 4}h100`, '#7e9591', 9);
    const schirm = (x, y) => recht(x + 8, y + 10, 150, 18, '#000', 4, 'opacity=".15"') + reihe(3, (i) => F([[x + i * 50, y + (i % 2 ? 10 : 0)], [x + 50 + i * 50, y + (i % 2 ? 0 : 10)], [x + 50 + i * 50, y + (i % 2 ? 26 : 36)], [x + i * 50, y + (i % 2 ? 36 : 26)]], i % 2 ? '#8fb9ae' : '#a9cdc2'));
    const ampulle = (x, y, f) => recht(x, y, 14, 30, '#eef3ee', 4) + recht(x, y + 12, 14, 18, f, 4) + recht(x + 2, y - 6, 10, 7, '#5f7773', 2);
    const giftfass = (x, y) => tonne(x, y, 32, 38, '#e0b233', '#efcb5f') + F([[x, y - 16], [x + 15, y + 10], [x - 15, y + 10]], '#2e3434');
    return reihe(8, (i) => reihe(5, (j) => ((i * 3 + j * 2) % 5 === 0 ? recht(i * 200, j * 200, 200, 200, '#cddbd3') : ''))) + strich(reihe(9, (i) => `M${i * 200} 0V1000`) + reihe(6, (i) => `M0 ${i * 200}H1600`), '#b2c5ba', 4)
      + band(256, 0, 20, 1000) + band(1324, 0, 20, 1000)
      + bett(24, 170, '#5f9c90') + bett(146, 170, '#d58a5c') + schirm(40, 400)
      // Wagen mit Ampullen
      + kasten(60, 480, 130, 84, 22, '#9fb4ae', 6) + ampulle(80, 502, '#5f9c90') + ampulle(104, 502, '#d58a5c') + ampulle(128, 502, '#5f9c90') + ampulle(152, 502, '#b85a4a') + kreis(74, 590, 7, '#2e3434') + kreis(176, 590, 7, '#2e3434')
      + bett(24, 650, '#5f9c90') + giftfass(192, 690) + giftfass(200, 776)
      // Schleusentor
      + kasten(1384, 540, 230, 176, 30, '#8ea59f', 6) + recht(1404, 558, 94, 140, '#5f7773', 5) + recht(1506, 558, 94, 140, '#5f7773', 5) + recht(1416, 572, 70, 44, '#bfe0dc', 4) + recht(1518, 572, 70, 44, '#bfe0dc', 4) + F([[1424, 612], [1448, 576], [1460, 576], [1436, 612]], '#dcf0ec') + band(1384, 716, 230, 22) + kreis(1488, 650, 6, '#e8bd3a') + kreis(1516, 650, 6, '#e8bd3a')
      + schirm(1392, 806) + giftfass(1572, 846) + bett(1500, 176, '#d58a5c') + bett(1386, 176, '#5f9c90')
      + band(560, 950, 484, 20);
  }, feld: { bild: () => {
    const Z = zufall(31), abfluss = (x, y) => recht(x - 20, y - 20, 40, 40, '#577f77', 6) + strich(reihe(4, (i) => `M${x - 12} ${y - 12 + i * 8}h24`), '#466a63', 3);
    return recht(6, 9, 894, 591, '#8ba79d', 16) + recht(0, 0, 896, 592, '#eaf0ea', 16) + recht(9, 9, 878, 574, '#547a72', 9) + recht(12, 14, 873, 568, '#6d9990', 7)
      + reihe(38, () => recht(15 + Math.floor(Z(0, 14)) * 60, 15 + Math.floor(Z(0, 9)) * 60, 60, 60, Z() > .5 ? '#719e95' : '#69948b'))
      + strich(reihe(14, (i) => `M${75 + i * 60} 15V581`) + reihe(9, (i) => `M13 ${75 + i * 60}H884`), '#628c83', 2)
      // Schleusen in der Mitte jeder Seite
      + recht(384, 0, 128, 10, '#e8bd3a') + recht(384, 583, 128, 9, '#e8bd3a') + recht(0, 232, 10, 128, '#e8bd3a') + recht(887, 232, 9, 128, '#e8bd3a') + strich(reihe(6, (i) => `M${394 + i * 20} 9l8-8M${394 + i * 20} 591l8-7M1 ${250 + i * 20}l8-8M888 ${250 + i * 20}l7-8`), '#2e3434', 6)
      + abfluss(225, 165) + abfluss(675, 435)
      + strich('M34 84V34h50M816 34h50v50M866 510v50h-50M84 560H34v-50', '#d8b548', 7)
      + strich('M75 262H825M75 334H825', '#7aa59b', 6);
  } } },

  // Jäger & Schatten: Klosterhof bei Mondlicht. Arkaden links und rechts, Laterne am Tor, Mondlicht fällt durch die Bögen auf das Pflaster.
  'jaeger-schatten': { grund: '#223049', bild: () => {
    const Z = zufall(808), stein = '#8593ab';
    const dach = (x, b, s) => recht(x, 0, b, 1000, '#33405c') + reihe(23, (j) => reihe(Math.ceil(b / 34), (i) => (((i * 5 + j * 3) % 7 < 2) ? recht(x + i * 34, j * 44, Math.min(34, b - i * 34), 44, (i + j) % 2 ? '#3a4867' : '#2d3952') : ''))) + strich(reihe(22, (i) => `M${x} ${i * 44 + 44}h${b}`), '#28344b', 4) + recht(s > 0 ? x + b - 12 : x, 0, 12, 1000, '#55647f');
    const saeule = (x, y) => F([[x - 20, y + 14], [x + 14, y - 16], [x + 128, y + 58], [x + 104, y + 96]], '#141e30', 'opacity=".75"') + recht(x - 26, y - 20, 52, 52, ton(stein, .55), 4) + recht(x - 26, y - 26, 52, 48, ton(stein, .84), 4) + kreis(x, y - 4, 20, stein) + kreis(x - 4, y - 8, 12, ton(stein, 1.25));
    const zypresse = (x, y, r) => oval(x + r * .8, y + r * .7, r * 1.1, r * .7, '#141e30', 'opacity=".7"') + kreis(x, y, r, '#25433f') + kreis(x - r * .15, y - r * .18, r * .72, '#31564c') + kreis(x - r * .26, y - r * .32, r * .38, '#44705c');
    return reihe(120, () => recht(R(Z(170, 1400)), R(Z(4, 985)), R(Z(40, 74)), R(Z(24, 34)), Z() > .5 ? '#283852' : '#1d2a40', 5)) + dach(0, 142, 1) + dach(1478, 122, -1) + recht(142, 0, 26, 1000, '#141e30', 0, 'opacity=".6"')
      + reihe(6, (i) => saeule(200, 70 + i * 176)) + reihe(3, (i) => saeule(1438, 90 + i * 176))
      // Tor mit Laterne
      + kreis(1392, 742, 118, '#3d4252') + kreis(1392, 742, 72, '#5d5650')
      + kasten(1446, 610, 170, 210, 34, '#6b7890', 4) + pfad('M1472 844V700a52 60 0 0 1 104 0V844z', '#3a2c2a') + strich('M1524 646V842M1498 660V842M1550 660V842', '#4f3c37', 5) + kreis(1512, 762, 6, '#d9b36a')
      + strich('M1392 800v-64', '#1a2233', 9) + oval(1394, 804, 20, 8, '#1a2233') + F([[1374, 706], [1410, 706], [1404, 746], [1380, 746]], '#f1c667') + F([[1366, 706], [1392, 684], [1418, 706]], '#1a2233') + recht(1376, 744, 32, 7, '#1a2233')
      + zypresse(276, 330, 38) + zypresse(284, 690, 42) + zypresse(1354, 916, 40) + zypresse(1348, 160, 34);
  }, feld: { bild: () => {
    const Z = zufall(5);
    // Unregelmäßiges Pflaster in Reihen
    const pflaster = reihe(12, (j) => { let x = 14, steine = '', fugen = ''; const y = 14 + j * 47.6; while (x < 880) { const b = Math.min(886 - x, Z(58, 112)); if (Z() < .3) steine += recht(x, y, b, 47.6, Z() > .5 ? '#34476a' : '#2c3d5b'); x += b; fugen += `M${R(x)} ${R(y)}v48`; } return steine + strich(fugen + (j ? `M14 ${R(y)}H886` : ''), '#26364f', 3); });
    // Mondlicht durch die Bögen: flache Lichtflecken, keine Hindernisse
    const bogen = (x, y) => g(pfad('M-46 0V-74Q-44-116 0-138Q44-116 46-74V0z', '#43587f') + pfad('M-46-74Q-24-108 0-74Q24-108 46-74', 'none', 'stroke="#30415f" stroke-width="8"') + strich('M0 0V-76', '#30415f', 8) + strich('M-46-38H46', '#30415f', 5), `matrix(1 0 -.3 -1 ${x} ${y})`);
    return recht(6, 9, 894, 591, '#131c2c', 6) + recht(0, 0, 896, 592, '#8290a8', 6) + strich(reihe(11, (i) => `M${75 + i * 75} 1v10M${75 + i * 75} 583v8`) + reihe(7, (i) => `M1 ${74 + i * 74}h10M887 ${74 + i * 74}h8`), '#66738b', 3) + recht(12, 12, 875, 572, '#1a2539', 2) + recht(14, 18, 872, 566, '#30415f') + pflaster
      + reihe(5, (i) => bogen(110 + i * 160, 86)) + reihe(5, (i) => bogen(110 + i * 160, 362));
  } } },

  // Letzter Schutzplatz: karge Hochebene im Sturm. Alles neigt sich nach rechts, die Trittfläche ist hell und ausgefranst.
  'letzter-schutzplatz': { grund: '#566152', bild: () => {
    const Z = zufall(6161);
    // Windflüchter: Stamm und Krone vom Wind nach rechts gedrückt
    const kiefer = (x, y, s) => g(oval(70, 22, 84, 20, '#000', 'opacity=".2"') + strich('M0 10C4-30 14-62 52-84', '#3f3329', 15) + strich('M18-46C40-56 60-54 88-50', '#3f3329', 8) + F([[8, -92], [40, -128], [108, -122], [172, -92], [118, -84], [60, -74]], '#2f4a40') + F([[40, -128], [108, -122], [172, -92], [96, -104]], '#48685a') + F([[52, -58], [96, -70], [146, -48], [98, -38]], '#2f4a40') + F([[96, -70], [146, -48], [92, -56]], '#48685a'), an(x, y, 0, s));
    return F([[0, 0], [420, 0], [330, 90], [250, 120], [210, 250], [90, 300], [0, 420]], '#495447') + F([[1600, 0], [1600, 470], [1500, 420], [1420, 300], [1330, 250], [1290, 110], [1130, 0]], '#495447') + F([[0, 1000], [0, 700], [130, 740], [230, 860], [400, 910], [470, 1000]], '#4d584a') + F([[1600, 1000], [1600, 760], [1480, 800], [1380, 900], [1200, 940], [1120, 1000]], '#4d584a')
      + reihe(16, () => oval(Z() > .5 ? Z(20, 280) : Z(1320, 1580), Z(60, 960), Z(40, 80), Z(12, 22), '#626e5b'))
      + reihe(80, () => sturmgras(Z() > .75 ? Z(320, 1280) : Z() > .5 ? Z(6, 280) : Z(1310, 1580), Z(30, 990), Z(18, 34), Z() > .5 ? '#7f8a63' : '#434e40', 4))
      // Ausgetretene Stellen rund um das Feld in dessen Randfarbe: So franst die Lichtung in die Heide aus.
      + reihe(26, (i) => F(rund(Z, i < 8 ? Z(300, 345) : i < 16 ? Z(1255, 1300) : Z(360, 1240), i < 16 ? 230 + i % 8 * 88 : i % 2 ? Z(196, 226) : Z(864, 900), Z(40, 78), Z(20, 44), 9, .3).map((p) => p.map(R)), '#6b755b'))
      + kiefer(60, 420, 1.15) + kiefer(1400, 640, 1) + kiefer(20, 900, .95) + kiefer(1450, 930, .8) + kiefer(1420, 190, .8)
      + brocken(Z, 210, 560, 48, '#87908c') + brocken(Z, 150, 604, 28, '#7a837f') + brocken(Z, 1548, 760, 54, '#87908c') + brocken(Z, 1370, 780, 32, '#7a837f') + brocken(Z, 240, 226, 36, '#7a837f') + brocken(Z, 250, 870, 34, '#87908c')
      // Umgewehter Zaun
      + strich('M24 640l186 28M20 676l190 26', '#7a6148', 7) + strich('M44 700l16-82M112 712l20-84M184 722l24-78', '#937658', 10)
      // Regen
      + strich(reihe(110, () => { const l = R(Z(16, 34)); return `M${R(Z(0, 1580))} ${R(Z(0, 960))}l${R(l * .7)} ${l}`; }), '#93a29d', 2.5, 'opacity=".5"');
  }, feld: { bild: () => {
    const Z = zufall(88), rand = [];
    for (let x = 14; x < 880; x += Z(20, 44)) rand.push([x, Z(1, 17)]);
    for (let y = 16; y < 580; y += Z(20, 40)) rand.push([Z(882, 899), y]);
    for (let x = 884; x > 14; x -= Z(20, 44)) rand.push([x, Z(582, 599)]);
    for (let y = 582; y > 16; y -= Z(20, 40)) rand.push([Z(1, 17), y]);
    return F(rand, '#6b755b') + F(rand.map(([x, y]) => [450 + (x - 450) * .982, 300 + (y - 300) * .975]), '#747e61')
      + reihe(26, () => F(rund(Z, Z(80, 820), Z(50, 550), Z(34, 66), Z(10, 22), 8, .2).map((p) => p.map(R)), Z() > .5 ? '#7a8466' : '#6f795d'))
      + reihe(34, () => sturmgras(Z(30, 850), Z(40, 580), Z(9, 15), Z() > .5 ? '#838d6b' : '#667055', 3))
      + reihe(24, () => { const x = Z(30, 870), y = Z(30, 570); return oval(x, y + 2, 6, 4, '#636c54') + oval(x, y, 6, 4, '#8b927e'); })
      + reihe(46, (i) => (i % 2 ? sturmgras(Z(8, 876), i % 4 === 1 ? 13 : 597, 14, '#566047', 3) : sturmgras((i % 4 ? 4 : 880) + Z(-3, 3), Z(20, 590), 14, '#566047', 3)));
  } } },

  // Schatzgräber: abgesteckte Ausgrabung in der Abendsonne. Aushub, Sieb, Schubkarre, Zelt und Fundtisch.
  schatzgraeber: { grund: '#cfa566', bild: () => {
    const Z = zufall(1922);
    const aushub = (x, y, r, f) => { const p = rund(Z, x, y, r, r * .62, 12, .1); return schatten(F(weg(p, r * .22, r * .16), '#000'), .2) + F(p, ton(f, .8)) + F(rund(Z, x - r * .1, y - r * .1, r * .74, r * .42, 10, .1), f) + F(rund(Z, x - r * .2, y - r * .2, r * .4, r * .2, 8, .1), ton(f, 1.16)) + reihe(6, () => kreis(x + Z(-.7, .7) * r, y + Z(-.3, .45) * r, Z(3, 6), ton(f, .62))); };
    const spaten = (x, y) => strich(`M${x} ${y}L${x + 26} ${y - 92}M${x + 16} ${y - 98}l22 7`, '#7b4e2b', 9) + F([[x - 15, y - 26], [x + 17, y - 18], [x + 8, y + 14], [x - 7, y + 14]], '#93a0a3');
    const topf = (x, y, r, f) => oval(x + 7, y + 7, r, r * .8, '#000', 'opacity=".2"') + oval(x, y, r, r * .85, f) + oval(x, y - r * .2, r * .6, r * .4, ton(f, .5)) + strich(`M${R(x - r * .8)} ${R(y + r * .24)}q${R(r * .8)} ${R(r * .5)} ${R(r * 1.6)} 0`, ton(f, 1.4), 3);
    const halm = (x, y) => strich(`M${x} ${y}l-6-16M${x + 5} ${y}l1-20M${x + 10} ${y}l8-15`, '#9a8a48', 4);
    return reihe(60, () => { const b = R(Z(40, 90)); return strich(`M${R(Z(0, 1540))} ${R(Z(10, 990))}q${b >> 1}-8 ${b} 0`, '#bd9253', 4); })
      + reihe(14, () => oval(Z() > .5 ? Z(20, 270) : Z(1330, 1580), Z(60, 960), Z(40, 80), Z(14, 26), '#d9b378'))
      + reihe(22, () => halm(R(Z() > .5 ? Z(10, 270) : Z(1330, 1580)), R(Z(40, 980))))
      // Zelt
      + F([[40, 214], [226, 190], [272, 330], [80, 372]], '#000', 'opacity=".18"') + F([[14, 190], [196, 168], [212, 242], [34, 272]], '#efe0bd') + F([[34, 272], [212, 242], [236, 316], [48, 352]], '#d1b98c') + F([[196, 168], [236, 316], [212, 242]], '#b89d70') + strich('M34 272L212 242', '#a8895a', 4) + strich('M48 352l-26 30M236 316l28 22M196 168l24-16', '#8b6b43', 4) + F([[120, 257], [146, 332], [98, 342]], '#7c6040')
      + aushub(110, 540, 112, '#8f633f') + spaten(150, 520)
      // Schubkarre
      + F([[66, 700], [196, 688], [214, 768], [92, 786]], '#000', 'opacity=".2"') + strich('M172 690l74-22M182 748l78-14', '#7b4e2b', 9) + F([[54, 688], [184, 676], [196, 752], [80, 768]], '#5f7f86') + F([[70, 698], [172, 688], [182, 742], [90, 754]], '#7a5233') + F([[86, 706], [150, 700], [160, 726], [104, 736]], '#8f633f') + oval(52, 734, 11, 26, '#33302c')
      + aushub(70, 900, 90, '#7f5736')
      // Fundtisch
      + kasten(1392, 556, 176, 108, 20, '#b0824f', 4) + strich('M1392 592h176M1392 628h176', '#97693a', 3) + topf(1430, 592, 24, '#b85f3a') + topf(1488, 584, 18, '#c98a4a') + F([[1520, 574], [1548, 570], [1552, 596], [1526, 600]], '#efe0bd') + strich('M1528 582l16-2M1530 590l14-2', '#8b6b43', 3) + kreis(1524, 636, 11, '#e2b23a') + kreis(1540, 640, 11, '#c9982c') + topf(1456, 638, 14, '#8f5a3a') + recht(1400, 684, 14, 26, '#6d4a2a') + recht(1546, 684, 14, 26, '#6d4a2a')
      // Sieb über einem Sandhaufen
      + aushub(1450, 838, 96, '#d8b57c') + strich('M1384 806l-16 52M1518 790l18 58', '#6d4a2a', 9) + F([[1376, 768], [1510, 752], [1528, 812], [1392, 830]], '#8b5e36') + F([[1390, 778], [1500, 765], [1514, 804], [1402, 818]], '#c9b48b') + strich('M1412 776l12 40M1434 773l12 40M1456 770l12 40M1478 768l12 38M1394 792l112-14M1398 806l112-15', '#8d7a58', 2.5)
      + tonne(1566, 744, 22, 22, '#6d7d80', '#4c4034') + aushub(1560, 260, 84, '#8f633f') + halm(1356, 470) + halm(282, 440);
  }, feld: { bild: () => {
    const Z = zufall(1860), erde = '#8d6340';
    // Vier Schollenarten, Auswahl nur nach Feldnummer: Der Boden verrät nichts.
    const arten = [
      (x, y) => oval(x + 24, y + 48, 13, 6, '#7c5535') + oval(x + 52, y + 24, 9, 4, '#7c5535') + kreis(x + 56, y + 54, 3, '#b08a5e'),
      (x, y) => strich(`M${x + 16} ${y + 24}q14-8 28 0M${x + 32} ${y + 54}q12-7 24 0`, '#7c5535', 4),
      (x, y) => kreis(x + 20, y + 22, 4, '#a98257') + kreis(x + 50, y + 46, 5, '#a98257') + oval(x + 34, y + 56, 12, 5, '#7c5535'),
      (x, y) => F([[x + 18, y + 40], [x + 32, y + 32], [x + 46, y + 40], [x + 36, y + 50], [x + 22, y + 50]], '#97704a') + kreis(x + 56, y + 20, 3, '#b08a5e'),
    ];
    const pflock = (x, y) => recht(x - 4, y - 6, 8, 13, '#5f3f24', 2) + recht(x - 4, y - 6, 8, 5, '#c99a62', 2);
    return recht(0, 0, 900, 600, ton(erde, .7), 5) + recht(2, 2, 896, 592, erde, 4)
      + reihe(96, (i) => { const c = i % 12, r = Math.floor(i / 12), x = c * 75, y = r * 75; return recht(x + 3, y + 3, 69, 69, mische(erde, (c + r) % 2 ? '#a0754d' : '#7f5838', Z(.2, .5)), 5) + arten[(c * 7 + r * 5 + (c * r) % 3) % 4](x, y); })
      // Schnur und Pflöcke
      + strich(reihe(11, (i) => `M${75 + i * 75} 4V596`) + reihe(7, (i) => `M4 ${75 + i * 75}H896`), '#dcc190', 2, 'opacity=".6"') + strich('M5 5H895V595H5z', '#ecd9ae', 3)
      + reihe(13, (i) => pflock(Math.min(896, Math.max(4, i * 75)), 6) + pflock(Math.min(896, Math.max(4, i * 75)), 593)) + reihe(7, (i) => pflock(4, 75 + i * 75) + pflock(896, 75 + i * 75));
  } } },
};
