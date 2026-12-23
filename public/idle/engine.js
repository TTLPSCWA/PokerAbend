// Pure, DOM-independent engine shared by the server and optional browser previews.
const amountPattern = /^(?:0|[1-9][0-9]{0,79})$/;
const keyPattern = /^[a-z][a-zA-Z0-9-]{0,63}$/;
const reservedKeys = new Set(['constructor', 'prototype', '__proto__']);

export class IdleError extends Error {
  /** detail: Feld oder Regel für das Serverprotokoll, nie für den Spieler */
  constructor(code, detail = '') {
    super(code);
    this.name = 'IdleError';
    this.code = code;
    this.detail = detail;
  }
}

export function requireIdle(condition, code, detail) {
  if (!condition) throw new IdleError(code, detail);
}

export function quantity(value) {
  const text = typeof value === 'bigint' ? value.toString() : value;
  requireIdle(typeof text === 'string' && amountPattern.test(text), 'invalid-quantity');
  return BigInt(text);
}

export function timestamp(value) {
  requireIdle(Number.isSafeInteger(value) && value >= 0 && value <= 8_640_000_000_000_000, 'invalid-time');
  return value;
}

export function plainData(value, depth = 0, budget = { nodes: 0 }) {
  requireIdle(++budget.nodes <= 50_000 && depth <= 24, 'invalid-data');
  if (value === null || typeof value === 'boolean') return;
  if (typeof value === 'string') {
    requireIdle(value.length <= 65_536, 'invalid-data');
    return;
  }
  if (typeof value === 'number') {
    requireIdle(Number.isSafeInteger(value), 'invalid-data');
    return;
  }
  requireIdle(typeof value === 'object' && (Array.isArray(value) || Object.getPrototypeOf(value) === Object.prototype), 'invalid-data');
  const entries = Object.entries(value);
  if (Array.isArray(value)) requireIdle(entries.length === value.length &&
    entries.every(([key], index) => key === String(index)), 'invalid-data');
  for (const [key, item] of entries) {
    requireIdle(!reservedKeys.has(key) && key.length <= 128, 'invalid-data');
    plainData(item, depth + 1, budget);
  }
}

// CORE-015: a game state has exactly the fields of its current version. A legacy alias
// next to the current field (for example `credits` beside `coins`) is a conflict, not a value.
export function sameFields(value, reference) {
  const keys = Object.keys(value ?? {}), expected = Object.keys(reference);
  return keys.length === expected.length && expected.every((key) => Object.hasOwn(value, key));
}

function resourceEntries(resources) {
  requireIdle(resources && Object.getPrototypeOf(resources) === Object.prototype, 'invalid-resources');
  return Object.entries(resources).map(([key, value]) => {
    requireIdle(keyPattern.test(key) && !reservedKeys.has(key), 'invalid-resource');
    return [key, quantity(value)];
  });
}

export function transact(balances, { spend = {}, earn = {}, caps = {} } = {}) {
  const next = new Map(resourceEntries(balances));
  const limits = new Map(resourceEntries(caps));
  for (const [key, cost] of resourceEntries(spend)) {
    requireIdle(next.has(key) && next.get(key) >= cost, 'insufficient-funds');
    next.set(key, next.get(key) - cost);
  }
  for (const [key, gain] of resourceEntries(earn)) {
    requireIdle(next.has(key), 'invalid-resource');
    next.set(key, next.get(key) + gain);
  }
  for (const [key, value] of next) {
    requireIdle(!limits.has(key) || value <= limits.get(key), 'capacity-exceeded');
    quantity(value);
  }
  return Object.fromEntries([...next].map(([key, value]) => [key, value.toString()]));
}

// Whole, independent production cycles for one fixed recipe/segment.
// Blocked opportunities expire. Fractional time towards the next cycle is retained.
export function produceBatches(balances, { elapsed, interval, carry = 0, spend = {}, earn = {}, caps = {}, remaining }) {
  timestamp(elapsed);
  timestamp(interval);
  requireIdle(interval > 0 && Number.isSafeInteger(carry) && carry >= 0 && carry < interval, 'invalid-cycle');
  const time = BigInt(elapsed) + BigInt(carry);
  let count = time / BigInt(interval);
  const remainder = Number(time % BigInt(interval));
  if (remaining !== undefined && quantity(remaining) < count) count = quantity(remaining);
  const input = new Map(resourceEntries(spend));
  const output = new Map(resourceEntries(earn));
  const current = new Map(resourceEntries(balances));
  const limits = new Map(resourceEntries(caps));
  for (const key of new Set([...input.keys(), ...output.keys()])) {
    const value = current.get(key);
    requireIdle(value !== undefined, 'invalid-resource');
    const cost = input.get(key) ?? 0n;
    const gain = output.get(key) ?? 0n;
    // A fixed recipe must not recycle the same input in this primitive.
    requireIdle(cost === 0n || gain === 0n, 'cyclic-recipe');
    if (cost > 0n && value / cost < count) count = value / cost;
    if (gain > 0n && limits.has(key)) {
      requireIdle(limits.get(key) >= value, 'capacity-exceeded');
      const capacity = (limits.get(key) - value) / gain;
      if (capacity < count) count = capacity;
    }
  }
  const scale = (entries) => Object.fromEntries([...entries].map(([key, amount]) => [key, amount * count]));
  return {
    balances: transact(balances, { spend: scale(input), earn: scale(output), caps }),
    batches: count.toString(),
    carry: remainder,
  };
}

