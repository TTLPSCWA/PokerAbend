// Webserver + Echtzeit-Verbindung – die gemeinsame Plattform für alle Spiele: Login, Lobby, Raumcodes,
// Spielerverwaltung, Reconnect, Speichern, Verlauf und Sicherheit. Die Spiele selbst liegen in games/.
import './env.js'; // .env zuerst einlesen – alles danach liest process.env
import express from 'express';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { randomBytes, createHash } from 'node:crypto';
import { createRanked } from './ranked.js';
import { createRoundResults } from './round-results.js';
import { createSaveSchedule } from './save-schedule.js';
import { mountResultsAPI } from './results-api.js';
import { createRoomSwitch } from './room-switch.js';
import { createRoomViewAudit } from './room-view-audit.js';
import { createSocketAccess } from './socket-access.js';
import { assertOwnEvents, createSocketActionRegistrar } from './socket-actions.js';
import { fileURLToPath } from 'node:url';
import { GAMES, DEFAULT_GAME, SINGLEPLAYER_GAMES, gameEvents } from '../games/index.js';
import { createFeatures, parseSwitch } from './features.js';
import { GAME_IDS, gameMeta, siteCatalog, hostableGame, isGame, gameDisabled } from './game-catalog.js';
import { explain } from './refused.js';
import { createMemePackLibrary } from './meme-pack-library.js';
import { configureReviewedMemeCards } from '../games/meme-duell/room.js';
import { maintenance, assertNewRoundAllowed, createUpdateFlow } from './maintenance.js';
import { versionInfo, createAdminLog, createClientErrors, readClientError, createSystemSampler, changelogReleases } from './ops.js';
import { createAdmin } from './admin.js';
import { buildCatalog } from './admin-catalog.js';
import { assertNoPendingRestore, createDataBackup } from './backup.js';
import { createLobbyFeed, tableCard } from './lobby-feed.js';
import { createRoomStore, writeAccountRoomState } from './room-store.js';
import { CATEGORY_LABELS } from '../games/game-sort.js';
import { createAdminTools } from './admin-tools.js';
import { resolvedRoadmap } from '../games/roadmap.js';
import { loadPublicRoadmap, loadRoadmapBuildProof, publicRoadmap } from '../games/public-roadmap.js';
import { createPresence } from './presence.js';
import { createTicketAPI } from './ticket-api.js';
import { configureProgram, beginProgram, nextProgramStep, recordProgramResult, publicProgram, restoreProgram, programActive, programSeats, assertAllowedDuringProgram } from './party-program.js';
import { boardItem } from '../games/party-brett/index.js';
import { attachSurvival } from '../games/survival-abend/index.js';
import {
  COOKIE, loadSecret, createAuth, parseCookies, cookieHeader, limiter, bucket,
  securityHeaders, noStore, sameOrigin, clientIp, createProxyTrust, requestSecure, safeNext,
} from './security.js';
import { createCodes, normalize } from './codes.js';
import { createLeaderboard } from './leaderboard.js';
import { createAccountStore } from './account-store.js';
import { createIdentity, GUEST_COOKIE } from './identity.js';
import { createIdentityAPI } from './identity-api.js';
import { backupBeforeIdentityMigration } from './data-migration.js';
import { createDiscordAuth, discordConfig } from './auth-discord.js';
import { addBot, removeBot, setBotDifficulty, createBotRunner } from './bots.js';
import { roomOverview, roomSeatNumber, onlinePlayers } from './admin-rooms.js';
import { botMetadata } from '../games/bot-levels.js';
import { configureBoards, boardStore } from '../games/monopoly/boards.js';
import { themeAssets } from './theme-assets.js';
import { configurePrivateMonopoly } from './private-monopoly-theme.js';
import { createReviewStore } from './evening-reviews.js';
import { createPlanAPI } from './plan-api.js';
import { createAchievements } from './achievements.js';
import { createProfiles, createProfileAPI } from './profile.js';
import { createMeAPI } from './settings-api.js';
import { createIdleRuntime, isIdleRequest } from './idle/runtime.js';
import { idleGame } from './idle/catalog.js';
import { idleEngines } from './idle/registry.js';
import { variantOf, scoreKey, buildGameScoreInfo } from '../games/variants.js';
import { themeRegistry } from '../public/games/theme-worlds/registry.js';
import { msg, pair, spoken, word } from '../public/message.js';
// ART-W0: zentrale Themenwelten-Registry (enthält die Kartenwelten ART-T); nennt eine Welt ein unbekanntes Spiel, startet der Server nicht
themeRegistry().assertGames(Object.keys(GAMES));
const worldOf = (game, id) => themeRegistry().worldForGame(game, id); // ART-W3: inklusive Facetten (z. B. TW-09 für Würfel- und Brettspiele)

const __dirname = dirname(fileURLToPath(import.meta.url));
const restoreCheck = process.env.POKER_RESTORE_CHECK;
if (restoreCheck !== undefined && (restoreCheck !== '1' || !process.connected ||
    process.env.POKER_NO_DOTENV !== '1' || process.env.PORT !== '0' ||
    !process.env.DATA_DIR || !process.env.SITE_PASSWORD || !process.env.SESSION_SECRET)) {
  throw new Error('Ungültige Konfiguration für den lokalen Restore-Test');
}
const PORT = Number(process.env.PORT || 3000);
// Fail closed before opening/migrating any data when local preview was requested.
const privateMonopoly = configurePrivateMonopoly();
const DATA_DIR = process.env.DATA_DIR || join(__dirname, '..', 'data');
assertNoPendingRestore(DATA_DIR);
const idle = createIdleRuntime({
  dataDir: DATA_DIR, engines: idleEngines, keyring: process.env.IDLE_SAVE_KEYRING,
  accountMembers: (id) => accounts.members(id), persistAccounts: () => accounts.save({ flush: true }),
});
// V2-01: vor der ersten Nutzung des neuen Formats die vorhandenen Dateien einmalig sichern (nur kopieren)
try {
  const backup = backupBeforeIdentityMigration(DATA_DIR);
  if (backup.created) console.log(`Sicherung vor der Konto-Umstellung: ${backup.files.length} Datei(en) in backups/pre-v2-01`);
} catch (error) { console.error('Sicherung vor der Konto-Umstellung fehlgeschlagen:', error.message); }
configureBoards(DATA_DIR);
let reviews = null;
try { reviews = createReviewStore({ dir: DATA_DIR, games: GAMES, gameIdOf: (room, id) => publicPersonOf(room.players.get(id)?.accountId)?.gameId || null }); }
catch (error) { console.error('Abend-Rückblicke konnten nicht geladen werden:', error.message); }
function archiveReview(room, { stopped = false, restoring = false } = {}) {
  const p = room.partyProgram;
  if (!p?.results?.length) return;
  if (stopped && p.status !== 'done') { p.status = 'stopped'; p.endedAt ||= Date.now(); }
  // These feature formats persist their board/lives and results in the room.
  // The legacy placement-only review schema cannot represent their winner rules.
  if (['party-brett', 'survival-abend'].includes(p.config.mode)) return;
  try { reviews?.capture(room, { restoring }); } catch (error) { console.error('Abend-Rückblick konnte nicht gespeichert werden:', error.message); }
}
const roomStore = createRoomStore(DATA_DIR); // Dateien rooms.json und history-<CODE>.json (server/room-store.js)
const MAX_ROOMS = Number(process.env.MAX_ROOMS || 50);
const ROOM_TTL_MIN = 30; // Notbremse: Tische ohne Verbindung werden spätestens nach 30 Minuten geschlossen
const AWAY_MIN = Number(process.env.PLAYER_TIMEOUT_MIN || 5); // wer so lange offline ist, fliegt raus

const PUBLIC_DIR = join(__dirname, '..', 'public');
const SITE_PASSWORD = process.env.SITE_PASSWORD || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || ''; // eigener Zugang für /admin; leer = Admin-Seite aus
const VERSION = versionInfo();
// „Was ist neu“: Abschnitte aus CHANGELOG.md bis zur laufenden Version, einmal beim Start gelesen
const RELEASES = changelogReleases(VERSION.version);
const ROADMAP_BUILD_PROOF = loadRoadmapBuildProof();
const UPDATE_DEFAULT_MIN = Number(process.env.UPDATE_ANNOUNCE_MIN || 5); // Vorlauf bei Ankündigung per Signal (SIGUSR2)
const UPDATE_DRAIN_MAX_MIN = Number(process.env.UPDATE_DRAIN_MAX_MIN || 15); // so lange darf eine laufende Runde nach Fristende noch fertig werden
const TRUST_PROXY = createProxyTrust(
  ['1', 'true', 'yes'].includes(String(process.env.TRUST_PROXY || '').toLowerCase()),
  process.env.TRUST_PROXY_PEERS,
);
const MAX_CONN_PER_IP = Number(process.env.MAX_CONN_PER_IP || 30);

