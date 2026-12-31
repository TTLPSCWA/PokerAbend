'use strict';expeditionGame({
  "id": "scheinwerfer-flucht",
  "kind": "spotlight",
  "de": "Scheinwerfer-Flucht",
  "en": "Spotlight Escape",
  "bg": "#15252f",
  "accent": "#EAD18D",
  "tag": "Nachtausgang",
  // Hof, Zaun und Torplatz liegen im Boden (orte/scheinwerfer-flucht-feld.svg). Im Lichtkreis liegt derselbe Boden, warm aufgehellt.
  paint(ctx, g, { S, floor, sprite, alpha, previous }) {
    const mix = (now, old, key) => (old ? old[key] + (now[key] - old[key]) * alpha : now[key]);
    const lights = g.lights.map((l, i) => ({ x: mix(l, previous?.lights?.[i], 'x'), y: mix(l, previous?.lights?.[i], 'y'), radius: l.radius }));
    // Strahl vom Mast am Zaun: nur ein Schleier. Heiß wird es ausschließlich im hellen Kreis.
    lights.forEach((l, i) => {
      const x = 450, y = i ? 592 : 8, a = Math.atan2(l.y - y, l.x - x), d = Math.hypot(l.x - x, l.y - y), side = Math.acos(Math.min(1, l.radius / d));
      ctx.fillStyle = '#f0d98a1c'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(l.x, l.y, l.radius, a + Math.PI + side, a + Math.PI - side); ctx.closePath(); ctx.fill();
    });
    for (const l of lights) {
      // Aufhellen statt überdecken: Fugen, Risse und Gras bleiben im Licht sichtbar.
      ctx.save(); ctx.globalCompositeOperation = 'color-dodge'; ctx.fillStyle = '#a3894a'; ctx.beginPath(); ctx.arc(l.x, l.y, l.radius, 0, Math.PI * 2); ctx.fill();
      ctx.restore(); ctx.strokeStyle = '#fff0b8'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(l.x, l.y, l.radius, 0, Math.PI * 2); ctx.stroke();
    }
    const lamp = sprite('lamp', 60, 44, (c) => {
      c.fillStyle = '#0008'; c.fillRect(14, 14, 36, 26); c.fillStyle = '#7d8a9b'; c.fillRect(8, 8, 32, 26); c.fillStyle = '#a7b3c1'; c.fillRect(8, 8, 32, 7); c.fillStyle = '#4c5868'; c.fillRect(8, 28, 32, 6);
      c.fillStyle = '#fff0b8'; c.fillRect(40, 5, 9, 32);
    });
    lights.forEach((l, i) => { const y = i ? 588 : 12; ctx.save(); ctx.translate(450, y); ctx.rotate(Math.atan2(l.y - y, l.x - 450)); ctx.drawImage(lamp, -24, -21); ctx.restore(); });
    // Schlüssel: im Licht golden, im Dunkeln grau, eigener Fund mit Haken.
    const key = (name, dark, face, shine) => sprite('key-' + name, 66, 44, (c) => {
      const shape = (dy, colour) => { c.strokeStyle = c.fillStyle = colour; c.lineWidth = 6; c.beginPath(); c.arc(18, 20 + dy, 10, 0, Math.PI * 2); c.stroke(); c.fillRect(28, 17 + dy, 30, 6); c.fillRect(44, 20 + dy, 5, 11); c.fillRect(53, 20 + dy, 5, 9); };
      c.globalAlpha = .4; shape(6, '#000'); c.globalAlpha = 1; shape(3, dark); shape(-1, dark); shape(1, dark); shape(0, face); c.strokeStyle = shine; c.lineWidth = 2; c.beginPath(); c.arc(18, 20, 11, Math.PI, Math.PI * 1.6); c.stroke(); c.fillStyle = shine; c.fillRect(29, 17, 28, 2);
    });
    const keys = { lit: key('lit', '#4a2c08', '#ffc93f', '#fff3c4'), dark: key('dark', '#2c3947', '#8492a3', '#a9b5c2'), taken: key('taken', '#1d3a30', '#4d7d68', '#74a78f') };
    const tick = sprite('tick', 30, 30, (c) => { c.fillStyle = '#12291f'; c.beginPath(); c.arc(15, 15, 13, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#a5e3bd'; c.lineWidth = 4; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(9, 15); c.lineTo(14, 20); c.lineTo(22, 10); c.stroke(); });
    for (const k of g.tokens) { ctx.drawImage(k.taken ? keys.taken : k.lit ? keys.lit : keys.dark, k.x - 27, k.y - 20); if (k.taken) ctx.drawImage(tick, k.x - 4, k.y - 34); }
    // Tor: mit genug eigenen Schlüsseln steht es offen, sonst ist es verriegelt.
    const own = g.bodies.find((p) => p.id === S.you?.id), open = !!own && own.keys >= g.keysNeeded, { x, y } = g.exit;
    if (!floor) { ctx.fillStyle = '#35564b'; ctx.beginPath(); ctx.arc(x, y, g.exit.radius, 0, Math.PI * 2); ctx.fill(); }
    const leaf = (cx, cy, w, h) => { ctx.fillStyle = '#0007'; ctx.fillRect(cx + 5, cy + 6, w, h); ctx.fillStyle = '#a9b5c4'; ctx.fillRect(cx, cy, w, h); ctx.fillStyle = '#5c6a7c'; if (w > h) for (let i = 7; i < w; i += 11) ctx.fillRect(cx + i, cy, 4, h); else for (let i = 7; i < h; i += 11) ctx.fillRect(cx, cy + i, w, 4); };
    if (open) { leaf(x + 6, y - 56, 48, 9); leaf(x + 6, y + 50, 48, 9); } else {
      leaf(x + 50, y - 44, 9, 88); ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x + 54, y - 6, 7, Math.PI, 0); ctx.stroke(); ctx.fillStyle = '#e9c46f'; ctx.fillRect(x + 43, y - 6, 22, 18); ctx.fillStyle = '#4a3716'; ctx.fillRect(x + 52, y - 1, 4, 8);
    }
    const word = arenaText(19), sw = Math.max(64, word * 3.1), sh = Math.max(28, word * 1.45), sx = x - Math.max(32, sw - 38), sy = y - 54 - sh; // Das Schild wächst am Handy nach links oben mit der Schrift.
    ctx.fillStyle = '#0007'; ctx.fillRect(sx + 4, sy + 4, sw, sh); ctx.fillStyle = open ? '#2f7d5b' : '#26483c'; ctx.fillRect(sx, sy, sw, sh); ctx.strokeStyle = '#cfe8d8'; ctx.lineWidth = 2; ctx.strokeRect(sx + 2, sy + 2, sw - 4, sh - 4);
    ctx.fillStyle = '#fff'; ctx.font = `bold ${word}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(I18n.content('AUS', 'EXIT'), sx + sw / 2, sy + sh / 2 + 1);
    ctx.strokeStyle = '#dff3e6'; ctx.lineWidth = 6; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(x - 17, y); ctx.lineTo(x + 15, y); ctx.moveTo(x + 3, y - 12); ctx.lineTo(x + 15, y); ctx.lineTo(x + 3, y + 12); ctx.stroke();
    // Eigene Hitze als Ring um die eigene Figur, die Zahl steht in der Kopfzeile.
    if (own?.alive) {
      const old = previous?.bodies.find((p) => p.id === own.id), ox = mix(own, old, 'x'), oy = mix(own, old, 'y'), heat = own.heat / 100;
      ctx.lineCap = 'butt'; ctx.strokeStyle = '#0d1620d9'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(ox, oy, 32, 0, Math.PI * 2); ctx.stroke();
      if (heat > 0) { ctx.strokeStyle = heat < .5 ? '#ffd15c' : heat < .8 ? '#ff9a3d' : '#ff5a45'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(ox, oy, 32, Math.PI / 2, Math.PI / 2 + heat * Math.PI * 2); ctx.stroke(); }
    }
    ctx.lineCap = 'butt'; ctx.lineJoin = 'miter'; ctx.textBaseline = 'alphabetic';
  },
  "brief": [
    "Bleib im Dunkeln kühl, sammle Schlüssel im Licht und entkomme zuerst.",
    "Stay cool in darkness, collect keys in light and escape first."
  ],
  "rules": [
    [
      "Ein wandernder Scheinwerfer beleuchtet die Arena. Alle bewegen sich gleichzeitig mit Pfeiltasten/WASD oder gehaltenen Richtungsknöpfen.",
      "A moving spotlight scans the arena. Everyone moves simultaneously with arrow keys/WASD or held direction buttons."
    ],
    [
      "Im Licht steigt deine Hitze um 55 je Sekunde, im Dunkeln fällt sie um 35. Bei 100 scheidest du aus.",
      "Heat rises by 55 per second in light and cools by 35 per second in darkness. At 100 you are eliminated."
    ],
    [
      "Acht Schlüsselstellen liegen auf dem Lichtweg. Ein Schlüssel lässt sich nur einsammeln, solange er beleuchtet ist. Jede Person kann jede Stelle einmal einsammeln; fremde Funde nehmen dir nichts weg.",
      "Eight key sites lie on the light path. Collect a key only while it is lit. Each person can collect each site once; other players cannot take your keys."
    ],
    [
      "Mit genügend Schlüsseln zum Ausgang rechts laufen. Wer zuerst entkommt, gewinnt; bei exakt gleichzeitiger Ankunft teilen sich die Personen den Sieg. Ohne Flucht bis Zeitablauf gibt es keinen Gewinner.",
      "Reach the exit on the right with enough keys. The first escape wins; arrivals in the same server step share victory. No escape before timeout means no winner."
    ],
    [
      "Standard: zwei Schlüssel. Spielzeit, benötigte Schlüssel, zwei Lichter und schneller werdendes Licht sind einstellbar. Der Server berechnet alles; Pause/Neuladen erhalten die Runde. Aussteigen bricht ohne Wertung ab.",
      "Default: two keys. Time, required keys, two lights and accelerating light are configurable. The server computes everything; pause/reload preserve the round. Leaving aborts without scoring."
    ]
  ]
});
