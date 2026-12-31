// Gemeinsame Bausteine der Spielbanner (640 × 360, SVG). Licht kommt immer von links oben, Schatten fallen nach rechts unten.
// Szenen stehen in den Gruppendateien daneben, bauen.mjs schreibt public/games/banners/<spiel>.svg.
export const B = 640, H = 360;
const r = (v) => (Math.round(v * 10) / 10).toString().replace(/^(-?)0\./, '$1.');
export const pkt = (p) => p.map(([x, y]) => r(x) + ' ' + r(y)).join('L');
export const F = (p, fuell, extra = '') => `<path d="M${pkt(p)}z" fill="${fuell}"${extra && ' ' + extra}/>`;
export const pfad = (d, fuell = 'none', extra = '') => `<path d="${d}" fill="${fuell}"${extra && ' ' + extra}/>`;
export const strich = (d, farbe, breite, extra = '') => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"${extra && ' ' + extra}/>`;
export const kreis = (x, y, rad, fuell, extra = '') => `<circle cx="${r(x)}" cy="${r(y)}" r="${r(rad)}" fill="${fuell}"${extra && ' ' + extra}/>`;
export const oval = (x, y, rx, ry, fuell, extra = '') => `<ellipse cx="${r(x)}" cy="${r(y)}" rx="${r(rx)}" ry="${r(ry)}" fill="${fuell}"${extra && ' ' + extra}/>`;
export const recht = (x, y, b, h, fuell, rund = 0, extra = '') => `<rect x="${r(x)}" y="${r(y)}" width="${r(b)}" height="${r(h)}"${rund ? ` rx="${r(rund)}"` : ''} fill="${fuell}"${extra && ' ' + extra}/>`;
export const g = (inhalt, wo = '', extra = '') => `<g${wo && ` transform="${wo}"`}${extra && ' ' + extra}>${inhalt}</g>`;
export const dreh = (grad, x, y) => `rotate(${r(grad)} ${r(x)} ${r(y)})`;
export const an = (x, y, grad = 0, mass = 1) => `translate(${r(x)} ${r(y)})${grad ? ` rotate(${r(grad)})` : ''}${mass !== 1 ? ` scale(${Math.round(mass * 1000) / 1000})` : ''}`;
export const reihe = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
// Farbton heller (f > 1) oder dunkler (f < 1). Vorder- und Seitenflächen entstehen so aus einer Grundfarbe.
export const ton = (hex, f) => '#' + [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).map((c) => Math.max(0, Math.min(255, Math.round(f > 1 ? c + (255 - c) * (f - 1) : c * f))).toString(16).padStart(2, '0')).join('');
export const mische = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
// Fester Zufall: dasselbe Banner bei jedem Lauf.
export function zufall(s) { let x = s; return (von = 0, bis = 1) => { x = (x * 48271) % 2147483647; return von + (bis - von) * x / 2147483647; }; }
const W = (grad) => grad * Math.PI / 180;

// Raster in Zweier-Isometrie: P(x, y, z) liefert den Bildpunkt. x läuft nach rechts unten, y nach links unten, z nach oben.
export const iso = (ox, oy, mass = 1) => (x, y, z = 0) => [ox + (x - y) * .866 * mass, oy + (x + y) * .5 * mass - z * mass];
// Quader mit heller Oberseite, mittlerer linker und dunkler rechter Fläche.
export const quader = (P, x, y, z, b, t, h, farbe, oben = ton(farbe, 1.22)) => F([P(x, y + t, z), P(x + b, y + t, z), P(x + b, y + t, z + h), P(x, y + t, z + h)], farbe) + F([P(x + b, y, z), P(x + b, y + t, z), P(x + b, y + t, z + h), P(x + b, y, z + h)], ton(farbe, .72)) + F([P(x, y, z + h), P(x + b, y, z + h), P(x + b, y + t, z + h), P(x, y + t, z + h)], oben);
export const platte = (P, x, y, z, b, t, farbe, extra = '') => F([P(x, y, z), P(x + b, y, z), P(x + b, y + t, z), P(x, y + t, z)], farbe, extra);
// Schlagschatten eines Quaders auf der Ebene z.
export const schlag = (P, x, y, z, b, t, h, staerke = .3) => { const s = h * .55; return F([P(x + b, y, z), P(x + b + s, y + s * .25, z), P(x + b + s, y + t + s * .25, z), P(x + s, y + t + s * .25, z), P(x, y + t, z), P(x + b, y + t, z)], '#000', `opacity="${staerke}"`); };

