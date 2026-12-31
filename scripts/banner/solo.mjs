// Banner der Einzelspielerspiele.
import { F, an, g, iso, karte, kreis, oval, pfad, platte, quader, recht, reihe, strich, ton, wert } from './zeichnen.mjs';

const R = (v) => Math.round(v * 10) / 10, linie = (p) => 'M' + p.map(([x, y]) => R(x) + ' ' + R(y)).join('L');
// Zeichnet flachen Inhalt (1 Einheit = 1 Feld) auf die Ebene durch o, die von den Bildpunkten u und v aufgespannt wird.
const auf = (inhalt, o, u, v, mass = 1) => g(inhalt, `matrix(${[u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1]].map((q) => Math.round(q / mass * 1000) / 1000).join(' ')} ${R(o[0])} ${R(o[1])})`);
// Umriss eines Rechtecks mit runden Ecken als Punktliste, gegen den Uhrzeigersinn der Ebene.
const rundeck = (x, y, b, t, e, n = 4) => [[x + b - e, y + e, -90], [x + b - e, y + t - e, 0], [x + e, y + t - e, 90], [x + e, y + e, 180]].flatMap(([a, c, w]) => Array.from({ length: n + 1 }, (_, i) => { const q = (w + i * 90 / n) * Math.PI / 180; return [a + Math.cos(q) * e, c + Math.sin(q) * e]; }));
// Stein mit runden Ecken in Isometrie: helle Oberseite, mittlere linke und dunkle rechte Flanke. lage: Farbe der unteren Schicht.
const stein = (P, x, y, z, b, t, h, farbe, { e = .12, oben = ton(farbe, 1.12), lage = null, fuge = .4 } = {}) => {
  const p = rundeck(x, y, b, t, e), vorn = p.slice(2, 13), knick = 5, band = (q, z0, z1, f) => F([...q.map(([a, c]) => P(a, c, z0)), ...[...q].reverse().map(([a, c]) => P(a, c, z1))], f), re = vorn.slice(0, knick + 1), li = vorn.slice(knick), m = lage ? z + h * fuge : z;
  return (lage ? band(re, z, m, ton(lage, .7)) + band(li, z, m, lage) : '') + band(re, m, z + h, ton(farbe, .74)) + band(li, m, z + h, ton(farbe, .9)) + F(p.map(([a, c]) => P(a, c, z + h)), oben);
};
const steinschatten = (P, x, y, z, b, t, h, st = .3) => F(rundeck(x + h * .5, y + h * .12, b, t, .12).map(([a, c]) => P(a, c, z)), '#000', `opacity="${st}"`);

