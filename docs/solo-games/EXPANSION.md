# Einzelspieler-Ausbau: Stand und Reihenfolge

Stand: 27.12.2026. Aufträge SINGLEPLAYER-EXPANSION-01 und SINGLEPLAYER-DESIGN-OVERHAUL-01. Die Zahlen in der Spalte „Ziel“ sind Richtwerte. Ein Level kommt nur dazu, wenn es geprüft lösbar ist und etwas Neues bietet.

## Pakete

| ID | Inhalt | Braucht | Stand |
| --- | --- | --- | --- |
| S1 | Gemeinsamer Fortschritt, Hinweise für Sudoku und Nonogramm, neue Oberfläche dieser beiden Spiele, 120 Sudokus (SOLO-EXP-02) | – | umgesetzt in 3.42.0, CI grün (Lauf 415), Langzeit-QA grün auf 3.45.0 (Lauf 18) |
| S2 | Wellenwacht: Kampagne, Bosse, Endlosmodus, neue Darstellung (SOLO-EXP-01) | S1 | umgesetzt in 3.43.0, CI grün (Lauf 416), Langzeit-QA grün auf 3.45.0 (Lauf 18) |
| S3 | Sokoban und Nonogramm: Level, Welten, Motive (SOLO-EXP-03, -04) | S1 | umgesetzt in 3.44.0, CI grün (Lauf 417), Langzeit-QA grün auf 3.45.0 (Lauf 18) |
| S4 | Match-3-Kampagne und Mahjong-Aufbauten (SOLO-EXP-05, -06) | S1 | umgesetzt in 3.45.0, CI (Lauf 418) und Langzeit-QA (Lauf 18) grün |
| S5a | 2048, Snake, Memory, Minesweeper (SOLO-EXP-07) | S1 | umgesetzt in 3.46.0. CI-Lauf 52163940859 rot wegen zwei veralteter Tests, behoben in 3.47.0. Langzeit-QA offen |
| S5b | Block Puzzle, Solitaire, Aussehen der Slot Arcade (SOLO-EXP-07) | S5a | umgesetzt in 3.47.0, Abnahme offen (CI, Langzeit-QA, GHCR) |
| S6 | Spielübergreifende Herausforderungen, Balancing, Gesamtabnahme | S2–S5 | umgesetzt in 3.48.0, Abnahme offen (CI, Langzeit-QA, GHCR) |

## Bestand und Ziel

| Spiel | Vor dem Ausbau | Heute | Ziel | Hilfen heute | Paket |
| --- | --- | --- | --- | --- | --- |
| Sudoku | freies Spiel, vier Stufen nach Vorgabenzahl | 120 Kampagnenrätsel, Tages- und Wochenrätsel, sechs Stufen nach Lösungsweg | 120 | Denkanstoß, Erklärung, Auflösung mit Budget | S1 |
| Nonogramm | sechs Motive | 106 mehrfarbige Motive in sechs Kapiteln mit Galerie | 100 | wie Sudoku | S1, S3 |
| Wellenwacht | zwei Karten, zwölf Wellen, vier Türme, vier Gegner | 15 Missionen mit 20 bis 50 Wellen, Endlosspiel, sieben Türme, neun Gegner, drei Endgegner | 15 Karten | Vorschau auf Welle und Reichweite | S2 |
| Sokoban | sechs Level, Löser vorhanden | 100 Lager in fünf Welten ([Einzelheiten](SOKOBAN_DESIGN.md)) | 100 | wie Sudoku, warnt vor Sackgassen | S3 |
| Match-3 | neun Level | 150 Level in sechs Gärten ([Einzelheiten](MATCH3_MAHJONG_DESIGN.md)) | 150 | wie Sudoku, nennt den Tausch mit dem größten Nutzen | S4 |
| Mahjong Solitaire | drei Aufbauten | 30 Aufbauten auf drei Tischen ([Einzelheiten](MATCH3_MAHJONG_DESIGN.md)) | 30 | wie Sudoku, nennt in Sackgassen den Weg zurück, Mischen begrenzt | S4 |
| 2048 | freies Spiel | 30 Aufgaben, vier Raster, vier Farbwelten ([Einzelheiten](ARCADE_DESIGN.md)) | 30 | Rückgängig, in Aufgaben dreimal | S5a |
| Snake | drei Tempostufen | 50 Missionen, fünf endlose Karten ([Einzelheiten](ARCADE_DESIGN.md)) | 50 | keine | S5a |
| Memory | drei Größen | 40 Aufgaben, 48 Motive in vier Welten, fünf Größen ([Einzelheiten](ARCADE_DESIGN.md)) | 40 | keine | S5a |
| Minesweeper | drei Größen | 60 Level ohne Raten, freies Spiel wahlweise ohne Raten ([Einzelheiten](ARCADE_DESIGN.md)) | 60 | wie Sudoku | S5a |
| Block Puzzle | drei Stufen | 50 Aufgaben in fünf Werkstätten, Endlosspiel in drei Stufen ([Einzelheiten](TABLES_DESIGN.md)) | 50 | wie Sudoku | S5b |
| Solitaire | drei Stufen | 50 nachweislich lösbare Verteilungen an fünf Tischen, freies Spiel in drei Stufen ([Einzelheiten](TABLES_DESIGN.md)) | 50 | wie Sudoku, nennt in Sackgassen den Weg zurück | S5b |
| Slot Arcade | Spielgeld-Automaten | gleiche Mechanik, drei neue Gehäuse ([Einzelheiten](TABLES_DESIGN.md)) | Mechanik bleibt, neues Aussehen | – | S5b |

