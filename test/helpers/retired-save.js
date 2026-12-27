// Spielstand eines bis 3.40.6 vorhandenen Idle-Spiels, wie ihn der Server damals abgelegt hat. Liefert den Pfad unterhalb des Datenordners.
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function writeRetiredSave(dataDir, accountId, gameId, data = { coins: 30 }) {
  const name = `idle/${gameId}/${createHash('sha256').update(`${accountId}:${gameId}`).digest('hex')}.json`;
  mkdirSync(join(dataDir, 'idle', gameId), { recursive: true, mode: 0o700 });
  const snapshot = { gameId, stateVersion: 1, rulesVersion: 1, at: 1_790_000_000_000, data };
  writeFileSync(join(dataDir, name), JSON.stringify({ revision: 1, runId: randomUUID(), snapshot, operation: 'save', format: 1 }), { mode: 0o600 });
  return name;
}
