'use strict';
challengeGame({
  "id": "wortjagd",
  "name": "Wortjagd",
  "en": "Word Hunt",
  "kind": "words",
  "bauart": "B",
  "bg": "#294238",
  "accent": "#d4ba7d",
  "tag": "Setzerei",
  // Setzkasten und Papierstreifen liegen im Boden (orte/wortjagd-feld.svg). Fächer und Lettern richten sich nach 4 × 4 oder 5 × 5.
  paint(ctx, g, { floor, sprite, selection }) {
    const n = g.size, w = 900 / n, h = 500 / n, at = (i) => [(i % n + .5) * w, (Math.floor(i / n) + .5) * h];
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!floor) { ctx.fillStyle = '#3b2818'; ctx.fillRect(0, 0, 900, 500); ctx.fillStyle = '#e9dfc6'; ctx.fillRect(12, 508, 876, 80); }
    if (!g.board.length) { ctx.fillStyle = '#f5e3ba'; ctx.font = 'bold 30px system-ui'; ctx.fillText(I18n.content('Privates Spielfeld', 'Private board'), 450, 250); ctx.textBaseline = 'alphabetic'; return; }
    ctx.drawImage(sprite(`case-${n}`, 900, 500, (c) => {
      c.fillStyle = '#7a5230'; for (let i = 1; i < n; i++) { c.fillRect(i * w - 4, 8, 8, 484); c.fillRect(8, i * h - 4, 884, 8); } c.fillStyle = '#a87a4c'; for (let i = 1; i < n; i++) { c.fillRect(i * w - 4, 8, 3, 484); c.fillRect(8, i * h - 4, 884, 3); }
    }), 0, 0);
    // Holzlettern: heller Kopf, sichtbare Vorderkante. Gewählte sind heller und angehoben.
    const type = (name, face, light, side, lift) => sprite(`type-${name}-${n}`, Math.ceil(w), Math.ceil(h), (c) => {
      const x = 13, y = 11 - lift, b = w - 26, t = h - 34, front = 11 + lift;
      c.fillStyle = '#0007'; c.fillRect(x + 6, y + 8, b, t + front); c.fillStyle = side; c.fillRect(x, y + t, b, front); c.fillStyle = face; c.fillRect(x, y, b, t); c.fillStyle = light; c.fillRect(x, y, b, 4); c.fillRect(x, y, 4, t);
      c.strokeStyle = side; c.globalAlpha = .28; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 14, y + t * .22); c.lineTo(x + b * .6, y + t * .2); c.moveTo(x + b * .3, y + t * .86); c.lineTo(x + b - 12, y + t * .84); c.moveTo(x + b * .7, y + t * .42); c.lineTo(x + b - 10, y + t * .41); c.stroke();
    });
    const plain = type('plain', '#eddcb4', '#fff6dc', '#a8834f', 0), chosen = type('chosen', '#ffd977', '#fff3c4', '#a9701c', 5);
    g.board.forEach((v, i) => { const [x, y] = at(i); ctx.drawImage(selection.includes(i) ? chosen : plain, x - w / 2, y - h / 2); });
    // Roter Faden durch die gewählten Lettern: Ring am Anfang, Punkte unterwegs
    const lift = (i) => { const [x, y] = at(i); return [x, y - 11]; };
    if (selection.length) {
      ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = '#c23a2b'; ctx.lineWidth = 9; ctx.beginPath(); selection.forEach((i, k) => ctx[k ? 'lineTo' : 'moveTo'](...lift(i))); ctx.stroke();
      selection.forEach((i, k) => { const [x, y] = lift(i), r = h * .33; ctx.fillStyle = '#ffe9ae'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = k ? 4 : 8; ctx.stroke(); });
      ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
    }
    ctx.fillStyle = '#2b2622'; ctx.font = `bold ${n === 4 ? 66 : 50}px system-ui`; g.board.forEach((v, i) => { const [x, y] = at(i), up = selection.includes(i) ? 5 : 0; if (v) ctx.fillText(String(v), x, y - 7 - up); });
    // Reihenfolge klein in der Ecke, damit der Weg auch ohne Farbe zu lesen ist
    ctx.font = 'bold 19px system-ui'; selection.forEach((i, k) => { const [x, y] = at(i), u = x + w / 2 - 30, q = y - h / 2 + 22; ctx.fillStyle = '#7d2418'; ctx.beginPath(); ctx.arc(u, q, 14, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(String(k + 1), u, q + 1); });
    const words = (g.accepted || []).slice(-4).join(' · '); ctx.fillStyle = '#33291c'; let size = 32; do ctx.font = `${words ? 'bold ' : ''}${size}px system-ui`; while (words && ctx.measureText(words).width > 830 && (size -= 3) > 14);
    ctx.fillText(words || I18n.content('Wörter bleiben bis zum Ende privat', 'Words stay private until the end'), 450, 546);
    ctx.textBaseline = 'alphabetic';
  },
  "description": "Finde Wörter im gemeinsamen Buchstabenfeld; doppelte Funde zählen für niemanden.",
  "enDescription": "Find words in the shared letter field; words found by multiple players score for nobody.",
  "hint": [
    "Tippe benachbarte Buchstaben oder gib ein Wort ein. Die gewählte Wortsprache gilt für alle.",
    "Tap adjacent letters or type a word. The chosen dictionary language applies to everyone."
  ],
  "rules": [
    [
      "Alle sehen dasselbe 4 × 4-Buchstabenfeld und haben genau 60 Sekunden. Der Host wählt vorab Deutsch oder Englisch als Wörterbuch. Die Oberflächensprache ändert das Wörterbuch nicht.",
      "Everyone sees the same 4 × 4 letter field and has exactly 60 seconds. The host first chooses German or English as dictionary. Interface language does not change the dictionary."
    ],
    [
      "Wörter verbinden waagerecht, senkrecht oder diagonal benachbarte Felder. Kein Feld darf im selben Wort zweimal vorkommen. Mindestens drei Buchstaben.",
      "Words connect horizontally, vertically or diagonally adjacent cells. No cell may be reused within one word. Minimum three letters."
    ],
    [
      "Länge 3–4: 1 Punkt, 5: 2, 6: 3, 7: 5, ab 8: 11. Wörter, die mehrere Spieler gefunden haben, zählen für niemanden. Eigene Wiederholungen zählen nie erneut.",
      "Length 3–4: 1 point, 5: 2, 6: 3, 7: 5, 8 or more: 11. Words found by multiple players score for nobody. Your own repeats never count again."
    ],
    [
      "Server prüft jedes Wort mit freien lokalen Wortlisten und sucht seinen Feldpfad. Groß-/Kleinschreibung ist egal, ß wird SS. Ä, Ö und Ü sind eigene Buchstaben. Nicht jedes sprachlich denkbare Wort ist enthalten.",
      "The server checks each word against free local word lists and finds its board path. Case is ignored; ß becomes SS. Ä, Ö and Ü are separate letters. Not every conceivable word is included."
    ],
    [
      "Funde bleiben bis zum Ende privat; die Schlussliste zeigt gestrichene Doppelwörter. Optionen: Doppelwörter zählen, 5 × 5, Mindestlänge vier. Bis zu 128 Wörter pro Spieler.",
      "Finds remain private until the end; the final list shows crossed-out duplicates. Options: count duplicates, 5 × 5, minimum length four. Up to 128 words per player."
    ]
  ]
});
