// Prüfung gespeicherter Idle-Stände (RF-10): Aufbau, Zusammenhänge, Übernahme alter Fassungen und der Weg über Datei, Export und Sitzung.
// Dieselben Fälle für alle drei Spiele. Die Stände in test/fixtures/idle-saves stammen aus dem Code der genannten Versionen und deren
// Durchläufen, sie enthalten keine Daten von Spielern.
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import express from 'express';
import { saveErrors } from '../public/idle/save-errors.js';
import { createIdleAPI } from '../server/idle/api.js';
import { createIdleExportCodec } from '../server/idle/exports.js';
import { createIdleFileStore, createIdleSaveService } from '../server/idle/savepoints.js';
import { factoryEngine } from '../server/idle/factory.js';
import { spielhalleEngine } from '../server/idle/spielhalle.js';
import { studioEngine } from '../server/idle/studio.js';
import * as factoryState from '../server/idle/factory-state.js';
import * as hallState from '../server/idle/spielhalle-state.js';
import * as studioState from '../server/idle/studio-state.js';
import { testDirectory } from './helpers/temp-dir.js';

const saves = (file) => JSON.parse(readFileSync(new URL(`./fixtures/idle-saves/${file}.json`, import.meta.url), 'utf8')).snapshots;
const hall = saves('spielhalle-3.23.0'), studio = saves('studio-3.24.0'), factory = saves('factory-3.27.0'), firstFactory = saves('factory-3.25.0');
const inPhase = (list, phase) => list.find((s) => s.phase.endsWith('P' + phase));
const withTrain = factory.find((s) => s.data.tracks.some((t) => t.manifest)), late = factory.at(-1);
const underContract = studio.find((s) => s.data.projects.length && s.data.contracts.some((deal) => deal.active));
const withSeries = studio.find((s) => s.data.franchises.length && s.data.projects.some((p) => p.slot));
const node = (data, type) => data.buildings.find((n) => n.type === type);
const store = (data) => node(data, 'warehouse');
const loop = (data) => [[20, 20, 0], [21, 20, 1], [21, 21, 2], [20, 21, 3]].map(([x, y, rotation]) => ({ ...node(data, 'belt'), id: data.nextId++, region: 2, x, y, rotation, level: 1, paid: '2000', scope: 'free', paidScope: 'free' }));

