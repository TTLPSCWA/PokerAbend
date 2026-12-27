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

Nach jeder Runde wird die ganze Datei geschrieben, bevor neue Abzeichen gemeldet werden. Den Text einer gespeicherten Runde hält der Server bereit, statt ihn jedes Mal neu zu erzeugen. Deshalb sind gespeicherte Runden eingefroren: Wer eine ändert, legt sie mit neuem Inhalt an derselben Stelle neu an. Das ist der Standard, das Format ist unverändert.

Der Aufwand am Rundenende hängt damit an der Größe der Datei. Mit 50.000 Runden zu durchschnittlich vier Personen ist sie 29 MB groß, das Schreiben dauert dann gut 30 ms. So lange stehen auch alle anderen Tische.

## Journal: nur anhängen statt alles schreiben

`LEADERBOARD_JOURNAL=on` schaltet einen zweiten Speicherweg ein ([`server/leaderboard-journal.js`](../server/leaderboard-journal.js)). **Standard ist aus.** Neue Runden kommen dann als Zeile an eine zweite Datei:

| Datei | Inhalt |
| --- | --- |
| `leaderboard.json` | Der vollständige Stand vom letzten Zusammenfassen, im gewohnten Format. Dazu ein Feld `journal` mit der Kennung der zweiten Datei. |
| `leaderboard.journal-<Kennung>` | Je Speicherung eine Zeile: Prüfsumme, laufende Nummer, Zähler und Ergebnis der neuen Runden. |

| Wann | Was geschrieben wird |
| --- | --- |
| Runde zu Ende | Eine Zeile, rund 1 KB. Erst danach werden neue Abzeichen gemeldet, wie bisher. |
| Nach 1.000 Zeilen | Die ganze Datei, dazu ein neues, leeres Journal |
| Ausblenden, Zusammenführen, Übernehmen, Löschen | Die ganze Datei sofort. Der Abzeichenstand wird dabei verworfen wie immer. |
| Server regulär beendet | Die ganze Datei ohne das Feld `journal`, Zeichen für Zeichen dieselbe wie ohne Journal |

**Reihenfolge beim Zusammenfassen:** neues Journal anlegen, `leaderboard.json` atomar ersetzen, altes Journal liegen lassen. Bis zum Ersetzen gelten alte Datei und altes Journal. Ersetzte Journale bleiben noch zehn Minuten oder bis zum nächsten Start liegen: Eine Sicherung im Betrieb liest die Dateien nacheinander und hat vielleicht gerade noch eine alte `leaderboard.json` erwischt. Nur wenn jemand Konten oder Statistiken löscht, verschwinden alle alten Journale sofort.

### Wenn etwas schiefgeht

| Fall | Was passiert |
| --- | --- |
| Absturz | Der nächste Start liest beide Dateien und übernimmt jede Zeile genau einmal, mit und ohne Schalter. |
| Absturz mitten in einer Zeile | Die Prüfsumme passt nicht. Die Zeile war noch niemandem bestätigt und zählt nicht. |
| Festplatte voll, Schreibfehler | Der Server versucht die ganze Datei. Geht auch das nicht, bleiben die Runden im Speicher vorgemerkt und werden wie bisher alle zwei Sekunden neu versucht. |
| `leaderboard.json` oder Journal im Betrieb gelöscht, gekürzt oder ersetzt | Die nächste Runde schreibt die ganze Datei. Es gilt, was der Server im Speicher hat, wie ohne Journal. |
| Beschädigte Zeile im Journal, auch die erste, oder Journal fehlt beim Start | Was lesbar ist, zählt. Der Server meldet es im Protokoll und hebt eine Kopie als `….unlesbar-<Zeit>` auf. |
| Stromausfall | Neue Journalzeilen werden im Hintergrund zur dauerhaften Speicherung gespült. Beim Anlegen einer Generation werden der neue Journalkopf und der temporäre Schnappschuss vor dem atomaren Austausch gespült. Verzeichnis-Metadaten lassen sich nicht auf jedem Dateisystem spülen. Die letzten noch nicht dauerhaft gespeicherten Schreibvorgänge können fehlen. |

