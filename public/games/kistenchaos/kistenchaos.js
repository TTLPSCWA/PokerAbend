'use strict';
challengeGame({
  "id": "kistenchaos",
  "name": "Kistenchaos",
  "en": "Crate Chaos",
  "kind": "crates",
  "bauart": "C",
  "bg": "#34434b",
  "accent": "#e1b475",
  "tag": "Frachthof",
  // Beton und Schrammbord liegen im Boden (orte/kistenchaos-feld.svg). Fugen, Betonblöcke, Ziele und Kisten hängen von der Spielerzahl ab.
  paint: (() => {
    let run = null, facing = new Map();
    return (ctx, g, { S, floor, sprite, alpha, previous }) => {
      if (g.runId !== run) { run = g.runId; facing = new Map(); }
      const { cols, rows } = g, cw = 900 / cols, ch = 600 / rows, colours = ['#f4c95b', '#5fc8ee', '#ef8196', '#9bdb8d', '#bc9af4', '#ffa86b', '#75ddc1', '#e8e1c8'];
      const index = (id) => g.bodies.findIndex((p) => p.id === id), colour = (id) => colours[index(id) % colours.length], at = (cell) => [cell % cols * cw, Math.floor(cell / cols) * ch];
      if (!floor) { ctx.fillStyle = '#727c7d'; ctx.fillRect(0, 0, 900, 600); }
      // Fugen und Betonblöcke ändern sich in einer Runde nicht: einmal malen, danach kopieren.
      ctx.drawImage(sprite(`yard-${g.runId}`, 900, 600, (c) => {
        c.strokeStyle = '#59636566'; c.lineWidth = 2; c.beginPath(); for (let i = 1; i < cols; i++) { c.moveTo(i * cw, 8); c.lineTo(i * cw, 592); } for (let i = 1; i < rows; i++) { c.moveTo(8, i * ch); c.lineTo(892, i * ch); } c.stroke();
        const front = Math.min(16, ch * .24), blocks = g.walls.map(at);
        c.fillStyle = '#0005'; for (const [x, y] of blocks) c.fillRect(x + 12, y + 10, cw, ch);
        for (const [x, y] of blocks) {
          c.fillStyle = '#39454a'; c.fillRect(x + 2, y + ch - front - 2, cw - 4, front); c.fillStyle = '#a9b2b0'; c.fillRect(x + 2, y + 2, cw - 4, ch - front - 4); c.fillStyle = '#c9d0cc'; c.fillRect(x + 2, y + 2, cw - 4, 4); c.fillRect(x + 2, y + 2, 4, ch - front - 4);
          c.strokeStyle = '#8b9593'; c.lineWidth = 2; c.strokeRect(x + 12, y + 9, cw - 24, ch - front - 20); c.fillStyle = '#5a6568'; c.fillRect(x + cw / 2 - 11, y + (ch - front) / 2 - 2, 22, 5);
          const w = (cw - 4) / 4; for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#33393b' : '#e0ab3c'; c.fillRect(x + 2 + i * w, y + ch - front - 2, w, front * .55); }
        }
      }), 0, 0);
      const w = Math.min(cw - 14, ch * 1.7), h = Math.min(ch - 6, cw - 10), small = Math.min(Math.max(26, arenaText(22)), ch * .42, h * .42);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      // Ziele: aufgemalte Ecken und Nummer in der Farbe des Besitzers
      for (const goal of g.goals) {
        const [x, y] = at(goal.cell), tall = Math.min(ch - 10, h + 12), a = x + 7, b = y + (ch - tall) / 2, r = x + cw - 7, d = b + tall, l = Math.min(20, ch * .3), taken = g.crates.some((c) => c.cell === goal.cell);
        ctx.fillStyle = '#2f383a'; ctx.fillRect(a - 3, b - 3, r - a + 6, d - b + 6); ctx.fillStyle = '#4d585b'; ctx.fillRect(a, b, r - a, d - b);
        ctx.strokeStyle = colour(goal.owner); ctx.lineWidth = Math.min(7, ch * .13); ctx.beginPath();
        for (const [u, v, su, sv] of [[a + 4, b + 4, 1, 1], [r - 4, b + 4, -1, 1], [a + 4, d - 4, 1, -1], [r - 4, d - 4, -1, -1]]) { ctx.moveTo(u + su * l, v); ctx.lineTo(u, v); ctx.lineTo(u, v + sv * l); }
        ctx.stroke();
        if (!taken) { ctx.fillStyle = colour(goal.owner); ctx.font = `bold ${Math.min(34, ch * .56)}px system-ui`; ctx.fillText(String(index(goal.owner) + 1), x + cw / 2, y + ch / 2 + 1); }
      }
      // Kisten: Bretterdeckel mit Vorderseite, Schild mit Nummer in der Farbe des Besitzers
      const front = h * .22, crate = sprite(`crate-${rows}`, Math.ceil(w) + 12, Math.ceil(h) + 12, (c) => {
        const top = h - front; c.fillStyle = '#0006'; c.fillRect(9, 9, w, h); c.fillStyle = '#6d4727'; c.fillRect(0, top - 1, w, front + 1); c.fillStyle = '#55361d'; c.fillRect(0, h - 3, w, 3); for (let i = 1; i < 4; i++) c.fillRect(i * w / 4 - 1, top, 2, front);
        for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#c08d54' : '#cc9a60'; c.fillRect(0, i * top / 4, w, top / 4); c.fillStyle = '#8d6235'; c.fillRect(0, (i + 1) * top / 4 - 1.5, w, 1.5); }
        const f = Math.max(4, h * .1); c.fillStyle = '#a97a45'; c.fillRect(0, 0, f, top); c.fillRect(w - f, 0, f, top); c.fillStyle = '#e3b87e'; c.fillRect(0, 0, w, 2.5); c.fillRect(0, 0, 2.5, top);
        c.fillStyle = '#4e3a26'; for (const [u, v] of [[f / 2, 6], [w - f / 2, 6], [f / 2, top - 6], [w - f / 2, top - 6]]) c.fillRect(u - 1.5, v - 1.5, 3, 3);
      });
      for (const c of g.crates) {
        const [x1, y1] = at(c.cell), old = previous?.crates?.find((o) => o.id === c.id), [x0, y0] = old ? at(old.cell) : [x1, y1], near = Math.abs(x1 - x0) < cw * 1.5 && Math.abs(y1 - y0) < ch * 1.5, k = near ? alpha : 1;
        const x = x0 + (x1 - x0) * k + (cw - w) / 2, y = y0 + (y1 - y0) * k + (ch - h) / 2, top = h - front, pw = w * .62, ph = top * .78, px = x + (w - pw) / 2, py = y + (top - ph) / 2;
        ctx.drawImage(crate, x, y);
        ctx.fillStyle = '#22292b'; ctx.fillRect(px - 2, py - 2, pw + 4, ph + 4); ctx.fillStyle = colour(c.owner); ctx.fillRect(px, py, pw, ph);
        ctx.fillStyle = '#1a2224'; ctx.font = `bold ${small}px system-ui`; ctx.fillText(String(index(c.owner) + 1), x + w / 2 - (c.locked ? pw * .2 : 0), py + ph / 2 + 1);
        if (c.locked) { const m = Math.min(ph * .3, pw * .16), u = x + w / 2 + pw * .2, v = py + ph / 2; ctx.strokeStyle = '#1a2224'; ctx.lineWidth = Math.max(3, m * .5); ctx.beginPath(); ctx.moveTo(u - m, v); ctx.lineTo(u - m * .2, v + m * .8); ctx.lineTo(u + m, v - m * .8); ctx.stroke(); ctx.strokeStyle = '#f7f3e4'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3); }
      }
      // Arbeiter von oben in Laufrichtung: Schultern in Spielerfarbe, Arme nach vorn. Der Baukasten setzt den Helm mit der Nummer darauf.
      const size = Math.min(1, ch / 48);
      for (const p of g.bodies) {
        const old = previous?.bodies.find((b) => b.id === p.id) || p, x = old.x + (p.x - old.x) * alpha, y = old.y + (p.y - old.y) * alpha, me = p.id === S.you?.id;
        if (p.x !== old.x || p.y !== old.y) facing.set(p.id, Math.atan2(p.y - old.y, p.x - old.x)); else if (!facing.has(p.id)) facing.set(p.id, p.x > 450 ? Math.PI : 0);
        const figure = (colour, edge) => {
          ctx.strokeStyle = edge; ctx.lineCap = 'round'; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(2, -15); ctx.lineTo(20, -11); ctx.moveTo(2, 15); ctx.lineTo(20, 11); ctx.stroke();
          ctx.fillStyle = edge; ctx.beginPath(); ctx.ellipse(-1, 0, 13, 24, 0, 0, Math.PI * 2); ctx.fill(); if (!colour) return;
          ctx.strokeStyle = colour; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(2, -15); ctx.lineTo(16, -11.5); ctx.moveTo(2, 15); ctx.lineTo(16, 11.5); ctx.stroke(); ctx.fillStyle = colour; ctx.beginPath(); ctx.ellipse(-1, 0, 9.5, 20.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#f0c9a0'; ctx.beginPath(); ctx.arc(21, -11, 4, 0, Math.PI * 2); ctx.arc(21, 11, 4, 0, Math.PI * 2); ctx.fill();
        };
        for (const shade of [true, false]) { ctx.save(); ctx.translate(x + (shade ? 6 : 0), y + (shade ? 8 : 0)); ctx.rotate(facing.get(p.id)); ctx.scale(size, size); if (shade) { ctx.globalAlpha = .35; figure('', '#000'); } else figure(colour(p.id), me ? '#fff' : '#1d2628'); ctx.restore(); }
      }
    };
  })(),
  "description": "Schiebe Kisten in der gemeinsamen Arena auf die nummerierten Ziele deiner Farbe.",
  "enDescription": "Push crates around the shared arena onto the numbered goals of your colour.",
  "hint": [
    "Richtung halten oder Nachbarfeld antippen. Kisten und passende Ziele tragen dieselbe Nummer.",
    "Hold a direction or tap an adjacent cell. Matching crates and goals carry the same number."
  ],
  "rules": [
    [
      "Alle bewegen sich gleichzeitig in einer gemeinsamen zufälligen Kistenarena. Jede Person hat zwei Kisten und passende nummerierte Ziele. Die Anfangsaufgabe ist immer lösbar.",
      "Everyone moves simultaneously in a shared random crate arena. Each player has two crates and matching numbered goals. The initial task is always solvable."
    ],
    [
      "Bewegung ist waagerecht oder senkrecht. Eine Kiste wird geschoben, wenn dahinter Platz ist; Ziehen und Kistenketten sind nicht erlaubt. Alle dürfen alle freien Kisten schieben und dadurch Wege versperren.",
      "Movement is horizontal or vertical. Push a crate if there is space behind it; pulling and pushing crate chains are forbidden. Everyone may push any free crate and block paths."
    ],
    [
      "Kisten auf passenden Zielen werden gesichert und geben ihrem Besitzer je 100 Punkte. Nach der festen Spielzeit gewinnen die meisten richtig platzierten Kisten; Gleichstand teilt den Sieg.",
      "Crates on matching goals are secured and give their owner 100 points each. Most correctly placed crates after the fixed time wins; ties share victory."
    ],
    [
      "Eigene noch freie Kisten können auf ihre Startplätze zurückgesetzt werden, sofern diese leer sind. Gesicherte Kisten bleiben stehen. Spielfiguren dürfen ein Feld teilen, blockieren aber das Ziel einer geschobenen Kiste.",
      "You may reset your own unsecured crates to their starting cells if empty. Secured crates stay put. Players may share a cell but block a crate being pushed into that cell."
    ],
    [
      "Server entscheidet Bewegung, Kollision und Wertung. Pfeiltasten/WASD, Richtungsknöpfe oder Antippen; Zoom vergrößert das intern verschiebbare Feld.",
      "The server decides movement, collisions and scoring. Use arrows/WASD, direction buttons or tapping; Zoom enlarges the internally scrollable board."
    ]
  ]
});