/** Je Regel ein Stand, der nur sie verletzt: [Regel, Ausgangsstand, Änderung an data und snapshot] */
const GAMES = {
  spielhalle: { engine: spielhalleEngine, state: hallState, valid: hall, breaks: [
    ['Standorte', hall.at(-1), (d) => { d.locations[1].profile = 'altstadt'; }],
    ['Stationen', hall.at(-1), (d) => { d.locations[0].stations.cards.paused = d.locations[0].stations.cards.owned; }],
    ['Reihenfolge', hall.at(-1), (d) => { d.locations[0].priority = ['cards', 'cards']; }],
    ['Know-how', hall.at(-1), (d) => { d.knowledge = '0'; }],
    ['Meilensteine', hall.at(-1), (d) => { d.stars = 1; }],
    ['Räume', hall.at(-1), (d) => { d.locations[0].rooms[3] = false; }],
    ['Fläche je Standort', hall.at(-1), (d) => { d.locations[1].stations.vipLounge.owned = 1; }],
    ['Freigeschaltete Stationen', inPhase(hall, 2), (d) => { d.locations[0].stations.poker.owned = 1; }],
    ['Freigeschaltetes Personal', inPhase(hall, 2), (d) => { d.locations[0].staff.croupier = 1; }],
    ['Forschung', hall.at(-1), (d) => { d.spentKnowledge -= 1; }],
    ['Zahl der Standorte', inPhase(hall, 3), (d) => { d.locations.push(hallState.newLocation('hafen')); }],
    ['Automatik', inPhase(hall, 2), (d) => { d.locations[0].marketing = '1000'; }],
    ['Ereignisse', hall.at(-1), (d, s) => { d.locations[0].event = { id: 'theme', until: s.at + 1 }; }],
    ['Uhr', hall.at(-1), (d, s) => { d.manualAt = s.at + 20_001; }],
    ['Gästezähler', hall.at(-1), (d) => { d.guests = String(BigInt(d.guests) + 1n); }],
    ['Umsatz', hall.at(-1), (d) => { d.casino = String(BigInt(d.revenue) + 1n); }],
    ['Reihe der Meilensteine', hall.at(-1), (d) => { d.claims = ['guests-5']; d.stars = 1; }],
    ['SH-P3', inPhase(hall, 3), (d) => { d.foundBottleneck = false; }],
  ] },
  studio: { engine: studioEngine, state: studioState, valid: studio, breaks: [
    ['Studios', withSeries, (d) => { d.studios = [1, 3]; }],
    ['Personal', underContract, (d) => { d.staff[0].team = 4; }],
    ['Projekte', underContract, (d) => { d.projects[0].plan.team = 4; }],
    ['Märkte', withSeries, (d) => { d.releases[0].markets[0].sold = d.releases[0].markets[0].cap + 1; }],
    ['Lizenzen', withSeries, (d) => { d.licenses[1].id = d.licenses[0].id; }],
    ['Labor', underContract, (d, s) => { d.lab = { team: 4, end: s.at, cost: '21600' }; }],
    ['Branchenruf', withSeries, (d) => { d.prestige.points = 1; }],
    ['Zahl der Teams', inPhase(studio, 3), (d) => { d.studios = [1, 2]; }],
    ['Belegschaft', withSeries, (d) => { d.nextStaff = 1; }],
    ['Forschung', withSeries, (d) => { delete d.research.engine1; }],
    ['Projektnummern', withSeries, (d) => { d.projects[0].id = d.releases[0].id; }],
    ['Projektstand', withSeries, (d) => { d.projects[0].stage = 'gate'; }],
    ['Freigeschaltete Projekte', underContract, (d) => { d.projects[0].plan.platform = 'own'; }],
    ['Projektverweise', withSeries, (d) => { Object.assign(d.projects[0].plan, { kind: 'sequel', ref: 9999 }); }],
    ['Verträge', underContract, (d) => { d.contracts[0].active = false; }],
    ['Buchungen', withSeries, (d) => { d.projects[0].slot.end += 1; d.projects[0].plan.team = 2; }],
    ['Titel', withSeries, (d) => { d.releases[0].margin += 1; }],
    ['Reihen', withSeries, (d) => { d.releases.find((r) => !r.franchise).franchise = 9999; }],
    ['Lizenzgeschäft', withSeries, (d) => { d.licenses[0].market.cap += 1; }],
    ['Absatz', withSeries, (d) => { d.licenses[0].market.sold -= 1; }],
    ['Bilanz', withSeries, (d) => { d.hits = d.numReleases + 1; }],
    ['Einnahmen', withSeries, (d) => { d.advances = String(BigInt(d.advances) + 100n); }],
    ['Kasse', withSeries, (d) => { d.budget = String(BigInt(d.budget) + 1n); }],
    ['Reihe der Trophäen', withSeries, (d) => { d.prestige = { points: 1, claimed: ['sales-1000000'] }; }],
    ['GS-P3', inPhase(studio, 3), (d) => { delete d.research.marketing1; }],
  ] },
  factory: { engine: factoryEngine, state: factoryState, valid: factory, breaks: [
    ['Regionen', withTrain, (d) => { d.regions = [1, 3]; }],
    ['Kennungen', withTrain, (d) => { d.buildings.at(-1).id = d.buildings.at(-2).id; }],
    ['Bauplätze', withTrain, (d) => { const [a, b] = d.buildings.filter((n) => n.type === 'belt'); Object.assign(b, { x: a.x, y: a.y, region: a.region }); }],
    ['Vorkommen', withTrain, (d) => { node(d, 'drill').field = 'startB'; }],
    ['Rezepte', withTrain, (d) => { node(d, 'furnace').good = 'motor'; }],
    ['Lagergrenzen', withTrain, (d) => { d.amounts['stock:' + store(d).id] = '1000001'; }],
    ['Strecken', withTrain, (d) => { d.tracks[0].source = node(d, 'belt').id; }],
    ['Aufträge', withTrain, (d) => { d.completeOrders.push('pilot'); }],
    ['Buchungen', withTrain, (d) => { const sale = { region: 1, good: 'gear', amount: '1000', kind: 'sell' }; d.manual = [sale, { ...sale }]; }],
    ['Zweckbindung', withTrain, (d) => { d.closed = ['line', 'line']; }],
    ['Industriepatente', withTrain, (d) => { d.prestige.points = 1; }],
    ['Docks', withTrain, (d) => { node(d, 'dock').enabled = false; }],
    ['Zähler der Kennungen', withTrain, (d) => { d.nextId = 5; }],
    ['Konten', withTrain, (d) => { d.amounts['stock:9999'] = '1000'; }],
    ['Bauwerke', withTrain, (d) => { store(d).paid = '999000'; }],
    ['Freigeschaltete Bauwerke', inPhase(factory, 3), (d) => { store(d).scope = 'rail'; }],
    ['Materialkreislauf', withTrain, (d) => { d.buildings.push(...loop(d)); }],
    ['Freigeschaltete Regionen', inPhase(factory, 3), (d) => { d.regions = [1, 2]; d.buildings.unshift({ ...node(d, 'dock'), id: 2, region: 2, x: 23, y: 11 }); }],
    ['Bahnhöfe', withTrain, (d) => { d.buildings.find((n) => n.id === d.tracks[0].source).mode = 'in'; }],
    ['Forschung', late, (d) => { delete d.research.industry1; }],
    ['Auftragsstand', withTrain, (d) => { d.activeOrders = ['pilot']; }],
    ['Dockbuchungen', withTrain, (d) => { d.manual = [{ region: 1, good: 'gear', amount: '1000', kind: 'deliver', order: 'F4-02' }]; }],
    ['Abgeschlossene Zwecke', withTrain, (d) => { d.closed = ['pilot']; }],
    ['Förderung', late, (d) => { d.amounts['count:finite'] = '1000'; }],
    ['Fertigung', late, (d) => { delete d.amounts['count:motors']; }],
    ['Blaupausen', late, (d) => { d.blueprints[0].build[0].type = 'dock'; }],
    ['Uhr', withTrain, (d, s) => { d.lastMine = s.at + 1; }],
    ['Reihe der Patente', late, (d) => { d.prestige = { points: 1, claimed: ['modules-1000'] }; }],
    ['FE-P3', withTrain, (d) => { delete d.amounts['count:diagnosed']; }],
  ] },
};
const changed = (snapshot, change) => { const copy = structuredClone(snapshot); change(copy.data, copy); return copy; };
const problem = (engine, snapshot) => { try { engine.check(snapshot); return ''; } catch (error) { assert.equal(error.name, 'IdleError'); return `${error.code}: ${error.detail}`; } };

