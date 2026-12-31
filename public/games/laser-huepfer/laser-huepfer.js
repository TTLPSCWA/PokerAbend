'use strict';
{
// Die Halle und ihre Schienen liegen im Boden (orte/laser-huepfer-feld.svg). Hier fahren die Laserwagen: an beiden Enden jedes Strahls einer.
const cart = (across, lamp, glass) => (c, w, h) => {
  c.fillStyle = '#10191f'; c.beginPath(); c.roundRect(0, 2, w, h - 2, 4); c.fill();
  c.fillStyle = '#c3cfd3'; c.beginPath(); c.roundRect(0, 0, w, h - 5, 4); c.fill();
  c.fillStyle = lamp; for (const at of [7, (across ? w : h) - 9]) { c.beginPath(); c.arc(across ? at : w / 2, across ? (h - 5) / 2 : at - 1, 4, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = glass; if (across) c.fillRect(w / 2 - 9, 2, 18, h - 9); else c.fillRect(2, h / 2 - 11, w - 4, 18);
};
function paint(ctx, g, S, { floor, sprite, alpha, previous }) {
  const { width, height } = g.arena;
  if (!floor) { ctx.fillStyle = '#24353f'; ctx.fillRect(0, 0, width, height); }
  for (const h of g.hazards) {
    const old = previous?.hazards?.find((p) => p.id === h.id), across = h.axis === 'x', state = h.warning ? 'warn' : 'live';
    const raw = h.warning ? h.dir === 1 ? 12 : h.length - 12 : old && !old.warning ? old.pos + (h.pos - old.pos) * alpha : h.pos, pos = Math.max(22, Math.min(h.length - 22, raw));
    const art = sprite(state + h.axis, across ? 44 : 19, across ? 19 : 44, h.warning ? cart(across, '#ffd35c', '#5a4a1c') : cart(across, '#ff4358', '#5c1420'));
    if (across) { ctx.drawImage(art, pos - 22, 0); ctx.drawImage(art, pos - 22, height - 21); } else { ctx.drawImage(art, 0, pos - 22); ctx.drawImage(art, width - 19, pos - 22); }
  }
}
realtimeGame({paint,"id":"laser-huepfer","name":"Laser-Hüpfer","tag":"Spring im richtigen Moment",get hint() { return I18n.content("Beobachte die Warnung. Spring mit Leertaste oder Sprungknopf über den Laser.", "Watch the warning. Jump over the laser with Space or the jump button."); },"short":["Alle bewegen sich gleichzeitig. Eine gestrichelte Linie kündigt den nächsten Laser an.","Laser wandern waagerecht oder senkrecht durch die Arena und werden mit jeder Welle schneller.","Springe mit Leertaste oder dem Sprungknopf oder weiche aus. Ein Sprung dauert 0,55 Sekunden, danach lädt er nach.","Ein Treffer kostet ein Leben. Ohne Leben scheidest du aus; der letzte Überlebende gewinnt. Pro überstandenem Platz gibt es 100 Punkte.","Der Host kann bis zu drei Leben und zwei Laser gleichzeitig einstellen. Bei Zeitablauf teilen sich die Überlebenden den Sieg."],"intro":[["Ablauf","Alle bewegen sich gleichzeitig. Eine gestrichelte Linie kündigt den nächsten Laser an."],["Mitmachen","Laser wandern waagerecht oder senkrecht durch die Arena und werden mit jeder Welle schneller."],["Wertung","Springe mit Leertaste oder dem Sprungknopf oder weiche aus. Ein Sprung dauert 0,55 Sekunden, danach lädt er nach."]]});
}