### Zurück zu einer älteren Version

- **Regulär beendet:** nichts zu tun, `leaderboard.json` ist vollständig.
- **Nach einem Absturz:** Versionen vor 3.36.0 kennen das Journal nicht. Vorher die neue Version einmal starten und regulär beenden. Startet sie nicht mehr, übernimmt das `node scripts/leaderboard-journal.mjs <Datenordner>` (auch im Image vorhanden).
- **Vergessen?** Nichts ist verloren. Ältere Versionen lassen Feld und Journal unberührt. Sobald wieder eine neue Version startet, kommen die fehlenden Runden dazu, keine doppelt. Wurde in der Zwischenzeit ein Konto gelöscht, können seine Runden aus dem Journal wieder auftauchen und sind dann noch einmal zu löschen.
- Liegen gebliebene Dateien `leaderboard.journal-…` kann man löschen, sobald `leaderboard.json` kein Feld `journal` mehr hat.

### Messung und Entscheidung

Gemessen am 24.12.2026 mit erfundenen Runden auf zwei Kernen. Vier Echtzeitspiele mit je sechs Personen laufen gleichzeitig, fünfmal in der Sekunde endet irgendwo eine Runde. Ein Bild soll alle 100 ms kommen.

| Gespeicherte Runden | 100 | 1.000 | 10.000 | 50.000 |
| --- | --- | --- | --- | --- |
| Geschrieben je Runde, bisher | 0,4 MB¹ | 1,1 MB | 7,0 MB | 29,4 MB |
| Geschrieben je Runde, Journal² | 2 KB | 3 KB | 9 KB | 31 KB |
| Dauer am Rundenende, bisher (Median / 99 %) | 0,8 / 1,5 ms | 1,8 / 2,4 ms | 8,3 / 21 ms | 33 / 86 ms |
| Dauer am Rundenende, Journal (Median / 99 %) | 0,01 / 0,05 ms | 0,01 / 0,11 ms | 0,01 / 0,06 ms | 0,01 / 0,06 ms |
| Zusammenfassen, einmal je 1.000 Runden | 6 ms | 8 ms | 24 ms | 56 ms |
| Längste Verzögerung im Server, bisher / Journal³ | 4 / 3 ms | 8 / 5 ms | 18 / 6 ms | 62 / 9 ms |
| Abstand der Bilder, 99 %, bisher / Journal | 102 / 102 ms | 102 / 102 ms | 111 / 102 ms | 144 / 102 ms |
| Start | 2 ms | 5 ms | 28 ms | 141 ms |
| Start nach Absturz mit vollem Journal | 15 ms | 19 ms | 77 ms | 251 ms |
| Speicherbedarf, bisher und Journal gleich | 0,3 MB | 1,8 MB | 14 MB | 49 MB |

¹ Während der Messung kamen rund 400 Runden dazu. ² Eine Zeile und ein Tausendstel der ganzen Datei. ³ Ohne das Zusammenfassen, das im Messzeitraum nicht vorkam.

**Entscheidung:** Der bisherige Weg bleibt Standard. Bis etwa 10.000 Runden (`leaderboard.json` rund 7 MB) merkt am Tisch niemand einen Unterschied, und eine einzelne Datei ist einfacher zu verstehen und zu sichern. Darüber lohnt sich das Journal. Ob und wann es im Betrieb eingeschaltet wird, entscheidet der Betreiber.

**Nachweise:** [`test/leaderboard-journal.test.js`](../test/leaderboard-journal.test.js) vergleicht beide Wege nach zufälligen Abfolgen Zeichen für Zeichen, bricht jeden einzelnen Schreibschritt ab und lässt jeden einmal scheitern. Der Wechsel mit der echten Version 3.35.4 ist in [NACHWEISE.md](audit/NACHWEISE.md) dokumentiert.