const account = 'a'.repeat(32), other = 'b'.repeat(32), hour = 3_600_000;
const codec = (byte = 5) => createIdleExportCodec({ keys: { key: Buffer.alloc(32, byte) }, current: 'key' });
/** Speicher mit einem bestätigten Stand und der Dienst darüber; now und lease laufen nur, wenn der Test sie weiterstellt. */
function hosted(t, engine, snapshot, { raw } = {}) {
  const directory = testDirectory(t, 'idle-validation-'), files = createIdleFileStore(directory), clock = { now: (snapshot?.at ?? 1_790_000_000_000) + hour, lease: 0 };
  if (snapshot) files.compareAndSet(account, engine.gameId, 0, { format: 1, revision: 1, runId: '00000000-0000-4000-8000-000000000001', snapshot, operation: { id: 'seed', digest: '0'.repeat(64) } });
  const path = () => join(directory, readdirSync(directory).find((name) => name.endsWith('.json')));
  if (raw !== undefined) writeFileSync(path(), raw);
  const service = (extra = {}) => createIdleSaveService({ engines: [engine], store: files, codec: codec(), now: () => clock.now, leaseClock: () => clock.lease, ...extra });
  return { service, clock, files, bytes: () => readFileSync(path(), 'utf8') };
}
const request = (session, id) => ({ id, token: session.token, sessionVersion: session.sessionVersion, revision: session.revision });
/** Der Stand lässt sich auf keinem Weg öffnen, und die Datei bleibt Byte für Byte gleich. */
function refused(host, id, code) {
  const service = host.service(), before = host.bytes();
  for (const open of [() => service.open(account, id), () => service.preview(account, id), () => service.exportConfirmed(account, id)]) assert.throws(open, { name: 'IdleError', code });
  assert.throws(() => service.save(account, id, { id: 'overwrite', token: '00000000-0000-4000-8000-000000000009', sessionVersion: 0, revision: 1 }), { name: 'IdleError' });
  assert.equal(host.bytes(), before, 'Die gespeicherte Fassung ist unverändert');
}

