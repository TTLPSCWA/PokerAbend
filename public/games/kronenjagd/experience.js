// EXP-042 Kronenjagd: Burghof mit Teppich und Thron. Die Krone ist ein goldenes Objekt, das im Bogen von Kopf zu Kopf springt;
// daneben läuft der Krönchen-Zähler hoch. Highlight: 30 Sekunden durchgehend gekrönt – die Thronsaal-Banner wehen.
// Alles wird aus den Frames gezeichnet, die der Server allen schickt (Positionen, Träger, Punkte) – es gibt hier keine Geheimnisse.
import { t, spriteCache } from '../experience-common.js';
const ARC = 420, REIGN = 30000, BANNERS = 3200;
let arc = null, streak = null, banners = 0, pop = { points: -1, at: 0 }, hailed = null;

/** Wer hat die Krone übernommen, und was heißt das für diese Ansicht? */
export function transfer(next, prev, me) {
  const now = next?.crown?.holder || null, before = prev?.crown?.holder || null;
  if (!now || now === before) return null;
  return { to: now, from: before, kind: now === me ? 'crown' : before === me ? 'lost' : 'steal' };
}
/** Durchgehende Herrschaft in Millisekunden. `since` ist der Zeitpunkt der Übernahme (Spielzeit). */
export const reign = (frame, since) => (frame?.crown?.holder && since ? Math.max(0, frame.elapsed - since.at) : 0);

