'use strict';
workshopGame({
  "id": "fallenbauer",
  "name": "Fallenbauer",
  "en": "Trap Builder",
  "kind": "traps",
  "bauart": "C",
  "maxPlayers": 8,
  "description": "Baue reihum Fallen und meistere danach mit allen gleichzeitig den gemeinsamen Parcours.",
  "enDescription": "Take turns placing traps, then tackle the shared course simultaneously.",
  "bg": "#273e4c",
  "accent": "#e2c28a",
  "tag": "Parcourswerk",
  // Das Brett liegt fest im Boden (orte/fallenbauer-feld.svg). Die Feldgröße kommt vom Server, deshalb entstehen die Felder hier.
  paint(ctx, g, { draft, floor, sprite }) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; // auch für die Ziffern der Figuren aus dem Baukasten
    const w = 900 / g.cols, h = 600 / g.rows, W = Math.ceil(w), H = Math.ceil(h), at = (i) => [i % g.cols * w, Math.floor(i / g.cols) * h];
    const tile = (c, x, y, light, dark) => { c.fillStyle = dark; c.fillRect(x + 3, y + 7, w - 6, h - 9); c.fillStyle = light; c.fillRect(x + 3, y + 3, w - 6, h - 11); };
    if (!floor) { ctx.fillStyle = '#7a573a'; ctx.fillRect(0, 0, 900, 600); }
    ctx.drawImage(sprite('parcours', 900, 600, (c) => {
      for (let i = 0; i < g.cols * g.rows; i++) {
        const [x, y] = at(i), col = i % g.cols, edge = col === 0 || col === g.cols - 1, odd = (i + Math.floor(i / g.cols)) % 2;
        if (i === g.goal) tile(c, x, y, '#4f9465', '#2e5b3d'); else if (col === 0) tile(c, x, y, '#94a585', '#606f55'); else tile(c, x, y, edge ? '#b39570' : odd ? '#cba877' : '#c29d6b', edge ? '#7d6446' : '#8c6a42');
        c.strokeStyle = i === g.goal ? '#468559' : col === 0 ? '#889a79' : edge ? '#a68a66' : '#b8925f'; c.lineWidth = 2; c.beginPath();
        for (let k = 0; k < 2; k++) { const a = x + 10 + (i * 13 + k * 29) % 26, b = y + 15 + k * 21 + (i * 7) % 8; c.moveTo(a, b); c.quadraticCurveTo(a + 14, b - 4, a + 30, b); } c.stroke();
      }
      // Start: Pfeilwinkel auf dem Feld. Ziel: Pfeil und Fahne.
      const [sx, sy] = at(g.start ?? Math.floor(g.rows / 2) * g.cols); c.strokeStyle = '#eef2dd'; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round';
      c.strokeRect(sx + 9, sy + 9, w - 18, h - 23);
      const [x, y] = at(g.goal); c.fillStyle = '#eaf3d8'; c.beginPath(); c.moveTo(x + 10, y + 25); c.lineTo(x + 26, y + 25); c.lineTo(x + 26, y + 16); c.lineTo(x + 41, y + 30); c.lineTo(x + 26, y + 44); c.lineTo(x + 26, y + 35); c.lineTo(x + 10, y + 35); c.closePath(); c.fill();
      c.fillStyle = '#f3ead2'; c.fillRect(x + 50, y + 8, 5, 44); c.fillStyle = '#f0c24b'; c.beginPath(); c.moveTo(x + 55, y + 9); c.lineTo(x + 76, y + 18); c.lineTo(x + 55, y + 27); c.closePath(); c.fill();
    }), 0, 0);
    // Klappfalle: rotes Feld, zwei Bügel mit Zähnen und ein Auslöser. Nach einem Treffer ist sie zu.
    const trap = (shut) => (c) => {
      const cx = w / 2, cy = h / 2 - 3; tile(c, 0, 0, '#a8402f', '#682318');
      c.fillStyle = '#0003'; c.beginPath(); c.ellipse(cx + 3, cy + 5, 31, 21, 0, 0, Math.PI * 2); c.fill();
      const teeth = (s) => { c.beginPath(); for (let k = 0; k < 7; k++) { const a = -26 + k * 7.5, y = shut ? cy + s * 2 : cy + s * Math.sqrt(Math.max(0, 1 - ((a + 3.7) / 31) ** 2)) * 18, tip = shut ? -s * 9 : -s * 11; c.moveTo(cx + a, y); c.lineTo(cx + a + 3.7, y + tip); c.lineTo(cx + a + 7.5, y); } c.closePath(); c.fill(); };
      c.strokeStyle = '#2d3539'; c.lineWidth = 7; c.beginPath();
      if (shut) { c.moveTo(cx - 32, cy); c.lineTo(cx + 32, cy); } else c.ellipse(cx, cy, 30, 19, 0, 0, Math.PI * 2);
      c.stroke();
      if (!shut) { c.fillStyle = '#2d3539'; c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = '#f3e6c8'; teeth(-1); teeth(1);
      c.fillStyle = '#8f9a9d'; for (const s of [-1, 1]) c.fillRect(cx + s * 32 - 4, cy - 6, 8, 12);
    };
    const open = sprite('falle', W, H, trap(false)), shut = sprite('falle-zu', W, H, trap(true)), caught = new Set(g.bodies.filter((p) => !p.alive).map((p) => Math.floor(p.y / h) * g.cols + Math.floor(p.x / w)));
    const site = sprite('bauplatz', W, H, (c) => { c.strokeStyle = '#7a5f34'; c.lineWidth = 3; c.lineCap = 'round'; for (const [x, y, a, b] of [[11, 11, 1, 1], [w - 11, 11, -1, 1], [11, h - 15, 1, -1], [w - 11, h - 15, -1, -1]]) { c.beginPath(); c.moveTo(x + a * 9, y); c.lineTo(x, y); c.lineTo(x, y + b * 9); c.stroke(); } });
    if (g.mode === 'build') for (const i of g.sites) if (i !== draft) ctx.drawImage(site, ...at(i));
    for (const i of g.traps) ctx.drawImage(caught.has(i) ? shut : open, ...at(i));
    if (g.mode === 'build' && draft !== null && g.sites.includes(draft)) {
      const [x, y] = at(draft); ctx.globalAlpha = .55; ctx.drawImage(open, x, y); ctx.globalAlpha = 1;
      ctx.lineWidth = 9; ctx.strokeStyle = '#2f1d12'; ctx.strokeRect(x + 6, y + 6, w - 12, h - 14); ctx.lineWidth = 5; ctx.strokeStyle = '#ffe08a'; ctx.setLineDash([10, 7]); ctx.strokeRect(x + 6, y + 6, w - 12, h - 14); ctx.setLineDash([]);
    }
  },
  "hint": [
    "Im Bauzug ein Feld auswählen und bestätigen. Danach zum grünen Ziel laufen, rote Fallen meiden.",
    "On your build turn, select a cell and confirm. Then move to the green goal and avoid red traps."
  ],
  "rules": [
    [
      "Zuerst setzt jede Person reihum eine sichtbare Falle auf den gemeinsamen 11×9-Parcours. Start- und Zielspalte bleiben frei; der Server erlaubt nur Platzierungen mit einem sicheren Weg zum Ziel.",
      "First each player takes a turn placing one visible trap on the shared 11×9 course. Start and goal columns stay free; the server allows only placements leaving a safe route to the goal."
    ],
    [
      "Ein gestrichelter Rahmen ist nur dein Entwurf. Mit „Falle setzen“ bestätigen; alternativ Bauplatz im Auswahlfeld wählen. Bei Zeitablauf wählt der Server einen erlaubten Platz.",
      "A dashed outline is only your draft. Confirm with Place trap; alternatively choose a build site from the selector. On timeout the server chooses a legal site."
    ],
    [
      "Nach dem Bauen laufen alle gleichzeitig. Bewege dich waagerecht/senkrecht, mit Pfeiltasten/WASD, Richtungsknöpfen oder durch Antippen eines Nachbarfelds.",
      "After building, everyone runs simultaneously. Move horizontally/vertically using arrows/WASD, direction buttons or by tapping an adjacent cell."
    ],
    [
      "Ein rotes Fallenfeld trifft dich und beendet deinen Lauf für diesen Durchgang. Wer ohne Treffer das grüne Ziel rechts erreicht, bekommt 100 Punkte. Figuren dürfen sich ein Feld teilen.",
      "A red trap hits you and ends your run for this course. Reaching the green goal on the right without a hit scores 100 points. Players may share a cell."
    ],
    [
      "Nach allen Zieleinläufen oder der Laufzeit folgt der nächste Durchgang. Die Bau-Reihenfolge rotiert; Fallen werden neu gebaut. Nach 1–5 eingestellten Durchgängen gewinnt die Gesamtsumme; Gleichstand teilt den Sieg.",
      "After everyone finishes or running time expires, the next course follows. Build order rotates; traps are rebuilt. After 1–5 configured courses, the highest total wins; ties share victory."
    ],
    [
      "Server prüft Bauzug, Treffer, Bewegung und Punkte. Pause hält alle Phasen an. Neuladen erhält Bauphase und Laufposition; alte Durchgangsbefehle werden verworfen.",
      "The server checks build turns, hits, movement and points. Pause stops every phase. Reload preserves build phase and running position; old course commands are rejected."
    ]
  ]
});
