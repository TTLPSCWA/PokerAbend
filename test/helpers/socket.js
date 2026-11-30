// T-01: gemeinsame Socket-Helfer für Node-Tests. Ersetzt die kopierten client()/ask()/wait()/until().
// - Kein automatischer Reconnect (Tests bauen Verbindungen bewusst auf und ab, nichts hängt beim Aufräumen).
// - ask() wartet höchstens timeoutMs und WIRFT dann: eine fehlende Antwort darf nie als „abgelehnt“ durchgehen.
// - until() wartet zeitbasiert auf einen Zustand und nennt beim Fehlschlag, worauf gewartet wurde.
import { io } from 'socket.io-client';

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// options: Zahl (Timeout in ms) oder { timeout, interval, message }
export async function until(check, options = {}) {
  const { timeout = 4000, interval = 20, message = 'Zustand kommt nicht an' } = typeof options === 'number' ? { timeout: options } : options;
  const end = Date.now() + timeout;
  for (;;) {
    if (await check()) return;
    if (Date.now() > end) throw new Error(`${message} (nach ${timeout} ms)`);
    await wait(interval);
  }
}

// Wartet mit Frist, bis ein Client verbunden ist; ein Verbindungsfehler (z. B. abgelehnter Handshake) wird als Fehler gemeldet
export function connected(s, timeout = 5000) {
  if (s.connected) return Promise.resolve(s);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Keine Verbindung nach ${timeout} ms`)), timeout);
    s.once('connect', () => { clearTimeout(timer); resolve(s); });
    s.once('connect_error', (error) => { clearTimeout(timer); reject(error); });
  });
}

// Eine Gruppe von Clients je Testdatei; closeAll() im after()-Haken schließt alle, auch nach Fehlschlägen.
export function socketClients(urlOf) {
  const all = new Set();
  function client({ headers, track = ['state'], ...options } = {}) {
    const url = typeof urlOf === 'function' ? urlOf() : urlOf;
    const s = io(url, { transports: ['websocket'], forceNew: true, reconnection: false, ...(headers ? { extraHeaders: headers } : {}), ...options });
    for (const event of track) { s[event] = null; s.on(event, (value) => { s[event] = value; }); }
    s.ask = (event, data = {}, { timeout = 5000 } = {}) => new Promise((resolve, reject) => {
      s.timeout(timeout).emit(event, data, (error, result) => (error ? reject(new Error(`Keine Antwort auf „${event}“ nach ${timeout} ms`)) : resolve(result)));
    });
    all.add(s);
    s.on('disconnect', () => {});
    return s;
  }
  client.closeAll = () => { for (const s of all) s.close(); all.clear(); };
  return client;
}
