// Spielstand von Game Studio Tycoon: Aufbau, Freischaltungen und Prüfung der Verweise zwischen Projekten, Titeln, Reihen und Verträgen.
import { amount, brokenRule, distinct, exactly, flag, list, moment, noStepSkipped, oneOf, optional, phaseNumber, record, table, text, validPrestige, whole } from './shared.js';
import { audiences, depth, genres, licensees, platforms, publishers, research, roles, sizes, starters, topics, trophies } from './studio-config.js';
import { archiveKeep, coins, cumulative, leaseWork, maxOpenMarkets, researchCap, steps } from './studio-economy.js';

export const seedBudget = coins(800), sideJobPay = coins(150), licenseFee = coins(600), labCost = coins(216), labTime = 1_800_000;
export const licenseMarket = { half: 172_800_000, cap: 1500 }, licenseMargin = 200, workplaces = 6;

export function create(prestige = { points: 0, claimed: [] }) {
  return {
    budget: seedBudget.toString(), spent: '0', salesRevenue: '0', licenseRevenue: '0', advances: '0',
    runSales: '0', fanTicks: '0', researchPoints: 0, reputation: 0, numReleases: 0, hits: 0,
    best: 0, bestGenres: {}, studiosWithReleases: [], studios: [1], staff: [],
    teams: [{ id: 1, studio: 1 }], research: prestige.points >= 15 ? { editor: true } : {},
    projects: [], queue: [], releases: [], recentGenres: [], franchises: [], licenses: [],
    contracts: [], order: null, lab: null, nextProject: 1, nextStaff: 1, prestige,
  };
}
export const team = (data, id) => data.teams.find((row) => row.id === id);
export const occupants = (data, id) => data.staff.filter((row) => row.team === id);
export const score = (data, id) => data.releases.find((row) => row.id === id);
export const contract = (data, id) => data.contracts.find((row) => row.id === id);
export const franchise = (data, title) => data.franchises.find((row) => row.id === (title.franchise || title.id));
export const titleOpen = (row) => row.markets.some((market) => market.sold < market.cap);
export const allPlans = (data) => [...data.projects, ...data.queue];

// ---------- Freischaltungen ----------
export const staffLimit = (phase) => [0, 3, 6, 12, 24][phase - 1];
export const teamLimit = (phase) => phase < 4 ? 1 : phase < 5 ? 2 : 4;
export const studioLimit = (phase) => phase < 4 ? 1 : phase < 5 ? 2 : 4;
export const roleOpen = (phase, role) => roles.slice(0, phase === 1 ? 0 : phase === 2 ? 3 : 5).includes(role);
export const platformOpen = (data, id) => id === 'pc' || Boolean(data.research[id === 'own' ? 'distribution' : id]);
export function allowedPair(data, phase, genre, topic) {
  if (phase === 1) return starters.slice(0, data.prestige.points >= 5 ? 3 : 2).some(([g, t]) => g === genre && t === topic);
  if (phase === 2) {
    return genres.slice(0, 4).includes(genre) &&
      (['fantasy', 'animals', 'space', 'pirates'].includes(topic) ||
        data.prestige.points >= 5 && genre === 'puzzle' && topic === 'cooking');
  }
  return genres.includes(genre) && topics.includes(topic);
}
/** Umfang, Plattform, Zielgruppe, Werbung und Freigaberegel: Was einmal frei ist, bleibt es bis zum Neustart. */
export const planOpen = (data, phase, { size, platform, audience, marketing, autoScore }) => sizes[size].phase <= phase && platformOpen(data, platform) &&
  (phase >= 3 || audience === 'casual' && marketing === 0) && (marketing <= 10 || Boolean(data.research.campaigns)) && (!autoScore || Boolean(data.research.releaseRules));

// ---------- Aufbau ----------
export const longestTitle = 48;
const id = whole(1), count = whole(0), percent = whole(0, 100), title = text(longestTitle), genre = oneOf(genres), topic = oneOf(topics), teamId = whole(1, 4);
const size = oneOf(Object.keys(sizes)), platform = oneOf([...Object.keys(platforms), 'own']), publisher = publishers.map((offer) => offer.id);
const market = record({ at: moment, cap: whole(0, 2_000_000), sold: whole(0, 2_000_000), half: whole(1, 604_800_000) });
const plan = record({ name: title, size, genre, topic, audience: oneOf(audiences), platform, team: teamId, depth: oneOf(Object.keys(depth)),
  marketing: whole(0, 20), limit: whole(1, 1_000_000_000), autoScore: percent, qaLimit: whole(0, 1_000_000_000),
  kind: oneOf(['title', 'sequel', 'patch']), ref: count, contract: oneOf(['', ...publisher]) });
