# Design-Bestand aller Spiele

Erzeugt aus [design-bestand.json](design-bestand.json) mit `node scripts/build-design-bestand.mjs`. Nicht von Hand ändern.

- Erhoben am 30.12.2026 am Stand 3.49.0 (`12bcab1e`), Auftrag GAME-DESIGN-ROLLOUT-01. Grundlage sind Bilder von Lobby und Spielbeginn aller 109 Spiele auf 1440 × 900 und 390 × 844 sowie der Quelltext.
- Die SVQS-Werte sind Schätzungen aus Standbildern und legen nur die Reihenfolge fest. Sie sind keine Abnahme. Was nicht geprüft wurde, zählt nicht mit und steht als „offen“ dabei.
- Unabhängige Prüfung am 31.12.2026: Codex hat die Gestaltung von Claude an 436 Aufnahmen aus Lobby und Spiel bewertet. Ein Strich heißt nicht geprüft, meist Animation, Eingabe über einen ganzen Zug, Tablet und Breitbild. Weil Werte fehlen, wird keine SVQS-Stufe vergeben. Nach der Prüfung behobene Mängel stehen als behoben dabei, die Punkte wurden danach nicht angehoben.
- P1: keine eigene Welt oder sichtbare Fehler. P2: erkennbar, aber deutlich ausbaufähig. P3: gut, nur Einzelheiten. P4: nichts Dringendes.
- Verbindliche Abnahmen und Revisionen stehen weiter am VIS-Paket in [game-visual-roadmap.json](game-visual-roadmap.json). Diese Übersicht ersetzt keine Roadmap.
- Regeln für die neuen Bilder: [BANNER.md](BANNER.md), Bewertung nach [SVQS](SVQS.md) und [Anti-AI-Slop](ANTI_AI_SLOP.md).

## Pakete

| Paket | Inhalt | Spiele |
| --- | --- | --- |
| DESIGN-R01 | Gemeinsame Grundlage, eigenes Banner für jedes Spiel | 109 |
| DESIGN-R02 | Brett und Strategie | 15 |
| DESIGN-R03 | Karten und Würfel | 35 |
| DESIGN-R04 | Abenteuer und Erkundung | 7 |
| DESIGN-R05 | Arcade und Action | 18 |
| DESIGN-R06 | Party | 21 |
| DESIGN-R07 | Einzelspieler | 13 |
| DESIGN-R08 | Einheitlichkeit, Leistung, Anti-Slop-Durchgang, Abschluss | – |

## Karten (22)

| Spiel | VIS | Priorität | Paket | Banner vorher | SVQS-Schätzung | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| Texas Hold'em (`poker`) | VIS-002 | P4 | DESIGN-R03 | generisch | 69 (1 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Mau-Mau (`maumau`) | VIS-003 | P3 | DESIGN-R03 | generisch | 61 (1 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| UNO (`farbenchaos`) | VIS-004 | P3 | DESIGN-R03 | erkennbar | 63 (1 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Phase 10 (`zehnetappen`) | VIS-008 | P3 | DESIGN-R03 | generisch | 52 (2 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Skip-Bo (`stapelrennen`) | VIS-009 | P3 | DESIGN-R03 | erkennbar | 51 (2 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schwimmen (`schwimmen`) | VIS-010 | P1 | DESIGN-R03 | erkennbar | 45 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Blackjack (`blackjack`) | VIS-011 | P2 | DESIGN-R03 | generisch | 46 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Mogeln (`mogeln`) | VIS-021 | P2 | DESIGN-R03 | generisch | 47 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Präsident (`praesident`) | VIS-022 | P1 | DESIGN-R03 | generisch | 40 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Durak (`durak`) | VIS-023 | P1 | DESIGN-R03 | generisch | 44 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Omaha (`omaha`) | VIS-024 | P2 | DESIGN-R03 | generisch | 52 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| 6 nimmt! (`sechs-nimmt`) | VIS-044 | P2 | DESIGN-R03 | erkennbar | 60 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Monopoly Deal (`monopoly-deal`) | VIS-045 | P1 | DESIGN-R03 | erkennbar | 40 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Hearts (`hearts`) | VIS-067 | P2 | DESIGN-R03 | generisch | 46 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Five Card Draw (`five-card-draw`) | VIS-068 | P2 | DESIGN-R03 | generisch | 44 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Omaha Hi/Lo (`omaha-hi-lo`) | VIS-050 | P2 | DESIGN-R03 | generisch | 44 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Short Deck Poker (`short-deck`) | VIS-052 | P2 | DESIGN-R03 | generisch | 41 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Seven Card Stud (`seven-card-stud`) | VIS-051 | P2 | DESIGN-R03 | generisch | 45 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Exploding-Deck (`exploding-deck`) | VIS-054 | P1 | DESIGN-R03 | erkennbar | 41 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Skat (`skat`) | VIS-086 | P3 | DESIGN-R03 | generisch | 60 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Doppelkopf (`doppelkopf`) | VIS-087 | P2 | DESIGN-R03 | generisch | 51 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Stichmeister (`stichmeister`) | VIS-053 | P1 | DESIGN-R03 | erkennbar | 38 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |

### Texas Hold'em

P4: Vollständig gestaltet mit eigenem Tisch, Chips, 3D und Klang; kein Bedarf außer Schriftgrößen.

Vorher (3.49.0):

- Hintergrund: Dunkler Raum, der den Tisch freistellt; kaum gezeichnet, passt aber zum Salon.
- Spielfeld: Ovaler Tisch mit Filzstruktur, Holz- und Lederrand, fünf Kartenplätzen und Sitzen am Rand.
- Oberfläche: Einsatz, Timer und Aktionen klar gruppiert; „Du bist dran“ gut sichtbar.
- Spielobjekte: Eigene Chipstapel und Dealer-Button, gemusterte Kartenrücken, 3D-Umschalter.
- Bewegung: EXP-002 im Code: Austeilen vom Dealer, Board einzeln umdrehen, All-in-Showdown. Ablauf nicht gesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: ART-W4
- Erhalten: 3D-Tisch (3.33.0/3.34.0); ART-002 Ledertisch, Filz, SVG-Chips; EXP-002 Salon-Klang und Showdown; Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Raum hinter dem Tisch bleibt leer; Kleinste Schrift 10 Pixel (Abzeichen)
- Fehlt: nichts
- Empfehlung: Nur Details: Abzeichen (Mittel, SB, BB) auf 12 bis 14 Pixel anheben
- Neues Banner: Blick über den ovalen Filztisch auf fünf offene Gemeinschaftskarten, davor zwei leicht angehobene Handkarten und ein geschobener Chipberg.
- **Umgesetzt:** Blinds, Pot und Flop in der Mitte halten den Blick bei der Wette. Zwei eigene Karten und die Beträge stehen vor dem eigenen Platz. Ort: Dunkler Salon mit nach oben aufgehelltem grünem Filz, Holzring und gestapelten Chips.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt zwei Asse vor drei offenen Karten. In der zweiten Tischaufnahme liegen drei Karten unter dem von 150 auf 300 gestiegenen Pot. Der Zughinweis steht mobil direkt über der Hand.
- Danach behoben: feinschliff: poker.css:47 setzt die Potbeschriftung in kleine Versalien. Die Betragsvorgaben sind am Desktop nur 34 px hoch.; stört: Nachprüfung zu 3.50.3, gleiche Ursache wie Omaha: Schatten auf den äußeren Tischkarten, abgedunkeltes Kreuz bei vier Farben 3,97 statt 4,5. → Tischkarten liegen über dem Schatten, dunklere Kartenfarben.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Mau-Mau

P3: Eigene, erkennbare Küchentischwelt; nur Ring, Requisiten und Lobby haben Details offen.

Vorher (3.49.0):

- Hintergrund: Salbeigrünes kariertes Wachstuch über die ganze Fläche, eigenständig und passend.
- Spielfeld: Elfenbeinring um Zieh- und Ablagestapel in der Mitte, Plätze rundherum, viel freie Fläche.
- Oberfläche: Ein klarer Hinweis („Nichts passt – zieh eine Karte“) und eine Hauptaktion.
- Spielobjekte: Brotkorb und Kaffeetasse; Zeichen für Wunsch und +2 an Sonderkarten.
- Bewegung: EXP-003 im Code: 7er-Kette, Einschlafen bei der 8, hüpfende Tasse bei „Mau-Mau!“. Nicht gesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: ART-W4
- Erhalten: Kariertes Wachstuch, Brotkorb und Tasse; Elfenbeinring um die Stapel; EXP-003 Küchentisch; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon; Markierte Sonderkarten 7, 8, Bube
- Schwächen: Beschriftung STAPEL und Ablagekarte überschneiden den Ring; Brotkorb und Tasse stehen klein und verloren rechts; Lobby ist ein allgemeiner Kasten auf dem Tuch
- Fehlt: Weitere Küchentischobjekte am Rand, etwa Milchkännchen oder Zuckerdose
- Empfehlung: Ring um etwa 20 Pixel vergrößern, damit Karte und Beschriftung innen liegen; Brotkorb und Tasse größer an den Rand rücken, gemeinsamer Schattenwurf
- Neues Banner: Kariertes Wachstuch von oben: ein Bube liegt auf dem Ablagestapel, daneben Kaffeetasse mit Löffel und eine letzte verdeckte Karte in der Hand.
- **Umgesetzt:** Farbe oder Rang der oberen Karte bestimmen den Zug. Die Hand markiert passende Karten neben dem genauen Ablegehinweis. Ort: Grün kariertes Tuch mit heller Platzmarkierung, Tasse und Brotkorb am Rand.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 65 (6 von 19 Kriterien nicht geprüft). Bube und Sieben liegen im Banner neben der Tasse. Die Spielmitte wechselt vom Pik-Ass zur Herz-Zehn. Auf dem Handy sind zwei passende Karo-Karten umrandet.
- Danach behoben: feinschliff: maumau.css:10 setzt die Beschriftung von Stapel und Ablage auf 11 px.; stört: 3.50.3: Name beim Aussetzen 2,05 bis 3,40. → Nur das Bild verblasst.
- Bewusst so belassen: nichts
- Noch offen: nichts

### UNO

P3: Sehr weit ausgebaut; offen sind nur Schriftgrößen, Richtungsanzeige und Flächenanteil.

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner, leicht gemusterter Raum mit dem Tuch als hellerer Fläche; ruhig.
- Spielfeld: Breites Leinentuch mit zwei großen Stapeln; bei 1440 x 900 unten vom Dock knapp angeschnitten.
- Oberfläche: Zug steht dreifach (Kopfzeile, Abzeichen, Dockleiste); Auswahl und Bestätigung getrennt.
- Spielobjekte: Hochwertige eigene Karten mit Kante, Glanz und Symbolen je Farbe, sichtbare Stapelhöhe.
- Bewegung: EXP-004 im Code: Fächer, fliegende Strafkarten, Pfeilring, Stapel-Schlacht. Nicht gesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: ART-T1, ART-T2a, ART-T3, ART-T5, ART-T6, ART-W0
- Erhalten: Fünf eigene Variantenthemen (u. a. Dual World, Extreme, Spuknacht); Kartenwelten ART-T1 bis T6 und ART-W0; ART-004 Kartenmaterial; EXP-004; Eigene Lobby
- Schwächen: Schrift auf Karten und Stapel bis 8,4 Pixel, am Handy 6,3 Pixel; Spielrichtung nur als kleiner Text, obwohl sie zentral ist; Überschrift, Farbleiste und Dockhinweis drücken das Tuch auf 53 Prozent
- Fehlt: Großer Richtungspfeil auf dem Tuch in der Ruheansicht
- Empfehlung: Vorhandenen Pfeilring aus EXP-004 dezent dauerhaft um die Stapel legen; Kleinschrift auf Karten in der Handygröße weglassen oder ab 11 Pixel setzen
- Neues Banner: Vier Farbströme aus eigenen Zahlenkarten wirbeln im Kreis um einen Ablagestapel, eine Farbwahlkarte fällt gerade darauf.
- **Umgesetzt:** Zahl und Farbe der Ablage mit der Hand vergleichen. Der Farbhinweis nennt auch den Farbnamen, die Ablage zeigt die Zahl. Ort: Dunkelgrüner Kartentisch mit weich aufgehellter Mitte, goldenen Linien und vier kräftigen Kartenfarben.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 42 von 60 (7 von 19 Kriterien nicht geprüft). Der bunte Kreis lässt die Farbwahlkarte auch im Quadrat stehen. Die eigene Lobby zeigt den Kartenfächer. Die Partie hebt am Handy eine gelbe Sieben und die spielbare Sechs hervor.
- Danach behoben: feinschliff: farbenchaos.js:6 verwendet in der Lobby einen Werbesatz. .cw-table-head beansprucht Platz bei nur 53 % Spielfläche am Desktop.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Der Tastaturfokus ging auf spielbaren und gewählten Karten im vorhandenen Rahmen unter. → Weißer Rahmen mit dunklem Saum.; stört: 3.50.3: Nicht spielbare Zahlen 2,71 bis 2,89 (Grenze 3), Name beim Aussetzen 2,02. → Weniger durchscheinend, nur das Bild verblasst.
- Bewusst so belassen: stört: Bei 390 px trifft man die rechte Wechselkarte in .kg-hand zunächst nur auf 40 px Breite. → Die angeschnittene Karte zeigt, dass die Hand sich schieben lässt; 40 px bleiben treffbar.
- Noch offen: nichts

### Phase 10

P3: Hochwertige Karten und eigene Welten; Verdichtung, Kleinschrift und Phasenmoment bleiben als Details.

Vorher (3.49.0):

- Hintergrund: Petrolfarbene Fläche mit feinem Stoffmuster, ruhig, aber wenig eigener Ort.
- Spielfeld: Phasenziel, Stapel und Gruppenfelder als Arbeitsplatz; Gruppenfelder werden vom Dock angeschnitten.
- Oberfläche: Zugschritte Ziehen, Auslegen, Abwerfen klar; Hinweis und Aktionen eindeutig.
- Spielobjekte: Eigene Farbkarten mit Symbolen, Phasensteine 1 bis 10 als Fortschritt.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-T1, ART-T2c, ART-T4, ART-T5, ART-T6, ART-W0
- Erhalten: Kartenwelten ART-T1 bis T6 und ART-W0; ART-008 Spielmatten, Phasensteine, Tischtuch; Eigene Lobby mit Phasenbeispiel
- Schwächen: Viele gleichartige Rahmenkästen, wirkt wie ein Formular; Schrift bis 8 Pixel; Erklärung zur Phase sehr klein; Hauptfläche nur 51 Prozent, Ablageflächen brauchen Scrollen
- Fehlt: Schlüsselmoment beim Auslegen einer Phase (EXP offen)
- Empfehlung: Phasensteine größer als Weg 1 bis 10 zeichnen und als Hauptmotiv nutzen; Leere Gruppenfelder mit Kartenumrissen (drei Plätze) statt Text füllen
- Neues Banner: Zehn Steine als ansteigender Weg, auf dem dritten Stein liegen zwei ausgelegte Kartensätze, dahinter die noch leeren Stufen.
- **Umgesetzt:** Zwei Drillinge zusammenstellen. Getrennte Gruppenplätze und eine Leiste mit zehn Punkten zeigen die Aufgabe und den Fortschritt. Ort: Petrolfarbene Ablage mit hellen Kartenkanten, warm beleuchteter Fortschrittsmarke und dunklen Feldern für Gruppen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 36 von 60 (7 von 19 Kriterien nicht geprüft). Das Banner verbindet die Figur auf dem zweiten Stein mit Drilling und Folge. In der Partie steht Phase eins oben, die erste Gruppe darunter. Mobil liegt die zweite Gruppe außerhalb des ersten Ausschnitts.
- Danach behoben: feinschliff: karten-poker.mjs:123 trennt die hinteren Stufen bei 56 px kaum. zehnetappen.js:112 verwendet einen Doppelslogan in der Lobby.; stört: .ze-hand zeigt bei 390 px nur sechs vollständige Karten und 24 px der blauen Fünf. .ze-slots zeigt zunächst nur die erste Gruppe. → Die Karten liegen in zwei Reihen und sind alle ganz zu sehen. Die zweite Gruppe steht weiter unter der ersten.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Der Tastaturfokus ging auf gewählten Karten im vorhandenen Rahmen unter. → Weißer Rahmen mit dunklem Saum.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Skip-Bo

P3: Eigene Karten, Welten und klare Baureihen; offen sind Sichtbarkeit des Zielstapels und Kleinschrift.

Vorher (3.49.0):

- Hintergrund: Dunkles Blaugrau, zurückhaltend, ohne eigenen Ort.
- Spielfeld: Helle Baureihen mit nächster Zahl dominieren; der eigene Bereich mit Ziel ist halb vom Dock verdeckt.
- Oberfläche: Nächster Wert je Reihe sofort lesbar; Dockhinweis nennt die drei Quellen.
- Spielobjekte: Eigene Farbkarten, Joker mit Stern, gestrichelte Bauplätze, Zielstapel abgesetzt.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-T1, ART-T2b, ART-T4, ART-T5, ART-T6, ART-W0
- Erhalten: Kartenwelten ART-T1 bis T6 und ART-W0; ART-009 Werkbank und Stapelhöhe; Helle Baureihen mit nächster Zahl; Eigene Lobby mit Zahlenreihe 1 bis 12
- Schwächen: Eigener Zielstapel und Ablagen bei 1440 x 900 und am Handy angeschnitten; Schrift bis 8 Pixel am Handy, 9 Pixel am Desktop; Heller Baubereich und dunkler Rest wirken wie zwei Oberflächen
- Fehlt: Schlüsselmoment, wenn eine Reihe die 12 erreicht (EXP offen)
- Empfehlung: Abstände und Höhe der Baureihen straffen, damit der Zielstapel sichtbar wird (nur CSS); Fortschrittslinie je Reihe als zwölf Kerben zeichnen
- Neues Banner: Vier Kartentürme wachsen unterschiedlich hoch von 1 Richtung 12, am höchsten legt eine Hand die Sternkarte an.
- **Umgesetzt:** Vom eigenen Stapel auf vier gemeinsame Reihen aufbauen. Jede Reihe zeigt die nächste Zahl, der Zielstapel steht neben den Ablagen. Ort: Helles Papier auf dunkelblauer Unterlage mit einem schwach beleuchteten eigenen Bereich und goldener Trennlinie.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 43 von 60 (7 von 19 Kriterien nicht geprüft). Die Hand im Banner greift zum Stern auf dem höchsten Stapel. Im Spiel brauchen alle vier Reihen eine Eins. Die fünf eigenen Karten sind im Hochformat vollständig zu sehen.
- Danach behoben: feinschliff: stapelrennen.js:43 teilt den Lobbyspruch in zwei kurze Sätze. Die kleinen Indizes in .st-build-index konkurrieren mit der nächsten Zahl.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Der Tastaturfokus ging auf gewählten Karten im vorhandenen Rahmen unter. → Weißer Rahmen mit dunklem Saum.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Schwimmen

P1: Austauschbarer Verlauf, geplante Bistrowelt nicht gezeichnet, Leben und Klopfen ohne Bild.

Vorher (3.49.0):

- Hintergrund: Glatter Petrolverlauf; der geplante Bistrotisch aus dunklem Holz ist nur als Wort „Bistrotisch“ zu sehen.
- Spielfeld: Abgerundeter Kasten mit drei Mittelkarten im gestrichelten Ring; Grundaufbau wie Mogeln und Präsident.
- Oberfläche: Hinweis und drei Aktionen klar; der eigene Wert steht doppelt (Kapsel und Feld).
- Spielobjekte: Standardkarten; drei Leben als kleine graue Herzen.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Klare Dreierauslage in der Mitte; Eigener Wert groß mit Farbe; Aufgedeckter letzter Durchgang; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Hintergrund ohne Ort und Material, Tauschprobe nicht bestanden; Leben als winzige graue Herzen, obwohl sie das Spiel entscheiden; Klopfen hat kein Zeichen am Tisch
- Fehlt: Bistrotischplatte; Lebensmarken, etwa Bierdeckel oder Rettungsringe; Klopfzeichen
- Empfehlung: Runde Marmor- oder Holzplatte als SVG hinter die Mitte legen, Kasten entfernen; Leben als drei Rettungsringe zeichnen, verlorene als leerer Umriss; Doppelte Wertkapsel ausblenden (CSS)
- Neues Banner: Runder Bistrotisch von oben: drei offene Karten in der Mitte, eine klopfende Faust, daneben ein kleiner Rettungsring als letztes Leben.
- **Umgesetzt:** Eine oder drei Karten vom Badetuch tauschen. Die Tafel daneben rechnet den Wert der besten Farbe vor, Rettungsringe zählen Leben. Ort: Heller Holzsteg in türkisfarbenem Wasser mit kurzen Schatten unter den Pfosten und einer gestreiften Unterlage.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 55 von 65 (6 von 19 Kriterien nicht geprüft). Banner zeigt drei Herzen im Rettungsring. Auf dem Steg wechselt die Auslage von König, Dame und Bube auf Acht, König und Ass. Mobil rückt die Werttafel unter das Handtuch.
- Danach behoben: feinschliff: Auf .sw-stage schneidet eine blaue Holzfuge bei 390 px durch die Zugüberschrift.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Blackjack

P2: Aufbau mit Dealerachse stimmt; Tischrand, Chips und zwei sichtbare Fehler sind offen.

Vorher (3.49.0):

- Hintergrund: Grüner Verlauf ohne Tischkante oder Raum; der geplante Casinoraum fehlt.
- Spielfeld: Dealer als Halbbogen in der Mitte, Spielerfelder darunter als Kästen; der Bogen wirkt klein auf leerer Fläche.
- Oberfläche: Einsatzwahl in einem Schritt verständlich, große Knöpfe.
- Spielobjekte: Chipknöpfe sind nur umrandete Texte; Einsatz in der Hand als goldener Chip (älteres Bild).
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Dealerbogen und getrennte Hände; Schnelle Einsatzwahl; Kartenwert je Hand; Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Dealer zeigt „= wartet auf die Einsätze“, das Gleichheitszeichen ist dort falsch; Schlittentext überschneidet die goldene Bogenlinie; Kein Tischrand und keine Einsatzfelder, Fläche wirkt leer
- Fehlt: Halbrunder Tisch mit Rand und Einsatzkreisen; Chips je Wert; Kartenschlitten
- Empfehlung: Halbrunden Tisch mit Holz- und Polsterrand als SVG in den Hintergrund legen; Gleichheitszeichen nur bei Zahlenwerten zeigen; Schlittentext nach innen rücken; Einsatzknöpfe mit den vorhandenen SVG-Chips gestalten
- Neues Banner: Halbrunder grüner Tisch aus Spielersicht: Ass und König offen vor dem Einsatzkreis, gegenüber die halb verdeckte Dealerhand am Kartenschlitten.
- **Umgesetzt:** Einen Einsatz mit Chips aufbauen und die Hand gegen die Bank spielen. Die eigenen Einsatzknöpfe greifen die Marken der Sitzplätze auf. Ort: Grüner Halbkreis mit roter Polsterkante und goldener Naht. Die Chips werfen nach rechts unten kurze Schatten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 56 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner stehen Ass und König der Bank gegenüber. Die Mobilansicht zeigt alle vier Einsatzkreise und fünf Chipwerte. Auf dem Desktop folgen auf die Einsätze offene Hände und die verdeckte Bankkarte.
- Danach behoben: stört: Bei 390 px endet die erste Botmeldung .kp-act nach wenigen Buchstaben neben der Hilfe. Den Einsatz sieht man zusätzlich am Platz.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Mogeln

P2: Ansage und Urteil sind aus dem Spiel abgeleitet; Material und Abstand zu Präsident fehlen.

Vorher (3.49.0):

- Hintergrund: Bordeauxverlauf, fast gleich wie Präsident; keine Tischkante zu sehen.
- Spielfeld: Kasten mit angesagtem Wert und Behauptung; der verdeckte Stapel ist anfangs nur Text.
- Oberfläche: Zug sehr klar erklärt; Ansage steht groß im Zentrum.
- Spielobjekte: Standardkarten; Stapel mit Kartenrücken erst nach dem ersten Zug (älteres Bild).
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Große Ansage im Zentrum; Behauptungsfeld und Urteil mit Haken und Kreuz; Rote Aktion „Mogeln!“; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Mitte besteht aus drei Kästen im Kasten statt aus einem Stapel; Anzahl steht doppelt: „0 im Stapel“ und „0 verdeckt“; Verwechslung mit Präsident durch gleiche Farbe und gleichen Aufbau
- Fehlt: Verdeckter unordentlicher Kartenstapel mit Leerzustand; Tischkante aus Messing
- Empfehlung: Stapel als leicht verdrehte Rücken groß in die Mitte, bei 0 als Umriss; Lichtkegel auf die Mitte und dunkler Rand, damit der heimliche Tisch erkennbar wird; Doppelte Zählung ausblenden
- Neues Banner: Verdeckter Kartenhaufen im Lichtkegel, eine Hand legt eine Karte ab, in der anderen blitzt hinter dem Rücken eine ganz andere Karte auf.
- **Umgesetzt:** Die verlangte Ansage steht groß über dem verdeckten Stapel. Ein Zettel hält die letzte Behauptung fest, damit man widersprechen kann. Ort: Weinrotes Tuch mit heller Mitte, Taschenuhr am Rand, schrägem Notizzettel und dunkler Manschette.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Das Herz-Ass ragt am Bildrand aus dem Ärmel. Im Spiel wird aus dem leeren Kartenplatz ein verdeckter Haufen neben der letzten Ansage. Mobil überlagern sich die 13 Handkarten.
- Danach behoben: feinschliff: karten-stich.mjs:67 zeigt im 56-px-Ausschnitt das Ass sehr klein.; stört: mogeln.css:25 lässt bei 390 px je Ass nur 25 bis 26 px Trefferbreite. Teile der Farbsymbole liegen unter der Nachbarkarte.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Präsident

P1: Farblich und im Aufbau ein Zwilling von Mogeln; die Rangordnung als Spielidee ist nicht gestaltet.

Vorher (3.49.0):

- Hintergrund: Weinroter Verlauf; geplant war blaugrüner Filz mit Rangplaketten. Beides ist nicht zu sehen.
- Spielfeld: Großer Kasten mit fast leerer Mitte; Aufbau wie Schwimmen und Mogeln.
- Oberfläche: Verständlicher Hinweis im Dock; der Satz „Der Tisch ist frei“ steht zweimal untereinander.
- Spielobjekte: Standardkarten; Ränge nur als Text und Kapsel.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Kombination, freie Runde und offene Plätze getrennt; Spielbare Karten mit Goldrand; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Farbe und Aufbau verwechselbar mit Mogeln; Das Kernmotiv Rangordnung fehlt vollständig im Bild; Goldrand an allen 13 Karten hebt nichts mehr hervor
- Fehlt: Rangplaketten vom Präsidenten bis zum letzten Platz; Sitzordnung oder Rangleiste mit Symbolen
- Empfehlung: Hintergrund auf den geplanten blaugrünen Clubfilz umstellen; Rangplaketten als kleine SVG-Schilder an den Plätzen zeigen; Leere Mitte als Kartenumriss statt zweitem Textkasten
- Neues Banner: Vier Stühle in absteigender Größe um einen Clubtisch, vom Ledersessel bis zum Hocker, in der Mitte ein Paar Zweien auf einem Kartenstapel.
- **Umgesetzt:** Gleiche Werte zusammen ausspielen und den zuletzt gelegten Satz überbieten. Die Staffelung der freien Rangplätze legt die Reihenfolge fest. Ort: Blaugrüner Clubtisch mit Holzrahmen, Sesseln an den Ecken und vier unterschiedlich hohen Stufen. Helle Kanten liegen oben.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 49 von 65 (6 von 19 Kriterien nicht geprüft). Die Sitztreppe des Banners kehrt als Rangtreppe wieder. Eine ausliegende Neun ersetzt den freien Platz und höhere Handkarten werden markiert. Am Handy füllen vier Ränge eine Zeile.
- Danach behoben: feinschliff: karten-stich.mjs:83–86 lässt bei 56 px zwar die Stühle, aber kaum die Ränge der Karten erkennen.; stört: praesident.css:27 lässt von den beiden Dreien bei 390 px nur 25 und 26 px Trefferbreite.; stört: Langzeit-QA #20 (3.50.1): Der Tastaturfokus auf spielbaren Karten war nicht zu sehen. → Eigener Rahmen; spielbar, gewählt, Maus und Tastatur unterscheiden sich auch ohne Farbe.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Durak

P1: Gute Duellidee, aber leere dunkle Fläche, sehr kleine Mitte und sichtbarer Rahmenfehler.

Vorher (3.49.0):

- Hintergrund: Dunkelblauer Verlauf ohne Material; der vergrößerte Katalogfächer schimmert als Fleck durch.
- Spielfeld: Kleines Angriffsfeld in großer leerer Fläche; Trumpfzeile darüber als schmaler Streifen.
- Oberfläche: Klare Texte, wer wen angreift; Trumpfkarten in der Hand golden markiert.
- Spielobjekte: Rote und blaue Kartenränder für Angriff und Abwehr (im Code, blau im älteren Bild).
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Angriff rot und Abwehr blau, Karte schräg über Karte; Trumpfmarkierung in der Hand; Text „Anna greift Bot 1 an“; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Mitte zu klein, das Duell hat keine Bühne; Quadratischer Goldrahmen um die quer liegende Trumpfkarte passt nicht zur Karte; Stapel nur als Briefmarke, Trumpf liegt nicht darunter
- Fehlt: Angriffs- und Abwehrplätze als gezeichnete Paare; Größerer Nachziehstapel mit quer liegendem Trumpf
- Empfehlung: Sechs Paarplätze dezent auf das Tuch zeichnen, linke Kante rot, rechte blau; Rahmen an der Karte statt am gedrehten Kasten ansetzen; Stapel und Trumpf vergrößern und übereinander legen (CSS)
- Neues Banner: Eine Karte schlägt schräg auf eine andere, roter Schein auf der Angreiferseite, blauer auf der Abwehrseite, dahinter der quer liegende Trumpf.
- **Umgesetzt:** Angriffe und Antworten paarweise auf der Matte ablegen. Die querliegende Trumpfkarte bleibt neben den sechs Feldern sichtbar. Ort: Hölzerner Klapptisch im Zug mit rotem Polster, hellem Fenster über dem Tisch und Teeglas im Metallhalter.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 56 von 70 (5 von 19 Kriterien nicht geprüft). Die Karo-Sechs liegt im Banner auf dem Pik-König. Dieser trägt eine Bubenmütze. Die zweite Spielaufnahme zeigt eine Sechs im Angriffsfeld. Mobil wandert der Trumpf über die Matte.
- Danach behoben: fehler: karten-stich.mjs:99 verwendet beim Pik-König das Bild des Buben.; feinschliff: karten-stich.mjs:98 verdeckt im Quadrat die Farbe des Trumpfs weitgehend mit dem Stapel.; stört: 3.50.3: Die Angriffskarte lag über ihrem Knopf und nahm keinen Tipp an. → Der Knopf deckt jetzt das ganze Feld.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Omaha

P2: Solider Tisch, aber sichtbar hinter Hold'em und nur durch die Farbe eigenständig.

Vorher (3.49.0):

- Hintergrund: Derselbe dunkle Pokerraum wie Hold'em.
- Spielfeld: Gleicher Tisch in Blau, aber ohne Filzstruktur und ohne den überarbeiteten Holzrand von Hold'em.
- Oberfläche: Wie Hold'em: sehr klar; Einsatzgrenze als „Max (Pot)“.
- Spielobjekte: Ältere flache Chips statt der neuen Stapel; vier Karten im Fächer sind gut erkennbar.
- Bewegung: Eigene Omaha-Bewegung nicht belegt; Verhalten des gemeinsamen Poker-Moduls nicht geprüft.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Blaue Tischfarbe; Bewährte Sitz- und Aktionsaufteilung; Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Material eine Stufe unter Hold'em (Filz, Rand, Chips); Nur die Farbe unterscheidet beide Spiele; Der Kern „genau zwei aus der Hand“ ist nicht dargestellt
- Fehlt: Filzstruktur in Blau; Variantenzeichen „2 + 3“
- Empfehlung: Filz-, Rand- und Chipgestaltung aus ART-002 für Omaha freischalten; Auf dem Filz zwei markierte Handplätze plus drei Boardplätze als Linienzeichnung
- Neues Banner: Vier aufgefächerte Handkarten über blauem Filz, zwei davon herausgezogen und an drei Tischkarten angelegt.
- **Umgesetzt:** Vier eigene Karten und fünf Gemeinschaftsfelder trennen. Die vier Rücken neben fremden Sitzplätzen spiegeln die Größe der eigenen Hand. Ort: Blaues Tuch mit schmaler Holzleiste, Klaviertasten am Rand und schräg einfallendem Fensterlicht.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner ergänzen zwei Karten die Folge der drei Tischkarten, zwei bleiben in der Hand. Die Partie zeigt vier eigene Karten vor und nach dem Flop und den Pot über der Mitte.
- Danach behoben: feinschliff: Die .pot-box und die Betragsvorgaben übernehmen die kleine Beschriftung des Pokertischs. Bei 1440 px sind die Vorwahltasten 34 px hoch.; stört: Langzeit-QA #22 (3.50.3): Der Schatten der Spielerschilder fiel auf die äußeren Tischkarten, abgedunkelte rote Zahlen hatten 4,40 statt 4,5. → Tischkarten liegen über dem Schatten, dunklere Kartenfarben.
- Bewusst so belassen: nichts
- Noch offen: nichts

### 6 nimmt!

P2: Eigene Idee und eigenes Zeichen vorhanden; Kartenstufen, Platzformat und Material fehlen.

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf; das geplante dunkle Brett ist nur als Rahmen angedeutet.
- Spielfeld: Vier Bahnen mit Aufnahmeplatz „6!“ erklären die Regel direkt; leere Plätze sind flacher als die Karten.
- Oberfläche: Klarer Hinweis; Punktestand unter dem Feld klein und gedrängt.
- Spielobjekte: Eigener Hornochse auf den Karten, Zahlen groß, alle Karten gleich gestaltet.
- Bewegung: Im Code: Karten fallen ein (300 ms), genommene Reihe fliegt zum Spieler (450 ms). Nicht gesehen.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Vierbahniges Brett mit „6!“-Platz; Eigener Hornochsenkopf; Flug der genommenen Reihe
- Schwächen: Kartenplätze (40 Pixel hoch) passen nicht zum Kartenformat; Wertvolle Hornochsenkarten sehen aus wie harmlose; Punkteleiste klebt am Dock, Text 12 Pixel
- Fehlt: Holz- oder Weidemotiv für das Brett; Kartenstufen nach Hornochsen (1, 2, 3, 5, 7)
- Empfehlung: Leere Plätze im Kartenformat zeichnen; Kartenrand oder Kopfzahl nach Hornochsen abstufen, nicht nur über Farbe; Brett mit Holzmaserung und Zaunpfosten vor dem sechsten Platz
- Neues Banner: Fünf Karten stehen wie eine Herde in einer Reihe, vor dem Gatter am Ende drängt ein Hornochse als sechste Karte.
- **Umgesetzt:** Eine Karte verdeckt wählen und mit den Endwerten der vier Weidereihen vergleichen. Das rote Schild bezeichnet den sechsten Platz. Ort: Helle Weide mit grünem Hang, Zaunlatten und einem Ochsen am linken Rand. Die Schatten von Baum und Trog liegen rechts.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 54 von 65 (6 von 19 Kriterien nicht geprüft). Der Ochse schaut im Banner über fünf Karten. Nach der verdeckten Wahl erscheinen drei aufgedeckte Zahlen über den Reihen. Mobil bleiben alle Reihen und vier Punktestände im Blick.
- Danach behoben: stört: sechs-nimmt.css:33 setzt die Karten auf 44 px, die Überlappung lässt bei 390 px nur 34 px Trefferbreite.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Monopoly Deal

