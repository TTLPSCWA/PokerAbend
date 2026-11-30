// QC-12: einzige Stelle, die festlegt, was während der gemeinsamen Sofort-Pause erlaubt ist.
// Gesperrt ist alles, was das Spiel verändert (Züge, Karten, Würfel, Chips, Käufe, Gebote, Rundenwechsel, Start, Regel-Einstellungen,
// Bots hinzufügen/entfernen). Erlaubt bleiben Verwaltung, Navigation und das Aufheben der Pause.
// Reconnect, Zuschauen und Chat (react) laufen ohne Raumbezug bzw. ohne Spielwirkung und werden hier gar nicht geprüft.
// Verlassen und Entfernen sind erlaubt, ihre Spielwirkung (Aussteigen, Fold, Rundenende) schiebt BaseRoom bis zum Fortsetzen auf.
export const PAUSE_ALLOWED = Object.freeze(['gamePause', 'park', 'leave', 'kick', 'closeTable', 'abortRound', 'makeHost', 'unlisted', 'setCardWorld']);
const ALLOWED = new Set(PAUSE_ALLOWED);

// game: Spieldefinition aus GAMES; ein Spiel kann eigene, nachweislich spielneutrale Ereignisse freigeben (pauseSafe, z. B. Pokers „freeze“).
export function pauseAllows(event, game) {
  return ALLOWED.has(event) || (Array.isArray(game?.pauseSafe) && game.pauseSafe.includes(event) && typeof game.events?.[event] === 'function');
}

export function assertAllowedDuringPause(room, event, game) {
  if (room?.gamePaused && !pauseAllows(event, game)) throw new Error('Das Spiel ist angehalten – der Host setzt es fort');
}
