// RF-04: gemeinsame technische Schritte der Räume – Zuguhr, Eingaben der Echtzeitarenen, Textabgabe der Zeichenspiele.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES } from '../games/index.js';
import { TurnRoom } from '../server/turn-room.js';
import { STEP_MS } from '../games/realtime-room.js';

/** Raum mit laufender Runde. Alle sitzen, sind verbunden und menschlich, dazu ein Zuschauer. */
function playing(t, game, settings = {}, people = 0) {
  const changes = [], room = GAMES[game].create('RF04', settings, (kind) => changes.push(kind)); room.game = game;
  t.after(() => room.dispose());
  const ids = Array.from({ length: Math.max(people, room.opts.minPlayers) }, (_, i) => { const p = room.addPlayer('Person ' + i, null); p.connected = true; room.sit(p.id); return p.id; });
  const watcher = room.addPlayer('Zuschauer', null); watcher.connected = true;
  room.start(ids[0]); room.afterChange();
  return { room, ids, host: ids[0], watcher: watcher.id, changes };
}
const mockClock = (t) => t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });

// ---------- Zuguhr ----------
const timed = Object.values(GAMES).filter((game) => { const r = game.create('X', {}, () => {}); try { return r instanceof TurnRoom && 'turnTime' in r.settings; } finally { r.dispose(); } }).map((game) => game.id);

test('Zuguhr: Rundenende und Abbruch halten sie an, der Raum bleibt danach spielbar', (t) => {
  mockClock(t);
  assert.ok(timed.length > 30);
  for (const game of timed) {
    const { room, host, ids } = playing(t, game, { turnTime: 60 });
    const running = Boolean(room.turnTimer);
    if (room.phase !== 'playing') continue;
    room.abortRound(host);
    assert.deepEqual([room.turnTimer ?? null, room.deadline ?? null, room.timerKey ?? null], [null, null, null], game + ' nach dem Abbruch');
    room.afterChange(); room.start(host); room.afterChange();
    assert.equal(Boolean(room.turnTimer), running, game + ': neue Runde, Uhr wie vorher');
    if (room.phase !== 'playing') continue;
    room.finishRound([ids[1]], 'Ende'); // vor afterChange: Die Ansicht zeigt sofort keine Frist mehr
    assert.deepEqual([room.turnTimer ?? null, room.view(host).deadline ?? null], [null, null], game + ' nach dem Rundenende');
  }
});

test('Monopoly: Das Zeitlimit beendet die Partie ohne übrige Takte, der Raum ist danach nicht geschlossen', (t) => {
  mockClock(t);
  const { room, host, changes } = playing(t, 'monopoly', { timeLimit: 1, turnTime: 180 });
  assert.equal(room.deadline, room.clock.now() + 180_000);
  t.mock.timers.tick(60_000);
  assert.equal(room.phase, 'over'); assert.equal(room.view(host).deadline, null);
  assert.equal(room.clock.timers.size, 0); assert.equal(changes.at(-1), 'state');
  const later = room.clock.setTimeout(() => changes.push('fremd'), 500); // gehört nicht dem Spiel und darf ein Partieende überleben
  room.start(host); room.afterChange();
  room.abortRound(host); room.afterChange();
  assert.deepEqual([...room.clock.timers], [later]);
  t.mock.timers.tick(500); assert.equal(changes.at(-1), 'fremd');
});

test('Eigene Fristen: Versteigerung, Antwort auf eine Forderung und das Aufdecken bei Sechs nimmt', (t) => {
  mockClock(t);
  const { room: board } = playing(t, 'monopoly', { turnTime: 45, auctionTime: 15 });
  board.auction = { field: 1, participants: [...board.order], passed: [], leader: null, bid: 0 }; board.moveNo++; board.afterChange();
  assert.equal(board.deadline - board.clock.now(), 15_000);
  const { room: deal, ids } = playing(t, 'monopoly-deal', { turnTime: 60, responseTime: 20 });
  assert.equal(deal.deadline - deal.clock.now(), 60_000);
  deal.pending = { kind: 'payment', actor: ids[0], targets: [ids[1]], amount: 5, index: 0, stage: 'react', blocked: false, chain: [] }; deal.nextTarget(); deal.moveNo++; deal.afterChange();
  assert.equal(deal.currentId, ids[1], 'die Forderung wartet auf die andere Person');
  assert.equal(deal.deadline - deal.clock.now(), 20_000);
  const { room: cows, changes } = playing(t, 'sechs-nimmt', { turnTime: 30 }, 3);
  assert.equal(cows.deadline - cows.clock.now(), 30_000);
  for (const id of cows.order) cows.choose(id, cows.hands[id][0]);
  cows.afterChange(); assert.equal(cows.stage, 'reveal'); assert.equal(cows.deadline - cows.clock.now(), 650);
  const before = changes.length; t.mock.timers.tick(650);
  assert.notEqual(cows.stage + cows.index, 'reveal0'); assert.ok(changes.length > before, 'läuft ohne Zutun weiter');
});

