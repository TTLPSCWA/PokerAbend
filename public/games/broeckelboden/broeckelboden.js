'use strict';
{
// Platten auf Pfeilern über dem Schacht (orte/broeckelboden.svg). Oberseite, Vorderkante und Risse liegen hier, weil jede Platte ihren Zustand wechselt.
const CALM = matchMedia('(prefers-reduced-motion: reduce)'), DROP = 320;
let run = null, seen = null;
const falling = new Map(); // Feldnummer -> Beginn des Absturzes, nur Darstellung
const poly = (c, points, fill) => { c.fillStyle = fill; c.beginPath(); points.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.fill(); };
const EDGES = [[[4, 2], [30, 1], [57, 3], [58, 30], [57, 50], [32, 52], [3, 50], [2, 26]], [[2, 4], [24, 2], [55, 1], [58, 22], [58, 51], [28, 51], [4, 52], [1, 30]], [[3, 1], [38, 2], [58, 4], [57, 28], [58, 49], [36, 52], [2, 51], [3, 24]], [[5, 3], [26, 1], [56, 2], [58, 26], [55, 51], [30, 50], [3, 52], [1, 28]]];
const slab = (variant, top, front, detail) => (c) => {
  const edge = EDGES[variant], low = [edge[7], edge[3], edge[4], edge[5], edge[6]];
  poly(c, [...low.slice(0, 2), ...low.slice(2).map(([x, y]) => [x, y + 8])], front); // Vorderkante
  poly(c, edge, top); detail(c, edge);
};
const lit = (colour) => (c, edge) => poly(c, [edge[0], edge[1], [edge[1][0] + 4, 14], [14, 24], edge[7]], colour);
const moss = (c, variant) => { c.fillStyle = '#668257'; c.beginPath(); if (variant === 1) { c.ellipse(46, 43, 10, 6, -.3, 0, Math.PI * 2); c.ellipse(34, 46, 5, 3, 0, 0, Math.PI * 2); } else if (variant === 2) c.ellipse(12, 40, 6, 9, .3, 0, Math.PI * 2); c.fill(); };
const crack = (c, lines, width) => { c.strokeStyle = '#2e241c'; c.lineWidth = width; c.lineJoin = 'round'; for (const line of lines) { c.beginPath(); line.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); } };
const MAIN_CRACK = [[10, 3], [33, 22], [18, 38], [44, 50]], MORE_CRACKS = [[33, 22], [55, 15]], LAST_CRACKS = [[18, 38], [3, 33]];
function paint(ctx, g, S, { sprite, now }) {
  const { tile, cols } = g.arena, size = 60;
  if (g.runId !== run) { run = g.runId; seen = g.tiles; falling.clear(); }
  if (seen !== g.tiles) { if (!prefs.calm && !CALM.matches) g.tiles.forEach((time, i) => { if (time === -1 && seen[i] !== -1) falling.set(i, now); }); seen = g.tiles; }
  const whole = [0, 1, 2, 3].map((v) => sprite('whole' + v, size, size, slab(v, ['#7f917f', '#869784', '#788b7b', '#82927d'][v], '#4b5a50', (c, edge) => { lit('#91a28e')(c, edge); moss(c, v); })));
  const cracked = [0, 1, 2, 3].map((v) => sprite('cracked' + v, size, size, slab(v, '#c08f4c', '#74502a', (c, edge) => { lit('#cfa15f')(c, edge); crack(c, [MAIN_CRACK], 4); })));
  const breaking = [0, 1, 2, 3].map((v) => sprite('breaking' + v, size, size, slab(v, '#ab5236', '#5f2a1c', (c, edge) => { lit('#bd6446')(c, edge); crack(c, [MAIN_CRACK, MORE_CRACKS, LAST_CRACKS, [[44, 50], [56, 40]]], 5); })));
  const pillar = sprite('pillar', size, 34, (c) => { poly(c, [[4, 0], [56, 0], [50, 22], [42, 18], [32, 32], [22, 20], [11, 26]], '#2f3f42'); poly(c, [[40, 0], [56, 0], [50, 22], [42, 18]], '#243235'); });
  const variant = (i) => { const x = i % cols, y = Math.floor(i / cols); return (x * 7 + y * 5 + x * y % 3) % 4; };
  // Erst die Tiefe: Pfeiler unter dem Rand einer Lücke und stürzende Platten, danach alles, worauf man stehen kann.
  g.tiles.forEach((time, i) => {
    if (time !== -1) return;
    const x = i % cols * tile, y = Math.floor(i / cols) * tile, k = (now - falling.get(i)) / DROP;
    if (i >= cols && g.tiles[i - cols] !== -1) ctx.drawImage(pillar, x, y - 2);
    if (k < 1) { const s = 1 - k * .7; ctx.save(); ctx.globalAlpha = (1 - k) * .8; ctx.translate(x + 30, y + 30 + k * 14); ctx.rotate((i % 2 ? 1 : -1) * k * .5); ctx.drawImage(breaking[variant(i)], -30 * s, -30 * s, 60 * s, 60 * s); ctx.restore(); } else falling.delete(i);
  });
  g.tiles.forEach((time, i) => {
    if (time === -1) return;
    const soon = time > 0 && time - g.elapsed < 400;
    ctx.drawImage((time > 0 ? soon ? breaking : cracked : whole)[variant(i)], i % cols * tile, Math.floor(i / cols) * tile + (soon ? 2 : 0));
  });
}
realtimeGame({paint,"id":"broeckelboden","name":"Bröckelboden","tag":"Bröckelnde Wege",get hint() { return I18n.content("Bleib in Bewegung. Bröckelnde Felder verschwinden kurz nach dem Betreten.", "Keep moving. Crumbling tiles vanish shortly after you step on them."); },"short":["Alle bewegen sich gleichzeitig. Betretene Felder zerbrechen nach 0,9 Sekunden.","Wer auf einem Loch steht, scheidet aus. Ab 18 Sekunden verschwindet der Rand schrittweise.","Der letzte Überlebende gewinnt; bei Zeitablauf teilen sich die Überlebenden den Sieg. Pro überstandenem Platz gibt es 100 Punkte.","Der Host kann Sprünge über Lücken und zufällige Startlöcher einschalten."],"intro":[["Ablauf","Alle bewegen sich gleichzeitig. Betretene Felder zerbrechen nach 0,9 Sekunden."],["Mitmachen","Wer auf einem Loch steht, scheidet aus. Ab 18 Sekunden verschwindet der Rand schrittweise."],["Wertung","Der letzte Überlebende gewinnt; bei Zeitablauf teilen sich die Überlebenden den Sieg. Pro überstandenem Platz gibt es 100 Punkte."]]});
}
