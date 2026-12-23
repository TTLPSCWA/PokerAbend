// Spielstand der Fabrik: Aufbau, Freischaltungen und Übernahme der ersten Fassung. Die Freischaltungen gelten beim Bauen und beim Prüfen.
import { amount, brokenRule, distinct, exactly, flag, list, moment, oneOf, noStepSkipped, optional, phaseNumber, record, table, text, validPrestige, whole } from './shared.js';
import {
  beltTypes, cap, dockRate, fields, fundingTargets, gateScope, goods, laneLimits, machines, orders, prices, regions, research, scopes, trophyLadders, units,
} from './factory-config.js';
import { fieldAt, materialGraph, occupancy } from './factory-graph.js';
import { add, counter, delivered, deposit, isStore, made, maximum, money, read, stored } from './factory-flow.js';

export const maximumBuildings = 640, maximumTracks = 12, maximumActive = 3, yardLimit = cap * 4n;
export const label = text(36);
export const load = (data, id) => data.buildings.find((node) => node.id === id);
export const warehouseKey = (region, scope, good) => 'yard:' + region + ':' + scope + ':' + good;
export const seekDock = (r) => ({ id: r.id, type: 'dock', region: r.id, x: r.dock[0], y: r.dock[1],
  rotation: 0, enabled: true, good: '', scope: 'free', paidScope: 'free', critical: false, paid: '0', level: 1, mode: '', field: '', target: '' });
/** Vorkommen zu Beginn eines Laufs: zweckgebundene Mengen, der Rest ist frei */
const deposits = Object.values(fields).flatMap(({ id, amount: total, reserved }) => {
  const bound = Object.entries(reserved);
  return [...bound, ['free', total - bound.reduce((sum, [, qty]) => sum + qty, 0)]].map(([scope, qty]) => [deposit(id, scope), units(qty)]);
});

export function create(preserved = { prestige: { points: 0, claimed: [] }, blueprints: [] }) {
  const data = {
    amounts: {}, buildings: [seekDock(regions[0])], tracks: [], regions: [1], activeOrders: [],
    completeOrders: [], research: {}, closed: [], nextId: 5, nextTrack: 1, lastBuild: 0,
    lastMine: null, freeAuto: '', manual: [], blueprints: preserved.blueprints, prestige: preserved.prestige,
  };
  add(data, money('free'), units(40)); add(data, money('line'), units(60)); add(data, 'funded:line', units(60));
  for (const [key, qty] of deposits) add(data, key, qty);
  return data;
}

// ---------- Freischaltungen ----------
export const canUseScope = (phase, scope) => scope === 'free' || gateScope[phase] === scope;
const scopeReached = (phase, scope) => scope === 'free' || gateScope.indexOf(scope) <= phase;
export const priceOf = ({ type, level }) => (type === 'belt' ? beltTypes[level] : machines[type]).cost;
export function buildUnlocked(data, phase, { type, level }) {
  if (type === 'generator' && data.prestige.points >= 15 || type === 'belt' && level === 2 && data.prestige.points >= 5) return true;
  const { phase: first, research: needed } = type === 'belt' ? beltTypes[level] : machines[type];
  return phase >= first && (!needed || Boolean(data.research[needed]));
}
export const recipeUnlocked = (data, good) => good !== 'copperIngot' || Boolean(data.research.copper);
export const fieldUnlocked = (data, phase, field) => field.phase <= phase && (!field.research || Boolean(data.research[field.research]));
/** Gut und Betriebsart passen zur Art der Maschine */
export const setupFits = ({ type, good, mode }) => (machines[type].recipes ? machines[type].recipes.includes(good) : isStore({ type }) ? goods.includes(good) : good === '') &&
  (type === 'station' ? ['out', 'in'].includes(mode) : type === 'splitter' ? ['equal', 'priority'].includes(mode) : mode === '');