const slot = record({ start: moment, end: moment, duration: whole(1), tools: amount(), total: amount(), competency: whole(0, 10_000), bugs: count, clear: count });
const project = record({ id, plan, stage: oneOf([...steps, 'polish', 'gate']), spent: amount(), bugs: count, competency: whole(0, 10_000), rating: percent, slot: optional(slot) });
const release = record({ id, name: title, studio: teamId, genre, topic, rating: percent, platform, size, margin: whole(0, 10_000), patched: flag, franchise: count, markets: list(market, 1, 2) });
export const structure = record({
  budget: amount(), spent: amount(), salesRevenue: amount(), licenseRevenue: amount(), advances: amount(), runSales: amount(), fanTicks: amount(),
  researchPoints: whole(0, researchCap), reputation: count, numReleases: count, hits: count, best: percent, bestGenres: table(genres, percent),
  studiosWithReleases: list(teamId, 0, 4), studios: list(teamId, 1, 4), staff: list(record({ id, team: teamId, role: oneOf(roles), skill: whole(1, 3) }), 0, 24),
  teams: list(record({ id: teamId, studio: teamId }), 1, 4), research: table(Object.keys(research), exactly(true)),
  projects: list(project, 0, 4), queue: list(project, 0, 4), releases: list(release, 0, maxOpenMarkets + 2 * archiveKeep), recentGenres: list(genre, 0, 5),
  franchises: list(record({ id, name: title, parts: whole(2), last: id }), 0, archiveKeep),
  licenses: list(record({ id: oneOf(licensees), margin: exactly(licenseMargin), market }), 0, licensees.length),
  contracts: list(record({ id: oneOf(publisher), active: flag, completed: count }), 0, publishers.length),
  order: optional(record({ end: moment })), lab: optional(record({ team: teamId, end: moment, cost: exactly(String(labCost)) })),
  nextProject: id, nextStaff: id, prestige: record({ points: percent, claimed: list((value, path) => typeof value === 'string' ? '' : path, 0, 100) }),
});
/** Eingaben für ein neues Projekt */
export const validPlan = (value) => plan(value, 'plan') === '';

