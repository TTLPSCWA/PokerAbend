'use strict';
{
  // Vorlagen: kleine gezeichnete Szenen (160 × 145) mit Figur und Missgeschick. Unten bleibt Platz für die Schrift.
  // art: Wand, Boden und dieselben beiden Farben der Zweitfassung (-alt), danach die Szene.
  const dunkel = '#2a2430';
  const bahn = (d, farbe, breite = 4) => `<path d="${d}" fill="none" stroke="${farbe}" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const form = (d, farbe) => `<path d="${d}" fill="${farbe}"/>`;
  const punkt = (x, y, r, farbe) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${farbe}"/>`;
  const schatten = (d) => `<path d="${d}" fill="#000" opacity=".22"/>`;
  const mund = { oh: punkt(1, 7, 2.8, '#6b1f1a'), froh: bahn('M-4 5q5 5 9 0', '#6b1f1a', 2), matt: bahn('M-3 7h7', '#6b1f1a', 2), weh: bahn('M-4 8q5-5 9 0', '#6b1f1a', 2) };
  const figur = (x, y, hemd, haut, haar, miene, arme = '') => `<g transform="translate(${x} ${y})">${form('M-17 44C-19 19-12 13 0 13S19 19 17 44z', hemd)}${schatten('M5 14C15 17 19 24 17 44H8C11 30 10 20 5 14z')}${arme && bahn(arme, hemd, 8)}${punkt(0, 0, 13, haut)}${schatten('M4-12A13 13 0 0 1 4 12C11 4 11-6 4-12z')}${form('M-13-1C-16-20 16-20 13-1 9-9-6-10-13-1z', haar)}${punkt(-4, 0, 1.8, dunkel)}${punkt(6, 0, 1.8, dunkel)}${mund[miene]}</g>`;
  const kiste = (x, y, k, w, farbe = '#c98a48') => `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M0 0h${k}v${k}H0z" fill="${farbe}"/>${schatten(`M${k * .7} 0h${k * .3}v${k}h-${k * .3}z`)}<path d="M${k * .38} 0h${k * .2}v${k}h-${k * .2}z" fill="#f0dcae"/></g>`;
  const blaetter = (x, n) => Array.from({ length: n }, (_, i) => form(`M${x + (i % 3) * 2} ${88 - i * 5}h26v4h-26z`, i % 2 ? '#fbf5e6' : '#ded3ba')).join('');
  const art = {
    desk: ['#efb36c', '#8a4a5a', '#8fbcb4', '#3f5f73', `${punkt(26, 24, 14, '#fbf5e6')}${bahn('M26 24V14M26 24l-6-6', dunkel, 3)}${figur(80, 46, '#3a6f8f', '#e3ab80', '#33241c', 'weh', 'M-14 22C-26 14-20 0-12-6M14 22C26 14 20 0 12-6')}${form('M14 92h132v9H14z', '#7a4d2c')}${form('M22 101h8v24h-8zM130 101h8v24h-8z', '#5b3720')}${blaetter(20, 9)}${blaetter(112, 13)}${form('M64 80h32v12H64z', '#fbf5e6')}${bahn('M70 86h16', '#8a7f6a', 2)}`],
    door: ['#5aa79b', '#6b4a3a', '#d9a05a', '#5b3b52', `${form('M92 16h50v96H92z', '#fbf5e6')}${form('M97 21h40v91H97z', '#8a3f2c')}${schatten('M128 21h9v91h-9z')}${form('M105 30h24v26h-24z', '#26304a')}${form('M108 56C108 46 111 47 113 44A6 6 0 0 1 121 44C123 47 126 46 126 56z', '#0f1526')}${punkt(104, 72, 3, '#e9b63c')}${bahn('M84 36q-6 8 0 16M77 32q-9 12 0 24', '#fbf5e6', 3)}${figur(44, 62, '#e0c04a', '#8a5a3c', '#17130f', 'oh', 'M12 24L26 34M-13 24L-24 36')}${bahn('M30 60V112', '#c9a06a', 4)}${form('M22 106h16l4 14H18z', '#d9654a')}${punkt(18, 22, 9, '#c8432f')}${punkt(34, 16, 8, '#efc64e')}${bahn('M18 31q-4 8 2 14M34 24q4 8-1 14', '#fbf5e6', 2)}`],
    coffee: ['#efb0bd', '#8a4358', '#f0cf7a', '#5a7a5c', `${figur(112, 36, '#3f7f78', '#f0c5a0', '#a8452a', 'oh', 'M-13 22C-26 20-24 4-14 0M13 22C26 20 24 4 14 0')}${form('M8 88h144v9H8z', '#7a4d2c')}${schatten('M8 95h144v2H8z')}${form('M96 86l10-24h40l-10 24z', '#59626b')}${form('M100 83l8-18h32l-8 18z', '#bfe0e6')}${form('M50 88C70 80 100 84 104 90 92 97 58 96 50 88z', '#4a2618')}${form('M64 95v16q4 6 7 0V96zM82 96v10q3 5 6 0V95z', '#4a2618')}<g transform="rotate(97 40 72)">${form('M24 56h32l-3 30H27z', '#fbf5e6')}<ellipse cx="40" cy="56" rx="16" ry="5" fill="#4a2618"/>${schatten('M47 56h9l-3 30h-8z')}${bahn('M24 62q-13 0-11 10t13 6', '#fbf5e6', 5)}</g>`],
    orbit: ['#2b2762', '#1d1a45', '#5a2f5c', '#33193c', `${[[14, 20], [36, 10], [144, 14], [148, 92], [22, 60], [60, 104]].map(([x, y]) => punkt(x, y, 1.8, '#fbf5e6')).join('')}${punkt(96, 56, 38, '#d9654a')}${schatten('M110 21A38 38 0 0 1 100 94C126 78 128 42 110 21z')}${bahn('M74 42l16 8M118 42l-14 8', dunkel, 5)}${punkt(84, 56, 5, '#fff3c9')}${punkt(108, 56, 5, '#fff3c9')}${punkt(84, 56, 2, dunkel)}${punkt(108, 56, 2, dunkel)}${form('M78 74h36l-5 8-6-6-6 8-7-8-6 6z', '#fbf5e6')}${bahn('M58 62C26 78 34 92 78 82M134 48c30-6 30 8-8 24', '#efc64e', 6)}<g transform="translate(30 90) rotate(48)">${form('M-7 12V-4Q0-20 7-4V12z', '#fbf5e6')}${punkt(0, -1, 3.5, '#3a6f8f')}${form('M-7 4l-6 10h6zM7 4l6 10H7z', '#3a6f8f')}${form('M-4 12H4L0 24z', '#efc64e')}</g>`],
    crates: ['#f2cf62', '#6f8a3f', '#9fc3d6', '#4b5f8a', `${schatten('M34 110h94l14 8H48z')}${figur(56, 66, '#a5442f', '#d1946a', '#33241c', 'weh', 'M13 22L40 30M-12 24L30 38')}${form('M44 108h9v12h-9zM60 108h9v12h-9z', '#33405a')}${kiste(82, 72, 32, 0)}${kiste(80, 41, 31, 4, '#b5763a')}${kiste(90, 15, 26, 13)}${form('M93 14c0-9 14-9 13 0l5 1-6 6-13-2z', '#efc64e')}${punkt(103, 9, 1.6, dunkel)}${bahn('M126 30l8-5M128 42l10 0', '#fbf5e6', 3)}`],
    laser: ['#8fd0c2', '#4b6b86', '#e59a86', '#5b3b6b', `${form('M128 12h6v102h-6z', '#5b3720')}${[0, 1, 2].map((r) => [0, 1, 2, 3].map((c) => form(`M${92 + c * 9} ${14 + r * 9}h9v9h-9z`, (r + c) % 2 ? dunkel : '#fbf5e6')).join('')).join('')}${form('M112 108h40v5h-40z', '#fbf5e6')}${figur(46, 58, '#c8432f', '#6b4430', '#17130f', 'weh', 'M13 22L32 14M-13 22L-26 32')}${bahn('M40 102L30 118M54 102l12 12', '#26304a', 8)}${bahn('M0 108C20 122 30 128 58 118 66 114 68 92 78 90', dunkel, 4)}${form('M76 82h14v14H76z', dunkel)}${bahn('M90 86h7M90 92h7', '#efc64e', 3)}${form('M106 80h12v20h-12z', '#fbf5e6')}${bahn('M99 74l4-7M103 104l6 7M100 90h2', '#c8432f', 3)}`],
    queue: ['#e9b08f', '#4b5f7f', '#a9c7a0', '#6b4a3a', `${form('M4 72h30v40H4z', '#7a4d2c')}${form('M0 66h38v8H0z', '#a5713f')}${form('M8 24h24v18H8z', '#c8432f')}${bahn('M14 33h12', '#fbf5e6', 4)}${bahn('M20 14v10', dunkel, 2)}${figur(54, 66, '#3f7f78', '#f0c5a0', '#c98f3a', 'matt')}${figur(82, 58, '#efc64e', '#8a5a3c', '#17130f', 'weh')}${figur(110, 66, '#7a5a92', '#e3ab80', '#7a7672', 'matt', 'M-10 24L-2 32')}${figur(140, 52, '#c8432f', '#d1946a', '#a8452a', 'oh', 'M-12 24L-10 44')}`],
    letter: ['#c9b8ee', '#4b4a7a', '#f2c98a', '#7a4358', `${figur(34, 60, '#2f6f86', '#e3ab80', '#33241c', 'oh', 'M12 24L36 26')}${schatten('M70 104h72l10 8H82z')}${form('M66 58h76v46H66z', '#ded3ba')}${form('M66 58L104 22l38 36z', '#c9bfa2')}${form('M72 58l32-28 32 28z', '#7a6d52')}${form('M66 58l38 26 38-26v46H66z', '#fbf5e6')}${bahn('M66 104l30-26M142 104l-30-26', '#c9bfa2', 2)}${form('M112 20c-8-12-18-4-8 3-10 4-3 12 5 5 6 8 14 0 5-5 9-6 2-14-2-3z', '#8a7f6a')}${bahn('M104 48q-6-8 2-14', '#8a7f6a', 2)}`],
    laundry: ['#ffd883', '#5a7a92', '#c5d9c0', '#8a5a3c', `${schatten('M84 112h62l12 6H96z')}${form('M80 24h62v90H80z', '#fbf5e6')}${schatten('M132 24h10v90h-10z')}${form('M80 24h62v14H80z', '#c9d3d6')}${punkt(90, 31, 3.5, '#c8432f')}${bahn('M102 31h22', '#59626b', 3)}${punkt(111, 74, 25, '#59626b')}${punkt(111, 74, 19, '#9fd0dc')}${bahn('M99 66l8 3M123 66l-8 3', dunkel, 4)}${form('M98 80q13 14 26 0-13 5-26 0z', '#6b1f1a')}${form('M112 84h12v14l10 6q-2 8-10 6l-12-6z', '#c8432f')}${form('M112 88h12v4h-12z', '#fbf5e6')}${figur(42, 62, '#7a5a92', '#8a5a3c', '#17130f', 'weh', 'M13 24L30 18M-13 24L-20 38')}${form('M24 98h-10v14l-9 5q1 8 9 6l10-6z', '#c8432f')}`],
    moon: ['#26305c', '#3f5f4a', '#7a4358', '#33304a', `${[[16, 16], [40, 34], [70, 12], [146, 80]].map(([x, y]) => punkt(x, y, 1.8, '#fbf5e6')).join('')}${form('M108 10a42 42 0 1 0 34 66A36 36 0 0 1 108 10z', '#f7dc96')}${schatten('M142 76a42 42 0 0 1-66 0 44 44 0 0 0 66 0z')}${bahn('M84 38l12 5', dunkel, 4)}${punkt(94, 50, 3, dunkel)}${bahn('M92 68q8-6 15-1', dunkel, 3)}${bahn('M80 74L62 82', '#f7dc96', 7)}<g transform="rotate(-10 52 74)">${form('M40 60h24v32H40z', '#fbf5e6')}${bahn('M45 68h14M45 75h14M45 82h8', '#8a7f6a', 2)}</g>${figur(24, 74, '#c8432f', '#e3ab80', '#33241c', 'weh', 'M-12 24L-16 36M12 24L22 20')}`],
    plant: ['#a8dba8', '#4f7a64', '#f0b98a', '#6b3f4a', `${form('M62 84h40l-6 34H68z', '#7a4d2c')}${schatten('M90 84h12l-6 34h-10z')}${form('M56 76h52v9H56z', '#a5713f')}${form('M70 56h24l-4 20H74z', '#d9654a')}${bahn('M82 56V36', '#2f6f4a', 5)}${form('M82 40C60 44 48 32 50 18c18 0 32 8 32 22zM82 34c0-18 14-28 32-24 2 16-12 28-32 24z', '#3f8a5c')}${form('M82 30C70 22 70 8 80 0c12 8 12 22 2 30z', '#5fae74')}${punkt(76, 40, 5, '#fbf5e6')}${punkt(90, 40, 5, '#fbf5e6')}${punkt(77, 40, 2, dunkel)}${punkt(91, 40, 2, dunkel)}${bahn('M79 49q5 4 9 0', dunkel, 2)}${bahn('M52 74l8-12M112 74l-8-12M44 78l12-22', dunkel, 3)}${punkt(61, 60, 4, dunkel)}${punkt(103, 60, 4, dunkel)}${punkt(57, 54, 4, '#59626b')}${figur(18, 78, '#3a5f8f', '#d1946a', '#33241c', 'froh', 'M12 22L22 12')}${figur(142, 78, '#c98f3a', '#6b4430', '#17130f', 'oh', 'M-12 22L-22 12')}`],
    umbrella: ['#7fb0c9', '#8a5a3c', '#e8c1a0', '#5b4a73', `${form('M34 70h96q10 0 10 12v30H24V82q0-12 10-12z', '#a5442f')}${form('M36 88h92v18H36z', '#c65c3d')}${schatten('M128 78h12v34h-12z')}${figur(72, 56, '#efc64e', '#f0c5a0', '#a8452a', 'matt', 'M13 24L28 16')}${bahn('M100 78V24', '#5b3720', 4)}${form('M46 34C48 4 152 4 154 34 146 27 138 27 132 34 124 27 112 27 100 34 92 27 82 27 72 34 64 27 54 27 46 34z', '#2f6f86')}${schatten('M100 11C142 10 153 20 154 34 146 27 138 27 132 34 128 20 118 14 100 11z')}${bahn('M22 14l-5 9M34 26l-5 9M14 40l-5 9M26 52l-4 8', '#fbf5e6', 3)}${form('M8 24h16v22H8z', '#fbf5e6')}${form('M11 27h10v16H11z', '#efc64e')}`],
    party: ['#5b6fa8', '#8a4358', '#e9a99a', '#4a5f56', `${bahn('M0 14q40 20 80 0t80 0', '#fbf5e6', 2)}${[[16, '#efc64e'], [44, '#d9654a'], [98, '#5fa39c'], [128, '#efc64e']].map(([x, f]) => form(`M${x} 18h14l-7 13z`, f)).join('')}${figur(32, 56, '#5fa39c', '#e3ab80', '#33241c', 'weh')}${figur(80, 52, '#efc64e', '#6b4430', '#17130f', 'matt')}${figur(128, 56, '#c8432f', '#f0c5a0', '#c98f3a', 'oh')}${form('M6 92h148v10H6z', '#7a4d2c')}${[12, 42, 72, 102, 128].map((x) => `${form(`M${x} 80h22l-4 13h-14z`, '#fbf5e6')}${form(`M${x} 80q4-9 7-3 3-8 7-1 5-5 8 4z`, '#d98f2f')}`).join('')}`],
    cards: ['#d98a9f', '#3f5f5a', '#9db9d6', '#6b4a2f', `${figur(28, 52, '#3a6f8f', '#8a5a3c', '#17130f', 'oh', 'M13 22L34 12')}${figur(132, 52, '#7a5a92', '#f0c5a0', '#7a7672', 'weh', 'M-13 22L-26 14')}${form('M16 88h128v10H16z', '#7a4d2c')}${form('M58 16h40v78l10 26H66l-8-22z', '#fbf5e6')}${schatten('M88 16h10v78l10 26H98l-10-24z')}${form('M54 10h48v9H54z', '#ded3ba')}${bahn('M64 28h22M64 37h22M64 46h16M64 55h22M64 64h20M64 73h22M64 82h14M70 104h22', '#8a7f6a', 3)}<g transform="rotate(-12 122 84)">${form('M112 76h14v12h-14z', '#fbf5e6')}${form('M119 79l4 4-4 4-4-4z', '#c8432f')}</g>`],
    coat: ['#8fc4bc', '#5a4a5f', '#eac170', '#4b6b73', `${form('M20 112L28 52Q44 38 60 52L70 112z', '#b5562f')}${schatten('M52 46Q58 48 60 52L70 112H56z')}${bahn('M30 58L18 104M60 58L74 104', '#b5562f', 13)}${bahn('M44 54V110', '#7a3418', 3)}${punkt(49, 70, 2.5, '#fbf5e6')}${punkt(49, 86, 2.5, '#fbf5e6')}${punkt(44, 42, 11, '#e3ab80')}${form('M33 41C30 26 58 26 55 41 50 34 40 34 33 41z', '#33241c')}${punkt(40, 42, 1.7, dunkel)}${punkt(48, 42, 1.7, dunkel)}${figur(114, 38, '#f0c5a0', '#f0c5a0', '#a8452a', 'weh', 'M-14 24L-30 44M14 24L30 44')}${form('M98 60C98 52 106 51 114 51S130 52 130 60V74H98z', '#2f6f86')}${bahn('M100 58l-7 8M128 58l7 8', '#2f6f86', 9)}${bahn('M114 52v22', '#17414f', 3)}${form('M100 82h28v32h-10V94h-8v20h-10z', '#4a4152')}`],
    spark: ['#f0a596', '#5b4a86', '#a5cfd9', '#7a5a3c', `${figur(38, 60, '#3f8a5c', '#d1946a', '#33241c', 'oh', 'M13 24L52 34M-13 24L-22 38')}${form('M84 18h54q6 0 6 6v80q0 6-6 6H84q-6 0-6-6V24q0-6 6-6z', dunkel)}${form('M84 26h54v72H84z', '#8fd0c2')}<g transform="translate(111 60) rotate(180)">${form('M-20-4C-20-28 20-28 20-4 20 24 0 28 0 28S-20 24-20-4z', '#d1946a')}${form('M-20-4C-24-32 24-32 20-4 10-16-10-16-20-4z', '#33241c')}${punkt(-9, 2, 7, '#fbf5e6')}${punkt(9, 2, 5, '#fbf5e6')}${punkt(-8, 3, 3, dunkel)}${punkt(9, 3, 2, dunkel)}${bahn('M-9 15q9 9 17-2', '#6b1f1a', 4)}</g>${form('M88 30l8 12 5-10zM134 30l-8 12-5-10z', '#efc64e')}${punkt(111, 104, 3, '#59626b')}`],
    waves: ['#efd9a0', '#2f6f7a', '#c7b2e0', '#6b4a3a', `${[[18, 8], [62, 4], [106, 8]].map(([x, y]) => `${form(`M${x} ${y}h38v24H${x + 22}l-7 9-1-9H${x}z`, '#fbf5e6')}${bahn(`M${x + 8} ${y + 12}q4-8 8 0t8 0 7-3`, '#c8432f', 3)}`).join('')}${figur(32, 62, '#c8432f', '#6b4430', '#17130f', 'froh')}${figur(68, 58, '#3a5f8f', '#e3ab80', '#a8452a', 'froh', 'M12 24L22 12')}${figur(102, 64, '#7a5a92', '#8a5a3c', '#33241c', 'froh')}${figur(138, 74, '#8a8f6a', '#f0c5a0', '#c98f3a', 'matt')}${bahn('M132 47q0-7 6-7t6 6q0 4-6 7M138 58v.1', dunkel, 4)}`],
    signal: ['#f7d58f', '#7a4a6b', '#9fc9b5', '#4b4a6b', `${form('M62 12h88v66H62z', '#fbf5e6')}${form('M58 8h96v7H58z', '#5b3720')}${bahn('M72 78l-8 34M140 78l8 34', '#5b3720', 5)}${bahn('M70 70L84 58 98 38 112 22 124 62 142 70', '#c8432f', 5)}${bahn('M70 74h72', '#b8ad95', 2)}${punkt(112, 22, 5, '#efc64e')}${figur(32, 60, '#3f7f78', '#8a5a3c', '#17130f', 'froh', 'M13 22L30 8M-13 24L-20 36')}${bahn('M62 80V64', '#5b3720', 1)}${form('M44 58l18-10v24l-18-6z', '#d9654a')}${form('M40 57h6v10h-6z', '#fbf5e6')}${bahn('M8 58H0M10 72H0M8 86H-2', '#fbf5e6', 3)}${bahn('M24 104l-8 14M40 104l8 14', '#33405a', 8)}`],
  };
  const t = I18n.content;
  const ico = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg> `;
  const translate = value => Array.isArray(value) ? t(...value) : '';
  const templateId = id => typeof id === 'string' && /-alt$/.test(id) ? id.slice(0, -4) : id;
  const pos = n => Math.max(5, Math.min(95, Number(n) || 50));
  const textSize = n => Math.max(16, Math.min(52, Number(n) || 30));
  const modes = {text: ['Meme trifft Text', 'Caption the meme'], image: ['Memes Against Humanity','Memes Against Humanity'], creator: ['Meme Creator','Meme Creator']};
  const authored = () => ({text:'', x:50, y:80, size:30, align:'center'});
  let draftKey = '';
  let draft = [];
  let editor;
  let paintEditor = false;
  let previousCue = null;
  let busy = false;
  let activeMedia = {};

  function background(id) {
    const image = activeMedia[id];
    if (typeof image === 'string' && /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/.test(image)) {
      return `<img src="${image}" alt="">`;
    }
    const [wand, boden, wandAlt, bodenAlt, szene] = art[templateId(id)] ?? art.spark, alt = id !== templateId(id);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 145" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="160" height="145" fill="${alt ? wandAlt : wand}"/><path d="M0 106h160v39H0z" fill="${alt ? bodenAlt : boden}"/><path d="M0 106h160v3H0z" fill="#fff" opacity=".25"/>${szene}
    </svg>`;
  }

  function fieldHtml(field) {
    const alignment = ['left','right','center'].includes(field.align) ? field.align : 'center';
    return `<span class="meme-field" style="--meme-x:${pos(field.x)}%;--meme-y:${pos(field.y)}%;--meme-size:${textSize(field.size)/28}em;text-align:${alignment}">${esc(field.text)}</span>`;
  }

  const textsHtml = fields => fields.filter(f => f.text).map(fieldHtml).join('');

  function preview(template, fields = []) {
    return `<div class="meme-picture">${background(template)}${textsHtml(fields)}</div>`;
  }

  function card(entry, index, button = '') {
    const caption = translate(entry.caption);
    return `<article class="meme-card">
      ${preview(entry.template, entry.fields)}
      ${caption ? `<p class="meme-caption">${esc(caption)}</p>` : ''}
      ${Number.isInteger(index) ? `<small>${t('Beitrag', 'Entry')} ${index + 1}</small>` : ''}
      ${entry.name ? `<p class="meme-caption">${esc(entry.name)} · ${I18n.count(entry.votes, 'Stimmen', 'vote|votes')}${entry.winner ? ' · '+t('Gewonnen', 'Winner') : ''}</p>` : ''}
      ${button}
    </article>`;
  }

  function action(id, label, index = '') {
    return `<button class="btn" type="button" data-g="${id}" data-meme-index="${index}">${label}</button>`;
  }

  function editorHtml(g) {
    const range = (field, name, title, min, max) =>
      `<label>${title}<input type="range" data-meme-prop="${name}" min="${min}" max="${max}" value="${field[name]}"></label>`;
    const inputs = draft.map((field, index) => `<fieldset data-meme-field="${index}">
      <legend>${t('Textfeld', 'Text field')} ${index + 1}</legend>
      <label>${t('Beschriftung', 'Caption')}<textarea maxlength="160" rows="2" data-meme-prop="text">${esc(field.text)}</textarea></label>
      <div class="meme-editor-position">
        ${range(field,'x',t('Waagerecht', 'Horizontal'),5,95)}
        ${range(field,'y',t('Senkrecht', 'Vertical'),5,95)}
        ${range(field,'size',t('Schriftgröße', 'Text size'),16,52)}
        <label>${t('Ausrichtung', 'Alignment')}<select data-meme-prop="align">${[['left','Links','Left'],['center','Mitte','Centre'],['right','Rechts','Right']].map(([value,de,en]) =>
          `<option value="${value}" ${value === field.align ? 'selected' : ''}>${t(de,en)}</option>`).join('')}</select></label>
      </div>
      ${draft.length > 1 ? action('remove-text',t('Feld entfernen', 'Remove field'),index) : ''}
    </fieldset>`).join('');
    return `<div class="meme-editor">
      <div><div data-meme-preview>${preview(g.template,draft)}</div>${action('export-meme',t('Als PNG speichern', 'Save as PNG'))}</div>
      <div class="meme-editor-fields"><div class="meme-editor-actions">
        ${draft.length < 3 ? action('add-text',t('Textfeld hinzufügen', 'Add text field')) : ''}
        ${action('submit-editor',t('Anonym einreichen', 'Submit anonymously'))}
      </div>${inputs}</div>
    </div>`;
  }

  function onInput(event) {
    const control = event.target.closest('.meme-editor [data-meme-prop]');
    if (!control || !editor) return;
    const field = draft[Number(control.closest('[data-meme-field]').dataset.memeField)];
    if (!field) return;
    const prop = control.dataset.memeProp;
    field[prop] = control.type === 'range' ? Number(control.value) : control.value;
    // Nur die Schrift neu setzen: Ein eigenes Bild müsste der Browser sonst bei jedem Buchstaben neu laden
    const picture = document.querySelector('[data-meme-preview] .meme-picture');
    if (!picture) return;
    picture.querySelectorAll('.meme-field').forEach(el => el.remove());
    picture.insertAdjacentHTML('beforeend', textsHtml(draft));
  }

  async function exportPng() {
    const svg = document.querySelector('[data-meme-preview] svg');
    const raster = document.querySelector('[data-meme-preview] img');
    if (!svg && !raster) return;
    const src = svg ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)) : raster.src;
    try {
      const image = new Image();
      image.src = src;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 800;
      canvas.height = 725;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const field of draft.filter(field => field.text.trim())) {
        const px = canvas.width * pos(field.x) / 100;
        const py = canvas.height * pos(field.y) / 100;
        const size = textSize(field.size) * 2;
        ctx.font = '700 ' + size + 'px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.lineWidth = Math.max(3, size / 10);
        ctx.strokeStyle = '#111421';
        ctx.fillStyle = '#fff9ec';
        const max = Math.max(100, Math.min(px, canvas.width-px) * 2 - 8);
        const parts = field.text.match(/.{1,32}(?:\s|$)|.{1,32}/gu) || [];
        parts.forEach((part, index) => {
          const y = py + (index - (parts.length-1)/2) * size * 1.05;
          const offset = field.align === 'left' ? -max*.16 : field.align === 'right' ? max*.16 : 0;
          ctx.strokeText(part.trim(), px+offset, y, max*.68);
          ctx.fillText(part.trim(), px+offset, y, max*.68);
        });
      }
      const anchor = document.createElement('a');
      anchor.href = canvas.toDataURL('image/png');
      anchor.download = 'spieleabend-meme.png';
      anchor.click();
    } catch {
      toast(t('Bildexport fehlgeschlagen.', 'Could not export the image.'), true);
    }
  }

  async function gameAction(event, payload) {
    try {
      const answer = await socket.timeout(5000).emitWithAck(event, payload);
      if (!answer?.ok) toastFailure(answer, t('Aktion abgelehnt.', 'Action was rejected.'));
      return answer;
    } catch {
      toast(t('Keine Entscheidung bestätigt. Warte auf den aktuellen Spielstand.', 'No action was confirmed. Wait for the current game state.'), true);
      return null;
    }
  }

  async function dispatch(event, values) {
    if (busy) return;
    busy = true;
    try { await gameAction(event, values); } finally { busy = false; }
  }

  async function uploadImage() {
    if (busy) return;
    const selected = document.querySelector('.meme-upload input[type=file]')?.files?.[0];
    const title = document.querySelector('[data-meme-image-title]')?.value.trim();
    if (!selected || !title || selected.size > 2 * 1024 * 1024) {
      toast(t('Wähle ein Bild bis 2 MB und gib ihm einen Titel.', 'Choose an image up to 2 MB and enter a title.'), true);
      return;
    }
    busy = true;
    try {
      const bytes = new Uint8Array(await selected.slice(0,12).arrayBuffer());
      const typed = selected.type === 'image/png' && bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71 ||
        selected.type === 'image/jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255 ||
        selected.type === 'image/webp' && String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8)) === 'WEBP';
      if (!typed) throw Error(t('Nur gültige PNG-, JPEG- oder WebP-Dateien sind möglich.', 'Choose a valid PNG, JPEG or WebP file.'));
      const img = await createImageBitmap(selected);
      try {
        if (img.width > 2048 || img.height > 2048 || img.width < 1 || img.height < 1) {
          throw Error(t('Das Bild darf höchstens 2048 × 2048 Pixel groß sein.', 'The image must be at most 2048 × 2048 pixels.'));
        }
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 160;
        const ctx = canvas.getContext('2d', {willReadFrequently:true});
        ctx.fillStyle = '#222e43';
        ctx.fillRect(0,0,160,160);
        const scale = Math.min(160/img.width,160/img.height);
        ctx.drawImage(img,(160-img.width*scale)/2,(160-img.height*scale)/2,img.width*scale,img.height*scale);
        const raw = ctx.getImageData(0,0,160,160).data;
        let binary = '';
        for (let i = 0; i<raw.length; i+=4096) binary += String.fromCharCode(...raw.subarray(i,i+4096));
        const encoded = btoa(binary);
        const started = await gameAction('meme-image-begin',{title});
        if (!started?.ok || !started.token) return;
        for (let offset=0,index=0; offset<encoded.length; offset+=12000,index++) {
          const reply = await gameAction('meme-image-chunk',{token:started.token,index,chunk:encoded.slice(offset,offset+12000)});
          if (!reply?.ok) return;
        }
        toast(t('Bild für diesen Raum gespeichert.', 'Image saved for this room.'));
      } finally { img.close(); }
    } catch(error) {
      toast(error?.message || t('Bild konnte nicht gelesen werden.', 'Could not read the image.'), true);
    } finally { busy = false; }
  }

  function privatePack(S) {
    if (!S.you?.isHost) return '';
    return `<details class="meme-upload">
      <summary>${t('Private Bilder für diesen Raum', 'Private images for this room')}</summary>
      <p>${t('Nur Bilder mit Nutzungsrecht. Aktiviere das eigene Paket im Host-Menü.', 'Upload images you may use. Enable the private pack in host settings.')}</p>
      <label>${t('Bilddatei', 'Image file')} <input type="file" accept="image/png,image/jpeg,image/webp"></label>
      <label>${t('Bildtitel', 'Image title')} <input maxlength="64" data-meme-image-title></label>
      ${action('meme-upload',t('Privates Bild hinzufügen', 'Add private image'))}
      <ul>${(S.privateMemeCards || []).map(image => `<li>${esc(image.title)} <button type="button" class="btn" data-g="meme-remove" data-meme-id="${esc(image.id)}">${t('Löschen', 'Delete')}</button></li>`).join('')}</ul>
    </details>`;
  }

  // Leere Kärtchen an der Tafel, eins je erwartetem Beitrag. Wer schon fertig ist, zeigt das Spiel wie bisher nicht.
  const expected = S => Math.min(12, Math.max(1, S.players.filter(p => p.inRound).length - (S.g.judge ? 1 : 0)));

  function display(S) {
    const g = S.g;
    activeMedia = g?.media || {};
    if (!g?.stage) return `<div class="wk-stage meme-stage"><h2>${t('Meme-Duell', 'Meme Duel')}</h2></div>`;
    const head = WorldKit.head({
      title: t(...modes[g.mode]),
      chips: [
        WorldKit.chip('', `${t('Runde', 'Round')} ${g.q}/${g.of}`),
        ...(g.judge ? [WorldKit.chip('', `${ico('M8 2l1.8 3.9 4.2.5-3.1 2.9.8 4.2L8 11.4l-3.7 2.1.8-4.2L2 6.4l4.2-.5z')}${t('Jury', 'Judge')}: ${esc(g.judge)}`)] : []),
      ],
    });
    let body;
    if (g.stage === 'write') {
      if (g.mode === 'creator' && g.canSubmit) {
        if (draftKey !== S.code + ':' + g.stamp) {
          draft = [authored()];
          draftKey = S.code + ':' + g.stamp;
        }
        editor = g;
        body = editorHtml(g);
      } else {
        const selected = g.canSubmit && g.mode === 'text' ? `<div class="meme-options">${g.hand.map((answer,i) => action('meme-card',esc(translate(answer)),i)).join('')}</div>`
          : g.canSubmit && g.mode === 'image' ? `<div class="meme-cards">${g.hand.map((template,i) => card({template},null,
            action('meme-card',`${t('Bild wählen', 'Choose image')} ${i+1}`,i))).join('')}</div>`
            : `<div class="meme-wait"><p role="status">${g.submitted ? t('Beitrag eingereicht.', 'Entry submitted.') : t('Warten auf die Beiträge.', 'Waiting for entries.')}</p>
              <div class="meme-slots" aria-hidden="true">${'<i></i>'.repeat(expected(S))}</div></div>`;
        const question = g.situation ? `<h3 class="meme-question">${esc(translate(g.situation))}</h3>` : preview(g.template);
        body = `<div class="meme-compose">${question}${selected}</div>`;
      }
    } else if (g.stage === 'vote') {
      const choices = g.choices.map((entry,i) => card(entry,i,g.canVote && !entry.mine
        ? action('meme-ballot',`${t('Abstimmen', 'Vote')} ${i+1}`,i)
        : entry.mine ? `<small>${t('Dein Beitrag', 'Your entry')}</small>` : '')).join('');
      const status = g.voteSent ? t('Stimme gespeichert.', 'Vote recorded.') : t('Anonyme Beiträge', 'Anonymous entries');
      body = `<h3>${status}</h3><div class="meme-cards">${choices}</div>`;
    } else {
      body = `<h3>${t('Rundenergebnis', 'Round result')}</h3><div class="meme-cards">${g.results.map(entry => card(entry)).join('')}</div>`;
    }
    return `<div class="wk-stage meme-stage">${head}${body}</div>`;
  }

  const kit = kitGame({
    id: 'meme-duell',
    get name() { return t('Meme-Duell', 'Meme Duel'); },
    ring: false,
    playerInfo: (p) => `${I18n.count(p.pts || 0, 'Punkte', 'point|points')}`,
    status: S => S.g?.stage ? `${t('Runde', 'Round')} ${S.g.q}/${S.g.of} · ${t(...modes[S.g.mode])}` : '',
    onState(S) {
      const stage = S.phase === 'playing' ? S.g?.stage : null;
      if (S.settings.effects && previousCue?.code === S.code && previousCue.stage && previousCue.stage !== stage && stage === 'reveal') {
        GameDesign.sound('meme-duell','done');
      }
      previousCue = {code:S.code,stage};
      if (S.phase !== 'playing' || S.g?.stage !== 'write' || !S.g.canSubmit) editor = null;
    },
    keepMain(S) {
      if (paintEditor) { paintEditor = false; return false; }
      return !!(editor && S.g?.stage === 'write' && S.g.canSubmit && S.g.mode === 'creator' &&
        draftKey === S.code + ':' + S.g.stamp && document.querySelector('.meme-editor'));
    },
    main: display,
    lobbyExtra: privatePack,
    hostExtra: S => S.phase === 'over' ? privatePack(S) : '',
    hint: S => S.g?.stage === 'write' ? t('Beiträge werden gesammelt', 'Collecting entries')
      : S.g?.stage === 'vote' ? t('Abstimmung läuft', 'Voting in progress')
      : t('Die Runde ist ausgewertet', 'Round scored'),
    dock: S => S.you?.isHost && S.phase === 'playing' && S.g?.stage === 'reveal'
      ? action('meme-next',t('Weiter', 'Next')) : '',
    get rules() { return `<p>${t('Im Textmodus wählt die wechselnde Jury. Bei der Bildwahl stimmt die Gruppe für fremde Beiträge. Für eigene Memes kann der Host auch eine Jury wählen. Bei Gleichstand erhalten alle Erstplatzierten einen Punkt.',
      'A rotating judge picks in caption mode. In picture mode, everyone votes for another player. The host may choose a judge for creator mode. Tied winners receive one point each.')}</p>`; },
    async onClick(button,S) {
      const g = S.g;
      const index = Number(button.dataset.memeIndex);
      switch (button.dataset.g) {
        case 'meme-next': await dispatch('next', {}); break;
        case 'meme-upload': await uploadImage(); break;
        case 'meme-remove': await dispatch('meme-image-remove', {id:button.dataset.memeId}); break;
        case 'meme-card': await dispatch('meme-submit', {stamp:g.stamp, card:index}); break;
        case 'meme-ballot': await dispatch('meme-vote', {stamp:g.stamp, choice:index}); break;
        case 'add-text':
        case 'remove-text': {
          if (!editor) return;
          if (button.dataset.g === 'add-text' && draft.length < 3) draft.push({...authored(), y:20});
          if (button.dataset.g === 'remove-text' && draft.length > 1) draft.splice(index, 1);
          paintEditor = true;
          kit.render();
          [...document.querySelectorAll('.meme-editor textarea')].at(-1)?.focus();
          break;
        }
        case 'submit-editor': {
          const fields = draft.filter(field => field.text.trim().length);
          if (fields.length) await dispatch('meme-submit', {stamp:g.stamp, fields});
          else document.querySelector('.meme-editor textarea')?.focus();
          break;
        }
        case 'export-meme':
          await exportPng();
          break;
      }
    },
  });
  for (const type of ['input', 'change']) kit.on(document, type, onInput);
}
