// Zahlenzoo im Browser (Regeln und Wertung: public/games/zahlenzoo/logic.js). Tiere kommen ins Bild und gehen wieder – dann die Zahl zur Frage eintippen.
'use strict';
{
  // Fünf eigene Tiere von vorn, Zeichenfeld 48 × 52. Schlüssel wie ANIMALS in logic.js.
  const augen = (x, y, r = 1.9) => `<g fill="#22252a"><circle cx="${24 - x}" cy="${y}" r="${r}"/><circle cx="${24 + x}" cy="${y}" r="${r}"/></g>`;
  const PICS = {
    katze: `<path d="M35 47c11 0 11-13 6-19" fill="none" stroke="#b5651f" stroke-width="4.5" stroke-linecap="round"/><path d="M11 51c0-15 5-21 13-21s13 6 13 21z" fill="#d57f2c"/><path d="M17 51c0-9 3-13 7-13s7 4 7 13z" fill="#f6e3c3"/><path d="M8 2l12 7L9 20zM40 2 28 9l11 11z" fill="#b5651f"/><ellipse cx="24" cy="19" rx="16" ry="13" fill="#e8953f"/><path d="M24 6v7M18.5 7l1 5M29.5 7l-1 5" stroke="#b5651f" stroke-width="2.2" stroke-linecap="round"/>${augen(6.5, 18)}<path d="M22 22.5h4L24 25z" fill="#b5474a"/><path d="M14 23 5 21M14 25l-8 2M34 23l9-2M34 25l8 2" stroke="#7a4218" stroke-width="1.2" stroke-linecap="round"/>`,
    hund: `<path d="M36 44c7-1 9-7 8-13" fill="none" stroke="#7d4f2c" stroke-width="5" stroke-linecap="round"/><path d="M11 51c0-15 5-21 13-21s13 6 13 21z" fill="#a8713f"/><path d="M17 51c0-9 3-13 7-13s7 4 7 13z" fill="#f1e2c8"/><ellipse cx="24" cy="18" rx="14" ry="15" fill="#b98250"/><path d="M12 6C3 7 2 19 6 27c6 2 8-8 8-17zM36 6c9 1 10 13 6 21-6 2-8-8-8-17z" fill="#6b4023"/><ellipse cx="24" cy="24" rx="8" ry="7" fill="#f1e2c8"/>${augen(6, 16)}<ellipse cx="24" cy="21" rx="3.4" ry="2.5" fill="#22252a"/><path d="M21.5 27h5v3.5a2.5 2.5 0 0 1-5 0z" fill="#d9666a"/>`,
    hase: `<circle cx="37" cy="45" r="5" fill="#fbf7ee"/><path d="M12 51c0-14 5-19 12-19s12 5 12 19z" fill="#94908f"/><path d="M17 51c0-8 3-11 7-11s7 3 7 11z" fill="#f4efe6"/><path d="M19 17C9 14 9-1 14 0s8 9 8 16zM29 17c10-3 10-18 5-17s-8 9-8 16z" fill="#a9a5a3"/><path d="M18 13c-4-2-5-10-3-10s4 5 4 9zM30 13c4-2 5-10 3-10s-4 5-4 9z" fill="#e3a593"/><ellipse cx="24" cy="23" rx="13" ry="11" fill="#b5b1af"/>${augen(6, 21)}<path d="M22 25h4l-2 2.3z" fill="#b5474a"/><path d="M22 28h4v4h-4z" fill="#fff"/><path d="M24 28v4" stroke="#a9a5a3" stroke-width=".8"/>`,
    frosch: `<path d="M2 50c1-11 6-16 13-14v14zM46 50c-1-11-6-16-13-14v14z" fill="#35702f"/><path d="M8 34c0-12 7-18 16-18s16 6 16 18c0 11-6 17-16 17S8 45 8 34z" fill="#4f9a48"/><ellipse cx="24" cy="43" rx="10" ry="7" fill="#e6e7a8"/><circle cx="14" cy="15" r="7.5" fill="#4f9a48"/><circle cx="34" cy="15" r="7.5" fill="#4f9a48"/><circle cx="14" cy="14.5" r="5" fill="#fbf7e6"/><circle cx="34" cy="14.5" r="5" fill="#fbf7e6"/>${augen(9.5, 15, 2.5)}<path d="M14 29c5 5 15 5 20 0" fill="none" stroke="#23501f" stroke-width="2.2" stroke-linecap="round"/>`,
    maus: `<path d="M34 48c10 2 13-5 8-9" fill="none" stroke="#d99a90" stroke-width="3" stroke-linecap="round"/><path d="M13 51c0-13 4-18 11-18s11 5 11 18z" fill="#6f7480"/><path d="M18 51c0-7 2-10 6-10s6 3 6 10z" fill="#d5d8dc"/><circle cx="11" cy="15" r="9.5" fill="#6f7480"/><circle cx="37" cy="15" r="9.5" fill="#6f7480"/><circle cx="11" cy="15" r="6" fill="#e3a593"/><circle cx="37" cy="15" r="6" fill="#e3a593"/><path d="M12 22c0-8 5-12 12-12s12 4 12 12c0 6-7 13-12 13s-12-7-12-13z" fill="#8a8f9b"/>${augen(5, 22)}<circle cx="24" cy="32" r="2.8" fill="#d9666a"/><path d="M17 30l-9 1M17 32l-8 4M31 30l9 1M31 32l8 4" stroke="#4c505a" stroke-width="1.1" stroke-linecap="round"/>`,
  };
  const pic = (id, neu) => `<i class="${neu ? 'is-new' : ''}"><svg viewBox="0 0 48 52" aria-hidden="true" focusable="false">${PICS[id]}</svg></i>`;
  // Geschlossenes Gehegetor nach dem Zeigen. Es sagt nichts darüber, wie viele Tiere dahinter sind.
  const GATE = `<svg class="zz-gate" viewBox="0 0 520 240" preserveAspectRatio="none" aria-hidden="true" focusable="false"><rect width="520" height="240" fill="#5b3a20"/>${Array.from({ length: 13 }, (_, i) => `<rect x="${i * 40 + 1}" width="38" height="240" fill="${['#a86f3e', '#9a6436', '#b27a48'][i % 3]}"/><rect x="${i * 40 + 31}" width="8" height="240" fill="#7d4f2a"/>`).join('')}<path d="M0 26h520v26H0zM0 188h520v26H0z" fill="#8a5a30"/><path d="M0 46h520v6H0zM0 208h520v6H0z" fill="#5b3a20"/><path d="M8 188 480 52h34L42 188z" fill="#8a5a30"/></svg>`;
  const animal = {Katzen:'cats',Hunde:'dogs',Hasen:'rabbits',Frösche:'frogs',Mäuse:'mice'};
  // These sentences come exclusively from this game's fixed question generator.
  // Do not apply this formatter to player names, chat or custom questions.
  const questionText = text => I18n.language !== 'en' ? text : text
    .replace(/^Wie viele (Katzen|Hunde|Hasen|Frösche|Mäuse) sind am Ende noch im Bild\?$/,(_,a)=>`How many ${animal[a]} remain at the end?`)
    .replace(/^Wie viele (Katzen|Hunde|Hasen|Frösche|Mäuse) mehr als (Katzen|Hunde|Hasen|Frösche|Mäuse) sind am Ende im Bild\?$/,(_,a,b)=>`How many more ${animal[a]} than ${animal[b]} remain at the end?`)
    .replace(/^Wie viele (Katzen|Hunde|Hasen|Frösche|Mäuse) und (Katzen|Hunde|Hasen|Frösche|Mäuse) zusammen sind insgesamt hereingekommen\?$/,(_,a,b)=>`How many ${animal[a]} and ${animal[b]} entered in total?`);
  soloGame({
    id: 'zahlenzoo',
    name: 'Zahlenzoo',
    intro: [
      ['Ziel', 'Tiere huschen ins Bild und wieder hinaus. Beantworte die Frage dazu mit einer Zahl – richtig und schnell gibt die meisten Punkte.'],
      ['Alle gleichzeitig', 'Alle sehen dasselbe und tippen ihre Antwort ein. Wer fertig ist, wartet auf die anderen.'],
      ['Schwerer', 'Von Runde zu Runde kommen mehr Tiere, und die Fragen werden kniffliger (Unterschied, Summe).'],
    ],
    short: [
      'Alle sehen denselben Ablauf: Tiere laufen ins Bild und wieder hinaus.',
      'Gefragt wird eine Zahl, zum Beispiel wie viele Katzen am Ende noch da sind oder wie viele Hunde und Hasen zusammen hereingekommen sind.',
      'Richtig gibt 100 Punkte, dazu bis zu 50 für Tempo.',
      'Mehrere Runden, die Schwierigkeit steigt.',
    ],
    rules: I18n.html`<p>Pro Runde laufen Tiere ins Bild und manche wieder hinaus – für alle in derselben Reihenfolge.</p>
      <ul>
        <li>Danach (oder schon währenddessen) gibst du die Zahl zur <b>Frage</b> ein, z. B. „Wie viele Katzen sind am Ende noch im Bild?“.</li>
        <li><b>Punkte:</b> richtig 100, dazu bis zu 50 für Tempo (ein Punkt weniger je Sekunde). Falsch oder keine Antwort: 0.</li>
        <li>Von Runde zu Runde kommen mehr Tiere und Tierarten dazu; Fragen nach dem Unterschied oder der Summe kommen ab Runde 2.</li>
        <li>Hausregeln: nur Zählen ohne Rechnen, ohne Zeitbonus (Host-Menü).</li>
        <li>Die Runde geht zu Ende, wenn alle abgegeben haben oder die Zeit abläuft.</li>
      </ul>`,
    timed: false,
    // Neu gezeichnet wird nur, wenn ein Tier kommt oder geht oder die Sekunde wechselt. Sonst hüpften alle Tiere dauernd.
    sig(c) { return c.t < c.round.durationMs + 500 ? `run:${Object.values(c.L.visibleAt(c.round, c.t)).join('.')}:${Math.ceil((c.round.durationMs - c.t) / 1000)}` : 'end'; },
    render(c) {
      const t = c.t;
      if (t >= c.round.durationMs + 500) return `<div class="wk-stage zz-stage"><div class="zz-over" role="status">${GATE}${I18n.html('<p><b>Vorbei!</b><span>Jetzt zählen und rechnen …</span></p>')}</div></div>`;
      const counts = c.L.visibleAt(c.round, t), before = c.local.seen || {};
      const rows = c.round.types.map((id) => { const a = c.L.ANIMALS.find((x) => x.id === id); return `<div class="zz-row" aria-label="${esc(I18n.language === 'en' ? animal[a.many] : a.many)}"><span class="zz-name" aria-hidden="true">${esc(I18n.language === 'en' ? animal[a.many] : a.many)}</span><span class="zz-icons">${Array.from({ length: Math.max(0, counts[id]) }, (_, k) => pic(id, k >= (before[id] || 0))).join('')}</span></div>`; }).join('');
      c.local.seen = counts;
      const W = WorldKit, tt = W.t, left = Math.max(0, Math.ceil((c.round.durationMs - t) / 1000));
      return I18n.html`<div class="wk-stage zz-stage">${W.head({ eyebrow: tt('Tierpark', 'Zoo'), title: tt('Schau genau hin', 'Look closely'), chips: [W.chip('⏱', `${left} s`, left <= 3 ? 'warn' : ''), W.chip('🐾', `${c.round.types.length} ${tt('Tierarten', 'animal kinds')}`)] })}<div class="zz-scene" role="img" aria-label="Tiere im Bild">${rows}</div></div>`;
    },
    question: (c) => (c.round ? `<div class="pk-q"><h2>${esc(questionText(c.round.question.text))}</h2></div>` : ''),
    hint: () => I18n.t('Schau genau hin und tipp die Zahl ein, sobald du sie weißt'),
    form: () => pkForm({ kind: 'answer', label: I18n.t('Deine Antwort als Zahl'), placeholder: I18n.t('Deine Zahl'), inputmode: 'numeric', max: 4, button: I18n.t('Antworten') }),
    formPayload(text) { const n = Number(String(text).replace(',', '.')); return Number.isFinite(n) ? { answer: n } : null; },
    solution: (sol) => I18n.html`<div class="sm-answer" role="status"><small>Richtig ist</small><b>${sol.answer}</b><span>${esc(questionText(sol.question))}</span></div>`,
  });
}