// ---------- Zusammenhänge ----------
const markets = (data) => [...data.releases.flatMap((r) => r.markets), ...data.licenses.map((l) => l.market)];
const sold = (rows, value) => rows.reduce((sum, row) => sum + row.markets.reduce((units, m) => units + BigInt(m.sold), 0n) * value(row), 0n);
/** Muss in jedem Rechenschritt gelten */
export const invariants = {
  Studios: (data) => data.studios.every((number, i) => number === i + 1) && distinct(data.teams, (t) => t.id) && data.teams.every((t) => data.studios.includes(t.studio)),
  Personal: (data) => distinct(data.staff, (s) => s.id) && data.staff.every((s) => Boolean(team(data, s.team))),
  Projekte: (data) => data.projects.length <= data.teams.length && data.queue.length <= data.teams.length && distinct(data.projects, (p) => p.plan.team) &&
    allPlans(data).every((p) => team(data, p.plan.team) && (!p.slot || p.slot.start <= p.slot.end && BigInt(p.slot.tools) <= BigInt(p.slot.total))),
  Märkte: (data) => markets(data).every((m) => m.sold <= m.cap),
  Lizenzen: (data) => distinct(data.licenses, (l) => l.id),
  Labor: (data) => !data.lab || Boolean(team(data, data.lab.team)),
  Branchenruf: (data) => validPrestige(data.prestige, trophies),
};
/** Erlös je Stück in Hundertsteln: mit Verlagsvertrag 40 %, auf der eigenen Plattform 15 % mehr */
const possibleMargins = ({ size: key, platform: id }) => {
  const plain = sizes[key].margin * 100;
  return [plain, Math.floor(plain * 0.4)].map((margin) => id === 'own' ? Math.floor(margin * 1.15) : margin);
};
const offerOf = (key) => publishers.find((row) => row.id === key);
/** Gilt für jeden Stand, der geladen oder gespeichert wird */
export const consistency = {
  'Zahl der Teams': (data, phase) => data.studios.length <= studioLimit(phase) && data.teams.length <= teamLimit(phase) && data.teams.every((t, i) => t.id === i + 1),
  Belegschaft: (data, phase) => data.staff.length <= staffLimit(phase) && data.staff.every((s) => s.id < data.nextStaff && roleOpen(phase, s.role)) &&
    data.teams.every((t) => occupants(data, t.id).length <= workplaces),
  Forschung: (data, phase) => Object.keys(data.research).every((key) => {
    const [first, , , prior] = research[key];
    return key === 'editor' && data.prestige.points >= 15 || phase >= first && (!prior || Boolean(data.research[prior]));
  }),
  Projektnummern: (data) => {
    const numbers = [...allPlans(data), ...data.releases].map((row) => row.id);
    return distinct(numbers) && numbers.every((number) => number < data.nextProject) && data.nextProject > data.numReleases + allPlans(data).length;
  },
  Projektstand: (data) => data.projects.every((p) => (p.stage !== 'gate' || !p.slot) && (!data.lab || data.lab.team !== p.plan.team)) &&
    data.queue.every((p) => p.stage === 'concept' && !p.slot && p.spent === '0') && (!data.queue.length || Boolean(data.research.templates)),
  'Freigeschaltete Projekte': (data, phase) => allPlans(data).every(({ plan: p }) => planOpen(data, phase, p) &&
    (p.kind === 'title' ? allowedPair(data, phase, p.genre, p.topic) : phase >= 4)),
  // Fortsetzung und Aktualisierung gehören zu einem Titel, der noch im Bestand ist, und stehen je Titel höchstens einmal an
  Projektverweise: (data) => allPlans(data).every(({ plan: p }) => {
    if (p.kind === 'title') return p.ref === 0;
    const target = score(data, p.ref);
    if (!target || p.contract || target.genre !== p.genre || target.topic !== p.topic) return false;
    return p.kind === 'patch' ? !target.patched : target.rating >= 80 && (franchise(data, target)?.last ?? p.ref) === p.ref;
  }) && distinct(allPlans(data).filter(({ plan: p }) => p.ref), ({ plan: p }) => p.kind + p.ref),
  Verträge: (data) => {
    const bound = allPlans(data).map((p) => p.plan).filter((p) => p.contract);
    return distinct(data.contracts, (deal) => deal.id) && distinct(bound, (p) => p.contract) &&
      bound.every((p) => contract(data, p.contract)?.active && offerOf(p.contract).genre === p.genre && offerOf(p.contract).size === p.size);
  },
  // Nur Auftragsarbeiten der Leitung verlängern eine laufende Buchung, und die leitet Team 1
  Buchungen: (data, _phase, at) => data.projects.every(({ slot: s, plan: p }) => !s || s.start <= at && s.end - s.start >= s.duration && (p.team === 1 || s.end - s.start === s.duration)) &&
    (!data.order || data.order.end <= at + leaseWork) && (!data.lab || data.lab.end <= at + labTime),
  Titel: (data) => data.releases.filter(titleOpen).length <= maxOpenMarkets && data.releases.every((r) => data.studiosWithReleases.includes(r.studio) &&
    r.patched === (r.markets.length === 2) && r.markets[0].half === sizes[r.size].half * 1000 && possibleMargins(r).includes(r.margin)),
  Reihen: (data) => distinct(data.franchises, (line) => line.id) && data.releases.every((r) => !r.franchise || data.franchises.some((line) => line.id === r.franchise)) &&
    data.franchises.every((line) => score(data, line.last)?.franchise === line.id && data.releases.filter((r) => r.franchise === line.id).length < line.parts),
  Lizenzgeschäft: (data, phase) => (!data.licenses.length || phase === 5) && data.licenses.every(({ market: m }) => m.half === licenseMarket.half && m.cap === licenseMarket.cap),
  // Verkauft ist genau, was der Absatzverlauf bis zum Zeitpunkt des Stands ergibt
  Absatz: (data, _phase, at) => markets(data).every((m) => m.at <= at && m.sold === cumulative(m, at)),
  Bilanz: (data) => {
    const { numReleases, releases, hits, bestGenres, reputation, studiosWithReleases: active } = data;
    return releases.length <= numReleases && releases.every((r) => r.rating <= (bestGenres[r.genre] ?? -1)) && data.best === Math.max(0, ...Object.values(bestGenres)) &&
      hits <= numReleases && hits >= releases.filter((r) => r.rating >= 90).length && data.recentGenres.length === Math.min(5, numReleases) &&
      reputation >= numReleases && reputation <= 5 * numReleases && // je Titel 1 bis 5
      distinct(active) && active.every((number) => data.studios.includes(number)) && active.length <= numReleases && (active.length > 0) === (numReleases > 0);
  },
  Einnahmen: (data) => BigInt(data.salesRevenue) >= sold(data.releases, (r) => BigInt(r.margin)) && BigInt(data.runSales) >= sold(data.releases, () => 1n) &&
    BigInt(data.fanTicks) >= sold(data.releases, (r) => BigInt(r.rating)) &&
    BigInt(data.licenseRevenue) === data.licenses.reduce((sum, l) => sum + licenseFee + BigInt(l.market.sold) * BigInt(l.margin), 0n) &&
    BigInt(data.advances) === data.contracts.reduce((sum, deal) => sum + coins(offerOf(deal.id).advance) * BigInt(deal.completed + Number(deal.active)), 0n),
  // Startgeld und Einnahmen sind ausgegeben, reserviert oder noch da. Übrig bleibt nur der Lohn der Auftragsarbeiten, je 150.
  Kasse: (data) => {
    const reserved = data.projects.reduce((sum, p) => sum + BigInt(p.slot?.total ?? 0), 0n) + BigInt(data.lab?.cost ?? 0);
    const income = seedBudget + BigInt(data.salesRevenue) + BigInt(data.licenseRevenue) + BigInt(data.advances);
    const wages = BigInt(data.budget) + BigInt(data.spent) + reserved - income;
    return wages >= 0n && wages % sideJobPay === 0n;
  },
  'Reihe der Trophäen': (data) => noStepSkipped(data.prestige.claimed, trophies),
};
export const validate = (data) => structure(data, 'data') || brokenRule(invariants, data) || true;
export const inspect = (data, phase, at) => brokenRule(consistency, data, phaseNumber(phase), at);
