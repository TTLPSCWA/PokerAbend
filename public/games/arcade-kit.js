// Gemeinsame Oberfläche der Arcade-Spiele (Geschenkfänger, Rhythmus-Rausch, Stillgestanden!, Bomben-Duell).
// Der Client zeigt nur Server-Frames an und sendet Eingaben. Zeitbasis ist die Serverzeit: frame.elapsed + Zeit seit Empfang.
// Gezeichnet wird mit requestAnimationFrame auf einem Canvas; der statische Hintergrund liegt einmal in einem Zwischenbild.
'use strict';
const LANE_KEYS = { d: 0, f: 1, j: 2, k: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
function arcadeGame(def) {
  const tx = I18n.content;
  const flash = [0, 0, 0, 0];
  let seq = 0, cmdSeq = 0, sentAt = 0, lastSig = '', bg = null, bgRun = '';
  const perf = window.ArcadePerf = window.ArcadePerf || { frames: 0, total: 0, max: 0 };
  const person = (id) => kit.S.players.find((p) => p.id === id);
  const stage = arenaStage({
    id: def.id, getKit: () => kit, draw, pump, release,
    reset() { seq = 0; lastSig = ''; },
    changed: cue,
    state: (frame, S) => frame.elapsed < 0 ? `${tx('Start in', 'Starting in')} ${Math.ceil(-frame.elapsed / 1000)}${frame.total > 1 ? ` · ${tx('Runde', 'Round')} ${frame.q + 1}/${frame.total}` : ''}` : S.phase !== 'playing' ? tx('Runde beendet', 'Round finished') : !stage.me()?.alive ? tx('Du schaust zu', 'You are watching') : def.state(frame, S),
    row: (p, frame) => def.row(p, frame),
    key(name, e) {
      const { kind, lanes } = stage.frame || {}, space = e.code === 'Space';
      if (kind === 'rhythm') { // Bahnen statt Richtungen
        const lane = name in LANE_KEYS ? LANE_KEYS[name] : space && lanes === 1 ? 0 : -1;
        if (lane >= 0) { e.preventDefault(); if (!e.repeat) tap(lanes === 1 ? 0 : lane); }
        return true;
      }
      if (!space) return false;
      e.preventDefault();
      if (kind === 'bomb') { if (!e.repeat) bomb(); } else if (kind === 'freeze') stage.press('up');
      return true;
    },
    keyUp(name, e) { // Leertaste = Laufen, sonst hält sie keine Richtung
      if (e.code !== 'Space') return false;
      if (stage.frame?.kind === 'freeze') stage.lift('up');
      return true;
    },
  });
  // Geschätzte Serverzeit jetzt: bei Pause und Countdown wie im letzten Frame.
  const serverTime = (now) => stage.frame ? stage.frame.elapsed + (kit.S?.gamePaused ? 0 : Math.min(250, Math.max(0, now - stage.received))) : 0;

  function cue(next, old) {
    const id = kit.S.you?.id, a = old?.bodies.find((p) => p.id === id), b = next.bodies.find((p) => p.id === id);
    let name = null;
    if (next.elapsed < 0 && old && Math.ceil(-next.elapsed / 1000) < Math.ceil(-old.elapsed / 1000)) name = 'countdown';
    else if (a && b) {
      if (next.kind === 'gift' || next.kind === 'rhythm') name = b.points > a.points ? 'crown' : b.points < a.points ? 'hit' : null;
      if (next.kind === 'freeze') name = b.hitAt > a.hitAt ? 'hit' : next.signal !== old.signal && next.signal !== 'green' ? 'warn' : null;
      if (next.kind === 'bomb') name = a.alive && !b.alive ? 'hit' : next.bombs.length > old.bombs.length ? 'warn' : null;
    }
    const owned = stage.experience()?.frame?.(next, old, kit.S, name);
    if (name) { if (!owned) GameDesign.sound(def.id, name); if (name === 'hit') GameDesign.pulse($('#kg'), 'hit'); }
  }
  // ----- Eingaben -----
  const emitBase = () => ({ runId: stage.frame.runId, round: stage.frame.round, ack: stage.frame.tick });
  const playing = () => socket.connected && stage.frame && stage.me()?.alive && kit.S.you?.inRound; // ohne Verbindung sammeln sich keine Eingaben an
  function vector() {
    const v = stage.direction();
    if (stage.frame.kind === 'gift') v.y = 0;
    if (stage.frame.kind === 'freeze') { v.x = 0; v.y = stage.pressing('up') ? -1 : 0; }
    return v;
  }
  function pump(force = false) {
    if (!stage.mine() || kit.S.gamePaused || !playing() || stage.frame.kind === 'rhythm') return;
    const now = performance.now(), v = stage.active() ? vector() : { x: 0, y: 0 }, sig = `${v.x}:${v.y}`;
    if (!force && (now - sentAt < 120 || (sig === lastSig && now - sentAt < 200))) return;
    seq = Math.max(seq, kit.S.g?.inputSeq || 0) + 1;
    socket.emit('steer', { ...emitBase(), seq, ...v }, () => {});
    sentAt = now; lastSig = sig;
  }
  function command(event, extra) {
    if (!stage.active() || !playing() || stage.frame.elapsed < 0) return;
    cmdSeq = Math.max(cmdSeq, kit.S.g?.cmdSeq || 0) + 1;
    socket.emit(event, { ...emitBase(), seq: cmdSeq, ...extra }, () => {});
  }
  const tap = (lane) => { flash[lane] = performance.now(); command('arcTap', { lane, at: Math.round(serverTime(performance.now())) }); };
  const bomb = () => command('arcAct', {});
  function release() { stage.letGo(); pump(true); }

  // ----- Zeichnen -----
  function view(now) {
    const { frame, previous } = stage, alpha = stage.alpha(now);
    const bodies = frame.bodies.map((p, i) => { const old = previous?.bodies.find((b) => b.id === p.id) || p; return { ...p, i, x: old.x + (p.x - old.x) * alpha, y: old.y + (p.y - old.y) * alpha, prog: old.prog === undefined ? p.prog : old.prog + (p.prog - old.prog) * alpha }; });
    return { f: frame, prev: previous, t: serverTime(now), alpha, now, bodies, me: bodies.find((p) => p.id === kit.S.you?.id), S: kit.S, flash, name: (id) => person(id)?.name || '?', avatar: (id) => person(id)?.avatar || '', color: (i) => ARENA_COLORS[i % ARENA_COLORS.length], self: kit.S.you?.id };
  }
  function draw(ctx, now) {
    const { frame, previous } = stage, t0 = performance.now(), a = frame.arena;
    const X = stage.experience(), bgKey = def.id + (X?.backdrop ? ':xp' : '');
    if (!bg || bgRun !== bgKey) {
      bg = document.createElement('canvas'); bg.width = a.width; bg.height = a.height; bgRun = bgKey;
      if (!X?.backdrop?.(bg.getContext('2d'), frame, kit.S)) def.background(bg.getContext('2d'));
    }
    const floor = X?.backdrop ? null : stage.floor();
    if (floor) ctx.clearRect(0, 0, a.width, a.height);
    ctx.drawImage(floor || bg, 0, 0);
    const v = view(now);
    def.paint(ctx, v);
    X?.paint?.(ctx, { frame, previous, bodies: v.bodies, now, S: kit.S, view: v });
    stage.countdown(ctx); // die Runde steht schon in der Kopfzeile
    const spent = performance.now() - t0; perf.frames++; perf.total += spent; perf.max = Math.max(perf.max, spent);
  }
  function bind() {
    if (parked) return;
    stage.show();
    const press = (button, fn, end) => {
      if (button.dataset.bound) return; button.dataset.bound = 'true';
      button.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!stage.active() || !stage.me()?.alive) return; button.setPointerCapture?.(e.pointerId); button.classList.add('is-down'); fn(e); });
      const up = (e) => { button.classList.remove('is-down'); end?.(e); };
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(name, up);
    };
    document.querySelectorAll('[data-arc-hold]').forEach((b) => press(b, (e) => { stage.held.set(e.pointerId, b.dataset.arcHold); pump(true); }, (e) => { if (stage.held.delete(e.pointerId)) pump(true); }));
    document.querySelectorAll('[data-arc-tap]').forEach((b) => press(b, () => tap(Number(b.dataset.arcTap))));
    document.querySelectorAll('[data-arc-act]').forEach((b) => press(b, bomb));
  }
  const dirButton = (d, icon, de, en) => `<button class="btn rt-dir rt-${d}" type="button" data-arc-hold="${d}" aria-label="${esc(tx(de, en))}">${icon}</button>`;
  function controls(S) {
    const kind = def.kind, lanes = S.g?.lanes || 4;
    if (kind === 'gift') return `<div class="rt-controls arc-two">${['left', 'right'].map((d) => `<button class="btn arc-big" type="button" data-arc-hold="${d}" aria-label="${esc(d === 'left' ? tx('Korb nach links', 'Basket left') : tx('Korb nach rechts', 'Basket right'))}">${d === 'left' ? '←' : '→'}</button>`).join('')}</div>`;
    if (kind === 'freeze') return `<div class="rt-controls"><button class="btn btn-brass arc-run" type="button" data-arc-hold="up" aria-label="${esc(tx('Laufen, gedrückt halten', 'Run, hold down'))}">▲ ${tx('Laufen', 'Run')}</button><p class="rt-keyhint">${tx('↑ / W / Leertaste halten', 'Hold ↑ / W / Space')}</p></div>`;
    if (kind === 'rhythm') return `<div class="rt-controls arc-lanes" style="--lanes:${lanes}">${Array.from({ length: lanes }, (_, i) => `<button class="btn arc-pad" type="button" data-arc-tap="${i}" aria-label="${esc(tx('Bahn', 'Lane'))} ${i + 1}"><b>${lanes === 1 ? '●' : 'DFJK'[i]}</b></button>`).join('')}</div>`;
    return `<div class="rt-controls"><div class="rt-pad" role="group" aria-label="${esc(tx('Bewegungssteuerung', 'Movement controls'))}">${dirButton('up', '↑', 'Nach oben', 'Up')}${dirButton('left', '←', 'Nach links', 'Left')}${dirButton('down', '↓', 'Nach unten', 'Down')}${dirButton('right', '→', 'Nach rechts', 'Right')}</div><button class="btn btn-brass rt-jump" type="button" data-arc-act aria-label="${esc(tx('Bombe legen', 'Place bomb'))}"><svg class="arc-bomb" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="15" r="7.5" fill="#1a1d22" stroke="#fff" stroke-width="1.5"/><path d="M15 9l3-3" stroke="#e8c78a" stroke-width="2.5" stroke-linecap="round"/><circle cx="19.5" cy="4.5" r="2.5" fill="#ffb347"/></svg> ${tx('Bombe', 'Bomb')}</button></div>`;
  }
  const title = () => tx(def.de, def.en);
  const kit = kitGame({
    id: def.id, get name() { return title(); }, ring: false, direction: false, roundWord: tx('Runde', 'Round'),
    get short() { return def.rules.map((r) => tx(r[0], r[1])); },
    get rules() { return `<h3>${esc(title())}</h3><ul>${def.rules.map((r) => `<li>${esc(tx(r[0], r[1]))}</li>`).join('')}</ul><p>${esc(tx(def.fair[0], def.fair[1]))}</p>`; },
    lobby() { return `<section class="arc-lobby" style="--arc-bg:${def.colors[0]};--arc-accent:${def.colors[1]}">${GameDesign.banner(def.id)}<p class="arc-tag">${uiText(def.tag)}</p><h2>${esc(title())}</h2><p>${esc(tx(def.brief[0], def.brief[1]))}</p><p>${tx('Spielbar mit Tastatur oder Touch.','Play with keyboard or touch.')}</p></section>`; },
    onState(S) {
      seq = Math.max(seq, S.g?.inputSeq || 0);
      cmdSeq = Math.max(cmdSeq, S.g?.cmdSeq || 0);
      if (S.g) stage.accept(S.g);
      if (S.gamePaused || S.phase !== 'playing') release();
      stage.input(stage.mine() && socket.connected && !S.gamePaused && S.you?.inRound && def.kind !== 'rhythm');
    },
    status: () => tx('Alle spielen gleichzeitig', 'Everyone plays simultaneously'),
    playerInfo: (p) => `${I18n.count(p.pts || 0, 'Pkt.', 'pt|pts')}${p.eliminated ? ' · ' + tx('ausgeschieden', 'eliminated') : ''}`,
    hint: (S) => S.you?.inRound ? tx(def.hint[0], def.hint[1]) : tx('Du schaust zu – beim nächsten Start kannst du mitspielen.', 'You are watching – you can join the next start.'),
    keepMain: keepsArena,
    main(S) {
      const G = S.g;
      return `<section class="rt-wrap" aria-label="${esc(title())}"><div class="rt-head"><span class="rt-label">${uiText(def.tag)}</span><b id="rt-state">${tx('Arena bereit', 'Arena ready')}</b><span id="rt-time"></span></div><canvas id="rt-canvas" lang="${I18n.language}" width="900" height="600" data-run="${esc(G.runId)}" role="img" aria-label="${esc(tx(def.alt[0], def.alt[1]))}"></canvas><ul class="rt-scores">${G.bodies.map((p, i) => `<li style="--player:${ARENA_COLORS[i % ARENA_COLORS.length]}"><b>${BacklogKit.name(S, p.id)}${p.id === S.you?.id ? ' ' + tx('(du)', '(you)') : ''}</b><span data-rt-player="${esc(p.id)}"></span></li>`).join('')}</ul></section>`;
    },
    dock: controls,
    dockKey: (S) => `${S.g?.runId}:${S.g?.lanes}`,
    afterRender: bind,
    onHide: stage.hide,
  });
  return kit;
}

// Kleine Zeichenhilfen, von allen vier Spielen genutzt.
const ArcadeDraw = {
  token(ctx, p, v, y = p.y, r = 22) {
    ctx.save(); ctx.fillStyle = '#0007'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, r + 2, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = v.color(p.i); ctx.strokeStyle = p.id === v.self ? '#fff' : '#152523'; ctx.lineWidth = p.id === v.self ? 5 : 3;
    ctx.beginPath(); ctx.arc(p.x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = '26px system-ui'; ctx.fillStyle = '#152523'; ctx.fillText(v.avatar(p.id) || String(p.i + 1), p.x, y + 9);
    ctx.restore();
  },
  label(ctx, text, x, y, size = 22) {
    ctx.save(); ctx.textAlign = 'center'; ctx.font = `bold ${arenaText(size)}px system-ui`; ctx.lineWidth = 6; ctx.strokeStyle = '#13201c'; ctx.strokeText(text, x, y); ctx.fillStyle = '#fff'; ctx.fillText(text, x, y); ctx.restore();
  },
};