export function geometricCost(base, { numerator, denominator, level }) {
  const top = quantity(numerator), bottom = quantity(denominator);
  requireIdle(bottom > 0n && top >= bottom && top <= 1_000_000n &&
    Number.isInteger(level) && level >= 0 && level <= 4096, 'invalid-price');
  const divisor = bottom ** BigInt(level);
  return quantity((quantity(base) * top ** BigInt(level) + divisor - 1n) / divisor).toString();
}

export function buyUpgrade(balances, levels, { id, currency, base, numerator, denominator, maxLevel }, unlocked) {
  requireIdle(unlocked.includes(id), 'locked-upgrade');
  requireIdle(Object.hasOwn(levels, id) && Number.isInteger(levels[id]) &&
    Number.isInteger(maxLevel) && levels[id] >= 0 && levels[id] < maxLevel, 'upgrade-limit');
  const level = levels[id];
  const cost = geometricCost(base, { numerator, denominator, level });
  return { balances: transact(balances, { spend: { [currency]: cost } }), levels: { ...levels, [id]: level + 1 }, cost };
}

export function automationEnabled(id, { available, enabled, remainingBudget, cost = '0' }) {
  return available.includes(id) && enabled.includes(id) && quantity(remainingBudget) >= quantity(cost);
}

export function formatQuantity(value, { scale = 0, locale = 'de-DE' } = {}) {
  requireIdle(Number.isInteger(scale) && scale >= 0 && scale <= 18, 'invalid-scale');
  const units = quantity(value);
  const factor = 10n ** BigInt(scale);
  const whole = new Intl.NumberFormat(locale).format(units / factor);
  if (!scale) return whole;
  const separator = new Intl.NumberFormat(locale).formatToParts(1.1).find((piece) => piece.type === 'decimal').value;
  const fraction = new Intl.NumberFormat(locale, { useGrouping: false, minimumIntegerDigits: scale }).format(units % factor);
  return whole + separator + fraction;
}

const gateMet = (rule, facts) => rule[1] === true
  ? facts[rule[0]] === true
  : Object.hasOwn(facts, rule[0]) && quantity(facts[rule[0]]) >= quantity(rule[1]);

