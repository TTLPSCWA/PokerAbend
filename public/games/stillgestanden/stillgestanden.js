'use strict';
// Szene „Ampelstrecke“: Sportplatz in der Dämmerung. Bahn, Zielbogen und Ampelmast liegen im Boden (orte/stillgestanden-feld.svg).
(() => {
  const tx = I18n.content;
  const LIGHT = { green: '#4ac26b', amber: '#f0b429', red: '#e5483f' };
  // Ampellicht mit Zeichen: Balken = stehen, Punkt = Achtung, Pfeil = laufen. So trägt nicht nur die Farbe.
  function lamp(c, y, on, name) {
    if (on) { c.fillStyle = LIGHT[name]; c.globalAlpha = .28; c.beginPath(); c.arc(46, y, 32, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = on ? LIGHT[name] : '#33383c'; c.beginPath(); c.arc(46, y, 22, 0, Math.PI * 2); c.fill();
    c.fillStyle = on ? '#fff' : '#4b5257'; c.beginPath();
    if (name === 'red') c.rect(33, y - 4, 26, 8); else if (name === 'amber') c.arc(46, y, 6, 0, Math.PI * 2); else { c.moveTo(46, y - 14); c.lineTo(59, y); c.lineTo(51, y); c.lineTo(51, y + 13); c.lineTo(41, y + 13); c.lineTo(41, y); c.lineTo(33, y); c.closePath(); }
    c.fill();
  }
  arcadeGame({
    id: 'stillgestanden', kind: 'freeze', de: 'Stillgestanden!', en: 'Freeze!', tag: 'Ampelstrecke', colors: ['#2b2a2a', '#e5483f'],
    brief: ['Bei Grün laufen, bei Rot stillstehen – wer sich bewegt, muss zurück.', 'Run on green, freeze on red – move and you go back.'],
    alt: ['Laufstrecke mit Ampel. Jede Spielfigur läuft in ihrer Bahn nach oben zum Ziel. Fortschritt steht unter dem Feld.', 'Race track with a traffic light. Each token runs up its lane to the finish. Progress is below the field.'],
    hint: ['Laufen: ↑, W oder Leertaste halten; am Handy den Laufknopf halten.', 'Run: hold ↑, W or Space; hold the run button on a phone.'],
    fair: ['Der Server wählt die Signale zufällig und entscheidet über Strafen. Nach dem Wechsel auf Rot gibt es eine Gnadenfrist, die sich um deine selbst gemessene Verzögerung verlängert (höchstens 200 ms).', 'The server picks the signals at random and decides penalties. After the switch to red there is a grace period that grows with your self-measured delay (at most 200 ms).'],
    rules: [
      ['Alle starten an derselben Linie und laufen in Echtzeit zum Ziel. Laufen: ↑, W oder Leertaste halten, am Handy den Laufknopf halten.', 'Everyone starts at the same line and runs to the finish in real time. Run: hold ↑, W or Space; hold the run button on a phone.'],
      ['Bei Grün darfst du laufen. Gelb kündigt Rot an, bei Rot musst du stillstehen – die Signale kommen zufällig.', 'You may run on green. Amber announces red; on red you must stand still – the signals come at random.'],
      ['Wer sich bei Rot bewegt, geht zurück zum Start (oder steht ohne Rückkehr zwei Sekunden still). Nach dem Wechsel auf Rot gibt es eine kurze, an deine Verbindung angepasste Gnadenfrist.', 'If you move on red you go back to the start (or, without return, stand still for two seconds). After the switch to red there is a short grace period adapted to your connection.'],
      ['Optional gibt es ein Fake-Signal: ein kurzes Rot ohne Strafe.', 'Optionally there is a fake signal: a brief red without penalty.'],
      ['Wer zuerst das Ziel erreicht, gewinnt; läuft die Zeit ab, gewinnt der weiteste Lauf. Der Server entscheidet über Signale, Bewegung und Strafen.', 'The first to reach the finish wins; when time runs out the furthest run wins. The server decides signals, movement and penalties.'],
    ],
    state: (f) => f.signal === 'green' ? tx('GRÜN – laufen!', 'GREEN – run!') : f.signal === 'amber' ? tx('GELB – gleich Rot!', 'AMBER – red is coming!') : tx('ROT – stillstehen!', 'RED – stand still!'),
    row: (p) => `${Math.round((p.prog || 0) * 100)} %${p.stun > 0 ? ' ⏸' : ''}`,
    background(c) { // einfacher Ersatz, bis der Boden geladen ist
      c.fillStyle = '#40624c'; c.fillRect(0, 0, 900, 600); c.fillStyle = '#9a4a3c'; c.fillRect(87, 0, 740, 600); c.fillStyle = '#e7e0cf'; c.fillRect(87, 560, 740, 7);
      for (let i = 0; i < 38; i++) { c.fillStyle = i % 2 ? '#f3eede' : '#23282b'; c.fillRect(78 + i * 20, 52, 20, 14); c.fillStyle = i % 2 ? '#23282b' : '#f3eede'; c.fillRect(78 + i * 20, 66, 20, 14); }
    },
    paint(c, v) {
      const f = v.f, still = motionOff(), xs = v.bodies.map((p) => p.x).sort((a, b) => a - b), gap = xs.length > 1 ? xs[1] - xs[0] : 96;
      // Bahnen: besetzte sind heller, haben Startblock und Nummer; die Linien laufen über die ganze Breite der Bahn.
      c.fillStyle = '#ffffff14'; { const l = Math.max(87, xs[0] - gap / 2), r = Math.min(827, xs.at(-1) + gap / 2); c.fillRect(l, 90, r - l, 470); }
      c.fillStyle = '#e7e0cf8c'; for (let x = xs[0] - gap / 2 - Math.floor((xs[0] - gap / 2 - 96) / gap) * gap; x < 822; x += gap) c.fillRect(x - 1.5, 90, 3, 470);
      c.textAlign = 'center'; c.font = 'bold 16px system-ui';
      xs.forEach((x, i) => { c.fillStyle = '#23282b'; c.fillRect(x - 21, 552, 15, 8); c.fillRect(x + 6, 552, 15, 8); c.fillStyle = '#f3eede'; c.fillText(String(i + 1), x, 580); });
      c.fillStyle = '#1d2226'; c.beginPath(); c.roundRect(12, 118, 68, 204, 18); c.fill(); c.fillStyle = '#3a4248'; c.beginPath(); c.roundRect(12, 118, 10, 204, 5); c.fill();
      lamp(c, 160, f.signal === 'red', 'red'); lamp(c, 220, f.signal === 'amber', 'amber'); lamp(c, 280, f.signal === 'green', 'green');
      // Rahmen um die Bahn: Gelb gestrichelt, Rot durchgezogen. Er pulsiert nur mit Bewegung.
      if (f.signal !== 'green') {
        c.save(); c.beginPath(); c.roundRect(86, 7, 742, 582, 18); c.strokeStyle = f.signal === 'red' ? '#fff' : '#23282b'; c.lineWidth = 14; c.stroke();
        c.globalAlpha = still ? 1 : .88 + Math.sin(v.now / 90) * .12; c.strokeStyle = LIGHT[f.signal]; c.lineWidth = 9; if (f.signal === 'amber') c.setLineDash([34, 16]); c.stroke(); c.restore();
      }
      for (const p of [...v.bodies].sort((a, b) => a.y - b.y)) {
        ArcadeDraw.token(c, p, v, p.y - (p.stun > 0 && !still ? 4 + Math.sin(v.now / 70) * 3 : 0));
        if (p.stun > 0) { c.fillStyle = '#23282b'; c.beginPath(); c.arc(p.x + 21, p.y - 15, 13, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.fillRect(p.x + 15, p.y - 21, 4, 12); c.fillRect(p.x + 23, p.y - 21, 4, 12); } // Pausenzeichen: gesperrt
        ArcadeDraw.label(c, v.name(p.id), p.x, Math.max(106, p.y - 34), p.id === v.self ? 21 : 16);
        if (f.elapsed - p.hitAt < 900 && p.hitAt >= 0) ArcadeDraw.label(c, tx('Bewegt!', 'Moved!'), p.x, p.y - 58, 20);
        if (p.done) { c.fillStyle = '#23282b'; c.fillRect(p.x + 24, p.y - 34, 4, 46); for (let k = 0; k < 9; k++) { c.fillStyle = k % 2 ? '#23282b' : '#fff'; c.fillRect(p.x + 28 + k % 3 * 8, p.y - 34 + Math.floor(k / 3) * 7, 8, 7); } } // Zielfahne
      }
    },
  });
})();
