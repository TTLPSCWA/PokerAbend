// Zeichnet die Stadt Aure als reine Vektorgrafik. Aufruf über bauen.mjs.
// Klein und schnell wird die Datei durch Zusammenfassen: Flächen gleicher Farbe, die sich nicht verdecken, landen in einem gemeinsamen Pfad.
// Die Reihenfolge von hinten nach vorn bleibt dabei erhalten (Ebenen), Koordinaten sind ganze Zahlen im Fünffachmaßstab.
import { hypot } from './rechnen.mjs';
import { W, H, ST, AVENUES, BRIDGES, ROUTEN, BECKEN, RIVER, HALF, KAI, sub, add, len, mix, unit, inner, area, inset, fluss, zufall, inside, lineDist, ufer } from './geometrie.mjs';
import { stadt } from './stadt.mjs';
import { STIL as S } from './stil.mjs';
import { orte, GRUND } from './orte.mjs';
import { parks } from './parks.mjs';
import { ton, licht, linie, poly, pkt } from './koerper.mjs';
// Wasser im Hafenbecken: Die Ecke unten rechts liegt unter der Brücke von 34 nach 41
const HAFEN = [...BECKEN.slice(0, 2), [939.8, 670.4], [933, 684], BECKEN[3]];
const M5 = 5, g5 = (v) => Math.round(v * M5), zahl = (a) => a.map((v, i) => (i && v >= 0 ? ' ' : '') + v).join('');
// Teilpfade relativ aneinanderhängen
const kette = (polys, zu = true) => { let o = [0, 0], s = ''; for (const p of polys) { const q = p.map(([x, y]) => [g5(x), g5(y)]), d = []; let v = o; for (const a of q) { d.push(a[0] - v[0], a[1] - v[1]); v = a; } s += 'm' + zahl(d) + (zu ? 'z' : ''); o = zu ? q[0] : v; } return s; };
const ueberlappt = (a, b) => { const T = .3; if (a.x1 - T <= b.x0 || b.x1 - T <= a.x0 || a.y1 - T <= b.y0 || b.y1 - T <= a.y0) return false; for (const [p, q] of [[a.p, b.p], [b.p, a.p]]) for (let i = 0; i < p.length; i++) { const u = p[i], v = p[(i + 1) % p.length], l = hypot(v[0] - u[0], v[1] - u[1]); if (l < 1e-6) continue; const n = [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]; let pm = -1e9, pn = 1e9, qm = -1e9, qn = 1e9; for (const z of p) { const d = z[0] * n[0] + z[1] * n[1]; pm = Math.max(pm, d); pn = Math.min(pn, d); } for (const z of q) { const d = z[0] * n[0] + z[1] * n[1]; qm = Math.max(qm, d); qn = Math.min(qn, d); } if (pm - T <= qn || qm - T <= pn) return false; } return true; };
function malen() { // liefert Boden (Text) und Dinge (einzelne Flächen von hinten nach vorn)
  const welt = stadt(), R = zufall(77), zw = (a, b) => a + (b - a) * R(), boden = [], plaetze = orte(S), garten = parks(S);
  const flach = (d, fill, x = '') => boden.push(`<path fill="${fill}"${x} d="${d}"/>`), zug = (d, stroke, w, x = '') => boden.push(`<path fill="none" stroke="${stroke}" stroke-width="${w}"${x} d="${d}"/>`);
  flach(`M0 0h${W}v${H}H0z`, S.strasse);
  const hof = {}; for (const { p, b } of welt.hoefe) (hof[S.hof[b] || S.hof.alle] ??= []).push(p); for (const p of welt.reste) if (area(p) / p.reduce((s, a, i) => s + len(sub(p[(i + 1) % p.length], a)), 0) > 2.2) (hof[S.gruen] ??= []).push(p);
  const V = { gericht: 'alle', museum: 'alle', rathaus: 'alle', bahnhof: 'alle', altburg: 'sued', theater: 'sued', kirche: 'sued', wasserturm: 'sued', gasometer: 'hafen', kran: 'hafen', halle: 'hafen' }; // Grundstücke bekommen denselben Boden wie die Blöcke daneben
  const EIGEN = { museum: S.boden.rasen, gericht: S.boden.rasen, rathaus: S.boden.platz, bahnhof: S.boden.platz, halle: S.kai, kran: S.kai };
  for (const [k, v] of Object.entries(V)) (hof[EIGEN[k] || S.hof[v] || S.hof.alle] ??= []).push(GRUND[k]);
  for (const [f, l] of Object.entries(hof)) boden.push(`<path class="v" fill="${f}" stroke="${S.kante}" stroke-width="2.5" d="${kette(l)}"/>`);
  // Fluss, Kaimauern, Hafenbecken
  const r = linie(RIVER); zug(r, S.kai, KAI * 2); zug(r, S.mauer, HALF * 2 + 4); flach(poly([[910, 560], [966, 560], [948, 693], [898, 693]]), S.kai); flach(poly([[917, 560], [958, 560], [942, 672], [934, 686], [905, 686]]), S.mauer);
  boden.push(garten.boden);
  zug(AVENUES.map((l) => linie(l)).join(''), S.strasse, 9, ' stroke-linejoin="round"'); zug(ROUTEN.filter((e) => e.mode === 'taxi').map((e) => e.d).join(''), S.strasse, 11);
  for (const o of Object.values(plaetze)) if (o.boden && o.name !== 'halle') boden.push(o.boden);
  zug(ROUTEN.filter((e) => e.mode === 'taxi').map((e) => e.d).join(''), S.strasse, 9); // Straßen laufen über die Ränder der Vorplätze hinweg
  flach('M855 89h15v6h-15z', S.strasse); // Spitze der Parkhecke zwischen Station 5 und 6
  zug(r, S.mauer, HALF * 2 + 4); // Die Kaimauer läuft auch dort durch, wo eine Straße das Ufer berührt
  zug(r, S.wasser, HALF * 2); flach(poly(HAFEN), S.wasser);
  { const d = []; for (let i = 0; i < S.wellen; i++) { const t = zw(1, RIVER.length - 2), a = RIVER[Math.floor(t)], b = RIVER[Math.floor(t) + 1], m = add(mix(a, b, t % 1), inner(a, b), zw(-34, 34)), u = unit(sub(b, a)), l = zw(4, 11), n = [-u[1], u[0]]; d.push([add(m, u, -l / 2), add(add(m, u, -l / 6), n, -.9), add(add(m, u, l / 6), n, .5), add(m, u, l / 2)]); } boden.push(`<path class="v" fill="none" stroke="${S.welle}" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round" d="${kette(d, false)}"/>`); }
  // Brücken: erst alle Schatten und Bögen, dann alle Brüstungen, zuletzt alle Fahrbahnen. So gehen sie an Kreuzungen und am Ufer ohne Kante in die Straße über.
  const unten = [], bruestung = [], bahn = [];
  // Beide Seiten einer Brücke reichen genau bis zum Ufer, auch wenn sie es schräg trifft
  const nass = (p) => Math.abs(fluss(p).s) < HALF + 1 || inside(p, HAFEN), seite = (mitte, p, d) => { if (nass(add(mitte, d, 3))) return p; let t = 0; if (nass(p)) while (t < 40 && nass(add(p, d, t))) t += .5; else while (t > -40 && !nass(add(p, d, t))) t -= .5; return Math.abs(t) < 40 ? add(p, d, t) : p; };
  const bruecke = (a0, b0, w, art) => { const d = unit(sub(b0, a0)), n = [-d[1], d[0]], a = add(a0, d, -7), b = add(b0, d, 7), L = len(sub(b0, a0)), q = (p, k) => add(p, n, k * w / 2), P = (l, fill, x = '') => `<path fill="${fill}"${x} d="${poly(l)}"/>`, rand = (k) => [seite(a0, q(a0, k), [-d[0], -d[1]]), seite(b0, q(b0, k), d)], r1 = rand(-1), r3 = rand(1);
    unten.push(P([r1[0], r1[1], add(r3[1], [2.5, 4], .8), add(r3[0], [2.5, 4])], S.bschatten));
    if (Math.abs(d[0]) > .25) { const k = n[1] > 0 ? 1 : -1, [u, v] = k > 0 ? r3 : r1, z = Math.max(2, Math.round(len(sub(v, u)) / 15)); let bg = ''; for (let i = 0; i < z; i++) { const p = mix(u, v, (i + .18) / z), r2 = mix(u, v, (i + .82) / z); bg += `M${pkt([p[0], p[1] + 4.6])}Q${pkt([(p[0] + r2[0]) / 2, (p[1] + r2[1]) / 2 - 1.5])} ${pkt([r2[0], r2[1] + 4.6])}z`; } unten.push(P([u, v, add(v, [0, 4.4]), add(u, [0, 4.4])], S.bstein), `<path fill="${S.bbogen}" d="${bg}"/>`); }
    bruestung.push(`<path fill="none" stroke="${S.bkante}" stroke-width="1.1" d="${linie(r1) + linie(r3)}"/>`);
    bahn.push(P([q(a, -.92), q(b, -.92), q(b, .92), q(a, .92)], S.strasse) + P([mix(r1[0], r3[0], .04), mix(r1[1], r3[1], .04), mix(r3[1], r1[1], .04), mix(r3[0], r1[0], .04)], S.strasse));
    if (art === 'eisen') bahn.push(`<path fill="none" stroke="${S.bkante}" stroke-width=".6" d="${Array.from({ length: Math.round(L / 6) }, (_, i) => { const z = Math.round(L / 6); const p = add(a0, d, i * L / z), r2 = add(p, d, L / z); return len(sub(r2, ST[24])) < 13 ? '' : linie([q(p, -1), q(r2, 1)]) + linie([q(p, 1), q(r2, -1)]); }).join('')}"/>`); };
  const ueber = (l) => { const s = []; let an = null, vor = null; for (let i = 1; i < l.length; i++) for (let t = 0; t <= 1; t += .02) { const p = mix(l[i - 1], l[i], t), w = Math.abs(fluss(p).s) < HALF + 3 && p[0] > 4 && p[0] < 1196 || inside(p, inset(HAFEN, -.01)); if (w && !an) an = p; if (!w && an) { if (len(sub(vor, an)) > 8) s.push([an, vor]); an = null; } vor = p; } if (an && len(sub(vor, an)) > 8) s.push([an, vor]); return s; };
  const br = [...ROUTEN.filter((e) => e.mode === 'taxi').map((e) => e.l), ...AVENUES.filter((_, i) => i !== 1)].flatMap(ueber).map((b) => [...b, 10]);
  [...[[[150, 372], [277, 428]], [BRIDGES[1][0], [572, 468]]].map(([a, b]) => { const s = ueber([a, b])[0]; return s && [...s, 7, 'eisen']; }).filter(Boolean), ...br].sort((a, b) => a[0][1] - b[0][1]).filter(([a, b]) => ![[555, 484, 24], [1106, 527, 18]].some(([x, y, d]) => len(sub(mix(a, b, .5), [x, y])) < d)).forEach((b) => bruecke(...b));
  // Mauer, Bögen und Schatten der Brücken sind nur über dem Wasser zu sehen und enden so genau an der Kaimauer
  boden.push(`<clipPath id="w"><path d="${poly([...ufer(HALF), ...ufer(-HALF).reverse()])}"/><path d="${poly(HAFEN)}"/></clipPath><g clip-path="url(#w)">${unten.join('')}</g>`);
  // Brückenköpfe an Station 25 und 28: Dort tritt die Kaimauer ins Wasser vor. Der Bogen beginnt und endet auf der Uferlinie, damit die Mauer ohne Absatz weiterläuft.
  const am = (x, seite, tief = 2) => { const l = ufer(seite * (HALF + tief)), i = l.findIndex((p, k) => k && p[0] >= x), t = (x - l[i - 1][0]) / (l[i][0] - l[i - 1][0]); return mix(l[i - 1], l[i], t); };
  const koepfe = [{ von: 517, bis: 609, seite: 1, bogen: 'C532 485 545 483 550 471Q574 455 598 464', land: [[612, 481], [616, 492], [560, 496], [550, 501], [512, 501]] }, { von: 1090, bis: 1147, seite: -1, bogen: 'C1099 530 1099 544 1118 544S1137 524 1140 522', land: [am(1144, -1, 6), am(1120, -1, 6), am(1088, -1, 6)] }].map((k) => ({ ...k, d: `M${pkt(am(k.von, k.seite))}${k.bogen}L${pkt(am(k.bis, k.seite))}` }));
  zug(koepfe.map((k) => k.d).join(''), S.mauer, 4, ' stroke-linejoin="round"'); boden.push(...bruestung);
  flach(koepfe.map((k) => `${k.d}L${k.land.map(pkt).join(' ')}z`).join(''), S.strasse); boden.push(...bahn);
  boden.push(plaetze.halle.boden); // liegt über Kai und Wasser
  flach('M112 372q8-16 30-15t32 11q6 10-12 16t-32 1q-16-4-18-13z', S.mauer); flach('M114 370q8-14 29-13t29 11q5 8-11 13t-30 1q-15-4-17-12z', S.park);
  for (const [x, y, q] of [[118, 366, 3], [124, 361, 3.4], [168, 370, 3.2], [162, 375, 2.8], [121, 377, 2.8], [156, 362, 3]]) garten.baeume.push({ x, y, r: q });
  // Schatten nach rechts, unter allen Häusern und Sehenswürdigkeiten
  boden.push(`<path class="v" fill="${S.schatten}" d="${kette([...welt.haeuser.map((h) => { const s = [h.h * .55, -h.h * .1], l = h.p.length, i = h.p.reduce((m, a, j) => (a[0] > h.p[m][0] ? j : m), 0), a = h.p[(i + l - 1) % l], b = h.p[i], c = h.p[(i + 1) % l]; return [a, add(a, s), add(b, s), add(c, s), c]; }), ...Object.values(plaetze).flatMap((o) => o.schatten)])}"/>`);
  // ---- Dinge von hinten nach vorn
  const dinge = [], prim = [], stufen = (n) => Math.round(licht(n) * 8) / 8;
  const F = (p, fill, art = 'v') => { if (area(p) > .4) prim.push({ p, art, fill }); };
  const nah = (p, d) => ST.some((s) => len(sub(p, s)) < 21) || ROUTEN.some((e) => e.mode === 'taxi' && lineDist(p, e.l) < d) || AVENUES.some((l) => lineDist(p, l) < d - 1);
  const baeume = [...welt.baeume, ...garten.baeume, ...Object.values(plaetze).flatMap((o) => o.baeume.filter((b) => !nah([b.x, b.y], b.r + 4)))].filter((b) => !Object.entries(GRUND).some(([k, g]) => !Object.values(plaetze).some((o) => o.baeume.includes(b)) && k !== 'gleise' && inside([b.x, b.y], g)));
  for (const h of welt.haeuser) dinge.push({ y: Math.max(...h.p.map((a) => a[1])), z: () => haus(h) });
  for (const b of baeume) dinge.push({ y: b.y, z: () => baum(b) });
  for (const o of Object.values(plaetze)) dinge.push({ y: o.y, z: () => prim.push({ p: o.h, art: 'ort', svg: o.svg }) });
  const kreis = (x, y, r2) => Array.from({ length: 8 }, (_, i) => [x + r2 * Math.cos(i * Math.PI / 4), y + r2 * Math.sin(i * Math.PI / 4)]);
  function baum(b) { const f = S.baum[Math.floor(R() * S.baum.length)], q = Math.round(b.r * 2.5) / 2.5, x = b.x, y = b.y - b.r * .6, pt = (r2, c, X = x, Y = y) => prim.push({ p: kreis(X, Y, r2), c: [X, Y], art: 'b' + Math.round(r2 * 2 * M5), w: r2 * 2 * M5, fill: c });
    pt(q + S.strich * .8, S.baumrand); pt(q, f[0]); pt(q * .55, f[1], x - b.r * .3, y - b.r * .3); }
  function haus(h) {
    const B = S.bau[h.b], dach = B.dach[Math.floor(R() * B.dach.length)], wand = B.wand[Math.floor(R() * B.wand.length)], hh = h.h * S.hoch, rh = h.rh * S.hoch, p = h.p, l = p.length, hoch = (a, z) => [a[0], a[1] - z], D = (q, n) => F(q, ton(dach, S.dachton[0] + S.dachton[1] * stufen(n)), 's'), Wd = (q, n) => F(q, ton(wand, S.wandton[0] + S.wandton[1] * stufen(n)));
    p.forEach((a, i) => { const b = p[(i + 1) % l], n = inner(a, b); if (-n[1] < .08) return; Wd([a, b, hoch(b, hh), hoch(a, hh)], [-n[0], -n[1], 0]);
      const L0 = len(sub(b, a)); if (-n[1] > .7 && L0 > 5) { const et = Math.max(1, Math.floor((hh - 1.6) / 3.2)), [u, v] = a[0] < b[0] ? [a, b] : [b, a]; for (let s = 0; s < et; s++) { const y = (s + .62) * (hh / et) - .2, q1 = add(mix(u, v, 1.3 / L0), [0, -y]), q2 = add(mix(u, v, 1 - 1 / L0), [0, -y]); R(); prim.push({ p: [add(q1, [0, .85]), add(q2, [0, .85]), add(q2, [0, -.85]), add(q1, [0, -.85])], l: [q1, q2], art: 'f' }); } } });
    if (l !== 4 || h.art === 'flach' || h.art === 'mansarde') { const q = p.map((a) => hoch(a, hh)), U = p.reduce((s, a, i) => s + len(sub(p[(i + 1) % l], a)), 0), t = h.art === 'flach' ? 1.5 : Math.min(3.6, area(p) / U * 1.050), i2 = inset(p, t);
      if (h.art === 'flach') { D(q, [0, 0, 1]); if (i2.length > 2) F(i2.map((a) => hoch(a, hh)), ton(dach, S.dachton[0] + S.dachton[1] * .5)); return; }
      if (i2.length !== l) { D(q, [0, 0, 1]); return; } const z = hh + rh * .9, o = i2.map((a) => hoch(a, z)); p.map((a, i) => ({ n: inner(a, p[(i + 1) % l]), q: [q[i], q[(i + 1) % l], o[(i + 1) % l], o[i]] })).sort((x, y) => y.n[1] - x.n[1]).forEach((x) => D(x.q, [-x.n[0] * (z - hh), -x.n[1] * (z - hh), t])); D(o, [0, 0, 1]); return; }
    const quer = h.art === 'walm' || h.art === 'speicher' ? len(sub(p[1], p[0])) < len(sub(p[2], p[1])) : B.giebel && !h.ecke, q = quer ? [p[1], p[2], p[3], p[0]] : p, [a, b, b2, a2] = q, ein = h.art === 'walm' ? Math.min(.36, len(sub(a2, a)) * .42 / len(sub(b, a))) : 0, m1 = mix(a, a2, .5), m2 = mix(b, b2, .5), f1 = hoch(mix(m1, m2, ein), hh + rh), f2 = hoch(mix(m2, m1, ein), hh + rh), n = inner(a, b), t = len(sub(a2, a)) / 2, g = unit(sub(b, a));
    const A = hoch(a, hh), B1 = hoch(b, hh), A2 = hoch(a2, hh), B2 = hoch(b2, hh), T = [[[A, B1, f2, f1], [-n[0] * rh, -n[1] * rh, t]], [[B2, A2, f1, f2], [n[0] * rh, n[1] * rh, t]]];
    if (ein) T.push([[B1, B2, f2], [g[0] * rh, g[1] * rh, t]], [[A2, A, f1], [-g[0] * rh, -g[1] * rh, t]]); else for (const [x, y, z, s] of [[B1, B2, f2, 1], [A2, A, f1, -1]]) if (g[1] * s > .1) Wd([x, y, z], [g[0] * s, g[1] * s, 0]);
    T.sort((x, y) => x[1][1] - y[1][1]).forEach(([q3, nn]) => D(q3, nn));
  }
  dinge.sort((a, b) => a.y - b.y).forEach((d) => d.z());
  const oben = [];
  oben.push(`<path fill="${S.papier}" fill-rule="evenodd" d="M0 0h${W}v${H}H0zM18 18v884h1164V18z"/><path fill="none" stroke="${S.rahmen}" stroke-width="1.5" d="M12 12h1176v896H12z"/><path fill="none" stroke="${S.rahmen}" stroke-width=".7" d="M18 18h1164v884H18z"/><circle cx="1146" cy="56" r="19" fill="${S.papier}" stroke="${S.rahmen}"/><path fill="${S.rahmen}" d="M1146 33l4 23h-8z"/><path fill="${S.papier}" stroke="${S.rahmen}" stroke-width=".8" d="M1146 79l4-23h-8z"/>`);
  return { boden: boden.join(''), prim, oben: oben.join('') };
}
export function karte() {
  const { boden, prim: P, oben } = malen(), css = new Map(), klasse = (art, wert) => { const s = art + wert; if (!css.has(s)) css.set(s, { n: 'c' + css.size.toString(36), art, wert }); return css.get(s).n; };
  // Ebenen: jede Fläche kommt in die niedrigste Ebene über allem, was sie verdeckt
  const raster = new Map(), Z = 20, ebenen = [];
  P.forEach((q, i) => { q.x0 = Math.min(...q.p.map((a) => a[0])); q.x1 = Math.max(...q.p.map((a) => a[0])); q.y0 = Math.min(...q.p.map((a) => a[1])); q.y1 = Math.max(...q.p.map((a) => a[1])); let e = -1; const zellen = []; for (let x = Math.floor(q.x0 / Z); x <= q.x1 / Z; x++) for (let y = Math.floor(q.y0 / Z); y <= q.y1 / Z; y++) zellen.push(x * 1000 + y); const kand = new Set(); for (const z of zellen) for (const j of raster.get(z) || []) kand.add(j); for (const j of kand) if (P[j].e > e && ueberlappt(q, P[j])) e = P[j].e; q.e = e + 1; for (const z of zellen) (raster.get(z) || raster.set(z, []).get(z)).push(i);
    const L = (ebenen[q.e] ??= { orte: [], m: new Map() }); if (q.art === 'ort') { L.orte.push(q.svg); return; } const c = q.fill ? klasse(q.art[0] === 'b' ? 'stroke' : 'fill', q.fill) : '', key = q.art + '|' + c; (L.m.get(key) || L.m.set(key, []).get(key)).push(q); });
  const nahe = (a, b) => Math.floor(a.y0 / 30) - Math.floor(b.y0 / 30) || a.x0 - b.x0;
  const dinge = ebenen.map((L) => [...L.m].map(([key, l]) => { const [art, c] = key.split('|'); l.sort(nahe); if (art[0] === 'b') return `<path class="b ${c}" stroke-width="${art.slice(1)}" d="${l.reduce((s, q) => { const x = g5(q.c[0]), y = g5(q.c[1]); s.d += (s.d ? 'm' : 'M') + zahl(s.o ? [x - s.o[0], y - s.o[1]] : [x, y]) + 'h0'; s.o = [x, y]; return s; }, { d: '' }).d}"/>`; if (art === 'f') return `<path class="${art}" d="${kette(l.map((q) => q.l), false)}"/>`; return `<path class="${c}${art === 's' ? ' s' : ''}" d="${kette(l.map((q) => q.p))}"/>`; }).join('')
    + (L.orte.length ? `</g>${L.orte.join('')}<g class="v">` : '')).join('');
  const regeln = `.v{transform:scale(.2)}.b{fill:none;stroke-linecap:round}.s{stroke-width:${S.strich * M5};stroke-linejoin:round}.f{fill:none;stroke-width:8.5;stroke-dasharray:5.5 7.5}${[...css.values()].map((c) => `.${c.n}{${c.art}:${c.wert}}`).join('')}.s{stroke:${S.linie}}.f{stroke:${S.fenster}}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><style>${regeln}</style><g>${boden}<g class="v">${dinge}</g>${oben}</g></svg>`.replace(/<g class="v"><\/g>/g, '');
}
