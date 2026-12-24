// Schlechte Verbindung zwischen Seite und Server, vom Test gesteuert. Vor dem ersten Laden der Seite einsetzen.
// Die Seite spricht über einen WebSocket mit Socket.IO: „42<Nummer>[…]“ ist eine Aktion, „43<Nummer>[…]“ die Antwort darauf.
import { expect } from '@playwright/test';

export async function badLine(page) {
  const open = new Set(), plans = [];
  const line = {
    /** Höchste zufällige Verspätung je Nachricht in ms. Die Reihenfolge bleibt. */
    delay: 0, random: Math.random, blocked: false,
    /** Die Leitung reißt ab. Die Seite verbindet sich von selbst neu. */
    async cut() { await Promise.all([...open].map((connection) => connection.close())); },
    /** Keine Verbindung, bis restore() kommt */
    async block() { line.blocked = true; await line.cut(); },
    restore() { line.blocked = false; },
    /** Die nächste Aktion dieser Art kommt beim Server an, aber vor der Antwort reißt die Leitung ab */
    loseAnswer: (event) => plan(event, 'answer'),
    /** Die nächste Aktion dieser Art kommt nicht einmal beim Server an */
    loseRequest: (event) => plan(event, 'request'),
    /** Die Antwort auf die nächste Aktion dieser Art wartet, bis der Test sie mit release() durchlässt */
    holdAnswer(event) { const it = plan(event, 'hold'); let release; it.gate = new Promise((resolve) => { release = resolve; }); it.release = release; return it; },
  };
  function plan(event, kind) {
    const it = { event, kind, done: false, happened: () => expect.poll(() => it.done, { message: `„${event}“ ist unterwegs` }).toBe(true) };
    plans.push(it); return it;
  }
  await page.routeWebSocket(/\/socket\.io\//, (ws) => {
    if (line.blocked) { ws.close({ code: 1001 }); return; }
    const server = ws.connectToServer(), due = [0, 0], waiting = new Map();
    const connection = { alive: true, async close() { if (!connection.alive) return; connection.alive = false; open.delete(connection); await server.close({ code: 1000 }).catch(() => {}); await ws.close({ code: 1001 }).catch(() => {}); } };
    open.add(connection);
    const pass = (way, act) => {
      if (!line.delay && due[way] <= Date.now()) { if (connection.alive) act(); return; }
      due[way] = Math.max(Date.now() + line.random() * line.delay, due[way] + 2); // nie zwei zur selben Zeit, sonst könnten sie sich überholen
      setTimeout(() => { if (connection.alive) act(); }, due[way] - Date.now());
    };
    ws.onMessage((message) => {
      const [, id, event] = /^42(\d+)\["([^"]+)"/.exec(message) || [], it = event && plans.find((x) => !x.taken && x.event === event);
      if (it) {
        it.taken = true;
        if (it.kind === 'request') { it.done = true; connection.close(); return; }
        waiting.set(id, it);
      }
      pass(0, () => server.send(message));
    });
    server.onMessage((message) => {
      const it = waiting.get(/^43(\d+)\[/.exec(message)?.[1]);
      if (it?.kind === 'answer') { it.done = true; connection.close(); return; }
      if (it?.kind === 'hold') { it.done = true; it.gate.then(() => { if (connection.alive) ws.send(message); }); return; }
      pass(1, () => ws.send(message));
    });
    ws.onClose(() => connection.close()); server.onClose(() => connection.close());
  });
  return line;
}
/** Nach einem Abriss nicht sekundenlang warten: Die Seite versucht es sofort wieder und gibt einen Versuch ohne Antwort nach einer Sekunde auf. */
export const reconnectFast = (page) => page.evaluate(() => { socket.io.reconnectionDelay(100); socket.io.reconnectionDelayMax(200); socket.io.timeout(1000); });