test('Schach: Die Bedenkzeit läuft je Stellung einmal an; ein zu früher Takt beendet nichts und bleibt nicht hängen', (t) => {
  mockClock(t);
  const { room, ids, watcher } = playing(t, 'schach', { clock: '10+0' });
  const white = room.order[0], black = room.order[1], first = room.turnTimer, total = room.deadline - room.clock.now();
  assert.ok(first && total > 0);
  room.offerDraw(black); room.afterChange(); room.view(watcher); room.afterChange();
  assert.equal(room.turnTimer, first, 'Remisangebot und Zuschauer starten die Uhr nicht neu');
  t.mock.timers.tick(1000);
  const legal = room.gameView(white).legal[0]; room.move(white, { ...legal, key: room.key, revision: room.revision }); room.afterChange();
  assert.notEqual(room.turnTimer, first); assert.equal(room.deadline - room.clock.now(), total, 'Schwarz hat noch die volle Zeit');
  // Der Takt feuert eine Millisekunde zu früh
  const remaining = room.remaining.bind(room); let early = true;
  room.remaining = () => { const out = remaining(); if (early) out.b = Math.max(1, out.b); return out; };
  const history = room.history.length; t.mock.timers.tick(total);
  assert.equal(room.phase, 'playing'); assert.equal(room.history.length, history, 'kein Zug für einen Menschen'); assert.ok(room.turnTimer);
  early = false; t.mock.timers.tick(1);
  assert.equal(room.phase, 'over'); assert.deepEqual(room.result.winners, [white]); assert.equal(room.reason, 'time');
  assert.equal(ids.length, 2);
});

// ---------- Echtzeitarenen ----------
const arenas = { broeckelboden: 'RealtimeRoom', 'jaeger-schatten': 'PartyArenaRoom', geschenkfaenger: 'ArcadeRoom', schubsarena: 'ExpeditionRoom', geschenkdiebe: 'WorkshopRoom' };
for (const [game, base] of Object.entries(arenas)) {
  test(`Eingabe ${game} (${base}): gleiche Prüfungen und Meldungen in allen Arenen`, (t) => {
    const { room, ids: [a, b], host, watcher } = playing(t, game, {}, 3);
    let seq = 0;
    const steer = (id, extra = {}) => room.input(id, { runId: room.runId, round: room.roundNo, seq: ++seq, x: 1, y: 0, ...extra });
    room.elapsed = 0;
    steer(a); assert.deepEqual([room.inputs.get(a).x, room.inputs.get(a).seq], [1, 1]);
    assert.throws(() => steer(a, { seq: 1 }), /veraltet/);
    for (const extra of [{ x: 2 }, { y: 0.5 }, { x: '1' }, { seq: 0 }, { seq: 1.5 }, { seq: 2e9 }, { jump: 'ja' }]) assert.throws(() => steer(a, extra), /Ungültige Bewegung/, JSON.stringify(extra));
    if (base !== 'RealtimeRoom') assert.throws(() => steer(a, { jump: true }), /Ungültige Bewegung/);
    for (const extra of [{ runId: 'fremd' }, { round: 99 }]) assert.throws(() => steer(a, extra), /laufenden Runde/);
    assert.throws(() => steer(watcher), /schaust gerade zu/);
    room.bodies.find((p) => p.id === b).alive = false; assert.throws(() => steer(b), /schaust gerade zu/);
    room.setGamePaused(host, true); assert.throws(() => steer(a), /angehalten/);
    const { tickNo, elapsed } = room; room.step(); assert.deepEqual([room.tickNo, room.elapsed], [tickNo, elapsed], 'in der Pause steht die Spielzeit');
    room.setGamePaused(host, false); room.step(); assert.deepEqual([room.tickNo, room.elapsed], [tickNo + 1, elapsed + STEP_MS]);
    assert.equal(room.inputs.get(a).seq, 1, 'abgelehnte Eingaben ändern nichts');
  });
}

test('Arena: Ausstieg beendet die Partie ohne Wertung und ohne stehen gebliebene Frist', (t) => {
  const { room, ids: [a, b], host } = playing(t, 'jaeger-schatten', {}, 3);
  assert.ok(room.deadline);
  room.stand(b);
  assert.equal(room.phase, 'over'); assert.equal(room.view(host).deadline, null); assert.equal(room.loop, null);
  assert.deepEqual(room.result.winners, []); assert.equal(room.scores[a] ?? 0, 0);
});