// Anmeldung: Seitenpasswort (SITE_PASSWORD), ohne Passwort offen (nur lokal zum Testen)
const MODE = SITE_PASSWORD ? 'password' : 'open';
const SECRET = loadSecret(DATA_DIR);
const auth = createAuth({ password: SITE_PASSWORD, secret: SECRET });
const accounts = createAccountStore(DATA_DIR, {
  onChange: () => save(), beforeMerge: idle.beforeMerge, beforeDelete: idle.beforeDelete,
});
idle.assertAccountHistory(accounts.loadedFromDisk);
// Feature-Flags (V2-10): .env (FEATURE_*, DISABLED_GAMES) und /admin → Funktionen; Standard: nichts ändert sich, nur die Kamera ist aus
const features = createFeatures({ dir: DATA_DIR, knownGames: GAME_IDS, gameMeta });
const discordOn = () => !!discord && features.enabled('discord');
const discordExclusive = parseSwitch(process.env.DISCORD_EXCLUSIVE_MODULES) === true;
const identity = createIdentity({ secret: SECRET });
const leaderboard = createLeaderboard(DATA_DIR, { journal: parseSwitch(process.env.LEADERBOARD_JOURNAL) === true }); // Bestenliste über alle Abende
if (leaderboard.recovered) console.log(`Bestenliste: ${leaderboard.recovered} Runden aus dem Journal des letzten Laufs übernommen`);
const achievements = createAchievements({ leaderboard, games: Object.values(GAMES), accounts });
// V2-07: Name, Avatar und öffentliche Game-ID eines Kontos für Tickets, Planungen und Rückblicke. Versteckte Konten zeigen keine Game-ID.
function publicPersonOf(accountId) {
  const a = accountId && accounts.get(accountId);
  return a ? { name: a.name, avatar: a.avatar, gameId: accounts.privacyOf(a.id).hidden ? undefined : a.gameId } : null;
}
const ticketAPI = createTicketAPI({ dir: DATA_DIR, games: Object.values(GAMES), secret: SECRET, adminPassword: process.env.TICKET_ADMIN_PASSWORD || '', secure: (req) => isSecure(req), trustProxy: TRUST_PROXY, personOf: publicPersonOf });
if (MODE === 'password') console.log('Anmeldung: Seitenpasswort');
else console.warn('⚠ Kein SITE_PASSWORD eingerichtet – jeder mit dem Link kommt auf die Seite. Nur lokal zum Testen!');

// Grenzen gegen Raten und Spam (pro IP)
const limits = {
  login: limiter({ windowMs: 15 * 60e3, max: 8 }),     // falsche Passwörter
  create: limiter({ windowMs: 10 * 60e3, max: Number(process.env.CREATE_LIMIT || 6) }), // neue Tische (Tests setzen CREATE_LIMIT höher)
  badCode: limiter({ windowMs: 10 * 60e3, max: 20 }),  // falsche Tisch-Codes
  newPlayer: limiter({ windowMs: 10 * 60e3, max: 15 }), // neue Namen
  newAccount: limiter({ windowMs: 10 * 60e3, max: Number(process.env.NEW_ACCOUNT_LIMIT || 30) }), // neue Gast-Konten (Seitenaufruf ohne Cookie) je Anschluss
};
const connections = new Map(); // IP → offene Verbindungen

const app = express();
if(privateMonopoly)app.use(privateMonopoly.guard);
app.disable('x-powered-by');
const isSecure = (req) => requestSecure(req, TRUST_PROXY);
app.use((req, res, next) => {
  const wasmWorker = (req.method === 'GET' || req.method === 'HEAD') && req.path === '/assets/3d/generated/physics-worker.js';
  securityHeaders(res, isSecure(req), { wasmWorker });
  next();
});
app.get('/health', (_req, res) => res.json({ ok: true, version: VERSION.version, commit: VERSION.short, uptime: Math.round(process.uptime()) }));

// SEC-SOCKET-01: Gruppen-Cookies, die per Logout abgemeldet wurden, gelten weder für HTTP noch für Sockets.
// Nur im Speicher bis zum nächsten Neustart: ein dauerhafter Widerruf braucht das Sitzungsregister aus SEC-SESSION-01.
const revokedGroupCookies = new Map(); // sha256(Cookie-Wert) → Ablauf des Cookies (ms)
const groupCookieRef = (raw) => createHash('sha256').update(raw).digest('hex');
function revokeGroupCookie(cookieHeaderValue) {
  const raw = parseCookies(cookieHeaderValue)[COOKIE];
  if (MODE !== 'password' || typeof raw !== 'string' || !auth.valid(raw)) return;
  const now = Date.now();
  for (const [ref, exp] of revokedGroupCookies) if (exp <= now) revokedGroupCookies.delete(ref);
  revokedGroupCookies.set(groupCookieRef(raw), Number(raw.split('.')[0]) || now);
}
const groupAccess = (cookieHeaderValue) => {
  const raw = parseCookies(cookieHeaderValue)[COOKIE];
  return auth.valid(raw) && !(typeof raw === 'string' && revokedGroupCookies.has(groupCookieRef(raw)));
};
const passwordOk = (req) => groupAccess(req.headers.cookie);
// Zugang: Gruppenpasswort-Cookie oder eine gültige Discord-Sitzung (nur mit DISCORD_GUILD_ID und Mitgliedschaft; nie Admin)
const hasAccess = (cookieHeader) => groupAccess(cookieHeader) || (discordOn() && !!discord.hasAccess(cookieHeader));
const loggedIn = (req) => hasAccess(req.headers.cookie);
let socketAccess = null; // SEC-SOCKET-01, wird nach dem Socket.IO-Server angelegt
const discord = createDiscordAuth({
  config: discordConfig(), secret: SECRET, dataDir: DATA_DIR, accounts, identity, accountOf: (cookieHeader) => accountOf(cookieHeader),
  // Jeder Widerruf einer Discord-Sitzung (Logout, überall abmelden, Austritt) prüft offene Sockets sofort neu
  siteAccess: (req) => MODE === 'open' || loggedIn(req), secure: (req) => isSecure(req), trustProxy: TRUST_PROXY, onChange: () => { save(); socketAccess?.sweepSoon(); },
  merge: (from, to) => {
    if (!accounts.merge(from, to)) return false;
    leaderboard.merge(from, to, accounts.get(to)?.name || ''); mergeAccounts(from, to); save();
    return true;
  },
});
if (discord) console.log(`Discord-Anmeldung: an${discord.config.guildId ? ' (Seitenzugang für berechtigte Mitglieder)' : ' (Identität nach Seitenzugang)'}`);
const DISCORD_ERRORS = {
  nomember: 'Du bist nicht Mitglied des Discord-Servers (oder dir fehlt die nötige Rolle). Nutze das Gruppenpasswort.',
  denied: 'Die Discord-Anmeldung wurde abgebrochen.',
  state: 'Die Discord-Anmeldung ist abgelaufen oder ungültig. Bitte versuche es noch einmal.',
  expired: 'Der Discord-Code ist abgelaufen. Bitte versuche es noch einmal.',
  failed: 'Die Discord-Anmeldung hat nicht geklappt. Du kannst das Gruppenpasswort nutzen.',
};
const escHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const loginTpl = readFileSync(join(__dirname, 'login.html'), 'utf8');
function renderLogin(res, status, error, next) {
  res.status(status).type('html').setHeader('Cache-Control', 'no-store');
  const n = safeNext(next);
  const button = discordOn() && discord.config.policyValid && discord.config.guildId ? `<div class="lobby-alt"><a class="btn btn-big" id="discord-login" href="/auth/discord/login?next=${escHtml(encodeURIComponent(n))}" data-i18n>Mit Discord anmelden</a></div>` : '';
  const message = spoken(error); // die Seite zeigt sie in ihrer Sprache, ohne Skript steht der deutsche Satz da
  res.send(loginTpl.replace('{{MESSAGE}}', () => (message.text ? escHtml(JSON.stringify(message)) : '')).replace('{{ERROR}}', () => escHtml(message.text)).replace('{{NEXT}}', escHtml(n)).replace('{{DISCORD}}', button));
}

