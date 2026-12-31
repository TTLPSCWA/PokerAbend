// Banner der Poker- und Casinospiele und der Spiele mit eigenem Kartenmaterial.
import { F, an, figur, g, iso, karte, kreis, marken, oval, pfad, platte, quader, recht, reihe, schlag, strich, ton, wert, zeichen } from './zeichnen.mjs';

const n1 = (v) => Math.round(v * 100) / 100, rot = (art) => art === 'herz' || art === 'karo';
// Karten in Raumlage: f(u, v) bildet Punkte der Karte (Mitte 0/0, v nach unten) auf das Bild ab, Zeichen werden örtlich verzerrt.
const setz = (f, u, v, inhalt) => { const a = f(u, v), b = f(u + 1, v), c = f(u, v + 1); return `<g transform="matrix(${[b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], a[0], a[1]].map(n1).join(' ')})">${inhalt}</g>`; };
// Kartenumriss mit gerundeten Ecken, jeder Punkt läuft durch f.
const umriss = (f, b, farbe, rand = 0, extra = '') => { const x = b / 2 - rand, y = b * .71 - rand, e = b * (rand ? .075 : .1), p = (u, v) => f(u, v).map((q) => Math.round(q * 10) / 10).join(' '); return pfad(`M${p(e - x, -y)}L${p(x - e, -y)}Q${p(x, -y)} ${p(x, e - y)}L${p(x, y - e)}Q${p(x, y)} ${p(x - e, y)}L${p(e - x, y)}Q${p(-x, y)} ${p(-x, y - e)}L${p(-x, e - y)}Q${p(-x, -y)} ${p(e - x, -y)}z`, farbe, extra); };
const lege = (ebene, x, y, grad = 0) => { const c = Math.cos(grad * Math.PI / 180), s = Math.sin(grad * Math.PI / 180); return (u, v) => ebene(x + u * c - v * s, y + u * s + v * c); };
const blatt = (f, b, farbe, rand = 0) => umriss(f, b, farbe, rand);
const schatten = (f, b, dx = 6, dy = 7) => umriss((u, v) => { const p = f(u, v); return [p[0] + dx, p[1] + dy]; }, b, '#000', 0, 'opacity=".28"');
const kante = (f, b) => umriss(f, b, 'none', 0, 'stroke="#000" stroke-opacity=".25"');
// Pokerblatt in Raumlage, offen mit Wert und Farbe oder verdeckt mit Rückenfarbe.
const spiel = (f, b, w, art, ruecken) => { const c = rot(art) ? '#b32c2a' : '#22252a', ecke = wert(w || '', 0, 0, b * .22, c, 1.7) + (art ? zeichen(art, 0, b * .23, b * .075, c) : ''); return blatt(f, b, '#f6efdf') + (ruecken ? blatt(f, b, ruecken, b * .07) + setz(f, 0, 0, reihe(3, (i) => strich(`M${n1(-b * .28)} ${n1((i - 1) * b * .38)}l${n1(b * .28)} ${n1(-b * .16)} ${n1(b * .28)} ${n1(b * .16)} ${n1(-b * .28)} ${n1(b * .16)}z`, ton(ruecken, 1.35), b * .025))) : setz(f, 0, b * .04, zeichen(art, 0, 0, b * .25, c)) + setz(f, -b * .34, -b * .52, ecke) + setz(f, b * .34, b * .52, g(ecke, 'rotate(180)'))) + kante(f, b); };
// Zahlenkarte mit eigener Farbe und eigenem Eckzeichen, wie sie im Projekt auf dem Tisch liegt.
const BUNT = { r: '#cf3d34', g: '#2f8c58', b: '#2e67b8', y: '#e8ae25' };
const ECK = { r: 'M0-1 1 .8H-1z', g: 'M-.85-.85H.85V.85H-.85z', b: 'M0-1.1 1 0 0 1.1-1 0z', y: 'M-1 0A1 1 0 1 1 1 0 1 1 0 1 1-1 0z' };
const bunt = (f, b, farbe, zahl) => { const c = farbe === 'y' ? '#3b2a0c' : '#fff8e8', z = `<path d="${ECK[farbe]}" transform="scale(${n1(b * .07)})" fill="${c}"/>`; return blatt(f, b, '#fbf5e6') + blatt(f, b, BUNT[farbe], b * .065) + setz(f, 0, 0, wert(zahl, 0, 0, b * .6, c, 1.6)) + setz(f, -b * .32, -b * .53, z) + setz(f, b * .32, b * .53, z) + kante(f, b); };
// Kamera mit waagerechtem Blick: X nach rechts, T Entfernung, Z Höhe über der Ebene.
const kamera = (mx, horizont, hoehe, f) => (X, T, Z = 0) => [mx + f * X / T, horizont + f * (hoehe - Z) / T];
// Flache Hand von oben, Finger zeigen nach oben, Handgelenk bei 0/0. Der Ärmel läuft nach unten aus dem Bild.
const hand = (haut, stoff, bund = ton(stoff, 1.3), lang = 200) => { const d = ton(haut, .8), finger = [[-23, -60, -27, -98], [-8, -64, -9, -112], [8, -64, 9, -109], [23, -58, 26, -94]]; return strich('M-24-24C-38-34-46-48-50-62', haut, 19) + finger.map(([a, b, c, e]) => strich(`M${a} ${b}L${c} ${e}`, haut, 16.5)).join('') + pfad('M-27 6C-34-20-35-46-31-64H31C36-44 33-18 26 6z', haut) + pfad('M31-64C36-44 33-18 26 6H8C22-16 25-42 20-64z', d) + strich('M-15.5-62-18-92M0-66V-104M15.5-62 17.5-94', d, 2.4) + recht(-34, 0, 68, 17, bund, 4) + pfad(`M-38 15H38L50 ${lang}H-50z`, stoff) + pfad(`M12 15H38L50 ${lang}H20z`, ton(stoff, .75)); };
const griff = (haut, stoff, bund = ton(stoff, 1.3), lang = 260) => { const d = ton(haut, .8); return { hinten: strich('M20-22-24-20M20-2-28 2', haut, 21) + pfad('M8-34C40-44 74-36 100-27V27C70 38 34 42 10 32-2 14-2-16 8-34z', haut) + pfad('M10 32C34 42 70 38 100 27V8C70 18 34 24 4 16 5 22 7 28 10 32z', d) + recht(94, -34, 17, 68, bund, 4) + pfad(`M108-38V38L${lang} 54V-54z`, stoff) + pfad(`M108 10V38L${lang} 54V16z`, ton(stoff, .75)), vorn: strich('M44 6C22 6 0 0-22-8', d, 25) + strich('M44 2C22 3 2-4-20-11', haut, 22) + strich('M-24-14-15-11.5', ton(haut, 1.45), 9) }; };
// Spielmarke genau von oben, Mitte bei 0/0.
const marke = (farbe, rad) => kreis(4, 6, rad, '#000', 'opacity=".28"') + kreis(0, 0, rad, farbe) + reihe(6, (i) => recht(-rad * .16, -rad, rad * .32, rad * .28, '#f3ead6', 0, `transform="rotate(${i * 60 + 15})"`)) + kreis(0, 0, rad * .64, ton(farbe, 1.16)) + kreis(0, 0, rad * .64, 'none', 'stroke="#f3ead6" stroke-width="2"');

