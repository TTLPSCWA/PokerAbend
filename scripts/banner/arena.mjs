// Banner der Arena- und Geschicklichkeitsspiele.
import { F, g, kreis, oval, pfad, strich, ton, an, reihe, zufall } from './zeichnen.mjs';

// Kämpfer im Sumo-Gürtel, von der Seite, schaut nach rechts. Mitte der Füße bei 0/0.
const ringer = (haut, gurt, haar) => pfad('M-32 4C-34-6-10-8-2-2 6 2 6 8 4 9H-30z', ton(haut, .76)) + pfad('M12 4C12-6 34-8 46-2 58 2 60 8 58 9H14z', ton(haut, .94)) + pfad('M-30 0C-34-26-46-40-40-62L-6-58C-10-40-12-20-8 0z', ton(haut, .82)) + pfad('M14 0C22-22 20-40 12-60L44-66C52-40 50-20 44 0z', haut) + pfad('M-52-70C-60-112-34-140 4-138 40-136 58-110 50-72 34-54-34-52-52-70z', haut) + pfad('M4-138C40-136 58-110 50-72 44-64 30-60 14-59 34-84 28-118 4-138z', ton(haut, .84)) + pfad('M-54-82C-20-70 22-70 52-84L50-60C24-48-28-48-50-60z', gurt) + pfad('M8-50 28-52 24-22 12-22z', ton(gurt, .8)) + pfad('M22-122C50-128 78-120 96-108L92-92C70-98 44-98 26-96z', haut) + `<ellipse cx="103" cy="-101" rx="12" ry="11" fill="${ton(haut, 1.1)}"/>` + kreis(18, -156, 25, haut) + pfad('M-8-160C-8-190 40-192 42-164 30-172 8-172-8-160z', haar) + kreis(10, -188, 8, haar) + kreis(32, -155, 2.6, '#22252a') + strich('M28-143q7 3 12-1', '#22252a', 2.4);

export default {
  // Schubsarena: zwei Ringer am Rand einer Eisscholle, einer kippt schon über die Kante.
  schubsarena: { grund: '#1f5f86', bild: () => {
    const Z = zufall(77), kante = [[36, 214], [92, 168], [196, 144], [330, 136], [452, 150], [536, 186], [562, 226], [520, 266], [420, 296], [290, 306], [150, 292], [66, 258]];
    return pfad('M0 0H640V96C520 84 420 104 300 92 180 82 90 100 0 88z', '#bfe0ea') + pfad('M0 88C90 100 180 82 300 92 420 104 520 84 640 96V124H0z', '#2f7ba3') + F([[60, 92], [104, 44], [132, 62], [166, 26], [222, 92]], '#eef8fa') + F([[166, 26], [222, 92], [170, 92], [150, 58]], '#a9cfdc') + F([[470, 94], [520, 50], [566, 94]], '#eef8fa') + F([[520, 50], [566, 94], [530, 94]], '#a9cfdc')
      + reihe(16, () => { const x = Z(0, 600), y = Z(120, 350), b = Z(24, 60); return strich(`M${Math.round(x)} ${Math.round(y)}q${Math.round(b / 2)}-6 ${Math.round(b)} 0`, '#6fb0cc', 3, 'opacity=".55"'); })
      + F(kante.map(([x, y]) => [x + 10, y + 46]), '#123e5c', 'opacity=".55"') + F([...kante.slice(6), ...kante.slice(0, 1), ...[...kante.slice(6), kante[0]].reverse().map(([x, y]) => [x, y + 34])], '#7fb9cf') + F(kante, '#f2fafb') + F([[536, 186], [562, 226], [520, 266], [420, 296], [440, 270], [506, 240]], '#d3e9ef')
      + strich('M130 196 168 212 158 240M330 150 344 182 322 210M546 208 512 216 498 240', '#b5d7e1', 3)
      + oval(240, 268, 78, 16, '#7fa9ba', 'opacity=".6"') + oval(452, 262, 60, 13, '#7fa9ba', 'opacity=".6"')
      + g(ringer('#e2a878', '#b3322c', '#2a2320'), an(226, 266, 6, 1.12)) + g(ringer('#c98a5e', '#264f8c', '#4a2f1e'), 'translate(470 262) scale(-1.12 1.12) rotate(-24)');
  } },
};
