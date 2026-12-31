// Sortierstation im Browser (Regeln, Prüfung und Wertung: public/games/sortierstation/logic.js). Das vorderste Ding auf dem Band in die richtige Kiste tippen.
'use strict';
{
  // Verpackte Ware von oben: Hutschachtel, Paket, Dreieckschachtel. Dunkle Kante rechts unten, Klebeband quer.
  const SHAPES = [
    (fill) => `<circle cx="20" cy="20" r="16" fill="${fill}"/><path d="M31.3 8.7A16 16 0 0 1 8.7 31.3 18 18 0 0 0 31.3 8.7z" fill="#0004"/><path d="M4.5 16h31v4h-31z" fill="#fff9"/>`,
    (fill) => `<rect x="5" y="5" width="30" height="30" rx="2" fill="${fill}"/><path d="M31 5h4v30H5v-4h26z" fill="#0004"/><path d="M16 5h4v26h-4z" fill="#fff9"/>`,
    (fill) => `<path d="M20 4 37 35H3z" fill="${fill}"/><path d="M20 4 37 35H3l2.2-4H30z" fill="#0004"/><path d="M12.6 17.5h14.8l1.6 3H11z" fill="#fff9"/>`,
  ];
  // letter: Anfangsbuchstabe der Farbe, solange „Farbsymbole“ in den Einstellungen an ist
  const shape = (n, fill, letter = '') => `<svg viewBox="0 0 40 40" aria-hidden="true">${SHAPES[n](fill)}${letter ? `<text class="ss-mark" x="20" y="${n === 2 ? 30 : 25.5}">${letter}</text>` : ''}</svg>`;
  soloGame({
    id: 'sortierstation',
    name: 'Sortierstation',
    terms: { waitWrite: 'sortiert …' },
    intro: [
      ['Ziel', 'Auf dem Band kommen Dinge an. Sortier jedes in die richtige Kiste, bevor es vorbeifährt.'],
      ['Regel', 'Oben steht, wonach sortiert wird: nach Farbe oder nach Form.'],
      ['Tempo', 'Das Band wird schneller. Richtige Treffer geben Punkte, falsche kosten welche.'],
    ],
    short: [
      'Ein Förderband bringt Dinge heran – für alle in derselben Reihenfolge.',
      'Oben steht die Regel (Farbe oder Form): Tipp das vorderste Ding in die passende Kiste.',
      'Richtig +10, falsch −5, verpasst 0. Das Band wird schneller.',
    ],
    rules: I18n.html`<p>Ein Förderband bringt Dinge mit Farbe und Form heran. Alle sehen dieselbe Reihenfolge.</p>
      <ul>
        <li>Die <b>Regel</b> steht oben: Sortiere nach <b>Farbe</b> oder nach <b>Form</b>. Tipp die passende Kiste (am Computer die Tasten 1, 2, 3).</li>
        <li>Es zählt immer das <b>vorderste</b> Ding. Wartest du zu lange, fährt es vorbei und zählt als verpasst.</li>
        <li><b>Punkte:</b> richtig +10, falsch −5 (nie unter 0), verpasst 0. Das Band wird schneller.</li>
        <li>Nach der Zeit schickt dein Gerät alle Entscheidungen mit Zeitpunkt, und der Server prüft sie.</li>
        <li>Hausregeln: Die Regel wechselt in der Mitte (Farbe, dann Form), ohne Minuspunkte.</li>
      </ul>`,
    timed: true,
    front(c) {
      const done = new Set((c.local.decisions || []).map((d) => d.i));
      return c.round.items.find((it) => !done.has(it.i) && it.t <= c.t && c.t <= it.t + it.life) || null;
    },
    sig(c) { return `${Math.floor(c.t / 80)}|${(c.local.decisions || []).length}`; },
    render(c) {
      const it = this.front(c);
      const rule = c.L.ruleAt(c.round, it ? it.t : c.t);
      const dec = c.local.decisions || [];
      const ev = c.L.evaluate(c.round, dec, { noPenalty: !!c.S.settings.noPenalty });
      const left = Math.max(0, Math.ceil((c.round.playMs - c.t) / 1000));
      const boxes = [...Array(c.round.boxes).keys()].map((b) => {
        const label = I18n.t(rule === 0 ? c.L.COLORS[b].name : c.L.SHAPES[b].name);
        const icon = rule === 0 ? `<span class="ss-sw" style="background:${c.L.COLORS[b].css}"></span>` : shape(b, '#5f6b74');
        return I18n.html`<button type="button" class="ss-box" data-g="ss-box" data-b="${b}" aria-label="${label}, Taste ${b + 1}">${icon}<small>${label} <kbd>${b + 1}</kbd></small></button>`;
      }).join('');
      const color = it && I18n.t(c.L.COLORS[it.color].name), form = it && I18n.t(c.L.SHAPES[it.shape].name);
      if (it && c.local.said !== it.i) { c.local.said = it.i; announce(rule === 0 ? color : form); } // das Band zeichnet sich laufend neu, ein eigener Meldebereich darin bliebe stumm
      // Das Ding fährt in seiner Zeit einmal über das Band. Der Versatz hält die Fahrt über jedes Neuzeichnen, ohne Bewegung steht es in der Mitte.
      const item = it ? `<div class="ss-run" style="animation-duration:${it.life}ms;animation-delay:${Math.round(it.t - c.t)}ms"><div class="ss-item">${shape(it.shape, c.L.COLORS[it.color].css, rule === 0 ? color[0] : '')}</div></div>
        <div class="so-bar"><i style="width:${Math.max(0, 100 - ((c.t - it.t) / it.life) * 100)}%"></i></div>` : '<div class="ss-item empty">…</div>';
      const W = WorldKit, t = W.t;
      return `<div class="wk-stage ss-wrap ss-stage">${W.head({ eyebrow: t('Versandstation', 'Dispatch station'), title: `${t('Sortiere nach', 'Sort by')} ${I18n.t(c.L.ruleName(rule))}`, chips: [W.chip('★', `${I18n.count(ev.pts, 'Punkte', 'point|points')}`, 'good'), W.chip('⏱', `${left} s`, left <= 5 ? 'warn' : '')] })}
        <div class="ss-rulebar" aria-hidden="true"><span>${t('Regel', 'Rule')}: <b>${I18n.t(c.L.ruleName(rule))}</b></span></div><div class="ss-belt">${item}</div><div class="ss-boxes so-btns" style="--n:${c.round.boxes}">${boxes}</div></div>`;
    },
    hint: () => I18n.t('Tipp das vorderste Ding in die richtige Kiste'),
    choose(c, b) {
      const it = this.front(c);
      if (!it || b >= c.round.boxes) return;
      (c.local.decisions ||= []).push({ i: it.i, b, t: Math.round(c.t) });
      c.refresh();
    },
    onClick(el, c) { if (el.dataset.g === 'ss-box') this.choose(c, Number(el.dataset.b)); },
    onKey(e, c) { const b = { 1: 0, 2: 1, 3: 2 }[e.key]; if (b !== undefined) { e.preventDefault(); this.choose(c, b); } },
    payload: (c) => ({ decisions: c.local.decisions || [] }),
    solution: (sol) => I18n.html`<div class="sm-answer" role="status"><small>Die Runde begann mit der Regel</small><b>${uiText(sol.rule)}</b></div>`,
  });
}
