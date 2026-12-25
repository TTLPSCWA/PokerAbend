// Englische Fassungen der Meldungen vom Server: Sprechblasen, Verlauf, Zuglisten, Rundenende und abgelehnte Aktionen (I18n.message).
// Schlüssel ist die deutsche Vorlage aus dem Quelltext (msg`…` in message.js), {0} {1} … sind ihre Werte in deutscher Reihenfolge.
// {1|card|cards} wählt nach der Zahl in Wert 1, bei einer Aufzählung nach ihrer Länge. Namen und Eingaben bleiben, wie sie sind.
// test/messages.test.js meldet jede Vorlage und jedes Wort, das hier fehlt, und jeden Eintrag, den kein Spiel mehr verwendet.
'use strict';
window.EN_MESSAGES = {
  // ---------- Tisch: kommen und gehen, Runden, Programm ----------
  '{0} ist da': '{0} is here', '{0} spielt mit': '{0} joins the game', '{0} spielt ab der nächsten Runde mit': '{0} joins from the next round', '{0} schaut zu': '{0} is watching',
  '{0} steigt aus der Runde aus': '{0} drops out of the round', '{0} hat den Tisch verlassen': '{0} left the table', '{0} wurde vom Tisch entfernt': '{0} was removed from the table',
  '{0} war {1} Minuten weg und wurde entfernt': '{0} was away for {1} {1|minute|minutes} and has been removed', 'ein paar': 'a few',
  '{0} ist offline': '{0} is offline', '{0} ist wieder online': '{0} is back online', '{0} ist kurz auf der Startseite': '{0} stepped out to the home page', '{0} ist jetzt Host': '{0} is now the host',
  '{0} stupst {1} an': '{0} nudges {1}', '{0} wurde gerade erst angestupst': '{0} was nudged only a moment ago',
  'Der Host hat das Spiel für alle angehalten': 'The host paused the game for everyone', 'Der Host setzt das Spiel fort': 'The host resumes the game', 'Einstellungen geändert': 'Settings changed',
  'Server neu gestartet – Host startet weiter': 'Server restarted – the host will continue the game', 'Server neu gestartet – der Host startet die nächste Runde': 'Server restarted – the host starts the next round',
  'Runde #{0}': 'Round #{0}', 'Runde {0} von {1}': 'Round {0} of {1}', 'Variante: {0}': 'Variant: {0}', '{0}: Standard': '{0}: standard', Kartenwelt: 'Card world', Themenwelt: 'Theme world',
  'Runde abgebrochen': 'Round aborted', 'Runde vom Host abgebrochen': 'Round aborted by the host', 'Partie wegen Aussteigen abgebrochen – keine Wertung': 'Game aborted because a player left – not scored',
  'Teamspiel durch Ausscheiden beendet': 'Team game ended because a player left', 'Serie beendet – die meisten Punkte gewinnen': 'Series over – the most points win', 'Serie wegen Aussteigen abgebrochen – keine Wertung': 'Series aborted because a player left – not scored',
  'Labyrinth wegen Aussteigen abgebrochen – keine Wertung': 'Labyrinth aborted because a player left – not scored', 'Unentschieden – niemand gewinnt': 'Draw – nobody wins',
  '{0} gewinnt': '{0} wins', '{0} gewinnen': '{0} win', '{0} bleibt übrig und gewinnt die Runde': '{0} is the last one left and wins the round',
  '{0} gewinnt mit {1} Punkten': '{0} wins with {1} {1|point|points}', '{0} teilen sich den Sieg mit {1} Punkten': '{0} share the win with {1} {1|point|points}', '{0} mit {1} Punkten ({2})': '{0} with {1} {1|point|points} ({2})',
  'Keine Punkte – niemand gewinnt': 'No points – nobody wins', '{0} fängt an': '{0} goes first', '{0} setzt aus': '{0} skips a turn', 'setzt aus': 'skips a turn',
  '{0} war zu langsam – der Computer zieht': '{0} was too slow – the computer moves', '{0} war zu langsam – der Computer setzt': '{0} was too slow – the computer plays',
  '{0} war zu langsam – der Computer spielt den Schritt': '{0} was too slow – the computer plays this step',
  'Neues Spiel – alle starten bei null': 'New game – everyone starts from zero', 'Abendstand vor dem neuen Spiel: {0}': 'Scores before the new game: {0}', '{0} {1} {2}, {3} gewonnen': '{0} {1} {2}, {3} won',
  'noch nichts gespielt': 'nothing played yet', 'Jetzt: {0} (vorher {1}{2})': 'Now: {0} (before: {1}{2})', '{0} {1} ({2} gewonnen)': '{0} {1} ({2} won)',
  'Abendprogramm „{0}“ vorbereitet': 'Evening programme “{0}” is ready', 'Abendprogramm „{0}“ beendet: {1}': 'Evening programme “{0}” finished: {1}', 'Abendprogramm: {0} von {1} Spielen gewertet': 'Evening programme: {0} of {1} {1|game|games} scored',
  'Abendprogramm beendet; die bisherige Gesamtwertung bleibt sichtbar': 'Evening programme ended; the overall scores so far stay visible',
  'Der Host hat {0} eigene Fragen für diesen Abend gespeichert': 'The host saved {0} custom {0|question|questions} for this evening', 'Der Host hat 1 eigene Frage für diesen Abend gespeichert': 'The host saved 1 custom question for this evening', 'Eigene Fragen entfernt': 'Custom questions removed',
  'Computerzug fehlgeschlagen. Der Host kann den Bot entfernen.': 'The computer’s move failed. The host can remove the bot.',
  'Der Host hat den Tisch geschlossen': 'The host closed the table', 'Der Admin hat den Tisch geschlossen': 'The admin closed the table',
  'Zu wenige Mitspieler – die Partie ist zu Ende': 'Too few players – the game is over',
  // Sprüche beim Anstupsen und vor einem unnötigen Fold (eigene Sprüche des Hosts bleiben, wie sie sind)
  'Ey, du bist dran!': 'Hey, it’s your turn!', 'Wir werden hier alt …': 'We’re growing old here …', 'Hallo? Erde an Spieler!': 'Hello? Earth to player!', 'Die Karten werden vom Anschauen nicht besser.': 'Staring at the cards won’t make them any better.',
  'Kurz eingeschlafen?': 'Did you nod off?', 'Tick, tack …': 'Tick, tock …', 'Der Kaffee wird kalt.': 'The coffee is getting cold.', 'Heute noch?': 'Any time today?',
  'Folden statt checken? Mutig.': 'Folding instead of checking? Bold.', 'Checken kostet nichts. Wirklich gar nichts.': 'Checking costs nothing. Nothing at all.', 'Du weißt schon, dass Checken gratis ist?': 'You do know that checking is free?',
  'Aufgeben, ohne dass es was kostet?': 'Giving up when it costs you nothing?', 'Die Chips bleiben beim Checken trotzdem bei dir.': 'Your chips stay with you when you check, you know.', 'Ernsthaft? Ohne Einsatz raus?': 'Seriously? Out without a bet?',

  // ---------- Abgelehnte Aktionen ----------
  'Mehr als {0} Mitspieler gehen nicht': 'No more than {0} {0|player|players} can join', 'Es müssen mindestens {0} mitspielen': 'At least {0} {0|player|players} are needed', 'Diese Variante erlaubt höchstens {0} Mitspieler': 'This variant allows at most {0} {0|player|players}',
  'Ungültige Einstellung: {0}': 'Invalid setting: {0}', '{0} braucht {1}–{2} Mitspieler; es sitzen {3} am Tisch': '{0} needs {1}–{2} {2|player|players}; {3} {3|is|are} seated',
  '{0} braucht menschliche Mitspieler; wähle ein anderes Spiel oder entferne die Bots': '{0} needs human players; choose another game or remove the bots',
  'Höchstens {0}× nachkaufen': 'At most {0} {0|rebuy|rebuys}', 'Maximal {0}× nachkaufen': 'At most {0} {0|rebuy|rebuys}', 'Mindesteinsatz {0}': 'Minimum bet {0}', 'Mindestens {0}': 'At least {0}',
  'Höchstens {0} Karten pro Zug': 'At most {0} {0|card|cards} per turn', 'Höchstens 1 Karte pro Zug': 'At most 1 card per turn', 'Du musst genau {0} Karten legen': 'You must play exactly {0} {0|card|cards}', 'Du musst genau 1 Karte legen': 'You must play exactly 1 card',
  'Für {0} Mitspieler sind höchstens {1} Karten pro Spieler möglich. Bitte die Kartenanzahl im Host-Menü verringern.': 'With {0} {0|player|players}, at most {1} {1|card|cards} each are possible. Please lower the number of cards in the host menu.',
  'Für {0} Mitspieler sind höchstens {1} Karten im eigenen Stapel möglich. Bitte die Stapelgröße im Host-Menü verringern.': 'With {0} {0|player|players}, at most {1} {1|card|cards} per stock pile are possible. Please lower the stock size in the host menu.',

  // ---------- Karten allgemein ----------
  '{0} legt {1}': '{0} plays {1}', 'legt {0}': 'plays {0}', '{0} spielt {1}': '{0} plays {1}', 'spielt {0}': 'plays {0}', '{0} zieht': '{0} draws', '{0} zieht eine Karte': '{0} draws a card', '{0} zieht {1} Karten': '{0} draws {1} {1|card|cards}',
  'zieht {0}': 'draws {0}', 'sagt {0}': 'says {0}', '{0} passt': '{0} passes', '{0} kann nicht': '{0} cannot play', 'Spiel {0} von {1}': 'Game {0} of {1}', '{0} ist raus': '{0} is out',
  '{0} verliert ein Leben (noch {1})': '{0} loses a life ({1} left)', '{0} verliert {1} Leben (noch {2})': '{0} loses {1} {1|life|lives} ({2} left)', 'Keine Karten mehr spielbar – unentschieden': 'No playable cards left – draw',

  // Mau-Mau
  '{0} gewinnt – Mau-Mau!': '{0} wins – Mau-Mau!', 'Gewünscht: {0}': 'Suit chosen: {0}', 'Erste Karte: {0}': 'First card: {0}', 'Ass – nochmal dran': 'Ace – another turn', 'Mau!': 'Mau!', '{0} ({1} {2})': '{0} ({1} {2})',
  'Die erste Karte ist eine 7: {0} muss 2 ziehen oder eine 7 legen': 'The first card is a 7: {0} must draw 2 or play a 7', 'Die erste Karte ist eine 7: {0} muss 2 ziehen': 'The first card is a 7: {0} must draw 2',
  'Die erste Karte ist eine 8: {0} setzt aus': 'The first card is an 8: {0} skips a turn', 'Nichts mehr zu ziehen und niemand kann legen – {0} hat die wenigsten Karten': 'Nothing left to draw and nobody can play – {0} has the fewest cards',
  '{0} hat „{1}“ vergessen – eine Strafkarte': '{0} forgot to say “{1}” – one penalty card', '{0} hat „{1}“ vergessen – {2} Strafkarten': '{0} forgot to say “{1}” – {2} penalty {2|card|cards}', '„{0}“ vergessen: +{1}': 'forgot “{0}”: +{1}',
  '{0} erwischt {1}: „{2}“ vergessen – {3} Strafkarten': '{0} catches {1}: forgot “{2}” – {3} penalty {3|card|cards}', 'erwischt: +{0}': 'caught: +{0}', '{0}: {1} (gerade noch)': '{0}: {1} (just in time)',
  // UNO
  '{0} gewinnt – UNO!': '{0} wins – UNO!', 'UNO!': 'UNO!', 'Gewählt: {0}': 'Chosen: {0}', 'Gewählt: {0} – {1} muss {2} ziehen – oder +4 drauflegen': 'Chosen: {0} – {1} must draw {2} – or add a +4', 'Gewählt: {0} – {1} zieht 4 und setzt aus': 'Chosen: {0} – {1} draws 4 and skips a turn',
  '{0} muss {1} ziehen – oder eine Plus-Karte drauflegen': '{0} must draw {1} – or add a plus card', '{0} zieht 2 und setzt aus': '{0} draws 2 and skips a turn', '{0} +{1} Punkte': '{0} +{1} {1|point|points}',
  'Startkarte Aussetzen: {0} setzt aus': 'Starting card Skip: {0} skips a turn', 'Startkarte Richtungswechsel: {0} setzt aus': 'Starting card Reverse: {0} skips a turn', 'Startkarte +2: {0} zieht 2 und setzt aus': 'Starting card +2: {0} draws 2 and skips a turn',
  'Startkarte Farbwahl: {0} darf eine beliebige Karte legen': 'Starting card Wild: {0} may play any card', 'Startkarte Richtungswechsel: es geht andersherum los': 'Starting card Reverse: play starts the other way round',
  '{0} scheidet mit 25 Karten aus': '{0} is out with 25 cards', '{0} tauscht die Hand mit {1}': '{0} swaps hands with {1}', 'Alle Hände wandern in Spielrichtung weiter': 'All hands move on in the direction of play',
  '{0} gewinnt die Runde · +{1} Punkte': '{0} wins the round · +{1} {1|point|points}', '{0} gewinnt die Runde · +{1} Punkte · Ziel {2} erreicht, Partie gewonnen!': '{0} wins the round · +{1} {1|point|points} · target {2} reached, game won!',
  'Alle Karten auf die dunkle Seite drehen': 'All cards flip to the dark side', 'Alle Karten auf die helle Seite drehen': 'All cards flip to the light side',
  'Anfechtung erfolgreich': 'Challenge successful', 'Anfechtung fehlgeschlagen: zusätzlich zwei Karten': 'Challenge failed: two extra cards', 'Ziehstrafe angenommen': 'Accepts the draw penalty',
  // Skip-Bo
  '{0} legt {1} vom Stapel': '{0} plays {1} from the stock pile', 'legt {0} vom Stapel': 'plays {0} from the stock pile', 'Joker (als {0})': 'wild card (as {0})', '{0} legt ab': '{0} discards', 'Eine Reihe ist voll und kommt weg': 'A pile is complete and is cleared away',
  '{0} gibt weiter – keine Handkarte und kein Nachziehen möglich': '{0} passes – no cards in hand and nothing to draw', 'Keine Karten mehr spielbar – Runde unentschieden': 'No playable cards left – the round is a draw', 'Auf diese Reihe gehört eine {0}': 'This pile needs a {0}',
  '{0} ist alle Spielstapel los und gewinnt +{1} Punkte': '{0} has cleared the stock pile and wins +{1} {1|point|points}', '{0} sind alle Spielstapel los und gewinnen +{1} Punkte': '{0} have cleared their stock piles and win +{1} {1|point|points}',
  // Phase 10
  '{0} nimmt von der Ablage': '{0} takes from the discard pile', '{0} legt Phase {1} aus ({2})': '{0} lays down phase {1} ({2})', 'Phase {0} ✓': 'Phase {0} ✓', '{0} legt an bei {1}': '{0} adds cards to {1}’s phase', '{0} lässt {1} aussetzen': '{0} makes {1} skip a turn',
  '{0} wirft ab': '{0} discards', '{0} ist fertig. {1}': '{0} is out of cards. {1}', '{0}: Phase {1}, {2} Strafpunkte': '{0}: phase {1}, {2} penalty {2|point|points}', '{0}: Phase {1} geschafft, {2} Strafpunkte': '{0}: phase {1} completed, {2} penalty {2|point|points}',
  '{0} schafft alle {1} Phasen und gewinnt!': '{0} completes all {1} {1|phase|phases} and wins!', '{0} schaffen alle {1} Phasen und gewinnen!': '{0} complete all {1} {1|phase|phases} and win!', 'Runde vorbei – {0} ist zuerst fertig': 'Round over – {0} is out first',
  'Das passt nicht zu Phase {0}: {1}': 'That does not match phase {0}: {1}',
  '2 Drillinge': '2 sets of 3', 'Drilling + 4er-Folge': 'set of 3 + run of 4', 'Vierling + 4er-Folge': 'set of 4 + run of 4', '7er-Folge': 'run of 7', '8er-Folge': 'run of 8', '9er-Folge': 'run of 9', '2 Vierlinge': '2 sets of 4', '7 einer Farbe': '7 cards of one colour',
  'Fünfling + Zwilling': 'set of 5 + set of 2', 'Fünfling + Drilling': 'set of 5 + set of 3', 'alle geschafft': 'all completed',
  // Schwimmen
  'Durchgang {0}: {1} fängt an': 'Deal {0}: {1} goes first', '{0} tauscht eine Karte': '{0} swaps a card', '{0} tauscht alle drei': '{0} swaps all three', '{0} schiebt': '{0} passes', '{0} klopft – jeder hat noch einen Zug': '{0} knocks – everyone has one more turn',
  '{0} hat 31! {1}': '{0} has 31! {1}', 'Feuer! {0} hat drei Asse {1}': 'Fire! {0} has three aces {1}', 'Aufgedeckt {0}': 'Revealed {0}', '{0} hat kein Leben mehr und schwimmt': '{0} has no lives left and is swimming', schwimmt: 'is swimming', '{0} gewinnt Schwimmen!': '{0} wins Thirty-One!',
  'Alle haben geschoben – neue Karten in der Mitte': 'Everyone passed – new cards in the middle', 'Alle wären raus – der Durchgang zählt nicht': 'Everyone would be out – this deal does not count',
  // Durak
  'Trumpf: {0} – {1} greift {2} an': 'Trump: {0} – {1} attacks {2}', '{0} greift mit {1} an': '{0} attacks with {1}', 'greift an: {0}': 'attacks: {0}', '{0} greift {1} an': '{0} attacks {1}', '{0} schlägt {1} mit {2}': '{0} beats {1} with {2}', 'schlägt: {0}': 'defends: {0}',
  '{0} nimmt die Karten auf': '{0} picks up the cards', '{0} hat {1} Karten aufgenommen': '{0} picked up {1} {1|card|cards}', 'Alles geschlagen – {0} Karten ab': 'All beaten – {0} {0|card|cards} discarded', 'Höchstens {0} Karten in diesem Angriff': 'At most {0} {0|card|cards} in this attack',
  '{0} ist fertig': '{0} is out of cards', '{0} ist der Durak': '{0} is the durak', 'Unentschieden – alle sind fertig': 'Draw – everyone is out of cards', 'Kreuz ♣': 'Clubs ♣', 'Pik ♠': 'Spades ♠', 'Herz ♥': 'Hearts ♥', 'Karo ♦': 'Diamonds ♦',
  // Mogeln, Präsident
  'Karten verteilt – {0} fängt mit den {1} an': 'Cards dealt – {0} starts with the {1}', '{0} legt 1 Karte ab: „{1}“': '{0} plays 1 card: “{1}”', '{0} legt {1} Karten ab: „{2}“': '{0} plays {1} {1|card|cards}: “{2}”',
  '{0} ruft „Mogeln!“ – aufgedeckt: {1} stimmte, {2} nimmt den Stapel ({3})': '{0} calls “Cheat!” – revealed: {1} was true, {2} takes the pile ({3})',
  '{0} ruft „Mogeln!“ – aufgedeckt: {1} war gelogen, {2} nimmt den Stapel ({3})': '{0} calls “Cheat!” – revealed: {1} was a lie, {2} takes the pile ({3})', '{0} ist alle Karten los und gewinnt': '{0} has played every card and wins',
  'Kartentausch: {0} gibt {1} an {2} und bekommt {3}': 'Card swap: {0} gives {1} to {2} and gets {3}', '{0} spielt aus': '{0} leads', '{0} legt {1} × {2}': '{0} plays {1} × {2}', '{0} ist fertig: {1}. Platz': '{0} is out: place {1}',
  '{0} wird Präsident': '{0} becomes president', '{0} wird Präsident, {1} ist das Schlusslicht': '{0} becomes president, {1} comes last', 'Alle haben gepasst – der Tisch ist frei': 'Everyone passed – the table is clear',
  Zweier: 'twos', Dreier: 'threes', '3er': 'threes', '4er': 'fours', '5er': 'fives', '6er': 'sixes', '7er': 'sevens', '8er': 'eights', '9er': 'nines', Zehner: 'tens', Buben: 'jacks', Damen: 'queens', Könige: 'kings', Asse: 'aces', '2er': 'twos',
  // Hearts, Stichmeister, 6 nimmt!
  '{0} schießt den Mond': '{0} shoots the moon', 'Blatt abgerechnet': 'Hand scored', 'Hearts beendet – die wenigsten Punkte gewinnen': 'Hearts is over – the lowest score wins', 'sagt {0} Stiche an': 'bids {0} {0|trick|tricks}',
  'Blatt {0}: zehn Karten für alle': 'Hand {0}: ten cards for everyone', '{0} nimmt Reihe {1}: +{2} Hornochsen': '{0} takes row {1}: +{2} {2|bullhead|bullheads}', 'legt {0}, nimmt {1}': 'plays {0}, takes {1}', '{0} mit {1} Hornochsen': '{0} with {1} {1|bullhead|bullheads}', 'Die anderen sind ausgestiegen': 'The others dropped out',
  // Skat
  '{0} · Bockrunde (doppelte Punkte)': '{0} · Bock round (double points)', 'reizt {0}': 'bids {0}', 'hält {0}': 'holds {0}', '{0} spielt mit {1}': '{0} plays at {1}', 'spielt selbst': 'plays alone', 'nimmt den Skat auf': 'picks up the skat', 'spielt Hand': 'plays Hand', 'drückt zwei Karten': 'discards two cards',
  'Alle passen – Ramsch': 'Everyone passes – Ramsch', Ramsch: 'Ramsch', 'Alle passen – eingeworfen, neu gegeben': 'Everyone passes – thrown in and dealt again', '{0} geht durch': '{0} takes every trick', 'Ramsch verloren: {0}': 'Ramsch lost by {0}',
  '{0} gewinnt ({1} Augen)': '{0} wins ({1} card {1|point|points})', '{0} verliert ({1} Augen)': '{0} loses ({1} card {1|point|points})', '{0} hat sich überreizt und verliert ({1} Augen)': '{0} overbid and loses ({1} card {1|point|points})',
  Null: 'Null', Grand: 'Grand', Hand: 'Hand', Ouvert: 'Ouvert', 'Schneider angesagt': 'Schneider announced', 'Schwarz angesagt': 'Schwarz announced',
  // Doppelkopf
  '{0} hat Schweinchen': '{0} holds the pigs', '{0} spielt Hochzeit – der Partner wird in den ersten drei Stichen gefunden': '{0} plays a marriage – the partner is found in the first three tricks', '{0} wird Partner von {1} (Re)': '{0} becomes the partner of {1} (Re)',
  '{0} findet keinen Partner und spielt allein (Abrechnung wie ein Karo-Solo)': '{0} finds no partner and plays alone (scored like a diamonds solo)', '{0} gewinnt ({1} : {2} Augen)': '{0} wins ({1} : {2} card {2|point|points})', 'Keine Partei gewinnt – beide Absagen verfehlt': 'Neither side wins – both missed their calls',
  Re: 'Re', Kontra: 'Kontra', 'keine 90': 'no 90', 'keine 60': 'no 60', 'keine 30': 'no 30', schwarz: 'black', Damensolo: 'Queens solo', Bubensolo: 'Jacks solo', Fleischlos: 'Fleshless', Kreuzsolo: 'Clubs solo', Piksolo: 'Spades solo', Herzsolo: 'Hearts solo', Karosolo: 'Diamonds solo',
  '{0} {1} gespielt': '{0} kept {1}', 'unter 90': 'under 90', 'unter 60': 'under 60', 'unter 30': 'under 30', '{0} schwarz gespielt': '{0} took no trick', '{0}: {1} Augen gegen „{2}“': '{0}: {1} card {1|point|points} against “{2}”',
  '„{0}“ angesagt': '“{0}” called', '{0}: „{1}“ abgesagt': '{0}: “{1}” called', Gewonnen: 'Won', 'Fuchs gefangen': 'Fox caught', Karlchen: 'Karlchen', 'gegen die Kreuz-Damen gewonnen (Sonderpunkt)': 'won against the queens of clubs (special point)',
  // Exploding-Deck
  'spielt einen Zweier-Satz': 'plays a pair', 'spielt einen Dreier-Satz': 'plays three of a kind', 'Doppelschicht: {0} Züge für {1}': 'Double shift: {0} {0|turn|turns} for {1}', '{0} bleibt in der Werkstatt': '{0} is the last one in the workshop',
  'Einspruch! · Aktion gestoppt': 'Objection! · action cancelled', 'Einspruch! · Aktion wieder gültig': 'Objection! · action back on', 'Die übrige Werkstatt gewinnt': 'The rest of the workshop wins',

  // ---------- Poker und Blackjack ----------
  '{0} setzt sich': '{0} takes a seat', '{0} steht auf': '{0} leaves the seat', '{0} steht nach der Hand auf': '{0} leaves the seat after this hand', '{0} bleibt doch sitzen': '{0} stays seated after all', '{0} macht Pause': '{0} takes a break', '{0} ist wieder dabei': '{0} is back in',
  '{0}: Zeit abgelaufen': '{0}: time is up', '{0} wird auf Pause gesetzt': '{0} is now sitting out', '{0} ist gerade nicht dran': 'It is not {0}’s turn right now',
  'Hand #{0}': 'Hand #{0}', 'Blinds steigen: Level {0} – {1}': 'Blinds go up: level {0} – {1}', 'Blinds jetzt: Level {0} – {1}': 'Blinds now: level {0} – {1}', '{0} zahlt Small Blind {1}': '{0} posts the small blind {1}', '{0} zahlt Big Blind {1}': '{0} posts the big blind {1}',
  '{0} foldet': '{0} folds', '{0} checkt': '{0} checks', '{0} callt {1}': '{0} calls {1}', '{0} callt {1} und ist All-in': '{0} calls {1} and is all-in', '{0} setzt {1}': '{0} bets {1}', '{0} setzt {1} (All-in)': '{0} bets {1} (all-in)',
  '{0} erhöht auf {1}': '{0} raises to {1}', '{0} erhöht auf {1} (All-in)': '{0} raises to {1} (all-in)', '{0} bekommt {1} zurück': '{0} gets {1} back', '{0} zeigt {1}': '{0} shows {1}', '{0} gewinnt {1}': '{0} wins {1}', '{0} teilen sich {1}': '{0} split {1}', '{0} mit {1}': '{0} with {1}', 'Chancen – {0}': 'Odds – {0}',
  foldet: 'folds', checkt: 'checks', callt: 'calls', 'geht All-in': 'goes all-in', 'zahlt den Bring-in': 'posts the bring-in', 'setzt voll': 'completes the bet', 'erhöht auf {0}': 'raises to {0}', 'tauscht {0} Karten': 'swaps {0} {0|card|cards}', 'kauft {0} Spielchips nach': 'buys {0} more {0|chip|chips}', '{0} kauft {1} Chips nach': '{0} buys {1} more {1|chip|chips}',
  'Showdown – die beste Fünf-Karten-Hand gewinnt': 'Showdown – the best five-card hand wins', 'Showdown – Pots und Gewinnhände sind abgerechnet': 'Showdown – pots and winning hands are settled', 'Alle anderen haben gefoldet': 'Everyone else folded',
  'Abendstand vor dem neuen Spiel nach {0} Händen: {1}': 'Standings before the new game after {0} {0|hand|hands}: {1}', '{0} ({1}× nachgekauft)': '{0} (rebought {1}×)', 'niemand da': 'nobody here', 'Neues Spiel – alle haben wieder {0} Chips': 'New game – everyone is back to {0} {0|chip|chips}',
  '{0} möchte {1} {2} Chips schenken': '{0} wants to give {1} {2} {2|chip|chips}', '{0} schenkt {1} {2} Chips': '{0} gives {1} {2} {2|chip|chips}', '{0}: „{1}“': '{0}: “{1}”', '{0} lehnt das Geschenk von {1} ab': '{0} declines the gift from {1}', 'Das Geschenk von {0} an {1} ist abgelaufen': 'The gift from {0} to {1} has expired',
  '{0} hat nicht mehr genug Chips': '{0} no longer has enough chips', 'Host-Korrektur: {0} {1} → {2}': 'Host correction: {0} {1} → {2}',
  'Tischregeln geändert': 'Table rules changed', 'Tischregeln geändert – gilt ab der nächsten Hand': 'Table rules changed – effective from the next hand', 'Sprüche und Anstupsen geändert': 'Banter and nudging changed',
  'Das Spiel läuft': 'The game is on', 'Weiter geht’s': 'Off we go again', 'Update angekündigt – die nächste Hand startet erst nach dem Neustart': 'Update announced – the next hand starts after the restart',
  'Neu gemischt: {0} Decks im Schlitten': 'Reshuffled: {0} {0|deck|decks} in the shoe', 'kauft {0} nach': 'buys {0} more', 'setzt {0}': 'bets {0}', '{0} setzt diese Hand aus': '{0} sits this hand out', 'Karten: Dealer zeigt {0}': 'Cards: the dealer shows {0}',
  '{0} versichert ({1})': '{0} takes insurance ({1})', 'versichert {0}': 'insures for {0}', '{0} nimmt eine Karte: {1}': '{0} takes a card: {1}', 'Karte: {0}': 'Card: {0}', '{0} – über 21': '{0} – over 21', '{0} bleibt bei {1}': '{0} stands on {1}', 'bleibt bei {0}': 'stands on {0}',
  '{0} verdoppelt auf {1}: {2}': '{0} doubles to {1}: {2}', 'verdoppelt: {0}{1}': 'doubles: {0}{1}', ' – über 21': ' – over 21', '{0} teilt{1}': '{0} splits{1}', ' (Asse: je nur eine Karte)': ' (aces: only one card each)',
  'Dealer: {0} = {1}{2}': 'Dealer: {0} = {1}{2}', 'Dealer {0} – {1}': 'Dealer {0} – {1}', 'über 21 ({0})': 'over 21 ({0})', 'über 21 −{0}': 'over 21 −{0}', Blackjack: 'blackjack', 'Blackjack!': 'Blackjack!', 'Blackjack! +{0}': 'Blackjack! +{0}',
  'Blackjack gegen Blackjack: Push': 'Blackjack against blackjack: push', 'Dealer-Blackjack −{0}': 'Dealer blackjack −{0}', 'gewonnen ({0}) +{1}': 'won ({0}) +{1}', 'Push ({0})': 'Push ({0})', 'verloren ({0}) −{1}': 'lost ({0}) −{1}', 'Versicherung +{0}': 'Insurance +{0}', 'Versicherung −{0}': 'Insurance −{0}',
  'Niemand hat gesetzt – keine Hand': 'Nobody placed a bet – no hand', 'Der Dealer zeigt ein Ass – Versicherung?': 'The dealer shows an ace – insurance?', 'Der Dealer hat Blackjack!': 'The dealer has blackjack!', 'Der Dealer hat keinen Blackjack': 'The dealer does not have blackjack',

  // ---------- Würfel ----------
  '{0} würfelt': '{0} rolls', '{0} würfelt {1}': '{0} rolls {1}', 'würfelt {0}': 'rolls {0}', '{0} würfelt: {1}': '{0} rolls: {1}', '{0} würfelt eine {1}': '{0} rolls a {1}',
  // Kniffel
  '{0}: {1} {2} Punkte': '{0}: {1} {2} {2|point|points}', '{0}: {1} gestrichen': '{0}: {1} crossed out', '{0} gestrichen': '{0} crossed out', 'Kniffel!': 'Kniffel!', '{0} würfelt noch einen Kniffel: +50 Bonus': '{0} rolls another Kniffel: +50 bonus',
  '{0} Kniffel mit {1} Punkten ({2})': '{0} Kniffel with {1} {1|point|points} ({2})', '{0}: {1} in Spalte ×{2}': '{0}: {1} in column ×{2}', '{0} Dreifach-Kniffel mit {1} Punkten': '{0} Triple Kniffel with {1} {1|point|points}',
  Einser: 'Ones', Vierer: 'Fours', Fünfer: 'Fives', Sechser: 'Sixes', Dreierpasch: 'Three of a kind', Viererpasch: 'Four of a kind', 'Full House': 'Full house', 'Kleine Straße': 'Small straight', 'Große Straße': 'Large straight', Kniffel: 'Kniffel', Chance: 'Chance',
  // Würfelpoker
  '{0}. Wurf: {1}': 'Roll {0}: {1}', '{0} hört nach 1 Wurf auf – alle anderen würfeln höchstens 1×': '{0} stops after 1 roll – everyone else rolls once at most', '{0} hört nach {1} Würfen auf – alle anderen würfeln höchstens {2}×': '{0} stops after {1} {1|roll|rolls} – everyone else rolls {2}× at most',
  'Alle haben dasselbe – kein Strich': 'Everyone has the same – no strike', '{0} bekommt einen Strich ({1} von {2})': '{0} gets a strike ({1} of {2})', '{0} scheidet aus': '{0} is out', '{0} gewinnt Würfelpoker': '{0} wins Poker Dice',
  'Hohe Karte': 'High card', 'Ein Paar': 'One pair', 'Zwei Paare': 'Two pair', Drilling: 'Three of a kind', Vierling: 'Four of a kind', Fünfling: 'Five of a kind',
  // Mäxchen, Lügenwürfel, Schocken
  '{0} würfelt (glaubt die Ansage)': '{0} rolls (believes the claim)', '{0} sagt {1}': '{0} says {1}', '{0} gibt ungesehen weiter und sagt {1}': '{0} passes the cup on without looking and says {1}', 'ungesehen: {0}': 'unseen: {0}', 'Die Ansage muss höher sein als {0}': 'The claim must be higher than {0}',
  '{0} zweifelt – aufgedeckt: {1}. {2} hat geblufft': '{0} doubts – revealed: {1}. {2} was bluffing', '{0} zweifelt – aufgedeckt: {1}. Die Ansage stimmt': '{0} doubts – revealed: {1}. The claim was true', '{0} lässt Mäxchen gelten': '{0} accepts Mia', '{0} gewinnt Mäxchen!': '{0} wins Mia!', Mäxchen: 'Mia',
  '{0} bietet: mindestens {1} × {2}': '{0} bids: at least {1} × {2}', '{0} ruft „Lüge!“ – gezählt: {1} × {2}, geboten waren {3}. {4} verliert einen Würfel': '{0} calls “Liar!” – counted: {1} × {2}, the bid was {3}. {4} loses a die',
  '{0} hat keine Würfel mehr und scheidet aus': '{0} has no dice left and is out', '{0} gewinnt Lügenwürfel': '{0} wins Liar’s Dice', 'Es liegen nur {0} Würfel auf dem Tisch': 'There are only {0} {0|die|dice} on the table',
  '{0}: {1} ({2}× gewürfelt)': '{0}: {1} (rolled {2}×)', '{0} dreht zwei Sechsen zu einer Eins': '{0} turns two sixes into a one', 'Mehr als {0} Würfe gehen nicht': 'No more than {0} {0|roll|rolls} allowed', 'Schock aus von {0}!': 'Schock aus by {0}!',
  '{0} bekommt {1} Deckel vom Stapel ({2} von {3})': '{0} gets {1} {1|counter|counters} from the stack ({2} by {3})', '{0} gibt {1} {2} Deckel ({3})': '{0} gives {1} {2} {2|counter|counters} ({3})', '{0} hat keinen Deckel mehr und ist raus': '{0} has no counters left and is out',
  'Finale: {0} gegen {1}': 'Final: {0} against {1}', '{0} verliert die Halbzeit': '{0} loses the half', '{0} verliert die 1. Halbzeit': '{0} loses the first half', '{0} verliert die 2. Halbzeit – jetzt Finale: {1} gegen {2}': '{0} loses the second half – now the final: {1} against {2}',
  '{0} verliert beide Halbzeiten und damit das Spiel': '{0} loses both halves and with them the game', '{0} verliert das Finale und damit das Spiel': '{0} loses the final and with it the game', 'Schock aus': 'Schock aus',
  // Chicago, Shut the Box, Zehntausend, Risiko-Würfeln
  'Runde 1 von {0}: Zielzahl {1}': 'Round 1 of {0}: target {1}', 'Runde {0} von {1}: Zielzahl {2}': 'Round {0} of {1}: target {2}', '{0} würfelt {1} + {2} = {3}{4}': '{0} rolls {1} + {2} = {3}{4}', ' – Treffer, +{0}': ' – hit, +{0}',
  '{0} würfelt im Stechen {1} + {2} = {3}': '{0} rolls {1} + {2} = {3} in the tie-break', 'Stechen: {0}': 'Tie-break: {0}', 'Gleichstand mit {0} Punkten – Stechen zwischen {1}': 'Tied on {0} {0|point|points} – tie-break between {1}',
  'Stechen unentschieden ({0}) – {1} würfeln nochmal': 'Tie-break still level ({0}) – {1} roll again', '{0} gewinnt Chicago mit {1} Punkten': '{0} wins Chicago with {1} {1|point|points}',
  '{0} würfelt {1} = {2}': '{0} rolls {1} = {2}', 'Keine Klappen passen zur {0}': 'No flaps match the {0}', '{0} schließt {1}': '{0} shuts {1}', 'schließt {0}': 'shuts {0}', '{0} bekommt {1} Punkte': '{0} gets {1} {1|point|points}', '{0} Punkte': '{0} {0|point|points}',
  '{0}: Box geschlossen! Runde {1} gewonnen': '{0}: box shut! Wins round {1}', '{0} war noch nicht dran: {1} Punkte': '{0} had not had a turn yet: {1} {1|point|points}', 'Mit einem Würfel erst, wenn 7 bis {0} zu sind': 'One die only once 7 to {0} are shut', 'Die Klappen müssen zusammen genau {0} ergeben': 'The flaps must add up to exactly {0}',
  '{0} legt {1} heraus: +{2} (Zug {3})': '{0} sets aside {1}: +{2} (turn {3})', 'Alle sechs haben gepunktet – weiter mit allen sechs!': 'All six scored – carry on with all six!', 'Nichts punktet – {0} Punkte verloren': 'Nothing scores – {0} {0|point|points} lost', 'Nichts punktet – Zug vorbei': 'Nothing scores – turn over', 'Niete: −{0}': 'Bust: −{0}',
  '{0} schreibt {1} an (gesamt {2})': '{0} banks {1} (total {2})', 'schreibt {0} an': 'banks {0}', '{0} hat {1} erreicht – alle anderen haben noch einen Zug': '{0} has reached {1} – everyone else has one more turn', 'Zum Einstieg brauchst du mindestens {0} Punkte in einem Zug': 'To get on the board you need at least {0} {0|point|points} in one turn',
  '{0} würfelt eine 1 und verliert {1} ungesicherte Punkte': '{0} rolls a 1 and loses {1} unbanked {1|point|points}', 'Niete · {0} Zugpunkte verloren': 'Bust · {0} turn {0|point|points} lost', 'würfelt {0} · Zug {1}': 'rolls {0} · turn {1}',
  'sichert {0} Punkte': 'banks {0} {0|point|points}', '{0} sichert {1} Punkte (gesamt {2})': '{0} banks {1} {1|point|points} (total {2})', '{0} erreicht {1} Punkte und gewinnt': '{0} reaches {1} {1|point|points} and wins',
  // Würfelduell, Würfeljagd, Würfel-Auktion, Monsterwürfel
  '{0}: {1} Schaden': '{0}: {1} damage', '{0} übersteht das Würfelduell.': '{0} survives the dice duel.', '{0} gewinnt das Duell.': '{0} wins the duel.', 'Wurf {0}/{1}': 'Roll {0}/{1}', 'Wurf {0}/3': 'Roll {0}/3',
  '{0} Spieler erreichen die Zielkombination': '{0} {0|player|players} complete the target combination', '1 Spieler erreicht die Zielkombination': '1 player completes the target combination',
  '{0} kauft {1} Würfel für {2} Chips und würfelt {3} Punkte': '{0} buys {1} {1|die|dice} for {2} {2|chip|chips} and rolls {3} {3|point|points}', 'Kein Verkauf – alle Chips bleiben erhalten': 'No sale – everyone keeps their chips',
  '{0} Schaden · {1} Heilung · {2} Gegenschaden': '{0} damage · {1} healing · {2} counter-damage', 'Die Gruppe ist besiegt. Beim nächsten Mal klappt es!': 'The group is defeated. Better luck next time!', 'Alle Monster besiegt – die Gruppe gewinnt!': 'All monsters defeated – the group wins!',

  // ---------- Brettspiele ----------
  '{0} kann nicht mehr ziehen – {1} gewinnt!': '{0} has no moves left – {1} wins!',
  // Schach, Dame, Mühle, Reversi, Hex, Vier gewinnt, Backgammon
  '{0} gewinnt · {1}': '{0} wins · {1}', 'Remis · {0}': 'Draw · {0}', Matt: 'Checkmate', Patt: 'Stalemate', 'Ungenügendes Material': 'Insufficient material', 'Dreifache Stellungswiederholung': 'Threefold repetition', '50-Züge-Regel': 'Fifty-move rule',
  'Zeit abgelaufen': 'Time expired', 'Remis vereinbart': 'Draw agreed', Aufgegeben: 'Resigned',
  '{0} spielt Weiß und fängt an': '{0} plays white and goes first', '{0} {1} {2} → {3}{4}': '{0} {1} {2} → {3}{4}', '{0} {1}{2}': '{0} {1}{2}', schlägt: 'captures', ' und wird Dame': ' and becomes a king',
  '{0} gewinnt – {1} kann nicht mehr ziehen': '{0} wins – {1} has no moves left', 'Unentschieden – 50 Züge ohne Schlag und ohne Steinzug': 'Draw – 50 moves without a capture or a man moving',
  '{0} setzt': '{0} places a piece', '{0} springt': '{0} jumps', '{0} hat eine Mühle!': '{0} has a mill!', '{0} nimmt einen Stein von {1}': '{0} takes a piece from {1}', '{0} hat nur noch 2 Steine – {1} gewinnt!': '{0} has only 2 pieces left – {1} wins!',
  '{0} Züge ohne Schlagen – unentschieden': '{0} {0|move|moves} without a capture – draw', 'Dreimal dieselbe Stellung – unentschieden': 'Same position three times – draw',
  '{0} spielt Schwarz und fängt an': '{0} plays black and goes first', '{0} setzt auf {1} und dreht 1 Stein': '{0} plays {1} and flips 1 disc', '{0} setzt auf {1} und dreht {2} Steine': '{0} plays {1} and flips {2} {2|disc|discs}', '{0} kann nicht setzen und muss passen': '{0} has no move and must pass',
  '{0} gewinnt – {1}': '{0} wins – {1}', 'Unentschieden – {0}': 'Draw – {0}', '{0} verbindet beide Ränder und gewinnt.': '{0} connects both edges and wins.', '{0} gewinnt durch Aufgabe.': '{0} wins by resignation.',
  'Spalte {0}': 'Column {0}', '{0} wirft in Spalte {1}': '{0} drops into column {1}', '{0} hat {1} in einer Reihe und gewinnt!': '{0} has {1} in a row and wins!', 'zieht unten aus Spalte {0}': 'pops a disc out of column {0}', '{0} gewinnt nach dem Herausziehen': '{0} wins after the pop-out',
  '{0} war zu langsam – der Computer wirft': '{0} was too slow – the computer drops a disc', 'Das Feld ist voll – unentschieden': 'The board is full – draw', 'Keine legalen Züge – unentschieden': 'No legal moves – draw',
  Bar: 'Bar', '{0} gewinnt das Match': '{0} wins the match', '{0}: +{1} Matchpunkte': '{0}: +{1} match {1|point|points}', 'Match durch Aussteigen beendet': 'Match ended because a player left',
  // Domino, Mensch ärgere Dich nicht, Scrabble
  '{0} hat den höchsten Stein ({1}) und fängt an': '{0} has the highest tile ({1}) and goes first', '{0} zieht aus dem Vorrat': '{0} draws from the boneyard', '{0} ist alle Steine los und bekommt {1} Augen': '{0} has played every tile and scores {1} {1|pip|pips}',
  'Blockiert – {0}': 'Blocked – {0}', 'Blockiert: {0} hat die wenigsten Augen ({1}) und bekommt {2}': 'Blocked: {0} has the fewest pips ({1}) and scores {2}', 'Das Spiel ist blockiert – unentschieden': 'The game is blocked – draw',
  '{0} schlägt {1} – zurück ins Haus!': '{0} captures {1} – back to the start!', '{0} ist mit einer Figur im Ziel': '{0} brings a piece home', '{0} Mensch ärgere Dich nicht!': '{0} Ludo!',
  'legt {0} · Vorschau {1}': 'plays {0} · preview {1}', 'tauscht {0} Steine': 'swaps {0} {0|tile|tiles}', 'Beutel und Bank leer – Reststeine abgerechnet': 'Bag and rack empty – remaining tiles scored', 'Sechsmal gepasst – Reststeine abgerechnet': 'Six passes in a row – remaining tiles scored',
  // Schiffe versenken, Schatzinsel
  '{0} ist bereit': '{0} is ready', '{0} stellt nochmal um': '{0} rearranges the fleet', 'Alle Schiffe gesetzt – {0} schießt zuerst': 'All ships placed – {0} fires first', '{0}: {1} – Wasser': '{0}: {1} – miss', '{0} Wasser': '{0} miss', '{0}: {1} – Treffer': '{0}: {1} – hit', '{0} Treffer': '{0} hit',
  '{0}: {1} – {2} versenkt!': '{0}: {1} – {2} sunk!', '{0} versenkt!': '{0} sunk!', '{0} versenkt die ganze Flotte und gewinnt!': '{0} sinks the whole fleet and wins!', '{0} versenkt die Flotte mit einer Salve': '{0} sinks the fleet with a salvo',
  '{0} war zu langsam – es wird zufällig geschossen': '{0} was too slow – firing at random', 'Beide Flotten gleichzeitig versenkt – unentschieden': 'Both fleets sunk at the same time – draw', 'Beide Salven sind aufgedeckt': 'Both salvos are revealed',
  'Bitte alle {0} Schiffe setzen': 'Please place all {0} {0|ship|ships}', '{0} passt nicht aufs Meer': 'The {0} does not fit on the sea', Flugzeugträger: 'aircraft carrier', Schlachtschiff: 'battleship', Kreuzer: 'cruiser', Zerstörer: 'destroyer',
  'findet einen Schatz auf {0}s Insel': 'finds a treasure on {0}’s island', 'Inselrunde wegen Aussteigen abgebrochen – keine Wertung': 'Island round aborted because a player left – not scored',
  // Scotland Yard
  '{0} ist Mr. X. Die Fahndung beginnt.': '{0} is Mr. X. The hunt begins.', 'Mr. X · Zug {0}: {1}': 'Mr. X · move {0}: {1}', 'Mr. X · Zug {0}: {1} · Station {2}': 'Mr. X · move {0}: {1} · station {2}', '{0} · verdeckt': '{0} · hidden', '{0} · zeigt sich auf {1}': '{0} · surfaces at {1}', 'Doppelzug · {0}': 'Double move · {0}',
  Taxi: 'Taxi', Bus: 'Bus', 'U-Bahn': 'Underground', 'Black-Ticket': 'Black ticket', '{0} fasst Mr. X auf Station {1}.': '{0} catches Mr. X at station {1}.', 'Mr. X hat alle Fahndungsrunden überstanden.': 'Mr. X has survived every round of the hunt.',
  'Mr. X ist eingeschlossen. Die Detektive gewinnen.': 'Mr. X is trapped. The detectives win.', 'Die Detektive können nicht mehr ziehen. Mr. X entkommt.': 'The detectives cannot move any more. Mr. X escapes.',
  'Mr. X hat die Fahndung verlassen. Die Detektive gewinnen.': 'Mr. X has left the hunt. The detectives win.', 'Alle Detektive haben die Fahndung verlassen.': 'All detectives have left the hunt.',
  // Gebietskampf
  'Karte: {0} · {1}': 'Map: {0} · {1}', 'Meridia (42 Gebiete)': 'Meridia (42 territories)', 'Klein-Meridia (28 Gebiete)': 'Little Meridia (28 territories)', 'tauscht Karten: +{0} Truppen': 'trades cards: +{0} {0|army|armies}', '{0} tauscht einen Kartensatz gegen {1} Truppen{2}': '{0} trades a set of cards for {1} {1|army|armies}{2}', ' (+2 auf {0})': ' (+2 on {0})',
  '{0} greift {1} ({2}) von {3} an: {4} gegen {5}{6} – Verluste {7}:{8}{9}': '{0} attacks {1} ({2}) from {3}: {4} against {5}{6} – losses {7}:{8}{9}', ' (Blitz, {0} Würfe)': ' (blitz, {0} {0|roll|rolls})', ' – erobert!': ' – conquered!', 'zieht {0} nach': 'moves {0} in',
  '{0} ist ausgeschieden – {1} übernimmt die Karten': '{0} is eliminated – {1} takes over the cards', '{0} erfüllt die Mission und gewinnt.': '{0} completes the mission and wins.', '{0} beherrscht Meridia und gewinnt.': '{0} rules Meridia and wins.',
  // Städtehandel
  '{0} · {1} · Sieg bei {2} Punkten': '{0} · {1} · {2} {2|point|points} to win', 'Aurelia (3–4 Spieler)': 'Aurelia (3–4 players)', 'Groß-Aurelia (5–6 Spieler)': 'Greater Aurelia (5–6 players)', Einsteigerfeld: 'beginner layout', 'zufälliges Feld': 'random layout',
  'Dieses Brett ist für {0}–{1} Spieler – ändere das Brett in den Einstellungen': 'This board is for {0}–{1} {1|player|players} – change the board in the settings', 'Aufbau: Jeder setzt zwei Siedlungen mit Straße, in der zweiten Runde rückwärts.': 'Setup: everyone places two settlements with a road, in reverse order in the second round.',
  'Der Aufbau ist fertig – jetzt wird gewürfelt.': 'Setup is complete – time to roll the dice.', '{0} verlässt die Insel – die Gebäude bleiben als Hindernisse stehen': '{0} leaves the island – the buildings remain as obstacles',
  '{0} hat jetzt die längste Handelsstraße (+2 Punkte)': '{0} now has the longest trade road (+2 points)', 'Die längste Handelsstraße geht an niemanden': 'Nobody holds the longest trade road', '{0} hat jetzt die größte Rittermacht (+2 Punkte)': '{0} now has the largest army (+2 points)', 'Die größte Rittermacht geht an niemanden': 'Nobody holds the largest army',
  '{0} würfelt {1} + {2} = {3}': '{0} rolls {1} + {2} = {3}', '{0} – der Räuber kommt!': '{0} – here comes the robber!', '{0} – niemand bekommt etwas': '{0} – nobody gets anything', 'Wer mehr als 7 Karten hat, wirft die Hälfte ab: {0}': 'Anyone with more than 7 cards discards half: {0}', '{0} wirft {1} Karten ab': '{0} discards {1} {1|card|cards}', 'wirft {0} Karten ab': 'discards {0} {0|card|cards}',
  'Räuber → {0}': 'Robber → {0}', '{0} setzt den Räuber auf {1} ({2})': '{0} moves the robber to {1} ({2})', '{0} stiehlt eine Karte von {1}': '{0} steals a card from {1}', 'stiehlt von {0}': 'steals from {0}', 'baut {0}': 'builds {0}', '{0} baut {1}': '{0} builds {1}', '{0} und bekommt {1}': '{0} and gets {1}', '{0} (Straßenbau)': '{0} (road building)',
  'eine Straße': 'a road', 'eine Siedlung': 'a settlement', 'eine Stadt': 'a city', '{0} kauft eine Entwicklungskarte': '{0} buys a development card', '{0} spielt einen Ritter ({1})': '{0} plays a knight ({1})', '{0} spielt Straßenbau': '{0} plays road building', '{0} erfindet {1} und {2}': '{0} invents {1} and {2}',
  '{0} errichtet ein Monopol auf {1} und kassiert {2} Karten': '{0} sets up a monopoly on {1} and collects {2} {2|card|cards}', 'tauscht {0}:1 mit der Bank': 'trades {0}:1 with the bank', '{0} tauscht {1} {2} gegen 1 {3} ({4}:1)': '{0} trades {1} {2} for 1 {3} ({4}:1)',
  '{0} bietet {1} für {2}': '{0} offers {1} for {2}', 'tauscht mit {0}': 'trades with {0}', '{0} tauscht mit {1}: {2} gegen {3}': '{0} trades with {1}: {2} for {3}', nichts: 'nothing', '{0} gewinnt mit {1} Punkten und regiert nun Aurelia.': '{0} wins with {1} {1|point|points} and now rules Aurelia.',
  Holz: 'wood', Ton: 'clay', Wolle: 'wool', Korn: 'grain', Kupfer: 'copper', Wald: 'forest', Tongrube: 'clay pit', Weide: 'pasture', Acker: 'fields', Gebirge: 'mountains', Düne: 'dunes',
  Ritter: 'Knight', 'Bauwerk (1 Punkt)': 'Landmark (1 point)', Straßenbau: 'Road building', Erfindung: 'Invention', Handelsmonopol: 'Trade monopoly',
  // Monopoly, Monopoly Deal
  'Einladung an den Start: Ziehe auf Los und erhalte 2.': 'An invitation to the start: move to Go and collect 2.', 'Die Nachtruhe wurde gestört: ab ins Gefängnis.': 'You disturbed the peace at night: go to jail.',
  'Gutes Alibi: Behalte diese Karte für einen freien Ausgang.': 'A good alibi: keep this card to get out of jail for free.',
  'Ein Grundstück dieser Farbe gehört kostenlos dir. Eine vollständige fremde Farbgruppe bleibt geschützt.': 'One property of this colour is yours for free. A complete colour group of another player stays protected.',
  'Heute sind alle Farbgruppen geschützt – genieße eine Pause.': 'All colour groups are protected today – enjoy the break.',
  'Brett: {0}': 'Board: {0}', 'Spieleabend-Stadt': 'Game Night City', 'wählt {0}': 'chooses the {0}', '{0} landet auf {1}': '{0} lands on {1}', '{0} kauft {1} für {2}': '{0} buys {1} for {2}', 'kauft {0}': 'buys {0}', '{0} zahlt {1} an {2} · {3}': '{0} pays {1} to {2} · {3}', Bank: 'Bank', 'Miete {0}': 'Rent {0}',
  '{0} erhält {1} von Frei Parken': '{0} collects {1} from Free Parking', '{0} muss ins Gefängnis': '{0} goes to jail', '{0} wird versteigert – Mindestgebot 1': '{0} is up for auction – minimum bid 1', 'bietet {0} auf {1}': 'bids {0} on {1}', '{0} bleibt bei der Bank': '{0} stays with the bank',
  '{0}: {1}': '{0}: {1}', gebaut: 'built', 'Gebäude verkauft': 'building sold', 'Gruppe abgebaut': 'buildings of the group sold', belastet: 'mortgaged', ausgelöst: 'mortgage paid off', 'bietet {0} einen Handel an': 'offers {0} a trade',
  'ist bankrott – Besitz an {0}': 'is bankrupt – assets go to {0}', '{0} bleibt als Letzter übrig': '{0} is the last one left', 'Alle sind ausgeschieden': 'Everyone is out', 'Zeitlimit: {0} mit {1} Vermögen': 'Time limit: {0} with assets of {1}',
  'Kauf {0}': 'Purchase of {0}', 'Versteigerung {0}': 'Auction of {0}', 'Bau {0}': 'Building on {0}', 'Hypothek {0}': 'Mortgage on {0}', 'Hypothek auslösen {0}': 'Paying off the mortgage on {0}', 'Gebäude einer Farbgruppe verkauft': 'Buildings of a colour group sold', Handel: 'Trade', Bankrott: 'Bankruptcy', 'Gebäudeverwertung bei Bankrott': 'Building sales after bankruptcy',
  'Über Los': 'Passing Go', 'Genau auf Los': 'Landing on Go', 'Dritter Gefängnisversuch': 'Third attempt to leave jail', Gefängnisgebühr: 'Jail fee', Ereigniskarte: 'Chance card', Gemeinschaftskarte: 'Community card', Reparaturen: 'Repairs', Übernahmezinsen: 'Takeover interest',
  '{0} erhält 2 über Los': '{0} collects 2 for passing Go', '{0} kann nicht bezahlen. {1} mit {2} Geld': '{0} cannot pay. {1} with {2} in cash', '{0} Züge sind gespielt. {1} mit {2} Geld': '{0} {0|turn|turns} played. {1} with {2} in cash', 'Noch {0} Züge, dann gewinnt das meiste Geld': '{0} {0|turn|turns} left, then the most cash wins', 'Direkt ins Gefängnis – beim nächsten Zug 1 zahlen': 'Straight to jail – pay 1 on the next turn',
  'würfelt {0} · {1}': 'rolls {0} · {1}', Glück: 'Luck', 'Glück: weiter zum nächsten passenden Grundstück': 'Luck: on to the next matching property',
  Los: 'Go', Einkommensteuer: 'Income Tax', Gemeinschaft: 'Community', Ereignis: 'Chance', 'Gefängnis / Besuch': 'Jail / Just Visiting', 'Frei Parken': 'Free Parking', 'Gehe ins Gefängnis': 'Go to Jail', Zusatzsteuer: 'Luxury Tax',
  Zylinder: 'top hat', Auto: 'car', Hund: 'dog', Schiff: 'ship', Fingerhut: 'thimble', Schubkarre: 'wheelbarrow', Schuh: 'shoe', Katze: 'cat',
  'Der Spieleabend zieht um: ab zu Los, Startbonus inklusive.': 'Game night is moving: off to Go, starting bonus included.', 'Die Buchung steht: Besuch in der Mondallee.': 'The booking is confirmed: a visit to Mondallee.', 'Die Playlist ruft dich zum Musikplatz.': 'The playlist calls you to Musikplatz.',
  'Strom oder Wasser? Zum nächsten Werk; fremde Leitung kostet zehnmal einen neuen Wurf.': 'Power or water? On to the next utility; if someone else owns it, pay ten times a new roll.', 'Der nächste Zug fährt nur für dich. Zum nächsten Halt, fremdes Gleis kostet doppelt.': 'The next train runs just for you. On to the next station; someone else’s track costs double.',
  'Der Nachtzug wartet. Zum nächsten Halt, dort gilt die doppelte Miete.': 'The night train is waiting. On to the next station, where the rent is doubled.', 'Der Snackfonds zahlt eine Überraschungsprämie: 50.': 'The snack fund pays a surprise bonus: 50.', 'Dein Alibi überzeugt. Diese Freikarte fürs Gefängnis behalten.': 'Your alibi holds up. Keep this get-out-of-jail card.',
  'Die Chips stehen drei Plätze hinter dir. Drei Felder zurück.': 'The crisps are three seats behind you. Go back three spaces.', 'Zu laut gejubelt: direkt ins Gefängnis, ohne Startbonus.': 'You cheered too loudly: straight to jail, no starting bonus.', 'Renovierung vor dem Besuch: 25 je Haus, 100 je Hotel zahlen.': 'Renovation before the guests arrive: pay 25 per house and 100 per hotel.',
  'Mit dem Einkaufswagen geblitzt. 15 an die Bank.': 'Caught speeding with the shopping trolley. Pay 15 to the bank.', 'Treffpunkt Nordhalt. Falls du Los passierst, gibt es den Startbonus.': 'Meet at Nordhalt. If you pass Go, you collect the starting bonus.', 'Die letzte freie Lounge liegt am Schlossplatz. Geh dorthin.': 'The last free lounge is on Schlossplatz. Go there.',
  'Du hast alle eingeladen. Zahle jedem anderen 50 fürs Abendessen.': 'You invited everyone. Pay each other player 50 for dinner.', 'Dein Sparvertrag für neue Spiele ist fällig: 150 von der Bank.': 'Your savings plan for new games pays out: 150 from the bank.', 'Die Runde trifft sich am Anfang. Vorrücken auf Los.': 'The group meets at the start. Advance to Go.',
  'Die Bank hat zu viel Wechselgeld eingepackt. Du erhältst 200.': 'The bank packed too much change. You receive 200.', 'Die Eule braucht einen Pflasterverband. Zahle 50.': 'The owl needs a bandage. Pay 50.', 'Alte Spiele verkauft: 50 für deine Kasse.': 'Old games sold: 50 for your wallet.', 'Der Schlüssel steckt unter der Fußmatte. Freikarte behalten.': 'The key is under the doormat. Keep this get-out-of-jail card.',
  'Beim Schummeln erwischt: direkt ins Gefängnis.': 'Caught cheating: straight to jail.', 'Der Urlaubstopf wird aufgelöst: 100 für dich.': 'The holiday fund is paid out: 100 for you.', 'Portokasse wiedergefunden: 20.': 'Petty cash found again: 20.', 'Geburtstag! Alle anderen geben dir je 10.': 'It’s your birthday! Everyone else gives you 10.',
  'Die Versicherung ersetzt den umgekippten Tisch: 100.': 'The insurance pays for the knocked-over table: 100.', 'Neue Brille nach dem Würfeltreffer. Zahle 100.': 'New glasses after being hit by a die. Pay 100.', 'Spielekurs für Fortgeschrittene: 50 bezahlen.': 'Board game course for advanced players: pay 50.', 'Du erklärst die Regeln. Die Bank zahlt dir 25.': 'You explain the rules. The bank pays you 25.',
  'Frischer Anstrich: 40 je Haus, 115 je Hotel.': 'A fresh coat of paint: 40 per house, 115 per hotel.', 'Dein schönster Spielzug gewinnt den Publikumspreis: 10.': 'Your finest move wins the audience award: 10.', 'Ein ferner Spielefreund hinterlässt dir 100.': 'A distant gaming friend leaves you 100.',
  // Themenwelt „Schatten über Neuengland“: Felder, Figuren, Karten
  'Los · Alter Kai': 'Go · Old Quay', Kirchenkasse: 'Church Fund', Hafengebühr: 'Harbour Fee', 'Seltsame Begebenheit': 'Strange Occurrence', 'Zollturm · nur zu Besuch': 'Customs Tower · Just Visiting', 'Rast im Nebel': 'Rest in the Fog', 'Ab in den Zollturm': 'Off to the Customs Tower', Nebelsteuer: 'Fog Tax',
  Laterne: 'lantern', Kompass: 'compass', Rabe: 'raven', Anker: 'anchor', Taschenuhr: 'pocket watch', Schlüssel: 'key', Fernrohr: 'telescope', 'Schwarze Katze': 'black cat',
  'Ein Telegramm ruft dich zurück zum Hafen: ziehe vor auf {0} und kassiere den Startbonus.': 'A telegram calls you back to the harbour: advance to {0} and collect the starting bonus.', 'Im Nebel siehst du ein Licht in der {0}. Ziehe dorthin.': 'You see a light in the fog: {0}. Go there.', 'Die Glocke ruft. Ziehe vor zum {0}.': 'The bell is calling. Advance to {0}.',
  'Das Licht flackert. Ziehe zum nächsten Werk; gehört es jemand anderem, zahlst du das Zehnfache eines neuen Wurfs.': 'The light flickers. Go to the next utility; if someone else owns it, pay ten times a new roll.', 'Der letzte Zug fährt gleich ab. Ziehe zur nächsten Verbindung; gehört sie jemand anderem, zahlst du die doppelte Miete.': 'The last train is about to leave. Go to the next connection; if someone else owns it, pay double rent.',
  'Eine Laterne winkt dich zur nächsten Verbindung. Dort gilt die doppelte Miete.': 'A lantern waves you to the next connection, where the rent is doubled.', 'Im Treibgut liegt eine Messingkiste: 50 von der Bank.': 'There is a brass chest among the driftwood: 50 from the bank.', 'Ein alter Siegelbrief öffnet jede Tür. Behalte diese Karte, um den Zollturm zu verlassen.': 'An old sealed letter opens every door. Keep this card to leave the Customs Tower.',
  'Schritte hinter dir im Nebel. Gehe drei Felder zurück.': 'Footsteps behind you in the fog. Go back three spaces.', 'Der Hafenwächter hat dich gesehen: direkt in den Zollturm, ohne Startbonus.': 'The harbour guard has seen you: straight to the Customs Tower, no starting bonus.', 'Der Sturm hat Dächer abgedeckt: 25 je Haus, 100 je Leuchtturm zahlen.': 'The storm has torn off roofs: pay 25 per house and 100 per lighthouse.',
  'Nach Sonnenuntergang am Kai erwischt: 15 an die Bank.': 'Caught on the quay after sunset: pay 15 to the bank.', 'Treffpunkt {0}. Falls du dabei Los passierst, gibt es den Startbonus.': 'Meet at {0}. If you pass Go on the way, you collect the starting bonus.', 'Ein Brief ohne Absender lädt dich ins {0}. Geh dorthin.': 'A letter without a sender invites you to {0}. Go there.',
  'Du lädst alle zum Fischessen ein. Zahle jedem anderen 50.': 'You invite everyone to a fish supper. Pay each other player 50.', 'Eine verschollene Fracht wird ausgelöst: 150 von der Bank.': 'A lost cargo is redeemed: 150 from the bank.', 'Die Gemeinde sammelt sich am Kai. Vorrücken auf {0}.': 'The congregation gathers on the quay. Advance to {0}.',
  'Ein Irrtum der Hafenkasse zu deinen Gunsten: du erhältst 200.': 'A harbour office error in your favour: you receive 200.', 'Der Arzt kommt bei Nacht. Zahle 50.': 'The doctor calls at night. Pay 50.', 'Alte Seekarten verkauft: 50 für deine Kasse.': 'Old sea charts sold: 50 for your wallet.',
  'Der Pfarrer verbürgt sich für dich. Behalte diese Karte, um den Zollturm zu verlassen.': 'The parson vouches for you. Keep this card to leave the Customs Tower.', 'Beim Schmuggel ertappt: direkt in den Zollturm.': 'Caught smuggling: straight to the Customs Tower.', 'Die Versicherung zahlt für das gesunkene Boot: 100 für dich.': 'The insurance pays for the sunken boat: 100 for you.',
  'Im Mantelfutter finden sich 20.': 'You find 20 in the lining of your coat.', 'Dein Geburtstag im Gasthaus: alle anderen geben dir je 10.': 'Your birthday at the inn: everyone else gives you 10.', 'Ein Erbe aus der Stadt: 100.': 'An inheritance from the city: 100.', 'Neue Laternen fürs Haus. Zahle 100.': 'New lanterns for the house. Pay 100.',
  'Spende für die Rettungsbootstation: 50 bezahlen.': 'Donation to the lifeboat station: pay 50.', 'Du hilfst beim Entladen. Die Bank zahlt dir 25.': 'You help with the unloading. The bank pays you 25.', 'Teeren und Kalfatern: 40 je Haus, 115 je Leuchtturm.': 'Tarring and caulking: 40 per house, 115 per lighthouse.',
  'Dein Bild hängt im Postamt: 10 als Preis.': 'Your picture hangs in the post office: a prize of 10.', 'Ein entfernter Verwandter auf See hinterlässt dir 100.': 'A distant relative at sea leaves you 100.',
  'legt {0} M auf die Bank': 'banks {0} M', 'legt {0} ({1})': 'plays {0} ({1})', 'ordnet einen Joker zu {0}': 'moves a wild card to {0}', 'spielt {0} ({1}× verdoppelt)': 'plays {0} (doubled {1}×)', '{0} zahlt {1} M an {2}': '{0} pays {1} M to {2}', '{0} – ohne Wechselgeld': '{0} – no change given', '{0} – mehr ist nicht vorhanden': '{0} – that is all there is',
  'zahlt {0} M': 'pays {0} M', '{0} hat {1} vollständige Farbgruppen': '{0} has {1} complete colour sets', 'Nur noch ein Spieler übrig': 'Only one player left', 'Just Say No!': 'Just Say No!', 'Just Say No': 'Just Say No', 'Deal Breaker': 'Deal Breaker', 'Sly Deal': 'Sly Deal', 'Forced Deal': 'Forced Deal', 'Debt Collector': 'Debt Collector',
  "It's My Birthday": "It's My Birthday", 'Pass Go': 'Pass Go', Haus: 'House', Hotel: 'Hotel', 'Double the Rent': 'Double the Rent', Miete: 'Rent', Wunschmiete: 'Wild Rent', 'Grundstücks-Joker': 'a property wild card',
  Braun: 'Brown', Hellblau: 'Light blue', Pink: 'Pink', Orange: 'Orange', Dunkelblau: 'Dark blue', Bahnhof: 'Railway', Werk: 'Utility',
  // Spiel des Lebens
  'nimmt {0} Kredit auf': 'takes out a loan of {0}', 'tilgt 1 Kredit': 'repays 1 loan', 'tilgt {0} Kredite': 'repays {0} {0|loan|loans}', '{0} erhält 1 verdeckte Lebenskarte': '{0} gets 1 hidden life card', '{0} erhält {1} verdeckte Lebenskarten': '{0} gets {1} hidden life {1|card|cards}',
  '{0} beginnt das Studium (100.000 Studienkredit)': '{0} starts college (student loan of 100,000)', '{0} startet direkt ins Berufsleben': '{0} goes straight into working life', '{0} arbeitet als {1}': '{0} takes the job “{1}”', '{0} wählt {1}': '{0} chooses {1}', Karriere: 'a career', Familie: 'a family', 'den sicheren Weg': 'the safe path', 'das Wagnis': 'the risky path',
  'fährt {0} Felder': 'drives {0} {0|space|spaces}', '{0} passiert Zahltag: {1}': '{0} passes payday: {1}', 'Gehaltserhöhung: +20.000 an jedem Zahltag': 'Pay rise: +20,000 every payday', '{0} begrüßt {1} · {2} Geschenk je aktivem Mitspieler': '{0} welcomes {1} · a gift of {2} from each active player', Zwillinge: 'twins', 'ein Kind': 'a child',
  '{0} ist als {1}. im Ruhestand und erhält {2} Bonus-Lebenskarten': '{0} retires in place {1} and gets {2} bonus life {2|card|cards}', '{0} mit {1} Vermögen': '{0} with assets of {1}', Fahrt: 'Journey', Wagnis: 'Risk', 'Verkauf {0}': 'Sale of {0}',
  Stadtgärtnerin: 'City gardener', Quartierskoch: 'Neighbourhood cook', Werkstattmeisterin: 'Master mechanic', Bühnenbauer: 'Stage builder', Zugbegleiterin: 'Train conductor', Buchhändler: 'Bookseller', Wolkenforscherin: 'Cloud researcher', Brückenplaner: 'Bridge planner', Landärztin: 'Country doctor', Energieberater: 'Energy adviser',
  Spieleentwicklerin: 'Game developer', Mediationsprofi: 'Professional mediator', 'Apfelgarten-Häuschen': 'Apple Orchard Cottage', 'Atelier über den Dächern': 'Rooftop Studio', Sonnenblumenhof: 'Sunflower Farm', 'Hausboot Abendrot': 'Houseboat Sunset Glow', 'Alte Wassermühle': 'Old Watermill', 'Villa am Fuchshügel': 'Villa on Fox Hill', 'Buntes Stadthaus': 'Colourful Town House', 'Waldhaus mit Sternwarte': 'Forest House with Observatory',
  'Dein Start': 'Your start', Zahltag: 'Payday', Lebensmoment: 'Life moment', Überraschung: 'Surprise', Abschluss: 'Graduation', Hauskauf: 'House purchase', 'Familie / Karriere': 'Family / career', 'Sicher / Riskant': 'Safe / risky', Ruhestand: 'Retirement', Karrierechance: 'Career opportunity', Familienzuwachs: 'New arrival', Hochzeitsgeschenke: 'Wedding gifts',
  'Dein Marmeladenstand wird zum Dorftreff. Du bekommst 40.000.': 'Your jam stall becomes the village meeting place. You get 40,000.', 'Die Waschmaschine übt Stepptanz. Reparatur: 30.000.': 'The washing machine is practising tap dance. Repair: 30,000.', 'Eine vergessene Sammelkarte finanziert den Urlaub. Du bekommst 60.000.': 'A forgotten trading card pays for the holiday. You get 60,000.',
  'Das Dach hat jetzt ein ungeplantes Sternenfenster. Zahle 50.000.': 'The roof now has an unplanned skylight. Pay 50,000.', 'Du organisierst das Nachbarschaftsfest. Eine Lebenskarte!': 'You organise the neighbourhood party. One life card!', 'Familienzuwachs: Ein weiterer Sitz wird belegt.': 'The family grows: another seat is taken.', 'Doppelte Überraschung: Zwillinge steigen ein.': 'Double surprise: twins climb aboard.',
  'Dein Einsatz wird gesehen. Das Gehalt steigt um 20.000.': 'Your effort is noticed. Your salary goes up by 20,000.', 'Eine neue Stelle lockt. Wähle einen anderen Beruf.': 'A new job beckons. Choose a different career.', 'Der große Gartenwettbewerb: Drehe. 1–5 kostet 30.000, 6–10 bringt 70.000.': 'The big garden competition: spin. 1–5 costs 30,000, 6–10 earns 70,000.',
  'Eine Zugreise wird zum Abenteuer. Du erhältst eine Lebenskarte.': 'A train journey turns into an adventure. You get a life card.', 'Das selbstgebaute Regal hält – nach dem dritten Versuch. Material: 20.000.': 'The home-made shelf holds – at the third attempt. Materials: 20,000.', 'Dein Hörspiel gewinnt den Publikumspreis. Du bekommst 50.000.': 'Your audio drama wins the audience award. You get 50,000.',
  'Ein verlorener Hund findet durch dich nach Hause. Eine Lebenskarte!': 'A lost dog finds its way home thanks to you. One life card!', 'Die Familienfeier braucht einen größeren Tisch. Zahle 40.000.': 'The family party needs a bigger table. Pay 40,000.', 'Ein neues Hobby wird zum Nebenverdienst. Du bekommst 30.000.': 'A new hobby becomes a side income. You get 30,000.',

  // ---------- Partyspiele ----------
  'Runde {0}: {1} holt {2} Punkte': 'Round {0}: {1} scores {2} {2|point|points}', 'Runde {0}: keine Stimmen': 'Round {0}: no votes', '{0} – {1}× Volltreffer': '{0} – {1}× clean sweep', 'Wähle bis zu {0} fremde Antworten': 'Choose up to {0} {0|answer|answers} by other players',
  'Frage {0}: {1} holt {2} Punkte': 'Question {0}: {1} scores {2} {2|point|points}', 'Frage {0}: keine Tipps': 'Question {0}: no guesses', '{0} {1}: {2} holt die meisten Punkte ({3})': '{0} {1}: {2} scores the most points ({3})', '{0} {1}: niemand hat gepunktet': '{0} {1}: nobody scored',
  'Richtig: {0} – {1} lag am nächsten ({2})': 'Correct: {0} – {1} was closest ({2})', 'Richtig: {0} – niemand hat mitgeschätzt': 'Correct: {0} – nobody made a guess', 'Die nächsten Zahlen: {0}': 'The next numbers: {0}',
  'nicht abgegeben': 'not submitted', ungültig: 'invalid', '{0} von {1}': '{0} of {1}', '1 Folge, {0} Fehler': '1 sequence, {0} {0|mistake|mistakes}', '{0} Folgen, {1} Fehler': '{0} {0|sequence|sequences}, {1} {1|mistake|mistakes}', '{0} richtig, {1} falsch, {2} verpasst': '{0} right, {1} wrong, {2} missed',
  '{0} teilen sich den Sieg mit {1} verlorenen Punkten': '{0} share the win with {1} {1|point|points} lost', '{0} gewinnt mit {1} verlorenen Punkten': '{0} wins with {1} {1|point|points} lost',
  'Falscher gemeinsamer Code – {0} Strafsekunden': 'Wrong shared code – {0} penalty {0|second|seconds}', 'Bitte genau {0} Ziffern eintragen': 'Please enter exactly {0} {0|digit|digits}', 'Die Anlage ist überhitzt': 'The plant has overheated',
  'Eure Geschichte ist fertig – gemeinsam lesen!': 'Your story is finished – read it together!', 'Eure Geschichte ist fertig: {0} Sätze – gemeinsam lesen!': 'Your story is finished: {0} {0|sentence|sentences} – read it together!', 'Die Geschichte endet vorzeitig: zu wenige Mitspieler.': 'The story ends early: not enough players.', 'Bitte höchstens {0} Zeichen schreiben': 'Please write at most {0} {0|character|characters}',
  'Agentenrunde {0}': 'Agent round {0}', 'Die Agentenbilanz steht fest': 'The agents’ final scores are in', 'Die Agentenrunde wird ohne Wertung neu begonnen': 'The agent round restarts without scoring', 'Agentenpartie abgebrochen: Es fehlen Mitspieler': 'Agent game aborted: not enough players',
  // Tickendes Paket
  'Paket {0} von {1} tickt – {2} hat es': 'Parcel {0} of {1} is ticking – {2} has it', '{0}: {1} mit {2} – „{3}“': '{0}: {1} with {2} – “{3}”', 'Das Wort muss mit {0} anfangen': 'The word must start with {0}', '{0} war zu langsam und behält das Paket': '{0} was too slow and keeps the parcel',
  '💥 Das Paket platzt bei {0}! (1 Minuspunkt)': '💥 The parcel goes off with {0}! (1 penalty point)', '💥 Das Paket platzt bei {0}! ({1} Minuspunkte)': '💥 The parcel goes off with {0}! ({1} penalty {1|point|points})', '{0} hat die wenigsten Minuspunkte ({1})': '{0} has the fewest penalty points ({1})', '{0} haben die wenigsten Minuspunkte ({1})': '{0} have the fewest penalty points ({1})',
  Tier: 'Animal', 'Stadt in Deutschland': 'City in Germany', 'Obst oder Gemüse': 'Fruit or vegetable', Beruf: 'Job', Land: 'Country', 'Fluss oder See': 'River or lake', Automarke: 'Car make', Sportart: 'Sport', Getränk: 'Drink', Kleidungsstück: 'Piece of clothing', Musikinstrument: 'Musical instrument', Möbelstück: 'Piece of furniture',
  Vorname: 'First name', 'Gegenstand im Badezimmer': 'Something in the bathroom', 'Gegenstand in der Küche': 'Something in the kitchen', Fahrzeug: 'Vehicle', Farbe: 'Colour', Pflanze: 'Plant', Süßigkeit: 'Sweet', Körperteil: 'Part of the body', Schulfach: 'School subject', 'Brettspiel oder Kartenspiel': 'Board game or card game', Werkzeug: 'Tool',
  Insekt: 'Insect', 'Gewürz oder Kraut': 'Spice or herb', Gericht: 'Dish', 'Film oder Serie': 'Film or series', 'Berg oder Gebirge': 'Mountain or mountain range', Märchenfigur: 'Fairy-tale character', 'Etwas, das man im Urlaub braucht': 'Something you need on holiday',
  // Wer bin ich?
  'Jeder schreibt jetzt einen Begriff für einen zugelosten Mitspieler. Wer für wen schreibt, bleibt geheim.': 'Everyone now writes a word for a player drawn at random. Who writes for whom stays secret.', 'Alle Zettel hängen. Wer fängt an? – {0}': 'All notes are up. Who starts? – {0}', '{0} fragt: „{1}“': '{0} asks: “{1}”', '{0} fragt (per Voice)': '{0} asks (by voice)',
  '{0}:{1}, {2}× weiß nicht': '{0}:{1}, {2}× don’t know', 'Ja!': 'Yes!', '{0} hat {1} Fragen gebraucht und scheidet aus – der Begriff bleibt bis zum Schluss geheim': '{0} has used {1} {1|question|questions} and is out – the word stays secret until the end', '{0} rät: „{1}“ – zählt das?': '{0} guesses: “{1}” – does that count?', 'rät: {0}': 'guesses: {0}',
  '{0} lag mit „{1}“ daneben ({2}:{3}).': '{0} was wrong with “{1}” ({2}:{3}).', '{0} setzt die nächste Runde aus.': '{0} skips the next round.', '{0} setzt aus.': '{0} skips a turn.', '🎉 {0} hat es erraten: „{1}“ (Platz {2}, 1 Frage)': '🎉 {0} got it: “{1}” (place {2}, 1 question)', '🎉 {0} hat es erraten: „{1}“ (Platz {2}, {3} Fragen)': '🎉 {0} got it: “{1}” (place {2}, {3} {3|question|questions})',
  '{0} war am schnellsten': '{0} was the fastest', '{0} – {1} war am schnellsten': '{0} – {1} was the fastest', 'Das Zeitlimit des Abends ist um': 'The time limit is up', 'Niemand hat seinen Begriff erraten': 'Nobody guessed their word', 'Niemand ist mehr dran': 'Nobody has a turn left', 'Zu wenige Mitspieler – die Runde ist zu Ende': 'Not enough players – the round is over',
  'Einen Tipp gibt es nach {0} eigenen Fragen': 'You can get a hint after {0} {0|question|questions} of your own', '{0} bittet um einen Tipp – {1} schreibt ihn.': '{0} asks for a hint – {1} is writing it.', 'Tipp für {0}: „{1}“': 'Hint for {0}: “{1}”', '{0} war zu langsam – der Nächste ist dran': '{0} was too slow – next player',
  'Der Host hat {0} eigene Begriffe für diesen Abend gespeichert': 'The host saved {0} custom words for this evening', 'Der Host hat einen eigenen Begriff für diesen Abend gespeichert': 'The host saved one custom word for this evening', 'Eigene Begriffe entfernt': 'Custom words removed', 'Für {0} Mitspieler braucht die eigene Liste mindestens {1} Begriffe (Host-Menü)': 'For {0} {0|player|players} your own list needs at least {1} {1|word|words} (host menu)',
  // Werwolf
  'Das Spiel beginnt: {0} Spieler, davon 1 Werwolf. Jeder sieht nur seine eigene Rolle.': 'The game begins: {0} {0|player|players}, 1 of them a werewolf. Everyone sees only their own role.', 'Das Spiel beginnt: {0} Spieler, davon {1} Werwölfe. Jeder sieht nur seine eigene Rolle.': 'The game begins: {0} {0|player|players}, {1} of them werewolves. Everyone sees only their own role.',
  'Nacht {0}: Das Dorf schläft ein.': 'Night {0}: the village falls asleep.', 'Der Morgen graut: Niemand ist in der Nacht gestorben.': 'Dawn breaks: nobody died during the night.', 'Der Morgen graut: {0} ist in der Nacht gestorben.': 'Dawn breaks: {0} died during the night.', 'Der Morgen graut: {0} sind in der Nacht gestorben.': 'Dawn breaks: {0} died during the night.', '{0} ist gestorben.': '{0} has died.', '{0} sind gestorben.': '{0} have died.',
  'Tag {0}: Besprecht euch am Tisch – wer ist ein Werwolf?': 'Day {0}: discuss it at the table – who is a werewolf?', 'Abstimmung: Wer soll hingerichtet werden?': 'Vote: who should be executed?', 'Gleichstand oder keine Stimmen – niemand wird hingerichtet.': 'A tie or no votes – nobody is executed.',
  'Das Dorf richtet {0} hin (1 Stimme).': 'The village executes {0} (1 vote).', 'Das Dorf richtet {0} hin ({1} Stimmen).': 'The village executes {0} ({1} {1|vote|votes}).', '{0} war der Jäger und schießt noch einmal!': '{0} was the hunter and fires one last shot!', '{0} hat das Dorf verlassen.': '{0} has left the village.',
  'Das Dorf gewinnt – alle Werwölfe sind tot!': 'The village wins – all werewolves are dead!', 'Die Werwölfe gewinnen – sie haben das Dorf übernommen!': 'The werewolves win – they have taken over the village!', 'Die Verliebten gewinnen – gemeinsam gegen alle!': 'The lovers win – together against everyone!',
  '— Nacht {0} —': '— Night {0} —', 'Die Werwölfe wählen {0}.': 'The werewolves choose {0}.', 'Amor verliebt {0} und {1}.': 'Cupid makes {0} and {1} fall in love.', 'Die Seherin schaut {0} an: {1}.': 'The seer looks at {0}: {1}.', 'Die Hexe heilt {0}.': 'The witch heals {0}.', 'Die Hexe vergiftet {0}.': 'The witch poisons {0}.', '{0} stirbt aus Liebe.': '{0} dies of a broken heart.',
  'Der Jäger {0} schießt auf {1}.': 'The hunter {0} shoots at {1}.', 'Der Jäger {0} schießt auf niemanden.': 'The hunter {0} shoots at nobody.', Dorfbewohner: 'villager', Werwolf: 'werewolf', Seherin: 'seer', Hexe: 'witch', Amor: 'Cupid', Jäger: 'hunter',

  // ---------- Abgelehnte Aktionen: feste Gründe (new Error(…) in Räumen und Tischdiensten) ----------
  // Tisch
  'Bitte Pause oder Weiterspielen wählen': 'Please choose pause or resume', 'Gerade läuft kein Spiel': 'No game is running right now', 'Bitte gib einen Namen ein': 'Please enter a name',
  'Der Name ist schon vergeben': 'This name is already taken', 'Der Raum ist voll': 'The room is full', 'Dieses Spiel kann keine Runde abbrechen': 'This game cannot abort a round',
  'Nur der Host darf das': 'Only the host can do that', 'Nicht so schnell – höchstens alle 10 Sekunden': 'Not so fast – at most every 10 seconds', 'Ungültige Bot-Stufe': 'Invalid bot level',
  'Bot-Stufen lassen sich nur zwischen zwei Runden ändern': 'Bot levels can only be changed between two rounds', 'Bot nicht gefunden': 'Bot not found',
  'Bots kommen nur zwischen zwei Runden dazu': 'Bots can only be added between two rounds', 'Für dieses Spiel gibt es noch keinen Bot': 'There is no bot for this game yet',
  'Bots lassen sich zwischen zwei Runden entfernen': 'Bots can be removed between two rounds', 'Gerade ist kein Code frei': 'No code is free right now',
  'Das gibt es noch nicht – es steht auf der Liste der geplanten Spiele': 'This does not exist yet – it is on the list of planned games',
  'Diesen Tisch gibt es nicht (mehr). Prüf den Code.': 'This table does not exist (any more). Check the code.', 'Gerade sind zu viele Tische offen': 'Too many tables are open right now',
  'Du hast gerade sehr viele Tische erstellt. Warte ein paar Minuten.': 'You have just created a lot of tables. Wait a few minutes.', 'Zu viele falsche Codes. Warte ein paar Minuten.': 'Too many wrong codes. Wait a few minutes.',
  'Computer-Mitspieler haben keinen Browser-Zugang': 'Computer players have no browser access', 'Dieser Platz kann momentan nicht wiederaufgenommen werden.': 'This seat cannot be resumed right now.',
  'Zu viele neue Namen von deinem Anschluss. Warte ein paar Minuten.': 'Too many new names from your connection. Wait a few minutes.',
  'Diese Kartenwelt gibt es für dieses Spiel nicht': 'This card world does not exist for this game',
  'Nutze „Nächstes Programm-Spiel“ oder beende zuerst das Abendprogramm': 'Use “Next programme game” or end the evening programme first', 'Das wird hier schon gespielt': 'This is already being played here',
  'Wechseln geht erst, wenn die Runde vorbei ist': 'You can only switch once the round is over', 'Für die Abendplanung ist eine aktive Discord-Anmeldung erforderlich.': 'Evening planning needs an active Discord login.',
  'Variantenwechsel nur zwischen Partien und außerhalb eines laufenden Programms': 'The variant can only be changed between games and outside a running programme',
  'Für diese Variante sitzen zu viele Spieler am Tisch': 'Too many players are seated for this variant', 'Beende oder brich zuerst die laufende Partie ab': 'Finish or abort the running game first',
  'Du kannst dich nicht selbst entfernen': 'You cannot remove yourself', 'Ein Mensch muss Host bleiben': 'A human must remain host',
  'Während des Programms bleiben die Mitspieler fest': 'The players stay fixed during the programme', 'Beende zuerst das Abendprogramm': 'End the evening programme first',
  'Beende zuerst das Abendprogramm, um diese Einstellungen zu ändern': 'End the evening programme first to change these settings',
  'Dieses Programm läuft schon; du kannst zuschauen und beim nächsten mitspielen': 'This programme is already running; you can watch and join the next one', 'Wähle einen gültigen Programm-Modus': 'Choose a valid programme mode',
  'Ein Programm braucht 1 bis 12 Spiele': 'A programme needs 1 to 12 games', 'Dieses Spiel eignet sich nicht für diesen Party-Modus': 'This game is not suitable for this party mode',
  'Poker: Small Blind höchstens Big Blind, Startchips mindestens Big Blind': 'Poker: small blind at most big blind, starting chips at least big blind', 'Beende zuerst das laufende Programm': 'End the running programme first',
  'Erst am Tisch mitspielen, dann das Programm starten': 'Join the table first, then start the programme', 'Ordne jeden Mitspieler einem Team zu': 'Assign every player to a team',
  'Beide Teams brauchen mindestens einen Mitspieler': 'Both teams need at least one player', 'Bereite zuerst ein neues Programm vor': 'Prepare a new programme first',
  'Die aktuelle Partie läuft noch': 'The current game is still running', 'Gerade wartet kein Programm auf die nächste Partie': 'No programme is waiting for the next game right now',
  'Das Programm ist bereits beendet': 'The programme is already over', 'Das Spiel ist angehalten – der Host setzt es fort': 'The game is paused – the host will resume it', 'Du bist an keinem Tisch': 'You are not at any table',
  'Du spielst schon mit': 'You are already playing', 'Die Runde läuft schon': 'The round is already running', 'Ein neues Spiel geht nur zwischen zwei Runden': 'A new game can only start between two rounds',
  'Einstellungen gehen nur zwischen den Runden': 'Settings can only be changed between rounds', '{0} ist gerade ausgeschaltet': '{0} is switched off right now', 'Langsam – zu viele Anfragen': 'Slow down – too many requests',
  'Bitte melde dich erneut an.': 'Please log in again.',
  // Mehrere Spiele
  'Nachkaufen ist an diesem Tisch aus': 'Rebuys are off at this table', 'Gerade wird nicht gesetzt': 'There is no betting right now', 'So viele Chips hast du nicht': 'You do not have that many chips',
  'Du spielst gerade nicht mit': 'You are not playing right now', 'Diese Stufe ist beendet': 'This stage is over', 'Du bist nicht dran': 'It is not your turn',
  'Dieser Spielstand ist nicht mehr aktuell': 'This game state is out of date', 'Du spielst nicht in dieser Partie': 'You are not playing in this game', 'Dieses Spiel ist nicht mehr aktuell': 'This hand is out of date',
  'Das geht gerade nicht': 'That is not possible right now', 'Diese Karte ist nicht erlaubt – Farbe bzw. Trumpf bedienen': 'This card is not allowed – follow suit or trump',
  'Diese Karte hast du nicht': 'You do not have this card', 'Du hast schon gezogen – spiel die Karte oder sag „Weiter“': 'You have already drawn – play the card or say “Next”',
  'Erst die offene Entscheidung abschließen': 'Finish the open decision first', 'Teamspiel braucht vier Spieler': 'Team play needs four players', 'Dieses Feld gibt es nicht': 'This cell does not exist',
  'Die Karte hast du nicht': 'You do not have that card', 'Du kannst gerade nicht abstimmen': 'You cannot vote right now', 'Diese Karten hast du nicht': 'You do not have these cards', 'Ungültiger Betrag': 'Invalid amount',
  'Gerade läuft keine Partie': 'No game is running right now', 'Anstupsen ist an diesem Tisch aus': 'Nudging is off at this table', 'Das geht nicht': 'That is not possible', 'Es läuft schon eine Hand': 'A hand is already running',
  'Unbekannte Aktion': 'Unknown action', 'Der Tisch ist voll': 'The table is full', 'Du spielst nicht mit': 'You are not playing', 'Bitte schreib etwas hin': 'Please write something',
  'Gerade wird nicht abgestimmt': 'There is no voting right now', 'Gerade läuft keine Runde': 'No round is running right now', 'Gerade wird nicht geraten': 'There is no guessing right now',
  'Diese Variante ist noch nicht verfügbar': 'This variant is not available yet',
  // Gemeinsame Grundlagen
  'Zeichenspiele brauchen menschliche Mitspieler; entferne die Bots im Host-Menü': 'Drawing games need human players; remove the bots in the host menu',
  'Dieser Beitrag gehört nicht zur aktuellen Aufgabe': 'This entry does not belong to the current task', 'Gerade kannst du nicht zeichnen': 'You can’t draw right now', 'Zeichne erst etwas': 'Draw something first',
  'Gerade kannst du nicht abstimmen': 'You can’t vote right now', 'Wähle eine fremde Bildunterschrift': 'Choose someone else’s caption',
  'Du zeichnest oder hast den Begriff schon erraten': 'You are drawing or have already guessed the word', 'Schreib erst eine Vermutung': 'Type a guess first',
  'Warte kurz vor der nächsten Vermutung': 'Wait a moment before your next guess', 'Höchstens 60 Striche pro Bild': 'At most 60 strokes per picture', 'Ungültiger Zeichenstrich': 'Invalid stroke',
  'Das Bild ist voll; nutze Rückgängig oder weniger Striche': 'The picture is full; use Undo or fewer strokes', 'Ungültiger Zeichenpunkt': 'Invalid drawing point',
  'Mit „nur eigene Fragen“ braucht es mindestens eine eigene Frage (Host-Menü)': '“Only custom questions” needs at least one custom question (host menu)',
  'Gerade gibt es niemanden anzustupsen': 'There is nobody to nudge right now', 'Nur Mitspieler können anstupsen': 'Only players can nudge', 'Erst selbst fertig werden, dann anstupsen': 'Finish your own turn first, then nudge',
  'Eigene Fragen gehen nur zwischen den Partien': 'Custom questions can only be changed between games', 'Du schaust gerade zu': 'You are only watching right now', 'Du hast schon abgegeben': 'You have already submitted',
  'Dieses Spiel ist noch nicht beendet': 'This game is not over yet', 'Diese Variante gibt es nicht': 'This variant does not exist', 'Pot-Limit: höchstens {0}': 'Pot limit: at most {0}',
  'Gerade wird gezeichnet oder dein Beitrag ist schon fertig': 'People are drawing right now, or your entry is already finished', 'Schreib erst einen Begriff oder eine Beschreibung': 'Write a term or a description first',
  'Du kannst gerade keine Bildunterschrift abgeben': 'You cannot submit a caption right now', 'Schreib erst eine Bildunterschrift': 'Write a caption first',
  // Backgammon
  'Ungültiger Würfel': 'Invalid die', 'Dieser Zug ist nicht mehr aktuell': 'This move is out of date', 'Gerade darfst du nicht würfeln': 'You can’t roll right now',
  'Dieser Zug ist nicht erlaubt – alle nutzbaren Würfel sind Pflicht': 'This move is not allowed – you must play every die you can', 'Kein Zug zum Rückgängigmachen': 'No move to undo',
  'Zuerst alle nutzbaren Würfel spielen': 'Play every die you can first', 'Verdoppeln ist gerade nicht erlaubt': 'Doubling is not allowed right now', 'Keine gültige Würfelantwort': 'Not a valid answer to the double',
  'Das Spiel ist noch nicht beendet': 'The game is not over yet',
  // Blackjack
  'Der Mindesteinsatz ist höher als der Höchsteinsatz – bitte im Host-Menü ändern': 'The minimum bet is higher than the maximum bet – please change it in the host menu',
  'Setz dich erst an den Tisch': 'Take a seat at the table first', 'Nachkaufen geht erst, wenn du zu wenig Chips für den Mindesteinsatz hast': 'You can only rebuy once you have too few chips for the minimum bet',
  'Nachkaufen geht nur vor dem Setzen': 'You can only rebuy before betting', 'Gerade gibt es keine Versicherung': 'There is no insurance right now', 'Gerade nicht': 'Not right now',
  'Du spielst diese Hand nicht mit': 'You are not playing this hand', 'Du hast schon gesetzt': 'You have already bet', 'Schon entschieden': 'Already decided',
  'Der Einsatz ist zu klein für eine Versicherung': 'The bet is too small for insurance', 'Dafür hast du nicht genug Chips': 'You do not have enough chips for that',
  'Verdoppeln geht nur mit den ersten zwei Karten': 'You can only double on your first two cards', 'Nach dem Teilen wird an diesem Tisch nicht verdoppelt': 'There is no doubling after a split at this table',
  'Geteilt wird nur einmal': 'You can only split once', 'Teilen geht nur mit zwei Karten gleichen Werts': 'You can only split two cards of the same value', 'Höchsteinsatz {0}': 'Maximum bet {0}',
  // bot-strategies
  'Keine mehrstufige Strategie für dieses Spiel': 'No tiered strategy for this game',
  // Dame
  'Es besteht Schlagzwang – spring über einen Gegner': 'Capturing is compulsory – jump over an opponent', 'Dieser Zug ist nicht erlaubt': 'This move is not allowed',
  // Domino
  'Dieser Stein passt an kein Ende': 'This tile fits neither end', 'Wähl ein Ende der Kette': 'Choose an end of the chain', 'Du kannst anlegen – zieh nicht': 'You can play a tile – do not draw',
  'Der Vorrat ist leer – du musst aussetzen': 'The stock is empty – you have to pass', 'Du kannst anlegen': 'You can play a tile', 'Zieh erst aus dem Vorrat': 'Draw from the stock first',
  'Du musst mit {0} anfangen': 'You have to start with {0}',
  // Doppelagent
  'Mindestens ein Ort muss bleiben': 'At least one location must remain', 'Orte nur zwischen den Partien ändern': 'Locations can only be changed between games',
  'Wähle gültige Orte und lasse mindestens einen übrig': 'Choose valid locations and leave at least one', 'Diese Runde ist nicht mehr aktuell': 'This round is out of date',
  'Frage jemanden außer dir und dem vorigen Fragenden': 'Ask someone other than yourself and the previous questioner', 'Jeder darf einmal eine andere Person beschuldigen': 'Everyone may accuse another person once',
  'Diese Stimme ist nicht erlaubt': 'This vote is not allowed', 'Nur der Agent darf einen gültigen Ort raten': 'Only the agent may guess a valid location', 'Erst die Runde auflösen': 'Finish the round first',
  // Doppelkopf
  'Ungültiges Doppelkopfblatt': 'Invalid Doppelkopf deal', 'Eine Hochzeit braucht beide Kreuz-Damen': 'A marriage needs both queens of clubs', 'Diese Ansage ist jetzt nicht möglich': 'This announcement is not possible now',
  'Wähle gesund, Hochzeit oder ein Solo': 'Choose healthy, marriage or a solo',
  // Durak
  'Du verteidigst gerade': 'You are defending right now', 'Dieser Wert liegt noch nicht auf dem Tisch': 'This rank is not on the table yet',
  'So viele kann der Verteidiger nicht mehr schlagen': 'The defender cannot beat that many cards any more', 'Du verteidigst gerade nicht': 'You are not defending right now',
  'Diese Karte ist schon geschlagen': 'This card has already been beaten', 'Damit schlägst du die Karte nicht': 'That does not beat the card', 'Es gibt nichts zu nehmen': 'There is nothing to take',
  'Du musst angreifen': 'You have to attack',
  // Exploding-Deck
  'Ein Deck: 2–5 Spieler; doppeltes Deck: bis 10': 'One deck: 2–5 players; double deck: up to 10', 'Mehr als fünf Spieler brauchen das doppelte Deck': 'More than five players need the double deck',
  'Du spielst hier gerade nicht mit': 'You are not playing here right now', 'Diese Partie ist nicht mehr aktuell': 'This game is out of date', 'Diese Entscheidung gehört dir gerade nicht': 'This decision is not yours right now',
  'Wähle eine eigene Karte': 'Choose one of your own cards', 'Wähle einen anderen Mitspieler mit Karten': 'Choose another player who has cards', 'Wähle eigene verschiedene Karten': 'Choose different cards of your own',
  'Diese Karte wird hier nicht einzeln gespielt': 'This card cannot be played on its own here', 'Ein Paar oder Drilling braucht gleiche Sammelkarten': 'A pair or three of a kind needs matching collecting cards',
  'Wähle eine verlangte Kartenart': 'Choose the kind of card you want', 'Das Reaktionsfenster ist beendet': 'The reaction window has closed', 'Nur Einspruch stoppt eine Aktion': 'Only an objection stops an action',
  'Diese Reaktion ist nicht mehr aktuell': 'This reaction is out of date', 'Der Stapel ist leer': 'The pile is empty', 'Wähle eine gültige geheime Position': 'Choose a valid secret position',
  // UNO
  'Keine Farbwahl offen': 'No colour choice is open', 'Keine Anfechtung offen': 'No challenge is open', 'Wähle einen Mitspieler zum Tauschen': 'Choose a player to swap with',
  'Diese Karte ist gerade nicht spielbar': 'This card cannot be played right now', 'Bitte eine Farbe wählen': 'Please choose a colour', 'Wähle einen anderen aktiven Mitspieler': 'Choose another active player',
  'Diese Farbwahl ist gerade nicht möglich': 'This colour choice is not possible right now', 'Keine Plus-Karte zum Anfechten': 'No draw card to challenge', 'Erst eine Farbe wählen': 'Choose a colour first',
  'Du hast bereits gezogen': 'You have already drawn', 'Du musst eine passende Karte spielen': 'You have to play a matching card', 'Die gezogene Karte muss gespielt werden': 'The drawn card must be played',
  'Gerade niemanden zu erwischen': 'Nobody to catch right now', 'Gerade nicht nötig': 'Not necessary right now',
  // Five Card Draw
  'Mindestens zwei Spieler mit Chips nötig – bei null Chips neu einkaufen': 'At least two players need chips – buy in again at zero chips', 'Diese Hand oder Aktion ist nicht mehr aktuell': 'This hand or action is out of date',
  'Jetzt werden Karten getauscht': 'Cards are being exchanged now', 'Nur ganze Chips setzen': 'Bet whole chips only', 'Erst die Hand beenden': 'Finish the hand first', 'Erst mitspielen': 'Join the game first',
  'Neu einkaufen erst bei null Chips': 'You can only buy in again at zero chips', 'Ungültige Draw-Phase': 'Invalid draw phase', 'Du bist nicht mit Tauschen dran': 'It is not your turn to exchange',
  'Nur eigene verschiedene Karten tauschen': 'Exchange only different cards of your own',
  'Höchstens drei Karten tauschen – vier nur mit behaltenem Ass und Hausregel': 'Exchange at most three cards – four only if you keep an ace and the house rule is on',
  'Nicht genug Tauschkarten': 'Not enough cards left to exchange',
  // Gebietskampf (Risiko-inspiriert)
  'Es gibt keinen nächsten Schritt': 'There is no next step', 'Unbekannte Karte': 'Unknown map', 'Gebietskampf braucht zwei bis sechs Spieler': 'Territory Conquest needs two to six players',
  'Zuerst Truppen nachziehen': 'Move armies in first', 'Tauschen geht nur zu Beginn des Zuges': 'You can only trade cards at the start of your turn', 'Wähle drei verschiedene Karten': 'Choose three different cards',
  'Das ist kein gültiger Satz: dreimal gleich, dreimal verschieden oder mit Joker': 'That is not a valid set: three alike, three different, or with a wild card', 'Du hast keine Verstärkung mehr': 'You have no reinforcements left',
  'Tausche zuerst einen Kartensatz ein': 'Trade in a set of cards first', 'Das Gebiet gehört dir nicht': 'This territory is not yours', 'Ungültige Truppenzahl': 'Invalid number of armies',
  'Du bist nicht in der Verstärkung': 'You are not in the reinforcement phase', 'Setze zuerst alle Verstärkung ein': 'Place all your reinforcements first',
  'Angreifen geht nur in der Angriffsphase': 'You can only attack in the attack phase', 'Zuerst Truppen in das eroberte Gebiet nachziehen': 'Move armies into the conquered territory first',
  'Setze zuerst deine Verstärkung ein': 'Place your reinforcements first', 'Das Ausgangsgebiet gehört dir nicht': 'The territory you attack from is not yours', 'Wähle ein gegnerisches Gebiet': 'Choose an enemy territory',
  'Die Gebiete grenzen nicht aneinander': 'The territories do not share a border', 'Zum Angreifen braucht es mindestens zwei Truppen': 'You need at least two armies to attack', 'Ungültige Würfelzahl': 'Invalid number of dice',
  'Es gibt nichts nachzuziehen': 'There are no armies to move in', 'Du bist nicht in der Angriffsphase': 'You are not in the attack phase', 'Verschieben geht erst nach dem Angriff': 'You can only fortify after attacking',
  'Beide Gebiete müssen dir gehören': 'Both territories must be yours', 'Ungültige Truppenzahl (ein Truppe bleibt zurück)': 'Invalid number of armies (one army stays behind)',
  'Die Gebiete sind nicht über eigene Gebiete verbunden': 'The territories are not connected through your own',
  'Verstärke und greife zuerst an – oder beende die Verstärkung': 'Reinforce and attack first – or end the reinforcement phase',
  // Hearts
  'Hearts braucht vier Spieler oder die Hausregel mit drei/fünf Spielern': 'Hearts needs four players, or the house rule for three or five', 'Ungültiges Hearts-Blatt': 'Invalid Hearts deal',
  'Dieses Blatt ist nicht mehr aktuell': 'This hand is out of date', 'Gerade wird nicht weitergegeben': 'No cards are being passed right now', 'Deine Karten sind bereits abgegeben': 'You have already passed your cards',
  'Genau drei eigene verschiedene Karten auswählen': 'Choose exactly three different cards of your own', 'Dieser Stich ist nicht mehr aktuell': 'This trick is out of date',
  'Diese Karte ist nicht erlaubt: Farbe bedienen, Kreuz 2 und Herz-Regel beachten': 'This card is not allowed: follow suit and mind the 2 of clubs and hearts rules',
  'Dieses Blatt ist noch nicht beendet': 'This hand is not over yet',
  // Hex
  'Wähle ein freies Hex-Feld': 'Choose an empty hex cell', 'Die Tauschregel ist jetzt nicht verfügbar': 'The swap rule is not available now',
  // Mensch ärgere Dich nicht
  'Erst ziehen': 'Move a piece first', 'Diese Figur darf gerade nicht ziehen': 'This piece cannot move right now',
  // Kniffel
  'Drei Würfe sind vorbei – trag ein Feld ein': 'Your three rolls are used up – fill in a box', 'Alle Würfel liegen – trag ein Feld ein': 'All dice are kept – fill in a box',
  'Das Feld ist schon eingetragen': 'This box is already filled in', 'Mit der Joker-Regel geht dieses Feld gerade nicht': 'The Joker rule does not allow this box right now',
  'Wähle ein Feld in einer der drei Spalten': 'Choose a box in one of the three columns', 'Dieses Feld ist belegt oder durch die Joker-Regel gesperrt': 'This box is taken or blocked by the Joker rule',
  // Labyrinth-Brett
  'Diese Entscheidung ist nicht mehr aktuell': 'This decision is out of date', 'Eine markierte Reihe oder Spalte wählen': 'Choose a marked row or column',
  'Dieses Feld ist nicht über verbundene Gänge erreichbar': 'This square cannot be reached through connected paths',
  // Lügenbaron
  'Diese Frage ist nicht mehr aktuell': 'This question is out of date', 'Schreib eine plausible falsche Antwort': 'Write a plausible wrong answer',
  'Das ist die Wahrheit oder zu nah daran. Bitte neu schreiben.': 'That is the truth or too close to it. Please write another one.', 'Wähle eine fremde Antwort': 'Choose someone else’s answer',
  'Deine Stimme ist bereits abgegeben': 'You have already voted', 'Keine passende Bot-Lüge gefunden': 'No suitable bot lie found',
  // Lügenwürfel
  'Die Augenzahl geht von 1 bis 6': 'Dice values go from 1 to 6', 'Das Gebot muss höher sein: mehr Würfel oder dieselbe Anzahl mit höherer Augenzahl': 'The bid must be higher: more dice, or the same number with a higher value',
  'Es gibt noch kein Gebot': 'There is no bid yet',
  // Mäxchen
  'Du hast schon gewürfelt – jetzt ansagen': 'You have already rolled – now announce', 'Auf Mäxchen geht nur Anzweifeln oder Geltenlassen': 'Against Mia you can only doubt or accept',
  'Diesen Wert gibt es nicht': 'This value does not exist', 'Gerade gibt es nichts anzuzweifeln': 'There is nothing to doubt right now', 'Ungesehen weitergeben ist an diesem Tisch aus': 'Passing on unseen is off at this table',
  'Weitergeben geht nur mit dem Becher des Vorgängers': 'You can only pass on the previous player’s cup', 'Mäxchen kann man nicht überbieten': 'Mia cannot be beaten', 'Geltenlassen geht nur bei Mäxchen': 'You can only accept Mia',
  // Mau-Mau
  'Nach dem Ziehen darfst du nur die gezogene Karte spielen': 'After drawing you may only play the drawn card', 'Die Karte passt nicht': 'The card does not fit', 'Bitte eine Farbe wünschen': 'Please choose a suit',
  'Erst ziehen, dann weiter': 'Draw first, then continue', 'Gerade hat niemand etwas vergessen – zu spät oder zu früh': 'Nobody has forgotten anything right now – too late or too early',
  'Nur wer mitspielt, darf melden': 'Only players may report this', 'Dich selbst kannst du nicht erwischen – sag es lieber schnell': 'You cannot catch yourself – better say it quickly',
  'Das musst du gerade nicht sagen': 'You do not have to say that right now',
  // Meme-Duell
  'Ungültige Bilddaten': 'Invalid image data', 'Füge bis zu drei Textfelder hinzu': 'Add up to three text boxes', 'Ungültiger Text oder ungültige Position': 'Invalid text or invalid position',
  'Bildlimit erreicht oder Partie läuft': 'Image limit reached or game in progress', 'Das Bild braucht einen kurzen Titel': 'The picture needs a short title',
  'Dieser Upload ist nicht mehr aktiv': 'This upload is no longer active', 'Ungültiger Bildabschnitt': 'Invalid part of the image', 'Bildlimit erreicht': 'Image limit reached',
  'Bilder können nur zwischen Partien gelöscht werden': 'Pictures can only be deleted between games', 'Dieses Bild gibt es hier nicht': 'This picture does not exist here',
  'Aktiviere mindestens ein Meme-Paket': 'Turn on at least one meme pack', 'Meme-Duell erwartet menschliche Mitspieler': 'Meme Duel needs human players',
  'Dieser Beitrag kann nicht mehr eingereicht werden': 'This entry can no longer be submitted', 'Wähle eine Karte aus deiner Hand': 'Choose a card from your hand', 'Wähle einen fremden Beitrag': 'Choose someone else’s entry',
  // Mogeln
  'Wähl 1 bis 4 verschiedene Karten': 'Choose 1 to 4 different cards', 'Es liegt noch nichts zum Anzweifeln da': 'There is nothing to doubt yet', 'Das ist deine eigene Ansage': 'That is your own claim',
  // Monopoly
  'Ungültige Monopoly-Brettdatei': 'Invalid Monopoly board file', 'Doppelte Brett-ID': 'Duplicate board ID', 'Ungültige Brett-ID': 'Invalid board ID', 'Titel und 28 Grundstücksnamen angeben': 'Enter a title and 28 property names',
  'Alle Grundstücke brauchen einen Namen': 'Every property needs a name', 'Brett nicht gefunden': 'Board not found', 'Höchstens 20 eigene Bretter': 'At most 20 custom boards',
  'Die Brettdatei kann nicht gelesen werden. Sie bleibt erhalten; eigene Bretter sind vorübergehend schreibgeschützt.': 'The board file cannot be read. It is kept as it is; custom boards are read-only for now.',
  'Keine Junior-Auswahl offen': 'No Junior choice is open', 'Keine Tempowürfel-Auswahl offen': 'No speed die choice is open', 'Erst den Zug beenden': 'Finish the turn first',
  'Wähle eines der angebotenen Grundstücke': 'Choose one of the properties on offer', 'Junior hat keine Gebäude oder Hypotheken': 'Junior has no buildings or mortgages', 'Junior hat keinen Handel': 'Junior has no trading',
  'Junior kauft freie Grundstücke automatisch': 'Junior buys free properties automatically', 'Unbekannte Figur': 'Unknown token', 'Diese Figur ist schon gewählt': 'This token is already taken',
  'Brettwechsel nur zwischen Partien': 'The board can only be changed between games', 'Bretter zwischen Partien anlegen': 'Create boards between games', 'Unbekannte Spielfigur': 'Unknown token',
  'Erst die offene Entscheidung abschließen oder auf deinen Zug warten': 'Finish the open decision first, or wait for your turn', 'Nicht genug Bargeld': 'Not enough cash',
  'Du kannst gerade nicht würfeln': 'You cannot roll right now', 'Zu viele verkettete Ereignisse': 'Too many linked events', 'Du bist gerade nicht im Gefängnis': 'You are not in jail right now',
  'Keine Freikarte vorhanden': 'No jail card available', 'Freikarte oder 50 bezahlen wählen': 'Choose a jail card or pay 50', 'Hier gibt es gerade nichts zu kaufen': 'There is nothing to buy here right now',
  'Biete mindestens eins mehr und höchstens dein Bargeld': 'Bid at least one more and no more than your cash', 'Dein Höchstgebot bleibt verbindlich': 'Your highest bid is binding',
  'Dieses Grundstück gehört dir nicht': 'This property is not yours', 'Während dieser Entscheidung ist das nicht möglich': 'That is not possible during this decision',
  'Baue gleichmäßig in einer vollständigen, unbelasteten Farbgruppe': 'Build evenly in a complete colour group without mortgages', 'Der Gebäudevorrat reicht nicht': 'There are not enough buildings in the supply',
  'Gebäude müssen gleichmäßig verkauft werden': 'Buildings must be sold evenly',
  'Für den Hotelabbau fehlen vier Häuser; die gesamte Gruppe kann verkauft werden': 'Four houses are missing to break up the hotel; you can sell the whole group',
  'Erst alle Gebäude der Farbe verkaufen; eine Hypothek geht nur einmal': 'Sell all buildings of this colour first; a property can only be mortgaged once', 'Keine Hypothek vorhanden': 'There is no mortgage',
  'Unbekannte Grundstücksaktion': 'Unknown property action', 'Geld, Freikarten oder Grundstücke stimmen nicht': 'The money, jail cards or properties do not add up',
  'Nur eigene unbebaute Grundstücke handeln': 'You can only trade your own properties without buildings', 'Handel geht gerade nicht': 'Trading is not possible right now', 'Das Angebot ist leer': 'The offer is empty',
  'Kein Angebot an dich': 'There is no offer for you', 'Das Geld reicht nicht für die sofortigen 10 % Übernahmezinsen': 'You do not have enough money for the 10% interest due on transfer',
  'Erst mögliche Gebäudeverkäufe und Hypotheken nutzen': 'Sell buildings and take out mortgages first where possible', 'Erst würfeln und das Feld abschließen': 'Roll first and finish the space',
  'Wähle einen weißen Würfel oder deren Summe': 'Choose one of the white dice or their sum', 'Wähle ein Feld': 'Choose a space',
  // Monopoly Deal
  'Erst die offene Aktion abschließen': 'Finish the open action first', 'Diese Handkarte hast du nicht': 'You do not have this hand card', 'Satz nicht gefunden': 'Set not found', 'Farbe nicht erlaubt': 'Colour not allowed',
  'Dieser Satz ist voll oder hat eine andere Farbe': 'This set is full or has another colour', 'Grundstück nicht gefunden': 'Property not found',
  'Grundstücke gehören in die Auslage': 'Properties belong on the table in front of you', 'Diese Grundstücksfarbe ist nicht erlaubt': 'This property colour is not allowed',
  'Erst die offene Forderung abschließen': 'Finish the open demand first', 'Diesen Joker kannst du nicht so umlegen': 'You cannot move this wild card like that', 'Der Joker liegt schon dort': 'The wild card is already there',
  'Diese Karte wirkt nur als Reaktion oder zusammen mit Miete': 'This card only works as a reaction or together with rent', 'Dafür kannst du keine Miete verlangen': 'You cannot charge rent for that',
  'Die Mietverdopplung passt nicht in deine drei Aktionen': 'Doubling the rent does not fit into your three actions', 'Deal Breaker braucht einen vollen Satz': 'Deal Breaker needs a full set',
  'Ein voller Satz ist gegen Einzeltausch geschützt': 'A full set is protected from single swaps', 'Tausche aus einem unfertigen eigenen Satz': 'Swap from an unfinished set of your own',
  'Gebäude brauchen einen passenden vollen Straßensatz; ein Hotel braucht ein Haus': 'Buildings need a matching full street set; a hotel needs a house',
  'Gerade gibt es keinen Widerspruch': 'There is nothing to object to right now', 'Du hast kein Just Say No': 'You do not have a Just Say No', 'Wähle deine Zahlungskarten': 'Choose the cards you pay with',
  'Nur eigene Bank und ausgelegte Werte bezahlen': 'Pay only from your own bank and the cards in front of you', 'Zahle den Betrag oder alle verfügbaren Werte': 'Pay the amount, or everything you have',
  'Wähle genau die überzähligen Handkarten': 'Choose exactly the surplus hand cards',
  // Mühle
  'Erst einen Stein entfernen': 'Remove a piece first', 'Du hast keine Steine mehr zum Setzen – jetzt wird gezogen': 'You have no pieces left to place – now you move', 'Der Punkt ist nicht frei': 'The point is not free',
  'Erst alle Steine setzen': 'Place all pieces first', 'Das ist nicht dein Stein': 'That is not your piece', 'Nur entlang der Linie auf den Nachbarpunkt': 'Only along the line to a neighbouring point',
  'Gerade gibt es nichts zu schlagen': 'There is nothing to capture right now', 'Dort steht kein gegnerischer Stein': 'There is no opposing piece there', 'Steine in einer Mühle sind geschützt': 'Pieces in a mill are protected',
  // Texas Hold'em
  'Platz ist nicht frei': 'The seat is taken', 'Spieler ist noch in der Hand': 'The player is still in the hand', 'Mindestens 2 Spieler mit Chips nötig': 'At least 2 players with chips are needed',
  'Du bist nicht am Zug': 'It is not your turn', 'Check nicht möglich, du musst callen oder folden': 'You cannot check; you have to call or fold', 'Nichts zu callen': 'There is nothing to call',
  'Erhöhen ist gerade nicht erlaubt': 'Raising is not allowed right now', 'Das ist keine Erhöhung': 'That is not a raise', 'Es läuft keine Hand': 'No hand is running',
  'Gerade nichts zu zeigen': 'There is nothing to show right now', 'Du sitzt schon': 'You are already seated',
  'Du setzt noch eine Hand aus. Sobald die nächste Hand läuft, kannst du wieder einsteigen.': 'You are sitting out one more hand. You can rejoin once the next hand is running.',
  'Du sitzt nicht am Tisch': 'You are not sitting at the table', 'Setz dich zuerst an den Tisch': 'Take a seat at the table first',
  'Nachkaufen geht erst, wenn du keine Chips mehr hast': 'You can only rebuy when you have no chips left', 'Warte bis die Hand vorbei ist': 'Wait until the hand is over',
  'Ein neues Spiel geht nur zwischen zwei Händen': 'A new game can only start between two hands', 'Chips verschenken ist an diesem Tisch aus': 'Giving away chips is off at this table',
  'Chips verschenken geht nur zwischen zwei Händen': 'Chips can only be given away between two hands', 'Diesen Spieler gibt es nicht': 'This player does not exist',
  'Bitte einen Betrag über 0 eingeben': 'Please enter an amount above 0', 'Du hast schon ein offenes Angebot – warte auf die Antwort': 'You already have an open offer – wait for the answer',
  'Dieses Angebot gibt es nicht mehr': 'This offer no longer exists', 'Annehmen geht erst, wenn die Hand vorbei ist': 'You can only accept once the hand is over',
  'Chips korrigieren geht nur zwischen zwei Händen': 'Chips can only be corrected between two hands', 'Spieler nicht gefunden': 'Player not found', 'Gerade läuft keine Hand': 'No hand is running right now',
  'Es müssen mindestens 2 Spieler mit Chips sitzen, die nicht gerade Pause machen': 'At least 2 players with chips must be seated and not on a break', 'Die Hand läuft noch': 'The hand is still running', 'Das Spiel ist gerade angehalten': 'The game is paused right now',
  'Unbekannte Vorab-Aktion': 'Unknown advance action', 'Vorab-Aktionen gehen nur, solange du in der Hand bist': 'Advance actions only work while you are in the hand',
  'Check geht gerade nicht – es wurde gesetzt': 'You cannot check right now – there is a bet', 'Nur wer am Tisch sitzt, kann anstupsen': 'Only players at the table can nudge',
  // Präsident
  'Wähl Karten gleichen Werts': 'Choose cards of the same rank', 'Nur Karten gleichen Werts, höchstens vier': 'Only cards of the same rank, at most four', 'Das ist nicht höher': 'That is not higher',
  'Du musst ausspielen': 'You have to lead',
  // Reversi
  'Dort kannst du nichts einschließen': 'You cannot trap anything there',
  // Schach
  'Dieser Schachzug ist nicht mehr aktuell': 'This chess move is out of date', 'Dieser Schachzug ist nicht erlaubt': 'This chess move is not allowed', 'Nur Mitspieler können das entscheiden': 'Only players can decide that',
  'Die Bedenkzeit ist abgelaufen': 'Your time has run out', 'Remis ist bereits angeboten': 'A draw has already been offered', 'Kein fremdes Remisangebot': 'There is no draw offer from your opponent',
  'Chess960: 0–959': 'Chess960: 0–959',
  // Schätzmeister
  'Gerade wird nicht geschätzt': 'There is no estimating right now', 'Bitte eine Zahl eingeben, zum Beispiel 206 oder 3,5': 'Please enter a number, for example 206 or 3.5',
  // Schatzinsel
  'Diese Inselrunde ist nicht mehr aktuell': 'This island round is out of date', 'Deine Insel ist bereits vorbereitet': 'Your island is already prepared',
  'Verschiedene Felder für genau deine Schätze wählen': 'Choose different squares for exactly your treasures', 'Dieser Grabungszug ist nicht mehr aktuell': 'This dig is out of date',
  'Ein noch verdecktes Feld auf einer fremden aktiven Insel wählen': 'Choose a covered square on another active island',
  // Schiffe versenken
  'Schiffe dürfen sich nicht überlappen': 'Ships must not overlap', 'Schiffe dürfen sich nicht berühren – auch nicht über Eck': 'Ships must not touch – not even at the corners', 'Keine Aufstellung gefunden': 'No layout found',
  'Deine Flotte steht schon': 'Your fleet is already placed', 'Gerade nicht möglich': 'Not possible right now', 'Wähle deine ganze Salve und schicke sie gemeinsam ab': 'Choose your whole salvo and fire it together',
  'Erst müssen alle ihre Schiffe setzen': 'Everyone has to place their ships first', 'Da hast du schon hingeschossen': 'You have already fired there', 'Gerade ist keine Salve möglich': 'A salvo is not possible right now',
  'Deine Salve ist verbindlich abgegeben': 'Your salvo is final', 'Wähle genau so viele neue Ziele wie eigene Schiffe übrig sind': 'Choose exactly as many new targets as you have ships left',
  // Schlagfertig
  'Gerade wird nicht geschrieben': 'There is no writing right now', 'Diese Aufgabe gehört dir nicht': 'This task is not yours', 'Du kannst hier nicht abstimmen': 'You cannot vote here',
  'Die Autoren stimmen nicht mit ab': 'The authors do not vote', 'Wähle eine der beiden Antworten': 'Choose one of the two answers',
  // Schocken
  'Sechsen drehen ist an diesem Tisch aus': 'Turning sixes is off at this table', 'Jetzt geht kein Wurf mehr': 'You cannot roll any more now', 'Dafür braucht es zwei Sechsen': 'That needs two sixes',
  'Nach dem Drehen musst du die zweite Sechs erneut würfeln': 'After turning, you have to roll the second six again',
  // Schwimmen
  'Diese Karte gibt es nicht': 'This card does not exist', 'Schieben ist an diesem Tisch aus': 'Passing is off at this table', 'Es hat schon jemand geklopft': 'Somebody has already knocked',
  'Klopfen geht erst ab der zweiten Runde': 'You can only knock from the second round on',
  // Scotland Yard
  'Rollen lassen sich nur zwischen den Partien ändern': 'Roles can only be changed between games', 'Mr. X muss am Tisch mitspielen': 'Mr. X has to play at the table', 'Ungültiger Fahndungszug': 'Invalid move',
  'Diese Verbindung ist mit deinen Tickets nicht erreichbar': 'You cannot take this connection with your tickets', 'Dieser Doppelzug ist nicht möglich': 'This double move is not possible',
  // Scrabble
  'Dieser Spielzug ist nicht mehr aktuell': 'This move is out of date', 'Nur die anderen Spieler prüfen den Zug': 'Only the other players check the move', 'Prüfung bestätigen oder anzweifeln': 'Accept or challenge the move',
  'Deine Prüfung ist bereits abgegeben': 'You have already checked this move', 'Stimme einmal über fremde Wörter ab': 'Vote once on other players’ words',
  'Tauschen nur mit mindestens sieben Steinen im Beutel': 'You can only exchange while at least seven tiles are in the bag', 'Eigene Steine zum Tauschen wählen': 'Choose tiles of your own to exchange',
  'Lege 1 bis 7 eigene Steine': 'Place 1 to 7 tiles of your own', 'Dieses Feld ist nicht frei': 'This square is not free', 'Nur eigene verschiedene Steine legen': 'Place only different tiles of your own',
  'Joker braucht einen Buchstaben A–Z, Ä, Ö oder Ü': 'The blank needs a single letter, A–Z or an umlaut', 'Alle neuen Steine müssen in einer Linie liegen': 'All new tiles must be in one line',
  'Das Wort darf keine Lücke enthalten': 'The word must not have a gap', 'Das erste Wort muss über die Mitte gehen': 'The first word must cross the centre', 'Lege an vorhandene Wörter an': 'Connect to words already on the board',
  'Mindestens ein Wort aus zwei Buchstaben legen': 'Place at least one word of two letters',
  // 6 nimmt!
  'Du wählst gerade keine Karte': 'You are not choosing a card right now', 'Deine Karte ist schon verdeckt gewählt': 'Your card has already been chosen face down', 'Diese Reihe ist nicht erlaubt': 'This row is not allowed',
  // Seven Card Stud
  'Stud braucht 2 bis 7 Spieler mit Chips': 'Stud needs 2 to 7 players with chips', 'Zuerst Bring-in oder volle kleine Wette setzen': 'Post the bring-in or the full small bet first',
  'Nicht genug Chips für die volle Wette': 'Not enough chips for the full bet', 'Nicht genug Karten für Stud': 'Not enough cards for stud',
  // Shut the Box
  'Erst Klappen schließen': 'Close some shutters first', 'Diese Klappe ist schon zu': 'This shutter is already closed',
  // Skat
  'Ungültiges Skatblatt': 'Invalid Skat deal', 'Reize einen Wert oder passe': 'Bid a value or pass', 'Das Gebot muss höher sein als das letzte': 'The bid must be higher than the last one',
  'Halte das Gebot oder passe': 'Hold the bid or pass', 'Drücke genau zwei eigene Karten': 'Discard exactly two of your own cards', 'Wähle Farbspiel, Grand oder Null': 'Choose a suit game, Grand or Null',
  'Wähle die Trumpffarbe': 'Choose the trump suit', 'Ouvert ist bei Farbspiel und Grand nur als Handspiel erlaubt': 'Ouvert is only allowed in a hand game for suit games and Grand',
  'Schneider und Schwarz lassen sich nur im Handspiel ansagen': 'Schneider and Schwarz can only be announced in a hand game',
  // Spiel des Lebens
  'Du bist gerade nicht aktiv': 'You are not active right now', 'Ungültiges Drehrad-Ergebnis': 'Invalid spinner result', 'Wähle 1–20 Kredite zu je 50.000': 'Choose 1–20 loans of 50,000 each',
  'Tilgung kostet 60.000 je offenem Kredit': 'Repaying costs 60,000 per open loan', 'Keine Wahl offen': 'No choice is open', 'Studium oder Beruf wählen': 'Choose college or a job',
  'Wähle einen der angebotenen Berufe': 'Choose one of the jobs on offer', 'Wähle ein angebotenes Haus': 'Choose a house on offer', 'Wähle einen der beiden Wege': 'Choose one of the two paths',
  'Diese Auswahl ist nicht möglich': 'This choice is not possible',
  // Städtehandel
  'Unbekannte Brettgröße': 'Unknown board size', 'Diese Karte kann man nicht ausspielen': 'This card cannot be played', 'Städtehandel braucht zwei bis sechs Spieler': 'City Trade needs two to six players',
  'Das geht jetzt nicht': 'That is not possible now', 'Ungültige Rohstoffe': 'Invalid resources', 'Du musst nichts abwerfen': 'You do not have to discard anything', 'Wirf genau {0} Karten ab': 'Discard exactly {0} {0|card|cards}',
  'Du hast diese Rohstoffe nicht': 'You do not have these resources', 'Der Räuber muss auf ein anderes Feld': 'The robber has to move to another hex',
  'Von diesem Spieler kannst du nicht stehlen': 'You cannot steal from this player', 'Ungültiger Bauplatz': 'Invalid building site', 'Jetzt nur Straßen': 'Only roads now',
  'Du hast keine Bauteile dieser Art mehr': 'You have no pieces of this kind left', 'Dir fehlen Rohstoffe': 'You are missing resources', 'Hier darf keine Siedlung stehen': 'A settlement is not allowed here',
  'Nur eine eigene Siedlung wird zur Stadt': 'Only a settlement of your own can become a city', 'Diese Kante gibt es nicht': 'This edge does not exist', 'Hier liegt schon eine Straße': 'There is already a road here',
  'Du hast keine Straßen mehr': 'You have no roads left', 'Die Straße muss an deine Straßen oder Gebäude anschließen': 'The road must connect to your roads or buildings', 'Setze zuerst eine Siedlung': 'Place a settlement first',
  'Setze jetzt eine Straße': 'Place a road now', 'Die Straße muss an deine neue Siedlung anschließen': 'The road must connect to your new settlement', 'Der Kartenstapel ist leer': 'The card deck is empty',
  'Pro Zug nur eine Entwicklungskarte': 'Only one development card per turn', 'Diese Karte hast du gerade erst gekauft': 'You have only just bought this card', 'Du hast diese Karte nicht': 'You do not have this card',
  'Du kannst keine Straße mehr legen': 'You cannot place any more roads', 'Wähle zwei Rohstoffe': 'Choose two resources', 'Die Bank hat nicht genug davon': 'The bank does not have enough of that',
  'Wähle einen Rohstoff': 'Choose a resource', 'Wähle zwei verschiedene Rohstoffe': 'Choose two different resources', 'Du brauchst {0}× {1} für diesen Tausch': 'You need {0}× {1} for this trade',
  'Die Bank hat davon nichts mehr': 'The bank has none of that left', 'Genug Angebote in diesem Zug': 'Enough offers for this turn',
  'Ein Angebot braucht etwas zum Geben und etwas zum Bekommen': 'An offer needs something to give and something to get', 'Denselben Rohstoff kann man nicht tauschen': 'You cannot trade a resource for itself',
  'Du hast nicht genug zum Geben': 'You do not have enough to give', 'Du kannst hier nicht antworten': 'You cannot answer here', 'Dir fehlen die gefragten Rohstoffe': 'You do not have the requested resources',
  'Dieser Spieler hat nicht zugestimmt': 'This player did not agree', 'Jemand hat die Rohstoffe nicht mehr': 'Somebody no longer has the resources', 'Es gibt kein Angebot': 'There is no offer',
  // Skip-Bo
  'Diese Baureihe gibt es nicht': 'This building pile does not exist', 'Diese Handkarte gibt es nicht': 'This hand card does not exist', 'Dein Stapel ist leer': 'Your stock pile is empty',
  'Diese Ablage ist leer': 'This discard pile is empty', 'Woher soll die Karte kommen?': 'Where should the card come from?', 'Diese Ablage gibt es nicht': 'This discard pile does not exist',
  'Zum Beenden musst du eine Handkarte ablegen': 'To end your turn, discard a card from your hand', 'Nur die offenen Stapel deines Partners sind spielbar': 'Only your partner’s open piles can be played',
  // Stichmeister
  'Ungültiges Blatt': 'Invalid hand', 'Diese Aktion gehört nicht zu dieser Phase': 'This action does not belong to this phase',
  'Ansage muss zwischen null und Handgröße liegen': 'The announcement must be between zero and the hand size', 'Eigene Karte wählen und Farbe bedienen': 'Choose a card of your own and follow suit',
  'Dieses Blatt kann noch nicht gewechselt werden': 'This hand cannot be changed yet',
  // Tickendes Paket
  'Das ist zu kurz': 'That is too short', 'Das gab es in dieser Runde schon': 'That was already used in this round',
  // Vier gewinnt
  'Diese Spalte gibt es nicht': 'This column does not exist', 'Die Spalte ist voll': 'The column is full', 'Nur den eigenen untersten Stein herausziehen': 'Only pull out your own bottom disc',
  // Wer bin ich?
  'Bitte mindestens eine Kategorie wählen (Host-Menü)': 'Please choose at least one category (host menu)', 'Gerade werden keine Begriffe geschrieben': 'No terms are being written right now',
  'Du spielst in dieser Runde nicht mit': 'You are not playing in this round', 'Der Begriff ist zu kurz': 'The term is too short',
  'Bitte keine Begriffe über Mitspieler oder andere Privatpersonen': 'Please do not use terms about players or other private people', 'Gerade wird nicht gefragt': 'No questions are being asked right now',
  'Gerade gibt es nichts zu beantworten': 'There is nothing to answer right now', 'Du antwortest nicht': 'You are not answering', 'Antworte mit Ja, Nein oder Weiß nicht': 'Answer yes, no or don’t know',
  'Tipp deinen Begriff ein': 'Type in your term', 'Gerade wird nicht über einen Tipp abgestimmt': 'There is no vote on a guess right now', 'Du stimmst nicht mit ab': 'You do not vote on this',
  'Die Hinweis-Hilfe ist an diesem Tisch aus': 'Hints are off at this table', 'Gerade geht das nicht': 'That is not possible right now', 'Du hattest schon einen Tipp': 'You already had a hint',
  'Ein Tipp ist schon unterwegs': 'A hint is already on its way', 'Gerade ist niemand da, der einen Tipp schreiben kann': 'Nobody is there right now to write a hint',
  'Du sollst gerade keinen Tipp schreiben': 'You are not asked to write a hint right now', 'Der Tipp ist zu kurz': 'The hint is too short',
  'Eigene Begriffe gehen nur zwischen den Runden': 'Custom terms can only be changed between rounds',
  // Wer hat das gesagt?
  'Gerade wird nicht geantwortet': 'There is no answering right now', 'Das ist deine Antwort – du darfst nicht raten': 'That is your answer – you may not guess',
  // Werwolf
  'Werwolf braucht mindestens 6 Mitspieler': 'Werewolf needs at least 6 players', 'Wähl zwei verschiedene lebende Spieler': 'Choose two different living players',
  'Wähl einen lebenden Spieler, der kein Werwolf ist': 'Choose a living player who is not a werewolf', 'Wähl einen anderen lebenden Spieler': 'Choose another living player',
  'Du hast heute Nacht schon geschaut': 'You have already looked tonight', 'Der Heiltrank ist schon verbraucht': 'The healing potion has already been used', 'Heute Nacht gibt es kein Opfer': 'There is no victim tonight',
  'Der Gifttrank ist schon verbraucht': 'The poison has already been used', 'Wähl einen lebenden Spieler': 'Choose a living player', 'Das ist nicht deine Aufgabe': 'That is not your task',
  'Tote stimmen nicht ab': 'The dead do not vote', 'Wähl einen anderen lebenden Spieler – oder enthalte dich': 'Choose another living player – or abstain', 'Du darfst gerade nicht schießen': 'You may not shoot right now',
  // Würfelduell
  'Wähle einen lebenden Gegner': 'Choose a living opponent',
  // Würfelpoker
  'Du hast keine Würfe mehr': 'You have no rolls left', 'Du musst mindestens einen Würfel neu würfeln': 'You have to roll at least one die again', 'Würfle erst': 'Roll first',
  // Phase 10
  'Du hast schon gezogen': 'You have already drawn', 'Die Ablage ist leer': 'The discard pile is empty', 'Aussetzen darf man nicht aufnehmen': 'You may not pick up a skip', 'Keine Karten mehr': 'No cards left',
  'Erst eine Karte ziehen': 'Draw a card first', 'Deine Phase liegt schon': 'Your phase is already laid down', 'Du hast alle Phasen geschafft': 'You have completed all phases',
  'Jede Karte nur in einer Gruppe': 'Each card can only be in one group', 'Joker bleiben liegen': 'Wild cards stay where they are',
  'Anlegen geht erst, wenn deine Phase liegt': 'You can only add cards once your phase is laid down', 'Diese Gruppe gibt es nicht': 'This group does not exist',
  'Die Karte passt nicht an diese Gruppe': 'The card does not fit this group', 'Wer soll aussetzen?': 'Who should be skipped?',
  // Zehntausend
  'Erst punktende Würfel herauslegen': 'Set aside scoring dice first', 'Mindestens einen punktenden Würfel herauslegen': 'Set aside at least one scoring die',
  'Jeder herausgelegte Würfel muss punkten': 'Every die you set aside must score', 'Noch keine Punkte in diesem Zug': 'No points in this turn yet',

  // ---------- Namen, die in vielen Meldungen vorkommen ----------
  Punkte: 'points', Siege: 'wins', Minuspunkte: 'penalty points', 'verlorene Halbzeiten': 'lost halves', Chips: 'chips', Augen: 'pips', Hornochsen: 'bullheads', Vermögen: 'assets', Chipgewinn: 'chips won',
  'Design (nur das Aussehen)': 'Design (appearance only)', 'Small Blind': 'Small blind', 'Big Blind': 'Big blind', 'Bring-in': 'Bring-in', Flip: 'Flip', 'No Mercy': 'No Mercy', 'All Wild': 'All Wild', Salvo: 'Salvo', 'Pop Out': 'Pop Out', Junior: 'Junior', Chess960: 'Chess960', 'UNO: Spuknacht': 'UNO: Haunted Night', 'Schnelles Leben': 'Quick Life',

  // ---------- Abgelehnte Anfragen im Hub: gemeinsame Gründe ----------
  'Ein Update steht an – neue Runden starten erst nach dem Neustart': 'An update is coming – new rounds start only after the restart', 'Ungültige Anfrage': 'Invalid request', 'Ungültiges JSON': 'Invalid JSON',
  'Bitte JSON senden': 'Please send JSON', 'Die Anfrage ist zu groß': 'The request is too large', 'Diese Aktion muss von der Spieleabend-Seite kommen': 'This action has to come from the Spieleabend page',
  'Nicht angemeldet': 'Not signed in', 'Bitte melde dich bei Spieleabend an.': 'Please sign in to Spieleabend.', 'Zu viele Anfragen – bitte kurz warten': 'Too many requests – please wait a moment',
  'Zu viele Anfragen. Bitte warte kurz': 'Too many requests. Please wait a moment', 'Zu viele Anfragen. Bitte versuche es später erneut': 'Too many requests. Please try again later',
  'Zu viele Abfragen. Bitte warte kurz': 'Too many requests. Please wait a moment', 'Zu viele Änderungen. Bitte warte kurz': 'Too many changes. Please wait a moment',
  'Zu viele Versuche. Bitte warte ein paar Minuten': 'Too many attempts. Please wait a few minutes',
  'Zu viele Anmeldeversuche. Bitte später erneut versuchen': 'Too many sign-in attempts. Please try again later',
  'Die Änderung konnte nicht gespeichert werden. Bitte versuche es später erneut': 'The change could not be saved. Please try again later',
  'Lege zuerst deinen Namen im Profil fest': 'Set your name in your profile first', 'Ungültige Eingabe': 'Invalid input',

  // ---------- Profil, Konto, Geräte und Einstellungen ----------
  'Kein Konto': 'No account', 'Ungültige Freigabe': 'Invalid privacy setting',
  'Dein Browser nimmt keine Cookies an; ohne sie gibt es kein eigenes Profil': 'Your browser does not accept cookies; without them you cannot have your own profile',
  'Dein Browser nimmt keine Cookies an; ohne sie gibt es keine feste Identität': 'Your browser does not accept cookies; without them you cannot have a permanent identity',
  'Dein Browser nimmt keine Cookies an; ohne sie gibt es keine festen Einstellungen': 'Your browser does not accept cookies; without them your settings cannot be kept',
  'Zu viele Exporte. Bitte warte ein paar Minuten': 'Too many exports. Please wait a few minutes', 'Zur Bestätigung bitte die eigene Game-ID eingeben': 'Please enter your own game ID to confirm',
  'Ungültige Einstellungen': 'Invalid settings', 'Unbekannter Bereich: {0}': 'Unknown section: {0}', 'Unbekannte Einstellung: {0}': 'Unknown setting: {0}', 'Ungültiger Wert für {0}': 'Invalid value for {0}',
  'Zu viele Codes. Bitte warte ein paar Minuten': 'Too many codes. Please wait a few minutes', 'Zu viele falsche Codes. Bitte warte ein paar Minuten': 'Too many wrong codes. Please wait a few minutes',
  'Gerade sind zu viele Codes offen': 'Too many codes are open right now', 'Der Code stimmt nicht oder ist abgelaufen': 'The code is wrong or has expired',
  'Dieses Gerät gehört schon zu dieser Person': 'This device already belongs to this person', 'Bitte einen alten Namen wählen': 'Please choose an old name',
  'Du kannst höchstens {0} alte Namen übernehmen': 'You can take over at most {0} old names', 'Diesen alten Namen gibt es nicht': 'This old name does not exist',
  'Dieser alte Name wurde schon übernommen': 'This old name has already been taken over',
  'Die Verbindung mit dem Idle-Spielstand konnte nicht gespeichert werden.': 'The link with the idle save could not be stored.',
  'Die Kontolöschung konnte nicht gespeichert werden. Bitte erneut versuchen.': 'The account deletion could not be stored. Please try again.',
  'Diese externe Identität gehört schon zu einem anderen Konto': 'This external identity already belongs to another account',
  'Die Discord-Anmeldung ist nicht richtig eingerichtet.': 'Discord sign-in is not set up correctly.',
  'Die Rückfrage ist abgelaufen. Bitte verknüpfe Discord noch einmal': 'The question has expired. Please link Discord again',
  'Diese Konten können nicht mehr verbunden werden.': 'These accounts can no longer be merged.', 'Discord ist nicht verknüpft': 'Discord is not linked',
  'Bitte einen Spielernamen mit höchstens 16 Zeichen angeben': 'Please enter a player name with at most 16 characters',

  // ---------- Tickets ----------
  'Bitte höchstens {0} Zeichen eingeben': 'Please enter at most {0} {0|character|characters}', 'Ungültiges Ticket': 'Invalid ticket', 'Der Titel braucht 4 bis 100 Zeichen': 'The title needs 4 to 100 characters',
  'Beschreibe die Idee oder den Fehler mit mindestens 10 Zeichen': 'Describe the idea or the bug in at least 10 characters', 'Wähle Idee oder Fehler': 'Choose idea or bug',
  'Ticket nicht gefunden': 'Ticket not found', 'Das Board ist voll; die Verwaltung kann alte Tickets entfernen': 'The board is full; an admin can remove old tickets', 'Ungültige Stimme': 'Invalid vote',
  'Dieses Ticket hat bereits die maximale Stimmenzahl': 'This ticket already has the maximum number of votes', 'Schreib zuerst einen Kommentar': 'Write a comment first',
  'Dieses Ticket hat bereits 100 Kommentare': 'This ticket already has 100 comments', 'Du darfst nur eigene Tickets bearbeiten': 'You can only edit your own tickets',
  'Nur die Verwaltung darf den Status ändern': 'Only admins can change the status',
  'Das Ticket wurde inzwischen geändert. Lade es neu und prüfe deine Änderung': 'The ticket has changed in the meantime. Reload it and check your change', 'Ungültiger Ticket-Status': 'Invalid ticket status',
  'Dieses Ticket hat bereits 100 Statusänderungen': 'This ticket already has 100 status changes', 'Nur die Verwaltung darf Tickets löschen': 'Only admins can delete tickets',
  'Kommentar nicht gefunden': 'Comment not found', 'Du darfst nur eigene Kommentare löschen': 'You can only delete your own comments',
  'Die Verwaltung ist noch nicht eingerichtet': 'Administration is not set up yet', 'Das Admin-Passwort stimmt nicht': 'The admin password is wrong',
  'Die Ticket-Datei ist nicht lesbar': 'The ticket file cannot be read',
  'Die Ticket-Datei ist nicht lesbar. Bitte die Server-Verwaltung informieren; die gespeicherten Daten bleiben erhalten': 'The ticket file cannot be read. Please tell the operator; the saved data is kept',
  'Diese Ticket-Aktion gibt es nicht': 'This ticket action does not exist',

  // ---------- Abendplanung und Rückblicke ----------
  'Bitte {0} bis {1} Zeichen eingeben': 'Please enter {0} to {1} {1|character|characters}', 'Wähle höchstens {0} unterschiedliche verfügbare Spiele': 'Choose at most {0} different available games',
  'Ungültige Terminantwort': 'Invalid answer for a date', 'Wähle einen vorgeschlagenen Termin und 1 bis 12 vorgeschlagene Spiele': 'Choose one suggested date and 1 to 12 suggested games',
  'Diese Spiele haben keine gemeinsame Spielerzahl. Passe die Auswahl an': 'These games have no player count in common. Change your selection', 'Planung nicht gefunden': 'Plan not found',
  'Nur der Ersteller darf diese Planung verwalten': 'Only its creator can manage this plan', 'Die Abstimmung ist geschlossen': 'Voting is closed', 'Die Abstimmung ist bereits offen': 'Voting is already open',
  'Ungültige Planung': 'Invalid plan', 'Ungültige Sichtbarkeit': 'Invalid visibility',
  'Wähle 1 bis 8 unterschiedliche zukünftige Termine innerhalb eines Jahres': 'Choose 1 to 8 different future dates within one year',
  'Die Planung ist voll. Entferne zuerst eine eigene alte Planung': 'There is no room for another plan. Remove one of your old plans first',
  'Deine Stimme wurde in einem anderen Tab geändert. Aktualisiere die Ansicht': 'Your vote was changed in another tab. Refresh the view', 'Stimme nur für vorgeschlagene Spiele': 'Vote only for suggested games',
  'Diese Planung hat bereits 200 Teilnehmer': 'This plan already has 200 participants', 'Dieses Spiel ist bereits vorgeschlagen': 'This game has already been suggested',
  'Höchstens 30 Spielvorschläge pro Abend': 'At most 30 suggested games per game night',
  'Die Planung wurde inzwischen geändert. Aktualisiere die Ansicht': 'The plan has changed in the meantime. Refresh the view', 'Der Termin liegt bereits in der Vergangenheit': 'The date is already in the past',
  'Unbekannte Planungsaktion': 'Unknown planning action', 'Lege zuerst Termin und Spiele fest': 'Set the date and the games first', 'Diese Planungsaktion gibt es nicht': 'This planning action does not exist',
  'Die Planungsdatei ist nicht lesbar. Vorhandene Daten bleiben erhalten; informiere die Server-Verwaltung': 'The plan file cannot be read. Existing data is kept; please tell the operator',
  'Rückblick nicht gefunden': 'Recap not found', 'Das Rückblick-Archiv ist derzeit nicht lesbar. Die Spiele funktionieren weiterhin.': 'The recap archive cannot be read right now. The games keep working.',
  'Bitte {0} bis {1} Minuten angeben': 'Please enter {0} to {1} {1|minute|minutes}',

  // ---------- Offene Tische auf der Startseite ----------
  'wartet auf Start': 'waiting to start', 'Runde #{0} läuft': 'Round #{0} in progress', 'Runde #{0} vorbei': 'Round #{0} finished', 'Spiel pausiert': 'Game paused',
  'Pause nach Hand #{0}': 'Break after hand #{0}', Frage: 'Question',
};
// Dasselbe Wort, andere Bedeutung: In diesen Spielen gilt zuerst der eigene Eintrag.
window.EN_MESSAGES_BY_GAME = {
  tickets: {
    Idee: 'Idea', Fehler: 'Bug', Neu: 'New', Abgelehnt: 'Rejected',
  },
  erfolge: {
    'Mit dabei': 'Joining in', 'Spiele deine erste gewertete Partie.': 'Play your first recorded game.', Stammgast: 'Regular', 'Spiele 10 gewertete Partien.': 'Play 10 recorded games.', Dauerbrenner: 'Evergreen',
    'Spiele 50 gewertete Partien.': 'Play 50 recorded games.', Veteran: 'Veteran', 'Spiele 100 gewertete Partien.': 'Play 100 recorded games.', 'Immer wieder dabei': 'Always coming back',
    'Spiele in drei verschiedenen Kalendermonaten.': 'Play in three different calendar months.', 'Erster Sieg': 'First win', 'Gewinne deine erste gewertete Partie.': 'Win your first recorded game.',
    'Auf Erfolgskurs': 'On a winning course', 'Gewinne 10 gewertete Partien.': 'Win 10 recorded games.', Siegessammler: 'Win collector', 'Gewinne 50 gewertete Partien.': 'Win 50 recorded games.',
    'Vielseitiger Sieger': 'Versatile winner', 'Gewinne in fünf verschiedenen Spielen.': 'Win in five different games.', 'Gutes Blatt': 'Good hand', 'Gewinne ein Kartenspiel.': 'Win a card game.',
    Würfelglück: 'Lucky dice', 'Gewinne ein Würfelspiel.': 'Win a dice game.', 'Am Zug': 'Your move', 'Gewinne ein Brettspiel.': 'Win a board game.', 'Party-Star': 'Party star',
    'Gewinne ein Partyspiel.': 'Win a party game.', Neugierig: 'Curious', 'Probiere fünf verschiedene Spiele aus.': 'Try five different games.', Entdecker: 'Explorer',
    'Probiere 10 verschiedene Spiele aus.': 'Try 10 different games.', Spielekenner: 'Game expert', 'Probiere 25 verschiedene Spiele aus.': 'Try 25 different games.', Allrounder: 'All-rounder',
    'Spiele in allen vier Kategorien: Karten, Würfel, Brett und Party.': 'Play in all four categories: cards, dice, board and party.', '{0}: Einstieg': '{0}: First steps',
    'Beende eine qualifizierte Partie {0}.': 'Finish one ranked game of {0}.', '{0}: Am Ball': '{0}: On the ball', 'Beende zehn qualifizierte Partien {0}.': 'Finish ten ranked games of {0}.',
    '{0}: Meisterklasse': '{0}: Master class', 'Gewinne zehn qualifizierte Partien {0}.': 'Win ten ranked games of {0}.', 'Bis zum letzten Spiel': 'To the very last game',
    'Beende alle Stationen eines qualifizierten Abend-Modus.': 'Finish every station of a ranked evening mode.', 'Überall zu Hause': 'At home everywhere',
    'Spiele zehn verschiedene Spiele in qualifizierten Partien.': 'Play ten different games in ranked games.', Tischlegende: 'Table legend', 'Gewinne 100 qualifizierte Partien.': 'Win 100 ranked games.',
    'Perfekte Serie': 'Perfect streak', 'Gewinne fünf qualifizierte Partien in Folge.': 'Win five ranked games in a row.', 'Verborgener Erfolg': 'Hidden achievement',
    'Wird beim Freischalten sichtbar.': 'Revealed once unlocked.',
  },
  dame: { zieht: 'moves' }, muehle: { zieht: 'moves', '{0} zieht': '{0} moves' }, blackjack: { 'setzt aus': 'sits out' }, staedtehandel: { '{0} setzt {1}': '{0} places {1}' },
  kniffel: { Zweier: 'Twos', Dreier: 'Threes', 'Dieses Feld gibt es nicht': 'This box does not exist' }, 'spiel-des-lebens': { Hochzeit: 'Wedding', Ereignis: 'Event' },
};
// Karten und Würfe aus festen Teilen: „Herz König“, „Rot 7“, „Pasch 4“, „Schock 5“
{
  const add = (de, en, table = window.EN_MESSAGES) => { table[de] = en; };
  const digits = [7, 8, 9, 10].map((n) => [n, n]), spelled = [['Sieben', 7], ['Acht', 8], ['Neun', 9], ['Zehn', 10]], high = [['König', 'King'], ['Ass', 'Ace']];
  const suitCards = (suit, english, ranks, table) => { for (const [rank, name] of ranks) add(`${suit} ${rank}`, `${name} of ${english}`, table); };
  for (const [suit, english] of [['Kreuz', 'Clubs'], ['Pik', 'Spades'], ['Herz', 'Hearts'], ['Karo', 'Diamonds']]) {
    add(suit, english); suitCards(suit, english, [2, 3, 4, 5, 6].map((n) => [n, n]).concat(digits, spelled, high, [['Bube', 'Jack'], ['Dame', 'Queen']]));
  }
  // Deutsches Blatt (Einstellung „Kartenblatt“): „Pik Dame“ heißt dort „Grün Ober“
  for (const [game, ranks, ending] of [['maumau', digits, ''], ['skat', spelled, ''], ['doppelkopf', spelled.slice(2), 'solo']]) for (const [suit, english] of [['Eichel', 'Acorns'], ['Grün', 'Leaves'], ['Herz', 'Hearts'], ['Schellen', 'Bells']]) {
    const own = window.EN_MESSAGES_BY_GAME[game] ||= {};
    add(suit + ending, english + (ending && ' solo'), own); suitCards(suit, english, [...ranks, ...high, ['Unter', 'Unter'], ['Ober', 'Ober']], own);
  }
  add('Obersolo', 'Obers solo'); add('Untersolo', 'Unters solo');
  // UNO: Karten ohne Farbe, helle und dunkle Farben (Flip) mit ihren Werten
  for (const [de, en] of Object.entries({ Aussetzen: 'Skip', Richtungswechsel: 'Reverse', Farbwahl: 'Wild', 'Farbwahl +2': 'Wild +2', 'Farbwahl +4': 'Wild +4', 'Richtungswechsel +4': 'Reverse +4', 'Zieh bis Farbe': 'Wild Draw Colour',
    Farbroulette: 'Colour Roulette', 'Zwei aussetzen': 'Skip Two', 'Gezieltes +2': 'Targeted +2', 'Hände tauschen': 'Swap Hands' })) add(de, en);
  const ACTIONS = { Aussetzen: 'Skip', Richtungswechsel: 'Reverse', Flip: 'Flip', 'Alle aussetzen': 'Skip Everyone', 'Alle ablegen': 'Discard All' }, numbers = (list) => list.map((n) => [n, n]);
  const LIGHT = [...numbers([...'0123456789', '+1', '+2', '+4']), ...Object.entries(ACTIONS)], DARK = [...numbers([...'123456789', '+5']), ...Object.entries(ACTIONS).slice(1, 4)];
  for (const [color, english] of [['Rot', 'Red'], ['Gelb', 'Yellow'], ['Grün', 'Green'], ['Blau', 'Blue']]) { add(color, english); for (const [de, en] of LIGHT) add(`${color} ${de}`, `${english} ${en}`); }
  for (const [color, english] of [['Pink', 'Pink'], ['Türkis', 'Turquoise'], ['Orange', 'Orange'], ['Lila', 'Purple']]) for (const [de, en] of DARK) add(`${color} ${de}`, `${english} ${en}`);
  add('Schwarz', 'Black');
  for (const sign of '♣♦♥♠') for (const [de, en] of ['BJ', 'DQ', 'KK', 'AA']) add(de + sign, en + sign); // Blackjack
  for (let n = 1; n <= 6; n++) add(`Pasch ${n}`, `double ${n}s`);
  for (let n = 2; n <= 6; n++) for (const name of ['Schock', 'General']) add(`${name} ${n}`, `${name} ${n}`);
  for (let n = 1; n <= 4; n++) add(`Straße ${n}-${n + 1}-${n + 2}`, `straight ${n}-${n + 1}-${n + 2}`);
}
window.I18n?.loaded('/i18n-messages-en.js');