// ---- Farbzeichen und Werte für Karten, Mitte bei 0/0, Höhe rund 2
const ZEICHEN = {
  herz: 'M0 1C-1.5-.1-1.1-1-.5-1-.2-1 0-.8 0-.55 0-.8.2-1 .5-1 1.1-1 1.5-.1 0 1z', karo: 'M0-1.05 .8 0 0 1.05-.8 0z',
  pik: 'M0-1C1.5.1 1.05.75.55.75.32.75.15.65.1.5L.32 1H-.32L-.1.5C-.15.65-.32.75-.55.75-1.05.75-1.5.1 0-1z',
  kreuz: 'M-.12.2A.46.46 0 1 1-.3-.35.46.46 0 1 1 .3-.35.46.46 0 1 1 .12.2L.34 1H-.34z',
};
export const zeichen = (art, x, y, gr, farbe) => `<path transform="${an(x, y, 0, gr)}" d="${ZEICHEN[art]}" fill="${farbe}"/>`;
// Ziffern und Buchstaben als Linien (Feld 6 × 10), damit im Bild keine Schrift geladen werden muss.
const ZIFFER = { 0: 'M3 0C0 0 0 10 3 10S6 0 3 0z', 1: 'M1 2 3.4 0V10', 2: 'M.4 2.4C.6-.8 5.6-.6 5.6 2.6 5.6 5 1.6 6.6.4 10H5.8', 3: 'M.6 1C2-.6 5.4-.2 5.4 2.4 5.4 4 4 4.8 2.6 4.8 4.4 4.8 5.8 5.8 5.8 7.4 5.8 10.4 1.8 10.8.4 8.8', 4: 'M4.6 10V0L.2 7H6', 5: 'M5.4 0H1.2L.8 4.6C2.4 3.4 5.8 3.8 5.8 6.8 5.8 10.2 1.8 10.8.4 8.8', 6: 'M5 .4C2 .6.2 3.4.2 6.8.2 11 5.8 11 5.8 6.9 5.8 3.4 1.2 3.4.3 6.4', 7: 'M.2 0H5.8L2.4 10', 8: 'M3 4.7C-.2 4.7 0 0 3 0S6.2 4.7 3 4.7C-.8 4.7-.6 10 3 10S6.8 4.7 3 4.7z', 9: 'M1 9.6C4 9.4 5.8 6.6 5.8 3.2 5.8-1 .2-1 .2 3.1.2 6.6 4.8 6.6 5.7 3.6', A: 'M0 10 3 0 6 10M1.2 6.6H4.8', K: 'M.6 0V10M5.6 0 .6 5.6M2.4 3.8 5.8 10', Q: 'M3 0C-.4 0-.4 10 3 10S6.4 0 3 0zM3.6 7 6 10.6', D: 'M.6 0V10H2.4C6.8 10 6.8 0 2.4 0z', J: 'M4.6 0V7.4C4.6 10.6.8 10.6.6 7.8', B: 'M.6 0V10H3.2C6.6 10 6.6 4.8 3.2 4.8H.6 3C5.8 4.8 5.8 0 3 0z', '+': 'M3 2V8M0 5H6', '?': 'M.6 2.4C.8-.8 5.4-.6 5.4 2.4 5.4 4.6 3 4.6 3 7M3 9.8V10', '×': 'M.6 2.6 5.4 7.4M5.4 2.6.6 7.4' };
export const wert = (text, x, y, hoehe, farbe, dicke = 1.5) => { const s = hoehe / 10, z = [...String(text)], w = z.length * 8 - 2; return g(z.map((c, i) => `<path transform="translate(${i * 8} 0)" d="${ZIFFER[c]}"/>`).join(''), `translate(${r(x - w * s / 2)} ${r(y - hoehe / 2)}) scale(${Math.round(s * 1000) / 1000})`, `fill="none" stroke="${farbe}" stroke-width="${dicke}" stroke-linecap="round" stroke-linejoin="round"`); };
// Spielkarte, Mitte bei x/y, Breite b. art: herz, karo, pik, kreuz oder null. ruecken: Farbe der Rückseite statt Vorderseite.
export function karte(x, y, b, grad, { w = '', art = null, papier = '#f6efdf', ruecken = null, bild = '', schatten = 5 } = {}) {
  const h = b * 1.42, rund = b * .085, rot = art === 'herz' || art === 'karo', f = rot ? '#b32c2a' : '#22252a', ecke = (dx, dy, d) => g((w ? wert(w, 0, 0, b * .17, f, 1.7) : '') + (art ? zeichen(art, 0, b * .19, b * .062, f) : ''), an(dx, dy, d));
  const innen = ruecken ? recht(-b / 2 + b * .06, -h / 2 + b * .06, b * .88, h - b * .12, ruecken, rund * .6) + reihe(3, (i) => strich(`M${r(-b * .3)} ${r(-h * .28 + i * h * .28)}L0 ${r(-h * .4 + i * h * .28)} ${r(b * .3)} ${r(-h * .28 + i * h * .28)} 0 ${r(-h * .16 + i * h * .28)}z`, ton(ruecken, 1.35), b * .022)) : bild || (art ? zeichen(art, 0, 0, b * .23, f) : '');
  return (schatten ? g(recht(-b / 2, -h / 2, b, h, '#000', rund), an(x + schatten, y + schatten * 1.4, grad), 'opacity=".28"') : '') + g(recht(-b / 2, -h / 2, b, h, ruecken ? '#f3ead6' : papier, rund) + innen + (ruecken ? '' : (w || art ? ecke(-b * .37, -h * .38, 0) + ecke(b * .37, h * .38, 180) : '')) + recht(-b / 2, -h / 2, b, h, 'none', rund, `stroke="#000" stroke-opacity=".22" stroke-width="${r(Math.max(.8, b * .012))}"`), an(x, y, grad));
}
const AUGEN = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
// Dritte sichtbare Seite eines echten Würfels: Gegenseiten ergeben 7, 1-2-3 läuft gegen den Uhrzeigersinn.
const ACHSE = { 1: [1, 0, 0], 6: [-1, 0, 0], 2: [0, 1, 0], 5: [0, -1, 0], 3: [0, 0, 1], 4: [0, 0, -1] };
const dritte = (o, l) => { const [a, b, c] = ACHSE[o], [d, e, f] = ACHSE[l], k = [b * f - c * e, c * d - a * f, a * e - b * d], z = Object.keys(ACHSE).find((n) => ACHSE[n].every((v, i) => v === k[i])); if (!z) throw new Error(`Würfel: ${o} und ${l} liegen nicht nebeneinander`); return Number(z); };
// Würfel in Isometrie, Mitte der Unterkante bei x/y, Kante k. augen: oben und links, die rechte Seite ergibt sich.
export function wuerfel(x, y, k, [o, l], farbe = '#f4ecd9', auge = '#2b2622', schatten = .3) {
  const P = iso(x, y - k, k), m = .045, re = dritte(o, l), auf = (n, f) => (AUGEN[n] || []).map(([a, b]) => { const c = f(.5 + a * .27, .5 + b * .27), u = f(.5 + a * .27 + .085, .5 + b * .27), v = f(.5 + a * .27, .5 + b * .27 + .085); return `<ellipse rx="1" ry="1" fill="${auge}" transform="matrix(${[u[0] - c[0], u[1] - c[1], v[0] - c[0], v[1] - c[1], c[0], c[1]].map((q) => Math.round(q * 100) / 100).join(' ')})"/>`; }).join('');
  const eck = (f) => { const p = [f(m, 0), f(1 - m, 0), f(1, m), f(1, 1 - m), f(1 - m, 1), f(m, 1), f(0, 1 - m), f(0, m)]; return p; };
  const O = (u, v) => P(u, v, 1), L = (u, v) => P(u, 1, 1 - v), R = (u, v) => P(1, 1 - u, 1 - v);
  return (schatten ? schlag(P, 0, 0, 0, 1, 1, 1, schatten) : '') + F([P(0, 1, m), P(0, 1, 1), P(0, 0, 1), P(1, 0, 1), P(1, 0, m), P(1, 1, 0)], ton(farbe, .8)) + F(eck(L), ton(farbe, .92)) + F(eck(R), ton(farbe, .74)) + F(eck(O), ton(farbe, 1.35)) + auf(o, O) + auf(l, L) + auf(re, R);
}
// Spielmarke liegend, als Stapel mit n Stück. Mitte der untersten Marke bei x/y.
export function marken(x, y, rad, n, farbe, rand = '#f3ead6') {
  const d = rad * .24, q = rad * .5;
  return oval(x + rad * .3, y + d + rad * .12, rad * 1.05, q * 1.05, '#000', 'opacity=".28"') + reihe(n, (i) => { const yy = y - i * d; return pfad(`M${r(x - rad)} ${r(yy)}V${r(yy + d)}A${r(rad)} ${r(q)} 0 0 0 ${r(x + rad)} ${r(yy + d)}V${r(yy)}z`, ton(farbe, .72)) + reihe(5, (j) => { const a = W(18 + j * 36), a2 = W(18 + j * 36 + 13), pp = (w, h) => [x - Math.cos(w) * rad, yy + Math.sin(w) * q + h]; return F([pp(a, 0), pp(a2, 0), pp(a2, d), pp(a, d)], ton(rand, .84)); }) + oval(x, yy, rad, q, farbe) + (i === n - 1 ? reihe(8, (j) => { const a = W(j * 45 + 10), a2 = W(j * 45 + 26), pp = (w, f) => [x + Math.cos(w) * rad * f, yy + Math.sin(w) * q * f]; return F([pp(a, 1), pp(a2, 1), pp(a2, .74), pp(a, .74)], rand); }) + oval(x, yy, rad * .66, q * .66, ton(farbe, 1.14)) : ''); });
}
// Spielfigur (Halma-Form), Fuß bei x/y, Höhe h.
export const figur = (x, y, h, farbe) => { const s = h / 100; return oval(x + 16 * s, y + 3 * s, 34 * s, 10 * s, '#000', 'opacity=".3"') + g(pfad('M-28 0C-28-14-9-30-9-58H9C9-30 28-14 28 0 28 12-28 12-28 0z', farbe) + pfad('M9-58C9-30 28-14 28 0 28 7 12 9 2 9 10-10 6-36 3-58z', ton(farbe, .72)) + `<circle cy="-74" r="21" fill="${farbe}"/>` + pfad('M6-94A21 21 0 0 1 6-54C15-64 15-84 6-94z', ton(farbe, .74)) + '<ellipse cx="-8" cy="-82" rx="5" ry="7" fill="#fff" opacity=".45" transform="rotate(25 -8 -82)"/>', `translate(${r(x)} ${r(y)}) scale(${Math.round(s * 1000) / 1000})`); };
export const banner = (inhalt, grund) => `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 640 360"><rect width="640" height="360" fill="${grund}"/>${inhalt}</svg>`;
// Umgebung am Tisch, 1600 × 1000. Wird mittig beschnitten: Am Handy ist nur das mittlere Drittel zu sehen, auf Breitbild fehlen oben und unten je ein Viertel.
export const ort = (inhalt, grund) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 1600 1000"><rect width="1600" height="1000" fill="${grund}"/>${inhalt}</svg>`;
// Boden der Arena, 900 × 600 wie die Zeichenfläche. Ohne Grundfarbe bleibt der Rand durchsichtig und die Umgebung scheint durch.
export const feld = (inhalt, grund) => `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="600" viewBox="0 0 900 600">${grund ? `<rect width="900" height="600" fill="${grund}"/>` : ''}${inhalt}</svg>`;
