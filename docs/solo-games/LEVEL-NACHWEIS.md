# Nachweis für alle 801 Kampagnenlevel

`node scripts/solo-acceptance.mjs` prüft jedes Level an seiner echten Definition, mit den Regeln des Spiels und in etwa 40 Sekunden. Mit `--schreiben` erneuert es die Tabelle unten. Nach Änderungen an Leveln oder Regeln neu ausführen.

Zwei Arten von Nachweis, die nicht dasselbe bedeuten:

- **Nachgewiesen:** Für das Level ist eine vollständige Lösung gefunden und Zug für Zug nachgespielt. Es ist sicher lösbar.
- **Statistisch:** Der Zufall mischt mit, jede Partie verläuft anders. Ein Testspieler, der mitdenkt, hat das Level in vielen Partien gespielt. Die Quote sagt, wie oft es gelang. Dass jede einzelne Partie zu gewinnen ist, sagt sie nicht.

Für jedes Level prüft der Lauf außerdem: eindeutige ID, gleiche Liste in der Fortschrittsübersicht, Gold ist erreichbar, Anfangs- und Endstand lassen sich speichern und wieder laden, das Ergebnis bleibt im Fortschritt.

<!-- ergebnis:anfang -->
| Spiel | Level | eindeutige IDs | gelöst | Art des Nachweises | Schwierigkeit je Drittel |
| --- | --: | --: | --: | --- | --- |
| 2048 | 30 | 30 | 30 | statistisch: 40 Partien je Level, schlechtestes Level 80 % | Züge: 117 → 226 → 150 |
| wellenwacht | 15 | 15 | 15 | nachgewiesen: fester Wellenplan; Testspieler gewinnt auf Leicht, Normal und Schwer nur mit dem Missionsgeld | Wellen: 22 → 27 → 38 |
| sudoku | 120 | 120 | 120 | nachgewiesen: eindeutig; mit den Verfahren der eigenen Stufe ohne Raten gelöst und Feld für Feld eingesetzt | Lösungsaufwand: 47 → 124 → 212 |
| nonogramm | 106 | 106 | 106 | nachgewiesen: nur aus Zeilen- und Spaltenzahlen gefolgert, ohne Blick in die Lösung | Rasterfelder: 53 → 100 → 197 |
| sokoban | 100 | 100 | 100 | nachgewiesen: kürzeste Schubfolge vollständig durchsucht und nachgespielt | kleinste Schubzahl: 9 → 17 → 27 |
| match-3 | 150 | 150 | 150 | statistisch: 60 Partien je Level, schlechtestes Level 77 % | Verlustquote: 7 → 7 → 8 |
| mahjong-solitaire | 30 | 30 | 30 | nachgewiesen: Lösungsfolge je Ausgangsanordnung nachgespielt (20 Verteilungen je Aufbau; jede neue Partie entsteht aus einer lösbaren Folge) | Steine: 38 → 65 → 118 |
| minesweeper | 60 | 60 | 60 | nachgewiesen: ab dem Startfeld ohne Raten gelöst, jedes freie Feld im Spiel geöffnet | Minen: 13 → 23 → 39 |
| memory | 40 | 40 | 40 | statistisch: 100 Partien je Level, schlechtestes Level 100 % | Züge: 13 → 18 → 18 |
| snake | 50 | 50 | 50 | statistisch: 20 Partien je Level, schlechtestes Level 90 % | Verlustquote: 1 → 1 → 1 |
| block-puzzle | 50 | 50 | 50 | statistisch: 100 Partien je Level, schlechtestes Level 90 % | gesetzte Formen: 30 → 24 → 34 |
| solitaire | 50 | 50 | 50 | nachgewiesen: Löser gewinnt die feste Verteilung, Zugfolge mit den echten Regeln nachgespielt | Züge der Lösung: 122 → 123 → 110 |
| **zusammen** | **801** | **801** | **801** | | |
<!-- ergebnis:ende -->

## Schwierigkeitsverlauf

- **Messbar ansteigend:** Sudoku, Nonogramm, Sokoban, Mahjong, Minesweeper und Wellenwacht, siehe letzte Spalte. Bei 2048 sinkt die Quote eines Gelegenheitsspielers je Kapitel von 57 über 42 auf 34 %, bei Block Puzzle von 69 über 60, 54 und 39 auf 41 %.
- **Je Tisch ansteigend:** Solitaire ist an jedem Tisch nach der Quote des Gelegenheitsspielers sortiert. Die fünf Tische unterscheiden sich durch strengere Regeln.
- **Nicht messbar ansteigend:** Bei Match-3, Memory und Snake kommen je Kapitel neue Regeln dazu, die Züge oder Zeiten sind aber jeweils passend bemessen. Die Testspieler schaffen späte Kapitel deshalb etwa so oft wie frühe. Bei Match-3 sind die neun ältesten Level deutlich leichter als ihre Nachbarn.

## Hilfe

Kein gewertetes Level geht allein mit der Hilfe auf. Das prüft `test/solo-help-budget.test.js` für alle Level mit Hilfe, bei Solitaire als Stichprobe: nur Hilfeknöpfe drücken, jede Erklärung genau befolgen, dazwischen neu laden und zurücknehmen.

- **Der letzte Schritt** bleibt in gewerteten Partien beim Spielenden. Die Hilfe nennt und macht ihn nicht und kostet dann nichts.
- **Kein Prüfknopf:** „Feld auflösen“ wirkt in Sudoku und Nonogramm nur auf leere Felder. Die Antwort verrät nicht, ob ein ausprobierter Eintrag stimmt.
- **Neuer Versuch:** Ein Neustart beginnt mit vollem Budget. Wer sich Felder merkt, kann sie im nächsten Versuch nutzen. Das ist gewollt, denn das Training ist ohnehin unbegrenzt.
- 2048, Memory, Snake und Wellenwacht haben keine Hilfe.

## Oberfläche

| Eigenschaft | Prüfung |
| --- | --- |
| Handy bis Ultrawide (320 bis 5120 Pixel) | `solo-arcade`, `solo-tables`, `match3-mahjong`, `solo-collection`, `wellenwacht` und `responsive` in `test/ui` |
| Deutsch und Englisch | dieselben Dateien, dazu die Sprachprüfung mit `LANGUAGE_AUDIT=1` |
| Bedienung mit Maus, Tastatur und Finger | dieselben Dateien, auf Desktop und Handy |
| Alte Spielstände | je Spiel ein Test in `test/` mit einem Stand aus der Zeit vor der Kampagne |

Die Testspieler ersetzen keine Menschen. Ob sich ein Level richtig schwer anfühlt, zeigt erst das Spielen.
