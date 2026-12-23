// Spielstand der Spielhalle: Aufbau, Freischaltungen und Flächen. Die Freischaltungen gelten beim Handeln und beim Prüfen eines Stands.
import { amount, brokenRule, distinct, flag, list, moment, oneOf, optional, phaseNumber, record, table, whole } from './shared.js';
import { EVENTS, PROFILES, RESEARCH, RESEARCH_COST, ROLES, ROOM_AREA, ROOM_PHASE, STATIONS } from './spielhalle-config.js';
import { integer } from './spielhalle-rates.js';

export const types = Object.keys(STATIONS), profiles = Object.keys(PROFILES), roles = Object.keys(ROLES);
export const research = Object.keys(RESEARCH), strategies = ['guests', 'margin', 'service'];
export const maximumStaff = 100, manualInterval = 20_000, maximumBudget = 1_000_000_000n;

const repeat = (keys, create) => Object.fromEntries(keys.map((key) => [key, create()]));
export function newLocation(profile) {
  return {
    profile, guests: '0', reputation: '0', rooms: [true, false, false, false, false],
    stations: Object.fromEntries(types.map((id) => [id, { owned: Number(id === 'cards'), paused: 0, price: 3 }])),
    staff: repeat(roles, () => 0), comfort: false, event: null, cooldown: {}, marketing: '0',
    priority: [], pauseLosses: false, manager: null, controller: null,
  };
}
export function newWorld({ claims = [], stars = 0 } = {}) {
  return { coins: integer(25).toString(), guests: '0', revenue: '0', casino: '0', knowledge: '0', spentKnowledge: 0,
    auto: false, manualAt: 0, foundBottleneck: false, diagnosis: null,
    research: repeat(research, () => 0), locations: [newLocation('altstadt')], claims, stars };
}

export function roomOpen(loc, index, phase, stars) {
  return loc.rooms[index] || (loc.profile === 'altstadt' &&
    ((index === 1 && (phase >= 2 || stars >= 15)) || (index === 2 && phase >= 3)));
}
export const area = (loc, phase, stars) => ROOM_AREA.reduce((total, size, index) =>
  total + (roomOpen(loc, index, phase, stars) ? size : 0), 0);
export const usedArea = (loc) => types.reduce((total, id) => total + loc.stations[id].owned * STATIONS[id].area, 0);
export const availableKnowledge = (data) => (BigInt(data.knowledge) / integer(200)) - BigInt(data.spentKnowledge);
export const protectedCount = (loc, id) => Number(loc.profile === 'altstadt' && id === 'cards');
export const unlockPhase = (id, data) => id === 'dice' && data.stars >= 5 ? 1 : STATIONS[id].phase;
export const stationUnlocked = (data, id, phase) => phase >= unlockPhase(id, data) && (id !== 'blackjack' || data.research.personnel >= 2) &&
  (!['roulette', 'vipLounge'].includes(id) || data.research.personnel >= 3);
export const staffUnlocked = (data, role, phase) => phase >= ROLES[role].phase && (role !== 'security' || data.research.personnel >= 3);
export const roomUnlocked = (data, loc, room, phase) => phase >= ROOM_PHASE[room] && roomOpen(loc, room - 1, phase, data.stars) &&
  (room !== 4 || data.research.personnel >= 4);
export const maximumLocations = (phase) => phase < 4 ? 1 : phase === 4 ? 2 : 5;

// ---------- Aufbau ----------
const budget = amount(integer(maximumBudget)), event = oneOf(Object.keys(EVENTS));
const location = record({
  profile: oneOf(profiles), guests: amount(), reputation: amount(), rooms: list(flag, ROOM_AREA.length, ROOM_AREA.length),
  stations: record(Object.fromEntries(types.map((id) => [id, record({ owned: whole(0, 100), paused: whole(0, 100), price: whole(1, 5) })]))),
  staff: record(Object.fromEntries(roles.map((role) => [role, whole(0, maximumStaff)]))), comfort: flag,
  event: optional(record({ id: event, until: moment })), cooldown: table(Object.keys(EVENTS), moment), marketing: budget,
  priority: list(oneOf(types), 0, types.length), pauseLosses: flag,
  manager: optional(record({ strategy: oneOf(strategies), budget })),
  controller: optional(record({ restart: flag, queue: list(oneOf(types), 0, 8), budget })),
});
// guests-4 bis guests-67 (mehr Stellen hat keine Menge), casino ab 6, bis zu fünf Standorte, Rufstufen 4 und 5
const ladders = { guests: [4, 67], casino: [6, 67], locations: [2, 5], reputation: [4, 5] };
const claimPattern = /^(guests|casino|locations|reputation)-([1-9]\d?)$/;
const claim = (value, path) => {
  const [, type, step] = claimPattern.exec(value) ?? [];
  return type && Number(step) >= ladders[type][0] && Number(step) <= ladders[type][1] ? '' : path;
};
export const structure = record({
  coins: amount(), guests: amount(), revenue: amount(), casino: amount(), knowledge: amount(), spentKnowledge: whole(0, 90),
  auto: flag, manualAt: moment, foundBottleneck: flag,
  diagnosis: optional(record({ site: oneOf(profiles), station: oneOf(types), limit: oneOf(['demand', 'space', ...roles]) })),
  research: record(Object.fromEntries(research.map((branch) => [branch, whole(0, 4)]))),
  locations: list(location, 1, 5), claims: list(claim, 0, 200), stars: whole(0, 200),
});