P1: Abgeschnittene Kartentexte, leere Kästen statt Spielwelt und keine umgesetzte Themenwelt.

Vorher (3.49.0):

- Hintergrund: Fast schwarzer Blauverlauf ohne Schreibtisch oder Material.
- Spielfeld: Gestapelte dunkle Kästen je Spieler mit viel Text; vierter Spieler vom Dock angeschnitten.
- Oberfläche: Hinweis klar; Bank hinter einem Aufklappdreieck, Leerzustände nur als Satz.
- Spielobjekte: Karten mit Farbstreifen, Text und Wert; keine Bilder, Aktionskarten sehen alle gleich aus.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W1
- Erhalten: Getrennte Zonen für Bank und Sätze; Farbstreifen der Grundstücksgruppen; 44-Pixel-Aktionen
- Schwächen: Kartentitel brechen mitten im Wort („Grundst-ücks“, „Bücherpl-atz“), unterste Zeile abgeschnitten; Schrift 9 Pixel, am Handy unter 8 Pixel; Spielfeld besteht am Anfang nur aus leeren Kästen
- Fehlt: Kartenbilder oder Zeichen je Aktion; Besitzmappen und Geldfach; Schreibtischfläche; Themenwelt (laut Architektur-Dokument noch offen)
- Empfehlung: Kartentitel kürzen oder kleiner Bindestrichsatz (hyphens), Karte breiter, Fußzeile sichtbar; Je Aktionskarte ein eigenes SVG-Zeichen; Drei Mappenreiter als Leerzustand statt „Noch keine Grundstücke“
- Neues Banner: Drei aufgefächerte Farbmappen mit Grundstückskarten auf einem Schreibtisch, eine Hand zieht heimlich eine Karte aus der mittleren Mappe.
- **Umgesetzt:** Grundstücke nach Farben in Mappen sammeln. Die eigene Auslage steht über den anderen und eine Geldkarte öffnet die Wahl für die Bank. Ort: Brauner Schreibtisch mit violetter Schreibunterlage, cremefarbenen Aktenreitern und von links oben beleuchteter Tasse.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 51 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt eine blaue Hauskarte neben zwei weiteren Farbreihen. Das Spiel hält je drei Felder frei. Der Dialog für die Geldkarte deckt die Mitte ab und zeigt die Einzahlungsoption.
- Danach behoben: stört: Die .md-table zeigt bei 390 px nur zwei von vier Mappen. In der .md-hand endet die vierte Karte am rechten Rand mitten in der Farbangabe.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Hearts

P2: Gute Grundfarbe und Siegel; Randfehler, verwaiste Karte und fehlendes Kernmotiv stören.

Vorher (3.49.0):

- Hintergrund: Dunkler Verlauf von Weinrot nach Grün, unruhige Mischung ohne klaren Raum.
- Spielfeld: Ovaler weinroter Tisch mit Siegel „3“, darunter Punktezettel; Aufbau wie Skat und Doppelkopf.
- Oberfläche: Weitergabe klar erklärt; Knopf weit rechts von der Hand.
- Spielobjekte: Standardkarten, Papierzettel für Punkte, Siegel für die Weitergabe.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Weitergabesiegel; Papierzettel für Strafpunkte; Weinroter Tisch; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Tischrand zeigt oben rechts und unten links sichtbare Bruchstellen (border: ridge bei großer Rundung); 13. Karte fällt am Desktop allein in eine zweite Zeile; Text sagt „Q = 13“, die Karte in der Hand zeigt „D“
- Fehlt: Zeichen für die Pik-Dame; Gebrochenes Herz als Zustand am Tisch
- Empfehlung: Rand statt „ridge“ mit einfarbigem Rahmen und inset-Schatten zeichnen, dann verschwinden die Bruchstellen; Kartenbreite am Desktop auf 54 Pixel, dann passen 13 Karten in eine Zeile; Herz im Tuch einsticken, das beim Brechen sichtbar aufreißt; Q durch D ersetzen
- Neues Banner: Die Pik-Dame liegt dunkel auf einem Stich voller Herzkarten, um den Tisch weichen drei Hände zurück.
- **Umgesetzt:** Drei Karten weitergeben und Strafpunkte vermeiden. Das Herz in der Mitte hält die Zahl der zu tauschenden Karten, darunter stehen die Punktestände. Ort: Runder Tisch mit weinrotem Tuch, Kerze, Glas, Rose und Fächer.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 45 von 60 (7 von 19 Kriterien nicht geprüft). Mehrere Hände greifen im Banner zur Pik-Dame. Beim Tausch zeigt das Siegel die Drei und die Bereitschaft von drei der vier Plätze. Zwei von vier Zetteln verschwinden mobil teilweise hinter der Hand.
- Danach behoben: fehler: hearts.css:4 überschreibt mit background am #kg-main den gezeichneten Ort in Lobby und Spiel.; stört: .hr-ledger zeigt bei 390 px die Werte von Bot 2 und 3 erst nach Scrollen. .kp-act endet mitten in der Tauschmeldung.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Five Card Draw

P2: Eigene Chips und Farbe, doch die Spielidee Tausch ist nicht zu sehen und der Rand ist fehlerhaft.

Vorher (3.49.0):

- Hintergrund: Brauner bis dunkelgrüner Verlauf; Saloon nur als Farbton.
- Spielfeld: Tisch mit dickem Kupferrand; Spieler als Kästen in einer Zeile oben, unten vom Dock angeschnitten.
- Oberfläche: Dock mit Karten und Aktionen klar; Knöpfe nicht auf einer Höhe.
- Spielobjekte: Eigene Chips je Wert; eigene fünf Karten groß.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Eigene Chipstapel nach Wert (auch von anderen Varianten genutzt); Showdown-Zettel; Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Tischrand zeigt oben rechts und unten links sichtbare Bruchstellen (border: ridge bei großer Rundung); Gegner nur als Textkästen ohne Karten; In der ersten Setzrunde steht „Side Pot 1: 100“ ohne All-in; Anzeige prüfen; „Eine Entscheidung mehr.“ ist ein Werbesatz
- Fehlt: Kartenrücken bei Gegnern; Ablageplatz für den Tausch
- Empfehlung: Rand statt „ridge“ mit einfarbigem Rahmen und inset-Schatten zeichnen, dann verschwinden die Bruchstellen; Fünf Kartenrücken je Gegner statt „5 Karten“; Tauschablage als gezeichnetes Feld auf dem Tisch; Bretterboden im Hintergrund
- Neues Banner: Fünf Karten in der Hand, zwei davon werden über den Tisch geschoben, zwei neue gleiten verdeckt entgegen.
- **Umgesetzt:** Die erste Wette auf die eigenen fünf Karten abgeben. Die fünf Rücken je Platz und eine gemeinsame Tauschablage grenzen das Spiel von Varianten mit Gemeinschaftskarten ab. Ort: Grüner Filz mit kantigem Holzrahmen auf Saloonbrettern. Hut, Seil und Laterne haben dunkle Schlagschatten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 42 von 60 (7 von 19 Kriterien nicht geprüft). Der Spieler im Banner hält drei Karten und greift zu verdeckten Karten. Im Spiel liegen vier Fünferreihen über Tauschplatz und Pot. Mobil bleiben die fünf eigenen Karten sichtbar.
- Danach behoben: stört: .fcd-seats nimmt bei 390 px den sichtbaren Tisch ein. Pot und Tauschablage in .fcd-middle stehen unterhalb des ersten Ausschnitts. Bei 360 px bleiben 33 % Spielfläche.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Omaha Hi/Lo

P2: Farbe eigenständig, die Teilung High/Low als Spielidee aber unsichtbar.

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner Verlauf ohne Raum.
- Spielfeld: Petrolfarbener Tisch mit mintgrünem Rand; Spielerkästen im Raster 3 + 1, unten Leerstelle.
- Oberfläche: Phase und Setzgrenze klar; helles Eingabefeld sticht heraus.
- Spielobjekte: Kartenrücken und Chips vorhanden, Karten sehr klein; Karten- und Tischform mit Short Deck geteilt.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Petrolfarbe mit hellem Rand; Getrennt ausgewiesene High- und Low-Anteile (laut Roadmap); Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Tischrand zeigt oben rechts und unten links sichtbare Bruchstellen (border: ridge bei großer Rundung); Zwei Gewinnhälften sind im Spielfeld nicht angelegt; Vierter Platz allein in zweiter Reihe; „Raise“ und „Pot“ neben „Erhöhen auf“, Sprache gemischt
- Fehlt: Geteilter Pot mit High- und Low-Seite
- Empfehlung: Rand statt „ridge“ mit einfarbigem Rahmen und inset-Schatten zeichnen, dann verschwinden die Bruchstellen; Potfeld in obere und untere Hälfte teilen, mit Pfeil und Beschriftung; Bei vier Spielern Raster 2 x 2 oder 4 Spalten setzen (CSS)
- Neues Banner: Ein Chipberg in zwei Hälften geteilt: oben hohe Bildkarten im Licht, unten kleine Zahlenkarten im Schatten.
- **Umgesetzt:** Eine Wette auf die hohe und die niedrige Hand abwägen. Eine Messingleiste trennt die beiden Bereiche und hält die Potsumme zwischen ihnen. Ort: Zweifarbiger türkiser Tisch auf hellem Fliesenboden mit Pflanzen. Schräges Fensterlicht wirft lange Schatten über die Fliesen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 45 von 60 (7 von 19 Kriterien nicht geprüft). Die Teilung zwischen hohen und niedrigen Karten im Banner kehrt im Tisch wieder. Am Handy steht der Pot zwischen High und Low und alle vier eigenen Karten sind sichtbar.
- Danach behoben: feinschliff: karten-poker.mjs:39–42 schneidet bei 56 px die äußeren Karten ab. Die Chipstapel dominieren die Teilung.; stört: .pw-table zeigt bei 390 px von beiden unteren Plätzen nur die Namen. Die Einsätze dieser Plätze liegen unter dem Rand des ersten Ausschnitts.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Short Deck Poker

P2: Eigene Farbe, sonst Kopie des Hi/Lo-Aufbaus; verdeckter vierter Platz und fehlendes Kernmotiv.

Vorher (3.49.0):

- Hintergrund: Dunkler Verlauf mit rötlichem Schimmer.
- Spielfeld: Rubinroter eckiger Tisch, gleiche Bauteile wie Omaha Hi/Lo; vierter Platz vom Dock angeschnitten.
- Oberfläche: Ante und Rangfolge „3 > Straße“ in einer Zeile, für Einsteiger knapp.
- Spielobjekte: Potfeld als Ellipse; kleine Kartenrücken, Chips wie die Schwesterspiele.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Rubinrote Tischfarbe; Hinweis auf 36 Karten und geänderte Rangfolge; Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Vierter Spieler und untere Tischkante sind am Desktop verdeckt; Drillinge/Straße-Hinweis kryptisch („3 > Straße“); Aufbau eins zu eins wie Omaha Hi/Lo; Pot steht doppelt: 40 und Hauptpot 40
- Fehlt: Zeichen für das 36er-Blatt (Werte 2 bis 5 entfernt)
- Empfehlung: Leerraum über dem Pot kürzen und Raster auf vier Spalten, dann ist alles sichtbar; Kleine Rangleiste 6 bis A mit durchgestrichenen 2 bis 5 am Tischrand; Einzelnen Hauptpot ausblenden
- Neues Banner: Ein schlanker Kartenstapel, aus dem die Karten 2 bis 5 zur Seite gefegt sind, davor ein Full House auf rubinrotem Filz mit Flush darüber.
- **Umgesetzt:** Mit dem kurzen Blatt setzen. Die abgedunkelten niedrigen Ränge und die helle Sechs markieren die Grenze zum spielbaren Blatt. Ort: Bordeauxroter Tisch mit heller Metallkante im violetten Musikzimmer. Ein diagonaler Reflex liegt auf dem Tisch neben dem Plattenspieler.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 46 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner fallen die niedrigen Karten über die Tischkante. Die Sechs bleibt oben. Am Desktop zeigt die Rangfolge im Spiel dieselbe Grenze. Mobil bleiben nur die oberen zwei Plätze vollständig sichtbar.
- Danach behoben: stört: .pw-ranks mit den ausgeschlossenen Werten liegt im Hochformat bei 390 px unter der zweiten Reihe der Plätze und braucht Scrollen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Seven Card Stud

P2: Eigene Idee mit offenen Zetteln, aber unlesbare Minikarten und undeutliches Material.

Vorher (3.49.0):

- Hintergrund: Dunkler Verlauf in Braun und Grün.
- Spielfeld: Tisch mit feinen Längsstreifen wie Leder; helle Zettel je Spieler, Raster 3 + 1.
- Oberfläche: Eigene Karten mit „verdeckt“ und „offen“ beschriftet, das hilft; Schrift dort nur 10 Pixel.
- Spielobjekte: Offene Karten je Gegner sichtbar, aber sehr klein.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Helle Zettel mit offenen Karten; Beschriftung verdeckt/offen; Ledertisch; Wählbare Kartenwelten ART-W4: Saloon, Dampf & Messing, Neon-Arcade, Schatten über Neuengland
- Schwächen: Auf den kleinen offenen Karten überlagern sich Wert und Farbe am Desktop; Tisch wirkt matschig grau, Leder kaum erkennbar; Eigene Auslage steht doppelt (Tisch und Dock)
- Fehlt: Lederstruktur mit Naht; Sieben feste Kartenplätze je Spieler
- Empfehlung: Farbsymbol auf Minikarten kleiner und tiefer setzen, Karte auf 40 x 56 Pixel; Sieben Plätze als Umriss zeigen, offene erhöht; Lederton wärmer, Naht als gestrichelte Linie
- Neues Banner: Sieben Karten in einer Reihe auf Leder: zwei verdeckt, vier offen, die siebte wird am Rand angehoben.
- **Umgesetzt:** Offene Karten der anderen mit den eigenen verdeckten vergleichen. Sieben Plätze pro Reihe und die Wörter offen und verdeckt unter der Hand erklären die Reihenfolge. Ort: Braunes Leder mit heller Steppnaht auf einem grünen Teppich. Licht von links oben trifft den Globus und die Bücher am Rand.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 46 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner wird die siebte Karte angehoben. Die Partie beginnt je Platz mit zwei Rücken und einer offenen Karte. Das eigene Ass ist im Hochformat ausdrücklich als offen markiert.
- Danach behoben: stört: .pw-seats zeigt bei 390 px nur zwei vollständige Reihen. Für die offenen Karten von Bot 2 und 3 muss man vor der Wette scrollen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Exploding-Deck

P1: Eigene Hand verdeckt und Standardgrün statt Werkstatt; Thema sonst gut angelegt.

Vorher (3.49.0):

- Hintergrund: Allgemeiner grüner Kartentisch-Verlauf; der geplante dunkle Arbeitstisch ist nicht zu sehen.
- Spielfeld: Zwei dunkle Kästen; oben Stapel und leere Ablage mit viel Leerraum, unten die Hand.
- Oberfläche: Aktionen klar, doch die eigenen Karten sind am Desktop und Handy fast ganz verdeckt.
- Spielobjekte: Gelungener Warnstreifenstapel und eigene Kartenzeichen (Schloss, Zahnrad, Uhr).
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Warnstreifenstapel mit Restzahl; Eigene Werkstattkarten und Zeichen; Bastelwerkstatt als Thema in Lobby und Spiel
- Schwächen: Eigene Hand bei 1440 x 900 nur als oberer Rand sichtbar, am Handy nur zwei Kartenköpfe; Grüner Hintergrund widerspricht der Werkstatt; Kartentext 10 Pixel, am Handy 9 Pixel; leere Ablage nur als Strich
- Fehlt: Werkbankfläche; Knallmoment beim Ziehen der Gefahr; Leerzustand für die Ablage
- Empfehlung: .kg-main wie bei den anderen Spielen mit eigener dunkler Werkbank belegen; Kopf und Stapelbereich verkleinern, damit die Hand ganz sichtbar ist (CSS); Ablage als gezeichnete Holzkiste
- Neues Banner: Werkbank mit Kartenstapel in Warnstreifen, aus dem eine Karte mit brennender Lunte gezogen wird, daneben Zange und Sicherungsschloss.
- **Umgesetzt:** Werkzeugkarten auswählen oder vom gestreiften Stapel ziehen. Eine Sicherung und andere Werkzeuge zeigen jeweils ein Zeichen und den konkreten Effekt. Ort: Hölzerne Werkbank mit blauem Lochblech, Ablagefach und gelbschwarzen Warnstreifen. Die Werkzeuge werfen kurze, harte Schatten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 47 von 60 (7 von 19 Kriterien nicht geprüft). Die brennende Zündschnur im Banner steht direkt über der Kiste. Im Spiel sind noch 27 Karten im Stapel und sieben im eigenen Fach. Das Handy zeigt zunächst zwei vollständige Werkzeuge.
- Danach behoben: stört: exploding-deck.css:46 lässt die dritte Werkzeugbeschreibung bei 390 px am rechten Rand unvollständig stehen. Die übrigen Karten liegen im horizontalen Scrollbereich.
- Bewusst so belassen: feinschliff: .eb-controls zeigt den Zughinweis in einer Versalzeile. → Kurze Zuganzeige, bleibt als Signal in Großbuchstaben.
- Noch offen: nichts

### Skat

P3: Erkennbare Stammtischwelt mit Reizblock; zwei klare CSS-Mängel und etwas Raum fehlen.

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner Verlauf; Gute Stube durch Schild angedeutet, Raum selbst leer.
- Spielfeld: Ovaler Filz mit Reizblock als Blickfang, darunter drei Papierzettel mit Sitzrolle.
- Oberfläche: Frage und Antwort eindeutig; das Gebot steht mehrfach auf dem Bildschirm.
- Spielobjekte: Stammtischschild, Papierblock mit Bleistift, verdeckter Skat als eigene Ablage (Code).
- Bewegung: EXP-086 im Code: Klopfen, Reizkratzen, Stich zum Gewinner, Grand Hand. Nicht gesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: ART-W4
- Erhalten: Reizblock mit Bleistift; Stammtischschild; EXP-086 Gute Stube; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Hand beim Reizen grau (55 Prozent Deckkraft), obwohl man sie genau dann beurteilt; Tischrand zeigt oben rechts und unten links sichtbare Bruchstellen (border: ridge bei großer Rundung); Gemeinsamer Aufbau mit Doppelkopf und Hearts
- Fehlt: Holz der Eckbank oder Bierdeckel am Rand
- Empfehlung: Handkarten in der Reizphase nicht abdunkeln (nur CSS); Rand statt „ridge“ mit einfarbigem Rahmen und inset-Schatten zeichnen, dann verschwinden die Bruchstellen; Bierdeckel und Holzkante am Tischrand ergänzen
- Neues Banner: Reizblock mit Bleistift neben zwei verdeckt liegenden Skatkarten, eine Hand klopft mit einem Buben auf den Tisch.
- **Umgesetzt:** Beim Reizen das aktuelle Gebot halten oder passen. Das Gebot landet auf einer Notiz, nach dem Passen tritt der verdeckte Skat an ihre Stelle. Ort: Wirtshaustisch mit grüner Decke, Bierkrug, Nüssen, Spielkarte und Bierdeckel am Rand.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 49 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt das Gebot 18 zwischen Bier und Karten. Auf dem Desktop steht die 18 auf dem Block, auf dem Handy nach dem Passen der verdeckte Skat. Die erste Zettelreihe bleibt nur teilweise sichtbar.
- Danach behoben: fehler: skat.css:5 überschreibt mit background am #kg-main den gezeichneten Ort in Lobby und Spiel.; stört: .sk-ledger lässt nach dem Passen auf 390 px nur Teile der ersten beiden Zettel über der Hand stehen. Die restlichen Werte brauchen Scrollen.; Stammtischschild am Handy wieder sichtbar, kleiner als am Computer.; stört: 3.50.3: Gewählte Farbe unter der Maus 1,39. → „gewählt“ gilt auch unter der Maus.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Doppelkopf

P2: Eigene Welt erst spät sichtbar; Startansicht gleicht Skat in Rot und dunkelt die Hand ab.

Vorher (3.49.0):

- Hintergrund: Braunroter Verlauf mit grünem Rand, ohne Vereinsheim.
- Spielfeld: Ovaler Tisch mit vier kleinen Namensfeldern, darunter Zettel; Aufbau wie Skat.
- Oberfläche: Lange Frage gut lesbar; die eigene Partei steht dreimal; Solo-Auswahl ist ein Standardfeld.
- Spielobjekte: Zettel mit Sitzrolle; Aufsteller, Rundenzettel und Fuchs erst später im Spiel (Code).
- Bewegung: EXP-087 im Code: Aufsteller drehen, Fuchs-Plakette, „Doko!“. Nicht gesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: ART-W4
- Erhalten: Aufsteller für Re und Kontra, Fuchs-Plakette, Rundenzettel (EXP-087); Eigene Partei nur in eigener Ansicht; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Zum Spielbeginn ist von der Vereinsheimwelt nichts zu sehen; Hand beim Ansagen grau abgedunkelt; Tischrand zeigt oben rechts und unten links sichtbare Bruchstellen (border: ridge bei großer Rundung); Schloss als farbiges Emoji neben sonst gezeichneten Zeichen
- Fehlt: Vereinsheim-Requisiten schon in der Ansagephase; Eigenes Schloss-Zeichen
- Empfehlung: Rundenzettel oder Wimpel schon in der Vorbehaltsphase einblenden; Handkarten in der Ansagephase nicht abdunkeln; Rand statt „ridge“ mit einfarbigem Rahmen und inset-Schatten zeichnen, dann verschwinden die Bruchstellen; Auswahlfeld in Tischfarben gestalten
- Neues Banner: Zwei gleiche Kreuz-Damen liegen einander gegenüber auf dem Tisch, zwischen ihnen ein Karo-Ass mit Fuchsplakette.
- **Umgesetzt:** Gesund oder Vorbehalt melden. Vier Ansagezettel ordnen die Meldungen den Plätzen zu, während die eigene Partei neben dem Schloss steht. Ort: Holztisch mit rotem Läufer und Spitzenkante, Wimpel, Pokal, Brezel und Sternkarte.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Der Fuchs trägt im Banner ein Karo-Ass zwischen den beiden Kreuz-Damen. Im Spiel wandert der grüne Rand nach Annas Meldung zum nächsten Platz. Die Punkte stehen mobil unter den Ansagen.
- Danach behoben: fehler: doppelkopf.css:5 überschreibt mit background am #kg-main den gezeichneten Ort in Lobby und Spiel.; stört: Die .dk-reserve zeigt bei 390 px alle vier Namen ein zweites Mal. Von .dk-ledger ist vor dem Scrollen nur die Oberkante zu sehen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Stichmeister

P1: Kein eigener Hintergrund, schmale Kastensäule und angeschnittene Wertung; beschriebene Papierwelt fehlt.

Vorher (3.49.0):

- Hintergrund: Allgemeiner grüner Kartenverlauf der Seite, keine eigene Fläche.
- Spielfeld: Schmale blaue Säule von rund 410 Pixeln; Ränder links und rechts leer, Ergebnisfelder angeschnitten.
- Oberfläche: Frage „Wie viele holst du?“ und Zahlenwahl sehr klar.
- Spielobjekte: Trumpfkarte winzig neben Text; Wertung als dunkle Kästen statt Papierbogen.
- Bewegung: Im Spielordner keine eigene Animation gefunden; gemeinsame Bewegung nicht geprüft (nur Standbilder).
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W4
- Erhalten: Klare Leitfrage und Ansagewahl; Trumpf dauerhaft sichtbar; Wählbare Kartenwelten ART-W4: Baker Street, Runen & Nordlicht, Tafelrunde, Saloon
- Schwächen: Blaue Säule passt nicht zum grünen Hintergrund und nutzt am Desktop kaum Breite; Papierwertung aus der Beschreibung ist nicht zu sehen; Punktekästen am unteren Rand angeschnitten; Trumpfkarte klebt am Doppelpunkt
- Fehlt: Kartentuch mit Messingkante; Papierbogen für Ansagen; Ansagemarken
- Empfehlung: .sm-world am Desktop auf etwa 900 Pixel verbreitern, Wertung einzeilig; Eigenen Hintergrund für .kg-main setzen: blaues Tuch mit Messingkante; Wertung als heller Papierbogen mit Strichliste Ansage/Stiche
- Neues Banner: Ansagezettel mit handgemalten Strichen, daneben genau drei eingesammelte Stiche als kleine Päckchen und eine aufgedeckte Trumpfkarte.
- **Umgesetzt:** Die eigene Stichzahl vorhersagen und mit der tatsächlichen Zahl vergleichen. Trumpf links und ein gemeinsamer Zettel rechts rahmen den Stich ein. Ort: Blauer Rundtisch mit goldener Kante, Papier, Tintenfass und Füller. Das Papier wirft einen harten Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 51 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner zeigen zwei Finger die Ansage neben der Strichliste. Das Handy stapelt alle vier Zeilen des Zettels unter dem Trumpf. Null und Eins stehen als Auswahl neben der einzigen Handkarte.
- Danach behoben: feinschliff: stichmeister.js:10 verwendet mit „Eine Ansage. Ein guter Plan.“ einen Doppelslogan. Der .sm-kicker nennt nur „Kartentisch“.
- Bewusst so belassen: nichts
- Noch offen: nichts

## Würfel (13)

