'use strict';
{
let last = null, pieces = []; // letzter Stand und fallende Reste, nur Anzeige
workshopGame({
  "id": "turmbauer",
  "name": "Turmbauer",
  "en": "Tower Builder",
  "kind": "tower",
  "bauart": "B",
  "maxPlayers": 10,
  "description": "Stoppe bewegte Blöcke auf deinem eigenen Turm und halte die Auflagefläche zusammen.",
  "enDescription": "Stop moving blocks on your own tower and preserve their overlap.",
  "bg": "#3e3638",
  "accent": "#e8bf82",
  "tag": "Stapelatelier",
  // Der Portalkran steht fest im Boden (orte/turmbauer-feld.svg). Zu sehen sind höchstens die obersten 14 Lagen; darunter ziehen Wolken auf.
  paint(ctx, g, { floor, sprite, now }) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; // auch für die Ziffern der Figuren aus dem Baukasten
    const st = g.tower, tx = I18n.content;
    const sign = (text, y) => { ctx.font = 'bold 26px system-ui'; const w = ctx.measureText(text).width + 44; ctx.fillStyle = '#26323a'; ctx.beginPath(); ctx.roundRect(450 - w / 2, y - 25, w, 50, 10); ctx.fill(); ctx.fillStyle = '#ffe9c4'; ctx.fillText(text, 450, y + 1); };
    if (!floor) { ctx.fillStyle = '#a5c9d8'; ctx.fillRect(0, 0, 900, 600); }
    const base = st ? st.height - st.blocks.length + 1 : 0; // Lage des untersten sichtbaren Blocks
    if (base === 0) ctx.drawImage(sprite('dach', 900, 52, (c) => {
      c.fillStyle = '#8d9096'; c.fillRect(0, 14, 900, 38); c.fillStyle = '#c3c5c4'; c.fillRect(0, 2, 900, 16); c.fillStyle = '#a9acad'; for (let x = 60; x < 900; x += 90) c.fillRect(x, 2, 3, 16);
      c.fillStyle = '#6f7379'; for (let x = 60; x < 900; x += 90) c.fillRect(x, 18, 3, 34); c.fillStyle = '#54585f'; c.fillRect(0, 44, 900, 8);
      c.fillStyle = '#4f555d'; c.fillRect(300, 0, 300, 5);
    }), 0, 548);
    if (!st) { sign(tx('Nur dein eigener Turm wird angezeigt', 'Only your own tower is shown'), 300); return; }
    const COLOURS = [['#c4744f', '#e39a72', '#8c4a30', '#ad6242'], ['#cfa364', '#ecc78c', '#95703c', '#b98d50']];
    const stone = (x, y, width, level) => {
      const [front, top, dark, seam] = level === 0 ? ['#80858c', '#a9aeb3', '#565b62', '#6c7178'] : COLOURS[level % 2];
      ctx.fillStyle = front; ctx.fillRect(x, y, width, 25); ctx.fillStyle = top; ctx.fillRect(x, y, width, 6); ctx.fillStyle = dark; ctx.fillRect(x, y + 22, width, 5);
      if (width > 9) ctx.fillRect(x + width - 5, y + 6, 5, 21);
      ctx.fillStyle = seam; for (let a = 40 + level % 3 * 18; a < width - 12; a += 54) ctx.fillRect(x + a, y + 6, 2, 16);
    };
    st.blocks.forEach((b, i) => stone(b.x, 522 - i * 28, b.width, base + i));
    // Messlatte am linken Kranbein: jede Lage ein Strich, alle fünf eine Zahl.
    ctx.fillStyle = '#26323a'; const fine = arenaText(15), wide = Math.max(22, Math.round(fine * 1.35)), left = 90 - wide; ctx.fillRect(left - 2, 60, wide + 4, 490); ctx.fillStyle = '#f3ead2'; ctx.fillRect(left, 60, wide, 490); // am Handy breiter, damit die Zahlen lesbar sind
    ctx.font = `bold ${fine}px system-ui`;
    for (let i = 0; i < 17; i++) { const level = base + i, y = 522 - i * 28; if (level === 0) continue; ctx.fillStyle = '#26323a'; if (level % 5) ctx.fillRect(left, y, wide / 2 - 1, 3); else { ctx.fillRect(left, y, wide, 3); ctx.fillText(String(level), left + wide / 2, y + 4 + fine * .6); } }
    const top = 522 - (st.blocks.length - 1) * 28;
    ctx.fillStyle = '#26323a'; ctx.beginPath(); ctx.moveTo(91, top + 1); ctx.lineTo(101, top - 14); ctx.lineTo(142, top - 14); ctx.lineTo(142, top + 16); ctx.lineTo(101, top + 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9c4'; ctx.font = 'bold 22px system-ui'; ctx.fillText(String(st.height), 121, top + 2);
    if (st.moving) {
      const { x, width } = st.moving, y = 522 - st.blocks.length * 28, cx = x + width / 2, span = Math.min(width / 2 - 2, 70);
      ctx.fillStyle = '#26323a'; ctx.fillRect(cx - 24, 40, 48, 14); ctx.fillStyle = '#5b666d'; ctx.beginPath(); ctx.arc(cx - 14, 40, 7, 0, Math.PI * 2); ctx.arc(cx + 14, 40, 7, 0, Math.PI * 2); ctx.fill();
      const hook = Math.max(60, y - 34); ctx.strokeStyle = '#26323a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx - 4, 54); ctx.lineTo(cx - 4, hook); ctx.moveTo(cx + 4, 54); ctx.lineTo(cx + 4, hook); ctx.moveTo(cx - span, y); ctx.lineTo(cx, hook); ctx.lineTo(cx + span, y); ctx.stroke();
      ctx.fillStyle = '#d8563f'; ctx.fillRect(cx - 9, hook - 8, 18, 14);
      ctx.fillStyle = '#fff1c9'; ctx.fillRect(x, y, width, 25); ctx.fillStyle = '#e0bd76'; ctx.fillRect(x, y + 19, width, 6); ctx.strokeStyle = '#4a2f1c'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, Math.max(1, width - 3), 23);
    }
    // Was übersteht, fällt; bei reduzierter Bewegung verschwindet es sofort.
    if (last?.run === g.runId && !motionOff()) {
      const add = (x, width, i) => pieces.push({ x, width, y: 522 - i * 28, level: base + i, at: now, side: x < 450 ? -1 : 1 });
      if (st.height > last.height && st.blocks.length > 1) { const i = st.blocks.length - 1, b = st.blocks[i], under = st.blocks[i - 1], cut = under.width - b.width; if (cut > 1) add(b.x > under.x ? b.x + b.width : b.x - cut, cut, i); }
      else if (st.failed && !last.failed && last.moving) add(last.moving.x, last.moving.width, st.blocks.length);
    } else if (last?.run !== g.runId) pieces = [];
    last = { run: g.runId, height: st.height, failed: st.failed, moving: st.moving };
    pieces = pieces.filter((p) => now - p.at < 600);
    for (const p of pieces) { const t = (now - p.at) / 600; ctx.save(); ctx.globalAlpha = 1 - t * t; ctx.translate(p.x + p.width / 2 + p.side * t * 26, p.y + 12 + t * t * 260); ctx.rotate(p.side * t * .9); stone(-p.width / 2, -12, p.width, p.level); ctx.restore(); }
    if (base > 0) ctx.drawImage(sprite('wolken', 900, 104, (c) => {
      for (const [colour, dy] of [['#c9dfe6', 0], ['#eef5f5', 16]]) { c.fillStyle = colour; c.beginPath(); for (let i = 0; i < 13; i++) { const x = 44 + i * 65 + dy, r = 26 + (i * 5) % 4 * 5; c.moveTo(x + r, 44 + dy); c.arc(x, 44 + dy, r, 0, Math.PI * 2); } c.rect(40, 46 + dy, 810, 26 - dy / 2); c.fill(); }
    }), 0, 496);
    if (st.failed) sign(tx('Kein Überlapp – dein Turm ist fertig', 'No overlap — your tower is finished'), 92);
  },
  "hint": [
    "Tippe auf den Turm, drücke den Knopf oder die Leertaste. Nur die Überlappung bleibt stehen.",
    "Tap the tower, press the button or Space. Only the overlap stays."
  ],
  "rules": [
    [
      "Alle bekommen dieselbe zufällige Folge bewegter Blöcke auf einem eigenen Turm. Es spielen 2–10 Personen gleichzeitig.",
      "Everyone gets the same random sequence of moving blocks on their own tower. 2–10 people play simultaneously."
    ],
    [
      "Ein Tipp oder die Leertaste setzt den aktuellen Block an seiner Serverposition ab. Nur die waagerechte Überlappung mit dem obersten Block bleibt als nächste Auflagefläche.",
      "A tap or Space places the current block at its server position. Only horizontal overlap with the top block remains as the next supporting surface."
    ],
    [
      "Weniger als acht Einheiten Überlappung beendet deinen Turm; die bereits erreichte Höhe bleibt. Zwischen Blöcken gibt es 250 ms Pause.",
      "Less than eight units of overlap ends your tower; its height is retained. There is a 250 ms pause between blocks."
    ],
    [
      "Nach der eingestellten Zeit gewinnt der höchste gültige Turm. Jede erfolgreiche Lage zählt einen Punkt. Gleichstand teilt den Sieg; ohne Lage ist es unentschieden. Maximal 60 Lagen.",
      "When the configured time expires, the tallest valid tower wins. Each successful layer scores one point. Ties share victory; no layers is a draw. Maximum 60 layers."
    ],
    [
      "Die anderen sehen nur deine Höhe, nie deinen Turm oder künftige Blöcke. Zeit, Position und Überlappung prüft der Server. Hostpause und Neuladen bewahren deinen Stand.",
      "Others see only your height, never your tower or future blocks. The server checks time, position and overlap. Host pause and reload preserve your state."
    ]
  ]
});
}
