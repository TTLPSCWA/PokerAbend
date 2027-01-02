// Kleine Server-Frames werden interpoliert; kein DOM-Neubau pro Bewegungsbild.
'use strict';
function createArenaInputLoop(tick) {
  let interval = null;
  return (running) => {
    if (running && interval === null) interval = setInterval(tick, 80);
    else if (!running && interval !== null) {
      clearInterval(interval);
      interval = null;
    }
  };
}

// Virtueller Richtungsstick für Touch (Expeditions- und Werkstatt-Arenen, Schatzgräber): halten = Richtung, loslassen = Stillstand.
// name: Kürzel für Klasse und Datenattribut, z. B. 'ws' für .ws-stick und data-ws-stick.
function virtualStick(name) {
  const selector = `[data-${name}-stick]`;
  let direction = { x: 0, y: 0 };
  const reset = () => {
    direction = { x: 0, y: 0 };
    const knob = document.querySelector(selector + ' i');
    if (knob) knob.style.transform = 'translate(-50%,-50%)';
  };
  // allowed: Darf gerade gesteuert werden? changed: neue Richtung sofort senden
  function bind(allowed, changed) {
    const pad = document.querySelector(selector);
    if (!pad || pad.dataset.bound) return;
    pad.dataset.bound = '1';
    const move = (e) => {
      const box = pad.getBoundingClientRect(), dx = e.clientX - box.x - box.width / 2, dy = e.clientY - box.y - box.height / 2;
      const scale = Math.max(1, Math.hypot(dx, dy) / 34), x = dx / scale, y = dy / scale; // Der Knauf bleibt höchstens 34 px von der Mitte weg
      direction = { x: Math.abs(x) > 12 ? Math.sign(x) : 0, y: Math.abs(y) > 12 ? Math.sign(y) : 0 };
      pad.querySelector('i').style.transform = `translate(calc(-50% + ${x}px),calc(-50% + ${y}px))`;
      changed();
    };
    pad.addEventListener('pointerdown', (e) => { if (!allowed()) return; e.preventDefault(); pad.setPointerCapture(e.pointerId); move(e); });
    pad.addEventListener('pointermove', (e) => { if (pad.hasPointerCapture(e.pointerId)) move(e); });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(type, () => { reset(); changed(); });
  }
  const html = () => `<div class="${name}-stick" data-${name}-stick role="group" aria-label="${I18n.content('Virtueller Richtungsstick', 'Virtual direction stick')}"><span aria-hidden="true"><b>↑</b><b>→</b><b>↓</b><b>←</b></span><i></i></div>`;
  return { html, vector: () => direction, reset, bind };
}
// Zoom-Knopf über der Zeichenfläche: Beschriftung und Zustand gehören zusammen
const zoomLabel = (on) => 'Zoom ' + (on ? '−' : '+');
const zoomButton = (action, on) => `<button class="btn" data-g="${action}" aria-pressed="${on}">${zoomLabel(on)}</button>`;
function showZoom(button, on) { button.setAttribute('aria-pressed', String(on)); button.textContent = zoomLabel(on); }

// Die Zeichenfläche ist 900 Einheiten breit, am Handy aber nur rund 370 Pixel. Namen und Zahlen wachsen dort mit, damit sie lesbar bleiben (mindestens 11 Pixel).
let arenaWidth = 900;
const arenaText = (size) => Math.max(size, Math.round(9900 / arenaWidth));
const ARENA_COLORS = ['#f4c95b', '#5fc8ee', '#ef8196', '#9bdb8d', '#bc9af4', '#ffa86b', '#75ddc1', '#e8e1c8'];
const ARENA_KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', a: 'left', s: 'down', d: 'right' };

// Gezeichneter Boden (public/games/orte/<id>-feld.svg): einmal gerastert, danach je Bild nur kopiert. Nur der letzte bleibt im Speicher.
let arenaFloor = null;
function loadFloor(id) {
  if (arenaFloor?.id === id || !GameDesign.orte.has(id)) return;
  const floor = arenaFloor = { id, canvas: null }, img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 600;
    canvas.getContext('2d').drawImage(img, 0, 0, 900, 600); floor.canvas = canvas;
  };
  img.src = `/games/orte/${id}-feld.svg`;
}

