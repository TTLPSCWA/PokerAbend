// Banner der Partyspiele, zweite Hälfte: Zahlenzoo bis Reaktor-Notfall.
import { F, an, figur, g, iso, kreis, oval, pfad, pkt, platte, quader, recht, reihe, schlag, strich, ton } from './zeichnen.mjs';

const DUNKEL = '#22252a';
// ---- Tiere von der Seite, Füße bei 0/0, schauen nach rechts
const hase = (fell) => oval(4, 4, 84, 9, '#000', 'opacity=".25"') + pfad('M30-34C52-22 74-22 88-12 94-4 86 2 76-1 56-6 36-12 22-20z', ton(fell, .7)) + pfad('M-40-30C-58-22-76-10-96-8-106-6-104 4-94 4-72 4-46-4-26-14z', ton(fell, .7))
  + kreis(-70, -58, 14, '#f6f0e4') + pfad('M-68-40C-76-80-34-100 4-90 34-86 54-74 58-56 60-36 42-24 18-22L-34-20C-54-18-66-26-68-40z', fell) + pfad('M-64-28C-30-34 30-30 58-52 58-34 42-24 18-22L-34-20C-48-19-60-22-64-28z', ton(fell, 1.45))
  + pfad('M-62-40C-62-68-22-72-12-48-4-30-20-16-34-14-52-4-70 0-84 0-94 0-94-10-84-12-70-16-60-26-62-40z', ton(fell, .87)) + pfad('M34-38C48-22 66-14 82-2 88 6 78 10 70 7 50-2 32-12 20-26z', ton(fell, .87))
  + pfad('M62-104C36-122 6-134-8-128-14-116 22-98 54-92z', ton(fell, .72)) + pfad('M70-106C52-134 28-156 14-154 4-146 30-108 58-92z', fell) + pfad('M62-110C50-128 32-144 22-144 20-138 40-112 56-100z', '#e3a593')
  + pfad('M44-84C46-108 74-116 92-102 104-94 108-84 104-76 96-62 60-58 48-68z', fell) + pfad('M104-88C108-84 107-78 104-76 98-66 82-63 68-63 84-68 90-80 104-88z', ton(fell, 1.45)) + kreis(80, -91, 5, DUNKEL) + kreis(78.4, -93, 1.7, '#fff') + oval(106, -86, 4, 3.4, '#b5665c');
const maus = (fell) => oval(2, 3, 50, 6, '#000', 'opacity=".25"') + strich('M-38-10C-62-4-66-26-86-22', '#d99a90', 5) + pfad('M-44-8C-48-38-20-50 4-46 28-42 46-26 58-14 60-6 50-2 38-1L-34 0C-40 0-44-3-44-8z', fell) + pfad('M-42-3C-10-10 30-8 58-13 60-6 50-2 38-1L-34 0C-38 0-40-1-42-3z', ton(fell, .74)) + kreis(6, -46, 15, ton(fell, .74)) + kreis(18, -44, 16, fell) + kreis(18, -43, 10.5, '#e3a593') + kreis(38, -24, 3.8, DUNKEL) + kreis(58, -13, 4.4, '#d57f78') + oval(-20, 1, 12, 4, '#d99a90') + oval(26, 1, 10, 4, '#d99a90');
const frosch = (haut) => oval(4, 3, 62, 9, '#000', 'opacity=".25"') + pfad('M-30-10C-62-46-74-16-56-4L-66 4H-22z', ton(haut, .78)) + pfad('M30-10C62-46 74-16 56-4L66 4H22z', ton(haut, .66)) + pfad('M-42-30C-44-58-24-70 0-70S44-58 42-30C40-6 24 2 0 2S-40-6-42-30z', haut) + pfad('M-26-20C-24-34 24-34 26-20 26-4 14 2 0 2S-26-4-26-20z', '#e6e7a8') + kreis(-24, -68, 15, haut) + kreis(24, -68, 15, haut) + kreis(-23, -69, 9.5, '#fbf7e6') + kreis(25, -69, 9.5, '#fbf7e6') + kreis(-20, -68, 5, DUNKEL) + kreis(28, -68, 5, DUNKEL) + strich('M-30-44C-14-32 14-32 30-44', ton(haut, .5), 4) + pfad('M-22-12C-24-2-34 0-36 5H-10L-12-12z', ton(haut, .9)) + pfad('M22-12C24-2 34 0 36 5H10L12-12z', ton(haut, .78));

// ---- Zutaten von oben, Mitte bei 0/0, etwa 100 hoch
const blatt = (grad, f = '#4f8a3c', l = 34) => g(pfad(`M0 0C-14-${l * .4}-10-${l * .8} 0-${l} 10-${l * .8} 14-${l * .4} 0 0z`, f), `rotate(${grad})`);
const moehre = g(pfad('M-4-34C-30-40-28-10-18 18-12 36-4 54 2 60 10 44 22 18 26-6 30-32 12-40-4-34z', '#e07b2c') + pfad('M8-37C28-38 30-24 26-6 22 18 10 44 2 60 4 30 16 0 8-37z', '#b85c1d') + strich('M-22-14-8-11M-17 8-6 10M20-10 11-7M12 22 4 24', '#a9521a', 3), 'rotate(14)') + g(blatt(-34) + blatt(30, '#3d6f30') + blatt(-2, '#64a34a', 40), 'translate(8 -32) rotate(14)');
const tomate = kreis(0, 4, 42, '#c23a2b') + pfad('M22-32A42 42 0 0 1-22 40C16 38 40 4 22-32z', '#96281f') + pfad('M-30-8C-28-20-18-28-10-28-20-20-24-12-24-4z', '#e8806c') + reihe(5, (i) => blatt(i * 72 + 10, i % 2 ? '#3d6f30' : '#4f8a3c', 26)) + kreis(0, 0, 5, '#64a34a');
const kaese = F([[-46, 14], [34, -36], [48, 2], [48, 34], [-46, 44]], '#d99f2e') + F([[-46, 14], [34, -36], [48, 2]], '#f3cf62') + F([[-46, 14], [48, 2], [48, 34], [-46, 44]], '#e2ab39') + oval(14, -10, 12, 6, '#d9a53a') + oval(-12, 27, 9, 9, '#b57f1f') + oval(28, 19, 7, 7, '#b57f1f') + oval(6, 38, 5, 3, '#b57f1f');
const pilz = pfad('M-14 0H14C12 18 16 34 20 44 12 54-12 54-20 44-16 34-12 18-14 0z', '#efe3cc') + pfad('M4 0H14C12 18 16 34 20 44 16 49 8 51 0 52 10 34 8 14 4 0z', '#cdbb9b') + pfad('M-48 4C-50-30-24-48 0-48S50-30 48 4C30 16-30 16-48 4z', '#a5633a') + pfad('M14-46C38-40 50-22 48 4 38 11 20 13 6 13 34 0 32-26 14-46z', '#7d4727') + oval(-20, -20, 9, 7, '#d9ab84') + oval(4, -32, 7, 5, '#d9ab84') + oval(0, -8, 8, 5, '#c48f66');

