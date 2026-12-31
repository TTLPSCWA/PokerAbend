'use strict';
{
  const { tx, name: person, plainName } = BacklogKit;
  const modeName = (m) => ({ taxi: 'Taxi', bus: 'Bus', underground: tx('U-Bahn', 'Underground'), black: tx('Black-Ticket', 'Black ticket'), ferry: tx('Fähre (Black)', 'Ferry (black)') }[m] || m);
  // Kurzer Name für schmale Ticketleisten, leer: Der volle Name passt. Er steht auch im zugänglichen Namen, damit die Sprachsteuerung ihn findet.
  const shortName = (m) => ({ black: tx('Schwarz', 'Black'), underground: tx('', 'Metro') }[m] || '');
  // Presentation coordinates only. Every connection still comes from g.map.edges.
  const layout = [[105,120],[240,80],[415,110],[560,75],[760,115],[960,75],[1090,130], [85,250],[270,225],[410,275],[570,210],[735,255],[920,225],[1120,275], [140,370],[300,360],[455,410],[615,350],[805,375],[975,360],[1110,410], [80,490],[260,485],[410,520],[575,475],[760,500],[935,495],[1120,530], [150,600],[315,575],[495,625],[645,575],[820,625],[980,590],[1110,635], [85,720],[270,690],[430,740],[590,700],[740,735],[925,700],[1120,755], [150,835],[320,825],[480,855],[640,820],[800,855],[980,830],[1115,860]];
  // KARTENDATEN: erzeugt mit node scripts/scotland-map/bauen.mjs, nicht von Hand ändern.
  const lines = {"t1-2":"M105,120Q173.9,104.8 240,80","t1-8":"M105,120Q90.1,184.2 85,250","b1-3":"M105,120C198.5,131 322.7,134 415,110","b1-15":"M105,120C121.4,194.2 132.5,294.6 140,370","t2-3":"M240,80Q326.7,99.9 415,110","t2-9":"M240,80Q250.1,153.5 270,225","b2-4":"M240,80C335.7,60.5 463.7,58.5 560,75","t3-4":"M415,110Q488.7,97.4 560,75","t3-10":"M415,110Q407.5,192.3 410,275","b3-5":"M415,110C518.4,117.5 656.4,119.5 760,115","b3-17":"M415,110C444.8,197.6 460.8,317.6 455,410","t4-5":"M560,75Q659,99.9 760,115","t4-11":"M560,75Q560,142.9 570,210","b4-6":"M560,75C680,53 840,53 960,75","t5-6":"M760,115Q861,99.9 960,75","t5-12":"M760,115Q742.6,184.1 735,255","b5-7":"M760,115C858.4,133.5 990.7,132.5 1090,130","b5-19":"M760,115C775.5,192.7 792.5,296.8 805,375","t6-7":"M960,75Q1023.1,107.1 1090,130","t6-13":"M960,75Q935.2,148.7 920,225","t7-14":"M1090,130Q1100.1,203.5 1120,275","b7-21":"M1090,130C1062.1,216.4 1070.1,328.4 1110,410","t8-9":"M85,250Q178.2,242.5 270,225","t8-15":"M85,250Q108,312.1 140,370","b8-22":"M85,250C81.5,322 80.5,418 80,490","t9-10":"M270,225Q338.3,254.7 410,275","t9-16":"M270,225Q280.1,293.6 300,360","t10-11":"M410,275Q491.9,247.1 570,210","t10-17":"M410,275Q427.8,344.1 455,410","b10-24":"M410,275C396,348.5 403,446.5 410,520","t11-12":"M570,210Q651.2,237.3 735,255","t11-18":"M570,210Q587.7,281.5 615,350","t12-13":"M735,255Q828.3,244.9 920,225","t12-19":"M735,255Q765.7,317.5 805,375","b12-26":"M735,255C840,318.6 898.7,411.6 760,500","t13-14":"M920,225Q1018.8,254.9 1120,275","t13-20":"M920,225Q942.9,294.4 975,360","t14-21":"M1120,275Q1110,342.1 1110,410","b14-28":"M1120,275C1150,351.5 1150,453.5 1120,530","t15-16":"M140,370Q220.3,370 300,360","t15-22":"M140,370Q105.5,427.8 80,490","b15-17":"M140,370C242.8,316.5 373,299.8 455,410","b15-29":"M140,370C145,438.9 148,531 150,600","t16-17":"M300,360Q376,389.8 455,410","t16-23":"M300,360Q275.2,421 260,485","b16-18":"M300,360C394.3,351 520.3,347 615,350","t17-18":"M455,410Q536.8,384.7 615,350","t17-24":"M455,410Q427.9,463.1 410,520","b17-19":"M455,410C560.2,401.5 700.1,386.5 805,375","b17-31":"M455,410C480.8,471.9 503.6,556.7 495,625","t18-19":"M615,350Q709.3,367.5 805,375","t18-25":"M615,350Q590.2,411 575,475","b18-20":"M615,350C721.3,415 864.4,450 975,360","t19-20":"M805,375Q890.4,372.5 975,360","t19-26":"M805,375Q777.8,435.8 760,500","b19-21":"M805,375C894.4,403.4 1016.4,417.4 1110,410","b19-33":"M805,375C811.5,449.9 816.5,549.9 820,625","t20-21":"M975,360Q1040.8,389.7 1110,410","t20-27":"M975,360Q950.2,426.1 935,495","t21-28":"M1110,410Q1110,470.4 1120,530","b21-35":"M1110,410C1068,477.5 1089,567.5 1110,635","t22-23":"M80,490Q170.1,492.5 260,485","t22-29":"M80,490Q110.8,547.7 150,600","b22-36":"M80,490C83.5,559 84.5,651 85,720","t23-24":"M260,485Q333.9,507.4 410,520","t23-30":"M260,485Q283.2,532.6 315,575","t24-25":"M410,520Q493.8,502.3 575,475","t24-31":"M410,520Q448.6,575.6 495,625","b24-38":"M410,520C418,585.8 425,673.9 430,740","t25-26":"M575,475Q666.8,492.5 760,500","t25-32":"M575,475Q605.9,527.9 645,575","t26-27":"M760,500Q847.6,502.5 935,495","t26-33":"M760,500Q785.5,564.7 820,625","b26-40":"M760,500C756,570.7 747,664.6 740,735","t27-28":"M935,495Q1026.6,517.4 1120,530","t27-34":"M935,495Q953,544.6 980,590","t28-35":"M1120,530Q1110,582 1110,635","b28-42":"M1120,530C1158,597.5 1139,687.5 1120,755","t29-30":"M150,600Q233.2,592.4 315,575","t29-36":"M150,600Q113.1,657.6 85,720","b29-31":"M150,600C251.6,633.4 389.6,643.4 495,625","b29-43":"M150,600C168,670.5 159,764.5 150,835","t30-31":"M315,575Q403.7,604.8 495,625","t30-37":"M315,575Q287.8,630.7 270,690","b30-32":"M315,575C414,565 546,570 645,575","t31-32":"M495,625Q571.6,604.7 645,575","t31-38":"M495,625Q458.1,680 430,740","b31-33":"M495,625C592.5,631 722.5,631 820,625","b31-45":"M495,625C492.5,694.1 485.5,786.1 480,855","t32-33":"M645,575Q731.1,604.8 820,625","t32-39":"M645,575Q612.9,635.5 590,700","b32-34":"M645,575C746.5,557.5 880.5,563.5 980,590","t33-34":"M820,625Q901.1,612.4 980,590","t33-40":"M820,625Q776,677.1 740,735","b33-35":"M820,625C906.2,650 1022.2,654 1110,635","b33-47":"M820,625C816,694.2 807,786.1 800,855","t34-35":"M980,590Q1043.4,617.2 1110,635","t34-41":"M980,590Q948,642.8 925,700","t35-42":"M1110,635Q1110,695.4 1120,755","b35-49":"M1110,635C1077.5,703.3 1079.5,793.3 1115,860","t36-37":"M85,720Q178.3,709.9 270,690","t36-43":"M85,720Q113.1,780 150,835","t37-38":"M270,690Q348.5,719.8 430,740","t37-44":"M270,690Q290.3,759.2 320,825","t38-39":"M430,740Q511.2,724.9 590,700","t38-45":"M430,740Q450.4,799.5 480,855","t39-40":"M590,700Q663.9,722.4 740,735","t39-46":"M590,700Q610.4,761.9 640,820","t40-41":"M740,735Q833.4,722.4 925,700","t40-47":"M740,735Q765.5,797.2 800,855","t41-42":"M925,700Q1021.1,732.3 1120,755","t41-48":"M925,700Q947.9,766.9 980,830","t42-49":"M1120,755Q1112.5,807.3 1115,860","t43-44":"M150,835Q235.3,835 320,825","b43-45":"M150,835C246.9,874.9 378.9,882.9 480,855","t44-45":"M320,825Q399.1,844.9 480,855","b44-46":"M320,825C415.7,805.5 543.7,803.5 640,820","t45-46":"M480,855Q561.1,842.4 640,820","b45-47":"M480,855C576,881 704,881 800,855","t46-47":"M640,820Q718.9,842.4 800,855","b46-48":"M640,820C744.5,737 879.3,784 980,830","t47-48":"M800,855Q890.7,847.5 980,830","b47-49":"M800,855C894.1,882.5 1020.1,884.5 1115,860","t48-49":"M980,830Q1046.4,849.9 1115,860","u1-19":"M105,120C309.5,211.5 591.6,307.9 805,375","u7-19":"M1090,130C1005.8,205 890.5,301.5 805,375","u19-25":"M805,375C740.4,415.1 644,445 575,475","u25-31":"M575,475C552.8,520.9 519,580 495,625","u25-35":"M575,475C718,581.4 981,481.6 1110,635","u31-43":"M495,625C392.5,689.7 253.5,772 150,835","u35-49":"M1110,635C1167.5,701.3 1163.5,791.4 1115,860","u7-35":"M1090,130C1187.9,277.9 1203.9,479.5 1110,635","u1-31":"M105,120C252.1,248.3 433.4,430.7 495,625","u19-35":"M805,375C909.5,437.8 1050.9,518.9 1110,635","u31-49":"M495,625C681.7,693.6 946.7,742.7 1115,860","f15-25":"M140,370C147.4,373.6 167.1,384.8 184.2,391.8C201.3,398.8 223.1,404.8 242.4,411.9C261.8,419.1 280.7,427.6 300.4,434.6C320,441.6 339.7,449 360.5,453.7C381.4,458.5 403,462.5 425.6,463.2C448.1,463.8 471,455.7 495.9,457.7C520.8,459.6 561.8,472.1 575,475","f25-41":"M575,475C579,466.9 588.7,435.9 599,426.4C609.3,417 624.9,420.2 636.8,418.4C648.7,416.5 659.3,415 670.5,415.1C681.6,415.3 692.2,416.2 703.8,419.2C715.4,422.2 726.9,426.4 740.2,432.9C753.5,439.4 767.6,447.7 783.6,458.3C799.6,468.8 819.7,484.2 836.5,496.1C853.3,507.9 870.4,518.4 884.3,529.4C898.2,540.4 913.2,550.2 920,562C926.8,573.8 925.2,585.3 925,600C924.8,614.7 919,633.3 919,650C919,666.7 924,691.7 925,700","f15-41":"M140,370C148.6,369.5 172.7,363.8 191.3,366.8C209.9,369.7 232.1,380.4 251.8,387.7C271.5,394.9 290.3,403.4 309.4,410.2C328.6,417 347.2,424 366.7,428.5C386.2,433 405.6,436.6 426.5,437.2C447.4,437.8 471.5,434.6 492,432C512.5,429.3 532.3,424.9 549.6,421.3C566.8,417.8 581.3,414 595.3,410.9C609.4,407.7 621.6,404.5 634.1,402.6C646.6,400.6 658.2,398.9 670.5,399.1C682.8,399.3 694.9,400.4 707.7,403.7C720.4,406.9 733.1,411.6 747.2,418.5C761.4,425.4 776,434.2 792.4,444.9C808.9,455.7 829.1,471.3 845.9,483.2C862.6,495 878.3,505.1 893,515.9C907.7,526.7 926.5,535.7 934,548C941.5,560.3 938.7,573 938,590C937.3,607 932.2,631.7 930,650C927.8,668.3 925.8,691.7 925,700"};
  const pieceAngle = [260,260,260,260,260,260,260,230,300,230,310,240,230,300,200,300,310,300,290,290,320,220,240,230,240,240,240,330,310,280,320,280,310,290,340,220,240,230,240,230,220,330,190,290,310,290,310,290,350];
  const quarters = [["Altburg","Old Town",179,198],["Parkviertel","Park Quarter",877,150],["Museumsufer","Museum Bank",623,272],["Osthafen","East Docks",1029,689],["Westend","West End",165,680],["Südstadt","South Side",562,754]];
  const landmarks = [["Stadtgericht","City Court",159,39],["Hauptbahnhof","Central Station",679,194],["Stadtmuseum","City Museum",714,347],["Landungshalle","Landing Hall",846,558],["Hafenkran","Harbour Crane",1026,713],["Palmenhaus","Palm House",389,213],["Alte Burg","Old Castle",231,355],["Rathaus","City Hall",540,364],["Rundtheater","Round Theatre",551,778],["Südkirche","South Church",690,860],["Wasserturm","Water Tower",160,761],["Gaswerk","Gasworks",1053,805],["Pavillon","Pavilion",887,262],["Sternwarte","Observatory",212,728]];
  // ENDE KARTENDATEN
  const symbols = {
    taxi: '<path d="m4 10 2-5h12l2 5M3 10h18v8H3zM7 18v2m10-2v2M6 13h2m8 0h2M10 5V3h4v2"/>',
    bus: '<rect x="4" y="3" width="16" height="16" rx="3"/><path d="M4 11h16M8 19v2m8-2v2M8 15h1m6 0h1M8 7h8"/>',
    underground: '<path d="M4 19V9a8 8 0 0 1 16 0v10M8 22l2-4m6 4-2-4"/><rect x="7" y="5" width="10" height="12" rx="3"/><path d="M7 11h10M10 14h4"/>',
    ferry: '<path d="M3 16h18l-4 5H7zM7 16V8h10v8M12 8V3m0 0 6 3h-6M2 23q3-2 6 0t6 0 6 0"/>',
    black: '<path d="m4 8 3-5h10l3 5M2 8h20M5 13l4-2h6l4 2M5 22l3-6 4 3 4-3 3 6"/>',
    double: '<path d="M2 8h16m-5-5 5 5-5 5M22 17H6m5-5-5 5 5 5"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    target: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',
  };
  const icon = (kind) => `<svg class="sy-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${symbols[kind] || symbols.search}</svg>`;
  const agent = (S, id) => Math.max(0, S.g?.detectives.findIndex((p) => p.id === id) ?? S.players.filter((p) => p.seated).findIndex((p) => p.id === id)) % 5 + 1;
  // Hut mit Band in der Farbe der Person, darunter der Anfangsbuchstabe. Mr. X trägt Schwarz und ein goldenes X.
  const hat = (letter, nr) => `<svg class="sy-hat" data-agent="${nr}" viewBox="0 0 34 38" aria-hidden="true"><path class="sy-coat" d="M5 37c0-6 3-9 7-10l5 4 5-4c4 1 7 4 7 10z"/><circle class="sy-head" cx="17" cy="20" r="10.5"/><path class="sy-brim" d="M3 15.5c0-1.7 2.2-2.6 5-3.1L10 3.6C10.5 1.3 13.6 1.7 17 2.6c3.4-.9 6.5-1.3 7 1l2 8.8c2.8.5 5 1.4 5 3.1 0 2.3-6.3 3.4-14 3.4S3 17.8 3 15.5z"/><path class="sy-band" d="M8.7 9.6c5 1.5 11.6 1.5 16.6 0l.7 2.9c-5.5 1.7-12.5 1.7-18 0z"/><text x="17" y="28">${esc(letter)}</text></svg>`;
  const initial = (p) => (Array.from(p?.name || '')[0] || '?').toUpperCase();
  // Zeichen auf der Figur: der Anfangsbuchstabe. Ist er doppelt oder ein X, steht dort die Nummer, damit Figuren nie nur an der Farbe zu unterscheiden sind.
  // In der Partie ist es die Nummer des Detektivs, vorher die des Platzes oder bei „Bot 2“ die Ziffer aus dem Namen, sofern damit alle Nummern verschieden bleiben.
  function mark(S, p) {
    const letter = initial(p), team = S.players.filter((q) => S.g ? S.g.detectives.some((d) => d.id === q.id) : q.seated);
    const single = (q) => /[^X\d]/.test(initial(q)) && team.filter((r) => initial(r) === initial(q)).length < 2;
    if (single(p)) return letter;
    const digits = team.filter((q) => !single(q)).map((q) => /\D\d$/.test(q.name) ? q.name.at(-1) : '');
    return !S.g && digits.every(Boolean) && new Set(digits).size === digits.length ? p.name.at(-1) : String(S.g ? agent(S, p.id) : team.indexOf(p) + 1);
  }
  const badge = (S, p) => `<span class="sy-agent">${hat(mark(S, p), agent(S, p.id))}</span>`;
  const point = (id) => layout[id - 1];
  const line = (e) => lines[({ taxi: 't', bus: 'b', underground: 'u', ferry: 'f' })[e.mode] + e.a + '-' + e.b];
  // Jede Linie hat Rand, Farbe und Muster: Taxi einfach, Bus doppelt, U-Bahn mit Schwellen, Fähre gepunktet. Der Rand trennt sie auch dort, wo sie sich kreuzen.
  const stroke = (mode, d) => `<path class="sy-edge" d="${d}"/><path class="sy-ink" d="${d}"/>${mode === 'bus' || mode === 'underground' ? `<path class="sy-core" d="${d}"/>` : ''}`;
  const sample = (mode) => `<svg class="sy-sample sy-${mode}" viewBox="0 0 40 12" aria-hidden="true">${stroke(mode, 'M2 6H38')}</svg>`;
  // Wo eine Figur neben ihrer Station steht, als Einheitsvektor. Er hängt nur von der Station ab.
  const side = (id) => { const a = pieceAngle[id - 1] * Math.PI / 180; return [Math.cos(a), Math.sin(a)]; };
  const stands = (id, way = 1) => { const [x, y] = side(id); return `style="--fx:${(x * way).toFixed(3)};--fy:${(way > 0 ? y : 0.45).toFixed(3)}"`; };
  /** Punkte der gezeichneten Linie in Plankoordinaten, von der Station from aus. Die Animation (experience.js) fährt genau diese Punkte ab. */
  function track(e, from, steps = 8) {
    const parts = line(e).match(/[MQC]|-?[\d.]+/g), points = [];
    let i = 0, at = null;
    const next = () => [Number(parts[i++]), Number(parts[i++])];
    while (i < parts.length) {
      const kind = parts[i++];
      if (kind === 'M') { at = next(); points.push(at); continue; }
      const c = [at, ...Array.from({ length: kind === 'Q' ? 2 : 3 }, next)];
      for (let k = 1; k <= steps; k++) {
        let row = c;
        while (row.length > 1) row = row.slice(1).map((p, j) => [0, 1].map((n) => row[j][n] + (p[n] - row[j][n]) * k / steps));
        points.push(row[0]);
      }
      at = c.at(-1);
    }
    return from === e.b ? points.reverse() : points;
  }
  globalThis.ScotlandYardMap = { point, track, side };
  function roster(S, lobby = false) {
    const players = S.players.filter((p) => lobby ? p.seated : p.inRound);
    return `<ul class="sy-roster">${players.map((p) => {
      const isX = lobby ? S.xChoice === p.id : p.role === 'x';
      return `<li>${isX ? `<span class="sy-agent">${hat('X', 0)}</span>` : badge(S, p)}<span><b>${esc(p.name)}${p.id === S.you?.id ? ` <small>${tx('(du)', '(you)')}</small>` : ''}</b><small>${isX ? 'Mr. X' : lobby ? tx('Bereit für die Fahndung', 'Ready for the hunt') : `${tx('Detektiv', 'Detective')} ${agent(S, p.id)} · ${tx('Station', 'Stop')} ${p.station}`}</small></span>${p.id === S.turnId ? `<span class="sy-turn-dot" aria-label="${tx('Am Zug', 'On turn')}"></span>` : ''}</li>`;
    }).join('')}</ul>`;
  }
  // Auftaktbild: ein gefalteter Bogen des Stadtplans mit gezeichneten Fahrten. Nur feste Stationen und die Hüte der sitzenden Leute, keine Angaben aus der Partie.
  function banner(S, seated) {
    const ride = (mode, a, b) => `<g class="sy-road sy-${mode}">${stroke(mode, line({ mode, a, b }))}</g>`;
    const disc = (id, seen) => { const [x, y] = point(id), r = seen ? 14 : 13; return `<g class="sy-disc${seen ? ' is-seen' : ''}"><circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + r * 0.4}" font-size="${r * 1.15}">${id}</text></g>`; };
    const team = seated.filter((p) => p.id !== S.xChoice), stand = (id, n) => { const [x, y] = point(id); return team[n] ? hat(mark(S, team[n]), agent(S, team[n].id)).replace('<svg ', `<svg x="${x - 20}" y="${y - 54}" width="40" height="45" `) : ''; };
    return `<div class="sy-lobby-art" aria-hidden="true"><div class="sy-sheet"><span class="sy-sheet-title">${tx('Stadtarchiv Aure', 'Aure City Archive')}</span><div class="sy-sheet-plan"><img src="/games/scotland-yard/city-map.svg" alt="" width="1200" height="920"/><svg viewBox="436 178 540 400">${[['taxi', 11, 18], ['taxi', 18, 25], ['taxi', 18, 19], ['taxi', 12, 19], ['bus', 12, 26], ['taxi', 19, 26], ['taxi', 25, 26], ['taxi', 11, 12]].map((e) => ride(...e)).join('')}${[11, 12, 18, 25].map((id) => disc(id)).join('')}${disc(19, true)}${disc(26)}${stand(25, 0)}${stand(12, 1)}${stand(26, 2)}</svg></div><i class="sy-fold"></i></div><div class="sy-seal">${hat('', 0)}<b>49</b></div></div>`;
  }
  function wallet(S) {
    if (!S.g.tickets) return `<p class="sy-muted">${tx('Du beobachtest die öffentlichen Hinweise. Die Tickets von Mr. X bleiben geheim.', 'You are following the public clues. Mr. X’s tickets stay secret.')}</p>`;
    return `<div class="sy-wallet">${Object.entries(S.g.tickets).map(([mode, count]) => `<span class="sy-wallet-ticket sy-${mode}">${icon(mode)}<span>${mode === 'double' ? tx('Doppel', 'Double') : modeName(mode)}</span><b>${count}</b></span>`).join('')}</div>`;
  }
  function journal(S) {
    const g = S.g;
    return `<section class="sy-log"><div class="sy-section-head"><h3>${tx('Reiseverlauf von Mr. X', 'Mr. X travel log')}</h3><b>${g.move}<small> / ${g.limit}</small></b></div><ol>${g.travel.map((m) => `<li class="sy-log-entry sy-${m.ticket} ${m.station ? 'is-sighting' : ''}"><b class="sy-log-number">${m.move}</b>${icon(m.ticket)}<span>${modeName(m.ticket)}${m.double ? `<small>${icon('double')}${tx('Doppelzug', 'Double move')}</small>` : ''}</span>${m.station ? `<strong>${tx('Station', 'Stop')} ${m.station}</strong>` : `<small>${tx('verdeckt', 'hidden')}</small>`}</li>`).join('') || `<li class="sy-log-empty">${icon('search')}<b>${tx('Noch keine Spuren.', 'No clues yet.')}</b><span>${tx('Nach jedem Zug steht hier das Ticket, bei einer Sichtung auch die Station.', 'Each move adds its ticket here, and its stop after a sighting.')}</span></li>`}</ol><p class="sy-log-note">${g.isX ? tx('Nur deine Sicht zeigt deine aktuelle geheime Position.', 'Only your view shows your current secret position.') : g.candidates.length === 1 ? tx('1 Station passt zu den öffentlichen Hinweisen.', '1 stop matches the public clues.') : `${g.candidates.length} ${tx('Stationen passen zu den öffentlichen Hinweisen.', 'stops match the public clues.')}`}</p></section>`;
  }
  let ticket = 'taxi', double = false, selectedRound = null;
  let ticketPan = 0;
  // Ansicht des Plans. Sie bleibt beim Neuzeichnen erhalten und liegt nur hier, nicht im Browserspeicher.
  const PLAN = { w: 1200, h: 920, max: 2600 };
  let zoom = null; // Vielfaches der Größe, in der die ganze Stadt hineinpasst; null: passend zum Platz
  let centre = null, viewRound = null; // Bildmitte als Anteil des Plans
  let seenMove = 0, ended = false, visit = null; // visit: kurzer Blick auf eine öffentliche Sichtung, danach zurück zum alten Ausschnitt
  let logEnd = true, logPan = 0, teamOpen = null, drag = null, dragged = false, pinch = null;
  const at = (selector) => document.querySelector(selector);
  const media = (query) => !!globalThis.matchMedia?.(query).matches;
  const wide = () => media('(min-width: 1000px) and (min-height: 561px), (min-width: 801px) and (min-height: 561px) and (orientation: landscape)'), flat = () => media('(max-height: 560px) and (min-width: 520px) and (orientation: landscape)');
  function look(view = at('.sy-viewport'), map = at('.sy-map')) { return view && map ? [(view.scrollLeft + Math.min(view.clientWidth, map.offsetWidth) / 2) / map.offsetWidth, (view.scrollTop + Math.min(view.clientHeight, map.offsetHeight) / 2) / map.offsetHeight] : null; }
  function aim(middle, smooth) {
    const view = at('.sy-viewport'), map = at('.sy-map'); if (!middle || !view || !map) return;
    const left = middle[0] * map.offsetWidth - view.clientWidth / 2, top = middle[1] * map.offsetHeight - view.clientHeight / 2;
    if (smooth && !motionOff()) view.scrollTo({ left, top, behavior: 'smooth' }); else view.scrollTo(left, top);
  }
  // Taucht Mr. X außerhalb des Ausschnitts auf, rückt der Plan kurz dorthin und kehrt zurück. Nach dem Ende bleibt er dort. Nur Stationen, die der Server allen gezeigt hat.
  function show(id, stay) {
    const [x, y] = point(id), to = [x / PLAN.w, y / PLAN.h], view = at('.sy-viewport'), map = at('.sy-map'), px = to[0] * map.offsetWidth - view.scrollLeft, py = to[1] * map.offsetHeight - view.scrollTop;
    if (px > 40 && py > 50 && px < view.clientWidth - 40 && py < view.clientHeight - 40) return;
    const own = visit = { to, home: stay ? to : look() }; aim(to, true);
    setTimeout(() => { if (visit === own) back(); }, stay ? 900 : 2400);
  }
  // Während der Rückfahrt bleibt das Ziel gemerkt: Ein Neuzeichnen dazwischen landet sonst auf halbem Weg.
  function back(smooth = true) { const own = visit; if (!own) return; own.to = own.home; aim(own.home, smooth); if (smooth) setTimeout(() => { if (visit === own) visit = null; }, 700); else visit = null; }
  // Der Plan nutzt den Platz zwischen Spielerleiste und Tickets. Passt die ganze Stadt gut lesbar hinein, ist sie ganz zu sehen, sonst ein Ausschnitt.
  function fit() {
    const main = at('#kg-main'), layout = at('.sy-layout'), card = at('.sy-map-card'), view = at('.sy-viewport'), map = at('.sy-map');
    if (!main || !layout || !view || !map) return;
    const big = wide(), css = getComputedStyle(main), frame = card.offsetWidth - view.clientWidth, box = main.getBoundingClientRect();
    layout.style.removeProperty('--map-w');
    const below = card.getBoundingClientRect().bottom - view.getBoundingClientRect().bottom, top = view.getBoundingClientRect().top - box.top + main.scrollTop;
    const room = main.clientHeight - top - below - parseFloat(css.paddingBottom), width = big ? layout.clientWidth - at('.sy-travel').offsetWidth - parseFloat(getComputedStyle(layout).columnGap) - frame : view.clientWidth;
    const height = big ? Math.max(320, room) : flat() ? Math.max(200, room) : Math.max(250, Math.min(innerHeight * 0.56, room));
    const all = Math.min(width, height * PLAN.w / PLAN.h), auto = big && all >= 760 ? 1 : Math.max(870, width) / all, scale = Math.min(PLAN.max / all, Math.max(1, zoom ?? auto)), px = Math.round(all * scale), k = px / PLAN.w;
    map.style.width = px + 'px';
    view.style.height = Math.floor(big ? height : Math.min(height, px * PLAN.h / PLAN.w)) + 'px';
    if (big) layout.style.setProperty('--map-w', Math.ceil(Math.min(width, Math.max(all, px)) + frame) + 'px');
    // Rechter Rand des Ergebnisses: Es steht genau dort, wo sonst die Seitenspalte ist
    main.style.setProperty('--over', Math.max(0, box.right - at('.sy-travel').getBoundingClientRect().right) + 'px');
    // Linien, Schrift und Stationen wachsen langsamer als der Plan: klein bleiben sie lesbar, groß wird die Stadt frei.
    map.style.setProperty('--u', (Math.max(0.8, Math.min(1.6, Math.sqrt(k) * 1.14)) / k).toFixed(3));
    map.style.setProperty('--d', Math.max(27, 38 * Math.sqrt(k)).toFixed(1) + 'px');
    map.classList.toggle('is-near', k >= 1.02); map.classList.toggle('is-far', k < 0.6);
    at('[data-way="0"]')?.setAttribute('aria-pressed', String(scale === 1));
    const out = at('[data-way="-1"]'), into = at('[data-way="1"]'); out?.setAttribute('aria-disabled', String(scale <= 1)); into?.setAttribute('aria-disabled', String(px >= PLAN.max - 1)); // nicht disabled: Der Knopf behält so den Fokus
    return { scale, auto };
  }
  // Der Reiseverlauf bleibt am letzten Zug, bis jemand darin zurückrollt. Neben dem Plan zeigt er dort nur ganze Zeilen.
  function showLog() {
    const log = at('.sy-log ol'); if (!log) return;
    log.style.maxHeight = ''; if (wide()) wholeRows(log);
    log.scrollTo(logEnd ? log.scrollWidth : 0, logEnd ? log.scrollHeight : logPan);
  }
  function wholeRows(log) {
    const free = log.clientHeight; let used = 0; for (const row of [...log.children].reverse()) { const { height } = row.getBoundingClientRect(); if (used + height > free) break; used += height; }
    if (used && log.scrollHeight > free) log.style.maxHeight = used + log.offsetHeight - free + 'px';
  }
  function zoomTo(change) { visit = null; const middle = look(), { scale, auto } = fit() || {}; if (!scale) return; zoom = change === 0 ? (scale === 1 ? (auto > 1 ? null : 1.6) : 1) : Math.max(1, scale * change); fit(); aim(middle); }
  function start(S) { const station = S.g.isX ? S.g.xPosition : S.g.detectives.find((p) => p.id === S.you?.id)?.station, p = point(station); return p ? [p[0] / PLAN.w, p[1] / PLAN.h] : [0.5, 0.5]; }
  // Vorschau: Zeigt oder steht der Fokus auf einem erlaubten Ziel, hebt sich die Fahrt dorthin ab. Nur in diesem Browser, nichts davon wird gesendet.
  function preview(target) { const to = target?.closest?.('#kg [data-g="sy-stop"]:not(:disabled)')?.dataset.to; for (const el of document.querySelectorAll('#kg :is([data-ride], [data-g="sy-stop"])')) el.classList.toggle('is-look', !!to && (el.dataset.ride || el.dataset.to) === to); }
  const rules = () => tx(
    '<p>Eigener Stadtplan mit 49 Stationen: ein Mr. X gegen zwei bis fünf Detektive. Der Host kann die Rolle vor dem Start vergeben, sonst wechselt sie mit dem Startspieler.</p><ul><li>Mr. X zieht zuerst, dann jeder Detektiv einmal. Wähle ein Verkehrsmittel und eine erreichbare Station. Detektive dürfen keine Station eines anderen Detektivs betreten; Mr. X ebenfalls nicht.</li><li>Detektive beginnen mit 10 Taxi-, 8 Bus- und 4 U-Bahn-Tickets; verbrauchte Tickets gehen an Mr. X. Mr. X beginnt mit 4 Taxi, 3 Bus, 3 U-Bahn, 5 Black und 2 Doppelzügen. Sein Ticketvorrat ist geheim.</li><li>Black-Tickets verbergen das Verkehrsmittel und erlauben auch die Fähren. Der Reiseverlauf verrät sonst nur das Ticket, niemals das geheime Ziel.</li><li>Normal gibt es eine Sichtung von Mr. X nach Zug 3, 8, 13, 18 und 24 sowie immer im letzten Zug. Der Host kann häufigere oder seltenere Sichtungen wählen.</li><li>Ein Doppelzug verbraucht zwei Fahrtickets und ein Doppel-Ticket. Beide Teilzüge zählen; eine Sichtung dazwischen bleibt im Verlauf sichtbar.</li><li>Die Detektive gewinnen durch Betreten der aktuellen Mr.-X-Station oder wenn er eingeschlossen ist. Mr. X gewinnt nach dem letzten Antwortzug der Detektive oder wenn keiner von ihnen mehr ziehen kann. Blockierte Detektive setzen automatisch aus.</li><li>Alle können die öffentlichen Hinweise sehen. Nur Mr. X sieht seine geheime Position; erst nach dem Ende wird sie für alle aufgedeckt. Bots und Zeitablauf benutzen dieselben erlaubten Informationen.</li><li>Eigene Stadt und angepasste Regeln; keine Nachbildung des Originalplans.</li></ul>',
    '<p>An original city map with 49 stops: one Mr. X against two to five detectives. The host may assign the role before starting; otherwise it rotates with the starting player.</p><ul><li>Mr. X moves first, followed by each detective once. Choose transport and a reachable stop. Detectives cannot enter another detective’s stop; neither can Mr. X.</li><li>Detectives start with 10 taxi, 8 bus and 4 underground tickets. Spent tickets go to Mr. X. Mr. X starts with 4 taxi, 3 bus, 3 underground, 5 black and 2 double tickets. His ticket supply stays private.</li><li>A black ticket hides the transport and also permits ferry routes. Otherwise the travel log shows only the ticket, never the hidden destination.</li><li>Normally Mr. X is sighted after moves 3, 8, 13, 18 and 24, and always on the final move. The host can change this frequency.</li><li>A double move uses two travel tickets and one double ticket. Both legs count. A sighting between them remains visible in the log.</li><li>Detectives win by reaching Mr. X’s current stop or trapping him. Mr. X wins after the detectives’ final response, or when none can move. Blocked detectives automatically pass.</li><li>Only Mr. X sees his secret position until the game ends. Bots and timeouts use the same permitted information.</li><li>This is an original city with adapted rules, not a copy of the original map.</li></ul>');
  const kit = kitGame({
    id: 'scotland-yard', name: 'Scotland Yard', direction: false, ring: false,
    keepMain(S) {
      const fresh = viewRound !== S.roundNo, log = at('.sy-log ol');
      viewRound = S.roundNo; centre = fresh ? null : visit ? visit.home : look(); if (fresh) { visit = null; ended = S.phase === 'over'; seenMove = S.g?.lastSeen?.move || 0; }
      if (fresh) logEnd = true; logPan = log ? log.scrollTop : 0;
      ticketPan = at('.sy-tickets')?.scrollLeft || 0;
      return false;
    },
    afterRender(S) {
      at('.sy-tickets')?.scrollTo(ticketPan, 0);
      if (!at('.sy-map')) return;
      fit(); aim(visit?.to || centre || start(S));
      const seen = S.g.lastSeen, over = S.phase === 'over';
      if (over && !ended && S.g.xPosition) show(S.g.xPosition, true); else if (seen && seen.move > seenMove && !S.g.isX) show(seen.station);
      ended = over; seenMove = seen?.move || 0;
      // Zwei Finger vergrößern um ihre Mitte. Der Zuhörer hängt am Plan, damit die übrige Seite ungebremst rollt.
      at('.sy-viewport').addEventListener('touchmove', pinchMove, { passive: false });
      showLog();
    },
    lobby(S) {
      const seated = S.players.filter((p) => p.seated), ready = seated.length >= S.minPlayers;
      return `<section class="sy-lobby">${banner(S, seated)}<div class="sy-briefing"><h2>${tx('Eine Stadt.<br>Ein Geheimnis.', 'One city.<br>One secret.')}</h2><p class="sy-lead">${tx(`Eine Person ist Mr. X und fährt verdeckt durch die Stadt mit ihren 49 Stationen. Zu sehen sind nur die Tickets und an einzelnen Zügen die Station. Die anderen haben ${S.settings.rounds} Züge Zeit, Mr. X zu stellen.`, `One person is Mr. X and travels unseen through a city of 49 stops. Only the tickets are shown, and on some moves the stop. Everyone else has ${S.settings.rounds} moves to catch Mr. X.`)}</p><div class="sy-lobby-status"><b>${ready ? tx('Das Team ist bereit.', 'The team is ready.') : tx('Warten auf Mitspieler', 'Waiting for players')}</b><span>${seated.length} / ${S.maxPlayers}</span></div>${roster(S, true)}<div class="sy-role-choice">${icon('black')}<span><small>${tx('Mr. X für die nächste Partie', 'Mr. X for the next game')}</small><b>${S.xChoice ? person(S, S.xChoice) : tx('Automatisch wechseln', 'Rotate automatically')}</b></span>${S.you?.isHost ? `<button class="btn btn-ghost" data-g="sy-host">${tx('Rolle zuweisen', 'Assign role')}</button>` : ''}</div><p class="sy-brief-hint">${ready ? S.you?.isHost ? tx('Starte die Fahndung unten. Die Detektive ziehen nach Mr. X.', 'Start the hunt below. Detectives move after Mr. X.') : tx('Der Host startet die Fahndung.', 'The host will start the hunt.') : tx('Mindestens drei Spieler: ein Mr. X und zwei Detektive. Teile den Raum-Link oder ergänze Bots im Host-Menü.', 'At least three players: one Mr. X and two detectives. Share the room link or add bots from the host menu.')}</p></div><div class="sy-brief-rules"><article><b>${tx('Spuren und Sichtungen', 'Clues and sightings')}</b><p>${tx('Tickets verraten das Verkehrsmittel. Sichtungen verraten eine Station.', 'Tickets reveal transport. Sightings reveal a stop.')}</p></article><article><b>${tx('Tickets und Linien', 'Tickets and lines')}</b><p>${tx('Jedes Ticket fährt nur auf seinen eigenen Linien. Teilt euch auf dem Stadtplan auf.', 'Each ticket only works on its own lines. Spread out across the map.')}</p></article><article><b>${tx('Fangen oder einschließen', 'Catch or trap')}</b><p>${tx('Nur Mr. X kennt seine geheime Position. Fangt ihn oder schließt ihn ein.', 'Only Mr. X knows his secret position. Catch him or trap him.')}</p></article></div></section>`;
    },
    get rules() { return rules(); },
    get short() { return [tx('Ein Mr. X gegen alle Detektive auf einem eigenen Stadtplan.', 'One Mr. X against all detectives on an original city map.'), tx('Verkehrsmittel wählen, dann eine erlaubte Station antippen. Black und Doppelzüge helfen Mr. X.', 'Choose transport, then tap a legal stop. Black and double tickets help Mr. X.'), tx('Sichtungen und benutzte Tickets sind öffentlich; die geheime Position bleibt auf dem Server.', 'Sightings and used tickets are public; the secret position stays on the server.')]; },
    onState(S) { if (selectedRound !== S.roundNo) { selectedRound = S.roundNo; ticket = 'taxi'; double = false; } if (!S.g?.canDouble) double = false; },
    playerInfo(p, S) { return p.role ? `<span class="sy-player-role" >${hat(p.role === 'x' ? 'X' : mark(S, p), p.role === 'x' ? 0 : agent(S, p.id))}${p.role === 'x' ? 'Mr. X' : `${tx('Detektiv', 'Detective')} ${agent(S, p.id)}`}${p.station ? ' · ' + p.station : ''}</span>` : ''; },
    hint(S, mine) { return !mine ? '' : tx('Ticket wählen und eine markierte Station antippen. Der Stadtplan lässt sich verschieben.', 'Choose a ticket and tap a highlighted stop. You can scroll the map.'); },
    main(S) {
      const g = S.g, ownTurn = S.turnId === S.you?.id;
      const options = g.legal.filter((m) => !double || m.doubleAllowed);
      if (!options.some((m) => m.ticket === ticket)) ticket = options[0]?.ticket || 'taxi';
      const legal = new Set(ownTurn ? options.filter((m) => m.ticket === ticket).map((m) => m.to) : []);
      const ownStation = g.isX ? g.xPosition : g.detectives.find((p) => p.id === S.you?.id)?.station;
      const rides = (e) => ownTurn && (e.mode === ticket || ticket === 'black') && (e.a === ownStation && legal.has(e.b) ? e.b : e.b === ownStation && legal.has(e.a) ? e.a : 0);
      const road = (e, to) => `<g class="sy-road sy-${e.mode}${to ? ` is-route" data-ride="${to}` : ''}">${stroke(e.mode, line(e))}</g>`;
      // Von unten nach oben: Fähre, U-Bahn, Bus, Taxi. Das gewählte Verkehrsmittel tritt hervor, die anderen bleiben dünner sichtbar, die erlaubten Fahrten liegen obenauf.
      const layers = ['ferry', 'underground', 'bus', 'taxi'].map((mode) => `<g class="sy-layer${!ownTurn || ticket === mode || ticket === 'black' ? ' is-front' : ''}">${g.map.edges.filter((e) => e.mode === mode && !rides(e)).map((e) => road(e)).join('')}</g>`).join('') + `<g class="sy-routes">${g.map.edges.filter(rides).map((e) => road(e, rides(e))).join('')}</g>`;
      const names = `<g class="sy-names">${quarters.map(([de, en, x, y]) => `<text x="${x}" y="${y + 5}">${tx(de, en)}</text>`).join('')}<text class="sy-river" x="506" y="447" transform="rotate(4 506 447)">${tx('Aure', 'River Aure')}</text>${landmarks.map(([de, en, x, y]) => `<text class="sy-place" x="${x}" y="${y}">${tx(de, en)}</text>`).join('')}</g>`;
      const stations = g.map.nodes.map(({ id }) => {
        const detective = g.detectives.find((p) => p.station === id), x = g.xPosition === id, ghost = !x && g.lastSeen?.station === id, can = legal.has(id);
        const title = `${tx('Station', 'Stop')} ${id}${detective ? ' · ' + plainName(S, detective.id) : ''}${x ? ' · Mr. X' : ghost ? ` · ${tx('zuletzt gesehen in Zug', 'last seen on move')} ${g.lastSeen.move}` : ''}${can ? ' · ' + tx('erreichbar', 'reachable') : ''}`;
        const [px, py] = point(id), who = detective ? hat(mark(S, S.players.find((p) => p.id === detective.id)), agent(S, detective.id)) : x ? hat('X', 0) : '', turn = S.phase === 'playing' && S.turnId === (detective?.id ?? (x ? g.xId : null));
        return `<button type="button" class="sy-stop ${can ? 'can' : ''} ${detective ? 'detective' : ''} ${x ? 'mister' : ''} ${ghost ? 'ghost' : ''}" style="left:${(px / PLAN.w * 100).toFixed(3)}%;top:${(py / PLAN.h * 100).toFixed(3)}%" ${detective ? `data-agent="${agent(S, detective.id)}"` : ''} data-g="sy-stop" data-to="${id}" aria-label="${esc(title)}" ${can ? '' : 'disabled'}><b>${id}</b>${detective && x ? `<small class="sy-piece" ${stands(id, -1)}>${hat('X', 0)}</small>` : ''}${who ? `<small class="sy-piece${turn ? ' is-turn' : ''}" ${stands(id)}>${who}</small>` : ghost ? `<small class="sy-piece sy-flag">${tx('Zug', 'Move')} ${g.lastSeen.move}</small>` : ''}</button>`;
      }).join('');
      const seen = g.lastSeen ? `${tx('Zuletzt gesehen', 'Last seen')}: ${g.lastSeen.station} · ${tx('Zug', 'Move')} ${g.lastSeen.move}` : tx('Mr. X wurde noch nicht gesehen.', 'Mr. X has not surfaced yet.');
      const status = S.phase === 'over' ? tx('Fahndung abgeschlossen', 'Hunt concluded') : ownTurn ? tx('Du bist am Zug', 'Your move') : `${person(S, S.turnId)} · ${tx('am Zug', 'on turn')}`;
      const open = teamOpen ?? !(wide() && innerHeight < 1000);
      return `<section class="sy-layout"><header class="sy-case-head"><div class="sy-map-head"><h2>${g.isX ? tx('Du bist Mr. X', 'You are Mr. X') : tx('Fahndung nach Mr.\u00a0X', 'Hunt for Mr.\u00a0X')}</h2></div><span class="sy-case-status ${ownTurn ? 'is-mine' : ''}">${status}</span></header>
        <div class="sy-map-card"><div class="sy-map-tools"><div class="sy-zoom" role="group" aria-label="${tx('Kartengröße', 'Map size')}"><button type="button" data-g="sy-zoom" data-way="0" aria-pressed="false">${tx('Ganze Stadt', 'Whole city')}</button><button type="button" data-g="sy-zoom" data-way="-1" aria-label="${tx('Kleiner', 'Zoom out')}">−</button><button type="button" data-g="sy-zoom" data-way="1" aria-label="${tx('Größer', 'Zoom in')}">+</button></div><b class="sy-move">${tx('Zug', 'Move')} ${g.move}<small> / ${g.limit}</small></b></div>
          <div class="sy-viewport" tabindex="0" role="group" aria-label="${tx('Verschiebbarer Stadtplan', 'Scrollable city map')}"><div class="sy-map"><svg viewBox="0 0 ${PLAN.w} ${PLAN.h}" aria-hidden="true">${layers}${names}</svg>${stations}</div></div>
          <div class="sy-legend">${['taxi', 'bus', 'underground', 'ferry'].map((m) => `<span>${sample(m)}${modeName(m)}</span>`).join('')}</div></div>
        <aside class="sy-travel"><div class="sy-clue-card">${icon(g.lastSeen ? 'target' : 'black')}<div><span class="sy-eyebrow">${tx('Letzte öffentliche Spur', 'Last public clue')}</span><p class="sy-clue">${esc(seen)}</p></div>${g.isX && S.phase === 'playing' ? `<span class="sy-private">${tx('Deine Station', 'Your stop')} <b>${g.xPosition}</b><small>${tx('Nur für dich sichtbar', 'Visible only to you')}</small></span>` : ''}</div>
          ${g.doublePending ? `<p class="sy-double-note">${icon('double')}${tx('Zweiter Teil des Doppelzugs', 'Second leg of double move')}</p>` : ''}${journal(S)}<details class="sy-team" ${open ? 'open' : ''}><summary>${tx('Team und Tickets', 'Team and tickets')}</summary>${roster(S)}<h3>${g.isX ? tx('Deine geheimen Tickets', 'Your secret tickets') : g.tickets ? tx('Deine Tickets', 'Your tickets') : tx('Zuschaueransicht', 'Spectator view')}</h3>${wallet(S)}</details></aside></section>`;
    },
    dock(S, myTurn) {
      if (!myTurn) return `<div class="sy-waiting">${icon(S.g.isX ? 'black' : 'search')}<span>${S.g.isX ? tx('Die Detektive ziehen und sehen deine Station nicht.', 'The detectives are moving and cannot see your stop.') : tx('Jedes Ticket von Mr. X ist öffentlich, die Station nicht.', 'Every ticket Mr. X uses is public, the stop is not.')}</span></div>`;
      const g = S.g, legal = g.legal.filter((m) => !double || m.doubleAllowed), modes = [...new Set(legal.map((m) => m.ticket))];
      return `<div class="sy-dock"><div class="sy-tickets${g.isX ? ' is-many' : ''}" role="group" aria-label="${tx('Verkehrsmittel wählen', 'Choose transport')}">${['taxi', 'bus', 'underground', ...(g.isX ? ['black'] : [])].map((m) => `<button class="sy-ticket sy-${m}" data-g="sy-ticket" data-ticket="${m}" aria-label="${modeName(m)}${modeName(m).includes(shortName(m)) ? '' : ` (${shortName(m)})`} · ${g.tickets[m]}" aria-pressed="${ticket === m}" ${modes.includes(m) ? '' : 'disabled'}>${icon(m)}<span>${shortName(m) ? `<em>${modeName(m)}</em><i>${shortName(m)}</i>` : modeName(m)}${m === 'black' ? `<small>${tx('verdeckt', 'hidden')}</small>` : sample(m)}</span><b>${g.tickets[m]}</b></button>`).join('')}${g.canDouble ? `<button class="sy-ticket sy-double" data-g="sy-double" aria-label="${tx('Doppelzug', 'Double move')} · ${g.tickets.double}" aria-pressed="${double}">${icon('double')}<span><em>${tx('Doppelzug', 'Double move')}</em><i>${tx('Doppel', 'Double')}</i><small>${tx('Zwei Fahrten', 'Two journeys')}</small></span><b>${g.tickets.double}</b></button>` : ''}</div><div class="sy-destination-row"><span>${tx('Ziel antippen', 'Tap a stop')}</span><div class="sy-destinations" aria-label="${tx('Erreichbare Stationen', 'Reachable stops')}">${legal.filter((m) => m.ticket === ticket).map((m) => `<button class="sy-destination" data-g="sy-stop" data-to="${m.to}" aria-label="${tx('Fahre zu Station', 'Travel to stop')} ${m.to}">${m.to}</button>`).join('')}</div>${double ? `<small>${tx('Erste von zwei Fahrten', 'First of two journeys')}</small>` : ''}</div></div>`;
    },
    resultExtra(S) {
      const won = S.result.winners.includes(S.you?.id), xWon = S.result.winners.includes(S.g.xId);
      const place = S.g.xPosition ? tx(`Mr. X steht nach Zug ${S.g.move} auf Station ${S.g.xPosition}.`, `After move ${S.g.move}, Mr. X is at stop ${S.g.xPosition}.`) : '';
      const outcome = S.you?.inRound ? won ? tx('Du hast gewonnen.', 'You won.') : tx('Du hast verloren.', 'You lost.') : xWon ? tx('Mr. X gewinnt.', 'Mr. X wins.') : tx('Die Detektive gewinnen.', 'The detectives win.');
      return `<div class="sy-result-seal ${won ? 'is-winner' : ''}"><h3>${outcome}</h3><p>${place}</p></div>`;
    },
    hostExtra(S) { return `<label class="field"><span>${tx('Mr. X für die nächste Partie', 'Mr. X for the next game')}</span><select data-sy-role ${S.phase === 'playing' ? 'disabled' : ''}><option value="">${tx('Automatisch wechseln', 'Rotate automatically')}</option>${S.players.filter((p) => p.seated).map((p) => `<option value="${p.id}" ${S.xChoice === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>`; },
    onClick(el) {
      if (el.dataset.g === 'sy-host') { $('#kg-nav-host')?.click(); document.querySelector('[data-sy-role]')?.focus(); }
      else if (el.dataset.g === 'sy-ticket' || el.dataset.g === 'sy-double') {
        if (el.dataset.g === 'sy-double') double = !double; else ticket = el.dataset.ticket;
        kit.render();
      } else if (el.dataset.g === 'sy-zoom') { const way = Number(el.dataset.way); zoomTo(way ? 1.35 ** way : 0); }
      else if (el.dataset.g === 'sy-stop' && !dragged) send('syMove', { to: Number(el.dataset.to), ticket, double });
    },
  });
  kit.on(document, 'change', (event) => { if (event.target.matches('[data-sy-role]')) send('syRole', { target: event.target.value || null }); });
  kit.on(document, 'pointerover', (event) => preview(event.target));
  kit.on(document, 'focusin', (event) => preview(event.target));
  kit.on(document, 'click', (event) => { const team = event.target.closest?.('.sy-team > summary'); if (team) teamOpen = !team.parentElement.open; });
  kit.on(globalThis, 'resize', () => { const middle = look(); if (middle) { fit(); aim(middle); logPan = at('.sy-log ol')?.scrollTop || 0; showLog(); } });
  kit.on(document, 'scroll', ({ target: log }) => { if (log.matches?.('.sy-log ol')) logEnd = log.scrollTop + log.clientHeight >= log.scrollHeight - 4 && log.scrollLeft + log.clientWidth >= log.scrollWidth - 4; }, { capture: true, passive: true });
  // Wer während des Blicks auf eine Sichtung selbst rollt, behält seinen Ausschnitt
  const stay = (event) => { if (visit && event.target.closest?.('.sy-viewport') && (event.type === 'wheel' || /^(Arrow|Page|Home|End)/.test(event.key))) visit = null; };
  kit.on(document, 'wheel', stay, { passive: true }); kit.on(document, 'keydown', stay);
  // Karte mit der Maus ziehen. Ab vier Pixeln ist es ein Ziehen und kein Klick auf eine Station.
  kit.on(document, 'pointerup', () => setTimeout(() => { dragged = false; })); // erst nach dem Klick, der zum Ziehen gehört. Tastatur und Vorlesehilfen klicken ohne Zeiger
  kit.on(document, 'pointerdown', (event) => { dragged = false; if (visit) { if (event.target.closest?.('.sy-viewport')) visit = null; else back(false); } const view = event.pointerType === 'mouse' && event.button === 0 && event.target.closest?.('.sy-viewport'); drag = view ? { x: event.clientX, y: event.clientY, left: view.scrollLeft, top: view.scrollTop } : null; });
  kit.on(document, 'pointermove', (event) => {
    if (!drag || !(event.buttons & 1)) { drag = null; return; }
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y, view = at('.sy-viewport');
    if (dragged || Math.hypot(dx, dy) > 4) { dragged = true; view?.scrollTo(drag.left - dx, drag.top - dy); }
  });
  const spread = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  kit.on(document, 'touchstart', (event) => { pinch = event.touches.length === 2 && event.target.closest?.('.sy-viewport') ? { from: spread(event.touches), scale: fit()?.scale || 1 } : null; }, { passive: true });
  function pinchMove(event) { // Einen Finger verschiebt der Browser selbst
    const view = at('.sy-viewport'), map = at('.sy-map'); if (!pinch || event.touches.length !== 2 || !view || !map) return;
    event.preventDefault();
    const box = view.getBoundingClientRect(), x = (event.touches[0].clientX + event.touches[1].clientX) / 2 - box.left, y = (event.touches[0].clientY + event.touches[1].clientY) / 2 - box.top, px = (view.scrollLeft + x) / map.offsetWidth, py = (view.scrollTop + y) / map.offsetHeight;
    zoom = Math.max(1, pinch.scale * spread(event.touches) / pinch.from); fit(); view.scrollTo(px * map.offsetWidth - x, py * map.offsetHeight - y);
  }
}
