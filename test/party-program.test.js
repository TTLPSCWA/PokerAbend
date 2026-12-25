import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES } from '../games/index.js';
import { assertAllowedDuringProgram, configureProgram, normalizeProgram, beginProgram, nextProgramStep, recordProgramResult, publicProgram, restoreProgram, programGames, programDefaults } from '../server/party-program.js';

function setup(count = 4) {
  const room = GAMES.schaetzmeister.create('PROGX', {}, () => {}); room.game = 'schaetzmeister';
  const ids = Array.from({ length: count }, (_, i) => { const p = room.addPlayer(['Anna', 'Ben', 'Cara', 'David'][i], null); p.connected = true; room.sit(p.id); return p.id; });
  return { room, ids, host: ids[0] };
}
const config = (mode = 'playlist') => ({ mode, name: 'Unser Abend', entries: [{ game: 'schaetzmeister', settings: { rounds: 1, writeSecs: 10 } }, { game: 'zahlenzoo', settings: { rounds: 2 } }] });

test('Programme prüfen Modi, Grenzen, Spiele und Regeln statt beliebige Daten zu übernehmen', () => {
  for (const bad of [null, {}, { ...config(), mode: 'constructor' }, { ...config(), entries: [] }, { ...config(), entries: Array(13).fill(config().entries[0]) }, { ...config(), entries: [{ game: 'poker' }] }, { ...config(), entries: [{ game: 'schaetzmeister', settings: { rounds: 100 } }] }, { ...config(), entries: [{ game: 'schaetzmeister', settings: { spectators: 'ja' } }] }]) assert.throws(() => normalizeProgram(bad));
  for (const mode of ['mix', 'turnier', 'playlist', 'team']) assert.equal(normalizeProgram(config(mode)).mode, mode);
  const defaults = programDefaults();
  for (const g of programGames()) assert.ok(normalizeProgram({ mode: 'playlist', entries: [{ game: g.id, settings: defaults[g.id] }] }));
  assert.ok(!programGames(true).some((g) => ['werwolf', 'wer-bin-ich'].includes(g.id)));
  const clean = normalizeProgram({ ...config(), name: '\u0000 Test', entries: [{ game: 'zahlenzoo', settings: { rounds: 2, fremd: 'geheim' } }] });
  assert.equal(clean.name, 'Test'); assert.equal(clean.entries[0].settings.fremd, undefined);
});

test('Start ist Host-Sache, braucht passende Plätze und lässt bei Fehlern den Raum unverändert', () => {
  const { room, ids, host } = setup(2);
  assert.throws(() => configureProgram(room, ids[1], config()), /Host/);
  configureProgram(room, host, { ...config(), entries: [{ game: 'werwolf' }] });
  assert.throws(() => beginProgram(room, host), /Mitspieler/);
  assert.equal(room.partyProgram.status, 'ready'); assert.equal(room.phase, 'lobby');
  configureProgram(room, host, config('mix'));
  const started = beginProgram(room, host);
  assert.equal(started.plan.length, 2);
  assert.deepEqual(started.plan.map((e) => e.game).sort(), config().entries.map((e) => e.game).sort());
  assert.equal(room.partyProgram.status, 'ready', 'Vorbereitung ist transaktional');
  room.dispose();
});

