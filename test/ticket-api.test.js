// Ein Ablauf an einem Server: Die Tests bauen aufeinander auf und laufen nur in dieser Reihenfolge (node:test hält sie ein), nicht einzeln.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './helpers/server.js';
import { cookieBrowser } from './helpers/http.js';

const password = 'Ticket-Site-Test', adminPassword = 'Ticket-Admin-Test';
let server, dir;
// (Neu-)Start mit demselben Datenverzeichnis; admin wechselt das Ticket-Admin-Passwort
async function start(admin = adminPassword) {
  server = await startServer({ dataDir: dir, prefix: 'ticket-api-', env: { SITE_PASSWORD: password, TICKET_ADMIN_PASSWORD: admin, TRUST_PROXY: '1' } });
  dir = server.dataDir;
}
// Neustart: alter Server endet, Daten bleiben
async function restart(admin) { await server.stop({ keepData: true }); await start(admin); }
before(() => start());
after(async () => server?.stop({ keepData: false }));
// Browser der Ticketseite: Schreibanfragen tragen Name und Avatar; csrf: false lässt den Seitenmarker weg
function client(name = 'Anna') {
  const b = cookieBrowser(() => server.url);
  function request(path, { method = 'GET', data, headers = {}, csrf = true, raw } = {}) {
    if (method === 'GET' || method === 'HEAD') return b.fetch(path, { method, headers });
    return b.send(method, path, raw ?? { name, avatar: '🦉', ...data }, { ...(csrf ? {} : { 'x-requested-with': null }), ...headers });
  }
  return { jar: b.jar, request, json: async (...args) => { const r = await request(...args); return { status: r.status, data: await r.json() }; },
    login: async () => assert.equal((await b.login(password)).status, 303) };
}
const payload = { title: 'Ein neues Ticket', description: 'Eine verständliche Beschreibung für die Gruppe.', type: 'idea', game: '' };
let anna, ben, id;

test('Ticket-API liegt hinter dem Gruppenpasswort und vergibt private signierte Browser-Cookies', async () => {
  const anonymous = client();
  assert.equal((await anonymous.request('/api/tickets')).status, 302);
  assert.equal((await anonymous.request('/api/tickets', { method: 'POST', data: payload })).status, 401);
  anna = client('Anna'); ben = client('Ben'); await anna.login(); await ben.login();
  const r = await anna.request('/api/tickets', { headers: { 'X-Forwarded-Proto': 'https' } });
  assert.equal(r.status, 200); const cookies = r.headers.getSetCookie().join(';');
  assert.match(cookies, /HttpOnly/); assert.match(cookies, /Secure/); assert.match(cookies, /SameSite=Strict/); assert.match(cookies, /Path=\/api\/tickets/);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const view = await r.json(); assert.equal(view.viewer.admin, false); assert.equal(view.viewer.adminEnabled, true);
  assert.ok(!JSON.stringify(view).includes(anna.jar.pa_ticket_visitor));
});

test('CSRF, JSON-Grenzen und gefälschte Rollen werden vor Mutationen geprüft', async () => {
  assert.equal((await anna.request('/api/tickets', { method: 'POST', data: payload, csrf: false })).status, 403);
  assert.equal((await anna.request('/api/tickets', { method: 'POST', data: payload, headers: { Origin: 'https://fremd.example' } })).status, 403);
  assert.equal((await anna.request('/api/tickets', { method: 'POST', data: payload, headers: { 'Content-Type': 'text/plain' } })).status, 415);
  assert.equal((await anna.request('/api/tickets', { method: 'POST', raw: '{' })).status, 400);
  assert.equal((await anna.request('/api/tickets', { method: 'POST', raw: '[]' })).status, 400);
  assert.equal((await anna.request('/api/tickets', { method: 'POST', raw: JSON.stringify({ body: 'x'.repeat(17000) }) })).status, 413);
  const made = await anna.json('/api/tickets', { method: 'POST', data: { ...payload, admin: true, status: 'done' } });
  assert.equal(made.status, 201); id = made.data.ticket.id; assert.equal(made.data.ticket.status, 'new');
  assert.equal((await anna.json(`/api/tickets/${id}`, { method: 'PATCH', data: { status: 'done', revision: 1, admin: true } })).status, 403);
  anna.jar.pa_ticket_admin = anna.jar.pa_ticket_visitor;
  assert.equal((await anna.json(`/api/tickets/${id}`, { method: 'PATCH', data: { status: 'done', revision: 1 } })).status, 403);
  delete anna.jar.pa_ticket_admin;
});

test('Reale Browser-Identitäten: Stimmen, Kommentar-Rechte und Namen bleiben getrennt', async () => {
  let r = await anna.json(`/api/tickets/${id}/vote`, { method: 'PUT', data: { active: true } }); assert.equal(r.data.ticket.votes, 1);
  r = await anna.json(`/api/tickets/${id}/vote`, { method: 'PUT', data: { active: true } }); assert.equal(r.data.ticket.votes, 1);
  r = await ben.json(`/api/tickets/${id}/vote`, { method: 'PUT', data: { active: true } }); assert.equal(r.data.ticket.votes, 2);
  r = await ben.json(`/api/tickets/${id}/comments`, { method: 'POST', data: { text: 'Ein Kommentar vom zweiten Browser' } }); assert.equal(r.status, 201);
  const comment = r.data.ticket.comments[0].id;
  assert.equal((await anna.request(`/api/tickets/${id}/comments/${comment}`, { method: 'DELETE' })).status, 403);
  assert.equal((await ben.request(`/api/tickets/${id}`, { method: 'PATCH', data: { name: 'Anna', title: 'Fremde Änderung', revision: r.data.ticket.revision } })).status, 403);
  assert.equal((await ben.request(`/api/tickets/${id}/comments/${comment}`, { method: 'DELETE' })).status, 200);
  assert.equal((await anna.json('/api/tickets?sort=votes')).data.tickets[0].votes, 2);
});

