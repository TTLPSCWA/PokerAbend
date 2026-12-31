// Umgebungen der Würfelspiele: ein Tisch, ein Raum oder eine Landschaft um das Spielbrett herum.
import { F, g, kreis, oval, recht, reihe, strich, ton, wuerfel, zufall } from './zeichnen.mjs';

// Bretter einer Tischplatte über die ganze Fläche, mit Stößen und Maserung.
const dielen = (Z, farbe, hoehe = 125) => reihe(Math.ceil(1000 / hoehe), (i) => { const y = i * hoehe, f = ton(farbe, [1, .93, 1.05, .97][i % 4]), x = Z(200, 1400); return recht(0, y, 1600, hoehe - 3, f) + recht(x, y, 4, hoehe - 3, ton(farbe, .7)) + reihe(4, () => { const a = Z(0, 1500), b = y + Z(18, hoehe - 20); return strich(`M${Math.round(a)} ${Math.round(b)}q60 -7 ${Math.round(Z(90, 260))} 0`, ton(farbe, .86), 3); }); });

export default {
  // Zehntausend: Deck eines Segelschiffs von oben. Tauwerk, Kompass, Seekarte und Beutel liegen um die Seekiste.
  zehntausend: { grund: '#c79a62', bild: () => {
    const Z = zufall(10000);
    const tau = oval(26, 34, 142, 134, '#00000030') + [130, 104, 78, 52, 26].map((q, i) => kreis(0, 0, q, i % 2 ? '#d9c194' : '#e6d2a8') + reihe(Math.round(q / 4), (k) => { const w = k / Math.round(q / 4) * Math.PI * 2; return strich(`M${Math.round(Math.cos(w) * (q - 4))} ${Math.round(Math.sin(w) * (q - 4))}L${Math.round(Math.cos(w + .1) * (q - 20))} ${Math.round(Math.sin(w + .1) * (q - 20))}`, '#b3966a', 3); })).join('') + kreis(0, 0, 10, '#8c7049') + strich('M126 26q70 40 60 130', '#d9c194', 22) + strich('M126 26q70 40 60 130', '#b3966a', 2);
    const kompass = kreis(18, 24, 104, '#00000030') + kreis(0, 0, 104, '#c08c34') + kreis(0, 0, 90, '#8f6420') + kreis(0, 0, 84, '#f4ecd6') + reihe(16, (i) => { const w = i / 16 * Math.PI * 2, k = i % 4 ? 72 : 62; return strich(`M${Math.round(Math.cos(w) * 79)} ${Math.round(Math.sin(w) * 79)}L${Math.round(Math.cos(w) * k)} ${Math.round(Math.sin(w) * k)}`, '#39424a', i % 4 ? 2 : 5); }) + g(F([[0, -58], [13, 0], [0, 0]], '#8e2c20') + F([[0, -58], [-13, 0], [0, 0]], '#c8412f') + F([[0, 58], [13, 0], [0, 0]], '#8b959b') + F([[0, 58], [-13, 0], [0, 0]], '#c3cbce') + kreis(0, 0, 7, '#39424a'), 'rotate(28)');
    const seekarte = F([[16, 20], [292, 34], [280, 226], [6, 214]], '#00000030') + F([[0, 0], [276, 14], [266, 206], [-10, 194]], '#efe1bb') + F([[30, 30], [96, 26], [118, 62], [84, 96], [40, 84]], '#a9b884') + F([[170, 120], [226, 112], [244, 150], [204, 182], [164, 164]], '#a9b884') + strich('M96 84q26 50 76 62', '#b4402e', 5, 'stroke-dasharray="4 14"') + strich('M192 134l24 24M216 134l-24 24', '#b4402e', 7) + F([[-10, 194], [-6, 100], [34, 196]], '#d9c594');
    const beutel = oval(24, 60, 118, 60, '#00000030') + F([[-96, 62], [-104, 10], [-58, -36], [58, -36], [104, 10], [96, 62], [40, 84], [-40, 84]], '#7b4a35') + F([[-96, 62], [-104, 10], [-58, -36], [10, -36], [-20, 84], [-40, 84]], '#935c43') + F([[-58, -36], [-70, -82], [-22, -70], [6, -92], [36, -68], [76, -80], [58, -36]], '#935c43') + strich('M-60 -36h120', '#e0c79a', 11) + kreis(70, -26, 9, '#e0c79a');
    return dielen(Z, '#c79a62', 100) + g(tau, 'translate(178 190)') + g(kompass, 'translate(1440 210)') + g(seekarte, 'translate(40 690) rotate(-10)') + g(beutel, 'translate(1430 800)') + wuerfel(1290, 896, 30, [5, 1, 3], '#f4ecd6', '#39424a');
  } },
};
