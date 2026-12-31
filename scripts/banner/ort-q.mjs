// Umgebungen der Schreib-, Mal- und Rätselspiele: ein Raum oder ein Tisch um Zettel, Leinwand und Tafel herum.
import { F, an, dreh, g, iso, kreis, oval, pfad, quader, recht, reihe, schlag, strich, ton, zufall } from './zeichnen.mjs';

const schwarz = (d, s = .24) => pfad(d, '#000', `opacity="${s}"`);
// Dielen in Fluchtlinien: Boden eines Raums, von der Wandkante y bis zum unteren Rand.
const boden = (y, farbe, n = 13) => recht(0, y, 1600, 1000 - y, farbe) + reihe(n, (i) => { const x = 800 + (i - (n - 1) / 2) * 150, u = 800 + (i - (n - 1) / 2) * 260; return strich(`M${x} ${y}L${u} 1000`, ton(farbe, .8), 4); });
// Tischplatte von oben: breite Bretter mit Stößen und Maserung.
const bretter = (Z, farbe, hoehe = 143) => reihe(Math.ceil(1000 / hoehe), (i) => { const y = i * hoehe, x = Z(150, 1450); return recht(0, y, 1600, hoehe - 3, ton(farbe, [1, .92, 1.05, .96][i % 4])) + recht(x, y, 4, hoehe - 3, ton(farbe, .68)) + reihe(3, () => strich(`M${Math.round(Z(0, 1450))} ${Math.round(y + Z(20, hoehe - 22))}q70 -8 ${Math.round(Z(100, 260))} 0`, ton(farbe, .84), 3)); });
const murmel = (x, y, rad, farbe) => kreis(x, y, rad, ton(farbe, .74)) + kreis(x - rad * .12, y - rad * .12, rad * .86, farbe) + oval(x - rad * .38, y - rad * .42, rad * .26, rad * .17, ton(farbe, 1.65), `transform="${dreh(-35, x - rad * .38, y - rad * .42)}"`);
// Bleistift liegend, Radiergummi links bei 0/0, Spitze rechts.
const stift = (farbe, l = 250) => F([[8, 16], [l + 6, 16], [l + 40, 28], [8, 32]], '#000', 'opacity=".22"') + recht(0, 0, 24, 20, '#d98a7c', 4) + recht(20, 0, 14, 20, '#b9c0c4') + recht(34, 0, l - 34, 10, ton(farbe, 1.18)) + recht(34, 10, l - 34, 10, ton(farbe, .78)) + F([[l, 0], [l + 36, 10], [l, 20]], '#ecd2a4') + F([[l + 24, 6.700], [l + 36, 10], [l + 24, 13.300]], '#39424a');
// Bild im Rahmen, linke obere Ecke bei x/y. inhalt in Bildkoordinaten ab 0/0.
const rahmen = (x, y, b, h, holz, inhalt, papier = '#f8f3e6', d = 12) => recht(x + 9, y + 12, b, h, '#000', 0, 'opacity=".2"') + F([[x, y], [x + b, y], [x + b - d, y + d], [x + d, y + d]], ton(holz, 1.3)) + F([[x, y], [x + d, y + d], [x + d, y + h - d], [x, y + h]], ton(holz, 1.12)) + F([[x + b, y], [x + b, y + h], [x + b - d, y + h - d], [x + b - d, y + d]], ton(holz, .72)) + F([[x, y + h], [x + d, y + h - d], [x + b - d, y + h - d], [x + b, y + h]], ton(holz, .58)) + recht(x + d, y + d, b - 2 * d, h - 2 * d, papier) + g(inhalt, an(x + d, y + d));
// Reißzwecke mit Schatten.
const nadel = (x, y, farbe) => oval(x + 9, y + 12, 13, 10, '#000', 'opacity=".28"') + kreis(x, y, 13, ton(farbe, .74)) + kreis(x - 2, y - 2, 10.500, farbe) + kreis(x - 5, y - 5, 3.200, ton(farbe, 1.6));
// Zerknülltes Papier.
const knaeuel = (x, y, m, f = '#e9e2cf') => g(oval(12, 14, 46, 36, '#000', 'opacity=".25"') + F([[-40, 2], [-26, -28], [6, -38], [36, -20], [42, 12], [20, 34], [-18, 34]], f) + F([[6, -38], [36, -20], [42, 12], [14, 4]], ton(f, .86)) + F([[-40, 2], [-12, 8], [-18, 34]], ton(f, .8)) + F([[14, 4], [42, 12], [20, 34], [-12, 8]], ton(f, .72)) + F([[-26, -28], [6, -38], [14, 4], [-12, 8]], ton(f, 1.3)), an(x, y, 0, m));
// Zahnrad mit n Zähnen, flach an der Wand.
const zahnrad = (x, y, rad, n, farbe) => { const p = reihe(n, (i) => { const a = i * 2 * Math.PI / n, w = Math.PI / n, q = (r, o) => `${(x + Math.cos(a + o) * r).toFixed(1)} ${(y + Math.sin(a + o) * r).toFixed(1)}`; return `${i ? 'L' : 'M'}${q(rad, -w * .95)}L${q(rad * 1.17, -w * .5)}L${q(rad * 1.17, w * .5)}L${q(rad, w * .95)}`; }) + 'z'; return pfad(p, '#000', 'opacity=".22" transform="translate(12 16)"') + pfad(p, farbe) + kreis(x, y, rad * .74, ton(farbe, .8)) + reihe(3, (i) => strich(`M${x} ${y}L${(x + Math.cos(i * 2.094 + .4) * rad * .72).toFixed(1)} ${(y + Math.sin(i * 2.094 + .4) * rad * .72).toFixed(1)}`, farbe, rad * .2)) + kreis(x, y, rad * .28, farbe) + kreis(x, y, rad * .12, ton(farbe, .55)); };

