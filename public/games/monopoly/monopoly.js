'use strict';
{
  let data = null, baseData = null, art = null, themed = null, dialogKey = '', zoom = 1, stopObserving = null, viewport = null, animated = 0, animatedRoll = 0;
  function useData(S) { if (!baseData) return; const board = baseData.JUNIOR_BOARD; data = S.variant === 'junior' ? { ...baseData, BOARD: board, PROPERTIES: board.filter((f) => f.price).map((f) => f.index), square: baseData.juniorSquare, group: (i) => board.filter((f) => f.color === board[i].color).map((f) => f.index) } : baseData; themed?.sync(S); }
  // Breiter Außenring: Eckfelder groß, Namen passen ohne Bruch im Wort. Themenwelten behalten ihr gleichmäßiges Raster.
  const wide = (S) => S.variant !== 'junior' && (S.settings.theme === 'classic' || !S.cardWorld);
  // Trennstellen in Feldnamen: Der Strich kommt aus dem CSS, der Text des Felds bleibt unverändert.
  const breaks = (html) => html.replace(/(?<=\p{L}{3})(?=(?:gasse|weg|platz|bogen|straße|ring|allee|hof|halt|werk|steuer|schaft|höhe|ufer|nis)(?!\p{L}))|(?<=Kasta)(?=nien)|(?<=Ein)(?=kommen)|(?<=kom)(?=men)|(?<=Ge)(?=mein)|(?<=Thea)(?=ter)|(?<=Ster)(?=nen)|(?<=Brun)(?=nen)/gu, '<i class="mo-br"></i>');
  // Zeichen der Sonderfelder in der Standardansicht
  const sign = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const SIGNS = { rail: sign('<path d="M5 3h14v13H5zM8 6v4h8V6zM7.5 12v2h2v-2zm7 0v2h2v-2zM7 17h10l3 5h-3l-1-2H8l-1 2H4z" fill-rule="evenodd"/>'), light: sign('<path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2zM8.5 18.5h7V20h-7zM10 21h4v1.5h-4z"/>'), water: sign('<path d="M12 2c5 7 7 10 7 13a7 7 0 0 1-14 0c0-3 2-6 7-13z"/>'), tax: sign('<path d="M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22zM8 6v2h8V6zm0 4v2h8v-2zm0 4v2h5v-2z" fill-rule="evenodd"/>'), event: sign('<path d="M7 8c0-7 11-7 11 0 0 4-4 4-4 8h-4c0-6 4-5 4-8 0-2-3-2-3 0zM10 18h4v4h-4z"/>'), chest: sign('<path d="M3 10c0-8 18-8 18 0v1h-7V9h-4v2H3zM3 13h7v2h4v-2h7v8H3z"/>') };
  const signOf = (f) => SIGNS[f.type === 'utility' ? (f.index === 12 ? 'light' : 'water') : f.type] || '';
  function coordinates(i, S) { if(themed?.active(S))return themed.coordinates(i); const [row, col] = data.square(i), junior = S.variant === 'junior', classic = wide(S); const widths = Array(junior ? 7 : 11).fill(1); if (classic) widths[0] = widths[10] = 1.45; const total = widths.reduce((a, b) => a + b); const center = (n) => (widths.slice(0, n).reduce((a, b) => a + b, 0) + widths[n] / 2) / total * 100; return { left: center(col), top: center(row) }; }
  // ART-W1: Darstellungstexte der Themenwelt des Tisches (z. B. Figurennamen); nur Anzeige, Junior ohne Welt
  const worldTexts = (S) => { const w = S?.cardWorld && S.variant !== 'junior' && typeof ThemeWorlds !== 'undefined' ? ThemeWorlds.worldsFor(S.game).find((x) => x.id === S.cardWorld) : null; return w?.texts || null; };
  // Brettname: beim Standardbrett der Name der Themenwelt, eigene Bretter behalten ihren Titel
  const boardTitle = (S) => { const w = S?.cardWorld && S.variant !== 'junior' && S.g?.board?.id === 'default' && typeof ThemeWorlds !== 'undefined' ? ThemeWorlds.worldsFor(S.game).find((x) => x.id === S.cardWorld) : null; return w ? w.name[I18n.language === 'en' ? 'en' : 'de'] : S.g.board.id === 'default' ? messageText({ text: S.g.board.title }) : S.g.board.title; };
  function tokenPicker(S) { return !art || !S.you?.playing ? '' : I18n.html`<section class="mo-token-picker"><h3>Deine Spielfigur</h3><div class="kg-acts">${Object.entries(art.TOKENS).map(([id, token]) => { const taken = Object.entries(S.monopolyTokens || {}).some(([p, t]) => p !== S.you.id && t === id && S.players.some((q) => q.id === p && q.seated)); return `<button class="btn" data-g="token" data-token="${id}" aria-pressed="${S.monopolyTokens?.[S.you.id] === id}" ${taken ? 'disabled' : ''}>${token.art}<span>${esc(messageText({ text: worldTexts(S)?.tokens?.[id] || token.name }))}</span></button>`; }).join('')}</div></section>`; }
  const palette = ['#f3c968', '#8dc9ec', '#dc9fca', '#a4d59b', '#edab82', '#c4b0e9', '#9edbd1', '#e5e0b1'];
  const { tx, name } = BacklogKit;
  // Die Namen aller 40 Felder löst der Server auf (Theme, eigenes Brett); Junior und die Lobby fallen auf das Brett zurück
  const fieldName = (S, i) => { const at = data.PROPERTIES.indexOf(i), name = S.g?.names?.[i]; if (at < 0) return messageText({ text: name || data.BOARD[i].name }); return name || S.g?.board.names[at] || S.monopolyBoards.find((b) => b.id === S.settings.board)?.names[at] || data.BOARD[i].name; }; // Los, Frei Parken … sind übersetzt, Grundstücke behalten ihren Namen
  const option = (id, label, selected = false) => `<option value="${esc(id)}" ${selected ? 'selected' : ''}>${esc(label)}</option>`;
  const field = (label, inner) => `<label class="field"><span>${label}</span>${inner}</label>`;
  const input = (id, value = 0, max = 1000000) => `<input class="input" type="number" id="${id}" min="0" max="${max}" step="1" value="${value}">`;
  function notes(money) { let rest = money; return I18n.html`<div class="mo-notes" aria-label="Dein Bargeld als Geldscheine">${[500, 100, 50, 20, 10, 5, 1].map((v, i) => { const n = Math.floor(rest / v); rest %= v; return n ? `<span class="mo-note" style="--note:${['#e7ba99', '#c2dfb1', '#b9cde9', '#e5d6a5', '#d9b9d9', '#e0c7ae', '#ddd8c5'][i]}">${v} ×${n}</span>` : ''; }).join('')}</div>`; }
  /** refill: füllt das Fenster nach einem Sprachwechsel neu */
  function dialog(title, html, key, refill) {
    const d = dialogElement('mo-dialog', { className: 'dlg mo-dialog', labelledby: 'mo-title', setup: (el) => el.addEventListener('close', () => { if (!el.open) dialogKey = ''; }) }); // kommt erst danach, da kann schon das nächste offen sein
    if (d.open) d.close();
    d.classList.toggle('mo-theme-dialog',!!themed?.active(kit.S));html=themed?.decorateDialog(kit.S,key,html)||html;
    d.innerHTML = I18n.html`<div class="mo-dialog-body"><div class="panel-head"><h2 id="mo-title">${esc(title)}</h2><button type="button" class="icon-btn" data-mo="close" aria-label="Schließen">×</button></div>${html}</div>`;
    dialogKey = key; filled.set(d, refill); d.showModal(); return d;
  }
  function close() { document.querySelector('#mo-dialog')?.close(); dialogKey = ''; }
  async function perform(event, payload = {}) { close(); const r = await send(event, payload); if (!r?.ok) kit.render(); }
  const manageButton = (field, action, label, enabled = true) => `<button type="button" class="btn" data-mo="manage" data-field="${field}" data-action="${action}" ${enabled ? '' : 'disabled'}>${label}</button>`;
  function propertyDialog(S, i) {
    const again = () => propertyDialog(kit.S, i), f = data.BOARD[i], q = S.g.owned[i], possible = S.g.possible.find((p) => p.field === i);
    if (S.variant === 'junior') { dialog(fieldName(S, i), `<div class="mo-deed" style="--deed:${f.color ? data.COLORS[f.color].hex : '#ddd'}"><h3>${esc(fieldName(S, i))}</h3><p>${q ? I18n.html`Preis ${f.price} · Miete ${f.price}, beide derselben Farbe: ${f.price * 2}.<br>Besitzer: ${q.owner ? name(S, q.owner) : tx('Bank', 'Bank')}<br>Freie Grundstücke werden beim Betreten gekauft.` : tx('Feldaktion beim Betreten.', 'Takes effect when you land here.')}</p></div>`, 'property:' + i, again); return; }
    const kind = f.type === 'street' ? esc(messageText({ text: data.COLORS[f.color].name })) : f.type === 'rail' ? tx('Bahnhof', 'Station') : f.type === 'utility' ? tx('Werk', 'Utility') : '';
    let html = kind && `<p>${kind}</p>`;
    if (q) {
      html += I18n.html`<p>Preis ${f.price} · Hypothek ${f.price / 2} · Auslösen ${data.redemption(i)}</p><p>Besitzer: <b>${q.owner ? name(S, q.owner) : 'Bank'}</b>${q.mortgage ? tx(' · belastet', ' · mortgaged') : ''}${q.level ? ` · ${q.level === 5 ? 'Hotel' : I18n.count(q.level, 'Häuser', 'house|houses')}` : ''}</p>`;
      html += `<table class="mo-rents"><tbody>${f.rents ? f.rents.map((v, k) => `<tr><td>${k === 0 ? tx('Unbebaut (volle Gruppe doppelt)', 'Unimproved (double with the full group)') : k === 5 ? 'Hotel' : tx(k > 1 ? `${k} Häuser` : '1 Haus', k > 1 ? `${k} houses` : '1 house')}</td><td>${v}</td></tr>`).join('') : f.type === 'rail' ? I18n.html('<tr><td>1 / 2 / 3 / 4 Bahnhöfe</td><td>25 / 50 / 100 / 200</td></tr>') : I18n.html('<tr><td>1 / 2 Werke</td><td>4× / 10× Würfel</td></tr>')}</tbody></table>`;
      if (possible) html += `<div class="mo-dialog-actions">${f.color ? manageButton(i, 'build', I18n.html`Bauen (${f.build})`, possible.build) + manageButton(i, 'sell', I18n.html`Ein Gebäude verkaufen (+${f.build / 2})`, possible.sell) + manageButton(i, 'sellAll', tx('Gebäude der Farbe alle verkaufen', 'Sell all buildings of this colour'), possible.sellAll) : ''}${manageButton(i, 'mortgage', I18n.html`Hypothek (+${f.price / 2})`, possible.mortgage)}${manageButton(i, 'unmortgage', I18n.html`Auslösen (${data.redemption(i)})`, possible.unmortgage)}</div>`;
    } else html += I18n.html('<p>Auf diesem Feld wird beim Landen die entsprechende Aktion ausgeführt.</p>');
    dialog(fieldName(S, i), `<div class="mo-deed" style="--deed:${f.color ? data.COLORS[f.color].hex : '#bac9ae'}"><h3>${esc(fieldName(S, i))}</h3>${html}</div>`, 'property:' + i, again);
  }
  function offerDescription(S, side) { return I18n.html`<p>${side.money || 0} Geld · ${side.free || 0} Freikarten</p><ul>${side.properties.map((i) => `<li>${esc(fieldName(S, i))}${S.g.owned[i].mortgage ? tx(' (belastet, +10 % Übernahmezinsen)', ' (mortgaged, +10% transfer interest)') : ''}</li>`).join('') || I18n.html('<li>Keine Grundstücke</li>')}</ul>`; }
  function tradeForm(S, counter = false, chosen = null) {
    const me = S.you.id, g = S.g, incoming = counter ? g.trade : null;
    const targets = S.players.filter((p) => p.inRound && !g.people[p.id].out && p.id !== me);
    const target = chosen ?? (incoming ? incoming.from : targets[0]?.id);
    const give = incoming ? incoming.take : { money: 0, free: 0, properties: [] }, take = incoming ? incoming.give : { money: 0, free: 0, properties: [] };
    const selectable = (id) => data.PROPERTIES.filter((i) => g.owned[i].owner === id && !data.group(i).some((j) => g.owned[j].level));
    const checks = (id, side, selected) => selectable(id).map((i) => `<label><input type="checkbox" data-mo-trade="${side}" value="${i}" ${selected.includes(i) ? 'checked' : ''}><span>${esc(fieldName(S, i))}${g.owned[i].mortgage ? tx(' · Hypothek', ' · mortgaged') : ''}</span></label>`).join('') || I18n.html('<p class="hint">Keine unbebauten Grundstücke</p>');
    const d = dialog(counter ? tx('Gegenangebot', 'Counter-offer') : tx('Handel anbieten', 'Offer a trade'), I18n.html`<p>Unbebaute Grundstücke, Geld und Freikarten tauschen. Empfänger belasteter Grundstücke zahlen sofort 10 % ihres Hypothekenwerts an die Bank.</p>${field(I18n.t('Mitspieler'), `<select class="input" id="mo-trade-target">${targets.map((p) => option(p.id, p.name, p.id === target)).join('')}</select>`)}<div class="mo-trade-sides"><section class="mo-trade-side"><h3>Du gibst</h3>${field(tx('Geld abgeben', 'Money to give'), input('mo-give-money', give.money, g.people[me].money))}${field(tx('Freikarten abgeben', 'Jail cards to give'), input('mo-give-free', give.free, g.people[me].free.length))}<div class="mo-trade-list">${checks(me, 'give', give.properties)}</div></section><section class="mo-trade-side"><h3>Du erhältst</h3>${field(tx('Geld erhalten', 'Money to receive'), input('mo-take-money', take.money, g.people[target]?.money || 0))}${field(tx('Freikarten erhalten', 'Jail cards to receive'), input('mo-take-free', take.free, g.people[target]?.free.length || 0))}<div class="mo-trade-list" id="mo-take-properties">${checks(target, 'take', take.properties)}</div></section></div><button type="button" class="btn btn-brass" data-mo="offer" ${targets.length ? '' : 'disabled'}>Angebot senden</button>`, 'trade-form', () => tradeForm(kit.S, counter, d.querySelector('#mo-trade-target').value));
    d.querySelector('#mo-trade-target').addEventListener('change', (e) => {
      d.querySelector('#mo-take-properties').innerHTML = checks(e.target.value, 'take', []);
      d.querySelector('#mo-take-money').max = g.people[e.target.value].money; d.querySelector('#mo-take-money').value = 0;
      d.querySelector('#mo-take-free').max = g.people[e.target.value].free.length; d.querySelector('#mo-take-free').value = 0;
    });
  }
  function pending(S, force = false) {
    if (!data || S.phase !== 'playing') { if (dialogKey.startsWith('pending:')) close(); return; }
    const g = S.g, me = S.you?.id; let key = '', title = '', html = '';
    if (g.debt?.from === me) {
      const debt = g.debt; key = `pending:debt:${debt.from}:${debt.to}:${debt.amount}:${g.people[me].money}`; title = I18n.html`${debt.amount} bezahlen`;
      html = I18n.html`<p>An ${debt.to ? name(S, debt.to) : tx('die Bank', 'the bank')} · ${esc(messageText({ text: debt.reason, m: debt.m }))}. Bargeld: <b>${g.people[me].money}</b>. Verkauf oder Hypothek schaffen Geld; sobald es reicht, wird automatisch bezahlt.</p><div class="mo-debt-list">${g.possible.filter((p) => p.sellAll || p.mortgage).map((p) => `<div><b>${esc(fieldName(S, p.field))}</b><div>${p.sell ? manageButton(p.field, 'sell', tx('Ein Gebäude verkaufen', 'Sell one building')) : ''}${p.sellAll ? manageButton(p.field, 'sellAll', tx('Gebäude der Farbe verkaufen', 'Sell this colour’s buildings')) : ''}${p.mortgage ? manageButton(p.field, 'mortgage', I18n.html`Hypothek +${data.BOARD[p.field].price / 2}`) : ''}</div></div>`).join('')}</div><p>Bei vollständiger Verwertung verfügbar: ${g.liquidation}.</p><button class="btn btn-outline-red" data-mo="bankrupt" ${g.liquidation < debt.amount ? '' : 'disabled'}>Bankrott erklären</button>`;
    } else if (g.auction && g.auction.participants.includes(me)) {
      const a = g.auction; key = `pending:auction:${a.field}`; title = I18n.html`Versteigerung: ${fieldName(S, a.field)}`;
      html = I18n.html`<p id="mo-auction-live"></p><p>Alle dürfen bieten. Ein Gebot ist verbindlich, Aussteigen für diese Versteigerung endgültig.</p>${field(tx('Dein Gebot', 'Your bid'), input('mo-bid', Math.max(1, a.bid + 1), g.people[me].money))}<div class="mo-dialog-actions"><button class="btn btn-brass" data-mo="bid">Gebot abgeben</button><button class="btn" data-mo="auction-pass">Aussteigen</button></div>`;
    } else if (g.trade && g.trade.to === me) {
      const t = g.trade; key = 'pending:trade:' + t.n; title = I18n.html`Handel von ${S.players.find((p) => p.id === t.from)?.name || '?'}`;
      html = I18n.html`<div class="mo-trade-sides"><section><h3>Du erhältst</h3>${offerDescription(S, t.give)}</section><section><h3>Du gibst</h3>${offerDescription(S, t.take)}</section></div><div class="mo-dialog-actions"><button class="btn btn-brass" data-mo="trade-accept">Annehmen</button><button class="btn" data-mo="trade-reject">Ablehnen</button><button class="btn" data-mo="counter">Gegenangebot</button></div>`;
    } else if (!g.debt && !g.auction && !g.trade && g.actor === me && g.step === 'buy') {
      const i = g.people[me].position; key = `pending:buy:${g.turnNo}:${i}`; title = fieldName(S, i);
      html = I18n.html`<p>Freies Grundstück. Kaufpreis <b>${data.BOARD[i].price}</b>, dein Bargeld <b>${g.people[me].money}</b>.</p><div class="mo-dialog-actions"><button class="btn btn-brass" data-mo="buy" data-yes="true" ${g.people[me].money >= data.BOARD[i].price ? '' : 'disabled'}>Kaufen</button><button class="btn" data-mo="buy" data-yes="false">${S.settings.noAuction ? tx('Nicht kaufen', 'Do not buy') : tx('Versteigern', 'Auction')}</button></div>`;
    }
    const d = document.querySelector('#mo-dialog');
    if (!key) { if (dialogKey.startsWith('pending:')) close(); return; }
    if (dialogKey === 'trade-form' && g.trade?.to === me && !force) return;
    if (key !== dialogKey || !d?.open || force) dialog(title, html, key, () => pending(kit.S, true));
    if (g.auction && dialogKey === key) {
      const a = g.auction, root = document.querySelector('#mo-dialog'), out = a.passed.includes(me) || a.leader === me;
      root.querySelector('#mo-auction-live').innerHTML = I18n.html`Höchstgebot: <b>${a.bid}</b> · ${a.leader ? name(S, a.leader) : tx('Noch niemand', 'nobody yet')} · ${S.settings.auctionTime} Sekunden nach der letzten Entscheidung`;
      root.querySelector('#mo-bid').min = a.bid + 1;
      root.querySelector('[data-mo=bid]').disabled = out || g.people[me].money <= a.bid;
      root.querySelector('[data-mo=auction-pass]').disabled = out;
    }
  }
  function boardEditor(S) {
    const board = S.monopolyBoards.find((b) => b.id === S.settings.board) || S.monopolyBoards[0];
    dialog(I18n.t('Eigenes Stadtbrett'), I18n.html`<p>28 eigene Grundstücksnamen, unveränderte Regelwerte. Höchstens 20 eigene Bretter werden auf dem Server gespeichert.</p>${field(tx('Brettname', 'Board name'), `<input class="input" id="mo-board-title" maxlength="60" value="${uiText('Unser Spieleabend')}">`)}<div class="mo-board-editor">${data.PROPERTIES.map((i, at) => field(data.BOARD[i].name, `<input class="input" data-mo-name="${at}" maxlength="40" value="${esc(board.names[at])}">`)).join('')}</div><button class="btn btn-brass" data-mo="board-save">Brett speichern und auswählen</button>`, 'board-editor', () => boardEditor(kit.S));
  }
  function fit() {
    if(themed?.active(kit.S)){themed.fit();return;}
    if (!viewport?.isConnected) return;
    const board = viewport.querySelector('.mo-board');
    const base = Math.max(matchMedia('(max-width:600px), (pointer:coarse)').matches ? 530 : 364, Math.min(viewport.clientWidth, viewport.clientHeight, 880)); board.style.setProperty('--mo-size', Math.round(base * zoom) + 'px');
    const label = viewport.parentElement.querySelector('.mo-zoom > span'); if (label) label.textContent = Math.round(zoom * 100) + ' %';
  }
  function showOwn() {
    if(themed?.active(kit.S))return;
    const token = viewport?.querySelector('.mo-token.own'); if (!token) return;
    const a = token.getBoundingClientRect(), b = viewport.getBoundingClientRect(), padding = 20;
    if (a.left < b.left + padding) viewport.scrollLeft -= b.left + padding - a.left;
    if (a.right > b.right - padding) viewport.scrollLeft += a.right - b.right + padding;
    if (a.top < b.top + padding) viewport.scrollTop -= b.top + padding - a.top;
    if (a.bottom > b.bottom - padding) viewport.scrollTop += a.bottom - b.bottom + padding;
  }
  function afterRender(S) {
    if (!data || !session || parked) return;
    themed?.after(S);
    if(themed?.active(S))document.querySelectorAll('.mo-token-picker .kg-acts').forEach(el=>{el.innerHTML=themed.picker(S,el.innerHTML);});
    if (S.phase !== 'playing' && dialogKey !== 'board-editor') close();
    const next = document.querySelector('.mo-board-viewport');
    if (next !== viewport) {
      stopObserving?.();
      viewport = next;
      stopObserving = viewport ? Responsive.observe(viewport, () => { fit(); showOwn(); }) : null;
    }
    fit();
    if (S.g?.rollNo !== animatedRoll) {
      animatedRoll = S.g?.rollNo || 0;
      if (animatedRoll && !motionOff()) document.querySelectorAll('.mo-dice .die').forEach((die, i) => die.animate([{ transform: 'translateY(-8px) rotate(-90deg)' }, { transform: 'translateY(3px) rotate(12deg)' }, { transform: 'none' }], { duration: 350 + i * 60 }));
    }
    const move = S.g?.lastMove;
    if (viewport && move && move.n !== animated) {
      animated = move.n;
      const token = viewport.querySelector(`[data-mo-token="${CSS.escape(move.id)}"]`);
      if (token && !motionOff() && (!themed?.active(S) || themed.wantsMovement(move))) {
        const frames = themed?.active(S) ? themed.movementFrames(move) : move.path.map((i) => { const at = coordinates(i, S); return { left: at.left + '%', top: at.top + '%' }; });
        const animation = token.animate(frames, { duration: Math.min(2500, Math.max(250, (frames.length - 1) * 95)), easing: 'linear' });
        if (move.id === S.you?.id) { const follow = () => { if (!viewport || !token.isConnected || animation.playState !== 'running') return; showOwn(); requestAnimationFrame(follow); }; requestAnimationFrame(follow); }
      }
    }
    showOwn(); pending(S);
  }
  function boardHTML(S) {
    if (!data) return I18n.html('<p>Lade die Stadt …</p>');
    const custom=themed?.html(S,data);if(custom)return custom;
    const g = S.g, junior = S.variant === 'junior', classic = S.settings.theme === 'classic' || junior;
    const players = S.players.filter((p) => g.people[p.id]), color = (id) => palette[players.findIndex((p) => p.id === id) % palette.length];
    const fields = data.BOARD.map((f) => {
      const [row, col] = data.square(f.index), q = g.owned[f.index], corner = classic && art?.CORNERS[f.type];
      return I18n.html`<button type="button" data-type="${f.type}"${f.color ? ` data-group="${f.color}"` : ''}${q?.level ? ` data-level="${q.level}"` : ''} class="mo-field ${corner ? 'mo-corner' : ''} ${q?.owner ? 'mo-owned' : ''} ${q?.mortgage ? 'mo-mortgage' : ''}" style="grid-row:${row + 1};grid-column:${col + 1};--mo-color:${f.color ? data.COLORS[f.color].hex : '#cad8bb'};--mo-owner:${q?.owner ? color(q.owner) : 'transparent'}" data-g="field" data-field="${f.index}" aria-label="Feld ${f.index}: ${esc(fieldName(S, f.index))}"><span class="mo-color">${S.cardWorld || corner || f.tax ? '' : signOf(f)}</span>${corner || ''}<b>${f.type === 'jail' && classic ? I18n.t('Nur zu Besuch') : breaks(esc(fieldName(S, f.index)))}</b><small>${q?.level ? q.level === 5 ? 'Hotel' : '⌂'.repeat(q.level) : f.price || (f.tax && (S.cardWorld ? '' : SIGNS.tax) + f.tax) || (f.index === 0 ? junior ? '+2' : '+200' : '')}</small></button>`;
    }).join('');
    const pieces = players.filter((p) => !g.people[p.id].out).map((p, i) => { const at = coordinates(g.people[p.id].position, S); return I18n.html`<span class="mo-token ${p.id === S.you?.id ? 'own' : ''}" style="left:${at.left + (i % 3 - 1)}%;top:${at.top + (Math.floor(i / 3) - 1)}%;--mo-owner:${color(p.id)}" data-mo-token="${p.id}" data-token="${esc(g.tokens?.[p.id] || '')}" aria-label="${name(S, p.id)} auf ${esc(fieldName(S, g.people[p.id].position))}">${art?.TOKENS[g.tokens?.[p.id]]?.art || i + 1}</span>`; }).join('');
    return I18n.html`<section class="mo-table"><div class="mo-toolbar"><b>${esc(boardTitle(S))}</b><span>${junior ? tx('24 Felder · Pflichtkauf · keine Gebäude', '24 spaces · must buy · no buildings') : I18n.html`Vorrat ${g.stock.houses} Häuser / ${g.stock.hotels} Hotels`}</span><div class="mo-zoom"><button class="btn" data-g="zoom-out" aria-label="Brett verkleinern">−</button><span>${Math.round(zoom * 100)} %</span><button class="btn" data-g="zoom-in" aria-label="Brett vergrößern">+</button><button class="btn" data-g="own">Zu deiner Figur</button></div></div><div class="mo-board-viewport" tabindex="0" aria-label="Verschiebbares Stadtbrett"><div class="mo-board ${classic ? 'mo-classic' : ''} ${junior ? 'mo-junior' : ''} ${wide(S) ? 'mo-wide' : ''}">${fields}<div class="mo-center">${S.cardWorld ? '' : '<div class="mo-plaza">'}<h2>${classic ? 'Spieleabend' : esc(boardTitle(S))}</h2>${classic ? I18n.html('<div class="mo-decks"><span><b>?</b>Ereignis</span><span><svg viewBox="0 0 40 30" aria-hidden="true"><path d="M5 13q0-12 15-12t15 12v14H5zM5 13h30M17 11h6v8h-6z" fill="none" stroke="currentColor" stroke-width="2"/></svg>Gemeinschaft</span></div>') : ''}<div class="mo-dice">${g.dice.map((n) => dieHTML(n)).join('')}${g.speedDie ? `<span class="mo-speed-die">${Number.isInteger(g.speedDie) ? g.speedDie : g.speedDie === 'bus' ? 'BUS' : '✦'}</span>` : ''}</div><p>${name(S, g.actor)} · ${esc(businessStatus(g) || stepName(g.step, tx('Kaufentscheidung', 'Purchase decision')) || '')}</p>${g.card ? `<p class="mo-event">${esc(messageText(g.card))}</p>` : I18n.html('<small>Ziehe am Brett oder nutze die Zoomknöpfe.</small>')}${S.cardWorld ? '' : '</div>'}</div>${pieces}</div></div></section>`;
  }
  // Was gerade offen ist: für die Statuszeile und die Brettmitte
  const businessStatus = (g) => (g.debt ? tx('Zahlung offen', 'Payment due') : g.auction ? tx('Versteigerung', 'Auction') : g.trade ? tx('Handelsangebot', 'Trade offer') : '');
  const stepName = (step, buy) => ({ roll: I18n.t('Würfeln'), jail: tx('Gefängnis', 'Jail'), buy, end: tx('Zug abschließen', 'Finish the turn'), 'speed-choice': tx('Tempowürfel: Ziel wählen', 'Speed die: choose a destination') }[step]);
  const kit = kitGame({
    id: 'monopoly', name: 'Monopoly', ring: false, direction: false,
    onState: useData,
    lobbyExtra: tokenPicker,
    meExtra: tokenPicker,
    short: ['Mit 1500 starten, würfeln und Grundstücke kaufen oder versteigern. Über Los bringt 200.', 'Farbgruppen erlauben gleichmäßiges Bauen. Miete, Hypothek und Gebäudevorrat verwaltet der Server.', 'Handel: Grundstücke, Geld und Freikarten anbieten, ablehnen oder gegenbieten.', 'Letzter Spieler gewinnt; beim Zeitlimit das größte Vermögen. Am Handy kannst du das Brett verschieben und vergrößern.'],
    rules: I18n.html('<h3>Monopoly · Spieleabend-Stadt</h3><p>40 Felder, 1500 Startgeld, 200 über Los. Pasch erlaubt einen weiteren Wurf, drei Pasche führen ins Gefängnis. Freie Grundstücke kaufen oder mit Mindestgebot 1 versteigern; auch der Ziehende darf bieten.</p><p>Unbebaute ganze Farbgruppen verlangen doppelte Miete. Häuser/Hotel nach Karte, Bahnhöfe 25/50/100/200, Werke 4× oder 10× Augenzahl. Belastete Grundstücke kassieren keine Miete; Gefangene kassieren weiter.</p><p>Nur ganze unbelastete Farben gleichmäßig bebauen. 32 Häuser und 12 Hotels insgesamt. Hotel ersetzt vier Häuser; zum Rücktausch müssen vier Häuser frei sein. Gebäude zum halben Preis gleichmäßig verkaufen; eine ganze Farbe kann vollständig abgebaut werden. Hypothek halber Kaufpreis, Auslösen mit 10 % Zins.</p><p>Gefängnis: 50 zahlen, Freikarte oder Pasch. Nach dem dritten Fehlversuch 50 zahlen und mit diesem Wurf ziehen. Ein Gefängnis-Pasch gibt keinen weiteren Wurf. Karten führen aus, was im Brettzentrum steht.</p><p>Handeln ohne Versteigerung oder offene Zahlung: beide Seiten legen Geld, unbebaute Grundstücke und Freikarten fest. Übernahmezinsen für belastete Grundstücke werden sofort abgerechnet. Bei Zahlungsschwierigkeiten erst Gebäude verkaufen oder Hypotheken aufnehmen. Bei Bankrott gehen Werte an den Gläubiger, Gebäude werden zum halben Preis verwertet; bei Bankschulden werden Grundstücke versteigert.</p><p>Letzter Spieler übrig gewinnt. Beim optionalen Zeitlimit zählt Geld plus Kaufwerte und Gebäude, abzüglich Hypotheken. Steuern auf Frei Parken, doppelt auf Los, Kauf ohne Versteigerung, Startgeld und Schnellstart sind Hausregeln.</p>'),
    house: (S) => [I18n.html`Startgeld ${S.settings.startMoney}`, S.settings.timeLimit ? I18n.html`${S.settings.timeLimit} Minuten` : tx('Ohne Zeitlimit', 'No time limit'), ...(S.settings.quick ? [tx('Zwei Startgrundstücke', 'Two starting properties')] : []), ...(S.settings.parkingPot ? [tx('Steuern auf Frei Parken', 'Taxes go to Free Parking')] : []), ...(S.settings.doubleGo ? [tx('Doppelt auf Los', 'Double money for landing on Go')] : []), ...(S.settings.noAuction ? [tx('Kaufverzicht ohne Versteigerung', 'Declined properties are not auctioned')] : [])],
    playerInfo: (p) => I18n.html`${p.money ?? 0} · ${p.properties || 0} Grundstücke${p.jail ? tx(' · Gefängnis', ' · in jail') : ''}${p.out ? tx(' · bankrott', ' · bankrupt') : ''}`,
    status: (S) => businessStatus(S.g) || I18n.html`Zug ${S.g.turnNo} · ${stepName(S.g.step, tx('Kaufen oder versteigern', 'Buy or auction'))}`,
    hint: (S) => S.g.debt ? I18n.html`${name(S, S.g.debt.from)} schuldet ${S.g.debt.amount}` : S.g.auction ? tx('Alle dürfen an der Versteigerung teilnehmen', 'Everyone may take part in the auction') : S.g.trade ? I18n.html`${name(S, S.g.trade.to)} beantwortet den Handel` : I18n.html`${name(S, S.g.actor)} ist am Zug`,
    main: boardHTML,
    dock(S) {
      if (!data) return '';
      const g = S.g, me = S.you.id, p = g.people[me], own = g.actor === me && !g.debt && !g.auction && !g.trade;
      if (!p || p.out) return I18n.html('<p class="hint">Du schaust zu</p>');
      let buttons = '';
      if (own && g.juniorChoice) buttons += g.juniorChoice.map((i) => I18n.html`<button class="btn btn-brass" data-g="junior" data-field="${i}">${esc(fieldName(S, i))} übernehmen</button>`).join('');
      if (own && g.speedChoice === 'bus') buttons += [...new Set([...g.dice, g.dice[0] + g.dice[1]])].map((value) => I18n.html`<button class="btn btn-brass" data-g="speed" data-value="${value}">Bus: ${value} Felder</button>`).join('');
      if (own && g.speedChoice === 'triple') buttons += I18n.html`<label class="field"><span>Dreierpasch: beliebiges Feld wählen</span><select class="input" id="mo-destination">${data.BOARD.map((f) => option(f.index, fieldName(S, f.index))).join('')}</select></label><button class="btn btn-brass" data-g="destination">Hierhin ziehen</button>`;
      if (own && ['roll', 'jail'].includes(g.step)) buttons += I18n.html('<button class="btn btn-brass" data-g="roll">Würfeln</button>');
      if (own && g.step === 'jail') buttons += I18n.html`<button class="btn" data-g="jail-pay">50 zahlen</button><button class="btn" data-g="jail-card" ${p.free.length ? '' : 'disabled'}>Freikarte nutzen (${p.free.length})</button>`;
      if (own && g.step === 'end') buttons += I18n.html('<button class="btn btn-brass" data-g="end">Zug beenden</button>');
      if ((g.debt?.from === me) || (g.auction?.participants.includes(me)) || g.trade?.to === me || own && g.step === 'buy') buttons += I18n.html('<button class="btn btn-brass" data-g="pending">Offene Entscheidung</button>');
      if (S.variant !== 'junior' && !p.out && !g.debt && !g.auction && !g.trade) buttons += I18n.html('<button class="btn" data-g="trade">Handel anbieten</button>');
      if (S.variant === 'junior') return I18n.html`${notes(p.money)}<div class="mo-summary"><b>${p.money} Geld</b>${buttons}</div><div class="mo-properties">${data.PROPERTIES.filter((i) => g.owned[i].owner === me).map((i) => `<button class="btn" data-g="field" data-field="${i}">${esc(fieldName(S, i))}</button>`).join('')}</div>`;
      return I18n.html`${S.settings.theme === 'classic' ? notes(p.money) : ''}<div class="kg-acts mo-summary"><b>${p.money} Geld · Vermögen ${S.players.find((p) => p.id === me).wealth}</b>${buttons}</div><details class="mo-possessions"><summary>Dein Besitz (${g.possible.length}) · Bauen, Hypothek, Verkaufen</summary><div class="mo-properties">${g.possible.map((a) => `<button class="btn" style="--mo-color:${data.BOARD[a.field].color ? data.COLORS[data.BOARD[a.field].color].hex : '#acb7a8'}" data-g="field" data-field="${a.field}">${esc(fieldName(S, a.field))}${g.owned[a.field].mortgage ? ` · ${I18n.t('Hypothek')}` : ''}</button>`).join('') || I18n.t('Noch keine Grundstücke')}</div></details>`;
    },
    hostExtra: (S) => S.variant === 'junior' ? '' : I18n.html`<h3>Stadtbrett</h3>${field(tx('Brett auswählen', 'Choose a board'), `<select class="input" data-g="board" ${S.phase === 'playing' ? 'disabled' : ''}>${(S.monopolyBoards || []).map((b) => option(b.id, b.id === 'default' ? messageText({ text: b.title }) : b.title, b.id === S.settings.board)).join('')}</select>`)}<button class="btn" data-g="board-editor" ${S.phase === 'playing' ? 'disabled' : ''}>Eigenes Brett anlegen</button>`,
    standExtra: (S) => !data || !S.g ? '' : I18n.html`<h3>Besitz und Vermögen</h3>${S.players.filter((p) => S.g.people[p.id]).map((p) => I18n.html`<div class="mo-stand"><b>${name(S, p.id)} · ${p.money} Geld · ${p.wealth} Vermögen${p.out ? tx(' · bankrott', ' · bankrupt') : ''}</b><div>${Object.entries(data.COLORS).map(([color, c]) => { const fields = data.BOARD.filter((f) => f.color === color), own = fields.filter((f) => S.g.owned[f.index].owner === p.id).length; return own ? `<span style="border-color:${c.hex}">${esc(messageText({ text: c.name }))} ${own}/${fields.length}</span>` : ''; }).join('')}</div></div>`).join('')}`,
    onChange(t) { if(themed?.action(t.dataset.g,t.value))return; if (t.dataset.g === 'board') send('boardChoose', { board: t.value }); },
    onClick(t, S) {
      if (!data) return;
      const action = t.dataset.g;
      if(action==='theme-manage'){propertyDialog(S,Number(t.dataset.field));return;}
      if(themed?.active(S)&&action==='field'){themed.action(action,t.dataset.field);propertyDialog(S,Number(t.dataset.field));return;}
      if(themed?.action(action,t.dataset.field))return;
      if (action === 'token') send('token', { token: t.dataset.token });
      if (action === 'junior') send('juniorSelect', { field: Number(t.dataset.field) });
      if (action === 'speed') send('speedSelect', { value: Number(t.dataset.value) });
      if (action === 'destination') send('speedSelect', { value: Number(document.querySelector('#mo-destination').value) });
      if (action === 'roll') send('roll'); if (action === 'end') send('endTurn');
      if (action === 'jail-pay' || action === 'jail-card') send('jail', { method: action === 'jail-pay' ? 'pay' : 'card' });
      if (action === 'field') propertyDialog(S, Number(t.dataset.field)); if (action === 'trade') tradeForm(S); if (action === 'pending') pending(S, true); if (action === 'board-editor') boardEditor(S);
      if (action === 'own') showOwn();
      if (action === 'zoom-in' || action === 'zoom-out') { zoom = Math.max(1, Math.min(2, zoom + (action === 'zoom-in' ? .25 : -.25))); fit(); showOwn(); }
    },
    afterRender,
    onHide() {
      close(); // Seine Knöpfe gehören zur Ansicht: Auf der Startseite ließe er sich nicht mehr schließen
      stopObserving?.();
      stopObserving = viewport = null;
    },
  });
  kit.on(document, 'click', (e) => {
    if (session?.game !== 'monopoly' || !data) return;
    const t = e.target.closest('[data-mo]'); if (!t || t.disabled) return;
    const action = t.dataset.mo, d = document.querySelector('#mo-dialog');
    if (action === 'close') close();
    if (action === 'manage') perform('manage', { field: Number(t.dataset.field), action: t.dataset.action });
    if (action === 'buy') perform('buy', { yes: t.dataset.yes === 'true' });
    if (action === 'bid') perform('bid', { amount: Number(d.querySelector('#mo-bid').value) });
    if (action === 'auction-pass') perform('auctionPass'); if (action === 'bankrupt') perform('bankrupt');
    if (action === 'trade-accept' || action === 'trade-reject') perform('tradeReply', { accept: action === 'trade-accept' });
    if (action === 'counter') tradeForm(kit.S, true);
    if (action === 'offer') {
      const side = (type) => ({ money: Number(d.querySelector('#mo-' + type + '-money').value), free: Number(d.querySelector('#mo-' + type + '-free').value), properties: [...d.querySelectorAll(`[data-mo-trade="${type}"]:checked`)].map((b) => Number(b.value)) });
      perform('trade', { target: d.querySelector('#mo-trade-target').value, give: side('give'), take: side('take') });
    }
    if (action === 'board-save') perform('boardSave', { title: d.querySelector('#mo-board-title').value, names: [...d.querySelectorAll('[data-mo-name]')].map((input) => input.value) });
  });
  BacklogKit.loadData([import('/games/monopoly/data.js'), import('/games/monopoly/tokens.js'), import('/games/monopoly/theme-renderer.js')], (module, artwork, renderer) => { baseData = module; art = artwork; themed=renderer.createThemeRenderer({esc,redemption:module.redemption,dieHTML,onReady:()=>kit.render(),tx});const css=document.createElement('link');css.rel='stylesheet';css.href='/games/monopoly/theme-renderer.css';document.head.append(css);useData(kit.S || {});kit.render(); });
}