// ---------- Aufbau ----------
const region = oneOf(regions.map(({ id }) => id)), scope = oneOf(scopes), good = oneOf(goods), tile = whole(0, 23);
const machine = oneOf(Object.keys(machines)), order = oneOf(Object.keys(orders)), tech = Object.keys(research);
const goodOrNone = oneOf(['', ...goods]), setting = oneOf(['', 'in', 'out', 'equal', 'priority']);
const node = record({ id: whole(1), type: machine, region, x: tile, y: tile, rotation: whole(0, 3), enabled: flag, good: goodOrNone, scope, paidScope: scope,
  critical: flag, paid: amount(), level: whole(1, 3), mode: setting, field: oneOf(['', ...Object.keys(fields)]), target: oneOf(['', ...tech]) });
const cargo = { good, scope, amount: amount(cap), unloaded: amount(cap), elapsed: whole(0, 100_000) };
const track = (manifest) => record({ id: whole(1), source: whole(1), destination: whole(1), wagons: whole(1, 3), auto: flag, manifest: optional(record(manifest)) });
const booking = { region, good, amount: amount(dockRate), kind: oneOf(['deliver', 'rescue', 'sell']) };
const sale = record(booking), delivery = record({ ...booking, order });
const counters = ['finite', 'renewable', 'ironSold', 'beltIron', 'beltGear', 'modules', 'motors', 'revenue', 'shippedMotors', 'gridPeak'];
// Alle Konten eines Stands mit ihrer Obergrenze, null: keine. Dazu kommt je Lager, Bahnhof und Labor sein Bestand (stock:<id>).
const ledgers = new Map([
  ...scopes.map((id) => [money(id), null]), ...Object.entries(fundingTargets).map(([id, target]) => ['funded:' + id, units(target)]),
  ...deposits, ...counters.map((id) => [counter(id), null]), [counter('diagnosed'), 1n], ['rescueOre', yardLimit],
  ...Object.entries(orders).map(([id, { amount: qty }]) => [delivered(id), units(qty)]),
  ...Object.entries(laneLimits).flatMap(([lane, row]) => Object.entries(row).map(([item, qty]) => [made(lane, item), units(qty)])),
  ...regions.flatMap(({ id }) => scopes.flatMap((lane) => goods.map((item) => [warehouseKey(id, lane, item), yardLimit]))),
]);
const stockKey = /^stock:[1-9]\d{0,15}$/, anyAmount = amount();
const amounts = (value, path) => {
  for (const [key, qty] of Object.entries(value ?? {})) if (!ledgers.has(key) && !stockKey.test(key) || anyAmount(qty, key)) return path + '.' + key;
  return value && typeof value === 'object' && !Array.isArray(value) ? '' : path;
};
const layout = (manifest) => record({
  amounts, buildings: list(node, 1, maximumBuildings), tracks: list(track(manifest), 0, maximumTracks), regions: list(region, 1, regions.length),
  activeOrders: list(order, 0, maximumActive), completeOrders: list(order, 0, Object.keys(orders).length),
  research: table(tech, exactly(true)), closed: list(oneOf(scopes.slice(1)), 0, 3), nextId: whole(5), nextTrack: whole(1), lastBuild: whole(0),
  lastMine: optional(moment), freeAuto: goodOrNone,
  manual: list((value, path) => (value?.kind === 'deliver' ? delivery : sale)(value, path), 0, regions.length),
  blueprints: list(record({ name: label, build: list(record({ type: machine, x: tile, y: tile, rotation: whole(0, 3), good: goodOrNone, level: whole(1, 3), mode: setting }), 1, 80) }), 0, 6),
  prestige: record({ points: whole(0, 100), claimed: list((value, path) => typeof value === 'string' ? '' : path, 0, 100) }),
});
export const structure = layout({ ...cargo, skipped: amount() });

