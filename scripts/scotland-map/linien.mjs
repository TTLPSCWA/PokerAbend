// Führung der 138 Verbindungen auf dem Stadtplan. Start, Ziel und Verkehrsmittel kommen unverändert vom Server (games/scotland-yard/map.js).
import { ROUTEN, ST, ORTE, bez, sub, add, dot, len, mix, unit, lineDist } from './geometrie.mjs';
const F = (n) => Math.round(n * 10) / 10;
const fein = (l, s = 3) => { const o = [l[0]]; let rest = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = len(sub(b, a)); for (let t = s - rest; t <= L; t += s) o.push(mix(a, b, t / L)); rest = (rest + L) % s; } o.push(l.at(-1)); return o; };
// Bögen in drei Durchgängen verbessern: Jede Bus- und U-Bahn-Linie sucht den Bogen, der am wenigsten auf anderen Linien, fremden Stationen und Sehenswürdigkeiten liegt.
function verbessern() {
  const N = ROUTEN.map((e) => ({ ...e, l: fein(e.l, 6) })), Z = 16, raster = new Map(), schl = (p) => Math.floor(p[0] / Z) * 1000 + Math.floor(p[1] / Z);
  const richt = (l, i) => unit(sub(l[Math.min(l.length - 1, i + 1)], l[Math.max(0, i - 1)])), rein = (e) => e.l.forEach((p, i) => { const k = schl(p); (raster.get(k) || raster.set(k, []).get(k)).push([p, richt(e.l, i), e.nr]); }), raus = (e) => { for (const [k, v] of raster) raster.set(k, v.filter((x) => x[2] !== e.nr)); };
  N.forEach(rein); const kasten = Object.values(ORTE).map((o) => o.frei);
  const last = (e, l) => { let k = 0; l.forEach((p, i) => { if (ST.some((s) => Math.abs(s[0] - p[0]) < 25 && len(sub(s, p)) < 25)) return; const d = richt(l, i); let voll = 0; for (const x of [-Z, 0, Z]) for (const y of [-Z, 0, Z]) for (const [q, r] of raster.get(schl([p[0] + x, p[1] + y])) || []) { const v = sub(q, p), a = Math.abs(dot(v, [-d[1], d[0]])); if (len(v) < 12 && a < 9 && Math.abs(dot(r, d)) > .9) voll = Math.max(voll, a < 5 ? 1 : .55); } k += voll * 7; for (const [a, b, c, f] of kasten) if (p[0] > a && p[0] < c && p[1] > b && p[1] < f) k += 9; if (p[0] < 24 || p[0] > 1176 || p[1] < 24 || p[1] > 896) k += 40; }); return k; };
  for (let r = 0; r < 3; r++) for (const e of N) { if (e.mode !== 'bus' && e.mode !== 'underground') continue; raus(e); const a = ST[e.a - 1], b = ST[e.b - 1], d = sub(b, a), L = len(d), n = [-d[1] / L, d[0] / L]; let best = null;
    for (let o1 = -110; o1 <= 110; o1 += e.mode === 'bus' ? 4 : 9) for (const o2 of e.mode === 'bus' ? [o1, o1 * .5, o1 * 1.5] : Array.from({ length: 23 }, (_, i) => -110 + i * 10)) { const c1 = add(mix(a, b, .3), n, o1), c2 = add(mix(a, b, .7), n, o2), l = fein(bez(a, c1, c2, b), 6); let k = (Math.abs(o1) + Math.abs(o2)) * .28 + Math.abs(o1 - o2) * .12; if (best && k >= best.k) continue; const f = Math.min(...ST.map((s, i) => (i + 1 === e.a || i + 1 === e.b ? 99 : lineDist(s, l)))); k += Math.max(0, 31 - f) * 30; if (best && k >= best.k) continue; k += last(e, l); if (!best || k < best.k) best = { k, l, d: `M${a}C${c1.map(F)} ${c2.map(F)} ${b}` }; }
    e.l = best.l; e.d = best.d; rein(e); }
  return N.map((e) => ({ ...e, l: fein(e.l) }));
}
export const LINIEN = verbessern();