// ---------- Anmelde-Routen ----------
app.get('/login', (req, res) => {
  if (MODE === 'open' || loggedIn(req)) return res.redirect(safeNext(req.query.next));
  renderLogin(res, 200, DISCORD_ERRORS[req.query.discord] || '', req.query.next);
});
app.post('/login', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
  if (MODE !== 'password') return res.redirect(303, '/');
  const ip = clientIp(req, TRUST_PROXY);
  const next = req.body?.next;
  if (limits.login.blocked(ip)) {
    const wait = limits.login.retryAfter(ip);
    res.setHeader('Retry-After', wait);
    return renderLogin(res, 429, wait > 60 ? msg`Zu viele Versuche. Probier es in ${Math.ceil(wait / 60)} Minuten nochmal.` : 'Zu viele Versuche. Probier es in einer Minute nochmal.', next);
  }
  if (!auth.checkPassword(req.body?.password)) {
    limits.login.hit(ip);
    return renderLogin(res, 401, 'Das Passwort stimmt nicht.', next);
  }
  limits.login.reset(ip);
  res.setHeader('Set-Cookie', cookieHeader(auth.issue(), { secure: isSecure(req) }));
  res.redirect(303, safeNext(next));
});

app.post('/logout', (req, res) => {
  res.setHeader('Set-Cookie', cookieHeader('', { secure: isSecure(req), maxAgeDays: 0 }));
  revokeGroupCookie(req.headers.cookie);
  if (discord) { discord.revokeCurrent(req.headers.cookie); discord.clearCookie(req, res); }
  ticketAPI.clearAdmin(req, res);
  // SEC-SOCKET-01: offene Verbindungen sofort sperren – alle mit ungültig gewordener Anmeldung und alle desselben Browsers
  // (Gastidentität). Andere Tabs können ältere, noch nicht widerrufene Cookie-Werte tragen, weil jeder Seitenaufruf das
  // Gruppen-Cookie neu ausstellt; nach dem Logout fehlt ihnen im Browser das Cookie für eine neue Verbindung.
  // Verknüpfte Geräte mit eigener gültiger Anmeldung verbinden sich über „auth-expired“ von selbst neu.
  const guest = accountOf(req.headers.cookie)?.id;
  if (guest) socketAccess?.revoke((socket) => socket.data.accountId === guest);
  socketAccess?.sweep();
  res.redirect(303, '/login');
});

// Discord: Anmelde- und Rückkehr-Routen müssen vor der Anmeldeprüfung liegen (eigene Prüfungen darin). Ohne Einrichtung: 404.
app.use('/auth/discord', (req, res, next) => (discordOn() ? discord.router(req, res, next) : res.status(404).type('text').send('Nicht gefunden · Not found')));

// Alles ab hier nur angemeldet. Offen bleibt nur, was die Login-Seite braucht.
// Manifest und Icons auch ohne Login – sonst kann das Handy die Seite nicht als App ablegen (sie verraten nichts)
const OPEN = new Set(['/style.css', '/login.js', '/i18n.js', '/i18n-en.js', '/fonts/bricolage.woff2', '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png', '/icons/apple-touch-icon.png']);
const isPage = (req) => req.method === 'GET' && (req.path === '/' || req.path === '/index.html');
app.use(function siteAccessGate(req, res, next) {
  if (MODE === 'open' || OPEN.has(req.path)) return next();
  if (loggedIn(req)) {
    // Bei jedem Seitenaufruf verlängern – wer regelmäßig spielt, muss nie neu eingeben
    if (isPage(req) && passwordOk(req)) res.setHeader('Set-Cookie', cookieHeader(auth.issue(), { secure: isSecure(req) }));
    return next();
  }
  if (idleEngines.length && isIdleRequest(req.path)) {
    return res.set('Cache-Control', 'no-store').status(401).json({ code: 'site-access-required', error: 'Bitte melde dich bei Spieleabend an.' });
  }
  if (req.method === 'GET' && !req.path.includes('.') && req.path !== '/me') {
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
  }
  res.status(401).json({ error: 'Nicht angemeldet' });
});
// Gast-Identität: signiertes Cookie mit der internen Konto-ID. Es entsteht beim Seitenaufruf (nicht bei Bildern oder Skripten,
// die parallel kommen) und wird bei jedem Besuch erneuert. Ohne gültiges Cookie gibt es keine Konto-ID – der Client kann keine behaupten.
const accountOf = (cookieHeader) => {
  const account = accounts.get(identity.verify(parseCookies(cookieHeader)[GUEST_COOKIE]));
  return account ? accounts.ensure(account.id) : null; // keep lastSeen without creating a missing account
};
app.use((req, res, next) => {
  // An Idle API request can use an existing account, never create one from an old cookie.
  const existingOnly = idleEngines.length && isIdleRequest(req.path);
  let account = existingOnly ? accounts.get(identity.verify(parseCookies(req.headers.cookie)[GUEST_COOKIE]))
    : accountOf(req.headers.cookie);
  const issues = isPage(req) || req.path.startsWith('/api/identity');
  if (!account && issues) {
    // Wer ohne Cookie immer wieder die Seite lädt, würde sonst unbegrenzt Konten anlegen
    if (!limits.newAccount.hit(clientIp(req, TRUST_PROXY))) return res.status(429).type('text').send('Zu viele neue Geräte von deinem Anschluss. Bitte versuche es in ein paar Minuten noch einmal.\nToo many new devices from your connection. Please try again in a few minutes.');
    account = accounts.ensure(accounts.newId());
  }
  if (account) {
    req.accountId = account.id;
    if (issues) res.append('Set-Cookie', identity.cookie(identity.issue(account.id), { secure: isSecure(req) }));
  }
  next();
});
// Allgemeines Anfrage-Limit für alle /api-Pfade je Anschluss: bremst Abgreifen und Dauerabfragen; die einzelnen Schnittstellen haben zusätzlich eigene, engere Grenzen
const apiLimit = limiter({ windowMs: 60e3, max: Number(process.env.API_LIMIT || 900) });
app.use('/api', (req, res, next) => {
  const ip = clientIp(req, TRUST_PROXY);
  if (apiLimit.hit(ip)) return next();
  res.setHeader('Retry-After', apiLimit.retryAfter(ip));
  res.status(429).json({ error: 'Zu viele Anfragen – bitte kurz warten' });
});
const idleRouter = idle.router(accounts, TRUST_PROXY);
// ADMIN-GAMES-02: ein ausgeblendetes Idle-Spiel ist auch serverseitig nicht erreichbar; gespeicherte Spielstände bleiben unberührt
if (idleRouter) app.use('/api/idle', function idleGameSwitch(req, res, next) {
  const id = req.path.split('/')[1];
  if (idleGame(id) && !features.gameEnabled(id)) return res.status(404).json({ code: 'game-disabled', ...explain(gameDisabled(id)) });
  next();
}, idleRouter);
function discordAccess(req) {
  const configured = discordOn() && discord.config.policyValid;
  const active = !!(configured && discord.sessionReference(req.headers.cookie, req.accountId));
  const code = discordExclusive && !active ? (configured ? 'discord-required' : 'discord-configuration') : null;
  return { required: discordExclusive, active, login: configured, code, viewer: accounts.get(req.accountId)?.gameId || null };
}
const competitionAllowed = (req) => !discordExclusive || discordAccess(req).active;
function requireDiscordModules(req, res, next) {
  if (!discordExclusive) return next();
  res.setHeader('Cache-Control', 'no-store');
  const { code } = discordAccess(req);
  if (!code) return next();
  const configuration = code === 'discord-configuration';
  res.status(configuration ? 503 : 403).json({
    code, error: configuration ? 'Der Discord-Zugang ist nicht richtig eingerichtet.' : 'Für diesen Bereich ist eine aktive Discord-Anmeldung erforderlich.',
  });
}
app.get('/api/discord-access', noStore, (req, res) => res.json(discordAccess(req)));
app.get('/me', noStore, (req, res) => res.json({
  mode: MODE, discord: { enabled: discordOn(), login: discordOn() && !!discord.config.guildId }, discordAccess: discordAccess(req),
  features: { ranked: features.enabled('ranked'), camera: features.enabled('camera') }, version: VERSION.version, commit: VERSION.short,
  ...siteCatalog(features, idle.availableGames()),
}));
app.get('/api/whats-new', noStore, (_req, res) => res.json({ version: VERSION.version, commit: VERSION.short, releases: RELEASES }));
// Admin-Seite: nur mit ADMIN_PASSWORD, eigener Cookie – das Gruppenpasswort gibt hier keinen Zugang
const adminLog = createAdminLog(DATA_DIR);
const clientErrors = createClientErrors();
const sampler = createSystemSampler();
let memePacks;
try {
  memePacks = createMemePackLibrary(DATA_DIR);
  configureReviewedMemeCards(memePacks.approved);
} catch {
  console.error('Die Meme-Paketdatei konnte nicht geladen werden. Die eingebauten Motive bleiben verfügbar.');
}
if (ADMIN_PASSWORD) {
  if (memePacks) {
    const refreshMemeCharts = () => memePacks.refresh().catch(() => adminLog.add('Abruf der Meme-Charts fehlgeschlagen'));
    void refreshMemeCharts();
    setInterval(refreshMemeCharts, 3600000).unref();
  }
  app.use('/admin', createAdmin({
    password: ADMIN_PASSWORD, secret: SECRET, dataDir: DATA_DIR, secure: isSecure, trustProxy: TRUST_PROXY, log: adminLog, errors: clientErrors,
    system: sampler, version: VERSION, rooms: () => adminRooms(), closeRoom: (code) => adminCloseRoom(code), online: () => adminOnline(),
    announce: (minutes, by) => updateFlow.announce(minutes, by), cancelUpdate: () => updateFlow.cancel(), features, memePacks,
    catalog: () => buildCatalog({ app, publicDir: PUBLIC_DIR, categories: Object.entries(CATEGORY_LABELS), mounts: [['/auth/discord', discord?.router]], openPaths: [...OPEN, '/login', '/logout', '/health'] }),
    removeBlockedSeat: adminRemoveBlockedSeat, tickets: ticketAPI.admin, tools: createAdminTools({ reviews, leaderboard, accounts, mergeAccounts, changed: () => { leaderboard.save(); save(); }, erase: eraseAccount, backup: (label) => { saveNow(); return createDataBackup(DATA_DIR, label); }, idleSaves: (id) => idle.accountStates(id)?.length || 0, gameIds: () => new Set([...Object.keys(GAMES), ...Object.keys(SINGLEPLAYER_GAMES)]),
      activeAccounts: () => { const out = new Set(); for (const room of rooms.values()) for (const p of room.players.values()) { const a = p.accountId && accounts.get(p.accountId); if (a) out.add(a.id); } return out; } }),
    claims: () => leaderboard.claims().map((c) => ({ key: c.key, name: c.name, by: c.by, gameId: accounts.get(c.claimedBy)?.gameId || '', claimedAt: c.claimedAt })),
    undoClaim: (key) => { const info = leaderboard.unclaim(key); if (!info) return null; save(); return { name: info.name, gameId: accounts.get(info.claimedBy)?.gameId || '' }; },
  }).router);
} else console.log('Admin-Seite aus (kein ADMIN_PASSWORD gesetzt)');
// ROADMAP-02: kuratierte Besucher-Roadmap (Whitelist-Projektion). Ohne redaktionelle Freigabe (approved) keine Einträge; /roadmap bleibt unverändert die bisherige Historie.
app.get('/api/roadmap', noStore, (_req, res) => res.json(publicRoadmap(loadPublicRoadmap(), VERSION, ROADMAP_BUILD_PROOF)));
app.get('/roadmap', noStore, (_req, res) => res.json(resolvedRoadmap()));
app.use('/api/tickets', requireDiscordModules, ticketAPI.router);
const planAPI = createPlanAPI({ dir: DATA_DIR, games: Object.values(GAMES), secret: SECRET, secure: isSecure, trustProxy: TRUST_PROXY, personOf: publicPersonOf });
app.use('/api/plans', requireDiscordModules, planAPI);
// Zwei Geräte werden eine Person: alles, was dem alten Konto gehörte, gehört danach dem Ziel
function mergeAccounts(from, to, { fromGameId, toGameId } = {}) {
  discord?.revokeAccount(from);
  ticketAPI.rebind(from, to); planAPI.rebind(from, to); boardStore().rebind(from, to);
  if (fromGameId && toGameId) { ticketAPI.rebindGameId(fromGameId, toGameId); planAPI.rebindGameId(fromGameId, toGameId); reviews?.rebindGameId(fromGameId, toGameId); }
  for (const room of rooms.values()) for (const p of room.players.values()) if (p.accountId === from) p.accountId = to;
  for (const s of io.sockets.sockets.values()) if (s.data.accountId === from) s.data.accountId = to;
  presence.changed();
}
app.use(['/api/identity/legacy', '/api/identity/claim'], requireDiscordModules);
app.use('/api/identity', createIdentityAPI({ identity, accounts, leaderboard, secure: isSecure, trustProxy: TRUST_PROXY, onMerge: mergeAccounts, onChange: () => save(), discordEnabled: discordOn, competitionAllowed }));
app.use('/api/me', createMeAPI({ accounts, leaderboard, achievements, games: Object.values(GAMES), erase: eraseAccount,
  exportIdle: idle.accountStates, secure: isSecure, trustProxy: TRUST_PROXY, onChange: () => save() }));