// ---------- Zusammenhänge ----------
const every = (check) => (data, phase, at) => data.locations.every((loc) => check(loc, data, phase, at));
const total = (values) => values.reduce((sum, value) => sum + BigInt(value), 0n);
/** Muss in jedem Rechenschritt gelten */
export const invariants = {
  Standorte: (data) => data.locations[0].profile === 'altstadt' && distinct(data.locations, (loc) => loc.profile),
  Stationen: every((loc) => types.every((id) => loc.stations[id].owned - loc.stations[id].paused >= protectedCount(loc, id))),
  Reihenfolge: every((loc) => distinct(loc.priority)),
  'Know-how': (data) => availableKnowledge(data) >= 0n,
  Meilensteine: (data) => data.stars === data.claims.length && distinct(data.claims),
};
/** Gilt für jeden Stand, der geladen oder gespeichert wird */
export const consistency = {
  Räume: every((loc, data, phase) => loc.rooms[0] && loc.rooms.every((open, room) => !open || !room || roomUnlocked(data, loc, room, phase))),
  'Fläche je Standort': every((loc, data, phase) => usedArea(loc) <= area(loc, phase, data.stars)),
  'Freigeschaltete Stationen': every((loc, data, phase) => types.every((id) => !loc.stations[id].owned || stationUnlocked(data, id, phase))),
  'Freigeschaltetes Personal': every((loc, data, phase) => roles.every((role) => !loc.staff[role] || staffUnlocked(data, role, phase))),
  Forschung: (data, phase) => research.every((branch) => data.research[branch] <= phase - 1) &&
    data.spentKnowledge === research.flatMap((branch) => RESEARCH_COST.slice(0, data.research[branch])).reduce((sum, cost) => sum + cost, 0),
  'Zahl der Standorte': (data, phase) => data.locations.length <= maximumLocations(phase),
  Automatik: every((loc, { research: { automation } }, phase) => (automation >= 1 || !loc.priority.length && !loc.pauseLosses) &&
    (automation >= 2 || loc.marketing === '0') && (!loc.manager || phase === 5 && automation >= 3) && (!loc.controller || phase === 5 && automation === 4)),
  Ereignisse: every((loc, _data, phase, at) => Object.entries(loc.cooldown).every(([id, until]) => phase >= EVENTS[id].phase && until <= at + EVENTS[id].duration + EVENTS[id].cooldown) &&
    (!loc.event || loc.cooldown[loc.event.id] === loc.event.until + EVENTS[loc.event.id].cooldown)),
  Uhr: (data, _phase, at) => data.manualAt <= at + manualInterval,
  // Jeder Gast zählt am Standort und insgesamt, bringt 1 oder am Schachtisch 3 Know-how und höchstens das 1,5-Fache an Ruf
  Gästezähler: (data) => total(data.locations.map((loc) => loc.guests)) === BigInt(data.guests) &&
    BigInt(data.knowledge) >= BigInt(data.guests) && BigInt(data.knowledge) <= 3n * BigInt(data.guests) &&
    data.locations.every((loc) => 2n * BigInt(loc.reputation) <= 3n * BigInt(loc.guests)),
  Umsatz: (data) => BigInt(data.casino) <= BigInt(data.revenue),
  // Wer eine Stufe erreicht hat, hatte auch jede darunter
  'Reihe der Meilensteine': (data) => data.claims.every((id) => { const [type, step] = id.split('-'); return Number(step) === ladders[type][0] || data.claims.includes(`${type}-${step - 1}`); }),
};
export const validate = (data) => structure(data, 'data') || brokenRule(invariants, data) || true;
export const inspect = (data, phase, at) => brokenRule(consistency, data, phaseNumber(phase), at);
