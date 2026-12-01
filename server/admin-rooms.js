// QC-07: Auswertungen über alle Tische für Adminbereich und Update-Ablauf. Reine Funktionen über die Raumliste,
// ohne Socket- oder Prozesszugriff (die Verdrahtung bleibt in server/index.js), dadurch einzeln testbar.
const humans = (room) => [...room.players.values()].filter((p) => !p.bot && !p.kicked);

export function roomSeatNumber(room, player) {
  const seat = Number.isInteger(player.seat) ? player.seat : room.seats?.indexOf(player.id);
  return Number.isInteger(seat) && seat >= 0 ? seat + 1 : null;
}

// Übersicht der Tische für den Adminbereich, zuletzt aktive zuerst
export function roomOverview(rooms, games, now = Date.now(), unresolvedSeatAccount = () => false) {
  return [...rooms.values()].map((r) => {
    const people = humans(r);
    const blockedSeats = people.filter(unresolvedSeatAccount).map(player => ({
      id: player.id, name: player.name, seat: roomSeatNumber(r, player),
      detectedAt: player.accountBindingDetectedAt || null,
    }));
    return {
      code: r.code, game: r.game, gameName: games[r.game]?.name || r.game, private: !!r.unlisted,
      humans: people.length, online: people.filter((p) => p.connected).length, bots: [...r.players.values()].filter((p) => p.bot && !p.kicked).length,
      names: people.map((p) => p.name),
      ...(blockedSeats.length ? { blockedSeats } : {}),
      openedAt: r.openedAt || now, lastActivity: r.lastActivity, busy: !!r.busy, paused: !!r.gamePaused,
    };
  }).sort((a, b) => b.lastActivity - a.lastActivity);
}

// Verbundene Menschen über alle Tische
export const onlinePlayers = (rooms) => [...rooms.values()].reduce((n, r) => n + [...r.players.values()].filter((p) => !p.bot && p.connected).length, 0);

// Läuft irgendwo eine Runde mit mindestens einem verbundenen Menschen? (Update wartet darauf)
export const roundInProgress = (rooms) => [...rooms.values()].some((r) => r.busy && [...r.players.values()].some((p) => !p.bot && p.connected));

// Update nach Fristende: beenden, sobald keine Runde mehr läuft, spätestens drainMs nach der Frist
export function updateDrain(rooms, { due, now, drainMs }) {
  const running = roundInProgress(rooms);
  return { shutdown: !running || now >= due + drainMs, reason: running ? 'Frist für laufende Runden abgelaufen' : 'keine Runde mehr aktiv' };
}