app.use('/api/profile', createProfileAPI({ profiles: createProfiles({ accounts, leaderboard, achievements, games: Object.values(GAMES) }),
  accounts, competitionAllowed, trustProxy: TRUST_PROXY, onChange: () => { presence.changed(); save(); } }));
app.use(['/api/evenings', '/api/leaderboard', '/api/ranked'], requireDiscordModules);
const GAME_INFO = buildGameScoreInfo(GAMES);
mountResultsAPI(app, { accounts, leaderboard, reviews, achievements, gameInfo: GAME_INFO, competitionAllowed });
// Monopoly-Theme-Bilder mit Hash im Namen: unveränderlich cachebar (nur dieser Pfad; alles andere bleibt wie bisher)
privateMonopoly?.mount(app);
app.use('/games/monopoly/themes', themeAssets(join(PUBLIC_DIR, 'games', 'monopoly', 'themes')));
app.use(express.static(PUBLIC_DIR, { extensions: ['html'] }));
app.use((_req, res) => res.status(404).send('Nicht gefunden · Not found'));

const http = createServer(app);
const io = new Server(http, {
  pingInterval: 10000,
  pingTimeout: 8000,
  maxHttpBufferSize: 16 * 1024, // keine großen Pakete
  allowRequest: (req, cb) => {
    if(privateMonopoly&&!privateMonopoly.allowRequest(req))return cb('Private lokale Vorschau',false);
    if (!sameOrigin(req)) return cb('Fremde Herkunft', false);
    const ip = clientIp(req, TRUST_PROXY);
    if ((connections.get(ip) || 0) >= MAX_CONN_PER_IP) return cb('Zu viele Verbindungen', false);
    if (!hasAccess(req.headers.cookie)) return cb('Nicht angemeldet', false);
    cb(null, true);
  },
});
// SEC-SOCKET-01: Der Handshake verleiht keine dauerhafte Berechtigung. Geprüft wird mit den Cookies der Verbindung
// bei jedem Paket und alle SOCKET_ACCESS_SWEEP_MS (Standard 60 s) auch für ruhige Verbindungen.
socketAccess = createSocketAccess({
  valid: (socket) => MODE === 'open' || hasAccess(socket.request.headers.cookie),
  sweepMs: Math.max(200, Number(process.env.SOCKET_ACCESS_SWEEP_MS) || 60_000),
});
socketAccess.start();

/** @type {Map<string, import('./base-room.js').BaseRoom>} */
const rooms = new Map();
const roomViewAudit = createRoomViewAudit();
const presence = createPresence({
  emit: (list) => io.to('lobby').emit('presence', list),
  visibleFor: (key) => !key.startsWith('#') || !!accounts.byGameId(key) && accounts.privacyOf(accounts.byGameId(key).id).showOnline,
  identityOf: (id) => accounts.get(io.sockets.sockets.get(id)?.data.accountId)?.gameId || `session:${id}`,
  location: (id) => {
    const socket = io.sockets.sockets.get(id);
    if (!socket) return null;
    const r = rooms.get(socket.data.code), p = r?.players.get(socket.data.playerId);
    if (p?.bot) return { bot: true };
    if (!p || p.kicked || p.socketId !== id) return { kind: 'home' };
    const info = r.lobbyInfo?.();
    const seated = r.seats ? r.seats.includes(p.id) : p.seat !== null && p.seat !== undefined;
    return { kind: !r.busy ? 'lobby' : seated ? 'playing' : 'watching', private: !!r.unlisted, code: r.code, game: r.game, gameName: GAMES[r.game].name,
      canJoin: !r.busy && !!info && info.seats.length < info.max };
  },
});
const bots = createBotRunner({ isCurrent: (r) => rooms.get(r.code) === r, notify: (r) => { broadcast(r); if (!r.busy || r.persistMidGame) save(); } });
setInterval(() => presence.changed(), 30000).unref(); // lease expiry also updates idle observers
const codes = createCodes(); // gemeinsam für alle Spiele
// V2-05: Konto-Daten löschen. Ergebnisse anderer bleiben anonymisiert; Tickets/Planungen/Bretter verlieren nur die Zuordnung zum Konto.
const DELETED_ACCOUNT = '0'.repeat(32);
function eraseAccount(accountId) {
  const gameId = accounts.get(accountId)?.gameId;
  const removed = accounts.deleteAccount(accountId);
  if (gameId) { ticketAPI.rebindGameId(gameId, null); planAPI.rebindGameId(gameId, null); reviews?.rebindGameId(gameId, null); }
  leaderboard.forgetAccounts(removed);
  for (const id of removed) { ticketAPI.rebind(id, DELETED_ACCOUNT); planAPI.rebind(id, DELETED_ACCOUNT); boardStore().rebind(id, DELETED_ACCOUNT); discord?.revokeAccount(id); }
  for (const room of rooms.values()) for (const p of room.players.values()) if (removed.includes(p.accountId)) p.accountId = null;
  for (const s of io.sockets.sockets.values()) if (removed.includes(s.data.accountId)) s.data.accountId = null;
  leaderboard.save(); presence.changed(); save();
}

