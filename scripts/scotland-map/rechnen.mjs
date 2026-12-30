// Länge und dritte Potenz, auf jedem Rechner gleich. Math.hypot und ** dürfen je nach Node-Version und Betriebssystem in der letzten Stelle abweichen.
// Kippt dadurch eine Schnittkante, stehen danach andere Häuser im Plan. Genau festgelegt sind +, -, *, / und Math.sqrt.
// Produkt mit seinem Rundungsrest (Dekker), damit die dritte Potenz auf die letzte Stelle stimmt.
const teile = (a) => { const c = 134217729 * a, h = c - (c - a); return [h, a - h]; };
const mal = (a, b) => { const p = a * b, [h, l] = teile(a), [m, k] = teile(b); return [p, l * k - (p - h * m - l * m - h * k)]; };
export function hoch3(v) { const [p, r] = mal(v, v), [q, s] = mal(p, v); return q + (s + r * v); }
// Länge auf den größten Wert bezogen, Summe nach Kahan.
export function hypot(...werte) {
  const max = Math.max(...werte.map(Math.abs)); let summe = 0, rest = 0;
  if (max === 0) return 0;
  for (const v of werte) { const n = Math.abs(v) / max, y = n * n - rest, neu = summe + y; rest = (neu - summe) - y; summe = neu; }
  return Math.sqrt(summe) * max;
}
