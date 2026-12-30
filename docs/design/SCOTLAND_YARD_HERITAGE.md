# Scotland Yard: Stadtplan „Aure: Heritage“

Stand: 30.12.2026, Version 3.49.0. Auftrag: SCOTLAND-YARD-DESIGN-FINAL-01. Paket `VIS-001`, Revision `VIS-001-R5`. Der [Pilot vom 31.10.2026](SCOTLAND_YARD_REDESIGN.md) bleibt als eigener Nachweis bestehen.

## Briefing

| Feld | Inhalt |
| --- | --- |
| Grundidee | Eine Fahndung auf einem Stadtplan. Der Plan ist das Spielfeld, das Ticket die Eingabe, der Reiseverlauf die Spur |
| Stimmung | Ermittlungsraum am Abend. Der Plan liegt im Licht, der Raum darum ist nachtblau |
| Referenzen | Gefaltete Stadtpläne, Bildpläne in Militärperspektive, Fahrkarten |
| Farben | Nachtblau für den Raum, Papier für den Plan, Messing für Überschriften, Tannengrün nur für erlaubte Ziele, Violett nur für die letzte Sichtung. Dazu je eine Farbe für Verkehrsmittel und Ermittler |
| Typografie | Source Serif 4 für Titel, Ortsnamen und Zählwerke, Bricolage Grotesque für alles andere. Größen 14, 16, 18, 24, 30 und der Lobbytitel. Nichts unter 14 Pixel |
| Formensprache | Kleine Rundungen, feine Messinglinien, runde Stationen |
| Material und Licht | Reine Vektorzeichnung, Licht von links vorn, Schatten nach rechts |
| Komposition | Links der Plan, rechts Spur und Protokoll, unten Tickets und Ziele |
| Bewegung | Fahrt entlang der Linie, Auftauchen mit Nebel, Festnahme mit Stempel, Tageszeit alle sechs Züge |
| Ausgelassen | Zugbestätigung, Suchgebiet, Fluchtweg am Ende, neuer Name |

**Begründete Ausnahmen vom [Anti-AI-Slop-Leitfaden](ANTI_AI_SLOP.md):** Der Titel „Eine Stadt. Ein Geheimnis.“ und das Siegel mit der 49 gehören zum Banner, das der Projektinhaber ausgewählt hat. Der Falz im gefalteten Plan ist ein Verlauf mit Aufgabe, ebenso die Tönung der Tageszeit.

## Was sich geändert hat

- **Stadtplan:** Rund 2.000 gezeichnete Häuser in sechs Vierteln, 14 Sehenswürdigkeiten mit eigenem Grundstück, Eingang und Wegen, Parks mit Übergang zur Straße, Kais und Brücken. Lage und Nummern der 49 Stationen sind unverändert.
- **Linien:** 138 Verbindungen als neu gerechnete Bögen, die fremden Stationen ausweichen. 118 Kreuzungen, eine davon unter 25 Grad. Ohne Farbe unterscheidbar: Taxi durchgezogen, Bus doppelt, U-Bahn mit Schwellen, Fähre gepunktet. Das gewählte Ticket tritt hervor, die übrigen Linien bleiben schmal sichtbar. An einer Kreuzung ohne Station steht nie eine Scheibe.
- **Kartenbedienung:** „Ganze Stadt“, Plus und Minus, Ziehen mit der Maus, zwei Finger auf dem Handy. Größe und Ausschnitt bleiben nach jeder Aktion erhalten. Zeigen oder Tastaturfokus hebt die Fahrt zu einem erlaubten Ziel hervor.
- **Öffentliche Sichtung:** Liegt sie außerhalb des Ausschnitts, rückt der Plan kurz dorthin und kehrt zurück. Nach dem Ende bleibt er am letzten Ort.
- **Figuren:** Hut mit Band in der Farbe der Person und Anfangsbuchstabe. Bei gleichen Buchstaben steht dort eine Nummer, in der Partie die des Detektivs.
- **Tablet hoch:** Bis 999 Pixel Breite steht der Plan über Spur und Protokoll statt daneben. Bei 820×1180 sind so 45 Stationen zu sehen, nebeneinander wären es 24.
- **Ergebnis:** Steht in breiten Fenstern neben dem Plan, der Ausgang der Fahndung zuerst.
- **Texte:** Sachliche Sätze statt Werbetexten, ohne Kästen mit Kennzahlen. Überall „Station“ und „Ticket“, vorher standen „Haltestelle“ und „Fahrkarte“ daneben.

**Unverändert:** Regeln, Serverdaten, Bots, Rollenwahl, Pause, Wiederverbindung, Zuschauer, Tageszeit, alle Bewegungen und Klänge aus [EXP-001](experience/EXP-001/README.md). Ein Tipp auf ein Ziel fährt weiterhin sofort.