export function createIdleEngine(module, phases, { maxSegments = 10_000 } = {}) {
  const { id: gameId, stateVersion, rulesVersion } = module;
  requireIdle(keyPattern.test(gameId) && Number.isSafeInteger(stateVersion) && stateVersion > 0 &&
    Number.isSafeInteger(rulesVersion) && rulesVersion > 0 && Number.isSafeInteger(maxSegments) && maxSegments > 0 &&
    ['create', 'validate', 'facts', 'advance', 'command'].every((method) => typeof module[method] === 'function'), 'invalid-module');
  const progression = structuredClone(phases);
  requireIdle(progression.length > 0 && new Set(progression.map((phase) => phase.id)).size === progression.length &&
    progression[0].enter.length === 0 && progression.every((phase, i) => i === 0 || phase.enter.length > 0), 'invalid-progression');

  function validate(snapshot) {
    plainData(snapshot);
    requireIdle(snapshot && !Array.isArray(snapshot), 'invalid-snapshot');
    requireIdle(snapshot.gameId === gameId, 'wrong-game');
    requireIdle(snapshot.stateVersion === stateVersion && snapshot.rulesVersion === rulesVersion, 'unsupported-version');
    requireIdle(Object.keys(snapshot).length === 6 && progression.some((p) => p.id === snapshot.phase) &&
      Object.hasOwn(snapshot, 'data'), 'invalid-snapshot');
    timestamp(snapshot.at);
    examine(() => module.validate(snapshot.data), true);
    return snapshot;
  }

  // Eine Prüfung meldet, was nicht stimmt (Feld oder Regel). Auch ein Abbruch heißt: Der Stand ist ungültig.
  function examine(run, passed) {
    let result;
    try { result = run(); }
    catch (error) {
      if (error instanceof IdleError) throw error;
      throw new IdleError('invalid-game-state', error.message);
    }
    requireIdle(result === passed, 'invalid-game-state', typeof result === 'string' ? result : '');
  }

  // Volle Prüfung an der Grenze zum Speicher: beim Laden, beim Import und vor dem Schreiben. Zum Aufbau, den auch jeder Rechenschritt
  // prüft, kommen die Zusammenhänge des Spiels und die Bedingungen aller erreichten Phasen. steady: Werte, die nicht wieder sinken.
  function check(snapshot) {
    validate(snapshot);
    const { data, phase, at } = snapshot, reached = progression.slice(1, progression.findIndex((step) => step.id === phase) + 1);
    if (module.inspect) examine(() => module.inspect(data, phase, at), '');
    if (module.steady) examine(() => { const facts = module.facts(data, phase, at);
      return reached.find((step) => !step.enter.every((rule) => !module.steady.includes(rule[0]) || gateMet(rule, facts)))?.id ?? ''; }, '');
    return snapshot;
  }

  function phaseView(snapshot) {
    const index = progression.findIndex((phase) => phase.id === snapshot.phase);
    const phase = progression[index];
    const facts = module.facts(snapshot.data, phase.id, snapshot.at);
    const reached = progression.slice(0, index + 1);
    const goals = progression[index + 1]?.enter ?? phase.complete ?? [];
    return { phase: structuredClone(phase), next: progression[index + 1]?.id ?? null,
      unlocked: [...new Set(reached.flatMap((p) => p.unlocks))],
      automations: [...new Set(reached.flatMap((p) => p.automations
        .filter((id) => (p.automationGates?.[id] ?? []).every((rule) => gateMet(rule, facts)))))],
      progress: goals.map((rule) => ({ key: rule[0], target: rule[1], current: facts[rule[0]] ?? null, met: gateMet(rule, facts) })) };
  }

  function promote(snapshot) {
    let index = progression.findIndex((phase) => phase.id === snapshot.phase);
    while (progression[index + 1]) {
      const facts = module.facts(snapshot.data, progression[index].id, snapshot.at);
      if (!progression[index + 1].enter.every((rule) => gateMet(rule, facts))) break;
      index++;
    }
    snapshot.phase = progression[index].id;
    return snapshot;
  }

  function advance(snapshot, at) {
    const state = structuredClone(validate(snapshot));
    timestamp(at);
    requireIdle(at >= state.at, 'clock-regressed');
    const from = state.at;
    let segments = 0;
    while (state.at < at) {
      requireIdle(++segments <= maxSegments, 'work-budget');
      const { until, data } = module.advance(structuredClone(state.data), {
        from: state.at, to: at, phase: phaseView(state),
      });
      requireIdle(Number.isSafeInteger(until) && until > state.at && until <= at, 'invalid-segment');
      state.at = until;
      state.data = data;
      validate(state);
      promote(state);
    }
    return { snapshot: state, from, to: at, segments };
  }

  return Object.freeze({
    gameId, migrations: module.migrations ?? {}, validate, check, advance,
    create(at) {
      return validate({ gameId, stateVersion, rulesVersion, at: timestamp(at), phase: progression[0].id, data: module.create() });
    },
    view(snapshot) {
      const state = structuredClone(validate(snapshot));
      return { ...phaseView(state), at: state.at, data: module.deriveView?.(state.data, state.phase, state.at) ?? state.data,
        blockers: module.explainBlockers?.(state.data, state.phase, state.at) ?? [] };
    },
    command(snapshot, at, action) {
      plainData(action);
      const { snapshot: state } = advance(snapshot, at);
      state.data = module.command(state.data, structuredClone(action), phaseView(state), state.at);
      return promote(validate(state));
    },
    ...(typeof module.reset === 'function' ? {
      reset(snapshot, expectedClaims) {
        const state = structuredClone(validate(snapshot));
        state.data = module.reset(state.data, state.phase, state.at, expectedClaims);
        state.phase = progression[0].id;
        return validate(state);
      },
    } : {}),
    migrate(snapshot, migrate) {
      plainData(snapshot);
      requireIdle(snapshot?.gameId === gameId && typeof migrate === 'function', 'unsupported-version');
      const upgraded = check(migrate(structuredClone(snapshot)));
      requireIdle(upgraded.at === snapshot.at, 'migration-changed-time');
      return upgraded;
    },
  });
}
