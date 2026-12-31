// Gebietskampf im Browser (Regeln: games/gebietskampf/). Die Karte „Meridia“ ist ein SVG: Gebiet antippen statt ziehen.
// Würfel und Zugprüfung liegen beim Server – dieser Code zeigt nur den Zustand und schickt Wünsche (gkPlace, gkAttack …).
'use strict';
{
  const { tx, name } = BacklogKit;
  const COLORS = ['#d9534f', '#4a8fd8', '#e0b341', '#5fb36b', '#a273d1', '#e58a3c'];
  const GLYPH = ['●', '▲', '■', '◆', '★', '✚'];
  const COLOR_NAMES = [['Rot', 'Red'], ['Blau', 'Blue'], ['Gelb', 'Yellow'], ['Grün', 'Green'], ['Violett', 'Purple'], ['Orange', 'Orange']];
  const SYMBOL = [['⚑', 'Fahne', 'Banner'], ['⛨', 'Schild', 'Shield'], ['♨', 'Fackel', 'Torch']];
  const ART = { flag: 'flag_triangle.webp', shield: 'shield.webp', attack: 'sword.webp' }, failedArt = new Set();
  // Decorative HTML images: text/old glyphs remain available during loading or failure.
  const artIcon = (key, glyph) => {
    const src = ART[key] ? `/games/gebietskampf/art/${ART[key]}` : null;
    return `<span class="gk-icon" aria-hidden="true"><span class="gk-icon-fallback">${glyph}</span>${src && !failedArt.has(src) ? `<img class="gk-asset" src="${src}" width="64" height="64" alt="" draggable="false">` : ''}</span>`;
  };
  const cardType = (c) => c.t === null ? tx('Joker', 'Wild') : tx(SYMBOL[c.s][1], SYMBOL[c.s][2]);
  const cardIcon = (c) => c.t === null ? artIcon(null, '★') : artIcon(['flag', 'shield', null][c.s], SYMBOL[c.s][0]);
  const NEUTRAL = '#8b8f99';
  const troops = (n) => I18n.count(n, 'Truppen', 'army|armies');
  let sel = { from: null, to: null }, amt = 1, dice = 3, zoom = null, pan = null, panKey = null, lastKey = '';

  const colorOf = (g, owner) => (owner && g.colors[owner] !== undefined ? COLORS[g.colors[owner]] : NEUTRAL);
  const ownerName = (S, id) => (id ? name(S, id) : tx('Neutral', 'Neutral')); // escapt wie BacklogKit.name
  // Die Karte bleibt während einer Partie gleich, kommt aber mit jedem Spielstand neu. Gebiete, Nachbarn und der Kartengrund entstehen deshalb einmal je Karte.
  const atlases = new Map();
  function atlas({ map }) {
    if (!atlases.has(map.id)) {
      const near = new Map(map.nodes.map((n) => [n.id, []]));
      for (const [a, b] of map.edges) { near.get(a).push(b); near.get(b).push(a); }
      atlases.set(map.id, { land: new Map(map.nodes.map((n) => [n.id, n])), near, ground: {} });
    }
    return atlases.get(map.id);
  }
  const terr = (g, t) => atlas(g).land.get(t);
  const adj = (g) => atlas(g).near;

  // Konvexe Hülle (Monotone Chain) – damit jede Landmasse einen weichen Hintergrund bekommt
  function hull(points) {
    const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [], upper = [];
    for (const q of p) { while (lower.length >= 2 && cross(lower.at(-2), lower.at(-1), q) <= 0) lower.pop(); lower.push(q); }
    for (const q of [...p].reverse()) { while (upper.length >= 2 && cross(upper.at(-2), upper.at(-1), q) <= 0) upper.pop(); upper.push(q); }
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
  }

  // Küstenlinie um die Hülle: feste kleine Buchten je Landmasse, die Lage der Gebiete bleibt. Rein zeichnerisch, ohne Bezug zum Spielstand.
  function coast(points, seed) {
    const cx = points.reduce((n, p) => n + p[0], 0) / points.length, cy = points.reduce((n, p) => n + p[1], 0) / points.length, out = [];
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 24));
      for (let k = 0; k < n; k++) {
        const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n, d = Math.hypot(x - cx, y - cy) || 1, w = Math.sin((out.length + 1) * 2.4 + seed * 1.7) * 5 + Math.sin((out.length + 1) * 5.1 + seed) * 4;
        out.push([x + (x - cx) / d * w, y + (y - cy) / d * w]);
      }
    });
    const mid = (p, q) => `${((p[0] + q[0]) / 2).toFixed(1)} ${((p[1] + q[1]) / 2).toFixed(1)}`;
    return `M${mid(out.at(-1), out[0])}${out.map((p, i) => `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(p, out[(i + 1) % out.length])}`).join('')}Z`;
  }

  const continentName = (c) => (I18n.language === 'en' ? c.nameEn : c.name);

  function clearSelection() { sel = { from: null, to: null }; }
  // Welche Gebiete kann man gerade antippen, und wozu?
  function targets(S) {
    const g = S.g, me = S.you?.id, mine = S.turnId === me && S.phase === 'playing', a = adj(g), out = { pick: new Set(), hit: new Set() };
    if (!mine) return out;
    const own = (t) => g.owners[t] === me;
    if (g.stage === 'reinforce' && g.reserve > 0 && !g.needTrade) { for (const n of g.map.nodes) if (own(n.id)) out.pick.add(n.id); }
    else if (g.stage === 'attack' && !g.pending && !g.reserve) {
      for (const n of g.map.nodes) if (own(n.id) && g.armies[n.id] >= 2 && a.get(n.id).some((x) => !own(x))) out.pick.add(n.id);
      if (sel.from !== null) for (const x of a.get(sel.from)) if (!own(x)) out.hit.add(x);
    } else if (g.stage === 'fortify') {
      if (sel.from === null) { for (const n of g.map.nodes) if (own(n.id) && g.armies[n.id] >= 2) out.pick.add(n.id); }
      else {
        const seen = new Set([sel.from]), queue = [sel.from];
        while (queue.length) for (const x of a.get(queue.shift())) if (own(x) && !seen.has(x)) { seen.add(x); queue.push(x); }
        for (const x of seen) if (x !== sel.from) out.hit.add(x);
      }
    }
    return out;
  }

  // Landmassen, ihre Namen und die Verbindungen: hängen nur von Karte und Sprache ab
  function ground(g) {
    const { nodes, edges, continents } = g.map, xs = nodes.map((n) => n.x), ys = nodes.map((n) => n.y);
    // Zuschnitt auf die tatsächlich genutzten Gebiete (kleine Karte: weniger Meer)
    const pad = 62, x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad - 14, viewBox = [x0, y0, Math.max(...xs) + pad - x0, Math.max(...ys) + pad - y0].join(' ');
    const lands = continents.map((c) => ({ c, nodes: nodes.filter((n) => n.c === c.id) }));
    const shapes = lands.map((l, i) => ({ color: l.c.color, d: coast(hull(l.nodes.map((n) => [n.x, n.y])), i + 1) }));
    const halos = ['shoal', 'beach', 'land'].map((layer) => shapes.map(({ color, d }) => `<path class="gk-halo ${layer}" d="${d}" style="--land:${color}"/>`).join('')).join('');
    const labels = lands.map((l) => {
      const cx = l.nodes.reduce((n, p) => n + p.x, 0) / l.nodes.length, cy = Math.min(...l.nodes.map((n) => n.y)) - 44;
      // Läuft ein Seeweg durch den Namen, steht der Name daneben
      const route = edges.map(([a, b]) => [terr(g, a), terr(g, b)]).filter(([A, B]) => A.c !== B.c && (A.y - cy) * (B.y - cy) < 0).map(([A, B]) => A.x + (B.x - A.x) * (cy - A.y) / (B.y - A.y)).find((x) => Math.abs(x - cx) < 75);
      return `<text class="gk-cont" x="${route === undefined ? cx : Math.round(route + 12)}" y="${cy}" text-anchor="${route === undefined ? 'middle' : 'start'}">${esc(continentName(l.c))} +${l.c.bonus}</text>`;
    }).join('');
    const lines = edges.map(([a, b]) => {
      const A = terr(g, a), B = terr(g, b), sea = A.c !== B.c;
      return `<line class="gk-edge ${sea ? 'sea' : ''}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
    }).join('');
    return { viewBox, svg: halos + labels + lines };
  }

  function mapSVG(S, t) {
    const g = S.g, me = S.you?.id, { viewBox, svg } = atlas(g).ground[I18n.language] ||= ground(g);
    const tokens = g.map.nodes.map((n) => {
      const owner = g.owners[n.id], color = colorOf(g, owner), idx = owner ? g.colors[owner] : null, armies = g.armies[n.id];
      const cls = ['gk-t', owner === me ? 'mine' : '', t.pick.has(n.id) ? 'pick' : '', t.hit.has(n.id) ? 'hit' : '', sel.from === n.id ? 'from' : '', sel.to === n.id ? 'to' : '', g.last?.to === n.id ? 'recent' : ''].join(' ');
      const who = owner ? `${name(S, owner)} (${tx(...COLOR_NAMES[idx])})` : tx('Neutral', 'Neutral');
      const act = t.hit.has(n.id) ? (g.stage === 'fortify' ? tx(', hierher verschieben', ', move here') : tx(', angreifen', ', attack')) : t.pick.has(n.id) ? tx(', antippen', ', tap') : '';
      return `<g class="${cls}" tabindex="0" role="button" data-g="gk-t" data-t="${n.id}" transform="translate(${n.x} ${n.y})" aria-label="${esc(n.name)}: ${who}, ${troops(armies)}${act}">
        <circle class="gk-hit-area" r="34" fill="transparent"/>
        <circle class="gk-ring" r="30"/><circle class="gk-disc" r="24" fill="${color}"/>
        <text class="gk-glyph" y="-9" text-anchor="middle">${idx === null ? '' : GLYPH[idx]}</text>
        <text class="gk-num" y="9" text-anchor="middle">${armies}</text>
        <text class="gk-name" y="44" text-anchor="middle">${esc(n.name)}</text></g>`;
    }).join('');
    return `<svg class="gk-svg" ${zoom === 1 ? 'data-fit' : ''} viewBox="${viewBox}" role="group" aria-label="${tx('Weltkarte Meridia', 'World map of Meridia')}" style="width:${Math.round(zoom * 100)}%">${svg}${tokens}</svg>`;
  }

  const stageName = (st) => ({ reinforce: tx('Verstärken', 'Reinforce'), attack: tx('Angreifen', 'Attack'), fortify: tx('Verschieben', 'Fortify') }[st]);
  const cardLabel = (g, c) => c.t === null ? cardType(c) : `${cardType(c)}: ${terr(g, c.t)?.name || ''}`;
  const tradeCards = (g, set) => `<span class="gk-trade-icons" aria-hidden="true">${set.map((i) => cardIcon(g.hand[i])).join('')}</span>`;

  function sidePanel(S, t) {
    const g = S.g, me = S.you?.id;
    const players = S.players.filter((p) => g.colors[p.id] !== undefined);
    const rows = players.map((p) => `<li class="${p.out ? 'out' : ''} ${p.id === S.turnId ? 'turn' : ''}"><span class="gk-chip" style="background:${COLORS[g.colors[p.id]]}" aria-hidden="true">${GLYPH[g.colors[p.id]]}</span><b>${esc(p.name)}${p.id === me ? ` (${tx('du', 'you')})` : ''}</b>
      <small>${p.out ? tx('ausgeschieden', 'eliminated') : `${I18n.count(p.terr, 'Gebiete', 'territory|territories')} · ${troops(p.troops)} · ${I18n.count(p.cards, 'Karten', 'card|cards')}`}</small></li>`).join('');
    const own = g.map.continents.map((c) => {
      const ids = g.map.nodes.filter((n) => n.c === c.id), owners = new Set(ids.map((n) => g.owners[n.id])), full = owners.size === 1 && [...owners][0];
      return `<li><span class="gk-dot" style="background:${c.color}"></span>${esc(continentName(c))} <b>+${c.bonus}</b>${full ? ` <small>· ${name(S, full)}</small>` : ''}</li>`;
    }).join('');
    let battle = '';
    if (g.last) {
      const l = g.last, face = (v, k) => `<i class="gk-die ${k}">${v}</i>`;
      battle = `<section class="gk-battle" aria-label="${tx('Letzter Kampf', 'Last battle')}"><h3>${tx('Letzter Kampf', 'Last battle')}</h3>
        <p>${esc(terr(g, l.from).name)} → ${esc(terr(g, l.to).name)}</p>
        <div class="gk-dice"><span class="gk-battle-label">${artIcon('attack', '⚔')}${tx('Angriff', 'Attack')}</span>${l.att.map((v) => face(v, 'att')).join('')}<span class="gk-battle-label">${artIcon('shield', '⛨')}${tx('Abwehr', 'Defence')}</span>${l.def.map((v) => face(v, 'def')).join('')}</div>
        <p>${tx(`Verluste: Angreifer ${l.atkLoss}, Verteidiger ${l.defLoss}`, `Losses: attacker ${l.atkLoss}, defender ${l.defLoss}`)}${l.conquered ? ` · <b>${tx('erobert!', 'conquered!')}</b>` : ''}</p></section>`;
    }
    const hand = g.hand?.length ? `<section class="gk-hand" aria-label="${tx('Deine Karten', 'Your cards')}"><h3>${tx('Deine Karten', 'Your cards')} (${g.hand.length})</h3><ul>${g.hand.map((c) => `<li class="gk-card ${c.t === null ? 'wild' : ''}">${cardIcon(c)}<span class="gk-card-copy"><small class="gk-card-type">${esc(cardType(c))}</small><b>${c.t === null ? tx('Beliebiges Symbol', 'Any symbol') : esc(terr(g, c.t)?.name || '')}</b></span></li>`).join('')}</ul><small>${tx('Nächster Tausch', 'Next trade')}: +${g.nextTrade}</small><p class="gk-card-note">${tx('Kartensätze geben Verstärkung, keine Kampfboni.', 'Card sets grant reinforcements, not combat bonuses.')}</p></section>` : '';
    const mission = g.mission ? `<section class="gk-mission ${g.mission.done ? 'done' : ''}"><h3>${tx('Deine geheime Mission', 'Your secret mission')}</h3><p>${esc(tx(g.mission.de, g.mission.en))}</p></section>` : '';
    return `<aside class="gk-side"><section><h3>${tx('Spieler', 'Players')}</h3><ul class="gk-players">${rows}</ul></section>${mission}${hand}${battle}${territoryList(S, t)}<section><h3>${tx('Landmassen', 'Continents')}</h3><ul class="gk-conts">${own}</ul><small><a href="/games/gebietskampf/credits.html" target="_blank" rel="noopener">${tx('Grafiknachweise', 'Artwork credits')}</a></small></section></aside>`;
  }

  // Alternative zur Karte: alle Gebiete als zugängliche Liste (Tastatur, Screenreader, schmale Handys) – antippen wirkt wie auf der Karte
  function territoryList(S, t) {
    const g = S.g, a = adj(g);
    const groups = g.map.continents.map((c) => {
      const rows = g.map.nodes.filter((n) => n.c === c.id).map((n) => {
        const owner = g.owners[n.id], cls = ['gk-li', t.pick.has(n.id) ? 'pick' : '', t.hit.has(n.id) ? 'hit' : '', sel.from === n.id ? 'from' : '', sel.to === n.id ? 'to' : ''].join(' ');
        const act = t.hit.has(n.id) ? (g.stage === 'fortify' ? tx(' · Ziel', ' · target') : tx(' · angreifen', ' · attack')) : t.pick.has(n.id) ? tx(' · wählbar', ' · selectable') : '';
        return `<li><button type="button" class="${cls}" data-g="gk-t" data-t="${n.id}" ${t.pick.has(n.id) || t.hit.has(n.id) ? '' : 'aria-disabled="true"'}><span class="gk-chip" style="background:${colorOf(g, owner)}" aria-hidden="true">${owner && g.colors[owner] !== undefined ? GLYPH[g.colors[owner]] : ''}</span><b>${esc(n.name)}</b><small>${ownerName(S, owner)} · ${troops(g.armies[n.id])} · ${I18n.count(a.get(n.id).length, 'Nachbarn', 'neighbour|neighbours')}${act}</small></button></li>`;
      }).join('');
      return `<details><summary>${esc(continentName(c))}</summary><ul>${rows}</ul></details>`;
    }).join('');
    return `<section class="gk-listbox"><h3>${tx('Gebietsliste', 'Territory list')}</h3>${groups}</section>`;
  }

  function statusStrip(S) {
    const g = S.g, mine = S.turnId === S.you?.id, steps = ['reinforce', 'attack', 'fortify'];
    const parts = g.reinforcement ? `${g.reinforcement.territories} ${tx('aus Gebieten', 'from territories')}${g.reinforcement.continents.length ? ` + ${g.reinforcement.continents.map((c) => c.bonus).join(' + ')} ${tx('Landmasse', 'continent')}` : ''}` : '';
    return `<div class="gk-strip" role="status"><ol class="gk-steps">${steps.map((st) => `<li class="${g.stage === st ? 'on' : ''}">${st === 'reinforce' ? artIcon('flag', '⚑') : st === 'attack' ? artIcon('attack', '⚔') : ''}${stageName(st)}</li>`).join('')}</ol>
      <span class="gk-chipline"><b>${ownerName(S, S.turnId)}</b> ${mine ? '' : tx('ist dran', 'is playing')}</span>
      ${g.stage === 'reinforce' ? `<span class="gk-reserve" title="${esc(parts)}">${tx('Verstärkung', 'Reserve')}: <b>${g.reserve}</b></span>` : ''}
      <span class="gk-zoom" role="group" aria-label="Zoom"><button type="button" class="btn" data-g="gk-zoom" data-z="-" aria-label="${tx('Verkleinern', 'Zoom out')}">−</button><button type="button" class="btn" data-g="gk-zoom" data-z="fit" aria-label="${tx('Ganze Karte', 'Fit map')}">⤢</button><button type="button" class="btn" data-g="gk-zoom" data-z="+" aria-label="${tx('Vergrößern', 'Zoom in')}">+</button></span></div>`;
  }

  const kit = kitGame({
    id: 'gebietskampf', name: 'Gebietskampf', ring: false, direction: false, steadyMain: true,
    onState(S) {
      const g = S.g; if (!g) return;
      const key = `${S.roundNo}:${S.turnId}:${g.turnNo}:${g.stage}:${g.pending ? 1 : 0}`;
      if (key !== lastKey) { clearSelection(); lastKey = key; }
      if (sel.from !== null && (g.owners[sel.from] !== S.you?.id || (g.stage === 'attack' && g.armies[sel.from] < 2))) clearSelection();
      if (sel.to !== null && g.stage === 'attack' && g.owners[sel.to] === S.you?.id) clearSelection();
    },
    keepMain(S) {
      const el = document.querySelector('.gk-viewport'), key = `${S.roundNo}`;
      pan = el && panKey === key ? [el.scrollLeft, el.scrollTop] : null; panKey = key; return false;
    },
    afterRender() {
      const el = document.querySelector('.gk-viewport'); if (!el) return;
      if (pan) el.scrollTo(...pan); else el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
    },
    get short() {
      return [tx('Verstärkung setzen: eigenes Gebiet antippen. Danach angreifen: eigenes Gebiet, dann ein Nachbargebiet des Gegners antippen.', 'Reinforce: tap your own territory. Then attack: tap your territory, then an enemy neighbour.'),
        tx('Höhere Würfel gewinnen, bei Gleichstand gewinnt die Verteidigung. Erobern gibt am Zugende eine Karte.', 'Higher dice win; ties go to the defender. Conquering earns a card at turn end.'),
        tx('Drei gleiche, drei verschiedene oder Joker-Karten gegen Truppen tauschen. Am Ende einmal verschieben.', 'Trade three matching, three different or wild cards for armies. Fortify once at the end.')];
    },
    get rules() { return `<p>${tx('Meridia ist eine erfundene Karte mit sechs Landmassen. Jede Landmasse gibt Bonus-Verstärkung, wenn sie dir ganz gehört.', 'Meridia is an invented map with six continents. Each continent grants bonus armies if you hold all of it.')}</p><ul>
      <li>${tx('Verstärkung: Gebiete geteilt durch drei (mindestens 3) plus Landmassen-Boni.', 'Reinforcements: territories divided by three (at least 3) plus continent bonuses.')}</li>
      <li>${tx('Angriff: bis zu 3 Angriffswürfel gegen bis zu 2 Abwehrwürfel; die Würfel fallen auf dem Server.', 'Attack: up to 3 attack dice against up to 2 defence dice; the server rolls the dice.')}</li>
      <li>${tx('Karten: pro Zug mit Eroberung eine Karte; Sätze tauschen, ab 5 Karten Pflicht; eigenes Gebiet auf der Karte +2.', 'Cards: one per turn with a conquest; trade sets, mandatory from 5 cards; your own territory on a card gives +2.')}</li>
      <li>${tx('Sieg: Weltherrschaft oder – in der Variante – die geheime Mission.', 'Victory: world domination or – in the variant – the secret mission.')}</li></ul>`; },
    playerInfo(p) { return p.out ? tx('ausgeschieden', 'eliminated') : p.terr !== undefined ? `${I18n.count(p.terr, 'Gebiete', 'terr.|terr.')} · ${troops(p.troops)}` : ''; },
    hint(S, mine) {
      const g = S.g;
      // hint() liefert HTML (kit.js): Spielernamen müssen escapt werden (QC-FULL-AUDIT-REFACTOR-01, XSS-Befund)
      if (!mine) return tx(`${ownerName(S, S.turnId)} ist am Zug.`, `${ownerName(S, S.turnId)} is playing.`);
      if (g.needTrade) return tx('Du hast zu viele Karten – tausche einen Satz ein.', 'You hold too many cards – trade a set.');
      if (g.pending) return tx('Gebiet erobert! Wie viele Truppen ziehen nach?', 'Territory conquered! How many armies move in?');
      if (g.stage === 'reinforce') return g.reserve ? tx(`Tippe eigene Gebiete an, um ${troops(g.reserve)} zu verteilen.`, `Tap your territories to place ${troops(g.reserve)}.`) : tx('Verstärkung verteilt – weiter zum Angriff.', 'Reinforcements placed – on to the attack.');
      if (g.stage === 'attack') return sel.from === null ? tx('Tippe ein eigenes Gebiet mit mindestens 2 Truppen an.', 'Tap one of your territories with at least 2 armies.') : sel.to === null ? tx('Tippe ein markiertes gegnerisches Nachbargebiet an.', 'Tap a highlighted enemy neighbour.') : tx('Wähle die Würfel und greife an.', 'Choose dice and attack.');
      return sel.from === null ? tx('Verschieben: Gebiet mit Truppen antippen – oder Zug beenden.', 'Fortify: tap a territory with armies – or end your turn.') : sel.to === null ? tx('Tippe das Zielgebiet an.', 'Tap the destination.') : tx('Wie viele Truppen verschieben?', 'How many armies?');
    },
    main(S) {
      if (zoom === null) zoom = window.innerWidth < 760 ? 2 : 1;
      const t = targets(S);
      return `<section class="gk-wrap">${statusStrip(S)}<div class="gk-board"><div class="gk-viewport" tabindex="0" aria-label="${tx('Verschiebbare Weltkarte', 'Scrollable world map')}">${mapSVG(S, t)}</div>${sidePanel(S, t)}</div></section>`;
    },
    dock(S, mine) {
      const g = S.g, btn = (data, label, cls = 'btn', extra = '') => `<button type="button" class="${cls}" ${data} ${extra}>${label}</button>`;
      if (!mine) return '';
      const row = (inner) => `<div class="kg-acts gk-acts">${inner}</div>`;
      const amounts = (max) => `<span class="gk-amts" role="group" aria-label="${tx('Menge', 'Amount')}">${[1, 5, 'all'].map((a) => `<button type="button" class="btn ${String(amt) === String(a) ? 'btn-brass' : ''}" data-g="gk-amt" data-a="${a}" aria-pressed="${String(amt) === String(a)}">${a === 'all' ? tx('Alle', 'All') : a}</button>`).join('')}</span>`;
      if (g.needTrade) {
        return row(g.sets.slice(0, 4).map((set) => btn(`data-g="gk-trade" data-cards="${set.join(',')}"`, `${tx('Tauschen', 'Trade')}: ${tradeCards(g, set)} (+${g.nextTrade})`, 'btn btn-brass', `aria-label="${esc(`${tx('Tauschen', 'Trade')}: ${set.map((i) => cardLabel(g, g.hand[i])).join(', ')} (+${g.nextTrade})`)}"`)).join(''));
      }
      if (g.pending) {
        const e = g.pending.extra, half = Math.ceil(e / 2);
        return row(`${btn('data-g="gk-occ" data-n="0"', tx('Keine nachziehen', 'Move none'))}${half !== e && half > 0 ? btn(`data-g="gk-occ" data-n="${half}"`, `+${half}`) : ''}${btn(`data-g="gk-occ" data-n="${e}"`, `${tx('Alle', 'All')} +${e}`, 'btn btn-brass')}`);
      }
      if (g.stage === 'reinforce') {
        const trade = g.canTrade && g.sets.length ? btn(`data-g="gk-trade" data-cards="${g.sets[0].join(',')}"`, `${tx('Karten tauschen', 'Trade cards')} (+${g.nextTrade})`) : '';
        return row(`${g.reserve ? amounts(g.reserve) : ''}${trade}${btn('data-g="gk-next"', `${artIcon('attack', '⚔')}${tx('Zum Angriff', 'Start attack')}`, 'btn btn-brass', g.reserve ? 'disabled' : '')}`);
      }
      if (g.stage === 'attack') {
        const max = sel.from === null ? 0 : Math.min(3, g.armies[sel.from] - 1), d = Math.min(dice, max || 1);
        const dieBtns = sel.to !== null ? `<span class="gk-amts" role="group" aria-label="${tx('Würfel', 'Dice')}">${[1, 2, 3].filter((x) => x <= max).map((x) => `<button type="button" class="btn ${d === x ? 'btn-brass' : ''}" data-g="gk-dice" data-d="${x}" aria-pressed="${d === x}">${x} <span class="wk-i" data-i="🎲" aria-hidden="true"></span></button>`).join('')}</span>${btn(`data-g="gk-attack" data-d="${d}"`, tx('Angreifen', 'Attack'), 'btn btn-brass')}${btn(`data-g="gk-attack" data-d="${d}" data-blitz="1"`, tx('Blitz', 'Blitz'))}` : '';
        return row(`${dieBtns}${sel.from !== null ? btn('data-g="gk-clear"', tx('Auswahl aufheben', 'Clear'), 'btn btn-ghost') : ''}${btn('data-g="gk-next"', tx('Verschieben …', 'Fortify …'))}${btn('data-g="gk-end"', tx('Zug beenden', 'End turn'))}`);
      }
      const max = sel.from === null ? 0 : g.armies[sel.from] - 1;
      const move = sel.to !== null ? `${[1, Math.ceil(max / 2), max].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map((v) => btn(`data-g="gk-fort" data-n="${v}"`, `${v === max ? tx('Alle', 'All') + ' ' : ''}${v}`, v === max ? 'btn btn-brass' : 'btn')).join('')}` : '';
      return row(`${move}${sel.from !== null ? btn('data-g="gk-clear"', tx('Auswahl aufheben', 'Clear'), 'btn btn-ghost') : ''}${btn('data-g="gk-end"', tx('Zug beenden', 'End turn'), 'btn btn-brass')}`);
    },
    onClick(el, S) {
      const g = S.g, me = S.you?.id, mine = S.turnId === me && S.phase === 'playing', d = el.dataset;
      const zoomBy = (z) => { zoom = z === 'fit' ? 1 : Math.max(1, Math.min(4, zoom + (z === '+' ? 0.5 : -0.5))); pan = null; kit.render(); };
      if (d.g === 'gk-zoom') { zoomBy(d.z); return; }
      if (!mine) return;
      if (d.g === 'gk-amt') { amt = d.a === 'all' ? 'all' : Number(d.a); kit.render(); }
      else if (d.g === 'gk-dice') { dice = Number(d.d); kit.render(); }
      else if (d.g === 'gk-clear') { clearSelection(); kit.render(); }
      else if (d.g === 'gk-trade') send('gkTrade', { cards: d.cards.split(',').map(Number) });
      else if (d.g === 'gk-next') { clearSelection(); send('gkNext'); }
      else if (d.g === 'gk-end') { clearSelection(); send('gkEnd'); }
      else if (d.g === 'gk-occ') send('gkOccupy', { n: Number(d.n) });
      else if (d.g === 'gk-attack') { const from = sel.from, to = sel.to; send('gkAttack', { from, to, dice: Number(d.d), blitz: d.blitz === '1' }); } // Auswahl bleibt, solange das Gebiet noch angreifen kann (onState räumt auf)
      else if (d.g === 'gk-fort') { const from = sel.from, to = sel.to; clearSelection(); send('gkFortify', { from, to, n: Number(d.n) }); }
      else if (d.g === 'gk-t') {
        const t = Number(d.t), tg = targets(S), own = g.owners[t] === me;
        if (g.stage === 'reinforce') { if (tg.pick.has(t)) send('gkPlace', { t, n: amt === 'all' ? g.reserve : Math.min(Number(amt), g.reserve) }); }
        else if (g.stage === 'attack' && !g.pending) {
          if (tg.hit.has(t)) { sel.to = t; kit.render(); }
          else if (tg.pick.has(t)) { sel = sel.from === t ? { from: null, to: null } : { from: t, to: null }; kit.render(); }
          else if (own || sel.from !== null) { clearSelection(); kit.render(); }
        } else if (g.stage === 'fortify') {
          if (tg.hit.has(t)) { sel.to = t; kit.render(); }
          else if (tg.pick.has(t)) { sel = sel.from === t ? { from: null, to: null } : { from: t, to: null }; kit.render(); }
        }
      }
    },
  });
  // Symbole: Bis das Bild geladen ist und nach einem Fehler bleibt das Zeichen stehen
  kit.imageFallback('.gk-asset', (image) => {
    failedArt.add(image.getAttribute('src'));
    image.closest('.gk-icon')?.classList.remove('loaded');
  }, (image) => image.closest('.gk-icon')?.classList.add('loaded'));
}