## Vorher und nachher

| Ansicht | Bis 3.48.1 | Ab 3.49.0 |
| --- | --- | --- |
| Lobby, 1366×768 | [Bild](screenshots/scotland-yard/heritage-vorher-lobby.webp) | [Bild](screenshots/scotland-yard/heritage-lobby.webp) |
| Mr. X, 1920×1080 | [Bild](screenshots/scotland-yard/heritage-vorher-plan.webp) | [Bild](screenshots/scotland-yard/heritage-plan.webp) |
| Detektiv, 390×844 | [Bild](screenshots/scotland-yard/heritage-vorher-handy.webp) | [Bild](screenshots/scotland-yard/heritage-handy.webp) |

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `scripts/scotland-map/` | Generator für Stadtplan, Linien, Orts- und Figurenplätze. `node scripts/scotland-map/bauen.mjs` schreibt beides, `--check` vergleicht nur |
| `public/games/scotland-yard/city-map.svg` | Der fertige Plan, ohne Text und ohne Spieldaten |
| `public/games/scotland-yard/scotland-yard.js` | Ansichten, Linien im Block KARTENDATEN, Kartenbedienung |
| `public/games/scotland-yard/experience.js` | Bewegungen. Figuren folgen über `ScotlandYardMap.track` denselben Bögen wie die Zeichnung |
| `scripts/measure-ui.mjs` | Messwerte einer laufenden Oberfläche nach [SVQS](SVQS.md) |

**Geheimhaltung:** Der Plan und die Linien sind für alle gleich. Ausschnitt und Vergrößerung hängen nur an der eigenen Station, an öffentlichen Sichtungen und an der eigenen Bedienung. Beides liegt in Variablen der Seite, nicht im Browserspeicher. Die Vorschau entsteht nur aus den eigenen erlaubten Zügen und wird nicht gesendet.

## Messwerte

| Fenster | Stationen sichtbar, bisher | jetzt | erlaubte Ziele sichtbar | Anteil des Plans am Fenster |
| --- | ---: | ---: | --- | ---: |
| 1366×768 | 22 bis 28 | 30 bis 35 | alle | 44 % |
| 1440×900 | nicht gemessen | 49 | alle | 37 % |
| 1920×1080 | 39 | 49 | alle | 39 % |
| 2560×1440 | nicht gemessen | 49 | alle | 46 % |
| 3440×1440 | nicht gemessen | 49 | alle | 34 % |
| 5120×1440 | nicht gemessen | 49 | alle | 23 % |
| 768×1024 | 30 | 36 bis 37 | alle | 53 % |
| 820×1180 | nicht gemessen | 45 | alle | 53 % |
| 390×844 | 9 | 9 bis 13 | alle | 36 bis 38 % |
| 360×800 | nicht gemessen | 8 bis 9 | alle | 30 % |
| 900×450 | 11 | 15 bis 17 | alle | 43 % |

Bisher lagen erlaubte Ziele am Zuganfang teils außerhalb des Ausschnitts, bei Mr. X in 1366×768 drei von vier. Die kleinste Schrift hatte 7 bis 10 Pixel, jetzt sind es 14.

**Leistung,** simuliert mit vierfach gebremstem Prozessor in Chromium. Auf echten Handys wurde nicht gemessen.

| | 1366×768 bisher | jetzt | 390×844 bisher | jetzt |
| --- | ---: | ---: | ---: | ---: |
| Seite fertig | 0,8 s | 1,6 s | 0,8 s | 1,4 s |
| Neuer Spielstand | 79 ms | 127 ms | 71 ms | 102 ms |
| Ticketwechsel | 90 ms | 142 ms | 89 ms | 125 ms |
| Plan ziehen, mittlere Bildzeit | 13 ms | 13 ms | 13 ms | 13 ms |
| Plan ziehen, längste Bildzeit | 25 ms | 46 ms | 21 ms | 21 ms |
| Zoomschritt | – | 208 ms | – | 127 ms |

Der Plan ist 514 KB groß, komprimiert übertragen rund 190 KB. Mit Schrift, Skript und Stil lädt das Spiel komprimiert rund 265 KB. Das Budget von 400 KB am Handy hält es nur mit der Komprimierung des Produktivproxys ein.

## Bewertung

**79 von 100, Stufe 3 „Polished“. Alle neun Pflichtkriterien sind erfüllt.** Das Ziel Stufe 4 (ab 90) ist nicht erreicht.

Vergeben hat die Punkte eine zweite Claude-Instanz, die nur gelesen und nachgespielt hat. Codex stand nicht zur Verfügung. Die Prüfung lief in vier Durchgängen: 64, 73, 77 und 79 Punkte. Dazwischen wurden die Befunde behoben.