// ---------- Speichern ----------
// Dateien: server/room-store.js. Hier bleibt, WAS gespeichert wird und wann.
const saving = createSaveSchedule({ write: writeState, onFailure(error) {
  console.error('Speichern fehlgeschlagen:', error.code || error.name);
  adminLog.add('Spielstand nicht vollständig gespeichert', 'Speichern wird erneut versucht oder muss beim Beenden geprüft werden.');
} });
const save = saving.soon, saveNow = saving.now;
// Bereits beendete Sitzplätze aus einem älteren Rundensnapshot sperren, bis der nächste Stand geschrieben ist.
const retiredSeatTokens = new WeakMap();
achievements.backfill();

function writeState() {
  writeAccountRoomState(accounts, roomStore, rooms.values(), (room) => {
    if (!room.busy || room.persistMidGame) return snapshotOf(room);
    if (!room.lastSnapshot) return null;
    // Sichtbarkeit und Kartenwelt dürfen sich auch während einer Runde ändern.
    const snapshot = { ...room.lastSnapshot, unlisted: !!room.unlisted, cardWorld: room.cardWorld || null };
    const retired = retiredSeatTokens.get(room);
    if (retired) snapshot.players = snapshot.players.map(player =>
      retired.has(player.id) ? { ...player, token: null } : player);
    return snapshot;
  });
  for (const room of rooms.values()) roomStore.writeHistory(room);
  leaderboard.save();
  discord?.save();
}

// Eine vorhandene Referenz bleibt bindend, auch wenn gerade kein Konto auflösbar ist.
function unresolvedSeatAccount(player) {
  return !!(player && !player.bot && player.accountId && !accounts.resolve(player.accountId));
}

function hasBlockedSeat(room) {
  return [...room.players.values()].some(player => !player.kicked && unresolvedSeatAccount(player));
}

function removeRoomPlayer(room, id, message) {
  const player = room.players.get(id);
  if (player && !player.kicked && unresolvedSeatAccount(player)) {
    player.token = null;
    // Bei nicht mitten in der Runde gespeicherten Spielen kann der ältere Snapshot noch den Sitz enthalten.
    const retired = retiredSeatTokens.get(room) || new Set();
    retired.add(id);
    retiredSeatTokens.set(room, retired);
  }
  room.remove(id, message);
}

function load() {
  const saved = roomStore.readSnapshots();
  if (!saved.ok) return false;
  try {
    for (const d of saved.list) {
      const game = GAMES[d.game || DEFAULT_GAME];
      if (!game) { console.error(`Raum ${d.code}: unbekanntes Spiel ${d.game}`); continue; }
      if (!codes.claim(d.code, game.id)) continue; // doppelter Code in der Datei: zweiten Raum nicht laden
      const r = game.restore(d, (kind, data) => onRoomChange(r, kind, data));
      r.game = game.id;
      r.unlisted = d.unlisted === true;
      r.cardWorld = worldOf(r.game, d.cardWorld)?.id || null; // ART-T1: nur Darstellung
      for (const [pid, accountId] of Object.entries(d.playerAccounts && typeof d.playerAccounts === 'object' ? d.playerAccounts : {})) {
        const player = r.players.get(pid);
        if (!player || player.bot || typeof accountId !== 'string' || !accountId) continue;
        player.accountId = accounts.resolve(accountId) || accountId;
        if (player.token === null) {
          r.remove(pid); // zurückgehaltener Snapshot eines kontrolliert entfernten Platzes
        } else if (unresolvedSeatAccount(player)) {
          player.accountBindingDetectedAt = Date.now();
          const seat = roomSeatNumber(r, player);
          adminLog.add('Kontobindung nicht auflösbar', `Raum ${r.code} · ${seat === null ? 'Zuschauerplatz' : 'Sitz ' + seat}`);
        }
      }
      r.openedAt = Date.now();
      r.partyProgram = restoreProgram(d.partyProgram);
      ranked.restore(r, d.rankedRound);
      attachSurvival(r);
      r.lastSnapshot = d;
      archiveReview(r, { restoring: true });
      const history = roomStore.readHistory(r.code);
      if (history) {
        try { r.loadHistory(history); r.say('Server neu gestartet – Host startet weiter'); }
        catch (e) { console.error(`Verlauf ${r.code} nicht lesbar:`, e.message); }
      }
      rooms.set(r.code, r);
    }
    if (saved.existed) console.log(`${rooms.size} Tisch(e) wiederhergestellt`);
    return true;
  } catch (e) {
    // Die nächste Speicherung ersetzt die Datei: vorher sichern, falls sie nur teilweise verwertbar war
    roomStore.preserveUnreadable(e);
    return false;
  }
}

// Meldungen eines Raums: mit data.to nur an diesen Spieler (z. B. Anstupsen), sonst alle neu zeichnen
function onRoomChange(room, kind, data) {
  if (kind === 'frame') { broadcastFrame(room); return; }
  if (kind === 'roundStart') {
    roomViewAudit.roundStarted(room);
    ranked.freeze(room, data?.ids);
    return;
  }
  if (kind === 'roundAbort') {
    roomViewAudit.roundAborted(room);
    ranked.abort(room);
    return;
  }
  if (kind === 'result') {
    // Brett- und Survival-Abende werten jedes Ergebnis selbst, auch wenn nach einem Neustart keine gewertete Runde läuft; sonst zählt nur das erste einer Runde
    const ownScoring = ['party-brett', 'survival-abend'].includes(room.partyProgram?.config.mode);
    if (ownScoring && recordProgramResult(room)) save();
    if (!roundResults.expected(room)) return;
    if (!ownScoring && recordProgramResult(room)) archiveReview(room);
    for (const { player, name, accountId, badges } of roundResults.record(room, data)) {
      const socket = io.sockets.sockets.get(player.socketId);
      if (!socket || (discordExclusive && (!accountId || accounts.resolve(socket.data.accountId) !== accountId))) continue;
      socket.emit('achievements', { names: badges.map((badge) => badge.title), m: badges.map((badge) => badge.m?.title ?? null), name });
    }
    save();
    return;
  }
  if (data?.to) {
    const p = room.players.get(data.to);
    const { to, ...rest } = data;
    if (p?.socketId) io.to(p.socketId).emit(kind, rest);
    return;
  }
  if (kind === 'handDone') save();
  broadcast(room);
}

// ---------- Ranked-Wertung (V2-03): Logik in server/ranked.js ----------
const ranked = createRanked({ accounts, leaderboard, unresolvedSeatAccount, enabled: () => features.enabled('ranked'),
  sessionOf: (player) => io.sockets.sockets.get(player.socketId)?.data.discordSession || null,
  sessionValid: (reference, accountId) => discordOn() && discord.sessionValid(reference, accountId),
  lowWins: (room) => GAME_INFO[scoreKey(room.game, room.variant || 'classic')]?.lowWins, newId: () => randomBytes(8).toString('hex') });
const roundResults = createRoundResults({ accounts, leaderboard, ranked, achievements, unresolvedSeatAccount });
// Stand eines Tischs zum Speichern. playerAccounts: welcher Spieler zu welchem Konto gehört (nur Menschen), damit die Bindung einen Neustart überlebt
const snapshotOf = (room) => {
  const snapshot = room.snapshot();
  const playerAccounts = Object.fromEntries(snapshot.players.flatMap(({ id }) => {
    const player = room.players.get(id);
    return player?.accountId && !player.bot ? [[id, player.accountId]] : [];
  }));
  return { ...snapshot, game: room.game, code: room.code, unlisted: !!room.unlisted, cardWorld: room.cardWorld || null,
    playerAccounts, rankedRound: ranked.snapshot(room), ...(room.partyProgram ? { partyProgram: room.partyProgram } : {}) };
};

