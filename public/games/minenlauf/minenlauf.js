'use strict';expeditionGame({
  "id": "minenlauf",
  "kind": "mine",
  "de": "Minenlauf",
  "en": "Mine Run",
  "bg": "#26372d",
  "accent": "#C7CFAB",
  "tag": "Zahlenfurt",
  // Die Steine liegen fest im Boden (orte/minenlauf-feld.svg). Hier kommt dazu, was sich ändert: Zahlen, Treffer, Flaggen.
  paint(ctx, g, { floor, sprite }) {
    const w = 900 / g.cols, h = 600 / g.rows, plate = (light, dark) => (c) => {
      const edge = [[12, 20], [22, 11], [58, 9], [71, 17], [74, 50], [64, 62], [24, 64], [10, 54]];
      const shape = (dy) => { c.beginPath(); edge.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y + dy)); c.closePath(); c.fill(); };
      c.fillStyle = dark; shape(7); c.fillStyle = light; shape(0);
    };
    const dry = sprite('dry', 84, 86, plate('#e6e0c4', '#9a9478')), hit = sprite('hit', 84, 86, (c) => {
      plate('#6b5247', '#3b2c28')(c);
      c.fillStyle = '#1f2426'; c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 13 : 22; c.lineTo(42 + Math.cos(a) * r, 36 + Math.sin(a) * r); } c.closePath(); c.fill();
      c.beginPath(); c.arc(42, 36, 15, 0, Math.PI * 2); c.fill(); c.fillStyle = '#d8563f'; c.beginPath(); c.arc(37, 31, 4, 0, Math.PI * 2); c.fill();
    }), flag = sprite('flag', 84, 86, (c) => {
      c.fillStyle = '#1d3b4366'; c.beginPath(); c.ellipse(47, 62, 13, 4, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5b3f2a'; c.fillRect(35, 14, 5, 48); c.fillStyle = '#c8412f'; c.beginPath(); c.moveTo(40, 14); c.lineTo(66, 25); c.lineTo(40, 36); c.closePath(); c.fill();
    });
    const colours = ['', '#1f5f8b', '#2c6e3f', '#a83a24', '#5b3a86', '#7a4a12', '#0f6a6a', '#333', '#333'];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = 'bold 34px system-ui';
    for (let i = 0; i < g.cols * g.rows; i++) {
      const x = i % g.cols * w, y = Math.floor(i / g.cols) * h, n = g.board[i];
      if (!floor) { ctx.fillStyle = '#9db0a4'; ctx.fillRect(x + 8, y + 8, w - 16, h - 20); }
      if (n !== null) { ctx.drawImage(n < 0 ? hit : dry, x, y); if (n > 0) { ctx.fillStyle = colours[n]; ctx.fillText(String(n), x + 42, y + 37); } }
      if (g.flags.includes(i)) ctx.drawImage(flag, x, y);
    }
    ctx.textBaseline = 'alphabetic';
  },
  "brief": [
    "Finde mit Zahlenhinweisen einen sicheren Weg durchs gemeinsame Minenfeld.",
    "Use number clues to cross the shared hidden minefield safely."
  ],
  "rules": [
    [
      "Alle erhalten dasselbe zufällige 11×7-Feld. Die Minen bleiben auf dem Server. Nur deine aufgedeckten Felder und optionalen Flaggen werden dir angezeigt.",
      "Everyone gets the same random 11×7 field. Mines stay on the server. Only your revealed numbers and optional flags are sent to your browser."
    ],
    [
      "Du startest links und bewegst dich waagerecht oder senkrecht auf benachbarte Felder. Tippe ein Nachbarfeld an oder halte Pfeiltasten/WASD bzw. die Richtungsknöpfe.",
      "Start on the left and move to orthogonally adjacent cells. Tap an adjacent cell or hold arrow keys/WASD or the direction buttons."
    ],
    [
      "Ein sicheres aufgedecktes Feld zeigt die Anzahl der Minen in seinen acht Nachbarfeldern. Ein sicherer Weg von jedem Start links nach rechts ist garantiert; Raten kann nötig sein.",
      "Each safe revealed cell counts mines in its eight neighbours. A safe route from every left-edge start to the right is guaranteed; guessing may be necessary."
    ],
    [
      "Eine Mine lässt dich auf dem vorherigen Feld stehen und zählt einen Fehler. Pro Fehler werden einmalig die eingestellten Strafsekunden zur Zielzeit addiert. Bereits bekannte Minen werden nicht erneut betreten oder bestraft.",
      "A mine keeps you on the previous cell and adds one error. Add the configured penalty seconds once per error to your finish time. Known mines cannot be entered or penalised again."
    ],
    [
      "Bis alle angekommen sind oder die Zeit abläuft, wird weitergespielt. Die niedrigste Zielzeit plus Strafzeit gewinnt, bei gleicher Zeit die geringste Fehlerzahl. Wer nicht ankommt, kann nicht gewinnen.",
      "Play continues until everyone finishes or time expires. Lowest finish time plus penalties wins; equal times favour fewer errors. A player who does not finish cannot win."
    ],
    [
      "Mit Flaggen und mehr Minen sind optionale Hausregeln. Startfeld, Eingaben, Zeit und Ergebnis prüft nur der Server. Pause/Neuladen erhalten Position und private Hinweise. Aussteigen bricht ohne Wertung ab.",
      "Flags and more mines are optional house rules. The server validates starts, inputs, time and results. Pause/reload preserve your position and private clues. Leaving aborts without scoring."
    ]
  ]
});