// ---------- Zusammenhänge ----------
const player = (data) => data.buildings.filter(({ type }) => type !== 'dock');
/** Muss in jedem Rechenschritt gelten */
export const invariants = {
  Regionen: (data) => data.regions.every((id, i) => id === i + 1) && data.buildings.every((n) => data.regions.includes(n.region)),
  Kennungen: (data) => distinct(data.buildings, (n) => n.id) && distinct(data.tracks, (n) => n.id),
  Bauplätze: (data) => Boolean(occupancy(data.buildings)),
  Vorkommen: (data) => data.buildings.every((n) => !machines[n.type].field || fieldAt(n)?.id === n.field),
  Rezepte: (data) => data.buildings.every((n) => !machines[n.type].recipes || machines[n.type].recipes.includes(n.good)),
  Lagergrenzen: (data) => data.buildings.every((n) => !isStore(n) || read(data, stored(n.id)) <= maximum(data, n)),
  Strecken: (data) => data.tracks.every((t) => load(data, t.source)?.type === 'station' && load(data, t.destination)?.type === 'station' &&
    (!t.manifest || BigInt(t.manifest.unloaded) <= BigInt(t.manifest.amount))),
  Aufträge: (data) => distinct(data.activeOrders) && distinct(data.completeOrders),
  Buchungen: (data) => distinct(data.manual, (item) => item.region) && data.manual.every((item) => data.regions.includes(item.region) && BigInt(item.amount) > 0n),
  Zweckbindung: (data) => distinct(data.closed),
  Industriepatente: (data) => validPrestige(data.prestige, trophyLadders),
};
const sum = (values) => values.reduce((total, value) => total + value, 0n);
/** Vorhandene Menge eines Guts in Lagern, auf dem Hof, in Zügen und an den Docks */
const inStock = (data, item) => sum(regions.flatMap(({ id }) => scopes.map((lane) => read(data, warehouseKey(id, lane, item))))) +
  sum(data.buildings.filter((n) => isStore(n) && n.good === item).map((n) => read(data, stored(n.id)))) +
  sum(data.tracks.filter((t) => t.manifest?.good === item).map(({ manifest: m }) => BigInt(m.amount) - BigInt(m.unloaded))) +
  sum(data.manual.filter((b) => b.good === item && b.kind !== 'rescue').map((b) => BigInt(b.amount)));
/** Für Forschung und neue Regionen verbraucht */
const spentOn = (data, item) => sum(Object.keys(data.research).filter((id) => research[id].good === item).map((id) => units(research[id].amount))) +
  sum(data.regions.map((id) => units(regions[id - 1].parts[item] ?? 0)));
const shipped = (data, item) => sum(Object.keys(orders).filter((id) => orders[id].good === item).map((id) => read(data, delivered(id))));

