import assert from 'node:assert/strict';
import { cookieBrowser } from './http.js';

/** Browser mit beiden Anmeldewegen: Gruppenpasswort und Discord (gegen den Nachbau aus test/discord-fake.js). */
export function discordBrowser(urlOf, groupPassword) {
  const b = cookieBrowser(urlOf);
  return Object.assign(b, {
    async password() { assert.equal((await b.login(groupPassword)).status, 303); await b.get('/'); return b; },
    inside: async () => (await b.get('/')).status === 200,
    // Kompletter Discord-Weg: Start → bei Discord bestätigen → Rücksprung; liefert die letzte Antwort
    async discord(fake, { user, path = '/auth/discord/login?next=%2Fspiel', approve = true } = {}) {
      const start = await b.get(path);
      assert.equal(start.status, 303, 'Weiterleitung zu Discord');
      const back = fake.authorize(start.headers.get('location'), { user, approve });
      return b.get(back.pathname + back.search + (back.hash || ''));
    },
  });
}
