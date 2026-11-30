import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { normalizeProgram } from '../server/party-program.js';
import { startServer } from './helpers/server.js';
import { cookieBrowser } from './helpers/http.js';

const password = 'Planung-Testpasswort';
const ENV = { SITE_PASSWORD: password, TRUST_PROXY: '1' };
const start = (dataDir) => startServer({ dataDir, prefix: 'plan-api-', env: ENV });
// Besucher der Planungsseite: Schreibanfragen tragen wie die Seite Name und Avatar im JSON-Körper
function client(url, name = 'Anna', cookies) {
  const b = cookieBrowser(url, { cookies });
  const raw = (path, method = 'GET', data = {}, headers) => (['GET', 'HEAD'].includes(method)
    ? b.fetch(path, { method, headers })
    : b.send(method, path, typeof data === 'string' ? data : { name, avatar: '🦉', ...data }, headers));
  return { jar: b.jar, raw, json: async (...args) => { const res = await raw(...args); return { status: res.status, data: await res.json() }; },
    login: async () => assert.equal((await b.login(password)).status, 303) };
}
const payload = () => ({ title: 'Planungs-Testabend', description: 'Zusammen spielen', slots: [Date.now() + 3 * 86400000], games: ['maumau', 'poker'], private: true });

test('Planungs-API: Gruppenanmeldung, Herkunftsschutz, signierte Kennung, Rechte, Abstimmung und gültiger Programm-Export', async () => {
  const server = await start();
  try {
    const a = client(server.url), b = client(server.url, 'Anna');
    assert.equal((await a.raw('/api/plans')).status, 302); assert.equal((await a.raw('/api/plans', 'POST', payload())).status, 401);
    await a.login(); await b.login();
    const initial = await a.raw('/api/plans'); assert.equal(initial.status, 200); assert.equal(initial.headers.get('cache-control'), 'no-store');
    assert.match(initial.headers.get('set-cookie'), /HttpOnly; SameSite=Strict/); assert.match(initial.headers.get('set-cookie'), /Path=\/api\/plans/);
    assert.equal((await a.raw('/api/plans', 'POST', payload(), { Origin: 'https://evil.example' })).status, 403);
    assert.equal((await a.raw('/api/plans', 'POST', payload(), { 'X-Requested-With': '' })).status, 403);
    assert.equal((await a.raw('/api/plans', 'POST', '{}', { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await a.raw('/api/plans', 'POST', '{broken')).status, 400);
    assert.equal((await a.raw('/api/plans', 'POST', '[]')).status, 400);
    assert.equal((await a.raw('/api/plans', 'POST', { ...payload(), description: 'x'.repeat(18000) })).status, 413);
    const created = await a.json('/api/plans', 'POST', { ...payload(), owner: { id: 'f'.repeat(32) }, status: 'fixed' });
    assert.equal(created.status, 201); let p = created.data.plan; assert.equal(p.status, 'open'); assert.equal(p.canManage, true);
    const id = p.id;
    assert.equal((await b.json('/api/plans')).data.total, 0);
    assert.equal((await b.json('/api/plans?known=' + id)).data.total, 1);
    assert.equal((await b.json('/api/plans/' + id)).data.plan.canManage, false, 'gleicher Name gibt keine Host-Rechte');
    assert.equal((await b.raw('/api/plans/' + id, 'PATCH', { action: 'fix', revision: p.revision, slot: p.slots[0].id, games: ['poker'] })).status, 403);
    assert.equal((await b.raw('/api/plans/' + id, 'DELETE', { revision: p.revision })).status, 403);
    assert.equal((await a.raw('/api/plans/' + id + '/program')).status, 409);
    p = (await b.json('/api/plans/' + id + '/vote', 'PUT', { answers: { [p.slots[0].id]: 'maybe' }, games: ['poker'], voteRevision: 0 })).data.plan;
    assert.equal(p.participants, 1); assert.equal(p.slots[0].maybe, 1);
    assert.equal((await b.raw('/api/plans/' + id + '/vote', 'PUT', { answers: {}, games: [], voteRevision: 0 })).status, 409);
    const proposed = await b.json('/api/plans/' + id + '/games', 'POST', { game: 'viergewinnt' }); assert.equal(proposed.status, 200);
    p = (await a.json('/api/plans/' + id)).data.plan;
    const fixed = await a.json('/api/plans/' + id, 'PATCH', { action: 'fix', revision: p.revision, slot: p.slots[0].id, games: ['poker', 'maumau'] });
    assert.equal(fixed.status, 200); p = fixed.data.plan; assert.equal(p.status, 'fixed');
    const exported = await b.json('/api/plans/' + id + '/program'); assert.equal(exported.status, 200); assert.equal(exported.data.private, true);
    assert.deepEqual(exported.data.config.entries.map((e) => e.game), ['poker', 'maumau']);
    assert.deepEqual(normalizeProgram(exported.data.config), exported.data.config);
    assert.equal((await b.raw('/api/plans/' + id + '/vote', 'PUT', { answers: {}, games: [], voteRevision: 1 })).status, 409);
    const tampered = client(server.url, 'Anna', { ...a.jar, pa_plan_visitor: a.jar.pa_plan_visitor + 'x' });
    assert.equal((await tampered.json('/api/plans/' + id)).data.plan.canManage, false);
    assert.equal((await tampered.raw('/api/plans/' + id, 'DELETE', { revision: p.revision })).status, 403);
    const json = JSON.stringify(p);
    for (const visitor of [a, b]) { const token = decodeURIComponent(visitor.jar.pa_plan_visitor); assert.ok(!json.includes(token)); assert.ok(!json.includes(token.split('.')[0])); }
    assert.equal((await a.raw('/api/plans/not-an-id')).status, 404); assert.equal((await a.raw('/api/plans/' + id + '/unknown')).status, 404);
    assert.equal((await a.raw('/api/plans/' + id, 'DELETE', { revision: p.revision })).status, 200);
    assert.equal((await a.raw('/api/plans/' + id)).status, 404);
  } finally { await server.stop(); }
});

test('Planungs-API: Eigentum und Stimmen nach Serverneustart; defektes Archiv bleibt unangetastet', async () => {
  let server = await start(); const dir = server.dataDir;
  try {
    const a = client(server.url); await a.login(); let p = (await a.json('/api/plans', 'POST', payload())).data.plan;
    p = (await a.json('/api/plans/' + p.id + '/vote', 'PUT', { answers: { [p.slots[0].id]: 'yes' }, games: ['maumau'], voteRevision: 0 })).data.plan;
    server = await server.restart(); const restored = client(server.url, 'Anna', a.jar);
    const view = (await restored.json('/api/plans/' + p.id)).data.plan; assert.equal(view.canManage, true); assert.equal(view.mine.revision, 1); assert.equal(view.slots[0].yes, 1);
    // Archiv bei gestopptem Server beschädigen, dann mit denselben Daten neu starten
    await server.stop({ keepData: true }); const file = join(dir, 'evening-plans.json'); writeFileSync(file, '{broken'); server = await start(dir); const c = client(server.url); await c.login();
    assert.equal((await c.raw('/api/plans')).status, 503); assert.equal((await c.raw('/api/plans', 'POST', payload())).status, 503); assert.equal(readFileSync(file, 'utf8'), '{broken');
    assert.equal((await c.raw('/health')).status, 200);
  } finally { await server.stop({ keepData: false }); }
});

test('Planungs-API: Mengenbegrenzung für Änderungen und Erstellung; Secure-Cookie hinter HTTPS-Proxy', async () => {
  const server = await start();
  try {
    const a = client(server.url); await a.login();
    const initial = await a.raw('/api/plans', 'GET', {}, { 'X-Forwarded-Proto': 'https' }); assert.match(initial.headers.get('set-cookie'), /; Secure/);
    let p = (await a.json('/api/plans', 'POST', payload())).data.plan;
    for (let i = 1; i < 12; i++) assert.equal((await a.raw('/api/plans', 'POST', payload())).status, 201);
    assert.equal((await a.raw('/api/plans', 'POST', payload())).status, 429);
    for (let i = 0; i < 120; i++) assert.equal((await a.raw('/api/plans/' + p.id + '/games', 'POST', { game: 'not-valid' })).status, 400);
    assert.equal((await a.raw('/api/plans/' + p.id + '/games', 'POST', { game: 'viergewinnt' })).status, 429);
    assert.equal((await a.raw('/api/plans')).status, 200);
  } finally { await server.stop(); }
});