for (const [id, { engine, state, valid, breaks }] of Object.entries(GAMES)) {
  const rich = valid.at(-1);

  test(`${id}: gültige Stände aller Phasen bestehen die volle Prüfung, auch nach Stunden und Monaten`, () => {
    assert.deepEqual([...new Set(valid.map((s) => s.phase.at(-1)))], ['1', '2', '3', '4', '5']);
    for (const snapshot of valid) for (const wait of [0, 1, 1000, hour, 90 * 24 * hour]) assert.equal(problem(engine, engine.advance(snapshot, snapshot.at + wait).snapshot), '', `${snapshot.phase} + ${wait} ms`);
    assert.equal(problem(engine, engine.create(rich.at)), '');
  });

  test(`${id}: jede Regel erkennt ihren Fehler und nennt sich beim Namen`, () => {
    assert.deepEqual(breaks.map(([rule]) => rule).filter((rule) => !/^[A-Z]{2}-P\d$/.test(rule)).sort(), Object.keys({ ...state.invariants, ...state.consistency }).sort(), 'Zu jeder Regel gibt es einen Fall');
    for (const [rule, base, change] of breaks) {
      assert.equal(problem(engine, base), '', rule + ': Ausgangsstand');
      assert.equal(problem(engine, changed(base, change)), 'invalid-game-state: ' + rule);
    }
  });

  // Jedes Feld jeder Art kommt einmal vor: data.locations.0.staff.service steht für alle Standorte
  const places = () => {
    const found = new Map(), visit = (value, path, optional) => {
      const pattern = path.map((key) => (typeof key === 'number' ? '*' : /^(field|stock|yard|order|count|made|cash|funded):/.test(key) ? '<konto>' : key)).join('.');
      if (path.length && !found.has(pattern)) found.set(pattern, { path, optional });
      if (value && typeof value === 'object') for (const [key, item] of Object.entries(value)) visit(item, [...path, Array.isArray(value) ? Number(key) : key], optional);
    };
    for (const snapshot of valid) { found.base = snapshot; const before = new Set(found.keys()); visit(snapshot.data, []); for (const [key, place] of found) if (!before.has(key)) place.snapshot = snapshot; }
    return [...found].map(([pattern, place]) => ({ pattern, ...place }));
  };
  const at = (data, path) => path.reduce((value, key) => value[key], data);
  // Felder, die leer sein dürfen, und Tabellen, in denen ein Eintrag fehlen darf (dann gelten die Zusammenhänge)
  const EMPTY = /^(lastMine|tracks\.\*\.manifest|diagnosis|order|lab|projects\.\*\.slot|locations\.\*\.(event|manager|controller))$/, TABLES = /^(amounts\.<konto>|amounts\.rescueOre|research\.\w+|bestGenres\.\w+|locations\.\*\.cooldown\.\w+|.*\.\*|.*\.claimed\.\*)$/;

  test(`${id}: fehlende, fremde und falsch belegte Felder fallen auf, an jeder Stelle des Stands`, () => {
    const all = places(); assert.ok(all.length > 30, String(all.length));
    for (const { pattern, path, snapshot } of all) {
      const parent = path.slice(0, -1), key = path.at(-1), value = at(snapshot.data, path);
      const set = (wrong) => problem(engine, changed(snapshot, (d) => { at(d, parent)[key] = wrong; }));
      const wrongs = [undefined, [], {}, [null], typeof value === 'string' ? 7 : '7x', typeof value === 'boolean' ? 1 : true, ...(EMPTY.test(pattern) ? [] : [null]), ...(typeof value === 'number' ? [-1, 1.5, NaN, Infinity, 2 ** 53] : []), ...(/^\d+$/.test(value) ? ['-1', '1.5', '1e3', '01', '', ' 1', 'NaN'] : [])];
      for (const wrong of wrongs) {
        if (Array.isArray(value) && Array.isArray(wrong) && !wrong.length || value && typeof value === 'object' && !Array.isArray(value) && JSON.stringify(value) === JSON.stringify(wrong)) continue; // leere Liste oder Tabelle: siehe Zusammenhänge
        if (/^(research|amounts|bestGenres|locations\.\*\.cooldown)$/.test(pattern) && JSON.stringify(wrong) === '{}') continue;
        assert.match(set(wrong), /^invalid-(game-state|data)/, `${pattern} = ${JSON.stringify(wrong) ?? String(wrong)}`);
      }
      if (typeof key === 'string' && !TABLES.test(pattern)) assert.match(problem(engine, changed(snapshot, (d) => { delete at(d, parent)[key]; })), /^invalid-game-state/, pattern + ' fehlt');
      if (value && typeof value === 'object' && !Array.isArray(value)) assert.match(problem(engine, changed(snapshot, (d) => { at(d, path).fremd = '1'; })), /^invalid-game-state/, pattern + '.fremd');
    }
    assert.match(problem(engine, changed(rich, (d) => { d.fremd = 1; })), /^invalid-game-state: data/);
  });

  test(`${id}: Ein unvollständiger, falscher oder beschädigter Stand bleibt zu und unverändert liegen`, (t) => {
    // Auch ein Feld, das sich ausrechnen ließe (Zahl der Sterne, Punkte), wird nicht still ergänzt: Es gab nie eine Fassung ohne dieses Feld.
    const derived = { spielhalle: (d) => { delete d.stars; }, studio: (d) => { delete d.prestige.points; }, factory: (d) => { delete d.prestige.points; } }[id];
    const lost = { spielhalle: (d) => { delete d.coins; }, studio: (d) => { delete d.nextProject; }, factory: (d) => { delete d.nextId; } }[id];
    const [reference] = breaks.filter(([rule]) => ['Standorte', 'Projektverweise', 'Bahnhöfe'].includes(rule));
    for (const snapshot of [changed(rich, derived), changed(rich, lost), changed(rich, (d) => { d.fremd = 1; }), changed(reference[1], reference[2])]) refused(hosted(t, engine, snapshot), id, 'invalid-game-state');
    refused(hosted(t, engine, { ...rich, stateVersion: 99 }), id, 'unsupported-version');
    for (const raw of ['', '{', '[]', 'null', JSON.stringify({ format: 1, revision: 1 }), JSON.stringify({ format: 1, revision: 1, runId: 'x', snapshot: rich, operation: null })]) refused(hosted(t, engine, rich, { raw }), id, 'corrupt-save');
  });

  test(`${id}: Ein widersprüchlicher Stand der Sitzung ersetzt den letzten gespeicherten nicht`, (t) => {
    const [, , change] = breaks.find(([rule]) => ['Gästezähler', 'Kasse', 'Förderung'].includes(rule));
    const faulty = { ...engine, command: (snapshot) => changed(snapshot, change) }, host = hosted(t, faulty, rich), service = host.service(), before = host.bytes();
    const session = service.open(account, id);
    service.command(account, id, { ...request(session, 'step'), action: { type: 'x' } });
    for (const save of ['save', 'saveAndExport']) assert.throws(() => service[save](account, id, { ...request(session, save), sessionVersion: 1 }), { name: 'IdleError', code: 'unsaved-state', detail: breaks.find((row) => row[2] === change)[0] });
    assert.equal(host.bytes(), before);
    assert.equal(host.service({ engines: [engine] }).open(account, id).revision, 1, 'Nach dem Neuladen geht es beim gespeicherten Stand weiter');
  });

  test(`${id}: Export und Import prüfen Signatur, Konto und Revision vor dem Inhalt`, (t) => {
    const host = hosted(t, engine, rich), service = host.service(), session = service.open(account, id);
    const { file } = service.exportConfirmed(account, id), [key, payload, mac] = file.split('.');
    const preview = (text, from = service, token = session.token) => () => from.previewImport(account, id, { token, file: text });
    const edited = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(payload, 'base64url')), revision: 7 })).toString('base64url');
    assert.throws(preview([key, edited, mac].join('.')), { code: 'invalid-signature' }, 'veränderter Inhalt');
    assert.throws(preview([key, payload, Buffer.alloc(32, 1).toString('base64url')].join('.')), { code: 'invalid-signature' });
    const sign = (snapshot, { who = account, by = codec(), revision = 1 } = {}) => by.encode(who, { format: 1, revision, runId: '00000000-0000-4000-8000-000000000001', snapshot });
    assert.throws(preview(sign(rich, { by: codec(9) })), { code: 'invalid-signature' }, 'fremder Schlüssel');
    assert.throws(preview(sign(rich, { who: other })), { code: 'wrong-account' });
    assert.throws(preview(sign(changed(rich, breaks[0][1] === rich ? breaks[0][2] : (d) => { d.fremd = 1; }))), { code: 'invalid-game-state' }, 'gültig signiert, aber widersprüchlich');
    assert.throws(preview(sign(rich, { revision: 2 })), { code: 'revision-conflict' });
    // Derselbe Stand lässt sich beliebig oft einlesen, ohne dass etwas gutgeschrieben wird
    const before = host.bytes(), { previewId } = preview(file)();
    const first = service.confirmImport(account, id, { token: session.token, previewId });
    assert.deepEqual(service.confirmImport(account, id, { token: session.token, previewId }), first);
    assert.equal(host.bytes(), before);
    // Nach dem nächsten Speichern ist die alte Datei überholt, die neue passt
    const now = service.view(account, id, session.token), saved = service.saveAndExport(account, id, request({ ...now, token: session.token }, 'second'));
    assert.throws(preview(file), { code: 'revision-conflict' });
    assert.equal(preview(saved.file)().revision, 2);
  });

  test(`${id}: Tabs, Wiederholungen nach Verbindungsabbruch und Neustart ergeben denselben Stand`, (t) => {
    const host = hosted(t, engine, rich); let service = host.service();
    const tab = service.open(account, id), second = service.open(account, id);
    assert.deepEqual([tab.readOnly, second.readOnly, second.token], [false, true, undefined]);
    const wanted = request(tab, 'save-1'), receipt = service.save(account, id, wanted), written = host.bytes();
    host.clock.now += hour;
    assert.deepEqual(service.save(account, id, wanted), receipt, 'Antwort verloren, dieselbe Anfrage noch einmal');
    assert.equal(host.bytes(), written);
    assert.throws(() => service.save(account, id, { ...wanted, revision: 2 }), { code: 'operation-conflict' });
    const taken = service.takeover(account, id, tab.sessionId);
    assert.throws(() => service.save(account, id, { ...request(tab, 'late'), revision: 2 }), { code: 'lease-conflict' });
    for (let n = 2; n <= 4; n++) { host.clock.now += hour; const view = service.view(account, id, taken.token); assert.equal(service.save(account, id, request({ ...view, token: taken.token }, 'save-' + n)).revision, n + 1); assert.equal(problem(engine, host.files.read(account, id).snapshot), ''); }
    // Neustart des Servers: gleiche Datei, gleiche Rechnung wie ohne Neustart
    const stored = host.files.read(account, id).snapshot; host.clock.now += 5 * hour; service = host.service();
    const again = service.open(account, id);
    assert.equal(again.revision, 5);
    assert.deepEqual(again.view, engine.view(engine.advance(stored, host.clock.now).snapshot));
  });
}

