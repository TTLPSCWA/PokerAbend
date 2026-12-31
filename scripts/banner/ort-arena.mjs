// Umgebungen der Arena- und Geschicklichkeitsspiele. In der Mitte liegt das Spielfeld, Einzelheiten stehen am Rand.
import { F, g, kreis, oval, pfad, reihe, strich, ton, zufall } from './zeichnen.mjs';

export default {
  // Schubsarena: Polarmeer in der Dämmerung, am Rand treiben Schollen.
  schubsarena: { grund: '#12384f', bild: () => {
    const Z = zufall(4711);
    const scholle = (x, y, gr) => { const n = 9, p = Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, m = Z(.78, 1.08); return [x + Math.cos(a) * gr * m, y + Math.sin(a) * gr * .52 * m]; }), u = p.map(([a, b]) => [a, b + gr * .16]); return F(u.map(([a, b]) => [a + gr * .08, b + gr * .12]), '#0b2638') + F([...u.slice(0, 5), ...p.slice(0, 5).reverse()], '#3f7f9c') + F(p, '#9cc4d2') + F([p[7], p[8], p[0], p[1], [x + gr * .3, y]], ton('#9cc4d2', .88)); };
    return reihe(90, () => { const x = Z(0, 1560), y = Z(20, 990), b = Z(30, 90); return strich(`M${Math.round(x)} ${Math.round(y)}q${Math.round(b / 2)}-9 ${Math.round(b)} 0`, '#1f5672', 4); })
      + scholle(90, 180, 150) + scholle(270, 60, 70) + scholle(1500, 250, 190) + scholle(1310, 90, 80) + scholle(60, 640, 110) + scholle(210, 860, 170) + scholle(1540, 700, 90) + scholle(1400, 900, 180) + scholle(620, 40, 46) + scholle(980, 965, 60);
  }, feld: { bild: () => '' } },
  // Minenlauf: flache Furt zwischen zwei Ufern. Links geht es los, rechts steht das Zielgatter.
  minenlauf: { grund: '#3f7480', bild: () => {
    const Z = zufall(77);
    const ufer = (x0, s, farbe, sand) => { const k = reihe(12, (i) => `L${Math.round(x0 + s * Z(-26, 26))} ${i * 91}`), aussen = s > 0 ? 0 : 1600; return pfad(`M${aussen} 0${reihe(12, (i) => `L${Math.round(x0 + s * (46 + Z(-20, 20)))} ${i * 91}`)}L${aussen} 1000Z`, sand) + pfad(`M${aussen} 0${k}L${aussen} 1000Z`, farbe); };
    const busch = (x, y, r) => oval(x + r * .3, y + r * .55, r * 1.1, r * .5, '#2f5a3a') + kreis(x - r * .5, y, r * .62, '#4c8049') + kreis(x + r * .5, y + r * .1, r * .6, '#3f6f41') + kreis(x, y - r * .35, r * .7, '#6a9c55');
    const halm = (x, y) => strich(`M${x} ${y}q-6 -30 -14 -46M${x + 8} ${y}q0 -34 4 -58M${x + 16} ${y}q8 -24 20 -38`, '#3d6b3c', 5) + oval(x + 12, y - 62, 5, 14, '#6d4a2c');
    return reihe(70, () => { const x = Z(300, 1300), y = Z(10, 990), b = Z(40, 110); return strich(`M${Math.round(x)} ${Math.round(y)}q${Math.round(b / 2)}-8 ${Math.round(b)} 0`, '#5a909b', 4); })
      + ufer(250, 1, '#7fa45a', '#d3bd86') + ufer(1350, -1, '#7fa45a', '#d3bd86')
      + reihe(26, () => { const l = Z(0, 1) > .5, x = l ? Z(10, 170) : Z(1420, 1590), y = Z(20, 980); return strich(`M${Math.round(x)} ${Math.round(y)}l7 -15l7 15`, '#5f8746', 4); })
      + busch(70, 150, 74) + busch(150, 800, 88) + busch(1510, 220, 84) + busch(1460, 870, 74) + busch(40, 520, 52) + busch(1570, 560, 58)
      + halm(268, 330) + halm(300, 690) + halm(1290, 160) + halm(1262, 730) + halm(280, 950);
  }, feld: { bild: () => {
    const Z = zufall(512), w = 900 / 11, h = 600 / 7;
    const stein = (x, y, i, j) => {
      const p = [[12, 20], [22, 11], [58, 9], [71, 17], [74, 50], [64, 62], [24, 64], [10, 54]].map(([a, b]) => [x + a + Z(-2.5, 2.5), y + b + Z(-2.5, 2.5)]);
      const start = i === 0, ziel = i === 10, farbe = start ? '#a9b98a' : ziel ? '#d9b765' : ['#93a59d', '#8a9d97', '#9aaca2'][(i * 3 + j) % 3];
      return F(p.map(([a, b]) => [a + 5, b + 11]), '#2b5560') + F(p.map(([a, b]) => [a, b + 7]), ton(farbe, .62)) + F(p, farbe) + F([p[7], p[0], p[1], p[2], [x + 40, y + 22], [x + 22, y + 34]], ton(farbe, 1.1));
    };
    return reihe(11, (i) => reihe(7, (j) => stein(i * w, j * h, i, j))) + g(reihe(24, () => { const i = Math.floor(Z(1, 10)), j = Math.floor(Z(0, 7)); return strich(`M${Math.round(i * w - 9)} ${Math.round(j * h + Z(20, 60))}q9 -5 18 0`, '#8fb9c0', 3); }));
  } } },
};
