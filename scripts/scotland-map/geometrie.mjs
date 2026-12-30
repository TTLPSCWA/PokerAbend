// Grundriss der Stadt Aure für den Stadtplan von Scotland Yard: Stationen, Straßen, Fluss, Parks und Plätze der Sehenswürdigkeiten.
// Die Stationen liegen wie im Client (layout in public/games/scotland-yard/scotland-yard.js), die Verbindungen kommen vom Server.
import { hoch3, hypot } from './rechnen.mjs';
import { CITY } from '../../games/scotland-yard/map.js';
export const W = 1200, H = 920, EDGES = CITY.edges;
export const ST = [[105,120],[240,80],[415,110],[560,75],[760,115],[960,75],[1090,130],[85,250],[270,225],[410,275],[570,210],[735,255],[920,225],[1120,275],[140,370],[300,360],[455,410],[615,350],[805,375],[975,360],[1110,410],[80,490],[260,485],[410,520],[575,475],[760,500],[935,495],[1120,530],[150,600],[315,575],[495,625],[645,575],[820,625],[980,590],[1110,635],[85,720],[270,690],[430,740],[590,700],[740,735],[925,700],[1120,755],[150,835],[320,825],[480,855],[640,820],[800,855],[980,830],[1115,860]];
export const AVENUES = [[[-10,180],[180,160],[340,290],[520,285],[680,160],[870,160],[1220,330]],[[40,35],[180,170],[170,300],[375,537],[360,690],[185,920]],[[490,-10],[515,170],[680,350],[660,545],[870,740],[940,940]],[[820,-20],[715,210],[833,338],[1000,465],[1060,720],[1240,800]],[[-20,730],[180,765],[335,730],[580,780],[920,775],[1220,900]],[[-20,535],[160,467],[354,530],[520,550],[750,688],[940,660],[1230,700]],[[80,40],[310,45],[670,40],[920,45],[1150,190]]];
export const BRIDGES = [[[87,319],[262,419]],[[533,393],[601,523]],[[962,491],[979,578]]];
// ---- kleine Geometrie
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1], len = (a) => hypot(...a), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; }, inner = (a, b) => { const d = unit(sub(b, a)); return [-d[1], d[0]]; };
export const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
export const mid = (p) => p.reduce((s, a) => add(s, a, 1 / p.length), [0, 0]);
export function clip(poly, p, n) { const o = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], da = dot(sub(a, p), n), db = dot(sub(b, p), n); if (da >= 0) o.push(a); if ((da > 0 && db < 0) || (da < 0 && db > 0)) o.push(mix(a, b, da / (da - db))); }); return tidy(o); }
export const tidy = (p) => p.filter((a, i) => len(sub(a, p[(i + 1) % p.length])) > .4);
export const inset = (poly, d) => poly.reduce((q, a, i) => { const b = poly[(i + 1) % poly.length], n = inner(a, b), k = Array.isArray(d) ? d[i] : d; return q.length > 2 ? clip(q, add(a, n, k), n) : q; }, poly);
export const cut = (poly, a, b, gap) => { const n = inner(a, b), m = [-n[0], -n[1]]; return [clip(poly, add(a, n, gap), n), clip(poly, add(a, m, gap), m)].filter((q) => q.length > 2 && area(q) > 1); };
export const minus = (poly, hole) => { const out = []; let rest = poly; for (let i = 0; i < hole.length && rest.length > 2; i++) { const a = hole[i], b = hole[(i + 1) % hole.length], n = inner(a, b), o = clip(rest, a, [-n[0], -n[1]]); if (o.length > 2 && area(o) > 1) out.push(o); rest = clip(rest, a, n); } return out; };
export const inside = (p, poly) => { let c = false; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }); return c; };
export const segDist = (p, a, b) => { const d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / (dot(d, d) || 1))); return len(sub(p, add(a, d, t))); };
export const lineDist = (p, l) => { let m = 1e9; for (let i = 1; i < l.length; i++) m = Math.min(m, segDist(p, l[i - 1], l[i])); return m; };
export const bez = (a, b, c, d, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map((k) => hoch3(u) * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + hoch3(t) * d[k]); });
export function zufall(s) { let x = s; return () => { x = (x * 48271) % 2147483647; return x / 2147483647; }; }
// ---- Fluss und Parks, genau der heutige Verlauf
export const RIVER = [...bez([-50,412],[180,295],[280,480],[472,455]), ...bez([472,455],[664,430],[666,375],[816,486]).slice(1), ...bez([816,486],[966,597],[989,601],[1260,532]).slice(1)];
export const HALF = 39, KAI = 50;
export function fluss(p) { let best = null; for (let i = 1; i < RIVER.length; i++) { const a = RIVER[i - 1], b = RIVER[i], d = sub(b, a), t = Math.max(0, Math.min(1, dot(sub(p, a), d) / dot(d, d))), q = add(a, d, t), l = len(sub(p, q)); if (!best || l < best.l) best = { l, q, n: inner(a, b), i, t }; } best.s = dot(sub(p, best.q), best.n) >= 0 ? best.l : -best.l; return best; } // s > 0: Südufer
export const ufer = (off) => RIVER.map((p, i) => { const n = inner(RIVER[Math.max(0, i - 1)], RIVER[Math.min(RIVER.length - 1, i + 1)]); return add(p, n, off); });
const q = (a, b, c, n = 7) => Array.from({ length: n }, (_, i) => { const t = (i + 1) / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1]]; });
export const PARKS = [
  [[324,130], ...q([324,130],[370,93],[457,149]), [494,220], ...q([494,220],[437,250],[346,222])],
  [[860,92], ...q([860,92],[985,137],[1055,179], 4), [1002,293], [864,264], [822,185]],
  [[345,629],[446,583],[540,675],[500,785],[364,775]],
  [[67,551],[163,517],[236,569],[209,672],[100,661]],
];
// Sehenswürdigkeiten: Mitte der Front, Drehung der Front (Grad, rechts tiefer = positiv) und das Rechteck, dem die Linien ausweichen.
export const ORTE = {
  gericht: { x: 160, y: 86, grad: -14, frei: [128, 44, 196, 92] }, bahnhof: { x: 608, y: 180, grad: -4, frei: [578, 118, 642, 184] }, museum: { x: 714, y: 330, grad: 5, frei: [674, 284, 754, 334] },
  halle: { x: 847, y: 596, grad: 27, frei: [826, 570, 872, 608] }, kran: { x: 1006, y: 643, grad: 6, frei: [992, 606, 1024, 646] }, palmenhaus: { x: 371, y: 196, grad: -5, frei: [339, 150, 403, 200] },
  altburg: { x: 228, y: 318, grad: -10, frei: [200, 262, 256, 330] }, rathaus: { x: 518, y: 342, grad: -6, frei: [494, 292, 544, 348] }, theater: { x: 551, y: 694, grad: 0, frei: [533, 652, 569, 696] }, kirche: { x: 712, y: 828, grad: 12, frei: [698, 786, 736, 832] },
  wasserturm: { x: 142, y: 746, grad: 0, frei: [133, 716, 151, 748] }, gasometer: { x: 1008, y: 790, grad: 0, frei: [990, 744, 1026, 792] }, pavillon: { x: 905, y: 203, grad: 0, frei: [896, 180, 914, 204] }, sternwarte: { x: 142, y: 654, grad: 4, frei: [130, 630, 156, 658] },
};
const imOrt = (p, rand = 4) => Object.values(ORTE).some(({ frei: [a, b, c, d] }) => p[0] > a - rand && p[0] < c + rand && p[1] > b - rand && p[1] < d + rand);
// Hafenbecken am Osthafen: Die Fähren halten an Station 41.
export const BECKEN = [[919, 548], [956, 548], [938, 684], [907, 684]];
// ---- Linienführung: gleiche Verbindungen wie der Server, Bögen so gewählt, dass keine Linie eine fremde Station berührt
const quad = (a, c, b, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; });
const frei = (l, e) => Math.min(...ST.map((p, i) => (i + 1 === e.a || i + 1 === e.b ? 99 : lineDist(p, l))));
const F = (n) => Math.round(n * 10) / 10;
const gelegt = []; // schon gezogene Linien: Neue Bögen halten Abstand, wo sie sonst übereinander lägen
const doppelt = (l) => { let n = 0; for (let i = 2; i < l.length - 2; i++) { const p = l[i], d = unit(sub(l[i + 1], l[i - 1])); if (gelegt.some((g) => g.some((q, j) => j && j < g.length - 1 && hypot(q[0] - p[0], q[1] - p[1]) < 14 && Math.abs(dot(unit(sub(g[j + 1], g[j - 1])), d)) > .94 && Math.abs(dot(sub(q, p), [-d[1], d[0]])) < 9.5))) n++; } return n; };
const RANG = { taxi: 0, bus: 1, underground: 2, ferry: 3 };
export const ROUTEN = EDGES.map((e, nr) => ({ ...e, nr })).sort((a, b) => RANG[a.mode] - RANG[b.mode]).map((e) => {
  const a = ST[e.a - 1], b = ST[e.b - 1], d = sub(b, a), L = len(d), n = [-d[1] / L, d[0] / L];
  if (e.mode === 'taxi') { const c = add(mix(a, b, .5), n, 5); const l = quad(a, c, b); gelegt.push(l); return { ...e, d: `M${a}Q${c.map(F)} ${b}`, l }; }
  if (e.mode === 'ferry') { // Fähren folgen dem Fluss
    const k = `${e.a}-${e.b}`, off = { '15-25': 6, '25-41': -4, '15-41': -20 }[k], u = ufer(off), i0 = fluss(a).i + 1, i1 = fluss(e.b === 41 ? [905, 540] : b).i - 1, via = u.slice(i0 + 1, i1 - (e.b === 41 ? 0 : 1)).filter((_, i) => i % 3 === 0), hafen = e.b === 41 ? (k === '15-41' ? [[934, 548], [938, 590], [930, 650]] : [[920, 562], [925, 600], [919, 650]]) : [], pts = [a, ...via, ...hafen, b];
    let s = `M${a}`; for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; s += `C${add(p1, sub(p2, p0), 1 / 6).map(F)} ${add(p2, sub(p3, p1), -1 / 6).map(F)} ${p2.map(F)}`; } return { ...e, d: s, l: pts };
  }
  let best = null; const min = e.mode === 'bus' ? 32 : 30;
  for (let o1 = -150; o1 <= 150; o1 += 5) for (const o2 of e.mode === 'bus' ? [o1] : Array.from({ length: 25 }, (_, i) => -120 + i * 10)) {
    const c1 = add(mix(a, b, .3), n, o1), c2 = add(mix(a, b, .7), n, o2), l = bez(a, c1, c2, b), f = frei(l, e), cost = Math.abs(o1) + Math.abs(o2) + Math.abs(o1 - o2) * .3 + Math.max(0, min - f) * 60 + (Math.abs(o1) < 6 ? 8 : 0) + l.filter((p) => imOrt(p)).length * 60; if (best && cost >= best.cost) continue; const teuer = cost + doppelt(l) * 14;
    if (!best || teuer < best.cost) best = { cost: teuer, f, l, d: `M${a}C${c1.map(F)} ${c2.map(F)} ${b}` };
  }
  gelegt.push(best.l); return { ...e, d: best.d, l: best.l };
}).sort((a, b) => a.nr - b.nr);
export const abstand = (e) => frei(e.l, e);
