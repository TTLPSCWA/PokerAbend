import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { startServer } from './helpers/server.js';
import { socketClients, wait, until } from './helpers/socket.js';

let server, URL;
before(async () => { server = await startServer({ prefix: 'poker-pause-', env: { CREATE_LIMIT: "20" } }); URL = server.url; });
after(() => server.stop());
const client = socketClients(() => URL);
after(() => client.closeAll());
for (const game of ['maumau', 'schaetzmeister', 'pfeilfieber', 'kronenjagd']) {
  test(`${game}: Host-Pause gilt über Socket für alle, Reconnect und Hostwechsel`, async () => {
    const a = client(), b = client(), watcher = client();
    try {
      const created = await a.ask('create', { game, name: 'Anna' }); assert.ok(created.ok, created.error);
      const joined = await b.ask('join', { code: created.code, name: 'Ben' }); assert.ok(joined.ok, joined.error);
      assert.ok((await watcher.ask('join', { code: created.code, name: 'Zuschauer' })).ok);
      assert.equal((await a.ask('gamePause', { paused: true })).ok, false, 'vor Spielstart keine Pause');
      await a.ask('sit'); await b.ask('sit'); assert.ok((await a.ask('start')).ok);
      assert.equal((await b.ask('gamePause', { paused: true })).ok, false);
      assert.equal((await watcher.ask('gamePause', { paused: true })).ok, false);
      assert.equal((await a.ask('gamePause', { paused: 'true' })).ok, false);
      assert.ok((await a.ask('gamePause', { paused: true })).ok);
      await until(() => a.state?.gamePaused && b.state?.gamePaused && watcher.state?.gamePaused);
      const before = structuredClone(a.state);
      assert.ok((await a.ask('gamePause', { paused: true })).ok);
      for (const event of ['start', 'settings', 'programStart', 'programNext', 'switchGame', 'addBot', 'sit', 'stand']) {
        const result = await a.ask(event, { game: 'kniffel' });
        assert.equal(result.ok, false, event); assert.match(result.error, /angehalten/, event);
      }
      await wait(250); // Negativnachweis: Spieltakt und Stufenuhr dürfen in dieser Zeit nicht weiterlaufen
      b.disconnect(); b.connect();
      assert.ok((await b.ask('join', { code: created.code, token: joined.token })).ok);
      await until(() => b.state?.gamePaused && a.state.players.find((p) => p.name === 'Ben')?.connected);
      assert.equal(a.state.now, before.now);
      assert.deepEqual(a.state.g, before.g, 'automatische Züge und Stufen bleiben stehen');
      const newHost = b.state.you.id;
      assert.ok((await a.ask('makeHost', { id: newHost })).ok);
      assert.equal((await a.ask('gamePause', { paused: false })).ok, false, 'alter Host kann nicht fortsetzen');
      assert.ok((await b.ask('gamePause', { paused: false })).ok);
      await until(() => !b.state.gamePaused && !watcher.state.gamePaused);
      assert.ok((await b.ask('gamePause', { paused: true })).ok);
      assert.ok((await b.ask('abortRound')).ok, 'Abbrechen bleibt möglich');
      await until(() => !b.state.gamePaused && b.state.phase !== 'playing');
      assert.ok((await b.ask('closeTable')).ok);
    } finally { a.disconnect(); b.disconnect(); watcher.disconnect(); }
  });
}

test('QC-12: Entfernen in der Pause ist erlaubt, wirkt aufs Spiel aber erst nach dem Fortsetzen', async () => {
  const a = client(), b = client();
  try {
    const created = await a.ask('create', { game: 'maumau', name: 'Anna' }); assert.ok(created.ok, created.error);
    assert.ok((await b.ask('join', { code: created.code, name: 'Ben' })).ok);
    await a.ask('sit'); await b.ask('sit'); assert.ok((await a.ask('start')).ok);
    await until(() => b.state?.phase === 'playing');
    const ben = b.state.you.id;
    const kicked = new Promise((resolve) => b.once('kicked', () => resolve(true)));
    assert.ok((await a.ask('gamePause', { paused: true })).ok);
    const result = await a.ask('kick', { id: ben });
    assert.ok(result.ok, result.error);
    assert.equal(await kicked, true, 'Ben erfährt sofort, dass er entfernt wurde');
    await until(() => a.state.gamePaused);
    assert.equal(a.state.phase, 'playing', 'in der Pause endet die Runde nicht');
    assert.equal(a.state.result, null);
    assert.ok((await a.ask('gamePause', { paused: false })).ok);
    await until(() => a.state.phase === 'over');
  } finally { a.disconnect(); b.disconnect(); }
});