export default {
  // Omaha: Genau zwei der vier Handkarten werden an die drei Tischkarten angelegt, die anderen beiden bleiben in der Hand.
  omaha: { grund: '#1f3f6b', bild: () => {
    const haut = '#dba27a', stoff = '#8d3b3a', G = griff(haut, stoff);
    return pfad('M0 0H640V26C430 2 210 2 0 26z', '#0f2039') + strich('M-20 66C200 34 440 34 660 66', '#9fb4cc', 3, 'opacity=".55"') + recht(0, 306, 640, 14, '#000', 0, 'opacity=".22"') + recht(0, 318, 640, 42, '#3b2a26') + recht(0, 318, 640, 7, '#6e5148') + recht(0, 325, 640, 5, '#c5ccd4')
      + karte(74, 142, 92, -5, { w: '8', art: 'karo' }) + karte(174, 134, 92, -5, { w: '9', art: 'kreuz' }) + karte(274, 126, 92, -5, { w: '10', art: 'herz' })
      + karte(386, 146, 98, 4, { w: 'B', art: 'pik', schatten: 9 }) + karte(490, 160, 98, 9, { w: 'D', art: 'pik', schatten: 9 })
      + g(oval(8, -20, 52, 84, '#000', 'opacity=".25"') + hand(haut, stoff), an(478, 308, -8, 1.02))
      + g(G.hinten, an(198, 344, 158, 1.05)) + karte(236, 306, 98, -9, { w: '4', art: 'herz', schatten: 9, papier: '#d9d2c2' }) + karte(296, 312, 98, 8, { w: '6', art: 'kreuz', schatten: 7, papier: '#d9d2c2' }) + g(G.vorn, an(198, 344, 158, 1.05));
  } },
  // Omaha Hi/Lo: Eine Messingleiste teilt den Einsatz, oben liegt das hohe Blatt im Licht, unten das niedrige im Schatten.
  'omaha-hi-lo': { grund: '#1c5358', bild: () => {
    // Flacherer Winkel der Messingleiste hält alle sechs Kartenmitten im quadratischen Ausschnitt.
    const P = (x, y, z = 0) => [320 + .438 * x - .899 * y, 180 + (.899 * x + .438 * y) * .58 - z];
    const E = (x, y) => (u, v) => P(x + v, y - u), hoch = [['A', 'pik', 90], ['K', 'herz', 0], ['D', 'kreuz', -90]], tief = [['4', 'karo', 90], ['3', 'pik', 0], ['2', 'herz', -90]];
    const turm = (x, y, n, farbe) => marken(...P(x, y), 30, n, farbe);
    const lage = (x, l) => l.map(([w, a, y]) => {
      const f = E(x, y), c = rot(a) ? '#b32c2a' : '#22252a';
      return schatten(f, 86) + blatt(f, 86, '#f6efdf') + setz(f, 0, 0, wert(w, 0, 0, 62, c, 1.8))
        + setz(f, -28, -45, zeichen(a, 0, 0, 10, c)) + setz(f, 28, 45, g(zeichen(a, 0, 0, 10, c), 'rotate(180)')) + kante(f, 86);
    }).join('');
    return platte(P, -500, -500, 0, 500, 1000, '#4aa39a') + platte(P, 0, -500, 0, 500, 1000, '#1c5358') + platte(P, -5, -500, 0, 12, 1000, '#8a6a2a') + platte(P, -5, -500, 5, 9, 1000, '#d9ac4e') + lage(-145, hoch) + lage(145, tief)
      + [-45, 45].map((x) => turm(x, -40, 4, '#b8433a') + turm(x, 40, 3, '#2b4a78')).join('');
  } },
  // Short Deck: Eine Hand fegt die Zwei bis Fünf über die Tischkante, das kurze Blatt ab der Sechs bleibt liegen.
  'short-deck': { grund: '#2a1a26', bild: () => {
    const K = kamera(330, -150, 260, 520), lack = '#a3223a', E = lege((u, v) => K(u, 392 - v), 28, 0, 6), D = (z) => (u, v) => K(-150 + u, 455 - v, z);
    const sofa = (x) => recht(x, 14, 196, 90, '#4f2c46', 20) + recht(x + 8, 14, 180, 14, '#6b4160', 7) + reihe(3, (i) => kreis(x + 48 + i * 50, 50, 4, '#341d2e'));
    return recht(0, 0, 640, 80, '#33202e') + sofa(-120) + sofa(86) + sofa(292) + sofa(498) + F([[0, 78], [640, 78], [640, 226], [0, 226]], lack) + F([[0, 78], [270, 78], [110, 226], [0, 226]], ton(lack, 1.12)) + recht(0, 226, 640, 8, '#e0b354') + recht(0, 234, 640, 24, ton(lack, .62)) + recht(0, 258, 640, 10, '#000', 0, 'opacity=".35"')
      + schatten(D(0), 112, 16, 8) + reihe(9, (i) => blatt(D(i * 4), 112, i % 2 ? '#cfc3aa' : '#f3ead6')) + spiel(D(36), 112, '6', 'pik')
      + karte(292, 304, 74, -28, { w: '4', art: 'kreuz', schatten: 0 }) + karte(538, 290, 74, 48, { w: '2', art: 'pik', schatten: 0 }) + karte(420, 322, 74, 14, { w: '3', art: 'herz', schatten: 0 })
      + schatten(E, 82, 5, 9) + spiel(E, 82, '5', 'karo') + g(hand('#8d5a3c', '#23252d', '#f1ece0'), an(428, 48, 188, .95));
  } },
  // Seven Card Stud: zwei Karten verdeckt, vier offen, die siebte wird gerade nur für einen selbst angehoben.
  'seven-card-stud': { grund: '#7a4a2c', bild: () => {
    const K = kamera(300, -260, 460, 600), leder = '#83502f', r = '#24463f', b = 104, E = (x, t) => lege((u, v) => K(u, t - v), x, 0, -4), G = griff('#e0aa82', '#3a4657', '#e9e2d2');
    const reihe7 = [[-300, 752], [-216, 740], [-112, 726, '7', 'herz'], [-6, 712, '7', 'kreuz'], [100, 698, 'K', 'karo'], [206, 684, '4', 'pik']];
    // Die siebte Karte liegt verdeckt, ihre vordere Hälfte ist rechts am Daumen höher hochgebogen als links.
    const B = 150, h = B * 1.42, L = h * .4, R = 16, X = 44, T = 466, q = [-B / 2, B / 2], stufen = [0, .25, .5, .75, 1];
    const bogen = (u, s) => { const W = 1.55 + u * .0055, w = Math.min(W, Math.max(0, s) / R), rest = Math.max(0, s - W * R); return K(X + u, T + Math.max(0, -s) - R * Math.sin(w) - rest * Math.cos(W), R * (1 - Math.cos(w)) + rest * Math.sin(W)); }, vorn = (u, v) => bogen(u, L - v), U = L - R * .8;
    const rueck = (rand) => F([[q[0] + rand, rand + 8 - h + L], [q[0] + rand + 2, rand + 2 - h + L], [q[0] + rand + 8, rand - h + L], [q[1] - rand - 8, rand - h + L], [q[1] - rand - 2, rand + 2 - h + L], [q[1] - rand, rand + 8 - h + L], ...stufen.map((s) => [q[1] - rand, s * R]), ...stufen.map((s) => [q[0] + rand, (1 - s) * R])].map(([u, s]) => bogen(u, s)), rand ? r : '#f3ead6');
    const streif = (von, bis, farbe) => F([...stufen.map((s) => vorn(q[0], von + s * (bis - von))), ...stufen.map((s) => vorn(q[1], bis - s * (bis - von)))], farbe);
    return recht(0, 0, 640, 40, '#2c211d') + recht(0, 36, 640, 12, ton(leder, 1.3)) + recht(0, 48, 640, 312, leder) + strich('M0 66H640', '#e2c08c', 3, 'stroke-dasharray="13 9"')
      + reihe7.map(([x, t, w, a]) => schatten(E(x, t), b) + spiel(E(x, t), b, w, a, w ? null : r)).join('')
      + marken(120, 292, 34, 5, '#3d5a4b') + marken(196, 312, 34, 3, '#b8433a')
      + F([K(X + q[0] + 6, T + h - L - 6), K(X + q[1] + 12, T + h - L - 6), K(X + q[1] + 34, T - R * .6), K(X + q[0] + 22, T - R * 1.2), K(X + q[0], T)], '#000', 'opacity=".28"') + rueck(0) + rueck(8) + g(G.hinten, an(...vorn(B / 2 - 4, 24), 32, 1.05))
      + F([vorn(q[0], U), vorn(q[0], 9), vorn(q[0] + 3, 3), vorn(q[0] + 9, 0), vorn(q[1] - 9, 0), vorn(q[1] - 3, 3), vorn(q[1], 9), vorn(q[1], U)], '#f6efdf') + streif(L - R * 1.15, U, '#e6dcc6')
      + setz(vorn, -B * .39, B * .1, wert('7', 0, 0, B * .14, '#b32c2a', 1.7)) + setz(vorn, -B * .39, B * .26, zeichen('karo', 0, 0, B * .058, '#b32c2a')) + setz(vorn, -B * .04, B * .2, zeichen('karo', 0, 0, B * .14, '#b32c2a')) + g(G.vorn, an(...vorn(B / 2 - 4, 24), 32, 1.05));
  } },
  // Five Card Draw: Im Saloon behält eine Spielerin mit Hut drei Karten und schiebt zwei verdeckt zum Tausch über den Tisch.
  'five-card-draw': { grund: '#8a4f2a', bild: () => {
    const haut = '#c98d62', hemd = '#8f2f2b', weste = '#33291f', hut = '#d7b47c', holz = '#a5642f', r = '#2f5c78', d = ton(haut, .8);
    const K = kamera(320, 84, 236, 420), rk = (x, t, w, b = 88) => { const f = lege((u, v) => K(u, t - v), x, 0, w); return schatten(f, b, 5, 7) + spiel(f, b, '', null, r); };
    return reihe(9, (i) => recht(i * 72, 0, 70, 250, i % 2 ? '#7c4524' : '#87502b')) + recht(0, 0, 640, 14, '#5d3118') + recht(34, 60, 116, 150, '#5d3118') + recht(42, 68, 100, 134, '#e9b965') + recht(88, 68, 8, 134, '#5d3118') + recht(42, 128, 100, 8, '#5d3118')
      + pfad('M168 262C160 196 194 160 262 150H378C446 160 480 196 472 262z', hemd) + pfad('M378 150C446 160 480 196 472 262H410C416 220 404 180 366 150z', ton(hemd, .75)) + pfad('M236 154 262 150 300 262H222z M404 154 378 150 340 262H418z', weste)
      + pfad('M286 120H354V160C340 176 300 176 286 160z', ton(haut, .8)) + pfad('M268 70C266 120 284 152 320 154 356 152 374 120 372 70z', haut) + pfad('M334 70H372C374 120 356 152 320 154 342 140 346 104 334 70z', ton(haut, .82))
      + pfad('M262 142C290 158 350 158 378 142L384 166C350 188 290 188 256 166z', '#e4d6b4') + pfad('M300 176 320 214 346 174z', '#cdbd97')
      + kreis(302, 102, 4, '#2b1d15') + kreis(342, 102, 4, '#2b1d15') + strich('M294 92q8-5 15-1M335 91q8-4 15 1', '#4a2b1a', 3.4) + strich('M322 104q6 12-3 14', ton(haut, .66), 3) + strich('M306 131q15 7 27-3', '#7d3527', 3.4)
      + pfad('M180 78C220 60 250 70 268 78H372C392 70 424 58 464 76 440 100 380 94 320 94S206 102 180 78z', ton(hut, .72)) + pfad('M176 72C214 60 246 66 262 72 262 30 278 8 302 14 314 18 326 18 338 14 364 8 378 30 380 72 396 66 430 56 468 72 440 90 380 86 320 86S204 92 176 72z', hut) + pfad('M338 14C364 8 378 30 380 72 378 80 350 80 340 78 356 56 352 30 338 14z', ton(hut, .82)) + pfad('M262 60C296 72 346 72 379 60L380 74C346 84 296 84 262 74z', '#6d3524')
      + F([[0, 250], [640, 250], [640, 360], [0, 360]], holz) + recht(0, 250, 640, 7, ton(holz, 1.3)) + F([K(-420, 545), K(420, 545), K(420, 340), K(-420, 340)], ton(holz, .7)) + F([K(-408, 535), K(408, 535), K(408, 340), K(-408, 340)], '#55714a')
      + pfad('M470 226C480 262 440 290 372 268L350 236C390 240 420 226 424 200z', ton(hemd, .86)) + karte(286, 208, 74, -20, { ruecken: r, schatten: 0 }) + karte(322, 198, 74, 0, { ruecken: r, schatten: 3 }) + karte(358, 206, 74, 20, { ruecken: r, schatten: 3 })
      + pfad('M296 244C300 226 350 224 366 240L376 268C356 284 312 284 298 270z', d) + reihe(4, (i) => strich(`M${350 - i} ${n1(229 + i * 12.5)}H${n1(309 + i * 3)}`, haut, 13)) + reihe(3, (i) => strich(`M${348 - i} ${n1(235.5 + i * 12.5)}H${310 + i * 3}`, d, 1.8)) + pfad('M352 222C372 222 384 240 384 262L372 282C356 284 346 276 346 264z', haut)
      + rk(-128, 452, -14) + rk(-66, 428, 9) + rk(92, 420, -12) + rk(152, 398, 10)
      + pfad('M176 176C150 200 146 236 158 270H222C222 240 226 216 234 196z', hemd) + pfad('M208 270H222C222 240 226 216 234 196L218 190C208 214 206 240 208 270z', ton(hemd, .75)) + g(hand(haut, hemd, '#e4d6b4', 18), 'translate(190 268) rotate(174) scale(.84 -.6) scale(1 -1)')
      + g(hand('#8d5a3c', '#3f5a63', '#dfe3df'), an(488, 372, -12, .86));
  } },
  // Blackjack: Ass und König liegen als 21 zwischen zwei Einsatzkreisen, der Dealer legt gegenüber seine zweite Karte verdeckt ab.
  blackjack: { grund: '#46304f', bild: () => {
    const filz = '#2f7f5a', polster = '#8c2f35', haut = '#e3b38d', bogen = (d) => `M${-6 + d} -20C${-6 + d} ${238 - d * .6} ${130 + d * .4} ${352 - d} 320 ${352 - d}S${646 - d} ${238 - d * .6} ${646 - d} -20z`, r = '#8c2f35';
    const platz = (x, y, w) => g(oval(0, 0, 40, 40, 'none', 'stroke="#d9c078" stroke-width="3.5"'), an(x, y, w));
    return reihe(6, (i) => reihe(3, (j) => F([[i * 128, j * 128 + 24], [i * 128 + 40, j * 128 + 64], [i * 128, j * 128 + 104], [i * 128 - 40, j * 128 + 64]], '#57405f')))
      + pfad(bogen(0), '#000', 'opacity=".3" transform="translate(10 12)"') + pfad(bogen(0), polster) + pfad(bogen(10), ton(polster, 1.25)) + pfad(bogen(18), polster) + pfad(bogen(30), '#d9ac4e') + pfad(bogen(35), filz)
      + strich('M120 118C190 178 450 178 520 118', '#8cc2a0', 3) + platz(110, 196, 0) + platz(530, 196, 0)
      + recht(214, 0, 212, 40, '#3a2620', 6) + reihe(5, (i) => recht(222 + i * 40, 4, 34, 30, ['#c9443c', '#e8dfc8', '#3a69a8', '#e0a93c', '#33343c'][i], 4) + reihe(4, (j) => recht(222 + i * 40, 9 + j * 6.5, 34, 1.6, '#000', 0, 'opacity=".25"')))
      + oval(116, 206, 30, 30, '#000', 'opacity=".28"') + g(marke('#3a69a8', 28), an(110, 196)) + g(marke('#e0a93c', 28), an(534, 190))
      + karte(262, 92, 62, -3, { w: '7', art: 'karo' }) + karte(338, 92, 62, 3, { ruecken: r })
      + karte(284, 238, 118, -9, { w: 'A', art: 'pik', schatten: 9 }) + karte(366, 244, 118, 7, { w: 'K', art: 'herz', schatten: 9 }) + g(hand(haut, '#f1ece0', '#c9443c'), an(372, 20, 180, .8));
  } },
  // Uno: vier Farbströme wirbeln um den Ablagestapel, in der Mitte fällt gerade die Farbwahlkarte.
  farbenchaos: { grund: '#e9dcc0', bild: () => {
    const flach = (x, y, w) => lege((u, v) => [u, v], x, y, w), zahl = { r: ['3', '7', '1', '9', '5', '8'], y: ['8', '2', '6', '4', '0', '1'], g: ['5', '9', '4', '1', '7', '2'], b: ['2', '6', '8', '3', '9', '5'] }, b = 70;
    const arm = (farbe, w0) => [5, 4, 3, 2, 1, 0].map((i) => { const w = (w0 + i * 17) * Math.PI / 180, rad = 112 + i * 37, f = flach(320 + Math.cos(w) * rad * 1.16, 182 + Math.sin(w) * rad * .86, w0 + i * 17 + 62); return schatten(f, b, 5, 6) + bunt(f, b, farbe, zahl[farbe][i]); }).join('');
    const wahl = flach(322, 178, -12), B = 122, teil = (sx, sy, farbe) => setz(wahl, sx * B * .035, sy * B * .035, `<path d="M0 0H${n1(sx * B * .33)}L0 ${n1(sy * B * .5)}z" fill="${BUNT[farbe]}"/>`);
    return recht(0, 0, 640, 360, '#e9dcc0') + reihe(12, (i) => recht(i * 56 - 10, 0, 22, 360, '#e1d1b0')) + reihe(7, (i) => recht(0, i * 56 + 6, 640, 22, '#d8c5a0', 0, 'opacity=".45"'))
      + arm('r', 200) + arm('y', 290) + arm('b', 20) + arm('g', 110)
      + [[24, 'y', '6'], [4, 'r', '2']].map(([w, c, z]) => { const f = flach(320, 186, w); return schatten(f, 84, 4, 5) + bunt(f, 84, c, z); }).join('')
      + schatten(wahl, B, 20, 24) + blatt(wahl, B, '#fbf5e6') + blatt(wahl, B, '#23262d', B * .055) + teil(-1, -1, 'r') + teil(1, -1, 'b') + teil(1, 1, 'g') + teil(-1, 1, 'y') + kante(wahl, B);
  } },
  // Skip-Bo: vier Kartentürme wachsen auf der Werkbank, auf die Elf wird mit der Sternkarte die Zwölf gelegt.
  stapelrennen: { grund: '#dcc293', bild: () => {
    const P = iso(268, 118, .89), holz = '#dcc293', b = 86, t = b * 1.42, d = 8, G = griff('#f0c29c', '#4d7a78');
    const O = (x, z) => (u, v) => P(x + b / 2 + u, t / 2 + v, z);
    const turm = (x, n, farbe) => { const h = n * d; return schlag(P, x, 0, 0, b, t, h * .8, .26) + quader(P, x, 0, 0, b, t, h, '#f0e6cf') + reihe(n, (i) => F([P(x, t, i * d), P(x + b, t, i * d), P(x + b, t, i * d + 2.6), P(x, t, i * d + 2.6)], ton('#f0e6cf', .74)) + F([P(x + b, 0, i * d), P(x + b, t, i * d), P(x + b, t, i * d + 2.6), P(x + b, 0, i * d + 2.6)], ton('#f0e6cf', .54))) + bunt(O(x, h), b, farbe, String(n)); };
    const oben = O(0, 11 * d + 26), stern = pfad(Array.from({ length: 10 }, (_, i) => { const w = (i * 36 - 90) * Math.PI / 180, q = b * (i % 2 ? .13 : .31); return `${i ? 'L' : 'M'}${n1(Math.cos(w) * q)} ${n1(Math.sin(w) * q)}`; }).join('') + 'z', '#f3c23c');
    return reihe(9, (i) => platte(P, -600, -420 + i * 110, 0, 1500, 108, i % 2 ? holz : ton(holz, .95))) + reihe(4, (i) => platte(P, i * 112 - 9, -9, 0, b + 18, t + 18, '#a98652') + platte(P, i * 112 - 4, -4, 0, b + 13, t + 13, '#c5a26b'))
      + schlag(P, -30, -78, 0, 432, 34, 8) + quader(P, -30, -78, 0, 432, 34, 8, '#5b7f86') + reihe(12, (i) => platte(P, -4 + i * 35, -78, 8, 4, i % 3 === 2 ? 26 : 16, '#e8f0ee'))
      + schlag(P, 96, 196, 0, b, t, 40, .26) + reihe(5, (i) => quader(P, 96, 196, i * d, b, t, d - 1.5, '#e4d9c0')) + blatt((u, v) => P(96 + b / 2 + u, 196 + t / 2 + v, 5 * d), b, '#fbf5e6') + blatt((u, v) => P(96 + b / 2 + u, 196 + t / 2 + v, 5 * d), b, '#3d6d72', b * .065)
      + turm(0, 11, 'b') + turm(112, 7, 'r') + turm(224, 4, 'g') + turm(336, 2, 'y')
      + blatt((u, v) => { const p = O(0, 11 * d)(u * .9 + 6, v * .9 + 6); return p; }, b, '#000').replace('/>', ' opacity=".3"/>') + g(G.hinten, an(...oben(-b / 2 - 12, -b * .2), 200, .95)) + blatt((u, v) => { const p = oben(u, v); return [p[0], p[1] + 3]; }, b, '#b9ad93') + blatt(oben, b, '#fbf5e6') + blatt(oben, b, '#23262d', b * .065) + setz(oben, 0, 0, stern) + g(G.vorn, an(...oben(-b / 2 - 12, -b * .2), 200, .95));
  } },
  // Phase 10: zehn Steine steigen als Weg über die Matte an, die Figur steht nach Drilling und Viererfolge auf dem zweiten.
  zehnetappen: { grund: '#1f6068', bild: () => {
    const K = kamera(320, -56, 310, 430), matte = '#216770', R = 50;
    const weg = [[-222, 396], [-112, 440], [2, 498], [88, 540], [196, 606], [251, 712], [184, 800], [57, 834], [-88, 854], [-233, 870]];
    const stein = ([X, T], i) => { const Z = 12 + i * 14, k = 430 / T, [x, y] = K(X, T), [, o] = K(X, T, Z), rx = R * k, ry = rx * .56, c = i < 2 ? '#e2ab3a' : i === 9 ? '#d5553f' : '#b9cdc8', D = ton(c, .74); return oval(x + rx * .5, y + ry * .35, rx * 1.1, ry, '#000', 'opacity=".28"') + pfad(`M${n1(x - rx)} ${n1(o)}V${n1(y)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(x + rx)} ${n1(y)}V${n1(o)}z`, c === '#b9cdc8' ? '#86a39f' : D) + pfad(`M${n1(x + rx * .35)} ${n1(o)}V${n1(y + ry * .94)}A${n1(rx)} ${n1(ry)} 0 0 0 ${n1(x + rx)} ${n1(y)}V${n1(o)}z`, ton(c, .52)) + oval(x, o, rx, ry, c) + (i === 1 ? '' : g(wert(i + 1, 0, 0, rx * (i === 9 ? .88 : 1.04), i === 9 ? '#fff4e0' : '#24393b', 1.9), `translate(${n1(x)} ${n1(o)}) scale(1 .75)`)); };
    const legen = (X, T, farbe, zahl, w = 0) => { const f = lege((u, v) => K(u, T - v), X, 0, w); return schatten(f, 74, 5, 6) + bunt(f, 74, farbe, zahl); }, [fx, fy] = K(-112, 440, 26);
    return recht(0, 0, 640, 360, '#c99a63') + recht(0, 26, 640, 3, '#b08350') + F([K(-520, 1230), K(520, 1230), K(430, 330), K(-430, 330)], ton(matte, .7), 'transform="translate(0 7)"') + F([K(-520, 1230), K(520, 1230), K(430, 330), K(-430, 330)], matte) + strich(`M${K(-486, 1180).map(n1)}L${K(486, 1180).map(n1)} ${K(400, 340).map(n1)}M${K(-486, 1180).map(n1)}L${K(-400, 340).map(n1)}`, '#8fc0bd', 2.6, 'stroke-dasharray="10 8"')
      + weg.map(stein).reverse().slice(0, 8).join('')
      + legen(10, 478, 'r', '8', -3) + legen(58, 476, 'b', '8') + legen(106, 474, 'y', '8', 3)
      + legen(-11, 381, 'g', '3', -2) + legen(41, 381, 'r', '4') + legen(93, 381, 'y', '5') + legen(145, 381, 'g', '6', 2)
      + stein(weg[1], 1) + figur(fx - 5, fy + 3, 116, '#d5553f') + stein(weg[0], 0);
  } },
  // Monopoly Deal: Eine fremde Hand hebt auf dem Maklerschreibtisch eine Straße aus dem mittleren von drei Farbsätzen.
  'monopoly-deal': { grund: '#6d4630', bild: () => {
    const K = kamera(320, -66, 340, 470), holz = '#8a5a3a', G = griff('#d9a27c', '#2b303c', '#efe9dc');
    const haus = (b, c) => { const q = b / 100; return g(recht(-40, -60, 80, 120, ton(c, 1.62)) + recht(-40, 34, 80, 26, c) + recht(-27, -12, 54, 50, '#fbf5e6') + recht(9, -12, 18, 50, '#d9cfba') + pfad('M-35-10 0-42 35-10z', c) + pfad('M0-42 35-10H14z', ton(c, .75)) + recht(-7, 12, 14, 26, ton(c, .6)) + recht(-22, -3, 11, 11, ton(c, .6)) + recht(12, -3, 11, 11, ton(c, .6)), `scale(${n1(q)})`); };
    const strasse = (f, b, c) => blatt(f, b, '#fbf5e6') + setz(f, 0, 0, haus(b, c)) + kante(f, b), lege3 = (X, T, c, w = 0) => { const f = lege((u, v) => K(u, T - v), X, 0, w); return schatten(f, 118, 6, 7) + strasse(f, 118, c); };
    const oben = lege((u, v) => [u, v], 326, 186, 8);
    return reihe(5, (i) => recht(0, i * 74, 640, 72, i % 2 ? holz : ton(holz, .93))) + F([K(-330, 800), K(330, 800), K(330, 396), K(-330, 396)], '#000', 'opacity=".28" transform="translate(9 10)"') + F([K(-330, 800), K(330, 800), K(330, 396), K(-330, 396)], '#4b3350') + F([K(-316, 780), K(316, 780), K(316, 408), K(-316, 408)], '#5f4365')
      + lege3(-206, 640, '#e08a2e') + lege3(-206, 582, '#e08a2e') + lege3(-206, 524, '#e08a2e') + lege3(206, 640, '#3f9460') + lege3(206, 582, '#3f9460') + lege3(206, 524, '#3f9460') + lege3(0, 524, '#2e67b8')
      + umriss((u, v) => [366 + u + v * .05, 238 + v * .66], 130, '#000', 0, 'opacity=".26"') + g(G.hinten, `${an(282, 112, -137, 1.08)} scale(1 -1)`) + strasse(oben, 136, '#2e67b8') + g(G.vorn, `${an(282, 112, -137, 1.08)} scale(1 -1)`);
  } },
  // Exploding Deck: Auf der Werkbank wird aus dem Warnstreifenstapel gerade die Karte mit brennender Lunte gezogen.
  'exploding-deck': { grund: '#5d7480', bild: () => {
    const K = kamera(300, -40, 330, 470), bank = '#c08a52', D = (z) => (u, v) => K(-18 + u, 520 - v, z), gelb = '#eaa32c', schwarz = '#2a2623', G = griff('#c8552f', '#3d5a80', '#2d4260'), f = lege((u, v) => [u, v], 330, 138, 7), b = 134;
    const winkel = (y) => F([[-65, y], [0, y + 24], [65, y], [65, y + 22], [0, y + 46], [-65, y + 22]].map(([u, v]) => D(45)(u, v)), schwarz);
    const zange = (c) => strich('M-9 26C-26 50-26 80-20 104M9 26C26 50 26 80 20 104', c, 13) + pfad('M-14 30C-22 12-16-12-3-26L0-6 3-26C16-12 22 12 14 30L0 34z', '#c4ccd0') + kreis(0, 22, 6, '#5a666c');
    return recht(0, 0, 640, 232, '#6b8591') + reihe(9, (i) => strich(`M${i % 2 ? 14 : 2} ${14 + i * 26}H640`, '#4c616c', 5, 'stroke-dasharray="0 26"'))
      + g(g(zange('#c23b32'), 'translate(94 70) rotate(9)') + pfad('M520 92H610V122C590 118 580 122 578 128H552C550 116 540 112 520 116z', '#454d52') + recht(555, 128, 20, 98, '#d9a05c', 5))
      + recht(0, 226, 640, 134, bank) + recht(0, 226, 640, 8, ton(bank, 1.3)) + strich('M30 268H150M470 252H600M500 330H620M20 336H120', ton(bank, .8), 3)
      + schatten(D(0), 150, 18, 8) + reihe(9, (i) => blatt(D(i * 5), 150, i % 2 ? '#cdbf9f' : '#f3ead6')) + blatt(D(45), 150, gelb, 9) + reihe(4, (i) => winkel(-92 + i * 46)) + kante(D(45), 150)
      + g(G.hinten, an(394, 172, 14, 1.06)) + schatten(f, b, 9, 11) + blatt(f, b, '#f6efdf') + blatt(f, b, '#3a3431', b * .06) + setz(f, 0, 0, recht(-42, -8, 84, 66, '#c98b4b') + recht(18, -8, 24, 66, '#a36c36') + recht(-42, 12, 84, 5, '#7b4f26') + recht(-42, 34, 84, 5, '#7b4f26') + recht(-48, -18, 96, 14, '#e0a562') + F([[0, 2], [26, 46], [-26, 46]], gelb) + strich('M0 18V30M0 38V38.4', schwarz, 6))
      + strich('M330 120C322 100 352 92 342 72S298 64 300 38', '#e9dcc0', 6) + g(F([[300, -6], [308, 14], [328, 10], [316, 26], [330, 42], [309, 38], [300, 56], [292, 38], [270, 42], [284, 26], [272, 10], [292, 14]], '#f0b52f') + F([[300, 10], [305, 21], [315, 26], [305, 31], [300, 42], [295, 31], [285, 26], [295, 21]], '#fff6d8'), 'translate(0 11)') + g(G.vorn, an(394, 172, 14, 1.06));
  } },
};