// Finger als runde Stäbe mit dunkler Fuge, vom hintersten zum vordersten
const finger = (haut, liste, dick = 14) => liste.map((d) => strich(d, ton(haut, .68), dick + 4) + strich(d, haut, dick)).join('');
// Hand greift von links um eine Kante bei x = 0, Arm kommt von links.
const greift = (haut, stoff) => pfad('M-240-30L-66-30V32L-240 66z', stoff) + pfad('M-240 26L-66 10V32L-240 66z', ton(stoff, .74)) + recht(-78, -34, 20, 70, ton(stoff, 1.3), 5) + strich('M-34-20C-20-40-6-50 14-52', ton(haut, .68), 22) + strich('M-34-20C-20-40-6-50 14-52', haut, 18) + pfad('M-60-26C-40-34-10-32 2-28V38C-14 44-40 36-60 28z', haut) + pfad('M-60 12C-40 20-16 26 2 24V38C-14 44-40 36-60 28z', ton(haut, .82)) + finger(haut, ['M-4 34H22', 'M-6 17H32', 'M-6 0H36', 'M-4-17H30'], 13);
// Hand von oben gesehen dreht einen Knopf bei 0/0, Arm kommt von unten.
const dreht = (haut, stoff) => pfad('M-24 74H30L46 260H-34z', stoff) + pfad('M10 74H30L46 260H8z', ton(stoff, .74)) + pfad('M-18 34C-20 52-16 66-14 78H22C26 64 30 50 28 32z', haut) + oval(5, 36, 26, 22, haut) + pfad('M16 54C26 50 31 42 30 32 34 48 24 64 22 78H10z', ton(haut, .82)) + recht(-28, 70, 62, 17, ton(stoff, 1.3), 5) + finger(haut, ['M22 28C32 14 34 4 29-9', 'M14 22C20 6 22-10 16-23', 'M3 20C4 4 4-12 0-28', 'M-14 34C-28 24-33 14-31 1'], 13);

const pfeil = (f) => pfad('M0-30 27-1H11V28H-11V-1H-27z', f);

