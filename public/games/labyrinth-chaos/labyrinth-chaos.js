'use strict';expeditionGame({
  "id": "labyrinth-chaos",
  "kind": "maze",
  "de": "Labyrinth-Chaos",
  "en": "Maze Chaos",
  "bg": "#172f38",
  "accent": "#B9DDDC",
  "tag": "Das Wandwerk",
  // Pflaster und Außenmauer liegen im Boden (orte/labyrinth-chaos-feld.svg). Die Innenmauern hängen von Feldgröße und Wandwechsel ab.
  // Nach einem Wechsel fährt die neue Mauer kurz hoch und die alte hinterlässt ihre Schiene. Kommende Wechsel zeigt das Bild nicht.
  paint: (() => {
    let level = '', phase = null, open = new Set(), before = null, changed = 0;
    return (ctx, g, { S, floor, now, alpha, previous }) => {
      const { cols, rows } = g, cw = 900 / cols, ch = 600 / rows, id = `${g.runId}:${g.stage}`;
      if (id !== level) { level = id; phase = g.wallPhase; open = new Set(g.passages); before = null; }
      else if (g.wallPhase !== phase) { phase = g.wallPhase; before = open; open = new Set(g.passages); changed = now; }
      const age = before ? now - changed : 1e4, still = motionOff(), rise = still ? 1 : Math.min(1, age / 180), fresh = before && age < 900;
      if (!floor) { ctx.fillStyle = '#3d4e53'; ctx.fillRect(0, 0, 900, 600); }
      // Ziel: helles Tor unten rechts
      const gx = 900 - cw, gy = 600 - ch, s = Math.min(cw, ch);
      ctx.fillStyle = '#2f7d5b'; ctx.fillRect(gx + 5, gy + 5, cw - 12, ch - 12); ctx.fillStyle = '#4fa37a'; ctx.fillRect(gx + 11, gy + 11, cw - 24, ch - 24);
      ctx.strokeStyle = '#f4f0d8'; ctx.lineWidth = Math.max(4, s * .085); ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); { const a = gx + cw / 2 - 1, b = gy + ch / 2 - 1, r = s * .2; ctx.moveTo(a - r, b + r); ctx.lineTo(a + r, b - r); ctx.moveTo(a - r * .45, b - r); ctx.lineTo(a + r, b - r); ctx.lineTo(a + r, b + r * .45); } ctx.stroke();
      // Mauern sammeln: fest, gerade geschlossen, gerade geöffnet
      const solid = [], rising = [], gone = [], t = Math.max(6, Math.min(11, s * .13)), deep = t * .9;
      const add = (key, x, y, w, h) => { if (open.has(key)) { if (fresh && !before.has(key)) gone.push([x, y, w, h]); } else (fresh && before.has(key) ? rising : solid).push([x, y, w, h]); };
      for (let i = 0; i < cols * rows; i++) {
        const x = i % cols, y = Math.floor(i / cols);
        if (x < cols - 1) add(`${i}:${i + 1}`, (x + 1) * cw - t / 2, y * ch - t / 2, t, ch + t);
        if (y < rows - 1) add(`${i}:${i + cols}`, x * cw - t / 2, (y + 1) * ch - t / 2, cw + t, t);
      }
      const fill = (list, colour, dx, dy, extra = 0) => { if (!list.length) return; ctx.fillStyle = colour; ctx.beginPath(); for (const [x, y, w, h] of list) ctx.rect(x + dx, y + dy, w, h + extra); ctx.fill(); };
      fill(gone, '#1f2b30', 0, 0); for (const [x, y, w, h] of gone) { ctx.fillStyle = '#8c9ca1'; if (w > h) ctx.fillRect(x, y + h / 2 - 1.5, w, 3); else ctx.fillRect(x + w / 2 - 1.5, y, 3, h); }
      ctx.save(); ctx.beginPath(); ctx.rect(5, 5, 890, 590); ctx.clip();
      fill(solid, '#141d21', deep * .9, deep * 1.5); fill(rising, '#141d21', deep * .9 * rise, deep * 1.5 * rise);
      const lift = deep * .5, blocks = (list, k, top, front) => { fill(list, front, 0, -lift * k, (deep + lift) * k); fill(list, top, 0, -lift * k); };
      blocks(solid, 1, '#d6cfb6', '#80795f'); blocks(rising, rise, '#f3cf7a', '#94702c');
      // Fugen in der Mauerkrone
      ctx.strokeStyle = '#a49c80'; ctx.lineWidth = 1.5; ctx.beginPath(); for (const [x, y, w, h] of solid) { if (w > h) { ctx.moveTo(x + w * .36, y - lift + 1); ctx.lineTo(x + w * .36, y - lift + h - 1); ctx.moveTo(x + w * .7, y - lift + 1); ctx.lineTo(x + w * .7, y - lift + h - 1); } else { ctx.moveTo(x + 1, y - lift + h * .34); ctx.lineTo(x + w - 1, y - lift + h * .34); ctx.moveTo(x + 1, y - lift + h * .68); ctx.lineTo(x + w - 1, y - lift + h * .68); } } ctx.stroke();
      ctx.restore();
      // Unter jeder Figur ein heller Fuß, damit sie auf dem Pflaster nicht untergeht. Eigene Figur mit breitem Ring.
      for (const p of [...g.bodies].sort((a, b) => (a.id === S.you?.id) - (b.id === S.you?.id))) {
        const old = previous?.bodies.find((b) => b.id === p.id) || p, x = old.x + (p.x - old.x) * alpha, y = old.y + (p.y - old.y) * alpha + 8, me = p.id === S.you?.id, r = me ? 18 : 15;
        ctx.fillStyle = '#0e1619'; ctx.beginPath(); ctx.arc(x, y, r + 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = me ? '#fff' : '#93a3a6'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    };
  })(),
  "brief": [
    "Wechselnde Wände, wachsende Irrgärten – erreiche den Ausgang vor den anderen.",
    "Changing walls and growing mazes: race to the exit across several courses."
  ],
  "rules": [
    [
      "Alle laufen gleichzeitig durch dasselbe zufällige Labyrinth. Start oben links, Ausgang unten rechts. Antippen benachbarter Felder oder Pfeiltasten/WASD bzw. Richtungsknöpfe halten.",
      "Everyone races through the same random maze. Start at the top left; exit at the bottom right. Tap adjacent cells or hold arrow keys/WASD or the direction buttons."
    ],
    [
      "In regelmäßigen Abständen öffnen und schließen einzelne Wände. Ein durchgehender Grundweg bleibt immer offen: Jeder Zustand ist lösbar, niemand wird von einer Wand eingeschlossen.",
      "Individual walls open and close regularly. A connected base route always stays open: every state is solvable and a changing wall cannot trap a player."
    ],
    [
      "Wer zuerst herauskommt, bekommt am meisten Punkte: Spielerzahl × 100, danach je 100 weniger. Exakt gleichzeitige Ankünfte teilen denselben Rang; nicht Angekommene bekommen null.",
      "First escape scores the most: player count × 100, then 100 fewer per rank. Exact simultaneous arrivals share a rank; unfinished players score zero."
    ],
    [
      "Es gibt 2–5 Durchgänge, Standard drei. Das erste Feld ist 11×7, jedes weitere wird um zwei Zeilen und Spalten größer. Zwischen Durchgängen liegt eine kurze gemeinsame Pause.",
      "There are 2–5 courses, default three. The first maze is 11×7; each next course adds two rows and columns. A short shared break separates courses."
    ],
    [
      "Durchgangszeit und Wandwechsel sind einstellbar. Nach allen Durchgängen gewinnt die höchste Gesamtpunktzahl; Gleichstände teilen den Sieg.",
      "Course duration and wall-change time are configurable. Highest total after all courses wins; ties share victory."
    ],
    [
      "Der Server prüft jeden Wegschritt und jede Wand. Zoom vergrößert nur die Darstellung. Pause/Neuladen erhalten den laufenden Durchgang; Aussteigen bricht ohne Wertung ab.",
      "The server checks every step and wall. Zoom affects only display. Pause/reload preserve the current course; leaving aborts without scoring."
    ]
  ]
});
