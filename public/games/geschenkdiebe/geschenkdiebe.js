'use strict';
{
let seen = null, flights = []; // letztes Bild und fliegende Pakete, nur Anzeige
workshopGame({
  "id": "geschenkdiebe",
  "name": "Geschenkdiebe",
  "en": "Gift Thieves",
  "kind": "gifts",
  "bauart": "C",
  "maxPlayers": 8,
  "description": "Sammle Geschenke und stibitze sie deinen Mitspielern in einer gemeinsamen Hofarena.",
  "enDescription": "Collect gifts and swipe them from other players in a shared courtyard arena.",
  "bg": "#3b2e46",
  "accent": "#e8b88d",
  "tag": "Pakethof",
  // Das Pflaster liegt fest im Boden (orte/geschenkdiebe-feld.svg). Pakete gibt es in drei Formen ohne Unterschied im Wert.
  // Nach einem Diebstahl fliegt ein Paket zur stehlenden Figur; bei reduzierter Bewegung bleibt es bei Zähler und Schutzring.
  paint(ctx, g, { floor, sprite, now }) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; // auch für die Ziffern der Figuren aus dem Baukasten
    if (!floor) { ctx.fillStyle = '#6e7089'; ctx.fillRect(0, 0, 900, 600); }
    const face = (c, x, y, w, h, top, box, ribbon) => {
      c.fillStyle = '#23233a55'; c.beginPath(); c.moveTo(x + w, y + 4); c.lineTo(x + w + 9, y + 12); c.lineTo(x + w + 9, y + h + 5); c.lineTo(x + 8, y + h + 5); c.lineTo(x + 8, y + h); c.closePath(); c.fill();
      c.fillStyle = box; c.fillRect(x, y + top, w, h - top); c.fillStyle = '#ffffff40'; c.fillRect(x, y, w, top); c.fillStyle = '#00000026'; c.fillRect(x, y + top, w, 2);
      c.fillStyle = ribbon; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + top / 2 - 2, w, 4);
      c.strokeStyle = ribbon; c.lineWidth = 4; c.beginPath(); c.ellipse(x + w / 2 - 6, y - 2, 6, 4, .5, 0, Math.PI * 2); c.ellipse(x + w / 2 + 6, y - 2, 6, 4, -.5, 0, Math.PI * 2); c.stroke();
    };
    const parcels = [
      sprite('paket-0', 52, 52, (c) => { c.fillStyle = '#c94a3c'; c.fillRect(11, 13, 30, 28); face(c, 11, 13, 30, 28, 11, '#c94a3c', '#f6e6b8'); }),
      sprite('paket-1', 52, 52, (c) => { c.fillStyle = '#e3b04b'; c.fillRect(6, 17, 40, 21); face(c, 6, 17, 40, 21, 9, '#e3b04b', '#9c3546'); }),
      sprite('paket-2', 52, 52, (c) => {
        c.fillStyle = '#23233a55'; c.beginPath(); c.ellipse(32, 38, 18, 9, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#3f8a78'; c.beginPath(); c.ellipse(26, 35, 16, 7, 0, 0, Math.PI * 2); c.fill(); c.fillRect(10, 20, 32, 15); c.fillStyle = '#6db7a1'; c.beginPath(); c.ellipse(26, 20, 17, 8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f6e6b8'; c.fillRect(23, 12, 6, 30); c.fillRect(10, 18, 32, 4); c.strokeStyle = '#f6e6b8'; c.lineWidth = 4; c.beginPath(); c.ellipse(20, 11, 6, 4, .5, 0, Math.PI * 2); c.ellipse(32, 11, 6, 4, -.5, 0, Math.PI * 2); c.stroke();
      }),
    ];
    for (const gift of g.gifts) ctx.drawImage(parcels[gift.id % 3], gift.x - 26, gift.y - 26);
    // Wer hat seit dem letzten Bild ein Paket verloren, wer hat es?
    if (seen !== g) {
      if (seen?.runId === g.runId && !motionOff()) for (const p of g.bodies) {
        const old = seen.bodies.find((b) => b.id === p.id); if (!old || p.shieldUntil <= old.shieldUntil) continue;
        const thief = g.bodies.find((b) => b.id !== p.id && b.stealReady > (seen.bodies.find((o) => o.id === b.id)?.stealReady ?? 0) && Math.hypot(b.x - p.x, b.y - p.y) < 120);
        if (thief) flights.push({ from: p.id, to: thief.id, at: now });
      } else flights = [];
      seen = g;
    }
    flights = flights.filter((f) => now - f.at < 320);
    for (const f of flights) {
      const a = g.bodies.find((b) => b.id === f.from), b = g.bodies.find((o) => o.id === f.to), k = (now - f.at) / 320; if (!a || !b) continue;
      ctx.drawImage(parcels[0], a.x + (b.x - a.x) * k - 26, a.y + (b.y - a.y) * k - 26 - Math.sin(k * Math.PI) * 44);
    }
  },
  "hint": [
    "Mit Pfeiltasten/WASD oder Stick bewegen. In Blickrichtung nah heran und Stehlen oder die Leertaste drücken.",
    "Move with arrows/WASD or the stick. Get close facing a rival, then press Steal or Space."
  ],
  "rules": [
    [
      "Alle bewegen sich gleichzeitig in derselben Arena. Lose Pakete werden bei höchstens 28 Einheiten Abstand eingesammelt. Bei gleichzeitigem Kontakt entscheidet erst der Abstand, dann Serverzufall.",
      "Everyone moves simultaneously in the same arena. Loose gifts are collected within 28 units. Simultaneous contact is decided first by distance, then server randomness."
    ],
    [
      "Starte mit 18 losen Geschenken; alle zwei Sekunden kommt eines hinzu, solange weniger als 24 lose Pakete liegen. Namen und mitgeführte Anzahlen sind öffentlich.",
      "Start with 18 loose gifts; one is added every two seconds while fewer than 24 loose gifts remain. Names and carried counts are public."
    ],
    [
      "Stehlen oder die Leertaste nimmt dem nächsten Gegner in deiner Blickrichtung bei höchstens 65 Einheiten Abstand genau ein Geschenk ab. Der Gegner muss mindestens eines tragen.",
      "Steal or Space takes exactly one gift from the nearest opponent you face within 65 units. The opponent must carry at least one."
    ],
    [
      "Jeder Versuch lädt 1,1 Sekunden nach. Nach einem Diebstahl ist das Opfer 1,4 Sekunden vor weiteren Diebstählen geschützt; der helle Ring zeigt diesen Schutz.",
      "Every attempt has a 1.1-second cooldown. A theft victim is protected from further theft for 1.4 seconds; the pale ring shows this protection."
    ],
    [
      "Nach Ablauf der Zeit gewinnt, wer die meisten Geschenke behalten hat. Jedes Geschenk ist ein Punkt; gleiche Anzahlen teilen den Sieg. Ohne Geschenke ist es unentschieden.",
      "When time expires, whoever kept the most gifts wins. Each gift is one point; ties share victory. No gifts is a draw."
    ],
    [
      "Bewegung per Pfeiltasten/WASD, Richtungsknöpfen oder virtuellem Stick. Fehlende Eingaben stoppen nach 350 ms. Der Server entscheidet Position, Begegnung und Besitz; Hostpause und Neuladen bleiben erhalten.",
      "Move using arrows/WASD, direction buttons or the virtual stick. Missing input stops after 350 ms. The server decides position, encounters and ownership; host pause and reload are preserved."
    ]
  ]
});
}