**Hilfen:** Seit 3.47.0 gilt in jedem Spiel mit Hilfe dasselbe Prinzip: erst Denkanstoß, dann Erklärung, dann Auflösung, alles mit Budget. Das freie Spiel ist etwas großzügiger. Seit 3.48.1 bleibt der Schritt, der ein Level gewinnt, immer beim Spielenden ([Einzelheiten](LEVEL-NACHWEIS.md#hilfe)).

## Gemeinsame Bausteine

| Datei in `public/singleplayer/` | Aufgabe |
| --- | --- |
| `progress.js` | Medaillen, Bestwerte und Tagesergebnisse je Spiel |
| `hints.js` | Budget, dreistufige Hilfe, Medaillenregel |
| `campaign-ui.js` | Kapitel, Levelkacheln, Medaillen |
| `logic-runtime.js`, `logic.css` | Startseite, Spielablauf und Aussehen aller Spiele mit Kampagne außer Wellenwacht. Jedes Spiel liefert seine Ansicht über `createView` |
| `challenges.js`, `challenges-view.js`, `challenges.css` | Tages- und Wochenaufgaben, Fortschritt über alle Spiele |
| `challenge-catalog.js` | Kapitel und Level-IDs aller Spiele, erzeugt mit `node scripts/build-challenge-catalog.mjs` |
| `scroll.js` | hält die Seite beim Neuzeichnen an ihrer Stelle |

Regeln für alle Pakete:

- **Level-IDs bleiben.** Ein inhaltlich geändertes Level bekommt eine neue ID. Sonst gehört eine alte Medaille zu einem anderen Rätsel.
- **Nichts ist gesperrt.** Das nächste offene Level wird empfohlen, spielbar sind alle.
- **Medaillen bei Logikrätseln:** Gold ohne Hilfe, Silber mit Hinweisen, Bronze mit aufgelösten Feldern. Training zählt nicht. Eine Bestzeit zählt nur ohne Hilfe.
- **Tages- und Wochenrätsel** entstehen aus dem Datum und sind damit für alle gleich. Keine Serien, keine Wartezeiten, keine Strafe für verpasste Tage.
- **Nur lokal.** Ergebnisse aus dem Browser lassen sich verändern. Sie sind kein Leistungsnachweis und erscheinen in keiner Rangliste.

## Herausforderungen über alle Spiele

Die Einzelspieler-Seite zeigt drei Tagesaufgaben (leicht, mittel, schwer) und fünf Wochenaufgaben, jede aus einem anderen Spiel. Es sind Level aus den Kampagnen, die Auswahl folgt allein aus dem Datum. Wellenwacht kommt wegen der langen Partien nur in der Woche vor, Slot Arcade gar nicht.

- **Geschafft** ist ein Level, das am selben Tag oder in derselben Woche gelöst wurde. Ein früherer Erfolg zählt nicht. Dazu merkt sich der Fortschritt je Level den Tag der letzten Lösung. Das Training zählt nicht.
- **Zeitraum:** Es gilt die Uhr des Geräts, Tageswechsel um Mitternacht, Wochenwechsel am Montag. Bleibt die Seite über Mitternacht offen, erscheinen die neuen Aufgaben von selbst.
- **Ein Link startet nichts von selbst.** `#solo/<spiel>/<level>` zeigt das Level auf der Startseite des Spiels an. Eine angefangene Partie bleibt, bis man das Level startet.
- **Nach jeder Änderung an Leveln** die Levelliste neu erzeugen. `test/solo-challenges.test.js` schlägt sonst fehl.

## Gesamtprüfung

Alle Prüfungen laufen mit Skripten im Repository. Zahlen je Spiel: [Nachweis für alle 801 Level](LEVEL-NACHWEIS.md).

| Prüfung | Ergebnis |
| --- | --- |
| Lösbarkeit | Sudoku, Nonogramm, Sokoban, Mahjong, Minesweeper, Solitaire und Wellenwacht: jedes Level nachgewiesen |
| Balancing mit Testspielern | Match-3, 2048, Snake, Memory und Block Puzzle: jedes Level in mindestens 77 % der Partien geschafft |
| Aufbau | alle zwölf Spiele mit Kampagne haben dieselbe Startseite mit Kapiteln, freiem Spiel, Pause und Regeln |
| Ressourcen | nach 20 weiteren Besuchen je Spiel gleich viele Ereignishörer und Seitenelemente, danach läuft keine Animation weiter |

Die Testspieler ersetzen keine Menschen. Ob sich ein Level richtig schwer anfühlt, zeigt erst das Spielen.

## Nonogramm

106 eigene Motive in `nonogramm-levels.js`: 22 kleine Zeichen (5×5), 56 mittlere in den Kapiteln Garten, Tiere und Wesen, Zuhause und Unterwegs (10×10) sowie 28 große Bilder (15×15). Jedes hat genau eine Lösung. Die Farben erscheinen erst, wenn das Bild gelöst ist, vorher verrät die Übersicht nichts. Vier frühere Motive sind ersetzt. Angefangene Spiele damit gehen weiter.

Ein Hinweis nennt zuerst die Zeile oder Spalte, die sich lohnt, dann die Folgerung daraus. Er stützt sich nur auf die Zahlen und die bereits gesetzten Felder, nie auf das fertige Bild. Budget: 3 Hinweise bei 5×5, 5 bei 10×10 und 4 bei 15×15, davon 1, 2 und 1 zum Auflösen. Mit gedrückter Maus oder dem Finger lassen sich mehrere Felder in einem Zug füllen, das zählt als ein Schritt beim Zurücknehmen.

## Speicher

Der Fortschritt liegt getrennt vom laufenden Spiel unter `poker:singleplayer:<spiel-id>:progress` (Version 1, höchstens 120.000 Zeichen, 1.000 Level und 120 Tages- oder Wochenergebnisse). 500 Level mit langen Bestwerten und 120 Tageseinträge belegen rund 52.000 Zeichen.

- Vor jedem Schreiben wird frisch gelesen, damit ein zweiter Tab nichts verliert.
- Ein unlesbarer Stand bleibt als Kopie unter `…:corrupt` liegen. Ein Stand aus einer neueren Version wird nie überschrieben.
- Laufende Spiele aus früheren Versionen gehen weiter, werden aber nicht bewertet. Schon gelöste Nonogramme bleiben gelöst.

## Später: Fortschritt auf mehreren Geräten

Nur ein Konzept, nicht umgesetzt und nicht freigegeben. Der einfachste Weg ist eine Datei: Fortschritt herunterladen und auf dem anderen Gerät einlesen. Beim Zusammenführen gewinnt je Level die bessere Medaille und der bessere Bestwert. Das braucht weder Server noch Konto. Eine automatische Übertragung über das Konto würde Speicher auf dem Server, eine Löschregel und eine Ergänzung der Datenauskunft brauchen und ist deshalb eine eigene Entscheidung.