// Eigene Krone: fünf Zacken, Reif und Steine.
function crown(ctx, x, y, size = 1, tilt = 0) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(size, size);
  ctx.fillStyle = '#f2c94c'; ctx.strokeStyle = '#7a5410'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-22, 10); ctx.lineTo(-26, -12); ctx.lineTo(-13, -1); ctx.lineTo(0, -20); ctx.lineTo(13, -1); ctx.lineTo(26, -12); ctx.lineTo(22, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9a520'; ctx.fillRect(-22, 5, 44, 7); ctx.strokeRect(-22, 5, 44, 7);
  for (const [dx, colour] of [[-13, '#c0392b'], [0, '#2f6fd0'], [13, '#2f9a55']]) { ctx.fillStyle = colour; ctx.beginPath(); ctx.arc(dx, 8.5, 2.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff7d6'; for (const [dx, dy] of [[-26, -12], [0, -20], [26, -12]]) { ctx.beginPath(); ctx.arc(dx, dy, 3, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
function banner(ctx, x, wave) {
  ctx.save(); ctx.translate(x, 0);
  ctx.fillStyle = '#7a1f2b'; ctx.strokeStyle = '#f2c94c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(34, 0); ctx.lineTo(34 + wave, 120); ctx.lineTo(wave, 96); ctx.lineTo(-34 + wave, 120); ctx.closePath(); ctx.fill(); ctx.stroke();
  crown(ctx, wave * 0.5, 48, 0.8);
  ctx.restore();
}

// Hof mit Bordstein: Platten, Teppichkreuz mit Fransen und in der Mitte der Thron auf einem runden Podest.
function courtyard(ctx, a) {
  const { width: w, height: h } = a, cx = w / 2, cy = h / 2, box = (x, y, bw, bh, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, bw, bh, r); ctx.fill(); }, disc = (r, fill, dy = 0) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(cx, cy + dy, r, 0, Math.PI * 2); ctx.fill(); };
  box(5, 8, w - 5, h - 8, 12, '#221c33'); box(0, 0, w - 4, h - 8, 12, '#958aa6');
  ctx.strokeStyle = '#7a6f8e'; ctx.lineWidth = 3; ctx.beginPath();
  for (let x = 70; x < w - 20; x += 76) { ctx.moveTo(x, 1); ctx.lineTo(x, 11); ctx.moveTo(x, h - 19); ctx.lineTo(x, h - 9); }
  for (let y = 66; y < h - 20; y += 76) { ctx.moveTo(1, y); ctx.lineTo(11, y); ctx.moveTo(w - 15, y); ctx.lineTo(w - 5, y); }
  ctx.stroke();
  box(12, 12, w - 28, h - 32, 4, '#2a2340');
  ctx.save(); ctx.beginPath(); ctx.roundRect(14, 17, w - 32, h - 38, 3); ctx.clip(); ctx.fillStyle = '#3b3354'; ctx.fillRect(0, 0, w, h);
  for (let y = 17, row = 0; y < h; y += 50, row++) for (let x = row % 2 ? -36 : 14, i = 0; x < w; x += 100, i++) { ctx.fillStyle = ['#3b3354', '#3f375a', '#373050'][(i * 2 + row * 3 + (i * row) % 2) % 3]; ctx.fillRect(x + 1.5, y + 1.5, 97, 47); ctx.fillStyle = '#ffffff0a'; ctx.fillRect(x + 1.5, y + 1.5, 97, 3); }
  ctx.restore();
  // Teppich: ein Schatten, zwei Bahnen, dann die Borten bis zur Kreuzung
  const L = 34, T = 34, r = w - 38, u = h - 42;
  ctx.fillStyle = '#0003'; ctx.fillRect(cx - 41, T + 6, 92, u - T); ctx.fillRect(L + 5, cy - 41, r - L, 94);
  ctx.strokeStyle = '#d9a520'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let d = -42; d <= 42; d += 12) { ctx.moveTo(cx + d, T - 9); ctx.lineTo(cx + d, u + 9); ctx.moveTo(L - 9, cy + d); ctx.lineTo(r + 9, cy + d); }
  ctx.stroke();
  ctx.fillStyle = '#7a1f2b'; ctx.fillRect(cx - 46, T, 92, u - T); ctx.fillRect(L, cy - 46, r - L, 92);
  ctx.strokeStyle = '#c4952a'; ctx.lineWidth = 3; ctx.beginPath();
  for (const s of [-38, 38]) { ctx.moveTo(cx + s, T + 8); ctx.lineTo(cx + s, cy - 38); ctx.moveTo(cx + s, cy + 38); ctx.lineTo(cx + s, u - 8); ctx.moveTo(L + 8, cy + s); ctx.lineTo(cx - 38, cy + s); ctx.moveTo(cx + 38, cy + s); ctx.lineTo(r - 8, cy + s); }
  for (const y of [T + 8, u - 8]) { ctx.moveTo(cx - 38, y); ctx.lineTo(cx + 38, y); }
  for (const x of [L + 8, r - 8]) { ctx.moveTo(x, cy - 38); ctx.lineTo(x, cy + 38); }
  ctx.stroke();
  // Podest und Thron
  disc(76, '#0004', 10); disc(74, '#6b617f', 7); disc(74, '#958aa6'); disc(60, '#7a6f8e', 3); disc(60, '#a79cb8');
  box(cx - 34, cy - 50, 76, 86, 8, '#0003'); box(cx - 38, cy - 58, 76, 88, 9, '#7a5410'); box(cx - 38, cy - 62, 76, 86, 9, '#d9a520'); box(cx - 31, cy - 55, 62, 52, 6, '#7a1f2b');
  box(cx - 27, cy - 6, 54, 27, 6, '#9b2b3a'); box(cx - 27, cy - 6, 54, 8, 4, '#b8404f'); box(cx - 38, cy - 14, 11, 38, 4, '#f2c94c'); box(cx + 27, cy - 14, 11, 38, 4, '#c4952a');
}
// Vorgezeichnete Bilder: Kulisse, Krone, Banner und Zählerstand werden einmal gemalt und danach nur noch kopiert.
// Das hält den Canvas pro Bild billiger als die bisherige Gitterkulisse.
const sprite = spriteCache();
const crownSprite = () => sprite('crown', 64, 48, (c) => crown(c, 32, 28, 1));
const bannerSprite = () => sprite('banner', 90, 130, (c) => banner(c, 45, 0));
const countSprite = (n) => sprite('n' + n, 84, 34, (c) => { c.textAlign = 'left'; c.font = 'bold 24px system-ui'; c.lineWidth = 6; c.strokeStyle = '#1d1630'; c.strokeText(String(n), 4, 25); c.fillStyle = '#ffe9a8'; c.fillText(String(n), 4, 25); });

