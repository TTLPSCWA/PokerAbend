'use strict';
// Szene „Winterfenster“: großes Fenster zur verschneiten Stadt (orte/geschenkfaenger-feld.svg), gefangen wird über dem Fensterbrett.
(() => {
  const tx = I18n.content;
  const FLOOR = 545, KIND = { small: ['#d6453d', '#f1d78a', 24], big: ['#4a7fd1', '#fff2c8', 34], gold: ['#f0c23b', '#8c3b2e', 30] };
  const itemY = (i, t) => -30 + (t - i.t0) * i.speed / 1000;
  const sprites = new Map(); // einmal gemalt, danach kopiert
  function sprite(key, w, h, draw) {
    if (!sprites.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); sprites.set(key, c); }
    return sprites.get(key);
  }
  const thing = (kind) => sprite(kind, 80, 80, (c) => {
    c.translate(40, 42);
    if (kind === 'bomb') {
      c.fillStyle = '#e9edf5'; c.beginPath(); c.arc(0, 0, 24, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#16171d'; c.beginPath(); c.arc(0, 0, 21, 0, Math.PI * 2); c.fill(); c.fillStyle = '#4b5061'; c.beginPath(); c.ellipse(-8, -9, 7, 4, -.7, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#16171d'; c.save(); c.rotate(.6); c.fillRect(-7, -27, 14, 9); c.restore();
      c.strokeStyle = '#d9a95c'; c.lineWidth = 4; c.beginPath(); c.moveTo(14, -21); c.quadraticCurveTo(20, -32, 28, -26); c.stroke();
      c.fillStyle = '#ff8a3d'; star(c, 29, -26, 10, 5, 8); c.fillStyle = '#fff0b8'; c.beginPath(); c.arc(29, -26, 3, 0, Math.PI * 2); c.fill();
      return;
    }
    const [box, ribbon, s] = KIND[kind], h = s / 2;
    if (kind === 'gold') { c.fillStyle = '#ffe9a0'; star(c, 0, 0, 33, 24, 12); } // Strahlenkranz: Gold ist auch ohne Farbe zu erkennen
    c.fillStyle = box; c.fillRect(-h, -h, s, s); c.fillStyle = '#ffffff4d'; c.fillRect(-h, -h, s, s * .3); c.fillStyle = '#0000002e'; c.fillRect(h - s * .16, -h + s * .3, s * .16, s * .7);
    c.fillStyle = ribbon; c.fillRect(-3, -h, 6, s); c.fillRect(-h, 0, s, 5);
    c.strokeStyle = ribbon; c.lineWidth = 4; c.beginPath(); c.ellipse(-7, -h - 4, 7, 4, .5, 0, Math.PI * 2); c.ellipse(7, -h - 4, 7, 4, -.5, 0, Math.PI * 2); c.stroke();
  });
  function star(c, x, y, outer, inner, n) { c.beginPath(); for (let k = 0; k < n * 2; k++) { const a = k / n * Math.PI, r = k % 2 ? inner : outer; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); }
  // Weidenkorb mit Henkel; das Band trägt die Spielerfarbe, der eigene Korb einen weißen Rand.
  const basket = (w, colour, self) => sprite(`basket:${w}:${colour}:${self}`, w + 20, 80, (c) => {
    const l = 10, r = w + 10, body = () => { c.beginPath(); c.moveTo(l, 30); c.lineTo(r, 30); c.lineTo(r - 12, 66); c.lineTo(l + 12, 66); c.closePath(); };
    c.strokeStyle = '#5f3f22'; c.lineWidth = 9; c.beginPath(); c.ellipse(w / 2 + 10, 30, w * .36, 24, 0, Math.PI, 0); c.stroke(); c.strokeStyle = '#c6965a'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#b98549'; body(); c.fill(); c.save(); body(); c.clip();
    for (let y = 40, k = 0; y < 68; y += 9, k++) for (let x = l - 6 + k % 2 * 9; x < r; x += 18) { c.fillStyle = '#d6a767'; c.fillRect(x, y, 11, 6); c.fillStyle = '#8d5f31'; c.fillRect(x + 11, y, 2, 6); }
    c.fillStyle = colour; c.fillRect(0, 29, w + 20, 13); c.fillStyle = '#ffffff55'; c.fillRect(0, 29, w + 20, 4); c.restore();
    c.lineJoin = 'round'; c.strokeStyle = self ? '#fff' : '#152523'; c.lineWidth = self ? 5 : 3; body(); c.stroke();
  });
  arcadeGame({
    id: 'geschenkfaenger', kind: 'gift', de: 'Geschenkfänger', en: 'Gift Catch', tag: 'Winterfenster', colors: ['#1d2a4a', '#f1d78a'],
    brief: ['Fang die fallenden Geschenke und weich den Bomben aus.', 'Catch the falling gifts and dodge the bombs.'],
    alt: ['Gemeinsamer Geschenkfall. Dein Korb hat einen weißen Rand. Punkte stehen unter dem Feld.', 'Shared gift fall. Your basket has a white outline. Scores are below the field.'],
    hint: ['Korb bewegen: Pfeiltasten oder A/D, am Handy die Knöpfe halten.', 'Move the basket: arrow keys or A/D; hold the buttons on a phone.'],
    fair: ['Alle sehen denselben Fall (gleicher Seed), jede Person fängt für sich. Körbe, Fall und Treffer berechnet der Server nach seiner Uhr.', 'Everyone sees the same fall (same seed) and catches for themselves. The server computes baskets, fall and catches on its own clock.'],
    rules: [
      ['Alle sehen denselben Fall von Geschenken und Bomben (gleicher Seed); jede Person fängt mit dem eigenen Korb.', 'Everyone sees the same fall of gifts and bombs (same seed); each person catches with their own basket.'],
      ['Den Korb bewegst du nach links und rechts: Pfeiltasten, A/D oder die gehaltenen Knöpfe am Handy.', 'Move the basket left and right: arrow keys, A/D or the held buttons on a phone.'],
      ['Kleine Geschenke geben 10, große 20 Punkte; optional gibt es goldene Geschenke mit 50. Eine Bombe nimmt 30 Punkte weg (nie unter null).', 'Small gifts give 10, large ones 20 points; optionally golden gifts give 50. A bomb takes away 30 points (never below zero).'],
      ['Optional wird der Korb mit jeder Bombe kleiner.', 'Optionally the basket shrinks with every bomb.'],
      ['Der Server berechnet Korb, Fall und Treffer; nach Ablauf der Spielzeit gewinnt die höchste Punktzahl, Gleichstand teilt den Sieg.', 'The server computes basket, fall and catches; when time is up the highest score wins and a tie shares the win.'],
    ],
    state: (f, S) => { const m = f.bodies.find((p) => p.id === S.you?.id); return `${tx('Dein Stand', 'Your score')}: ${m?.points ?? 0}`; },
    row: (p) => `${tx('Korb', 'Basket')} ${Math.round(p.w / 1.1)} %`,
    background(c) { // einfacher Ersatz, bis der Boden geladen ist
      c.fillStyle = '#1c2c54'; c.fillRect(0, 0, 900, 600); c.fillStyle = '#d7e2ef'; c.fillRect(0, 562, 900, 12); c.fillStyle = '#b9855a'; c.fillRect(0, 572, 900, 28);
    },
    paint(c, v) {
      const f = v.f, caught = new Set((f.fx || []).filter((x) => x.kind !== 'bomb').map((x) => x.id));
      c.save(); c.beginPath(); c.rect(16, 16, 868, 584); c.clip(); // hinter dem Fensterrahmen hervor
      for (const i of f.items) { const y = itemY(i, v.t); if (y > 640 || y < -60 || (caught.has(i.id) && y >= FLOOR - 6)) continue; c.drawImage(thing(i.kind), i.x - 40, y - 42); }
      c.restore();
      for (const p of [...v.bodies].sort((a, b) => (a.id === v.self) - (b.id === v.self))) { // der eigene Korb liegt vorn
        const self = p.id === v.self, w = p.w || 110;
        c.globalAlpha = self ? 1 : .8; c.drawImage(basket(Math.round(w), v.color(p.i), self), p.x - w / 2 - 10, FLOOR - 44); c.globalAlpha = 1;
        const name = v.name(p.id), size = arenaText(self ? 22 : 17), half = name.length * size * .3; ArcadeDraw.label(c, name, Math.max(half + 6, Math.min(894 - half, p.x)), FLOOR + 46, size);
        if (p.hit && f.elapsed - p.hit < 500) { c.fillStyle = '#ff586d55'; c.beginPath(); c.arc(p.x, FLOOR, w / 2 + 12, 0, Math.PI * 2); c.fill(); }
      }
      const me = v.me;
      for (const x of f.fx || []) { const age = f.elapsed - x.at; if (age > 800 || !me) continue; c.save(); c.globalAlpha = 1 - age / 800; ArcadeDraw.label(c, (x.gain > 0 ? '+' : '') + x.gain, me.x, FLOOR - 40 - (motionOff() ? 0 : age / 12), 30); c.restore(); }
      ArcadeDraw.label(c, String(me?.points ?? 0), 62, 62, 38);
    },
  });
})();