function arenaScores(S) {
  const title = I18n.content('Punktestand', 'Scores');
  return `<ul class="rt-scores" role="list" aria-label="${esc(title)}">${S.g.bodies.map((p, i) => {
    const name = BacklogKit.name(S, p.id);
    const own = p.id === S.you?.id ? ` <small>${I18n.t('(du)')}</small>` : '';
    return `<li style="--player:${ARENA_COLORS[i % ARENA_COLORS.length]}"><b title="${name}">${name}</b>${own}<span data-rt-player="${esc(p.id)}"></span></li>`;
  }).join('')}</ul>`;
}

/**
 * Bühne der Echtzeit-Arenen, gemeinsam für realtimeGame (unten) und arcadeGame (arcade-kit.js): nimmt Server-Frames an, zeichnet,
 * passt die Fläche ein, hält die Statuszeilen aktuell und liest die Tastatur. show() läuft nach jedem Zeichnen der Ansicht, hide()
 * beim Verlassen. Dazwischen gehören Zuhörer, Zeichenschleife, Eingabetakt und Größenüberwachung der Ansicht, danach sind sie frei.
 *   getKit() Spiel-Kit · draw(ctx, now) ein Bild · pump(force) Richtung senden · release() alles loslassen
 *   reset() neue Runde · changed(neu, alt) Töne und Erlebnis · state(frame), row(spieler, frame) Statuszeilen
 *   key(name, event) eigene Taste gedrückt, keyUp(name, event) losgelassen: true = erledigt, sonst zählt sie als Richtung
 *   dropped() Verbindung weg · fit(teile) eigene Größe der Fläche, false = Standard
 */
