// Banner der Stich- und Ablegespiele mit Karten.
import { F, an, g, iso, karte, kreis, oval, pfad, platte, quader, recht, reihe, schlag, strich, ton, wert, zeichen, zufall } from './zeichnen.mjs';

const HAUT = '#e3ab80', HAUT2 = '#b97a52', TINTE = '#22252a';
// Halbfigur für Dame, König (Krone und Bart) und Bube (Mütze), wie auf echten Bildkarten oben und unten gleich. Gemalt für Kartenbreite 100.
const bildnis = (b, art, kleid, haar, grund = '#e9d9b4') => {
  const kopf = pfad('M-7-30H7V-18H-7z', ton(HAUT, .84)) + oval(0, -37, 9.5, 11.5, HAUT) + kreis(-3.6, -38, 1.3, TINTE) + kreis(3.6, -38, 1.3, TINTE) + strich('M-2.6-31.4q2.6 1.6 5.2 0', '#9c3b33', 1.5);
  const bart = art === 'koenig' ? pfad('M-10-37Q0-26 10-37L11-25 0-13-11-25z', haar) + pfad('M0-13 6-29 10-37 11-25z', ton(haar, .72)) : '';
  const halb = art === 'dame' || art === 'koenig'
    ? pfad('M-17-16C-24-54 24-54 17-16z', haar) + pfad('M-34 0V-6C-32-18-18-22-9-23H9C18-22 32-18 34-6V0z', kleid) + pfad('M-9-23 0-9 9-23z', HAUT) + pfad('M9-23C18-22 32-18 34-6V0H18z', ton(kleid, .74)) + kopf + bart + pfad('M-10-41C-8-51 8-51 10-41 4-46-4-46-10-41z', haar) + pfad('M-13-46-15-60-7-53 0-62 7-53 15-60 13-46z', '#d8a53c') + pfad('M4-46 4-57 7-53 15-60 13-46z', '#a87722')
    : pfad('M-13-24C-17-48 17-48 13-24z', haar) + pfad('M-34 0V-6C-32-18-18-22-9-23H9C18-22 32-18 34-6V0z', kleid) + pfad('M9-23C18-22 32-18 34-6V0H20z', ton(kleid, .74)) + pfad('M-14-22 0-14 14-22 10-10H-10z', '#f3ead6') + kopf + pfad('M-15-44C-16-60 14-62 15-44 6-49-6-49-15-44z', kleid) + strich('M8-54Q22-62 27-48', '#d8a53c', 4);
  return g(recht(-34, -60, 68, 120, grund, 2) + halb + g(halb, 'rotate(180)') + strich('M-34 0H34', '#d8a53c', 2.4), `scale(${Math.round(b) / 100})`);
};
const bube = (b, kleid) => bildnis(b, 'bube', kleid, '#6b3f22'), dame = (b, kleid, haar) => bildnis(b, 'dame', kleid, haar);
// Zeichenebenen der Isometrie: liegend auf dem Boden, stehend an der Wand mit festem y.
const liegt = ([x, y], m = 1) => `matrix(${[.866, .5, -.866, .5].map((v) => Math.round(v * m * 1000) / 1000).join(' ')} ${Math.round(x)} ${Math.round(y)})`;
const steht = ([x, y], m = 1) => `matrix(${[.866, .5, 0, 1].map((v) => Math.round(v * m * 1000) / 1000).join(' ')} ${Math.round(x)} ${Math.round(y)})`;
// Loser Stapel verdeckter Karten.
const stapel = (x, y, b, n, farbe, grad = 0, saat = 7, wild = 3) => { const Z = zufall(saat); return reihe(n, (i) => karte(x - i * 1.6 + Z(-wild, wild) * .6, y - i * 2.2 + Z(-wild, wild) * .6, b, grad + Z(-wild, wild), { ruecken: farbe, schatten: i ? 1 : 7 })); };
// Rechte Hand von oben, Handgelenk bei 0/0, Finger zeigen nach oben. finger: Linienzüge vom Zeigefinger bis zum kleinen Finger.
const hand = (haut, finger, daumen, naegel = []) => {
  const dunkel = ton(haut, .8);
  return (daumen ? strich(daumen, dunkel, 26) + strich(daumen, haut, 23) : '') + finger.map((d) => strich(d, dunkel, 25) + strich(d, haut, 21)).join('') + pfad('M-26 26C-28 0-42-30-42-66-42-88-34-98-14-98H16C36-98 44-84 42-62 40-34 30-6 28 26z', haut) + pfad('M34-92C44-84 43-70 42-62 40-34 30-6 28 26H14C20-14 32-40 34-92z', dunkel) + naegel.map(([x, y, a]) => `<ellipse rx="5.5" ry="7.5" fill="${ton(haut, 1.45)}" transform="${an(x, y, a)}"/>`).join('');
};

