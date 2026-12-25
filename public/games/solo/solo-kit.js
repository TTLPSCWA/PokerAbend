// Oberfläche für Bauart B (Solo-Partyspiele: alle spielen gleichzeitig dieselbe Runde, aus demselben Seed) – aufgesetzt auf partyGame.
// Die Spiellogik (public/games/<spiel>/logic.js) wird als Modul nachgeladen und läuft hier genauso wie auf dem Server.
// Ein Spiel meldet sich mit soloGame({ … }) an:
//   id, name, intro, short, rules, terms (optional),
//   render(c) → HTML des Spielfelds, sig(c) → Kennung des Zustands (ändert sie sich, wird neu gezeichnet), tick(c) (optional, jedes Bild),
//   hint(c), question(c) → HTML (optional), onClick(el, c), onKey(e, c), timed (true: nach playMs wird mit payload(c) automatisch abgegeben),
//   payload(c) → Eingaben für den Server, form(c) → HTML der Eingabezeile (optional), formPayload(text, c) → Eingaben aus dem Textfeld,
//   solution(R, S) → HTML der Lösung in der Auflösung.
// c = { S, G, L (Logik-Modul), round, local (Zustand dieser Runde), t (ms seit Rundenbeginn auf der Serveruhr), canPlay, submit(payload), refresh() }
'use strict';