test('Fabrik: Ein voll belieferter Auftrag, der zurückgelegt war, bleibt speicherbar, wenn die Automatik ihn wieder aufnimmt', () => {
  const returned = structuredClone(late); // F5-01 ist voll beliefert, aber nicht abgerechnet: zurückgelegt, während die letzte Lieferung unterwegs war
  returned.data.completeOrders = returned.data.completeOrders.filter((id) => id !== 'F5-01');
  factoryEngine.check(returned);
  const resumed = factoryEngine.command(returned, returned.at, { type: 'auto-order', good: 'controlModule' });
  assert.deepEqual(resumed.data.activeOrders, ['F5-01'], 'abgerechnet wird erst im nächsten Schritt');
  factoryEngine.check(resumed);
  const settled = factoryEngine.advance(resumed, resumed.at + 1000).snapshot;
  assert.ok(settled.data.completeOrders.includes('F5-01')); factoryEngine.check(settled);
  resumed.data.amounts['order:F5-01'] = '1000001';
  assert.throws(() => factoryEngine.check(resumed), { code: 'invalid-game-state' }, 'mehr als bestellt wird nie geliefert');
});
test('Fabrik 3.25: Stände der ersten Fassung gehen auf, die Datei ändert erst das nächste Speichern', (t) => {
  assert.ok(firstFactory.some((s) => s.data.tracks.some((track) => track.manifest)), 'mit fahrendem Zug');
  for (const old of firstFactory) {
    assert.deepEqual([old.stateVersion, old.rulesVersion, JSON.stringify(old).includes('skipped')], [1, 1, false]);
    const host = hosted(t, factoryEngine, old), service = host.service(), before = host.bytes(), session = service.open(account, 'factory');
    assert.equal(host.bytes(), before, 'Öffnen schreibt nicht');
    service.save(account, 'factory', request(session, 'take-over'));
    const { snapshot, revision } = host.files.read(account, 'factory');
    assert.deepEqual([snapshot.stateVersion, snapshot.rulesVersion, revision], [2, 2, 2]);
    assert.equal(problem(factoryEngine, snapshot), '');
  }
  // Ergänzt wird allein „skipped“, alle Mengen, Zeiten und Zähler bleiben
  const train = firstFactory.find((s) => s.data.tracks.some((track) => track.manifest)), upgraded = factoryEngine.migrate(train, factoryState.migrations['1/1'].upgrade);
  const { skipped, ...cargo } = upgraded.data.tracks[0].manifest;
  assert.equal(skipped, '0'); assert.deepEqual(cargo, train.data.tracks[0].manifest);
  assert.deepEqual({ ...upgraded, stateVersion: 1, rulesVersion: 1, data: { ...upgraded.data, tracks: train.data.tracks } }, train);
  // Die geladene Fracht kommt an, wann die erste Fassung sie gebracht hätte: eine Anlauffahrt, dann alle 120 Sekunden eine Wagenladung
  const track = upgraded.data.tracks[0], arrived = (seconds) => { const m = factoryEngine.advance(changed(upgraded, (d) => { d.tracks[0].auto = false; }), upgraded.at + seconds * 1000).snapshot.data.tracks[0].manifest; return m ? Number(m.unloaded) : Number(track.manifest.amount); };
  const { elapsed, amount } = track.manifest, load = track.wagons * 50_000;
  for (const seconds of [1, 119, 120, 239, 240, 241, 360, 900]) assert.equal(arrived(seconds), Math.min(Number(amount), Math.max(0, Math.floor((elapsed + seconds) / 120) - 1) * load), seconds + ' s');
});

