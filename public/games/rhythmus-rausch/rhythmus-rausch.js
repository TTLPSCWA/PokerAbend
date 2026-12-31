'use strict';
// Szene „Neon-Bühne“: Konzerthalle (orte/rhythmus-rausch.svg), Bühne aus dem Erlebnis-Paket, hier Bahnen, Noten und Anzeigetafel.
(() => {
  const tx = I18n.content;
  const LINE = 500, SPEED = 520 / 2300, LANE_COLORS = ['#f1d78a', '#7ad7c1', '#ef8196', '#9ab4ff'];
  const GRADE = { p: ['PERFECT', '#ffe27a'], g: ['GOOD', '#8fe3b0'], o: ['OK', '#b8c4d8'], m: ['MISS', '#ff7a8a'] };
  const geometry = (lanes) => { const lw = lanes === 1 ? 240 : 124; return { lw, x0: 450 - lanes * lw / 2 - 40 }; };
  globalThis.RhythmusStage = { LINE, geometry }; // Trefferlinie und Bahnen für das Erlebnis-Modul (nur Darstellung)
  // Pfeil der Bahn wie auf der Tastatur (← ↓ ↑ →): So unterscheiden sich die Noten nicht nur in der Farbe.
  function arrow(c, x, y, lane) { c.save(); c.translate(x, y); c.rotate([Math.PI, Math.PI / 2, -Math.PI / 2, 0][lane]); c.beginPath(); c.moveTo(11, 0); c.lineTo(0, -9); c.lineTo(0, -3.5); c.lineTo(-10, -3.5); c.lineTo(-10, 3.5); c.lineTo(0, 3.5); c.lineTo(0, 9); c.closePath(); c.fill(); c.restore(); }
  arcadeGame({
    id: 'rhythmus-rausch', kind: 'rhythm', de: 'Rhythmus-Rausch', en: 'Rhythm Rush', tag: 'Neon-Bühne', colors: ['#2a2150', '#7ad7c1'],
    brief: ['Tippe im Takt: Je genauer, desto mehr Punkte.', 'Tap on the beat: the more precise, the more points.'],
    alt: ['Bahnen mit herabfallenden Noten und Trefferlinie. Punkte und Serie stehen im Feld und darunter.', 'Lanes with falling notes and a hit line. Scores and combo are in the field and below.'],
    hint: ['Tasten D F J K oder Pfeiltasten, am Handy die Felder tippen.', 'Keys D F J K or arrow keys; tap the pads on a phone.'],
    fair: ['Alle bekommen dieselbe Notenfolge. Der Server wertet jeden Tipp mit der Serverzeit; nur die selbst gemessene Verzögerung deiner Verbindung (höchstens 200 ms) wird ausgeglichen.', 'Everyone gets the same note chart. The server judges every tap by server time; only your connection\'s self-measured delay (at most 200 ms) is compensated.'],
    rules: [
      ['Alle bekommen dieselbe Notenfolge (gleicher Seed); die Noten laufen in vier Bahnen auf die Trefferlinie zu.', 'Everyone gets the same note chart (same seed); the notes run towards the hit line in four lanes.'],
      ['Tippe die Bahn genau dann, wenn die Note die Linie erreicht: Tasten D F J K oder ← ↓ ↑ →, am Handy die vier Felder.', 'Tap the lane exactly when the note reaches the line: keys D F J K or ← ↓ ↑ →, the four pads on a phone.'],
      ['Perfekt (±60 ms) gibt 100, gut (±130 ms) 60 und knapp (±200 ms) 25 Punkte. Serien aus perfekten und guten Treffern geben bis zu 50 Bonuspunkte pro Note.', 'Perfect (±60 ms) gives 100, good (±130 ms) 60 and close (±200 ms) 25 points. Streaks of perfect and good hits give up to 50 bonus points per note.'],
      ['Verpasste Noten und Fehltipps unterbrechen die Serie; ein Fehltipp kostet 10 Punkte.', 'Missed notes and stray taps break the streak; a stray tap costs 10 points.'],
      ['Der Server wertet jeden Tipp mit seiner Zeit; nur die selbst gemessene Verzögerung deiner Verbindung (höchstens 200 ms) wird ausgeglichen. Die höchste Punktzahl gewinnt.', 'The server judges every tap by its own time; only your connection\'s self-measured delay (at most 200 ms) is compensated. The highest score wins.'],
    ],
    state: () => tx('Im Takt tippen', 'Tap on the beat'),
    row: (p) => `${tx('Serie', 'Combo')} ${p.combo}`,
    background(c) { c.fillStyle = '#1a1335'; c.fillRect(0, 0, 900, 600); }, // nur ohne Erlebnis-Paket
    paint(c, v) {
      const f = v.f, lanes = f.lanes, { lw, x0 } = geometry(lanes);
      for (let i = 0; i < lanes; i++) {
        const x = x0 + i * lw, glow = Math.max(0, 1 - (v.now - v.flash[i]) / 160);
        c.fillStyle = `rgba(255,255,255,${.05 + glow * .22})`; c.fillRect(x + 3, 0, lw - 6, 600);
        c.fillStyle = LANE_COLORS[lanes === 1 ? 0 : i] + '33'; c.fillRect(x + 3, LINE - 30, lw - 6, 60);
        c.strokeStyle = LANE_COLORS[lanes === 1 ? 0 : i]; c.lineWidth = 2; c.strokeRect(x + 3, LINE - 30, lw - 6, 60);
      }
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, LINE); c.lineTo(x0 + lanes * lw, LINE); c.stroke();
      for (const n of f.notes) {
        if (n.j === 'p' || n.j === 'g' || n.j === 'o') continue;
        const y = LINE - (n.t - v.t) * SPEED; if (y < -30 || y > 640) continue;
        const x = x0 + n.lane * lw; c.globalAlpha = n.j === 'm' ? .3 : 1; c.fillStyle = LANE_COLORS[lanes === 1 ? 0 : n.lane];
        c.beginPath(); c.roundRect(x + 14, y - 14, lw - 28, 28, 10); c.fill(); c.fillStyle = '#ffffff59'; c.beginPath(); c.roundRect(x + 18, y - 11, lw - 36, 6, 3); c.fill();
        c.fillStyle = '#1a1335'; if (lanes > 1) arrow(c, x + lw / 2, y + 1, n.lane); c.globalAlpha = 1;
      }
      const last = f.last;
      if (last && f.elapsed - last.at < 700) {
        const key = last.grade === 'perfect' ? 'p' : last.grade === 'good' ? 'g' : last.grade === 'ok' ? 'o' : last.grade === 'miss' ? 'm' : null, [text, color] = key ? GRADE[key] : ['STRAY', '#ff9a7a'];
        c.save(); c.globalAlpha = 1 - (f.elapsed - last.at) / 700; c.fillStyle = color; c.font = 'bold 44px system-ui'; c.textAlign = 'center'; c.fillText(text, x0 + lanes * lw / 2, LINE - 70 - (motionOff() ? 0 : (f.elapsed - last.at) / 20)); c.restore();
      }
      // Anzeigetafel rechts: eigener Stand, darunter die öffentliche Rangliste aller Spielenden
      const me = v.me, ranks = [...v.bodies].sort((a, b) => b.points - a.points), tight = arenaText(18) > 22, bh = tight ? 84 : 100 + ranks.length * 26; // am Handy steht die Rangliste nur unter dem Feld, dort ist sie lesbar
      c.fillStyle = '#4d446c'; c.fillRect(790, 24, 5, 36); c.fillRect(861, 24, 5, 36);
      c.fillStyle = '#5b5280'; c.beginPath(); c.roundRect(712, 58, 180, bh, 10); c.fill(); c.fillStyle = '#0f0b1f'; c.beginPath(); c.roundRect(716, 62, 172, bh - 8, 7); c.fill();
      c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = 'bold 34px system-ui'; c.fillText(String(me?.points ?? 0), 728, 98);
      c.font = `bold ${arenaText(18)}px system-ui`; c.fillStyle = me?.combo > 1 ? '#ffe27a' : '#a79fc4'; c.fillText(me?.combo > 1 ? `${tx('Serie', 'Combo')} ×${me.combo}` : tx('Punkte', 'Points'), 728, tight ? 130 : 122);
      if (tight) return;
      c.fillStyle = '#3d3460'; c.fillRect(728, 131, 148, 2); c.font = '600 18px system-ui';
      ranks.forEach((p, k) => { c.fillStyle = p.id === v.self ? '#fff' : '#c9c3e0'; c.textAlign = 'left'; c.fillText(`${k + 1}. ${v.name(p.id).slice(0, 10)}`, 728, 154 + k * 26, 104); c.textAlign = 'right'; c.fillText(String(p.points), 878, 154 + k * 26); });
    },
  });
})();
