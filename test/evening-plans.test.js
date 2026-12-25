import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { GAMES } from '../games/index.js';
import { createPlanStore } from '../server/evening-plans.js';
import { tempDir } from './helpers/temp-dir.js';

const a = { id: 'a'.repeat(32), name: 'Anna', avatar: '🦉' }, b = { id: 'b'.repeat(32), name: 'Ben', avatar: '🐻' };
const time = Date.UTC(2026, 9, 30, 12), games = Object.values(GAMES);
const payload = () => ({ title: 'Unser Spieleabend', description: 'Am Wochenende spielen wir zusammen.', slots: [time + 86400000, time + 2 * 86400000], games: ['maumau', 'poker'] });
function setup(extra = {}) { const dir = tempDir('evening-plans-'); return { dir, store: createPlanStore({ dir, games, now: () => time, ...extra }) }; }
const status = (n) => (e) => e.status === n;
const ballot = (p, answers, selected = ['maumau'], revision = 0) => ({ answers: Object.fromEntries(Object.entries(answers).map(([i, answer]) => [p.slots[i].id, answer])), games: selected, voteRevision: revision });

test('Planung: Termine, Grenzen und verfügbare Spiele validieren; ausschließlich erlaubte Felder übernehmen', () => {
  const { store } = setup(), good = payload();
  for (const bad of [null, [], {}, { ...good, title: 'ab' }, { ...good, title: 'a'.repeat(81) }, { ...good, description: 'x'.repeat(1001) }, { ...good, slots: [] }, { ...good, slots: [time] }, { ...good, slots: [time + 367 * 86400000] }, { ...good, slots: [time + .5] }, { ...good, slots: [good.slots[0], good.slots[0]] }, { ...good, slots: Array.from({ length: 9 }, (_, i) => time + i + 1) }, { ...good, games: ['maumau', 'maumau'] }, { ...good, games: ['__proto__'] }, { ...good, private: 'true' }]) assert.throws(() => store.create(bad, a), status(400));
  assert.throws(() => store.create(good, { ...a, name: '' }), status(400));
  const p = store.create({ ...good, title: '\0Abend <b>Hi</b>', slots: [...good.slots].reverse(), status: 'fixed', owner: b, ballots: [b] }, a);
  assert.equal(p.title, 'Abend <b>Hi</b>'); assert.equal(p.status, 'open'); assert.equal(p.owner.name, 'Anna'); assert.equal(p.participants, 0);
  assert.deepEqual(p.slots.map((s) => s.at), good.slots); assert.equal(p.selected, null); assert.ok(p.canManage);
  assert.equal(store.create({ ...good, games: [] }, a).games.length, 0);
});

test('Zusagen: Ja, Vielleicht, Nein und unbeantwortet bleiben getrennt; je Browser nur eine Stimme', () => {
  const { store } = setup(); let p = store.create(payload(), a);
  p = store.vote(p.id, ballot(p, { 0: 'yes', 1: 'maybe' }), a);
  p = store.vote(p.id, ballot(p, { 0: 'no' }, ['poker']), b);
  assert.equal(p.participants, 2); assert.deepEqual(p.slots.map(({ yes, maybe, no }) => [yes, maybe, no]), [[1, 0, 1], [0, 1, 0]]);
  assert.equal(p.games.find((g) => g.id === 'maumau').votes, 1); assert.equal(p.games.find((g) => g.id === 'poker').votes, 1);
  p = store.vote(p.id, ballot(p, {}, [], 1), { ...a, name: 'Anderer Name' });
  assert.equal(p.participants, 2); assert.equal(p.slots[0].yes, 0); assert.equal(p.people.filter((v) => v.mine).length, 1);
  assert.equal(p.people.find((v) => v.mine).name, 'Anderer Name');
});

test('Stimmen: ungültige Optionen und veraltete eigene Tabs werden ohne Datenverlust abgewiesen', () => {
  const { store } = setup(); const p = store.create(payload(), a);
  for (const bad of [{ answers: { unknown: 'yes' }, games: [], voteRevision: 0 }, ballot(p, { 0: 'ja' }), ballot(p, {}, ['viergewinnt']), ballot(p, {}, ['maumau', 'maumau']), { answers: [], games: [], voteRevision: 0 }]) assert.throws(() => store.vote(p.id, bad, a), status(400));
  store.vote(p.id, ballot(p, { 0: 'yes' }), a);
  assert.throws(() => store.vote(p.id, ballot(p, { 0: 'no' }), a), status(409));
  assert.equal(store.detail(p.id, a).mine.answers[p.slots[0].id], 'yes');
  store.vote(p.id, ballot(p, { 0: 'no' }), b); assert.equal(store.detail(p.id, a).mine.revision, 1, 'andere Teilnehmer blockieren die eigene Stimmabgabe nicht');
});

