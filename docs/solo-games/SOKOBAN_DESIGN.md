# Sokoban – SOLO-008

Spiel-ID `sokoban`, Pfad `/#solo/sokoban`. Läuft nur im Browser, ohne Raum und ohne Rangliste. Gemeinsame Regeln für Fortschritt und Medaillen: [EXPANSION.md](EXPANSION.md).

## Lager

100 Lager in fünf Welten zu je 20. Alle sind selbst erzeugt, keines stammt aus einer fremden Sammlung.

| Welt | Stufe | Schwerpunkt |
| --- | --- | --- |
| Hafenspeicher | Leicht | zwei Kisten, kurze Wege |
| Gewächshaus | Mittel | die Reihenfolge zählt |
| Ziegelei | Mittel | mehr Kisten, enge Gänge |
| Eiskeller | Schwer | Kisten müssen erst aus dem Weg |
| Sternwarte | Schwer | fünf und sechs Kisten, viele Umwege |

Die Lager stehen als Text in `sokoban-levels.js`, mit der kleinsten Zahl an Schüben davor. Neue haben die ID `sok-<welt>-NN`. Die sechs Lager von früher behalten ihre ID und stehen am Anfang ihrer Welt.

**Nachweis:** `sokoban-solver.js` sucht mit A* die Lösung mit den wenigsten Schüben. Der Test löst alle 100 Lager, spielt die Lösung mit den echten Spielregeln nach und vergleicht die Zahl der Schübe. Ein geändertes Lager, das nicht mehr aufgeht, fällt dort durch.

## Hilfe

1. **Denkanstoß** markiert die Kiste, die als Nächste dran ist. Kostet einen Hinweis.
2. **Erklärung** nennt Richtung und Zahl der Felder. Kostet nichts extra.
3. **Schub ausführen** läuft hin und schiebt. Kostet einen Hinweis und eine Ausführung.

Leichte und mittlere Lager haben 5 Hinweise, davon 2 zum Ausführen. Schwere haben 4, davon 1. Ist das Lager nicht mehr lösbar, sagt der Denkanstoß das, und die Erklärung nennt, wie viele Schübe zurückgehen müssen. „Von vorn“ und Rückgängig geben keine Hinweise zurück.

Die Suche läuft in Stücken von höchstens 12 Millisekunden. Auf einem vierfach gebremsten Rechner kam der Denkanstoß in den vier gemessenen Lagern nach 0,1 bis 0,4 Sekunden.

## Bedienung

Pfeiltasten oder WASD, gedrückt halten läuft weiter. Am Handy wischen, Richtungsknöpfe oder antippen: ein freies Feld, um dorthin zu laufen, eine Kiste daneben, um sie zu schieben. Z nimmt einen Schritt zurück, U den letzten Schub, H fragt nach einem Denkanstoß. Das ganze Lager passt auf den Schirm, seitliches Verschieben ist nicht mehr nötig.

## Aussehen und Ton

Jede Welt hat eigene Farben, Wände und Kisten. Ziele tragen Ring und Kreuz, eine Kiste am Ziel bekommt einen Haken. So hängt nichts allein an der Farbe. Figur und Kiste gleiten kurz zum neuen Feld, bei reduzierter Bewegung springen sie. Atmosphäre und Effekte nutzen die vorhandenen Tonregler, die Atmosphäre endet bei Pause und beim Verlassen.

![Dasselbe Lager in 3.43.0 und 3.44.0](logic-screenshots/sokoban-vorher-nachher.jpg)

Ein Zug kostet auf dem vierfach gebremsten Rechner rund 70 Millisekunden, vorher rund 32. Der Mehraufwand kommt von Bewegung und gezeichneten Figuren. Nach 30 Besuchen der Seite blieben keine zusätzlichen Elemente oder Ereignisempfänger zurück.

## Speichern und Tests

Rückgängig merkt sich 400 Schritte. Spielstände aus früheren Versionen gehen weiter. Beim Laden prüft das Spiel Figur, Kisten, Schritte und Hinweise.

- `test/sokoban.test.js`: alle Lager gelöst, Hinweise, Budgets, Sackgassen, alte Spielstände.
- `test/ui/sokoban.spec.js`: Ablauf im Browser, auch in Firefox und WebKit. Mit `SOKOBAN_CAPTURE=1` erneuert der Lauf die Bilder in `logic-screenshots/`.