export default {
  palette: 'kronenjagd',
  winner: { colors: ['#f2c94c', '#7a1f2b', '#5a468f'], shape: 'paper', palette: 'kronenjagd', winEvent: 'win' },
  paints: { crown: true },
  key: (view) => [view.phase, view.roundNo, view.g?.runId, !!view.gamePaused].join(':'),
  still(view) { if (view.phase !== 'playing') { arc = null; streak = null; banners = 0; hailed = null; } },
  // Burghof: Bordstein, Platten, roter Teppich im Kreuz, Thron in der Mitte. Mauern und Türme liegen in orte/kronenjagd.svg.
  backdrop(ctx, frame) {
    const size = frame.arena;
    ctx.drawImage(sprite(`yard:${size.width}x${size.height}`, size.width, size.height, (c) => courtyard(c, size)), 0, 0);
    return true;
  },
  frame(next, prev, x, cue) {
    if (cue === 'countdown') x.play('count');
    const me = x.view?.you?.id, move = transfer(next, prev, me);
    if (move) {
      x.play(move.kind);
      const from = prev.bodies.find((b) => b.id === move.from) || prev.crown || next.crown;
      arc = { x: from.x, y: from.y - (move.from ? 78 : 0), to: move.to, at: performance.now() };
      streak = { id: move.to, at: next.elapsed }; hailed = null;
    } else if (!next.crown?.holder) streak = null;
    else if (!streak || streak.id !== next.crown.holder) streak = { id: next.crown.holder, at: next.elapsed };
    // Highlight: 30 Sekunden durchgehend gekrönt.
    if (streak && hailed !== streak.id + ':' + streak.at && reign(next, streak) >= REIGN) {
      hailed = streak.id + ':' + streak.at; banners = performance.now();
      const name = x.view.players.find((p) => p.id === streak.id)?.name || '';
      x.play('highlight'); x.highlight('thronsaal', BANNERS);
      x.plaque(`${name} · ${t('30 Sekunden gekrönt!', '30 seconds crowned!')}`, { ms: BANNERS, material: null, cls: 'xp-kj-reign' });
    }
  },
  paint(ctx, { frame, bodies, now }, { animated }) {
    const a = frame.arena;
    // Banner wehen von der oberen Mauer (mit „Animationen reduzieren“ hängen sie still).
    if (banners && now - banners < BANNERS) { const fade = Math.min(1, (BANNERS - (now - banners)) / 400, (now - banners) / 250); ctx.save(); ctx.globalAlpha = Math.max(0, fade); [0.14, 0.38, 0.62, 0.86].forEach((f, i) => { const sway = animated ? Math.sin(now / 260 + i * 1.3) * 0.07 : 0; ctx.save(); ctx.translate(a.width * f, 0); ctx.rotate(sway); ctx.drawImage(bannerSprite(), -45, 0); ctx.restore(); }); ctx.restore(); } else banners = 0;
    if (!frame.crown) return;
    const holder = bodies.find((b) => b.id === frame.crown.holder && b.alive);
    if (!holder) { ctx.drawImage(crownSprite(), frame.crown.x - 32, frame.crown.y - 50); return; }
    const head = { x: holder.x, y: holder.y - 78 };
    let x = head.x, y = head.y, tilt = 0;
    // Die Krone springt im Bogen zum Fänger.
    if (arc && arc.to === holder.id && animated) { const k = (now - arc.at) / ARC; if (k < 1) { const e = Math.max(0, k); x = arc.x + (head.x - arc.x) * e; y = arc.y + (head.y - arc.y) * e - Math.sin(e * Math.PI) * 90; tilt = (1 - e) * 2.4; } else arc = null; } else if (arc && arc.to !== holder.id) arc = null;
    if (tilt) { ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.drawImage(crownSprite(), -32, -28); ctx.restore(); } else ctx.drawImage(crownSprite(), x - 32, y - 28);
    // Krönchen-Zähler: Punkte des Trägers, mit kleinem Hüpfer bei jedem neuen Punkt.
    if (holder.points !== pop.points) pop = { points: holder.points, at: now };
    const grow = animated ? 1 + Math.max(0, 1 - (now - pop.at) / 220) * 0.35 : 1;
    const label = countSprite(holder.points); ctx.drawImage(label, head.x + 36, head.y - 18 - (grow - 1) * 30, label.width * grow, label.height * grow);
  },
  // Für Messungen: Sprung und Banner noch einmal starten (nur Darstellung).
  replay() { const now = performance.now(); banners = now; if (arc) arc.at = now; else if (streak) arc = { x: 450, y: 240, to: streak.id, at: now }; },
};
