# Match-3 und Mahjong Solitaire – SOLO-012 und SOLO-011

Spiel-IDs `match-3` und `mahjong-solitaire`. Beide laufen nur im Browser, ohne Raum und ohne Rangliste. Gemeinsame Regeln für Fortschritt und Medaillen: [EXPANSION.md](EXPANSION.md).

## Match-3

150 Level in sechs Gärten zu je 25. Die neun früheren Level stehen mit ihrer alten ID am Anfang von Frühbeet, Obstwiese und Hochmoor, neue heißen `m3-<garten>-NN`.

| Garten | Stufe | Neu |
| --- | --- | --- |
| Frühbeet | Leicht | Punkte und Sammelziele, verschiedene Beetformen |
| Kräutergarten | Leicht | trockene Erde: räumen, was darauf steht |
| Obstwiese | Mittel | Steine: brechen, wenn direkt daneben eine Reihe entsteht |
| Gewächshaus | Mittel | Ranken: halten eine Pflanze fest, bis sie in einer Reihe steht |
| Hochmoor | Schwer | doppelte Hindernisse, größere Ziele |
| Nachtgarten | Schwer | alles zusammen |

**Spezialpflanzen:** Vier in einer Reihe gießen eine Reihe oder Spalte, Ecke und T ergeben eine Samenkapsel (alles ringsum), fünf in einer Reihe eine Sonnenblume (alle einer Art). Zwei Spezialpflanzen lassen sich auch ohne Reihe tauschen und wirken zusammen.

**Darstellung:** Das Brett steht sofort auf dem Endstand, darüber läuft der Zug in einer eigenen Schicht ab: Tausch, Wirkung, Räumen, Nachrutschen, dann die nächste Kette. Ab der vierten Kette geht es schneller. Bei reduzierter Bewegung entfällt der Ablauf. Er steht nicht im Spielstand.

**Fairness:** `node scripts/match3-balance.mjs 150 --pruefen` spielt jedes Level mit 150 festen Startwerten zweimal durch. „Überlegt“ nimmt den Zug mit dem größten Nutzen für die Ziele, „nebenbei“ den besten aus drei zufälligen. Ein Level fällt durch, wenn überlegtes Spiel unter 75 % oder Spiel nebenbei unter 15 % der Partien gewinnt. Stand 3.45.0: alle 150 bestehen. Der Test im Schnelllauf nutzt eine kleine Stichprobe mit lockerer Grenze. Ketten zählen höchstens dreifach, damit Punkte nicht am Zufall hängen.

**Hilfe:** Der Denkanstoß markiert eine Pflanze, die Erklärung ihre Nachbarin. Bewertet wird nur, was auf dem Brett zu sehen ist, nie der Nachschub. Leicht 5 Hinweise (2 zum Ausführen), Mittel 4 (1), Schwer 3 (1). Gold und Silber verlangen übrige Züge, Hinweise deckeln bei Silber, ausgeführte Züge bei Bronze.

## Mahjong Solitaire

30 eigene Aufbauten, je zehn auf Holztisch (28 bis 64 Steine), Steingarten (50 bis 76) und Lacktisch (96 bis 138), mit bis zu fünf Lagen. `pyramide`, `bruecke` und `turm` gab es schon früher. Der Tisch lässt sich jederzeit wechseln, das ändert nur das Aussehen.

**Lösbar von Anfang an:** Die Belegung entsteht rückwärts, immer zwei gerade freie Plätze bekommen ein Paar. Der Test räumt jeden Aufbau mit 20 Startwerten ab und prüft „frei“ dabei mit einer zweiten, unabhängigen Regel. Nicht jede Reihenfolge führt zum Ziel.

**Mischen:** dreimal auf dem Holztisch, zweimal im Steingarten, einmal auf dem Lacktisch, im Training beliebig oft. Danach gibt es wieder einen Weg. Der Verlauf beginnt neu, mehr als Silber ist nicht mehr möglich. Lässt sich die übrige Form nicht mehr abbauen, sagt das Spiel das und zählt das Mischen nicht.

**Hilfe:** Das Spiel sucht mit bis zu 260 zufälligen Partien einen Weg bis zum letzten Stein. Findet es einen, markiert der Denkanstoß einen Stein davon und die Erklärung den Partner. Findet es keinen, nennt die Erklärung, wie viele Paare zurück es wieder einen gab. Das ist kein Beweis, dass es keinen gibt. Leicht und Mittel haben 5 Hinweise (2 zum Ausführen), Schwer 4 (1).

**Lesbarkeit:** 18 Motive unterscheiden sich am Umriss, nicht nur an der Farbe. Freie Steine sind hell, blockierte dunkel und schraffiert, Höhe zeigen Kante und Schatten. Am Handy misst der kleinste Stein im breitesten Aufbau 28 × 35 Pixel bei 360 Pixel Breite.

## Alte Spielstände

Laufende Spiele aus der Zeit vor 3.45.0 gehen weiter. Geschaffte Match-3-Level gelten als gelöst, aber ohne Medaille, weil die übrigen Züge damals nicht gespeichert wurden. Eine alte Bestzeit in Mahjong zählt als Silber, denn sie war ohne Tipp, aber vielleicht mit Mischen.

## Leistung

Gemessen auf einem vierfach gebremsten Rechner, jeweils auf „Schwer“, vorher 3.44.0:

| | Match-3 vorher | jetzt | Mahjong vorher | jetzt |
| --- | --- | --- | --- | --- |
| Antippen bis zum fertigen Brett | 23 ms | 32 ms | 26 ms | 79 ms |
| Längstes Bild während eines Zugs | 8 ms | 63 ms | 4 ms | 25 ms |

30 Besuche hintereinander lassen weder Ereignishörer noch Seitenelemente zurück.

## Bilder

Beide Spiele in allen Zuständen: [puzzle-screenshots](puzzle-screenshots), erzeugt mit `MATCH3_MAHJONG_CAPTURE=1` aus `test/ui/match3-mahjong.spec.js`.