function arenaStage({ id, getKit, draw, pump, release, reset, changed, state, row, key, keyUp, dropped, fit: ownFit }) {
  const keys = new Set(), held = new Map(); // gedrückte Richtungen: Tastatur und Halte-Knöpfe (je Finger)
  let frame = null, previous = null, received = 0, raf = 0, canvas = null, stopResize = null, observed = null, view = null, labels = null;
  const parts = new Map(), sprites = new Map();
  const table = () => getKit().S;
  const mine = () => !parked && session?.game === id && table()?.phase === 'playing';
  const active = () => mine() && !table().gamePaused && !document.hidden && $('#kg-panel')?.hidden !== false && !document.querySelector('dialog[open]');
  const me = () => frame?.bodies.find((p) => p.id === table()?.you?.id);
  const letGo = () => { keys.clear(); held.clear(); };
  const input = createArenaInputLoop(pump);

  // ----- Server-Frames und Statuszeilen -----
  function accept(next) {
    const S = table();
    if (!next || next.game !== id || next.runId !== S?.g?.runId) return;
    const same = frame?.runId === next.runId;
    if (same && next.tick < frame.tick) return;
    if (!same) { letGo(); reset(); }
    previous = same ? frame : next;
    if (previous !== next && S.phase === 'playing') changed(next, previous);
    frame = next; received = performance.now();
    write();
  }
  // Die Zeilen werden einmal je Aufbau gesucht, nicht mit jedem Frame. Die Spielerleiste bleibt so auch ohne vollständigen Raumstand aktuell.
  function findLabels() {
    const rows = new Map(), strip = new Map();
    document.querySelectorAll('[data-rt-player]').forEach((el) => rows.set(el.dataset.rtPlayer, el));
    document.querySelectorAll('#kg-players .kg-seat[data-pid]').forEach((seat) => {
      strip.set(seat.dataset.pid, { info: seat.querySelector('.kp-info'), eliminated: seat.classList.contains('eliminated') });
    });
    return { state: $('#rt-state'), clock: $('#rt-time'), rows, strip };
  }
  // Knöpfe und Felder, die ein Spiel mit jedem Frame anpasst: ebenfalls nur einmal je Aufbau suchen
  const part = (selector) => { if (!parts.has(selector)) parts.set(selector, document.querySelector(selector)); return parts.get(selector); };
  function write() {
    if (!frame) return;
    labels ||= findLabels();
    const put = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
    put(labels.state, state(frame, table()));
    put(labels.clock, `${Math.max(0, Math.ceil((frame.duration - Math.max(0, frame.elapsed)) / 1000))} s`);
    for (const p of frame.bodies) {
      const line = labels.rows.get(p.id), points = `${I18n.count(p.points, 'Pkt.', 'pt|pts')}`;
      put(line, `${p.alive ? row(p, frame) : I18n.content('aus', 'out')} · ${points}${frame.crown?.holder === p.id ? ' · ♛' : ''}`);
      line?.classList.toggle('rt-out', !p.alive);
      const seat = labels.strip.get(p.id);
      if (seat) put(seat.info, p.alive || seat.eliminated ? points : points + ' · ' + I18n.content('ausgeschieden', 'eliminated'));
    }
  }

  // ----- Tastatur -----
  const keyName = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
  function press(direction) { if (!keys.has(direction)) { keys.add(direction); pump(true); } }
  function lift(direction) { if (keys.delete(direction)) pump(true); }
  function keydown(e) {
    // Browser-Kürzel (Strg+W/S/D, Cmd+…, Alt+Pfeil) gehören dem Browser, nicht dem Spiel
    if (!mine() || e.defaultPrevented || e.target.closest?.('input,textarea,select,dialog,.panel,#kg-players[tabindex="0"]') || !active() || e.ctrlKey || e.metaKey || e.altKey) return;
    const name = keyName(e);
    if (key?.(name, e)) return;
    if (ARENA_KEYS[name]) { e.preventDefault(); press(ARENA_KEYS[name]); }
  }
  function keyup(e) {
    const name = keyName(e);
    if (!keyUp?.(name, e) && ARENA_KEYS[name]) lift(ARENA_KEYS[name]);
  }
  const pressing = (direction) => keys.has(direction) || [...held.values()].includes(direction);
  const direction = () => ({ x: Number(pressing('right')) - Number(pressing('left')), y: Number(pressing('down')) - Number(pressing('up')) });

  // ----- Zeichnen und Größe -----
  // Anteil des Wegs vom vorletzten zum letzten Server-Frame; in der Pause steht das Bild
  const alpha = (now) => (table()?.gamePaused ? 1 : Math.min(1, Math.max(0, (now - received) / 100)));
  const schedule = () => { raf ||= requestAnimationFrame(loop); };
  function loop(now) {
    raf = 0;
    if (parked || session?.game !== id || document.hidden) return;
    if (canvas?.isConnected && frame) draw(canvas.getContext('2d'), now);
    if (table()?.phase === 'playing') schedule();
  }
  const floor = () => (arenaFloor?.id === id ? arenaFloor.canvas : null);
  // Wiederkehrende Gegenstände: einmal gemalt, danach kopiert. draw(ctx, breite, höhe)
  function sprite(key, width, height, draw) {
    if (!sprites.has(key)) { const c = document.createElement('canvas'); c.width = width; c.height = height; draw(c.getContext('2d'), width, height); sprites.set(key, c); }
    return sprites.get(key);
  }
  function countdown(ctx, title = '') {
    if (frame.elapsed >= 0) return;
    const { width, height } = frame.arena;
    // Eine runde Marke in der Mitte statt eines Schleiers: Das Feld bleibt vor dem Start zu sehen
    const x = width / 2, y = height / 2;
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#081a16e6'; ctx.beginPath(); ctx.arc(x, y, 88, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#ffe0a0'; ctx.stroke();
    ctx.fillStyle = '#ffe0a0'; ctx.font = 'bold 116px system-ui'; ctx.fillText(String(Math.ceil(-frame.elapsed / 1000)), x, y + 6);
    if (title) {
      ctx.font = 'bold 34px system-ui'; const w = ctx.measureText(title).width + 48;
      ctx.fillStyle = '#081a16e6'; ctx.fillRect(x - w / 2, y - 160, w, 54); ctx.fillStyle = '#ffe0a0'; ctx.fillText(title, x, y - 132);
    }
    ctx.restore();
  }
  function fit() {
    const main = $('#kg-main'), wrap = main?.querySelector('.rt-wrap');
    if (!main || !wrap || !canvas?.isConnected) return;
    if (ownFit && ownFit({ main, wrap, canvas, frame }) !== false) { arenaWidth = canvas.clientWidth || 900; return; }
    const style = getComputedStyle(main), gap = parseFloat(getComputedStyle(wrap).rowGap) || 0, banner = main.querySelector('.program-banner');
    const scores = wrap.querySelector('.rt-scores'), beside = getComputedStyle(scores).flexDirection === 'column'; // breites Fenster: Punkte stehen neben dem Feld
    const height = main.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - wrap.querySelector('.rt-head').offsetHeight - (beside ? 0 : scores.offsetHeight + gap) - gap - (banner ? banner.offsetHeight + (parseFloat(style.rowGap) || 0) : 0);
    canvas.style.width = `${Math.floor(Math.min(wrap.clientWidth - (beside ? 2 * (scores.offsetWidth + gap) : 0), Math.max(90, height) * 1.5))}px`;
    arenaWidth = canvas.clientWidth || 900;
  }

  // ----- Besitz: was nur läuft, solange die Arena zu sehen ist -----
  function listen() {
    const { signal } = view = new AbortController();
    document.addEventListener('keydown', keydown, { signal });
    document.addEventListener('keyup', keyup, { signal });
    window.addEventListener('blur', release, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); else if (mine()) schedule(); }, { signal });
  }
  function hide() {
    input(false);
    view?.abort();
    cancelAnimationFrame(raf); raf = 0;
    stopResize?.();
    view = stopResize = observed = canvas = labels = null; parts.clear(); sprites.clear();
    letGo();
  }
  function show() {
    canvas = $('#rt-canvas'); labels = null; parts.clear();
    if (!canvas) { hide(); return; } // Lobby und Ergebnis ohne Arena
    loadFloor(id);
    const main = $('#kg-main');
    if (main !== observed) { stopResize?.(); observed = main; stopResize = Responsive.observe(main, fit); }
    if (!view) listen();
    fit();
    schedule();
    write();
  }
  socket.on('disconnect', () => { input(false); letGo(); dropped?.(); });
  socket.on('arena', (next) => { if (!parked && session?.game === id) accept(next); });
  return {
    get frame() { return frame; }, get previous() { return previous; }, get canvas() { return canvas; }, get received() { return received; },
    held, mine, active, me, letGo, pressing, direction, press, lift, alpha, countdown, input, accept, part, floor, sprite, fit, show, hide,
    experience: () => globalThis.__experiences?.[id], // Erlebnis-Paket (EXP): hört Server-Frames mit und zeichnet; ohne Paket bleibt alles wie ohne
  };
}

