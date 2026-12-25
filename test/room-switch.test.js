// QC-F-010: Spielwechsel und Programmstationen (server/room-switch.js) ohne laufenden Server geprüft.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { createCodes } from '../server/codes.js';
import { createRoomSwitch } from '../server/room-switch.js';
import { configureProgram, beginProgram, nextProgramStep, programDefaults, recordProgramResult } from '../server/party-program.js';
import { ownRoom } from './helpers/rooms.js';

/** Server-Bestände wie in server/index.js, dazu ein Tisch. seats: Namen in Sitzreihenfolge, „Bot …“ ist ein Computer-Mitspieler. */
function site(gameId, seats, { settings = {}, watching = [], places = seats.map((_, i) => i) } = {}) {
  const rooms = new Map(), codes = createCodes(), events = [], code = codes.take(gameId);
  const room = ownRoom(GAMES[gameId].create(code, settings, () => {}));
  room.game = gameId;
  const people = Object.fromEntries([...seats, ...watching].map((name) => {
    const bot = name.startsWith('Bot'), p = room.addPlayer(name, '🦊', { bot });
    Object.assign(p, { bot, connected: true, socketId: bot ? null : `socket-${name}`, ...(bot ? { botDifficulty: 'medium' } : {}) });
    return [name, p];
  }));
  seats.forEach((name, i) => (room.table ? room.sit(people[name].id, places[i]) : room.sit(people[name].id)));
  rooms.set(code, room);
  const moves = createRoomSwitch({
    rooms, codes, bots: { stop: (r) => events.push(['Bots gestoppt', r]) }, onChange: (r, kind) => events.push([kind, r]),
    worldOf: (game, id) => (id === 'winter' && ['farbenchaos', 'stapelrennen'].includes(game) ? { id } : null),
    snapshotOf: (r) => ({ game: r.game, busy: r.busy }), archive: (r) => events.push(['Rückblick', r]), save: () => events.push(['gespeichert']),
  });
  const named = (r) => (r.table ? r.table.seats.filter(Boolean).map((s) => s.id) : r.seats).map((id) => r.players.get(id).name);
  return { rooms, codes, code, room, people, events, named, ...moves, switchTo: (id, ...rest) => ownRoom(moves.switchRoom(room, GAMES[id], ...rest)) };
}

const announcement = (room) => room.log.find((entry) => entry.text.startsWith('Jetzt: '))?.text;

