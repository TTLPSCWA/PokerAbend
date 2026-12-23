import { assertAllowedDuringPause } from './pause-policy.js';

// Ereignisse der Plattform (server/index.js). Ein Spiel darf keines davon selbst belegen, sonst liefen beide Handler.
export const PLATFORM_EVENTS = Object.freeze([
  'create', 'join', 'lobby', 'presence', 'peek', 'unlisted', 'setCardWorld', 'gamePause', 'switchGame', 'setVariant', 'park', 'leave', 'abortRound', 'closeTable',
  'kick', 'makeHost', 'addBot', 'setBotDifficulty', 'removeBot', 'programSave', 'programBoardItem', 'programStart', 'programNext', 'programStop',
  'history', 'clientError', 'react', 'look', 'error', 'disconnect',
]);
export function assertOwnEvents(games) {
  for (const { id, events } of Object.values(games)) {
    const taken = Object.keys(events).filter((event) => PLATFORM_EVENTS.includes(event));
    if (taken.length) throw new Error(`Spiel ${id}: Ereignisse ${taken.join(', ')} gehören der Plattform`);
  }
}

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
