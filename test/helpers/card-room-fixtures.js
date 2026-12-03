import assert from 'node:assert/strict';

// Vollständige Nutzlast je Empfänger, wie sie der Server sendet. Ohne flüchtige Zeitstempel.
export const payload = (r, id) => { const v = r.view(id); delete v.deadline; delete v.now; return JSON.stringify(v); };
export const everyone = (r, ids, watcher) => [...ids, watcher].map((id) => payload(r, id));
export function assertRejectedUnchanged(r, ids, watcher, action, message) {
  const before = everyone(r, ids, watcher);
  assert.throws(action, message);
  assert.deepEqual(everyone(r, ids, watcher), before, 'abgelehnte Aktion darf nichts verändern');
}

// Draws pop from the end of the shoe. Leave enough filler to avoid a reshuffle.
const FILL = Array.from({ length: 150 }, (_, i) => `${'23456789'[i % 8]}c`);
export const stackShoe = (r, cards) => { r.shoe = [...FILL, ...[...cards].reverse()]; };
