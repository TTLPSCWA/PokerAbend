// Hält jeden Set-Cookie-Header der Discord-Anmeldung und des Gastkontos Zeichen für Zeichen fest: Namen, Reihenfolge, Pfad, Laufzeit
// und Schutzangaben, über HTTP und hinter einem HTTPS-Proxy. Wer die Formatierung umbaut, darf hier nichts ändern müssen.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDiscord, GUILD, CLIENT, SECRET } from './discord-fake.js';
import { freePort } from './free-port.js';
import { tempDir } from './helpers/temp-dir.js';
import { inProcessServer } from './helpers/in-process-server.js';
import { discordBrowser } from './helpers/discord-browser.js';
import { createIdentity } from '../server/identity.js';

const PASSWORD = 'gruppe-passwort', USER = '100000000000000001';
let fake, port;

before(async () => {
  fake = await fakeDiscord();
  fake.user(USER, 'Mitglied Eins'); fake.members.add(USER);
  port = await freePort();
  await inProcessServer({
    PORT: String(port), PUBLIC_URL: `http://localhost:${port}`, DATA_DIR: tempDir('discord-cookies-'), SITE_PASSWORD: PASSWORD, TRUST_PROXY: '1',
    DISCORD_CLIENT_ID: CLIENT, DISCORD_CLIENT_SECRET: SECRET, DISCORD_GUILD_ID: GUILD, DISCORD_API_BASE: fake.base + '/api',
    DISCORD_AUTHORIZE_URL: fake.base + '/oauth2/authorize', DISCORD_RATE_MAX: '1000',
  });
});
after(() => fake?.server.close());

// Zufällige Werte durch * ersetzen, leere bleiben leer
const lines = (res) => res.headers.getSetCookie().map((c) => c.replace(/^(\w+)=[^;]+/, '$1=*'));

for (const https of [false, true]) {
  test(`Set-Cookie der Discord-Anmeldung über ${https ? 'HTTPS hinter dem Proxy' : 'HTTP'}`, async () => {
    const end = https ? '; Secure' : '', headers = https ? { 'x-forwarded-proto': 'https' } : {};
    const STATE = `pa_oauth=*; Path=/auth/discord; HttpOnly; SameSite=Lax; Max-Age=600${end}`;
    const STATE_END = `pa_oauth=; Path=/auth/discord; HttpOnly; SameSite=Lax; Max-Age=0${end}`;
    const SESSION = `pa_discord=*; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${end}`;
    const SESSION_END = `pa_discord=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${end}`;
    const GUEST = `pa_guest=*; Path=/; HttpOnly; SameSite=Lax; Max-Age=15552000${end}`;
    const b = discordBrowser(`http://localhost:${port}`, PASSWORD);
    const get = (path) => b.get(path, headers), post = (path) => b.post(path, {}, headers);
    const login = async () => {
      const start = await get('/auth/discord/login');
      assert.deepEqual(lines(start), [STATE]);
      const back = fake.authorize(start.headers.get('location'), { user: USER });
      const done = await get(back.pathname + back.search);
      assert.equal(done.headers.get('location'), '/');
      assert.deepEqual(lines(done), [STATE_END, SESSION, GUEST]);
      return b.jar.pa_discord;
    };
    const first = await login();
    assert.match(first, /^[\w-]{43}$/);
    assert.notEqual(await login(), first, 'neue Anmeldung, neues Token');
    assert.deepEqual(lines(await get('/auth/discord/callback?state=erfunden&code=x')), [STATE_END], 'ein falscher Rücksprung ändert die Sitzung nicht');
    assert.deepEqual(lines(await post('/auth/discord/logout')), [SESSION_END]);
    await login();
    assert.deepEqual(lines(await post('/auth/discord/logout-all')), [SESSION_END]);
    await login();
    assert.deepEqual(lines(await post('/auth/discord/unlink')), [SESSION_END]);
  });
}

test('Gast-Cookie: Wert kodiert, Laufzeit in ganzen Sekunden, Secure nur auf Wunsch', () => {
  const { cookie } = createIdentity({ secret: 'geheim' });
  assert.equal(cookie('a.1.b'), 'pa_guest=a.1.b; Path=/; HttpOnly; SameSite=Lax; Max-Age=15552000');
  assert.equal(cookie('a b;c', { secure: true, maxAgeDays: 0.00001 }), 'pa_guest=a%20b%3Bc; Path=/; HttpOnly; SameSite=Lax; Max-Age=1; Secure');
  assert.equal(cookie('', { maxAgeDays: 0 }), 'pa_guest=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
});