function broadcastFrame(room) {
  if (!room.frame || rooms.get(room.code) !== room) return;
  const frame = room.personalFrames ? null : room.frame();
  for (const p of room.players.values()) if (p.socketId && !p.kicked) io.to(p.socketId).emit('arena', room.personalFrames ? room.frame(p.id) : frame);
}

// ---------- Spiel wechseln und Stationen des Abendprogramms: server/room-switch.js ----------
const { switchRoom, startProgramStep } = createRoomSwitch({ rooms, codes, bots, onChange: onRoomChange, worldOf, snapshotOf, archive: archiveReview, save });

// ---------- Hilfen ----------
/** Nur für den Testserver der Browser-Tests, bevor sich jemand verbindet */
export const enableRoomViewAuditForTests = () => roomViewAudit.enable();

function broadcast(room) {
  presence.changed();
  bots.sync(room);
  const auditStamp = roomViewAudit.broadcast(room);
  // Für alle am Tisch gleich: einmal je Rundruf ermitteln, nicht je Empfänger
  const shared = {
    game: room.game, bots: [...room.players.values()].filter((p) => p.bot && !p.kicked).map((p) => botMetadata(room, p)), ranked: ranked.state(room),
    unlisted: !!room.unlisted, cardWorld: room.cardWorld || null, ...(room.partyProgram ? { partyProgram: publicProgram(room) } : {}),
  };
  for (const p of room.players.values()) {
    if (!p.socketId) continue;
    const view = room.view(p.id);
    io.to(p.socketId).emit('state', { ...view, ...auditStamp(p, view), ...shared });
  }
  scheduleLobby();
}

// ---------- Offene Tische (Startseite): server/lobby-feed.js ----------
const lobbyFeed = createLobbyFeed({ rooms, games: GAMES, accounts, emit: (list) => io.to('lobby').emit('lobby', list) });
const lobbyList = lobbyFeed.list, scheduleLobby = lobbyFeed.schedule;

function getRoom(code) {
  const r = rooms.get(normalize(code));
  if (!r) throw new Error('Diesen Tisch gibt es nicht (mehr). Prüf den Code.');
  return r;
}

// Spieler gilt als offline (Verbindungsabbruch oder „Platz behalten“): Zug-Timer verkürzt sich, Host-Rolle wandert nach 30 s weiter
function goOffline(room, p, message) {
  p.connected = false;
  p.socketId = null;
  p.offlineSince = Date.now();
  room.say(message);
  room.afterChange();
  broadcast(room);
  if (room.hostId === p.id) {
    setTimeout(() => {
      if (room.hostId === p.id && !p.connected) { room.transferHost(); broadcast(room); }
    }, 30000).unref();
  }
}
// Die Verbindung gehört danach zu keinem Tisch mehr (Startseite, Raum verlassen)
function detach(socket, room) {
  socket.leave(room.code);
  socket.data.code = null;
  socket.data.playerId = null;
  presence.changed();
}
// Raum endgültig schließen: Timer und Bots stoppen, Code frei, Verlauf und Stand weg. Die Bestenliste bleibt (wird beim Rundenende geschrieben).
function closeRoom(room) {
  archiveReview(room, { stopped: true });
  bots.stop(room);
  room.dispose();
  rooms.delete(room.code);
  codes.release(room.code);
  roomStore.dropHistory(room.code);
  scheduleLobby();
  presence.changed();
  save();
}
// Alle am Tisch landen mit einer Meldung auf der Startseite
function sendHome(room, text) {
  for (const sid of [...(io.sockets.adapter.rooms.get(room.code) || [])]) {
    const s = io.sockets.sockets.get(sid);
    if (!s) continue;
    s.emit('closed', spoken(text));
    s.leave(room.code);
    s.data.code = null; s.data.playerId = null;
  }
}
const humansIn = (room) => [...room.players.values()].filter((p) => !p.bot && !p.kicked);

// Spieler an das Konto der Verbindung binden (nur Menschen; Bots haben nie ein Konto)
function bindAccount(socket, player) {
  const account = accounts.get(socket.data.accountId);
  if (!account || player.bot || player.accountId) return;
  player.accountId = account.id;
  accounts.touch(account.id, { name: player.name, avatar: player.avatar });
}
function attach(socket, room, player) {
  // Wer ohne „Platz behalten“ an einen anderen Tisch geht, gibt den alten frei. Sonst säße er dort für immer, und der Tisch schlösse nie.
  const before = rooms.get(socket.data.code), left = before?.players.get(socket.data.playerId);
  if (before && left !== player) {
    detach(socket, before);
    if (left?.socketId === socket.id) goOffline(before, left, msg`${left.name} ist offline`);
  }
  if (player.socketId && player.socketId !== socket.id) {
    // Zweiter Tab: nur die neueste Verbindung darf spielen
    io.to(player.socketId).emit('replaced');
    io.sockets.sockets.get(player.socketId)?.disconnect(true);
  }
  player.socketId = socket.id;
  player.connected = true;
  ranked.reconnect(room, player, socket.data.discordSession);
  socket.data.code = room.code;
  socket.data.playerId = player.id;
  socket.join(room.code);
}

// Ein Abendprogramm mit einem inzwischen ausgeschalteten Spiel startet nicht (und läuft nicht weiter), bis die Liste geändert oder das Spiel wieder an ist
const assertProgramGamesEnabled = (room) => { for (const { game } of room.partyProgram?.config?.entries || []) if (!features.gameEnabled(game)) throw gameDisabled(game); };
const REACTIONS = ['👍', '😂', '😮', '😬', '🔥', '🙈', 'GG', 'Nice Hand', 'Glück gehabt', 'Respekt']; // kleine Reaktionen am Tisch

