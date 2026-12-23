// Idle-Spiel im Test: derselbe Rechenweg wie im Dienst (Befehl, Fortschritt, Ansicht), ohne Speicher, Netz und echte Uhr.
export const EPOCH = 1_790_000_000_000;
export const second = 1000, minute = 60 * second, hour = 60 * minute, day = 24 * hour;

export function idleGame(engine, start = engine.create(EPOCH)) {
  let snapshot = start;
  return {
    get snapshot() { return snapshot; },
    view: () => engine.view(snapshot),
    command(action) { snapshot = engine.command(snapshot, snapshot.at, action); },
    /** Lässt ms vergehen und liefert, in wie vielen Abschnitten gerechnet wurde. */
    wait(ms) { const result = engine.advance(snapshot, snapshot.at + ms); snapshot = result.snapshot; return result.segments; },
    /** Unabhängige Fortsetzung vom selben Stand. */
    fork: () => idleGame(engine, snapshot),
  };
}
