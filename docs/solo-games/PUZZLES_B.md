# Solo-Paket B – Block Puzzle und Solitaire

Match-3 und Mahjong Solitaire gehörten bis 3.44.0 dazu. Seit 3.45.0 gilt für beide [MATCH3_MAHJONG_DESIGN.md](MATCH3_MAHJONG_DESIGN.md).

Umgesetzt nach ausdrücklicher Freigabe (SOLO-009 bis SOLO-012). Gleiche Regeln wie Paket A: rein lokal (kein Raum, keine Socket-Ereignisse, keine öffentliche Rangliste), Spielstand und Bestwerte nur in diesem Browser, Pause beim Verlassen oder im Hintergrund, defekte oder unbekannte Speicherstände werden erkannt und nie überschrieben, bis bewusst ein neues Spiel startet. Deutsch und Englisch, Regeln im Spiel.

Dateien: Logik `public/singleplayer/{blockpuzzle,solitaire}-logic.js` (rein, in Node testbar), Oberfläche `puzzles-runtime.js` + `puzzles.css`, Katalog `games/singleplayer/collection.js`.

## Block Puzzle
Drei Formen aus einer eigenen Liste (24 Formen, ohne Drehung – Entscheidung zur Drehregel) auf ein Raster setzen; volle Reihen und Spalten verschwinden gleichzeitig. Punkte: gesetzte Felder + 10 × Linien² + 5 × Serie. Ende erst, wenn keine der angebotenen Formen mehr passt. Rückgängig (30 Schritte), Tipp, Highscore je Stufe (leicht 10×10 kleine Formen, mittel 10×10, schwer 8×8 mit großen Formen). Maus: Vorschau folgt dem Zeiger; Touch: erst antippen (Vorschau), dasselbe Feld nochmals zum Setzen; Tastatur 1–3, Pfeile, Enter, Z, H, P.

## Solitaire (Klondike)
Leicht: eine Karte ziehen; mittel: drei Karten; schwer: drei Karten, drei Durchgänge durch den Vorrat. Folgen bewegen, König auf leere Reihe, Fundamente je Farbe. Rückgängig (80 Schritte), Tipp (nennt nur erlaubte Züge), Doppelklick/Doppeltipp legt auf das Fundament, am Ende (alles aufgedeckt, Vorrat leer) wird automatisch abgelegt. Bestzeit und wenigste Züge je Stufe. Karten über die vorhandene Kartenwelt (`deckCard`, französisch oder deutsch). Nicht jede Austeilung ist gewinnbar (wie beim echten Klondike).

## Eigenständigkeit
Keine Namen, Logos, Figuren oder Bilder bekannter Spiele; alle Formen, Level, Layouts und Zeichnungen sind eigen. Die geplanten Pakete SOLO-009 bis SOLO-012 sind damit abgeschlossen; es bleibt kein geplanter Solo-Eintrag.
