'use strict';
challengeGame({
  "id": "gummiband-challenge",
  "name": "Gummiband-Challenge",
  "en": "Rubber Band Challenge",
  "kind": "band",
  "bauart": "B",
  "bg": "#203e39",
  "accent": "#efcb85",
  "tag": "Spannwerk",
  // Messbrett mit Rinne, Skala und Reißgrenze liegt im Boden (orte/gummiband-challenge-feld.svg). Das Band läuft in der Rinne über der Skala.
  paint(ctx, g, { floor, sprite, pressed }) {
    const x = 80, w = 740, top = 226, mid = 283, at = (n) => x + n / 100 * w, de = I18n.language === 'de', { zone, band } = g;
    ctx.save(); ctx.translate(0, 30); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (!floor) { ctx.fillStyle = '#e9d3a4'; ctx.fillRect(20, 170, 852, 278); ctx.fillStyle = '#5d4b39'; ctx.fillRect(x, top, w, 114); ctx.fillStyle = '#3a2a1e'; ctx.font = 'bold 24px system-ui'; for (let n = 0; n <= 100; n += 10) ctx.fillText(String(n), at(n), 398); }
    // Zielzone: grüne Platte in der Rinne mit Schild darüber, bewegt sich mit
    const a = at(zone.low), b = at(zone.high), c = (a + b) / 2;
    ctx.fillStyle = '#3f8f5f'; ctx.fillRect(a, top, b - a, 114); ctx.fillStyle = '#5fb37c'; ctx.fillRect(a, top + 8, b - a, 98); ctx.fillStyle = '#e8f4d8'; ctx.fillRect(a, top, 5, 114); ctx.fillRect(b - 5, top, 5, 114);
    ctx.fillStyle = '#2f7048'; ctx.beginPath(); ctx.moveTo(c - 15, 200); ctx.lineTo(c + 15, 200); ctx.lineTo(c, 222); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0003'; ctx.fillRect(c - 94, 158, 200, 48); ctx.fillStyle = '#2f7048'; ctx.fillRect(c - 100, 150, 200, 50); ctx.fillStyle = '#fff'; ctx.font = 'bold 30px system-ui'; ctx.fillText(I18n.content('Zielzone', 'Target zone'), c, 176);
    if (!band) { ctx.restore(); return; }
    const pull = at(band.tension), pin = 48, stretch = Math.min(1, band.tension / 96), thick = 17 - stretch * 9, tone = band.broken ? '#a63a2c' : ['#c8503c', '#d9604a', '#e8745c', '#f58d74'][Math.min(3, Math.floor(stretch * 4))];
    const line = (path, colour, width) => { ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); path(); ctx.stroke(); };
    if (band.broken) {
      // Zwei gerissene Enden: links zusammengeschnurrt, rechts am Haken
      const left = () => { ctx.moveTo(pin, mid); ctx.bezierCurveTo(pin + 60, mid - 46, pin + 110, mid - 8, pin + 84, mid + 22); ctx.bezierCurveTo(pin + 60, mid + 46, pin + 30, mid + 16, pin + 66, mid + 4); }, right = () => { ctx.moveTo(pull, mid); ctx.bezierCurveTo(pull - 40, mid + 40, pull - 74, mid + 26, pull - 66, mid - 2); ctx.bezierCurveTo(pull - 58, mid - 28, pull - 92, mid - 34, pull - 108, mid - 14); };
      ctx.save(); ctx.translate(4, 7); line(left, '#0005', 13); line(right, '#0005', 13); ctx.restore(); line(left, tone, 12); line(right, tone, 12); line(left, '#e08a78', 3); line(right, '#e08a78', 3);
    } else {
      // Geschlossenes Band um Stift und Haken: je straffer, desto dünner und heller
      const half = 25 - stretch * 6, loop = () => { ctx.arc(pin, mid, half, Math.PI / 2, Math.PI * 1.5); ctx.lineTo(pull, mid - half); ctx.arc(pull, mid, half, -Math.PI / 2, Math.PI / 2); ctx.closePath(); };
      ctx.save(); ctx.translate(4, 8); line(loop, '#0005', thick); ctx.restore(); line(loop, tone, thick); line(() => { ctx.moveTo(pin, mid - half - thick * .22); ctx.lineTo(pull, mid - half - thick * .22); }, '#ffd0c0', 2.5);
    }
    const knob = sprite('knob', 60, 60, (k) => { k.fillStyle = '#0005'; k.beginPath(); k.arc(33, 36, 19, 0, Math.PI * 2); k.fill(); k.fillStyle = '#55646b'; k.beginPath(); k.arc(28, 28, 19, 0, Math.PI * 2); k.fill(); k.fillStyle = '#b9c5c9'; k.beginPath(); k.arc(28, 26, 16, 0, Math.PI * 2); k.fill(); k.fillStyle = '#e9eff0'; k.beginPath(); k.arc(24, 21, 6, 0, Math.PI * 2); k.fill(); });
    ctx.drawImage(knob, pin - 28, mid - 28);
    // Zeiger am Haken: endet über der Skala, damit jede Zahl lesbar bleibt
    ctx.fillStyle = '#1e2a30'; ctx.fillRect(pull - 5, mid, 10, 62); ctx.beginPath(); ctx.moveTo(pull - 13, 338); ctx.lineTo(pull + 13, 338); ctx.lineTo(pull, 362); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(pull - 2, mid, 4, 66);
    ctx.drawImage(knob, pull - 28, mid - 28);
    if (pressed && !band.broken) { line(() => { ctx.moveTo(pull + 30, mid); ctx.lineTo(pull + 56, mid); ctx.moveTo(pull + 45, mid - 11); ctx.lineTo(pull + 56, mid); ctx.lineTo(pull + 45, mid + 11); }, '#fff', 6); }
    // Merkzettel mit Spannung und Zeit
    const time = (band.time / 1000).toFixed(2), inside = !band.broken && band.tension >= zone.low && band.tension <= zone.high;
    ctx.fillStyle = '#0004'; ctx.fillRect(268, 42, 380, 78); ctx.fillStyle = '#f4ead0'; ctx.fillRect(260, 34, 380, 78); ctx.fillStyle = band.broken ? '#a63a2c' : inside ? '#2f7048' : '#8a6a42'; ctx.fillRect(260, 34, 380, 9);
    ctx.fillStyle = '#33261a'; ctx.font = 'bold 36px system-ui'; ctx.fillText(`${Math.round(band.tension)} / 96`, 352, 79); ctx.fillText(`${de ? time.replace('.', ',') : time} s`, 548, 79); ctx.fillStyle = '#b8a582'; ctx.fillRect(449, 56, 3, 44);
    if (band.broken) { ctx.fillStyle = '#0004'; ctx.fillRect(176, 494, 564, 62); ctx.fillStyle = '#a63a2c'; ctx.fillRect(168, 486, 564, 62); ctx.fillStyle = '#fff'; ctx.font = 'bold 29px system-ui'; ctx.fillText(I18n.content('Gerissen – Punkte bleiben erhalten', 'Snapped — earned time is retained'), 450, 518); }
    ctx.restore();
  },
  "description": "Halte die Spannung im wandernden Zielbereich, ohne dein Band zu zerreißen.",
  "enDescription": "Keep tension inside the moving target zone without snapping your band.",
  "hint": [
    "Dehnen halten oder Leertaste drücken; loslassen entspannt das Band.",
    "Hold Stretch or Space; release to relax the band."
  ],
  "rules": [
    [
      "Alle spielen gleichzeitig mit einem eigenen Band. Die Zielzone bewegt sich nach derselben zufälligen Kurve für alle.",
      "Everyone plays simultaneously with their own band. The target zone follows the same random curve for everyone."
    ],
    [
      "Dehnen halten oder Leertaste drücken erhöht die Spannung; Loslassen senkt sie. Die Skala geht von 0 bis 100.",
      "Holding Stretch or Space increases tension; releasing decreases it. The scale runs from 0 to 100."
    ],
    [
      "Nur innerhalb der grün markierten Zielzone zählt Zeit. Ab 96 reißt das Band und dein Durchgang endet; gesammelte Zeit bleibt erhalten.",
      "Time counts only inside the green target zone. At 96 the band snaps and your run ends; earned time is retained."
    ],
    [
      "Nach Ablauf der Spielzeit oder wenn alle Bänder gerissen sind, gewinnt die meiste Zielzonenzeit. Gleiche Zeit teilt den Sieg, null ist ein Remis. Die Punkte sind Millisekunden.",
      "When time expires or all bands have snapped, most time in the target zone wins. Equal times share victory; zero is a draw. Points are milliseconds."
    ],
    [
      "Server berechnet Spannung, Zone und Punkte in festen 50-ms-Schritten. Fehlende Eingaben nach 350 ms entspannen; Pause hält alle an. Option: Zielzone wird kleiner.",
      "The server calculates tension, zone and score in fixed 50 ms steps. Missing input after 350 ms relaxes tension; pause stops everyone. Option: shrinking target zone."
    ]
  ]
});
