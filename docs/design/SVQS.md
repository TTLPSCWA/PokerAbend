# SVQS: Qualitätsstandard für Spieloberflächen

SVQS steht für „Spieleabend Visual Quality Standard“. Stand: 01.01.2027, Fassung 1.5. Auftrag: GAME-DESIGN-MASTERPLAN-01, ergänzt durch SCOTLAND-YARD-DESIGN-R4, SCOTLAND-YARD-DESIGN-FINAL-01, GAME-DESIGN-ROLLOUT-01, MULTI-AGENT-ORCHESTRATION-01 und PLAYER-DISPLAY-COMPACT-FINAL-01.

Der Standard legt fest, wie die Gestaltung eines Spiels geplant, gemessen und abgenommen wird. Er ergänzt die [gemeinsamen Regeln](GAME_VISUAL_GUIDELINES.md) (G01 bis G10) um Bewertung und Verfahren. Planung und IDs bleiben in den bestehenden Roadmaps (VIS, EXP, ART). Ein Ergebnis nach SVQS gibt keine Umsetzung frei.

Frühere Abnahmen bleiben gültig. Ein Spiel mit `visual_status: done` wird erst neu bewertet, wenn es einen eigenen Revisionsauftrag bekommt.

## Grundsätze für Neugestaltungen

Aus den Entscheidungen des Projektinhabers zu Scotland Yard:

1. **Gutes behalten.** Zuerst festhalten, was am bestehenden Design funktioniert und warum. Eine Neugestaltung muss den Aufbau der Oberfläche nicht ändern. Jede Änderung daran braucht einen benannten Nutzen.
2. **Elemente mischen.** Ausgewählt werden darf je Bereich, etwa Karte, Figuren oder Spielansicht. Entwürfe trennen diese Bereiche deshalb technisch und nutzen gemeinsame Bausteine.
3. **Eine zusammenhängende Welt.** Gebäude und Sehenswürdigkeiten haben dieselbe Perspektive, dasselbe Licht und denselben Maßstab wie ihre Umgebung. Dazu gehören ein passendes Grundstück, ein Eingang und Wege. Nicht jeder Ort bekommt dieselbe Grünfläche.
4. **Qualität vor Aufwand.** Mehr Details zählen nur, wenn sie erkennbar bleiben und das Spielfeld nicht stören. Dateigröße und Zeichenzeit werden mit dem heutigen Stand verglichen.
5. **Nach der Auswahl zusammenführen.** Die gewählten Teile werden zu einer Fassung mit einer Schriftpaarung, einer Farbwelt und einer Bedienung. Verbesserungen im Detail bleiben willkommen, neue Richtungen nicht.
6. **Entwürfe entfernen.** Ist die gewählte Fassung eingebaut und geprüft, verschwinden die Entwurfsdateien. Ein kurzer Text hält Entscheidungen und Gründe fest ([DESIGN_DRAFTS.md](DESIGN_DRAFTS.md)).

## Stufen

| Stufe | Name | Punkte | Bedeutung |
| --- | --- | ---: | --- |
| 1 | Prototype | unter 60 | Spielbar, Gestaltung vorläufig |
| 2 | Casual | 60 bis 74 | Ordentlich, aber austauschbar |
| 3 | Polished | 75 bis 89 | Sauber ausgeführt, einzelne Schwächen benannt |
| 4 | Premium Indie | ab 90 | Ziel für alle Spiele |
| 5 | Showcase | ab 95 | Referenz für andere Spiele |

Die Grenzen für Stufe 4 und 5 stammen aus dem Auftrag, die übrigen aus diesem Standard. Eine Stufe gilt nur, wenn zusätzlich alle Pflichtkriterien erfüllt sind.

Reduzierte Spiele wie Sudoku oder Minesweeper werden an ihrer eigenen Leitidee gemessen. Fehlende Illustration oder Animation kostet dort keine Punkte, wenn das Briefing sie begründet auslässt. Die Frage lautet dann, ob das Vorhandene genau genug ausgeführt ist.

## Pflichtkriterien

Ist eines davon nicht erfüllt, gibt es keine Abnahme, unabhängig von der Punktzahl.

