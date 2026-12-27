# 2048, Minesweeper, Memory und Snake

Spiel-IDs `2048`, `minesweeper`, `memory` und `snake`. Alle vier laufen nur im Browser, ohne Raum und ohne Rangliste. Gemeinsame Regeln für Fortschritt und Medaillen: [EXPANSION.md](EXPANSION.md).

Je Spiel gibt es in `public/singleplayer/` vier Dateien: `<spiel>-levels.js` (Aufgaben), `<spiel>-logic.js` (Regeln, ohne Browser testbar), `<spiel>-view.js` (Darstellung) und `<spiel>.css`. Den Ablauf übernimmt `logic-runtime.js`. Die früheren Dateien `runtime.js`, `collection-runtime.js` und `collection.css` sind damit entfallen.

## 2048

30 Aufgaben, freies Spiel auf 3×3 (Ziel 256), 4×4 und 5×5 (2048) sowie 6×6 (4096).

| Kapitel | Neu |
| --- | --- |
| Sonnenhang | Zielkacheln, mehrere Kacheln zugleich, Punkte mit Zuggrenze |
| Meeresräume | schmale, breite und große Raster |
| Waldlichtung | Steine, die liegen bleiben, und halb volle Startbretter |

- **Medaille:** Es zählen die Züge. In Aufgaben sind drei Rücknahmen erlaubt, im freien Spiel bis zu 20.
- **Darstellung:** vier Farbwelten (Abendrot, Meer, Wald, Nachtlicht). Jede Kachelfarbe hat mindestens 4,5:1 Kontrast zur Zahl. Kacheln gleiten zu ihrem Ziel und verschmelzen dort.
- **Fairness:** `node scripts/2048-balance.mjs` spielt jede Aufgabe mit einem vorausschauenden Bot. Er schafft je Aufgabe 85 bis 100 % der Partien.

## Minesweeper

60 Level, dazu freies Spiel „Ohne Raten“ oder „Klassisch, mit Glück“.

| Gelände | Verlangt mindestens |
| --- | --- |
| Wiese | eine Zahl allein |
| Strand | zwei Zahlen vergleichen |
| Canyon | Felder mit Löchern und Formen |
| Moor | lange Ketten von Vergleichen |
| Gletscher | alle Möglichkeiten durchgehen |
| Vulkan | große, dichte Felder |

**Ohne Raten, nachgewiesen:** `minesweeper-solver.js` öffnet nur Felder, die aus den sichtbaren Zahlen und der Minenzahl sicher folgen. `node scripts/minesweeper-levels.mjs` löst so alle 60 Level vom Startfeld aus. Der Test vergleicht den Löser auf kleinen Feldern mit jeder denkbaren Verteilung: Er nennt nie eine Mine sicher und übersieht dort auch kein sicheres Feld. Das freie Spiel „Ohne Raten“ sucht mit demselben Löser ein passendes Feld, im Mittel in 1 bis 9 Millisekunden.

- **Hilfe:** Der Denkanstoß markiert die Zahlen, um die es geht. Die Erklärung nennt den Schluss und die sicheren Felder. Auflösen öffnet eines davon. Das Budget sinkt von 5 Hinweisen (2 zum Auflösen) auf der Wiese bis zu 3 (1) am Vulkan.
- **Medaille:** Gold ohne Hilfe und innerhalb der Goldzeit, sonst Silber. Wer auflöst, bekommt Bronze.
- **Bedienung:** Umschalter Öffnen/Flagge, dazu Rechtsklick, langes Drücken oder F. Tippen auf eine Zahl mit genug Flaggen öffnet die übrigen Nachbarn. Große Felder lassen sich verschieben oder auf Wunsch ganz einpassen.

## Memory

40 Aufgaben und fünf Größen im freien Spiel, von 12 bis 48 Karten. 48 eigene Motive in vier Welten.

| Welt | Regel |
| --- | --- |
| Garten | Paare, teils mit Zuggrenze |
| Meer | nach jedem dritten Fehlversuch tauschen zwei verdeckte Karten die Plätze |
| Weltall | alle Karten sind am Anfang kurz zu sehen |
| Küche | drei gleiche Karten gehören zusammen |

- **Medaille:** Es zählen die Züge. Eine Hilfe gibt es nicht.
- **Fairness:** `node scripts/memory-balance.mjs` spielt mit unterschiedlich gutem Gedächtnis. Daraus stammen die Grenzen für Gold und Silber.

## Snake

50 Missionen in fünf Welten und fünf endlose Karten. Die Karte „Klassisch“ behält die früheren Regeln und Bestwerte.

| Welt | Neu |
| --- | --- |
| Neonstadt | sammeln, Punkte holen, Zeitgrenzen |
| Platine | Wände |
| Tunnelnetz | offene Ränder (gestrichelt) und Portale |
| Kristallmine | alle Kristalle liegen von Anfang an da |
| Drohnensturm | Überleben, Drohnen auf festen Bahnen treffen nur den Kopf |

- **Medaille:** Es zählt die Zeit, beim Überleben zählen die Punkte.
- **Bedienung:** Tasten, Richtungsknöpfe oder Wischen. Zwei Richtungen werden vorgemerkt. Knöpfe und Wischen wirken schon beim Aufsetzen und in der Bewegung, nicht erst beim Loslassen.
- **Darstellung:** Die Schlange gleitet zwischen zwei Schritten, gerechnet wird nur im festen Takt. Bei reduzierter Bewegung springt sie von Feld zu Feld.
- **Fairness:** `node scripts/snake-balance.mjs` spielt jede Mission mit einem Wegsucher. Er schafft je Mission 87 bis 100 % der Partien.

## Alte Spielstände

Laufende Spiele aus der Zeit vor 3.46.0 gehen weiter, die früheren Bestwerte bleiben sichtbar. Beides prüft der Test mit echten alten Ständen.

## Leistung

Gemessen in Chromium auf einem vierfach gebremsten Rechner, vorher 3.45.0:

| | 2048 vorher | jetzt | Memory vorher | jetzt | Snake jetzt |
| --- | --- | --- | --- | --- | --- |
| Eingabe bis zum fertigen Brett | 14 ms | 21 ms | 2 ms | 3 ms | 4 ms |
| 95 % der Bilder höchstens | 13 ms | 21 ms | 4 ms | 4 ms | 4 ms |

Minesweeper braucht auf dem größten freien Feld 30 ms je Eingabe, das längste Bild 233 ms, wenn am Ende alle Minen erscheinen. Ein Vergleich mit vorher ist hier nicht möglich, weil die alte Messung nach dem ersten Fehltritt endete. 30 Besuche hintereinander lassen in keinem der vier Spiele Ereignishörer, Zeitgeber oder Seitenelemente zurück. In der Pause läuft keine Uhr.

## Bilder

Alle vier Spiele: [collection-screenshots](collection-screenshots), erzeugt mit `SOLO_ARCADE_CAPTURE=1` aus `test/ui/solo-arcade.spec.js`.
