# Sudoku – SOLO-001

Spiel-ID `sudoku`, Pfad `/#solo/sudoku`. Läuft nur im Browser, ohne Raum und ohne Rangliste. Gemeinsame Regeln für Fortschritt und Medaillen: [EXPANSION.md](EXPANSION.md).

## Schwierigkeit

Die Stufe richtet sich nach dem schwersten Lösungsschritt, den ein Mensch braucht, nicht nach der Zahl der Vorgaben. `sudoku-solver.js` löst jedes Rätsel nur mit diesen Verfahren:

| Stufe | Schwerster Schritt | Hinweise | davon Auflösungen |
| --- | --- | --- | --- |
| Einsteiger | letztes freies Feld, einziger Platz im Block | 12 | 4 |
| Leicht | einziger Platz in Zeile oder Spalte, einzige Zahl | 10 | 3 |
| Mittel | Zahl ist in Block oder Linie gebunden | 5 | 2 |
| Schwer | Paare | 3 | 1 |
| Experte | Dreiergruppen, X-Wing | 1 | 0 |
| Meister | XY-Wing, Schwertfisch | 0 | 0 |

Jedes Rätsel hat genau eine Lösung und ist ohne Raten lösbar. Vor 3.42.0 entschied nur die Zahl der Vorgaben: Von 150 alten Experten-Rätseln waren 82 mit den Schritten der ersten beiden Stufen lösbar, 38 mit keinem dieser Verfahren.

**Kampagne:** 120 Rätsel mit festen IDs `sdk-<stufe>-NN` in `sudoku-levels.js`. `node scripts/build-sudoku-levels.mjs --pruefen` prüft alle auf Eindeutigkeit und Stufe.

**Freies Spiel, Tages- und Wochenrätsel** werden im Browser gesucht, in kurzen Abschnitten, damit die Seite bedienbar bleibt. Experte dauert auf einem vierfach gebremsten Rechner etwa zwei bis acht Sekunden. Findet die Suche die gewünschte Stufe nicht, nennt das Spiel die tatsächliche.

## Hilfe

1. **Denkanstoß** nennt das Verfahren und die Gegend. Kostet einen Hinweis.
2. **Erklärung** zeigt denselben Schritt mit Begründung und markierten Feldern. Kostet nichts extra.
3. **Feld auflösen** trägt eine Zahl ein. Kostet einen Hinweis und eine Auflösung.

Solange ein Hinweis noch gilt, kostet erneutes Fragen nichts. Der Verbrauch steht im Spielstand: Rückgängig, Pause und Neuladen geben nichts zurück. „Doppelte Zahlen anzeigen“ meldet in bewerteten Spielen nur Regelverstöße, nie den Vergleich mit der Lösung. Sonst ließe sich jedes Feld durchprobieren. Im Training sind alle Hilfen unbegrenzt, dafür gibt es keine Medaille.

## Bedienung

Pfeiltasten bewegen die Auswahl, 1–9 trägt ein, Entfernen löscht. Am Handy stehen Ziffernblock und Werkzeuge unter dem Brett, am Computer daneben. Sehr breite Fenster zeigen drei Spalten. Am Handy sind die Felder 44 Pixel groß, das Brett lässt sich dafür leicht verschieben. „Ganzes Brett zeigen“ verkleinert sie.

Verglichen wurden drei Aufteilungen: Brett links mit Werkzeugen rechts (gewählt), alles untereinander mit der Hilfe über dem Brett (verworfen, zu hoch) und drei Spalten (nur für breite Fenster übernommen).

## Speichern und Tests

Rückgängig und Wiederholen merken sich je 100 Schritte. Beim Laden werden Vorgaben, Werte, Notizen, Hinweise und Eindeutigkeit geprüft. Ein geladenes Spiel beginnt pausiert.

- `test/solo-logic.test.js`: Stufen, Eindeutigkeit, alle 120 Rätsel nur mit den Erklärungen gelöst, Budgets, Umgehungen, Fortschritt.
- `test/ui/solo-logic.spec.js`: Ablauf im Browser, auch in Firefox und WebKit. Mit `SOLO_LOGIC_CAPTURE=1` erneuert der Lauf die Bilder in `logic-screenshots/`.