test('Spielvorschläge: verfügbare Spiele ergänzen, doppelte Vorschläge und fremde Felder abweisen', () => {
  const { store } = setup(); let p = store.create(payload(), a);
  p = store.propose(p.id, 'viergewinnt', b); assert.equal(p.games.length, 3); assert.equal(p.games.find((g) => g.id === 'viergewinnt').votes, 0);
  assert.throws(() => store.propose(p.id, 'viergewinnt', a), status(409)); assert.throws(() => store.propose(p.id, 'unknown', a), status(400));
});

test('Festlegung: nur der Ersteller, aktuelle Revision, vorgeschlagene Auswahl und gemeinsame Spielerzahl', () => {
  const { store } = setup(); let p = store.create({ ...payload(), games: ['viergewinnt', 'werwolf', 'maumau'] }, a);
  const fix = { revision: p.revision, action: 'fix', slot: p.slots[0].id, games: ['maumau'] };
  assert.throws(() => store.manage(p.id, fix, { ...b, name: 'Anna' }), status(403));
  for (const change of [{ revision: 0 }, { slot: randomUUID() }, { games: [] }, { games: ['poker'] }, { games: ['werwolf', 'viergewinnt'] }, { games: ['maumau', 'maumau'] }]) assert.throws(() => store.manage(p.id, { ...fix, ...change }, a), status(change.revision === 0 ? 409 : 400));
  store.vote(p.id, ballot(p, { 0: 'yes' }), b); assert.throws(() => store.manage(p.id, fix, a), status(409));
  p = store.detail(p.id, a); p = store.manage(p.id, { ...fix, revision: p.revision }, a);
  assert.equal(p.status, 'fixed'); assert.deepEqual(store.program(p.id).games, ['maumau']);
  assert.throws(() => store.vote(p.id, ballot(p, {}), b), status(409)); assert.throws(() => store.propose(p.id, 'poker', b), status(409));
});

test('Wieder öffnen, Absagen und Löschen bewahren Rechte, Stimmen und Status korrekt', () => {
  const { store } = setup(); let p = store.create(payload(), a); p = store.vote(p.id, ballot(p, { 0: 'yes' }), b);
  assert.throws(() => store.program(p.id), status(409)); for (const action of ['reopen', 'etwas', undefined]) assert.throws(() => store.manage(p.id, { revision: p.revision, action }, a), status(400), `${action} an einer offenen Abstimmung`);
  p = store.manage(p.id, { revision: p.revision, action: 'fix', slot: p.slots[0].id, games: ['poker', 'maumau'] }, a);
  assert.deepEqual(store.program(p.id), { name: 'Unser Spieleabend', games: ['poker', 'maumau'], private: false });
  p = store.manage(p.id, { revision: p.revision, action: 'reopen' }, a); assert.equal(p.status, 'open'); assert.equal(p.selected, null); assert.equal(p.participants, 1);
  p = store.manage(p.id, { revision: p.revision, action: 'cancel' }, a); assert.equal(p.status, 'cancelled'); assert.throws(() => store.program(p.id), status(409));
  assert.throws(() => store.remove(p.id, p.revision, b), status(403)); assert.throws(() => store.remove(p.id, 0, a), status(409));
  store.remove(p.id, p.revision, a); assert.throws(() => store.detail(p.id, a), status(404));
});

test('Verstrichene Termine dürfen nicht nachträglich festgelegt werden', () => {
  let clock = time; const { store } = setup({ now: () => clock }); const p = store.create(payload(), a), fix = { revision: p.revision, action: 'fix', slot: p.slots[0].id, games: ['maumau'] };
  clock = p.slots[0].at; assert.throws(() => store.manage(p.id, fix, a), status(400), 'auch nicht zur selben Minute');
  clock--; const fixed = store.manage(p.id, fix, a); assert.deepEqual([fixed.status, fixed.updatedAt, fixed.createdAt], ['fixed', clock, time]);
});

test('Private Planungen: Ersteller und bekannte Links sehen sie, allgemeine Suche und Zähler verraten nichts', () => {
  const { store } = setup(); const p = store.create({ ...payload(), private: true }, a);
  assert.equal(store.list({}, b).total, 0); assert.equal(store.list({ q: 'Spieleabend' }, b).total, 0); assert.equal(store.list({}, a).total, 1);
  assert.equal(store.list({ known: [p.id] }, b).total, 1); assert.equal(store.detail(p.id, b).canManage, false);
  store.vote(p.id, ballot(p, { 0: 'yes' }), b);
  for (const data of [store.detail(p.id, a), store.list({ known: [p.id] }, b)]) {
    const json = JSON.stringify(data) || ''; assert.ok(!json.includes(a.id)); assert.ok(!json.includes(b.id)); assert.ok(!json.includes('ballots')); assert.ok(!json.includes('by'));
  }
});

