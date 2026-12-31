// Banner der Kartenspiele.
import { g, karte, marken, pfad, strich, ton } from './zeichnen.mjs';

export default {
  // Texas Hold'em: die eigenen zwei Karten werden am Tischrand angehoben, dahinter liegen Flop und Einsatz.
  poker: { grund: '#1d2a26', bild: () => {
    const holz = '#6b4229', filz = '#1f5a45';
    return pfad('M-40 150C60 40 580 40 680 150V400H-40z', '#120f0d') + pfad('M-30 168C70 62 570 62 670 168V400H-30z', holz) + pfad('M-30 168C70 62 570 62 670 168L670 180C570 78 70 78-30 180z', ton(holz, 1.3)) + pfad('M0 196C90 104 550 104 640 196V400H0z', filz) + pfad('M0 196C90 104 550 104 640 196V206C550 118 90 118 0 206z', '#000', 'opacity=".3"') + strich('M46 236C130 158 510 158 594 236', ton(filz, 1.2), 3)
      + g(karte(222, 176, 58, 0, { w: 'K', art: 'herz', schatten: 4 }) + karte(288, 176, 58, 0, { w: '9', art: 'pik', schatten: 4 }) + karte(354, 176, 58, 0, { w: '4', art: 'karo', schatten: 4 }), 'translate(0 58) scale(1 .66)')
      + marken(448, 178, 26, 5, '#a8322d') + marken(498, 192, 26, 3, '#23415f') + marken(456, 212, 26, 2, '#c39a45', '#3a2c17')
      + karte(286, 292, 118, -11, { w: 'A', art: 'pik', schatten: 9 }) + karte(362, 288, 118, 8, { w: 'A', art: 'herz', schatten: 9 });
  } },
};
