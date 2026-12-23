// Stände, die der Server nicht öffnet oder nicht speichert. Der Spieler erfährt, dass nichts verloren ist und wer hilft. Server (api.js) und
// alle drei Oberflächen benutzen dieselben Sätze. Welche Regel verletzt ist, steht im Serverprotokoll, das weitere Vorgehen in
// docs/betrieb.md unter „Ein Idle-Spielstand lässt sich nicht öffnen“.
/** Fehlercode → [Deutsch, Englisch] */
export const saveErrors = {
  'invalid-game-state': ['Dein gespeicherter Stand widerspricht den Spielregeln und wurde deshalb nicht geöffnet. Er liegt unverändert auf dem Server. Bitte wende dich an den Betreiber, er kann ihn prüfen oder aus einer Sicherung zurückholen.',
    'Your saved game contradicts the rules and was not opened. It is still on the server, unchanged. Please contact the operator, who can check it or restore it from a backup.'],
  'corrupt-save': ['Die Datei mit deinem gespeicherten Stand ist beschädigt. Sie liegt unverändert auf dem Server. Bitte wende dich an den Betreiber, er kann sie aus einer Sicherung zurückholen.',
    'The file with your saved game is damaged. It is still on the server, unchanged. Please contact the operator, who can restore it from a backup.'],
  'unsupported-version': ['Dein gespeicherter Stand gehört zu einer anderen Version dieses Spiels. Er liegt unverändert auf dem Server. Bitte wende dich an den Betreiber.',
    'Your saved game belongs to a different version of this game. It is still on the server, unchanged. Please contact the operator.'],
  'unsaved-state': ['Der laufende Stand enthält einen Widerspruch und wurde nicht gespeichert. Dein letzter gespeicherter Stand ist unverändert. Lade die Seite neu, um dort weiterzuspielen.',
    'The current game contains a contradiction and was not saved. Your last save is unchanged. Reload the page to continue from there.'],
};
