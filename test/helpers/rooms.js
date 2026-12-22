// Räume in Tests: nach jedem Test geschlossen, auch wenn er scheitert. Ein eigenes dispose() im Test ist dann überflüssig.
import { afterEach } from 'node:test';

const open = new Set();
afterEach(() => { for (const room of open) room.dispose(); open.clear(); });

/** Raum anmelden und zurückgeben: const r = ownRoom(new Room('TEST', {}, () => {})); */
export function ownRoom(room) { open.add(room); return room; }
