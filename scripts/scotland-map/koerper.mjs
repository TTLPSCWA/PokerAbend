// Baukörper in derselben Militärperspektive wie die Häuser: Grundriss von oben, Höhe gerade nach oben, Licht von links vorn.
// Jedes Gebäude hat ein eigenes Achsenkreuz: u entlang der Front, v nach hinten, z nach oben. grad dreht die Front zur Straße.
import { hypot } from './rechnen.mjs';
import { unit } from './geometrie.mjs';
const r2 = (v) => (Math.round(v * 100) / 100).toString().replace(/^(-?)0\./, '$1.');
export const pkt = (p) => r2(p[0]) + ' ' + r2(p[1]);
export const poly = (p) => 'M' + p.map(pkt).join('L') + 'z';
export const linie = (p) => 'M' + p.map(pkt).join('L');
export function glatt(p, zu = true) { const n = p.length, g = (i) => (zu ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]); let s = 'M' + pkt(p[0]); for (let i = 0; i < (zu ? n : n - 1); i++) { const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; s += `C${pkt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${pkt([c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6])} ${pkt(c)}`; } return s + (zu ? 'z' : ''); }
export const ton = (hex, f) => { const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return '#' + v.map((c) => Math.max(0, Math.min(255, Math.round(f > 1 ? c + (255 - c) * (f - 1) : c * f))).toString(16).padStart(2, '0')).join(''); };
const SONNE = [...unit([-.62, .3]).map((v) => v * .69), .72];
export const licht = (n) => { const l = hypot(...n); return Math.max(0, Math.min(1, (n[0] * SONNE[0] + n[1] * SONNE[1] + n[2] * SONNE[2]) / l)); };
export const huelle = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), k = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), h = (l) => { const s = []; for (const q of l) { while (s.length > 1 && k(s.at(-2), s.at(-1), q) <= 0) s.pop(); s.push(q); } s.pop(); return s; }; return [...h(p), ...h([...p].reverse())]; };
export const reihe = (n, a, b, f) => Array.from({ length: n }, (_, i) => f(a + (b - a) * (n === 1 ? .5 : i / (n - 1)))).join('');
export function bau(S, x, y, grad = 0) {
  const c = Math.cos(grad * Math.PI / 180), s = Math.sin(grad * Math.PI / 180), P = (u, v, z = 0) => [x + u * c + v * s, y + u * s - v * c - z], L = S.lm, out = [], alle = [], schatten = [];
  const st = ` stroke="${L.linie}" stroke-width="${L.strich}" stroke-linejoin="round"`, WT = L.wandton || [.8, .26], DT = L.dachton || [.8, .3];
  const nw = (nu, nv, nz = 0) => [nu * c + nv * s, nu * s - nv * c, nz]; // Richtung im Grundriss, y zeigt zum Betrachter
  const f = (d, fill, rand = 1) => { out.push(`<path fill="${fill}"${rand ? st : ''} d="${d}"/>`); }, li = (d, w = .5, col = L.linie, x2 = '') => { out.push(`<path fill="none" stroke="${col}" stroke-width="${w}"${x2} d="${d}"/>`); };
  const fl = (pts, farbe, n, art = 'w', rand = 1) => { alle.push(...pts); const T = art === 'w' ? WT : DT; f(poly(pts), ton(farbe, T[0] + T[1] * licht(n)), rand); };
  const seite = s > 0 ? 1 : -1, K = {
    P, f, li, out, L, S, seite,
    schatten(u0, u1, v0, v1, h) { const g = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], w = [h * .55, -h * .1]; schatten.push(huelle([...g, ...g.map((a) => [a[0] + w[0], a[1] + w[1]])])); },
    rundschatten(u, v, r, h) { const g = Array.from({ length: 16 }, (_, i) => { const a = i / 8 * Math.PI, m = P(u, v); return [m[0] + r * Math.cos(a), m[1] + r * Math.sin(a)]; }); schatten.push(huelle([...g, ...g.map((a) => [a[0] + h * .55, a[1] - h * .1])])); },
    // Kasten mit sichtbarer Front und der sichtbaren Schmalseite
    kasten(u0, u1, v0, v1, z0, z1, wand, dach) {
      if (!z0) K.schatten(u0, u1, v0, v1, z1);
      const us = seite > 0 ? u1 : u0; if (Math.abs(s) > .02) fl([P(us, v0, z0), P(us, v1, z0), P(us, v1, z1), P(us, v0, z1)], wand, nw(seite, 0));
      fl([P(u0, v0, z0), P(u1, v0, z0), P(u1, v0, z1), P(u0, v0, z1)], wand, nw(0, -1));
      if (dach) fl([P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], dach, [0, 0, 1], 'd');
    },
    // Dächer: First entlang u, First entlang v, Walm, Zelt
    sattel(u0, u1, v0, v1, z, h, dach, wand, o = .8) { const m = (v0 + v1) / 2, t = (v1 - v0) / 2, k = h * o / t, us = seite > 0 ? u1 : u0; if (t * c > h * .98) fl([P(u0 - o, v1 + o, z - k), P(u1 + o, v1 + o, z - k), P(u1 + o, m, z + h), P(u0 - o, m, z + h)], dach, nw(0, h, t), 'd'); if (wand && Math.abs(s) > .02) fl([P(us, v0, z), P(us, v1, z), P(us, m, z + h)], wand, nw(seite, 0)); fl([P(u0 - o, v0 - o, z - k), P(u1 + o, v0 - o, z - k), P(u1 + o, m, z + h), P(u0 - o, m, z + h)], dach, nw(0, -h, t), 'd'); },
    giebel(u0, u1, v0, v1, z, h, dach, wand, o = .8) { const m = (u0 + u1) / 2, t = (u1 - u0) / 2, k = h * o / t, A = [[u0 - o, -1], [u1 + o, 1]].sort((a, b) => nw(a[1], 0)[1] - nw(b[1], 0)[1]); for (const [u, q] of A) fl([P(u, v0 - o, z - k), P(u, v1 + o, z - k), P(m, v1 + o, z + h), P(m, v0 - o, z + h)], dach, nw(q * h, 0, t), 'd'); fl([P(u0, v0, z), P(u1, v0, z), P(m, v0, z + h)], wand, nw(0, -1)); },
    walm(u0, u1, v0, v1, z, h, dach, o = .8, ein = null) { const m = (v0 + v1) / 2, t = (v1 - v0) / 2, e = ein ?? t, A = P(u0 - o, v0 - o, z), B = P(u1 + o, v0 - o, z), C = P(u1 + o, v1 + o, z), D = P(u0 - o, v1 + o, z), F = P(u0 + e, m, z + h), G = P(u1 - e, m, z + h); const T = [[[C, D, F, G], nw(0, h, t)], [[B, C, G], nw(h, 0, e)], [[D, A, F], nw(-h, 0, e)], [[A, B, G, F], nw(0, -h, t)]]; T.sort((p, q) => p[1][1] - q[1][1]).forEach(([p, n]) => { let a = 0; p.forEach((v, i) => { const w = p[(i + 1) % p.length]; a += v[0] * w[1] - w[0] * v[1]; }); if (a < 0) fl(p, dach, n, 'd'); }); },
    zelt(u0, u1, v0, v1, z, h, dach, o = .8) { K.walm(u0, u1, v0, v1, z, h, dach, o, (u1 - u0) / 2); },
    tonne(u0, u1, v0, v1, z, h, farben, rippen = 0, n = 9) { // Tonnendach entlang v, mit Glasfeldern
      const m = (u0 + u1) / 2, r = (u1 - u0) / 2, Q = (i) => { const a = Math.PI * i / n; return [m - r * Math.cos(a), z + h * Math.sin(a)]; }, T = []; for (let i = 0; i < n; i++) { const [a, za] = Q(i), [b, zb] = Q(i + 1); T.push([[P(a, v0, za), P(b, v0, zb), P(b, v1, zb), P(a, v1, za)], nw((za - zb), 0, (b - a)), i]); }
      for (const [p, nn, i] of T.sort((p, q) => p[1][1] - q[1][1])) fl(p, farben[i % farben.length], nn, 'd', 0);
      const bg = (v) => linie(Array.from({ length: n + 1 }, (_, i) => { const [a, za] = Q(i); return P(a, v, za); })); li(bg(v0) + bg(v1) + linie([P(u0, v0, z), P(u0, v1, z)]) + linie([P(u1, v0, z), P(u1, v1, z)]), L.strich); if (rippen) li(Array.from({ length: rippen }, (_, i) => bg(v0 + (v1 - v0) * (i + 1) / (rippen + 1))).join('') + [2, 4.500, 7].map((i) => { const [a, za] = Q(i); return linie([P(a, v0, za), P(a, v1, za)]); }).join(''), .4, L.rippe); },
    quertonne(u0, u1, v0, v1, z, h, farben, rippen = 0, n = 8) { const m = (v0 + v1) / 2, r = (v1 - v0) / 2, Q = (i) => { const a = Math.PI * i / n; return [m + r * Math.cos(a), z + h * Math.sin(a)]; }; for (let i = 0; i < n; i++) { const [a, za] = Q(i), [b, zb] = Q(i + 1); fl([P(u0, a, za), P(u1, a, za), P(u1, b, zb), P(u0, b, zb)], farben[i % farben.length], nw(0, zb < za ? -(za - zb) : (zb - za), a - b), 'd', 0); } const bg = (u) => linie(Array.from({ length: n + 1 }, (_, i) => { const [a, za] = Q(i); return P(u, a, za); })); li(bg(u0) + bg(u1) + linie([P(u0, v0, z), P(u1, v0, z)]) + linie([P(u0, v1, z), P(u1, v1, z)]), L.strich); if (rippen) li(Array.from({ length: rippen }, (_, i) => bg(u0 + (u1 - u0) * (i + 1) / (rippen + 1))).join('') + [4, 6].map((i) => { const [a, za] = Q(i); return linie([P(u0, a, za), P(u1, a, za)]); }).join(''), .4, L.rippe); },
    // Runde Körper
    rund(u, v, r, z0, z1, wand, dach) { const [cx, cy] = P(u, v); if (!z0) K.rundschatten(u, v, r, z1); alle.push([cx - r, cy - r - z1], [cx + r, cy - r - z1], [cx - r, cy + r - z0], [cx + r, cy + r - z0]); const w = (t) => ton(wand, WT[0] + WT[1] * t), d = (a, b) => { const A = [cx + r * Math.cos(a), cy + r * Math.sin(a)], B = [cx + r * Math.cos(b), cy + r * Math.sin(b)]; return `M${pkt([A[0], A[1] - z0])}A${r} ${r} 0 0 0 ${pkt([B[0], B[1] - z0])}V${r2(B[1] - z1)}A${r} ${r} 0 0 1 ${pkt([A[0], A[1] - z1])}z`; }; for (const [a, b, t] of [[Math.PI, 2.35, .95], [2.35, 1.5, .8], [1.5, .75, .45], [.75, 0, .15]]) f(d(a, b), w(t), 0); li(`M${pkt([cx - r, cy - z1])}V${r2(cy - z0)}A${r} ${r} 0 0 0 ${pkt([cx + r, cy - z0])}V${r2(cy - z1)}`, L.strich); if (dach) out.push(`<circle cx="${r2(cx)}" cy="${r2(cy - z1)}" r="${r}" fill="${ton(dach, DT[0] + DT[1] * .72)}"${st}/>`); },
    aufRund: (u, v, r) => { const [cx, cy] = P(u, v); return (g, z) => { const a = g * Math.PI / 180; return [cx + r * Math.sin(a), cy + r * Math.cos(a) - z]; }; },
    kuppel(u, v, r, z, h, farbe, farbe2, rippen = 6) { const [cx, cy0] = P(u, v), cy = cy0 - z, ob = (dx) => { let m = 0; for (let a = 0; a <= 1.571; a += .05) { const c = r * Math.cos(a), q = c * c - dx * dx; if (q >= 0) m = Math.max(m, h * Math.sin(a) + Math.sqrt(q)); } return m; }, N = 18, o = Array.from({ length: N + 1 }, (_, i) => { const dx = -r * Math.cos(Math.PI * i / N); return [cx + dx, cy - ob(dx)]; }); alle.push([cx - r, cy + r], [cx - r, cy - h], [cx + r, cy - h], [cx, cy - h - r]);
      const form = (von) => `M${pkt([cx + von, cy + Math.sqrt(Math.max(0, r * r - von * von))])}A${r} ${r} 0 0 0 ${pkt([cx + r, cy])}` + 'L' + o.slice().reverse().filter((q) => q[0] >= cx + von * .4).map(pkt).join('L') + 'z'; f(form(-r), farbe, 0); f(form(r * .3), farbe2, 0); f(form(-r), 'none');
      li(Array.from({ length: rippen }, (_, i) => { const p = (-75 + 150 * i / (rippen - 1)) * Math.PI / 180; return linie(Array.from({ length: 9 }, (_, j) => { const a = j / 8 * 1.571; return [cx + r * Math.cos(a) * Math.sin(p), cy + r * Math.cos(a) * Math.cos(p) - h * Math.sin(a)]; })); }).join(''), .4, L.rippe || L.linie); return [cx, cy - h]; },
    kegel(u, v, r, z, h, farbe, farbe2) { const [cx, cy0] = P(u, v), cy = cy0 - z, a = h > r ? Math.asin(r / h) : 0, l = [cx - r * Math.cos(a), cy - r * Math.sin(a)], q = [cx + r * Math.cos(a), cy - r * Math.sin(a)], sp = [cx, cy - h]; alle.push([cx - r, cy + r], sp); f(`M${pkt(l)}A${r} ${r} 0 1 0 ${pkt(q)}L${pkt(sp)}z`, farbe); f(`M${pkt([cx + r * .35, cy + r * .937])}A${r} ${r} 0 0 0 ${pkt(q)}L${pkt(sp)}z`, farbe2, 0); return sp; },
    // Zeichnen auf der Wand: p(s, z) gibt den Punkt auf der Front oder der sichtbaren Schmalseite
    front: (v = 0) => (u, z) => P(u, v, z), flanke: (u0, u1) => (v, z) => P(seite > 0 ? u1 : u0, v, z), sichtbar: Math.abs(s) > .12,
    rest() { return { y: Math.max(y, ...alle.map((a) => a[1])), h: huelle(alle), svg: out.join(''), schatten }; },
  };
  return K;
}
// Formen auf einer Wand
export const feld = (p, s, z, w, h) => poly([p(s, z), p(s + w, z), p(s + w, z + h), p(s, z + h)]);
export const bogen = (p, s, z, w, h) => { const r = w / 2, k = .5523 * r, t = z + h - r, m = s + r; return `M${pkt(p(s, z))}L${pkt(p(s, t))}C${pkt(p(s, t + k))} ${pkt(p(m - k, t + r))} ${pkt(p(m, t + r))}C${pkt(p(m + k, t + r))} ${pkt(p(s + w, t + k))} ${pkt(p(s + w, t))}L${pkt(p(s + w, z))}z`; };
export const scheibe = (p, s, z, r) => { const k = .5523 * r; return `M${pkt(p(s - r, z))}C${pkt(p(s - r, z + k))} ${pkt(p(s - k, z + r))} ${pkt(p(s, z + r))}C${pkt(p(s + k, z + r))} ${pkt(p(s + r, z + k))} ${pkt(p(s + r, z))}C${pkt(p(s + r, z - k))} ${pkt(p(s + k, z - r))} ${pkt(p(s, z - r))}C${pkt(p(s - k, z - r))} ${pkt(p(s - r, z - k))} ${pkt(p(s - r, z))}z`; };
export const strich = (p, ...q) => linie(q.map(([a, b]) => p(a, b)));