| Nr. | Kriterium | Nachweis |
| --- | --- | --- |
| P1 | Geheime Informationen erscheinen weder in Text, DOM, SVG, Canvas, Klassen, Tooltips und Alttexten noch in Bildern, Dateinamen, Kartenausschnitt oder Animation | Zwei Spielstände mit gleicher öffentlicher und verschiedener geheimer Lage erzeugen für Unberechtigte dieselbe Ausgabe |
| P2 | Regeln, Zufall, Serverzustand und Rechte sind unverändert | Diff ohne Änderungen an Spiel- und Serverlogik, bestehende Tests grün |
| P3 | Jede Aktion ist mit Maus, Touch und Tastatur ausführbar | Durchgespielte Züge je Eingabeart |
| P4 | Kein horizontales Überlaufen der Seite, kein verdecktes Pflichtelement | Messung in allen Pflichtgrößen |
| P5 | Kontrast: Text 4,5 zu 1, große Schrift und Bedienelemente 3 zu 1 | Messung, bei Text auf Bildern Sichtprüfung an der hellsten und dunkelsten Stelle |
| P6 | Reduzierte Bewegung wird beachtet, keine Information hängt nur an einer Animation | Lauf mit `prefers-reduced-motion` und `prefs.calm` |
| P7 | Jede Datei hat Herkunft und Lizenz in [ART_LICENSES.md](ART_LICENSES.md), keine fremden Marken oder Originalgrafiken | Eintrag je Datei |
| P8 | Kein offener Ausschlusspunkt aus dem [Anti-AI-Slop-Leitfaden](ANTI_AI_SLOP.md) | Ausgefüllte Prüfliste |
| P9 | Ladebudget eingehalten | Summe der geladenen Dateien |

Pflichtgrößen: 1920×1080, 1440×900, 768×1024, 390×844, 360×800, 900×450 und 5120×1440.

Ladebudget für ein Spiel beim ersten Öffnen, zusätzlich zur gemeinsamen Oberfläche: höchstens 700 KB am Desktop und 400 KB am Handy. Katalogbild höchstens 100 KB, Titelbild höchstens 220 KB. Vorhandene 3D-Spiele behalten ihre eigenen Grenzen. Eine Überschreitung braucht eine Begründung und die Zustimmung des Projektinhabers.

### Gemeinsame Spieleranzeigen

Die [Compact-Seat-Integration](PLAYER_DISPLAY_COMPACT_SEAT.md) nutzt ein gemeinsames Sitzschild mit spielabhängigen Materialien. Für Änderungen an Spieleranzeigen zusätzlich einfache und volle Tische, lange Namen, Fokus, Touch, Pause, Reconnect, Ausscheiden und Gewinnerstände prüfen. Der aktive Zug braucht ein eindeutiges Form- oder Textmerkmal. Sitznummern dürfen nur bereits vorhandene, öffentlich zugeteilte Plätze abbilden. Wechselnde Aktionen in der Leiste dürfen bei 390 Pixeln keine Höhenänderung auslösen. Kontraste auch während kurzer Effekte prüfen.

Als Ergänzung zu den Pflichtgrößen die kleinen und breiten Grenzfälle erfassen. Der Compact-Seat-Test misst für UNO 320 × 568, 360 × 800, 390 × 844, 768 × 1024, 900 × 450, 1366 × 768, 1920 × 1080, 2560 × 1440, 3440 × 1440 und 5120 × 1440.

## Bewertungsmatrix

Jedes Teilkriterium zählt fünf Punkte. Vergeben werden nur 0, 2, 4 oder 5:

- **0:** fehlt oder arbeitet gegen das Spiel.
- **2:** vorhanden, aber austauschbar oder mit einem Mangel, der beim Spielen stört.
- **4:** aus diesem Spiel abgeleitet und sauber ausgeführt. Kleine Mängel sind einzeln notiert.
- **5:** wie 4, und eine unabhängige Prüfung hat keinen Mangel gefunden.

**Wer gestaltet hat, darf höchstens 4 vergeben.** Mit Selbstbewertung sind damit höchstens 81 Punkte erreichbar. Stufe 4 und 5 setzen eine unabhängige Prüfung voraus. Zu jedem Wert gehört ein Beleg: Bild, Messwert oder beobachteter Zug. Ein Wert ohne Beleg zählt 0.