test('Neustart erhält Termine, Festlegung, Stimmen und Eigentum; beschädigte Dateien bleiben erhalten', () => {
  const { store, dir } = setup(); let p = store.create(payload(), a); p = store.vote(p.id, ballot(p, { 0: 'yes' }), b);
  p = store.manage(p.id, { revision: p.revision, action: 'fix', slot: p.slots[0].id, games: ['poker'] }, a);
  const restored = createPlanStore({ dir, games }); const loaded = restored.detail(p.id, b);
  assert.equal(loaded.status, 'fixed'); assert.equal(loaded.mine.answers[p.slots[0].id], 'yes'); assert.equal(restored.detail(p.id, a).canManage, true);
  const file = join(dir, 'evening-plans.json'); writeFileSync(file, '{broken'); assert.throws(() => createPlanStore({ dir, games }), /bleibt erhalten/); assert.equal(readFileSync(file, 'utf8'), '{broken');
});

// QC-F-1230: Jede Prüfung der gespeicherten Datei einzeln, sonst fällt eine fehlende oder verdrehte Bedingung nicht auf
test('Gespeicherte Planungen: jede unmögliche Angabe wird erkannt, die Datei bleibt unverändert liegen', () => {
  const { store, dir } = setup(); let p = store.create(payload(), a); p = store.vote(p.id, ballot(p, { 0: 'yes' }), b);
  store.manage(p.id, { revision: p.revision, action: 'fix', slot: p.slots[0].id, games: ['poker'] }, a);
  const file = join(dir, 'evening-plans.json'), good = JSON.parse(readFileSync(file, 'utf8'));
  let written = ''; const load = (change) => { const data = structuredClone(good); change(data, data.plans[0]); writeFileSync(file, written = JSON.stringify(data)); return createPlanStore({ dir, games, now: () => time }); };
  const wrong = {
    'andere Version': (d) => { d.version = 2; }, 'keine Liste': (d) => { d.plans = {}; }, 'zu viele': (d, x) => { d.plans = Array.from({ length: 301 }, () => ({ ...x, id: randomUUID() })); },
    'doppelte Nummer': (d, x) => { d.plans.push(structuredClone(x)); }, 'fremde Nummer': (d, x) => { x.id = 'plan-1'; }, 'unbekannter Stand': (d, x) => { x.status = 'done'; },
    'privat fehlt': (d, x) => { delete x.private; }, 'Fassung 0': (d, x) => { x.revision = 0; }, 'Fassung als Text': (d, x) => { x.revision = '1'; }, 'erstellt fehlt': (d, x) => { delete x.createdAt; }, 'geändert fehlt': (d, x) => { delete x.updatedAt; },
    'Titel zu kurz': (d, x) => { x.title = 'A'; }, 'Beschreibung zu lang': (d, x) => { x.description = 'x'.repeat(1001); }, 'Ersteller ohne Kennung': (d, x) => { x.owner.id = 'a'; },
    'keine Termine': (d, x) => { x.slots = []; }, 'neun Termine': (d, x) => { x.slots = Array.from({ length: 9 }, (_, i) => ({ id: randomUUID(), at: time + i })); }, 'Termin doppelt': (d, x) => { x.slots[1].id = x.slots[0].id; },
    'Termin mit fremder Nummer': (d, x) => { x.slots[1].id = 'x'; }, 'Zeit als Text': (d, x) => { x.slots[1].at = 'morgen'; }, 'Zeit vor 1970': (d, x) => { x.slots[1].at = 0; }, 'Zeit außerhalb des Kalenders': (d, x) => { x.slots[1].at = 8640000000000001; },
    'Spiele fehlen': (d, x) => { x.games = null; }, 'unbekanntes Spiel': (d, x) => { x.games[0].id = 'gibt-es-nicht'; }, 'Spiel doppelt': (d, x) => { x.games[1].id = x.games[0].id; }, 'Vorschlag ohne Kennung': (d, x) => { x.games[0].by = ''; },
    'Stimmen fehlen': (d, x) => { x.ballots = null; }, 'zu viele Stimmen': (d, x) => { x.ballots = Array.from({ length: 201 }, (_, i) => ({ ...x.ballots[0], person: { ...b, id: i.toString(16).padStart(32, '0') } })); },
    'zwei Stimmen einer Person': (d, x) => { x.ballots.push(structuredClone(x.ballots[0])); }, 'Antwort zu fremdem Termin': (d, x) => { x.ballots[0].answers = { fremd: 'yes' }; }, 'unbekannte Antwort': (d, x) => { x.ballots[0].answers = { [x.slots[0].id]: 'vielleicht' }; },
    'Stimme für fremdes Spiel': (d, x) => { x.ballots[0].games = ['schach']; }, 'Stimme mit Fassung 0': (d, x) => { x.ballots[0].revision = 0; }, 'Stimme ohne Fassung': (d, x) => { delete x.ballots[0].revision; },
    'Festlegung fehlt': (d, x) => { x.selected = null; }, 'Festlegung auf fremden Termin': (d, x) => { x.selected.slot = randomUUID(); }, 'Festlegung trotz offener Abstimmung': (d, x) => { x.status = 'open'; },
  };
  assert.equal(load(() => {}).list({}, a).total, 1, 'unverändert lädt sie');
  for (const [name, change] of Object.entries(wrong)) {
    assert.throws(() => load(change), /bleibt erhalten/, name);
    assert.ok(readFileSync(file, 'utf8') === written, `${name}: Datei unverändert`);
  }
});

