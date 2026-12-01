import { assertAllowedDuringPause } from './pause-policy.js';

export function createSocketActionRegistrar(socket, { rooms, games, broadcast, save }) {
  // Jeder Handler: Fehler gehen als Antwort an den Spieler, danach bekommen alle den neuen Stand
  return (event, fn, { needRoom = true } = {}) => {
    socket.on(event, (payload = {}, cb = () => {}) => {
      if (typeof cb !== 'function') cb = () => {};
      try {
        let room = null; let player = null;
        if (needRoom) {
          room = rooms.get(socket.data.code);
          player = room?.players.get(socket.data.playerId);
          if (!room || !player) throw new Error('Du bist an keinem Tisch');
        }
        // Auch direkte Socket-Aufrufe dürfen die gemeinsame Pause nicht umgehen (Regel: server/pause-policy.js).
        assertAllowedDuringPause(room, event, room && games[room.game]);
        // Nur Objekte sind gültige Nutzdaten; alles andere (Zahlen, Text, Listen, null) wird zu einem leeren Objekt
        const data = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : {};
        const res = fn(data, room, player);
        const r = res?.closed ? null : (res?.room || room);
        if (r) { r.afterChange(); if (!res?.frameOnly) broadcast(r); if (!r.busy || r.persistMidGame) save(); }
        cb({ ok: true, ...(res?.reply || {}) });
      } catch (e) {
        // Interne Fehler (falsche Datentypen in Nutzdaten) nie mit Programmtext an den Browser geben; Spielregel-Fehler sind normale Fehler mit lesbarer Meldung
        const internal = e instanceof TypeError || e instanceof RangeError || e instanceof ReferenceError || e instanceof SyntaxError;
        if (internal) console.error(`Socket-Ereignis ${event}: ${e.message}`);
        cb({ ok: false, error: internal ? 'Ungültige Eingabe' : e.message, ...(internal ? {} : e.extra || {}) }); // extra: z. B. ein Namensvorschlag
      }
    });
  };
}