// ---------- Socket-Ereignisse ----------
io.on('connection', (socket) => {
  // Zuerst: Zugang je Paket prüfen (gilt auch für history, clientError, react und alle Spielereignisse)
  socketAccess.attach(socket);
  const ip = clientIp(socket.request, TRUST_PROXY);
  // Version und laufende Update-Ankündigung gleich beim Verbinden (auch nach einem Neustart)
  socket.emit('version', { version: VERSION.version, commit: VERSION.short });
  // Konto aus dem signierten Cookie der Verbindung; Clients ohne Cookie (z. B. Skripte) haben keins und spielen wie früher
  socket.data.accountId = accountOf(socket.request.headers.cookie)?.id || null;
  socket.data.discordSession = discordOn() ? discord.sessionReference(socket.request.headers.cookie, socket.data.accountId) : null;
  if (maintenance.active) socket.emit('maintenance', maintenance.state());
  connections.set(ip, (connections.get(ip) || 0) + 1);
  socket.on('disconnect', () => {
    presence.disconnect(socket.id);
    const n = (connections.get(ip) || 1) - 1;
    if (n <= 0) connections.delete(ip); else connections.set(ip, n);
  });

  // Event-Flut bremsen: kurz 40 Nachrichten, dauerhaft 8 pro Sekunde
  const allow = bucket({ capacity: 40, perSecond: 8 });
  let strikes = 0;
  socket.use((packet, next) => {
    if (allow()) return next();
    const cb = packet[packet.length - 1];
    if (typeof cb === 'function') cb({ ok: false, error: 'Langsam – zu viele Anfragen' });
    if (++strikes > 100) socket.disconnect(true);
    next(new Error('rate'));
  });
  socket.on('error', () => { /* abgelehnte Pakete – nichts zu tun */ });

  const on = createSocketActionRegistrar(socket, { rooms, games: GAMES, broadcast, save });

  on('create', ({ game: gameId = DEFAULT_GAME, name, avatar, settings, unlisted, variant }) => {
    const game = hostableGame(gameId, features);
    if (rooms.size >= MAX_ROOMS) throw new Error('Gerade sind zu viele Tische offen');
    if (!limits.create.hit(ip)) throw new Error('Du hast gerade sehr viele Tische erstellt. Warte ein paar Minuten.');
    const cfg = settings && typeof settings === 'object' && !Array.isArray(settings) ? settings : {};
    const code = codes.take(game.id);
    let room, p;
    try {
      room = game.create(code, variant ? { ...cfg, variant } : cfg, (kind, data) => onRoomChange(room, kind, data));
      room.game = game.id;
      room.unlisted = unlisted === true;
      p = room.addPlayer(name, avatar);
      bindAccount(socket, p);
    } catch (e) { codes.release(code); throw e; }
    room.openedAt = Date.now();
    rooms.set(code, room);
    attach(socket, room, p);
    return { room, reply: { code, token: p.token, game: game.id } };
  }, { needRoom: false });

  on('join', ({ code, name, avatar, token }) => {
    if (limits.badCode.blocked(ip)) throw new Error('Zu viele falsche Codes. Warte ein paar Minuten.');
    let room;
    try { room = getRoom(code); } catch (e) { limits.badCode.hit(ip); throw e; }
    // Wiedererkennung über das Token aus dem Browser (localStorage) – und über die Konto-ID, wenn das Token fehlt (z. B. zweites Gerät).
    // Gehört der Platz zu einem anderen Konto, gilt das Token nicht: kein fremder Platz.
    let p = typeof token === 'string' && token ? room.byToken(token) : null;
    if (p?.bot) throw new Error('Computer-Mitspieler haben keinen Browser-Zugang');
    if (unresolvedSeatAccount(p)) throw new Error('Dieser Platz kann momentan nicht wiederaufgenommen werden.');
    if (p?.accountId && socket.data.accountId && p.accountId !== socket.data.accountId) p = null;
    if (!p && socket.data.accountId) p = [...room.players.values()].find((x) => !x.bot && !x.kicked && x.accountId === socket.data.accountId) || null;
    if (p) {
      if (!p.accountId) bindAccount(socket, p); // Platz aus der Zeit vor den Konten: jetzt binden
      if (!p.connected) room.say(msg`${p.name} ist wieder online`);
    } else {
      if (limits.newPlayer.blocked(ip)) throw new Error('Zu viele neue Namen von deinem Anschluss. Warte ein paar Minuten.');
      p = room.addPlayer(name, avatar);
      bindAccount(socket, p);
      limits.newPlayer.hit(ip);
    }
    attach(socket, room, p);
    return { room, reply: { code: room.code, token: p.token, game: room.game } };
  }, { needRoom: false });

  // Startseite: Liste der offenen Tische abonnieren (Antwort = aktueller Stand, danach kommen Änderungen als „lobby“)
  on('lobby', ({ off }) => {
    if (off) { socket.leave('lobby'); return {}; }
    socket.join('lobby');
    return { reply: { tables: lobbyList(), presence: presence.snapshot() } };
  }, { needRoom: false });

  on('presence', (data) => {
    const account = accounts.get(socket.data.accountId);
    // V2-05: „Online zeigen“ ist eine Freigabe des Kontos und gilt serverseitig, nicht nur im Browser
    const shown = !account || accounts.privacyOf(account.id).showOnline;
    const accepted = presence.update(socket.id, shown ? data : { ...data, visible: false }, account?.gameId || `session:${socket.id}`);
    if (accepted && account) accounts.touch(account.id, data);
    return { reply: { accepted } };
  }, { needRoom: false });

  // Startseite „Weiterspielen“: gibt es meinen Tisch noch? Nur mit gültigem Token, zeigt dasselbe wie die Liste
  on('peek', ({ code, token }) => {
    const room = rooms.get(String(code || '').toUpperCase());
    const p = room && typeof token === 'string' && token ? room.byToken(token) : null;
    if (!p || p.bot || p.kicked || unresolvedSeatAccount(p)) return { reply: { found: false } };
    const card = tableCard(room, GAMES);
    return { reply: card ? { found: true, ...card } : { found: false } };
  }, { needRoom: false });

  // Host: Tisch privat machen (nicht in der Liste der offenen Tische)
  on('unlisted', ({ value }, room, p) => { room.requireHost(p.id); room.unlisted = !!value; archiveReview(room); save(); });

  // ART-T1: Host wählt die Kartenwelt (nur Darstellung, für alle am Tisch, auch mitten in der Runde)
  on('setCardWorld', ({ world }, room, p) => {
    room.requireHost(p.id);
    // ART-W0: dasselbe Ereignis wählt jede Themenwelt; die Registry prüft Spiel und Freigabe, unbekannte IDs werden abgelehnt
    const label = (kind) => word(kind === 'card' || !kind ? 'Kartenwelt' : 'Themenwelt');
    if (world === '' || world === null || world === undefined) { if (room.cardWorld) room.say(msg`${label(themeRegistry().worldForGame(room.game, room.cardWorld)?.kind)}: Standard`); room.cardWorld = null; save(); return; }
    const w = worldOf(room.game, world);
    if (!w) throw new Error('Diese Kartenwelt gibt es für dieses Spiel nicht');
    if (room.cardWorld !== w.id) room.say(msg`${label(w.kind)}: ${pair(w.name.de, w.name.en)}`);
    room.cardWorld = w.id; save();
  });

  on('gamePause', ({ paused }, room, p) => { room.setGamePaused(p.id, paused); });

  // Ereignisse der Spiele: jedes Spiel bekommt nur seine eigenen
  for (const event of gameEvents()) {
    on(event, (d, room, p) => {
      if (NEW_ROUND_EVENTS.includes(event)) assertNewRoundAllowed(); // Update angekündigt
      const program = room.partyProgram;
      if (event === 'start' && (program?.status === 'ready' || programActive(room))) {
        const next = program.status === 'ready' ? beginProgram(room, p.id) : nextProgramStep(room, p.id);
        return { room: startProgramStep(room, p.id, next) };
      }
      assertAllowedDuringProgram(room, event, p.id);
      const fn = GAMES[room.game]?.events[event];
      if (!fn) throw new Error('Das gibt es in diesem Spiel nicht');
      return fn(room, p, d && typeof d === 'object' ? d : {});
    });
  }

  // Für alle Spiele gleich: Spiel wechseln (nur zwischen zwei Runden)
  on('switchGame', ({ game: gameId }, room, p) => {
    room.requireHost(p.id);
    if (programActive(room)) throw new Error('Nutze „Nächstes Programm-Spiel“ oder beende zuerst das Abendprogramm');
    const game = hostableGame(gameId, features);
    if (game.id === room.game) throw new Error('Das wird hier schon gespielt');
    if (room.busy) throw new Error('Wechseln geht erst, wenn die Runde vorbei ist');
    return { room: switchRoom(room, game) };
  });

  // SEC-DISCORD-UI-01: Abendprogramm planen gehört zu den Discord-Modulen; bei aktiver Exklusivität prüft jeder Aufruf die aktuelle Sitzung neu.
  on('programSave', (data, room, p) => {
    if (discordExclusive && !(discordOn() && discord.config.policyValid && discord.sessionReference(socket.request.headers.cookie, socket.data.accountId))) throw new Error('Für die Abendplanung ist eine aktive Discord-Anmeldung erforderlich.');
    configureProgram(room, p.id, data);
  });
  on('programBoardItem', (data, room, p) => boardItem(room, p.id, data));
  on('setVariant', ({ variant }, room, p) => {
    room.requireHost(p.id);
    if (room.busy || programActive(room)) throw new Error('Variantenwechsel nur zwischen Partien und außerhalb eines laufenden Programms');
    const v = variantOf(room.game, variant), seated = programSeats(room);
    if (seated.length > (v.maxPlayers || GAMES[room.game].maxPlayers)) throw new Error('Für diese Variante sitzen zu viele Spieler am Tisch');
    return { room: switchRoom(room, GAMES[room.game], { variant, ...(room.game === 'monopoly' && variant !== 'junior' ? { board: room.settings.board || 'default', theme: room.settings.theme || 'modern' } : {}) }) };
  });
  on('programStart', (_data, room, p) => (assertNewRoundAllowed(), assertProgramGamesEnabled(room), { room: startProgramStep(room, p.id, beginProgram(room, p.id)) }));
  on('programNext', (_data, room, p) => (assertNewRoundAllowed(), assertProgramGamesEnabled(room), { room: startProgramStep(room, p.id, nextProgramStep(room, p.id)) }));
  on('programStop', (_data, room, p) => {
    room.requireHost(p.id);
    if (room.busy) throw new Error('Beende oder brich zuerst die laufende Partie ab');
    if (room.partyProgram) { room.partyProgram.status = 'stopped'; room.partyProgram.endedAt ||= Date.now(); archiveReview(room); room.say('Abendprogramm beendet; die bisherige Gesamtwertung bleibt sichtbar', 'summary'); }
  });

  // Für alle Spiele gleich: Host-Rechte
  // Zur Startseite, Platz behalten: wie ein Verbindungsabbruch (Zug-Timer, Pause), der Tisch bleibt unter „Weiterspielen“.
  // Zurück an den Tisch geht mit dem Token (join).
  on('park', (_d, room, p) => {
    detach(socket, room);
    goOffline(room, p, msg`${p.name} ist kurz auf der Startseite`);
    return { closed: true }; // goOffline hat schon neu gezeichnet
  });

  // Tisch endgültig verlassen: aus der Runde aussteigen (wie Aufstehen), Host-Rolle weitergeben, Ergebnisse bleiben in der Bestenliste.
  // Sind danach alle anderen offline oder weg, schließt der Raum sofort.
  on('leave', (_d, room, p) => {
    room.remove(p.id, msg`${p.name} hat den Tisch verlassen`);
    detach(socket, room);
    if (!humansIn(room).some((h) => h.connected) && !hasBlockedSeat(room)) { closeRoom(room); return { closed: true }; }
    return {};
  });

  // Host: laufende Runde ohne Wertung abbrechen (Einsätze zurück)
  on('abortRound', (_d, room, p) => { room.abortRound(p.id); if (room.gamePaused) room.setGamePaused(p.id, false); });

  // Host: Tisch schließen. Alle landen auf der Startseite, der Raum ist weg und der Code frei. Ergebnisse stehen schon in der Bestenliste.
  on('closeTable', (_d, room, p) => {
    room.requireHost(p.id);
    sendHome(room, 'Der Host hat den Tisch geschlossen');
    closeRoom(room);
    return { closed: true };
  }, { needRoom: true });

  on('kick', ({ id }, room, p) => {
    room.requireHost(p.id);
    if (id === p.id) throw new Error('Du kannst dich nicht selbst entfernen');
    const target = room.players.get(id), socket = io.sockets.sockets.get(target?.socketId);
    removeRoomPlayer(room, id);
    if (!socket || room.players.has(id) && !target.kicked) return;
    // Sofort weg, auch wenn das Spiel ihn noch bis zum Ende der Runde oder der Pause mitführt. Bliebe die Verbindung am Tisch,
    // sähe er danach ein stehendes Bild, und schlösse der Host den Tisch, flöge er aus dem nächsten.
    socket.emit('kicked'); detach(socket, room);
    target.socketId = null; target.connected = false;
  });
  on('makeHost', ({ id }, room, p) => { room.requireHost(p.id); const t = room.players.get(id); if (!t || t.bot) throw new Error('Ein Mensch muss Host bleiben'); room.hostId = id; room.say(msg`${t.name} ist jetzt Host`); });
  on('addBot', ({difficulty='medium'}, room, p) => { if (programActive(room)) throw new Error('Während des Programms bleiben die Mitspieler fest'); addBot(room, p.id, difficulty); });
  on('setBotDifficulty', ({id,difficulty},room,p)=>{if(programActive(room))throw new Error('Beende zuerst das Abendprogramm');setBotDifficulty(room,p.id,id,difficulty);});
  on('removeBot', ({ id }, room, p) => { if (programActive(room)) throw new Error('Beende zuerst das Abendprogramm'); removeBot(room, p.id, id); });

  // Ganzer Verlauf auf Anfrage (nicht in jedem Update – der kann lang werden). Ohne Neuzeichnen für alle.
  socket.on('history', (data, cb) => {
    if (typeof cb !== 'function') return;
    const room = rooms.get(socket.data.code);
    if (!room?.players.get(socket.data.playerId)) return cb({ ok: false, error: 'Du bist an keinem Tisch' });
    cb({ ok: true, entries: room.historyAfter(data?.after), seq: room.logSeq });
  });

  // Fehler aus dem Browser: höchstens 10 pro Minute und Verbindung, Text gekürzt, ohne Namen
  let errorTimes = [];
  socket.on('clientError', (data) => {
    const now = Date.now(), room = rooms.get(socket.data.code);
    errorTimes = errorTimes.filter((t) => now - t < 60000);
    if (errorTimes.length >= 10) return;
    const error = readClientError(data, { game: room?.game, names: room ? [...room.players.values()].map((player) => player.name) : [], isGame });
    if (!error) return;
    errorTimes.push(now);
    clientErrors.record(error);
  });

  let lastReaction = 0;
  socket.on('react', (data) => {
    const text = data?.text;
    const room = rooms.get(socket.data.code);
    const p = room?.players.get(socket.data.playerId);
    if (!p || !REACTIONS.includes(text) || Date.now() - lastReaction < 1500) return;
    lastReaction = Date.now();
    io.to(room.code).emit('reaction', { id: p.id, seat: p.seat, text });
    room.react(p.id, text);
    broadcast(room);
  });

  socket.on('disconnect', () => {
    const room = rooms.get(socket.data.code);
    const p = room?.players.get(socket.data.playerId);
    if (!p || p.socketId !== socket.id) return;
    goOffline(room, p, msg`${p.name} ist offline`);
  });
});

