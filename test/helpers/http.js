// T-02: gemeinsamer „Browser“ für HTTP-Tests. Ersetzt die in vielen Testdateien kopierten browser()/visitor()/client()-Cookie-Töpfe.
// - jar: Cookie-Topf { name: wert }, Werte genau so, wie der Server sie setzt (URL-codiert). Direkt les- und setzbar,
//   z. B. um gefälschte, gestohlene oder übernommene Cookies zu prüfen.
// - Set-Cookie jeder Antwort wird übernommen; Max-Age=0 oder ein leerer Wert löschen das Cookie (wie im Browser).
// - Weiterleitungen werden nie verfolgt (redirect: 'manual'), damit Tests Status und Location selbst prüfen.
import { readFileSync, watch } from 'node:fs';
import { join } from 'node:path';

// Kopfzeilen zusammenführen: spätere Werte ersetzen frühere (Groß/Klein egal), null/undefined entfernt einen Kopf
function headersOf(...sources) {
  const out = new Headers();
  for (const source of sources) for (const [key, value] of Object.entries(source || {})) { if (value == null) out.delete(key); else out.set(key, value); }
  return out;
}

// urlOf: Basis-URL oder Funktion, die sie liefert (z. B. nach Server-Neustart); cookies: Anfangsinhalt des Topfs (wird kopiert);
// headers: Kopfzeilen für jede Anfrage, z. B. eine eigene Absenderadresse (x-forwarded-for), damit Limits nicht gemeinsam zählen
export function cookieBrowser(urlOf, { cookies = {}, headers: always = {} } = {}) {
  const jar = { ...cookies };
  const base = () => (typeof urlOf === 'function' ? urlOf() : urlOf);
  const header = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join('; ');
  function take(res) {
    for (const line of res.headers.getSetCookie()) {
      const [pair, ...attributes] = line.split(';');
      const i = pair.indexOf('='), name = pair.slice(0, i).trim(), value = pair.slice(i + 1).trim();
      if (value === '' || attributes.some((a) => /^\s*max-age=0\s*$/i.test(a))) delete jar[name]; else jar[name] = value;
    }
  }
  const b = {
    jar, header,
    // Roher Abruf mit Cookies; init wie bei fetch, init.headers als einfaches Objekt
    async fetch(path, { headers, ...init } = {}) {
      const res = await fetch(/^https?:/.test(path) ? path : base() + path, { redirect: 'manual', ...init, headers: headersOf(header() ? { cookie: header() } : {}, always, headers) });
      take(res);
      return res;
    },
    get: (path, headers) => b.fetch(path, { headers }),
    // Schreibende Anfrage wie die Seite: JSON-Körper (Zeichenketten unverändert), Content-Type JSON und Seitenmarker x-requested-with
    send: (method, path, body = {}, headers) => b.fetch(path, {
      method, body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: { 'content-type': 'application/json', 'x-requested-with': 'spieleabend', ...headers },
    }),
    post: (path, body, headers) => b.send('POST', path, body, headers),
    put: (path, body, headers) => b.send('PUT', path, body, headers),
    patch: (path, body, headers) => b.send('PATCH', path, body, headers),
    del: (path, headers) => b.fetch(path, { method: 'DELETE', headers: { 'x-requested-with': 'spieleabend', ...headers } }),
    // GET und gleich als JSON lesen
    json: async (path, headers) => (await b.get(path, headers)).json(),
    // Gruppenpasswort-Anmeldung über das Formular; liefert die Antwort (Erfolg: 303)
    login: (password, { next, headers } = {}) => b.fetch('/login', {
      method: 'POST', body: new URLSearchParams({ password, ...(next ? { next } : {}) }).toString(),
      headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
    }),
  };
  return b;
}

// Ergebnis des Socket-Handshakes (Zugangsprüfung über Cookie und Herkunft): { ok: true } oder { ok: false, error }
export const handshake = (socket) => new Promise((resolve) => {
  if (socket.connected) return resolve({ ok: true });
  socket.once('connect', () => resolve({ ok: true }));
  socket.once('connect_error', (e) => resolve({ ok: false, error: e.message }));
});

// Wartet, bis eine JSON-Datei im Datenverzeichnis einen Stand hat, der check(daten) erfüllt (z. B. verzögertes Speichern
// vor einem Neustart), und gibt ihn zurück. Wie savedRooms() aus server.js: Gelesen wird nach einem Änderungsereignis der
// Datei und im 1-s-Notfalltakt, nicht im engen Takt (unter Windows scheitert sonst das atomare Umbenennen des Servers).
export async function savedJson(dir, name, check, { timeout = 8000, message = `${name} wird nicht gespeichert` } = {}) {
  const read = () => { try { return JSON.parse(readFileSync(join(dir, name), 'utf8')); } catch { return null; } };
  let dirty = true, wake = null;
  const watcher = watch(dir, (_event, file) => { if (file === name) { dirty = true; wake?.(); } });
  try {
    const end = Date.now() + timeout;
    for (;;) {
      dirty = false;
      const data = read();
      if (data && check(data)) return data;
      const left = end - Date.now();
      if (left <= 0) throw new Error(`${message} (nach ${timeout} ms)`);
      if (!dirty) await new Promise((resolve) => { wake = resolve; setTimeout(resolve, Math.min(left, 1000)); });
      wake = null;
    }
  } finally { watcher.close(); }
}
