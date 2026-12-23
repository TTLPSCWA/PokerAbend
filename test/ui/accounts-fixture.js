// Vorbereitete Konten: Dateien für den Datenordner des Testservers (Option seedFiles) und das passend signierte Gast-Cookie.
import { createIdentity } from '../../server/identity.js';

export const A = 'a'.repeat(32), B = 'b'.repeat(32), D = 'd'.repeat(32);
export const NOW = Date.now();
const KEY = 'ui-test-secret', identity = createIdentity({ secret: JSON.stringify(KEY) }); // die Fixture schreibt JSON, der Server liest den Schlüssel samt Anführungszeichen

export const account = (id, gameId, name, extra = {}) => ({ id, gameId, createdAt: NOW, lastSeen: NOW, name, avatar: '🦊', mergedInto: null, discord: null, ...extra });
/** accounts.json und der Schlüssel, mit dem actAs() unterschreibt. */
export const accountFiles = (accounts, externals = {}) => ({ 'secret.key': KEY, 'accounts.json': { schemaVersion: 1, accounts: Object.fromEntries(accounts.map((a) => [a.id, a])), externals, audit: [] } });
/** Der Browser-Kontext ist ab jetzt ein Gerät dieses Kontos. */
export const actAs = (context, app, id) => context.addCookies([{ name: 'pa_guest', value: identity.issue(id), url: app.url, httpOnly: true, sameSite: 'Lax' }]);

const month = new Date(NOW).toISOString().slice(0, 7);
const stat = (played, wins) => ({ played, wins, points: 0, months: { [month]: { played, wins, points: 0 } } });
const player = (a, n, win, pts, place) => ({ a, n, bot: false, win, pts, place });
/** Anna (alles sichtbar), Ben (nie gespielt) und Dora (doras Freigaben) mit zwei gewerteten Partien Mau-Mau. */
export const profileFiles = (dora = {}) => ({
  ...accountFiles([
    account(A, '#AAAA', 'Anna', { discord: { name: 'AnnaDiscord' }, privacy: { showDiscord: true } }),
    account(B, '#BBBB', 'Ben'),
    account(D, '#DDDD', 'Dora', { discord: { name: 'DoraDiscord' }, ...dora }),
  ], { 'discord:1': A, 'discord:4': D }),
  'leaderboard.json': {
    schemaVersion: 3,
    players: { [A]: { name: 'Anna', accountId: A, games: { maumau: stat(6, 4), hearts: stat(2, 1) } }, [D]: { name: 'Dora', accountId: D, games: { maumau: stat(3, 1) } } },
    rounds: Object.fromEntries([[player(A, 'Anna', true, 0, 1), player(D, 'Dora', false, 5, 2)], [player(D, 'Dora', true, 0, 1), player(A, 'Anna', false, 7, 2)]].map((players, i) => {
      const id = '100000000000000' + (i + 1);
      return [id, { id, game: 'maumau', variant: 'classic', at: NOW - 3000 + i * 1000, ranked: true, reason: '', players }];
    })),
  },
});