test('Fabrik 3.25: Eine gescheiterte Übernahme verändert nichts, und ohne gültige Signatur beginnt sie gar nicht', (t) => {
  const train = firstFactory.find((s) => s.data.tracks.some((track) => track.manifest));
  // Das Feld der neuen Fassung, ein fehlendes Feld, ein fremdes Feld: nicht der Aufbau der ersten Fassung
  for (const change of [(d) => { d.tracks[0].manifest.skipped = '0'; }, (d) => { delete d.tracks[0].manifest.elapsed; }, (d) => { d.kredit = '5'; }]) refused(hosted(t, factoryEngine, changed(train, change)), 'factory', 'unsupported-version');
  // Aufbau richtig, Inhalt widersprüchlich: übernommen und dann abgelehnt
  refused(hosted(t, factoryEngine, changed(train, (d) => { d.nextId = 5; })), 'factory', 'invalid-game-state');
  refused(hosted(t, factoryEngine, { ...train, rulesVersion: 2 }), 'factory', 'unsupported-version');
  let asked = 0;
  const host = hosted(t, factoryEngine, train), watched = { factory: { '1/1': { ...factoryState.migrations['1/1'], validate: (s) => { asked++; return factoryState.migrations['1/1'].validate(s); } } } };
  const service = host.service({ migrations: watched }), session = service.open(account, 'factory'); asked = 0;
  const [key, payload] = service.exportConfirmed(account, 'factory').file.split('.'); assert.equal(asked, 1); asked = 0;
  assert.throws(() => service.previewImport(account, 'factory', { token: session.token, file: [key, payload, Buffer.alloc(32).toString('base64url')].join('.') }), { code: 'invalid-signature' });
  assert.equal(asked, 0);
});

