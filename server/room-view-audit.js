// Kennzeichnet jede verschickte Raumansicht mit Raum, Hand, Runde, Verbindung und Empfänger, damit die Leck-Prüfung der Browser-Tests
// sie eindeutig zuordnen kann. Nur der Testserver schaltet das ein (enable); im Betrieb verlässt kein Zeichen davon den Server.
export function createRoomViewAudit() {
  let on = false, revision = 0, last = 0;
  const identities = new WeakMap(), rounds = new WeakMap();
  const numbered = (map, subject) => { if (!map.has(subject)) map.set(subject, ++last); return map.get(subject); };
  const identity = (subject) => (subject && typeof subject === 'object' ? numbered(identities, subject) : null);
  const roundOf = (room) => (room.phase === 'lobby' || (!room.phase && !room.table?.hand) ? null : numbered(rounds, room));
  const roleOf = (view, id) => ((view.you?.playing ?? (Number.isInteger(view.you?.seat) || view.players?.some((p) => p.id === id && p.seated))) ? 'player' : 'spectator');
  return {
    enable() { on = true; },
    roundStarted(room) { if (on) rounds.set(room, ++last); },
    roundAborted(room) { rounds.delete(room); },
    /** Einmal je Rundruf aufrufen; die Rückgabe ergänzt die Ansicht eines Spielers (ausgeschaltet: um nichts). */
    broadcast(room) {
      if (!on) return () => ({});
      const stamp = { revision: ++revision, room: identity(room), hand: identity(room.table?.hand ?? room.drawTable?.hand), round: roundOf(room) };
      return (player, view) => ({ __roomViewAudit: { ...stamp, connection: player.socketId, viewer: player.id, role: roleOf(view, player.id) } });
    },
  };
}