/** Gilt für jeden Stand, der geladen oder gespeichert wird */
export const consistency = {
  Docks: (data) => {
    const fixed = ([key, value], dock) => dock?.[key] === value;
    return data.buildings.filter(({ type }) => type === 'dock').length === data.regions.length &&
      data.regions.every((id) => Object.entries(seekDock(regions[id - 1])).every((field) => fixed(field, load(data, id))));
  },
  'Zähler der Kennungen': (data) => player(data).every(({ id }) => id >= 5 && id < data.nextId) &&
    data.tracks.every(({ id }) => id < data.nextTrack) && (!data.lastBuild || player(data).some(({ id }) => id === data.lastBuild)),
  Konten: (data) => Object.keys(data.amounts).every((key) => {
    const limit = ledgers.get(key), [kind, region] = key.split(':');
    if (limit === undefined) return player(data).some((n) => stored(n.id) === key && isStore(n));
    return (limit === null || read(data, key) <= limit) && (kind !== 'yard' || data.regions.includes(Number(region)));
  }),
  Bauwerke: (data) => player(data).every((n) => {
    const { field, power } = machines[n.type];
    return setupFits(n) && BigInt(n.paid) === units(priceOf(n)) && Boolean(field) === (n.field !== '') && (n.target === '' || n.type === 'lab') && (!n.critical || Boolean(power));
  }),
  'Freigeschaltete Bauwerke': (data, phase) => player(data).every((n) => buildUnlocked(data, phase, n) &&
    scopeReached(phase, n.scope) && scopeReached(phase, n.paidScope) && (!machines[n.type].recipes || recipeUnlocked(data, n.good)) &&
    (!n.field || fieldUnlocked(data, phase, fields[n.field])) && (!n.target || research[n.target].phase <= phase)),
  Materialkreislauf: (data) => !materialGraph(data.buildings, true).cyclic,
  'Freigeschaltete Regionen': (data, phase) => data.regions.every((id) => phase >= regions[id - 1].phase),
  Bahnhöfe: (data, phase) => (!data.tracks.length || phase >= 4) && distinct(data.tracks, (t) => t.source) && distinct(data.tracks, (t) => t.destination) &&
    data.tracks.every(({ source, destination, manifest }) => {
      const from = load(data, source), to = load(data, destination);
      return from.mode === 'out' && to.mode === 'in' && from.region !== to.region && (!manifest || manifest.good === from.good && manifest.good === to.good);
    }),
  Forschung: (data, phase) => Object.keys(data.research).every((id) => phase >= research[id].phase && (!research[id].prior || Boolean(data.research[research[id].prior]))),
  // Voll beliefert und noch aktiv ist erlaubt: Die Automatik kann einen zurückgelegten Auftrag wieder aufnehmen, abgerechnet wird er im nächsten Schritt
  Auftragsstand: (data, phase) => [...data.activeOrders, ...data.completeOrders].every((id) => phase >= orders[id].phase) &&
    data.activeOrders.every((id) => !data.completeOrders.includes(id) && read(data, delivered(id)) <= units(orders[id].amount)) &&
    data.completeOrders.every((id) => read(data, delivered(id)) === units(orders[id].amount)),
  Dockbuchungen: (data) => data.manual.every(({ kind, region, good: item, amount: qty, order: id }) => {
    if (kind === 'sell') return Object.hasOwn(prices, item);
    if (kind === 'rescue') return region === 1 && item === 'ironOre';
    const spec = orders[id];
    return !spec.rail && spec.region === region && spec.good === item && read(data, delivered(id)) + BigInt(qty) <= units(spec.amount);
  }),
  'Abgeschlossene Zwecke': (data, phase) => data.closed.every((id, i) => id === scopes[i + 1] && gateScope.indexOf(id) < phase && !read(data, money(id))),
  // Aus dem Boden kommt nicht mehr, als gezählt wurde. Was gezählt wurde, liegt noch da, ist verkauft oder verarbeitet.
  Förderung: (data) => {
    const finite = read(data, counter('finite')), taken = sum(deposits.map(([key, start]) => start - read(data, key)));
    const left = sum(['ironOre', 'copperOre', 'quartz'].map((ore) => inStock(data, ore))) + read(data, 'rescueOre') + read(data, counter('ironSold'));
    return taken <= finite && left <= finite + read(data, counter('renewable'));
  },
  // Motoren und Module: Gefertigt ist mindestens, was noch da, verbaut, verforscht oder geliefert ist. Jedes Modul enthält einen Motor.
  Fertigung: (data) => {
    const modules = read(data, counter('modules')), needed = (item) => inStock(data, item) + spentOn(data, item) + shipped(data, item);
    return read(data, counter('motors')) >= modules + needed('motor') && modules >= needed('controlModule') && read(data, counter('shippedMotors')) === shipped(data, 'motor');
  },
  Blaupausen: (data) => data.blueprints.every(({ build }) => build.every((part) => part.type !== 'dock' && setupFits(part))),
  Uhr: (data, _phase, at) => data.lastMine === null || data.lastMine <= at,
  'Reihe der Patente': (data) => noStepSkipped(data.prestige.claimed, trophyLadders),
};
export const validate = (data) => structure(data, 'data') || brokenRule(invariants, data) || true;
export const inspect = (data, phase, at) => brokenRule(consistency, data, phaseNumber(phase), at);

// ---------- Übernahme von Stand 1, Regeln 1 ----------
// Diese Fassung (3.25.0 bis 3.26.x) kannte das Nachladen fahrender Züge nicht. Ihre Fracht war bei der Abfahrt vollständig an Bord,
// kein Wagen fuhr leer ab: skipped ist sicher '0', und sie kommt zur selben Zeit an wie bisher. Alles Weitere ist unverändert.
const firstLayout = layout(cargo);
export const migrations = Object.freeze({
  '1/1': {
    validate: ({ data }) => firstLayout(data, 'data') === '',
    upgrade: (snapshot) => ({ ...snapshot, stateVersion: 2, rulesVersion: 2,
      data: { ...snapshot.data, tracks: snapshot.data.tracks.map((t) => ({ ...t, manifest: t.manifest && { ...t.manifest, skipped: '0' } })) } }),
  },
});
