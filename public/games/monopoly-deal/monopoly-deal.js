'use strict';
{
  let rules = null, dialogKey = '', discarded = new Set();
  const { tx, name } = BacklogKit;
  const meta = (id) => rules.CARDS[id];
  const colorName = (c) => messageText({ text: rules.COLORS[c].name });
  const cardName = (c) => c.kind === 'property' && c.colors.length > 1 ? tx('Grundstücks-Joker', 'Property wild card') : messageText({ text: c.name });
  const cardText = (c) => c.kind === 'property' && c.colors.length === 1 ? I18n.html`${colorName(c.colors[0])}: ${rules.COLORS[c.colors[0]].size} Grundstücke für einen Satz.` : uiText(c.text);
  // Eigene Zeichen je Kartenart, damit Aktionen auch ohne Lesen zu unterscheiden sind (24 × 24)
  const HOUSE = '<path d="M12 3 2.5 11.5H5V21h14v-9.5h2.5z"/>';
  const PICS = {
    money: '<ellipse cx="12" cy="17" rx="9" ry="4"/><path d="M3 13v4M21 13v4" class="ln"/><ellipse cx="12" cy="12.5" rx="9" ry="4" class="cut"/><ellipse cx="12" cy="8" rx="9" ry="4" class="cut"/>',
    street: HOUSE + '<path d="M10 21v-6h4v6z" class="cut"/>', rail: '<path d="M6 3h12v13H6z"/><path d="M8 5.5h8v5H8z" class="cut"/><path d="m7 21 2.5-4m7.5 4-2.5-4M5 21h14" class="ln"/>', utility: '<path d="M12 2a7 7 0 0 1 4 12.7V17H8v-2.3A7 7 0 0 1 12 2z"/><path d="M9 19.5h6M10 22h4" class="ln"/>',
    wild: HOUSE + '<path d="M12 3v18h7v-9.5h2.5z" class="half"/>', rent: '<path d="M4 2h16v20l-2.700-2-2.6 2-2.700-2-2.7 2-2.600-2L4 22z"/><path d="M8 7h8M8 11h8M8 15h4" class="cut-ln"/>',
    breaker: '<path d="M2 6h7l2 2-2 5 3 3-2 4H2zM14 8h8v12h-9l1.5-4-3-3z"/>', no: '<path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="m8 8 8 8m0-8-8 8" class="cut-ln"/>', sly: '<path d="M2 7c4 2 6 2 10 2s6 0 10-2c0 7-3 10-6 10-2 0-3-2-4-2s-2 2-4 2c-3 0-6-3-6-10z"/><path d="M5.5 11.5c2 0 3 .5 4 2m9-2c-2 0-3 .5-4 2" class="cut-ln"/>',
    forced: '<path d="M2 8h12V4l7 6H2zM22 16H10v4l-7-6h19z"/>', debt: '<path d="M3 5h18v11H3z"/><circle cx="12" cy="10.5" r="3" class="cut"/><path d="M5 19h14M8 22h8" class="ln"/>', birthday: '<path d="M3 13h18v8H3zM6 9h12v4H6z"/><path d="M12 4v5M3 16c3 2 3 2 6 0s3 2 6 0 3 2 6 0" class="ln"/><path d="M12 1.5 13.5 4h-3z"/>',
    go: '<path d="m3 6 8-3 5 14-8 3z"/><path d="M19 7v8M15 11h8" class="ln"/>', house: HOUSE + '<path d="M10 21v-6h4v6z" class="cut"/>', hotel: '<path d="M4 2h16v20H4z"/><path d="M7 5h3v3H7zM14 5h3v3h-3zM7 11h3v3H7zM14 11h3v3h-3zM10 17h4v5h-4z" class="cut"/>', double: '<path d="M2 8.5 7.5 4 13 8.5V15H2zM11 14.5 16.5 10l5.5 4.5V21H11z"/>',
  };
  const pic = (c) => PICS[c.kind === 'action' ? c.action : c.kind === 'property' ? c.colors.length > 1 ? 'wild' : PICS[c.colors[0]] ? c.colors[0] : 'street' : c.kind];
  // Lange Straßennamen trennen sich vor dem Grundwort. Der Name selbst bleibt, das Trennzeichen steht nur im Bild der Karte.
  const syllables = (text) => esc(text).replace(/(\p{L}{4})(gasse|platz|bogen|garten|winkel|allee|steg|pfad|ring|werk|stücks|weg|hof|halt)/gu, '$1&shy;$2');
  const place = (c) => (c.colors ? c.colors.length > 2 ? tx('alle Farben', 'any color') : c.colors.map(colorName).join(' / ') : c.kind === 'money' ? tx('Bank', 'Bank') : tx('Aktion', 'Action'));
  const card = (id, attrs = '', cls = '') => {
    const c = meta(id), colors = c.colors?.map((color) => rules.COLORS[color].hex) || ['#dfc58c'];
    return I18n.html`<button type="button" class="kc md-card ${cls}" style="--md-color:${colors[0]};--md-color2:${colors[1] || colors[0]}" ${attrs} aria-label="${esc(cardName(c))}, ${c.value} M"><small>${c.value} M</small><svg viewBox="0 0 24 24" aria-hidden="true">${pic(c)}</svg><b>${syllables(cardName(c))}</b><span>${place(c)}</span></button>`;
  };
  const option = (value, label) => `<option value="${esc(value)}">${esc(label)}</option>`;
  const field = (label, id, options) => `<label class="field"><span>${label}</span><select class="input" id="${id}">${options}</select></label>`;
  /** refill: füllt das Fenster nach einem Sprachwechsel neu */
  function dialog(title, content, key, refill) {
    const d = dialogElement('md-dialog', { className: 'dlg md-dialog', labelledby: 'md-title', setup: (el) => el.addEventListener('close', () => { if (!el.open) dialogKey = ''; }) }); // kommt erst danach, da kann schon das nächste offen sein
    if (d.open) d.close();
    d.innerHTML = I18n.html`<div class="md-dialog-body"><div class="panel-head"><h2 id="md-title">${esc(title)}</h2><button type="button" class="icon-btn" data-md="close" aria-label="Schließen">×</button></div>${content}</div>`;
    dialogKey = key; filled.set(d, refill); d.showModal(); return d;
  }
  function close() { document.querySelector('#md-dialog')?.close(); dialogKey = ''; }
  async function perform(event, data) { close(); const r = await send(event, data); if (!r?.ok) kit.render(); }
  function openCard(S, id, wild = false, chosen = {}) {
    const g = S.g, me = S.you.id, c = meta(id), groups = g.sets[me];
    let html = I18n.html`<p>${cardText(c)}</p><p><b>${c.value} M</b> · ${g.actions}/3 Karten gespielt</p>`, type = c.action;
    if (c.kind === 'property') html += field(I18n.t('Farbe'), 'md-color', c.colors.map((color) => option(color, colorName(color))).join('')) + field(tx('Satz', 'Set'), 'md-group', '');
    if (['debt', 'sly', 'forced', 'breaker'].includes(type) || c.kind === 'rent' && c.colors.length === 10) html += field(I18n.t('Mitspieler'), 'md-target', S.players.filter((p) => p.inRound && p.id !== me).map((p) => option(p.id, p.name)).join(''));
    if (['house', 'hotel'].includes(type) || c.kind === 'rent') html += field(tx('Dein Satz', 'Your set'), 'md-group', groups.filter((group) => c.kind === 'rent' ? c.colors.includes(group.color) && rules.rent(group) > 0 : rules.complete(group) && !['rail', 'utility'].includes(group.color) && !group[type] && (type !== 'hotel' || group.house)).map((group) => option(group.id, `${colorName(group.color)} (${group.cards.length}/${rules.COLORS[group.color].size}), ${tx('Miete', 'rent')} ${rules.rent(group)} M`)).join(''));
    if (c.kind === 'rent') html += `<div class="md-boosts">${g.hand.filter((h) => meta(h).action === 'double').map((h) => I18n.html`<label class="toggle"><span>Miete verdoppeln (eine weitere Aktion)</span><input type="checkbox" data-md-boost value="${h}"></label>`).join('')}</div>`;
    if (['sly', 'forced'].includes(type)) html += field(tx('Grundstück nehmen', 'Property to take'), 'md-take', '');
    if (type === 'forced') html += field(tx('Eigenes Grundstück geben', 'Your property to give'), 'md-give', groups.filter((group) => !rules.complete(group)).flatMap((group) => group.cards.map((h) => option(h, `${cardName(meta(h))} (${colorName(group.color)})`))).join(''));
    if (type === 'breaker') html += field(tx('Vollen Satz nehmen', 'Full set to take'), 'md-enemy-group', '');
    const canPlay = wild || g.actions < 3 && !['no', 'double'].includes(type);
    html += `<div class="md-dialog-actions">${c.kind !== 'property' && !wild && g.actions < 3 ? I18n.html`<button class="btn" data-md="bank" data-card="${id}">Als ${c.value} M auf die Bank</button>` : ''}${c.kind !== 'money' && canPlay ? `<button class="btn btn-brass" data-md="use" data-card="${id}" data-wild="${wild}">${wild ? tx('Joker umordnen', 'Move the wild card') : c.kind === 'property' ? tx('Grundstück auslegen', 'Play the property') : tx('Aktion spielen', 'Play the action')}</button>` : ''}</div>`;
    const d = dialog(cardName(c), html, 'card:' + id, () => openCard(kit.S, id, wild, { color: d.querySelector('#md-color')?.value, target: d.querySelector('#md-target')?.value }));
    for (const [what, value] of Object.entries(chosen)) if (value) d.querySelector('#md-' + what).value = value; // danach richten sich die anderen Listen
    const update = () => {
      if (c.kind === 'property') {
        const color = d.querySelector('#md-color').value, from = wild ? groups.find((g) => g.cards.includes(id))?.id : null;
        d.querySelector('#md-group').innerHTML = option('', tx('Automatisch / neuen Satz beginnen', 'Automatic / start a new set')) + groups.filter((group) => group.id !== from && group.color === color && group.cards.length < rules.COLORS[color].size).map((group) => option(group.id, `${colorName(color)} (${group.cards.length}/${rules.COLORS[color].size})`)).join('');
      }
      const target = d.querySelector('#md-target')?.value;
      if (d.querySelector('#md-take')) d.querySelector('#md-take').innerHTML = (g.sets[target] || []).filter((group) => !rules.complete(group)).flatMap((group) => group.cards.map((h) => option(h, `${cardName(meta(h))} (${colorName(group.color)})`))).join('');
      if (d.querySelector('#md-enemy-group')) d.querySelector('#md-enemy-group').innerHTML = (g.sets[target] || []).filter(rules.complete).map((group) => option(group.id, colorName(group.color))).join('');
      const use = d.querySelector('[data-md=use]');
      if (use) use.disabled = [...d.querySelectorAll('select')].some((select) => !select.options.length);
    };
    d.querySelector('#md-color')?.addEventListener('change', update); d.querySelector('#md-target')?.addEventListener('change', update); update();
  }
  function pendingDialog(S) {
    const g = S.g, p = g.pending;
    if (!p || p.responder !== S.you?.id) { if (dialogKey.startsWith('pending:')) close(); return; }
    const key = `pending:${S.roundNo}:${p.actor}:${p.index}:${p.stage}:${p.chain.length}:${p.responder}`;
    if (dialogKey === key && document.querySelector('#md-dialog')?.open) return;
    const again = () => { dialogKey = ''; pendingDialog(kit.S); };
    if (p.stage === 'react') {
      dialog(p.blocked ? tx('Widerspruch beantworten', 'Answer the objection') : tx('Aktion gegen dich', 'Action against you'), I18n.html`<p>${name(S, p.actor)}: ${p.kind === 'payment' ? I18n.html`Forderung über <b>${p.amount} M</b>` : tx('Grundstücke übernehmen', 'taking over properties')}. Du kannst widersprechen; danach kann erneut widersprochen werden.</p><p>${p.chain.length} Widersprüche · ${S.settings.responseTime} Sekunden pro Antwort</p><div class="md-dialog-actions"><button class="btn btn-brass" data-md="respond" data-no="false">${p.blocked ? tx('Widerspruch akzeptieren', 'Accept the objection') : tx('Aktion zulassen', 'Allow the action')}</button><button class="btn" data-md="respond" data-no="true" ${g.hand.some((h) => meta(h).action === 'no') ? '' : 'disabled'}>Just Say No</button></div>`, key, again);
    } else {
      const d = dialog(I18n.html`${p.amount} M bezahlen`, I18n.html`<p>Empfänger: ${name(S, p.actor)}. Tippe Bankwerte oder Grundstücke an. Es gibt kein Wechselgeld; bei zu wenig Vermögen zahlst du alles, was einen Geldwert hat.</p><div class="md-payment">${g.assets.map((a) => I18n.html`<label><input type="checkbox" data-md-pay value="${a.card}" data-value="${a.value}"><span>${esc(cardName(meta(a.card)))}${a.color ? ` · ${colorName(a.color)}` : tx(' · Bankwert', ' · bank value')}<b>${a.value} M</b></span></label>`).join('')}</div><p id="md-pay-total" aria-live="polite">Ausgewählt: 0 M / ${p.amount} M</p><button class="btn btn-brass" data-md="pay">Bezahlen</button>`, key, again);
      const update = () => {
        const boxes = [...d.querySelectorAll('[data-md-pay]')], selected = boxes.filter((b) => b.checked), total = selected.reduce((s, b) => s + Number(b.dataset.value), 0);
        d.querySelector('#md-pay-total').textContent = I18n.html`Ausgewählt: ${total} M / ${p.amount} M${total > p.amount ? tx(' · kein Wechselgeld', ' · no change given') : ''}`;
        d.querySelector('[data-md=pay]').disabled = total < p.amount && selected.length !== boxes.length;
      };
      d.querySelectorAll('input').forEach((input) => input.addEventListener('change', update)); update();
    }
  }
  const kit = kitGame({
    id: 'monopoly-deal', name: 'Monopoly Deal', ring: false, direction: false,
    short: ['Zwei Karten ziehen (fünf bei leerer Hand), bis zu drei Karten spielen.', 'Geld und Aktionen lassen sich einzahlen. Grundstücke bilden Farbsätze.', 'Forderungen aus Bank oder Auslage bezahlen, ohne Wechselgeld. Just Say No erlaubt Gegenketten.', 'Drei volle Sätze verschiedener Farben gewinnen. Am Zugende höchstens sieben Handkarten.'],
    rules: I18n.html('<h3>Monopoly Deal</h3><p>106 Spielkarten: 20 Geld, 34 Aktionen, 13 Mieten, 28 Grundstücke und 11 Grundstücks-Joker. Start mit fünf Handkarten; zu Zugbeginn zwei ziehen, bei leerer Hand fünf. Bis zu drei Karten spielen, danach höchstens sieben behalten.</p><p>Bankkarten bleiben Bankwerte. Für Miete zählt ein eigener Satz der passenden Farbe; zweifarbige Miete betrifft alle, Wunschmiete einen Spieler. Jede Verdopplung kostet eine zusätzliche Aktion. Bezahlt wird aus Bank und Auslage, ohne Wechselgeld. Zehnfarbige Joker haben keinen Geldwert.</p><p>Just Say No kann von Betroffenen und anschließend vom Angreifer abwechselnd beantwortet werden. Diese Reaktionen kosten keine Aktion. Sly Deal und Forced Deal betreffen nur unfertige Sätze. Deal Breaker übernimmt einen vollen Satz mit Haus und Hotel.</p><p>Joker können im eigenen Zug kostenlos umgeordnet werden; bei aufgelösten Sätzen werden Gebäude zu eigenen Bankwerten. Haus +3 M, Hotel zusätzlich +4 M nur mit Haus, nicht auf Bahnhof oder Werk. Eine aus einem vollständigen Satz gezahlte Einzelkarte löst die Gebäude als Bankwerte beim bisherigen Besitzer. Drei volle verschiedene Farbgruppen gewinnen sofort.</p>'),
    house: (S) => [I18n.html`Antwortfenster: ${S.settings.responseTime} Sekunden`, I18n.html`Aktionszeit: ${S.settings.turnTime || tx('unbegrenzt', 'unlimited')}`],
    playerInfo: (p) => I18n.html`${p.full || 0}/3 Farben · ${p.money || 0} M · ${p.cards || 0} Handkarten`,
    status: (S) => S.g.pending ? I18n.t(S.g.pending.stage === 'pay' ? 'Zahlung offen' : 'Reaktionsfenster') : I18n.html`Noch ${3 - S.g.actions} Karten · ${S.g.step === 'discard' ? I18n.t('Hand auf sieben reduzieren') : I18n.t('Grundstücke sammeln')}`,
    hint: (S) => S.g.pending ? I18n.html`${name(S, S.g.pending.responder)} beantwortet die Aktion` : S.g.actor === S.you?.id ? S.g.step === 'discard' ? I18n.html`Wähle ${S.g.hand.length - 7} Karten zum Abwerfen` : tx('Karte antippen: auslegen, Aktion spielen oder einzahlen', 'Tap a card: lay it down, play its action or bank it') : I18n.html`${name(S, S.g.actor)} spielt`,
    main(S) {
      if (!rules) return I18n.html('<p>Lade die Karten …</p>');
      const g = S.g, me = S.you?.id, goal = S.variant === 'quick' ? 2 : 3;
      return I18n.html`<div class="kg-table md-table">${S.players.filter((p) => p.inRound).map((p) => I18n.html`<section class="md-player ${p.id === me ? 'md-own' : ''}"><header><b>${name(S, p.id)}${p.id === me ? I18n.t(' · deine Auslage') : ''}</b><span>${p.full}/${goal} Farben · ${p.cards} Handkarten</span></header><details class="md-bank"><summary>Bank: <b>${p.money} M</b> · ${g.bank[p.id].length} Karten</summary><div>${g.bank[p.id].map((id) => I18n.html`<span>${meta(id).value} M</span>`).join('')}</div></details><div class="md-sets">${g.sets[p.id].map((group) => I18n.html`<div class="md-set ${rules.complete(group) ? 'complete' : ''}" style="--md-color:${rules.COLORS[group.color].hex}"><b>${colorName(group.color)} ${group.cards.length}/${rules.COLORS[group.color].size}</b><div>${group.cards.map((h) => card(h, p.id === me && g.actor === me && !g.pending && meta(h).colors.length > 1 ? `data-g="wild" data-card="${h}"` : 'disabled tabindex="-1"')).join('')}</div><small>Miete ${rules.rent(group)} M${group.house ? tx(' · Haus', ' · House') : ''}${group.hotel ? ' · Hotel' : ''}</small></div>`).join('') || I18n.html`<i class="md-empty" aria-hidden="true">${'<b></b>'.repeat(goal)}</i><p class="hint">Noch keine Grundstücke</p>`}</div></section>`).join('')}<small>Nachziehen: ${g.deck} · Ablage: ${g.discard.length ? esc(cardName(meta(g.discard[0]))) : I18n.t('leer')}</small></div>`;
    },
    dock(S) {
      if (!rules) return '';
      const g = S.g, own = g.actor === S.you.id && !g.pending;
      return I18n.html`<div class="kg-hand md-hand" aria-label="Deine Handkarten">${(g.hand || []).map((h) => card(h, own ? `data-g="card" data-card="${h}"` : 'disabled', discarded.has(h) ? 'sel' : '')).join('')}</div><div class="kg-acts">${own ? `<button class="btn btn-brass" data-g="end">${g.step === 'discard' ? tx('Ausgewählte Karten abwerfen', 'Discard the selected cards') : tx('Zug beenden', 'End turn')}</button>` : g.pending?.responder === S.you.id ? I18n.html('<button class="btn btn-brass" data-g="pending">Offene Aktion beantworten</button>') : ''}</div>`;
    },
    onState(S) { if (S.g?.actor !== S.you?.id || S.g?.step !== 'discard') discarded.clear(); },
    onClick(t, S) {
      if (!rules) return;
      if (t.dataset.g === 'card') { if (S.g.step === 'discard') { const c = t.dataset.card; if (discarded.has(c)) discarded.delete(c); else discarded.add(c); kit.render(); } else openCard(S, t.dataset.card); }
      if (t.dataset.g === 'wild') openCard(S, t.dataset.card, true);
      if (t.dataset.g === 'end') send('endTurn', { cards: [...discarded] });
      if (t.dataset.g === 'pending') pendingDialog(S);
    },
    afterRender(S) { if (rules && S.phase === 'playing') pendingDialog(S); else close(); },
    onHide: close, // Seine Knöpfe gehören zur Ansicht: Auf der Startseite ließe er sich nicht mehr schließen
  });
  kit.on(document, 'click', (e) => {
    if (session?.game !== 'monopoly-deal' || !rules) return;
    const t = e.target.closest('[data-md]'); if (!t || t.disabled) return;
    const d = document.querySelector('#md-dialog'), action = t.dataset.md;
    if (action === 'close') close();
    if (action === 'bank') perform('bankCard', { card: t.dataset.card });
    if (action === 'respond') perform('respond', { no: t.dataset.no === 'true' });
    if (action === 'pay') perform('pay', { cards: [...d.querySelectorAll('[data-md-pay]:checked')].map((b) => b.value) });
    if (action === 'use') {
      const value = (id) => d.querySelector('#md-' + id)?.value || null, card = t.dataset.card;
      const args = { card, color: value('color'), group: value('enemy-group') || value('group'), target: value('target'), take: value('take'), give: value('give'), boosts: [...d.querySelectorAll('[data-md-boost]:checked')].map((b) => b.value) };
      perform(t.dataset.wild === 'true' ? 'recolor' : meta(card).kind === 'property' ? 'property' : 'dealAction', args);
    }
  });
  BacklogKit.loadData([import('/games/monopoly-deal/cards.js')], (module) => { rules = module; kit.render(); });
}