test('Meldungen: Der Spieler erfährt auf Deutsch und Englisch, dass sein Stand noch da ist und wer hilft, die Regel steht im Protokoll', async (t) => {
  const texts = await Promise.all([['factory', 'problems'], ['spielhalle', 'errors'], ['studio', 'notices']].map(async ([id, name]) => (await import(`../public/idle/${id}-text.js`))[name]));
  assert.deepEqual(Object.keys(saveErrors).sort(), ['corrupt-save', 'invalid-game-state', 'unsaved-state', 'unsupported-version']);
  for (const [code, [de, en]] of Object.entries(saveErrors)) {
    for (const client of texts) assert.deepEqual(client[code], [de, en], code);
    assert.match(de, /unverändert/); assert.match(en, /unchanged/); assert.notEqual(de, en);
    if (code !== 'unsaved-state') { assert.match(de, /Betreiber/); assert.match(en, /operator/); }
  }
  const logged = []; t.mock.method(console, 'error', (...text) => logged.push(text.join(' ')));
  const rich = studio.at(-1), day = new Date(rich.at).toISOString();
  for (const [snapshot, raw, status, code, note] of [
    [changed(rich, (d) => { d.budget = String(BigInt(d.budget) + 1n); }), undefined, 503, 'invalid-game-state', `Kasse (Stand vom ${day})`],
    [changed(rich, (d) => { d.teams[0].studio = 'x'; }), undefined, 503, 'invalid-game-state', `data.teams.0.studio (Stand vom ${day})`],
    [{ ...rich, stateVersion: 7 }, undefined, 409, 'unsupported-version', `7/1 (Stand vom ${day})`],
    [rich, '{"format":1', 503, 'corrupt-save', 'Datei nicht lesbar'],
  ]) {
    const app = express(), host = hosted(t, studioEngine, snapshot, { raw });
    app.use((req, _res, next) => { req.accountId = account; next(); });
    app.use('/api/idle', createIdleAPI({ games: ['studio'], accounts: { get: () => ({ id: account }) }, service: host.service() }));
    const server = app.listen(0, '127.0.0.1'); t.after(() => server.close()); await once(server, 'listening');
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/idle/studio`, { headers: { connection: 'close' } });
    assert.deepEqual([res.status, await res.json()], [status, { code, error: saveErrors[code][0] }]);
    assert.equal(logged.pop(), `Idle-Spielstand studio: ${code}, ${note}`);
  }
});
