// Durak im Browser (Regeln: games/durak/room.js). Angreifen: Karte wählen, „Angreifen“. Verteidigen: Karte wählen, dann die Angriffskarte antippen.
'use strict';
{
  let sel = null; // gewählte Handkarte
  const RANKS = '6789TJQKA';
  const SIGN = { c: '♣', d: '♦', h: '♥', s: '♠' };
  const { tx, nameOf } = BacklogKit;
  const suitName = (s) => tx(...{ c: ['Kreuz', 'Clubs'], d: ['Karo', 'Diamonds'], h: ['Herz', 'Hearts'], s: ['Pik', 'Spades'] }[s]);
  const idx = (c) => RANKS.indexOf(c[0]);
  const beats = (g, def, atk) => (def[1] === atk[1] ? idx(def) > idx(atk) : def[1] === g.trump && atk[1] !== g.trump);
  const sortHand = (g, h) => [...h].sort((a, b) => (a[1] === g.trump) - (b[1] === g.trump) || 'cdhs'.indexOf(a[1]) - 'cdhs'.indexOf(b[1]) || idx(a) - idx(b));

  const kit = kitGame({
    id: 'durak',
    name: 'Durak',
    intro: [
      ['Ziel', 'Werde alle Karten los. Wer am Ende noch Karten hat, ist der Durak.'],
      ['Verteidigen', 'Schlag jede Angriffskarte mit einer höheren der gleichen Farbe oder mit Trumpf: erst deine Karte, dann die Angriffskarte antippen.'],
      ['Angreifen', 'Leg eine Karte aus; danach darfst du Karten mit schon liegenden Werten nachlegen. „Genug“, wenn du fertig bist.'],
    ],
    short: [
      '36 Karten (6 bis Ass), 6 pro Spieler. Die unterste Karte des Stapels bestimmt den Trumpf.',
      'Der Angreifer legt aus, der Verteidiger schlägt: höhere Karte derselben Farbe oder Trumpf.',
      'Alle anderen dürfen Karten mit liegenden Werten nachlegen (höchstens 6, nicht mehr, als der Verteidiger auf der Hand hat).',
      'Nimmt der Verteidiger auf, setzt er aus. Danach wird auf 6 aufgefüllt.',
      'Wer als Letzter Karten hat, ist der Durak.',
    ],
    house: () => [],
    playerInfo: (p) => `${p.out ? tx('fertig', 'done') : I18n.html`${p.cards} Karte${p.cards === 1 ? '' : 'n'}`}${p.role === 'attack' ? tx(' · greift an', ' · attacking') : p.role === 'defend' ? tx(' · verteidigt', ' · defending') : ''}`,
    seat: (p) => `${p.out ? I18n.html('<span>fertig</span>') : I18n.html`${fanHTML(p.cards)}<span>${p.cards} Karte${p.cards === 1 ? '' : 'n'}</span>`}${p.role === 'attack' ? I18n.html('<b class="kg-call">Angriff</b>') : p.role === 'defend' ? I18n.html('<b class="kg-call">Abwehr</b>') : ''}`,
    onState(S) {
      if (S.turnId !== S.you?.id || !(S.g?.hand || []).includes(sel)) sel = null;
    },
    hint(S, myTurn) {
      const g = S.g;
      const me = S.you?.id;
      if (!myTurn) return I18n.html`${nameOf(S, S.turnId)} ist dran`;
      if (me === g.defender) return sel ? tx('Jetzt die Angriffskarte antippen, die du schlagen willst', 'Now tap the attacking card you want to beat') : tx('Wähl eine Karte zum Schlagen – oder nimm die Karten auf', 'Choose a card to beat with – or pick up the cards');
      if (!g.table.length) return tx('Du greifst an: Karte wählen, „Angreifen“', 'You attack: choose a card, then “Attack”');
      return g.taking ? I18n.html`${nameOf(S, g.defender)} nimmt auf – du darfst noch Karten dazulegen` : tx('Nachlegen (liegende Werte) oder „Genug“', 'Add cards of the ranks on the table, or “Enough”');
    },
    main(S) {
      const g = S.g;
      const me = S.you?.id;
      const myDef = me === g.defender && S.turnId === me && !g.taking;
      const pairs = g.table.map((p, i) => {
        const canHit = myDef && !p.d && sel && beats(g, sel, p.a);
        return I18n.html`<div class="du-pair">
          <button type="button" class="du-atk" ${myDef && !p.d && sel ? `data-g="hit" data-i="${i}"` : 'disabled'} aria-label="Angriffskarte ${i + 1}">${frenchCard(p.a, { cls: canHit ? 'can' : '', attrs: 'tabindex="-1" disabled' })}</button>
          ${p.d ? `<span class="du-def">${frenchCard(p.d, { attrs: 'disabled tabindex="-1"' })}</span>` : ''}</div>`;
      }).join('') + '<div class="du-pair free" aria-hidden="true"></div>'.repeat(Math.max(0, 6 - g.table.length));
      const trump = I18n.html`<div class="du-deck"><span class="du-pile"><span class="du-trump-card">${g.trumpCard ? frenchCard(g.trumpCard, { cls: 'sideways', attrs: 'disabled tabindex="-1"' }) : ''}</span><span class="du-stack" aria-hidden="true">${'<span class="kc kc-back"></span>'.repeat(Math.min(3, Math.max(0, g.deck - 1)))}</span></span>
        <small>${tx('Trumpf', 'Trump')} <b class="du-trump">${SIGN[g.trump]} ${suitName(g.trump)}</b> ${tx(`Stapel ${g.deck} · abgelegt ${g.discard}`, `Deck ${g.deck} · discarded ${g.discard}`)}</small></div>`;
      const roles = I18n.html`<h2 class="du-title">${nameOf(S, g.attacker)} greift ${nameOf(S, g.defender)} an${g.taking ? tx(' – wird aufgenommen', ' – picking up') : ''}</h2>`;
      return I18n.html`<div class="kg-table du-wrap">${roles}<div class="du-duel">${trump}<div class="du-cloth"><p class="du-legend"><b class="atk">${tx('Angriff', 'Attack')}</b>${g.table.length ? '' : I18n.html('<span>Noch keine Angriffskarte</span>')}<b class="def">${tx('Abwehr', 'Defence')}</b></p><div class="du-table" role="group" aria-label="Tisch">${pairs}</div></div></div></div>`;
    },
    dock(S, myTurn) {
      const g = S.g;
      const me = S.you?.id;
      const hand = sortHand(g, g.hand || []).map((c) => frenchCard(c, { cls: `${c === sel ? 'sel' : ''} ${c[1] === g.trump ? 'trump' : ''}`, attrs: myTurn ? `data-g="pick" data-c="${c}"` : 'disabled' })).join('');
      let acts = '';
      if (myTurn && me === g.defender && !g.taking) acts = I18n.html('<button class="btn btn-outline-red" data-g="take">Aufnehmen</button>');
      else if (myTurn) acts = I18n.html`<button class="btn btn-brass" data-g="attack" ${sel ? '' : 'disabled'}>Angreifen</button>${g.table.length ? I18n.html('<button class="btn" data-g="pass">Genug</button>') : ''}`;
      return I18n.html`<div class="kg-hand" role="group" aria-label="Deine Karten">${hand}</div><div class="kg-acts">${acts}</div>`;
    },
    onClick(t, S) {
      const g = t.dataset.g;
      const G = S.g;
      if (g === 'pick') {
        const c = t.dataset.c;
        // Verteidigen mit nur einer offenen Angriffskarte: zweiter Tipp auf die gewählte Karte schlägt direkt
        const open = G.table.map((p, i) => [p, i]).filter(([p]) => !p.d);
        if (S.you?.id === G.defender && !G.taking && open.length === 1 && beats(G, c, open[0][0].a) && sel === c) { sel = null; send('defend', { card: c, index: open[0][1] }); return; }
        sel = sel === c ? null : c;
        kit.render();
      } else if (g === 'hit' && sel) { const card = sel; sel = null; send('defend', { card, index: Number(t.dataset.i) }); }
      else if (g === 'attack' && sel) { const card = sel; sel = null; send('attack', { card }); }
      else if (g === 'take') { sel = null; send('take'); }
      else if (g === 'pass') { sel = null; send('pass'); }
    },
    rules: I18n.html`<p>36 Karten (6 bis Ass), jeder bekommt 6. Die unterste Karte des Stapels bleibt sichtbar liegen und bestimmt die <b>Trumpffarbe</b>.</p>
      <ul>
        <li>Der <b>Angreifer</b> legt eine Karte aus. Der <b>Verteidiger</b> schlägt sie mit einer höheren Karte <b>derselben Farbe</b> oder mit <b>Trumpf</b> (Trumpf nur mit höherem Trumpf).</li>
        <li>Der Angreifer und alle anderen Mitspieler (außer dem Verteidiger) dürfen Karten nachlegen, deren Wert schon auf dem Tisch liegt – höchstens 6 und nicht mehr, als der Verteidiger auf der Hand hat. Wer nichts mehr legen will, sagt „Genug“.</li>
        <li>Ist alles geschlagen, kommen die Karten ab, und der Verteidiger greift als Nächster an.</li>
        <li>Kann oder will der Verteidiger nicht schlagen, <b>nimmt er alle Karten auf</b> (die anderen dürfen vorher noch dazulegen) und setzt aus. Der Nächste greift an.</li>
        <li>Danach wird auf 6 Karten aufgefüllt: zuerst die Angreifer, der Verteidiger zuletzt.</li>
        <li>Ist der Stapel leer, scheidet aus, wer keine Karten mehr hat. Wer zuletzt Karten hat, ist der <b>Durak</b>. Alle anderen bekommen einen Punkt.</li>
      </ul>`,
  });
}
