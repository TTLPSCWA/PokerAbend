'use strict';
challengeGame({
  "id": "puzzle-panik",
  "name": "Puzzle-Panik",
  "en": "Puzzle Panic",
  "kind": "puzzle",
  "bauart": "B",
  "bg": "#21364e",
  "accent": "#e3c48a",
  "tag": "Mosaik",
  // Holzrahmen und Kastenboden liegen im Boden (orte/puzzle-panik-feld.svg). Das Fischmosaik ist auf die Teile verteilt: Es passt erst zusammen, wenn sie richtig liegen.
  paint(ctx, g, { floor, sprite, alpha, previous }) {
    const n = g.size, w = 900 / n, h = 600 / n;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!floor) { ctx.fillStyle = '#22313a'; ctx.fillRect(0, 0, 900, 600); }
    if (!g.board.length) {
      // Fremde Bretter bleiben verdeckt: Deckel auf dem Kasten
      ctx.fillStyle = '#b07c4a'; ctx.fillRect(26, 26, 848, 548); ctx.fillStyle = '#c4905c'; for (let i = 0; i < 5; i++) ctx.fillRect(26, 26 + i * 109.6, 848, 104); ctx.fillStyle = '#7d5530'; ctx.fillRect(110, 26, 34, 548); ctx.fillRect(756, 26, 34, 548);
      ctx.fillStyle = '#f4ead0'; ctx.fillRect(250, 258, 400, 84); ctx.fillStyle = '#33261a'; ctx.font = 'bold 34px system-ui'; ctx.fillText(I18n.content('Privates Spielfeld', 'Private board'), 450, 302); ctx.textBaseline = 'alphabetic'; return;
    }
    const picture = sprite('picture', 900, 600, (c) => {
      let seed = 7; const random = () => (seed = seed * 48271 % 2147483647) / 2147483647, pick = (list) => list[Math.floor(random() * list.length)], size = 20;
      const ellipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
      const colours = (x, y) => {
        const eye = Math.hypot(x - 268, y - 262), body = ellipse(x, y, 420, 300, 262, 150), tail = x > 640 && x < 830 && Math.abs(y - 300) < 22 + (x - 640) * .72 && Math.abs(y - 300) > (x - 730) * .5;
        if (eye < 18) return ['#14222b']; if (eye < 42) return ['#fbf3df', '#f1e6cb'];
        if (body < 1) { if (body > .84) return ['#9c3f27', '#8c3722']; if (x < 330 && x > 312 - Math.abs(y - 300) * .12) return ['#9c3f27', '#8c3722']; if (x > 330 && Math.floor((x - 330) / 62) % 2 === 1) return ['#f3c65a', '#e9b545', '#f7d27a']; return x < 330 ? ['#e88a5c', '#de7a4b', '#ef9a70'] : ['#d9663f', '#cf5a35', '#e2754e']; }
        if (tail) return (Math.floor(x / 40) % 2 ? ['#d9663f', '#cf5a35'] : ['#f3c65a', '#e9b545']); if (ellipse(x, y, 450, 140, 120, 56) < 1 && y < 180 || ellipse(x, y, 440, 470, 92, 50) < 1 && y > 430) return ['#e9b545', '#dba235', '#f3c65a'];
        const sun = Math.hypot(x - 90, y - 80); if (sun < 60) return ['#f7d27a', '#fbe3a4']; if (sun < 84) return ['#e9b545', '#dba235'];
        for (const [bx, by, r] of [[96, 250, 24], [140, 188, 17], [70, 330, 15]]) if (Math.hypot(x - bx, y - by) < r) return ['#e6f3ee', '#d3e8e2'];
        const weed = 790 + Math.sin(y / 34) * 26; if (y > 420 && Math.abs(x - weed) < 18 || y > 460 && Math.abs(x - 130 - Math.sin(y / 30) * 20) < 16) return ['#5f9c57', '#4f8a4b', '#78b169'];
        if (y > 548 + Math.sin(x / 70) * 16) return ['#e4cf9c', '#d8bf86', '#eddcb1'];
        const wave = Math.sin(x / 58 + y / 120) * 14 + y; return Math.floor(wave / 62) % 2 ? ['#2f7f94', '#2a7489', '#378a9e'] : ['#1f5f77', '#1b566d', '#256a82'];
      };
      c.fillStyle = '#d9d0bd'; c.fillRect(0, 0, 900, 600);
      for (let y = 0; y < 600; y += size) for (let x = 0; x < 900; x += size) {
        const j = () => random() * 2.6 - 1.3; c.fillStyle = pick(colours(x + 10, y + 10)); c.beginPath(); c.moveTo(x + 1.8 + j(), y + 1.8 + j()); c.lineTo(x + size - 1.8 + j(), y + 1.8 + j()); c.lineTo(x + size - 1.8 + j(), y + size - 1.8 + j()); c.lineTo(x + 1.8 + j(), y + size - 1.8 + j()); c.closePath(); c.fill();
      }
    });
    const edge = 14, gap = 3, tag = n === 3 ? 76 : 62;
    g.board.forEach((v, i) => {
      if (!v) return;
      const from = previous?.board?.indexOf(v) ?? i, col = i % n, row = Math.floor(i / n), oc = from < 0 ? col : from % n, or = from < 0 ? row : Math.floor(from / n), near = Math.abs(oc - col) + Math.abs(or - row) < 2, k = near ? alpha : 1;
      // Randteile weichen dem Rahmen, die Felder selbst bleiben 900 / n breit
      const x = (oc + (col - oc) * k) * w, y = (or + (row - or) * k) * h, l = Math.max(edge, x + gap), t = Math.max(edge, y + gap), r = Math.min(900 - edge, x + w - gap), b = Math.min(600 - edge, y + h - gap), sx = (v - 1) % n * w, sy = Math.floor((v - 1) / n) * h, face = b - t - 9;
      ctx.fillStyle = '#0007'; ctx.fillRect(l + 5, t + 6, r - l, b - t); ctx.fillStyle = '#7d5530'; ctx.fillRect(l, t, r - l, b - t); ctx.fillStyle = '#d2a066'; ctx.fillRect(l, t, r - l, face);
      ctx.drawImage(picture, sx + l - x + 6, sy + t - y + 6, r - l - 12, face - 12, l + 6, t + 6, r - l - 12, face - 12);
      ctx.fillStyle = '#f0c48a'; ctx.fillRect(l, t, r - l, 2.5); ctx.fillRect(l, t, 2.5, face);
      // Nummernschild oben links, richtig liegende Teile tragen zusätzlich einen Haken
      const right = v === i + 1; ctx.fillStyle = '#22313a'; ctx.fillRect(l + 6, t + 6, tag + 4, tag - 4); ctx.fillStyle = '#fbf3df'; ctx.fillRect(l + 6, t + 6, tag, tag - 8);
      ctx.fillStyle = '#1b2830'; ctx.font = `bold ${n === 3 ? 58 : 46}px system-ui`; ctx.fillText(String(v), l + 6 + tag / 2, t + 4 + tag / 2);
      if (right) { const u = r - 26, q = t + face - 26; ctx.fillStyle = '#22313a'; ctx.beginPath(); ctx.arc(u, q, 19, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4f9c6b'; ctx.beginPath(); ctx.arc(u, q, 16, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(u - 8, q); ctx.lineTo(u - 2, q + 6); ctx.lineTo(u + 8, q - 6); ctx.stroke(); }
    });
    ctx.textBaseline = 'alphabetic';
  },
  "description": "Dasselbe Schiebepuzzle für alle: verschiebe die Teile und sei zuerst fertig.",
  "enDescription": "The same sliding puzzle for everyone: shift the tiles and finish first.",
  "hint": [
    "Tippe ein Teil neben der Lücke oder verschiebe die Lücke mit Pfeiltasten/WASD.",
    "Tap a tile beside the blank or move the blank with arrows/WASD."
  ],
  "rules": [
    [
      "Alle bekommen dasselbe zufällige, lösbare Schiebepuzzle. Standard: 3 × 3, optional 4 × 4.",
      "Everyone gets the same random, solvable sliding puzzle. Default: 3 × 3; optional: 4 × 4."
    ],
    [
      "Nur ein waagerecht oder senkrecht an die Lücke grenzendes Teil lässt sich verschieben. Ziel: Zahlen aufsteigend, Lücke unten rechts.",
      "Only a tile horizontally or vertically beside the blank can move. Goal: ascending numbers, blank at bottom right."
    ],
    [
      "Wer zuerst fertig ist, gewinnt sofort. Nicht Fertige bekommen 100 Punkte je richtig platziertem Zahlenteil; gelöst gibt 10.000 Zusatzpunkte.",
      "The first solver wins immediately. Unfinished players get 100 points per correctly placed numbered tile; solving adds 10,000 points."
    ],
    [
      "Löst bis zum Zeitende niemand, entscheidet dieser Fortschritt. Gleiche Punkte teilen den Sieg; null Punkte ergeben ein Remis.",
      "If nobody solves before time expires, this progress decides. Equal points share victory; zero points is a draw."
    ],
    [
      "Server prüft jeden Zug und die Uhr. Pause und Neuladen bewahren dein eigenes Brett. Zuschauer sehen keine fremden Bretter.",
      "The server checks every move and the clock. Pause and reload preserve your own board. Spectators cannot see other boards."
    ]
  ]
});