export default {
  // Schätzmeister: Naturkundekabinett. Murmelglas und Messlatte stehen auf dem Tisch, die Fragekarte hängt als Schulwandkarte dazwischen.
  schaetzmeister: { grund: '#58715c', bild: () => {
    const Z = zufall(411), farben = ['#c8432f', '#2f6f9f', '#e0a62f', '#e9e0c8', '#3f8a5c', '#8a4a7c'], wand = '#58715c', holz = '#a9703f';
    const glas = 'M78 446C62 460 60 476 60 500V738C60 764 76 772 98 772H302C324 772 340 764 340 738V500C340 476 338 460 322 446z';
    const kugeln = reihe(7, (i) => reihe(i % 2 ? 5 : 6, (j) => murmel(92 + (i % 2 ? 22 : 0) + j * 43, 738 - i * 36 + Z(-2, 2), 21.500, farben[Math.floor(Z(0, 5.99))])));
    const flagge = (y, farbe) => F([[1388, y + 8], [1414, y - 12], [1510, y - 12], [1510, y + 28], [1414, y + 28]], '#000', 'opacity=".2"') + F([[1380, y], [1406, y - 20], [1500, y - 20], [1500, y + 20], [1406, y + 20]], farbe) + F([[1380, y], [1406, y + 20], [1500, y + 20], [1500, y + 7], [1396, y + 7]], ton(farbe, .76));
    return recht(0, 0, 1600, 690, wand) + reihe(6, (i) => { const x = i * 280 - 40; return recht(x, 60, 240, 540, ton(wand, .87), 4) + recht(x + 10, 72, 230, 528, ton(wand, 1.06), 3); }) + recht(0, 640, 1600, 22, ton(wand, 1.18)) + recht(0, 662, 1600, 28, ton(wand, .7))
      + recht(0, 690, 1600, 310, holz) + recht(0, 690, 1600, 16, ton(holz, 1.3)) + strich('M40 860q160 12 320 0M520 820q170 -10 330 4M980 900q160 10 330 -4M1250 800q120 8 260 0M200 950q200 -10 380 2', ton(holz, .82), 4)
      + rahmen(96, 170, 190, 226, '#6d4a30', strich('M84 176Q78 100 84 26', '#3f6a45', 5) + reihe(6, (i) => pfad(`M84 ${46 + i * 22}q-${22 + i * 5} -4 -${30 + i * 6} 16q${22 + i * 4} 6 ${30 + i * 6} -8zM84 ${46 + i * 22}q${22 + i * 5} -4 ${30 + i * 6} 16q-${22 + i * 4} 6 -${30 + i * 6} -8z`, i % 2 ? '#5b8a58' : '#4a7a4c')))
      + schwarz('M90 762H330C440 770 470 800 500 806 380 822 150 818 90 782z') + pfad(glas, '#cfe3dc', 'opacity=".5"') + kugeln + pfad('M78 446C62 460 60 476 60 500V738C60 764 76 772 98 772H302C324 772 340 764 340 738V500C340 476 338 460 322 446H304C320 462 324 476 324 500V734C324 750 314 756 298 756H102C86 756 76 750 76 734V500C76 476 80 462 96 446z', '#e8f4ef', 'opacity=".72"')
      + recht(68, 416, 264, 32, '#e8f4ef', 12) + recht(68, 434, 264, 14, '#a9c6bd', 7) + pfad('M92 474C86 490 86 510 86 536V700H108V520C108 500 110 488 116 470z', '#fff', 'opacity=".45"')
      + schwarz('M1290 802H1420L1560 836 1400 846z') + F([[1262, 790], [1420, 790], [1440, 818], [1282, 818]], '#5b3d28') + F([[1262, 790], [1420, 790], [1412, 772], [1270, 772]], '#86603f') + recht(1318, 214, 48, 566, '#e3bd78') + recht(1354, 214, 12, 566, '#b98d4c') + reihe(27, (i) => recht(1318, 232 + i * 20, i % 5 ? 14 : 26, 4, '#4a3420'))
      + flagge(290, '#8a4a7c') + flagge(470, '#2f6f9f') + flagge(640, '#c8432f') + strich('M1366 380H1530', '#4a3420', 6) + F([[1420, 388], [1528, 388], [1508, 412], [1528, 436], [1420, 436]], '#e9b32f') + F([[1420, 422], [1516, 422], [1528, 436], [1420, 436]], '#b98420') + kreis(1366, 380, 9, '#4a3420')
      + g(oval(16, 18, 92, 60, '#000', 'opacity=".25"') + pfad('M-86 4A86 54 0 0 0 86 4V22A86 54 0 0 1-86 22z', '#8f6a1c') + oval(0, 4, 86, 54, '#e2b23a') + oval(0, 4, 62, 38, '#c4932a') + oval(0, 4, 24, 14, '#6d4a1a') + F([[60, 34], [190, 66], [184, 84], [44, 50]], '#f1d47c') + reihe(5, (i) => strich(`M${84 + i * 22} ${42 + i * 5.500}l-3 9`, '#6d4a1a', 3)), 'translate(1190 906)');
  } },
  // Schlagfertig: Comedy-Club. Backsteinwand im Scheinwerferlicht, zwei Mikrofone auf Ständern an der Bühnenkante.
  schlagfertig: { grund: '#7b3227', bild: () => {
    const wand = '#7b3227', Z = zufall(77), holz = '#4a2a1d';
    const steine = `<pattern id="s" width="140" height="84" patternUnits="userSpaceOnUse"><path fill="${ton(wand, 1.13)}" d="M4 4H136V38H4zM4 46H66V80H4zM74 46H136V80H74z"/><path fill="${ton(wand, .84)}" d="M4 33H136V38H4zM4 75H66V80H4zM74 75H136V80H74z"/></pattern>`;
    const einzel = reihe(26, () => { const z = Math.floor(Z(0, 10)), s = Math.floor(Z(0, 11.9)); return recht(s * 140 + 4 + (z % 2 ? 70 : 0) - (z % 2 && Z() > .5 ? 70 : 0), z * 84 + 46 * (z % 2) + 4, z % 2 ? 62 : 132, 34, Z() > .5 ? ton(wand, .78) : ton(wand, 1.25)); });
    const vorhang = (sp) => g(recht(0, 0, 168, 850, '#8c1f2a') + reihe(5, (i) => recht(i * 34 + 20, 0, 14, 850, '#66131d') + recht(i * 34, 0, 8, 850, '#b03540')) + pfad('M168 0H186C176 260 190 560 168 850z', '#000', 'opacity=".3"') + recht(0, 520, 172, 26, '#d8a33c') + recht(0, 538, 172, 8, '#9d6f1f'), sp ? 'translate(1600 0) scale(-1 1)' : '');
    const mikro = (x, kipp) => oval(x + 26, 902, 96, 20, '#000', 'opacity=".35"') + oval(x, 892, 78, 19, '#1c1d22') + oval(x, 886, 78, 19, '#3b3e47') + recht(x - 7, 452, 14, 436, '#565b66') + recht(x + 1, 452, 6, 436, '#2f3239') + recht(x - 13, 640, 26, 40, '#23252b', 5)
      + g(F([[-26, 44], [26, 44], [18, 196], [-18, 196]], '#23252b') + F([[-26, 44], [-10, 44], [-8, 196], [-18, 196]], '#4d515b') + recht(-32, 30, 64, 20, '#8f949c', 5) + recht(-32, 30, 22, 20, '#c9cdd2', 5) + kreis(0, -12, 54, '#6d737d') + pfad('M-20-62A54 54 0 0 0-8 41C-54 38-66-28-20-62z', '#a3a9b1') + strich('M-51-28Q0-13 51-28M-54-8Q0 9 54-8M-46 16Q0 32 46 16M-38-48Q0-38 38-48M0-66V42M-26-60Q-43-12-26 36M26-60Q43-12 26 36', '#3d4149', 3.600), `translate(${x} 330) rotate(${kipp} 0 150)`);
    return `<defs>${steine}</defs>` + recht(0, 0, 1600, 850, ton(wand, .8)) + recht(0, 0, 1600, 850, 'url(#s)') + einzel + pfad('M640 0H960L1290 850H310z', '#ffdf9a', 'opacity=".13"')
      + recht(0, 836, 1600, 164, holz) + recht(0, 836, 1600, 12, ton(holz, 1.35)) + reihe(9, (i) => strich(`M${800 + (i - 4) * 180} 848L${800 + (i - 4) * 260} 1000`, ton(holz, .68), 5)) + oval(800, 900, 500, 42, '#ffdf9a', 'opacity=".2"')
      + vorhang(0) + vorhang(1) + mikro(262, 14) + mikro(1338, -14);
  } },
  // Wer hat das gesagt?: runder Tisch am Abend von oben, leere Stühle ringsum, Stifte und ein Becher am Rand.
  werhatdasgesagt: { grund: '#b57840', bild: () => {
    const flur = '#35233f', holz = '#b57840';
    const stuhl = (w) => g(recht(-108, -4, 232, 170, '#000', 26, 'opacity=".3"') + recht(-104, -30, 208, 176, '#4d7378', 24) + recht(-90, -18, 180, 150, '#5f878b', 18) + recht(-118, -62, 236, 50, '#35565b', 18) + recht(-118, -66, 236, 34, '#7fa5a6', 16), `rotate(${w} 800 500) translate(800 -128)`);
    return recht(0, 0, 1600, 1000, flur) + reihe(8, (i) => recht(0, i * 125, 1600, 121, ton(flur, i % 2 ? .9 : 1.05)) + recht((i * 577) % 1500, i * 125, 4, 121, ton(flur, .7)))
      + [-90, -57, 57, 90, 123, -123].map(stuhl).join('') + kreis(826, 536, 588, '#000', 'opacity=".32"') + kreis(800, 508, 588, ton(holz, .62)) + kreis(800, 498, 588, holz) + kreis(800, 498, 556, ton(holz, 1.14)) + kreis(800, 498, 544, ton(holz, 1.05))
      + strich('M330 300q220 -34 420 -6M520 140q200 -22 420 6M300 620q160 26 320 6M980 690q180 -28 330 0M560 880q220 26 430 -4M1020 330q150 -20 250 4', ton(holz, .84), 4)
      + g(stift('#d9a62f', 150), an(292, 640, 62, .9)) + g(stift('#c8513a', 150), an(1230, 700, -40, .9))
      + oval(1326, 372, 62, 52, '#000', 'opacity=".28"') + kreis(1302, 348, 56, '#e9e0cc') + strich('M1342 306q34 -40 48 2q2 30 -34 30', '#d3c8ae', 14) + kreis(1302, 348, 45, '#cbbfa5') + kreis(1302, 348, 41, '#5b3520') + pfad('M1272 332A41 41 0 0 1 1326 316 60 60 0 0 0 1272 332z', '#8a5a38')
      + g(recht(8, 12, 116, 78, '#000', 3, 'opacity=".24"') + recht(0, 0, 116, 78, '#f4ead2', 3) + F([[0, 0], [58, 44], [116, 0]], '#e0d2b2') + strich('M0 78L44 34M116 78L72 34', '#d3c5a4', 3) + kreis(58, 42, 14, '#8a2f3a') + kreis(55, 39, 8, '#b34a52'), an(262, 322, -14, .84));
  } },
  // Wer bin ich?: Wohnzimmer am Abend. Stehlampe links, Bilder und eine Pflanze rechts, in der Mitte freie Wand für das Sofa.
  'wer-bin-ich': { grund: '#28506e', bild: () => {
    const wand = '#28506e';
    return `<defs><pattern id="t" width="120" height="10" patternUnits="userSpaceOnUse"><rect width="60" height="10" fill="${ton(wand, 1.06)}"/></pattern></defs>` + recht(0, 0, 1600, 800, 'url(#t)') + pfad('M30 366H226L404 800H-126z', '#ffdf9a', 'opacity=".14"') + pfad('M64 190H192L254 0H-6z', '#ffdf9a', 'opacity=".12"')
      + recht(0, 776, 1600, 40, '#dfd3b8') + recht(0, 804, 1600, 12, '#a99b7c') + boden(816, '#7a4d31') + oval(800, 990, 660, 92, '#a5442f') + oval(800, 990, 600, 74, '#c25c3f') + oval(800, 990, 540, 58, '#a5442f')
      + oval(148, 910, 96, 20, '#000', 'opacity=".28"') + oval(124, 898, 78, 18, '#1b2e3c') + oval(124, 891, 78, 18, '#3b566a') + recht(117, 366, 14, 528, '#3b566a') + recht(125, 366, 6, 528, '#1b2e3c') + F([[64, 190], [192, 190], [234, 370], [22, 370]], '#f0c56a') + F([[148, 190], [192, 190], [234, 370], [156, 370]], '#d09c40') + F([[64, 190], [84, 190], [50, 370], [22, 370]], '#fadf9c')
      + rahmen(1296, 176, 214, 168, '#b98a4c', F([[0, 0], [190, 0], [190, 144], [0, 144]], '#8fb9ae') + F([[0, 144], [62, 56], [104, 104], [142, 44], [190, 116], [190, 144]], '#3f6f63') + kreis(48, 34, 15, '#f3e3b4')) + rahmen(1386, 386, 128, 150, '#8a5a38', F([[0, 0], [104, 0], [104, 126], [0, 126]], '#d9826a') + pfad('M26 126C22 96 82 96 78 126z', '#5b2f45') + kreis(52, 68, 25, '#f0c9a2') + pfad('M27 66C24 30 80 30 77 66 66 50 38 50 27 66z', '#3a2520'))
      + oval(1420, 900, 120, 20, '#000', 'opacity=".28"') + F([[1326, 746], [1450, 746], [1434, 890], [1342, 890]], '#c9784f') + F([[1404, 746], [1450, 746], [1434, 890], [1400, 890]], '#9a5535') + recht(1316, 730, 144, 26, '#d98a60') + recht(1316, 748, 144, 8, '#9a5535')
      + reihe(7, (i) => { const w = [-58, -36, -16, 4, 24, 44, 64][i], l = [150, 190, 220, 236, 214, 186, 144][i]; return pfad(`M0 0C-26 -${l * .4} -20 -${l * .8} 0 -${l} 20 -${l * .8} 26 -${l * .4} 0 0z`, i % 2 ? '#3f7a52' : '#56976a', `transform="${an(1388, 736, w)}"`) + strich(`M0 -8V-${l - 20}`, '#2f5f40', 3, `transform="${an(1388, 736, w)}"`); });
  } },
  // Kritzelpost: altes Postamt. Sortierfächer mit Briefen an der Wand, davor der grüne Schaltertisch mit Stempel und Briefbündel.
  kritzelpost: { grund: '#5a3d22', bild: () => {
    const Z = zufall(1909), holz = '#b27a36', tisch = '#24564b';
    const brief = (x, y) => { const n = 1 + Math.floor(Z(1, 4)); return reihe(n, (k) => recht(x + Z(8, 22), y - 13 - k * 13, Z(76, 100), 11, ['#ead9b4', '#d8c08c', '#b8cfd6', '#e3b3a4'][Math.floor(Z(0, 3.99))], 1)); };
    const fach = (x, y, ruhig) => recht(x + 7, y + 7, 126, 110, '#54371c') + recht(x + 7, y + 7, 126, 20, '#402913') + recht(x + 7, y + 27, 14, 90, '#472e16') + (ruhig ? '' : brief(x + 14, y + 117)) + recht(x + 48, y + 121, 44, 12, '#e2c27a', 2);
    return recht(0, 0, 1600, 770, holz) + reihe(6, (j) => reihe(12, (i) => fach(i * 134 - 4, j * 130 - 12, i > 2 && i < 9))) + reihe(13, (i) => recht(i * 134 - 4, 0, 4, 770, ton(holz, 1.3)))
      + recht(0, 748, 1600, 252, tisch) + recht(0, 748, 1600, 16, ton(tisch, 1.4)) + recht(0, 960, 1600, 40, ton(tisch, .6))
      + schwarz('M70 868H330L380 900 110 906z', .3) + reihe(6, (i) => F([[66 + (i % 2) * 8, 862 - i * 17], [300 + (i % 3) * 6, 862 - i * 17], [300 + (i % 3) * 6, 846 - i * 17], [66 + (i % 2) * 8, 846 - i * 17]], ['#ead9b4', '#d8c08c', '#b8cfd6'][i % 3])) + F([[78, 761], [110, 738], [330, 738], [306, 761]], '#f3e7cc') + recht(176, 756, 14, 108, '#a5442f') + F([[176, 761], [206, 738], [220, 738], [190, 761]], '#c25c3f')
      + schwarz('M1290 880H1500L1550 902 1330 908z', .3) + recht(1284, 828, 206, 50, '#2f3036', 6) + F([[1284, 834], [1306, 806], [1510, 806], [1490, 834]], '#54565f') + F([[1306, 828], [1322, 812], [1490, 812], [1476, 828]], '#7c2436') + recht(1284, 834, 206, 8, '#6d707b')
      + g(schwarz('M-34 8H48L70 22H-10z', .3) + recht(-42, -26, 84, 30, '#6d4526', 4) + recht(-42, -26, 84, 9, '#9a6a3e', 4) + recht(-12, -86, 24, 62, '#8a5a33') + recht(3, -86, 9, 62, '#5f3c20') + kreis(0, -100, 27, '#a9703f') + pfad('M8-126A27 27 0 0 1 8-74C22-84 22-114 8-126z', '#6d4526'), 'translate(1228 896)')
      + schwarz('M1404 938H1480L1512 952 1420 956z', .3) + recht(1398, 926, 88, 12, '#7d5f17', 4) + pfad('M1404 926A38 38 0 0 1 1480 926z', '#d8a93a') + pfad('M1452 890A38 38 0 0 1 1480 926H1458C1464 912 1460 898 1452 890z', '#a07a1f') + recht(1438, 878, 9, 12, '#7d5f17', 2);
  } },
  // Bildunterschrift: kleine Galerie. Helle Wand mit Bilderschiene, Parkett, links zwei Bilder, rechts eine Vase auf dem Sockel.
  bildunterschrift: { grund: '#e2ddd1', bild: () => {
    const wand = '#e2ddd1';
    const haken = (x, y) => strich(`M${x} 128L${x} ${y}`, '#8f897c', 4) + kreis(x, 126, 7, '#6d675c');
    return recht(0, 0, 1600, 100, ton(wand, .8)) + recht(0, 100, 1600, 12, ton(wand, .66)) + recht(0, 118, 1600, 12, '#8f897c') + pfad('M610 130H990L1240 816H360z', '#fffaf0', 'opacity=".55"') + F([[752, 70], [848, 70], [872, 128], [728, 128]], '#4a4742') + recht(728, 122, 144, 10, '#f7e6b4')
      + recht(0, 790, 1600, 34, '#f6f2e8') + recht(0, 816, 1600, 10, ton(wand, .7)) + boden(826, '#a06c42', 15) + strich('M0 900H1600', ton('#a06c42', .8), 3)
      + haken(120, 200) + haken(282, 200) + rahmen(74, 196, 254, 212, '#6b4a33', F([[0, 0], [230, 0], [230, 188], [0, 188]], '#f2c86a') + kreis(150, 72, 40, '#d2553d') + F([[0, 188], [0, 132], [70, 96], [150, 146], [230, 112], [230, 188]], '#3f7f86') + F([[0, 188], [60, 150], [130, 188]], '#2b5a63')) + recht(150, 424, 102, 26, '#c9a13b', 2) + recht(150, 442, 102, 8, '#94731f', 2) + strich('M166 436h70', '#6b5010', 3)
      + rahmen(110, 496, 178, 216, '#3f3a36', F([[0, 0], [154, 0], [154, 192], [0, 192]], '#f4efe4') + pfad('M30 146C10 80 60 40 78 60 92 28 142 60 122 104 140 140 84 172 72 140 62 166 38 166 30 146z', '#7a5a92') + strich('M46 172q40 -90 66 -96', '#2b2622', 6))
      + schwarz('M1330 850H1480L1580 876 1380 884z') + F([[1306, 560], [1476, 560], [1476, 862], [1306, 862]], '#f7f3ea') + F([[1476, 560], [1506, 544], [1506, 846], [1476, 862]], '#b9b2a2') + F([[1306, 560], [1336, 544], [1506, 544], [1476, 560]], '#fffdf6') + recht(1352, 640, 78, 30, '#c9a13b', 2) + recht(1352, 662, 78, 8, '#94731f', 2) + strich('M1366 652h50', '#6b5010', 3)
      + schwarz('M1390 550H1450L1500 552 1440 556z') + pfad('M1384 354H1426C1424 384 1430 396 1448 412 1482 444 1470 520 1432 552H1378C1340 520 1328 444 1362 412 1380 396 1386 384 1384 354z', '#2f6f86') + pfad('M1410 354H1426C1424 384 1430 396 1448 412 1482 444 1470 520 1432 552H1412C1448 500 1444 440 1420 412 1408 396 1410 376 1410 354z', '#1f4e60') + oval(1405, 354, 24, 7, '#5fa0b4') + strich('M1350 470q55 24 112 0', '#e9d9a8', 8);
  } },
  // Meme-Duell: Pinnwand im Gemeinschaftsraum. Bunte Papierränder und zwei angeheftete Bilder schauen neben der Korktafel hervor.
  'meme-duell': { grund: '#1f7a74', bild: () => {
    const Z = zufall(2020), filz = '#1f7a74';
    const blatt = (x, y, b, h, w, farbe) => g(recht(8, 12, b, h, '#000', 2, 'opacity=".22"') + recht(0, 0, b, h, farbe, 2) + recht(0, h - 14, b, 14, ton(farbe, .86), 2), an(x, y, w));
    const bild = (x, y, w, inhalt, farbe) => g(recht(10, 14, 220, 250, '#000', 3, 'opacity=".26"') + recht(0, 0, 220, 250, '#fbf5e6', 3) + recht(14, 14, 192, 176, farbe) + inhalt + recht(24, 206, 172, 28, '#fff') + recht(24, 206, 172, 28, 'none', 0, 'stroke="#23262b" stroke-width="4"'), an(x, y, w));
    const kiste = (x, y, k, w) => g(recht(-k / 2, -k / 2, k, k, '#c98a48') + recht(k / 6, -k / 2, k / 3, k, '#a56a30') + recht(-6, -k / 2, 12, k, '#f0dcae'), an(x, y, w));
    return reihe(70, () => { const x = Math.round(Z(0, 1580)), y = Math.round(Z(0, 990)); return strich(`M${x} ${y}q${Math.round(Z(6, 16))} -7 ${Math.round(Z(16, 30))} 0`, Z() > .5 ? ton(filz, 1.14) : ton(filz, .84), 4); })
      + blatt(-70, 96, 330, 190, -14, '#e9b63c') + blatt(-90, 790, 380, 200, 10, '#8ec4bf') + blatt(1370, 110, 330, 200, 12, '#d9654a') + blatt(1390, 760, 300, 260, -9, '#efb0bd') + blatt(-40, 440, 160, 200, 6, '#f4ead2')
      + bild(40, 316, -7, recht(14, 130, 192, 60, '#8a4358') + pfad('M60 62H132L126 128C124 140 68 140 66 128z', '#f6efdf') + pfad('M112 62H132L126 128C125 136 110 138 102 138 112 112 114 90 112 62z', '#cfc4ae') + strich('M132 76q28 -4 24 20q-4 18 -28 18', '#e3d9c4', 9) + pfad('M84 146C120 138 190 150 186 168 160 186 100 176 84 168z', '#4a2618'), '#efb0bd') + nadel(152, 330, '#c8432f')
      + bild(1352, 372, 6, recht(14, 144, 192, 46, '#6f8a3f') + kiste(96, 122, 48, 0) + kiste(108, 76, 44, 8) + kiste(132, 38, 38, 22), '#efc64e') + nadel(1446, 386, '#2f6f9f')
      + nadel(220, 132, '#2f6f9f') + nadel(1410, 146, '#e9b63c') + nadel(232, 846, '#c8432f') + nadel(1430, 800, '#f4ead2');
  } },
  // Malen & Raten: Maleratelier. Fenster links, Staffelei hinter der Leinwand, Regal mit Pinselgläsern und Farbtöpfen rechts.
  'malen-raten': { grund: '#cf9480', bild: () => {
    const wand = '#cf9480';
    const topf = (x, y, farbe) => recht(x, y - 56, 60, 56, '#d9d5c9', 3) + recht(x + 42, y - 56, 18, 56, '#a8a294', 3) + recht(x, y - 38, 60, 22, farbe) + recht(x + 42, y - 38, 18, 22, ton(farbe, .7)) + oval(x + 30, y - 56, 30, 8, farbe) + pfad(`M${x + 8} ${y - 52}q2 22 9 22t8 -20z`, farbe);
    const pinsel = (x, y, w, farbe) => g(recht(-4, -120, 8, 120, '#d8a765') + recht(1, -120, 3, 120, '#a5743c') + recht(-6, -140, 12, 24, '#b9c0c4') + pfad('M-7-140C-9-164-2-172 0-180 2-172 9-164 7-140z', farbe), an(x, y, w));
    return recht(0, 0, 1600, 790, wand) + F([[300, 140], [860, 790], [380, 790], [90, 520]], '#fff3df', 'opacity=".22"')
      + recht(64, 130, 246, 392, '#f4ead8') + recht(294, 130, 16, 392, '#c9b99c') + recht(82, 148, 204, 356, '#9fcfdc') + pfad('M82 420q50 -40 100 -8q50 -34 104 0v92H82z', '#d3ecee') + recht(176, 148, 16, 356, '#f4ead8') + recht(82, 314, 204, 14, '#f4ead8') + recht(52, 516, 274, 26, '#fbf4e6') + recht(52, 534, 274, 8, '#c9b99c')
      + recht(0, 768, 1600, 34, '#f0dfcd') + recht(0, 794, 1600, 10, '#a8735f') + boden(804, '#875231', 13)
      + schwarz('M560 940L1130 940 1230 976 640 976z', .22) + F([[590, 220], [616, 220], [532, 966], [500, 966]], '#b98350') + F([[608, 220], [616, 220], [532, 966], [522, 966]], '#7d4f29') + F([[984, 220], [1010, 220], [1100, 966], [1068, 966]], '#b98350') + F([[1002, 220], [1010, 220], [1100, 966], [1090, 966]], '#7d4f29') + recht(786, 60, 28, 860, '#a5713f') + recht(804, 60, 10, 860, '#7d4f29') + recht(560, 846, 480, 22, '#b98350') + recht(560, 860, 480, 8, '#7d4f29')
      + recht(1290, 420, 310, 20, '#b98350') + recht(1290, 436, 310, 10, '#7d4f29') + schwarz('M1300 446H1600V474H1330z', .18) + pinsel(1368, 356, -16, '#c8432f') + pinsel(1386, 356, 4, '#2f6f9f') + pinsel(1404, 356, 20, '#e0a62f') + recht(1346, 336, 78, 84, '#dcebe8', 6, 'opacity=".9"') + recht(1346, 372, 78, 48, '#8fb9c4', 6) + recht(1408, 336, 16, 84, '#9db5b2', 6) + topf(1452, 420, '#3f8a5c') + topf(1526, 420, '#8a4a7c')
      + recht(1290, 640, 310, 20, '#b98350') + recht(1290, 656, 310, 10, '#7d4f29') + topf(1312, 640, '#d9553d') + topf(1386, 640, '#368ad4') + recht(1470, 572, 130, 68, '#e8d9b8', 4) + recht(1470, 588, 130, 8, '#c9b48a') + recht(1470, 612, 130, 8, '#c9b48a')
      + g(schwarz('M-60 20C-20 60 110 70 150 40 160 20 100 0 60-4z', .22) + pfad('M-96 0C-96-44-30-64 30-58 96-52 132-20 118 10 108 30 78 20 62 28 44 38 58 58 20 60-50 62-96 38-96 0z', '#d6a566') + pfad('M-96 0C-96 38-50 62 20 60 58 58 44 38 62 28 78 20 108 30 118 10V20C108 42 80 32 66 40 50 50 60 70 20 72-54 74-98 46-96 0z', '#9a6538') + oval(-50, -14, 20, 13, '#c8432f') + oval(-8, -32, 20, 13, '#e0a62f') + oval(40, -28, 20, 13, '#3f8a5c') + oval(82, -4, 18, 12, '#368ad4') + oval(-40, 24, 20, 13, '#f6efdf') + oval(14, 24, 13, 9, '#7d4f29'), 'translate(206 836)');
  } },
  // Story-Chaos: unordentlicher Schreibtisch bei Nacht von oben, im Lampenlicht liegt der gefaltete Papierstreifen.
  'story-chaos': { grund: '#2b3a5c', bild: () => {
    const Z = zufall(59), tisch = '#2b3a5c';
    return reihe(5, (i) => recht(0, i * 200, 1600, 196, ton(tisch, i % 2 ? .94 : 1.03)) + reihe(3, () => strich(`M${Math.round(Z(0, 1400))} ${Math.round(i * 200 + Z(30, 170))}q90 -9 ${Math.round(Z(120, 280))} 0`, ton(tisch, .82), 4)))
      + oval(780, 500, 620, 470, '#f6dfa4', 'opacity=".12"') + oval(780, 500, 500, 370, '#f6dfa4', 'opacity=".09"')
      + g(schwarz('M40 40L330 330 300 360 20 70z', .28) + strich('M-40 -30L190 190', '#8b97ad', 22) + strich('M-44 -24L184 196', '#5f6b83', 8) + kreis(60, 66, 22, '#5f6b83') + kreis(56, 62, 16, '#aab4c6') + F([[150, 214], [214, 150], [318, 208], [206, 318]], '#c8432f') + F([[190, 190], [214, 150], [318, 208], [262, 262]], '#e0664c') + pfad('M318 208C348 252 254 346 206 318z', '#f6dfa4'), 'translate(20 90)')
      + g(oval(16, 20, 78, 70, '#000', 'opacity=".3"') + recht(-66, -62, 132, 124, '#16223c', 22) + recht(-66, -62, 132, 104, '#4a638f', 22) + recht(-54, -52, 108, 84, '#354970', 16) + kreis(0, -10, 34, '#d9d3c2') + kreis(0, -10, 26, '#11182a') + pfad('M-18-18A26 26 0 0 1 12-32 40 40 0 0 0-18-18z', '#4a638f'), 'translate(1420 262)')
      + g(F([[0, 14], [14, 4], [250, -36], [260, -30], [20, 26]], '#000', 'opacity=".25" transform="translate(10 16)"') + strich('M8 12Q120 6 246 -34', '#f4ead2', 5) + pfad('M70 2C120-46 200-70 270-60 262-30 200 0 110 10z', '#dfe7ef') + pfad('M110 10C200 0 262-30 270-60 220-40 150-14 78 4z', '#a9b8cc') + F([[-22, 18], [10, 8], [12, 16]], '#e0b34a'), 'translate(1300 420) rotate(-8)')
      + g(schwarz('M0 10L170 60 176 74 10 40z', .25) + F([[0, 0], [150, 34], [168, 48], [148, 46]], '#c3cbd6') + F([[0, 44], [150, 8], [168, -4], [148, -2]], '#e6ebf0') + F([[0, 44], [148, 6], [150, 8]], '#8b97ad') + kreis(118, 21, 7, '#5f6b83') + oval(198, 60, 40, 26, 'none', 'stroke="#c8432f" stroke-width="16" transform="rotate(18 198 60)"') + oval(198, -16, 40, 26, 'none', 'stroke="#a53424" stroke-width="16" transform="rotate(-18 198 -16)"'), 'translate(70 720) rotate(-24)')
      + knaeuel(176, 560, 1.050) + knaeuel(1486, 640, .9, '#d9d3c2') + knaeuel(1330, 850, 1.150) + g(stift('#e0a62f', 230), an(1236, 700, 34));
  } },
  // Zahlenreihe: dunkler Tisch mit Holzklötzen in wachsenden Stapeln, Bleistift, Radierer und Lineal um das Rätselheft.
  zahlenreihe: { grund: '#4d3b33', bild: () => {
    const Z = zufall(85), P = iso(196, 560, 1);
    const turm = (x, y, n, farbe) => schlag(P, x, y, 0, 70, 70, n * 52, .3) + reihe(n, (i) => quader(P, x, y, i * 52, 70, 70, 50, farbe));
    return bretter(Z, '#4d3b33') + turm(-190, -60, 1, '#dba337') + turm(-70, -10, 2, '#d8663b') + turm(60, 40, 3, '#33689b')
      + g(recht(10, 16, 400, 62, '#000', 3, 'opacity=".26"') + recht(0, 0, 400, 62, '#e3bd78', 3) + recht(0, 50, 400, 12, '#b98d4c', 3) + reihe(25, (i) => recht(12 + i * 15.500, 0, 3, i % 5 ? 14 : 26, '#4a3420')) + kreis(376, 34, 8, '#4d3b33'), 'translate(1510 180) rotate(82)')
      + g(stift('#3f8a5c', 250), an(1236, 610, 58)) + g(F([[10, 16], [140, 16], [140, 92], [10, 92]], '#000', 'opacity=".25"') + recht(0, 0, 130, 74, '#e7dcc8', 8) + recht(0, 0, 70, 74, '#c9584a', 8) + recht(0, 62, 130, 12, '#a8a08c', 6) + recht(56, 0, 40, 74, '#33689b') + recht(56, 60, 40, 14, '#244c72'), 'translate(1370 846) rotate(-16)')
      + g(reihe(5, (i) => pfad(`M${i * 17} ${Math.sin(i * 2) * 10}q16 -18 30 2q-12 14 -26 8z`, i % 2 ? '#e8c893' : '#c99f63')), 'translate(1236 560) rotate(14)') + g(oval(8, 10, 40, 34, '#000', 'opacity=".25"') + recht(-34, -30, 68, 58, '#8f98a3', 6) + recht(-34, 16, 68, 12, '#5f6771', 5) + oval(0, -4, 17, 15, '#4d3b33') + F([[-24, -22], [24, -22], [18, -12], [-20, -12]], '#d7dde2'), 'translate(116 846) rotate(20)');
  } },
  // Regelwahnsinn: Prüfstelle mit Zahnrädern, Schiebern und Kartenschacht an der Wand, davor das Pult.
  regelwahnsinn: { grund: '#4b3470', bild: () => {
    const wand = '#4b3470', pult = '#7a5ba6';
    const schieber = (x, y, s, farbe) => recht(x, y, 26, 210, '#2b1c45', 12) + recht(x + 8, y + 10, 8, 190, '#1d1230', 4) + reihe(6, (i) => recht(x + 34, y + 20 + i * 34, 16, 5, '#a58fc9')) + recht(x - 13, y + s + 8, 56, 32, '#000', 6, 'opacity=".25"') + recht(x - 17, y + s, 56, 32, farbe, 6) + recht(x - 17, y + s + 22, 56, 10, ton(farbe, .7), 5);
    const karte = (x, y, w, farbe) => g(F([[0, 0], [170, 0], [170, 24], [0, 24]], ton(farbe, .74)) + F([[0, 0], [30, -26], [200, -26], [170, 0]], ton(farbe, 1.15)) + F([[170, 0], [200, -26], [200, -4], [170, 24]], ton(farbe, .55)), an(x, y, w));
    return recht(0, 0, 1600, 780, wand) + reihe(5, (i) => recht(i * 330 - 20, 0, 6, 780, ton(wand, .84)) + reihe(4, (j) => kreis(i * 330 + 2, 150 + j * 170, 7, ton(wand, 1.18)) + kreis(i * 330 + 4, 152 + j * 170, 5, ton(wand, .8))))
      + zahnrad(150, 330, 128, 14, '#8468b0') + zahnrad(296, 186, 70, 9, '#c79a4a') + zahnrad(80, 560, 76, 10, '#5fa39c') + zahnrad(1500, 250, 104, 12, '#5fa39c') + zahnrad(1372, 168, 56, 8, '#c79a4a')
      + recht(1300, 396, 262, 254, '#382553', 10) + recht(1300, 396, 262, 10, '#6d5394', 5) + schieber(1346, 420, 120, '#e9b63c') + schieber(1424, 420, 36, '#d9654a') + schieber(1502, 420, 160, '#5fa39c')
      + recht(190, 470, 116, 190, '#382553', 8) + recht(206, 494, 84, 14, '#160e26', 6) + F([[214, 502], [282, 502], [282, 560], [214, 560]], '#f3e7cc') + F([[214, 502], [282, 502], [282, 512], [214, 512]], '#cbbd9c') + kreis(248, 616, 20, '#c8432f') + kreis(243, 611, 11, '#e8745c')
      + recht(0, 760, 1600, 26, ton(pult, 1.35)) + recht(0, 786, 1600, 214, pult) + recht(0, 960, 1600, 40, ton(pult, .72)) + strich('M330 786V1000M1270 786V1000', ton(pult, .8), 5)
      + schwarz('M100 900H300L360 926 150 934z') + karte(84, 890, 0, '#e9b63c') + karte(98, 866, 2, '#5fa39c') + karte(80, 842, -3, '#d9654a') + karte(96, 818, 1, '#f3e7cc')
      + oval(1440, 896, 86, 26, '#000', 'opacity=".28"') + pfad('M1346 868A76 28 0 0 0 1498 868V884A76 28 0 0 1 1346 884z', '#8a2f3a') + oval(1422, 868, 76, 28, '#c8432f') + oval(1412, 862, 50, 16, '#e8745c');
  } },
};