test('Eine neue Kennung wird überall übernommen und gespeichert; ohne Treffer bleibt die Datei unberührt', () => {
  let writes = 0; const { store, dir } = setup({ persist: (file, data) => { writes++; writeFileSync(file, JSON.stringify(data)); } });
  const p = store.create(payload(), a); store.vote(p.id, ballot(p, { 0: 'yes' }), a); const before = writes, konto = 'c'.repeat(32);
  assert.equal(store.rebind('d'.repeat(32), konto), 0); assert.equal(writes, before, 'nichts zu speichern');
  assert.ok(store.rebind(a.id, konto) > 0); assert.equal(writes, before + 1);
  const restored = createPlanStore({ dir, games, now: () => time }), who = { ...a, id: konto };
  assert.equal(restored.detail(p.id, who).canManage, true); assert.equal(restored.detail(p.id, who).mine.answers[p.slots[0].id], 'yes'); assert.equal(restored.detail(p.id, a).canManage, false);
});

test('Speicherfehler bestätigen keine Änderung und verändern den Stand nicht', () => {
  let fail = false; const { store, dir } = setup({ persist: (file, data) => { if (fail) throw new Error('Platte voll'); writeFileSync(file, JSON.stringify(data)); } });
  const p = store.create(payload(), a), before = readFileSync(join(dir, 'evening-plans.json'), 'utf8'); fail = true;
  assert.throws(() => store.vote(p.id, ballot(p, { 0: 'yes' }), b), /Platte voll/); assert.equal(store.detail(p.id, a).participants, 0);
  assert.throws(() => store.remove(p.id, p.revision, a), /Platte voll/); assert.equal(store.list({}, a).total, 1); assert.equal(readFileSync(join(dir, 'evening-plans.json'), 'utf8'), before);
});

test('Suche, Pagination und Obergrenze sind begrenzt; höchstens zwölf Spiele werden festgelegt', () => {
  const { store, dir } = setup(); const p = store.create({ ...payload(), games: games.slice(0, 30).map((g) => g.id) }, a);
  assert.throws(() => store.manage(p.id, { revision: p.revision, action: 'fix', slot: p.slots[0].id, games: p.games.slice(0, 13).map((g) => g.id) }, a), status(400));
  const original = JSON.parse(readFileSync(join(dir, 'evening-plans.json'), 'utf8')).plans[0];
  writeFileSync(join(dir, 'evening-plans.json'), JSON.stringify({ version: 1, plans: Array.from({ length: 300 }, (_, i) => ({ ...original, id: randomUUID(), title: 'Abend ' + i, updatedAt: time + i })) }));
  const full = createPlanStore({ dir, games, now: () => time });
  assert.equal(full.list({}, a).items.length, 20); assert.equal(full.list({ page: 999 }, a).page, 15); assert.equal(full.list({ page: -2 }, a).page, 1); assert.equal(full.list({ q: 'ABEND 299' }, a).total, 1);
  assert.throws(() => full.create(payload(), a), status(409));
});

test('Teilnehmer- und Vorschlagsgrenzen gelten auch nach dem Laden; zusätzliche gespeicherte Felder bleiben privat', () => {
  const { store, dir } = setup(); const p = store.create({ ...payload(), games: games.slice(0, 30).map((g) => g.id) }, a);
  const file = join(dir, 'evening-plans.json'), saved = JSON.parse(readFileSync(file, 'utf8'));
  saved.plans[0].ballots = Array.from({ length: 200 }, (_, i) => ({ person: { id: i.toString(16).padStart(32, '0'), name: 'Gast', avatar: '🦉' }, answers: {}, games: [], revision: 1 }));
  saved.plans[0].slots[0].token = 'PRIVATE-SLOT-TOKEN'; writeFileSync(file, JSON.stringify(saved));
  const restored = createPlanStore({ dir, games, now: () => time });
  assert.throws(() => restored.vote(p.id, ballot(p, {}), b), status(409));
  assert.throws(() => restored.propose(p.id, games[30].id, b), status(409));
  assert.ok(!JSON.stringify(restored.detail(p.id, a)).includes('PRIVATE-SLOT-TOKEN'));
});
