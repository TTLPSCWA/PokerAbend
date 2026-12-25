// Rückblicke enthalten ausschließlich gewertete Ergebnisse des Abendprogramms.
'use strict';
const EveningReviews = (() => {
  const { validId, known, remember } = knownIds('poker:reviewIds');
  const status = (s) => I18n.t({ done: 'Abgeschlossen', stopped: 'Vorzeitig beendet', running: 'Läuft noch', between: 'Läuft noch' }[s]);
  const date = (n) => n ? new Intl.DateTimeFormat(I18n.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' }).format(n) : I18n.t('Zeitpunkt nicht erfasst');
  const table = (headers, rows) => `<div class="review-table"><table class="standings"><thead><tr>${headers.map((h) => `<th scope="col">${uiText(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  let generation = 0, current = null, query = '', pageNumber = 1, timer;
  window.addEventListener('discordaccesschange', () => { generation++; current = null; clearTimeout(timer); });
  const active = (g) => g === generation && hubVisible() && route.page === 'rueckblick';
  async function request(path) {
    return DiscordAccess.json('/api/evenings' + path, { cache: 'no-store', headers: { Accept: 'application/json' } });
  }
  function failure(target, error) {
    target.innerHTML = I18n.html`<p class="error" role="alert">${esc(errorText(error))}</p><button type="button" class="btn" data-review-retry>Erneut versuchen</button>`;
  }
  async function loadList(g) {
    const target = $('#review-results'); if (!target) return;
    target.setAttribute('aria-busy', 'true');
    try {
      const data = await request('?' + new URLSearchParams({ q: query, page: pageNumber, known: known().join(',') }));
      if (!active(g)) return;
      target.innerHTML = I18n.html`<p class="hint">${data.total} Rückblick${data.total === 1 ? '' : 'e'}</p><div class="review-cards">${data.items.map((r) => I18n.html`<a class="review-card" href="#rueckblick/${r.id}"><span class="review-eyebrow">${esc(status(r.status))}${r.private ? ` · ${I18n.t('Privater Link')}` : ''}</span><h2>${esc(r.name)}</h2><p>${esc(date(r.startedAt))} · ${r.players} Mitspieler</p><p>${r.completed}/${r.planned} Stationen · ${[...new Set(r.games)].map(serverText).join(' · ')}</p>${r.winners.length ? `<strong>★ ${esc(r.winners.join(' & '))}</strong>` : ''}</a>`).join('') || I18n.html('<p>Noch kein abgeschlossener Spieleabend gefunden. Plane am Tisch unter „Host“ ein Abendprogramm.</p>')}</div>
        ${pagerHTML({ name: 'review', className: 'review-actions', label: I18n.t('Rückblick-Seiten'), page: pageNumber, pages: Math.ceil(data.total / 20) })}`;
    } catch (error) { if (active(g)) failure(target, error); }
    finally { if (active(g)) target.removeAttribute('aria-busy'); }
  }
  function momentText(m, r) {
    const names = m.players.map((key) => r.players.find((p) => p.key === key)?.name || I18n.t('Mitspieler')).join(' & ');
    return m.kind === 'opening' ? (m.players.length === 1 ? I18n.html`${names} führt nach Station ${m.station}.` : I18n.html`${names} führen nach Station ${m.station}.`)
      : m.kind === 'lead' ? I18n.html`${names} übernimmt nach Station ${m.station} die alleinige Führung.`
      : m.kind === 'tie' ? I18n.html`${r.winners.join(' & ')} teilen sich den Gesamtsieg.`
      : m.kind === 'close' ? I18n.html`Nur ${m.gap} Abendpunkt${m.gap === 1 ? '' : 'e'} zwischen Platz 1 und 2.`
      : I18n.html`${names} holt ${m.gap} Abendpunkte Rückstand auf und erreicht Platz 1.`;
  }
  function detailHTML(r) {
    const names = new Map(r.players.map((p) => [p.key, p]));
    return I18n.html`<a href="#rueckblick" class="btn btn-ghost">← Alle Rückblicke</a><section class="hub-head"><p class="review-eyebrow">${uiText(PROGRAM_LABELS[r.mode])} · ${esc(status(r.status))}</p><h1>${esc(r.name)}</h1><p>${esc(date(r.startedAt))} · ${r.stations.length}/${r.planned} Stationen · ${r.players.length} Mitspieler</p></section>
      ${r.status !== 'done' ? I18n.html('<p class="notice">Zwischenstand: Nur abgeschlossene Stationen zählen. Für dieses Programm gibt es noch keinen Gesamtsieger.</p>') : `<p class="review-winner">${r.winners.length ? (r.winners.length === 1 ? I18n.html`★ ${esc(r.winners[0])} gewinnt!` : I18n.html`★ ${esc(r.winners.join(' & '))} teilen sich den Sieg!`) : I18n.t('Beendet ohne Gesamtsieger.')}</p>`}
      <div class="review-actions"><button class="btn" type="button" data-review-share="${r.id}">Link kopieren</button><a class="btn" href="/api/evenings/${r.id}/export" download data-review-file>Als Text speichern</a><button class="btn btn-ghost" type="button" data-review-retry>Aktualisieren</button></div>
      ${r.private ? I18n.html('<p class="hint">Privater Rückblick: nicht in der allgemeinen Liste. Wer diesen Link und den Zugang zur Seite hat, kann ihn ansehen.</p>') : ''}
      <section class="hub-block"><h2>Gesamtwertung</h2>${r.mode === 'team' ? table(['Team', 'Abendpunkte'], [...r.teams].sort((a, b) => b.points - a.points).map((p) => [esc(p.name), p.points])) : ''}
      ${table(['Platz', 'Name', 'Abendpunkte'], r.standings.map((p) => [p.place, `${esc(p.avatar)} ${esc(p.name)}${p.team ? ` <small>· Team ${p.team === 'a' ? 1 : 2}</small>` : ''}`, p.points]))}<p class="hint">Platzierungspunkte pro Station; Gleichstände teilen sich den Platz. Die Rohwerte stehen bei den einzelnen Spielen.</p></section>
      <section class="hub-block"><div class="hub-block-head"><h2>Punkteverlauf</h2><label>Anzeige <select id="review-chart-choice" aria-label="Anzeige"><option value="top">${I18n.t(r.mode === 'team' ? 'Beide Teams' : 'Top 5')}</option>${r.mode !== 'team' ? I18n.html`<option value="all">Alle Mitspieler</option>${r.standings.map((p) => `<option value="${p.key}">${esc(p.name)}</option>`).join('')}` : ''}</select></label></div><div id="review-chart"></div></section>
      <section class="hub-block"><h2>Besondere Momente</h2><ul class="review-moments">${r.moments.map((m) => `<li>${esc(momentText(m, r))}</li>`).join('') || I18n.html('<li>Noch keine besonderen Momente in den gewerteten Ergebnissen.</li>')}</ul><p class="hint">Aus den Abendpunkten berechnet.</p></section>
      <section class="hub-block"><h2>Die Spiele</h2><div class="review-stations">${r.stations.map((s) => I18n.html`<details><summary>${s.index + 1}. ${serverText(s.gameName)} <span>${esc(date(s.at))}</span></summary><p>Rohwert: ${serverText(s.scoreLabel)}${s.lowWins ? ` · ${I18n.t('Weniger ist besser.')}` : ''}</p>${table(['Name', 'Rohwert', 'Abendpunkte'], s.values.map((v) => [esc(names.get(v.player)?.name || I18n.t('Mitspieler')) + (v.won ? ' ★' : ''), v.raw, v.points]))}</details>`).join('')}</div></section>`;
  }
  function drawChart() {
    const r = current, target = $('#review-chart'); if (!r || !target) return;
    const choice = $('#review-chart-choice').value;
    const series = r.mode === 'team' ? r.teams : choice === 'top' ? r.standings.slice(0, 5) : r.standings.filter((p) => choice === 'all' || p.key === choice);
    const points = (p) => r.timeline.map((t) => r.mode === 'team' ? r.players.filter((v) => v.team === p.key).reduce((sum, v) => sum + t.scores[v.key], 0) : t.scores[p.key]);
    const max = Math.max(1, ...series.flatMap(points)), x = (i) => 90 + i * 585 / (r.timeline.length - 1), y = (n) => 220 - n * 190 / max;
    const axisLabel = (n) => (n >= 1000 ? n / 1000 : n).toLocaleString(I18n.locale, { maximumFractionDigits: 1 }) + (n >= 1000 ? 'k' : '');
    target.innerHTML = I18n.html`<svg viewBox="0 0 710 265" role="img" aria-labelledby="review-chart-title review-chart-desc"><title id="review-chart-title">Abendpunkte nach jeder Station</title><desc id="review-chart-desc">${esc(series.map((p) => I18n.html`${p.name}: ${points(p).join(', ')} Abendpunkte`).join('. '))}</desc>
      ${[0, 0.5, 1].map((f) => `<path d="M90 ${y(max * f)}H675" stroke="currentColor" opacity=".15"/><text x="80" y="${y(max * f) + 4}" text-anchor="end">${axisLabel(max * f)}</text>`).join('')}
      ${r.timeline.map((t, i) => `<text x="${x(i)}" y="245" text-anchor="middle">${t.station}</text>`).join('')}
      ${series.map((p, i) => `<polyline points="${points(p).map((n, j) => `${x(j)},${y(n)}`).join(' ')}" fill="none" stroke="hsl(${(i * 137 + 42) % 360} 65% 65%)" stroke-width="3" ${i % 2 ? 'stroke-dasharray="7 3"' : ''}/>`).join('')}</svg>
      <ul class="review-legend">${series.map((p, i) => `<li><span style="background:hsl(${(i * 137 + 42) % 360} 65% 65%)" aria-hidden="true"></span>${esc(p.name)}</li>`).join('')}</ul><p class="hint">Station 0 ist der Start. Die Einzelwerte stehen unter „Die Spiele“.</p>`;
  }
  async function loadDetail(id, g) {
    const target = $('#review-body');
    try { const r = await request('/' + id); if (!active(g)) return; remember(id); current = r; target.innerHTML = detailHTML(r); drawChart(); document.title = I18n.html`${r.name} – Rückblick · Spieleabend`; }
    catch (error) { if (active(g)) failure(target, error); }
  }
  function page() {
    clearTimeout(timer); const g = ++generation; current = null;
    if (route.sub) { const id = route.sub; queueMicrotask(() => loadDetail(id, g)); return I18n.html('<div id="review-body" aria-live="polite"><p>Lade Rückblick …</p></div>'); }
    queueMicrotask(() => loadList(g));
    return I18n.html`<section class="hub-head"><h1>Abend-Rückblick</h1><p>Gemeinsame Abende, Ergebnisse und besondere Momente.</p></section><label class="field review-search"><span>Rückblicke suchen</span><input id="review-search" type="search" maxlength="80" placeholder="Abend, Spiel oder Mitspieler" value="${esc(query)}"></label><div id="review-results" aria-live="polite"><p>Lade Rückblicke …</p></div>`;
  }
  function open(id) {
    if (!validId(id)) return; remember(id);
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
    if (!hubVisible()) parkRoom();
    location.hash = '#rueckblick/' + id;
  }
  socket.on('state', (S) => { if (S.partyProgram?.results?.length) remember(S.partyProgram.id); });
  document.addEventListener('input', (e) => {
    if (e.target.id !== 'review-search') return;
    query = e.target.value; pageNumber = 1; clearTimeout(timer); const g = ++generation;
    timer = setTimeout(() => { if (active(g)) loadList(g); }, 200);
  });
  document.addEventListener('change', (e) => { if (e.target.id === 'review-chart-choice') drawChart(); });
  /** Der Link lädt den deutschen Text vom Server. Auf Englisch schreibt ihn die Seite selbst; geht das nicht, bleibt es beim deutschen. */
  async function saveText(event, link, r) {
    if (I18n.language !== 'en' || !r) return;
    event.preventDefault();
    try { const { reviewMarkdown } = await import('/review-text.js'); saveFile(`spieleabend-${r.id}.md`, new Blob([reviewMarkdown(r, I18n.message)], { type: 'text/markdown' })); }
    catch { location.href = link.href; }
  }
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-review-open], [data-review-retry], [data-review-page], [data-review-share], [data-review-file]'); if (!b || b.disabled) return;
    if (b.dataset.reviewOpen) return open(b.dataset.reviewOpen);
    if (b.dataset.reviewShare) return copyLink(`${location.origin}/#rueckblick/${b.dataset.reviewShare}`, { title: 'Rückblick-Link', done: 'Rückblick-Link kopiert' });
    if (b.hasAttribute('data-review-file')) return saveText(e, b, current);
    if (b.dataset.reviewPage) pageNumber = Number(b.dataset.reviewPage);
    const g = ++generation; if (route.sub) loadDetail(route.sub, g); else loadList(g);
  });
  return { page, validId };
})();