| Bereich | Punkte | Wichtigster Abzug |
| --- | ---: | --- |
| Identität | 12 von 15 | Kopfzeile, Spielerleiste und Knopfzeile sind in allen Spielen gleich |
| Banner | 12 von 15 | Die 49 im Siegel wird nicht erklärt, Stationsnummern sind bei 900×450 klein |
| Spielwelt | 14 von 20 | Der Plan füllt 37 bis 44 % eines Desktopfensters, für 4 Punkte wären 60 % nötig |
| Bedienung | 12 von 15 | Kein Zurücknehmen eines Zuges. Eine Bestätigung ist laut Auftrag ausgeschlossen |
| Animation | 8 von 10 | Allgemeiner Grundton der Leiste |
| Responsive | 8 von 10 | Rechte Spalte bei 900×450 halb leer |
| Konsistenz | 8 von 10 | Buchstaben in den kleinen Abzeichen etwa 7,5 Pixel hoch, der Name steht daneben |
| Barrierefreiheit | 5 von 5 | keiner |

| Pflichtkriterium | Ergebnis | Beleg |
| --- | --- | --- |
| P1 Geheimhaltung | erfüllt | 57.116 Vergleiche in fünf Läufen ohne Unterschied, `test/scotland-visual.test.js` |
| P2 Regeln und Server | erfüllt | Kein Unterschied in `room.js`, `map.js`, `server/` und `kit.js` |
| P3 Maus, Touch, Tastatur | erfüllt | `test/ui/scotland-map.spec.js` |
| P4 Überlaufen | erfüllt | Messung in zehn Fenstergrößen |
| P5 Kontrast | erfüllt | Messung ohne Treffer |
| P6 Reduzierte Bewegung | erfüllt | Alle Ansichten mit reduzierter Bewegung geprüft |
| P7 Lizenzen | erfüllt | [ART_LICENSES.md](ART_LICENSES.md) |
| P8 Anti-AI-Slop | erfüllt | Ausnahmen stehen im Briefing |
| P9 Ladebudget | erfüllt | Rund 265 KB komprimiert |

**Was bis Stufe 4 fehlt:** Vor allem mehr Fläche für den Plan. Dafür müsste sich der gemeinsame Spieltisch aller Spiele ändern (Kopfzeile, Spielerleiste, Knopfzeile). Das war nicht Teil des Auftrags. Ein Teil der übrigen Punkte hängt am selben Rahmen.

**Nicht geprüft:** echte Handys und Tablets, Screenreader, Höreindruck der Klänge.

## Der Weg dorthin

Vier Entwurfsrunden vom 30.12.2026. Die Dateien sind nach der Umsetzung gelöscht, hier stehen die Entscheidungen.

| Runde | Entwürfe | Entscheidung |
| --- | --- | --- |
| R2 | A Nachtschicht, B Fahndungssache Aure, C Leitstelle | Keiner. Bei A waren die Wege zu schlecht zu sehen, B wirkte unscharf, ein abstraktes Netz ist nicht gewünscht |
| R3 | D Remastered, E Blaue Stunde, F Stadtatlas | Einzelne Teile: Karte, Stationen und Parks aus F, Figuren aus D, Spielansicht wie bisher |
| R4 | G Heritage, H Living City, I Grand Atlas | G, Linien „Nach Ticket“ |

Erkenntnisse, die für andere Spiele gelten:

1. **Unschärfe hatte drei Ursachen:** Tiefenunschärfe im gerenderten Titelbild, ein über seine Größe gestrecktes Rasterbild und zu wenig Kontrast zwischen Haus und Papier (1,25 zu 1). Kein Filter war beteiligt.
2. **SVG schlägt Blender auf einem Stadtplan.** Bei 50 bis 100 Pixeln Gebäudebreite sind gerenderte Schatten kaum zu sehen. Das gerenderte Museum war stark vergrößert unscharf (Kante 2,0 bis 3,2 Bildpunkte gegen 1,3) und größer (6 bis 15 KB gegen 3).
3. **Aufgesetzt wirken Gebäude,** wenn ein rechteckiges Loch in den Häuserblöcken bleibt, der Boden eine eigene Platte ist oder die Ansicht nicht zur Umgebung passt. Abhilfe: Grundstück aus dem Block selbst, gleicher Boden, gleiche Projektion, Eingang und Weg.
4. **Dateigröße:** Ganzzahlige Koordinaten und gemeinsame Pfade für gleichfarbige, sich nicht verdeckende Flächen haben den Plan von 1.064 auf 512 KB gebracht, ohne ein Haus zu streichen.
5. **Linien nebeneinander zu führen** sah geordnet aus, erzeugte aber mehr flache Kreuzungen (18 statt 1) und Schleifen, die wie ein Halt wirkten.
6. **Der bisherige Aufbau war besser als neue Aufbauten.** Alle Entwürfe mit neuer Anordnung sind ausgeschieden.