function soloGame(def) {
  let L = null, loading = false, key = '', local = {}, round = null, submitted = false, raf = 0;
  let unsure = null; // Stand, bei dem die Verbindung während des Abgebens abriss. Erst der nächste zeigt, ob es angekommen ist
  const ensureLogic = () => {
    if (L || loading) return;
    loading = true;
    import(`/games/${def.id}/logic.js`).then((m) => { L = m; kit?.render?.(); }).catch(() => { loading = false; });
  };

  function ctxOf(S) {
    const G = S.g;
    const k = `${S.roundNo}:${G?.q}`;
    if (k !== key) { key = k; local = {}; round = null; submitted = false; }
    ensureLogic();
    if (!round && L && G?.seed) round = L.makeRound(G.seed, G.level, { ...G.options, playMs: G.playMs });
    const c = {
      S, G, L, round, local, t: G ? gameNow(S) - G.t0 : 0,
      canPlay: !!(!S.gamePaused && G && G.stage === 'write' && G.canAnswer && G.mine === null && !submitted && S !== unsure),
      submitted: submitted || (G?.mine ?? null) !== null,
      submit,
      refresh: () => refresh(c),
    };
    return c;
  }
  /** auto: am Ende der Spielzeit von selbst. Lehnt der Server das ab, wartet es auf den nächsten Stand, statt es mit jedem Bild zu wiederholen. */
  async function submit(payload, auto = false) {
    if (kit.S?.gamePaused) return;
    if (submitted) return;
    submitted = true;
    const r = await (parked ? attempt : send)('solo', { payload }); // auf der Startseite ohne Meldung
    if (r?.ok) { if (!parked) sfx?.('chips'); return; }
    submitted = false; // die Meldung zeigt send()
    if (r?.lost || auto) unsure = kit.S;
  }
  function refresh(c) {
    const area = $('#so-area');
    if (!area || !c.round) return;
    const sg = def.sig(c);
    if (area.dataset.sig !== sg) { area.dataset.sig = sg; area.innerHTML = def.render(c); }
  }
  // Wer während der Spielzeit auf die Startseite geht, kann weiterspielen, wenn er rechtzeitig zurück ist. Sonst gibt ein Spiel mit Zeitfenster
  // seinen Stand am Ende auch von dort ab, statt null Punkte zu zählen. So lange bleibt der Platz besetzt (parkRoom in core.js).
  let handedIn = null;
  const awaited = (S) => !!(S && !S.gamePaused && session?.game === def.id && S.g?.stage === 'write') && (!parked || def.timed && (submitted ? !!handedIn : ctxOf(S).canPlay));
  function loop() {
    raf = 0;
    const S = kit?.S;
    if (document.hidden) return;
    if (!awaited(S)) { handedIn?.(); handedIn = null; return; }
    const c = ctxOf(S);
    if (c.round && c.canPlay) {
      refresh(c);
      if (def.timed && c.t >= c.G.playMs && socket.connected) submit(def.payload(c), true).then(() => { handedIn?.(); handedIn = null; });
    }
    raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !raf) raf = requestAnimationFrame(loop); });

  const kit = partyGame({
    id: def.id, name: def.name, intro: def.intro, short: def.short, rules: def.rules,
    terms: { unit: 'Runde', write: 'Spielen', waitWrite: 'spielt …', ...def.terms },
    hint(S) {
      const c = ctxOf(S);
      if (c.submitted) return I18n.content('Abgegeben – die anderen spielen noch', 'Submitted – the others are still playing');
      return c.round ? def.hint(c) : I18n.content('Einen Moment …', 'One moment …');
    },
    question: (S) => (def.question ? def.question(ctxOf(S)) : ''),
    board(S) {
      const c = ctxOf(S);
      if (!c.round) return I18n.html('<div class="so-wait" role="status">Die Runde wird vorbereitet …</div>');
      if (c.submitted) return I18n.html`<div class="so-wait" role="status"><p>${S.g.mine ? I18n.html`Deine Wertung: <b>${S.g.mine.pts}</b> Punkte` : I18n.content('Abgegeben.', 'Submitted.')}</p><p class="hint">Die Ergebnisse siehst du, sobald alle fertig sind oder die Zeit abläuft.</p></div>`;
      if (!c.G.canAnswer) return I18n.html('<div class="so-wait" role="status"><p>Du schaust zu.</p></div>');
      return `<div id="so-area" class="so-area so-${def.id}" data-sig="${esc(def.sig(c))}">${def.render(c)}</div>`;
    },
    writeForm(S) { const c = ctxOf(S); return def.form && c.round && c.canPlay ? def.form(c) : ''; },
    dockState: (S) => `${S.g?.mine ? 1 : 0}|${submitted ? 1 : 0}|${round ? 1 : 0}`,
    submit(kind, text) { const c = ctxOf(kit.S); const p = def.formPayload?.(text, c); if (p === null || p === undefined) { toast(I18n.content('Das habe ich nicht verstanden', 'I did not understand that'), true); return Promise.resolve(null); } return submit(p).then(() => ({ ok: true })); },
    reveal(S) {
      const R = S.g.reveal;
      const rows = R.results.map((r) => `<li class="${r.pts ? 'win' : ''} ${r.id === S.you?.id ? 'me' : ''}">${pkAvatar(S, r.id)}<span class="nm">${esc(pkName(S, r.id))}${r.id === S.you?.id ? I18n.html(' <small>(du)</small>') : ''}</span>
        <span class="val"><small>${esc(messageText({ text: r.detail, m: r.m }))}</small></span><span class="pts pk-pts">${r.pts ? `+${r.pts}` : '0'}</span></li>`).join('');
      return `${def.solution ? def.solution(R.solution, S) : ''}<ol class="sm-rank so-rank">${rows}</ol>`;
    },
    onClick(el, S, e) { const c = ctxOf(S); if (c.round) def.onClick?.(el, c, e); },
    afterRender(S) {
      if (!S.gamePaused && S.g?.stage === 'write' && !raf) raf = requestAnimationFrame(loop);
    },
    onHide: () => (def.timed && awaited(kit.S) && ctxOf(kit.S).canPlay ? new Promise((resolve) => { handedIn = resolve; }) : undefined),
  });
  kit.on(document, 'keydown', (e) => {
    const S = kit.S;
    if (!S || S.gamePaused || !def.onKey || e.target.closest?.('input, textarea, select')) return;
    const c = ctxOf(S);
    if (!c.round || !c.canPlay) return;
    if (!e.repeat) def.onKey(e, c); // Jede Eingabe zählt, eine gehaltene Taste wäre ein Fehler nach dem anderen
    else if (e.key.startsWith('Arrow')) e.preventDefault();
  });
  return Object.assign(kit, { ctx: () => ctxOf(kit.S) });
}
