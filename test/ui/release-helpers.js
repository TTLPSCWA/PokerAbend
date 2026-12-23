// Umgebung für ganze Partien: Der Testserver (test/release-server.mjs) kann den menschlichen Platz mit erlaubten Bot-Zügen weiterspielen.
import { test as base } from './helpers.js';
import { startServer } from '../helpers/server.js';
export { expect, login, selectGame } from './helpers.js';

const password = 'Release-Test-Only-2026';
export const test = base.extend({
  app: async ({}, use) => {
    const server = await startServer({ entry: ['test/release-server.mjs'], ipc: true, prefix: 'release-audit-', timeoutMs: 45_000, env: { SITE_PASSWORD: password, CREATE_LIMIT: '100' } });
    // control(code, true): Platz mitspielen, false: anhalten, ohne zweiten Wert: nur den Stand abfragen
    try { await use({ url: server.url, password, control: (code, drive) => server.ask({ code, drive }) }); } finally { await server.stop(); }
  },
});
