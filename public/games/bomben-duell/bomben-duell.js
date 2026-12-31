'use strict';
// Szene „Sprengwerkstatt“: Steinbruch. Platten und feste Pfeiler liegen im Boden (orte/bomben-duell-feld.svg), hier kommen Kisten, Bomben und Flammen dazu.
(() => {
  const tx = I18n.content, T = 60, FUSE = 2200, FLAME = 450;
  const sprites = new Map(); // einmal gemalt, danach kopiert
  function sprite(key, draw) {
    if (!sprites.has(key)) { const c = document.createElement('canvas'); c.width = 72; c.height = 72; draw(c.getContext('2d')); sprites.set(key, c); }
    return sprites.get(key);
  }
  const crate = () => sprite('kiste', (c) => {
    c.fillStyle = '#0000003d'; c.beginPath(); c.moveTo(55, 12); c.lineTo(66, 22); c.lineTo(66, 65); c.lineTo(14, 65); c.lineTo(14, 56); c.closePath(); c.fill();
    c.fillStyle = '#c08a4a'; c.fillRect(4, 4, 52, 52); c.fillStyle = '#e0b173'; c.fillRect(4, 4, 52, 20); c.strokeStyle = '#c99a5b'; c.lineWidth = 2; for (const x of [21, 39]) { c.beginPath(); c.moveTo(x, 5); c.lineTo(x, 23); c.stroke(); }
    c.fillStyle = '#6f4820'; c.fillRect(4, 23, 52, 3); c.strokeStyle = '#7a5126'; c.lineWidth = 5; c.strokeRect(7, 28, 46, 25); c.beginPath(); c.moveTo(9, 30); c.lineTo(51, 51); c.stroke();
  });
  const flame = () => sprite('flamme', (c) => {
    for (const [colour, outer, inner] of [['#f0642a', 34, 25], ['#ffb03a', 25, 16], ['#fff1b8', 14, 8]]) { c.fillStyle = colour; c.beginPath(); for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2 + .2, r = k % 2 ? inner : outer - k % 3 * 2; c.lineTo(36 + Math.cos(a) * r, 36 + Math.sin(a) * r); } c.closePath(); c.fill(); }
  });
  // Name über der Figur, in der obersten Reihe darunter; am Rand rückt er ins Feld.
  function label(c, text, p, size) {
    c.font = `bold ${arenaText(size)}px system-ui`; const half = c.measureText(text).width / 2 + 5;
    ArcadeDraw.label(c, text, Math.max(half, Math.min(900 - half, p.x)), p.y < 50 ? p.y + 36 : p.y - 30, size);
  }
  arcadeGame({
    id: 'bomben-duell', kind: 'bomb', de: 'Bomben-Duell', en: 'Bomb Duel', tag: 'Sprengwerkstatt', colors: ['#33261f', '#ff8a3d'],
    brief: ['Bomben legen, Kisten sprengen und rechtzeitig in Deckung gehen.', 'Place bombs, blast crates and take cover in time.'],
    alt: ['Raster mit Pfeilern, Kisten, Bomben und Spielfiguren. Punkte stehen unter dem Feld.', 'Grid with pillars, crates, bombs and tokens. Scores are below the field.'],
    hint: ['Bewegen: Pfeiltasten/WASD, Bombe: Leertaste; am Handy Richtungsknöpfe und Bombenknopf.', 'Move: arrow keys/WASD, bomb: Space; direction pad and bomb button on a phone.'],
    fair: ['Die Zündschnur ist für alle sichtbar. Der Server berechnet Bewegung, Explosion, Kettenreaktion und Punkte; der Client sendet nur Richtungen und das Legen.', 'The fuse is visible to everyone. The server computes movement, blasts, chain reactions and points; the client only sends directions and placing.'],
    rules: [
      ['Alle bewegen sich gleichzeitig Feld für Feld auf einem Raster mit festen Pfeilern und zerstörbaren Kisten (Pfeiltasten/WASD oder Richtungsknöpfe).', 'Everyone moves simultaneously, cell by cell, on a grid with fixed pillars and destructible crates (arrow keys/WASD or direction buttons).'],
      ['Mit Leertaste oder Bombenknopf legst du eine Bombe (eine gleichzeitig). Ihre Zündschnur ist sichtbar und läuft etwa zwei Sekunden.', 'Space or the bomb button places a bomb (one at a time). Its fuse is visible and burns for about two seconds.'],
      ['Die Explosion reicht zwei Felder in vier Richtungen, wird von Pfeilern gestoppt, sprengt die erste Kiste und zündet andere Bomben. Wer in den Flammen steht, scheidet aus.', 'The blast reaches two cells in four directions, is stopped by pillars, destroys the first crate and sets off other bombs. Anyone standing in the flames is out.'],
      ['Pro Runde gibt es so viele Punkte, wie vor dir ausgeschieden sind; Überlebende erhalten die Zahl aller Ausgeschiedenen. Nach den eingestellten Runden gewinnt die höchste Summe.', 'Each round you score as many points as players left before you; survivors score the number of everyone eliminated. After the set rounds the highest total wins.'],
      ['Der Server berechnet Bewegung, Zündschnur, Explosion und Punkte; Eingaben vom Client sind nur Richtungen und das Legen.', 'The server computes movement, fuse, blast and points; client input is only directions and placing.'],
    ],
    state: (f, S) => { const m = f.bodies.find((p) => p.id === S.you?.id); return `${tx('Runde', 'Round')} ${f.q + 1}/${f.total} · ${m?.alive ? tx('im Spiel', 'in play') : tx('ausgeschieden', 'out')}`; },
    row: () => tx('im Spiel', 'in play'),
    background(c) { // einfacher Ersatz, bis der Boden geladen ist
      c.fillStyle = '#77726d'; c.fillRect(0, 0, 900, 600);
      for (let y = 1; y < 10; y += 2) for (let x = 1; x < 15; x += 2) { c.fillStyle = '#5a6472'; c.fillRect(x * T + 3, y * T + 3, T - 6, T - 6); c.fillStyle = '#a3adb8'; c.fillRect(x * T + 3, y * T + 3, T - 6, 38); }
    },
    paint(c, v) {
      const f = v.f, still = motionOff();
      for (let i = 0; i < f.cells.length; i++) if (f.cells[i] === '2') c.drawImage(crate(), i % 15 * T, Math.floor(i / 15) * T);
      for (const [i, until] of f.flames) {
        const x = i % 15 * T, y = Math.floor(i / 15) * T, a = Math.max(0, Math.min(1, (until - v.t) / FLAME));
        c.fillStyle = `rgba(255,${120 + 80 * a | 0},40,${.3 + a * .4})`; c.fillRect(x + 1, y + 1, T - 2, T - 2);
        c.globalAlpha = .3 + a * .7; c.drawImage(flame(), x - 6, y - 6); c.globalAlpha = 1;
      }
      for (const b of f.bombs) {
        const x = b.cx * T + T / 2, y = b.cy * T + T / 2, left = b.explodeAt - v.t, urgent = left < 700, pulse = still ? 1 : 1 + Math.sin(v.t / (urgent ? 40 : 120)) * .08;
        c.fillStyle = '#0000003d'; c.beginPath(); c.ellipse(x + 6, y + 22, 21, 7, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(x, y); c.scale(pulse, pulse);
        // Kurz vor der Zündung: roter Ring, mit Bewegung blinkt dazu der Körper.
        if (urgent) { c.strokeStyle = '#ff4a2e'; c.lineWidth = 5; c.beginPath(); c.arc(0, 4, 25, 0, Math.PI * 2); c.stroke(); }
        c.fillStyle = urgent && (still || Math.floor(v.t / 80) % 2) ? '#8c1f1a' : '#17171c'; c.strokeStyle = '#c3c6cf'; c.lineWidth = 3; c.beginPath(); c.arc(0, 4, 19, 0, Math.PI * 2); c.fill(); c.stroke();
        c.fillStyle = '#ffffff4d'; c.beginPath(); c.ellipse(-7, -4, 6, 3.5, -.7, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#e0b05c'; c.lineWidth = 4; c.beginPath(); c.moveTo(8, -12); c.quadraticCurveTo(14, -22, 20, -18); c.stroke();
        c.fillStyle = '#ff7a2e'; c.beginPath(); c.arc(21, -19, 5 + (left / FUSE) * 3, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff1b8'; c.beginPath(); c.arc(21, -19, 2.5, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      for (const p of v.bodies) if (p.alive) {
        ArcadeDraw.token(c, p, v, p.y - 4, 20);
        label(c, v.name(p.id).slice(0, 10), p, p.id === v.self ? 20 : 16);
      }
    },
  });
})();
