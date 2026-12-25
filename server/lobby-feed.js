// Offene Tische für die Startseite (aus server/index.js herausgelöst, QC-FULL-AUDIT-REFACTOR-01 / QC-07).
// Pro Tisch nur: Spiel, Code, Host, wer sitzt (Name, Avatar), Plätze, Stand. Keine Tokens, IDs, Karten oder Spielstände.
// Private Tische (Host-Schalter) und Tische ohne einen verbundenen Menschen fehlen. Abonnenten bekommen Änderungen höchstens einmal pro Sekunde.
// V2-04: Game-ID nur für registrierte Menschen, die ihr Profil nicht versteckt haben (sonst gibt es nichts anzuklicken).

/** Ein Tisch, wie ihn andere sehen dürfen (Liste und „Weiterspielen“). null, solange das Spiel keine Angaben liefert. */
export function tableCard(room, games, seatExtras = () => ({})) {
  const info = room.lobbyInfo?.();
  if (!info) return null;
  const game = games[room.game], host = room.players.get(room.hostId);
  return {
    code: room.code, game: room.game, gameName: game.name, category: game.category || 'karten', host: host ? { name: host.name, avatar: host.avatar } : null,
    seats: info.seats.map((seat) => ({ name: seat.name, avatar: seat.avatar, bot: !!seat.bot, ...seatExtras(seat) })), max: info.max, watchers: info.watchers, status: info.status, m: info.m, // Vorlage zum Stand (message.js), für die Sprache der Seite
  };
}
export function createLobbyFeed({ rooms, games, accounts, emit, delayMs = 1000 }) {
  function publicGameId(room, seat) {
    if (seat.bot) return {};
    const p = [...room.players.values()].find((x) => !x.bot && !x.kicked && x.name === seat.name), a = p?.accountId && accounts.get(p.accountId);
    return a && accounts.isRegistered(a.id) && !accounts.privacyOf(a.id).hidden ? { gameId: a.gameId } : {};
  }
  function list() {
    const out = [];
    for (const r of rooms.values()) {
      if (r.unlisted || r.abandoned || !r.humanOnline()) continue;
      const card = tableCard(r, games, (seat) => publicGameId(r, seat));
      if (card) out.push(card);
    }
    return out.sort((a, b) => a.gameName.localeCompare(b.gameName, 'de') || a.code.localeCompare(b.code));
  }
  let timer = null, last = '';
  function schedule() {
    if (timer) return;
    timer = setTimeout(() => {
      timer = null;
      const current = list(), json = JSON.stringify(current);
      if (json === last) return; // unveränderte Liste nicht erneut senden
      last = json;
      emit(current);
    }, delayMs);
    timer.unref?.();
  }
  return { list, schedule };
}