test('Wechsel: Code, Personen, Tokens, Host, Verlauf und Sichtbarkeit bleiben; entfernte Personen kommen nicht mit', () => {
  const s = site('maumau', ['Anna', 'Ben', 'Cem'], { watching: ['Dora'] });
  s.people.Ben.accountId = 'konto-ben';
  s.people.Ben.accountBindingDetectedAt = 5;
  s.people.Dora.offlineSince = 7;
  s.room.hostId = s.people.Ben.id;
  Object.assign(s.room, { unlisted: true, openedAt: 123 });
  s.room.remove(s.people.Cem.id);
  const next = s.switchTo('kniffel');
  assert.equal(next.game, 'kniffel');
  assert.equal(s.rooms.get(s.code), next);
  assert.equal(s.codes.gameOf(s.code), 'kniffel');
  assert.deepEqual([...next.players.values()].map((p) => [p.name, p.id, p.token, p.socketId]), ['Anna', 'Ben', 'Dora'].map((name) => [name, s.people[name].id, s.people[name].token, `socket-${name}`]));
  assert.deepEqual([next.players.get(s.people.Ben.id).accountId, next.players.get(s.people.Ben.id).accountBindingDetectedAt], ['konto-ben', 5]);
  assert.equal(Object.hasOwn(next.players.get(s.people.Anna.id), 'accountId'), false);
  assert.equal(next.players.get(s.people.Dora.id).offlineSince, 7);
  assert.deepEqual([next.hostId, next.unlisted, next.openedAt], [s.people.Ben.id, true, 123]);
  assert.deepEqual(s.named(next), ['Anna', 'Ben'], 'Dora schaut weiter zu');
  assert.ok(s.room.log.length > 1);
  assert.deepEqual(next.log.slice(0, s.room.log.length).map(({ text, kind, at, game }) => ({ text, kind, at, game })), s.room.log.map(({ text, kind, at }) => ({ text, kind, at, game: 'maumau' })), 'der alte Verlauf kommt Zeile für Zeile mit und weiß, zu welchem Spiel er gehört');
  assert.match(announcement(next), /^Jetzt: Kniffel \(vorher Mau-Mau/);
  assert.deepEqual(s.events.filter(([what]) => what === 'Bots gestoppt').map(([, r]) => r), [s.room]);
});

test('Wechsel: am alten Tisch läuft nichts weiter', (t) => {
  const s = site('maumau', ['Anna', 'Ben']), dispose = t.mock.method(s.room, 'dispose');
  s.switchTo('kniffel');
  assert.equal(dispose.mock.callCount(), 1);
});

test('Wechsel: der Abendstand steht als eine Zeile im Verlauf, bei Poker mit Plus und Minus', () => {
  const dice = site('kniffel', ['Anna', 'Ben']);
  Object.assign(dice.room.scores, { [dice.people.Anna.id]: 120, [dice.people.Ben.id]: 90 });
  Object.assign(dice.room.wins, { [dice.people.Anna.id]: 1 });
  const standings = dice.room.standingsList().map((s) => `${s.name} ${s.score} (${s.wins} gewonnen)`).join(', ');
  assert.match(standings, /Anna 120 \(1 gewonnen\)/);
  assert.equal(announcement(dice.switchTo('maumau')), `Jetzt: Mau-Mau (vorher Kniffel – ${standings})`);
  const poker = site('poker', ['Anna', 'Ben', 'Cem']);
  poker.room.table.seats[0].stack += 40;
  poker.room.table.seats[1].stack -= 40;
  assert.match(announcement(poker.switchTo('maumau')), /\(vorher [^–]+ – Anna \+40, Cem 0, Ben -40\)$/);
});

test('Wechsel: Menschen sitzen zuerst; Bots ohne Platz oder ohne Können verlassen den Raum', () => {
  const full = site('maumau', ['Bot 1', 'Anna', 'Bot 2', 'Ben', 'Cem']).switchTo('viergewinnt');
  assert.deepEqual(full.seats.map((id) => full.players.get(id).name), ['Anna', 'Ben']);
  assert.deepEqual([...full.players.values()].map((p) => p.name), ['Anna', 'Ben', 'Cem'], 'Cem schaut zu, beide Bots sind weg');
  const room = site('maumau', ['Bot 1', 'Anna', 'Ben']), five = room.switchTo('kniffel');
  assert.deepEqual(room.named(five), ['Anna', 'Ben', 'Bot 1']);
  assert.equal(five.players.get(room.people['Bot 1'].id).botDifficulty, 'medium');
  const humansOnly = site('maumau', ['Bot 1', 'Anna', 'Ben', 'Cem']);
  assert.deepEqual(humansOnly.named(humansOnly.switchTo('wer-bin-ich')), ['Anna', 'Ben', 'Cem'], 'für dieses Spiel gibt es keine Bots');
});

test('Wechsel vom und zum Pokertisch behält die Sitzreihenfolge', () => {
  const poker = site('poker', ['Anna', 'Ben', 'Cem'], { places: [6, 0, 3] }), cards = poker.switchTo('maumau');
  assert.deepEqual(poker.named(cards), ['Ben', 'Cem', 'Anna'], 'nach Platznummer, nicht nach Ankunft');
  const back = site('maumau', ['Anna', 'Ben']), table = back.switchTo('poker');
  assert.deepEqual(table.table.seats.map((s) => s && table.players.get(s.id).name).filter(Boolean), ['Anna', 'Ben']);
  assert.equal(table.players.get(back.people.Anna.id).seat, 0);
});

test('Wechsel: ohne den alten Host übernimmt die erste Person; Kartenwelten bleiben nur, wo es sie gibt', () => {
  const s = site('farbenchaos', ['Anna', 'Ben']);
  s.room.cardWorld = 'winter';
  s.people.Anna.kicked = true;
  s.room.hostId = s.people.Anna.id;
  const cards = s.switchTo('stapelrennen');
  assert.equal(cards.hostId, s.people.Ben.id);
  assert.equal(cards.cardWorld, 'winter');
  const other = site('farbenchaos', ['Anna', 'Ben']);
  other.room.cardWorld = 'winter';
  assert.equal(other.switchTo('kniffel').cardWorld, null);
});

test('Wechsel: scheitert die Vorbereitung, läuft der alte Raum unverändert weiter', () => {
  const s = site('maumau', ['Anna', 'Ben']);
  let failed;
  assert.throws(() => s.switchRoom(s.room, GAMES.kniffel, {}, (next) => { failed = next; next.dispose = () => { failed.closed = true; }; throw new Error('geht nicht'); }), /geht nicht/);
  assert.equal(failed.closed, true, 'der angefangene Raum wird aufgeräumt');
  assert.equal(s.rooms.get(s.code), s.room);
  assert.equal(s.codes.gameOf(s.code), 'maumau');
  assert.deepEqual(s.events, []);
  s.room.start(s.room.hostId);
  assert.equal(s.room.busy, true);
});

const program = (mode, entries, extra = {}) => ({ mode, name: 'Abend', entries, ...extra });
/** Programm vorbereiten, starten und die erste Station öffnen */
function begin(s, config) {
  configureProgram(s.room, s.room.hostId, config);
  return ownRoom(s.startProgramStep(s.room, s.room.hostId, beginProgram(s.room, s.room.hostId)));
}
/** Partie beenden, ohne sie zu spielen: Ergebnis eintragen und werten */
function finish(room, winner) {
  room.abortRound(room.hostId);
  const ids = [...room.seats];
  room.result = { players: ids, winners: [winner], points: Object.fromEntries(ids.map((id) => [id, id === winner ? 10 : 0])) };
  assert.equal(recordProgramResult(room), true);
}

test('Programm: jede Station startet mit ihren Einstellungen, der Stand wird vor dem Start gesichert und danach gespeichert', () => {
  const s = site('schaetzmeister', ['Anna', 'Ben']);
  const first = begin(s, program('playlist', [{ game: 'zahlenzoo', settings: { rounds: 2 } }, { game: 'schaetzmeister', settings: { rounds: 1 } }]));
  assert.deepEqual([first.game, first.settings.rounds, first.busy, first.partyProgram.index], ['zahlenzoo', 2, true, 0]);
  assert.deepEqual(first.lastSnapshot, { game: 'zahlenzoo', busy: false }, 'gesichert wird der Stand vor dem Start');
  assert.equal(s.events.at(-1)[0], 'gespeichert');
  finish(first, s.people.Ben.id);
  first.roundNo = 7;
  const second = ownRoom(s.startProgramStep(first, first.hostId, nextProgramStep(first, first.hostId)));
  assert.deepEqual([second.game, second.settings.rounds, second.busy, second.partyProgram.index], ['schaetzmeister', 1, true, 1]);
  assert.equal(second.roundNo, 8, 'Rundennummern laufen über den ganzen Abend weiter');
});

test('Programm: eigene Einstellungen und Karten eines Spiels kommen zurück, außer bei Abenden mit fester Auswahl', () => {
  for (const [mode, own] of [['playlist', true], ['abend', false]]) {
    const s = site('schaetzmeister', ['Anna', 'Ben'], { settings: { writeSecs: 45 } });
    s.room.saveExtra = () => ({ custom: ['Wie hoch? | 12'], seen: [3] });
    configureProgram(s.room, s.room.hostId, program(mode, [{ game: 'zahlenzoo' }, { game: 'schaetzmeister' }]));
    const opened = ownRoom(s.startProgramStep(s.room, s.room.hostId, beginProgram(s.room, s.room.hostId)));
    const { settings, extra } = opened.partyProgram.saved.schaetzmeister;
    assert.equal(settings.writeSecs, 45);
    assert.deepEqual(extra, own ? { custom: ['Wie hoch? | 12'], seen: [3] } : { custom: ['Wie hoch? | 12'] }, mode);
  }
});

test('Programm: Poker beginnt an jeder Station mit denselben Chips und ohne Nachkauf', () => {
  const s = site('poker', ['Anna', 'Ben'], { settings: { startStack: 5000, rebuy: 'on' } });
  assert.equal(s.room.settings.startStack, 5000);
  const next = begin(s, program('abend', [{ game: 'poker', settings: { smallBlind: 5, bigBlind: 10 } }]));
  assert.deepEqual([next.settings.smallBlind, next.settings.bigBlind, next.settings.startStack], [5, 10, programDefaults().poker.startStack]);
  assert.deepEqual([next.settings.autoNext, next.settings.rebuy, next.settings.gifts], [false, 'off', false]);
  assert.equal(next.busy, true);
});

test('Programm: Zusatzregeln stehen in der Lobby, bis der Host ein zweites Mal startet; ein Abbruch ändert sie nicht', () => {
  const s = site('zahlenzoo', ['Anna', 'Ben']);
  const lobby = begin(s, program('playlist', [{ game: 'schaetzmeister', settings: { modifierRule: 'random', rounds: 1 } }]));
  const { rule } = lobby.partyProgram.ruleAnnouncement;
  assert.deepEqual([lobby.busy, lobby.partyProgram.awaitingRule, lobby.rulePreview], [false, true, rule]);
  assert.equal(s.events.at(-1)[0], 'gespeichert', 'die Ansage übersteht einen Neustart');
  const started = s.startProgramStep(lobby, lobby.hostId, nextProgramStep(lobby, lobby.hostId));
  assert.equal(started, lobby, 'derselbe Raum läuft los');
  assert.deepEqual([started.busy, started.partyProgram.awaitingRule, started.activeRule], [true, false, rule]);
  started.abortRound(started.hostId);
  const again = ownRoom(s.startProgramStep(started, started.hostId, nextProgramStep(started, started.hostId)));
  assert.notEqual(again, started);
  assert.deepEqual([again.rulePreview, again.partyProgram.awaitingRule, again.busy], [rule, true, false]);
  assert.deepEqual(again.lastSnapshot, { game: 'schaetzmeister', busy: false });
  const plan = { ...again.partyProgram, awaitingRule: false };
  for (let i = 0; i < 12; i++) assert.equal(ownRoom(s.startProgramStep(s.rooms.get(s.code), again.hostId, structuredClone(plan))).rulePreview, rule, 'ausgelost wäre sie nur zufällig dieselbe');
});

test('Programm: beim Survival-Abend schauen Ausgeschiedene zu; ein fertiges Programm wird nur archiviert', () => {
  const s = site('zahlenzoo', ['Anna', 'Ben', 'Cem']);
  const first = begin(s, program('survival-abend', [{ game: 'zahlenzoo' }], { lives: 1 }));
  first.abortRound(first.hostId);
  first.partyProgram.status = 'between';
  first.partyProgram.lives[s.people.Cem.id] = 0;
  const next = ownRoom(s.startProgramStep(first, first.hostId, nextProgramStep(first, first.hostId)));
  assert.deepEqual(s.named(next), ['Anna', 'Ben']);
  assert.ok(next.players.has(s.people.Cem.id));
  next.abortRound(next.hostId);
  next.leaveGame(next.players.get(s.people.Ben.id));
  assert.deepEqual(next.partyProgram.lives, { [s.people.Anna.id]: 1, [s.people.Ben.id]: 0, [s.people.Cem.id]: 0 }, 'wer geht, scheidet auch an einem neuen Tisch aus');
  const done = { ...next.partyProgram, status: 'done' };
  assert.equal(s.startProgramStep(next, next.hostId, done), next);
  assert.equal(next.partyProgram, done);
  assert.equal(next.busy, false);
  assert.equal(s.events.at(-1)[0], 'Rückblick');
});

test('Programm: eine Station mit Variante hat eigene Einstellungen; am Pokertisch stehen Ausgeschiedene auf', () => {
  const s = site('kniffel', ['Anna', 'Ben', 'Cem'], { settings: { variant: 'triple' } });
  configureProgram(s.room, s.room.hostId, program('abend', [{ game: 'stapelrennen', variant: 'short' }, { game: 'stapelrennen' }]));
  const first = ownRoom(s.startProgramStep(s.room, s.room.hostId, beginProgram(s.room, s.room.hostId)));
  assert.deepEqual([first.variant, Object.keys(first.partyProgram.saved)], ['short', ['kniffel~triple']]);
  assert.match(announcement(first), /^Jetzt: Skip-Bo Kurze Partie \(vorher Kniffel/);
  first.abortRound(first.hostId);
  first.partyProgram.status = 'between';
  const second = ownRoom(s.startProgramStep(first, first.hostId, nextProgramStep(first, first.hostId)));
  assert.deepEqual([second.variant || 'classic', Object.keys(second.partyProgram.saved)], ['classic', ['kniffel~triple', 'stapelrennen~short']]);
  const p = site('zahlenzoo', ['Anna', 'Ben', 'Cem']);
  configureProgram(p.room, p.room.hostId, program('survival-abend', [{ game: 'poker' }], { lives: 1 }));
  const plan = beginProgram(p.room, p.room.hostId);
  plan.lives[p.people.Ben.id] = 0;
  assert.deepEqual(p.named(ownRoom(p.startProgramStep(p.room, p.room.hostId, plan))), ['Anna', 'Cem']);
});

test('Programm: passt eine Station nicht zu den Mitspielern, bleibt die letzte offen', () => {
  const s = site('zahlenzoo', ['Anna', 'Ben']);
  configureProgram(s.room, s.room.hostId, program('playlist', [{ game: 'zahlenzoo' }, { game: 'schaetzmeister' }]));
  const plan = beginProgram(s.room, s.room.hostId);
  plan.plan[0] = { game: 'werwolf', settings: {} };
  assert.throws(() => s.startProgramStep(s.room, s.room.hostId, plan), /Werwolf braucht/);
  assert.equal(s.rooms.get(s.code), s.room);
  assert.equal(s.room.partyProgram.status, 'ready');
  const alone = site('zahlenzoo', ['Anna']);
  configureProgram(alone.room, alone.room.hostId, program('playlist', [{ game: 'zahlenzoo' }]));
  assert.throws(() => alone.startProgramStep(alone.room, alone.room.hostId, { ...alone.room.partyProgram, plan: [{ game: 'poker', settings: {} }] }), /Hold'em braucht 2–9 Mitspieler/, 'auch vor einem Pokertisch');
  assert.equal(alone.rooms.get(alone.code), alone.room);
});