test('Platzierungspunkte, Gleichstände, Zuschauer und doppelte Ergebnis-Meldungen', () => {
  const { room, ids, host } = setup();
  const spectator = room.addPlayer('Zoe', null);
  configureProgram(room, host, config('turnier')); room.partyProgram = beginProgram(room, host);
  room.result = { players: [...ids, spectator.id], winners: [ids[0], ids[1]], points: { [ids[0]]: 1000, [ids[1]]: 1000, [ids[2]]: 50, [ids[3]]: 0, [spectator.id]: 9000 } };
  assert.equal(recordProgramResult(room), true);
  assert.deepEqual(room.partyProgram.scores, { [ids[0]]: 4, [ids[1]]: 4, [ids[2]]: 2, [ids[3]]: 1 });
  assert.equal(recordProgramResult(room), false);
  assert.equal(room.partyProgram.status, 'between');
  const next = nextProgramStep(room, host); assert.equal(next.index, 1);
  room.game = 'zahlenzoo'; room.partyProgram = next;
  room.result = { players: ids, winners: [ids[2]], points: { [ids[0]]: 0, [ids[1]]: 20, [ids[2]]: 40, [ids[3]]: 10 } };
  recordProgramResult(room);
  const shown = publicProgram(room);
  assert.equal(shown.status, 'done'); assert.deepEqual(shown.winners, ['Ben']); assert.ok(shown.endedAt >= shown.startedAt);
  assert.deepEqual(shown.standings.map(({ name, points }) => [name, points]), [['Ben', 7], ['Cara', 6], ['Anna', 5], ['David', 3]]);
  assert.equal(room.log.at(-1).text, 'Abendprogramm „Unser Abend“ beendet: Anna 5 · Ben 7 · Cara 6 · David 3');
  assert.equal(shown.standings.find((p) => p.name === 'Ben').points, 7);
  assert.throws(() => nextProgramStep(room, host), /Programm/);
  room.dispose();
});

test('Team-Duell: feste Zuordnung, zwei Teams und gemeinsame Gesamtwertung', () => {
  const { room, ids, host } = setup();
  configureProgram(room, host, config('team')); assert.throws(() => beginProgram(room, host), /Team/);
  const teams = Object.fromEntries(ids.map((id, i) => [id, i % 2 ? 'b' : 'a']));
  configureProgram(room, host, { ...config('team'), teams, entries: [{ game: 'schaetzmeister' }] });
  room.partyProgram = beginProgram(room, host);
  room.result = { players: ids, winners: [ids[0]], points: Object.fromEntries(ids.map((id, i) => [id, 100 - i])) };
  recordProgramResult(room);
  const shown = publicProgram(room);
  assert.deepEqual(shown.teams.map((t) => t.points), [6, 4]); assert.deepEqual(shown.winners, ['Team 1']);
  assert.throws(() => normalizeProgram({ ...config('team'), entries: [{ game: 'werwolf' }] }), /eignet/);
  room.dispose();
});

// QC-F-1230: Verzweigungen, deren Ausfall bisher kein Test bemerkte
test('Grenzen gelten einschließlich: Leben, Brett-Runden und Teams mit nur einer Seite', () => {
  for (const [mode, key, min, max] of [['survival-abend', 'lives', 1, 5], ['party-brett', 'boardRounds', 2, 12]]) {
    const at = (value) => normalizeProgram({ ...config(mode), [key]: value })[key];
    assert.deepEqual([at(min), at(max)], [min, max]);
    for (const bad of [min - 1, max + 1, 2.5, '3']) assert.throws(() => at(bad), /^Error: Wähle /, `${key} ${bad}`);
  }
  const { room, ids, host } = setup();
  for (const side of ['a', 'b']) {
    configureProgram(room, host, { ...config('team'), teams: Object.fromEntries(ids.map((id) => [id, side])) });
    assert.throws(() => beginProgram(room, host), /Beide Teams brauchen/, `alle in Team ${side}`);
  }
  room.dispose();
});

