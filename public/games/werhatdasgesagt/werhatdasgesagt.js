// Wer hat das gesagt? im Browser (Regeln: games/werhatdasgesagt/room.js). Anonym antworten, dann pro Antwort den Autor aus der Spielerliste tippen.
// Alle Texte der Mitspieler laufen durch esc() – nie als HTML.
'use strict';
{
  // Kleine Zeichen in den Zustandsmarken, Strich in Schriftfarbe
  const ico = (d) => `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg> `;
  // Schale mit gleichen, namenlosen Zetteln: einer je fertiger Person, die Zahl steht auch im Fortschritt darüber
  const NOTES = [[62, 40, -18], [104, 34, 12], [142, 42, 24], [84, 56, 8], [124, 58, -14], [48, 58, 30], [156, 60, -28], [102, 48, -40]];
  const bowl = (n) => `<svg class="wh-bowl" viewBox="0 0 204 108" aria-hidden="true"><path d="M34 74q0 26 78 30 74 0 88-26z" fill="#000" opacity=".28"/><path d="M8 46a94 34 0 0 0 188 0c0 34-40 56-94 56S8 80 8 46z" fill="#35767a"/><path d="M130 77c34-5 62-16 66-31 0 34-40 56-88 56 20-6 28-14 22-25z" fill="#24565a"/><ellipse cx="102" cy="46" rx="94" ry="34" fill="#8fc0bc"/><ellipse cx="102" cy="48" rx="83" ry="27" fill="#24565a"/>${NOTES.slice(0, n).map(([x, y, w]) => `<g transform="translate(${x} ${y}) rotate(${w})"><path d="M-19-12h38v26h-38z" fill="#000" opacity=".25"/><path d="M-21-15h38v26h-38z" fill="#f4ead2"/><path d="M-2-15h19v26H-2z" fill="#d9c69c"/></g>`).join('')}</svg>`;
  const who = (S, id) => `<span class="wh-who">${pkAvatar(S, id)}<b>${esc(pkName(S, id))}</b></span>`;

  partyGame({
    id: 'werhatdasgesagt',
    name: 'Wer hat das gesagt?',
    terms: { unit: 'Frage', write: 'Antworten', vote: 'Raten', waitWrite: 'schreibt …', waitVote: 'rät …', step: 'Antwort' },
    intro: [
      ['Anonym antworten', 'Jede Runde kommt eine persönliche, lockere Frage. Alle antworten gleichzeitig – ohne Namen.'],
      ['Raten', 'Danach wird jede Antwort einzeln gezeigt. Alle außer dem Autor tippen, von wem sie stammt.'],
      ['Punkte', 'Richtig getippt: +100. Wer gut getarnt war, bekommt +50 für jeden, der falsch getippt hat.'],
    ],
    short: [
      'Alle beantworten dieselbe persönliche Frage anonym.',
      'Dann wird jede Antwort einzeln gezeigt – tipp den Autor in der Spielerliste an.',
      'Richtig getippt: +100. Der Autor bekommt +50 für jeden Fehltipp.',
      'Der Autor selbst rät bei seiner Antwort nicht mit.',
    ],
    hint(S) {
      const G = S.g;
      if (G.stage === 'write') return !G.canWrite ? I18n.t('Du schaust zu – die Spieler antworten gerade') : G.mine === null ? I18n.t('Antworte ehrlich – die anderen müssen dich erraten') : I18n.t('Deine Antwort steht – du kannst sie bis zum Ende der Zeit noch ändern');
      if (G.mine) return I18n.t('Das ist deine Antwort – bleib ruhig und lass die anderen raten');
      if (!G.canGuess) return I18n.t('Du schaust zu – die anderen raten');
      return G.myGuess ? I18n.t('Dein Tipp steht – du kannst ihn ändern, bis alle fertig sind') : I18n.t('Tipp den Mitspieler an, der das geschrieben hat');
    },
    question(S) { return `<div class="pk-q"><h2>${esc(I18n.content(S.g.prompt, S.g.promptEn))}</h2></div>`; },
    board(S) {
      const G = S.g, W = WorldKit, t = W.t;
      if (G.stage === 'write') {
        const state = G.mine !== null ? W.chip('', ico('M3 8.5 6.5 12 13 4.5') + t('Antwort abgegeben', 'Answer submitted'), 'good') : G.canWrite ? W.chip('', ico('M3 13l1-3.5 7-7 2.5 2.5-7 7z') + t('Noch nicht geantwortet', 'Not answered yet'), 'warn') : W.chip('', ico('M1.5 8Q8 1.5 14.5 8 8 14.5 1.5 8zM8 7v2') + t('Du schaust zu', 'You are watching'));
        return I18n.html`<div class="pk-wait"><div class="wk-chips wh-state">${state}</div>${G.mine !== null ? I18n.html`<p class="pk-mine">Deine Antwort: <b>${esc(G.mine)}</b></p>` : ''}
          <p>Die Antworten werden gleich einzeln gezeigt – ohne Namen.</p>${bowl(S.players.filter((p) => p.inRound && p.ready).length)}</div>`;
      }
      const grid = G.canGuess ? I18n.html`<div class="wh-grid" role="group" aria-label="Wer hat das geschrieben?">${G.candidates.map((id) => {
        const on = G.myGuess === id;
        return `<button type="button" class="wh-pick${on ? ' on' : ''}" data-g="wh-guess" data-id="${esc(id)}" aria-pressed="${on}">${pkAvatar(S, id)}<span>${esc(pkName(S, id))}</span>${on ? I18n.html('<small>✓ dein Tipp</small>') : ''}</button>`;
      }).join('')}</div>` : `<p class="pk-mine">${G.mine ? I18n.t('Das ist deine Antwort – du rätst hier nicht mit.') : I18n.t('Du schaust zu.')}</p>`;
      const chips = [G.canGuess ? (G.myGuess ? W.chip('', ico('M3 8.5 6.5 12 13 4.5') + t('Tipp gesetzt', 'Guess set'), 'good') : W.chip('', ico('M5.5 6a2.5 2.5 0 1 1 3.4 2.3Q8 8.7 8 10M8 13v.1') + t('Noch kein Tipp', 'No guess yet'), 'warn')) : G.mine ? W.chip('', ico('M3.5 7.5h9v6h-9zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5') + t('Deine Antwort – Autor verborgen', 'Your answer – author hidden')) : W.chip('', ico('M1.5 8Q8 1.5 14.5 8 8 14.5 1.5 8zM8 7v2') + t('Du schaust zu', 'You are watching'))];
      const nothing = G.text === '(keine Antwort)';
      return `<div class="wk-stage wh-stage">${W.head({ eyebrow: t('Anonyme Antwort', 'Anonymous answer'), title: t('Wer hat das geschrieben?', 'Who wrote this?'), chips })}<blockquote class="wh-answer ${nothing ? 'empty' : ''}"><span class="wh-seal" aria-hidden="true">?</span><p>${nothing ? I18n.t(G.text) : esc(G.text)}</p></blockquote>${grid}</div>`;
    },
    writeForm(S) {
      const G = S.g;
      if (!G.canWrite) return '';
      return pkForm({ kind: 'answer', label: I18n.t('Deine Antwort'), placeholder: I18n.t('Deine Antwort'), value: G.mine || '', max: 120, counter: true, button: G.mine === null ? I18n.t('Senden') : I18n.t('Ändern') });
    },
    dockState: (S) => `${S.g?.mine ?? ''}|${S.g?.step ?? ''}|${S.g?.myGuess ?? ''}`,
    submit: (kind, text) => send('answer', { text }),
    reveal(S) {
      const G = S.g;
      const rows = (G.results || []).map((r) => I18n.html`<article class="wh-card">
          <blockquote><p>${r.text ? esc(r.text) : I18n.html('<i>(keine Antwort)</i>')}</p></blockquote>
          <p class="wh-author">Geschrieben von ${who(S, r.author)}</p>
          <ul class="wh-guesses" aria-label="Tipps">${r.guesses.map((g) => `<li class="${g.right ? 'right' : 'wrong'}${g.spectator ? ' spec' : ''}">${pkAvatar(S, g.voter)}<span>${esc(pkName(S, g.voter))}</span>
            <small>${g.right ? I18n.t('✓ richtig, +100') : I18n.html`✗ tippte ${esc(pkName(S, g.target))}`}${g.spectator ? ` (${I18n.t('Zuschauer')})` : ''}</small></li>`).join('') || I18n.html('<li class="spec"><small>Niemand hat getippt</small></li>')}</ul>
          ${r.disguise ? I18n.html`<p class="wh-disguise">Gut getarnt: <b>+${r.disguise}</b> für ${esc(pkName(S, r.author))}</p>` : ''}</article>`).join('');
      const gains = Object.entries(G.gains || {}).sort((a, b) => b[1] - a[1]);
      return `${rows || I18n.html('<p class="hint">Diesmal hat niemand geantwortet.</p>')}
        ${gains.length ? I18n.html`<section class="sl-gains"><h3>Punkte dieser Frage</h3><ol>${gains.map(([id, n]) => `<li>${pkAvatar(S, id)}<b>${esc(pkName(S, id))}</b><span class="pk-pts">+${n}</span></li>`).join('')}</ol></section>` : ''}`;
    },
    onClick(el) { if (el.dataset.g === 'wh-guess') send('guess', { target: el.dataset.id }); },
    custom: {
      title: 'Eigene Fragen für diesen Abend', noun: 'Frage', plural: 'Fragen',
      help: 'Eine Frage pro Zeile, mindestens 5 Zeichen. Mit der Hausregel „Nur Fragen aus der eigenen Liste des Hosts“ spielt ihr nur diese. Bis zu 100 Fragen.',
      example: 'Was war das schlechteste Geschenk, das du je bekommen hast?',
    },
    rules: I18n.html`<p>Jede Runde kommt eine lockere, persönliche Frage. Alle beantworten sie gleichzeitig und anonym.</p>
      <ul>
        <li><b>Antworten:</b> höchstens 120 Zeichen. Die Antworten der anderen siehst du erst beim Raten.</li>
        <li><b>Raten:</b> Jede Antwort kommt einzeln. Alle außer dem Autor tippen in der Spielerliste, von wem sie stammt. Du kannst deinen Tipp ändern, bis alle fertig sind.</li>
        <li><b>Punkte:</b> Richtig getippt +100. Der Autor bekommt +50 für jeden, der falsch getippt hat – gut getarnt!</li>
        <li><b>Auflösung:</b> Am Ende der Frage siehst du, wer was geschrieben und wer wie getippt hat.</li>
        <li>Wer nichts schreibt, hält niemanden auf, und für „keine Antwort“ wird nicht geraten. Wer offline ist, wird nicht abgewartet.</li>
        <li>Zuschauer dürfen auf Wunsch des Hosts mit raten – ohne Punkte und ohne Wirkung auf die Autoren.</li>
        <li><b>Hausregel:</b> „Nur Fragen aus der eigenen Liste des Hosts“ (Host-Menü, eine Frage pro Zeile).</li>
      </ul>`,
  });
}