test('Admin-Anmeldung schützt Status, Bearbeiten, Export und Moderation; Konflikte überschreiben nichts', async () => {
  assert.equal((await ben.json('/api/tickets/admin/login', { method: 'POST', data: { password: 'falsch' } })).status, 401);
  assert.equal((await ben.json('/api/tickets/admin/login', { method: 'POST', data: { password: adminPassword } })).status, 200);
  let t = (await ben.json(`/api/tickets/${id}`)).data.ticket;
  const stale = t.revision;
  await anna.json(`/api/tickets/${id}/comments`, { method: 'POST', data: { text: 'Eine neue Ergänzung vor der Statusänderung' } });
  assert.equal((await ben.json(`/api/tickets/${id}`, { method: 'PATCH', data: { status: 'progress', revision: stale } })).status, 409);
  t = (await ben.json(`/api/tickets/${id}`)).data.ticket;
  const changed = await ben.json(`/api/tickets/${id}`, { method: 'PATCH', data: { status: 'progress', revision: t.revision } });
  assert.equal(changed.data.ticket.status, 'progress'); assert.equal(changed.data.ticket.history.length, 1);
  const exported = await anna.request(`/api/tickets/${id}/export.md`);
  assert.equal(exported.status, 200); assert.match(exported.headers.get('content-disposition'), /attachment.*\.md/);
  assert.match(exported.headers.get('content-type'), /text\/markdown/);
  const md = await exported.text(); assert.ok(md.includes('In Arbeit') && md.includes('Eine neue Ergänzung'));
  const english = await (await anna.request(`/api/tickets/${id}/export.md?lang=en`)).text(); // dieselbe Datei mit englischen Beschriftungen
  assert.match(english, /- Type: (?:Idea|Bug)\n- Status: In progress\n- Game: /); assert.match(english, /### Comments\n\n[^]*Eine neue Ergänzung[^]*### Status history\n\n- \S+ · New → In progress/);
  assert.doesNotMatch(english, /- (?:Art|Spiel|Autor|Stimmen|Erstellt|Aktualisiert):|### (?:Kommentare|Statusverlauf)|In Arbeit/);
  assert.ok(!md.includes(decodeURIComponent(anna.jar.pa_ticket_visitor)));
  assert.equal((await anna.request('/api/tickets?status=progress')).status, 200);
});

test('Neustart erhält Daten und Stimmen, Passwortwechsel entzieht alte Admin-Rechte; Seiten-Logout meldet Admin ab', async () => {
  await restart('Anderes-Ticket-Admin-Passwort');
  let row = await ben.json(`/api/tickets/${id}`);
  assert.equal(row.data.ticket.status, 'progress'); assert.equal(row.data.ticket.voted, true); assert.equal(row.data.viewer.admin, false);
  assert.equal((await ben.request(`/api/tickets/${id}`, { method: 'DELETE' })).status, 403);
  await ben.json('/api/tickets/admin/login', { method: 'POST', data: { password: 'Anderes-Ticket-Admin-Passwort' } });
  assert.equal((await ben.json('/api/tickets')).data.viewer.admin, true);
  const logout = await ben.request('/logout', { method: 'POST' }); assert.equal(logout.status, 303);
  assert.ok(logout.headers.getSetCookie().some((c) => c.startsWith('pa_ticket_admin=') && c.includes('Max-Age=0')));
  await ben.login(); assert.equal((await ben.json('/api/tickets')).data.viewer.admin, false);
});

test('Rate-Limits gelten auch mit gültigem Gruppenpasswort', async () => {
  const headers = { 'X-Forwarded-For': '192.0.2.18' };
  for (let i = 0; i < 12; i++) assert.equal((await anna.request('/api/tickets', { method: 'POST', data: payload, headers })).status, 201);
  assert.equal((await anna.request('/api/tickets', { method: 'POST', data: payload, headers })).status, 429);
  for (let i = 0; i < 8; i++) assert.equal((await anna.request('/api/tickets/admin/login', { method: 'POST', data: { password: 'falsch' }, headers })).status, 401);
  assert.equal((await anna.request('/api/tickets/admin/login', { method: 'POST', data: { password: 'Anderes-Ticket-Admin-Passwort' }, headers })).status, 429);
});

test('Ohne Admin-Passwort bleiben normale Tickets nutzbar und Verwaltungsrechte gesperrt', async () => {
  await restart('');
  const row = await anna.json('/api/tickets'); assert.equal(row.status, 200); assert.equal(row.data.viewer.adminEnabled, false);
  assert.equal((await anna.request('/api/tickets/admin/login', { method: 'POST', data: { password: '' } })).status, 503);
});

test('Eine defekte Ticket-Datei wird nicht überschrieben und blockiert keine Spiele', async () => {
  await server.stop({ keepData: true }); writeFileSync(join(dir, 'tickets.json'), 'kaputtes JSON'); await start();
  assert.equal((await anna.request('/health')).status, 200);
  assert.equal((await anna.request('/me')).status, 200);
  assert.equal((await anna.request('/api/tickets')).status, 503);
  assert.equal(readFileSync(join(dir, 'tickets.json'), 'utf8'), 'kaputtes JSON');
});