test('Beginnen und Fortsetzen: nur ein vorbereitetes Programm, nie während einer Partie, nie mit zu wenigen; nur „Mix“ mischt', () => {
  const { room, ids, host } = setup(2), three = [...config().entries, { game: 'zahlenreihe' }];
  assert.throws(() => beginProgram(room, host), /Bereite zuerst/, 'ohne Programm');
  assert.deepEqual(['abend', 'mix'].map((mode) => normalizeProgram({ ...config(mode), name: ' ' }).name), ['Unser Spieleabend', 'Unser Party-Abend']);
  const orders = (mode) => { configureProgram(room, host, { ...config(mode), entries: three }); return new Set(Array.from({ length: 60 }, () => beginProgram(room, host).plan.map((entry) => entry.game).join())); };
  assert.deepEqual([...orders('playlist')], ['schaetzmeister,zahlenzoo,zahlenreihe']);
  assert.ok(orders('mix').size > 1);
  assert.equal(publicProgram(room).startedAt, null);
  assert.throws(() => beginProgram(room, ids[1]), /Host/);
  room.partyProgram = beginProgram(room, host);
  assert.equal(typeof publicProgram(room).startedAt, 'number');
  assert.throws(() => nextProgramStep(room, ids[1]), /Host/);
  assert.throws(() => beginProgram(room, host), /Bereite zuerst/, 'läuft schon');
  room.seats = [ids[0]];
  assert.throws(() => nextProgramStep(room, host), /braucht 2–\d+ Mitspieler; es sitzen 1 am Tisch/);
  room.seats = [...ids]; room.partyProgram = { ...room.partyProgram, status: 'ready' };
  room.start(host);
  assert.throws(() => beginProgram(room, host), /Bereite zuerst/, 'eine Partie läuft');
  assert.throws(() => nextProgramStep(room, host), /läuft noch/);
  room.dispose();
});

test('Survival-Abend: ein Ergebnis von Ausgeschiedenen zählt nicht', () => {
  const { room, ids, host } = setup(3);
  configureProgram(room, host, { ...config('survival-abend'), lives: 2 }); room.partyProgram = beginProgram(room, host);
  room.partyProgram.lives[ids[2]] = 0;
  room.result = { players: ids, winners: [ids[2]], points: { [ids[0]]: 5, [ids[1]]: 1, [ids[2]]: 99 } };
  assert.equal(recordProgramResult(room), true);
  assert.deepEqual(room.partyProgram.results[0].raw, { [ids[0]]: 5, [ids[1]]: 1 });
  assert.deepEqual(room.partyProgram.lives, { [ids[0]]: 2, [ids[1]]: 1, [ids[2]]: 0 });
  room.dispose();
});

test('Gespeicherte Programme: jede unmögliche Angabe wird verworfen, ein vollständiger Stand kommt unverändert zurück', () => {
  const { room, ids, host } = setup(2);
  configureProgram(room, host, config()); room.partyProgram = beginProgram(room, host);
  room.result = { players: ids, winners: [ids[0]], points: { [ids[0]]: 10, [ids[1]]: 5 } }; recordProgramResult(room);
  room.partyProgram.ruleAnnouncement = { index: 0, game: 'schaetzmeister', rule: 'double' };
  const good = JSON.parse(JSON.stringify(room.partyProgram)), restored = (change) => { const data = structuredClone(good); change(data); return restoreProgram(data); };
  assert.deepEqual(restored(() => {}), good);
  const wrong = {
    'unbekannter Modus': (d) => { d.config.mode = 'x'; }, 'unbekannter Stand': (d) => { d.status = 'x'; }, 'Plan fehlt': (d) => { d.plan = null; }, 'Plan zu lang': (d) => { d.plan = Array.from({ length: 13 }, () => d.plan[0]); }, 'Plan leer': (d) => { d.plan = []; d.results = []; delete d.ruleAnnouncement; },
    'unbekanntes Spiel im Plan': (d) => { d.plan[1] = { game: 'gibt-es-nicht', settings: {} }; }, 'Mitspieler fehlen': (d) => { d.roster = null; }, 'zu viele Mitspieler': (d) => { d.roster = Array.from({ length: 31 }, (_, i) => ({ id: String(i), name: 'Gast' })); }, 'Mitspieler doppelt': (d) => { d.roster[1].id = d.roster[0].id; }, 'Mitspieler ohne Namen': (d) => { delete d.roster[0].name; }, 'Mitspieler ohne Kennung': (d) => { d.roster[0].id = 7; }, 'leerer Mitspieler': (d) => { d.roster[0] = null; },
    'Ergebnisse fehlen': (d) => { d.results = null; }, 'zu viele Ergebnisse': (d) => { d.results = Array.from({ length: 13 }, () => d.results[0]); }, 'Ergebnis doppelt': (d) => { d.results.push(d.results[0]); }, 'Ergebnis außerhalb des Plans': (d) => { d.results[0].index = 2; }, 'Ergebnis davor': (d) => { d.results[0].index = -1; }, 'Ergebnis ohne Punkte': (d) => { d.results[0].points = null; }, 'leeres Ergebnis': (d) => { d.results[0] = null; },
    'Punktestand fehlt': (d) => { d.scores = null; }, 'Punktestand als Text': (d) => { d.scores[ids[0]] = '2'; }, 'gemerkte Einstellungen fehlen': (d) => { d.saved = null; }, 'Station als Text': (d) => { d.index = '0'; }, 'Station davor': (d) => { d.index = -1; }, 'Station danach': (d) => { d.index = 2; },
    'Ansage ohne Station': (d) => { d.ruleAnnouncement.index = null; }, 'Ansage davor': (d) => { d.ruleAnnouncement.index = -1; }, 'Ansage danach': (d) => { d.ruleAnnouncement.index = 2; }, 'Ansage zu anderem Spiel': (d) => { d.ruleAnnouncement.game = 'zahlenzoo'; }, 'unbekannte Zusatzregel': (d) => { d.ruleAnnouncement.rule = 'x'; }, 'wartet auf andere Station': (d) => { d.awaitingRule = true; d.index = 1; },
  };
  for (const [name, change] of Object.entries(wrong)) assert.equal(restored(change), null, name);
  const old = [(d) => { delete d.id; }, (d) => { d.id = 'alt'; }].map((change) => restored(change).id);
  assert.match(old[0], /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/); assert.equal(old[0], old[1], 'ein alter Stand bekommt immer dieselbe Nummer');
  room.dispose();
});

