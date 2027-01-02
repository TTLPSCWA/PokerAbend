// Kniffel im Browser (Regeln: games/kniffel/room.js). Würfel antippen = liegen lassen, Feld in der eigenen Spalte antippen = eintragen.
'use strict';
{
  const UPPER = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
  const LOWER = ['threeKind', 'fourKind', 'fullHouse', 'smallStraight', 'largeStraight', 'kniffel', 'chance'];
  const { tx, nameOf } = BacklogKit;
  // Name und Kurzregel je Feld, jeweils deutsch und englisch
  const NAME = {
    ones: ['Einser', 'Ones'], twos: ['Zweier', 'Twos'], threes: ['Dreier', 'Threes'], fours: ['Vierer', 'Fours'], fives: ['Fünfer', 'Fives'], sixes: ['Sechser', 'Sixes'],
    threeKind: ['Dreierpasch', 'Three of a kind'], fourKind: ['Viererpasch', 'Four of a kind'], fullHouse: ['Full House', 'Full house'],
    smallStraight: ['Kleine Straße', 'Small straight'], largeStraight: ['Große Straße', 'Large straight'], kniffel: ['Kniffel', 'Five of a kind'], chance: ['Chance', 'Chance'],
  };
  const HINT = {
    ones: ['nur Einser zählen', 'count only ones'], twos: ['nur Zweier', 'only twos'], threes: ['nur Dreier', 'only threes'], fours: ['nur Vierer', 'only fours'], fives: ['nur Fünfer', 'only fives'], sixes: ['nur Sechser', 'only sixes'],
    threeKind: ['3 gleiche: alle Augen', '3 alike: all dice'], fourKind: ['4 gleiche: alle Augen', '4 alike: all dice'], fullHouse: ['3 + 2 gleiche: 25', '3 + 2 alike: 25'],
    smallStraight: ['4 in Folge: 30', '4 in sequence: 30'], largeStraight: ['5 in Folge: 40', '5 in sequence: 40'], kniffel: ['5 gleiche: 50', '5 alike: 50'], chance: ['alle Augen', 'all dice'],
  };
  const label = (f) => tx(...NAME[f]);
  const hint = (f) => tx(...HINT[f]);
  let keep = new Set();
  let column = 0;
  let keepKey = '';
  let quickScores = false;

  let dice3D, dice3DImport, rollPending;
  let dice3DState = 'idle';
  const graphicsKey = 'poker:three-d:quality:kniffel';
  const uses3D = () => store.get('poker:three-d:kniffel',false);
  const trayActive = () => session?.game === 'kniffel' && !parked && !$('#game-root').hidden && uses3D() && !motionOff();
  const ttWeighted = () => tx('Gewichtete Summe','Weighted total');
  function trayStatus(value) {
    dice3DState = value;
    const slot = $('#kniffel-3d-stage');
    const button = $('#kniffel-view3d');
    if (!slot || !button) return;
    const ready = value === 'ready';
    slot.closest('.kn-tray').classList.toggle('kn-tray-live',ready);
    $('#kniffel-3d-angles').hidden = !ready;
    button.textContent = ready || value === 'loading' ? '2D' : '3D';
    button.setAttribute('aria-pressed',String(ready));
    button.setAttribute('aria-label',ready || value==='loading' ? tx('Zur 2D-Ansicht','Switch to 2D') : tx('3D-Ansicht öffnen','Open 3D view'));
    $('#kniffel-3d-status').textContent = value === 'loading' ? tx('3D-Ansicht lädt','Loading 3D view') :
      value === 'unavailable' ? tx('3D ist hier gerade nicht verfügbar. Die 2D-Würfel bleiben bedienbar.','3D is unavailable. The 2D dice remain playable.') :
      value === 'reduced' ? tx('3D ist bei reduzierter Bewegung aus.','3D is off while motion is reduced.') : '';
  }
  function syncDice3D(S) {
    const slot = $('#kniffel-3d-stage');
    if (!slot || !S.g || !trayActive()) {
      dice3D?.dispose();
      trayStatus(uses3D() && motionOff() ? 'reduced' : 'idle');
      return;
    }
    if (dice3DState === 'unavailable') { trayStatus('unavailable'); return; }
    if (!dice3D) {
      trayStatus('loading');
      if (!dice3DImport) {
        dice3DImport = import('/games/kniffel/tray-3d.js').then(({kniffelView})=>{
          dice3D=kniffelView({
            active:trayActive,onStatus:trayStatus,
            onPick(value) { document.querySelector('.kn-tray button[data-g="keep"][data-i="' + (value-1) + '"]')?.click(); },
          });
          if(trayActive())kit.render();
        }).catch(()=>{if(trayActive())trayStatus('unavailable');}).finally(()=>{dice3DImport=null;});
      }
      return;
    }
    const g = S.g;
    const canKeep = S.turnId === S.you?.id && g.rolls > 0 && g.rolls < 3;
    dice3D.sync(slot,{
      room:S.code, round:S.roundNo, turn:S.turnId, rolls:g.rolls,
      values:g.dice.slice(0,5),
      held:g.held.map((held,i)=>canKeep ? keep.has(i) : held),
      paused:!!S.gamePaused || S.phase !== 'playing',
    },store.get(graphicsKey,'auto'));
    $('#kniffel-3d-angles [data-3d-quality]').value = store.get(graphicsKey,'auto');
    trayStatus(dice3D.state);
  }
  function trayExtras() {
    return '<button class="btn btn-sm kn-mode" type="button" id="kniffel-view3d" data-g="view3d" aria-pressed="false">3D</button>' +
      '<div class="td-surface" id="kniffel-3d-stage"></div>' +
      '<div class="td-controls kn-3d-angles" id="kniffel-3d-angles" hidden>' +
      '<button type="button" class="btn btn-sm" data-g="home3d">'+tx('Ausgangsposition','Reset view')+'</button>' +
      '<button type="button" class="btn btn-sm" data-g="near3d">'+tx('Nahansicht','Close-up')+'</button>' +
      '<label class="td-quality">'+tx('Grafik','Graphics')+' <select class="input" data-3d-quality><option value="auto">'+tx('Automatisch','Automatic')+'</option>'+
      '<option value="high">'+tx('Hoch','High')+'</option><option value="medium">'+tx('Mittel','Medium')+'</option>'+
      '<option value="low">'+tx('Sparsam','Low')+'</option></select></label>'+
      '<a class="td-credit" href="/assets/3d/credits.html" target="_blank" rel="noopener">'+tx('Grafiknachweise','Asset credits')+'</a>'+
      '<span class="kn-hold-note">'+tx('Halteablage hinter der Messingleiste','Held dice behind the brass rail')+'</span></div>' +
      '<small class="td-status" id="kniffel-3d-status" role="status"></small>';
  }
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',()=>{
    if(session?.game==='kniffel'&&!parked)kit.render();
  });

  function rollAction(g, myTurn) {
    if (!myTurn || g.rolls >= 3) return '';
    if (rollPending) return '<button type="button" class="btn kn-roll" data-g="roll" aria-disabled="true">'+tx('Wurf läuft','Rolling')+'</button>';
    const all = g.rolls && keep.size === 5;
    return `<button type="button" class="btn btn-brass kn-roll" data-g="roll" ${all ? `disabled title="${tx('Alle Würfel liegen – trag ein Feld ein', 'All dice are kept – fill in a box')}"` : ''}>${g.rolls ? I18n.html`Nochmal würfeln (${g.rolls + 1}. von 3)` : I18n.t('Würfeln')}</button>`;
  }

  function rerenderAt(selector) {
    const old = document.querySelector('.kn-sheet-wrap');
    const scroll = old ? [old.scrollLeft, old.scrollTop] : null;
    kit.render();
    if (scroll) document.querySelector('.kn-sheet-wrap')?.scrollTo(...scroll);
    document.querySelector(`.kn-stage ${selector}`)?.focus({ preventScroll: true });
  }

  const kit = kitGame({
    id: 'kniffel',
    ring: false,
    onHide() { dice3D?.dispose(); },
    dock: () => '',
    look(S) {
      const g = S.g;
      if (g.columnSheets) {
        const columns = Object.keys(g.columnSheets).flatMap((id) => [0, 1, 2].map((column) => ({ id, column })));
        const row = (f) => `<tr><th>${label(f)}</th>${columns.map(({ id, column }) => `<td class="num">${g.columnSheets[id][column][f] ?? '–'}</td>`).join('')}</tr>`;
        return [{ title: I18n.t('Alle drei Spalten'), html: I18n.html`<div class="look-table"><table class="look-big"><thead><tr><th></th>${columns.map(({ id, column }) => `<th>${nameOf(S, id)} ×${column + 1}</th>`).join('')}</tr></thead><tbody>${[...UPPER, ...LOWER].map(row).join('')}<tr><th>Gewichtete Summe</th>${columns.map(({ id, column }) => `<td class="num">${g.columnTotals[id][column].total * (column + 1)}</td>`).join('')}</tr></tbody></table></div>` }];
      }
      const ids = Object.keys(g.sheets);
      const cell = (id, f) => { const v = g.sheets[id][f]; return `<td class="num">${v === null ? '' : v === 0 ? '–' : v}</td>`; };
      const row = (f) => `<tr><th scope="row">${label(f)}</th>${ids.map((id) => cell(id, f)).join('')}</tr>`;
      const head = ids.map((id) => `<th class="num" scope="col">${nameOf(S, id)}</th>`).join('');
      const sum = (label, fn) => `<tr class="kn-sum"><th scope="row">${label}</th>${ids.map((id) => `<td class="num"><b>${fn(g.totals[id])}</b></td>`).join('')}</tr>`;
      return [{ title: I18n.t('Punkteblätter aller'), html: `<div class="look-table"><table class="look-big"><thead><tr><th></th>${head}</tr></thead><tbody>${UPPER.map(row).join('')}${sum(tx('Summe oben', 'Upper total'), (t) => t.upper)}${LOWER.map(row).join('')}${sum(I18n.t('Gesamt'), (t) => t.total)}</tbody></table></div>` }];
    },
    name: 'Kniffel',
    direction: false,
    afterRender: syncDice3D,
    lobbyExtra(S) {
      const triple = S.variant === 'triple';
      const variant = triple ? tx('Dreifachblatt','Triple sheet') : tx('Klassisches Punkteblatt','Classic score sheet');
      const rounds = triple ? tx('39 Einträge mit Spaltenfaktoren ×1, ×2 und ×3','39 entries with column weights ×1, ×2 and ×3')
        : tx('13 Einträge auf einem Blatt','13 entries on one sheet');
      return '<div class="kn-lobby-card"><strong>'+variant+'</strong><p>'+rounds+'</p><div class="kn-rule-tags">'+
        '<span>'+tx('Extra-Kniffel','Extra five of a kind')+' · '+(S.settings.extraBonus ? tx('an','on') : tx('aus','off'))+'</span>'+
        '<span>'+tx('Joker','Joker')+' · '+(S.settings.joker ? tx('an','on') : tx('aus','off'))+'</span></div></div>';
    },

    // Erste Schritte beim ersten Spiel (3 Schritte, abschaltbar unter „Ich“)
    intro: [
      ['Würfeln', 'Bis zu drei Würfe pro Zug. Tipp Würfel an, die liegen bleiben sollen – die anderen werden neu geworfen.'],
      ['Eintragen', 'Nach dem Zug trägst du genau ein Feld in deiner Spalte ein. Grau stehen die Punkte, die dein Wurf dort bringt – 0 heißt streichen.'],
      ['Gewinnen', 'Nach 13 Runden ist jedes Feld voll. Oben gibt es ab 63 Punkten 35 Bonus. Die höchste Summe gewinnt.'],
    ],
    short: [
      'Fünf Würfel, bis zu drei Würfe pro Zug – Würfel antippen = liegen lassen.',
      'Nach dem Zug genau ein freies Feld eintragen (auch 0 = streichen).',
      'Oben: Einser bis Sechser zählen ihre Augen. Ab 63 Punkten oben gibt es 35 Bonus.',
      'Unten: Dreier- und Viererpasch (alle Augen), Full House 25, Kleine Straße 30, Große Straße 40, Kniffel 50, Chance (alle Augen).',
      'Nach 13 Runden gewinnt die höchste Summe.',
    ],
    house: () => [],
    playerInfo(p, S) {
      if (p.total == null) return '';
      const boxes = S.variant === 'triple' ? 39 : 13;
      const round = Math.min(boxes, (p.filled || 0) + 1);
      const label = I18n.t('Runde');
      const points = I18n.count(p.total, 'Punkte', 'point|points');
      return `${points} · <span title="${label} ${round}/${boxes}"><span class="sr-only">${label} </span>${round}/${boxes}</span>`;
    },
    onState(S) {
      const g = S.g;
      const key = g && S.turnId ? `${S.code}:${S.roundNo}:${S.turnId}:${g.rolls}` : '';
      if (rollPending && (key !== rollPending.key || socket.id !== rollPending.connection || S.phase !== 'playing')) rollPending = undefined;
      if (key !== keepKey) { keepKey = key; keep = new Set((g?.held || []).map((h, i) => (h ? i : -1)).filter((i) => i >= 0)); }
    },
    hint(S, myTurn) {
      const g = S.g;
      if (!myTurn) return I18n.html`${nameOf(S, S.turnId)} würfelt`;
      if (!g.rolls) return I18n.t('Würfle');
      if (g.rolls < 3) return I18n.t('Würfel antippen = liegen lassen. Nochmal würfeln – oder ein Feld in deiner Spalte antippen (grau = Punkte)');
      return I18n.t('Trag ein Feld ein – grau stehen die Punkte, 0 heißt streichen');
    },
    main(S) {
      const raw = S.g, triple = S.variant === 'triple';
      const g = triple ? { ...raw, sheets: Object.fromEntries(Object.entries(raw.columnSheets).map(([id, columns]) => [id, columns[column]])), totals: Object.fromEntries(Object.entries(raw.columnTotals).map(([id, values]) => [id, values[column]])), options: raw.optionsByColumn?.[column] } : raw;
      const me = S.you?.id;
      const myTurn = S.turnId === me;
      // Würfel des Aktiven; wer dran ist, tippt sie an (liegen lassen)
      const canKeep = myTurn && g.rolls > 0 && g.rolls < 3;
      const dice = g.dice.map((v, i) => {
        const kept = canKeep ? keep.has(i) : g.held[i];
        const die = canKeep ? dieHTML(v, { tag: 'button', cls: `big ${kept ? 'kept' : ''}`, attrs: `type="button" data-g="keep" data-i="${i}" aria-pressed="${kept}"` }) : dieHTML(v, { cls: `big ${kept ? 'kept' : ''}` });
        return `<span class="kn-slot ${kept ? 'kept' : ''}">${die}<small>${kept ? tx('bleibt', 'kept') : ''}</small></span>`;
      }).join('');
      const tray = `<div class="kn-tray">${trayExtras()}<small>${nameOf(S, S.turnId)}${g.rolls ? I18n.html` · ${g.rolls}. Wurf von 3` : tx(' · noch nicht gewürfelt', ' · not rolled yet')}</small><div class="kn-dice">${dice}</div>${rollAction(g, myTurn)}</div>`;
      // Punkteblatt: alle Spieler nebeneinander, eigene Spalte hervorgehoben
      // Eigene Spalte zuerst (auf dem Handy sonst rechts abgeschnitten), dann die anderen in Sitzreihenfolge
      const ids = Object.keys(g.sheets).sort((x, y) => (y === me) - (x === me));
      const opts = myTurn && !rollPending ? g.options || {} : {};
      const scoreButton = (f, short = false) => `<button type="button" class="kn-pick ${opts[f] ? '' : 'zero'}" data-g="score" data-f="${f}" aria-label="${label(f)}: ${opts[f] ? I18n.html`${opts[f]} Punkte eintragen` : I18n.t('Streichen')}">${short ? `${label(f)} · ` : ''}${opts[f]}</button>`;
      const cell = (id, f) => {
        const v = g.sheets[id][f];
        const mc = id === me ? 'me' : '';
        if (v !== null) return `<td class="num ${mc} ${v === 0 ? 'zero' : ''}">${v}</td>`;
        if (id === me && f in opts) return `<td class="num me">${scoreButton(f)}</td>`;
        return `<td class="num ${mc}"></td>`;
      };
      const row = (f) => `<tr><th scope="row"><span>${label(f)}</span><small>${hint(f)}</small></th>${ids.map((id) => cell(id, f)).join('')}</tr>`;
      const sumRow = (label, fn, cls = '') => `<tr class="kn-sum ${cls}"><th scope="row">${label}</th>${ids.map((id) => `<td class="num ${id === me ? 'me' : ''}">${fn(g.totals[id], id)}</td>`).join('')}</tr>`;
      const head = ids.map((id) => `<th class="num ${id === me ? 'me' : ''} ${id === S.turnId && S.phase === 'playing' ? 'turn' : ''}" scope="col">${nameOf(S, id)}${id === me ? I18n.html(' <small>(du)</small>') : ''}</th>`).join('');
      const sheet = `<div class="kn-sheet-wrap" tabindex="0" role="region" aria-label="${tx('Punkteblatt', 'Score sheet')}"><table class="kn-sheet"><thead><tr><th></th>${head}</tr></thead><tbody>
        ${UPPER.map(row).join('')}
        ${sumRow(tx('Summe oben', 'Upper total'), (t) => t.upper)}
        ${sumRow(I18n.html('Bonus <small>ab 63: 35</small>'), (t) => (t.bonus ? '35' : `<small>${tx('noch', 'need')} ${Math.max(0, 63 - t.upper)}</small>`))}
        ${LOWER.map(row).join('')}
        ${S.settings.extraBonus ? sumRow(tx('Extra-Kniffel', 'Extra five of a kind'), (t) => t.extra || '–') : ''}
        ${sumRow(I18n.t('Gesamt'), (t) => `<b>${t.total}</b>`, 'total')}
        ${triple ? sumRow(ttWeighted(),(_total,id)=>S.players.find(p=>p.id===id)?.total ?? 0,'total') : ''}
        </tbody></table></div>`;
      const W = WorldKit, tt = W.t, free = Object.values(g.sheets[me] || {}).filter((v) => v === null).length;
      const chips = [g.sheets[me] ? W.chip('✎', I18n.count(free, 'Felder offen', 'box open|boxes open')) : '', triple ? W.chip('×3', `${tt('Dreifachblatt', 'Triple sheet')} · ${tt('Spalte', 'column')} ×${column + 1}`, 'warn') : '', myTurn && g.options && g.rolls ? W.chip('✔', tt('Feld antippen zum Eintragen', 'Tap a box to score'), 'good') : ''].filter(Boolean);
      const possible = Object.keys(opts);
      const choices = possible.length ? `<div class="kn-quick"><button type="button" class="btn" data-g="quick" aria-expanded="${quickScores}">${tt('Freie Wertungen', 'Available scores')}</button>${quickScores ? `<div class="kn-quick-list">${possible.map(f => scoreButton(f, true)).join('')}</div>` : ''}</div>` : '';
      return `<div class="kg-table kn-table wk-stage kn-stage">${W.head({ title: myTurn ? tt('Du bist dran', 'Your turn') : `${nameOf(S, S.turnId)} ${tt('ist dran', 'is playing')}`, chips })}${triple ? `<div class="kg-acts">${[0, 1, 2].map((i) => I18n.html`<button class="btn" data-g="column" data-column="${i}" aria-pressed="${column === i}">Spalte ×${i + 1}</button>`).join('')}</div>` : ''}<div class="kn-play">${tray}${choices}</div>${sheet}</div>`;
    },
    async onClick(t, S) {
      const g = t.dataset.g;
      if (g === 'view3d') {
        const enable = dice3DState !== 'ready' && dice3DState !== 'loading';
        if (enable && dice3DState === 'unavailable') {dice3D?.dispose();dice3DState='idle';}
        store.set('poker:three-d:kniffel',enable);
        rerenderAt('#kniffel-view3d');
        return;
      }
      if (g === 'home3d' || g === 'near3d') {dice3D?.action(g === 'home3d' ? 'home' : 'near');return;}
      if (g === 'quick') {
        quickScores = !quickScores;
        rerenderAt('[data-g="quick"]');
        return;
      }
      if (g === 'column') { column = Number(t.dataset.column); rerenderAt(`[data-column="${column}"]`); return; }
      if (g === 'keep') { const i = Number(t.dataset.i); if (keep.has(i)) keep.delete(i); else keep.add(i); rerenderAt(`[data-g="keep"][data-i="${i}"]`); }
      else if (g === 'roll') {
        if (rollPending || !socket.connected || S.turnId !== S.you?.id) return;
        const pending = {key:keepKey, connection:socket.id};
        rollPending = pending;
        rerenderAt('[data-g="roll"]');
        const reply = await send('roll', {keep:[...keep]});
        if (!reply?.ok && rollPending === pending) {
          rollPending = undefined;
          rerenderAt('[data-g="roll"]');
        }
      }
      else if (g === 'score') {
        const f = t.dataset.f;
        const v = S.variant === 'triple' ? S.g.optionsByColumn?.[column]?.[f] : S.g.options?.[f];
        if (!v && !(await ask(() => ({ title: I18n.html`${label(f)} streichen?`, text: tx('Das Feld bekommt 0 Punkte und ist für dieses Spiel belegt.', 'The box scores 0 points and is used up for this game.'), ok: I18n.t('Streichen'), danger: true })))) return;
        send('score', { field: f, column });
      }
    },
    rules: I18n.html`<p>Fünf Würfel, 13 Runden. Wer am Ende die höchste Summe hat, gewinnt.</p>
      <ul>
        <li><b>Zug:</b> bis zu drei Würfe. Würfel, die liegen bleiben sollen, tippst du an – die anderen werden neu geworfen.</li>
        <li>Danach trägst du <b>genau ein</b> freies Feld in deiner Spalte ein. Passt nichts, streichst du ein Feld (0 Punkte).</li>
        <li><b>Oben:</b> Einser bis Sechser – die Summe dieser Augen. Ab 63 Punkten oben gibt es <b>35 Bonus</b>.</li>
        <li><b>Unten:</b> Dreierpasch und Viererpasch (Summe aller Würfel), Full House (3 + 2 gleiche) 25, Kleine Straße (4 in Folge) 30, Große Straße (5 in Folge) 40, Kniffel (5 gleiche) 50, Chance (Summe aller Würfel).</li>
        <li>Hausregel <b>Extra-Kniffel-Bonus</b>: Jeder weitere Kniffel bringt 50 Punkte extra, wenn das Kniffel-Feld schon 50 hat.</li>
        <li>Hausregel <b>Joker</b>: Bei einem weiteren Kniffel musst du erst das passende obere Feld nehmen. Ist das belegt, zählt er unten in jedem Feld voll (Full House 25, Straßen 30/40) – sonst oben 0.</li>
      </ul>`,
  });
  kit.on(document,'change',event=>{
    if(!event.target.matches('#kniffel-3d-angles [data-3d-quality]'))return;
    store.set(graphicsKey,event.target.value);
    rerenderAt('[data-3d-quality]');
  });
}