| Bereich | Teilkriterium | 2 Punkte | 4 Punkte |
| --- | --- | --- | --- |
| **Eigenständige Identität (15)** | Verwechslungstest: Bild ohne Titel neben vier anderen Spielen | Erkennbar nur am Spielmaterial | Auch an Farbe, Schrift und Aufbau erkennbar |
| | Leitidee | Ein Thema liegt über einem Standardaufbau | Die Leitidee erklärt Aufbau, Bedienung und Bild |
| | Abstand zu den übrigen Spielen und zu gängigen Vorlagen | Aufbau eines anderen Spiels mit neuen Farben | Eigener Aufbau, nichts direkt übertragbar |
| **Banner und Bilder (15)** | Titelbild erzählt das Spiel | Stimmungsbild ohne Bezug zum Ablauf | Zeigt die zentrale Situation des Spiels |
| | Bildredaktion nach Anti-Slop-Leitfaden | Einzelne Fehler in Licht, Perspektive oder Maßstab | Keine Fehler bei 100 und 200 Prozent |
| | Formate | Ein Bild wird überall zugeschnitten | Motiv funktioniert in jedem genutzten Format |
| **Spielwelt und Spielfeld (20)** | Das Spielfeld ist die Hauptsache | Rahmen und Leisten nehmen mehr Platz als nötig | Mindestens 60 Prozent der Fläche am Desktop, alles Wesentliche sichtbar |
| | Material, Licht und Zeichnung | Texturen ohne gemeinsame Logik | Eine Lichtrichtung, ein Maßstab, eine Materialwelt |
| | Spielzustände sind Teil der Welt | Zustand nur als Text oder Abzeichen | Zug, Auswahl und Ereignis verändern das Spielfeld selbst |
| | Lobby und Ergebnis | Allgemeine Vorlage in Spielfarben | Eigene Ansicht aus derselben Idee |
| **Benutzerfreundlichkeit (15)** | Nächster Schritt | Steht da, muss aber gesucht werden | Ohne Erklärung in fünf Sekunden gefunden |
| | Reihenfolge der Informationen | Wichtiges und Nebensächliches gleich stark | Entscheidendes zuerst, Rest abrufbar |
| | Zug ohne Fehlbedienung | Fehlgriffe möglich oder Ziele verdeckt | Auswahl, Rücknahme und Bestätigung eindeutig |
| **Animation und Interaktion (10)** | Rückmeldung auf Aktionen | Allgemeiner Hover oder keine Rückmeldung | Rückmeldung passt zum Gegenstand, höchstens 200 ms |
| | Schlüsselmoment des Spiels | Text oder Standardeffekt | Eigene Bewegung, die das Ereignis erklärt |
| **Responsive (10)** | Handy | Desktop verkleinert oder gestapelt | Eigener Aufbau, vollständig spielbar |
| | Tablet, Querformat, Breitbild | Läuft, wirkt aber leer oder gedrängt | Fläche und Schrift sind angepasst |
| **Konsistenz und Details (10)** | Typografie | Rollen unklar, Schrift unter 14 Pixel | Höchstens zwei Familien, feste Größen, nichts unter 14 Pixel |
| | Raster, Abstände und Texte | Einzelne Abweichungen, allgemeine Texte | Einheitlich, Texte konkret nach Leitfaden |

**Barrierefreiheit (5):** je ein Punkt für Kontrast (P5), vollständige Tastaturbedienung mit sichtbarem Fokus, Trefferflächen ab 44×44 Pixel, Bedeutung nie nur über Farbe, reduzierte Bewegung.

## Messwerte

[measure-ui.mjs](../../scripts/measure-ui.mjs) liest aus der laufenden Seite: kleinste Schrift, Anteil unter 14 Pixel, Schriftfamilien, Kontrast auf einfarbigem Grund, echte Trefferflächen, sichtbare Spielfelder und Ziele, Überlaufen, Verläufe, Rundungen und Versalien. Die Werte belegen einzelne Kriterien. Text auf Bildern und Verläufen lässt das Skript aus, er muss angesehen werden.

## Ablauf einer Gestaltung

