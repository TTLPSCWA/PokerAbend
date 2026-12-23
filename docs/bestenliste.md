# Bestenliste, gewertete Runden und Abzeichen

Für alle, die am Server arbeiten. Was der Betreiber über die Datei wissen muss, steht in [betrieb.md](betrieb.md).

## Maßgebliche Daten

`leaderboard.json` ist die einzige Quelle. Sie enthält

- **Runden** (`rounds`): jede beendete Partie mit Zeitpunkt, Spiel und Plätzen, höchstens 50.000. Danach fällt mit jeder neuen Runde die älteste weg.
- **Zähler je Person** (`players`): Partien, Siege und Punkte je Spiel, gesamt und je Monat.
- **Zusammengeführte Konten** (`alias`, `claimedBy`).

Schon freigeschaltete Abzeichen stehen beim Konto in `accounts.json` und gehen nicht verloren, wenn alte Runden wegfallen.

| Abzeichen | Braucht | Kommt aus |
| --- | --- | --- |
| Mitspielen, Gewinnen, Entdecken | Partien, Siege, Spiele, Kategorien, Monate | Zähler je Person |
| Einstieg, Am Ball, Meisterklasse je Spiel, Überall zu Hause, Tischlegende | gewertete Partien und Siege je Spiel | Runden |
| Perfekte Serie | längste Siegesserie | Runden in zeitlicher Folge |
| Bis zum letzten Spiel | vollständig gespielte Abendprogramme | Runden mit Programmstation |

Für Abzeichen zählt eine Runde, wenn sie gewertet und nicht ausgeblendet ist, kein Bot mitspielte und mindestens zwei verschiedene Konten am Tisch saßen.

## Abzeichenstand je Konto

Bis 3.34.45 rechnete der Server nach jeder Runde für jede Person alle gespeicherten Runden neu durch. Jetzt führt [`server/round-index.js`](../server/round-index.js) einen Stand je Konto fort. Er liegt nur im Arbeitsspeicher und lässt sich jederzeit aus den Runden neu aufbauen.

| Wann | Was passiert |
| --- | --- |
| Start | Nichts. Der Stand entsteht beim ersten Lesen in einem Durchgang für alle Konten. |
| Neue Runde | Nur die Beteiligten werden fortgeschrieben. Eine doppelte Runden-ID lehnt die Bestenliste vorher ab. |
| Ablage voll | Die älteste Runde wird bei ihren Beteiligten wieder abgezogen, auch aus Siegesserie und Abendprogramm. |
| Runde ausblenden oder einblenden, Konten zusammenführen, alten Namen übernehmen, Konto löschen, Statistik löschen | Der Stand wird verworfen und beim nächsten Lesen neu aufgebaut. |
| Zeitpunkt vor der letzten Runde (Uhr zurückgestellt) | ebenso |
| Fehler beim Fortschreiben | ebenso, mit einer Zeile im Protokoll. Das Ergebnis der Runde ist da schon abgelegt. |
| Neustart, eingespielte Sicherung | Wie beim Start: Auf der Festplatte liegt kein Abzeichenstand, der veraltet oder beschädigt sein könnte. |

Wer eine neue Stelle schreibt, die gespeicherte Runden oder die Zuordnung von Konten ändert, ruft danach `index.forget()`. [`round-index.test.js`](../test/round-index.test.js) vergleicht den Stand nach zufälligen Abfolgen aller Eingriffe mit der alten vollständigen Berechnung.

## Schreiben der Datei

Nach jeder Runde wird die ganze Datei geschrieben, bevor neue Abzeichen gemeldet werden. Den Text einer gespeicherten Runde hält der Server bereit, statt ihn jedes Mal neu zu erzeugen. Deshalb sind gespeicherte Runden eingefroren: Wer eine ändert, legt sie mit neuem Inhalt an derselben Stelle neu an. Das Format der Datei ist unverändert.

**Grenze:** Der Aufwand am Rundenende hängt nur noch an der Größe dieser Datei. Mit 50.000 Runden zu durchschnittlich vier Personen ist sie 28 MB groß, das Schreiben dauert dann rund 40 ms. Weniger ginge nur, wenn neue Runden an eine zweite Datei angehängt würden. Das ändert das Speicherformat und damit auch Sicherung, Wiederherstellung und die Rückkehr zu einer älteren Version.