export default {
  // Zahlenzoo: Hase, Maus und Frosch laufen durch das offene Gehegetor, an der Tafel stehen die Striche der Zählung.
  zahlenzoo: { grund: '#8fbf5a', bild: () => {
    const holz = '#a86f3e', latten = (x, b, n) => recht(x, 172, b, 11, ton(holz, .72)) + recht(x, 208, b, 11, ton(holz, .72)) + reihe(n, (i) => { const w = b / n, xx = x + i * w + 3; return F([[xx, 240], [xx, 160], [xx + (w - 8) / 2, 148], [xx + w - 8, 160], [xx + w - 8, 240]], i % 3 ? holz : ton(holz, 1.12)) + recht(xx + w - 12, 160, 4, 80, ton(holz, .72)); });
    const baum = (x, y, s, f) => g(recht(-7, -20, 14, 60, '#6d4a2c') + pfad('M-52-18C-66-52-40-72-32-86-20-116 26-114 34-86 56-74 62-40 48-18 24-4-26-4-52-18z', f) + pfad('M34-86C56-74 62-40 48-18 30-7 4-5-18-8 22-20 40-48 34-86z', ton(f, .8)), an(x, y, 0, s));
    const pfosten = (x) => recht(x + 12, 246, 46, 10, '#000', 5, 'opacity=".22"') + recht(x, 26, 26, 228, holz) + recht(x + 18, 26, 8, 228, ton(holz, .7)) + F([[x - 4, 28], [x + 13, 12], [x + 30, 28]], ton(holz, 1.25));
    const strichgruppe = (x, n) => reihe(Math.min(n, 4), (i) => strich(`M${x + i * 15} 84l-2 38`, '#f4efe0', 6)) + (n > 4 ? strich(`M${x - 11} 116 ${x + 56} 90`, '#f2c14e', 6) : '');
    return recht(0, 0, 640, 200, '#bfe3ea') + pfad('M0 150C90 104 190 126 280 142 400 104 520 98 640 140V230H0z', '#a9d08a') + baum(62, 142, 1.1, '#5d9a4a') + baum(560, 146, 1.25, '#4c8a45') + baum(490, 138, .7, '#6fae58')
      + pfad('M0 222C200 208 440 208 640 222V360H0z', '#8fbf5a') + pfad('M216 212H430C450 262 520 310 600 360H60C140 310 196 262 216 212z', '#e6cf9a') + pfad('M430 212C450 262 520 310 600 360H540C470 310 420 262 410 212z', '#d2b67c')
      + latten(-6, 192, 6) + latten(468, 178, 6)
      + pfosten(184) + pfosten(440) + recht(170, 40, 312, 24, ton(holz, 1.12)) + recht(170, 56, 312, 8, ton(holz, .72))
      + strich('M250 60V78M400 60V78', '#5b4632', 4) + recht(232, 76, 192, 58, '#000', 5, 'opacity=".2"') + recht(226, 70, 192, 62, ton(holz, .72), 5) + recht(233, 76, 178, 50, '#2f4a45', 2) + g(strichgruppe(258, 5) + strichgruppe(338, 3), 'translate(0 -2)')
      + F([[440, 150], [372, 128], [372, 222], [440, 246]], ton(holz, .84)) + strich('M440 176 372 152M440 214 372 192', ton(holz, .6), 6) + strich('M423 145V240M406 140V234M389 134V228', ton(holz, .6), 2)
      + g(maus('#8d8a8c'), 'translate(292 250) scale(-1.05 1.05)') + g(frosch('#4f9a48'), an(204, 330, 0, 1.15)) + g(hase('#b98a5c'), an(406, 334, 0, 1.14));
  } },
  // Gedächtnis-Küche: von oben auf die gefliese Arbeitsplatte, die Rezeptkarte rollt sich zu, die Zutaten liegen in der gemerkten Reihe.
  'gedaechtnis-kueche': { grund: '#c7d3d6', bild: () => {
    const brett = '#c08a52', blau = '#4a7ba6', schatten = (x, y, b, h) => oval(x + 9, y + 11, b, h, '#000', 'opacity=".25"');
    const kachel = (x, y, z) => recht(x + 2, y + 2, 86, 86, z ? '#e3ebea' : '#eef2ef', 3) + (z ? g(pfad('M0-26C10-12 12-10 26 0 12 10 10 12 0 26-10 12-12 10-26 0-12-10-10-12 0-26z', blau) + kreis(0, 0, 6, '#eef2ef'), an(x + 45, y + 45), 'opacity=".75"') : '');
    const tuch = reihe(7, (i) => recht(-120 + i * 34, -90, 17, 180, '#c4473c', 0, 'opacity=".55"')) + reihe(6, (i) => recht(-120, -90 + i * 32, 238, 16, '#c4473c', 0, 'opacity=".55"'));
    return reihe(5, (j) => reihe(8, (i) => kachel(i * 90 - 40, j * 90 - 60, (i + j) % 2)))
      + g(recht(-110, -80, 240, 190, '#000', 0, 'opacity=".2"') + recht(-120, -90, 238, 186, '#f4ebdd') + tuch, an(72, 330, -14))
      + g(recht(-216, -88, 446, 204, '#000', 24, 'opacity=".28"') + recht(208, -26, 96, 66, '#000', 28, 'opacity=".28"') + recht(190, -36, 104, 62, brett, 28) + recht(-226, -102, 446, 204, ton(brett, .7), 24) + recht(-226, -102, 446, 196, brett, 24) + kreis(266, -5, 13, '#8a5c31') + strich('M-200-62C-80-74 60-50 196-64M-206-10C-90-20 40 6 200-8M-200 52C-60 40 90 66 196 50', ton(brett, .84), 3), an(316, 236, -2))
      + g(recht(-140, -84, 296, 170, '#000', 6, 'opacity=".25"') + pfad('M-150-94H74C80-60 70 0 92 78H-150z', '#fbf3df') + recht(-150, -94, 220, 14, '#c4473c') + g(moehre, an(-98, 4, 0, .82)) + g(tomate, an(0, 6, 0, .8)) + strich('M-134 62H60', '#d8c7a2', 4) + pfad('M74-94C116-104 150-74 146-30 144 20 140 60 92 78 104 20 60-40 74-94z', '#e4d2a9') + pfad('M74-94C96-70 92-20 100 26 104 50 100 66 92 78 74 30 66-50 74-94z', '#b99f6d'), an(330, 58, 2))
      + schatten(166, 244, 34, 44) + g(moehre, an(166, 240, 0, 1.12)) + schatten(268, 240, 44, 42) + g(tomate, an(268, 236, 0, 1.06)) + schatten(374, 244, 48, 32) + g(kaese, an(374, 232, 0, 1.06)) + schatten(480, 238, 42, 44) + g(pilz, an(480, 232, 4, 1.06));
  } },
  // Pfeilfieber: Signalmast mit vier Pfeilscheiben über dem Gleisfeld bei Sonnenuntergang, das rechte Signal leuchtet.
  pfeilfieber: { grund: '#e58a4e', bild: () => {
    const flucht = [520, 252], schiene = (x, b, f) => F([[flucht[0] - 1, flucht[1]], [flucht[0] + 1, flucht[1]], [x + b, 366], [x, 366]], f);
    const schwelle = (l, re, t) => { const y = 252 + 114 * t, p = (x) => flucht[0] + (x - flucht[0]) * t, d = 9 * t; return F([[p(l - 26), y], [p(re + 26), y], [p(re + 28), y + d], [p(l - 28), y + d]], '#4a3a35'); };
    const gleis = (l, re) => F([[520, 252], [re + 60, 366], [l - 60, 366]], '#6b5650') + [.08, .13, .2, .29, .41, .56, .74, .95].map((t) => schwelle(l, re, t)).join('') + schiene(l, 11, '#c9b6a4') + schiene(re, 11, '#c9b6a4');
    const signal = (x, y, grad, an_) => pfad(`M${x - 53} ${y + 2}A53 53 0 0 1 ${x + 53} ${y + 2}L${x + 46} ${y}H${x - 46}z`, '#11161d') + kreis(x, y, 45, '#11161d') + kreis(x, y, 40, an_ ? '#ffb02e' : '#33475a') + pfad(`M${x - 34} ${y - 20}A40 40 0 0 1 ${x + 12} ${y - 38}A46 46 0 0 0 ${x - 34} ${y - 20}z`, an_ ? '#ffe2a0' : '#5b7288') + g(pfeil(an_ ? '#2a1a10' : '#efe5cf'), an(x, y, grad, .88));
    return recht(0, 0, 640, 90, '#35506b') + recht(0, 90, 640, 58, '#7d6a72') + recht(0, 148, 640, 52, '#cf7350') + kreis(520, 236, 54, '#ffd98a') + pfad('M40 66C90 54 150 62 190 58 170 70 90 76 40 66zM420 118C470 106 560 112 620 104 590 120 490 126 420 118z', '#e79a6c')
      + pfad('M0 236C60 222 110 232 170 226 260 236 350 238 430 240 520 246 580 236 640 230V360H0z', '#3c3a40') + pfad('M0 262C200 250 420 250 640 256V360H0z', '#2c2c33')
      + gleis(300, 420) + gleis(610, 760)
      + g(recht(0, 0, 118, 92, '#26262d') + F([[-14, 0], [16, -34], [104, -34], [132, 0]], '#1a1a20') + reihe(3, (i) => recht(10 + i * 34, 16, 28, 34, '#ffcf73')) + recht(10, 32, 96, 3, '#26262d') + recht(16, 92, 86, 60, '#1f1f25'), 'translate(-14 150)')
      + strich('M640 40C520 78 420 66 318 30M318 30C200 62 90 52 0 18', '#1a1f28', 2.5)
      + recht(292, 180, 26, 190, '#1c232c') + recht(292, 180, 8, 190, '#4b5d6e') + recht(276, 330, 60, 34, '#11161d')
      + pfad('M250 14H360Q372 14 372 26V104H458Q470 104 470 116V224Q470 236 458 236H152Q140 236 140 224V116Q140 104 152 104H238V26Q238 14 250 14z', '#0d1117', 'transform="translate(8 6)"') + pfad('M250 10H360Q372 10 372 22V104H458Q470 104 470 116V224Q470 236 458 236H152Q140 236 140 224V116Q140 104 152 104H238V22Q238 10 250 10z', '#222d38') + strich('M240 104V22Q240 12 250 12H360M142 224V116Q142 106 152 106H238', '#5b7288', 4)
      + signal(305, 64, 0) + signal(195, 176, -90) + signal(305, 176, 180) + signal(415, 176, 90, true);
  } },
  // Sortierstation: Pakete fahren auf dem Band durch die Versandhalle, das blaue rutscht gerade in die blaue Kiste.
  sortierstation: { grund: '#cfc9bb', bild: () => {
    const P = iso(345, 146, .92), rot = '#c8443a', blau = '#2f6fb0', gelb = '#e0aa2f';
    const kipp = (y0, z0, grad) => { const c = Math.cos(grad * Math.PI / 180), s = Math.sin(grad * Math.PI / 180); return (x, y, z = 0) => P(x, y0 + y * c + z * s, z0 - y * s + z * c); };
    const paket = (Q, x, y, z, k, h, f) => quader(Q, x, y, z, k, k, h, f) + platte(Q, x + k * .4, y, z + h, k * .2, k, '#f3e6c8') + F([Q(x + k * .4, y + k, z + h), Q(x + k * .6, y + k, z + h), Q(x + k * .6, y + k, z + h * .62), Q(x + k * .4, y + k, z + h * .62)], '#d8c8a4');
    const kiste = (x, y, f, inhalt = '') => { const b = 104, h = 66, w = 7; return schlag(P, x, y, 0, b, b, h, .22) + F([P(x, y, 0), P(x + b, y, 0), P(x + b, y, h), P(x, y, h)], ton(f, .55)) + F([P(x, y, 0), P(x, y + b, 0), P(x, y + b, h), P(x, y, h)], ton(f, .42)) + platte(P, x, y, 4, b, b, ton(f, .34)) + inhalt + F([P(x, y + b, 0), P(x + b, y + b, 0), P(x + b, y + b, h), P(x, y + b, h)], f) + F([P(x + b, y, 0), P(x + b, y + b, 0), P(x + b, y + b, h), P(x + b, y, h)], ton(f, .72)) + platte(P, x, y + b - w, h, b, w, ton(f, 1.4)) + platte(P, x + b - w, y, h, w, b, ton(f, 1.3)) + platte(P, x, y, h, b, w, ton(f, 1.3)) + platte(P, x, y, h, w, b, ton(f, 1.4)) + F([P(x + 34, y + b, 48), P(x + 70, y + b, 48), P(x + 70, y + b, 34), P(x + 34, y + b, 34)], ton(f, .5)); };
    const L = -420, E = 560, Z = 100, karton = (x, y, z, k, h) => quader(P, x, y, z, k, k, h, '#b58a5a') + platte(P, x + k * .42, y, z + h, k * .16, k, '#d9b88a') + F([P(x + k * .42, y + k, z + h), P(x + k * .58, y + k, z + h), P(x + k * .58, y + k, z + h * .7), P(x + k * .42, y + k, z + h * .7)], '#c7a271');
    return reihe(6, (i) => strich(`M${pkt([P(-700, -330 + i * 150), P(800, -330 + i * 150)])}`, '#bdb6a6', 2)) + platte(P, L, -70, 0, 1000, 16, '#e0aa2f')
      + schlag(P, -90, -230, 0, 100, 100, 160, .2) + karton(-90, -230, 0, 100, 84) + karton(-80, -222, 84, 78, 62) + karton(30, -240, 0, 84, 70) + schlag(P, 34, -84, 0, 50, 44, 90, .2) + quader(P, 34, -84, 0, 50, 44, Z + 44, '#69747c')
      + schlag(P, L, 0, 0, E - L, 110, Z, .22) + reihe(5, (i) => quader(P, L + 60 + i * 190, 92, 0, 16, 16, Z - 14, '#5a6068')) + quader(P, L, 0, Z - 22, E - L, 110, 22, '#5f6b74', '#7d8a93') + platte(P, L, 10, Z, E - L, 90, '#353a40') + reihe(19, (i) => platte(P, L + i * 50, 10, Z, 5, 90, '#4b5259'))
      + paket(P, -150, 20, Z, 74, 58, gelb)
      + kiste(-110, 124, rot) + kiste(8, 124, blau, schlag(P, 26, 150, 5, 60, 40, 20, .3)) + kiste(126, 124, gelb)
      + quader(P, 48, -40, Z + 14, 22, 66, 18, '#a9b2b7') + quader(P, 20, 22, Z + 3, 78, 12, 46, '#e07b2c')
      + paket(kipp(104, Z + 3, 36), 22, -42, 0, 74, 62, blau) + paket(P, 236, 18, Z, 74, 62, rot);
  } },
  // Tickendes Paket: in der nächtlichen Poststelle wird das Paket mit brennender Schnur über den Packtisch weitergeschoben.
  'tickendes-paket': { grund: '#2b3f45', bild: () => {
    const P = (x, y, z = 0) => [214 + x + y * .42, 296 - y * .42 - z], papier = '#c99a5f', b = 190, t = 110, h = 122, tisch = '#7a4a2b', rot = '#b5312c';
    const fach = (i, j) => { const x = i * 84 - 10, y = j * 62 - 34; return recht(x, y, 72, 50, '#1a282d') + recht(x, y, 72, 7, '#121d21') + ((i * 3 + j * 5) % 4 < 3 ? F([[x + 8, y + 50], [x + 12, y + 20], [x + 62, y + 17], [x + 64, y + 50]], (i + j) % 2 ? '#d9cba6' : '#b9ab88') + ((i + j) % 3 ? strich(`M${x + 13} ${y + 22}L${x + 38} ${y + 38} ${x + 61} ${y + 19}`, '#94875f', 2) : F([[x + 48, y + 24], [x + 57, y + 23], [x + 57, y + 33], [x + 49, y + 34]], rot)) : ''); };
    const band = (f, x, br) => F([P(x, 0, 0), P(x + br, 0, 0), P(x + br, 0, h), P(x, 0, h)], ton(f, .86)) + F([P(x, 0, h), P(x + br, 0, h), P(x + br, t, h), P(x, t, h)], f);
    return reihe(8, (i) => reihe(4, (j) => fach(i, j))) + recht(0, 206, 640, 10, '#4b2c1a') + recht(0, 214, 640, 146, tisch) + strich('M20 250q90 8 170 0M430 236q90 8 180 2M60 338q120 8 220-2M470 330q70-6 150 2', ton(tisch, .8), 3)
      + F([P(b, 0), P(b + 74, 12), P(b + 74 + 40, t * .9), P(b, t)], '#000', 'opacity=".3"') + oval(330, 302, 128, 9, '#000', 'opacity=".3"')
      + F([P(0, 0), P(b, 0), P(b, 0, h), P(0, 0, h)], papier) + F([P(b, 0), P(b, t), P(b, t, h), P(b, 0, h)], ton(papier, .66)) + F([P(0, 0, h), P(b, 0, h), P(b, t, h), P(0, t, h)], ton(papier, 1.35))
      + F([P(0, 0, h), P(b, 0, h), P(b, 0, h - 26), P(0, 0, h - 14)], ton(papier, .84))
      + band('#f1e3c4', 88, 12) + F([P(0, 0, 56), P(b, 0, 56), P(b, 0, 68), P(0, 0, 68)], '#d9c9a5') + F([P(b, 0, 56), P(b, t, 56), P(b, t, 68), P(b, 0, 68)], '#a8966e')
      + recht(P(0, 0)[0] + 134, P(0, 0, h)[1] + 14, 40, 34, '#f4ecd9') + recht(P(0, 0)[0] + 139, P(0, 0, h)[1] + 19, 30, 24, '#4a7ba6')
      + pfad('M308 212C318 206 324 212 330 212 342 212 340 224 344 232 348 244 338 248 332 254 322 262 314 254 304 254 292 252 294 242 288 234 284 222 298 218 308 212z', rot) + pfad('M340 224C344 232 348 244 338 248 332 254 322 262 314 254 334 250 340 240 340 224z', ton(rot, .7)) + kreis(316, 232, 14, ton(rot, .74)) + kreis(315, 231, 11, ton(rot, 1.18))
      + strich('M331 150C300 126 280 146 298 156 312 162 322 156 331 150 356 124 388 140 372 154 358 164 344 158 331 150', '#d9c9a5', 9) + strich('M331 150C318 112 366 108 352 76 346 60 366 48 382 56', '#f1e3c4', 8) + kreis(331, 150, 9, '#f1e3c4')
      + F([[386, 24], [393, 44], [412, 34], [404, 54], [424, 62], [403, 68], [410, 88], [391, 77], [380, 94], [376, 73], [356, 74], [371, 60], [361, 42], [380, 46]], '#f0862b') + F([[388, 42], [393, 53], [404, 54], [396, 61], [399, 72], [389, 67], [381, 74], [380, 63], [371, 59], [382, 54]], '#ffe08a')
      + g(greift('#e0a67a', '#2f6fb0'), an(216, 238, -3, 1.08)) + g(greift('#a86a45', '#5f8a4a'), 'translate(447 204) scale(-1.08 1.08) rotate(-4)');
  } },
  // Werwolf: ein freundlicher Dorfbewohner winkt im Mondlicht, sein Schatten an der Fachwerkwand hat Ohren und Krallen.
  werwolf: { grund: '#1d2f52', bild: () => {
    const putz = '#a9b7c6', balken = '#3b3338', haut = '#e2b08a', mantel = '#a8442f';
    const haus = (x, y, b, f) => F([[x, y], [x + b / 2, y - 70], [x + b, y]], f) + recht(x + 10, y, b - 20, 160, ton(f, .8));
    const bk = (p) => F(p, balken);
    const schatten = 'M-64 176C-92 120-100 60-74 14L-88 2-64-8-70-28-46-32-46-92-16-54-2-98 18-46C28-40 36-32 42-26L92-12C104-8 106 2 100 9L88 14 83 27 74 16 66 28 57 17 46 21 32 24 42 37 49 26 56 36 78 32C82 44 70 54 52 54L26 56 32 70 16 68 20 84C34 92 48 90 60 84 84 76 98 68 104 58L92 40 108 48 109 24 122 46 134 26 137 52 154 42 144 68C134 92 100 116 64 126 56 140 58 160 62 176z';
    return kreis(92, 78, 56, '#f3efd8') + kreis(76, 62, 10, '#ddd6b8') + kreis(110, 92, 14, '#ddd6b8') + kreis(104, 54, 6, '#ddd6b8') + haus(-60, 190, 130, '#141f38') + haus(44, 206, 130, '#18264a') + recht(96, 160, 10, 14, '#141f38') + recht(92, 222, 22, 26, '#f2b24a') + recht(102, 222, 3, 26, '#141f38')
      + pfad('M0 262H640V360H0z', '#4c5a72') + reihe(4, (j) => reihe(12, (i) => oval(i * 62 + (j % 2) * 31 - 10, 282 + j * 24, 25, 8, j % 2 ? '#56657e' : '#5f6e88')))
      + recht(176, 30, 470, 238, putz) + F([[156, 44], [196, -20], [660, -20], [660, 44]], '#5a3436') + F([[156, 44], [660, 44], [660, 56], [160, 56]], '#2e1b20') + recht(176, 56, 470, 10, '#000', 0, 'opacity=".25"')
      + bk([[176, 56], [194, 56], [194, 268], [176, 268]]) + bk([[176, 254], [640, 254], [640, 270], [176, 270]]) + bk([[194, 150], [640, 150], [640, 164], [194, 164]]) + bk([[486, 56], [502, 56], [502, 256], [486, 256]]) + bk([[194, 256], [194, 236], [262, 164], [282, 164]]) + bk([[502, 164], [522, 164], [640, 246], [640, 256], [628, 256]])
      + recht(536, 82, 72, 56, balken) + recht(542, 88, 60, 44, '#f2b24a') + recht(570, 88, 5, 44, balken) + recht(542, 108, 60, 4, balken)
      + F([[150, 338], [214, 338], [430, 268], [270, 268]], '#111a30', 'opacity=".78"') + g(pfad(schatten, '#111a30'), 'translate(346 142) scale(1.14 .72)', 'opacity=".93"')
      + g(oval(8, 2, 50, 8, '#0d1526', 'opacity=".5"') + pfad('M-24-30H-4L-2 0H-26z', '#2c2a33') + pfad('M4-30H24L30 0H6z', '#38343e') + pfad('M-26-4H2V4H-28zM6-4H32Q40 0 38 5H6z', '#1d1a20') + pfad('M-22-104C-34-80-38-50-40-24 -16-14 20-14 40-24 38-54 34-84 22-104z', mantel) + pfad('M6-106C18-80 20-46 18-18 28-19 34-21 40-24 38-54 34-84 22-104z', ton(mantel, .72)) + recht(-37, -58, 74, 9, '#3b2a24')
        + pfad('M-18-98C-32-88-38-66-34-50-30-42-20-42-18-52L-6-84z', ton(mantel, 1.16)) + kreis(-27, -44, 8, haut)
        + pfad('M8-100C24-96 40-106 48-128L64-120C58-94 36-76 14-76z', ton(mantel, 1.16)) + pfad('M46-126C42-138 46-154 54-156 66-158 74-146 70-134 68-124 62-118 60-116z', haut) + pfad('M48-138C40-142 38-150 42-152 48-152 52-146 54-142z', haut)
        + pfad('M-20-104C-6-94 14-94 24-104L20-114H-16z', '#e2c04c') + kreis(2, -130, 23, haut) + pfad('M-21-132C-24-114-10-106 0-107-8-114-10-122-8-132z', '#6b4327') + oval(27, -128, 6, 5, ton(haut, .88)) + kreis(14, -134, 2.8, DUNKEL) + strich('M10-119q7 5 12-1', DUNKEL, 2.4) + pfad('M-34-138C-12-146 16-146 38-138 40-133 34-132 28-133 8-138-10-138-28-132-36-131-38-135-34-138z', '#2f4a3b') + pfad('M-20-140C-22-164-6-172 4-170 18-170 24-158 24-140 8-145-6-145-20-140z', '#3c5e4b') + strich('M-20-143C-6-148 10-148 24-143', '#e2c04c', 4), an(182, 340, 0, 1.1));
  } },
  // Doppelagent: auf den Akten in der Hotellounge liegt eine Sonnenbrille, in jedem Glas spiegelt sich ein anderer Ort.
  doppelagent: { grund: '#5b3a29', bild: () => {
    const tisch = '#5b3a29', akte = '#1f5c50', glas = 'M-62-40C-40-52 34-52 60-40 72-32 66 20 40 38 16 52-26 50-46 30-66 10-76-28-62-40z';
    const linse = (id, x, inhalt) => `<clipPath id="${id}"><path d="${glas}"/></clipPath>` + g(g(inhalt, '', `clip-path="url(#${id})"`), an(x, 0));
    const meer = recht(-80, -60, 160, 74, '#8cc7d8') + kreis(-34, -24, 13, '#f7dc8a') + recht(-80, 6, 160, 50, '#2f7ba3') + pfad('M-34 40C-24 14 20 8 74 18V60H-40z', '#4d5a4a') + g(F([[24, 14], [29, -24], [43, -24], [48, 14]], '#f4ecd9') + F([[26, 2], [27.6, -11], [44.4, -11], [46, 2]], '#c23a2b') + recht(29, -33, 14, 9, '#ffe08a') + F([[25, -32], [36, -42], [47, -32]], '#c23a2b'), 'translate(-24 6)');
    const berg = recht(-80, -60, 160, 120, '#e7a15c') + F([[-90, 40], [-30, -38], [26, 40]], '#53607a') + F([[-30, -38], [26, 40], [-14, 40], [-24, -4]], '#3b465e') + F([[-48, -14], [-30, -38], [-14, -15], [-26, -20], [-34, -8]], '#f4f1e6') + F([[-10, 40], [40, -18], [90, 44]], '#6b7690') + F([[40, -18], [90, 44], [54, 40]], '#4c5670') + pfad('M-80 22C-40 10 30 34 80 18V60H-80z', '#2f5a44');
    const rahmen = (x) => pfad(glas, 'none', `stroke="#17191d" stroke-width="13" transform="translate(${x} 0)"`) + pfad(`M${x - 52}-34L${x - 16}-40 ${x - 42} 12C${x - 56}-2 ${x - 62}-26 ${x - 52}-34z`, '#fff', 'opacity=".22"');
    const karte = (b, h, innen) => recht(-b / 2 + 7, -h / 2 + 9, b, h, '#000', 0, 'opacity=".25"') + recht(-b / 2, -h / 2, b, h, '#f4ead2') + innen;
    return reihe(5, (i) => recht(0, i * 76 - 10, 640, 74, ton(tisch, i % 2 ? .9 : 1.05)) + strich(`M${30 + i * 70} ${i * 76 + 24}q90 9 190 0`, ton(tisch, .75), 2))
      + g(recht(-222, -132, 470, 292, '#000', 8, 'opacity=".3"') + pfad('M-236-128H-120L-104-150H10L26-128H236V146H-236z', ton(akte, .72)) + recht(-222, -118, 448, 262, '#efe6cf') + recht(-228, -110, 452, 262, akte, 6) + recht(-228, -110, 452, 6, ton(akte, 1.25), 3), an(322, 184, 5))
      + g(karte(190, 128, recht(-83, -52, 100, 104, '#dfc98f') + strich('M30-6H82M30 14H82M30 34H70', '#b7a57c', 4) + recht(56, -54, 28, 32, '#c23a2b') + recht(60, -50, 20, 24, '#f0b9a4')), an(154, 92, -12))
      + g(recht(-126, -78, 268, 172, '#000', 0, 'opacity=".25"') + recht(-134, -86, 268, 172, '#e3cd98') + F([[-134, 86], [0, -12], [134, 86]], '#d3ba80') + F([[-134, -86], [134, -86], [0, 24]], '#f0deb0') + strich('M-134-86 0 24 134-86', '#c1a669', 3) + kreis(3, 27, 23, '#7c1f1e') + kreis(0, 23, 22, '#b5312c') + kreis(0, 23, 14, '#cf5047'), an(400, 146, 7))
      + g(g(strich('M-147-34L-139-136C-137-158-126-168-108-170M147-34L139-136C137-158 126-168 108-170', '#000', 13) + pfad(glas, '#000', 'transform="translate(-82 0)"') + pfad(glas, '#000', 'transform="translate(82 0)"'), 'translate(12 18)', 'opacity=".32"')
        + strich('M-147-34L-139-136C-137-158-126-168-108-170', '#17191d', 13) + strich('M147-34L139-136C137-158 126-168 108-170', '#17191d', 13) + linse('da-l', -82, meer) + linse('da-r', 82, berg) + rahmen(-82) + rahmen(82) + strich('M-22-30C-10-42 10-42 22-30', '#17191d', 13) + strich('M-22-34C-10-45 10-45 22-34M-142-41C-120-52-60-52-30-44M26-44C60-52 110-52 134-44', '#4a5058', 3.5), an(320, 238, -6, 1.2));
  } },
  // Lügenbaron: dem Baron im Ölporträt wächst beim Erzählen die Nase aus dem Rahmen, ein Vogel hat schon Platz genommen.
  luegenbaron: { grund: '#7a2f38', bild: () => {
    const wand = '#7a2f38', gold = '#cf9f45', haut = '#eab38d', rock = '#2f5a86';
    const muster = reihe(8, (i) => recht(i * 84 - 6, 0, 42, 300, ton(wand, .9))) + reihe(8, (i) => reihe(4, (j) => g(pfad('M0-20C14-8 10 6 0 18-10 6-14-8 0-20zM-16 2C-10 14-6 18 0 24 6 18 10 14 16 2 18 22 8 30 0 34-8 30-18 22-16 2z', ton(wand, 1.13)), an(i * 84 + 57, j * 76 + 24 + (i % 2) * 38))));
    const nase = 'M328 150C390 140 470 130 552 124 574 124 578 150 556 154 480 164 400 176 336 184z';
    return muster + recht(0, 296, 640, 64, '#4a2a1f') + recht(0, 290, 640, 10, '#8a5a34')
      + recht(152, 24, 296, 330, '#000', 4, 'opacity=".28"') + recht(140, 10, 292, 334, gold, 4) + F([[432, 10], [432, 344], [140, 344], [160, 324], [412, 324], [412, 30]], ton(gold, .72)) + recht(160, 30, 252, 294, ton(gold, .5)) + recht(166, 36, 246, 288, '#3f5a4c') + pfad('M166 36H300C260 100 230 180 166 220z', '#4d6b5a')
      + reihe(7, (i) => kreis(166 + i * 40, 20, 5, ton(gold, 1.4)) + kreis(166 + i * 40, 334, 5, gold)) + reihe(7, (i) => kreis(150, 50 + i * 42, 5, ton(gold, 1.4)) + kreis(422, 50 + i * 42, 5, gold))
      + pfad('M190 324C192 276 220 250 262 246H312C356 252 380 280 384 324z', rock) + pfad('M312 246C356 252 380 280 384 324H322C330 296 326 268 312 246z', ton(rock, .7)) + pfad('M190 306C192 282 206 264 226 256L250 270C236 286 226 296 222 312z', gold) + strich('M196 312v12M206 312v12M216 313v11', gold, 5)
      + pfad('M264 232H318L330 262C326 296 310 306 300 324 288 300 268 288 262 262z', '#f6f0e4') + pfad('M298 246 318 244 330 262C326 296 310 306 300 324 312 296 310 268 298 246z', '#d3c9b6') + strich('M276 262q14 10 30 0M280 282q12 8 24 0', '#cfc4ae', 3)
      + pfad('M250 128C250 100 330 96 336 128L340 148 346 188 340 200C346 212 340 232 318 236 290 244 262 230 256 204z', haut) + pfad('M256 204C262 230 290 244 318 236 340 232 346 212 340 200 332 214 300 220 280 196z', ton(haut, .84))
      + pfad('M264 112C232 112 216 132 218 154 206 162 206 182 218 188 208 200 214 220 230 222 234 238 256 238 262 224 274 218 274 202 266 194 278 184 276 166 268 160 280 148 282 126 264 112z', '#f1ede2') + pfad('M266 194C274 202 274 218 262 224 256 238 234 238 230 222 246 224 262 214 266 194z', '#cbc4b4') + strich('M228 156q18 10 34 0M226 190q18 10 36 2', '#cbc4b4', 4) + strich('M222 226C214 240 214 252 220 264', '#f1ede2', 12) + F([[208, 226], [222, 236], [236, 228], [234, 246], [222, 238], [210, 246]], '#22252a')
      + pfad(nase, '#000', 'transform="translate(12 26)" opacity=".26"') + pfad(nase, haut) + pfad('M556 154C480 164 400 176 336 184L334 170C400 162 490 150 568 140 568 148 564 153 556 154z', ton(haut, .82)) + pfad('M534 126C570 118 584 150 556 154 546 154 532 146 534 126z', '#dd8a6d') + pfad('M330 176C322 166 332 158 344 166z', ton(haut, .8))
      + kreis(314, 146, 9, '#fbf7ec') + kreis(318, 147, 5, DUNKEL) + pfad('M302 145C304 132 322 132 326 142 318 139 310 140 302 145z', ton(haut, .82)) + strich('M298 128C308 118 322 118 332 126', '#d8d1c0', 7)
      + pfad('M344 190C330 182 316 190 300 200 288 208 276 202 280 192 268 200 274 220 292 218 312 216 326 206 344 202 362 206 372 212 384 200 392 190 384 178 374 184 380 188 378 196 370 194 360 190 352 186 344 190z', '#6b4327') + strich('M322 216q10 6 18-1', '#8a3f33', 4)
      + pfad('M212 118C196 100 208 88 232 92 262 60 320 56 350 82 374 74 384 90 366 108 330 96 262 98 212 118z', '#24304a') + pfad('M232 92C262 60 320 56 350 82 356 92 354 98 350 102 316 94 268 98 236 110 228 104 228 98 232 92z', '#34456a') + strich('M212 116C262 97 330 95 366 107', gold, 6) + pfad('M250 92C226 74 220 50 238 34 244 54 264 60 272 84z', '#f1ede2')
      + g(strich('M-4 0V12M6 0V11', '#c97b2c', 3) + pfad('M-52-16C-38-22-30-26-22-30-14-44 0-50 12-46 26-42 30-30 26-18 20-2 0 4-14-2-24-6-36-12-52-16z', '#4f8fc0') + pfad('M26-18C20-2 0 4-14-2-6-20 10-26 26-24z', '#f0b25a') + pfad('M-34-14C-24-30-6-32 2-26-2-12-16-6-34-14z', '#34699a') + F([[25, -36], [40, -31], [26, -26]], '#e0902f') + kreis(16, -35, 3.2, DUNKEL), an(510, 118, 0, 1.1));
  } },
  // Brückenroulette: drei Planken führen über die Schlucht, die vollste in der Mitte bricht unter drei Figuren.
  brueckenroulette: { grund: '#2c8a92', bild: () => {
    const T = (x, t) => [320 + (x - 320) * (.5 + t * .62), 122 + 222 * t], holz = '#d8a562', fels = '#c4703f';
    const streifen = (x, a, b, f) => F([T(x, a), T(x + 5, a), T(x + 5, b), T(x, b)], f);
    const planke = (x, f) => { const b = 134; return F([T(x, .02), T(x + b, .02), T(x + b, .96), T(x, .96)].map(([u, v]) => [u + 16, v + 92]), '#000', 'opacity=".16"') + F([T(x, .96), T(x + b, .96), [T(x + b, .96)[0], T(x, .96)[1] + 16], [T(x, .96)[0], T(x, .96)[1] + 16]], ton(f, .62)) + F([T(x, 0), T(x + b, 0), T(x + b, .96), T(x, .96)], f) + F([T(x + b - 14, 0), T(x + b, 0), T(x + b, .96), T(x + b - 14, .96)], ton(f, .8)) + streifen(x + 34, .02, .5, ton(f, .84)) + streifen(x + 66, .3, .96, ton(f, .84)) + streifen(x + 96, .05, .7, ton(f, .84)) + [.06, .88].map((t) => kreis(...T(x + 16, t), 3 + t * 2, '#5d4630') + kreis(...T(x + b - 24, t), 3 + t * 2, '#5d4630')).join(''); };
    const fall = (x, y, h, f, grad) => g(figur(0, h * .5, h, f).replace(/^<ellipse[^>]*>/, ''), an(x, y, grad));
    const pfosten = (x, y, h, b) => recht(x - b / 2, y - h, b, h, '#7a4f2e') + recht(x + b * .15, y - h, b * .35, h, '#573619') + oval(x, y - h, b / 2, b * .2, '#a87448') + recht(x - b * .7, y - h * .72, b * 1.4, h * .13, '#e4cd9c');
    return recht(0, 0, 640, 130, '#f3d9a4') + F([[0, 84], [70, 84], [92, 40], [190, 40], [214, 92], [330, 98], [420, 92], [440, 58], [520, 58], [546, 90], [640, 86], [640, 130], [0, 130]], '#e2a56c') + F([[150, 40], [190, 40], [214, 92], [180, 92]], '#cc8a55') + F([[496, 58], [520, 58], [546, 90], [516, 90]], '#cc8a55')
      + F([[0, 104], [640, 104], [640, 126], [0, 126]], '#e09a5f') + F([[0, 124], [640, 124], [640, 214], [560, 226], [470, 210], [380, 230], [290, 214], [180, 232], [90, 212], [0, 226]], fels) + F([[0, 152], [150, 158], [330, 150], [500, 160], [640, 150], [640, 166], [480, 176], [320, 166], [140, 174], [0, 166]], ton(fels, .82)) + F([[70, 124], [96, 124], [118, 213], [90, 212]], ton(fels, .72)) + F([[556, 124], [590, 124], [584, 222], [560, 226]], ton(fels, .72))
      + strich('M20 262q40-10 80 0M210 276q40-10 90 0M330 252q30-8 70 0M430 292q50-10 90 0M560 262q40-10 90 0M120 304q40-8 70 0', '#7cc3c4', 5)
      + planke(98, holz) + planke(408, holz)
      + F([[...T(253, 0)], [...T(387, 0)], [366, 186], [352, 176], [344, 200], [328, 184], [314, 206], [300, 182], [286, 196], [278, 178]], ton(holz, .92)) + F([[...T(373, 0)], [...T(387, 0)], [366, 186], [358, 181]], ton(holz, .72)) + strich('M308 126 306 176M334 126 337 180', ton(holz, .74), 3)
      + fall(322, 250, 92, '#c0392f', -38) + fall(258, 226, 76, '#e3b53a', 34) + fall(388, 226, 76, '#2f62a8', 58)
      + F([[298, 208], [322, 200], [308, 218]], holz) + F([[346, 208], [364, 214], [344, 222]], ton(holz, .8))
      + F([[244, 346], [396, 346], [380, 306], [368, 320], [354, 292], [338, 314], [320, 290], [302, 312], [284, 292], [268, 314], [258, 302]], holz) + F([[374, 346], [396, 346], [380, 306], [370, 318]], ton(holz, .76)) + strich('M298 344 301 320M342 344 341 322', ton(holz, .74), 4)
      + F([[0, 326], [80, 332], [200, 338], [440, 338], [560, 332], [640, 324], [640, 360], [0, 360]], '#e6a468') + F([[0, 348], [640, 346], [640, 360], [0, 360]], ton(fels, .9))
      + strich('M56 262C90 200 130 140 168 90M584 262C550 200 510 140 472 90', '#e4cd9c', 6) + pfosten(168, 126, 46, 13) + pfosten(472, 126, 46, 13) + pfosten(54, 340, 104, 26) + pfosten(586, 340, 104, 26)
      + figur(178, 262, 92, '#3f8f5a') + figur(462, 238, 84, '#f3ead6');
  } },
  // Reaktor-Notfall: die Temperatur steht im roten Bereich, aus dem Rohr zischt Dampf, drei Hände drehen gemeinsam an den Reglern.
  'reaktor-notfall': { grund: '#23595c', bild: () => {
    const wand = '#23595c', pult = '#d6cdb4', platteF = '#3a7478', niete = (x, y) => kreis(x, y, 3.5, ton(wand, 1.3));
    const regler = (x, y, grad) => kreis(x, y, 55, ton(platteF, .6)) + reihe(10, (i) => { const a = (i * 30 - 225) * Math.PI / 180; return strich(`M${pkt([[x + Math.cos(a) * 42, y + Math.sin(a) * 42], [x + Math.cos(a) * 49, y + Math.sin(a) * 49]])}`, '#f0e6cc', 4); }) + oval(x + 5, y + 7, 33, 33, '#000', 'opacity=".35"') + kreis(x, y, 32, '#c9bfa5') + kreis(x, y, 27, '#8a8372') + g(F([[-7, -24], [7, -24], [0, -46]], '#f2593f'), an(x, y, grad));
    const a = (g0, r0) => [320 + Math.cos(g0 * Math.PI / 180) * r0, 92 + Math.sin(g0 * Math.PI / 180) * r0], bogen = (von, bis, f) => strich(`M${pkt([a(von, 52)])}A52 52 0 0 1 ${pkt([a(bis, 52)])}`, f, 13, 'style="stroke-linecap:butt"');
    const rohr = (y, h, f) => recht(0, y, 640, h, f) + recht(0, y + 3, 640, h * .2, ton(f, 1.35)) + recht(0, y + h * .68, 640, h * .32, ton(f, .7));
    const flansch = (x, y, h, f) => recht(x, y - 5, 16, h + 10, ton(f, 1.1), 2) + recht(x + 10, y - 5, 6, h + 10, ton(f, .66), 2);
    return reihe(4, (i) => recht(i * 164 - 8, 0, 158, 206, i % 2 ? ton(wand, .92) : ton(wand, 1.06)) + niete(i * 164 + 4, 12) + niete(i * 164 + 138, 12) + niete(i * 164 + 4, 176) + niete(i * 164 + 138, 176)) + rohr(34, 34, '#b8763f') + flansch(70, 34, 34, '#b8763f') + flansch(500, 34, 34, '#b8763f')
      + F([[540, 66], [554, 66], [604, 122], [548, 134]], '#dfe9e4') + F([[549, 66], [554, 66], [604, 122], [582, 128]], '#aac4c0') + pfad('M536 128C540 108 564 104 576 114 590 98 616 104 616 122 636 126 638 150 622 156 618 174 592 176 582 166 566 178 544 170 546 156 526 154 524 134 536 128z', '#dfe9e4') + pfad('M616 122C636 126 638 150 622 156 618 174 592 176 582 166 566 178 544 170 546 156 572 160 606 154 616 122z', '#aac4c0') + recht(536, 62, 22, 8, '#4a2c16', 3)
      + recht(156, 10, 52, 186, '#000', 24, 'opacity=".25"') + recht(148, 4, 52, 186, '#17383a', 24) + recht(163, 18, 22, 128, '#e9e2cf', 11) + recht(163, 34, 22, 118, '#d8432f', 4) + recht(178, 34, 7, 118, '#a52d20') + kreis(174, 160, 20, '#d8432f') + pfad('M186 144A20 20 0 0 1 164 177C180 176 190 162 186 144z', '#a52d20') + reihe(6, (i) => recht(188, 32 + i * 20, 8, 4, '#e9e2cf'))
      + oval(328, 102, 80, 80, '#000', 'opacity=".28"') + kreis(320, 92, 80, '#c9bfa5') + kreis(320, 92, 70, '#f4ecd6') + bogen(150, 240, '#4d9a63') + bogen(240, 320, '#e6b13c') + bogen(320, 390, '#d8432f') + g(F([[-16, -7], [56, -2], [56, 2], [-16, 7]], DUNKEL), an(320, 92, 8)) + kreis(320, 92, 12, DUNKEL) + kreis(317, 89, 4, '#7b858c')
      + recht(424, 98, 74, 86, '#000', 6, 'opacity=".25"') + recht(416, 92, 74, 86, ton(platteF, .62), 6) + pfad('M428 152V128C428 100 478 100 478 128V152z', '#d8432f') + pfad('M460 108C474 112 478 120 478 128V152H464C468 136 468 120 460 108z', '#a52d20') + pfad('M436 142V128C436 118 442 114 450 112 444 120 444 132 444 142z', '#f2917f') + recht(422, 150, 62, 14, '#c9bfa5', 3)
      + F([[88, 196], [552, 196], [660, 372], [-20, 372]], pult) + F([[88, 196], [552, 196], [560, 208], [80, 208]], ton(pult, 1.6)) + F([[118, 214], [522, 214], [592, 350], [48, 350]], platteF)
      + regler(196, 272, -28) + regler(320, 272, 44) + regler(444, 272, 72)
      + g(dreht('#e0a67a', '#d9a02f'), an(189, 281, 38, .94)) + g(dreht('#8a5637', '#e8e2d2'), an(320, 284, 4, .94)) + g(dreht('#f0c3a0', '#b5453a'), an(451, 281, -34, .94));
  } },
};