test('Blackjack: Socket-Pause bewahrt den Einsatzstand auch nach Reconnect', async () => {
  const host = client(), watcher = client();
  try {
    const created = await host.ask('create', { game: 'blackjack', name: 'Anna' });
    assert.ok(created.ok, created.error);
    const joined = await watcher.ask('join', { code: created.code, name: 'Robin' });
    assert.ok(joined.ok, joined.error);
    assert.ok((await host.ask('sit')).ok);
    assert.ok((await host.ask('start')).ok);
    await until(() => host.state?.g?.step === 'bet');
    assert.ok((await host.ask('gamePause', { paused: true })).ok);
    await until(() => host.state?.gamePaused && watcher.state?.gamePaused);
    const before = structuredClone(host.state.g);
    const events = [
      ['bet', { amount: 10 }], ['sitOut', {}], ['dealNow', {}], ['insure', { yes: true }], ['rebuy', {}],
      ...['hit', 'stay', 'double', 'split'].map(event => [event, { hand: 0, count: 2 }]),
    ];
    for (const [event, data] of events) {
      const reply = await host.ask(event, data);
      assert.equal(reply.ok, false, event);
      assert.match(reply.error, /angehalten/, event);
      assert.deepEqual(host.state.g, before, event);
    }
    watcher.disconnect(); watcher.connect();
    assert.ok((await watcher.ask('join', { code: created.code, token: joined.token })).ok);
    await until(() => watcher.state?.gamePaused);
    assert.deepEqual(host.state.g, before);
    assert.ok((await host.ask('gamePause', { paused: false })).ok);
    assert.ok((await host.ask('bet', { amount: 10 })).ok);
    await until(() => host.state?.g?.step !== 'bet');
  } finally {
    host.disconnect(); watcher.disconnect();
  }
});

const roundState = ({ now, phase, roundNo, turnId, deadline, g, hand, legal, stats, seats, result, players, moves }) =>
  structuredClone({ now, phase, roundNo, turnId, deadline, g, hand, legal, stats, seats, result, moves,
    players: players?.map(({ connected, ...player }) => player) });

const cases = {
  monopoly: ({ actor }) => ({ player: actor, action: 'roll', changed: (s, before) => s.g.rollNo > before.g.rollNo }),
  maumau: ({ actor }) => ({ player: actor, action: 'draw', changed: (s, before) => s.g.deck < before.g.deck }),
  farbenchaos: ({ actor }) => ({
    player: actor, action: 'draw', extra: ['late', 'catch'], changed: (s, before) => s.g.deck < before.g.deck,
  }),
  mogeln: async ({ actor, host, partner }) => {
    const next = actor === host ? partner : host;
    assert.ok((await actor.ask('play', { cards: [actor.state.g.hand[0]] })).ok);
    await until(() => next.state?.g?.canCall);
    return { player: next, action: 'call', changed: (s) => Boolean(s.g.reveal) };
  },
  poker: ({ actor }) => ({
    player: actor, action: 'action', payload: { type: 'fold' }, extra: ['start', 'nextHand', 'newGame'],
    changed: (s) => s.hand.done,
  }),
  omaha: ({ actor }) => ({
    player: actor, action: 'action', payload: { type: 'fold' },
    changed: (s) => s.hand.done,
  }),
  kronenjagd: ({ host }) => ({
    player: host, action: 'steer', payload: { runId: host.state.g.runId, round: host.state.g.round, seq: 1, x: 1, y: 0 },
    changed: (s) => s.g.inputSeq === 1,
  }),
  'jaeger-schatten': ({ host }) => ({
    player: host, action: 'steer', payload: { runId: host.state.g.runId, round: host.state.g.round, seq: 1, x: 1, y: 0 },
    changed: (s) => s.g.inputSeq === 1,
  }),
  brueckenroulette: ({ host }) => ({
    player: host, action: 'next', changed: (s, before) => s.g.stage !== before.g.stage || s.phase !== before.phase,
  }),
};