/** Die Zeichenfläche bleibt stehen, solange dieselbe Runde in derselben Sprache läuft. */
function keepsArena(S) {
  const canvas = $('#rt-canvas');
  return !!canvas && canvas.dataset.run === S.g?.runId && canvas.lang === I18n.language && S.phase === 'playing';
}

function realtimeGame(def) {
  let seq = 0, sentAt = 0, lastVector = '', jump = false;
  const stage = arenaStage({
    id: def.id, getKit: () => kit, draw, pump, release, fit: def.fit,
    dropped() { jump = false; def.release?.(); },
    reset() { seq = 0; lastVector = ''; jump = false; },
    changed(next, previous) {
      if (next.tick <= previous.tick) return;
      const own = (f) => f.bodies.find((p) => p.id === kit.S.you?.id), oldMe = own(previous), newMe = own(next);
      const cue = oldMe?.alive && newMe && (!newMe.alive || newMe.lives < oldMe.lives) ? 'hit'
        : next.hazards?.some((h) => h.warning && !previous.hazards.some((old) => old.id === h.id)) ? 'warn'
        : next.crown?.holder && next.crown.holder !== previous.crown?.holder ? 'crown'
        : newMe && oldMe && newMe.jumpUntil > oldMe.jumpUntil ? 'jump'
        : next.elapsed < 0 && Math.ceil(-next.elapsed / 1000) < Math.ceil(-previous.elapsed / 1000) ? 'countdown' : null;
      const owned = stage.experience()?.frame?.(next, previous, kit.S, cue);
      if (!cue) return;
      if (!owned) GameDesign.sound(def.id, cue);
      if (cue === 'hit' || cue === 'warn') GameDesign.pulse($('#kg'), cue);
    },
    state(frame, S) {
      const button = stage.part('[data-rt-jump]');
      if (button) { button.disabled = !stage.me()?.alive || frame.elapsed < 0; button.textContent = frame.elapsed >= 0 && (stage.me()?.jumpReady || 0) > frame.elapsed ? I18n.content('Lädt …', 'Recharging …') : I18n.content('Springen', 'Jump'); }
      def.update?.(frame, S, stage.part);
      return def.state ? def.state(frame, S) : frame.elapsed < 0 ? I18n.html`Start in ${Math.ceil(-frame.elapsed / 1000)} …` : S.phase !== 'playing' ? I18n.t('Runde beendet') : frame.kind === 'laser' && frame.hazards.some((h) => h.warning) ? I18n.content('Laser angekündigt – Sprung vorbereiten', 'Laser incoming – get ready to jump') : !stage.me()?.alive ? I18n.t('Du schaust zu') : I18n.content('Die Arena ist frei', 'The arena is clear');
    },
    row: (p, frame) => (frame.kind === 'laser' ? '♥'.repeat(p.lives) : '●'),
    key(name, e) {
      if (e.code !== 'Space' || !(stage.frame?.jumping || def.space)) return false;
      e.preventDefault();
      if (!e.repeat) { if (def.space) def.space(true); else { jump = true; pump(true); } }
      return true;
    },
    keyUp(name, e) {
      if (e.code !== 'Space' || !def.space) return false;
      def.space(false);
      return true;
    },
  });
  function pump(force = false) {
    const { frame } = stage, S = kit.S;
    if (!stage.mine() || !socket.connected || S.gamePaused || !frame || !stage.me()?.alive || !S.you?.inRound) return; // ohne Verbindung sammeln sich keine Eingaben an
    if (def.canInput && !def.canInput(frame, S)) return;
    const now = performance.now(), active = stage.active(), pressed = stage.direction();
    const v = !active ? { x: 0, y: 0 } : pressed.x || pressed.y ? pressed : def.vector?.(frame, S) || pressed, signature = `${v.x}:${v.y}`;
    if (!force && (now - sentAt < 160 || signature === lastVector && !jump && now - sentAt < 220)) return;
    seq = Math.max(seq, S.g?.inputSeq || 0) + 1;
    socket.emit('steer', { runId: frame.runId, round: frame.round, seq, ...v, jump: active && jump }, () => {});
    jump = false; sentAt = now; lastVector = signature;
  }
  function release() { stage.letGo(); jump = false; def.release?.(); pump(true); }

  function draw(ctx, now) {
    const { frame, previous } = stage, a = frame.arena, alpha = stage.alpha(now), X = stage.experience();
    ctx.clearRect(0, 0, a.width, a.height);
    const floor = stage.floor();
    if (floor) ctx.drawImage(floor, 0, 0);
    else if (!GameDesign.orte.has(def.id)) { ctx.fillStyle = frame.kind === 'floor' ? '#291d22' : frame.kind === 'crown' ? '#231c3d' : '#0e2430'; ctx.fillRect(0, 0, a.width, a.height); }
    if (X?.backdrop?.(ctx, frame, kit.S)) { /* Kulisse aus dem Erlebnis-Paket */ }
    else if (def.paint) def.paint(ctx, frame, kit.S, { floor: !!floor, sprite: stage.sprite, now, alpha, previous });
    else if (frame.kind === 'floor') {
      frame.tiles.forEach((time, i) => {
        const x = i % a.cols * a.tile, y = Math.floor(i / a.cols) * a.tile;
        if (time === -1) { ctx.fillStyle = '#bb503842'; ctx.fillRect(x + 13, y + 13, a.tile - 26, a.tile - 26); return; }
        ctx.fillStyle = time > 0 ? time - frame.elapsed < 400 ? '#a3583d' : '#ab874d' : (i + Math.floor(i / a.cols)) % 2 ? '#597563' : '#486451';
        ctx.fillRect(x + 2, y + 2, a.tile - 4, a.tile - 4);
        ctx.strokeStyle = '#d0dfb936'; ctx.lineWidth = 1; ctx.strokeRect(x + 4, y + 4, a.tile - 8, a.tile - 8);
        if (time > 0) { ctx.strokeStyle = '#342b22'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 10, y + 2); ctx.lineTo(x + 33, y + 25); ctx.lineTo(x + 18, y + 45); ctx.lineTo(x + 44, y + 58); ctx.stroke(); }
      });
    } else if (!floor) {
      ctx.strokeStyle = '#ffffff0e'; ctx.lineWidth = 1;
      for (let x = 0; x <= a.width; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, a.height); ctx.stroke(); }
      for (let y = 0; y <= a.height; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(a.width, y); ctx.stroke(); }
      ctx.strokeStyle = '#ffffff38'; ctx.lineWidth = 4; ctx.strokeRect(4, 4, a.width - 8, a.height - 8);
    }
    if (frame.kind === 'laser') for (const h of frame.hazards) {
      const prev = previous?.hazards?.find((p) => p.id === h.id);
      const pos = h.warning ? h.dir === 1 ? 12 : h.length - 12 : prev && !prev.warning ? prev.pos + (h.pos - prev.pos) * alpha : h.pos;
      ctx.save(); ctx.strokeStyle = h.warning ? '#ffe18b' : '#ff586d'; ctx.lineWidth = h.warning ? 5 : 12;
      ctx.setLineDash(h.warning ? [18, 14] : []); ctx.shadowColor = '#ff5369'; ctx.shadowBlur = h.warning ? 0 : 20;
      ctx.beginPath(); if (h.axis === 'x') { ctx.moveTo(pos, 0); ctx.lineTo(pos, a.height); } else { ctx.moveTo(0, pos); ctx.lineTo(a.width, pos); } ctx.stroke(); ctx.restore();
    }
    const bodies = frame.bodies.map((p) => {
      const old = previous?.bodies.find((b) => b.id === p.id) || p;
      return { ...p, x: old.x + (p.x - old.x) * alpha, y: old.y + (p.y - old.y) * alpha };
    });
    if (frame.crown && !frame.crown.holder && !X?.paints?.crown) { ctx.fillStyle = '#ffdb74'; ctx.font = '48px system-ui'; ctx.textAlign = 'center'; ctx.fillText('♛', frame.crown.x, frame.crown.y + 16); }
    bodies.forEach((p, i) => {
      if (!p.alive) return;
      const person = kit.S.players.find((player) => player.id === p.id);
      if (def.body) { def.body(ctx,p,i,{person,frame,palette:ARENA_COLORS,isMe:p.id===kit.S.you?.id}); return; }
      const t = frame.elapsed - (p.jumpUntil - 550), height = t >= 0 && t < 550 ? Math.sin(t / 550 * Math.PI) * 35 : 0;
      ctx.save(); ctx.globalAlpha = p.immuneUntil > frame.elapsed ? .65 : 1;
      ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = ARENA_COLORS[i % ARENA_COLORS.length]; ctx.strokeStyle = p.id === kit.S.you?.id ? '#fff' : '#152523'; ctx.lineWidth = p.id === kit.S.you?.id ? 5 : 3;
      ctx.beginPath(); ctx.arc(p.x, p.y - height, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.textAlign = 'center'; ctx.font = '28px system-ui'; ctx.fillStyle = '#152523'; ctx.fillText(person?.avatar || String(i + 1), p.x, p.y + 10 - height);
      ctx.font = `bold ${arenaText(25)}px system-ui`; ctx.lineWidth = 7; ctx.strokeStyle = '#13201c'; ctx.strokeText(person?.name || '?', p.x, Math.max(26, p.y - 34 - height)); ctx.fillStyle = '#fff'; ctx.fillText(person?.name || '?', p.x, Math.max(26, p.y - 34 - height));
      if (frame.crown?.holder === p.id && !X?.paints?.crown) { ctx.font = '44px system-ui'; ctx.fillStyle = '#ffdb74'; ctx.fillText('♛', p.x, p.y - 58); }
      ctx.restore();
    });
    X?.paint?.(ctx, { frame, previous, bodies, now, S: kit.S });
    stage.countdown(ctx);
  }
  function bind() {
    if (parked) return;
    stage.show();
    document.querySelectorAll('[data-rt-dir]').forEach((button) => {
      if (button.dataset.bound) return; button.dataset.bound = 'true';
      button.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!stage.active() || !stage.me()?.alive) return; button.setPointerCapture(e.pointerId); stage.held.set(e.pointerId, button.dataset.rtDir); pump(true); });
      const end = (e) => { if (stage.held.delete(e.pointerId)) pump(true); };
      button.addEventListener('pointerup', end); button.addEventListener('pointercancel', end); button.addEventListener('lostpointercapture', end);
    });
    const jumpButton = stage.part('[data-rt-jump]');
    if (jumpButton && !jumpButton.dataset.bound) { jumpButton.dataset.bound = 'true'; jumpButton.addEventListener('click', () => { jump = true; pump(true); }); }
    const stop = stage.part('[data-rt-stop]');
    if (stop && !stop.dataset.bound) { stop.dataset.bound = 'true'; stop.addEventListener('click', release); }
    def.bind?.(kit.S, { canvas: stage.canvas, frame: () => stage.frame, active: stage.active, fit: stage.fit, part: stage.part, pump });
  }
  const controls = (S) => I18n.html`<div class="rt-controls"><div class="rt-pad" role="group" aria-label="Bewegungssteuerung">${[['up', '↑', 'Nach oben bewegen'], ['left', '←', 'Nach links bewegen'], ['down', '↓', 'Nach unten bewegen'], ['right', '→', 'Nach rechts bewegen']].map(([dir, icon, label]) => `<button class="btn rt-dir rt-${dir}" type="button" data-rt-dir="${dir}" aria-label="${I18n.t(label)}">${icon}</button>`).join('')}<button class="btn rt-stop" type="button" data-rt-stop aria-label="Bewegung stoppen">●</button></div>${S.g?.jumping ? I18n.html('<button class="btn btn-brass rt-jump" type="button" data-rt-jump>Springen</button>') : I18n.html('<p class="rt-keyhint">Pfeiltasten / WASD<br>Richtung halten zum Bewegen</p>')}</div>`;
  const kit = kitGame({
    id: def.id, get name(){return def.name;}, ring: false, direction: false, playerActions: false, roundWord: I18n.t('Runde'), get short(){return def.short;}, intro: def.intro, lobby:def.lobby,
    get rules(){return def.rules || I18n.html`<h3>${uiText(def.name)}</h3><ul>${def.short.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><p>Pfeiltasten oder WASD zum Bewegen; Richtungsknöpfe am Handy halten. Leertaste oder Sprungknopf zum Springen. Bei Tabwechsel oder fehlenden Eingaben bleibt die Figur stehen; die Runde läuft weiter.</p>`;},
    onState(S) {
      seq = Math.max(seq, S.g?.inputSeq || 0);
      if (S.g) stage.accept(S.g);
      if (S.gamePaused || S.phase !== 'playing') release();
      stage.input(stage.mine() && socket.connected && !S.gamePaused && S.you?.inRound);
    },
    status: () => I18n.t('Alle spielen gleichzeitig'),
    playerInfo: (p) => I18n.count(p.pts || 0, 'Pkt.', 'pt|pts'),
    hint: (S) => S.you?.inRound ? def.hint : I18n.t('Du schaust zu – beim nächsten Start kannst du mitspielen.'),
    keepMain: keepsArena,
    main(S) {
      const G = S.g;
      return I18n.html`<section class="rt-wrap" aria-label="${uiText(def.name)} Arena"><div class="rt-head"><span class="rt-label">${uiText(def.tag)}</span><b id="rt-state">${I18n.t('Arena bereit')}</b><span id="rt-time"></span></div><canvas id="rt-canvas" lang="${I18n.language}" width="900" height="600" data-run="${esc(G.runId)}" role="img" aria-label="Gemeinsames Spielfeld. Deine Figur hat einen weißen Rand. Status und Punkte stehen unter dem Feld."></canvas>${arenaScores(S)}</section>`;
    },
    dock: (S) => def.dock ? def.dock(S,controls(S)) : controls(S),
    onClick: (el,S,e) => def.onClick?.(el,S,e),
    dockKey: (S) => `${S.g?.runId}`,
    afterRender: bind,
    onHide() { stage.hide(); jump = false; def.release?.(); },
  });
  return kit;
}