// Weggebliebene Spieler entfernen, verlassene Tische löschen
setInterval(() => {
  let changed = false;
  for (const r of rooms.values()) {
    if (!r.gamePaused && r.dropAway(AWAY_MIN * 60000, Date.now(), unresolvedSeatAccount)) { r.afterChange(); broadcast(r); changed = true; }
    const anyone = [...r.players.values()].some((p) => p.connected && !p.bot);
    if (!anyone && !hasBlockedSeat(r) && (r.abandoned || Date.now() - r.lastActivity > ROOM_TTL_MIN * 60000)) {
      closeRoom(r); changed = true;
    }
  }
  if (changed) save();
}, Math.max(500, Math.min(30000, (AWAY_MIN * 60000) / 4))).unref();

// Ein Fehler in einem Handler soll nicht alle laufenden Tische mitreißen
process.on('uncaughtException', (e) => console.error('Unerwarteter Fehler:', e));
process.on('unhandledRejection', (e) => console.error('Unerwarteter Fehler:', e));

// Ereignisse, mit denen eine neue Runde beginnt – während einer Update-Ankündigung gesperrt
const NEW_ROUND_EVENTS = ['start', 'nextHand'];

assertOwnEvents(GAMES);
if (load()) roomStore.removeOrphans((code) => rooms.has(code)); // nach einem Lesefehler bleiben alle Verlaufsdateien liegen
http.listen(PORT, restoreCheck ? '127.0.0.1' : privateMonopoly?.host, () => {
  console.log(`Spieleabend läuft auf http://localhost:${http.address().port}${privateMonopoly ? ' (private lokale Theme-Vorschau)' : ''}`);
});

// ---------- Admin-Hilfen ----------
const adminRooms = () => roomOverview(rooms, GAMES, Date.now(), unresolvedSeatAccount);
function adminRemoveBlockedSeat(code, id) {
  const room = rooms.get(code);
  const player = room?.players.get(id);
  if (!player || player.kicked || !unresolvedSeatAccount(player)) return null;
  const seat = roomSeatNumber(room, player);
  removeRoomPlayer(room, id);
  room.afterChange();
  broadcast(room);
  save();
  return { seat };
}
const adminOnline = () => ({ connections: io.of('/').sockets.size, players: onlinePlayers(rooms) });
function adminCloseRoom(code) {
  const room = rooms.get(code);
  if (!room) return null;
  const info = { code: room.code, gameName: GAMES[room.game]?.name || room.game, humans: humansIn(room).length };
  sendHome(room, 'Der Admin hat den Tisch geschlossen');
  closeRoom(room);
  return info;
}

// ---------- Update-Ankündigung und sauberes Beenden ----------
const updateFlow = createUpdateFlow({
  rooms,
  drainMs: UPDATE_DRAIN_MAX_MIN * 60000,
  publish: (state) => io.emit('maintenance', state),
  ready: (reason) => { adminLog.add('Update: Server beendet', reason); shutdown('update'); },
});
setInterval(() => { if (!shuttingDown) updateFlow.check(); }, 2000).unref();

let shuttingDown = false;
// Alles speichern, allen Verbindungen Bescheid geben, dann beenden. Die Browser verbinden sich nach dem Neustart selbst neu.
function shutdown(reason) {
  if (shuttingDown) return;
  shuttingDown = true;
  saving.close();
  console.log(`Server wird beendet (${reason})`);
  let exitCode = 0;
  try { saveNow(); }
  catch { exitCode = 1; }
  try { leaderboard.close(); }
  catch (error) { console.error('Bestenliste nicht vollständig geschrieben:', error.message); exitCode = 1; }
  io.emit('restarting', { text: 'Server startet neu – gleich wieder da' });
  setTimeout(() => process.exit(exitCode), 400);
}

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => shutdown(sig));
// Update per Signal ankündigen (docker kill -s USR2 <container>): Standard-Vorlauf UPDATE_ANNOUNCE_MIN
if (process.platform !== 'win32') {
  process.on('SIGUSR2', () => {
    try { updateFlow.announce(UPDATE_DEFAULT_MIN, 'signal'); adminLog.add('Update angekündigt', `per Signal, in ${UPDATE_DEFAULT_MIN} Minuten`); }
    catch (e) { console.error('Update-Ankündigung per Signal:', e.message); }
  });
}

export { app, http, rooms, codes };
