'use strict';
{
  let data = null, zoom = 1, viewport = null, stopObserving = null, animatedMove = 0, animatedSpin = 0;
  const colors = ['#da6553', '#4b95bd', '#d2a73d', '#72a168', '#a37aba', '#dc8e48'];
  const money = I18n.formatNumber;
  const { tx, name } = BacklogKit;
  const car = (p, color) => `<svg viewBox="0 0 80 50" aria-hidden="true"><path d="M5 35V20q0-8 8-8h54q8 0 8 8v15z" fill="${color}" stroke="#3b4640" stroke-width="2"/><rect x="8" y="18" width="15" height="12" rx="3" fill="#c4e8eb"/><circle cx="17" cy="36" r="7" fill="#33423c"/><circle cx="64" cy="36" r="7" fill="#33423c"/>${Array.from({ length: Math.min(8, 1 + (p.partner ? 1 : 0) + p.kids) }, (_, i) => `<circle cx="${29 + i % 4 * 11}" cy="${i < 4 ? 18 : 29}" r="4" fill="${i === 0 ? '#fff5d3' : i === 1 && p.partner ? '#efd0db' : '#b9e3ec'}" stroke="#4c5545"/>`).join('')}</svg>`;
  const label = (kind) => ({ start: tx('Studium oder Beruf', 'College or career'), job: tx('Beruf wählen', 'Choose a job'), house: tx('Haus kaufen', 'Buy a house'), wedding: tx('Hochzeitsgeschenke', 'Wedding gifts'), route: tx('Weg wählen', 'Choose a path'), chance: tx('Glück versuchen', 'Try your luck') })[kind] || tx('Drehen und weiterfahren', 'Spin and drive on');
  const icon = (kind) => ({ payday: '$', event: '?', life: '♥', child: '+1', raise: '↑', job: '★', 'risk-event': '!', graduation: 'UNI', wedding: '♥', house: '⌂', family: 'Y', risk: 'Y', retirement: I18n.t('Ziel'), start: serverText('Los') })[kind] || '•';
  // Fluss quer durch die Karte, von Rand zu Rand. Wo eine Straße ihn kreuzt, steht eine Brücke.
  const RIVER = 'M-30 290Q220 120 400 270T800 260T1040 345', BENDS = [[-30, 290], [220, 120], [400, 270], [580, 420], [800, 260], [1020, 100], [1040, 345]];
  const river = [0, 2, 4].flatMap((i) => Array.from({ length: 24 }, (_, k) => { const t = k / 24, [a, b, c] = BENDS.slice(i, i + 3); return [0, 1].map((n) => (1 - t) ** 2 * a[n] + 2 * t * (1 - t) * b[n] + t * t * c[n]); }));
  function bridges(roads) {
    const found = [];
    for (const road of roads) for (let i = 1; i < road.length; i++) for (let k = 1; k < river.length; k++) {
      const [a, b, c, d] = [road[i - 1], road[i], river[k - 1], river[k]], r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], q = r[0] * s[1] - r[1] * s[0]; if (!q) continue;
      const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / q, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / q;
      if (t < 0 || t > 1 || u < 0 || u >= 1) continue;
      const x = a[0] + r[0] * t, y = a[1] + r[1] * t; if (found.some((f) => Math.hypot(f.x - x, f.y - y) < 40)) continue;
      found.push({ x, y, turn: Math.atan2(r[1], r[0]) * 180 / Math.PI });
    }
    return found.map((f) => `<g transform="translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.turn.toFixed(1)})"><path d="M-38-22h90v58h-90z" fill="#00000026"/><path d="M-46-29h92v58h-92z" fill="#8d7355"/><path d="M-46-29h92v8h-92zM-46 21h92v8h-92z" fill="#c9ae84"/></g>`).join('');
  }
  function scenery(g) {
    const points = g.board.fields, near = (kind) => points.find((f) => f.kind === kind);
    const building = (kind, drawing) => { const f = near(kind); return f ? `<g transform="translate(${Math.max(50, Math.min(860, f.x - 60))} ${Math.max(6, f.y - 115)})">${drawing}</g>` : ''; };
    return `<rect width="1000" height="${g.board.height}" fill="#d9e4bf"/><path d="M0 70Q150-40 320 90T650 40T1000 90V0H0z" fill="#a8c499"/><path d="M-30 ${g.board.height}V${g.board.height * .82}Q260 ${g.board.height * .7} 540 ${g.board.height * .86}T1030 ${g.board.height * .8}V${g.board.height}z" fill="#c6d8a6"/><path d="${RIVER}" fill="none" stroke="#8fc0cc" stroke-width="34"/><path d="${RIVER}" fill="none" stroke="#c4e0e4" stroke-width="8" transform="translate(-3 -9)"/>
      ${building('graduation', I18n.html('<path d="M5 45h120v35H5zM0 45l65-35 65 35z" fill="#ebddbb" stroke="#7d785c" stroke-width="3"/><path d="M24 45v35m25-35v35m25-35v35m25-35v35" stroke="#aa9b74" stroke-width="8"/><text x="65" y="35" text-anchor="middle" font-size="16" fill="#59654a">UNI</text>'))}
      ${building('wedding', '<path d="M20 80V30h35V5h25v75zM55 30 37 12 20 30M80 48l30 15v17H80" fill="#f3edda" stroke="#95886e" stroke-width="3"/><path d="M65 9v15m-6-8h12" stroke="#7d8d77" stroke-width="3"/><path d="M32 80V58q8-16 16 0v22" fill="#a9c2c8"/>')}
      ${building('house', '<path d="M0 80V30l25-20 25 20v50M52 80V15l20-12 20 12v65M95 80V40l20-18 20 18v40" fill="#e0ba97" stroke="#7d8f76" stroke-width="3"/><path d="M12 40h12m-12 16h12m40-26h12m-12 16h12m30 9h12" stroke="#d5e8e5" stroke-width="9"/>')}
      ${building('retirement', '<path d="M0 80V30l65-22 65 22v50z" fill="#f0d3a4" stroke="#7d8e67" stroke-width="3"/><path d="M12 48h18m17 0h18m17 0h18M50 80V60h28v20" stroke="#aeccce" stroke-width="9"/><path d="M-8 80V48m146 32V48" stroke="#728b5e" stroke-width="8"/>')}
      ${Array.from({ length: 16 }, (_, i) => `<g transform="translate(${30 + i * 67 % 940} ${170 + Math.floor(i / 4) * 210})"><ellipse cx="10" cy="46" rx="20" ry="6" fill="#00000024"/><path d="M0 18V46" stroke="#8a6f48" stroke-width="6"/><circle cy="12" r="19" fill="${i % 2 ? '#7fa863' : '#94ba74'}"/><circle cx="-5" cy="6" r="10" fill="#ffffff30"/></g>`).join('')}`;
  }
  function wheel(S) {
    const value = S.g.spin?.value || 1;
    return `<div class="life-wheel-box"><span class="life-pointer" aria-hidden="true">▼</span><div class="life-wheel" style="transform:rotate(${(11 - value) * 36}deg)">${Array.from({ length: 10 }, (_, i) => `<span style="transform:rotate(${i * 36}deg) translateY(calc(var(--wheel) * -.375)) rotate(${-i * 36}deg)">${i + 1}</span>`).join('')}<b>✦</b></div><output aria-live="polite">${S.g.spin ? `${S.g.spin.value} · ${esc(messageText({ text: S.g.spin.reason, m: S.g.spin.m }))}` : tx('Drehrad 1–10', 'Wheel 1–10')}</output></div>`;
  }
  function stats(S) {
    return S.players.filter((p) => S.g.people[p.id]).map((p, i) => {
      const x = S.g.people[p.id], job = data.JOBS.find((j) => j.id === x.job);
      return I18n.html`<article class="life-player ${p.id === S.you?.id ? 'own' : ''}" style="--car:${colors[i % colors.length]}"><h3>${name(S, p.id)}${x.retired ? tx(' · Ruhestand', ' · retired') : ''}</h3><b>${money(x.money)} Geld</b><p>${job ? I18n.html`${esc(messageText({ text: job.name }))}<br>${money(x.salary)} je Zahltag` : tx('Noch in Ausbildung', 'Still in training')}</p>${job ? `<small>${uiText(job.text)}</small>` : ''}<p>${x.partner ? tx('Mit Partner', 'With partner') : tx('Ohne Partner', 'No partner')} · ${x.kids} Kinder<br>${x.loans} Kredite (${money(x.loans * 60000)} Tilgung)</p><p>${x.houses.map((id) => esc(messageText({ text: data.HOUSES.find((h) => h.id === id).name }))).join(', ') || tx('Noch kein Haus', 'No house yet')}</p><div class="life-cards" aria-label="${x.lifeCards} verdeckte Lebenskarten">${Array.from({ length: Math.min(12, x.lifeCards) }, () => '<i>♥</i>').join('')}<b>${x.lifeCards} ${x.lifeCards === 1 ? tx('Lebenskarte', 'life card') : tx('Lebenskarten', 'life cards')}</b></div></article>`;
    }).join('');
  }
  function follow() {
    const own = viewport?.querySelector('.life-car.own'); if (!own) return;
    const a = own.getBoundingClientRect(), b = viewport.getBoundingClientRect(), pad = 65;
    if (a.left < b.left + pad) viewport.scrollLeft -= b.left + pad - a.left;
    if (a.right > b.right - pad) viewport.scrollLeft += a.right - b.right + pad;
    if (a.top < b.top + pad) viewport.scrollTop -= b.top + pad - a.top;
    if (a.bottom > b.bottom - pad) viewport.scrollTop += a.bottom - b.bottom + pad;
  }
  function fit() { const map = viewport?.querySelector('.life-map'); if (map) map.style.width = `${Math.max(viewport.clientWidth, 700) * zoom}px`; }
  const kit = kitGame({
    id: 'spiel-des-lebens', name: 'Spiel des Lebens', ring: false, direction: false,
    short: ['Starte mit 200.000: Studium mit 100.000 Kredit oder direkt ins Berufsleben.', 'Drehe 1–10. Zahltag zählt beim Überqueren. An jedem STOPP hältst du an, der Rest verfällt.', 'Wähle Beruf, Haus und Wege. Familiengeschenke und Ereignisse können Kredite nötig machen.', 'Kredite: 50.000 bekommen, 60.000 zurückzahlen. Lebenskarten bleiben bis zum Ende verdeckt.', 'Am Ende zählen Geld, Hausverkauf, Lebenskarten und 50.000 je Kind minus Kredite.'],
    rules: I18n.html('<p>Eine eigene Lebensreise für 2–6 Spieler. Studium kostet 100.000 aus zwei Krediten; danach stehen besser bezahlte Berufe zur Wahl. Direkter Beruf überspringt den Studienweg.</p><p>Der Server dreht 1–10. Alle überquerten Zahltage zahlen das aktuelle Gehalt. STOPP-Felder beenden die Fahrt sofort: Abschluss, Hochzeit, Hauskauf, Familie/Karriere, Sicher/Riskant und Ruhestand. Du entscheidest dort, bevor der nächste Spieler fährt.</p><p>Hochzeit: Drehrad ×10.000 als Geschenk von jedem aktiven Mitspieler. Kinder: 10.000 pro Kind von jedem aktiven Mitspieler, eine Lebenskarte pro Kind. Familienweg bringt mehr Kinder und Lebensmomente, Karriereweg Berufschancen und Gehaltserhöhungen. Der riskante Weg bietet beim Drehen bis 5 einen Verlust von 80.000, ab 6 einen Gewinn von 180.000.</p><p>Berufe haben eigene Fähigkeiten. Häuser zeigen Kaufpreis und zwei spätere Verkaufspreise. Beim Verkauf entscheidet ein neuer Dreh: ungerade erster, gerade zweiter Preis. Verdeckte Lebenskarten sind 50.000–250.000 wert und werden erst bei der Endabrechnung aufgedeckt.</p><p>Bankkredite sind jederzeit während der eigenen aktiven Teilnahme möglich: je 50.000 erhalten, je 60.000 tilgen. Fehlt Geld bei einer Pflichtzahlung, leiht die Bank genau den benötigten Rest auf volle 50.000 aufgerundet. Im Ruhestand sind keine neuen Kredite möglich.</p><p>Ruhestand belohnt die Reihenfolge mit 4, 3, 2, danach je 1 Lebenskarte. Sobald alle dort sind, werden Häuser verkauft und Kredite automatisch getilgt. Vermögen = Bargeld + Hausverkäufe + Lebenskarten + 50.000 je Kind − 60.000 je Kredit. Höchster Wert gewinnt.</p>'),
    status: (S) => label(S.g.choice?.kind),
    playerInfo: (p) => I18n.html`${money(p.money)} · ${p.kids || 0} Kinder · ${p.lifeCards || 0} Lebenskarten`,
    hint: (S, mine) => mine ? S.g.choice ? label(S.g.choice.kind) : tx('Drehe das Rad und fahre zum nächsten Lebensmoment', 'Spin the wheel and drive to the next moment of your life') : I18n.html`${name(S, S.turnId)} ist dran`,
    main(S) {
      if (!data) return I18n.html('<p>Lade die Landschaft …</p>');
      const g = S.g, fields = new Map(g.board.fields.map((f) => [f.id, f])), main = g.board.fields.filter((f) => !f.route);
      const paths = [main.map((f) => `${f.x},${f.y}`).join(' ')];
      for (const prefix of ['c', 'r']) { const branch = g.board.fields.filter((f) => f.id.startsWith(prefix)); if (branch.length) { const start = fields.get(String(branch[0].index - 1)), end = fields.get(branch.at(-1).next); paths.push([start, ...branch, end].map((f) => `${f.x},${f.y}`).join(' ')); } }
      const roads = paths.map((points) => `<polyline points="${points}" fill="none" stroke="#f4efd7" stroke-width="40" stroke-linejoin="round"/><polyline points="${points}" fill="none" stroke="#899481" stroke-width="30" stroke-linejoin="round"/><polyline points="${points}" fill="none" stroke="#f4efd7" stroke-width="2" stroke-dasharray="8 9"/>`).join('');
      const cells = g.board.fields.map((f) => `<g class="life-field ${f.stop ? 'stop' : f.kind}" transform="translate(${f.x} ${f.y})"><circle r="${f.stop ? 21 : 15}"/><text y="4" text-anchor="middle">${f.stop ? 'STOP' : icon(f.kind)}</text><title>${esc(messageText({ text: f.name }))}</title>${f.stop ? `<text class="life-field-label" y="41" text-anchor="middle">${serverText(f.name)}</text>` : ''}</g>`).join('');
      const drivers = S.players.filter((p) => g.people[p.id] && !g.people[p.id].out);
      const cars = drivers.map((p, i) => {
        const at = g.people[p.id].position, f = fields.get(at);
        // Auf demselben Feld parken die Autos untereinander, jeder Name steht rechts neben seinem Auto.
        const group = drivers.map((q, k) => k).filter((k) => g.people[drivers[k].id].position === at);
        return I18n.html`<div class="life-car ${p.id === S.you?.id ? 'own' : ''} ${group.length > 1 ? 'parked' : ''}" data-car="${p.id}" style="left:${f.x / 10}%;top:${f.y / g.board.height * 100}%;--offset-y:${group.indexOf(i) * 30}px;--car:${colors[i % colors.length]}" aria-label="Auto von ${name(S, p.id)} bei ${esc(messageText({ text: f.name }))}">${car(g.people[p.id], colors[i % colors.length])}<small>${name(S, p.id)}</small></div>`;
      }).join('');
      return I18n.html`<section class="life-table"><div class="life-toolbar"><b>${I18n.t(S.variant === 'short' ? 'Schnelles Leben' : 'Deine große Lebensreise')}</b><div class="kg-acts"><button class="btn" data-g="zoom-out" aria-label="Karte verkleinern">−</button><button class="btn" data-g="zoom-in" aria-label="Karte vergrößern">+</button><button class="btn" data-g="own">Zu deinem Auto</button></div></div><div class="life-layout"><div class="life-view-wrap"><div class="life-viewport" tabindex="0" aria-label="Verschiebbare Landschaft"><div class="life-map" style="aspect-ratio:1000/${g.board.height}"><svg viewBox="0 0 1000 ${g.board.height}" aria-label="Lebensweg mit Stoppfeldern">${scenery(g)}${bridges(paths.map((points) => points.split(' ').map((p) => p.split(',').map(Number))))}${roads}${cells}</svg>${cars}</div></div></div><aside class="life-side">${wheel(S)}<div class="life-stats" role="group" aria-label="Geld, Beruf und Familie">${stats(S)}</div></aside></div>${g.lastEvent ? `<p class="life-event" role="status">${esc(messageText({ text: g.lastEvent }))}</p>` : ''}</section>`;
    },
    dock(S, mine) {
      if (!data) return '';
      const p = S.g.people[S.you?.id]; if (!p || p.out) return '';
      const choice = S.g.choice; let actions = '';
      const pick = (value, text) => `<button class="btn btn-brass" data-g="choose" data-value="${value}">${text}</button>`;
      if (mine) {
        if (!choice) actions = I18n.html('<button class="btn btn-brass life-spin-btn" data-g="spin">Drehrad drehen</button>');
        else if (choice.kind === 'start') actions = pick('college', tx('Studium · 100.000 Kredit', 'College · 100,000 loan')) + pick('work', tx('Direkt Beruf · ohne Studienkredit', 'Straight to work · no student loan'));
        else if (choice.kind === 'job') actions = choice.offers.map((id) => { const j = data.JOBS.find((j) => j.id === id); return pick(id, `${esc(messageText({ text: j.name }))} · ${money(j.salary)}<small>${uiText(j.text)}</small>`); }).join('');
        else if (choice.kind === 'house') actions = choice.offers.map((id) => { const h = data.HOUSES.find((h) => h.id === id); return pick(id, I18n.html`${esc(messageText({ text: h.name }))} · ${money(h.price)}<small>Verkauf ungerade ${money(h.sale[0])}, gerade ${money(h.sale[1])}</small>`); }).join('') + pick('skip', tx('Kein Haus kaufen', 'Buy no house'));
        else if (choice.kind === 'route') { const f = S.g.board.fields.find((f) => f.id === p.position); actions = f.kind === 'family' ? pick('family', tx('Familienweg', 'Family path')) + pick('career', tx('Karriereweg', 'Career path')) : pick('safe', tx('Sicherer Weg', 'Safe path')) + pick('risk', tx('Riskanter Weg', 'Risky path')); }
        else actions = pick('spin', choice.kind === 'wedding' ? tx('Geschenke ausdrehen', 'Spin for gifts') : tx('Ereignis ausdrehen', 'Spin for the event'));
      }
      const bank = p.retired ? '' : I18n.html`<details class="life-bank"><summary>Bank · ${p.loans} Kredite</summary><div class="kg-acts"><button class="btn" data-g="borrow">50.000 leihen</button><button class="btn" data-g="repay" ${p.loans > 0 && p.money >= 60000 ? '' : 'disabled'}>60.000 tilgen</button></div></details>`;
      return `<div class="kg-acts life-actions">${actions}</div>${bank}`;
    },
    standExtra(S) {
      const rows = S.g?.breakdown; if (!rows) return '';
      return I18n.html`<h3>Endabrechnung</h3>${Object.entries(rows).map(([id, r]) => I18n.html`<details open><summary>${name(S, id)} · ${money(r.total)}</summary><p>Bargeld ${money(r.cash)} + Häuser ${money(r.sales.reduce((n, h) => n + h.value, 0))} + Lebenskarten ${r.life.map(money).join(' + ')} + Kinder ${money(r.children)} − Kredite ${money(r.debt)}</p>${r.sales.map((h) => I18n.html`<p>${esc(messageText({ text: data.HOUSES.find((x) => x.id === h.house).name }))}: Dreh ${h.spin} → ${money(h.value)}</p>`).join('')}</details>`).join('')}`;
    },
    onHide() {
      stopObserving?.();
      stopObserving = viewport = null;
    },
    afterRender(S) {
      if (!data || !S.g || !session || parked) return;
      const next = document.querySelector('.life-viewport');
      if (next !== viewport) {
        stopObserving?.();
        viewport = next;
        stopObserving = viewport ? Responsive.observe(viewport, fit) : null;
      }
      fit();
      if (S.g.spin && S.g.spin.n !== animatedSpin) { animatedSpin = S.g.spin.n; const w = document.querySelector('.life-wheel'); if (w && !motionOff()) { const angle = (11 - S.g.spin.value) * 36; w.animate([{ transform: `rotate(${angle - 900}deg)` }, { transform: `rotate(${angle}deg)` }], { duration: 950, easing: 'cubic-bezier(.12,.7,.15,1)' }); } }
      const move = S.g.lastMove;
      if (move && move.n !== animatedMove) {
        animatedMove = move.n; const car = viewport?.querySelector(`[data-car="${CSS.escape(move.id)}"]`);
        if (car && !motionOff()) { const fields = new Map(S.g.board.fields.map((f) => [f.id, f])); const animation = car.animate(move.path.map((id) => { const f = fields.get(id); return { left: `${f.x / 10}%`, top: `${f.y / S.g.board.height * 100}%` }; }), { duration: Math.max(250, (move.path.length - 1) * 130), easing: 'linear' }); if (move.id === S.you?.id) { const track = () => { if (!viewport || !car.isConnected) return; follow(); if (animation.playState === 'running') requestAnimationFrame(track); }; requestAnimationFrame(track); } }
      }
      follow();
    },
    onClick(t) {
      const g = t.dataset.g;
      if (g === 'spin') send('spin'); if (g === 'choose') send('choose', { value: t.dataset.value });
      if (g === 'borrow') send('borrow', { units: 1 }); if (g === 'repay') send('repay', { units: 1 });
      if (g === 'zoom-in' || g === 'zoom-out') { zoom = Math.max(.75, Math.min(2.5, zoom + (g === 'zoom-in' ? .25 : -.25))); fit(); follow(); }
      if (g === 'own') follow();
    },
  });
  BacklogKit.loadData([import('/games/spiel-des-lebens/data.js')], (module) => { data = module; kit.render(); });
}
