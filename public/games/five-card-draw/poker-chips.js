// Existing Hold'em chip helpers, shared without running either game controller.
'use strict';
window.PokerChips = {create({getState,$,$$}) {
function chipClass(n) {
  const bb = getState()?.settings?.bigBlind || 100;
  const x = n / bb;
  return x >= 50 ? 'c5' : x >= 20 ? 'c4' : x >= 5 ? 'c3' : x >= 2 ? 'c2' : 'c1';
}
// Chip-Stapel: 1–3 Chips je nach Höhe (in Big Blinds)
function chipStack(n, max = 3) {
  const x = n / (getState()?.settings?.bigBlind || 100);
  const count = Math.min(max, x < 2 ? 1 : x < 10 ? 2 : x < 30 ? 3 : x < 80 ? 4 : 5);
  return `<span class="stack" aria-hidden="true">${`<span class="chip ${chipClass(n)}"></span>`.repeat(count)}</span>`;
}



function animateChips(a, b) {
  // Im Hintergrund zeichnet der Browser nicht: Die fliegenden Einsätze blieben alle liegen, bis die Seite wieder vorn ist
  if (document.hidden || prefs.calm || !a?.hand || !b?.hand || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const sameHand = a.hand.no === b.hand.no;
  const streetChanged = sameHand && (a.hand.street !== b.hand.street);
  if (!streetChanged) return;
  const potEl = $('#pot');
  if (!potEl) return;
  const target = potEl.getBoundingClientRect();
  const tx = target.left + target.width / 2; const ty = target.top + target.height / 2;
  const flights = [];
  // Ohne die, die noch vom letzten Mal unterwegs sind. Sie mitzunehmen, verdoppelte sie mit jeder Straße, bis die Seite stand.
  $$('.bet:not(.flying)').forEach((el) => {
    const r = el.getBoundingClientRect();
    const f = el.cloneNode(true);
    f.classList.add('flying'); f.style.left = r.left + 'px'; f.style.top = r.top + 'px'; f.style.transform = 'none';
    document.body.appendChild(f); flights.push([f, tx - r.left - r.width / 2, ty - r.top - r.height / 2]);
  });
  const winners = b.hand.done ? [...new Set(b.hand.result?.pots.flatMap((p) => p.winners) || [])] : [];
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const [f, dx, dy] of flights) { f.style.transform = `translate(${dx}px, ${dy}px) scale(.8)`; f.style.opacity = '0'; }
    setTimeout(() => { flights.forEach(([f]) => f.remove()); potEl.classList.add('pulse'); setTimeout(() => potEl.classList.remove('pulse'), 400); }, 400);
    if (winners.length) {
      setTimeout(() => {
        for (const w of winners) {
          const seat = $(`.seat[data-seat="${w}"] .plate`); if (!seat) continue;
          const r = seat.getBoundingClientRect();
          const f = document.createElement('div'); f.className = 'flying';
          f.innerHTML = `<span class="chip c5" style="width:26px;height:26px;display:block"></span>`;
          f.style.left = tx + 'px'; f.style.top = ty + 'px';
          document.body.appendChild(f);
          requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transform = `translate(${r.left + r.width / 2 - tx}px, ${r.top - ty}px)`; f.style.opacity = '.2'; }));
          setTimeout(() => f.remove(), 420);
        }
      }, 420);
    }
  }));
}


return {chipClass,chipStack,animateChips};
}};
// Übersetzt nur Handnamen, die der Server bildet („Zwei Paare, Damen und Fünfen“), nie Spielernamen oder Chat
window.PokerChips.handText = (hand) => {
  if (I18n.language !== 'en') return hand;
  const words = { 'Höchste Karte': 'High card', 'Zwei Paare': 'Two pair', Vierling: 'Four of a kind', Drilling: 'Three of a kind', Straße: 'Straight', Paar: 'Pair',
    Asse: 'aces', Könige: 'kings', Damen: 'queens', Buben: 'jacks', Zehnen: 'tens', Neunen: 'nines', Achten: 'eights', Siebenen: 'sevens', Sechsen: 'sixes', Fünfen: 'fives', Vieren: 'fours', Dreien: 'threes', Zweien: 'twos',
    Ass: 'Ace', König: 'King', Dame: 'Queen', Bube: 'Jack', Zehn: 'Ten', Neun: 'Nine', Acht: 'Eight', Sieben: 'Seven', Sechs: 'Six', Fünf: 'Five', Vier: 'Four', Drei: 'Three', Zwei: 'Two' };
  let text = String(hand); for (const [de, en] of Object.entries(words)) text = text.replace(new RegExp(`\\b${de}\\b`, 'g'), en);
  return text.replaceAll(' und ', ' and ').replaceAll(' über ', ' over ').replaceAll(' bis ', ' to ').replaceAll(' hoch', ' high');
};
// Gemeinsame Tischteile der Pokerspiele mit Spiel-Kit (Five Card Draw und die PokerWorld-Varianten): Chips und Chip-Flüge am eigenen Tisch,
// Nachkauf zwischen zwei Händen und der eingetippte Betrag. Namen im Markup: data-<short>-pot, #<short>-amount, #<short>-raise.
window.PokerChips.forKit = ({ id, short, getKit, commands }) => { // danach einmal listen(kit): Eingaben gelten nur am sichtbaren Tisch
  const active = () => session?.game === id, root = () => document.querySelector('.kg-' + id);
  const chips = PokerChips.create({ getState: () => getKit().S, $: (s) => root()?.querySelector(s === '#pot' ? `[data-${short}-pot]` : s), $$: (s) => [...(root()?.querySelectorAll(s) || [])] });
  const hand = (S) => (S?.g?.street ? { hand: { no: S.g.no, street: S.g.street, done: S.phase === 'over', result: S.g.result } } : {});
  const gate = CardInteraction.gate(send, () => getKit().render(), () => active() && getKit().S.phase !== 'playing' && !commands.blocked(getKit().S));
  const turn = (S) => ({ revision: S.g.revision, handKey: S.g.handKey }); // Zugkennung: Der Server lehnt veraltete Aktionen ab
  let amount = '';
  socket.on('disconnect', () => { if (active()) gate.invalidate(); });
  function listen(kit) {
    kit.on(document, 'input', (e) => { if (e.target.id === short + '-amount') amount = e.target.value; });
    kit.on(document, 'submit', (e) => {
      if (e.target.id !== short + '-raise') return;
      e.preventDefault();
      commands.run('action', { ...turn(kit.S), type: 'raise', amount: Number(amount) });
    });
  }
  return {
    chipStack: chips.chipStack, turn, listen,
    get amount() { return amount; },
    get rebuying() { return gate.busy; },
    // Neuer Stand: Mit jeder Setzrunde beginnt der Betrag beim Mindestwert, die Einsätze fliegen in den Pot
    update(S, prev) {
      if (S.g?.legal && (!prev?.g?.legal || prev.g.street !== S.g.street)) amount = String(S.g.legal.minTo);
      chips.animateChips(hand(prev), hand(S));
    },
    rebuy(S) { if (!commands.blocked(S)) gate.run('rebuy').then((r) => { if (r.uncertain) toast(r.error, true); }); },
  };
};