export default {
  // 2048: im Holztablett schiebt sich eine 64 auf die andere 64, ringsum liegen die kleineren Zahlensteine.
  2048: { grund: '#d9a873', bild: () => {
    const P = iso(320, -34, 98), tisch = '#d9a873', holz = '#7a5238', T = { 2: ['#f6e7cf', '#4a2f1d'], 4: ['#f3d3a4', '#4a2f1d'], 8: ['#f2b56b', '#3d2210'], 16: ['#ee9450', '#331a0b'], 32: ['#e5743f', '#2a1006'], 64: ['#c94a33', '#fff6e6'], 128: ['#a93545', '#fff6e6'] };
    const kachel = (n, x, y, z = 0) => stein(P, x + .06, y + .06, z, .88, .88, .26, T[n][0]) + auf(wert(n, 50, 50, n > 99 ? 36 : 46, T[n][1], 2), P(x, y, z + .26), P(x + 1, y, z + .26), P(x, y + 1, z + .26), 100);
    const feld = [[0, 4, 32, 2], [16, 8, 128, 4], [0, 0, 64, 2], [0, 0, 4, 16]];
    // Der bewegte Stein liegt hinten noch in der Mulde und vorn schon auf der Kante des anderen.
    const w = .33, S = (x, y, z) => P(1.28 + x * Math.cos(w) - z * Math.sin(w), y, .02 + x * Math.sin(w) + z * Math.cos(w)), schatten = F([P(1.3, 2.06), P(2.06, 2.06), P(2.06, 2.94), P(1.6, 3.02), P(1.3, 2.94)], '#000', 'opacity=".35"'), steigt = stein(S, 0, 2.06, 0, .88, .88, .26, T[64][0]) + auf(wert(64, 50, 50, 46, T[64][1], 2), S(-.06, 2, .26), S(.94, 2, .26), S(-.06, 3, .26), 100);
    return reihe(9, (i) => platte(P, -5, -4 + i * 1.5, -.3, 14, 1.42, ton(tisch, i % 2 ? .95 : 1.08)))
      + F([P(4.5, -.1, -.3), P(5, .2, -.3), P(5, 4.7, -.3), P(.2, 4.7, -.3), P(-.2, 4.3, -.3)], '#000', 'opacity=".28"')
      + quader(P, -.3, -.3, -.3, 4.6, 4.6, .42, holz) + platte(P, 0, 0, .12, 4, 4, ton(holz, .5)) + F([P(0, 0, 0), P(4, 0, 0), P(4, 4, 0), P(0, 4, 0)], '#4a3427')
      + feld.map((z, y) => z.map((n, x) => n ? '' : F(rundeck(x + .06, y + .06, .88, .88, .12).map(([a, c]) => P(a, c)), '#3a281d')).join('')).join('')
      + feld.map((z, y) => z.map((n, x) => (n ? steinschatten(P, x + .06, y + .06, 0, .88, .88, .26) + kachel(n, x, y) : '')).join('') + (y === 1 ? schatten : y === 2 ? steigt : '')).join('');
  } },

  // Sudoku: ein Bleistift trägt auf dem Rätselbogen gerade die letzte Ziffer eines Blocks ein, daneben liegt der Radiergummi.
  sudoku: { grund: '#22386a', bild: () => {
    const L = ['426135879', '139784265', '785269413', '548317692', '691542387', '372896541', '817423956'], art = ['g.bggbg..', '.g.bgg..g', 'gb.xbgg..', '..g.b..g.', 'b..gg.b..', 'g..b..g..', '..g..g...'];
    const k = 70, x0 = -270, y0 = -170, bogen = '#f8f5ec', x = (s) => x0 + (s + .5) * k, y = (z) => y0 + (z + .5) * k;
    const ziffern = L.map((zeile, z) => [...zeile].map((n, s) => art[z][s] === '.' ? '' : wert(n, x(s), y(z), 38, art[z][s] === 'g' ? '#1d2740' : '#2f6fd0', art[z][s] === 'g' ? 1.7 : 1.3)).join('')).join('');
    const stift = recht(0, -19, 330, 12.7, '#ffd56b') + recht(0, -6.4, 330, 12.8, '#eeb03a') + recht(0, 6.4, 330, 12.6, '#b97a1e') + F([[0, -19], [-62, -4], [-62, 4], [0, 19], [7, 13], [0, 6.4], [7, 0], [0, -6.4], [7, -13]], '#ecc797') + F([[-62, 4], [0, 19], [7, 13], [0, 6.4], [-62, 1]], '#c99c66') + F([[-52, -6.5], [-80, 0], [-52, 6.5]], '#2b3040');
    return g(recht(x0 - 36, y0 - 36, 900, 800, '#0d1833', 6, 'opacity=".5" transform="translate(9 13)"') + recht(x0 - 36, y0 - 36, 900, 800, bogen, 6)
        + recht(x0, y0 + 2 * k, 9 * k, k, '#dbe6f7') + recht(x0 + 3 * k, y0, k, 9 * k, '#dbe6f7') + recht(x0 + 3 * k, y0 + 2 * k, k, k, '#ffe18a')
        + strich(reihe(10, (i) => `M${x0} ${y0 + i * k}h${9 * k}M${x0 + i * k} ${y0}v${9 * k}`), '#a9b3c6', 1.6) + strich(reihe(4, (i) => `M${x0} ${y0 + i * 3 * k}h${9 * k}M${x0 + i * 3 * k} ${y0}v${9 * k}`), '#1d2740', 4.5) + ziffern
        + g(recht(-46, -24, 92, 56, '#0d1833', 7, 'opacity=".25" transform="translate(8 9)"') + recht(-46, -24, 92, 56, '#b8475a', 7) + recht(-46, -28, 92, 50, '#e8788a', 7) + recht(-6, -28, 52, 50, '#f4f0e6', 0) + recht(-6, 22, 46, 10, '#c9c4b8'), an(x(.35), y(3.35), -24)),
      'translate(330 158) rotate(-7)')
      + g(F([[0, 6], [58, -14], [420, -14], [420, 30], [58, 30]], '#0d1833', 'opacity=".28"'), 'translate(334 186) rotate(40)') + g(stift, 'translate(332 181) rotate(33) translate(80 0)');
  } },

  // Wellenwacht: Nadelwerk und Glutkessel beschießen die Käfer, die vom Portal über den Wiesenweg zur Burg ziehen.
  wellenwacht: { grund: '#6da552', bild: () => {
    const wiese = '#6da552', weg = '#d8bd85', fels = (x, y, m) => g(oval(12, 4, 48, 12, '#24461f', 'opacity=".4"') + F([[-44, 4], [-36, -34], [-8, -54], [24, -44], [44, -8], [38, 6], [0, 12]], '#8b8f8c') + F([[-36, -34], [-8, -54], [24, -44], [4, -26]], '#bfc3bb') + F([[24, -44], [44, -8], [38, 6], [0, 12], [4, -26]], '#666b6c'), an(x, y, 0, m));
    const sockel = (stein) => oval(24, 10, 66, 18, '#24461f', 'opacity=".4"') + pfad('M-50 0-42-92H42L50 0C40 18-40 18-50 0z', stein) + pfad('M12-92H42L50 0C44 9 30 12 16 13z', ton(stein, .72)) + strich('M-46-40Q-20-26 10-26M-44-68Q-20-56 8-56M-18-28V-54M-34-2V-34', ton(stein, .78), 3) + pfad('M-52-98C-40-82 40-82 52-98V-114H-52z', ton(stein, .88)) + pfad('M14-87C34-88 46-92 52-98V-114H14z', ton(stein, .62)) + oval(0, -114, 52, 14, ton(stein, 1.25)) + oval(0, -114, 42, 10, ton(stein, .6));
    const kaefer = (x, y, m, w = 0) => g(oval(6, 6, 46, 9, '#7a6236', 'opacity=".55"') + strich('M-22-8-34 4M-2-6-8 6M18-8 26 5M-14-8-18 2M8-8 14 3', '#4d3a1c', 5) + pfad('M-42-10C-44-52 20-56 28-10z', '#c08a34') + pfad('M-6-44C14-40 26-28 28-10H-4C4-22 4-34-6-44z', '#8f6222') + strich('M-8-43Q2-28-4-11', '#6d4a18', 3) + oval(-22, -30, 9, 6, '#e6b968', 'transform="rotate(-30 -22 -30)"') + pfad('M22-10C16-34 46-40 50-18 50-10 40-6 22-10z', '#6d4a18') + kreis(38, -23, 5.5, '#fff') + kreis(40, -22, 2.6, '#1c2026') + strich('M40-34Q46-46 56-46M34-35Q36-48 44-54', '#4d3a1c', 3), an(x, y, w, m));
    return recht(0, 0, 640, 96, '#a9d6e6') + pfad('M0 78C80 30 150 44 230 76 330 34 420 40 500 70 560 50 610 48 640 58V130H0z', '#7fae8a') + pfad('M0 100C120 66 250 104 380 86 480 72 580 84 640 74V360H0z', wiese) + pfad('M0 128C160 100 300 142 470 118 560 106 610 112 640 108V170C500 176 200 160 0 190z', ton(wiese, 1.14))
      + strich('M540 142C600 190 600 218 500 222 400 226 330 214 250 226 180 236 170 290 40 292', ton(weg, .74), 62) + strich('M540 138C600 186 600 214 500 217 400 221 330 209 250 221 180 231 170 285 40 287', weg, 56)
      // Burg
      + g(oval(560, 142, 74, 13, '#24461f', 'opacity=".35"') + recht(500, 74, 96, 66, '#dcc79a') + recht(560, 74, 36, 66, '#b29a6b') + reihe(4, (i) => recht(500 + i * 26, 62, 17, 14, i > 2 ? '#b29a6b' : '#dcc79a')) + pfad('M526 140V112C526 94 556 94 556 112V140z', '#5a3f2a') + recht(478, 56, 34, 86, '#ebd9b0') + recht(498, 56, 14, 86, '#b29a6b') + reihe(2, (i) => recht(478 + i * 20, 44, 14, 14, i ? '#b29a6b' : '#ebd9b0')) + strich('M495 48V14', '#4d3a2a', 4) + F([[497, 14], [530, 22], [497, 34]], '#c83a32'), 'translate(34 2)')
      // Portal
      + oval(66, 296, 62, 22, '#24461f', 'opacity=".4"') + oval(56, 252, 48, 60, '#4a4458') + oval(50, 250, 46, 58, '#8a849c') + oval(54, 252, 34, 45, '#3c1c66') + strich('M54 218C84 226 82 276 54 280 32 280 30 238 54 236 68 238 68 262 54 264', '#b07be8', 6)
      + fels(158, 158, .8) + fels(600, 318, 1.05) + fels(20, 170, .7)
      + g(sockel('#a48a62') + F([[-34, -122], [34, -122], [26, -150], [-26, -150]], '#5a4a36') + g(recht(-46, -9, 110, 18, '#7d5a34', 4) + recht(-46, 1, 110, 8, '#5a3f22', 4) + strich('M34-44Q62-18 48 0 62 18 34 44', '#d08b45', 9) + strich('M34-44-26 0 34 44', '#f3e6c6', 2.5) + recht(-18, -4, 96, 8, '#fff3d0') + F([[74, -10], [98, 0], [74, 10]], '#cfd6da'), 'translate(0 -152) rotate(28)'), 'translate(262 192)')
      + g(sockel('#8d95a3') + g(kreis(-6, 0, 30, '#3a3135') + recht(-4, -19, 66, 38, '#4a3f43', 5) + recht(-4, 4, 66, 15, '#332b2f', 5) + recht(52, -24, 16, 48, '#e0683a', 4) + recht(52, 6, 16, 18, '#a8452a', 4) + kreis(-8, -2, 14, '#e0683a'), 'translate(0 -138) scale(-1 1) rotate(24)'), 'translate(452 190) scale(.86)')
      + kaefer(196, 268, 1, -14) + kaefer(312, 238, 1.08) + kaefer(420, 238, 1.08)
      + g(recht(-34, -4, 60, 8, '#fff3d0') + F([[22, -11], [48, 0], [22, 11]], '#e9eef0') + F([[-34, -10], [-22, 0], [-34, 10], [-46, 0]], '#c83a32') + strich('M-62-7h-34M-60 7h-22', '#eef6e6', 4), 'translate(364 154) rotate(50)')
      + reihe(7, (i) => strich(`M${[30, 128, 240, 344, 452, 540, 380][i]} ${[338, 332, 316, 338, 314, 262, 296][i]}q4-14 0-20m0 20q9-9 12-16m-12 16q-8-8-12-14`, '#3f7a35', 4));
  } },

  // Slot Arcade: der rote Retro-Automat zeigt zwei Siebenen, die dritte Walze rollt noch, links und rechts stehen Neon- und Drachenautomat.
  'slot-arcade': { grund: '#1c2130', bild: () => {
    const rot = '#b52a30', gold = '#e9b84a', papier = '#fdf0cf';
    const sieben = '<path d="M8 7h32v8C31 23 26 32 25 42H13c1-10 6-19 14-26H15v5H8z" fill="#d3202e" stroke="#6b0b14" stroke-width="2.4" stroke-linejoin="round"/><path d="M12 11h20" stroke="#ff9d97" stroke-width="2.6" stroke-linecap="round"/>', kirsche = '<path d="M15 31C16 20 22 11 33 6 31 16 32 23 34 30" fill="none" stroke="#3f7a35" stroke-width="2.8"/><path d="M33 6c5-3 10-2 12 2-4 4-9 4-12-2z" fill="#5fa84c"/><circle cx="14" cy="35" r="9.5" fill="#c9202f"/><circle cx="34" cy="34" r="9.5" fill="#dd2f3b"/><path d="M9 32q2-4 5-4M29 31q2-4 5-4" stroke="#fff" stroke-width="2.2" stroke-linecap="round" fill="none"/>', glocke = '<path d="M24 5c9 0 12 7 12 15 0 8 3 11 6 15H6c3-4 6-7 6-15 0-8 3-15 12-15z" fill="#eaa81f" stroke="#8a560a" stroke-width="2"/><circle cx="24" cy="40" r="4.5" fill="#8a560a"/><path d="M17 14c-1 6-1 10-3 15" stroke="#fff0b3" stroke-width="3" stroke-linecap="round" fill="none"/>', zitrone = '<path d="M5 28C6 14 18 7 31 9c5 0 9-1 12-3 0 4 0 7-2 11 3 14-7 25-20 24C12 41 5 37 5 28z" fill="#f6cd2b" stroke="#a87a0a" stroke-width="2"/><path d="M12 25c2-7 8-10 14-10" stroke="#fff8c9" stroke-width="3" stroke-linecap="round" fill="none"/>';
    const bild = (a, x, y, m = 1.8) => g(a, `translate(${R(x - 24 * m)} ${R(y - 24 * m)}) scale(${m})`), walze = (x, inhalt) => `<svg x="${x}" y="112" width="92" height="128" viewBox="${x} 112 92 128">` + recht(x, 112, 92, 128, papier) + inhalt + recht(x, 112, 92, 13, '#7d6a48', 0, 'opacity=".55"') + recht(x, 125, 92, 10, '#7d6a48', 0, 'opacity=".25"') + recht(x, 228, 92, 12, '#7d6a48', 0, 'opacity=".55"') + recht(x, 218, 92, 10, '#7d6a48', 0, 'opacity=".25"') + '</svg>';
    const nachbar = (x, f, akz, inhalt) => g(pfad('M0 330V70Q0 40 30 40H150Q180 40 180 70V330z', f) + pfad('M150 40Q180 40 180 70V330H156V70Q156 46 150 40z', ton(f, .7)) + recht(16, 62, 128, 34, ton(f, .45), 6) + recht(16, 116, 128, 104, ton(f, .4), 6) + inhalt + strich('M16 240H144', akz, 6) + recht(0, 262, 156, 68, ton(f, .82)) + reihe(3, (i) => oval(38 + i * 42, 252, 13, 6, akz)), `translate(${x} 0)`);
    return recht(0, 0, 640, 262, '#262c3f') + reihe(9, (i) => recht(i * 80, 0, 3, 262, '#1c2130')) + recht(0, 240, 640, 22, '#151926') + recht(0, 262, 640, 98, '#5b2438') + reihe(8, (i) => F([[i * 100 - 60, 311], [i * 100 - 10, 290], [i * 100 + 40, 311], [i * 100 - 10, 334]], i % 2 ? '#7d3a45' : '#a5653f')) + reihe(8, (i) => F([[i * 100 - 110, 352], [i * 100 - 60, 326], [i * 100 - 10, 352], [i * 100 - 60, 380]], '#7d3a45'))
      + F([[180, 330], [510, 330], [560, 350], [220, 352]], '#0b0e16', 'opacity=".4"')
      + nachbar(-46, '#5a3f9c', '#5fd9e8', reihe(3, (i) => recht(22 + i * 41, 124, 36, 88, '#241a45', 3)) + strich('M66 146H94L78 190', '#ff7ac8', 8) + strich('M108 146H132L118 190M24 146H50L36 190', '#ff7ac8', 6))
      + nachbar(506, '#2c7a5c', '#f0c45c', recht(24, 124, 112, 88, '#123a2c', 4) + g('<path d="M6 40c0-13 5-20 13-23L15 5l11 9c10 0 16 6 17 14l-9 3-7-2c1 4 5 5 9 5-4 6-11 8-17 6z" fill="#d4482e" stroke="#ffd37a" stroke-width="2" stroke-linejoin="round"/><circle cx="29" cy="21" r="2.8" fill="#ffe98a"/>', 'translate(38 126) scale(1.75)'))
      // Hauptautomat
      + pfad('M128 338V76Q128 14 210 14H414Q496 14 496 76V338z', gold) + pfad('M136 338V78Q136 22 212 22H412Q488 22 488 78V338z', rot) + pfad('M448 30Q488 36 488 78V338H470V84Q470 48 448 30z', ton(rot, .68)) + pfad('M146 90Q146 34 212 32L214 40Q156 42 156 92V250H146z', ton(rot, 1.3))
      + recht(170, 38, 284, 50, '#34121a', 20) + reihe(9, (i) => kreis(192 + i * 30, 63, 9, i % 2 ? '#ffdc7a' : '#fff3cf') + kreis(195 + i * 30, 66, 5, i % 2 ? '#e0a53a' : '#f0cf8a'))
      + recht(152, 100, 320, 152, gold, 10) + recht(158, 106, 308, 140, '#34121a', 6)
      + walze(166, bild(kirsche, 212, 94, 1.5) + bild(sieben, 212, 176) + bild(glocke, 212, 262, 1.5)) + walze(266, bild(zitrone, 312, 94, 1.5) + bild(sieben, 312, 176) + bild(kirsche, 312, 262, 1.5)) + walze(366, bild(glocke, 412, 222, 1.7) + bild(sieben, 412, 136) + strich('M376 116V226M448 122V236M384 180V232M440 118V150', '#d9bd84', 5))
      + F([[146, 166], [164, 176], [146, 186]], '#fff3cf') + F([[478, 166], [462, 176], [478, 186]], '#fff3cf')
      + pfad('M136 262H488V286H136z', ton(rot, 1.18)) + reihe(4, (i) => oval(196 + i * 46, 275, 17, 8, '#5a1018') + oval(196 + i * 46, 271, 17, 8, ['#ffdc7a', '#fff3cf', '#fff3cf', '#fff3cf'][i])) + recht(384, 266, 64, 14, '#34121a', 4) + pfad('M136 286H488V338H136z', ton(rot, .82)) + recht(214, 296, 196, 34, '#34121a', 8) + reihe(5, (i) => oval(250 + i * 30, 324 - (i % 2) * 5, 17, 7, '#b9862a') + oval(250 + i * 30, 320 - (i % 2) * 5, 17, 7, '#ffd76a'))
      // Hebel
      + recht(488, 168, 22, 44, '#8c929e', 5) + recht(500, 168, 10, 44, '#5d6370', 5) + strich('M510 190Q536 176 532 104', '#c3c8d0', 10) + strich('M514 192Q541 176 537 108', '#7b818d', 4) + kreis(532, 92, 20, '#d3202e') + pfad('M538 73A20 20 0 0 1 524 110C540 104 546 88 538 73z', '#8f1420') + kreis(525, 85, 5, '#ff9d97');
  } },

  // Snake: die türkise Schlange biegt in der nächtlichen Neonstadt um die Häuserblöcke und hat den pinken Leuchtpunkt vor sich.
  snake: { grund: '#170e33', bild: () => {
    // Blick steil von oben: Dächer rücken je Höhe nach rechts oben, Vorder- und linke Seite bleiben sichtbar.
    const w = -.16, P = (x, y, z = 0) => [256 + (x * Math.cos(w) - y * Math.sin(w)) * 84 + z * 12, 186 + (x * Math.sin(w) + y * Math.cos(w)) * 84 - z * 34];
    const haus = (x, y, h, f, art) => { const b = 1.12, o = [P(x, y, h), P(x + b, y, h), P(x + b, y + b, h), P(x, y + b, h)], i = (a, c) => P(x + a * b, y + c * b, h), licht = (n) => (art >> n) & 1; return F([P(x + b, y), P(x + b + .22, y + .16), P(x + b + .22, y + b + .16), P(x + .2, y + b + .16), P(x, y + b)], '#080416', 'opacity=".5"') + F([P(x, y), P(x, y + b), o[3], o[0]], ton(f, 1.12)) + F([P(x, y + b), P(x + b, y + b), o[2], o[3]], ton(f, .66)) + reihe(4, (n) => licht(n) ? F([P(x + .14 + n * .25, y + b, h * .28), P(x + .28 + n * .25, y + b, h * .28), P(x + .28 + n * .25, y + b, h * .7), P(x + .14 + n * .25, y + b, h * .7)], '#ffcf7a') : '') + F(o, f) + F([i(.1, .1), i(.9, .1), i(.9, .9), i(.1, .9)], ton(f, .8)) + F([i(.1, .1), i(.9, .1), i(.9, .17), i(.17, .17), i(.17, .9), i(.1, .9)], ton(f, .58)) + strich(linie([o[0], o[3], o[2]]), '#c08bff', 2.6) + (licht(4) ? F([i(.35, .35), i(.7, .35), i(.7, .7), i(.35, .7)], ton(f, 1.3)) + F([i(.35, .7), i(.7, .7), i(.7, .8), i(.35, .8)], ton(f, .5)) : licht(5) ? oval(...i(.52, .55), 17, 16, ton(f, .5)) + oval(...i(.5, .5), 17, 16, ton(f, 1.35)) : ''); };
    // Straßenmitten liegen auf den geraden Zahlen, die Blöcke stehen dazwischen.
    const weg = [[-5, 2], [-2, 2], [-2, 0], [0, 0], [0, 2], [2, 2], [2, .35]], r = .46, bahn = weg.flatMap(([x, y], i) => { const v = weg[i - 1], n = weg[i + 1]; if (!v || !n) return [[x, y]]; const e = (a) => { const d = Math.hypot(a[0] - x, a[1] - y); return [x + (a[0] - x) / d * r, y + (a[1] - y) / d * r]; }, a = e(v), b = e(n); return [0, .25, .5, .75, 1].map((t) => [(1 - t) ** 2 * a[0] + 2 * t * (1 - t) * x + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * y + t * t * b[1]]); });
    const zug = (dx, dy, f, b, extra) => strich(linie(bahn.map(([x, y]) => { const q = P(x, y); return [q[0] + dx, q[1] + dy]; })), f, b, extra), k = P(2, .3), futter = P(2, -1);
    const dach = ['#4b2b8a', '#5a349c', '#3d2476'], art = [21, 38, 11, 16, 37, 22, 41, 26, 35, 13, 20, 42, 19, 5, 36, 27];
    return reihe(7, (i) => strich(linie([P(-6 + i * 2, -4), P(-6 + i * 2, 5)]), '#3f2a7a', 3, 'stroke-dasharray="15 15"') + strich(linie([P(-6, -4 + i * 2), P(7, -4 + i * 2)]), '#3f2a7a', 3, 'stroke-dasharray="15 15"'))
      + zug(9, 11, '#080416', 44, 'opacity=".55"') + zug(0, 0, '#16958c', 44) + zug(-2, -4, '#38f2d0', 33) + zug(-8, -10, '#b9fff2', 5, 'stroke-dasharray="30 22"')
      + oval(futter[0] + 9, futter[1] + 13, 22, 17, '#080416', 'opacity=".55"') + kreis(futter[0], futter[1], 21, '#ff5fa8') + pfad(`M${R(futter[0] + 9)} ${R(futter[1] - 19)}a21 21 0 0 1-22 36q26-6 22-36z`, '#c23579') + oval(futter[0] - 8, futter[1] - 8, 7, 5, '#ffd3e6')
      + [-3, -1, 1, 3].map((zy, j) => [3, 1, -1, -3, -5].map((zx, i) => haus(zx - .56, zy - .56, j ? .62 : .8, dach[(i + j * 2) % 3], art[(i * 3 + j * 5) % 16])).join('')).join('')
      + g(oval(9, 12, 33, 38, '#080416', 'opacity=".5"') + oval(0, 0, 33, 38, '#16958c') + oval(-2, -4, 30, 34, '#38f2d0') + reihe(2, (i) => kreis(-15 + i * 28, -16, 10.5, '#fff') + kreis(-15 + i * 28, -20, 5.4, '#170e33')) + strich('M-3-40V-54M-3-54-9-62M-3-54 3-62', '#ff5fa8', 4), an(k[0], k[1], -9));
  } },

  // Memory: auf der Picknickdecke klappt eine Hand eine Gartenkarte hoch, der Marienkäfer passt zur offenen Karte daneben.
  memory: { grund: '#efe0bd', bild: () => {
    const w = -.2, k = .78, P = (x, y) => [300 + (x * Math.cos(w) - y * Math.sin(w)) * 116, 176 + (x * Math.sin(w) + y * Math.cos(w)) * 116 * k], gruen = '#3f8f55', haut = '#d99f74';
    const karo = reihe(9, (i) => F([P(-5 + i * 1.2, -4), P(-4.4 + i * 1.2, -4), P(-4.4 + i * 1.2, 4), P(-5 + i * 1.2, 4)], '#d9694f', 'opacity=".5"') + F([P(-5, -4 + i * 1.2), P(6, -4 + i * 1.2), P(6, -3.4 + i * 1.2), P(-5, -3.4 + i * 1.2)], '#d9694f', 'opacity=".5"'));
    const kaefer = '<path d="M10 26l-6-4M8 38H2M11 48l-6 5M54 26l6-4M56 38h6M53 48l6 5" stroke="#222" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="17" r="11" fill="#222"/><circle cx="32" cy="37" r="22" fill="#dd2b2b"/><path d="M40 16.5a22 22 0 0 1-8 42.500q16-16 8-42.500z" fill="#a81d22"/><path d="M32 16v43" stroke="#222" stroke-width="3"/><g fill="#222"><circle cx="21" cy="30" r="4.500"/><circle cx="43" cy="30" r="4.500"/><circle cx="22" cy="45" r="4.500"/><circle cx="42" cy="45" r="4.500"/></g><circle cx="27" cy="13" r="2.500" fill="#fff"/><circle cx="37" cy="13" r="2.500" fill="#fff"/>';
    const bluete = '<g fill="#8cc79a"><ellipse cx="32" cy="17" rx="7.500" ry="11"/><ellipse cx="32" cy="47" rx="7.500" ry="11"/><ellipse cx="17" cy="32" rx="11" ry="7.500"/><ellipse cx="47" cy="32" rx="11" ry="7.500"/></g><circle cx="32" cy="32" r="5" fill="#f3e6b8"/>';
    const rand = (f) => recht(3, 3, 58, 58, 'none', 5, `stroke="${f}" stroke-width="1.600"`);
    const lage = (x, y, inhalt, farbe) => { const u = (a, b, dy = 0) => rundeck(x + a, y + b, .92, .92, .1).map(([c, d]) => { const q = P(c, d); return [q[0], q[1] + dy]; }); return F(u(.07, .09), '#5a2a1c', 'opacity=".35"') + F(u(0, 0, 5), ton(farbe, .68)) + F(u(0, 0), farbe) + auf(rand(ton(farbe, farbe === gruen ? 1.3 : .88)) + inhalt, P(x, y), P(x + .92, y), P(x, y + .92), 64); };
    // Hochgeklappte Karte: die hintere Kante liegt auf, die Bildseite steht fast senkrecht zum Betrachter.
    const u = P(-.62, .3), v = P(.62, .3), K = (a, b) => [u[0] + (v[0] - u[0]) * a + (1 - b) * 10, u[1] + (v[1] - u[1]) * a - (1 - b) * 134], hoch = rundeck(0, 0, 1, 1, .1).map(([a, b]) => K(a, b));
    return karo
      + lage(-2.75, -1.55, bluete, gruen) + lage(-1.65, -1.55, bluete, gruen) + lage(1.05, -1.55, bluete, gruen) + lage(2.15, -1.55, bluete, gruen) + lage(-2.75, -.4, bluete, gruen) + lage(-1.68, -.4, bluete, gruen) + lage(1.05, -.4, bluete, gruen) + lage(2.15, -.4, bluete, gruen)
      + F([K(.04, .97), K(.98, .98), P(1.42, .74), P(.1, .74)], '#5a2a1c', 'opacity=".35"')
      + pfad('M690 116 470 92C446 78 420 74 398 84L346 104 352 134 420 152C448 152 470 146 484 140L690 190z', '#5a2a1c', 'opacity=".28" transform="translate(14 34)"')
      + pfad('M690 104 474 78C450 62 420 58 396 66L330 84V118L420 140C450 142 472 134 486 128L690 178z', haut) + pfad('M486 128 690 178V160L490 112C470 122 440 126 414 122L420 140C450 142 472 134 486 128z', ton(haut, .78)) + pfad('M700 92 548 76C540 98 540 124 546 150L700 190z', '#3f6fa8') + pfad('M546 150 700 190V168L543 132z', ton('#3f6fa8', .74)) + pfad('M562 77 548 76C540 98 540 124 546 150L560 153C554 126 554 100 562 77z', '#f3ead6')
      + F(hoch.map(([x, y]) => [x + 6, y - 1]), ton(gruen, .7)) + F(hoch, '#fbf5e4') + auf(rand('#ddd0ad') + kaefer, K(0, 0), K(1, 0), K(0, 1), 64)
      + pfad('M436 88C416 88 396 92 372 92 354 92 350 112 368 114 392 118 416 124 440 120z', haut) + pfad('M368 114C392 118 416 124 440 120 412 116 392 109 358 107 359 111 362 113 368 114z', ton(haut, .78)) + pfad('M372 92C360 92 353 98 355 105 362 107 370 104 374 98z', '#f3cfb0')
      + lage(-1.5, .82, kaefer, '#fbf5e4') + lage(-2.6, .8, bluete, gruen) + lage(-.38, .92, bluete, gruen) + lage(.74, .92, bluete, gruen) + lage(1.86, .86, bluete, gruen);
  } },

  // Minesweeper: auf der Wiese stecken Fahnen in zwei verdächtigen Rasenstücken, daneben liegt eine getroffene Mine offen.
  minesweeper: { grund: '#a9d3e0', bild: () => {
    const h0 = 34, f = 330, auge = 3.3, P = (x, y, z = 0) => [316 + f * x / y, h0 + f * (auge - z) / y], gras = '#5f9a4c', erde = '#7a5636', hell = '#ece5c9', H = .36, Y0 = 3.1;
    const plan = ['vooovvv', 'voFoooo', 'voooooM', 'voooMvv', 'voFoovv'], minen = { '1,2': 1, '2,6': 1, '3,4': 1, '4,2': 1 }, ZEILEN = plan.length;
    const zahl = (z, s) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (minen[`${z + a},${s + b}`]) n++; return n; };
    const ZF = { 1: [[.36, .3], [.54, .16], [.54, .84]], 2: [[.3, .34], [.36, .2], [.5, .15], [.64, .2], [.68, .34], [.6, .5], [.3, .84], [.72, .84]], 3: [[.32, .2], [.5, .14], [.66, .22], [.66, .38], [.46, .47], [.68, .58], [.69, .74], [.5, .86], [.3, .78]] }, ZC = { 1: '#1f55a8', 2: '#22703a', 3: '#b3261e' };
    const mine = (x, y, m) => g(oval(14, 34, 46, 14, '#3a2a20', 'opacity=".45"') + reihe(8, (i) => g(recht(-5.5, -50, 11, 22, '#23272f', 3), `rotate(${i * 45 + 22})`)) + kreis(0, 0, 36, '#333a46') + pfad('M14-33A36 36 0 0 1-20 30C20 30 34-4 14-33z', '#1e222a') + oval(-13, -14, 9, 7, '#c9d3dd', 'transform="rotate(-35 -13 -14)"'), an(x, y, 0, m));
    const fahne = (x, y, m) => g(pfad('M4 2 60 18 56 22-2 6z', '#22301c', 'opacity=".4"') + recht(-5, -112, 9, 116, '#e8dcc0') + recht(0, -112, 4, 116, '#a8966c') + pfad('M4-110C28-124 46-96 78-108V-58C48-46 30-74 4-60z', '#d7263d') + pfad('M44-108C54-104 66-103 78-108V-58C66-53 56-55 46-59z', '#a51a2e') + kreis(0, -114, 7, '#e9b84a'), an(x, y, 0, m));
    let aus = ''; for (let z = 0; z < ZEILEN; z++) for (const s of [0, 6, 1, 5, 2, 4, 3]) {
      const x = s - 3.5, y = Y0 + (ZEILEN - 1 - z), c = plan[z][s], q = (a, b, k = 0) => P(x + a, y + 1 - b, k);
      if (c === 'o' || c === 'M') { const n = zahl(z, s), m = q(.5, .56, .2), rot = c === 'M' && z === 3; aus += F([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], ton(hell, .78)) + F([q(.03, .03), q(.97, .03), q(.97, .97), q(.03, .97)], rot ? '#d9604c' : hell) + (c === 'M' ? mine(m[0], m[1], (rot ? 4.7 : 3.7) / y) : n ? strich(linie(ZF[n].map(([a, b]) => q(a, b))), ZC[n], R(40 / y)) : ''); }
      else { const o = [q(.03, .03, H), q(.97, .03, H), q(.97, .97, H), q(.03, .97, H)], li = x > -.5 ? [q(.03, .03), q(.03, .97), o[3], o[0]] : [q(.97, .03), q(.97, .97), o[2], o[1]], m = q(.45, .55, H); aus += F([q(1, .1), q(1.22, .3), q(1.22, 1.08), q(.2, 1.08), q(.1, .97)], '#4b4a30', 'opacity=".35"') + F(li, x > -.5 ? ton(erde, 1.15) : ton(erde, .62)) + F([q(.03, .97), q(.97, .97), o[2], o[3]], erde) + F([q(.03, .97, H * .62), q(.18, .97, H * .46), q(.34, .97, H * .64), q(.52, .97, H * .44), q(.7, .97, H * .62), q(.84, .97, H * .46), q(.97, .97, H * .62), o[2], o[3]], ton(gras, .8)) + F(o, (z + s) % 2 ? gras : ton(gras, 1.12)) + (c === 'F' ? fahne(m[0], m[1], 3.9 / y) : ''); }
    }
    const busch = (x, y, m, f1) => g(pfad('M-60 0C-70-26-44-40-32-34-26-58 14-60 22-38 44-44 66-24 56 0z', f1) + pfad('M22-38C44-44 66-24 56 0H4C30-6 34-24 22-38z', ton(f1, .78)), an(x, y, 0, m));
    return pfad('M0 60C90 24 180 30 270 56 380 22 480 30 640 62V130H0z', '#86b48c') + recht(0, 76, 640, 284, '#78ad5c') + F([[0, 120], [640, 150], [640, 210], [0, 190]], '#84b866') + busch(60, 96, 1.1, '#4a7f45') + busch(196, 86, .7, '#568c4c') + busch(420, 88, .8, '#4a7f45') + busch(604, 104, 1.2, '#568c4c')
      + reihe(8, (i) => { const [x, y] = P(-5.6 + i * 1.6, 8.7); return strich(`M${R(x)} ${R(y - 20)}q${R(f * .8 / 8.7)} 10 ${R(f * 1.6 / 8.7)} 0`, '#f3ead6', 2.5) + recht(x - 3.5, y - 28, 8, 30, '#a87848') + recht(x + 1, y - 28, 3.5, 30, '#6f4b2b'); })
      + F([P(-3.7, 8.2), P(3.7, 8.2), P(3.7, 2.9), P(-3.7, 2.9)], '#5d4a30') + aus;
  } },

  // Nonogramm: ein violetter Filzstift malt auf Karopapier den Dackel Kästchen für Kästchen aus, am Rand liegen weitere Stifte.
  nonogramm: { grund: '#dca35a', bild: () => {
    const soll = ['........###.', '#.......#.##', '#.......####', '.##########.', '.#########..', '.#########..', '.##.....##..', '.##.....##..', '.##.....##..'], leer = { '7,8': 1, '7,9': 1, '8,8': 1, '8,9': 1 };
    const B0 = soll[0].length, w = .07, P = (x, y) => [320 + (x * Math.cos(w) - y * Math.sin(w)) * 29, 64 + (x * Math.sin(w) + y * Math.cos(w)) * 29], fl = (x, y, b, h) => F([P(x, y), P(x + b, y), P(x + b, y + h), P(x, y + h)], '#f4effa');
    const laeufe = (r) => r.split(/\.+/).filter(Boolean).map((a) => a.length), ox = -5.65, za = [], sp = [], tinte = '#3b2f5c', num = (n, x, y) => auf(wert(n, 50, 50, 58, tinte, 1.7), P(x, y), P(x + 1, y), P(x, y + 1), 100);
    soll.forEach((r, y) => { const l = laeufe(r); l.forEach((n, i) => za.push(num(n, ox - 1.05 - (l.length - 1 - i) * .85, y))); });
    for (let x = 0; x < B0; x++) { const l = laeufe(soll.map((r) => r[x]).join('')); l.forEach((n, i) => sp.push(num(n, ox + x, -1.05 - (l.length - 1 - i) * .95))); }
    const linien = (a, b, breit) => strich(Array.from({ length: B0 + 1 }, (_, i) => a(i) ? linie([P(ox + i, 0), P(ox + i, 9)]) : '').join('') + Array.from({ length: 10 }, (_, i) => a(i) ? linie([P(ox, i), P(ox + B0, i)]) : '').join(''), b, breit);
    const stift = (f, x, y, w2, m = 1) => g(recht(-6, -17, 300, 40, '#6b3f14', 12, 'opacity=".35" transform="translate(6 12)"') + recht(40, -20, 230, 40, f, 8) + recht(40, 4, 230, 16, ton(f, .7), 6) + recht(50, -14, 200, 7, ton(f, 1.4), 3) + recht(150, -20, 14, 40, '#f7f1e2') + recht(150, 4, 14, 16, '#cfc5ae') + F([[42, -16], [14, -8], [14, 8], [42, 16]], '#f7f1e2') + F([[42, 4], [14, 2], [14, 8], [42, 16]], '#cfc5ae') + F([[16, -6], [2, -4], [-2, 0], [2, 5], [16, 6]], f), an(x, y, w2, m));
    return reihe(7, (i) => F([[0, i * 60 - 20], [640, i * 60 - 60], [640, i * 60 - 4], [0, i * 60 + 36]], ton('#dca35a', i % 2 ? 1.12 : .97))) + strich('M20 70q90-14 180-10M430 336q90-20 200-18M10 300q50-8 90-8', '#bd8340', 2.5)
      + F([P(ox - 3.3, -4.1), P(ox + 13.3, -4.1), P(ox + 13.3, 10.2), P(ox - 3.3, 10.2)].map(([x, y]) => [x + 9, y + 12]), '#5f3a12', 'opacity=".35"') + fl(ox - 3.3, -4.1, 16.6, 14.3)
      + soll.map((r, y) => [...r].map((c, x) => c === '#' && !leer[`${y},${x}`] ? F([P(ox + x + .06, y + .06), P(ox + x + .94, y + .06), P(ox + x + .94, y + .94), P(ox + x + .06, y + .94)], (x + y) % 2 ? '#5732ae' : '#6843bf') : '').join('')).join('')
      + linien(() => true, '#b7a9d6', 1.3) + linien((i) => i % 5 === 0, '#4a3a78', 3) + za.join('') + sp.join('')
      + stift('#e0554c', 27, 308, -80) + stift('#2f9d8a', -30, 334, -82)
      + (([x, y]) => F([P(ox + 8.06, 7.06), P(ox + 8.94, 7.06), P(ox + 8.5, 7.6), P(ox + 8.06, 7.7)], '#5732ae') + stift('#5732ae', x, y, 28, 1.05))(P(ox + 8.5, 7.55));
  } },

  // Sokoban: der Lagerarbeiter stemmt sich im Hafenspeicher gegen eine Holzkiste, das rote Ziel liegt ein Feld weiter.
  sokoban: { grund: '#d8c09a', bild: () => {
    const wand = '#5d7891', boden = '#d8c09a', haut = '#eab98d', jacke = '#e4793a', hose = '#2c3550';
    const kiste = (x, y, b, f = '#c98d4e') => { const h = b * .92, t = b * .3, s = t * .62, d = ton(f, .62), hell = ton(f, 1.35), o = (a, c) => [x + a * b + c * s * 1.5, y - h - c * s], l = b * .1; return F([[x + b, y], [x + b + s * 1.5, y - s], [x + b + s * 1.5 + 40, y - s + 8], [x + b + 26, y + 10], [x + 18, y + 10], [x, y]], '#6b5535', 'opacity=".4"') + recht(x, y - h, b, h, f) + strich(reihe(3, (i) => `M${R(x)} ${R(y - h + h * (i + 1) / 4)}h${R(b)}`), d, 3) + F([[x + l, y - l], [x + l * 2.3, y - l], [x + b - l, y - h + l], [x + b - l * 2.3, y - h + l]], hell) + recht(x, y - h, l * 1.3, h, hell) + recht(x + b - l * 1.3, y - h, l * 1.3, h, ton(hell, .92)) + recht(x, y - h, b, l * 1.1, hell) + recht(x, y - l * 1.1, b, l * 1.1, ton(hell, .92)) + reihe(4, (i) => kreis(x + (i % 2 ? b - l * .65 : l * .65), i > 1 ? y - l * .55 : y - h + l * .55, l * .22, d)) + F([[x + b, y], [x + b + s * 1.5, y - s], [x + b + s * 1.5, y - s - h], [x + b, y - h]], ton(f, .68)) + strich(reihe(3, (i) => `M${R(x + b)} ${R(y - h + h * (i + 1) / 4)}l${R(s * 1.5)} ${R(-s)}`), ton(f, .5), 3) + F([o(0, 0), o(1, 0), o(1, 1), o(0, 1)], ton(f, 1.2)) + strich(linie([o(.33, 0), o(.33, 1)]) + linie([o(.66, 0), o(.66, 1)]), ton(f, .8), 3); };
    const bein = (d, f) => strich(d, f, 32), ziel = (x, y) => oval(x, y, 62, 21, '#f1e4c6') + oval(x, y, 56, 18, 'none', 'stroke="#a5341f" stroke-width="8"') + recht(x - 22, y - 3.5, 44, 7, '#a5341f') + recht(x - 5, y - 11, 10, 22, '#a5341f');
    return recht(0, 0, 640, 214, wand) + reihe(27, (i) => recht(i * 24, 0, 11, 206, ton(wand, 1.13)) + recht(i * 24 + 11, 0, 4, 206, ton(wand, .84)))
      // Tor zum Hafen
      + recht(330, 30, 190, 176, '#3f5468') + recht(340, 40, 170, 166, '#bfe0ea') + pfad('M340 142H510V206H340z', '#3f86a8') + strich('M352 160h34M420 172h44M366 188h26M470 154h26', '#8cc3d8', 4) + strich('M392 142V66H474M392 84 420 66M462 66V102', '#c8553a', 7) + recht(382, 134, 22, 10, '#8a3524') + recht(452, 100, 20, 16, '#8a5a30') + F([[430, 142], [510, 142], [510, 124], [440, 124]], '#33475c') + recht(478, 108, 24, 16, '#f0ead9') + recht(340, 196, 170, 10, '#8b8577')
      + recht(0, 200, 330, 12, '#3f5468') + recht(520, 200, 120, 12, '#3f5468')
      + recht(0, 210, 640, 150, boden) + reihe(5, (i) => strich(`M0 ${[214, 232, 256, 288, 328][i]}H640`, ton(boden, .86), [2, 2, 2.5, 3, 3.5][i])) + strich('M96 214 60 232M270 214 252 232M560 214 590 232M170 232 134 256M400 232 404 256M510 232 540 256M60 256 10 288M320 256 312 288M610 256 655 288M200 288 160 328M470 288 500 328M90 328 60 360M340 328 336 360M590 328 620 360', ton(boden, .86), 2.5)
      + kiste(28, 238, 78, '#a8743f') + kiste(546, 240, 72, '#a8743f') + ziel(566, 308)
      + kiste(312, 326, 150)
      // Arbeiter
      + oval(214, 332, 104, 14, '#6b5535', 'opacity=".45"')
      + strich('M244 156 288 188 326 176', ton(jacke, .66), 26) + kreis(330, 175, 14, ton(haut, .78))
      + bein('M176 236 172 282 116 312', ton(hose, .75)) + pfad('M92 300 116 292 134 316 132 328H96C88 326 86 312 92 300z', '#4a2f1e')
      + bein('M186 236 238 266 212 316', hose) + pfad('M196 308H228C232 318 252 320 254 332H196z', '#6b4429') + recht(194, 328, 62, 6, '#2f1d12')
      + pfad('M154 226C160 178 192 138 232 122 262 116 280 138 270 162 256 194 224 230 206 250 184 256 158 246 154 226z', jacke) + pfad('M270 162C256 194 224 230 206 250 192 254 178 252 168 246 206 232 244 196 262 136 272 144 274 152 270 162z', ton(jacke, .76)) + pfad('M168 186 182 164 240 214 226 230z', '#f4e6b8')
      + strich('M236 148 274 206 318 206', jacke, 28) + strich('M242 170 276 214 312 216', ton(jacke, .76), 8) + recht(300, 191, 12, 30, '#f4e6b8') + pfad('M310 192H326C334 196 334 218 326 222H310z', haut)
      + pfad('M232 122 262 116 270 134 244 144z', ton(haut, .76)) + kreis(274, 98, 32, haut) + pfad('M284 68A32 32 0 0 1 262 128C284 126 300 98 284 68z', ton(haut, .88), 'opacity="0"') + pfad('M303 94 314 104 302 108z', haut) + oval(262, 104, 7, 9, ton(haut, .82)) + pfad('M240 96C236 58 296 46 306 86L300 90C280 82 258 86 240 96z', '#2f6f9f') + pfad('M286 57C300 62 306 74 306 86L300 90C300 76 296 66 286 57z', ton('#2f6f9f', .74)) + pfad('M290 84C308 78 326 84 332 92 318 94 302 94 290 92z', ton('#2f6f9f', .74)) + kreis(292, 101, 3.6, '#2a2320') + strich('M284 94 296 95M288 117 299 115', '#4a2f1e', 3);
  } },

  // Block-Puzzle: eine Hand setzt die letzte orange Fliesenform in die Wand, damit ist die blau-weiße Reihe voll.
  'block-puzzle': { grund: '#12283b', bild: () => {
    const k = 66, x0 = -10, y0 = -34, F1 = { 1: '#3f8fd2', 2: '#e9efee', 3: '#e58a5b', 4: '#2f6fa8', 5: '#7cc4b8', 6: '#f2c25a' }, haut = '#c68b62', hemd = '#e9e0c9';
    const fliese = (x, y, n, z = 0) => { const f = F1[n], X = x0 + x * k, Y = y0 + y * k; return (z ? '' : recht(X + 5, Y + 7, k - 3, k - 3, '#071420', 6, 'opacity=".45"')) + recht(X + 1.5, Y + 1.5, k - 3, k - 3, ton(f, .68), 6) + F([[X + 3, Y + 2], [X + k - 3, Y + 2], [X + k - 10, Y + 9], [X + 9, Y + 9], [X + 9, Y + k - 10], [X + 2, Y + k - 3]], ton(f, 1.45)) + recht(X + 9, Y + 9, k - 18, k - 18, f, 3) + pfad(`M${X + 15} ${Y + 29}L${X + 29} ${Y + 15}H${X + 40}L${X + 15} ${Y + 40}z`, ton(f, 1.3)); };
    const wand = ['5..44.66..', '55.4..6..1', '.5......11', '3.....4..1', '2241.12245', '33.22.66.5'], form = [[4, 3], [4, 4], [5, 3]], X = (x) => x0 + x * k, Y = (y) => y0 + y * k;
    const umriss = (d) => pfad(`M${X(4) + d} ${Y(3) + d}H${X(6) - d}V${Y(4) - d}H${X(5) - d}V${Y(5) - d}H${X(4) + d}z`, '#050f18');
    const finger = (y, l, f) => recht(-l, y, l + 40, 25, f, 12.5) + pfad(`M${-l + 14} ${y + 5}a8 8 0 0 0 0 15h4a10 10 0 0 0 0-15z`, ton(haut, 1.45));
    const hand = pfad('M30-52 128-30 300-22V54L128 46 40 58z', ton(haut, .97)) + pfad('M40 58 128 46 300 54V32L128 26 30 34z', ton(haut, .78)) + pfad('M60-44C40-70 20-88-6-96-22-100-30-82-18-74 0-62 8-44 14-26L60-14z', haut) + pfad('M-6-96C-22-100-30-82-18-74-10-70-6-80-2-94z', ton(haut, 1.4)) + pfad('M4-40C20-54 70-50 90-36L100 40C80 58 20 64 4 52z', haut) + finger(-42, 70, haut) + finger(-17, 82, haut) + finger(8, 76, haut) + finger(33, 56, ton(haut, .9)) + strich('M-56-17H44M-62 8H46M-44 33H42', ton(haut, .7), 3) + F([[140, -46], [420, -44], [420, 78], [136, 62]], hemd) + F([[138, 34], [420, 46], [420, 78], [136, 62]], ton(hemd, .76)) + recht(134, -52, 26, 118, ton(hemd, .9), 6);
    return wand.map((r, y) => [...r].map((c, x) => recht(X(x) + 2, Y(y) + 2, k - 4, k - 4, '#1c3a53', 6)).join('')).join('') + wand.map((r, y) => [...r].map((c, x) => c === '.' ? '' : fliese(x, y, c)).join('')).join('')
      + g(umriss(3), 'translate(18 22)', 'opacity=".5"') + g(g(umriss(2), 'translate(1 5)') + form.map(([x, y]) => fliese(x, y, 3, 1)).join(''), `translate(3 -20) rotate(-6 ${X(5)} ${Y(4)})`)
      + g(g(pfad('M-60-30 30-52 128-30 420-44V78L128 60 40 60-60 40z', '#050f18'), 'translate(16 26)', 'opacity=".35"') + hand, 'translate(462 176) rotate(-9)');
  } },

  // Solitär: die rote Sieben wandert auf die schwarze Acht, neben den Reihen steht auf dem grünen Salontisch eine Tasse Tee.
  solitaire: { grund: '#1e6248', bild: () => {
    const filz = '#1e6248', holz = '#8a5232', b = 112, dx = 126, dy = 40;
    const sp = (i, verdeckt, offen) => reihe(verdeckt, (n) => karte(i * dx, -120 + n * 17, b, 0, { ruecken: '#9c2f38', schatten: 3 })) + offen.map(([w, art], n) => karte(i * dx, -120 + verdeckt * 17 + n * dy, b, 0, { w, art, schatten: 4 })).join('');
    const tisch = recht(-900, -300, 1800, 900, holz) + reihe(4, (i) => strich(`M-420 ${250 + i * 15}q300 ${i % 2 ? 8 : -8} 900 0`, ton(holz, .82), 2.5)) + recht(-520, -244, 1240, 478, ton(holz, 1.25), 22) + recht(-514, -238, 1228, 466, ton(filz, .7), 18) + recht(-506, -228, 1212, 448, filz, 14) + recht(-490, -212, 1180, 416, 'none', 10, `stroke="${ton(filz, 1.25)}" stroke-width="3"`);
    const tasse = kreis(12, 16, 62, '#0c2a1e', 'opacity=".4"') + kreis(0, 0, 62, '#f3ead6') + kreis(0, 0, 47, '#d9ccb0') + kreis(5, 7, 40, '#a89a7c', 'opacity=".6"') + pfad('M24-26 48-46C60-54 70-40 60-32L38-12z', '#e6dabf') + kreis(0, 0, 38, '#fbf5e6') + kreis(0, 0, 32, '#b86a2c') + pfad('M-32 0A32 32 0 0 1 32 0C20-16-20-16-32 0z', '#7d3f18') + oval(-8, 14, 9, 4, '#dd9a5a', 'transform="rotate(20 -8 14)"');
    return g(tisch + sp(-2, 1, [['D', 'karo'], ['B', 'pik']]) + sp(-1, 2, [['B', 'karo'], ['10', 'kreuz'], ['9', 'herz']]) + sp(0, 0, [['10', 'pik'], ['9', 'karo'], ['8', 'pik']]) + sp(1, 1, [['K', 'pik'], ['D', 'herz']]) + sp(2, 3, [['5', 'kreuz']])
      + g(tasse, 'translate(246 112)') + karte(26, 108, b * 1.12, -13, { w: '7', art: 'herz', schatten: 18 }), 'translate(312 148) rotate(7)');
  } },

  // Mahjong-Solitär: auf dem Stapel am Fenstertisch wird einer der beiden freien Blattsteine abgehoben, darunter liegen gesperrte Steine.
  'mahjong-solitaire': { grund: '#8a4a2c', bild: () => {
    const s = 80, P = iso(306, 26, s), T = 1.28, H = .46, tisch = '#8a4a2c', B = '#c08a45';
    const M = { blatt: ['#2c6b45', '<path d="M6 26C6 12 14 6 27 5c0 13-6 21-19 21z" fill="#9fd3a2"/><path d="M5 28 20 12M11 21v-7M15 17h7"/>'], sonne: ['#a26a12', '<circle cx="16" cy="16" r="6" fill="#f0b83c"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3.500 3.500M21.500 21.500 25 25M25 7l-3.500 3.500M10.500 21.500 7 25"/>'], welle: ['#27548a', '<path d="M3 10c4-5 6 5 10 0s6 5 10 0 4 0 6-1M3 17c4-5 6 5 10 0s6 5 10 0 4 0 6-1M3 24c4-5 6 5 10 0s6 5 10 0 4 0 6-1"/>'], flamme: ['#a8322a', '<path d="M16 3c3 6 9 9 9 16a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 3 4 0-4-1-8 2-12z" fill="#f0a08a"/><path d="M16 27a4 4 0 0 1-4-4c0-3 3-4 4-7 2 3 4 4 4 7a4 4 0 0 1-4 4z" fill="#f7d16a"/>'], stern: ['#a26a12', '<path d="m16 3 3.700 8.600 9.300.8-7 6.100 2.100 9.100L16 22.800l-8.100 4.800L10 18.500l-7-6.100 9.300-.8z" fill="#f3cf6b"/>'], mond: ['#27548a', '<path d="M22 5a11 11 0 1 0 5 17A9 9 0 0 1 22 5z" fill="#a9c6ea"/>'], tanne: ['#2c6b45', '<path d="M16 3 8 14h4l-6 9h20l-6-9h4z" fill="#8cc48f"/><path d="M16 23v6"/>'], fisch: ['#a8322a', '<path d="M3 16c5-8 14-9 20-3l6-5v16l-6-5c-6 6-15 5-20-3z" fill="#f0a08a"/><circle cx="9" cy="15" r="1.300" fill="#a8322a"/><path d="M15 11c2 3 2 7 0 10"/>'], tasse: ['#2c6b45', '<path d="M6 13h17v7a7 7 0 0 1-17 0z" fill="#9fd3a2"/><path d="M23 15h3a4 4 0 0 1 0 8h-4M4 29h21M10 4v5M15 3v6M20 4v5"/>'] };
    const lagen = [[0, 0, 0, 'stern'], [1, 0, 0, 'mond'], [2, 0, 0, 'welle'], [3, 0, 0, 'fisch'], [0, 1, 0, 'mond'], [1, 1, 0, ''], [2, 1, 0, ''], [3, 1, 0, 'sonne'], [0, 2, 0, 'tasse'], [1, 2, 0, 'flamme'], [2, 2, 0, 'tanne'], [3, 2, 0, 'welle'], [1, .5, 1, 'sonne'], [2, .5, 1, 'flamme'], [1, 1.5, 1, 'tanne'], [2, 1.5, 1, 'stern'], [1, 1, 2, 'blatt'], [2, 1, 2, 'blatt', .5]];
    const belegt = (x, y, z) => lagen.some(([a, b, c]) => c === z && Math.abs(a - x) < .9 && Math.abs(b - y) < .9), frei = (x, y, z) => !belegt(x, y, z + 1) && !(belegt(x - 1, y, z) && belegt(x + 1, y, z));
    const legen = ([x, y, z, m, hoch = 0]) => { const X = x + .015, Y = y * T + .015, Z = z * H, wahl = m === 'blatt', f = wahl ? '#ffe08c' : frei(x, y, z) ? '#f7efd8' : '#c9bd9c', b = .97, t = T - .03, grund = steinschatten(P, X, Y, Z, b, t, hoch ? .9 : H, .3), Q = (a, c) => P(X + a * b, Y + c * t, Z + hoch + H); return grund + stein(P, X, Y, Z + hoch, b, t, H, f, { oben: wahl ? '#ffe9a6' : frei(x, y, z) ? '#fffaea' : '#d2c7a8', lage: B, fuge: .38 }) + (m ? auf(g(M[m][1], '', `fill="none" stroke="${M[m][0]}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"${wahl || frei(x, y, z) ? '' : ' opacity=".6"'}`), Q(.1, .18), Q(.9, .18), Q(.1, .18 + .8 * b / t), 32) : ''); };
    const tasse = oval(14, 14, 74, 30, '#3a1a0e', 'opacity=".4"') + oval(0, 4, 70, 27, '#c9d6cc') + oval(0, 0, 70, 27, '#eef3ea') + oval(4, 2, 42, 15, '#b9c7bd') + strich('M34-42C66-48 66-12 28-12', '#d3ded3', 9) + pfad('M-40-52C-40-20-28 4-18 6H18C28 4 40-20 40-52z', '#eef3ea') + pfad('M12 6H18C28 4 40-20 40-52H22C24-26 20-6 12 6z', '#b9c7bd') + oval(0, -52, 40, 14, '#fbfdf8') + oval(0, -50, 34, 10, '#b5702c') + oval(-8, -52, 14, 4, '#d79a52');
    return reihe(9, (i) => platte(P, -6, -5 + i * 1.6, 0, 16, 1.55, ton(tisch, i % 2 ? .93 : 1.07))) + F([P(-5, .3), P(10, .3), P(10, 2), P(-5, 2)], '#ffd9a0', 'opacity=".2"') + F([P(-5, 2.3), P(10, 2.3), P(10, 4), P(-5, 4)], '#ffd9a0', 'opacity=".2"')
      + g(tasse, 'translate(92 96)') + F([P(4, .4), P(4.5, .6), P(4.5, 3 * T + .15), P(.4, 3 * T + .15), P(.1, 3 * T)], '#3a1a0e', 'opacity=".4"')
      + lagen.map(legen).join('');
  } },

  // Match-3: im Frühbeet stehen drei Fliegenpilze in einer Reihe, die Gießkanne wässert sie, ringsum wachsen Blüten, Beeren und Eicheln.
  'match-3': { grund: '#5a3726', bild: () => {
    const erde = '#5a3726', rahmen = '#b0713d', A = {
      bt: '<path d="M14 88C10 42 34 12 90 10c3 46-22 76-76 78z" fill="#3f9152"/><path d="M14 88C22 48 44 24 90 10 62 22 34 46 14 88z" fill="#7fce82"/><path d="M12 92 66 36M38 63l-4-22M50 51l-3-19M34 68l24 2M46 56l24 1" stroke="#1f5a34" stroke-width="5" fill="none" stroke-linecap="round"/>',
      bl: '<path d="M50 96V60" stroke="#3f9152" stroke-width="7"/><g fill="#d94f86"><circle cx="50" cy="22" r="18"/><circle cx="78" cy="42" r="18"/><circle cx="67" cy="74" r="18"/><circle cx="33" cy="74" r="18"/><circle cx="22" cy="42" r="18"/></g><g fill="#f59bbd"><circle cx="50" cy="20" r="10"/><circle cx="79" cy="40" r="10"/><circle cx="68" cy="75" r="10"/><circle cx="32" cy="75" r="10"/><circle cx="21" cy="40" r="10"/></g><circle cx="50" cy="50" r="15" fill="#f7d154" stroke="#b9862a" stroke-width="4"/>',
      ei: '<path d="M24 46h52c0 30-12 46-26 50-14-4-26-20-26-50z" fill="#d08b45"/><path d="M34 48h14c-2 20 0 34 2 46-12-8-17-24-16-46z" fill="#eeb878"/><path d="M14 46c0-20 16-30 36-30s36 10 36 30c0 6-72 6-72 0z" fill="#74472a"/><path d="M26 36h48M36 26h28" stroke="#a87249" stroke-width="5" stroke-linecap="round"/><path d="M50 16c0-6 2-9 7-12" stroke="#74472a" stroke-width="7" fill="none" stroke-linecap="round"/>',
      be: '<g fill="#5b43a6"><circle cx="31" cy="70" r="21"/><circle cx="69" cy="70" r="21"/><circle cx="50" cy="44" r="21"/></g><g fill="#a993ea"><circle cx="24" cy="63" r="7"/><circle cx="62" cy="63" r="7"/><circle cx="43" cy="37" r="7"/></g><path d="M50 24C48 14 54 8 62 8M52 18c8-2 16 0 20 8-8 4-16 0-20-8z" fill="#4c9a52" stroke="#2c6a38" stroke-width="4" stroke-linecap="round"/>',
      pi: '<path d="M36 52h28v34c0 14-28 14-28 0z" fill="#f3e6c6"/><path d="M54 52h10v34c0 8-6 11-12 11 4-14 4-28 2-45z" fill="#d6c093"/><path d="M6 56C6 26 24 8 50 8s44 18 44 48c0 6-88 6-88 0z" fill="#c8402f"/><path d="M14 46c4-18 16-29 32-32-14 8-20 18-22 33z" fill="#ee7a62"/><g fill="#fff3dc"><circle cx="38" cy="30" r="7"/><circle cx="64" cy="24" r="6"/><circle cx="72" cy="43" r="7"/><circle cx="51" cy="45" r="5"/></g>' };
    const pflanze = (a, x, y, gr) => oval(x + gr * .16, y - 1, gr * .46, gr * .11, '#2a150c', 'opacity=".5"') + g(A[a], `translate(${R(x - gr / 2)} ${R(y - gr * .96)}) scale(${R(gr) / 100})`);
    const zeile = (y, ab, gr, arten) => arten.map((a, i) => pflanze(a, 320 + (i - (arten.length - 1) / 2) * ab, y, a === 'pi' && y > 300 ? gr * 1.12 : gr)).join('');
    const spalte = (i) => strich(`M${320 + i * 82} 136L${320 + i * 134} 326`, ton(erde, .76), 3), kanne = '#4f93a8';
    return recht(0, 0, 640, 130, '#cfe8e0') + pfad('M0 92C80 60 150 74 220 88 320 54 420 60 500 84 560 70 610 72 640 78V130H0z', '#9cc9a4') + reihe(3, (i) => F([[60 + i * 220, 0], [110 + i * 220, 0], [30 + i * 220, 120], [-20 + i * 220, 120]], '#e6f5ef')) + reihe(5, (i) => recht(20 + i * 150, 0, 12, 124, '#f2ead6') + recht(28 + i * 150, 0, 4, 124, '#c9bb98')) + recht(0, 34, 640, 9, '#f2ead6') + recht(0, 40, 640, 3, '#c9bb98')
      + recht(0, 112, 640, 24, ton(rahmen, 1.15)) + recht(0, 128, 640, 9, ton(rahmen, .6)) + recht(0, 136, 640, 200, erde) + F([[320 - 82 * 1.5 - 57, 252], [320 + 82 * 1.5 + 57, 252], [320 + 201, 326], [320 - 201, 326]], '#7d4d33') + reihe(8, (i) => spalte(i - 3.5)) + strich('M0 186H640M0 252H640', ton(erde, .76), 3)
      + zeile(180, 92, 62, ['bl', 'ei', 'be', 'bt', 'bl', 'be', 'ei']) + zeile(245, 108, 82, ['be', 'bt', 'ei', 'bl', 'bt', 'ei', 'bl'])
      + zeile(318, 128, 106, ['bt', 'pi', 'pi', 'pi', 'be'])
      + recht(0, 326, 640, 34, rahmen) + recht(0, 326, 640, 7, ton(rahmen, 1.3)) + strich('M20 346H240M300 350H420M470 343H620', ton(rahmen, .8), 3)
      // Gießkanne mit Hand
      + strich('M246 92 222 226M262 98 262 196M278 104 306 196M290 108 350 232M298 110 392 206', '#bfe6f2', 5, 'stroke-dasharray="20 11"')
      + g(strich('M-52-34C-60-92 40-96 44-36', ton(kanne, .7), 11) + F([[40, 24], [128, -34], [136, -20], [46, 46]], ton(kanne, .85)) + F([[122, -46], [152, -22], [142, -8], [120, -26]], ton(kanne, 1.25)) + pfad('M-56-36H52L60 46C40 58-44 58-64 46z', kanne) + pfad('M22-36H52L60 46C52 52 40 55 26 56z', ton(kanne, .72)) + pfad('M-46-30H-32L-38 46-54 42z', ton(kanne, 1.4)) + oval(-2, -36, 54, 11, ton(kanne, .55)) + strich('M-55-36A54 11 0 0 0 51-36', ton(kanne, 1.3), 4), 'translate(130 74) rotate(17)')
      + pfad('M-20-20H70L116 6C140 4 160 12 164 24 166 40 152 48 136 46L100 44-20 34z', '#4c6e3c') + pfad('M84-4 112 6 104 46 78 42z', '#f0e3c4') + pfad('M112 6C140-2 168 6 172 22 174 42 156 50 138 48L105 46z', '#e2ac82') + strich('M128 47C124 38 126 30 132 26M143 48C139 40 140 31 147 27M158 44C154 38 155 30 161 27', ton('#e2ac82', .72), 3);
  } },
};
