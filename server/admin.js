// Admin-Seite (/admin): eigener Zugang über ADMIN_PASSWORD, nicht über das Gruppenpasswort.
// Ohne ADMIN_PASSWORD wird die Seite gar nicht eingehängt. Alle Aktionen landen im Admin-Protokoll.
import express from 'express';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseCookies, rejectUnsafeWrite, clientIp, limiter } from './security.js';
import { maintenance, MAX_UPDATE_MINUTES } from './maintenance.js';
import { dataFiles } from './ops.js';

export const ADMIN_COOKIE = 'pa_admin';
const HOURS = 8;
const dir = join(dirname(fileURLToPath(import.meta.url)), 'admin');
const equal = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

export function createAdmin({ password, secret, dataDir, secure = () => false, trustProxy = false, log, errors, system, version, rooms, closeRoom, removeBlockedSeat = () => null, online, announce, cancelUpdate, claims = () => [], undoClaim = () => null, tools = null, tickets = null, features = null, memePacks = null, catalog = () => ({ pages: [], endpoints: [] }) }) {
  const router = express.Router();
  const pwHash = createHash('sha256').update('admin:' + password).digest('hex');
  const sign = (payload) => createHmac('sha256', secret).update(`admin:${pwHash}:${payload}`).digest('base64url');
  const issue = () => { const payload = `${randomBytes(12).toString('hex')}.${Date.now() + HOURS * 3600000}`; return `${payload}.${sign(payload)}`; };
  const valid = (value) => {
    if (typeof value !== 'string') return false;
    const parts = value.split('.');
    if (parts.length !== 3 || !/^[a-f0-9]{24}$/.test(parts[0]) || !/^\d{13}$/.test(parts[1]) || Number(parts[1]) <= Date.now()) return false;
    return equal(parts[2], sign(`${parts[0]}.${parts[1]}`));
  };
  const cookie = (req, value, seconds) => `${ADMIN_COOKIE}=${encodeURIComponent(value)}; Path=/admin; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure(req) ? '; Secure' : ''}`;
  const loginLimit = limiter({ windowMs: 15 * 60000, max: 8 });
  const actionLimit = limiter({ windowMs: 60000, max: 60 });
  const html = readFileSync(join(dir, 'admin.html'), 'utf8');
  const script = readFileSync(join(dir, 'admin.js'), 'utf8');

  router.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Robots-Tag', 'noindex');
    next();
  });
  router.get('/', (_req, res) => res.type('html').send(html));
  router.get('/app.js', (_req, res) => res.type('js').send(script));

  const api = express.Router();
  api.use((req, res, next) => {
    if (rejectUnsafeWrite(req, res, { message: 'Diese Aktion muss von der Admin-Seite kommen', bodyless: ['DELETE'] })) return;
    next();
  });
  api.use(express.json({ limit: '8kb' }));
  api.use((req, _res, next) => { req.body ||= {}; req.admin = valid(parseCookies(req.headers.cookie)[ADMIN_COOKIE]); next(); });

  api.post('/login', (req, res) => {
    const ip = clientIp(req, trustProxy);
    if (loginLimit.blocked(ip)) { res.setHeader('Retry-After', loginLimit.retryAfter(ip)); return res.status(429).json({ error: 'Zu viele Anmeldeversuche. Bitte später erneut versuchen' }); }
    const input = createHash('sha256').update('admin:' + (typeof req.body.password === 'string' ? req.body.password : '')).digest('hex');
    if (!equal(input, pwHash)) {
      loginLimit.hit(ip);
      log.add('Anmeldung fehlgeschlagen');
      return res.status(401).json({ error: 'Das Admin-Passwort stimmt nicht' });
    }
    loginLimit.reset(ip);
    log.add('Angemeldet');
    res.setHeader('Set-Cookie', cookie(req, issue(), HOURS * 3600));
    res.json({ ok: true });
  });
  api.post('/logout', (req, res) => { res.setHeader('Set-Cookie', cookie(req, '', 0)); res.json({ ok: true }); });

  // Alles ab hier nur mit gültigem Admin-Cookie
  api.use((req, res, next) => {
    if (!req.admin) return res.status(401).json({ error: 'Nicht als Admin angemeldet' });
    if (!actionLimit.hit(clientIp(req, trustProxy))) return res.status(429).json({ error: 'Zu viele Anfragen' });
    next();
  });
  api.get('/status', (_req, res) => {
    const list = rooms(), data = dataFiles(dataDir);
    res.json({
      version: version.version, commit: version.commit, now: Date.now(), system: system.stats(), online: online(), rooms: list,
      data, claims: claims(), errors: errors.list(50), log: log.recent(50), update: maintenance.state(), maxUpdateMinutes: MAX_UPDATE_MINUTES,
    });
  });
  api.post('/rooms/:code/close', (req, res) => {
    const info = closeRoom(String(req.params.code || '').toUpperCase());
    if (!info) return res.status(404).json({ error: 'Diesen Tisch gibt es nicht (mehr)' });
    log.add('Raum geschlossen', `${info.code} (${info.gameName}, ${info.humans} Spieler)`);
    res.json({ ok: true });
  });
  api.post('/rooms/:code/blocked-seat/remove', (req, res) => {
    const code = String(req.params.code || '').toUpperCase();
    const id = typeof req.body.id === 'string' ? req.body.id : '';
    const info = removeBlockedSeat(code, id);
    if (!info) return res.status(404).json({ error: 'Dieser gesperrte Platz ist nicht mehr vorhanden' });
    log.add('Gesperrten Platz entfernt', `Raum ${code} · ${info.seat === null ? 'Zuschauerplatz' : 'Sitz ' + info.seat}`);
    res.json({ ok: true });
  });
  // Falsche Zuordnung einer alten Statistik zu einem Konto rückgängig machen (V2-01); der alte Eintrag war nie verändert
  api.post('/identity/claims/undo', (req, res) => {
    const key = typeof req.body.key === 'string' && req.body.key.length <= 40 ? req.body.key : '';
    const info = key && undoClaim(key);
    if (!info) return res.status(404).json({ error: 'Diese Zuordnung gibt es nicht (mehr)' });
    log.add('Statistik-Zuordnung rückgängig', `${info.name}${info.gameId ? ' von ' + info.gameId : ''}`);
    res.json({ ok: true });
  });
  // ---- V2-17: Moderation. Jede Änderung steht im Admin-Protokoll; lesende Aufrufe nicht.
  const guard = (fn) => function adminGuarded(req, res) {
    try { res.json(fn(req, res)); }
    catch (error) { res.status(error.status >= 400 && error.status < 600 ? error.status : 500).json({ error: error.status ? error.message : 'Das hat nicht geklappt' }); }
  };
  const q = (req, key, max = 80) => (typeof req.query[key] === 'string' ? req.query[key].slice(0, max) : '');
  if (memePacks) {
    api.get('/meme-packs', guard(() => memePacks.list()));
    api.post('/meme-packs', guard(req => {
      const entry = memePacks.create(req.body);
      log.add('Meme-Beitrag zur Prüfung angelegt', entry.id);
      return {ok:true, entry};
    }));
    api.post('/meme-packs/provider', guard(req => {
      memePacks.configure(req.body.enabled);
      log.add('Meme-Charts geändert', req.body.enabled ? 'an' : 'aus');
      return {ok:true};
    }));
    api.post('/meme-packs/refresh', async (_req,res) => {
      try {
        const refreshed = await memePacks.refresh();
        if (refreshed) log.add('Meme-Charts aktualisiert');
        res.json({ok:true,refreshed});
      } catch { res.status(502).json({error:'Abruf der Meme-Charts fehlgeschlagen'}); }
    });
    api.post('/meme-packs/:id/review', guard(req => {
      const entry = memePacks.review(req.params.id, req.body.status, req.body.confirmed);
      log.add('Meme-Beitrag geprüft', entry.id + ' ' + entry.status);
      return {ok:true, entry};
    }));
  }
  if (tools) {
    api.get('/reviews', guard(() => tools.reviews.list()));
    api.get('/reviews/:id', guard((req) => tools.reviews.get(req.params.id)));
    api.post('/reviews/:id/hide', guard((req) => { const info = tools.reviews.hide(req.params.id, req.body.hidden); log.add(info.hidden ? 'Rückblick ausgeblendet' : 'Rückblick eingeblendet', info.name); return { ok: true, ...info }; }));
    api.get('/leaderboard', guard((req) => tools.leaderboard(q(req, 'game', 40) || 'all', q(req, 'period', 10) || 'all')));
    api.get('/rounds', guard((req) => tools.rounds.list({ game: q(req, 'game', 40) || 'all', hidden: req.query.hidden === '1', limit: Number(req.query.limit) || 50 })));
    api.post('/rounds/:id/hide', guard((req) => { const info = tools.rounds.hide(req.params.id, req.body.hidden); log.add(info.hidden ? 'Partie ausgeblendet' : 'Partie eingeblendet', `${info.game} ${info.id}`); return { ok: true, ...info }; }));
    // ADMIN-GAMES-02: Spielerverwaltung und Statistik-Bereinigung. Gefährliche Aktionen verlangen eine aktuelle Voranzeige (token);
    // das Löschen aller Konten und das Zurücksetzen der gesamten Bestenliste zusätzlich erneut das Admin-Passwort und einen Bestätigungstext.
    const reauth = (req) => {
      const input = createHash('sha256').update('admin:' + (typeof req.body.password === 'string' ? req.body.password : '')).digest('hex');
      const ip = clientIp(req, trustProxy);
      if (loginLimit.blocked(ip)) throw Object.assign(new Error('Zu viele Versuche. Bitte später erneut versuchen'), { status: 429 });
      if (!equal(input, pwHash)) { loginLimit.hit(ip); log.add('Passwort-Bestätigung fehlgeschlagen'); throw Object.assign(new Error('Das Admin-Passwort stimmt nicht'), { status: 401 }); }
    };
    const listOpts = (req) => ({ q: q(req, 'q', 40), filter: q(req, 'filter', 10) || 'all', sort: q(req, 'sort', 10) || 'recent', page: Number(req.query.page) || 1, pageSize: Number(req.query.pageSize) || 50 });
    api.get('/players/list', guard((req) => tools.players.list(listOpts(req))));
    api.get('/players/ids', guard((req) => tools.players.ids(listOpts(req))));
    api.get('/players/compare', guard((req) => tools.players.compare(q(req, 'from', 12), q(req, 'to', 12))));
    api.post('/players/delete-preview', guard((req) => tools.players.deletePreview(req.body.ids)));
    api.post('/players/delete', guard((req) => { const r = tools.players.remove(req.body.ids, req.body.token); log.add(r.failed.length ? 'Spieler teilweise gelöscht' : 'Spieler gelöscht', `${r.deleted} gelöscht, ${r.failed.length} fehlgeschlagen${r.backup ? ', Sicherung ' + r.backup : ''}`); return { ok: !r.failed.length, ...r }; }));
    api.get('/players/delete-all-preview', guard(() => tools.players.removeAllPreview()));
    api.post('/players/delete-all', guard((req) => { reauth(req); const r = tools.players.removeAll({ confirm: req.body.confirm, token: req.body.token }); log.add(r.failed.length ? 'Alle Spieler: teilweise gelöscht' : 'ALLE Spieler gelöscht', `${r.deleted} gelöscht, ${r.failed.length} fehlgeschlagen, Sicherung ${r.backup}`); return { ok: !r.failed.length, ...r }; }));
    api.post('/stats/preview', guard((req) => tools.stats.preview(req.body.scope || {})));
    api.post('/stats/delete', guard((req) => {
      const scope = req.body.scope || {};
      const whole = !Array.isArray(scope.gameIds) && (!scope.game || scope.game === 'all') && !scope.month;
      if (whole) { reauth(req); if (req.body.confirm !== 'BESTENLISTE ZURÜCKSETZEN') throw Object.assign(new Error('Bitte „BESTENLISTE ZURÜCKSETZEN“ genau eintippen'), { status: 400 }); }
      const r = tools.stats.remove(scope, req.body.token);
      log.add(whole ? 'Gesamte Bestenliste zurückgesetzt' : 'Statistik gelöscht', `${r.rounds} Runden, ${r.entries} Einträge, ${r.counters} Zähler${r.backup ? ', Sicherung ' + r.backup : ''}`);
      return { ok: true, ...r };
    }));
    api.get('/players', guard((req) => tools.players.search(q(req, 'q', 40))));
    api.post('/players/merge', guard((req) => { const info = tools.players.merge(req.body.from, req.body.to); log.add('Spieler zusammengeführt', `${info.from} → ${info.to}`); return { ok: true, ...info }; }));
  }
  if (tickets) {
    api.get(['/tickets/export.md', '/tickets/:id/export.md'], (req, res) => {
      try {
        const id = req.params.id || null;
        if (id !== null && !/^[1-9]\d{0,8}$/.test(id)) return res.status(404).json({ error: 'Ticket nicht gefunden' });
        const body = tickets.markdown(req.query, id);
        res.attachment(id ? `spieleabend-ticket-${id}.md` : 'spieleabend-tickets.md').type('text/markdown; charset=utf-8').send(body);
      } catch (error) {
        res.status(error.status >= 400 && error.status < 600 ? error.status : 500).json({ error: error.status ? error.message : 'Export fehlgeschlagen' });
      }
    });
    api.get('/tickets', guard((req) => tickets.list({ q: q(req, 'q', 100), status: q(req, 'status', 12), type: q(req, 'type', 8), page: Number(req.query.page) || 1 })));
    api.get('/tickets/:id', guard((req) => ({ ticket: tickets.detail(req.params.id) })));
    api.patch('/tickets/:id', guard((req) => { const t = tickets.update(req.params.id, req.body); log.add('Ticket bearbeitet', `#${t.id} ${t.title} (${t.status})`); return { ticket: t }; }));
    api.post('/tickets/:id/comments', guard((req) => { const t = tickets.comment(req.params.id, req.body.text); log.add('Ticket kommentiert', `#${t.id} ${t.title}`); return { ticket: t }; }));
    api.delete('/tickets/:id/comments/:comment', guard((req) => { const t = tickets.removeComment(req.params.id, req.params.comment); log.add('Ticket-Kommentar gelöscht', `#${t.id} Kommentar ${req.params.comment}`); return { ticket: t }; }));
    api.delete('/tickets/:id', guard((req) => { const before = tickets.detail(req.params.id); tickets.remove(req.params.id); log.add('Ticket gelöscht', `#${before.id} ${before.title}`); return { ok: true }; }));
  }
  // ---- V2-10: Funktionen und Spiele ein-/ausschalten (gilt sofort; „zurücksetzen“ führt auf .env bzw. Standard zurück)
  if (features) {
    api.get('/features', guard(() => features.describe()));
    api.post('/features/games', guard((req) => {
      const r = features.setGames(req.body.ids, req.body.value);
      log.add(req.body.value ? 'Spiele eingeblendet' : 'Spiele ausgeblendet', `${r.changed.length} von ${r.ids.length}${r.ids.length <= 8 ? ': ' + r.ids.join(', ') : ''}`);
      return { ok: true, ...r, ...features.describe() };
    }));
    api.get('/catalog', guard(() => { try { return catalog(); } catch (e) { console.error('catalog:', e); throw e; } }));
    api.post('/features/:name', guard((req) => {
      const value = req.body.value === null ? null : req.body.value;
      const r = features.set(req.params.name, value);
      log.add(value === null ? 'Funktion zurückgesetzt' : r.value ? 'Funktion eingeschaltet' : 'Funktion ausgeschaltet', `${req.params.name} (${r.source})`);
      return { ok: true, ...r, ...features.describe() };
    }));
    api.post('/features/games/:id', guard((req) => {
      const value = req.body.value === null ? null : req.body.value;
      const r = features.setGame(req.params.id, value);
      log.add(value === null ? 'Spiel zurückgesetzt' : r.enabled ? 'Spiel eingeschaltet' : 'Spiel ausgeschaltet', `${req.params.id} (${r.source})`);
      return { ok: true, ...r, ...features.describe() };
    }));
  }
  api.get('/log', (req, res) => res.json({ entries: log.recent(Math.max(1, Math.min(500, Number(req.query.limit) || 200))) }));
  api.post('/update', (req, res) => {
    try { const state = announce(req.body.minutes, 'admin'); log.add('Update angekündigt', `in ${req.body.minutes} Minuten`); res.json({ ok: true, update: state }); }
    catch (error) { res.status(400).json({ error: error.message }); }
  });
  api.delete('/update', (_req, res) => { if (cancelUpdate()) log.add('Update-Ankündigung zurückgenommen'); res.json({ ok: true }); });
  api.use((_req, res) => res.status(404).json({ error: 'Diese Admin-Aktion gibt es nicht' }));
  api.use((err, _req, res, _next) => res.status(err.status >= 400 && err.status < 500 ? err.status : 500).json({ error: err.type === 'entity.parse.failed' ? 'Ungültiges JSON' : 'Das hat nicht geklappt' }));
  router.use('/api', api);
  return { router, valid, cookieName: ADMIN_COOKIE };
}