test('Bots ruhen, solange kein Mensch verbunden ist', (t) => {
  const { room, ids } = playing(t, 'broeckelboden', {}, 3);
  assert.equal(room.humanOnline(), true);
  for (const p of room.players.values()) p.connected = false;
  assert.equal(room.humanOnline(), false);
  Object.assign(room.players.get(ids[2]), { bot: true, connected: true }); assert.equal(room.humanOnline(), false, 'ein Bot zählt nicht');
  room.players.get(ids[1]).connected = true; assert.equal(room.humanOnline(), true);
  room.players.get(ids[1]).kicked = true; assert.equal(room.humanOnline(), false);
});

// ---------- Namen und Doppelungen ----------
test('Kein Spiel überdeckt act() der Raumklasse: Die Aktionsanzeige bleibt für alle dieselbe', () => {
  for (const game of Object.values(GAMES)) {
    const room = game.create('NAME', {}, () => {});
    try { if (room instanceof TurnRoom) assert.equal(room.act, TurnRoom.prototype.act, game.id); } finally { room.dispose(); }
  }
});

test('Die Zuguhr und die Eingabeprüfung der Arenen haben je eine Umsetzung', () => {
  const read = (path) => readFileSync(new URL('../games/' + path, import.meta.url), 'utf8');
  for (const file of ['monopoly/room.js', 'monopoly-deal/room.js', 'sechs-nimmt/room.js', 'schach/room.js', 'exploding-deck/room.js']) assert.doesNotMatch(read(file), /turnTimer|syncTimer\s*\(/, file);
  for (const file of ['party-arena-room.js', 'arcade-room.js', 'expedition-room.js']) assert.doesNotMatch(read(file), /gehört nicht zur laufenden Runde|INPUT_TTL|tickNo\+\+/, file);
});

// ---------- Zehntausend, letzte Runde (QC-F-231) ----------
test('Zehntausend: In der letzten Runde hat jeder genau einen Zug, auch wenn jemand aussteigt', (t) => {
  let checked = 0;
  for (let seed = 1; seed <= 400; seed++) {
    let state = seed; const random = (n) => { state = Math.imul(state, 1103515245) + 12345 & 0x7fffffff; return (state >> 8) % n; };
    const { room, ids } = playing(t, 'zehntausend', { turnTime: 0, lastRound: true }, 3 + seed % 4);
    for (let i = random(ids.length); i > 0; i--) room.next(1);
    const by = room.currentId, turns = {};
    room.final = { by, left: new Set(room.order.filter((id) => id !== by)) };
    room.banked = Object.fromEntries(room.order.map((id) => [id, id === by ? 10_000 : 0]));
    room.endTurn(by);
    while (room.phase === 'playing') {
      const id = room.currentId; assert.ok(room.final.left.has(id), 'nur wer noch einen Zug hat');
      turns[id] = (turns[id] || 0) + 1;
      if (random(3) === 0) { const leaves = random(2) ? id : room.order[random(room.order.length)]; room.stand(leaves); if (leaves === id) { delete turns[id]; continue; } if (room.phase !== 'playing') break; if (room.currentId !== id) continue; }
      room.endTurn(id);
    }
    assert.ok(Object.values(turns).every((n) => n === 1), JSON.stringify(turns)); assert.equal(turns[by], undefined); checked++;
  }
  assert.equal(checked, 400);
});

// ---------- Tisch verlassen ----------
test('Verlässt jemand den Tisch, sehen alle anderen den Raum weiter: Lobby, laufende Runde, Rundenende und Abbruch', () => {
  let checked = 0;
  for (const game of Object.values(GAMES)) for (const moment of ['Lobby', 'Runde', 'Ende', 'Abbruch']) {
    const room = game.create('LEAVE', { turnTime: 0 }, () => {}); room.game = game.id;
    try {
      const count = Math.min(room.opts?.maxPlayers ?? game.maxPlayers ?? 9, Math.max(3, room.opts?.minPlayers ?? 2));
      const ids = Array.from({ length: count }, (_, i) => { const p = room.addPlayer('Person ' + i, null); p.connected = true; if (room.table) room.sit(p.id, i); else room.sit(p.id); return p.id; });
      const watcher = room.addPlayer('Zuschauer', null); watcher.connected = true;
      if (moment !== 'Lobby') { room.start(ids[0]); room.afterChange(); }
      if (moment === 'Ende') { if (!room.finishRound) continue; room.finishRound([ids[1]], 'Ende'); room.afterChange(); }
      if (moment === 'Abbruch') { room.abortRound(ids[0]); room.afterChange(); }
      room.remove(ids[0]); room.afterChange();
      for (const id of [...ids.slice(1), watcher.id]) if (room.players.has(id)) assert.doesNotThrow(() => JSON.stringify(room.view(id)), `${game.id}, ${moment}`);
      assert.doesNotThrow(() => JSON.stringify(room.snapshot()), `${game.id}, ${moment}`); checked++;
    } finally { room.dispose(); }
  }
  assert.ok(checked > 300, String(checked));
});