1. **Ist-Stand** aufnehmen: Bilder der echten Zustände, Messwerte und eine Liste dessen, was bleiben soll.
2. **Briefing** nach der Vorlage unten schreiben.
3. **Richtungen** entwerfen, bei größeren Neugestaltungen drei. Sie unterscheiden sich in Aufbau, Bedienung, Bild und Stimmung. Reine Farbvarianten zählen als eine Richtung.
4. **Auswahl** durch den Projektinhaber, auch je Bereich aus verschiedenen Entwürfen. Vorher wird nichts eingebaut.
5. **Umsetzung** nur mit freigegebener ID, im vorhandenen Client. Ein zweiter Client oder ein paralleler Designstand entsteht nicht.
6. **Selbstprüfung** gegen Pflichtkriterien, Matrix und Leitfaden.
7. **Unabhängige Prüfung.** Ein zweiter Agent oder eine andere Person bewertet lesend, ohne die Punktzahl der Gestaltung zu kennen, und sucht ausdrücklich nach Merkmalen aus dem Anti-AI-Slop-Leitfaden. Weichen beide Werte in einem Teilkriterium um mehr als eine Stufe ab, entscheidet der niedrigere, bis der Punkt geklärt ist.
8. **Abnahme** durch den Projektinhaber. Punkte ersetzen sie nicht.
9. **Nachweis:** Punkte, Bilder, Commit und Datum als Revision am bestehenden VIS-Paket. Frühere Einträge bleiben stehen.
10. **Aufräumen** nach Grundsatz 6.

Gestaltungsaufträge für mehrere Spiele werden nach [UNTERAGENTEN.md](../agents/UNTERAGENTEN.md) aufgeteilt: nach Spielgruppen mit getrennten Dateien, gemeinsame Stylesheets bei einem Agenten, Prüfung nach Schritt 7 bei einem weiteren.

## Briefing je Spiel

Eine Seite genügt. Jede Zeile muss für ein anderes Spiel falsch sein, sonst ist sie zu allgemein.

| Feld | Inhalt |
| --- | --- |
| Grundidee | Ein Satz: Was tut man hier, und wie zeigt die Oberfläche genau das? |
| Stimmung | Situation, Ort, Tageszeit |
| Referenzen | Dinge aus der Wirklichkeit: Drucksachen, Geräte, Orte. Keine anderen Spiele als Vorlage |
| Farben | Vier bis sechs Farben, jede mit Aufgabe |
| Typografie | Familien, Größen, Gewichte, Zeilenhöhen und Laufweiten je Rolle |
| Formensprache | Ecken, Linien, Raster |
| Material und Licht | Woraus besteht die Welt, woher kommt das Licht? |
| Komposition | Was ist am größten, was steht am Rand? |
| Bildsprache | Motiv, Blickwinkel, Ausschnitt |
| Informationsreihenfolge | Erstes, zweites, drittes, abrufbar |
| Bewegung | Schlüsselmoment und Rückmeldungen mit Dauer |
| Ausgelassen | Was bewusst fehlt und warum |

## Bildformate

Angelegt werden nur Formate, die eine vorhandene Ansicht wirklich nutzt.

| Format | Verwendung | Stand 31.12.2026 |
| --- | --- | --- |
| 16:9 | Spielkarte in „Alle Spiele“, Kopfbild der Lobby | Vorhanden für alle Spiele, als SVG mit 640×360 ([BANNER.md](BANNER.md)) |
| 21:9 | Kopfbild der Lobby am Desktop | Nur bei eigener Lobby wie Scotland Yard. Sonst steht dort das 16:9-Bild |
| 2:3 | Hochformat | Keine Ansicht nutzt es. Nicht auf Vorrat anlegen |
| 1:1 | Zeichen in Katalog und Menü | Vorhanden, als SVG |
| 9:16 | Lobby am Handy | Nur wenn der Ausschnitt aus dem breiten Bild nicht trägt |

Das Hauptmotiv liegt in den mittleren 70 Prozent. Der Spielname steht als HTML-Text über oder neben dem Bild und ist nie Teil der Bilddatei. Ausgeliefert wird WebP oder SVG, AVIF erst mit passendem Werkzeug.