| Spiel | VIS | Priorität | Paket | Banner vorher | SVQS-Schätzung | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| Mäxchen (`maexchen`) | VIS-005 | P2 | DESIGN-R03 | generisch | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schocken (`schocken`) | VIS-006 | P2 | DESIGN-R03 | generisch | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Kniffel (`kniffel`) | VIS-012 | P3 | DESIGN-R03 | gut | 52 (2 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Shut the Box (`shutthebox`) | VIS-015 | P3 | DESIGN-R03 | erkennbar | 54 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Zehntausend (`zehntausend`) | VIS-016 | P1 | DESIGN-R03 | generisch | 38 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Würfelpoker (`wuerfelpoker`) | VIS-025 | P2 | DESIGN-R03 | generisch | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Lügenwürfel (`luegenwuerfel`) | VIS-026 | P2 | DESIGN-R03 | erkennbar | 46 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Chicago (`chicago`) | VIS-027 | P2 | DESIGN-R03 | generisch | 48 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Würfelduell (`wuerfelduell`) | VIS-049 | P1 | DESIGN-R03 | generisch | 34 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Risiko-Würfeln (`risiko-wuerfeln`) | VIS-055 | P1 | DESIGN-R03 | generisch | 34 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Würfeljagd (`wuerfeljagd`) | VIS-056 | P1 | DESIGN-R03 | generisch | 36 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Monsterwürfel (`monsterwuerfel`) | VIS-057 | P1 | DESIGN-R03 | generisch | 34 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Würfel-Auktion (`wuerfel-auktion`) | VIS-084 | P1 | DESIGN-R03 | generisch | 34 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |

### Mäxchen

P2: Eigener Becher und klare Zonen, aber austauschbarer Raum und unfertige Details

Vorher (3.49.0):

- Hintergrund: Rotbrauner CSS-Verlauf mit feinem Punktraster und gestricheltem Tischoval. Kein Holz, kein Tresen zu sehen
- Spielfeld: Dunkle Bühne mit Kasten im Kasten; Becher und zwei leere Würfelplätze in der Mitte
- Oberfläche: Kicker „Kneipentisch“, Serifentitel, zwei Status-Chips. Gleicher Aufbau wie Schocken, Zehntausend und Lügenwürfel
- Spielobjekte: Gezeichneter Lederbecher mit Nähten ist das beste Objekt; Würfelplätze sind nur graugrüne Quadrate
- Bewegung: Im CSS belegt: mx-lift (Becher heben) und mx-verdict (Urteil). Ablauf nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Lederbecher und die Bewegung zum Anheben; Getrennte Zonen für öffentliche Ansage und private Einsicht; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Der gekippte Becher stößt an die Überschrift „Würfeln und ansagen“; Leere Box „Rangliste der Würfe“ steht links ohne Gegenstück; Das kleine Symbol im Chip „Becher zu“ ist nicht als Becher erkennbar
- Fehlt: Tischfläche aus Kneipenholz; Würfelmatte oder Untersetzer unter dem Becher; Kleines Becher-Symbol als SVG
- Empfehlung: Holzplatte mit nassem Glasrand als SVG hinter die Bühne legen; Becher 16 px tiefer setzen und auf eine Lederscheibe stellen; Emoji im Chip durch eigenes Becher-SVG ersetzen
- Neues Banner: Lederbecher wird einen Spalt angehoben, darunter liegen eine 2 und eine 1, der Rest bleibt im Schatten
- **Umgesetzt:** Den eigenen Wurf unter dem Becher prüfen und anschließend eine Zahl ansagen. Ort: Warmes Holz vor dem Flaschenregal. Die Naht im Leder und der Schatten des Bechers machen seine Lage deutlich.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 59 von 70 (5 von 19 Kriterien nicht geprüft). Bei der Hand über dem Becher sind Zwei und Eins zu sehen. Nach dem Wurf stehen zwei Würfel in den Mulden und die 32 ist in der Ansage markiert.
- Danach behoben: feinschliff: .lives zeigt die Herzen nur mit 13 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Schocken

P2: Deckel sind ein eigenes Motiv, die Umgebung bleibt austauschbar

Vorher (3.49.0):

- Hintergrund: Graubrauner CSS-Verlauf mit Punktraster und Tischoval; das geplante patinierte Holz ist nicht zu erkennen
- Spielfeld: Flache braune Karte mit Deckelstapel links und kleiner dunkler Schale; viel leere Fläche ringsum
- Oberfläche: Kicker „Kneipentisch“ und Titel wie bei Mäxchen; Zahl der Deckel steht doppelt (Chip und Stapel)
- Spielobjekte: Deckelstapel mit rotem Ring ist eigen und lesbar; auch an den Plätzen als kleines Zeichen genutzt
- Bewegung: Im CSS nur Übergänge, keine @keyframes; Ablauf nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Bierdeckel-Stapel mit Restzahl; Deckelzähler an jedem Platz; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Bühne wirkt leer, Stapel und Schale stehen ohne gemeinsame Achse; Kicker und Aufbau gleichen Mäxchen; Vor dem ersten Wurf zeigt die Schale nur Text
- Fehlt: Holztisch-Kachel; Würfelschale mit Rand; Halbzeit-Deckel als eigenes Objekt
- Empfehlung: Dielenmaserung als SVG-Kachel auf den Tisch legen; Schale als runde Filzschale zeichnen und auf Höhe des Stapels ausrichten; Drei leere Würfelplätze in der Schale zeigen
- Neues Banner: Turm aus Bierdeckeln auf Holz, davor drei Würfel mit 1, 1, 1; ein Deckel rutscht vom Stapel
- **Umgesetzt:** Deckel und Würfe auf einer Unterlage zusammenzählen. Der erste Wurf begrenzt die weiteren Versuche. Ort: Helles Wirtshaus mit türkisfarbener Vertäfelung, Holzbohlen und grüner Einlage im rot geränderten Tablett. Die Deckel werfen Schatten nach rechts.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 70 (5 von 19 Kriterien nicht geprüft). Drei Einsen liegen vor dem Deckelstapel. Im Spiel werden 13 Deckel und nach dem Wurf 6‑6‑5 getrennt angezeigt. Am Handy steht der Stapel über dem Fach.
- Danach behoben: feinschliff: .kp-txt in der schmalen Spielerleiste hat kleinere Schrift als die Anzeige im Wurffach.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Kniffel

P3: Material, 3D und Blatt sind eigen und hochwertig, offen sind Details

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner Verlauf; fast die ganze Fläche nehmen Tablett und Punkteblatt ein
- Spielfeld: Filztablett mit Kupferrand über einem hellen Papierblatt; die eigene Spalte ist gelb hinterlegt
- Oberfläche: Klare Reihenfolge: Wurf, Knopf, Blatt. Knopf „Würfeln“ liegt im Tablett, die untere Leiste zeigt nur „Würfle“
- Spielobjekte: Papierblatt mit Bonuszeile und Restwert ist stark; Würfel vor dem Wurf sind leere weiße Quadrate
- Bewegung: 3D-Wurf im Tablett laut Code und Verlauf (tray-3d.js, 3.33/3.34); nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: 3D-Würfel und Schalter „3D“; Papier-Punkteblatt mit Bonuszähler und Dreifach-Variante; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Heller Streifen rechts neben der Tabelle wirkt wie ein Ausrichtungsfehler; 2D-Würfel sitzen im Tablett zu hoch; Untere Kategorien liegen bei 1440x900 unter der Leiste
- Fehlt: Leinen- oder Holzkachel für den Tisch; Bleistift als Zeichen für eintragbare Felder
- Empfehlung: Kopfzeile bis zum rechten Blattrand ziehen; Würfel im Tablett senkrecht mittig setzen; Tisch außerhalb des Bretts mit ruhiger Holzkachel füllen
- Neues Banner: Fünf gleiche Würfel rollen im Filztablett aus, daneben Papierblatt und Bleistift
- **Umgesetzt:** Erst fünf Würfel prüfen, dann eine Wertung in der hervorgehobenen Spalte eintragen. Ort: Dunkelgrüner Filz mit hellem Papierbogen und beleuchteter Würfelschale über der Tabelle.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 54 von 70 (5 von 19 Kriterien nicht geprüft). Dem Becher mit fünf Würfeln folgt das leere Fünferfach. Nach dem Wurf erscheinen mögliche Werte in der eigenen Spalte. Unten reicht der Bogen über das Sichtfenster hinaus.
- Danach behoben: feinschliff: kniffel.css:22 setzt Erläuterungen im Bogen auf 11 px.; stört: 3.50.3: Gestrichenes Feld „0“ 4,46. → Dunklere Schrift.
- Bewusst so belassen: stört: .kn-sheet erfordert am Handy Scrollen zu den unteren Wertungen. Die Leiste bleibt davor sichtbar. → 13 Wertungen passen neben der Aktionsleiste nicht auf 844 px. Der Bogen beginnt jetzt ohne eigene Überschrift und zeigt dadurch mehr Zeilen.
- Noch offen: nichts

### Shut the Box

P3: Eigenes, stimmiges Spielobjekt; Tisch und Wurffläche sind Details

Vorher (3.49.0):

- Hintergrund: Grüner Verlauf mit bräunlichem Licht links oben; ruhig, aber ohne sichtbares Material
- Spielfeld: Holzbox mit echter Maserung (Wood051), Messingscharnier und neun hellen Klappen als klarer Mittelpunkt
- Oberfläche: Titel „Box von Anna“, Zustand je Klappe als Wort, Rundentabelle darunter
- Spielobjekte: Klappen 1 bis 9 mit Kante und Zustand; Mini-Klappen an jedem Platz zeigen den Stand der anderen
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Holztextur Wood051 und Scharnierleiste; Mini-Klappenreihe an jedem Platz; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Rundentabelle ist schmaler als die Box und endet ohne Bezug; In der Box fehlt eine sichtbare Wurffläche; Mini-Klappen haben nur 9 px Schrift
- Fehlt: Filzboden in der Box als Wurffläche; Tischkachel
- Empfehlung: Filzeinlage unter den Klappen einsetzen, dort liegen die Würfel; Tabelle auf Boxbreite ziehen; Geschlossene Klappen per CSS-Drehung sichtbar umlegen
- Neues Banner: Holzbox schräg von vorn, einige Klappen umgelegt, eine Klappe gerade im Fallen, zwei Würfel im Filz
- **Umgesetzt:** Passende Klappen zur Summe des Wurfs schließen und die Restwerte unten vergleichen. Ort: Grüner Tisch mit seitlich beleuchtetem Holzkasten, dunklem Wurffach und hellem Rundenzettel. Kaffee und Brille liegen außerhalb des Kastens.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 64 von 75 (4 von 19 Kriterien nicht geprüft). Im Banner kippt die Acht bei Sechs und Zwei. Im Spiel unterscheiden sich offene, gewählte und geschlossene Klappen. Die englische Ergebnisansicht zeigt die Summe über dem Kasten.
- Danach behoben: feinschliff: shutthebox.css:13 setzt den Zustand der Klappen auf 13 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Zehntausend

P1: Farbwelt passt nicht zusammen, kein Objekt zu sehen, sichtbare Lücke in der Karte

Vorher (3.49.0):

- Hintergrund: Weinroter Verlauf mit Punktraster; geplant war eine moosgrüne Matte mit Holzrand
- Spielfeld: Violette Karte auf rotem Grund; Risikozone gestrichelt, darin nur eine Zahl und Text
- Oberfläche: Drei Chips, Zugzone und Rangliste. Emoji für Schloss und Ziel, Titel wie bei den Nachbarspielen
- Spielobjekte: Vor dem Wurf sind keine Würfel zu sehen, nur „6 Würfel bereit“; Fortschrittsbalken sind Standard
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Trennung von riskierten und gesicherten Punkten; Fortschritt aller Spieler bis 10.000; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Inhalt ist auf 560 px begrenzt, rechts bleibt in der Karte ein leerer Streifen; Violett auf Weinrot ergibt keine gemeinsame Materialwelt; Kein Spielobjekt im Startzustand
- Fehlt: Würfelmatte; Sechs liegende Würfel als Ruhezustand; Zählbrett für den Weg bis 10.000
- Empfehlung: Zugzone und Rangliste auf volle Kartenbreite ziehen; Karte in Moosgrün mit Holzrand umfärben wie im Plan VIS-016; Sechs matte Würfelumrisse vor dem Wurf zeigen
- Neues Banner: Sechs Würfel, drei Einsen herausgelegt, dahinter ein Holz-Zählbrett mit Steckstift kurz vor dem Ziel
- **Umgesetzt:** Sechs Würfel auf dem Wurfbrett auswählen und riskierte von gesicherten Punkten unterscheiden. Ort: Holzdeck mit aufgewickeltem Seil, Kompass und Schatzkarte. Der gerahmte petrolfarbene Filz bleibt gleichmäßig dunkel.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 55 von 70 (5 von 19 Kriterien nicht geprüft). Drei Einsen sind vorn in der Kiste aufgereiht. Nach dem Wurf erscheinen sechs Würfel über den Fortschrittsbalken. Am Handy rücken die Punkte unter die Überschrift.
- Danach behoben: feinschliff: zehntausend.css:22 zeigt Gruppenwerte mit 13 px.; stört: Langzeit-QA #20 (3.50.1): „Auswahl punktet nicht ganz“ und „Niete“ hatten auf dem Tuch 3,62 statt 4,5 Kontrast. → 4,83.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Würfelpoker

P2: Klare Ablage und eigene Farbe, aber leer und ohne Pokerbezug

Vorher (3.49.0):

- Hintergrund: Nachtblauer Verlauf; über der Karte ragt ein abgeschnittenes Würfel-Wasserzeichen heraus
- Spielfeld: Blaue Ablage mit fünf Plätzen links, rechts eine fast leere Ergebnisspalte
- Oberfläche: Titel „Du bist am Wurf“, Wurfzähler; der Hinweis „übrig“ wiederholt dieselbe Angabe
- Spielobjekte: Fünf leere weiße Quadrate vor dem Wurf; Handname steht als Text darunter
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Nachtblaue Ablage mit fünf festen Plätzen; Beschriftung „behalten“ und Handname; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Wasserzeichen wird von der Karte angeschnitten und wirkt wie ein Fehler; Rechte Hälfte der Karte ist leer; Leere Würfel sehen wie Platzhalter aus
- Fehlt: Bild- oder Zeichenleiste der Pokerhände; Ablage mit vertieften Würfelplätzen
- Empfehlung: Wasserzeichen in diesem Spiel ausblenden; Rechts eine kleine Rangfolge der Hände aus Würfel-SVGs zeigen; Leere Plätze als Vertiefung statt als weiße Würfel zeichnen
- Neues Banner: Fünf Würfel als Full House aufgefächert wie eine Kartenhand, darunter drei Kreidestriche
- **Umgesetzt:** Den Wurf direkt mit den möglichen Händen vergleichen und passende Würfel halten. Ort: Blauer Spieltisch mit goldenen Einfassungen und unterschiedlich hohen Chipstapeln. Auf der dunklen Fläche heben sich die hellen Würfel ab.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 58 von 70 (5 von 19 Kriterien nicht geprüft). Der Fächer zeigt drei Fünfen und zwei Zweien. Nach dem Wurf ist eine Fünf zum Behalten markiert. Der Vierling steht unter dem Wurf und die Rangliste mobil darunter.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: .wp-rang zeigt die fünf Augenbilder je Hand auf kleinem Raum. → Die Rangliste ist eine Nachschlagehilfe mit 15 px Schrift und passt vollständig neben den Wurf.
- Noch offen: nichts

### Lügenwürfel

P2: Bedienung und Zonen sind gut, der Becher und ein passender Tisch fehlen

Vorher (3.49.0):

- Hintergrund: Blaugrauer Verlauf; der geplante Clubtisch aus Leder ist nicht zu sehen
- Spielfeld: Lederbraune Karte mit Kupferplakette für das Gebot und privater Zone darunter
- Oberfläche: Gute Reihenfolge: öffentliches Gebot, eigene Würfel, Eingabe. Gebot per Anzahl und Würfelbild
- Spielobjekte: Eigene Würfel groß und klar; der im Plan genannte Becher ist im Startbild nicht vorhanden
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Kupferplakette für das Gebot; Private Zone mit Hinweis „Nur du siehst das“; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Blauer Raum und braunes Leder gehören nicht zusammen; Kein Becher trotz Bluffspiel; Würfelzahl steht doppelt in Chip und Plakette
- Fehlt: Offener Becher um die eigenen Würfel; Geschlossene Becher an den Plätzen; Leder- oder Holztisch
- Empfehlung: Tischfarbe auf Lederbraun mit Kupferkante umstellen; Private Zone als aufgeklappten Becher zeichnen; An den Plätzen je einen Becher mit öffentlicher Würfelzahl zeigen
- Neues Banner: Vier umgestülpte dunkle Becher im Kreis, nur der vordere ist leicht gekippt, in der Mitte eine Kupferplakette
- **Umgesetzt:** Das aktuelle Gebot auf der Platte mit dem eigenen Wurf im offenen Becher vergleichen. Ort: Violetter Clubtisch mit gestepptem Rand und Kupfertablett. Lichtkanten liegen links an den Bechern.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 80 (3 von 19 Kriterien nicht geprüft). Die kleine Gebotsplatte zwischen drei geschlossenen Bechern verliert im Quadrat an Kontur. Nach dem Gebot stehen fremde Ansage und eigene Würfel getrennt. Das englische Ergebnis liegt über dem Tisch.
- Danach behoben: fehler: luegenwuerfel.css:39 lässt die fünf eigenen Würfel bei 900 × 450 bis y = 457 reichen.; feinschliff: scripts/banner/wuerfel-tisch.mjs:128 lässt die Vier auf der Gebotsplatte bei 56 px kaum erkennen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Chicago

P2: Zielzahlen geben dem Spiel eine klare Idee, Material und Ort fehlen

Vorher (3.49.0):

- Hintergrund: Sehr dunkler Olivverlauf; zurückhaltend, ohne erkennbaren Ort
- Spielfeld: Messingrahmen mit elf Zielmarken 2 bis 12 über einer grünen Wurffläche
- Oberfläche: Zielzahl als Titel, aktive Marke hell gefüllt, Punkteliste darunter. In Sekunden verständlich
- Spielobjekte: Marken sind schlichte Kästen; vor dem Wurf keine Würfel in der grünen Fläche
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Elf Rundenmarken als Zählrand; Zielzahl als Überschrift; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Zählrand besteht aus Knöpfen statt aus Messingmarken; Wurffläche zeigt am Anfang nur Text; Nichts erklärt den Namen Chicago im Bild
- Fehlt: Zählscheibe oder geprägte Messingmarken; Tischkachel mit Ortsbezug
- Empfehlung: Marken als geprägte Messingplättchen zeichnen, erledigte abdunkeln; Zwei Würfelumrisse in der Wurffläche zeigen; Schmales Ziegel- oder Stahlträger-Muster am Tischrand
- Neues Banner: Messingleiste mit Marken 2 bis 12, die 7 leuchtet, davor zwei Würfel mit 3 und 4 vor Ziegelwand
- **Umgesetzt:** Von Zielzahl zu Zielzahl gehen und jeden Treffer auf der nummerierten Leiste verfolgen. Ort: Orangefarbener Abendhimmel hinter der Hochbahn, vorn eine genietete Stahltafel mit aufgestellten Messingmarken.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 63 von 75 (4 von 19 Kriterien nicht geprüft). Zwei Würfel zeigen zusammen die hervorgehobene Sieben vor dem Zug. Die Tafel wechselt von Zwei auf Drei und hält die Vorrunde abrufbar. Der englische Endstand zeigt den Sieger.
- Danach behoben: fehler: .ch-mark.now small hat beim Punkt unter dem aktuellen Ziel nur 1,04 zu 1 Kontrast. Die erhöhte Marke bleibt erkennbar.; feinschliff: chicago.css:10 setzt die Ergebniszeichen auf 13 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Würfelduell

P1: Startbild ohne Arena und ohne Würfel, unpassendes Symbol, austauschbarer Raum

Vorher (3.49.0):

- Hintergrund: Graublauer Verlauf ohne Ort; keine Arena zu sehen
- Spielfeld: Leere gestrichelte Box mit einem Satz, darunter Lebenspunkte als Liste
- Oberfläche: Titel wiederholt den Spielnamen; drei gleich große grüne Angriffsknöpfe tragen das ganze Spiel
- Spielobjekte: Zehn kleine Herzen je Person; Angriffs- und Verteidigungswürfel erscheinen erst nach dem ersten Duell
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Trennung von Angriffs- und Verteidigungswürfeln mit Treffermarken; Herzleiste je Spieler und Druckbonus; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: „Das erste Duell steht bevor.“ steht nicht mittig in der Box; Arena ist im Startbild nicht vorhanden; Lebenspunkte erscheinen dreifach: Leiste oben, Liste, Knöpfe
- Fehlt: Arena mit zwei Seiten; Schild- und Schwertzeichen als eigene SVGs; Neues Katalogmotiv mit Würfeln
- Empfehlung: Zwei Kampfseiten mit leeren Würfelplätzen schon vor dem ersten Angriff zeigen; Runder Arenaboden als SVG hinter die Bühne; Text der leeren Box über beide Spalten zentrieren
- Neues Banner: Rote Angriffswürfel und blaue Schildwürfel prallen in der Mitte einer runden Sandarena aufeinander
- **Umgesetzt:** Angriff und Verteidigung auf gegenüberliegenden Seiten würfeln und den Verlust an Herzen ablesen. Ort: Sandarena zwischen roten und blauen Bannern. Die hellen Steinkanten heben das Duell von den Rängen ab.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 62 von 75 (4 von 19 Kriterien nicht geprüft). Die Würfel prallen zwischen Schwert und Schild aufeinander. Nach dem Angriff bleiben Treffer und Block auf getrennten Seiten sichtbar. Im englischen Ergebnis ist die letzte Paarung noch erkennbar.
- Danach behoben: stört: .wd-roster stapelt bei 390 px alle Lebensanzeigen untereinander. Die unteren Plätze liegen zunächst hinter den drei Angriffsknöpfen.; stört: Langzeit-QA #20 (3.50.1): Die abgedunkelte Zeile nahm „ausgeschieden“ den Kontrast (3,65). → 9,99, gestrichelter Rand statt Deckkraft. Auf schmalen Handys ragte der Text bis 71 px aus dem Schild. → Die Herzen stehen in eigener Zeile.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Risiko-Würfeln

P1: Kein eigenes Bild, Schriftzeichen statt Würfel, störendes Wasserzeichen

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner Verlauf; das Würfel-Wasserzeichen liegt sichtbar hinter Zahl und Rahmen
- Spielfeld: Schmaler gestrichelter Kasten in der Mitte, darunter lange Balkenliste; ab dem zweiten Spieler verdeckt
- Oberfläche: Große Überschrift „Risiko oder sichere Punkte.“ sagt wenig; Sichern-Knopf nennt den Betrag
- Spielobjekte: Der einzige Würfel ist ein kleines Schriftzeichen in Gold, kein Würfel wie in den anderen Spielen
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Risikozone klar getrennt von gesicherten Punkten; Betrag direkt am Sichern-Knopf; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Wasserzeichen stört hinter „0“ und Text; Würfel ist nur ein Schriftzeichen; Rangliste läuft bei 1440x900 unter die Aktionsleiste
- Fehlt: Großer Einzelwürfel; Tresor oder Sparbüchse für gesicherte Punkte; Eigenes Katalogmotiv
- Empfehlung: Schriftzeichen durch den gemeinsamen Würfel in groß ersetzen; Wasserzeichen ausblenden; Risikostapel links und Tresor rechts als SVG, Listenzeilen niedriger
- Neues Banner: Ein einzelner Würfel balanciert mit der 1 nach unten auf wackligem Münzstapel, daneben offener kleiner Tresor
- **Umgesetzt:** Auf den wachsenden Münzstapel weiterwürfeln oder den Ertrag in den Tresor legen. Ort: Kühler Schließfachraum mit runder Stahltür, grünem Wurffeld und goldenen Münzen im Licht von links oben.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 58 von 75 (4 von 19 Kriterien nicht geprüft). Der Würfel kippt auf den Münzen. Im Spiel steht zuerst eine Fünf neben null Punkten. Nach dem Wurf liegt die Sechs auf dem Stapel. Am Ende füllen sich die Balken im Tresor.
- Danach behoben: stört: risiko-wuerfeln.js:12 zeigt vor dem ersten Wurf eine dekorative Fünf am Ort des späteren Wurfergebnisses.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Würfeljagd

P1: Geteiltes Katalogbild, keine eigene Welt, viel Leere

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf; das Wasserzeichen scheint durch die Wurfzone
- Spielfeld: Zielkarte mit Goldrand oben, leere Wurfzone darunter, untere Hälfte der Seite bleibt leer
- Oberfläche: Fortschritt, Ziel-Marke, Hinweis und zwei Knöpfe. Der Ablauf ist sofort klar
- Spielobjekte: Drei Zielwürfel groß und lesbar; eigene Würfel fehlen vor dem ersten Wurf
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Zielplakette, auf dem Handy angeheftet; Große Würfelflächen; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Violett mit Goldrand ist eine Standardfarbgebung ohne Bezug zur Jagd; Wasserzeichen hinter „Bereit für deinen ersten Wurf“; Großer leerer Bereich unter der Wurfzone
- Fehlt: Zielscheibe oder Fährtentafel; Eigene Würfelplätze; Eigenes Katalogmotiv
- Empfehlung: Zielkarte als Fährtentafel aus Holz mit drei Mulden zeichnen; Drei leere Mulden für eigene Würfel darunter, Treffer rasten ein; Wasserzeichen ausblenden
- Neues Banner: Drei Würfel fliegen auf eine Holztafel mit passenden Mulden zu, einer steckt bereits
- **Umgesetzt:** Die drei Plätze auf der Zieltafel mit dem eigenen Wurf vergleichen und einzelne Würfel behalten. Ort: Helle Waldlichtung mit Pfotenabdrücken und Fliegenpilzen. Eine hängende Holztafel wirft ihren Schatten auf die Baumreihe.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 62 von 75 (4 von 19 Kriterien nicht geprüft). Ein Würfel sitzt schon im Ziel, zwei fliegen noch. Im Spiel füllen sich die drei Vertiefungen unter der Tafel. Der rechte Wurfwürfel liegt im quadratischen Banner am Rand.
- Danach behoben: fehler: wuerfeljagd.css:33 lässt die Unterkante des Wurfs bei 900 × 450 bis y = 451 reichen. Der Rand liegt außerhalb des Bildes.; feinschliff: .kp-act ist bei 390 px am rechten Rand nur teilweise sichtbar, bis die Spielerleiste verschoben wird.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Monsterwürfel

P1: Das namensgebende Monster fehlt vollständig, größter Abstand zwischen Idee und Bild

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner Verlauf. Das im Plan VIS-057 genannte illustrierte Lager fehlt
- Spielfeld: Zwei Statuskarten und eine leere Wurfzone. Das Monster kommt nur als „7 / 7“ mit Balken vor
- Oberfläche: Überschrift als Frage, Karten für Gruppe und Monster, Legende der Würfelwerte als Chips
- Spielobjekte: Kein Monster, keine Gruppe, keine Würfel im Startbild; Symbole sind Herz und Totenkopf als Schriftzeichen
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Getrennte Karten für Gruppe und Monster; Legende 1/2 Angriff, 3/4 Schutz, 5/6 Heilung; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Das Monster ist nicht zu sehen; Mehrere Monster unterscheiden sich nur in Zahlen; Aufbau gleicht einer Statusseite
- Fehlt: Drei bis acht Monster als SVG (bis 8 einstellbar); Lager mit Feuer als Hintergrund; Zeichen für Angriff, Schutz, Heilung
- Empfehlung: Monster-SVG in die rote Karte setzen, aus wenigen Teilen je Nummer variiert; Lager mit Zelten und Feuer am unteren Rand als ruhiges SVG; Bei Treffer Monster kurz zucken lassen, mit reduzierter Bewegung aus
- Neues Banner: Zottiges Monster beugt sich über drei große Würfel, davor kleine Gruppe am Lagerfeuer von hinten
- **Umgesetzt:** Die Lebensbalken beider Seiten vergleichen und Würfel für Hieb, Schutz oder Heilung auswählen. Ort: Fackeln und Lagerfeuer vor einer violetten Berghöhle. Die Gruppe steht links im Licht, das Monster rechts im dunklen Felsbogen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 63 von 75 (4 von 19 Kriterien nicht geprüft). Das gehörnte Monster steht hinter drei Würfeln im Höhleneingang. Im Spiel erscheinen die drei Würfel oberhalb der Legende und unter beiden Lebensbalken.
- Danach behoben: fehler: monsterwuerfel.css:43 belässt zu viel Höhe für die Figuren. Bei 900 × 450 reichen die Würfel bis y = 476 und die Legende liegt außerhalb des Bildes.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Würfel-Auktion

P1: Auktion ist nur Text, dazu zwei sichtbare Ausrichtungsfehler

Vorher (3.49.0):

- Hintergrund: Dunkelbrauner Verlauf; ein einzelner Wasserzeichen-Würfel steht halb unter der Karte und dem Hinweistext
- Spielfeld: Braune Kiste als Karte mit drei verdeckten Würfeln, darunter viel leere Fläche
- Oberfläche: Gebotsfeld groß und mit Grenzen beschriftet; „Alle fertig – weiter“ sitzt tiefer als der Knopf daneben
- Spielobjekte: Verdeckte Würfel mit kleinem „?“ in der linken oberen Ecke statt in der Mitte
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W2
- Erhalten: Paket in der Kiste; Chips und Gebotsgrenzen gut sichtbar; Wählbare Würfelwelten ART-W2: Saloon, Piratenbucht, Runen & Nordlicht, Neon-Arcade
- Schwächen: Fragezeichen nicht zentriert, wirkt wie ein Darstellungsfehler; Knöpfe der Aktionszeile stehen nicht auf einer Linie; Chips sind nur eine Zahl
- Fehlt: Auktionspult mit Hammer; Holzkiste mit Deckel; Chipstapel und verdeckte Gebotskarte
- Empfehlung: „?“ per Flexbox mittig und größer setzen; Kiste mit Brettern und Losnummer zeichnen; Aktionszeile an der Oberkante ausrichten, Wasserzeichen ausblenden
- Neues Banner: Auktionshammer über einer halb geöffneten Holzkiste, aus der verdeckte Würfel schauen, davor Bieterkarten
- **Umgesetzt:** Auf ein verdecktes Würfelpaket bieten. Die Kiste gibt die Anzahl preis und der Zettel darunter löst die Gebote auf. Ort: Rot beleuchteter Auktionssaal mit Bühnenvorhang, Pult und einer offenen Holzkiste im Vordergrund. Seitlich stehen Lampe und Hammer.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 61 von 70 (5 von 19 Kriterien nicht geprüft). Der Hammer fällt neben der Kiste. Im Gebot tragen die Würfel Fragezeichen, bei Gleichstand erscheint die Gebotsliste unter der Kiste. Am Handy bleiben Preisfeld und Bestätigung benachbart.
- Danach behoben: feinschliff: .kp-act am rechten Rand der schmalen Spielerleiste ist erst nach seitlichem Scrollen ganz lesbar.
- Bewusst so belassen: nichts
- Noch offen: nichts

## Brett und Strategie (18)

| Spiel | VIS | Priorität | Paket | Banner vorher | SVQS-Schätzung | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| Mensch ärgere Dich nicht (`huetchen`) | VIS-007 | P2 | DESIGN-R02 | erkennbar | 54 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schiffe versenken (`schiffe`) | VIS-013 | P3 | DESIGN-R02 | erkennbar | 58 (2 offen) | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Vier gewinnt (`viergewinnt`) | VIS-014 | P3 | DESIGN-R02 | erkennbar | 54 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Mühle (`muehle`) | VIS-017 | P3 | DESIGN-R02 | erkennbar | 54 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Reversi (`reversi`) | VIS-028 | P3 | DESIGN-R02 | erkennbar | 54 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Dame (`dame`) | VIS-029 | P3 | DESIGN-R02 | erkennbar | 52 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Domino (`domino`) | VIS-030 | P2 | DESIGN-R02 | erkennbar | 46 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Monopoly (`monopoly`) | VIS-046 | P2 | DESIGN-R02 | erkennbar | 40 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Spiel des Lebens (`spiel-des-lebens`) | VIS-047 | P2 | DESIGN-R02 | gut | 56 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Scotland Yard (`scotland-yard`) | VIS-001 | P4 | DESIGN-R02 | gut | 79 | Banner umgesetzt, vorhandenes Design erhalten; unabhängig geprüft, Teilbewertung ohne Stufe |
| Hex (`hex`) | VIS-048 | P2 | DESIGN-R02 | generisch | 40 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Backgammon (`backgammon`) | VIS-065 | P2 | DESIGN-R02 | generisch | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Scrabble (`scrabble`) | VIS-066 | P2 | DESIGN-R02 | generisch | 38 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schach (`schach`) | VIS-088 | P3 | DESIGN-R02 | erkennbar | 52 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Gebietskampf (Risiko-inspiriert) (`gebietskampf`) | VIS-090 | P2 | DESIGN-R04 | erkennbar | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Städtehandel (`staedtehandel`) | VIS-089 | P2 | DESIGN-R02 | generisch | 44 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Labyrinth-Brett (`labyrinth-brett`) | VIS-058 | P2 | DESIGN-R04 | erkennbar | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schatzinsel (`schatzinsel`) | VIS-069 | P2 | DESIGN-R04 | gut | 50 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |

### Mensch ärgere Dich nicht

P2: Sauberes Brett und fertiges Erlebnis, aber leere Ecken und Standardtisch

Vorher (3.49.0):

- Hintergrund: Graugrüner Standardverlauf, derselbe Ton wie bei Hex, Backgammon und Labyrinth-Brett
- Spielfeld: Helles Brett mit Holzrahmen auf brauner Karte; Zellen und Zielfelder sauber gezeichnet
- Oberfläche: Kompakter Kopf mit Chips, Marker „Anna würfelt“ direkt auf dem Brett
- Spielobjekte: Runde Figuren von oben mit Farbe und Form (Dreieck, Raute, Kreis, Quadrat), gut unterscheidbar
- Bewegung: EXP-007: Hüpfen, Rauswurf im Bogen, Glückspilz (xp-hb-lucky im CSS). Ablauf nicht angesehen
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Erlebnis EXP-007 mit Rauswurf; Figurenformen zusätzlich zur Farbe; 11x11- und Sechseck-Brett
- Schwächen: Große Brettflächen neben dem Kreuz sind leer; Tisch hat keinen Bezug zum Familienbrett; Figuren unterscheiden sich im Haus kaum vom Feld
- Fehlt: Hausfelder als gezeichnete Höfe; Tischkachel, etwa Küchentisch
- Empfehlung: Vier Eckhäuser als farbige Höfe mit dünner Linie zeichnen; Mitte mit ruhigem Ornament füllen; Karierte Tischdecke in gedämpftem Grün als SVG-Kachel
- Neues Banner: Rote Kegelfigur springt auf ein Feld und stößt die gelbe in hohem Bogen vom Brett
- **Umgesetzt:** Vier farbige Wege führen die eigenen Figuren ins Ziel. Die Würfelaufforderung nennt die noch verfügbaren Versuche. Ort: Kaffeetafel mit blau kariertem Tuch, Holzbrett und Kuchenteller. Teller und Figurenkasten werfen Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 52 von 70 (5 von 19 Kriterien nicht geprüft). Im Banner springt Gelb über Rot. Im Spiel umranden die Plätze das Kreuzbrett. Nach dem Wurf zeigt die Leiste den zweiten Versuch und am Platz steht die Vier.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: huetchen.css:49 zeigt Zusatzwerte mit 11 px. Der Hinweis zum Wurf steht zusätzlich über dem Brett und im Aktionsbereich. → Schrift vergrößert. Der Hinweis im Aktionsbereich sagt, was zu tun ist, das Schild zeigt allen den Stand.
- Noch offen: nichts

### Schiffe versenken

P3: Eigene Kunst, zwei Designs und Lobby sind hochwertig; nur Umfeld und Texte offen

Vorher (3.49.0):

- Hintergrund: Tiefblauer Seeverlauf passt zum Thema; große Flächen links und rechts des Rasters sind leer
- Spielfeld: Seekarte mit Goldrahmen, Nieten, Wellenkachel und Beschriftung A bis J, 1 bis 10
- Oberfläche: Flottenauswahl mit Schiffsbildern, klare Aktionen. Eigene Lobby mit großer Seekarte
- Spielobjekte: Kenney-Schiffe im Stahlton mit einheitlichem Schatten; Treffer, Wasser und Wrack haben eigene Formen
- Bewegung: Im CSS belegt: sv-lock, sv-sink, sv-sink-space (Sinken rund 0,9 s laut SCHIFFE_SKINS.md). Nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Zwei Designs: Klassisch und Taktik-Konsole; Eigene Lobby je Design; Kenney-Schiffe, Feldzustände, Sinkbewegung
- Schwächen: Beim Setzen wirkt das Umfeld des Rasters leer; Lobbytitel „Zwei Flotten. Ein Meer.“ ist das im Leitfaden genannte Kurzsatz-Paar; Lobby zeigt sechs gleiche Kennkästen
- Fehlt: Küstenlinie oder Kartenrand neben dem Raster
- Empfehlung: Dezente Tiefenlinien und Küste als SVG hinter die Bühne legen; Kennkästen der Lobby als einfache Zeile setzen; Lobbytitel sachlich formulieren
- Neues Banner: Seekarte von oben mit Stahlschiffen, eine Granatfontäne neben dem Bug und Zielmarke auf einem Feld
- **Umgesetzt:** Die eigene Flotte auf einem beschrifteten Raster aufstellen und danach das gegnerische Meer Feld für Feld prüfen. Ort: Marineblaues Wasser mit Wellenlinien, Messingkante und kühlem Licht auf den Schiffsrümpfen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 70 (5 von 19 Kriterien nicht geprüft). Im Banner liegt ein Treffer unter dem Fadenkreuz. Die Lobby zeigt eine Seekarte mit Kompass. Nach der Aufstellung stehen das große Zielraster und die kleinere eigene Flotte nebeneinander.
- Danach behoben: stört: .sv-cell misst am Handy 31 bis 37 px. Bei 390 × 844 liegt die letzte Reihe unterhalb des sichtbaren Ausschnitts.; stört: schiffe.css:101 verkleinert die Koordinaten auf 10 px.; feinschliff: schiffe.js:193 verwendet in der Lobby zwei dramatische Kurzsätze. Die Flottenaufstellung wäre ein konkreterer Titel.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Vier gewinnt

P3: Eigenes, großes Spielobjekt mit Bewegung; Farbe des Tisches und Fuß sind Details

Vorher (3.49.0):

- Hintergrund: Blauer Verlauf hinter blauem Rahmen; Ton in Ton, der Rahmen hebt sich nur durch Sättigung ab
- Spielfeld: Großer Steckrahmen mit vertieften Löchern füllt die Karte gut aus
- Oberfläche: Chips für Raster, Reihenlänge und Farbe; Hinweis nennt den Zug genau
- Spielobjekte: Löcher mit Tiefe; der Holzfuß ist nur ein schmaler Streifen unter dem Rahmen
- Bewegung: Im CSS belegt: vg-fall (Stein fällt). Ablauf nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W3
- Erhalten: Steckrahmen mit Fallbewegung; Gewinnreihe mit Stern und Rand; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde
- Schwächen: Raum und Rahmen haben fast dieselbe Farbe; Standfuß wirkt angeschnitten; Chip „Du: Rot“ trägt einen weißen Punkt
- Fehlt: Standfüße links und rechts; Heller Tisch als Gegenfarbe
- Empfehlung: Tisch auf warmes Birkenholz oder Sandton umstellen; Zwei seitliche Füße mit Schatten zeichnen; Farbchip in echtem Rot und Gelb füllen
- Neues Banner: Blauer Steckrahmen von schräg unten, ein roter Stein fällt in die Lücke der Viererreihe
- **Umgesetzt:** Eine Spalte wählen und die nächste Viererreihe im aufrecht stehenden Spielrahmen bilden. Ort: Helles Spielzimmer mit Wimpeln, Bauklötzen und blauem Kunststoffrahmen. Schräges Fensterlicht auf der Rückwand.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 61 von 75 (4 von 19 Kriterien nicht geprüft). Der rote Stein im Banner fällt in die freie Spalte. Die Fußstützen stehen im Spiel auf der Tischfläche. Nach dem Einwurf sind Dreieck und Kreis in den Steinen erkennbar. Zum Ende bleibt das Brett unter der Auswertung sichtbar.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: .kg-viergewinnt .kg-main lässt auf dem Desktop viel freie Wand neben dem Brett. Die 13 Textstellen unter 14 px in der Desktopansicht betreffen auch den Tischrahmen. → Das Brett füllt die Höhe. Die freie Wand ist der Ort und trägt keine Bedienung.
- Noch offen: nichts

### Mühle

P3: Nüchternes Spiel mit gutem Brett; nur Kontrast und Tisch verbessern

Vorher (3.49.0):

- Hintergrund: Graugrüner Verlauf; am Handy liegt das Brett direkt auf Dunkelbraun
- Spielfeld: Holzbrett mit hellen Einlegelinien und runden Punkten, klar und groß
- Oberfläche: Phase als Chip, Vorrat beider Seiten als Steinreihe über dem Brett
- Spielobjekte: Steine in Elfenbein und Anthrazit; schwarze Vorratssteine sind auf dunklem Grund kaum zu sehen
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W3
- Erhalten: Holzbrett mit Einlegelinien; Steinvorrat als sichtbare Reihe; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde
- Schwächen: Schwarzer Vorrat hebt sich kaum ab; Steinzahl steht dreifach: Platz, Vorrat, eigener Platz; Tisch ohne Bezug zum Brett
- Fehlt: Ablagemulden für beide Steinvorräte; Tischkachel
- Empfehlung: Vorrat in hellere Holzmulden legen; Schwarzen Steinen eine helle Kante geben; Geschlossene Mühle mit kurzer Leuchtlinie entlang der drei Punkte zeigen
- Neues Banner: Holzbrett flach von der Seite, drei Elfenbeinsteine schließen eine Reihe, ein schwarzer wird abgehoben
- **Umgesetzt:** Drei Steine auf einer Linie bilden eine Mühle. Die Leiste trennt den Vorrat beider Seiten von den freien Schnittpunkten. Ort: Braunes Holzbrett auf hellem Stein zwischen Olivenzweig, Lavendel und Buch. Tageslicht lässt die Brettkanten hervortreten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 50 von 70 (5 von 19 Kriterien nicht geprüft). Im Banner bilden drei helle Steine unten eine Reihe. Im Quadrat fehlen Teile des Außenrings. Auf dem echten Brett markieren helle Punkte die Ziele, nach dem Setzen sind beide Steine und die geänderten Vorräte sichtbar.
- Danach behoben: stört: .mu-pt schrumpft in der mobilen Messreihe auf 39 × 39 px.; feinschliff: muehle.css:81 setzt den Zähler der Züge ohne Schlagen in 13 px.
- Bewusst so belassen: feinschliff: scripts/banner/brett.mjs:175 zeigt im Quadrat zu wenig vom äußeren Ring. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Reversi

P3: Die nüchterne Idee ist gut ausgeführt, nur Farbzeichen sind missverständlich

Vorher (3.49.0):

- Hintergrund: Tiefgrüner Verlauf, Ton in Ton mit dem Brett; für dieses Spiel angemessen ruhig
- Spielfeld: 8x8-Brett mit feinen Fugen, erlaubte Züge heller und mit Punkt
- Oberfläche: Zählung in zwei Chips, Hinweis kurz und eindeutig
- Spielobjekte: Gewölbte Steine mit Raute und Kreis, auch ohne Farbe unterscheidbar
- Bewegung: Im CSS belegt: rv-flip (Umdrehen). Ablauf nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W3
- Erhalten: Umdrehen der Steine; Zugpunkte und Formzeichen auf den Steinen; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde
- Schwächen: Chip „Schwarz“ zeigt einen weißen Punkt, „Weiß“ einen hohlen Ring; Schwarzes Zeichen am eigenen Platz ist kaum zu sehen; Brett und Raum haben fast dieselbe Farbe
- Fehlt: Kleine Steinsymbole für die Chips
- Empfehlung: Chips mit echten Mini-Steinen in Schwarz und Weiß füllen; Schwarzem Platzzeichen einen hellen Rand geben; Raum dunkler und neutraler als das Brett färben
- Neues Banner: Reihe aus Steinen kippt wie eine Welle von Schwarz nach Weiß, einer steht gerade hochkant
- **Umgesetzt:** Eine gegnerische Reihe einschließen. Punkte zeigen mögliche Züge, Kreis und Raute unterscheiden die beiden Steinseiten. Ort: Grüner Filz auf einem grauen Turniertisch mit zwei Steinleisten und Bleistift. Lichtkanten liegen auf den hellen Steinen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 62 von 75 (4 von 19 Kriterien nicht geprüft). Das Banner zeigt eine halb gewendete Reihe. Im Spiel markieren vier Punkte die ersten Ziele. Nach dem Wenden ändern sich Scheiben, Zugoptionen und Zähler. Das Endbild zeigt die besetzte Tafel hinter dem Ergebnis.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: .rv-cell unterschreitet bei schmaler Ansicht mit 43 × 43 px das Ziel um einen Pixel. Die kleinste Schrift im Tischrahmen misst 11 px. → Acht Spalten auf 360 px ergeben 43 px. Ein Pixel mehr würde das Brett abschneiden.
- Noch offen: nichts

### Dame

P3: Klares Brett für ein nüchternes Spiel, Holz und Zeichen sind Feinarbeit

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf in der Farbe des Bretts; ruhig, ohne eigenes Material
- Spielfeld: 8x8-Brett aus zwei flachen Brauntönen, groß und gut lesbar; keine Maserung trotz „Nussbaum“
- Oberfläche: Zwei Zählchips und kurzer Hinweis; Aufbau gleich wie Reversi
- Spielobjekte: Schwere runde Steine mit Rand, Raute und Kreis als Zeichen; Damen im Startbild nicht zu sehen
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W3
- Erhalten: Steine mit Formzeichen; Hinweis auf Mehrfachschlag, markierter letzter Zug; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde
- Schwächen: Chip „Schwarz“ zeigt einen weißen Punkt, „Weiß“ einen hohlen Ring; Felder sind flache Farben ohne Holz; Ziehbare Steine sind im Startbild nicht hervorgehoben
- Fehlt: Dezente Holzmaserung für dunkle Felder; Gestapelter Stein als Dame
- Empfehlung: Feine Nussbaum-Maserung als SVG nur in dunkle Felder legen; Chips mit echten Mini-Steinen füllen; Dame als zwei gestapelte Steine zeichnen
- Neues Banner: Weißer Stein springt im Bogen über zwei schwarze, am Rand wartet ein doppelt gestapelter Damestein
- **Umgesetzt:** Auf dunklen Feldern diagonal ziehen und überspringen. Kreis und Raute kennzeichnen die Seiten unabhängig vom Farbton. Ort: Holzbrett auf grünen Parkbankbrettern. Herbstlaub und Thermoskanne werfen kurze Schatten nach rechts.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 52 von 70 (5 von 19 Kriterien nicht geprüft). Im Banner zeichnet die Punktlinie den Sprung über dunkle Steine nach. Im Spiel stehen zwei Reihenverbände auf den dunklen Feldern. Nach dem Zug ist die geänderte Diagonale im Zentrum sichtbar.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: .kg-dame .kg-main lässt am Desktop viel Parkbank neben dem Brett. Im Tischrahmen bleiben 12 Textstellen unter 14 px. → Das Brett füllt die Höhe. Die Parkbank ist der Ort und trägt keine Bedienung.
- Noch offen: nichts

### Domino

P2: Steine und Kette sind klar, der Tisch bleibt austauschbar und keine Welt ist wählbar

Vorher (3.49.0):

- Hintergrund: Dunkelgrüner Verlauf; ein Rest des Wasserzeichens schaut über und unter der Karte hervor
- Spielfeld: Blauschwarzes Band mit Streifenmuster; die Kette ist klein und nutzt etwa ein Drittel der Breite
- Oberfläche: Vier Chips; linkes und rechtes Ende stehen zusätzlich an der Kette. Spielbarer Stein hell mit Goldrand
- Spielobjekte: Steine sauber gezeichnet, Doppelstein quer; keine Kante oder Tiefe, Elfenbein nur als Weiß
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Kette mit beschrifteten Enden; Doppelsteine quer, passende Steine hell; Vorrat als eigener Stapel
- Schwächen: Handysteine brechen mit einem einzelnen Stein in die zweite Zeile um; Vorratsstapel mit 0 sieht noch voll aus; Bots-Blasen überdecken den Kartenrand
- Fehlt: Steine mit Kante und Mittelstift; Tischplatte, auf der die Kette wächst
- Empfehlung: Steinen eine Unterkante und Messingstift geben; Leeren Vorrat als leere Mulde zeichnen; Tisch als helle Marmor- oder Holzfläche statt Streifentextil
- Neues Banner: Lange Dominokette biegt sich über den Tisch, der Doppelsechser liegt quer, am offenen Ende wird gerade ein Stein angelegt
- **Umgesetzt:** Passende Augen an einem der beiden Kettenenden anlegen. Die Hand trennt passende von gesperrten Steinen. Ort: Zinnoberrotes Tuch mit Blattmuster am Rand, Kaffeetasse und hellen Steinen. Harte Schatten legen die Steine auf das Tuch.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 75 (4 von 19 Kriterien nicht geprüft). Der Doppelstein liegt im Banner quer zur Kette. Die Ansichten zeigen die leere Mitte, eine gewachsene Kette mit Endwerten und die blockierte Schlusslage. Passende Handsteine sind hell hervorgehoben.
- Danach behoben: Beschriftung „Vorrat“ mit genug Kontrast.; feinschliff: .dn-chain bleibt bei einer kurzen Kette sehr klein gegenüber der Statusleiste.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Der Tastaturfokus änderte nur den Rahmenabstand. → Weißer Rahmen mit dunklem Saum.
- Bewusst so belassen: stört: .ks-bubble zeigt in allen vier Desktopmessungen einen Breitenunterschied von 12 px. Die Meldung am rechten Platz auf Kürzung prüfen. → kein Fehler: Die 12 px gehören zum Pfeil der Sprechblase, der Text ist nicht gekürzt.
- Noch offen: nichts

### Monopoly

P2: Themenwelt und Technik sind da, die Standardansicht ist aber karg und schlecht lesbar

Vorher (3.49.0):

- Hintergrund: Dunkle, fast schwarze Fläche links und rechts des Bretts; zusammen mehr als die Hälfte der Breite leer
- Spielfeld: Rundkurs mit eigenen Straßennamen; die Mitte ist ein leerer grüner Verlauf mit Text und zwei Würfeln
- Oberfläche: Zoom, „Zu deiner Figur“ und Handel gut erreichbar; Feldnamen brechen mitten im Wort um
- Spielobjekte: Eigene runde Figuren, Farbbalken je Gruppe; keine Zeichen auf Ereignis-, Bahnhof- und Werksfeldern
- Bewegung: Bewegung per Web Animations im Code (animatedRoll, 2 Aufrufe); nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W1
- Erhalten: Themenwelt TW-01 „Schatten über Neuengland“ (3.13.0); Eigene Straßennamen und Figurenwahl; Optionaler V4-Szenen-Renderer (ART-046)
- Schwächen: Falsche Umbrüche: „Mondalle/e“, „Kronenho/f“, „Gefängni/s“; Kleinste Schrift rund 7,5 px; Brettmitte und Seiten sind leer
- Fehlt: Stadtansicht für die Brettmitte; Zeichen für Bahnhof, Werk, Steuer, Ereignis; Umgebung links und rechts
- Empfehlung: Weiche Trennstellen in die Namen setzen und hyphens nutzen; Mitte mit eigener Stadtansicht „Spieleabend-Stadt“ als SVG füllen; Sonderfeldern je ein kleines Zeichen geben
- Neues Banner: Kleine Stadt aus der Vogelperspektive, umlaufende Straße mit farbigen Häuserzeilen, zwei Würfel auf dem Platz
- **Umgesetzt:** Straßen und Preise am Stadtrand verfolgen. In der Mitte stehen Würfel und aktuelle Aufgabe, darunter das eigene Vermögen. Ort: Hellblaues Zeichenpapier mit Bauplänen, Modellhäusern und Lineal. Helle Oberseiten und dunklere Seitenflächen der Gebäude.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 45 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner fasst Straße und Häuser um zwei Würfel. In der Lobby wird die Figur gewählt. Am Desktop sind alle Straßen sichtbar, mobil liegt der Start im vergrößerten Ausschnitt mit eigener Zentriertaste.
- Danach behoben: stört: .mo-zoom .btn bietet am Desktop nur 30 × 44 px für Plus und Minus.; feinschliff: monopoly.css:48–49 wiederholt die Ortsregeln. Vor einer Bereinigung das Bildthema und die eigene Mitte des Bretts berücksichtigen.
- Bewusst so belassen: stört: monopoly.css:42–43 setzt bei 1440 × 900 Straßennamen und Preise auf rund 10 px. Mehrere Namen brechen in drei Zeilen um. → 40 Felder auf einem Brett begrenzen die Schrift. Zoom bis zur eigenen Figur ist vorhanden.
- Noch offen: nichts

### Spiel des Lebens

P2: Eigene Welt vorhanden, Zeichnung und Startzustand sind noch nicht sauber

Vorher (3.49.0):

- Hintergrund: Landschaft mit Hügeln, Fluss, Uni, Kirche und Häusern ist selbst das Spielfeld
- Spielfeld: Große Straßenkarte mit Stopps füllt die Breite; Drehrad und Spielerkarten rechts
- Oberfläche: Zwei klare Entscheidungen unten; Zoom und „Zu deinem Auto“ vorhanden
- Spielobjekte: Autos, Stopps und Drehrad eigen; Bäume und Häuser sehr einfach, Kirche und Uni in verschiedenem Strich
- Bewegung: Drehrad und Fahrt per Web Animations im Code (animatedSpin, animatedMove); nicht angesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Lebensreise-Landschaft mit Bauwerken; Drehrad 1 bis 10; Zoom und Sprung zum eigenen Auto
- Schwächen: Autos und Namensschilder überlagern sich am Start; Fluss endet links als stumpfe Kante und läuft ohne Brücke unter der Straße; Einzelne „0“ ohne Beschriftung auf den Spielerkarten
- Fehlt: Brücken an den Flussquerungen; Detailreichere Bauwerke in einem Stil; Viertel für Familie und Ruhestand
- Empfehlung: Startfeld mit versetzten Parkbuchten je Auto; Fluss über den Kartenrand hinausführen und zwei Brücken zeichnen; Letzte Zahl der Spielerkarte beschriften
- Neues Banner: Buntes Auto mit kleiner Familie an einer Weggabelung, links Universität, rechts Werkstatt, vorn das Drehrad
- **Umgesetzt:** Mit dem Auto Lebensstationen auf einer Straße anfahren. Die erste Entscheidung stellt Studium mit Kredit und direkten Berufseinstieg gegenüber. Ort: Hellgrüne Hügellandschaft mit Fluss, kleiner Kirche und Universität. Flache Farbflächen und kurze Schatten auf der grünen Spielunterlage.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner führt die Straße vom Auto zum Drehrad. Auf der Karte markieren rote Stopps Abschluss und Hochzeit. Mobil wandern Drehrad und persönliche Bilanz unter den Kartenausschnitt.
- Danach behoben: stört: spiel-des-lebens.css:13 lässt die Ziffern am Drehrad mobil auf 9 px sinken.; stört: .life-viewport zeigt bei 390 × 844 nur den Straßenanfang. Drehrad und Bilanz verbrauchen darunter Platz.; stört: 3.50.3: Am Handy ragte der Text aus den Spielerkarten. → Karten so hoch wie ihr Inhalt.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Scotland Yard

P4: Gerade mit 79 von 100 unabhängig geprüft; Rest hängt am gemeinsamen Rahmen

Vorher (3.49.0):

- Hintergrund: Nachtblauer Ermittlungsraum, der Plan liegt hell darin
- Spielfeld: Gezeichneter Stadtplan Aure mit 49 Stationen, Vierteln, Fluss und Sehenswürdigkeiten
- Oberfläche: Links Plan, rechts Spur und Verlauf, unten Tickets und Ziele; nichts unter 14 px
- Spielobjekte: Hutfiguren mit Nummer, Tickets, vier unterscheidbare Linienarten
- Bewegung: EXP-001 laut Dokument: Fahrt entlang der Linie, Auftauchen, Festnahme. Dort mit 8 von 10 geprüft
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Stadtplan „Aure: Heritage“ 3.49.0 vollständig; EXP-001 mit Bewegungen und Klängen; Eigene Lobby mit gefaltetem Plan
- Schwächen: Plan füllt 37 bis 44 % des Desktopfensters; Rechte Spalte bei 900x450 halb leer (laut Prüfung); Kleine Abzeichen mit etwa 7,5 px hohen Buchstaben
- Fehlt: nichts
- Empfehlung: Nichts am Spiel ändern; mehr Fläche für den Plan nur über den gemeinsamen Spieltisch; Banner aus vorhandenem Plan und Figuren ableiten
- Neues Banner: Gefalteter Stadtplan von Aure mit Hutfigur am Fluss, drei Detektivfiguren rücken über die Linien an
- **Umgesetzt:** Mit Fahrscheinen durch Aure fahren. Linienarten, Stationsnummern und Reiseverlauf trennen erlaubte Ziele von der öffentlichen Spur. Ort: Heller gedruckter Stadtplan im dunklen Holzrahmen auf nachtblauer Fläche. Zurückhaltende Schatten unter Papier und Figuren.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 61 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt zwei Figuren an einem Linienknoten. Die Lobby öffnet den gefalteten Stadtplan. Im Spiel liegen Legende, markierte Ziele und Fahrscheine dicht an der Karte. Mobil bleibt der gewählte Kartenausschnitt zwischen Rolle und Tickets.
- Danach behoben: stört: Langzeit-QA #20 (3.50.1): Kurzform „Black“ blieb auf Deutsch englisch, „Underground“ schob die Ticketzahl aus dem Bild. → „Schwarz“ und „Metro“.; stört: 3.50.3: „Ganze Stadt“ unter der Maus 2,12. → „gewählt“ gilt auch unter der Maus.
- Bewusst so belassen: feinschliff: scotland-yard.js:175 enthält in der bestehenden Lobby das im Textleitfaden genannte dramatische Satzpaar. Änderung mit dem Erhalt der abgenommenen Fassung abgleichen. → Vom Projektinhaber abgenommene Fassung bleibt unverändert.
- Noch offen: nichts

### Hex

P2: Idee stimmt, aber das zentrale Element, die Zielränder, ist unsauber gezeichnet

Vorher (3.49.0):

- Hintergrund: Graugrüner Standardverlauf wie bei Backgammon und Mensch ärgere Dich nicht
- Spielfeld: Rautenbrett 11x11 auf Papierton; große leere Dreiecke links unten und rechts oben
- Oberfläche: Farbschlüssel und eigener Rand als Chip mit Pfeil; Kicker „Hex“ wiederholt nur den Namen
- Spielobjekte: Felder mit kleinem Punkt und sehr hellen Linien; Steine im Startbild nicht zu sehen
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W3
- Erhalten: Zielränder in Blau und Rot mit Pfeilen; Verschiebbares Brett; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde
- Schwächen: Rote Ränder sind einzelne Striche, der blaue Balken folgt den Sechsecken nicht; Feldlinien heben sich kaum vom Feld ab; Handy: rechter Zielrand liegt außerhalb des Bildes
- Fehlt: Durchgehende Randleisten entlang der Sechsecke; Steinplatte als Brett
- Empfehlung: Ränder als zusammenhängende Zickzack-Bänder im SVG zeichnen; Feldlinien dunkler, Brettfläche als heller Stein; Leere Ecken mit den Farbnamen der Seiten nutzen
- Neues Banner: Blaue und rote Steinketten kreuzen sich auf einem Rautenbrett, Blau schließt gerade die letzte Lücke
- **Umgesetzt:** Zwei gegenüberliegende Ränder mit eigenen Sechsecken verbinden. Rote und blaue Kanten zeigen die jeweilige Richtung. Ort: Ockergelber Zeichentisch mit Zirkel und Geodreieck. Die helle Wabenplatte steht durch eine dunkle Unterkante über dem Tisch.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 75 (4 von 19 Kriterien nicht geprüft). Im Banner trifft Blau an einer Lücke auf Rot. Im Spiel sind die Kanten und die erste blaue Setzung sichtbar. Die englische Schlussansicht zeigt die Verbindung hinter dem Ergebnis.
- Danach behoben: stört: .hx-viewport zeigt auf 390 × 844 nur den linken Ausschnitt. Die gegenüberliegenden Zielränder sind nicht zusammen zu sehen.; stört: .hx-cell bietet am rechten Bildrand teils nur 35 bis 39 px Trefferbreite.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Backgammon

P2: Gutes Brett und sehr gute Zugführung, aber Fehler an Rahmen, Steinen und Handyansicht

Vorher (3.49.0):

- Hintergrund: Graugrüner Standardverlauf ohne Bezug zum Holzbrett
- Spielfeld: Holzbrett mit roten und sandfarbenen Zungen, Bar und Ablage; große Randflächen bleiben frei
- Oberfläche: Zugliste mit Rücknahme und Bestätigung ist vorbildlich; Stand 0 : 0 groß über dem Brett
- Spielobjekte: Steine als flache Ovale übereinander, wirken perspektivisch falsch auf dem senkrecht gesehenen Brett
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: ART-W3
- Erhalten: Holzbrett mit Bar, Ablage und Verdopplungswürfel; Zugvorschau mit Rückgängig und Bestätigen; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde
- Schwächen: CSS-Rahmen „ridge“ zeigt gebrochene Ecken oben rechts und unten links; Steine sind Ovale statt Kreise; Handy: Würfel liegen im Startbild fast ganz unter der Aktionsleiste
- Fehlt: Runde Steine mit Rille; Filz- oder Lederfläche unter den Zungen; Eigenes Katalogmotiv
- Empfehlung: Rahmen als einfarbiges Holz mit inset-Schatten statt „ridge“; Steine kreisrund mit Rille zeichnen; Würfel im Brett auf der Bar-Höhe anzeigen, auf dem Handy über dem Brett
- Neues Banner: Aufgeklappter Holzkoffer mit Zungen, zwei Steine schließen einen Punkt, Verdopplungswürfel zeigt 2
- **Umgesetzt:** Würfelergebnisse auf nummerierte Spitzen übertragen. Markierte Ausgangspunkte und eine Zugliste verbinden Brett und Bestätigung. Ort: Offener Holzkoffer auf petrolfarbenem Tuch mit Rautenborte und Teegeschirr. Dunkle Seitenkanten unter Spielsteinen und Schalen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt einen Zug zur fünften Spitze. Im quadratischen Ausschnitt fehlen die dunklen Steine. Im Spiel sind am Desktop beide Hälften sichtbar, am Handy die linke Hälfte und die möglichen Züge zum Wurf vier und zwei.
- Danach behoben: feinschliff: .bgm-dice erreicht beim Strich vor dem ersten Wurf nur 4,4 zu 1.; stört: .bgm-scroll zeigt bei 390 × 844 nur sechs Spitzen pro Reihe. Für die markierten Ziele rechts muss man seitlich schieben.; stört: .bgm-actions lässt bei der unteren Reihe der Zugauswahl nur 40 px sichtbare Trefferhöhe.
- Bewusst so belassen: feinschliff: scripts/banner/brett.mjs:239–248 verliert die schwarzen Steine im quadratischen Zuschnitt. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Scrabble

P2: Schöne Steine, aber das Brett ist angeschnitten und das Startfeld nicht zu sehen

Vorher (3.49.0):

- Hintergrund: Fast schwarzer Verlauf mit Braun und Grün; Holz- oder Filztisch nicht zu sehen
- Spielfeld: 15x15-Brett in Pastellfarben; bei 1440x900 sind nur rund sechs von 15 Reihen sichtbar
- Oberfläche: Überschrift, Zoomleiste und hohe Aktionsleiste nehmen viel Höhe; Aktionen vollständig beschriftet
- Spielobjekte: Buchstabensteine mit Holzverlauf und Bank sind schön; Felder dagegen flach mit 10-px-Kürzeln
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Buchstabenbank mit großen Steinen; Punkte-Vorschau vor dem Bestätigen; Zoom und „Zur Mitte“
- Schwächen: Brettmitte mit dem Startfeld liegt im Startbild unter der Leiste; CSS-Rahmen „ridge“ mit gebrochener Ecke; Handy zeigt nur rund drei Reihen
- Fehlt: Startfeldzeichen in der Mitte; Werkbank-Tisch; Katalogmotiv mit Buchstabensteinen
- Empfehlung: Beim Start automatisch zur Brettmitte rollen; Überschrift einzeilig neben die Zoomleiste setzen; Rahmen als glattes Holz, Prämienfelder mit eigenen Zeichen statt Kürzeln
- Neues Banner: Holzbuchstaben kreuzen sich auf einem Brettausschnitt, ein leerer Jokerstein wird angelegt, Beutel im Hintergrund
- **Umgesetzt:** Buchstaben von der Holzleiste auf farbige Bonusfelder legen. Stern und Legende erklären den Start und die Wortwertung. Ort: Blaue Werkbank einer Setzerei mit Setzkasten, Stoffbeutel, losen Buchstabensteinen und Punktezettel.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 41 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner kreuzen sich die Buchstaben auf dem Raster. Das Spiel zeigt am Desktop alle Bonusfelder und die Legende rechts. Am Handy steht der Stern im Ausschnitt über den sieben Buchstaben. Beide Lobbys bleiben einfarbig blau.
- Danach behoben: fehler: scrabble.css:3 überschreibt mit background an #kg-main das Ortsbild. In beiden Messungen fehlen die Bilddaten des Ortes.; stört: .sc-scroll lässt am Handy bei 390 × 844 knapp fünf Reihen sichtbar. Aktionsleiste und Vorschau belegen viel Platz.; feinschliff: scrabble.css:64 verkleinert die Beschriftung der mobilen Aktionen auf 12 px.
- Bewusst so belassen: stört: .sc-square misst bei 1440 × 900 nur 30 × 30 px. → Am Computer ist das ganze Brett zuerst zu sehen, Vergrößern ist vorhanden.
- Noch offen: nichts

### Schach

P3: Figuren, Erlebnis und Protokoll sind stark, offen sind kleine Lesefehler

Vorher (3.49.0):

- Hintergrund: Warmer brauner Verlauf; rechts neben dem Brett scheint ein Wasserzeichen als Fleckenmuster durch
- Spielfeld: Holzbrett in zwei Tönen, gute Größe, Koordinaten in den Feldern
- Oberfläche: Papierprotokoll mit Rückblick, zwei Uhren, Aufgeben abgesetzt; Uhren tragen keinen Namen
- Spielobjekte: Eigene klassische SVG-Figuren mit klarer Kontur, beide Seiten gut unterscheidbar
- Bewegung: EXP-088: gleitende Figuren, Mattbild (xp-ch-check, xp-ch-dim, xp-ch-low im CSS). Nicht angesehen
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: ART-W3
- Erhalten: Eigene SVG-Figuren; Erlebnis EXP-088 mit Schachcafé-Klang; Wählbare Brettwelten ART-W3: Götterberg, Runen & Nordlicht, Tafelrunde mit Figurenzier
- Schwächen: Koordinate „a“ wird vom Turm auf a1 verdeckt; Beide Uhren stehen oben ohne Zuordnung; Rechte Seite unter dem Protokoll ist leer, dort stört das Wasserzeichen
- Fehlt: Katalogmotiv mit richtiger Figur
- Empfehlung: Wasserzeichen in Schach ausblenden; Uhren mit Name oder Farbfeld beschriften; Koordinaten kleiner in die Feldecken oder auf den Rahmen setzen
- Neues Banner: Weißer Springer im Vordergrund greift den König hinter einer Bauernreihe an, Schachuhr am Rand
- **Umgesetzt:** Figur und Zielfeld auf dem Koordinatenbrett auswählen. Die Uhren gehören zu den Seiten, das Partieprotokoll erlaubt den Rückblick. Ort: Kaffeetisch aus dunklem Holz mit einem warmen Lichtkreis über dem Brett. Tasse und Schachuhr stehen am Rand.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 49 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner steht der helle Springer vor dem schwarzen König. Die Lobby übernimmt den Lichtkegel. Im Spiel stehen die Uhren über dem Brett, das Protokoll am Desktop daneben und auf dem Handy darunter.
- Danach behoben: stört: .ch-cell sinkt in der mobilen Messreihe auf 42 × 42 px.; feinschliff: schach.js:20 beginnt die Lobby mit einem Werbesatz über die nächste gute Idee.; feinschliff: schach.css:4 setzt Koordinaten mobil in 11 px.; stört: Langzeit-QA #20 (3.50.1): „Schwarz“ neben der Uhr war in drei Fenstergrößen verdeckt. → Uhrenzeile richtet sich nach ihrer eigenen Breite.
- Bewusst so belassen: stört: .ch-ledger liegt bei 390 × 844 teilweise hinter der Aktionsleiste. Vom Protokoll sind vor dem Scrollen nur 25 px Trefferhöhe sichtbar. → Das Brett hat Vorrang und ist ganz zu sehen. Das Protokoll liegt darunter.
- Noch offen: nichts

### Gebietskampf (Risiko-inspiriert)

P2: Inhalt und Bedienung sind reich, die Karte selbst ist noch ein Schema; oben in P2

Vorher (3.49.0):

- Hintergrund: Petrolblauer Verlauf; geplantes Papiermaterial der Karte ist nicht umgesetzt
- Spielfeld: Knotennetz auf sechs eckigen Farbflächen; keine Küsten, keine Gebietsgrenzen, unten von der Leiste verdeckt
- Oberfläche: Phasenleiste, Spieler- und Gebietsliste gut gegliedert; Zoom und Vollansicht vorhanden
- Spielobjekte: Truppenkreise mit Form und Farbe je Person; Kenney-Fahne, Schwert und Schild nur sehr klein
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Weltkarte Meridia mit 42 Gebieten und Namen; Kenney-Zeichen für Karten und Aktionen; Zugängliche Gebietsliste
- Schwächen: Landmassen sind Vielecke ohne Küste, das Bild wirkt wie ein Diagramm; Gepunktete Seewege laufen durch „Perlküste“, „Eisenland“, „Inselmeer“; Handy: Gebietsnamen winzig; am Desktop 14 Stellen mit schwachem Kontrast gemessen
- Fehlt: Küstenlinien und Gebietsgrenzen für sechs Landmassen; Papier- und Wasserstruktur; Kompass, Schiffe, Gebirge
- Empfehlung: Landflächen durch gezeichnete Küsten mit Grenzen ersetzen, Knotenlage bleibt; Kontinentnamen neben die Seewege rücken; Pergamentton und Wellenlinien als SVG hinter die Karte
- Neues Banner: Seekarte Meridia mit sechs Küsten, farbige Fahnen stoßen an einer Landenge zusammen, Würfel am Kartenrand
- **Umgesetzt:** Truppen auf den Inseln von Meridia verteilen. Verbindungslinien verknüpfen die Gebiete, die Phasenleiste führt von der Verstärkung zum Angriff. Ort: Brauner Kartentisch mit Papierrollen, Fähnchen und Zirkel. Die Seekarte liegt in einem hellen Rahmen mit dunkler Unterkante.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 52 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner stehen sich Fahnen an einer Landenge gegenüber. Das Spiel zeigt sechs Inselgruppen, Truppenzahlen und die Spielerliste rechts. Am Handy erscheinen Silberland und Eisenland mittig zwischen den Zoomtasten und der Verstärkungsauswahl.
- Danach behoben: stört: .gk-chip erreicht mit weißem Quadrat auf Gelb nur 1,96 zu 1 und mit Raute auf Grün 2,58 zu 1.; stört: .gk-name bleibt auch im mobilen Zoomausschnitt sehr klein. Mehrere Gebietsnamen sind am Rand nur teilweise sichtbar.; feinschliff: gebietskampf.css:64–65 wiederholt die Ortsregeln.; stört: Nachprüfung zu 3.50.1: Die abgedunkelte Zeile nahm „ausgeschieden“ den Kontrast (3,82). → Ohne Deckkraft.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Städtehandel

P2: Vollständiges Spielfeld mit sichtbarer Farbkante und sehr schlichten Landschaften

Vorher (3.49.0):

- Hintergrund: Meeresblauer Verlauf, inhaltlich passend, aber ohne Küste oder Wellen
- Spielfeld: Insel aus 19 Feldern; links und rechts dunklere Streifen mit harter Kante im Kartenfenster
- Oberfläche: Aufbauphase, Punkte, Bauplätze als Liste und Rohstoffhand sind klar getrennt
- Spielobjekte: Landschaften sind Farbflächen mit kleinem blassem Zeichen; Zahlenchips gut, Räuber als dunkler Kegel
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Insel Aurelia mit Häfen und Rohstoffen; Kenney-Gebäude für Siedlung und Stadt; Liste der Bauplätze
- Schwächen: Sichtbarer Farbsprung zwischen SVG-Meer und Kartenfenster; Bauplatz-Ringe überdecken die Felder stark; Zeile „Straße 0“ bricht in der Spielerliste um
- Fehlt: Landschaftsbilder für sechs Feldarten; Küste mit Strand und Brandung; Hafenstege
- Empfehlung: Kartenfenster und SVG-Meer auf dieselbe Farbe setzen; Je Feldart ein ruhiges SVG-Muster: Wald, Acker, Weide, Ton, Kupfer, Wüste; Sandküste um die Insel, Bauplätze kleiner zeichnen
- Neues Banner: Insel Aurelia aus der Luft: Kornfeld, Wald und Lehmgrube, zwei Städte mit Straße, Handelsschiff am Steg
- **Umgesetzt:** Siedlungen an den Knoten der Rohstoffinsel bauen. Zahlen und Punkte geben den Ertrag an, die eigenen Vorräte bleiben unten greifbar. Ort: Blaue See mit Segelboot, leuchtend hellen Sandufern und grünen Waldflächen. Beschattete Holztafeln rahmen die Aufbauschritte.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 50 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner stehen zwei Städte zwischen Feldern und Wald. Im Spiel geht die Sechseckinsel in die See über. Die hervorgehobenen Bauplätze liegen an den Knoten. Auf dem Handy rücken die Zahlen eng an ihre Punkte.
- Danach behoben: stört: .st-pchip erreicht auf Gelb nur 1,94 zu 1 und auf Grün 2,58 zu 1.; stört: staedtehandel.js:68 setzt .st-pips sehr nah unter die Ertragszahlen. Die Textbereiche überlappen bei 360, 390 und 1920 px. Im Handybild lassen sich die Ziffern noch lesen.; feinschliff: staedtehandel.css:69–70 wiederholt die Ortsregeln.; stört: Nachprüfung zu 3.50.1: „Ablehnen“ war durch Deckkraft zu blass (3,93). → 5,97, gestrichelter Rand.; stört: 3.50.3: Zahl unter dem Räuber durch Deckkraft nur 2,75 bis 2,85. → Grauer, deckender Chip.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Labyrinth-Brett

P2: Gute Symbole, aber eigene Figur kaum zu finden und Brett zu klein; oben in P2

Vorher (3.49.0):

- Hintergrund: Graugrüner Verlauf, Brett liegt auf einer fast gleichfarbigen Karte
- Spielfeld: 7x7-Gänge klein in der Mitte; am Desktop bleibt mehr als die Hälfte der Karte leer
- Oberfläche: Auftrag mit Bild und Nummer oben, freies Plättchen unten; Knopf „Große Felder“ vorhanden
- Spielobjekte: 23 Schatzsymbole gut gewählt, auf 40-px-Feldern aber kaum lesbar und von Nummern verdeckt
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: 23 Schatzsymbole mit Nummern (CC BY); Privater Auftrag mit Bild; Brett verschiebbar, „Große Felder“
- Schwächen: Figuren sind Punkte von wenigen Pixeln in den Ecken; Schatz 12 (Ring) erscheint nur als Zahl; Gangplättchen flach, ohne Mauern
- Fehlt: Spielfiguren in erkennbarer Größe; Mauer- und Bodenmuster für Gänge; Symbol für den Ring
- Empfehlung: Figuren als farbige Kegel mit mindestens 16 px zeichnen; Am Desktop die großen Felder als Vorgabe nutzen; Gänge mit Mauerkante und Pflaster als SVG, Ring-Symbol ergänzen
- Neues Banner: Steinplättchen mit Gang schiebt sich ins Labyrinth und öffnet den Weg zum Kelch, Figur mit Laterne wartet
- **Umgesetzt:** Mit dem freien Plättchen einen Gang zum gesuchten Schatz öffnen. Auftragsbild, Fundmarke und Einschubpfeile verbinden Aufgabe und Weg. Ort: Graugrüner Steinboden mit Fackeln, Schlüssel und Kelch. An den erhabenen Mauern sind helle Oberkanten und dunkle Seiten erkennbar.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 45 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner schiebt sich eine Platte zwischen Kelch und Figur. Im Quadrat verschwindet die Figur fast ganz. Am Handy sitzt die Karte mit dem Anker über den Gängen, das entsprechende Feld ist hell umrandet.
- Danach behoben: feinschliff: labyrinth-brett.css:28–29 wiederholt die Ortsregeln.; stört: labyrinth-brett.css:13 lässt die Schatznummern mobil auf 8 px sinken. Die Ziffern liegen dicht an den Symbolen.; stört: .ml-scroll zeigt bei 390 × 844 weder die unteren noch die rechten Einschubpfeile ohne Verschieben.; feinschliff: labyrinth-brett.css:20 gibt dem Link für Grafiknachweise am Desktop nur 24 px Trefferhöhe.; stört: Langzeit-QA #20 (3.50.1): Sechs Pfeile waren am Handy 43 statt 44 px breit. → 46 px.
- Bewusst so belassen: feinschliff: scripts/banner/brett.mjs:279–284 schneidet die Figur im Quadrat ab. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.; stört: Beim ganzen Brett sind die Felder am Handy unter 44 px (390 px Breite: 43, 360 px: 39). „Große Felder“ schaltet um. → Bleibt, eine Änderung braucht eine eigene Entscheidung.
- Noch offen: nichts

### Schatzinsel

P2: Eigene Insel und Lobby, aber steife Form, falscher Raumton und sichtbarer Textfehler

Vorher (3.49.0):

- Hintergrund: Graugrüner Standardverlauf um eine blaue Karte; Pergament-Seekarte aus dem Plan nicht zu sehen
- Spielfeld: Sandinsel mit 64 Feldern im hellen Meer; die Insel ist ein fast gerades Quadrat
- Oberfläche: Schritte klar, Bestätigung getrennt; dafür fünf Textzeilen über dem Feld
- Spielobjekte: Kenney-Sand mit Küste und ein einzelnes kleines Fundstück; vor dem Verstecken wenig Dekor
- Bewegung: Im eigenen CSS keine @keyframes; Ablauf im Spiel nicht geprüft
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Kenney-Sandinsel mit Küste und Wasser; Eigene Lobby mit Inselbild; Private Verstecke, öffentliche Fundmarken
- Schwächen: Kopfzeile zeigt „? ist dran“ in der verdeckten Vorbereitung; Insel wirkt wie ein Teller, keine Bucht und kaum Bewuchs; Handy: Spalten G und H nur durch Schieben erreichbar, Bot-Text gekappt
- Fehlt: Palmen, Felsen, Bucht und Wrack am Inselrand; Umgebung in Seekartenoptik
- Empfehlung: Kopfzeile in der Vorbereitung ohne „? ist dran“ ausgeben; Küste mit Buchten und Palmen außerhalb der 64 Felder zeichnen; Raum in Meerblau statt Grün färben
- Neues Banner: Schaufel steckt neben halb freigelegter Truhe im Sand, Fußspuren führen von der Bucht mit Ruderboot herauf
- **Umgesetzt:** Drei Verstecke auf der privaten Insel markieren und gemeinsam bestätigen. Die Koordinaten verbinden die Auswahl mit der Schatzsuche. Ort: Sandfarbene Insel in türkisfarbenem Wasser. Wrack, Ruderboot und Palmen liegen am Rand. Die Holztafel wirft einen kurzen Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 49 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner steht die offene Truhe vor einer Lagune. Die Lobby zeigt eine unmarkierte Insel mit Boot. Im Spiel ist das Koordinatennetz in den Sand gesetzt. Am Handy endet die sichtbare Karte vor Spalte H und Reihe acht.
- Danach behoben: fehler: .kp-act schneidet im Handybild die Meldung über die verdeckten Schätze am rechten Rand ab. Bei 360 px reicht die erste Botmeldung bis x 389.; stört: .si-scroll verlangt für die letzten Felder seitliches und vertikales Verschieben. Die Ansage nennt nur die seitliche Bewegung.; feinschliff: schatzinsel.css:67 setzt die Koordinaten in 11 px.; feinschliff: schatzinsel.css:53–54 wiederholt die Ortsregeln.
- Bewusst so belassen: nichts
- Noch offen: nichts

## Party, Arena und Geschick (43)

| Spiel | VIS | Priorität | Paket | Banner vorher | SVQS-Schätzung | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| Schätzmeister (`schaetzmeister`) | VIS-018 | P2 | DESIGN-R06 | generisch | 50 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schlagfertig (`schlagfertig`) | VIS-019 | P3 | DESIGN-R06 | generisch | 56 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Wer hat das gesagt? (`werhatdasgesagt`) | VIS-020 | P1 | DESIGN-R06 | generisch | 38 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Zahlenzoo (`zahlenzoo`) | VIS-031 | P1 | DESIGN-R06 | erkennbar | 40 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Gedächtnisküche (`gedaechtnis-kueche`) | VIS-032 | P2 | DESIGN-R06 | erkennbar | 46 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Pfeilfieber (`pfeilfieber`) | VIS-033 | P2 | DESIGN-R06 | erkennbar | 48 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Sortierstation (`sortierstation`) | VIS-034 | P2 | DESIGN-R06 | generisch | 40 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Tickendes Paket (`tickendes-paket`) | VIS-035 | P2 | DESIGN-R06 | erkennbar | 52 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Werwolf (`werwolf`) | VIS-036 | P2 | DESIGN-R06 | generisch | 56 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Wer bin ich? (`wer-bin-ich`) | VIS-037 | P2 | DESIGN-R06 | gut | 52 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Kritzelpost (`kritzelpost`) | VIS-038 | P2 | DESIGN-R06 | generisch | 48 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Bildunterschrift (`bildunterschrift`) | VIS-039 | P1 | DESIGN-R06 | generisch | 32 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Meme-Duell (`meme-duell`) | VIS-112 | P1 | DESIGN-R06 | generisch | 34 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Malen & Raten (`malen-raten`) | VIS-040 | P2 | DESIGN-R06 | generisch | 50 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Bröckelboden (`broeckelboden`) | VIS-041 | P2 | DESIGN-R05 | generisch | 52 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Kronenjagd (`kronenjagd`) | VIS-042 | P3 | DESIGN-R05 | erkennbar | 67 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Laser-Hüpfer (`laser-huepfer`) | VIS-043 | P1 | DESIGN-R05 | generisch | 48 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Story-Chaos (`story-chaos`) | VIS-059 | P1 | DESIGN-R06 | erkennbar | 36 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Zahlenreihe (`zahlenreihe`) | VIS-085 | P2 | DESIGN-R06 | generisch | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Doppelagent (`doppelagent`) | VIS-081 | P3 | DESIGN-R06 | erkennbar | 56 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Lügenbaron (`luegenbaron`) | VIS-082 | P2 | DESIGN-R06 | erkennbar | 42 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Jäger & Schatten (`jaeger-schatten`) | VIS-061 | P1 | DESIGN-R05 | generisch | 42 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Infektionsjagd (`infektionsjagd`) | VIS-062 | P1 | DESIGN-R05 | erkennbar | 44 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Letzter Schutzplatz (`letzter-schutzplatz`) | VIS-063 | P1 | DESIGN-R05 | generisch | 42 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Regelwahnsinn (`regelwahnsinn`) | VIS-060 | P1 | DESIGN-R06 | generisch | 32 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Geschenkfänger (`geschenkfaenger`) | VIS-071 | P2 | DESIGN-R05 | gut | 62 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Rhythmus-Rausch (`rhythmus-rausch`) | VIS-072 | P3 | DESIGN-R05 | gut | 72 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Stillgestanden! (`stillgestanden`) | VIS-075 | P2 | DESIGN-R05 | gut | 60 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Bomben-Duell (`bomben-duell`) | VIS-095 | P2 | DESIGN-R05 | gut | 61 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schubsarena (`schubsarena`) | VIS-079 | P2 | DESIGN-R05 | generisch | 61 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Scheinwerfer-Flucht (`scheinwerfer-flucht`) | VIS-080 | P1 | DESIGN-R04 | generisch | 45 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Minenlauf (`minenlauf`) | VIS-077 | P1 | DESIGN-R04 | generisch | 42 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Labyrinth-Chaos (`labyrinth-chaos`) | VIS-078 | P1 | DESIGN-R04 | erkennbar | 45 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Puzzle-Panik (`puzzle-panik`) | VIS-073 | P1 | DESIGN-R05 | erkennbar | 47 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Wortjagd (`wortjagd`) | VIS-074 | P2 | DESIGN-R05 | gut | 54 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Kistenchaos (`kistenchaos`) | VIS-064 | P1 | DESIGN-R05 | erkennbar | 46 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Gummiband-Challenge (`gummiband-challenge`) | VIS-070 | P1 | DESIGN-R05 | generisch | 43 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Turmbauer (`turmbauer`) | VIS-091 | P1 | DESIGN-R05 | erkennbar | 48 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Fallenbauer (`fallenbauer`) | VIS-093 | P1 | DESIGN-R05 | erkennbar | 44 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Geschenkdiebe (`geschenkdiebe`) | VIS-092 | P1 | DESIGN-R05 | erkennbar | 44 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Schatzgräber (`schatzgraeber`) | VIS-076 | P2 | DESIGN-R04 | erkennbar | 57 | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Brückenroulette (`brueckenroulette`) | VIS-083 | P1 | DESIGN-R06 | erkennbar | 34 (2 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Reaktor-Notfall (`reaktor-notfall`) | VIS-094 | P3 | DESIGN-R06 | erkennbar | 60 (1 offen) | Banner, Ort und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |

### Schätzmeister

P2: Fragekarte und Zahlenstrahl sind eigen, die Umgebung ist austauschbar.

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf mit blassem Wasserzeichen des Katalogsymbols, kein Ort erkennbar.
- Spielfeld: Papier-Fragekarte mit großer Serifenschrift und Maßstrichen unten; laut CSS Zahlenstrahl aus Papier in der Auflösung.
- Oberfläche: Gemeinsame Party-Oberfläche; Zusatzregel-Kasten steht über der Frage und schiebt sie nach unten.
- Spielobjekte: Fragekarte, Lineal, Zustandsmarke „Entwurf“; Zahlenstrahl mit Flagge und Avataren (im Code, nicht im Bild gesehen).
- Bewegung: Im CSS belegt: Schätzungen springen nacheinander auf den Strahl, Flagge blendet ein. Ablauf nicht angesehen.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Papier-Fragekarte mit Lineal (VIS-018); Zahlenstrahl mit Flagge und Avataren in der Auflösung; Zustandsmarken Entwurf/abgegeben
- Schwächen: Umgebung bleibt ein leerer brauner Verlauf; Blauer Zusatzregel-Kasten passt nicht zur Papierwelt und meldet nur „Aus“; Handy: Hinweis unter der Karte wird vom Eingabebereich angeschnitten
- Fehlt: Hintergrund Messstube als SVG; Kleine Messwerkzeuge für den Rand; Eigenes Katalogbild
- Empfehlung: Kartentisch mit Maßband und Messzirkel als SVG an den unteren Rändern ergänzen; Zusatzregel-Kasten bei „Aus“ einzeilig und in Papierfarben setzen; Skalenstriche des Lineals in die Fortschrittsleiste übernehmen
- Neues Banner: Einmachglas voller Murmeln neben einer Messlatte mit mehreren farbigen Marken, eine goldene Flagge steckt an der richtigen Höhe.
- **Umgesetzt:** Eine Zahl schätzen und die Abweichung nach der Auflösung am Maßstab ablesen. Ort: Seitliches Licht fällt über das Murmelglas auf Holz vor einer grünen Wand.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 62 von 75 (4 von 19 Kriterien nicht geprüft). Glas und Messlatte rahmen die Papierrolle wie im Banner. Bei der Bienenfrage zeigt das Lineal nach der Auflösung die Schätzungen. Der Endstand nutzt die gemeinsame Rangliste.
- Danach behoben: feinschliff: .kp-act mit 11 px am rechten Rand der mobilen Spielerleiste nur teilweise im Bild.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Schlagfertig

P3: Eigene Welt mit belegten Höhepunkten, es fehlen nur Details in Schreibphase und Lobby.

Vorher (3.49.0):

- Hintergrund: Rote Backsteinwand mit Lichtkegel von oben, als Comedy-Club erkennbar.
- Spielfeld: Aufgabenkarte und zwei Aufgabenfelder in der Schreibphase; Duell-Karten mit VS und Spot laut Code und EXP-019-Bild.
- Oberfläche: Gemeinsame Party-Oberfläche, Eingabe klar; Zusatzregel-Kasten in Blau über der Bühne.
- Spielobjekte: Mikrofon, linierte Karteikarten, Lach-Symbole, Spotlicht, Schild „Standing Ovation“.
- Bewegung: EXP-019 belegt: Spot, Lachen nach Stimmenzahl, Standing Ovation. Dokubild angesehen, Bewegung nicht.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Backsteinwand und Mikrofon (EXP-019); Karteikarten im Duell mit VS-Marke (VIS-019); Lach-Symbole, Spot und Standing Ovation
- Schwächen: Mikrofon klein und am rechten Rand, am Handy ausgeblendet; Schreibphase zeigt die glatte Standardkarte statt der linierten Karteikarte; Lobby zeigt nur die Standardkarte vor der Wand
- Fehlt: Größeres Mikrofon mit Bühnenkante; Eigenes Katalogbild
- Empfehlung: Aufgabenkarte der Schreibphase im Karteikarten-Stil der Antworten zeigen; Mikrofon auf etwa doppelte Größe und eine Bühnenkante unten ergänzen; Zusatzregel-Kasten bei „Aus“ einzeilig halten
- Neues Banner: Zwei Mikrofone Kopf an Kopf im Lichtkegel vor Backsteinwand, unten liegen zwei linierte Karteikarten und eine Rose.
- **Umgesetzt:** Zwei Antwortzettel ausfüllen und im Finale für die besten Pointen stimmen. Ort: Vor der roten Backsteinwand stehen zwei Mikrofone im Lichtkegel zwischen Vorhängen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 59 von 70 (5 von 19 Kriterien nicht geprüft). Das Mikrofonpaar kehrt auf der Bühne wieder. Linierte Zettel markieren die aktive Aufgabe und tragen später die Beiträge zur Wahl. Am Handy stehen sie untereinander.
- Danach behoben: feinschliff: .kp-act mit 11 px am Handyrand nur teilweise im Bild.; stört: Langzeit-QA #20 (3.50.1): Leermeldung ohne Schild auf der Backsteinwand (4,07), Fokus der gewählten Aufgabe nicht zu sehen. → Eigenes Schild (15,89), weißer Rahmen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Wer hat das gesagt?

P1: Austauschbarer Verlauf und Standardkarte; die Zettelidee ist zu Beginn unsichtbar.

Vorher (3.49.0):

- Hintergrund: Glatter violetter Verlauf mit blassen Sprechblasen, kein Ort erkennbar.
- Spielfeld: Schreibphase nur weiße Standardkarte; Zettel mit Siegel und Zuordnungsraster erst später (im Code, nicht im Bild gesehen).
- Oberfläche: Gemeinsame Party-Oberfläche; Zusatzregel-Kasten über der Frage.
- Spielobjekte: Zettel mit rotem Siegel und Avatar-Raster laut CSS; in der Schreibphase nichts davon sichtbar.
- Bewegung: Im CSS nur ein Einblenden der Auflösungskarten; EXP-020 ist geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Anonymer Antwortzettel mit Siegel (VIS-020); Gleiche Darstellung für alle Personen, keine Hinweise auf die Herkunft; Zuordnungsraster, am Handy zweispaltig
- Schwächen: Einstieg ist ohne Titel nicht von anderen Fragespielen zu unterscheiden; Geplanter Gesprächskreis mit warmem Tisch fehlt; Viel leere Fläche um die Karte
- Fehlt: Hintergrund Tischrunde als SVG; Zettelkasten oder Schale als Sammelpunkt; Eigenes Katalogbild
- Empfehlung: Violett durch warme Tischplatte mit Lampenlicht ersetzen; Frage schon in der Schreibphase als Zettel mit Siegel zeigen; Abgegebene Antworten als gleiche, namenlose gefaltete Zettel in einer Schale zählen
- Neues Banner: Schale mit gefalteten Zetteln auf rundem Tisch, eine Hand hält einen versiegelten Zettel, ringsum leere Stühle im Lampenlicht.
- **Umgesetzt:** Eine Antwort anonym in die Schale legen und später den Verfasser am Tisch erraten. Ort: Der runde Holztisch mit blauen Stühlen, Kaffee und Siegelbriefen wirft Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 70 (5 von 19 Kriterien nicht geprüft). Der Umschlag aus dem Banner wird zum Frageblatt. Die anonyme Antwort erscheint später über den Tasten zur Personenwahl. Am Handy fehlen die äußeren Stühle.
- Danach behoben: feinschliff: .kp-act am rechten Rand der schmalen Spielerleiste angeschnitten.; Hinweis „Noch nicht geantwortet“ mit genug Kontrast.; stört: Nachprüfung zu 3.50.1: „Antwort abgegeben“ und die eigene Antwort hatten zu wenig Kontrast (3,69 und 3,39). → 12,57 und 4,94.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Zahlenzoo

P1: Kein Tierpark im Hintergrund, Emoji statt eigener Tiere, graue Leerfläche in der Antwortphase.

Vorher (3.49.0):

- Hintergrund: Dunkelblauer Standardverlauf der Solo-Aufgaben, gleich wie bei drei weiteren Spielen. Kein Tierpark.
- Spielfeld: Kurz ein grüner Gehege-Kasten mit Papierzeilen (Dokubild), danach nur ein grauer Kasten „Vorbei!“.
- Oberfläche: Gemeinsame Party-Oberfläche mit Zahleneingabe, Ablauf klar.
- Spielobjekte: Tiere sind Emoji (Katze, Hund, Hase, Frosch, Maus), etwa 30 Pixel groß.
- Bewegung: Im CSS belegt: Tiere poppen auf. Sie laufen nicht herein oder hinaus, wie es die Regeln beschreiben.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Gehege-Zeilen mit Tiernamen auf Papiergrund (VIS-031); Frage getrennt von den Tieren; Zeit- und Tierart-Marken
- Schwächen: Tiere sind kleine System-Emoji und sehen je Gerät anders aus; Phase nach dem Zeigen besteht aus grauem Kasten ohne Welt; Blauer Hintergrund widerspricht dem Tierpark
- Fehlt: Fünf eigene Tier-SVG; Zaun, Tor und Wiese als Kulisse; Eigenes Katalogbild
- Empfehlung: Fünf Tiere als SVG im Strich der Küchenzutaten zeichnen und größer setzen; Wiese mit Zaun und Himmel als Hintergrund der ganzen Spielfläche; „Vorbei!“ als geschlossenes Gehegetor zeigen, ohne Anzahl anzudeuten
- Neues Banner: Offenes Gehegetor, durch das Mäuse und Frösche hinein und Hasen hinaus laufen, davor ein Zählbrett mit Strichgruppen.
- **Umgesetzt:** Auf einer Tafel die Tiere der gefragten Art zählen und die Anzahl eingeben. Ort: Helles Tageslicht auf dem Weg zwischen Teich und Futtereimer, dahinter Bäume und ein Lattenzaun.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 59 von 70 (5 von 19 Kriterien nicht geprüft). Das Banner verbindet Tiere und Strichliste. Im Gehege der Spielansicht haben Frösche und Hunde jeweils eine eigene beschriftete Zeile. Die Frage bleibt über der Tafel.
- Danach behoben: feinschliff: .kp-act auf 390 px am Rand teilweise sichtbar.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Gedächtnisküche

P2: Zutaten und Brett sind eigen, die Umgebung ist der blaue Standard.

Vorher (3.49.0):

- Hintergrund: Dunkelblauer Standardverlauf der Solo-Aufgaben, ohne Bezug zur Küche.
- Spielfeld: Brauner Kasten mit Holzbrett und acht Zutatenkarten, darüber nummerierte Plätze.
- Oberfläche: Klare Reihenfolge von Aufgabe, Plätzen und Zutaten; große Tippflächen.
- Spielobjekte: Acht eigene SVG-Zutaten, Rezeptkarte beim Merken, Schneidebrett.
- Bewegung: Keine eigene Animation im CSS oder Spielcode gefunden; Bewegung nicht geprüft.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Acht eigene SVG-Zutaten (VIS-032); Rezeptkarte beim Merken; Holzbrett und nummerierte Plätze
- Schwächen: Blauer Hintergrund lässt das Küchenbrett in einer fremden Umgebung schweben; Unten steht noch „Merk dir die Zutaten“, während oben schon nachgekocht wird; Ziffern an den Plätzen nur 10 Pixel groß
- Fehlt: Küchenrückwand als SVG; Topf oder Schüssel als Ziel; Eigenes Katalogbild
- Empfehlung: Küchenwand mit Fliesen und Arbeitsplatte als Hintergrund setzen; Hinweiszeile beim Phasenwechsel aktualisieren; Plätze als Schälchen auf der Arbeitsplatte zeichnen, Ziffern ab 14 Pixel
- Neues Banner: Holzbrett mit Möhre, Tomate, Käse und Pilz in einer Reihe, dahinter eine Rezeptkarte, die sich gerade umdreht.
- **Umgesetzt:** Zutaten merken und dann in derselben Reihenfolge auf dem Schneidebrett antippen. Ort: Blau gemusterte Fliesen, Holzbrett und Topf mit kurzen Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 64 von 70 (5 von 19 Kriterien nicht geprüft). Möhre und Tomate aus dem Banner finden sich in der Auswahl wieder. Die einzelne Zutat weicht drei Mulden und acht beschrifteten Tasten. Das Brett füllt am Handy die Breite.
- Danach behoben: feinschliff: .kp-act liegt auf dem Handy zum Teil außerhalb des ersten Ausschnitts.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Pfeilfieber

P2: Saubere, gut bedienbare Tafel; die Welt dahinter fehlt.

Vorher (3.49.0):

- Hintergrund: Dunkelblauer Standardverlauf der Solo-Aufgaben; das Pult liegt ohne Umgebung darauf.
- Spielfeld: Signaltafel mit Linien, Folgepfeilen und Steuerkreuz, sehr lesbar.
- Oberfläche: Nächster Pfeil durch Farbe, Rahmen und Dreieck markiert; große Tasten.
- Spielobjekte: Umrandete Pfeile und Tasten aus Schriftzeichen, keine gezeichneten Signale.
- Bewegung: Keine eigene Animation im CSS gefunden; der Verzicht auf Blinken ist gewollt. Bewegung nicht geprüft.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Signalstation in Blau, Creme und Orange (VIS-033); Folgepfeile mit Marken zusätzlich zur Farbe; Steuerkreuz mit Pfeiltasten und Wischen
- Schwächen: „Signalstation“ steht nur als Wort da, kein Gegenstand zeigt sie; Zwei gleichartige Fortschrittsleisten direkt untereinander; Pult und Hintergrund haben fast dieselbe Farbe
- Fehlt: Signalmast oder Stellwerk als SVG; Gezeichnete Pfeilsignale; Eigenes Katalogbild
- Empfehlung: Pfeile als runde Bahnsignale mit eigenem SVG-Zeichen darstellen; Gleisbild mit Signalmasten als ruhigen Hintergrund zeichnen; Zeitleiste als Skala am Pultrand von der Rundenleiste unterscheiden
- Neues Banner: Signalmast mit vier runden Pfeilscheiben im Abendlicht, eine leuchtet orange, davor ein Stellpult mit Tastenkreuz.
- **Umgesetzt:** Die vorgegebene Folge über ein Steuerkreuz wie am Stellpult nachspielen. Ort: Ein dunkelblaues Stellwerk mit gelben Signallampen vor der untergehenden Sonne.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 64 von 70 (5 von 19 Kriterien nicht geprüft). Die gelbe Richtung aus dem Banner wird im Spiel mit einem Dreieck markiert. Im zweiten Bild rückt der Marker zum nächsten Pfeil. Große Tasten bleiben darunter.
- Danach behoben: feinschliff: .kp-act auf 390 px am Rand nur teilweise im Bild.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Sortierstation

P2: Station erkennbar, aber stehendes Band, Rasterlücke und fremder Hintergrund.

Vorher (3.49.0):

- Hintergrund: Dunkelblauer Standardverlauf der Solo-Aufgaben, kein Lagerraum.
- Spielfeld: Kasten mit Warnstreifen, Förderband und Kisten; bei zwei Kisten bleibt rechts eine Lücke.
- Oberfläche: Regel immer am selben Ort, Zeit und Punkte sichtbar, Tasten 1 bis 3.
- Spielobjekte: Kreis, Quadrat und Dreieck als Ware; Kisten sind braune Knöpfe mit Farbfeld.
- Bewegung: Das Ding steht laut Code fest in der Bandmitte, nur eine Zeitleiste läuft. Keine Bandbewegung.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Regelband mit Warnstreifen an festem Ort (VIS-034); Förderband und Zielkisten; Buchstabe auf dem Ding als Hilfe zusätzlich zur Farbe
- Schwächen: Band bewegt sich nicht, obwohl das Spiel vom vorbeifahrenden Ding lebt; Zwei Kisten stehen links, die dritte Spalte bleibt leer; Kopfzeile ist eingerückt, unter der Regel schauen Streifenreste hervor
- Fehlt: Pakete als SVG statt Grundformen; Offene Kisten von vorn; Lagerhalle als Kulisse; Eigenes Katalogbild
- Empfehlung: Ding entsprechend der Restzeit über das Band schieben, bei wenig Bewegung stehen lassen; Kistenraster nach Zahl der Kisten ausrichten; Kopfzeile strecken, Regelfeld deckend füllen; Lagerhalle als Hintergrund
- Neues Banner: Förderband von schräg oben mit rotem, blauem und gelbem Paket, das vorderste kippt in die passende farbige Kiste.
- **Umgesetzt:** Das vorderste Objekt vom Band der passenden beschrifteten Kiste zuordnen. Ort: Hängelampen über grauem Förderband zwischen Kartons, Rolltor und Sackkarre.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 70 (5 von 19 Kriterien nicht geprüft). Im kleinen Banner berührt das blaue Paket seine Kiste. Im Spiel steht die aktuelle Regel zwischen Warnstreifen. Auf dem Handy entfallen die Tastenkürzel an den Kisten.
- Danach behoben: feinschliff: .kp-act am Rand der mobilen Spielerleiste teilweise im Bild.
- Bewusst so belassen: feinschliff: scripts/banner/party-b.mjs:82 Blaues Paket und Rand der Kiste verschmelzen im kleinen Ausschnitt. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Tickendes Paket

P2: Eigenes Objekt und klare Lage, aber leerer Hintergrund und kein eigener Schlüsselmoment.

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf mit warmem Licht, ruhig, ohne erkennbaren Ort.
- Spielfeld: Akte mit Paket im Kreis und Aufgabenkarte mit großem Buchstaben, klar gegliedert.
- Oberfläche: Paketbesitz an Titel, Rahmen und Sitzplatz erkennbar; Zeit im Kopf rot.
- Spielobjekte: Gezeichnetes Paket mit Siegel, Aufgabenkarte, Papiermarken für genannte Wörter (letztere im Code).
- Bewegung: Keine eigene Animation gefunden, Klangsignale im Code. Weitergabe und Explosion nicht angesehen; EXP-035 geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Paket mit Siegel und Aufgabenkarte (VIS-035); Marke „Zünder verborgen“ und statische Darstellung ohne Scheincountdown; Goldener Ring, wenn das Paket bei einem ist
- Schwächen: Paket liegt klein im Kreis statt bei der Person am Tisch; Hintergrund ohne Paketablage; Handy: Platzhalter im Eingabefeld abgeschnitten, Feld schmaler als der Knopf
- Fehlt: Paketablage als Kulisse; Paketzustände offen und geplatzt; Eigenes Katalogbild
- Empfehlung: Tisch einer Poststelle mit Schnur, Stempel und Lampe als Hintergrund zeichnen; Kleines Paket-Zeichen am Sitzplatz der Person zeigen, die es hat; Eingabefeld am Handy breiter setzen
- Neues Banner: Verschnürtes Paket mit rotem Siegel und glimmender Schnur, das über einen Tisch von einer Hand zur nächsten rutscht.
- **Umgesetzt:** Zum gestempelten Buchstaben ein Wort aus der geforderten Kategorie eingeben und das Paket weitergeben. Ort: Warmes Lampenlicht am Packtisch mit braunem Papier, Bindfaden und dunklen Brieffächern.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 63 von 70 (5 von 19 Kriterien nicht geprüft). Im Banner wechseln die Hände am Paket. Im Spiel zeigt der Stempel den Buchstaben, unter dem Paket stehen bereits genannte Wörter. Mobil rückt das Paket unter den Brief.
- Danach behoben: feinschliff: .kp-txt small zeigt den Status am Handy unter 14 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Werwolf

P2: Rollenkarten und Höhepunkte sind stark, das Dorf selbst fehlt.

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf ohne Dorf; er bleibt laut Dokubild auch am Tag gleich.
- Spielfeld: Tafel „Dorfplatz“ mit Mond oder Sonne und Rollenkarte aus Holz; Personen sitzen ringsum.
- Oberfläche: Phase, Rolle und nächste Aktion gut lesbar; Phase steht dreifach da.
- Spielobjekte: Holztafel mit Rollenzeichen, Himmelskörper, umdrehende Tafeln beim Ausscheiden.
- Bewegung: EXP-036 belegt: Tag/Nacht-Wechsel, umdrehende Tafel, Vollmond oder Sonne am Ende. Dokubilder angesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Holztafeln mit eigenen Rollenzeichen (EXP-036); Wechsel von Mond und Sonne nach öffentlicher Phase; Private Rollenkarte, stumme Nachtaktionen
- Schwächen: Geplante Dorfsilhouette ist nirgends zu sehen; Himmel wechselt nur im Kasten, der Rest bleibt violett; Phase steht im Titel, als Marke und noch einmal als Feld
- Fehlt: Dorfsilhouette als SVG; Tag- und Nachtfassung der Kulisse; Eigenes Katalogbild
- Empfehlung: Dorfsilhouette mit Dächern und Brunnen unten über die ganze Fläche zeichnen; Hintergrundfarbe mit der öffentlichen Phase wechseln; Doppeltes Phasenfeld einsparen
- Neues Banner: Fachwerkdächer unter großem Vollmond, der Schatten eines Wolfs fällt auf den Brunnen, ein Fenster leuchtet noch.
- **Umgesetzt:** Auf der Dorftafel die eigene Rolle lesen und darunter das Ziel der Nachtaktion auswählen. Ort: Fachwerkhäuser, warme Fenster und Brunnen im blauen Mondlicht. Ein Holzdach schützt die Dorftafel.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 58 von 70 (5 von 19 Kriterien nicht geprüft). Der Wolfsschatten im Banner kündigt die Nacht an. Im Spiel wechseln Tafel und Schaltflächen je nach eigener Rolle. Bei Hexe und Amor rutscht der Nachtzettel mobil unter den sichtbaren Bereich.
- Danach behoben: stört: .ww-village und .ww-stage benötigen in der Nacht am Handy Scrollen, um den vollständigen Phasentext zu lesen.; feinschliff: .kp-txt small bleibt unter 14 px.; stört: Langzeit-QA #21 (3.50.2): Am Partieende lag der Schein von Sonne oder Mond über Knöpfen und Texten („Nochmal“ 4,35 statt 4,5). → Er färbt nur noch den Dorfplatz hinter der Tafel.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Wer bin ich?

P2: Idee verständlich und lesbar, aber die Zettel sitzen nicht auf Stirnen und der Hintergrund ist beliebig.

Vorher (3.49.0):

- Hintergrund: Glatter blauer Verlauf, vom geplanten Ratesalon ist nichts zu sehen.
- Spielfeld: Pflaumenfarbener Kasten mit gelben Karten und Haftnotizen je Person.
- Oberfläche: Eigener Zettel ist verdeckt und erklärt; „Begriffe werden geschrieben“ steht doppelt.
- Spielobjekte: Gelbe Haftnotizen, aber auf gelben Karten statt auf Stirnen; Schloss ist ein Emoji.
- Bewegung: Im CSS belegt: erratener Zettel fliegt auf und dreht sich. Nicht angesehen.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Stirnzettel mit eigenem verdecktem Zettel (VIS-037); Zettel dreht sich beim Erraten; Große farbige Antwortknöpfe Ja, Nein, Weiß nicht
- Schwächen: Zettel kleben auf gelben Karten, der Witz mit der Stirn geht verloren; Avatare winzig, alle gleich; Hintergrund ohne Bezug, unten viel leere Fläche
- Fehlt: Kopf-Silhouetten als Träger der Zettel; Salon-Kulisse; Eigenes Katalogbild nur als Breitfassung
- Empfehlung: Karte durch Schulter-Kopf-Silhouette ersetzen und den Zettel auf die Stirn setzen; Sessel und Lampe als ruhige Kulisse am Rand; Doppelte Statuszeile streichen, Schloss als SVG
- Neues Banner: Vier Köpfe von vorn um einen Tisch, jeder mit gelbem leerem Zettel auf der Stirn, einer blickt fragend nach oben.
- **Umgesetzt:** Einen Begriff für einen Mitspieler schreiben. Der verdeckte eigene Stirnzettel bleibt schraffiert. Ort: Die Stehlampe beleuchtet das rote Sofa vor blau gestreifter Tapete und gerahmten Bildern.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 59 von 70 (5 von 19 Kriterien nicht geprüft). Das Trio mit Stirnzetteln aus dem Banner sitzt im Spiel mit Namensschildern auf dem Sofa. Mobil sind erst zwei von vier Figuren sichtbar, die Eingabe nennt schon die Zielperson.
- Danach behoben: stört: .wb-table zeigt bei vier Plätzen auf 390 px nur die erste Reihe ohne Scrollen.; feinschliff: .kp-txt small bleibt unter 14 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Kritzelpost

P2: Auflösung ist eigenständig, der Einstieg fast leer.

Vorher (3.49.0):

- Hintergrund: Dunkelbrauner Verlauf mit großem blassem Stift; kein Postatelier.
- Spielfeld: Schritt 1 zeigt nur eine Papierleiste, darunter mehr als die halbe Fläche leer.
- Oberfläche: Aufgabe steht nur im Eingabebereich, die Papierkarte nennt bloß den Schritt.
- Spielobjekte: Poststempel mit Schrittnummer, Siegel, Briefmarken mit Eule, Stempel „Zugestellt!“.
- Bewegung: EXP-038 belegt: Stempel, abspulende Ketten, „Zugestellt!“. Dokubild angesehen, Bewegung nicht.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Poststempel und Briefmarken (EXP-038); Ketten als Poststrecke mit Zustellstempel; Papierkarte und Zeichenfläche im Papierrahmen (VIS-038)
- Schwächen: Erster Schritt wirkt unfertig: Leiste oben, sonst Leere; Umschlag oder Briefbogen fehlt als Träger der eigenen Eingabe; Farbwelt fast gleich mit Story-Chaos und Tickendes Paket
- Fehlt: Briefumschlag als SVG; Sortierfächer eines Postamts; Eigenes Katalogbild
- Empfehlung: Im Schreibschritt einen großen leeren Umschlag mit Stempelfeld in die Fläche legen; Postfächer hinter der Karte zeichnen; Weg der Kette als Reihe kleiner Umschläge mit aktueller Station zeigen
- Neues Banner: Kette aus drei Umschlägen: aus dem ersten ragt eine Katzenkritzelei, die im letzten zur Kartoffel mit Schnurrhaaren geworden ist.
- **Umgesetzt:** Eine Kette aus Texten und Zeichnungen als Reihe kleiner Briefe verfolgen. Ort: Hellblaue Umschläge mit rotem Stempel am grünen Schalter vor einem hölzernen Sortierregal. Die Schatten fallen nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 70 (5 von 19 Kriterien nicht geprüft). Auf dem Banner ändert sich die Katze von Brief zu Brief. Im Spiel sind Schrittzahl und aktueller Umschlag auf der Postsendung markiert.
- Danach behoben: feinschliff: .kp-txt small bleibt unter 14 px.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Fokus auf der gewählten Farbe nicht zu sehen. → Weißer Rahmen mit dunklem Saum.
- Bewusst so belassen: feinschliff: scripts/banner/party-a.mjs:76 Im Quadrat fehlt die Verwandlung auf den äußeren Briefen. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Bildunterschrift

P1: Zu Beginn nur gemeinsame Zeichenfläche auf Grau, die Ausstellungsidee fehlt.

Vorher (3.49.0):

- Hintergrund: Grauer Verlauf; von Galerie oder Wand ist nichts zu erkennen.
- Spielfeld: Zeichenphase mit weißer Fläche und gemeinsamer Werkzeugleiste; unterer Teil liegt bei 1440x900 hinter dem Eingabebereich.
- Oberfläche: Begriff, Farben und Abgabe klar, aber Standardwerkzeuge des Zeichen-Bausteins.
- Spielobjekte: Passepartout und Bildunterschriften mit Serifen erst nach dem Zeichnen (im CSS, nicht im Bild gesehen).
- Bewegung: Keine eigene Animation gefunden; EXP-039 ist geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Passepartout-Rahmen um das fertige Bild (VIS-039); Bildunterschriften in Serifenschrift mit Anführungszeichen; Namen erst bei der Auflösung
- Schwächen: Ausstellung in der Zeichenphase und Lobby unsichtbar; Zeichenfläche am Desktop unten angeschnitten, man muss scrollen; Nahe an Malen & Raten: gleicher Aufbau in Grau
- Fehlt: Galeriewand mit Bilderschiene; Messingschild für Unterschriften; Eigenes Katalogbild
- Empfehlung: Helle Galeriewand mit Schiene und Bodenleiste zeichnen; Schon die leere Leinwand im Passepartout zeigen; Unterschriften als Museumsschilder unter dem Bild anordnen; Zeichenfläche an die Höhe anpassen
- Neues Banner: Gerahmte Krakelzeichnung eines Kopfhörers an heller Galeriewand, darunter drei leere Messingschilder zur Auswahl.
- **Umgesetzt:** Ein Wort vom Museumsschild ablesen und es im Rahmen als Bild für die Gruppe zeichnen. Ort: Heller Lichtkegel an der Galeriewand, Goldschilder unter den Bildern und eine Vase auf dem Sockel.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 70 (5 von 19 Kriterien nicht geprüft). Das Kopfhörerbild im Banner hängt über drei Schildern. Die Aufgabe steht im Spiel über dem Zeichenrahmen. Mobil verteilen sich Farben und Werkzeuge auf zwei Zeilen.
- Danach behoben: feinschliff: bildunterschrift.css:25 Der Hinweis unter dem Zeichenrahmen ist nur 13 px groß.; stört: Nachprüfung zu 3.50.1: Namen in der Endrangliste kaum lesbar (1,07). → 14,56.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Fokus auf der gewählten Farbe nicht zu sehen. → Weißer Rahmen mit dunklem Saum.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Meme-Duell

P1: Einziges Spiel der Gruppe ohne abgeschlossenes Design, Vorlagen wirken wie Platzhalter.

Vorher (3.49.0):

- Hintergrund: Graugrüner Verlauf ohne Bezug.
- Spielfeld: Großer dunkler Kasten: Bildvorlage links, für die Jury rechts nur „Warten auf die Beiträge.“ und viel Leere.
- Oberfläche: Jury-Rolle und Runde als kleine Marken; was zu tun ist, bleibt für die Jury dünn beschrieben.
- Spielobjekte: 18 eigene Vorlagen im Code (je zwei Farbfassungen) als Linienzeichen, im Bild ein Balkendiagramm wie ein App-Symbol.
- Bewegung: Im CSS nur kurzes Einblenden der Karten, ein Klangsignal im Code. EXP geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Drei Spielarten samt Editor mit Textfeldern; Eigene Vorlagen ohne fremde Bilder; Private Raumbilder und PNG-Export
- Schwächen: Vorlagen sind Symbole ohne Situation, daran entzündet sich kaum ein Witz; VIS-112 steht noch auf geplant, keine eigene Welt; Wartezustand lässt rund die Hälfte der Tafel leer
- Fehlt: Vorlagen als kleine Szenen mit Figuren; Kulisse; Verdeckte Beitragskarten; Eigenes Katalogbild
- Empfehlung: Vorlagen zu kleinen SVG-Szenen mit Figur und Missgeschick ausbauen; Verdeckte Kartenrücken je Beitrag im leeren Bereich zeigen; Hintergrund als Pinnwand mit Klebestreifen
- Neues Banner: Zwei gerahmte Bildkarten prallen aneinander: links verschütteter Kaffee, rechts wankender Kistenstapel, je mit leerem Textbalken.
- **Umgesetzt:** Die Jury sieht das aktuelle Bild und die verdeckten Beiträge als angeheftete Fotos. Ort: Von links erhellte Korkplatte mit Holzrahmen vor einer grünen Filzwand mit bunten Zetteln.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 58 von 70 (5 von 19 Kriterien nicht geprüft). Im quadratischen Banner drängt der Blitz die Tasse an den Rand. Im Spiel liegen drei Fotorücken neben dem Bild, am Handy darunter. Der Wartetext ist in beiden Ansichten erkennbar.
- Danach behoben: feinschliff: .kp-txt small bleibt unter 14 px.
- Bewusst so belassen: feinschliff: scripts/banner/party-a.mjs:101 Tasse und Kartons geraten im Listenausschnitt an die Ränder. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Malen & Raten

P2: Palette und Goldrahmen sind eigen, Hintergrund und angeschnittene Leinwand sind Lücken.

Vorher (3.49.0):

- Hintergrund: Blauer Verlauf; das Atelier entsteht nur durch Palette und Rahmen.
- Spielfeld: Weiße Leinwand im Holzrahmen; unterer Rand bei 1440x900 hinter dem Eingabebereich.
- Oberfläche: Farben groß und gut greifbar; „Leeren“ liegt dunkel auf Holz und wirkt gedämpft.
- Spielobjekte: Holzpalette mit Farbklecksen, Holzrahmen, Goldrahmen, Galeriewand.
- Bewegung: EXP-040 belegt: Goldrahmen nach erster Lösung, Galerie des Abends, pulsierende Uhr. Dokubilder angesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Holzpalette und Holzrahmen (EXP-040); Goldener Rahmen nach der ersten richtigen Lösung; Galerie des Abends, wenn alle es erraten
- Schwächen: Zeichenfläche am Desktop unten angeschnitten, man muss scrollen; Glatte Standardkarte für den Begriff passt nicht zum Holz; Palette am Handy dreizeilig, „Leeren“ steht allein
- Fehlt: Atelierwand mit Staffelei; Zettel für den Begriff; Eigenes Katalogbild
- Empfehlung: Atelier mit Staffeleibeinen und Farbtöpfen seitlich der Leinwand zeichnen; Leinwand an die freie Höhe anpassen; Begriff als angehefteten Zettel gestalten, Palette am Handy zweizeilig ordnen
- Neues Banner: Staffelei mit halb fertigem Spinnennetz, Holzpalette mit Farbklecksen davor, von rechts zeigen Hände begeistert darauf.
- **Umgesetzt:** Den angehefteten Begriff lesen und auf der Staffelei live für die Mitspieler zeichnen. Ort: Tageslicht vom linken Fenster trifft auf die Holzstaffelei vor einer rosafarbenen Wand mit Farben und Pinseln.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 70 (5 von 19 Kriterien nicht geprüft). Das Boot im Banner ist halb gezeichnet. Dieselbe Staffelei trägt im Spiel den Begriff, die Palette und die weiße Zeichenfläche. Der Hinweis über automatisches Teilen steht unten.
- Danach behoben: feinschliff: malen-raten.css:25 Der Hinweis zur Stiftführung hat 13 px.; stört: Nachprüfung zu 3.50.1: Namen in der Endrangliste kaum lesbar (1,04). → 14,98.; stört: Nachprüfung zu 3.50.1, gleiche Ursache wie Präsident: Fokus auf der gewählten Farbe nicht zu sehen. → Weißer Rahmen mit dunklem Saum.; stört: Nachprüfung zu 3.50.1: „… ist noch nicht richtig“ stand hell auf dem hellen Zettel (1,22). → Dunkle Schrift.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Bröckelboden

P2: Zustände sind lesbar, aber die Idee der schwebenden Plattform ist kaum zu sehen

Vorher (3.49.0):

- Hintergrund: Grüner Verlauf nach Dunkelgrau hinter dem Feld, kein Abgrund sichtbar
- Spielfeld: Canvas 900×600, gezeichnet in public/games/realtime-kit.js (Zweig „floor“); Rahmen in broeckelboden.css
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms
- Spielobjekte: Grüngraue Kacheln, angetretene ocker mit Risslinie, kurz vor dem Bruch rotbraun; Figuren sind Kreise mit Avatar
- Bewegung: Im Code: Figuren gleiten zwischen Server-Frames, Rissfarbe wechselt nach Zeit. Kein Absturz und kein Splittern vorhanden; Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-041: Steinrahmen und große Tasten; Drei klar unterscheidbare Bruchzustände mit Risslinie
- Schwächen: Löcher sind im Code nur kleine rötliche Quadrate, keine Tiefe; Plattform schwebt nicht, sie wirkt wie ein Tabellenraster; Lobby ist die Standardkarte ohne eigene Szene; Zone-Zeile in Versalien mit 11 px (Handy 10,4 px), unter der 14-px-Grenze
- Fehlt: Abgrundkulisse; Steinkachel mit Kantenlicht; Loch mit Tiefe
- Empfehlung: Kulisse über den vorhandenen backdrop-Haken: Kacheln mit Kantenlicht, Loch als dunkler Schacht; Umgebung in .kg-main als SVG: Felswände, die nach unten im Dunkel verschwinden; Bruch zeigen: Kachel kippt und wird kleiner, bei reduzierter Bewegung nur Zustandswechsel
- Neues Banner: Schräger Blick auf eine schwebende Steinplattform, eine Figur springt, hinter ihr stürzen gerissene Platten in die Tiefe
- **Umgesetzt:** Wegrennen, bevor der Boden unter den Füßen zerbricht. Risse in den Trittsteinen zeigen den drohenden Absturz. Ort: Moosige Steinplatten über einer dunklen Grube, Licht auf den Oberkanten und Schatten an den Felswänden.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 50 von 70 (5 von 19 Kriterien nicht geprüft). Das Banner zeigt den Sprung vom brechenden Stein. Nach dem Start sieht man ockerfarbene Risse, am Ende die Rangliste im allgemeinen Ergebnisfenster. Mobil steht das Steuerkreuz direkt unter den Punkten.
- Danach behoben: feinschliff: .rt-scores setzt bei 390 px den vierten Platz allein in eine breite zweite Zeile.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Kronenjagd

P3: Eigene Welt mit EXP-Paket ist da, offen sind Kreuzung, Umgebung und Lobby

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf um das Feld, keine Hofmauer außerhalb der Arena
- Spielfeld: Canvas 900×600: Burghof, Krone und Banner in public/games/kronenjagd/experience.js, Figuren in realtime-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Tasten violett-gold
- Spielobjekte: Gezeichnete Krone mit Steinen, Thron, roter Teppich im Kreuz, Figuren als Kreise mit Avatar
- Bewegung: Im Code: Krone springt im Bogen, Zähler hüpft, Banner nach 30 s Herrschaft; ruhige Fassung vorhanden. Ablauf nicht gesehen
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: VIS-042: Goldrahmen und violette Tasten; EXP-042: Burghof, Kronenbogen, Thronsaal-Banner und Töne
- Schwächen: Goldlinien der Teppiche laufen in der Mitte durcheinander und hinter dem Thron weiter; Thron ist klein und wird von Krone und Namen verdeckt; Lobby ist die Standardkarte und zeigt den Burghof nicht; Zone-Zeile in Versalien mit 11 px (Handy 10,4 px), unter der 14-px-Grenze
- Fehlt: Hofmauer als Außenrand; Lobbybild mit Burghof
- Empfehlung: Teppichkreuz sauber fügen: Borten an der Kreuzung aussparen, rundes Mittelstück unter den Thron; Außenfläche als SVG-Hofmauer mit Zinnen und Fahnen in .kg-main; Lobby mit eigener Szene aus denselben Zeichenteilen
- Neues Banner: Goldene Krone fliegt im Bogen über roten Teppich, zwei Verfolger strecken sich danach, leerer Thron dahinter
- **Umgesetzt:** Zur Krone auf der Kreuzung laufen. Die Teppiche führen aus allen Richtungen zur Mitte. Ort: Violetter Burghof mit vier Türmen, weinrotem Teppich, goldenen Säumen und seitlichen Schlagschatten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Zwei Hände greifen nach der goldenen Krone. Nach dem Countdown liegt sie auf dem runden Sockel am Teppichkreuz. Gold umrandete Richtungstasten bleiben am Handy zusammen.
- Danach behoben: feinschliff: .rt-scores hebt mobil den vierten Platz durch eine ganze Zeile hervor.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Laser-Hüpfer

P1: Leeres Standardraster ohne Halle, Laser haben keine Quelle

Vorher (3.49.0):

- Hintergrund: Blaugrauer Verlauf nach Schwarz, kein Raum
- Spielfeld: Canvas 900×600, vollständig in public/games/realtime-kit.js (allgemeiner Zweig mit 60er-Raster); Rahmen in laser-huepfer.css
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; dazu große Sprungtaste
- Spielobjekte: Warnlinie gelb gestrichelt, Laser rot mit Schein, sonst leeres dunkles Raster; Figuren als Kreise mit Avatar
- Bewegung: Im Code: Sprung hebt die Figur an, Schatten bleibt am Boden, Laser wandert. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-043: kühler Rahmen, Sprungtaste neben dem Steuerkreuz; Warnung gestrichelt, Gefahr durchgezogen: nicht nur Farbe
- Schwächen: Feld ist bis auf die Warnlinie leer, keine Laserquelle, keine Halle; Blauer Schein um den Rahmen ohne Aufgabe; Raster aus der CSS-Datei liegt unter der gefüllten Zeichenfläche und bleibt unsichtbar; Lobby ist die Standardkarte
- Fehlt: Hallenboden mit Bodenmarken; Laser-Emitter an den Rändern
- Empfehlung: Eigene Kulisse im backdrop-Haken: Hallenboden mit Fugen, Laufschienen und Emittern am Rand; Emitter an der Warnseite leuchten lassen, damit Richtung und Quelle klar sind; Umgebung als Technikraum mit Paneelen in .kg-main statt Verlauf, Rahmenschein entfernen
- Neues Banner: Figur im hohen Sprung über einen roten Laserbalken, der quer durch eine dunkle Halle zwischen zwei Emittern läuft
- **Umgesetzt:** Zur Warnung den Sprung vorbereiten. Die Schienen am Rand zeigen die Bahn des Lasers. Ort: Graublaue Versuchshalle mit Stahlplatten, oben beleuchteten Schaltkästen, Kabeln und gelbschwarzen Sperrstreifen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner springt die Figur über den roten Strahl. Die erste Warnung erscheint am oberen Rand, der Knopf wechselt von „Lädt …“ zu „Springen“. Mobil stehen Sprung und Richtung getrennt.
- Danach behoben: feinschliff: realtime-kit.js:240 zeigt beim Countdown „Lädt …“, obwohl der erste Sprung noch bevorsteht.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Story-Chaos

P1: Ein Zettel auf Braun; die tragende Idee der gefalteten Geschichte ist nicht dargestellt.

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf mit blassem Zeitungssymbol, fast gleich mit Kritzelpost.
- Spielfeld: Überschrift und ein Papierzettel mit dem letzten Satz, sonst leer.
- Oberfläche: Nächster Schritt klar; Textfeld ist dunkler Standard statt Papier.
- Spielobjekte: Ein Zettel mit goldener Kante; die wachsende Geschichte ist nicht als Gegenstand zu sehen.
- Bewegung: Keine eigene Animation gefunden; EXP-059 ist geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Zettel mit nur dem letzten Satz (VIS-059); Frühere Sätze bleiben bis zum Ende verborgen; Gut lesbare Schriftgröße und Umbruch
- Schwächen: Kein Buch, keine Rolle, kein Papierstapel zeigt die gemeinsame Geschichte; Fortschritt 0 / 8 nur als Text; Papieratelier nur an der Farbe zu erahnen
- Fehlt: Gefaltete Papierrolle mit Knicken; Schreibtisch-Kulisse; Eigenes Katalogbild
- Empfehlung: Geschichte als gefalteten Papierstreifen zeigen: je Satz ein verdeckter Knick, nur der letzte offen; Schreibtisch mit Tinte und Lampe zeichnen; Eingabefeld als Fortsetzung des Papiers gestalten
- Neues Banner: Langer im Zickzack gefalteter Papierstreifen, aus den Falten schauen ein Drache, ein Koffer und ein Fisch, nur das Ende ist offen.
- **Umgesetzt:** Den zuletzt sichtbaren Satz lesen und die Geschichte auf dem nächsten Blatt fortsetzen. Ort: Rote Schreibtischlampe über blauem Tisch mit Feder, Schere und cremefarbenem Papier.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 49 von 70 (5 von 19 Kriterien nicht geprüft). Das Faltblatt im Banner verbindet verschiedene Figuren. Im Spiel stehen zwei Papierflächen übereinander. Beim ersten Zug bezeichnet die obere den Startauftrag als letzten Satz.
- Danach behoben: stört: .story-table erhält am Desktop 55 Prozent und am Handy 47 Prozent der Fläche. Das Eingabefeld nimmt viel Raum ein.; feinschliff: story-chaos.js:16 Die Überschrift „Der letzte Satz“ erscheint bereits vor dem ersten Beitrag.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Zahlenreihe

P2: Als nüchternes Rätsel funktionsfähig, aber Sequenzkarten sind unsichtbar und die Seite ist austauschbar.

Vorher (3.49.0):

- Hintergrund: Anthrazitfarbener Verlauf mit blassem Zahlenstrahl, neutral.
- Spielfeld: Helle Karte mit Zahlenfolge und gestrichelter Lücke, ruhig und lesbar.
- Oberfläche: Sehr klar: Folge, Lücke, Eingabe. Überschrift in der Mehrzahl, obwohl hier eine Zahl fehlt.
- Spielobjekte: Sequenzkarten sind auf dem hellen Grund praktisch unsichtbar, nur die Lücke hat einen Rahmen.
- Bewegung: Keine eigene Animation gefunden; für ein nüchternes Rätsel vertretbar.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Ruhige Karte mit hervorgehobener Lücke (VIS-085); Umbruch langer Folgen; Große Eingabe
- Schwächen: Karten um die Zahlen verschwinden (weiße Linien auf Creme); Redaktioneller Rätselcharakter fehlt, wirkt wie ein Formular; „Welche Zahlen fehlen?“ bei nur einer Lücke
- Fehlt: Feine Papier- oder Rasterstruktur; Eigenes Katalogbild
- Empfehlung: Zahlenkarten mit dunkler Haarlinie und leichtem Papierton absetzen; Karte wie eine Rätselspalte mit feinem Karoraster und Serifenziffern gestalten; Überschrift an die Zahl der Lücken anpassen
- Neues Banner: Reihe aus Holzstapeln, die gleichmäßig höher werden, ein Platz dazwischen ist leer und gestrichelt umrandet.
- **Umgesetzt:** Ein Muster in der Zahlenfolge finden und die Lücke auf dem karierten Blatt füllen. Ort: Helles Heft auf dunklem Holztisch mit Lineal und Bleistift. Die Zahlsteine werfen kurze Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 70 (5 von 19 Kriterien nicht geprüft). Im Banner fehlt ein Stapel. Das Spiel markiert die Lücke mit einem gestrichelten Feld. Am Handy bricht die Folge um. Bei der Auflösung erscheinen die Antworten im Heft.
- Danach behoben: feinschliff: .kp-act am rechten Rand der mobilen Leiste nur teilweise im Bild.
- Bewusst so belassen: feinschliff: scripts/banner/party-a.mjs:136 Der erste Stapel verschwindet im quadratischen Ausschnitt. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Doppelagent

P3: Eigenständige Aktenwelt mit Höhepunkten; offen sind Hintergrund und Ortsliste.

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf; Lounge nicht erkennbar, passt farblich nicht zu den grünen Akten.
- Spielfeld: Aktendeckel mit Umschlag und Siegel, daneben Befragungsprotokoll, darunter Orte als Postkarten.
- Oberfläche: Alles Nötige da, aber „Mögliche Orte“ liegen am Desktop angeschnitten unter dem eigenen Platz.
- Spielobjekte: Umschlag mit Wachssiegel, Aktenstempel, Postkarten mit Briefmarke, Sonnenbrille.
- Bewegung: EXP-081 belegt: Schreibmaschine, Anklage, Sonnenbrille, „Mission erfüllt“. Dokubilder angesehen.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Ortsakte als Umschlag mit Siegel (EXP-081); Orte als Postkarten; Befragungsprotokoll neben der Akte; Sonnenbrille und Postkarte „Mission erfüllt“
- Schwächen: Ortsliste bei 1440x900 abgeschnitten; Auswahlfelder grau im Browserstil, Platzhalter abgeschnitten; Lobbytext „Ein Ort. Eine undichte Stelle.“ widerspricht dem Textleitfaden
- Fehlt: Lounge-Kulisse ohne Ortshinweise; Gestaltete Auswahlfelder; Eigenes Katalogbild
- Empfehlung: Leere Protokollspalte niedriger halten, damit die Orte sichtbar sind; Auswahlfelder in Aktenfarben gestalten; Dunkle Lounge mit Lampe und Sessel statt Violett zeichnen
- Neues Banner: Zwei Aktenmappen übereinander, daraus ragt eine Postkarte mit Siegel, darüber eine hochgeschobene Sonnenbrille.
- **Umgesetzt:** In einer Akte die eigene Information prüfen und beim Befragen Protokoll und Ortsliste vergleichen. Ort: Dunkler Schreibtisch mit grüner Mappe, hellem Papier, Kaffeetasse und Lupe im Seitenlicht.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 54 von 70 (5 von 19 Kriterien nicht geprüft). Die Brille im Banner spiegelt zwei Orte. Im Spiel stehen Akte, Protokoll und Orte nebeneinander. Mobil bleiben oberhalb der Aktionen nur die Akte und der Beginn des Protokolls sichtbar.
- Danach behoben: stört: .da-controls beansprucht am Handy so viel Platz, dass die Ortsliste erst nach Scrollen sichtbar wird.; feinschliff: doppelagent.css:32 Ortsnamen am Desktop mit 13 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Lügenbaron

P2: Lesbare Papierwelt, aber harte Kastenkante und keine Figur zum Titel.

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf, darauf ein Kasten mit harter Kante und anderem Violett.
- Spielfeld: Fragekarte mit Serifenschrift und Lücke; darunter Platzhalterfeld mit Feder.
- Oberfläche: Gut lesbar; Platzhalterfeld ist lang und unten angeschnitten.
- Spielobjekte: Papierkarte, Antwortkarten, grüne Wahrheitskarte; Feder ist ein Schriftzeichen und als solche kaum erkennbar.
- Bewegung: Keine eigene Animation gefunden; EXP-082 ist geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Fragekarte und Antwortkarten in Papieroptik (VIS-082); Eigene Lobby „Salon der guten Geschichten“; Auflösung mit Quelle
- Schwächen: Kasten endet links und rechts abrupt auf dem Hintergrund; Federzeichen wird als unklarer Klotz dargestellt; Kein Baron, kein Salon, zwei gleich gewichtete Kästen
- Fehlt: Baron-Figur oder Porträt als SVG; Feder als SVG; Salon-Kulisse; Eigenes Katalogbild
- Empfehlung: Kastenhintergrund entfernen und Salonwand mit Bücherregal zeichnen; Feder als SVG in Tintenfass; Porträt eines Barons mit langer Nase klein am Kartenrand, ohne Hinweis auf die Antwort
- Neues Banner: Ölporträt eines Barons mit gezwirbeltem Bart, der auf einer Kanonenkugel sitzt und hinter dem Rücken die Finger kreuzt.
- **Umgesetzt:** Zur Lücke im gesiegelten Text eine glaubhafte falsche Antwort erfinden. Ort: Lesesalon mit roter Tapete, Bücherregal, grünem Sessel und Kerzenlicht am vergoldeten Rahmen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 59 von 70 (5 von 19 Kriterien nicht geprüft). Die lange Nase am Porträt aus dem Banner ragt auch im Spiel über den Rahmen. Tintenfass und Feder markieren die Schreibaufgabe. Am Handy steht das Eingabefeld über der Abgabe.
- Danach behoben: feinschliff: luegenbaron.js:9 Die zweiteilige Werbezeile der Lobby beschreibt die Aufgabe nicht.; feinschliff: .kp-txt small bleibt unter 14 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Jäger & Schatten

P1: Schatten ist das Thema, das Feld zeigt Streifen auf Standardhintergrund

Vorher (3.49.0):

- Hintergrund: Violetter Standardverlauf, derselbe wie bei Infektionsjagd und Letzter Schutzplatz
- Spielfeld: Canvas 900×600, Boden in public/games/party-arena-kit.js (Zweig „hunt“), Figuren in realtime-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms
- Spielobjekte: Neun senkrechte Streifen als Säulen, Figuren als Kreise mit Avatar, eigene Rolle nur als Text oben
- Bewegung: Im Code: nur Bewegung der Figuren; entdeckte Schatten bleiben stehen. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-061: neutrale Figuren, eigene Rolle bleibt privat; Ruhiges Feld, Namen gut lesbar
- Schwächen: Säulen wirken wie Streifen auf einer Tapete, nicht wie ein Hof; Licht und Schatten kommen im Bild nicht vor; Lobbybild besteht aus derselben Zackenlinie wie bei den zwei Schwesterspielen; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Hofboden mit Säulenschatten; Mond- oder Laternenlicht; Eigenes Lobbybild
- Empfehlung: Hof von oben: Pflaster, runde Säulenfüße mit langen Schatten, klar als Bodenzeichnung ohne Kollision; Umgebung als nächtliche Hofmauer mit Laterne in .kg-main; Lobbymotiv mit langem Schatten statt Lupe, Rollen weiter nur als eigener Text; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Nächtlicher Säulenhof von oben, ein Jäger mit Laterne wirft einen langen Schatten, in dem eine Figur kauert
- **Umgesetzt:** Im offenen Hof verfolgen oder ausweichen. Über dem Spielfeld steht die eigene Rolle. Ort: Dunkelblauer Hof aus Stein, beleuchtete Laterne am Portal und lange Fensterschatten auf dem Pflaster.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 40 von 65 (6 von 19 Kriterien nicht geprüft). Laterne und dunkler Bogen teilen die beiden Figuren im Banner. Im Hof bleiben alle Marken gleichartig. Über dem Feld steht am Desktop „Jäger“ und am Handy „Schatten“.
- Danach behoben: feinschliff: .rt-keyhint wiederholt am Handy die Tastaturhilfe direkt über dem Steuerkreuz.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Infektionsjagd

P1: Standardhintergrund und Muster ohne Ort, Lobby mit zwei anderen Spielen geteilt

Vorher (3.49.0):

- Hintergrund: Violetter Standardverlauf, derselbe wie bei Jäger & Schatten und Letzter Schutzplatz
- Spielfeld: Canvas 900×600, Boden in public/games/party-arena-kit.js (Zweig „infection“), Figuren in realtime-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms
- Spielobjekte: 35 Kreise mit Plus auf Dunkelgrün, Figuren als Kreise mit Avatar, eigene Rolle nur als Text oben
- Bewegung: Im Code: nur Bewegung der Figuren, kein Zeichen beim eigenen Statuswechsel. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-062: neutrale Figuren, eigene Rolle bleibt privat; Keine realistische Krankheitsdarstellung
- Schwächen: Kreismuster endet vor dem rechten Rand, dort bleibt ein leerer Streifen; Umgebung violett, Feld grün: kein gemeinsamer Ort; Lobbybild besteht aus derselben Zackenlinie wie bei den zwei Schwesterspielen; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Boden einer Quarantänestation; Eigenes Lobbybild
- Empfehlung: Boden als Station mit Bodenmarken und Schleusen, Muster mittig ausrichten; Eigenen Statuswechsel nur für die betroffene Person zeigen, nie im gemeinsamen Feld; Eigene Umgebungsfarbe in .kg-main und eigenes Lobbymotiv; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Figur in gelbem Schutzanzug flieht durch eine Schleuse, hinter ihr greift eine grün schimmernde Hand ins Leere
- **Umgesetzt:** Im Labor Kontakt suchen oder meiden. Die eigene Anzeige über dem Spielfeld nennt den Infektionsstatus. Ort: Hellgrüner Quarantäneraum mit beleuchteten Fliesen, gelben Warnstreifen und Schatten unter den Behältern.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 40 von 65 (6 von 19 Kriterien nicht geprüft). Der Schutzanzug flieht vor einer grünen Hand. Auf dem Fliesenfeld trennt die Kopfzeile „Infiziert“ und „Unversehrt“. Am Handy bleibt über dem Steuerkreuz die gleiche Hilfe zweimal stehen.
- Danach behoben: feinschliff: .rt-keyhint und der Hinweis über dem Steuerkreuz wiederholen Pfeiltasten und WASD.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Letzter Schutzplatz

P1: Leere braune Fläche, vom Sturm ist nichts zu sehen

Vorher (3.49.0):

- Hintergrund: Violetter Standardverlauf, derselbe wie bei Infektionsjagd und Jäger & Schatten
- Spielfeld: Canvas 900×600, Boden und Schutzkreise in public/games/party-arena-kit.js (Zweig „shelter“), Figuren in realtime-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms
- Spielobjekte: Einfarbig brauner Boden, Schutzplätze als grüne Kreise mit Nummer, Figuren als Kreise mit Avatar
- Bewegung: Im Code: Kreise wechseln je Runde, Frist nur als Text; kein Sturm sichtbar. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-063: Schutzplätze heben sich sofort ab; Frist und Zahl der Plätze stehen groß in der Kopfzeile
- Schwächen: Die Gefahr ist nirgends zu sehen, nur als Zahl im Text; Nummern 3, 10 und 12 im Kreis haben beim Spielen keine Bedeutung; Lobbybild besteht aus derselben Zackenlinie wie bei den zwei Schwesterspielen; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Schutzhütte oder Zelt; Sturmhimmel; Fristanzeige im Feld
- Empfehlung: Schutzplätze als Hütten von oben mit warmem Licht, Kreisrand als genaue Grenze behalten; Frist als Ring um jeden Schutzplatz, dazu dunkler werdender Rand als Sturm; Nummern entfernen, Umgebung als Sturmhimmel in .kg-main; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Drei Figuren rennen im Sturmregen auf eine letzte leuchtende Hütte zu, in deren Tür nur noch ein Platz frei ist
- **Umgesetzt:** Vor dem Unwetter einen Schutzkreis erreichen. Der äußere Ring zeigt die verbleibende Zeit. Ort: Gedämpftes Licht unter Sturmwolken, olivgrüne Wiese, gebogene Bäume und helle Steinringe um Bretter.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt das Rennen zur Hütte, im Spiel markieren nummerierte Steinringe den Schutz. Die weiße Nummer sitzt auf dem kleinen Schild unter dem Ring.
- Danach behoben: stört: letzter-schutzplatz.js:21 zeichnet Platznummern mit 20 px auf 900 px Breite. Bei 390 px bleiben rund 8 px.; feinschliff: .rt-keyhint verdoppelt am Handy den Bewegungshinweis.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Regelwahnsinn

P1: Zwei Textkarten auf Violett, die Stapelidee der Regeln fehlt im Bild.

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf, gleiche Tönung wie bei Lügenbaron und Doppelagent.
- Spielfeld: Zwei beige Karten für Grundzahl und Regeln, darunter leer.
- Oberfläche: Lesbar, aber „1. Noch keine Zusatzregel“ steht als nummerierte Regel da.
- Spielobjekte: Grundzahl als große Ziffer mit Punkten; „gold · Stern“ steht nur als Text da.
- Bewegung: Keine eigene Animation gefunden; eine neue Regel hat keinen sichtbaren Auftritt. EXP-060 geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Regelpult mit Grundzahl und wachsender Regelliste; Antworten bis zur Auflösung verdeckt; Eigene Lobbykarte
- Schwächen: Vom Wahnsinn der Regeln ist nichts zu sehen, wirkt wie ein Arbeitsblatt; Farbe und Zeichen der Grundzahl nur als Wort; Handy: Status der anderen Personen abgeschnitten
- Fehlt: Zeichen Stern und weitere als SVG; Regelkarten mit Reiter; Kulisse; Eigenes Katalogbild
- Empfehlung: Grundzahl auf einer Karte in echter Farbe mit gezeichnetem Zeichen zeigen; Jede Regel als eigene, leicht versetzte Karte auf den Stapel legen; Kuriose Rechenmaschine als Hintergrund
- Neues Banner: Wackliger Turm schräg gestapelter Regelkarten auf einem Pult, ganz unten eine goldene Sternkarte mit zwei Punkten.
- **Umgesetzt:** Zahl und Merkmale auf einem Schild ablesen und die Regeln in der angezeigten Reihenfolge anwenden. Ort: Violettes Pult mit Zahnrädern und Schiebern. Das helle Schild wirft Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 70 (5 von 19 Kriterien nicht geprüft). Der Regelstapel im Banner trägt Rechenzeichen. Auf dem Handy sitzt der Stern neben seinen Merkmalen, die Regeln stehen darunter. Die dunkle Ziffer auf dem hellen SVG erreicht 13,23 zu 1.
- Danach behoben: feinschliff: .kp-act am Rand des 900 px breiten Fensters teilweise sichtbar.; feinschliff: regelwahnsinn.js:7 Die Lobby beginnt mit zwei kurzen Werbesätzen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Geschenkfänger

P2: Eigene Szene ist angelegt, Mond, Körbe und Fenster sind noch nicht ausgearbeitet

Vorher (3.49.0):

- Hintergrund: Blauer Verlauf, passt zum Nachthimmel, ohne Fensterrahmen
- Spielfeld: Canvas 900×600, eigene Szene in public/games/geschenkfaenger/geschenkfaenger.js über arcade-kit.js
- Oberfläche: Gemeinsame Arena-Hülle, zwei sehr breite Richtungsknöpfe
- Spielobjekte: Nachthimmel mit Sternen und Mond, Fensterbrett; Körbe als einfarbige Trapeze, Geschenke und Bomben im Code gezeichnet
- Bewegung: Im Code: Fall nach Serverzeit, Punktezahl steigt am Korb auf, roter Kreis bei Bombe. Geschenke im Bild noch nicht zu sehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-071: Winterfenster mit Fanglinie; Bombe und Geschenk unterscheiden sich in der Form
- Schwächen: Mondsichel zeigt eine sichtbare dunkle Scheibe, die Abdeckfarbe passt nicht zum Himmel; Körbe ohne Geflecht oder Rand wirken wie Blumentöpfe; „Winterfenster“ hat weder Rahmen noch Schnee; Punktekarte zeigt „Korb 110“ (Breite in Einheiten)
- Fehlt: Fensterrahmen mit Schnee; Korb mit Geflecht; Dächer am unteren Rand
- Empfehlung: Mond als Pfad (Sichel) zeichnen statt mit Farbscheibe abzudecken; Fensterrahmen und verschneite Dächer in background() ergänzen, Fallbereich frei lassen; Körbe mit Flechtmuster und Griff, Spielerfarbe als Band; „Korb 110“ streichen oder als „Korb klein/normal“ schreiben
- Neues Banner: Korb fängt ein rotes Geschenk vor verschneiten Dächern, knapp daneben fällt eine Bombe mit brennender Lunte
- **Umgesetzt:** Im Fenster den Korb unter fallende Pakete schieben und Bomben ausweichen. Die beiden Pfeile folgen der Bewegungsachse. Ort: Rote Stoffvorhänge und warmer Holzrahmen vor blauen, vom Mond beleuchteten Dächern.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 42 von 60 (7 von 19 Kriterien nicht geprüft). Paket und Bombe schweben über dem geflochtenen Korb. Die Körbe stehen auf dem Fensterbrett, der eigene hat einen hellen Rand. Am Handy sind die beiden Pfeile groß, die Namen unter den Körben winzig.
- Danach behoben: stört: geschenkfaenger.js:64 zeichnet die fremden Namen bei 370 px Feldbreite mit etwa 7 px, den eigenen mit 9 px.; feinschliff: geschenkfaenger.js:68 verschiebt Punktmeldungen mit der Zeit nach oben. Den Ruhemodus im Zusammenspiel mit dem Kit prüfen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Rhythmus-Rausch

P3: Eigenständige Bühne mit EXP-Paket, offen sind Rangliste und rechte Seite

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf, setzt die Bühnenfarbe fort
- Spielfeld: Canvas 900×600: Bahnen in public/games/rhythmus-rausch/rhythmus-rausch.js, Bühne in experience.js, Schleife in arcade-kit.js
- Oberfläche: Gemeinsame Arena-Hülle, vier große Tasten D F J K passend zu den Bahnen
- Spielobjekte: Lautsprecherwand, Traverse mit Lampen, vier Bahnen in vier Farben, abgerundete Noten, Rangliste rechts
- Bewegung: Im Code: Spur leuchtet bei Perfect, Serienzähler wächst, langsame Lichtkegel ab 50er-Serie. Ablauf nicht gesehen
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: VIS-072 und EXP-072: Konzertbühne, Beat im Takt, Melodietöne, Lichtshow; Keine schnellen Blitze in der Lichtshow
- Schwächen: Rangliste liegt über der vierten Lampe, die 1. Zeile ist unruhig hinterlegt; Links acht Boxen, rechts zwei: rechte Bühnenhälfte wirkt leer; Punktzahl steht ohne Beschriftung über den Boxen; Noten unterscheiden sich nur durch Farbe und Bahn
- Fehlt: Publikum am unteren Rand; Feld für die Rangliste
- Empfehlung: Vierte Lampe versetzen oder Rangliste auf eine Anzeigetafel legen; Rechte Seite mit niedrigen Boxen und Mischpult füllen, Bahnen mittig wirken lassen; Tastenfarbe der vier Knöpfe an die Bahnfarbe angleichen; Publikum als Silhouette unter der Trefferlinie
- Neues Banner: Bühne von vorn, vier farbige Lichtbahnen laufen auf eine Trefferlinie zu, Hände schlagen im Takt darauf
- **Umgesetzt:** Vier Spuren zum Takt bedienen. Die vier Tasten stehen in derselben Reihenfolge wie die Lichtbahnen. Ort: Violette Bühne mit Scheinwerfern über dem Spielfeld, Lautsprecherstapeln und dunklen Zuschauersilhouetten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 38 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner trifft ein Finger die rosa Spur. Im Spiel liegen vier Zielfenster auf einer Linie über D, F, J und K. Die Rangliste steht im Feld und zusätzlich daneben oder darunter.
- Danach behoben: stört: rhythmus-rausch.js:53–55 zeigt die Rangliste am Handy mit rund 7 px Schrift zusätzlich zu .rt-scores.; feinschliff: .rt-scores trennt den vierten Rang von den anderen drei auf eine eigene Zeile.; feinschliff: rhythmus-rausch.js:46 verschiebt Treffertexte zeitabhängig. Ruhemodus prüfen.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Stillgestanden!

P2: Spielidee ist klar umgesetzt, die Strecke ist noch eine graue Fläche

Vorher (3.49.0):

- Hintergrund: Rotbrauner Verlauf nach Dunkelgrün
- Spielfeld: Canvas 900×600, eigene Szene in public/games/stillgestanden/stillgestanden.js über arcade-kit.js
- Oberfläche: Gemeinsame Arena-Hülle, ein großer Knopf „Laufen“
- Spielobjekte: Zielband im Schachmuster, Ampel links, vier graue Bahnen, Figuren als Kreise mit Avatar
- Bewegung: Im Code: Rahmen pulsiert bei Gelb und Rot, Figur zittert bei Strafe; reduzierte Bewegung dort nicht berücksichtigt. Rotphase nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-075: Signal dreifach (Ampel, Kopfzeile, Rahmen); Ein Knopf, eindeutige Aufgabe
- Schwächen: Seitenflächen sind leer, Querlinien laufen über die ganze Breite statt nur in den Bahnen; Ampel schwebt ohne Mast am Rand; Pulsierender Rahmen läuft auch bei reduzierter Bewegung (nur im Code geprüft); Zone-Zeile in Versalien mit 11 px (Handy 10,4 px), unter der 14-px-Grenze
- Fehlt: Laufbahn mit Startblöcken; Ampelmast; Rand mit Publikum
- Empfehlung: Tartanbahn mit nummerierten Bahnen und Startblöcken, links und rechts Rasen mit Hecke; Ampel auf Mast mit Ausleger zeichnen; Rahmenpuls bei reduzierter Bewegung durch festen Rahmen ersetzen
- Neues Banner: Läufer erstarrt mitten im Schritt auf roter Laufbahn, über ihm leuchtet eine große rote Ampel, das Zielband dahinter
- **Umgesetzt:** Den Laufknopf nur bei Grün halten. Neben dem Weg zur Ziellinie zeigt eine Ampel den Laufbefehl als Pfeil. Ort: Rotbraune Laufbahn auf grünem Rasen, Tribünen und Flutlicht über einer karierten Ziellinie.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 46 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner verbindet Läuferin und rote Ampel. Unten stehen die Figuren an der Startlinie. Links zeigt ein weißer Pfeil im grünen Licht die Richtung, am Handy führt ein großer Laufknopf.
- Danach behoben: feinschliff: .rt-keyhint wiederholt am Handy die Tastaturbelegung unmittelbar neben dem Laufknopf.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Bomben-Duell

P2: Feld mit gutem Material, aber abgeschnittener Name, Blinken und leere Umgebung

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf nach Schwarz
- Spielfeld: Canvas 900×600, eigene Szene in public/games/bomben-duell/bomben-duell.js über arcade-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Bombenknopf mit Emoji
- Spielobjekte: Steinpfeiler mit Kante, Holzkisten mit Kreuz, Bomben mit Lunte, Flammen als orange Felder
- Bewegung: Im Code: Bombe pulsiert und blinkt kurz vor der Zündung rot, auch bei reduzierter Bewegung; Flammen verblassen. Explosion nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-095: Pfeiler, Kisten und Lunten mit eigener Zeichnung; Rundenanzeige und Punkte ohne Ablenkung
- Schwächen: Eigener Name wird am oberen Feldrand abgeschnitten (Anna in der obersten Reihe); Fremde Namen nur 13 px in der Zeichenfläche, am Handy kaum lesbar; Schnelles Blinken der Bombe ohne ruhige Fassung (nur im Code geprüft); Bombenknopf nutzt ein Emoji statt der gezeichneten Bombe
- Fehlt: Umgebung Werkstatt oder Steinbruch; Bombenzeichen als SVG für den Knopf
- Empfehlung: Name bei der obersten Reihe unter die Figur setzen, Mindestgröße anheben; Blinken bei reduzierter Bewegung durch festen roten Ring ersetzen; Flammen als Kreuz mit Kern und Rauchrand zeichnen, Knopf mit eigenem SVG
- Neues Banner: Zwei Figuren in Deckung hinter Steinpfeilern, zwischen ihnen eine Bombe mit kurzer Lunte und splitternde Holzkisten
- **Umgesetzt:** Zwischen Pfeilern Bomben legen und Deckung suchen. Holzstreben unterscheiden die sprengbaren Kisten von Stein. Ort: Sandiger Steinbruch mit Schubkarre und Warnschild. Helle Stirnflächen und dunkle Unterkanten gliedern die Steinquader.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 60 (7 von 19 Kriterien nicht geprüft). Die Bombe liegt im Banner zwischen zwei Figuren. Im Spiel beginnen die Figuren an den vier Ecken des Kistenfelds. Das Steuerkreuz sitzt am Handy links neben dem separaten Bombenknopf.
- Danach behoben: feinschliff: #rt-canvas zeigt die Rundennummer beim Start ein zweites Mal unter #rt-state und verdeckt weitere Felder.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Schubsarena

P2: Gute Eiswelt in der Arena, Umgebung, Lobby und Symbol zeigen eine andere Welt

Vorher (3.49.0):

- Hintergrund: Einfarbig dunkelbraun, widerspricht Wasser und Eis in der Arena
- Spielfeld: Canvas 900×600: Wasser, Scholle und Platsch in public/games/schubsarena/experience.js, Figuren in realtime-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Stoßknopf im Dock
- Spielobjekte: Eisscholle mit Sumo-Kreis und Startlinien, Wellen, Figuren mit weißem Gürtel und rotem Knoten
- Bewegung: Im Code: Scholle schrumpft, Eisstücke brechen ab, Platsch, Doppelschubser; ruhige Fassung vorhanden. Ablauf nicht gesehen
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: EXP-079: Eisscholle, Sumo-Gürtel, Platsch, Doppelschubser; Plattform ist auf einen Blick das wichtigste Element
- Schwächen: Rand der Scholle hat rechts eine sichtbare Stufe, der Umriss schließt nicht sauber; Lobby zeigt noch die kupferfarbene Plattform, Umgebung ist braun; Statuszeile nennt „Plattform: 258“, eine Zahl ohne Nutzen beim Spielen; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Lobbybild mit Eisscholle; Meer oder Eisrand als Umgebung
- Empfehlung: Umriss der Scholle schließen: Radius am letzten Punkt gleich dem ersten setzen (experience.js, Funktion floe); Umgebung und Akzent auf Polarmeer umstellen, Lobbybild mit Scholle neu zeichnen; Zustand der Scholle in Worten statt als Radiuszahl zeigen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Zwei Figuren mit Sumo-Gürtel stoßen auf einer Eisscholle zusammen, eine kippt über den brechenden Rand ins Wasser
- **Umgesetzt:** Auf einer schwindenden Eisscholle die Gegner über den Rand stoßen. Die helle Außenkante markiert den Absturz. Ort: Dunkelblaues Meer mit Eisschollen, hellen Oberseiten und blauen Bruchkanten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 60 (7 von 19 Kriterien nicht geprüft). Zwei Figuren schieben sich auf dem Eis. Die helle Scholle liegt im Spiel nahtlos auf dem Wasser. Das Handy zeigt einen Stick neben dem Stoßknopf.
- Danach behoben: feinschliff: expedition-kit.js:18 nennt die Taste auf dem deutschen Stoßknopf auch am Handy „Space“.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Scheinwerfer-Flucht

P1: Licht und Dunkel sind die Spielidee, das Feld zeigt nur Kreis und Striche

Vorher (3.49.0):

- Hintergrund: Einfarbig dunkelblau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/expedition-kit.js (Zweig „spotlight“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms
- Spielobjekte: Lichtkreis als halbdurchsichtige Scheibe mit Rand, Schlüssel als Strichsymbol, Ausgang als grünes Rechteck mit „AUS“
- Bewegung: Im Code: Licht wandert, Schlüssel wechseln Farbe im Licht. Kein eigener Effekt für Hitze oder Flucht; Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-080: klar begrenzter Lichtkreis und Hitzeanzeige; Schlüssel im Licht deutlich heller, eingesammelte mit Haken
- Schwächen: Senkrechte Linien als Boden, derselbe Aufbau wie bei Geschenkdiebe; Licht wirkt wie eine gelbe Münze, es erhellt den Boden nicht; Hitze steht nur als Zahl in der Kopfzeile; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Hofboden im Dunkeln und im Licht; Scheinwerferturm; Tor als Ausgang
- Empfehlung: Boden zweimal zeichnen: dunkel und beleuchtet, den hellen Teil mit dem Lichtkreis ausschneiden; Ausgang als Tor mit Schloss, Licht mit Kegel vom Turm am Rand; Hitze als Ring um die eigene Figur zeigen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Lichtkegel von einem Wachturm streift über einen nächtlichen Hof, im Schein glänzt ein Schlüssel, eine Figur duckt sich daneben
- **Umgesetzt:** Schlüssel im Licht einsammeln, im Dunkeln abkühlen und rechts entkommen. Der Strahl zeigt, welcher Schlüssel zählt. Ort: Nachtblauer Gefängnishof mit Wachtturm und dunklen Bodenplatten. Eine einzelne Lampe beleuchtet den gelben Suchkreis.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner greift die Figur nach dem Schlüssel. Beleuchtete Schlüssel sind golden, der Rest grau. Der Pfeil am Tor bleibt neben dem Schloss auch mobil sichtbar.
- Danach behoben: feinschliff: scheinwerfer-flucht.js:44 zeichnet die Toraufschrift „AUS“ am Handy mit rund 8 px. Der Pfeil bleibt lesbar.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Minenlauf

P1: Nacktes Raster ohne eigene Welt, Verwechslung mit Minesweeper liegt nahe

Vorher (3.49.0):

- Hintergrund: Einfarbig dunkelgrün, dazu ein andersfarbiger Balken hinter der Kopfzeile
- Spielfeld: Canvas 900×600, gezeichnet in public/games/expedition-kit.js (Zweig „mine“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Kopfzeile und Punktekarten laufen über die volle Breite
- Spielobjekte: Graugrüne Felder, aufgedeckt hell mit Zahl, Zielspalte gelb umrandet, Marker sehr klein (12 px Radius)
- Bewegung: Im Code: Figuren gleiten, sonst nur Zustandswechsel. Kein eigener Treffer-Effekt; Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-077: private Zahlenhinweise über dem kleinen Marker; Zoom, Flaggenmodus und Antippen von Nachbarfeldern
- Schwächen: „Zahlenfurt“ steht nur im Text, zu sehen ist eine leere Tabelle; Zielspalte besteht aus sieben gelben Kästchen statt einer Ziellinie; Kopfzeile und Punktekarten sind gut doppelt so breit wie das Feld; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Bodenkulisse Start und Ufer; Ziellinie; Minenbild statt „×“
- Empfehlung: Felder als Trittsteine im flachen Wasser zeichnen, Start- und Zielufer links und rechts; Zielspalte als durchgehendes Ufer mit Fahne statt einzelner Kästchen; Kopfzeile und Punktekarten auf Feldbreite begrenzen, Balkenfarbe entfernen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Figur balanciert auf Trittsteinen mit Zahlen durch eine Furt, neben ihr ragt eine halb versunkene Mine aus dem Wasser
- **Umgesetzt:** Von Stein zu Stein zur anderen Seite gehen und die Zahlen als Warnung benutzen. Die letzte Reihe trägt eine eigene Farbe. Ort: Fluss zwischen begrünten Ufern, flache Steine mit hellen Oberseiten und dunklen Kanten über blaugrünem Wasser.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Eine Mine liegt im Banner neben der nummerierten Furt. Der erste aufgedeckte Stein zeigt eine Eins, das Zielufer ist gelb markiert. Zoom und Richtungsknöpfe liegen am Handy nebeneinander.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: #rt-canvas führt am Handy elf Spalten auf rund 366 px. Für größere Tippziele ist zunächst Zoom nötig. → Elf Spalten bestimmen die Größe. Zoom und Steuerkreuz sind vorhanden.
- Noch offen: nichts

### Labyrinth-Chaos

P1: Reine Strichzeichnung, das Besondere (wandernde Wände) sieht man nicht

Vorher (3.49.0):

- Hintergrund: Einfarbig dunkelblau, dazu ein grüner Balken hinter der Kopfzeile
- Spielfeld: Canvas 900×600, gezeichnet in public/games/expedition-kit.js (Zweig „maze“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Kopfzeile und Punktekarten über die volle Breite
- Spielobjekte: Wände als 5 px dicke helle Linien, Ziel als grünes Feld mit Pfeil, Marker sehr klein (12 px Radius)
- Bewegung: Im Code: Wände erscheinen und verschwinden ohne Übergang oder Ankündigung; Figuren gleiten. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-078: kontrastreiche Wände und interner Zoom; Wachsende Durchgänge mit Anzeige der Größe
- Schwächen: Strichzeichnung ohne Wandstärke, Material oder Tiefe; Der Wandwechsel als Kern des Spiels ist gestalterisch nicht vorbereitet; Marker verschwinden fast auf dem Feld, am Start liegen sie übereinander; Lobbybild nur etwa 88 px breit: hub.css begrenzt .game-art, die Arena-Lobby hebt max-width nicht auf
- Fehlt: Wandstück mit Oberkante und Schatten; Bodenkachel; Tor als Ausgang
- Empfehlung: Wände als Mauerstücke mit Oberkante und Schatten zeichnen, Kollision unverändert lassen; Wandwechsel sichtbar machen: neue Wand fährt in 200 ms hoch, ohne kommende Wände zu verraten; Kopfzeile und Punktekarten auf Feldbreite begrenzen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Blick schräg von oben in ein Steinlabyrinth, eine Mauer versinkt im Boden und gibt den Weg zum leuchtenden Tor frei
- **Umgesetzt:** Den Weg durch wechselnde Wände zum grünen Ausgang finden. Zahnräder und Schienen um das Mauerwerk zeigen den Mechanismus. Ort: Dunkles Steinpflaster im Maschinenraum mit bronzefarbenen Zahnrädern und hellen Mauern, deren Schatten nach rechts unten fallen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 42 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner steht die blaue Figur am Schieber vor dem Tor. Im kleinen Quadrat verliert sich der Pfeil. Im Spiel hebt sich der weiße Ausgangspfeil klar vom grünen Zielfeld ab. Zoom ist am Handy erreichbar.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: scripts/banner/arena-felder.mjs:88–89 lässt den Pfeil des Schiebers bei 56 px kaum erkennen. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Puzzle-Panik

P1: Kein eigenes Bild und derselbe Aufbau wie Wortjagd, obwohl das Thema Mosaik vorgibt

Vorher (3.49.0):

- Hintergrund: Blauer Verlauf nach Dunkelgrau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/challenge-kit.js (gemeinsamer Zweig „puzzle/words“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Steuerkreuz und Zoom
- Spielobjekte: Beige Kacheln mit Zahl und feiner Innenlinie, Lücke als dunkles Feld; Kacheln 3:2 statt quadratisch
- Bewegung: Im Code: Kacheln springen um, kein Schieben sichtbar. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-073: große, klar lesbare Zahlen; Antippen und Pfeiltasten, 3×3 und 4×4
- Schwächen: „Mosaik“ steht nur im Text, zu sehen sind Zahlen auf Beige; Gleicher Kachelaufbau wie Wortjagd, nur Farbe und Inhalt wechseln; Richtig liegende Teile sind nicht zu erkennen, obwohl sie Punkte geben; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Mosaikbild über alle Kacheln; Holzrahmen
- Empfehlung: Ein Mosaikmotiv über die Kacheln legen, Zahl klein in der Ecke; das Bild hilft beim Ordnen; Rahmen als Schiebekasten aus Holz, Lücke mit Innenschatten; Verschieben in 120 ms zeigen, richtig liegende Teile dezent markieren; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Schiebekasten mit einem fast fertigen Fischmosaik, eine Hand schiebt das letzte falsche Teil zur Lücke
- **Umgesetzt:** Die nummerierten Fischfragmente im Holzrahmen über die freie Stelle wieder zusammenfügen. Ort: Graublauer Werktisch mit Mosaikschälchen und Zange. Die Steine werfen kantige Schatten nach rechts unten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 60 von 70 (5 von 19 Kriterien nicht geprüft). Der Fisch aus dem Banner erscheint im Raster mit acht Teilen und einer Lücke. Beim Start liegt der Countdown in der Mitte. Mobil steht der Punktestand unter den Schiebefeldern.
- Danach behoben: feinschliff: .kp-txt small bleibt unter 14 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Wortjagd

P2: Lesbar und spielbar, aber ohne Wortpfad und mit geliehenem Kachelaufbau

Vorher (3.49.0):

- Hintergrund: Grüner Verlauf nach Dunkelblau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/challenge-kit.js (gemeinsamer Zweig „puzzle/words“); Eingabe als HTML-Formular
- Oberfläche: Gemeinsame Arena-Hülle, Eingabefeld mit „Wort prüfen“ und „Löschen“
- Spielobjekte: Papierfarbene Kacheln mit großem Buchstaben, gewählte Kacheln goldgelb
- Bewegung: Im Code: nur Farbwechsel der gewählten Kacheln, kein gezeichneter Wortpfad. Auswahl nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-074: sehr gut lesbare Buchstaben; Antippen und Tippen gleichwertig, Schlussliste mit gestrichenen Doppelwörtern
- Schwächen: Gewählte Buchstaben sind nicht verbunden, die Reihenfolge bleibt unklar; Lizenzhinweis „DE · CC0“ steht mitten im Spielfeld; Gleicher Kachelaufbau wie Puzzle-Panik; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Pfadlinie zwischen gewählten Kacheln; Eigenes Material für die Kacheln
- Empfehlung: Wortpfad als Linie durch die gewählten Kacheln zeichnen, Start markieren; Lizenztext aus dem Feld nehmen, er steht bereits in den Regeln; Kacheln als Bleisatz-Lettern im Setzkasten gestalten, Buchstaben dunkel auf hell lassen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Setzkasten mit Bleilettern, eine rote Schnur verbindet benachbarte Lettern zu einem Weg, Lupe am Ende
- **Umgesetzt:** Benachbarte Lettern zu Wörtern verbinden oder den Fund in das Wortfeld eintragen. Ort: Grüner Setztisch mit beleuchteten Holzlettern, Druckwalze und Papierbögen im Seitenlicht.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 61 von 70 (5 von 19 Kriterien nicht geprüft). Die markierte Buchstabenfolge im Banner zeigt einen Weg im Raster. Im Spiel liegt der Countdown über der Mitte, der Hinweis auf private Wörter direkt darunter. Mobil wandert die Rangliste unter das Brett.
- Danach behoben: feinschliff: .kp-txt small bleibt unter 14 px.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Kistenchaos

P1: Kisten, Ziele und Boden sind flache Rechtecke, von einem Frachthof ist nichts zu sehen

Vorher (3.49.0):

- Hintergrund: Graublauer Verlauf, keine Werkhalle
- Spielfeld: Canvas 900×600, gezeichnet in public/games/challenge-kit.js (Zweig „crates“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; Zoom und Zurücksetzen im Dock
- Spielobjekte: Kisten sind braune Rechtecke mit Farbrahmen und Nummer, Ziele leere Farbrahmen, Figuren kleine Nummernkreise
- Bewegung: Im Code: Kisten springen zum neuen Feld, kein Schiebeübergang; Haken bei gesicherter Kiste. Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-064: Farbe plus Nummer für Kiste, Ziel und Figur; Antippen von Nachbarfeldern und Zurücksetzen eigener Kisten
- Schwächen: Kisten haben keine Bretter und keinen Schatten, sie ähneln den Zielen stark; Starkes Schachbrettmuster im Boden konkurriert mit den Kisten; Wände sind flache blaugraue Felder ohne Höhe; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Holzkiste mit Brettern; Zielmarkierung am Boden; Hallenwand
- Empfehlung: Kisten mit Brettern, Kante und Schatten zeichnen, Ziele als Bodenmarkierung mit Ecken; Bodenkontrast senken: ein Betonton mit feinen Fugen statt zweier Brauntöne; Avatar statt Nummer in die Figur, Nummer klein daneben; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Vier farbige Figuren schieben auf engem Hof Frachtkisten gegeneinander, eine Kiste steht schief auf ihrer Zielmarke
- **Umgesetzt:** Kisten auf die passenden Zielmarken schieben. Nummern verbinden Person, Fracht und Ziel auch ohne Farbunterscheidung. Ort: Grauer Frachthof mit Gabelstapler, Containern und gelbschwarzen Streifen. Holzlatten werfen kurze Schatten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 60 (7 von 19 Kriterien nicht geprüft). Das Banner zeigt den Zusammenstoß zweier Lieferungen. Im Feld liegen nummerierte Holzboxen neben offenen Zielrahmen. Am Handy steht das Zurücksetzen unter der Richtungsleiste.
- Danach behoben: feinschliff: kistenchaos.js:53 zeigt die Nummer der Kiste am Handy kleiner als die passende Zielnummer. Zoom ist verfügbar.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Gummiband-Challenge

P1: Wirkt wie ein Messdiagramm, das Gummiband als Gegenstand fehlt

Vorher (3.49.0):

- Hintergrund: Grüner Verlauf nach Dunkelblau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/challenge-kit.js (Zweig „band“)
- Oberfläche: Gemeinsame Arena-Hülle, ein großer Halteknopf
- Spielobjekte: Balken mit grüner Zielzone, Skala 0 bis 100, Band als geknickte gelbe Linie mit Punkt
- Bewegung: Im Code: Band folgt der Spannung, reißt als Linienwechsel mit Farbe. Kein Zittern und kein Reißeffekt; Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-070: Zielzone, Grenze und Zeit auf einen Blick; Beschriftete Skala, Zustand nicht nur über Farbe
- Schwächen: Band überdeckt die Skalenzahlen, die 60 ist kaum lesbar; Vier Textzeilen im Feld, „Halten dehnt“ steht dreimal auf dem Schirm; Diagramm statt Gegenstand: Dicke und Farbe bleiben bei Spannung gleich; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Gummiband mit zwei Haltepunkten; Werkbank mit Messlatte
- Empfehlung: Band zwischen zwei Stiften zeichnen, mit steigender Spannung dünner und heller; Skala über den Balken legen oder das Band dahinter führen, damit keine Zahl verdeckt wird; Doppelte Hinweise streichen, Zeit mit Dezimalkomma; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Zwei Hände spannen ein rotes Gummiband über eine Messlatte, die ersten Fasern reißen kurz vor der Grenzmarke
- **Umgesetzt:** Das Band bis in den grünen Bereich spannen und dort halten. Zeiger, Lineal und markierte Gefahrengrenze machen die Spannung sichtbar. Ort: Warme Holzwerkbank mit Schraubstock, Zange und hellem Messbrett. Schatten unter den Werkzeugen zeigen Licht von links oben.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 46 von 65 (6 von 19 Kriterien nicht geprüft). Der Riss im roten Band bleibt im Banner sichtbar, die Fäuste verschwinden im Quadrat fast vollständig. Im Spiel führt die beschriftete Zielzone über der Skala zum einzigen Halteknopf.
- Danach behoben: feinschliff: challenge-kit.js:17 setzt auf dem deutschen Halteknopf „Space“ neben „Dehnen halten“.
- Bewusst so belassen: feinschliff: scripts/banner/arena-felder.mjs:155–156 rückt die Hände aus dem quadratischen Ausschnitt. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Turmbauer

P1: Zwei Rechtecke auf leerer Fläche, Turm und Höhe sind nicht erlebbar

Vorher (3.49.0):

- Hintergrund: Braungrauer Verlauf nach Dunkelblau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/workshop-kit.js (Zweig „tower“)
- Oberfläche: Gemeinsame Arena-Hülle, ein großer Knopf „Block absetzen“; Punktekarten zeigen die Höhe der anderen
- Spielobjekte: Flache Rechtecke in zwei Brauntönen, beweglicher Block heller, dahinter waagerechte Linien
- Bewegung: Im Code: Block wandert, abgeschnittene Teile fallen nicht herunter. Höherer Turm nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-091: klare Silhouette, beweglicher Block deutlich heller; Sehr einfache Bedienung mit einer Aktion
- Schwächen: Fläche ist zu Beginn fast leer, kein Boden, der Turm schwebt; Höhe steht doppelt: Kopfzeile und Feld; eine Hilfslinie läuft durch die Schrift; Abgeschnittener Überstand ist nicht dargestellt; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Fundament und Boden; Block mit Holz- oder Steinmaterial; Himmel mit Höhenmarken
- Empfehlung: Boden und Fundament zeichnen, Blöcke mit Maserung und Kantenlicht; Überstand beim Absetzen abkippen lassen (300 ms), bei reduzierter Bewegung ausblenden; Hilfslinien als Höhenmaß mit Zahlen am Rand, doppelte Höhenangabe streichen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Schiefer hoher Turm aus Holzblöcken vor weitem Himmel, oben pendelt ein Block an einem Kranhaken knapp daneben
- **Umgesetzt:** Blöcke auf die Plattform setzen. Der Rahmen des Krans fasst die bewegliche Last und die Messlatte zusammen. Ort: Himmel über einer Stadt aus Backstein, gelbes Stahlgerüst und heller Beton im Tageslicht.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner hängt ein Holzblock über den versetzten Stockwerken. Die Basis und der Höhenmaßstab stehen im Spiel am unteren und linken Rand. Das Handy zeigt einen einzigen Knopf unter dem Kran.
- Danach behoben: feinschliff: turmbauer.js:40–43 zeichnet die Ziffern auf der linken Messlatte am Handy sehr klein.; feinschliff: turmbauer.js:66 nennt auf Deutsch „Space“ statt „Leertaste“.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Fallenbauer

P1: Leere Tabelle in Blaugrau, die selbst gebauten Fallen haben kein Bild

Vorher (3.49.0):

- Hintergrund: Blaugrüner Verlauf nach Dunkelgrau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/workshop-kit.js (Zweig „traps“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 27 % des Schirms; in der Bauphase Auswahlfeld und Knopf „Falle setzen“
- Spielobjekte: Blaugraue Felder, erlaubte Bauplätze umrandet, Fallen als rotes Feld mit Kreuz, Ziel ein grünes Feld mit Pfeil
- Bewegung: Im Code: nur Zustandswechsel, kein Zuschnappen beim Treffer. Lauf- und Fallenphase nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-093: gestrichelter Entwurf vor dem Bestätigen; Bauplatz auch über ein Auswahlfeld wählbar
- Schwächen: Alle 81 Bauplätze gleichzeitig umrandet: starkes Gitter ohne Schwerpunkt; Falle ist nur ein Kreuz, kein gebauter Gegenstand; Figuren starten übereinander, sichtbar ist nur die oberste; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Fallenbild (z. B. Klappe oder Stachelbrett); Start- und Zielpodest; Werkstattboden
- Empfehlung: Falle als Gegenstand zeichnen, z. B. Bodenklappe mit Zähnen, rotes Feld als Unterlage behalten; Bauplätze nur mit Eckpunkten markieren, Rahmen erst beim Zeigen und beim Entwurf; Start und Ziel als Holzpodeste mit Fahne; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Hand setzt eine gezahnte Klappfalle auf einen Holzparcours, am anderen Ende wartet eine Figur mit Zielfahne
- **Umgesetzt:** Auf dem Werkbrett einen Bauplatz wählen und anschließend durch den Parcours laufen. Markierte Ecken kennzeichnen verfügbare Plätze. Ort: Blaue Werkbank mit Säge und Zahnrädern. Das helle Holzraster hebt sich im Seitenlicht vom Tisch ab.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner entsteht eine Falle. Im Spiel steht der grüne Zielpfeil rechts von den markierten Baufeldern. Platzwahl, Bestätigung und Zoom sind am Handy getrennt erreichbar.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: #rt-canvas drängt die vier Startnummern in eine Zelle. Am Handy braucht es Zoom, um sie zu lesen. → Alle starten auf demselben Feld. Zoom ist vorhanden, nach dem ersten Schritt trennen sich die Figuren.
- Noch offen: nichts

### Geschenkdiebe

P1: Leere Fläche mit kleinen Symbolen, weder Hof noch Diebstahl sind gestaltet

Vorher (3.49.0):

- Hintergrund: Violetter Verlauf nach Dunkelblau
- Spielfeld: Canvas 900×600, gezeichnet in public/games/workshop-kit.js (Zweig „gifts“)
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; am Desktop Steuerkreuz und runder Stick nebeneinander
- Spielobjekte: Päckchen 24 px mit Schleifenkreuz, Figuren als Nummernkreise mit Blickstrich, Zahl der Geschenke darüber
- Bewegung: Im Code: Schutzring nach Diebstahl, Figuren gleiten. Kein sichtbarer Griff und kein Geschenkflug; Ablauf nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-092: Anzahl der Geschenke steht direkt an der Figur; Blickrichtung und Schutzring sind sichtbar
- Schwächen: Boden aus senkrechten Strichen, derselbe Aufbau wie bei Scheinwerfer-Flucht; Alle Päckchen gleich und sehr klein, „▣“ als Ersatz für ein Geschenkbild; Desktop zeigt zwei Steuerungen für dieselbe Richtung; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Geschenke in zwei bis drei Formen; Hofboden; Geschenkzeichen für den Zähler
- Empfehlung: Hofpflaster als Kulisse, Päckchen in drei Formen mit Schleife und Schatten; Diebstahl zeigen: Päckchen fliegt in 300 ms von der bestohlenen zur stehlenden Figur; Stick nur bei Toucheingabe zeigen, wie in expedition.css; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Figur mit Augenmaske schleicht mit einem Päckchen davon, hinter ihr greift eine zweite Figur nach der offenen Schleife
- **Umgesetzt:** Päckchen im Hof einsammeln und den nächsten Gegner ansteuern. Der Zähler über der Marke zeigt die Beute. Ort: Violetter Pflasterhof vor Schnee und Tannen. Die helle Schneekante und kurze Schatten grenzen den Hof ab.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 46 von 65 (6 von 19 Kriterien nicht geprüft). Das Banner zeigt eine Verfolgung mit dem Paket. Im Feld sind Geschenke und nummerierte Figuren getrennt gezeichnet. Am Handy steht der Stick links neben dem Stehlenknopf.
- Danach behoben: stört: #rt-canvas zeigt die Paketzahl über den Marken bei 390 px nur wenige Pixel hoch.; feinschliff: geschenkdiebe.js:53 verwendet im deutschen Steuerhinweis „Space“.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Schatzgräber

P2: Eigene Erd- und Fundzeichnung ist da, Wiederholung und Umgebung schwächen sie

Vorher (3.49.0):

- Hintergrund: Brauner Verlauf nach Dunkelblau
- Spielfeld: Canvas 900×600, eigene Zeichnung in public/games/schatzgraeber/schatzgraeber.js über realtime-kit.js
- Oberfläche: Arena-Hülle mit Spielerleiste, Punktekarten und grünem Dock; Feld rund 21 % des Schirms; am Desktop Steuerkreuz und Stick nebeneinander
- Spielobjekte: Erdschollen mit Flecken, im Code gezeichnete Truhe, Bombe und Hinweisfelder, Figuren als Nummernkreise mit Grabring
- Bewegung: Im Code: Grabring läuft 0,7 s, Sterne bei Benommenheit. Aufdecken ohne Übergang; Funde nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-076: Grabungsstätte mit Schatz-, Bomben- und Zahlenmarken; Symbole ◆ und ● zusätzlich zur Farbe
- Schwächen: Alle Schollen tragen dasselbe Fleckenpaar, die Wiederholung fällt sofort auf; Figuren sind Nummern statt Avatare und tragen kein Werkzeug; Desktop zeigt zwei Steuerungen für dieselbe Richtung; Nummer vor der Zone-Zeile hat keine Bedeutung, Versalien nur 11 px (Handy 10,4 px)
- Fehlt: Drei bis vier Schollenvarianten; Spaten an der Figur; Grabungsrand mit Schnur und Pflöcken
- Empfehlung: Schollen in vier Varianten, Auswahl nur nach Feldnummer, damit nichts Verborgenes verraten wird; Rand als Grabungsfeld mit Pflöcken, Schnur und Aushub zeichnen; Beim Graben Erdkrümel werfen und Spaten zeigen; Lobbybild freigeben: max-width und max-height für .game-art in der Lobby zurücksetzen
- Neues Banner: Spaten steckt in frischer Erde, daneben eine halb freigelegte Truhe, eine zweite Figur stößt nebenan auf eine Bombe
- **Umgesetzt:** Feldweise nach Schätzen graben. Ein Seilraster gliedert die Erde, die Legende nennt Schatz und Bombe. Ort: Sandige Ausgrabungsstätte mit Zelt und Schubkarre. Seitliches Licht hebt die Ränder der braunen Gruben hervor.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 42 von 60 (7 von 19 Kriterien nicht geprüft). Im Banner liegen Truhe und Bombe unter der Erde. Im Feld stehen die Namen und Schatzmengen über den Figuren. Am Handy liegen Stick und Grabknopf nebeneinander.
- Danach behoben: stört: schatzgraeber.js:31 zeichnet Namen und Schatzmengen auf dem Handy mit rund 9 px.; feinschliff: schatzgraeber.js:33 setzt auf dem deutschen Grabknopf den Tastenhinweis „Space“.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Brückenroulette

P1: Das zentrale Motiv Brücke ist kaum zu erkennen und bleibt sehr klein.

Vorher (3.49.0):

- Hintergrund: Blaugrauer Verlauf, kein Fluss, kein Abgrund.
- Spielfeld: Die Brücke ist ein rund 155 Pixel breiter Kasten mit drei Schildern in der Mitte einer leeren Fläche.
- Oberfläche: Wahl eindeutig, aber nur über Knöpfe unten; die Planken selbst sind im Code keine Schaltflächen.
- Spielobjekte: Holzplanken mit Beschriftung; gebrochene Planke mit Schraffur im CSS. Keine Figuren.
- Bewegung: Keine eigene Animation gefunden; das Brechen ist ein reiner Farb- und Schraffurwechsel. EXP-083 geplant.
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Planken mit Holzmaserung und Namen; Bruch mit Schraffur und Text zusätzlich zur Farbe; Wahl geheim bis zur Auflösung
- Schwächen: Sieht aus wie ein Menü, nicht wie eine Brücke; Im CSS sind 640 Pixel Breite vorgesehen, genutzt wird ein Viertel; Punktliste nimmt mehr Platz ein als die Brücke
- Fehlt: Schlucht mit Fluss als SVG; Seile und Pfosten; Gebrochene Planke als SVG; Figuren für die Auflösung
- Empfehlung: Brücke auf volle Breite ziehen, Seile und Pfosten ergänzen; Schlucht und Fluss dahinter zeichnen, ohne zusätzliche Wege; Bei der Auflösung Avatare auf die Planken stellen, die gebrochene klappt weg
- Neues Banner: Hängebrücke über einer Schlucht, drei breite Planken nebeneinander, die mittlere splittert unter vier Spielfiguren.
- **Umgesetzt:** Eine der drei Holzplanken geheim wählen. Fragezeichen über dem Wasser halten die Entscheidungen der anderen verdeckt. Ort: Türkiser Fluss in einer sonnigen Felsenschlucht. Querbretter, Seile und genietete Pfosten tragen die Wahlmöglichkeiten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 42 von 60 (7 von 19 Kriterien nicht geprüft). Im kleinen Banner verschmelzen fallende Figuren mit der Bruchstelle. Im Spiel zeigen drei Fragezeichen die verdeckte Wahl, die Schaltflächen A bis C wiederholen die Beschriftung der Planken.
- Danach behoben: feinschliff: .kp-act reicht bei 768 px laut Messung bis x = 769. Der Rand liegt knapp außerhalb.
- Bewusst so belassen: feinschliff: scripts/banner/party-b.mjs:153 hebt die fallenden Figuren im quadratischen Ausschnitt zu wenig vom Wasser ab. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

### Reaktor-Notfall

P3: Eigene, stimmige Welt mit Höhepunkten; es bleiben Überdeckung und Größenverhältnis.

Vorher (3.49.0):

- Hintergrund: Wandpaneele mit Nieten in Petrol, als Kontrollraum erkennbar.
- Spielfeld: Pult mit Temperatursäule, Überhitzungsuhr und Reglern, darunter Hinweise und eingetragene Codes.
- Oberfläche: Aufgabe klar; am Handy verschwinden Hinweise der anderen und Codes unter dem Eingabebereich.
- Spielobjekte: Kühlrohre, Temperatursäule, Reglerfenster, Zeigerinstrument je Person, Hinweiskarte.
- Bewegung: EXP-094 belegt: steigende Säule, glühende Rohre, Dampf, Alarm, Rettung. Dokubild angesehen, Bewegung nicht.
- Ton: eigenes Klangpaket (EXP)
- Themenwelten: keine
- Erhalten: Kontrollraum mit Paneelen (EXP-094); Temperatursäule, Rohre und Dampf; Zeigerinstrument je Person
- Schwächen: Unteres Rohr läuft quer über das Pult und überdeckt den oberen Rand der Temperatursäule; Pult mit rund 300 Pixeln schmal gegenüber der Hinweistafel; Hinweise und Codes bilden eine lange Textliste
- Fehlt: Drehregler statt Fragezeichen-Fenster; Breiteres Pult mit Anzeigen; Eigenes Katalogbild als Breitfassung
- Empfehlung: Unteres Rohr hinter das Pult legen; Pult auf die Breite der Hinweistafel ziehen; Hinweise der Personen als zwei Spalten mit Zeigerinstrument setzen
- Neues Banner: Rundes Kontrollpult mit drei Drehreglern und roter Temperatursäule, Dampf aus den Rohren, vier Hände greifen gleichzeitig zu.
- **Umgesetzt:** Den gemeinsamen Code aus einzelnen Hinweisen ableiten. Die Uhr und die Drehregler stehen über einem gelochten Papierausdruck. Ort: Petrolfarbener Leitstand mit Kupferrohren, hell eingefassten Instrumenten, erhabenen Drehknöpfen und Licht von links oben.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 36 von 60 (7 von 19 Kriterien nicht geprüft). Die Hände am Pult verschwimmen im kleinen Banner. Im Spiel steht eine gut lesbare Uhr über drei Reglern. Auf 390 × 844 ist nur der eigene Hinweis vollständig sichtbar, die Bot-Hinweise liegen unterhalb des sichtbaren Bereichs.
- Danach behoben: feinschliff: reaktor-notfall.js:12 lässt in der Lobby offen, worauf „sie“ in „bevor sie überhitzt“ verweist.; stört: .rn-panel und .rn-board lassen bei 390 × 844 die Hinweise der Computer erst nach Scrollen lesen.
- Bewusst so belassen: feinschliff: scripts/banner/party-b.mjs:172 trennt Hände und Drehknöpfe im Quadrat nur schwach. → gerendert geprüft: Die Liste zeigt 72 × 54 px (4:3) am Handy und 112 × 63 px am Computer, nie ein Quadrat. Das Motiv ist erkennbar.
- Noch offen: nichts

## Einzelspieler (13)

| Spiel | VIS | Priorität | Paket | Banner vorher | SVQS-Schätzung | Stand |
| --- | --- | --- | --- | --- | --- | --- |
| 2048 (`2048`) | VIS-097 | P3 | DESIGN-R07 | erkennbar | 73 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Sudoku (`sudoku`) | VIS-096 | P2 | DESIGN-R07 | erkennbar | 62 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Wellenwacht (`wellenwacht`) | VIS-098 | P3 | DESIGN-R07 | generisch | 69 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Slot Arcade (`slot-arcade`) | VIS-113 | P3 | DESIGN-R07 | erkennbar | 69 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Snake (`snake`) | VIS-099 | P3 | DESIGN-R07 | erkennbar | 72 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Memory (`memory`) | VIS-100 | P3 | DESIGN-R07 | erkennbar | 71 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Minesweeper (`minesweeper`) | VIS-101 | P3 | DESIGN-R07 | erkennbar | 70 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Nonogramm (`nonogramm`) | VIS-102 | P3 | DESIGN-R07 | erkennbar | 63 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Sokoban (`sokoban`) | VIS-103 | P3 | DESIGN-R07 | erkennbar | 74 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Block Puzzle (`block-puzzle`) | VIS-104 | P3 | DESIGN-R07 | erkennbar | 71 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Solitaire (`solitaire`) | VIS-105 | P4 | DESIGN-R07 | gut | 79 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Mahjong Solitaire (`mahjong-solitaire`) | VIS-106 | P4 | DESIGN-R07 | erkennbar | 78 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |
| Match-3 (`match-3`) | VIS-107 | P4 | DESIGN-R07 | generisch | 74 | Banner und Spielfläche umgesetzt; unabhängig geprüft, Teilbewertung ohne Stufe |

### 2048

P3: Saubere eigene Kachelwelt, nur Kleinigkeiten offen

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelbraun
- Spielfeld: HTML-Raster in 2048-view.js und 2048.css: Holzrahmen, vertiefte Felder, Kacheln mit Kante
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts
- Spielobjekte: Kacheln mit Glanz und Unterkante, je Farbwelt eigene Tonleiter, Steinfelder in Aufgaben
- Bewegung: Im Code: Schieben, Verschmelzen und Erscheinen je unter 200 ms, ruhige Fassung vorhanden. Nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-097: warme Zahlentafel; Vier Farbwelten (Abendrot, Meer, Wald, Nachtlicht) und Kampagne mit Ziel und Fortschritt
- Schwächen: Zu Beginn sind nur zwei Kacheln zu sehen, die Farbwelt zeigt sich erst später; Rechte Spalte ist unter der Farbwahl leer; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Farbmuster in der Auswahl der Farbwelt
- Empfehlung: Farbwelt mit kleinen Farbproben statt nur Text wählen; Leere rechte Spalte für das nächste Ziel nutzen, z. B. höchste Kachel
- Neues Banner: Zwei warme Kacheln stoßen im Holzrahmen zusammen und verschmelzen zu einer größeren, leuchtenden Kachel
- **Umgesetzt:** Zahlen mit vier Richtungstasten im Quadrat verschieben und gleich hohe Steine verschmelzen. Ort: Braunes, mattes Tablett mit vertieften Fächern. Cremefarbene Steine haben eine helle Oberseite und eine dunklere Unterkante.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 50 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner treffen zwei 64er zusammen. Die Startsteine tragen große dunkle Ziffern. In der Handyansicht rücken die Richtungstasten direkt unter die vier Reihen.
- Danach behoben: feinschliff: .sp-metrics > span verteilt die sechs Angaben bei 390 px auf zwei Zeilen mit 13 px Schrift.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Sudoku

P2: Ein Sudoku lebt von Genauigkeit: Blocklinien brechen, am Handy fehlt ein Teil des Bretts

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Nachtblau, ruhig und ohne Schmuck: passt zum Spiel
- Spielfeld: HTML-Raster in sudoku-view.js und logic.css: helles Papierblatt mit dunklen Blocklinien
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Ziffernfeld mit Restzahl
- Spielobjekte: Vorgaben schwarz, Eingaben blau, Zeile, Spalte und Block leicht getönt, Notizen im Feld
- Bewegung: Im Code: Welle über alle Felder nach der Lösung, sonst bewusst ruhig. Nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-096: helle Logiktafel mit klarer Auswahl; 120 Aufgaben, Hinweise mit Erklärung, Restzahl je Ziffer
- Schwächen: Dicke Blocklinien sind an Reihe 3/6 und Spalte 3/6 unterbrochen und nur haarfein; Handy: nur gut 7 von 9 Spalten sichtbar, der Rest liegt hinter waagerechtem Schieben; Schalter „Ganzes Brett zeigen“ liegt am Handy unter dem sichtbaren Bereich; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Keine nötig
- Empfehlung: Blocklinien als eigene Ebene oder Verlaufsraster zeichnen, damit Nachbarfelder sie nicht überdecken (logic.css, box-right/box-bottom); Am Handy das ganze Brett als Standard zeigen, große Felder als Wahl; Schalter für die Brettgröße direkt über das Brett setzen
- Neues Banner: Bleistift trägt in ein halb gelöstes Raster auf festem Papier eine Ziffer ein, daneben Radiergummi und Späne
- **Umgesetzt:** Eine leere Zelle auswählen und über die Zifferntasten ergänzen. Randlinien gliedern die neun Blöcke. Ort: Hellblaues Papier auf nachtblauer Fläche mit kräftigen Linien. Die gleichmäßige Beleuchtung lässt Ziffern und Markierung hervortreten.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 65 (6 von 19 Kriterien nicht geprüft). Die Bleistiftspitze weist auf die blaue Zwei im Kreuz. Beim Start zeigt eine blaue Umrandung die freie Stelle an. Auf dem Handy steht das Tastenfeld unter dem Raster.
- Danach behoben: feinschliff: logic.css:104 setzt Restzahlen der Tasten auf 12 px.; stört: Langzeit-QA #20 (3.50.1): Kompakte Felder ohne Untergrenze (320 px: 32 px). → Mindestens 35 px, darunter beginnt die große Ansicht mit 44 px.
- Bewusst so belassen: stört: .solo-logic.fit .sdk-grid hat bei 390 px in der Gesamtansicht Felder von 36 × 36 px. Die Ansicht lässt sich umschalten. → Randabstand verkleinert, die Felder sind größer. Neun Spalten erreichen am Handy keine 44 px, der Umschalter bleibt.
- Noch offen: nichts

### Wellenwacht

P3: Eigene Welt mit guten Objekten, nur Texte und Feinheiten offen

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelblau; Spielfeld bringt die eigene Landschaft mit
- Spielfeld: Canvas aus wellenwacht-terrain.js und wellenwacht-art.js, Steuerung in wellenwacht-runtime.js: Wiese, Felsen, Portal, Burg
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Turmleiste unter dem Feld, Turmdaten rechts
- Spielobjekte: Sieben eigene Türme, Felsen mit Licht und Schatten, Portal, Burg mit Fahne, Gegnerbilder
- Bewegung: Im Code: Wellenbanner und laufende Zeichenschleife. Welle, Schüsse und Gegner nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-098: eigene Landschaft, Türme und Gegner; Fünf Landschaftskapitel mit Kartenvorschau in der Übersicht
- Schwächen: Turmnamen „Funkenmast“ und „Sonnenlinse“ stoßen an den Kartenrand; Wertzeile „Alle … Sekunden“ ist als Text unfertig; Schachbrettton im Gras und weiche Kreise wirken übereinander fleckig; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Titelbild mit Welle und Türmen
- Empfehlung: Turmkarten etwas breiter oder Namen kleiner umbrechen; „Feuert alle 0,6 Sekunden“ statt „Alle … Sekunden“; Graskreise abschwächen, Bauraster nur beim Platzieren zeigen
- Neues Banner: Kupfertürme auf grüner Wiese feuern auf eine Reihe Kriecher, die aus einem violetten Portal zur kleinen Burg zieht
- **Umgesetzt:** Türme zwischen Portal und Burg platzieren, bevor die nächste Welle dem gepunkteten Weg folgt. Ort: Die Kupferwiesen sind von oben zu sehen. Hellgrüne Felder und die Schatten grauer Felsen begrenzen den Weg vom violetten Portal.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 51 von 65 (6 von 19 Kriterien nicht geprüft). Banner und Kartenvorschau verbinden Portal, Felsen und die kleine Burg. Am Handy endet der sichtbare Kartenteil vor der Burg und die Turmauswahl nach dem vierten Eintrag.
- Danach behoben: stört: Langzeit-QA #20 (3.50.1): Levelkarten ragten bei 320 px über den Rand. → Der Name hat eine eigene Zeile.
- Bewusst so belassen: stört: .ww-scroll schneidet bei 390 px die achte sichtbare Spalte auf 24 px an. Der Zielpunkt erfordert Verschieben. → Umschalter „Große Felder“ zeigt die ganze Wiese.; feinschliff: .ww-towers zeigt den nächsten Turm am rechten Rand nur angedeutet. → Der angeschnittene Turm zeigt, dass die Reihe sich schieben lässt.
- Noch offen: nichts

### Slot Arcade

P3: Eigenständige Automaten, vor allem die Höhe am Desktop stört

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelgrau; die Automaten bringen eigene Gehäuse mit
- Spielfeld: HTML und CSS in slots-runtime.js und slots.css, Symbole als SVG aus slots-art.js: rotes Gehäuse mit Goldrahmen
- Oberfläche: Hub-Rahmen, Titel, drei Automaten zur Wahl, darunter das Gehäuse mit Walzen und Zählern
- Spielobjekte: Kirsche, Zitrone, Glocke, Sieben als eigene Vektoren; je Automat eigene Farben und Form
- Bewegung: Im Code: Walzenlauf mit Auslauf, Gewinnsymbol pulsiert, reduzierte Bewegung beachtet. Dreh nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: Drei Automaten mit eigener Gestaltung (Retro, Neon, Drachen); Hinweis auf Spielchips ohne Geldwert
- Schwächen: Am Desktop liegen Einsatz und Drehknopf unter dem sichtbaren Bereich; Rechte Zählerspalte ist fast leer und kostet Walzenbreite; VIS-113 steht noch auf geplant, obwohl die Gestaltung vorhanden ist; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Keine zwingend; Titelbild fehlt
- Empfehlung: Kopf und Automatenwahl flacher setzen, damit der Drehknopf ohne Schieben sichtbar ist; Zähler als schmale Zeile unter die Walzen legen; Neon- und Drachenautomat gesondert ansehen, hier nicht als Bild geprüft
- Neues Banner: Drei Automaten nebeneinander in dunkler Spielhalle: roter Retro-Kasten, Neon-Kasten und Drachen-Kasten, Walzen in Bewegung
- **Umgesetzt:** Einen von drei Automaten wählen und die Walzen mit dem gewählten Einsatz drehen. Ort: Weinrotes Gehäuse mit goldenen Kanten und einer Reihe heller Lampen. Die Walzen sind am Rand abgedunkelt.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 50 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner dreht die letzte Sieben ein. In beiden Startbildern stehen Kirschen, Zitronen und Glocken unter dem gewählten Automaten. Der Drehknopf liegt am Handy unter dem sichtbaren Bereich.
- Danach behoben: stört: .slot-spin liegt bei 390 × 844 unter dem ersten Bildausschnitt. Die untere Navigation verdeckt zunächst einen Teil von Guthaben und Auszahlung.; feinschliff: slots.css:61 füllt den Drehknopf mit einem hellen Verlauf.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Snake

P3: Stimmige Arcade-Welt, die Standardkarte könnte mehr Ort zeigen

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelviolett, passt zur Neonstadt
- Spielfeld: Canvas in snake-view.js: dunkles Raster mit violettem Rahmen, je Karte eigene Farben
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts
- Spielobjekte: Schlange mit Kopf, Augen und Schweif, Leuchtpunkt; Wände, Portale, Kristalle und Drohnen in Kampagnenkarten
- Bewegung: Im Code: Schlange gleitet zwischen den Schritten, Rütteln bei Verlust, ruhige Fassung vorhanden. Bewegung nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-099: Leuchtspur auf dunklem Raster; Fünf Kartenwelten: Neonstadt, Platine, Tunnelnetz, Kristallmine, Drohnensturm
- Schwächen: Klassische Karte zeigt von der Neonstadt nur Rahmen und Raster; Leuchten um den Rahmen ist Schmuck ohne Aufgabe; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Stadtgrundriss als leiser Boden für die Neonstadt
- Empfehlung: Neonstadt mit sehr dunklem Straßenraster aus der Vogelschau statt gleichmäßigem Gitter; Rahmenschein nur bei neuem Punkt kurz aufleuchten lassen
- Neues Banner: Türkis leuchtende Schlange windet sich durch dunkle Straßenblöcke und schnappt nach einem pinken Leuchtpunkt
- **Umgesetzt:** Die Schlange über die Richtungstasten zum nächsten Futter lenken und die eigene Länge verfolgen. Ort: Dunkles violettes Raster mit türkisfarbener Schlange und rotem Futterpunkt. Die Startabdeckung dämpft das Licht über dem Spielfeld.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 51 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner biegt die Schlange zur Beere ab. Die Bereitschaftsanzeige dunkelt den Kopf und den ersten Futterpunkt stark ab. Die Richtungstasten bleiben sichtbar.
- Danach behoben: feinschliff: .sn-note gerät am Handy mit der unteren Navigation in Konflikt. Der Hinweis zum Wischen ist im Startbild nur teilweise sichtbar.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Memory

P3: Gute Bildwelten, nur die Farbe der Umgebung folgt ihnen nicht

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Violett; dazu grünes Tuch im Gartenmotiv
- Spielfeld: HTML-Karten in memory-view.js und memory.css, Bilder als SVG aus memory-art.js
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; rechts die gefundenen Paare
- Spielobjekte: Rückseite mit Blüte in der Farbe der Motivwelt, helle Vorderseiten, gefundene Paare mit Haken
- Bewegung: Im Code: Drehen der Karten, Tausch, Anzeige der Merkzeit, ruhige Fassung vorhanden. Vorderseiten nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-100: helle Bildkarten mit Haken bei Fund; Vier Motivwelten: Garten, Meer, Weltall, Küche
- Schwächen: Violette Karte und grünes Tuch gehören nicht zusammen; Kopfbereich nimmt am Desktop viel Höhe, das Feld endet knapp am unteren Rand; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Umgebung je Motivwelt
- Empfehlung: Kartenfarbe der Umgebung an die gewählte Motivwelt anpassen (data-world liegt schon vor); Rückseite mit feinerem Muster je Welt, z. B. Welle, Stern, Kachel
- Neues Banner: Hand dreht eine Gartenkarte um, darunter erscheint ein Marienkäfer, das passende Bild liegt daneben schon offen
- **Umgesetzt:** Zwei Gartenmotive aufdecken und passende Paare unter den gefundenen Karten sammeln. Ort: Die Karten mit hellen Blüten liegen auf dunkelgrünem Grund. Schmale Lichtkanten und kurze Schatten trennen die vier Reihen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 53 von 65 (6 von 19 Kriterien nicht geprüft). Zwei Marienkäfer zeigen im Banner das Paar. Am Tisch bleiben zunächst alle 16 Blütenrückseiten gleich. Der Bereich für die Fundstücke wandert mobil unter das Raster.
- Danach behoben: feinschliff: .solo-memory wechselt vom violetten Auswahlbild zum grünen Gartentisch, obwohl das Gartenkapitel bereits ausgewählt ist.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Minesweeper

P3: Ausgereiftes Feld mit Geländen, am Handy fehlt der Hinweis auf den verdeckten Teil

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelgrün, passend zum Gelände
- Spielfeld: HTML-Raster in minesweeper-view.js und minesweeper.css: erhabene Felder, heller Boden
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Umschalter Aufdecken/Flagge
- Spielobjekte: Verdeckte Felder mit Kante, Zahlen farbig und fett, Flagge und Mine als SVG
- Bewegung: Im Code: Aufdecken als Welle, Explosion, Fahne fällt ins Feld, ruhige Fassung vorhanden. Explosion nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-101: geprägte Felder, gut lesbare Zahlen; Sechs Gelände: Wiese, Strand, Canyon, Moor, Gletscher, Vulkan
- Schwächen: Handy: nur gut 7 von 12 Spalten sichtbar, der Rest liegt hinter waagerechtem Schieben; Schalter „Ganzes Brett zeigen“ liegt unter dem Feld und halb hinter der Fußleiste; Rote Flagge im Umschalter steht auf dunklem Mast, der auf Grün kaum sichtbar ist; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Keine nötig
- Empfehlung: Am Handy Randschatten oder Übersicht zeigen, dass das Feld rechts weitergeht; Schalter für die Brettgröße über das Feld setzen; Fahnenmast im Umschalter heller zeichnen
- Neues Banner: Wiese in geprägten Platten, eine Platte ist angehoben und gibt den Blick auf eine Mine frei, daneben steckt eine rote Fahne
- **Umgesetzt:** Die freien Nachbarfelder an den Zahlen erkennen und verdächtige Flächen mit der Flagge kennzeichnen. Ort: Olivgrüne Rasenstücke mit heller Kante liegen über einem cremefarbenen Zahlengrund. Flaches Licht betont die noch geschlossenen Felder.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 45 von 65 (6 von 19 Kriterien nicht geprüft). Im kleinen Banner verdeckt die nahe Fahne einen Teil der Zahlen. Im Spiel öffnet sich die Mitte mit blauen, grünen und roten Hinweisen. Am Handy bleibt ein Ausschnitt des Brettes sichtbar.
- Danach behoben: feinschliff: scripts/banner/solo.mjs:122 lässt die Mine bei 56 px mit den hinteren Feldern verschmelzen.; stört: .ms-field zeigt bei 390 px die Randfelder nur mit etwa 30 px sichtbarer Breite. Die Werkzeugwahl liegt unter dem Ausschnitt.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Nonogramm

P3: Klare Logiktafel, Lücken bei Zahlenleiste und Handyansicht

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Violett, ruhig und ohne Schmuck: passt zum Spiel
- Spielfeld: HTML-Raster in nonogramm-view.js und logic.css: helles Karopapier mit Fünferlinien
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Umschalter Füllen/Leer markieren
- Spielobjekte: Violette Füllung, Kreuz für leer, erledigte Zahlen durchgestrichen, fertiges Bild in eigener Farbe
- Bewegung: Im Code: gefüllte Felder erscheinen nacheinander nach der Lösung. Fertiges Bild nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-102: Karopapier mit Fünferlinien; Fertige Motive in eigenen Farben, sechs Kapitel
- Schwächen: Handy: nur gut 6 von 10 Spalten sichtbar, der Rest liegt hinter waagerechtem Schieben; Zahlen stehen auf dem dunklen Grund statt auf dem Blatt, der Papiercharakter bricht ab; Erledigte Zahlen sind durchgestrichen und blass, die 0 ist kaum lesbar; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Keine nötig
- Empfehlung: Zahlenleisten als Teil des Papierbogens gestalten; Am Handy das ganze Brett als Standard zeigen, große Felder als Wahl; Erledigte Zahlen etwas kräftiger lassen
- Neues Banner: Karopapier mit halb ausgemaltem Pixelvogel, ein violetter Filzstift füllt gerade das nächste Kästchen
- **Umgesetzt:** Nach den Zahlen am Rand Kästchen füllen oder leer markieren, bis das verborgene Bild entsteht. Ort: Ein helles, lilafarbenes Blatt liegt auf einer dunklen Fläche. Kräftige Linien unterteilen das gleichmäßig helle Raster in Fünfergruppen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 44 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner bleibt die zweite Pfote des Hundes noch offen. Im Spiel beginnen die Hinweise mit einer gestrichenen Null. Auf dem Handy reicht der Ausschnitt nur bis zur sechsten Spalte.
- Danach behoben: fehler: logic.css:112 setzt erledigte Hinweise in .ng-clue.done mit nur 4,25 zu 1 Kontrast.; feinschliff: scripts/banner/solo.mjs:142 lässt die Hundesilhouette bei 56 px nur schwer erkennen.
- Bewusst so belassen: stört: .ng-field erfordert bei 390 px in der vergrößerten Ansicht seitliches Verschieben, um die letzten vier Spalten zu prüfen. → Umschalter „Ganzes Brett zeigen“ zeigt alle Spalten.
- Noch offen: nichts

### Sokoban

P3: Eigene Figuren und Welten, nur Mauerflächen und Umgebung sind karg

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelbraun
- Spielfeld: HTML-Raster in sokoban-view.js und sokoban.css mit SVG-Objekten: Mauern mit Vorderseite, Holzboden
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts
- Spielobjekte: Lagerarbeiter mit Mütze, Holzkiste mit Latten, Ziel als Ring mit Kreuz, Wände mit Schatten
- Bewegung: Im Code: Figur läuft den Weg, Kiste gleitet mit, ruhige Fassung vorhanden. Bewegung nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-103: lesbare Kacheln mit Mauern und Kisten; Fünf Lagerwelten: Hafenspeicher, Gewächshaus, Ziegelei, Eiskeller, Sternwarte
- Schwächen: Große blaue Mauerflächen ohne Material seitlich und unten, nur oben mit Wellblech; Kleine Lager stehen verloren in der breiten Karte; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Mauerfläche mit Material je Welt; Außenbereich, z. B. Kai
- Empfehlung: Mauerflächen je Welt mit leiser Struktur füllen (Blech, Ziegel, Eis); Rund um das Lager einen schmalen Außenstreifen passend zur Welt zeigen, z. B. Kai mit Wasser
- Neues Banner: Lagerarbeiter mit blauer Mütze stemmt sich gegen eine Holzkiste, vor ihm der Zielring, eine zweite Kiste steht in der Ecke fest
- **Umgesetzt:** Den Hafenarbeiter hinter die Kiste führen und sie auf das rot markierte Ziel schieben. Ort: Blaugraue Wellblechwände umgeben den sandfarbenen Speicherboden. Der Schatten unter der Kiste hebt sie vom Raster ab.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 65 (6 von 19 Kriterien nicht geprüft). Der Arbeiter im orangefarbenen Hemd schiebt die Kiste im Banner. In der ersten Halle liegen Kiste und Ziel übereinander. Die Pfeiltasten sitzen auf dem Handy direkt darunter.
- Danach behoben: feinschliff: .sp-metrics verteilt Schübe, Schritte und Zielanzahl auf dem Handy auf mehrere Zeilen mit 13 px Schrift.; feinschliff: Nachprüfung zu 3.50.1: „Hafenspeicher“ ragte bei schmalen Fenstern über den Kapitelknopf. → 14 px Schrift, weniger Rand.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Block Puzzle

P3: Fünf gute Materialien, zu Beginn aber kaum sichtbar

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelblau
- Spielfeld: HTML-Raster in blockpuzzle-view.js und blockpuzzle.css: gefliestes Feld mit heller Kante, drei Ablagen
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; drei Formen unter dem Feld
- Spielobjekte: Blöcke mit Kante und Struktur je Material, sechs Farben; ungültige Lage schraffiert
- Bewegung: Im Code: Ablegen mit Federn, Reihen räumen als Welle, ruhige Fassung vorhanden. Nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-104: Material und Muster zusätzlich zur Farbe; Fünf Materialien: Holz, Fliesen, Glas, Stein, Metall
- Schwächen: Leeres Startfeld: das Material zeigt sich nur klein in der Ablage; Feld und drei Ablagen haben denselben Leuchtrahmen, das Feld verliert an Gewicht; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Materialprobe in der Auswahl
- Empfehlung: Material mit kleinen Probeblöcken statt nur Text wählen; Ablagen ohne Rahmen oder dunkler zeichnen, damit das Feld führt; Leere Felder leicht nach Material strukturieren
- Neues Banner: Hand setzt eine glasierte Fliesenform in die letzte Lücke, die volle Reihe leuchtet auf und löst sich
- **Umgesetzt:** Eine von drei Formen auswählen und in freie Felder setzen, um eine Reihe zu vervollständigen. Ort: Dunkelblaues Brett mit vertieften Feldern und hellen Kanten an den aufliegenden Fliesen. Die Vorlage liegt unterhalb des Brettes.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 48 von 65 (6 von 19 Kriterien nicht geprüft). Die Hand überdeckt im kleinen Banner den rechten Teil des orangefarbenen Winkels. Auf dem Handy stehen zwei weiße Formen und eine blaue Form unter dem leeren Raster.
- Danach behoben: feinschliff: scripts/banner/solo.mjs:189 lässt in der kleinen Ansicht die Hautfarbe der Hand mit den orangefarbenen Steinen verschmelzen.; feinschliff: blockpuzzle.css:41 zeigt die Zusatzmarkierung mit 13 px.; feinschliff: Nachprüfung zu 3.50.1: Lange Kapitelnamen ragten bei schmalen Fenstern über den Kapitelknopf. → 14 px Schrift, weniger Rand.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Solitaire

P4: Vollständig ausgearbeitete Kartenwelt, nur eine Frage der Anordnung

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelgrün; der Filztisch trägt die Welt
- Spielfeld: HTML-Tisch in solitaire-view.js und solitaire.css: grüner Filz mit Holzrahmen und Tischornament
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Tisch, Rückseite und Kartenbild wählbar
- Spielobjekte: Eigene Karten mit Farbzeichen, Ass mit Medaillon, Rautenrückseite, Fundamente mit Farbsymbol
- Bewegung: Im Code: Karten fliegen, drehen und springen am Ende vom Tisch; ruhige Fassung vorhanden. Nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-105: Kartentisch mit Fundamentzeichen; Fünf Tische: Grüner Salon, Bibliothek, Wintergarten, Nachtzug, Uhrturm; Rückseiten und Kartenbilder wählbar
- Schwächen: Drei Auswahlfelder stehen während des Spiels dauerhaft neben dem Tisch; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Keine nötig
- Empfehlung: Auswahl für Tisch, Rückseite und Kartenbild unter „Einstellungen“ legen, rechts nur Spielhilfen
- Neues Banner: Abgelegter Herzkönig landet auf der wachsenden Reihe, rundum grüner Filz, Karten fächern sich in sieben Reihen
- **Umgesetzt:** Karten in absteigender Folge mit wechselnden Farben anlegen und vier Stapel nach Farben aufbauen. Ort: Grüner Filz mit hellem Zentrum und dunklem Holzrand. Helle Karten mit gemusterten roten Rücken stehen vor goldenen Ablagesymbolen.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 49 von 65 (6 von 19 Kriterien nicht geprüft). Die rote Sieben nähert sich im Banner einer Pik-Acht. Über der Acht liegt fälschlich eine schwarze Neun. Alle sieben Spalten und die vier Ablagen sind am Handy sichtbar.
- Danach behoben: fehler: scripts/banner/solo.mjs:198 legt Pik-Acht unter Kreuz-Neun. Die Folge verletzt den Farbwechsel aus public/singleplayer/solitaire-logic.js:40.; feinschliff: solitaire.css:25 verkleinert die Vorratszahl am Handy auf 12 px.; feinschliff: Nachprüfung zu 3.50.1: Lange Kapitelnamen ragten bei schmalen Fenstern über den Kapitelknopf. → 14 px Schrift, weniger Rand.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Mahjong Solitaire

P4: Material, Licht und Zustände stimmen, Gestaltung ist abgeschlossen

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelbraun; der Holztisch trägt die Welt
- Spielfeld: HTML-Steine in mahjong-view.js und mahjong.css, Zeichen als SVG aus mahjong-art.js: Holztisch mit Lagen
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Tischwahl und Mischen
- Spielobjekte: Elfenbeinfarbene Steine mit Dicke und Schatten, eigene Symbole, gesperrte Steine dunkel und schraffiert
- Bewegung: Im Code: Paar fliegt weg, Mischen dreht die Steine, ruhige Fassung vorhanden. Nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-106: Steinlagen mit klarem Unterschied frei/gesperrt; Drei Tische: Holz, Stein, Lack; eigene Zeichen statt fremder Vorlagen
- Schwächen: Zeichen auf gesperrten Steinen werden blass, zum Vorausplanen etwas schwach; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Keine nötig
- Empfehlung: Zeichen auf gesperrten Steinen etwas dunkler lassen, Schraffur bleibt das Merkmal
- Neues Banner: Pyramide aus elfenbeinfarbenen Steinen auf Holz, zwei Steine mit gleichem Blattzeichen heben sich heraus
- **Umgesetzt:** Zwei freie Bildsteine finden und abtragen, damit weitere Paare zugänglich werden. Ort: Cremefarbene Steine stehen auf einem warmen Holztisch. Kanten und kräftigere Schatten an der Mitte zeigen die Höhe der Pyramide.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 65 (6 von 19 Kriterien nicht geprüft). Im Banner lösen sich zwei Blattsteine aus dem Stapel. Auf dem Tisch sind freie Steine hell und blockierte schraffiert. Die Pyramide passt vollständig ins Handybild.
- Danach behoben: feinschliff: .sp-metrics verteilt Pyramide, Uhr, Paarzahl und freie Steine mobil auf zwei Zeilen mit 13 px Schrift.
- Bewusst so belassen: nichts
- Noch offen: nichts

### Match-3

P4: Eigene Pflanzenwelt mit klaren Formen, offen ist nur das Katalogbild

Vorher (3.49.0):

- Hintergrund: Gemeinsames Hub-Foto (Raum bei Lampenlicht), davor Karte in Dunkelgrün, passt zum Garten
- Spielfeld: HTML-Raster in match3-view.js und match3.css, Pflanzen als SVG aus match3-art.js: Erdbeet mit Rahmen
- Oberfläche: Hub-Rahmen mit Seitenleiste, darunter Karte in Spielfarbe mit Kennzahlen, Spielfeld links und Werkzeugen rechts; Ziel über dem Feld, Pflanzenhilfe rechts
- Spielobjekte: Blüte, Beere, Blatt, Pilz, Eichel als klar verschiedene Formen, dazu Spezialpflanzen
- Bewegung: Im Code: Tauschen, Fallen, Räumwelle und Punkte; ruhige Fassung vorhanden. Nicht gesehen
- Ton: gemeinsame Klänge seiner Spielfamilie
- Themenwelten: keine
- Erhalten: VIS-107: botanisches Symbolset, ohne Farbe unterscheidbar; Sechs Gärten vom Frühbeet bis zum Nachtgarten
- Schwächen: Symbol im Katalog passt nicht zum gestalteten Spiel; Handy: Feld reicht über die Kartenränder hinaus bis fast an den Bildschirmrand; Handy: Beschriftung „Einstellungen“ bricht in der Fußleiste mitten im Wort um (Hub, nicht das Spiel)
- Fehlt: Titelbild mit den Pflanzen
- Empfehlung: Katalogbild aus den vorhandenen Pflanzenformen bauen; Feldrand am Handy an die Kartenbreite angleichen
- Neues Banner: Erdbeet von oben, drei Fliegenpilze in einer Reihe leuchten auf, eine Gießkanne schwebt darüber
- **Umgesetzt:** Pflanzen im Beet tauschen und mit Reihen von mindestens drei gleichen Motiven das Punkteziel erfüllen. Ort: Ein braunes Beet liegt vor dunkelgrünem Grund. Gleichmäßig helle Blüten, Blätter, Beeren, Pilze und Eicheln trennen sich durch ihre Umrisse.
- **Prüfung** (Codex, unabhängig von der Gestaltung, 2026-12-31): 57 von 65 (6 von 19 Kriterien nicht geprüft). Die Gießkanne weist im Banner auf drei Pilze. Das mobile Beet zeigt alle acht Reihen samt Zielbalken. Die Erklärung der Spezialpflanzen beginnt darunter.
- Danach behoben: nichts
- Bewusst so belassen: feinschliff: .m3-legend beginnt am Handy unterhalb des Beets. Die Erklärung der Spezialpflanzen erfordert Scrollen. → Das Beet hat Vorrang. Die Erklärung beginnt jetzt im ersten Bild.
- Noch offen: nichts
