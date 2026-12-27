// Spielstände der entfernten Idle-Spiele (bis 3.40.6, data/idle/<spiel>/<sha256>.json). Der Server liest und schreibt sie nicht mehr als Spiel.
// Sie bleiben unverändert liegen und in jeder Sicherung, stehen im Datenexport ihres Kontos und werden nur mit dem Konto gelöscht.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { refused } from './refused.js';

const GAME = /^[a-z][a-z0-9-]{0,63}$/;

export function createRetiredSaves(dataDir) {
  const root = join(dataDir, 'idle');
  const list = (dir) => {
    try { return readdirSync(dir, { withFileTypes: true }); }
    catch (error) { if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return []; throw error; }
  };
  const games = () => list(root).filter((item) => item.isDirectory() && GAME.test(item.name)).map((item) => item.name);
  const keyOf = (accountId, game) => createHash('sha256').update(`${accountId}:${game}`).digest('hex') + '.json';

  return Object.freeze({
    /** Inhalte für den Datenexport; ein beschädigter Stand wird genannt, verhindert den Export aber nicht */
    states(accountIds) {
      return games().flatMap((game) => accountIds.flatMap((id) => {
        let text;
        try { text = readFileSync(join(root, game, keyOf(id, game)), 'utf8'); }
        catch (error) { return error.code === 'ENOENT' ? [] : [{ gameId: game, unreadable: true }]; }
        try { const { snapshot } = JSON.parse(text); return [{ gameId: game, savedAt: snapshot.at, state: snapshot.data }]; }
        catch { return [{ gameId: game, unreadable: true }]; }
      }));
    },
    /** Vor der Kontolöschung. true: es lagen Stände vor, die Löschung des Kontos muss sofort gespeichert werden */
    erase(accountIds) {
      try {
        let found = false;
        for (const game of games()) {
          const keys = accountIds.map((id) => keyOf(id, game));
          for (const { name } of list(join(root, game))) {
            if (!keys.some((key) => name === key || (name.startsWith(key + '.') && name.endsWith('.tmp')))) continue;
            rmSync(join(root, game, name), { force: true });
            found = true;
          }
        }
        return found;
      } catch { throw refused(503, 'Die Kontolöschung konnte nicht gespeichert werden. Bitte erneut versuchen.', { code: 'account-storage-unavailable' }); }
    },
  });
}
