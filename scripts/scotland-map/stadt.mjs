// Häuserblöcke und Häuser von Aure. Die Blöcke entstehen aus dem Straßennetz: Taxistraßen, die sieben Hauptstraßen, Fluss, Parks und Plätze schneiden sie zu.
import { ST, AVENUES, BRIDGES, ROUTEN, PARKS, BECKEN, KAI, RIVER, sub, add, dot, len, mix, unit, inner, area, mid, clip, inset, cut, minus, tidy, segDist, inside, ufer, fluss, zufall } from './geometrie.mjs';
import { GRUND } from './orte.mjs';
const P = (r, c) => { const p = ST[Math.max(0, Math.min(6, r)) * 7 + Math.max(0, Math.min(6, c))]; return [c < 0 ? 26 : c > 6 ? 1174 : p[0], r < 0 ? 36 : r > 6 ? 894 : p[1]]; };
export const bezirk = ([x, y]) => (x < 385 && y < 345 ? 'alt' : x > 805 && y < 440 ? 'villa' : y < 440 ? 'zentrum' : x > 860 && y > 520 ? 'hafen' : x < 400 ? 'west' : 'sued');
export const ART = { // Zielgröße der Blöcke, halbe Gassenbreite, Tiefe und Breite der Häuser, Höhe, Dachhöhe
  alt: { ziel: 950, gasse: 1.7, tiefe: 9, breite: 8.5, h: [6, 9], dach: 5 }, zentrum: { ziel: 1900, gasse: 2.4, tiefe: 12, breite: 15, h: [9, 12], dach: 3.6 },
  villa: { ziel: 1900, gasse: 2.4, tiefe: 11, breite: 15, h: [6, 7.5], dach: 4 }, west: { ziel: 1700, gasse: 2.2, tiefe: 10.5, breite: 12, h: [8.5, 11], dach: 3.8 },
  sued: { ziel: 1350, gasse: 2, tiefe: 9.5, breite: 9.5, h: [6, 8], dach: 4 }, hafen: { ziel: 2300, gasse: 3, tiefe: 15, breite: 30, h: [7, 9], dach: 4 },
};
const weiter = (g, d) => { const m = mid(g); return g.map((p) => add(p, unit(sub(p, m)), d)); };
const teile = (polys, hole) => polys.flatMap((p) => minus(p, hole));
export function stadt() {
  const R = zufall(4917), zw = (a, b) => a + (b - a) * R(), bloecke = [], reste = [];
  for (let r = -1; r <= 6; r++) for (let c = -1; c <= 6; c++) {
    const q = [P(r, c), P(r, c + 1), P(r + 1, c + 1), P(r + 1, c)], in6 = (v) => v >= 0 && v <= 6, S = 6.6, G = 2.4;
    let teil = [inset(q, [r < 0 ? 0 : in6(c) && in6(c + 1) ? S : G, c + 1 > 6 ? 0 : in6(r) && in6(r + 1) ? S : G, r + 1 > 6 ? 0 : in6(c) && in6(c + 1) ? S : G, c < 0 ? 0 : in6(r) && in6(r + 1) ? S : G])].filter((p) => p.length > 2);
    for (const l of AVENUES) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i]; teil = teil.flatMap((p) => { let drin = 0; for (let t = 0; t <= 1; t += .02) if (inside(mix(a, b, t), p)) drin++; return drin * .02 * len(sub(b, a)) > 14 ? cut(p, a, b, 6.4) : [p]; }); }
    teil = teil.flatMap((p) => { const s = p.map((a) => fluss(a).s); if (Math.min(...s) > KAI || Math.max(...s) < -KAI) return [p]; return [-1, 1].map((seite) => { let o = p; const u = ufer(seite * KAI), xs = p.map((a) => a[0]); u.forEach((a, i) => { if (a[0] < Math.min(...xs) - 8 || a[0] > Math.max(...xs) + 8 || o.length < 3) return; const n = inner(RIVER[Math.max(0, i - 1)], RIVER[Math.min(RIVER.length - 1, i + 1)]); o = clip(o, a, [n[0] * seite, n[1] * seite]); }); return o; }).filter((o) => o.length > 2 && area(o) > 30); });
    for (const p of PARKS) teil = teile(teil, p);
    teil = teile(teil, [[909, 540], [966, 540], [949, 694], [897, 694]]);
    // Grundstücke der Sehenswürdigkeiten: Vielecke, die den Straßen folgen. Daneben bleibt nur eine Gasse frei.
    for (const [k, g] of Object.entries(GRUND)) teil = teile(teil, weiter(g, k === 'gleise' ? 0 : 1.6));
    const teilen = (p, tief = 0) => {
      const m = mid(p), A = ART[bezirk(m)]; if (p.length < 3 || area(p) < A.ziel * 1.25 || tief > 6) { if (p.length > 2) bloecke.push({ p, b: bezirk(m) }); return; }
      let e = 0, L = 0; p.forEach((a, i) => { const l = len(sub(p[(i + 1) % p.length], a)); if (l > L) { L = l; e = i; } });
      const a = p[e], b = p[(e + 1) % p.length], n = inner(a, b), teilt = mix(a, b, zw(.42, .58)); cut(p, teilt, add(teilt, n, 10), A.gasse).forEach((x) => teilen(x, tief + 1));
    };
    teil.forEach((p) => teilen(p));
  }
  const haeuser = [], baeume = [], hoefe = [];
  const nahLinie = (p, d) => ST.some((s) => len(sub(p, s)) < 21) || ROUTEN.some((r) => r.mode === 'taxi' && segDist(p, ST[r.a - 1], ST[r.b - 1]) < d) || AVENUES.some((l) => l.some((a, i) => i && segDist(p, l[i - 1], a) < d));
  const baum = (x, y, r, art = 0) => { if (!nahLinie([x, y], r + 3.5)) baeume.push({ x, y, r, art }); };
  for (const { p, b } of bloecke) {
    const A = ART[b], q = inset(p, 1.3); if (q.length < 3) continue; const F = area(q), breit = 2 * F / q.reduce((s, a, i) => s + len(sub(q[(i + 1) % q.length], a)), 0);
    if (F < 130 || breit < 5) { reste.push(p); if (F > 40) baum(...mid(q), 3); continue; }
    hoefe.push({ p, b });
    const hB = zw(...A.h);
    if (b === 'hafen' && F > 500) { // Speicher: parallele lange Hallen
      let e = 0, L = 0; q.forEach((a, i) => { const l = len(sub(q[(i + 1) % q.length], a)); if (l > L) { L = l; e = i; } });
      const a = q[e], d = unit(sub(q[(e + 1) % q.length], a)), n = inner(a, q[(e + 1) % q.length]), tief = Math.max(...q.map((v) => dot(sub(v, a), n))), z = Math.max(1, Math.round(tief / 17));
      for (let k = 0; k < z; k++) { let s = clip(clip(q, add(a, n, tief * k / z + (k ? 1.2 : 0)), n), add(a, n, tief * (k + 1) / z - (k < z - 1 ? 1.2 : 0)), [-n[0], -n[1]]); if (s.length < 3 || area(s) < 90) continue; const u = s.map((v) => dot(sub(v, a), d)), von = Math.min(...u), bis = Math.max(...u), t0 = tief * k / z + 1, t1 = tief * (k + 1) / z - 1, laenge = Math.max(1, Math.round((bis - von) / 38)); for (let j = 0; j < laenge; j++) { const x0 = von + (bis - von) * j / laenge + .8, x1 = von + (bis - von) * (j + 1) / laenge - .8; let g = clip(clip(s, add(a, d, x0), d), add(a, d, x1), [-d[0], -d[1]]); if (g.length !== 4) { const m = [[x0, t0], [x1, t0], [x1, t1], [x0, t1]].map(([x, y]) => add(add(a, d, x), n, y)); if (m.every((v) => inside(add(v, sub(mid(q), v), .06), q))) g = m; else if (area(g) < 120) continue; } haeuser.push({ p: g, h: hB, rh: 4.2, b, art: 'speicher' }); } }
      continue;
    }
    const innen = inset(q, A.tiefe);
    if (innen.length !== q.length || area(innen) < 60 || breit < A.tiefe * 1.5) { // schmaler oder schiefer Block: in Grundstücke teilen
      const gross = A.breite * A.tiefe * (b === 'zentrum' ? 1.9 : 2.1), haus = (h, t = 0) => { if (h.length < 3 || area(h) < 38) return; const U = h.reduce((s, a, i) => s + len(sub(h[(i + 1) % h.length], a)), 0); if (area(h) / U < 1.75 || (h.length === 3 && area(h) < 90)) { baum(...mid(h), 2.8); return; } if (area(h) > gross * 1.35 && t < 6) { let e1 = 0, L1 = 0; h.forEach((v, i) => { const l = len(sub(h[(i + 1) % h.length], v)); if (l > L1) { L1 = l; e1 = i; } }); const v = h[e1], w = h[(e1 + 1) % h.length], m = mix(v, w, zw(.44, .56)); cut(h, m, add(m, inner(v, w), 10), 0).forEach((x) => haus(x, t + 1)); return; } haeuser.push({ p: b === 'villa' ? inset(h, 1.8) : h, h: hB + zw(-.8, .8), rh: Math.min(A.dach, Math.sqrt(area(h)) * .28), b, art: h.length !== 4 ? 'mansarde' : b === 'zentrum' && R() < .3 ? 'flach' : 'walm' }); };
      haus(q);
      continue;
    }
    q.forEach((a, i) => {
      const c = q[(i + 1) % q.length], a2 = innen[i], c2 = innen[(i + 1) % q.length], L = len(sub(c, a)), z = Math.max(1, Math.round(L / (A.breite * zw(.9, 1.15)))); let vor = 0;
      for (let k = 0; k < z; k++) { const t0 = vor, t1 = k === z - 1 ? 1 : (k + 1) / z + zw(-.12, .12) / z; vor = t1; let g = [mix(a, c, t0), mix(a, c, t1), mix(a2, c2, t1), mix(a2, c2, t0)];
        if (b === 'villa') { g = inset(g, [0, 2.4, 0, 2.4]); if (g.length !== 4 || area(g) < 50) { baum(...mid(g.length > 2 ? g : q), 3); continue; } haeuser.push({ p: g, h: hB + zw(-.6, .8), rh: A.dach, b, art: 'walm' }); continue; }
        if (b === 'sued' && R() < .1 && z > 2 && k && k < z - 1) { baum(...mid(g), 3.4); continue; }
        haeuser.push({ p: g, h: hB + zw(-1, 1) * (b === 'alt' ? 1.6 : .7), rh: A.dach * zw(.9, 1.1), b, art: b === 'zentrum' && R() < .35 ? 'flach' : 'sattel', ecke: k === 0 || k === z - 1 }); }
    });
    const hof = inset(innen, 3); if (hof.length > 2 && area(hof) > 60) { const n = Math.min(b === 'villa' ? 9 : 5, Math.floor(area(hof) / (b === 'villa' ? 55 : 95)) + 1); for (let k = 0; k < n; k++) { const v = hof[Math.floor(R() * hof.length)], m = mid(hof); baum(...mix(v, m, zw(.1, .8)), zw(2.3, 3.4)); } }
  }
  // Splitter aus schiefen Blockecken werden Garten, spitzwinklige Häuser bekommen ein umlaufendes Dach
  const gut = haeuser.filter((h) => { const n = h.p.length, U = h.p.reduce((s, a, i) => s + len(sub(h.p[(i + 1) % n], a)), 0), spitz = h.p.some((a, i) => dot(unit(sub(h.p[(i + 1) % n], a)), unit(sub(h.p[(i + n - 1) % n], a))) > .62), kurz = Math.min(...h.p.map((a, i) => len(sub(h.p[(i + 1) % n], a)))); if (area(h.p) / U < (h.b === 'alt' ? 1.5 : 1.65)) { if (area(h.p) > 24) baum(...mid(h.p), 2.6); return false; } if (n === 4 && (spitz || kurz < 3.4)) h.art = 'mansarde'; return true; });
  haeuser.length = 0; haeuser.push(...gut);
  // Uferbäume in Reihe, mit Lücken an Brücken und Anlegern
  for (const s of [-1, 1]) { const u = ufer(s * 45.5); let w = 0; for (let i = 1; i < u.length; i++) { const l = len(sub(u[i], u[i - 1])); while (w < l) { const [x, y] = mix(u[i - 1], u[i], w / l); if (x > 30 && x < 1170 && !(s > 0 && x > 825 && x < 1010) && !BRIDGES.some(([a, c]) => segDist([x, y], a, c) < 9)) baum(x, y, 2.6, 1); w += 9.5; } w -= l; } }
  // Allee im Stadtpark
  for (const s of [-9.5, 9.5]) for (let t = 0; t < 1; t += .031) { const a = [870, 160], c = [1220, 330], n = inner(a, c), p = add(mix(a, c, t), n, s); if (inside(p, PARKS[1])) baum(...p, 3.2, 1); }
  return { bloecke, hoefe, reste, haeuser, baeume, BECKEN, tidy };
}
if (process.argv[1]?.endsWith('stadt.mjs')) { const s = stadt(); console.log('Blöcke', s.bloecke.length, 'Häuser', s.haeuser.length, 'Bäume', s.baeume.length, Object.fromEntries(Object.keys(ART).map((k) => [k, s.haeuser.filter((h) => h.b === k).length]))); }
