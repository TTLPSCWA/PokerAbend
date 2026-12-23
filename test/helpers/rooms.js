// Räume in Tests: nach jedem Test geschlossen, auch wenn er scheitert. Ein eigenes dispose() im Test ist dann überflüssig.
import { afterEach } from 'node:test';
import assert from 'node:assert/strict';

const open = new Set();
afterEach(() => { for (const room of open) room.dispose(); open.clear(); });

/** Raum anmelden und zurückgeben: const r = ownRoom(new Room('TEST', {}, () => {})); */
export function ownRoom(room) { open.add(room); return room; }

/** Vorgegebene Würfe der Reihe nach: r.roll = rolls(3, 1, 6). Ein Wurf mehr als erwartet lässt den Test scheitern. */
export const rolls = (...values) => () => { assert.ok(values.length, 'unerwarteter weiterer Wurf'); return values.shift(); };
