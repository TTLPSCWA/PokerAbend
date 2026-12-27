# Block Puzzle, Solitaire und Slot Arcade

Spiel-IDs `block-puzzle`, `solitaire` und `slot-arcade`. Alle drei laufen nur im Browser, ohne Raum und ohne Rangliste. Gemeinsame Regeln für Fortschritt, Hilfen und Medaillen: [EXPANSION.md](EXPANSION.md).

Block Puzzle und Solitaire haben in `public/singleplayer/` je eigene Dateien für Aufgaben (`-levels.js`), Regeln (`-logic.js`), Darstellung (`-view.js`) und Aussehen (`.css`). Den Ablauf übernimmt `logic-runtime.js`. `puzzles-runtime.js` und `puzzles.css` sind damit entfallen.

## Block Puzzle

50 Aufgaben, dazu das Endlosspiel in drei Stufen mit den früheren Regeln und Bestwerten.

| Werkstatt | Neu |
| --- | --- |
| Holzwerkstatt | Reihen räumen und Punkte sammeln, teils mit begrenzter Zahl an Formen |
| Fliesenhaus | Kristalle einsammeln |
| Glashütte | mehrere Reihen zugleich oder Zug um Zug räumen |
| Steinbruch | Steine, die erst beim zweiten Räumen zerfallen |
| Schmiede | alle 24 Formen, auch die großen, auf engem Raum |

- **Medaille:** Es zählt die Zahl der gesetzten Formen. Mit Hinweisen ist höchstens Silber möglich, mit einem ausgeführten Hinweis Bronze.
- **Hilfe:** 5 Hinweise (2 zum Auflösen) in den ersten beiden Werkstätten bis 3 (1) in der Schmiede. In Aufgaben sind drei Rücknahmen erlaubt, im Endlosspiel bis zu 30.
- **Bedienung:** Ziehen, wobei die Form über dem Finger schwebt und einrastet. Oder Form und Feld antippen, dasselbe Feld noch einmal setzt sie. Oder Tasten 1 bis 3, Pfeile und Enter. Reihen, die verschwinden werden, leuchten schon in der Vorschau.
- **Fairness:** `node scripts/blockpuzzle-balance.mjs` spielt jede Aufgabe 100-mal mit zwei Testspielern. Wer vorausplant, schafft je Aufgabe mindestens 90 %, wer nebenbei setzt, mindestens 10 %.

## Solitaire

50 feste Verteilungen und freies Spiel in drei Stufen. Es gelten die bisherigen Klondike-Regeln.

| Tisch | Regel |
| --- | --- |
| Grüner Salon | eine Karte ziehen, beliebig viele Durchgänge |
| Bibliothek | drei Karten ziehen |
| Wintergarten | eine Karte ziehen, mit Zuggrenze |
| Nachtzug | drei Karten ziehen, drei Durchgänge |
| Uhrturm | eine Karte ziehen, ein einziger Durchgang |

**Lösbar, nachgewiesen:** `node scripts/solitaire-levels.mjs` löst alle 50 Verteilungen und spielt jede Lösung mit den echten Spielregeln nach. Im freien Spiel wird gemischt wie bei echten Karten, dort geht nicht jedes Blatt auf.

- **Medaille:** Es zählen die Züge, gemessen an der kürzesten gefundenen Lösung. Das ist nicht unbedingt die kürzeste mögliche.
- **Hilfe:** Der Löser rechnet mit allen Karten, auch den verdeckten. Er nennt deshalb nur den nächsten Zug. Geht es nicht weiter, nennt er die Zahl der Züge zurück.
- **Bedienung:** Ziehen, antippen oder doppelt tippen zum Ablegen. Erlaubte Plätze leuchten. Liegen alle Karten offen, legt das Spiel den Rest selbst ab.
- **Darstellung:** fünf Tische, vier Rückseiten, eigene Bildkarten. Mit „vier Farben“ unterscheiden sich alle Kartenfarben auch farblich.

## Slot Arcade

Drei Automaten mit eigenem Gehäuse und 23 eigenen Symbolen. Zufall, Gewinntabellen, Linien und Freispiele sind unverändert. Es gibt weiter nur kostenlose Spielchips ohne Geldwert, keinen Kauf, keine Kampagne.

- Die Walzen laufen von links nach rechts aus. Statistik und Verlauf erscheinen erst danach, damit sie das Ergebnis nicht vorwegnehmen.
- Freispiele lassen sich mit „Zum Ergebnis“ überspringen.
- Bei reduzierter Bewegung steht das Ergebnis sofort da.

## Alte Spielstände

Laufende Spiele aus der Zeit vor 3.47.0 gehen weiter, die früheren Bestwerte bleiben sichtbar. Beides prüft der Test mit alten Ständen.

## Leistung

Gemessen in Chromium auf einem vierfach gebremsten Rechner, vorher 3.46.0:

| | Block Puzzle vorher | jetzt | Solitaire vorher | jetzt | Slot Arcade vorher | jetzt |
| --- | --- | --- | --- | --- | --- | --- |
| Eingabe bis zum fertigen Bild | 9 ms | 23 ms | 15 ms | 48 ms | 5 ms | 5 ms |
| 95 % der Bilder höchstens | 8 ms | 8 ms | 12 ms | 17 ms | 4 ms | 4 ms |
| längstes Bild | 175 ms | 229 ms | 233 ms | 113 ms | 50 ms | 71 ms |

Solitaire braucht je Eingabe mehr, weil jede Karte gezeichnet ist. Ungebremst sind das rund 12 ms. 30 Besuche hintereinander lassen in keinem der drei Spiele Ereignishörer oder Seitenelemente zurück.

## Bilder

Alle drei Spiele: [collection-screenshots](collection-screenshots), erzeugt mit `SOLO_TABLES_CAPTURE=1` aus `test/ui/solo-tables.spec.js` und `test/ui/slot-arcade.spec.js`.