test('Abbruch und Neustart wiederholen nur die noch nicht gewertete Partie; private Inhalte bleiben privat', () => {
  const { room, ids, host } = setup();
  configureProgram(room, host, config()); room.partyProgram = beginProgram(room, host);
  room.partyProgram.saved = { schaetzmeister: { extra: { custom: ['GEHEIME FRAGE | 987654321'] } } };
  assert.equal(recordProgramResult(room), false);
  const retry = nextProgramStep(room, host); assert.equal(retry.index, 0); assert.deepEqual(retry.results, []);
  const restored = restoreProgram(JSON.parse(JSON.stringify(room.partyProgram)));
  assert.equal(restored.status, 'running'); assert.deepEqual(restored.roster.map((p) => p.id), ids);
  room.partyProgram = restored;
  assert.ok(!JSON.stringify(publicProgram(room)).includes('987654321'));
  assert.equal(restoreProgram({ config: {} }), null);
  room.dispose();
});

test('Im laufenden Programm bleiben Einstellungen und Chips fest, und nur Teilnehmer nehmen Platz', () => {
  const { room, ids, host } = setup(3), late = room.addPlayer('Zoe', null);
  const allowed = (event, id = host) => { try { assertAllowedDuringProgram(room, event, id); return true; } catch (error) { return error.message; } };
  const fixed = ['newGame', 'settings', 'adjust', 'gift', 'giftAnswer', 'rebuy', 'nextHand', 'sitOut', 'boardChoose', 'boardSave'];
  configureProgram(room, host, { ...config('survival-abend'), lives: 2 });
  for (const event of [...fixed, 'sit']) assert.equal(allowed(event, late.id), true, `${event}: vor dem Start ist alles frei`);
  room.partyProgram = beginProgram(room, host);
  for (const status of ['running', 'between']) {
    room.partyProgram.status = status;
    for (const event of fixed) assert.match(allowed(event), /^Beende zuerst das Abendprogramm/, event);
    for (const event of ['guess', 'start', 'stand']) assert.equal(allowed(event), true, `${event} gehört zum Spiel`);
    assert.match(allowed('sit', late.id), /beim nächsten mitspielen/);
    room.partyProgram.lives[ids[1]] = 0;
    assert.deepEqual([allowed('sit', ids[0]), allowed('sit', ids[1])], [true, 'Du bist ausgeschieden und kannst zuschauen']);
  }
  room.partyProgram.status = 'done';
  assert.equal(allowed('settings'), true);
  room.dispose();
});