for (const [game, scenario] of Object.entries(cases)) {
  test(game + ': socket pause preserves the round after fresh server views and allows the same move on resume', async (t) => {
    // Each scenario gets the normal production join limits on its own server.
    const isolated = await startServer({ prefix: 'poker-pause-round-' });
    const peer = socketClients(() => isolated.url);
    t.after(async () => { peer.closeAll(); await isolated.stop(); });
    const host = peer(), partner = peer(), watcher = peer();
    const isPoker = ['poker', 'omaha'].includes(game);
    const created = await host.ask('create', { game, name: 'Anna', settings: { autoNext: false, turnTime: 0 } });
    assert.ok(created.ok, created.error);
    const { code } = created;
    const joined = await partner.ask('join', { code, name: 'Ben' });
    assert.ok(joined.ok, joined.error);
    const watched = await watcher.ask('join', { code, name: 'Zuschauer' });
    assert.ok(watched.ok, watched.error);
    assert.ok((await host.ask('sit', isPoker ? { seat: 0 } : {})).ok);
    assert.ok((await partner.ask('sit', isPoker ? { seat: 1 } : {})).ok);
    if (['mogeln', 'jaeger-schatten', 'kronenjagd'].includes(game)) assert.ok((await host.ask('addBot')).ok);
    if (game === 'brueckenroulette') {
      const third = peer();
      assert.ok((await third.ask('join', { code, name: 'Caro' })).ok);
      assert.ok((await third.ask('sit')).ok);
    }
    const started = await host.ask('start');
    assert.ok(started.ok, started.error);
    const playing = (s) => isPoker ? s?.hand && !s.hand.done : s?.phase === 'playing';
    await until(() => [host, partner, watcher].every(p => playing(p.state)));
    const actor = [host, partner].find(p => isPoker ? p.state.legal : p.state.turnId === p.state.you.id);
    const { player, action, payload, extra = [], changed } = await scenario({ host, partner, actor });
    assert.ok(player);
    assert.ok((await host.ask('gamePause', { paused: true })).ok);
    await until(() => [host, partner, watcher].every(p => p.state?.gamePaused));

    const before = roundState(player.state);
    const publicBefore = roundState(watcher.state);
    for (const name of [action, ...extra]) {
      const sender = ['start', 'nextHand', 'newGame'].includes(name) ? host : player;
      const result = await sender.ask(name, name === action ? payload : {});
      assert.equal(result.ok, false, name);
      assert.match(result.error, /angehalten/, name);
    }
    const spectator = await watcher.ask(action, payload);
    assert.equal(spectator.ok, false);
    assert.match(spectator.error, /angehalten/);
    watcher.disconnect();
    watcher.state = null;
    watcher.connect();
    assert.ok((await watcher.ask('join', { code, token: watched.token })).ok);
    await until(() => watcher.state?.gamePaused);
    // The join broadcasts fresh views before its acknowledgement.
    assert.deepEqual(roundState(watcher.state), publicBefore, 'fresh spectator view');
    assert.deepEqual(roundState(player.state), before, 'fresh player view');
    assert.ok((await host.ask('gamePause', { paused: false })).ok);
    const res = await player.ask(action, payload);
    assert.ok(res.ok, res.error);
    if (action === 'steer') assert.ok((await watcher.ask('join', { code, token: watched.token })).ok);
    await until(() => changed(player.state, before), { message: game + ': the authorized action had no visible effect' });
    assert.ok((await host.ask('closeTable')).ok);
  });
}

for (const variant of ['classic', 'speed', 'junior']) {
  test(`Monopoly ${variant}: Socket figure choice, pause and reconnect preserve the active deadline`, async (t) => {
    const host = client(), partner = client();
    t.after(() => { host.disconnect(); partner.disconnect(); });
    const create = await host.ask('create', { game: 'monopoly', name: 'Anna', settings: { variant, turnTime: 60 } });
    assert.ok(create.ok, create.error);
    const joined = await partner.ask('join', { code: create.code, name: 'Ben' });
    assert.ok(joined.ok, joined.error);
    for (const peer of [host, partner]) assert.ok((await peer.ask('sit')).ok);
    assert.ok((await host.ask('start')).ok);
    await until(() => Number.isFinite(host.state?.deadline) && partner.state?.phase === 'playing');
    assert.equal(host.state.variant, variant);
    const before = structuredClone(host.state);
    const id = partner.state.you.id;
    assert.ok((await partner.ask('token', { token: 'cat' })).ok);
    await until(() => host.state?.monopolyTokens[id] === 'cat');
    assert.equal(host.state.deadline, before.deadline);
    assert.equal(host.state.turnId, before.turnId);

    assert.ok((await host.ask('gamePause', { paused: true })).ok);
    const paused = host.state;
    const rejected = await partner.ask('token', { token: 'shoe' });
    assert.equal(rejected.ok, false);
    assert.match(rejected.error, /angehalten/);
    partner.disconnect();
    partner.state = null;
    partner.connect();
    assert.ok((await partner.ask('join', { code: create.code, token: joined.token })).ok);
    await until(() => partner.state?.gamePaused);
    assert.equal(partner.state.you.id, id);
    assert.equal(partner.state.monopolyTokens[id], 'cat');
    assert.equal(partner.state.deadline, before.deadline);
    assert.equal(partner.state.now, paused.now);
    assert.deepEqual(host.state.g, paused.g);
    assert.ok((await host.ask('gamePause', { paused: false })).ok);
    assert.ok((await host.ask('closeTable')).ok);
  });
}
