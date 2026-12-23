// Ergebnis einer Partie verbuchen: Bestenliste, gewertete Partien und Abzeichen, jede Runde genau einmal.
// Wer neue Abzeichen zu sehen bekommt, entscheidet der Aufrufer; Verbindungen gibt es hier nicht.

/** Menschen mit ihrem Ergebnis, zugeordnet über die Spieler-ID, ersatzweise über den Namen. Computer-Mitspieler sind keine Personen. */
function participantsOf(room, { entries = [], ids = [] } = {}) {
  const players = [...room.players.values()];
  return entries.map((entry, i) => ({ entry, player: room.players.get(ids[i]) || players.find((p) => p.name === entry.name) }))
    .filter(({ player }) => player && !player.bot);
}

export function createRoundResults({ accounts, leaderboard, ranked, achievements, unresolvedSeatAccount }) {
  const unlockedByName = (name) => achievements.detail(name).badges.filter((badge) => badge.unlocked);
  return {
    /** Fehlt für die laufende Runde noch das Ergebnis? Eine wiederholte Meldung zählt nie doppelt. */
    expected: (room) => !!room.rankedRound && !leaderboard.round(room.rankedRound.id),

    /** Verbucht das Ergebnis und liefert je Mensch die neu erreichten Abzeichen: [{ player, name, accountId, badges }]. */
    record(room, data) {
      const { accounts: bound, blockedAccount } = room.rankedRound, people = participantsOf(room, data);
      // Lässt sich ein Konto am Tisch gerade nicht auflösen, wird das Ergebnis niemandem zugeschrieben.
      if (blockedAccount || people.some(({ player }) => unresolvedSeatAccount(player) || (bound[player.id] && !accounts.resolve(bound[player.id])))) {
        ranked.abort(room);
        return [];
      }
      // Gezählt wird über das Konto, ohne Konto wie früher über den Namen
      const entries = people.map(({ entry, player }) => ({ ...entry, accountId: bound[player.id] || null }));
      const before = new Map(entries.filter((e) => !e.accountId).map(({ name }) => [name, new Set(unlockedByName(name).map((b) => b.id))]));
      leaderboard.record(room.game, entries, room.variant || 'classic');
      ranked.record(room, data);
      try { // erst dauerhaft speichern, dann melden
        leaderboard.save();
        const news = entries.map(({ name, accountId }, i) => ({ player: people[i].player, name, accountId,
          badges: accountId ? achievements.reconcile(accountId, name).fresh : unlockedByName(name).filter((b) => !before.get(name).has(b.id)) }));
        accounts.save();
        return news.filter(({ badges }) => badges.length);
      } catch (error) {
        console.error('Abzeichen konnten nicht gespeichert werden:', error.message);
        return [];
      }
    },
  };
}