export default {
  // Mau-Mau: Küchentisch von oben, der Kreuz-Bube liegt auf der Ablage, in der eigenen Hand bleibt eine letzte Karte.
  maumau: { grund: '#a9c2a5', bild: () => {
    const karo = '#5f8a6c';
    return reihe(6, (i) => recht(i * 112 - 20, 0, 56, 360, karo, 0, 'opacity=".45"')) + reihe(4, (i) => recht(0, i * 112 - 40, 640, 56, karo, 0, 'opacity=".45"'))
      + oval(124, 122, 104, 104, '#1f3527', 'opacity=".28"') + kreis(110, 104, 102, '#f3ecdc') + kreis(110, 104, 88, '#e2d6bd') + kreis(110, 104, 82, '#f3ecdc') + oval(118, 114, 60, 60, '#b9aa8c')
      + strich('M46 88C20 72 14 50 26 34', '#e2d6bd', 17) + strich('M46 88C20 72 14 50 26 34', '#f8f3e6', 11) + kreis(108, 102, 60, '#f8f3e6') + kreis(108, 102, 51, '#4a2a19') + pfad('M59 88A51 51 0 0 1 157 88 58 58 0 0 0 59 88z', '#2f190f') + pfad('M84 116C92 128 122 130 134 112 126 140 92 142 84 116z', '#8a5a36')
      + strich('M150 172 196 58', '#7f8c8c', 7) + strich('M149 170 195 56', '#dfe5e2', 4) + oval(147, 177, 11, 18, '#7f8c8c', 'transform="rotate(22 147 177)"') + oval(145, 175, 9, 15, '#dfe5e2', 'transform="rotate(22 145 175)"')
      + stapel(478, 100, 118, 6, '#2f6b4c', 5, 11, 1.4)
      + karte(300, 178, 146, 13, { w: '9', art: 'kreuz', schatten: 6 }) + karte(282, 176, 146, -19, { w: 'A', art: 'herz', schatten: 4 }) + karte(290, 176, 150, -5, { w: 'B', art: 'kreuz', bild: bube(150, '#b8402f'), schatten: 5 })
      + g(strich('M44 116C40 76 34 56 30 30', ton(HAUT, .8), 30) + karte(0, 0, 124, 0, { w: '7', art: 'herz', schatten: 9 }) + pfad('M-34 160C-44 118-20 92 6 78 24 66 32 40 44 34 60 30 66 46 60 62 54 82 62 96 66 160z', HAUT) + pfad('M60 62C54 82 62 96 66 160H44C48 120 40 92 60 62z', ton(HAUT, .8)) + `<ellipse rx="6" ry="9" fill="${ton(HAUT, 1.45)}" transform="translate(47 47) rotate(24)"/>`, an(476, 256, 10));
  } },
  // Schwimmen: Wer kein Leben mehr hat, schwimmt. Im Rettungsring neben dem Badesteg liegen 31 Punkte auf der Hand.
  schwimmen: { grund: '#2b9aa6', bild: () => {
    const Z = zufall(41), haut = '#d99a6c', cx = 338, cy = 262, holz = '#c08a55';
    const stueck = (a, b, f, i = [100, 36], o = [172, 76]) => { const n = 8, w = (k) => (a + (b - a) * k / n) * Math.PI / 180; return F([...Array.from({ length: n + 1 }, (_, k) => [cx + Math.cos(w(k)) * o[0], cy + Math.sin(w(k)) * o[1]]), ...Array.from({ length: n + 1 }, (_, k) => [cx + Math.cos(w(n - k)) * i[0], cy - 8 + Math.sin(w(n - k)) * i[1]])], f); };
    const teil = (a, b, f) => stueck(a, b, f) + stueck(a, b, ton(f, a < 180 ? .78 : 1.12), [150, 60]);
    const ROT = '#d5442f', WEISS = '#f6efdf';
    return pfad('M0 0H640V70C520 96 420 40 300 66 190 90 90 60 0 84z', '#238693') + pfad('M640 250C560 230 520 300 430 320 360 336 330 350 320 360H640z', '#238693')
      + reihe(15, () => { const x = Z(150, 590), y = Z(24, 350), b = Z(26, 58); return strich(`M${Math.round(x)} ${Math.round(y)}q${Math.round(b / 4)}-8 ${Math.round(b / 2)} 0t${Math.round(b / 2)} 0`, '#7fd0d2', 3.5, 'opacity=".7"'); })
      + F([[0, 40], [96, 0], [170, 0], [170, 20], [128, 360], [0, 360]], '#176572', 'opacity=".6"') + reihe(7, (i) => F([[-10, i * 58 - 34], [142 - i * 5, i * 58 - 34], [138 - i * 5, i * 58 + 16], [-10, i * 58 + 16]], ton(holz, i % 2 ? .93 : 1.08)) + F([[-10, i * 58 + 16], [138 - i * 5, i * 58 + 16], [138 - i * 5, i * 58 + 22], [-10, i * 58 + 22]], ton(holz, .55)))
      + recht(112, 58, 30, 80, ton(holz, .62), 4) + oval(127, 58, 15, 8, ton(holz, 1.2)) + recht(98, 262, 32, 98, ton(holz, .62), 4) + oval(114, 262, 16, 9, ton(holz, 1.2))
      + stapel(54, 196, 66, 5, '#b8402f', -14, 5, 2)
      + oval(cx + 18, cy + 20, 184, 78, '#14606c', 'opacity=".55"') + oval(cx, cy - 6, 108, 42, '#176572')
      + teil(180, 215, ROT) + teil(215, 245, WEISS) + teil(245, 295, ROT) + teil(295, 325, WEISS) + teil(325, 360, ROT)
      + pfad('M262 268C258 214 262 186 288 176 306 170 320 172 322 158H354C356 172 370 170 388 176 414 186 418 214 414 268 380 290 296 290 262 268z', haut) + pfad('M354 158C356 172 370 170 388 176 414 186 418 214 414 268L380 280C396 230 392 196 354 176z', ton(haut, .82)) + pfad('M322 150H354V166C344 176 332 176 322 166z', ton(haut, .78))
      + teil(0, 40, ROT) + teil(40, 70, WEISS) + teil(70, 110, ROT) + teil(110, 140, WEISS) + teil(140, 180, ROT)
      + kreis(297, 116, 9, ton(haut, .9)) + kreis(379, 116, 9, ton(haut, .78)) + oval(338, 110, 40, 45, haut) + pfad('M362 74C386 90 384 140 354 152 372 126 372 98 362 74z', ton(haut, .84))
      + pfad('M296 104C292 52 384 52 380 104 356 92 320 92 296 104z', '#f0c13d') + pfad('M352 64C372 70 382 84 380 104L364 98C366 84 362 72 352 64z', '#c08f1f') + strich('M296 104C320 92 356 92 380 104', '#f8de86', 5)
      + kreis(323, 113, 4.4, TINTE) + kreis(353, 113, 4.4, TINTE) + strich('M338 116 335 126H340', ton(haut, .72), 3) + pfad('M322 132Q338 138 354 132C350 146 326 146 322 132z', '#7a2b22')
      + strich('M276 200C246 214 222 232 226 250', haut, 32) + strich('M400 200C432 214 456 232 450 250', ton(haut, .84), 32)
      + g(karte(-52, 4, 82, -20, { w: '10', art: 'herz', schatten: 0 }) + karte(0, -10, 82, 0, { w: 'K', art: 'herz', schatten: 3 }) + karte(52, 4, 82, 20, { w: 'A', art: 'herz', schatten: 3 }), an(338, 218))
      + strich('M226 250C242 268 262 272 284 270', haut, 28) + strich('M450 250C434 268 414 272 394 270', ton(haut, .9), 28) + kreis(290, 268, 18, haut) + kreis(388, 268, 18, ton(haut, .92)) + strich('M284 262 304 256', ton(haut, 1.12), 12) + strich('M394 262 374 256', haut, 12);
  } },
  // Mogeln: Eine Hand schiebt eine verdeckte Karte auf den Haufen, aus der Manschette rutscht das Ass.
  mogeln: { grund: '#35111a', bild: () => {
    const tuch = '#5d1c28', stoff = '#2f3b4c', Z = zufall(23);
    return pfad('M0 86H640V360H0z', tuch) + recht(0, 74, 640, 14, '#c0954a') + recht(0, 86, 640, 8, '#7d5a24') + oval(270, 250, 268, 132, '#8b2f36')
      + g(reihe(11, (i) => karte(230 + Z(-74, 74), 150 + Z(-44, 50), 104, Z(0, 360), { ruecken: '#2d5a78', schatten: i < 6 ? 8 : 4 })), 'translate(0 142) scale(1 .7)')
      + g(pfad('M-70 34H380V130H40z', '#000', 'opacity=".3"')
        + karte(-104, 6, 104, 84, { ruecken: '#2d5a78', schatten: 10 })
        + strich('M40 30C0 62-40 66-82 48', ton(HAUT, .68), 30) + strich('M40 28C0 58-40 62-82 45', ton(HAUT, .88), 23) + [[-6, 26], [-26, 4], [-28, -18], [-14, -38]].reverse().map(([dx, y]) => strich(`M10 ${y}C-30 ${y - 6}-60 ${y - 4}${-86 + dx} ${y + 6}`, ton(HAUT, .78), 27) + strich(`M10 ${y}C-30 ${y - 6}-60 ${y - 4}${-86 + dx} ${y + 6}`, HAUT, 22)).join('') + pfad('M84-42C40-60-8-60-22-42-34-20-30 22-10 38 20 52 60 46 84 40z', HAUT) + pfad('M84 40C60 46 20 52-10 38-18 32-22 26-25 18 10 32 50 28 84 16z', ton(HAUT, .8))
        + karte(22, -34, 112, -58, { w: 'A', art: 'herz', bild: zeichen('herz', 0, 0, 33, '#b32c2a'), schatten: 6 })
        + pfad('M74-66C84-70 98-70 106-68V62C96 64 84 64 74 60C68 20 68-26 74-66z', '#f3ead6') + pfad('M71 20C71 36 72 50 74 60 84 64 96 64 106 62V26z', '#c9bda3') + kreis(88, 34, 5, '#c0954a')
        + pfad('M100-76C200-96 320-104 420-104V96C320 88 200 82 100 72C92 24 92-28 100-76z', stoff) + pfad('M95 20C96 40 97 56 100 72 200 82 320 88 420 96V44C300 40 200 34 95 20z', ton(stoff, .68)) + strich('M150-70C146-30 146 10 150 60', ton(stoff, 1.2), 3), an(330, 183, -14, 1.08));
  } },
  // Präsident: Vier Plätze auf einer Treppe, oben thront die Zwei im Ledersessel, unten liegt die Drei auf dem Melkschemel.
  praesident: { grund: '#1f4c50', bild: () => {
    const P = iso(216, 152), w = 86, t = 104, h = (i) => 57 - i * 17, auf = (i, dx, dy) => (x, y, z = 0) => P(i * w + dx + x, dy + y, h(i) + z);
    // In den kleinen Stühlen ist der Rang in der Kartenmitte wichtiger als das Farbzeichen in der Ecke.
    const rang = (b, w, art) => karte(0, 0, b, 0, { w, art, schatten: 0, bild: wert(w, 0, 0, b * .7, art === 'herz' || art === 'karo' ? '#b32c2a' : TINTE, 1.9) });
    const stehend = (Q, x, y, z, b, w, art) => g(rang(b, w, art), steht(Q(x, y, z + b * .71)));
    const beine = (Q, b, tt, hh, f) => [[0, 0], [b - 6, 0], [0, tt - 6], [b - 6, tt - 6]].map(([x, y]) => quader(Q, x, y, 0, 6, 6, hh, f)).join('');
    const A = auf(0, 4, 8), C = auf(1, 14, 18), D = auf(2, 18, 26), E = auf(3, 24, 36), leder = '#a3402f', gruen = '#c79a45', holz = '#b07a45', tafel = '#5b3a28';
    return F([P(-60, -14, 0), P(700, -14, 0), P(700, -14, 700), P(-60, -14, 700)], '#2c6669') + F([P(-60, -14, 0), P(-60, 500, 0), P(-60, 500, 700), P(-60, -14, 700)], '#38797a')
      + F([P(-60, -14, 0), P(700, -14, 0), P(700, -14, 128), P(-60, -14, 128)], tafel) + F([P(-60, -14, 0), P(-60, 500, 0), P(-60, 500, 128), P(-60, -14, 128)], ton(tafel, 1.14)) + F([P(-60, -14, 128), P(700, -14, 128), P(700, -14, 136), P(-60, -14, 136)], '#c0954a') + F([P(-60, -14, 128), P(-60, 500, 128), P(-60, 500, 136), P(-60, -14, 136)], '#d9b56c')
      + reihe(7, (i) => F([P(-40 + i * 84, -14, 16), P(24 + i * 84, -14, 16), P(24 + i * 84, -14, 112), P(-40 + i * 84, -14, 112)], ton(tafel, .8))) + reihe(3, (i) => F([P(-60, 8 + i * 84, 16), P(-60, 72 + i * 84, 16), P(-60, 72 + i * 84, 112), P(-60, 8 + i * 84, 112)], tafel))
      + F([P(284, -14, 172), P(436, -14, 172), P(436, -14, 282), P(284, -14, 282)], '#c0954a') + F([P(293, -14, 181), P(427, -14, 181), P(427, -14, 273), P(293, -14, 273)], '#b9cfc0') + F([P(293, -14, 181), P(427, -14, 181), P(427, -14, 208), P(394, -14, 236), P(356, -14, 212), P(326, -14, 248), P(293, -14, 218)], '#4f7f6a')
      + platte(P, -60, -14, 0, 900, 900, '#7f3a34') + platte(P, -30, 14, 0, 520, 150, '#c9a56a') + platte(P, -22, 22, 0, 504, 134, '#8f4038')
      + schlag(P, 0, 0, 0, w * 4, t, 26, .3) + reihe(4, (i) => quader(P, i * w, 0, 0, w, t, h(i), '#2f7f7c', '#58aaa2') + F([P(i * w, t, h(i)), P(i * w + w, t, h(i)), P(i * w + w, t, h(i) - 6), P(i * w, t, h(i) - 6)], '#d9b56c'))
      + quader(A, 0, 0, 0, 78, 18, 96, leder) + quader(A, 0, 18, 0, 16, 62, 52, leder) + quader(A, 16, 18, 0, 46, 62, 30, ton(leder, 1.08)) + stehend(A, 39, 26, 30, 46, '2', 'herz') + quader(A, 62, 18, 0, 16, 62, 52, leder)
      + beine(C, 58, 58, 26, '#5b3a28') + quader(C, 0, 0, 26, 58, 58, 10, gruen) + quader(C, 0, 0, 36, 58, 8, 56, gruen) + stehend(C, 29, 16, 36, 50, 'K', 'pik')
      + beine(D, 46, 46, 22, holz) + quader(D, 0, 0, 22, 46, 46, 5, holz) + quader(D, 0, 0, 27, 5, 5, 44, holz) + quader(D, 41, 0, 27, 5, 5, 44, holz) + quader(D, 0, 0, 58, 46, 5, 12, holz) + stehend(D, 23, 12, 27, 40, '9', 'karo')
      + beine(E, 36, 36, 14, ton(holz, .8)) + quader(E, -3, -3, 14, 42, 42, 6, ton(holz, .9)) + g(rang(29, '3', 'kreuz'), liegt(E(18, 18, 20)));
  } },
  // Durak: Klapptisch im Zugabteil, die kleine Trumpfkarte schlägt den König, draußen zieht der Birkenwald vorbei.
  durak: { grund: '#33424f', bild: () => {
    const schnee = '#e8f0f2', tisch = '#b98d5c', polster = '#8f3a35', birke = (x, b, y) => recht(x, 30, b, y - 30, '#f4f3ec') + recht(x + b * .66, 30, b * .34, y - 30, '#bfc9cc') + [54, 82, 104, 132, 158].map((q, i) => q < y - 8 ? strich(`M${x + (i % 2 ? 0 : b * .5)} ${q + b * .3}h${Math.round(b * .42)}`, '#3c4449', Math.max(2, b * .2)) : '').join('');
    const F2 = (inhalt) => g(inhalt, 'translate(0 270) scale(1 .62)');
    return recht(108, 24, 424, 190, '#9fc4d6') + pfad('M108 130 150 96 190 118 246 82 300 112 356 88 420 120 470 92 532 122V214H108z', '#6d93a5') + reihe(17, (i) => F([[102 + i * 26, 150], [115 + i * 26, 104 + (i * 7) % 5 * 6], [128 + i * 26, 150]], i % 2 ? '#3f6470' : '#4b7480')) + pfad('M108 148C200 138 320 154 420 144 470 140 510 146 532 144V214H108z', schnee) + pfad('M108 176C220 160 330 186 532 166V214H108z', '#c6d8de')
      + birke(150, 17, 178) + birke(228, 12, 160) + birke(270, 22, 192) + birke(388, 14, 164) + birke(446, 24, 190) + birke(352, 9, 152)
      + pfad('M96 12H544V224H96zM112 28V212H528V28z', '#d3d9d8', 'fill-rule="evenodd"') + pfad('M112 28H528V34H118V212H112z', '#77858b') + recht(112, 66, 416, 7, '#d3d9d8') + recht(112, 73, 416, 3, '#77858b')
      + pfad('M96 0H150C146 70 142 150 128 224H96z', '#e9dfc6') + pfad('M118 0H134C132 80 126 160 116 224H106C114 150 118 70 118 0z', '#c9b994') + pfad('M544 0H490C494 70 498 150 512 224H544z', '#e9dfc6') + pfad('M544 0H524C524 80 526 150 530 224H544z', '#c9b994') + recht(86, 0, 468, 12, '#8b979b')
      + pfad('M0 70H46C62 70 70 80 70 96V360H0z', polster) + pfad('M54 72C66 76 70 84 70 96V360H54z', ton(polster, .7)) + pfad('M640 70H594C578 70 570 80 570 96V360H640z', ton(polster, .84)) + pfad('M586 72C574 76 570 84 570 96V360H586z', ton(polster, 1.18)) + strich('M0 150H54M640 150H588M0 230H54M640 230H588', ton(polster, .66), 4)
      + F([[110, 180], [530, 180], [632, 372], [8, 372]], tisch) + F([[110, 180], [530, 180], [533, 186], [107, 186]], '#e6e2d4') + F([[530, 180], [632, 372], [621, 372], [523, 182]], ton(tisch, .74)) + F([[110, 180], [8, 372], [19, 372], [117, 182]], ton(tisch, 1.3))
      + F2(karte(181, -32, 84, 90, { w: 'A', art: 'karo', schatten: 5 }) + stapel(114, -28, 84, 7, '#37617f', 3, 9, 1.2))
      + F2(karte(294, -6, 174, -13, { w: 'K', art: 'pik', bild: bildnis(174, 'koenig', '#37506b', '#8b8f8f'), schatten: 7 }) + karte(396, 0, 160, 22, { w: '6', art: 'karo', bild: zeichen('karo', 0, 0, 51, '#b32c2a'), schatten: 10 }))
      + g(oval(524, 266, 50, 11, '#000', 'opacity=".28"')
      + pfad('M470 168H528L524 250H474z', '#a34a1c') + pfad('M468 150H530L528 170H470z', '#dce9ea') + pfad('M508 150H530L524 250H506z', '#6f2f12', 'opacity=".55"') + oval(499, 150, 31, 8, '#f3f8f7') + oval(499, 171, 28.5, 7, '#c96a2c')
      + strich('M528 206C562 200 562 252 526 250', '#8b979b', 8) + strich('M528 204C558 199 558 249 526 247', '#dfe5e2', 4) + pfad('M470 196C480 204 518 204 528 196L526 262C518 272 480 272 472 262z', '#c4cdcd') + pfad('M510 201C518 200 524 199 528 196L526 262C522 267 514 269 506 270z', '#7f8c90') + reihe(3, (i) => F([[482 + i * 15, 218], [489 + i * 15, 232], [482 + i * 15, 246], [475 + i * 15, 232]], i > 1 ? '#5f6c70' : '#94a1a4')) + strich('M486 150 474 116', '#dfe5e2', 4), 'translate(18 -14)');
  } },
  // 6 nimmt!: Fünf Karten stehen als Weidezaun, dahinter wartet der Hornochse auf die sechste.
  'sechs-nimmt': { grund: '#9fd0dc', bild: () => {
    const fell = '#a8472c', horn = '#efe3c4', dunkel = ton(fell, .76), zaun = '#8a5d38';
    const kopf = (x, y, m) => g(pfad('M-9-8C-18-8-20-14-19-20-14-14-10-13-6-13H6C10-13 14-14 19-20 20-14 18-8 9-8L6 8C4 13-4 13-6 8z', '#b3322c'), an(x, y, 0, m));
    const tafel = (x, n, koepfe, grad) => karte(x, 288, 94, grad, { schatten: 7, bild: wert(n, 0, -22, 48, TINTE, 1.7) + reihe(koepfe, (i) => kopf((i - (koepfe - 1) / 2) * 17.5, 30, koepfe > 1 ? .4 : .8)) });
    return pfad('M0 120C80 84 170 92 250 116 340 84 470 76 640 122V360H0z', '#7fb069') + pfad('M0 150C120 122 220 156 330 140 440 126 540 142 640 134V360H0z', '#5f9a4f') + pfad('M0 262C160 244 420 252 640 240V360H0z', '#4a8040')
      + oval(84, 58, 52, 16, '#eef8f8') + oval(112, 46, 34, 18, '#eef8f8') + oval(560, 92, 40, 11, '#d5ecf0')
      + pfad('M52 128C30 126 24 98 44 90 42 70 74 66 82 82 104 80 108 108 92 118 84 128 66 130 52 128z', '#3f7440') + recht(60, 122, 9, 30, '#5b3f28')
      + pfad('M164 360C150 250 190 176 260 160H384C456 176 494 250 480 360z', dunkel) + pfad('M164 360C150 250 190 176 260 160H320C280 200 260 280 262 360z', fell)
      + pfad('M262 84C214 92 158 84 142 22 128 88 166 140 256 128z', horn) + pfad('M262 104C214 116 168 104 142 40 136 96 176 140 256 128z', ton(horn, .8)) + pfad('M378 84C426 92 482 84 498 22 512 88 474 140 384 128z', horn) + pfad('M378 104C426 116 472 104 498 40 504 96 464 140 384 128z', ton(horn, .72)) + pfad('M142 22C138 40 139 54 143 66 150 62 152 58 152 52z', '#5b4a3a') + pfad('M498 22C502 40 501 54 497 66 490 62 488 58 488 52z', '#5b4a3a')
      + pfad('M252 132C222 126 188 138 178 160 206 178 244 176 262 160z', fell) + pfad('M244 142C222 140 204 146 194 158 214 166 240 164 252 156z', '#d99a86') + pfad('M388 132C418 126 452 138 462 160 434 178 396 176 378 160z', dunkel) + pfad('M396 142C418 140 436 146 446 158 426 166 400 164 388 156z', '#b97a68')
      + pfad('M246 98C250 74 284 66 320 66S390 74 394 98C398 134 384 160 376 190L372 236H268L264 190C256 160 242 134 246 98z', fell) + pfad('M344 67C372 70 391 80 394 98 398 134 384 160 376 190L372 236H340C356 180 364 110 344 67z', dunkel)
      + pfad('M280 72C284 46 306 38 322 40 346 42 360 54 360 74 352 92 344 86 336 102 328 90 318 94 312 106 302 88 288 94 280 72z', '#6d2a1b')
      + oval(282, 134, 12, 13, '#fbf5e6') + oval(358, 134, 12, 13, '#fbf5e6') + kreis(286, 137, 7, TINTE) + kreis(354, 137, 7, TINTE) + strich('M264 120 296 126M376 120 344 126', '#6d2a1b', 8)
      + pfad('M260 196C258 170 290 166 320 166S382 170 380 196C382 226 360 240 320 240S258 226 260 196z', '#e6b9a0') + pfad('M350 168C370 172 381 180 380 196 382 226 360 240 320 240 350 226 362 200 350 168z', '#bf8d76') + oval(294, 194, 9, 12, '#6d2a1b') + oval(346, 194, 9, 12, '#6d2a1b')
      + strich('M302 206C302 232 338 232 338 206', '#c39a45', 6)
      + recht(0, 236, 640, 20, zaun) + recht(0, 252, 640, 6, ton(zaun, .66)) + recht(0, 236, 640, 4, ton(zaun, 1.25)) + recht(0, 300, 640, 20, zaun) + recht(0, 316, 640, 6, ton(zaun, .66)) + recht(0, 300, 640, 4, ton(zaun, 1.25))
      + [22, 590].map((x) => recht(x + 26, 206, 12, 154, '#000', 0, 'opacity=".2"') + recht(x, 196, 30, 164, ton(zaun, 1.12)) + recht(x + 21, 196, 9, 164, ton(zaun, .66)) + F([[x, 196], [x + 15, 182], [x + 30, 196]], ton(zaun, 1.35))).join('')
      + tafel(112, 12, 1, -3) + tafel(216, 25, 2, 2) + tafel(320, 33, 5, -1) + tafel(424, 48, 1, 3) + tafel(528, 70, 3, -2)
      + reihe(12, (i) => pfad(`M${i * 56 - 14} 362q4-16-6-25 14 6 16 19 2-18 12-24-4 12 2 30z`, i % 2 ? '#6fae58' : '#356a35'));
  } },
  // Hearts: Die Pik-Dame landet auf drei Herzkarten, rund um den Samttisch weichen die Hände zurück.
  hearts: { grund: '#2b1c2b', bild: () => {
    const samt = '#a5304a', arm = (x, y, grad, stoff, haut) => g(g(pfad('M-34 40H40L58 220H-52z', '#000'), 'translate(9 12)', 'opacity=".25"') + hand(haut, ['M-27-86-52-140', 'M-9-92-16-158', 'M12-92 18-158', 'M31-82 50-134'], 'M-24-20C-50-40-66-54-80-76') + pfad('M-34 22C-10 30 14 30 36 22L46 60H-42z', '#f3ead6') + pfad('M-44 50C-14 60 18 60 48 50L74 240H-70z', stoff) + pfad('M30 56 48 50 74 240H44z', ton(stoff, .7)), an(x, y, grad, .78));
    return reihe(6, (i) => recht(i * 116 - 30, 0, 112, 360, ton('#3d2938', i % 2 ? .92 : 1.06))) + kreis(334, 204, 292, '#140c14', 'opacity=".5"') + kreis(318, 184, 288, '#6b3a2a') + kreis(318, 184, 288, 'none', 'stroke="#8f5438" stroke-width="5"') + kreis(318, 184, 266, '#4d2419') + kreis(318, 186, 262, samt) + kreis(318, 186, 238, 'none', `stroke="${ton(samt, 1.25)}" stroke-width="3" stroke-dasharray="12 9"`)
      + arm(30, 104, 100, '#3c5a6b', HAUT) + arm(612, 278, -76, '#c79a45', '#8a5636') + arm(150, 392, 20, '#5f7a4e', HAUT2)
      + karte(236, 158, 112, -68, { w: '10', art: 'herz', schatten: 6 }) + karte(392, 132, 112, 38, { w: 'K', art: 'herz', schatten: 6 }) + karte(394, 246, 112, 118, { w: '4', art: 'herz', schatten: 6 })
      + karte(316, 178, 168, -9, { w: 'D', art: 'pik', papier: '#efe6d2', bild: bildnis(168, 'dame', '#2f3140', '#17181d', '#b9a8b4'), schatten: 14 });
  } },
  // Skat: Reizblock mit der 18, Bleistift, Bierkrug und die zwei verdeckten Karten des Skats auf dem Stammtisch.
  skat: { grund: '#a8703f', bild: () => {
    const holz = '#a8703f', P = iso(288, 18), rx = 1.2247, ry = .7071, zyl = (x, y, rad, z0, z1, f, o) => { const [a, b] = P(x, y, z0), [, c] = P(x, y, z1), X = rad * rx, Y = rad * ry; return pfad(`M${a - X} ${b}V${c}H${a + X}V${b}A${X} ${Y} 0 0 1 ${a - X} ${b}z`, f) + pfad(`M${a + X * .35} ${b + Y * .94}V${c}H${a + X}V${b}A${X} ${Y} 0 0 1 ${a + X * .35} ${b + Y * .94}z`, ton(f, .74)) + oval(a, c, X, Y, o); };
    return reihe(14, (i) => platte(P, -400, -460 + i * 66, 0, 1300, 63, ton(holz, i % 2 ? .95 : 1.07)))
      + platte(P, 60, 60, 0, 330, 330, '#2f6b4c') + platte(P, 72, 72, 0, 306, 306, ton('#2f6b4c', 1.2)) + platte(P, 77, 77, 0, 296, 296, '#357a56')
      + schlag(P, 104, 84, 0, 160, 200, 14, .32) + quader(P, 104, 84, 0, 160, 200, 12, '#cfc09c', '#f8f1df')
      + g(recht(-80, -100, 160, 20, '#b8402f') + reihe(5, (i) => strich(`M-70 ${-50 + i * 34}H70`, '#a9c3cf', 2)) + wert('18', -4, -18, 88, '#27405e', 1.5) + strich('M-52 42C-20 34 20 46 50 36', '#b8402f', 6) + g(recht(-66, 5, 132, 10, '#000', 0, 'opacity=".25"') + F([[-76, -7], [58, -7], [82, 0], [58, 7], [-76, 7]], '#e8c48c') + recht(-76, -7, 134, 5, '#f4cf5a') + recht(-76, -2, 134, 5, '#dba32c') + recht(-76, 3, 134, 4, '#a87420') + recht(-88, -7, 14, 14, '#c9665a') + F([[74, -2.4], [82, 0], [74, 2.4]], TINTE), an(18, 74, -14)), liegt(P(184, 184, 12)))
      + platte(P, 296, 66, 0, 112, 112, '#e9dfc6') + platte(P, 306, 76, 0, 92, 92, '#b8402f') + schlag(P, 318, 88, 0, 72, 72, 90, .28)
      + (([x, y]) => pfad(`M${x + 40} ${y - 92}C${x + 96} ${y - 104} ${x + 96} ${y - 22} ${x + 40} ${y - 20}V${y - 36}C${x + 74} ${y - 40} ${x + 74} ${y - 86} ${x + 40} ${y - 76}z`, '#b9cdc9') + pfad(`M${x + 80} ${y - 74}C${x + 86} ${y - 40} ${x + 66} ${y - 22} ${x + 40} ${y - 20}V${y - 28}C${x + 62} ${y - 30} ${x + 76} ${y - 48} ${x + 80} ${y - 74}z`, '#7f9b98'))(P(354, 124))
      + zyl(354, 124, 38, 0, 10, '#c9dbd6', '#c9dbd6') + zyl(354, 124, 38, 10, 100, '#e0a02c', '#f0be4c') + reihe(3, (i) => { const [x, y] = P(354, 124); return recht(x - 36 + i * 22, y - 72 + i * 6, 11, 66, '#f3cc68', 5); }) + zyl(354, 124, 40, 98, 120, '#fbf6e8', '#fffdf6') + [[-34, -98, 13], [-14, -90, 15], [10, -88, 14], [32, -96, 12]].map(([dx, dy, q]) => { const [x, y] = P(354, 124); return kreis(x + dx, y + dy, q, dx > 0 ? '#e3dcc8' : '#fbf6e8'); }).join('') + (([x, y]) => oval(x, y - 122, 44, 25, '#fffdf6') + oval(x + 6, y - 120, 26, 13, '#efe8d6'))(P(354, 124))
      + g(karte(0, 0, 94, 8, { ruecken: '#8f3a35', schatten: 5 }), liegt(P(118, 348))) + g(karte(0, 0, 94, -16, { ruecken: '#8f3a35', schatten: 5 }), liegt(P(186, 372, 2)))
      + g(karte(0, 0, 112, -6, { w: 'B', art: 'kreuz', bild: bube(112, '#2f5a86'), schatten: 6 }), liegt(P(352, 270)));
  } },
  // Doppelkopf: Im Vereinsheim lehnen beide Kreuz-Damen am Pokal, davor schleicht der Fuchs mit dem Karo-Ass davon.
  doppelkopf: { grund: '#dccfa8', bild: () => {
    const pelz = '#d9702b', d2 = ton(pelz, .72), silber = '#c3ccc9', tuch = '#b3322c', wimpel = ['#2f5f8a', '#f6efdf', '#3f7a4f'];
    return recht(0, 128, 640, 110, '#7a5236') + recht(0, 122, 640, 9, '#a67648') + reihe(9, (i) => recht(i * 76 - 10, 144, 58, 80, ton('#7a5236', .82)) + recht(i * 76 - 10, 144, 58, 4, ton('#7a5236', .62)))
      + strich('M-10 14Q160 66 330 20T660 22', '#6b5a3c', 3) + [[22, 24], [82, 36], [146, 41], [212, 38], [276, 28], [348, 18], [414, 6], [478, 2]].map(([x, y], i) => F([[x, y], [x + 40, y + 1], [x + 21, y + 52]], wimpel[i % 3]) + F([[x + 26, y + 1], [x + 40, y + 1], [x + 21, y + 52]], ton(wimpel[i % 3], .8))).join('')
      + recht(0, 214, 640, 146, tuch) + recht(0, 214, 640, 5, ton(tuch, 1.3)) + recht(0, 326, 640, 34, ton(tuch, .7)) + reihe(16, (i) => F([[i * 42 - 6, 326], [i * 42 + 34, 326], [i * 42 + 14, 344]], '#f3ead6'))
      + pfad('M176 222H400L470 250H230z', '#000', 'opacity=".25"')
      + recht(286, 212, 68, 18, '#4a2f20') + recht(334, 212, 20, 18, '#2f1c12') + pfad('M306 212C308 196 314 190 314 168H326C326 190 332 196 334 212z', silber) + strich('M284 72C244 66 250 126 296 132M356 72C396 66 390 126 344 132', '#8f9c99', 9) + pfad('M274 58H366C366 128 350 170 320 172 290 170 274 128 274 58z', silber) + pfad('M344 58H366C366 128 350 170 320 172 340 150 346 110 344 58z', '#7f8d8b') + pfad('M284 66H298C298 110 304 134 312 152 294 136 284 106 284 66z', '#eef3f1') + oval(320, 58, 46, 9, '#eef3f1') + oval(320, 59, 38, 6, '#7f8d8b')
      + karte(192, 134, 116, 7, { w: 'D', art: 'kreuz', bild: dame(116, '#2f6b4c', '#7a3f22'), schatten: 5 }) + karte(450, 134, 116, -7, { w: 'D', art: 'kreuz', bild: dame(116, '#2f6b4c', '#7a3f22'), schatten: 5 })
      + oval(296, 321, 128, 10, '#000', 'opacity=".3"')
      + g(g(pfad('M-60-60C-34-60-36-38-44-28L-34 0H-54L-66-30z', d2) + pfad('M34-60H62C62-40 78-20 92-4L78 4C58-16 40-36 34-60z', d2) + pfad('M-34 0H-54L-60-14H-39zM92-4 78 4 68-6 82-17z', '#3a1d14'), 'scale(1 1.25)')
        + g(pfad('M-80-82C-120-104-150-76-196-98-206-64-186-34-146-34-116-34-98-46-78-54z', pelz) + pfad('M-196-98C-206-64-186-34-146-34-156-44-160-52-156-60-168-60-164-74-176-74-172-86-184-90-196-98z', '#fbf3e2') + pfad('M-146-34C-116-34-98-46-78-54L-84-64C-104-50-130-48-152-50z', d2)
        + pfad('M-98-62C-100-90-70-100-30-94 10-90 46-104 80-112 102-96 96-62 80-50 50-36-40-34-70-38-90-42-98-50-98-62z', pelz) + pfad('M-70-38C-40-34 50-36 80-50 88-56 94-66 95-76 60-54-30-50-84-46-80-42-76-40-70-38z', d2), 'translate(0 -16)')
        + g(pfad('M-96-66C-66-84-42-60-56-36-64-24-66-12-64 0H-86C-86-14-96-22-94-38z', pelz) + pfad('M-66-12C-66-6-65-4-64 0H-86C-86-6-88-12-90-16z', '#3a1d14') + pfad('M42-62H76C78-38 70-18 70 0H48C48-20 40-40 42-62z', pelz) + pfad('M46-18H71L70 0H48z', '#3a1d14'), 'scale(1 1.25)')
        + g(karte(160, -56, 74, 8, { w: 'A', art: 'karo', schatten: 0 })
        + F([[94, -128], [100, -168], [122, -136]], d2) + F([[72, -122], [74, -166], [102, -136]], pelz) + F([[79, -132], [79, -153], [92, -138]], '#3a1d14')
        + pfad('M62-104C66-134 96-146 122-136 136-130 154-120 178-112 182-106 178-99 168-98 140-88 104-78 80-84z', pelz) + pfad('M178-104C172-98 170-98 168-98 140-88 104-78 80-84 70-90 66-96 64-102 88-92 104-112 128-106 146-102 164-104 178-104z', '#fbf3e2') + kreis(177, -109, 6, TINTE) + pfad('M112-122Q122-130 132-118 122-114 112-122z', TINTE) + kreis(123, -122, 1.6, '#fff'), 'translate(0 -16)'), an(284, 320));
  } },
  // Stichmeister: Drei angesagt mit Daumen, Zeige- und Mittelfinger, und genau drei Stiche liegen eingesammelt auf dem Tisch.
  stichmeister: { grund: '#cdb894', bild: () => {
    const tuch = '#24466f', flach = (x, y, t) => g(t, `translate(${x} ${y}) scale(1 .62)`), stich = (x, y, a) => flach(x, y, karte(0, 0, 74, a, { ruecken: '#b8402f', schatten: 7 }) + karte(1, -4, 74, a + 88, { ruecken: '#b8402f', schatten: 2 }) + karte(0, -8, 74, a + 4, { ruecken: '#b8402f', schatten: 2 }) + karte(-1, -12, 74, a + 93, { ruecken: '#b8402f', schatten: 2 }));
    return reihe(9, (i) => recht(i * 76 - 14, 0, 38, 130, '#c2ab84')) + pfad('M-40 170C80 32 560 32 680 170V400H-40z', '#4a3020') + pfad('M-40 156C80 24 560 24 680 156V176C560 44 80 44-40 176z', '#d0a552') + pfad('M-40 180C80 50 560 50 680 180V400H-40z', tuch) + pfad('M-40 180C80 50 560 50 680 180V192C560 60 80 60-40 192z', '#000', 'opacity=".28"') + strich('M-10 208C110 96 530 96 650 208', ton(tuch, 1.22), 3)
      + stich(196, 146, -14) + stich(322, 124, 6) + stich(448, 146, 20)
      + flach(128, 282, stapel(0, 0, 112, 5, '#b8402f', -10, 9, 1.5) + karte(-6, -12, 112, -10, { w: 'A', art: 'karo', schatten: 2 }))
      + flach(536, 284, g(recht(-62, -84, 132, 176, '#000', 0, 'opacity=".28"') + recht(-70, -92, 132, 176, '#f6efdf') + reihe(4, (i) => strich(`M-58 ${-52 + i * 38}H50`, '#a9b7c4', 2)) + strich('M-34-84-38-58M-14-84-18-58M6-84 2-58', '#27405e', 6) + strich('M-34-8-38 18', '#27405e', 6) + strich('M-34 30-38 56M-14 30-18 56', '#27405e', 6), 'rotate(10)'))
      + g(g(pfad('M-26 30C-28 0-42-30-42-66L-33-165H0L42-90 28 40z', '#000') + strich('M-24-24C-50-40-70-58-88-92', '#000', 26), 'translate(20 14)', 'opacity=".28"') + hand(HAUT, ['M-24-84-34-168', 'M0-92 6-180', 'M22-86 23-90', 'M36-76 37-80'], 'M-20-16C-54-34-74-58-90-96', [[-34.5, -168, -7], [6, -180, 4], [-91, -98, -24]]) + strich('M12-86C10-78 11-70 13-64M29-82C27-74 28-66 30-60', ton(HAUT, .8), 3) + pfad('M-36 14C-10 24 16 24 40 14L46 50H-42z', '#f6efdf') + pfad('M24 20 40 14 46 50H28z', '#cbbd9e') + pfad('M-48 40C-14 52 20 52 52 40L64 120H-62z', '#7a2f3a') + pfad('M30 48 52 40 64 120H36z', '#561e28'), an(336, 330, 3, 1.02));
  } },
};
