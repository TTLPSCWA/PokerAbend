# F3 Compact Seat

Der Projektinhaber hat F3 am 1. Januar 2027 für die gemeinsame Spieleranzeige ausgewählt. F3 liefert die Form, die flache Tischkante und die vom Spiel abgeleiteten Materialien. Das Zugdreieck aus F2 ergänzt den beschrifteten aktiven Platz. Der bisherige Referenzstand ist 3.50.3 auf `7f7b07d7`.

## PLAYER-DISPLAY-OVERHAUL-01

Dieser Arbeitspunkt wird mit `PLAYER-DISPLAY-COMPACT-FINAL-01` weitergeführt. Ausgangspunkt war die gemeinsame Kit-Spielerleiste mit Avataren und der räumliche Tischring. Die Entwurfsmessung umfasste 180 Kombinationen je Variante und 720 insgesamt. Die größte gemessene Leistenhöhe im Entwurf lag bei 156 Pixeln für die alte Darstellung und bei 96 Pixeln für F3. Die Werte stammen aus der lokalen Vergleichsseite. Die Abnahme verwendet die Spieloberflächen mit echten Raumansichten.

## Gemeinsame Anzeige

- Leiste und Tischring verwenden denselben Compact-Seat-Renderer. Spielinterne Leisten, Brettfelder, Teamtafeln und die räumlichen Plätze von Hold’em und Omaha behalten ihre Aufgaben.
- Name und öffentliche Hauptkennzahl stehen zusammen mit dem Avatar im Kopf. Zugtext und Dreieck markieren die Person am Zug. Der Kopf markiert bei Bedarf Host und eigenen Platz. Der Statusbereich enthält Bot-Schwierigkeit, Gewinner, Ausscheiden und Verbindung entsprechend der vorhandenen öffentlichen Raumansicht.
- Nur tatsächlich zugeteilte und öffentlich vorhandene Sitzplätze werden nummeriert. Bei Poker und Omaha stammen sie aus dem Sitzfeld am Tisch. Die Draw-Familie zeigt die öffentliche Nummer der laufenden Hand. Sie beginnt in der Anzeige bei 1. Andere Tabellen nutzen Namen, Rollen oder Farben zur Orientierung.
- Die letzte öffentliche Aktion erhält an ihrem Platz einen festen Textbereich mit zwei sichtbaren Zeilen in der schmalen Leiste sowie einer in der breiten Leiste und am Tischring. Der vollständige lokalisierte Wortlaut bleibt im DOM und im Tooltip. Am Zug bleibt die Leiste per Tastatur und Touch scrollbar.
- Der Renderer hält unverändertes Markup in der Leiste. Er rückt bei relevantem Zug- oder Größenwechsel nach, wenn der aktive Platz außerhalb des sichtbaren Ausschnitts liegt. Schnell wechselnde Werte in Spiel-HUDs werden gezielt aktualisiert.

## Abnahme im Spiel

- Alle 96 registrierten Mehrspielerspiele erreichten auf Desktop und Mobil Lobby und gestartete Runde ohne horizontales Überlaufen. 192 von 192 Startprüfungen. Für 13 Solo-Spiele entfällt die Mehrspieleranzeige.
- `npm run test:fast` mit ESLint. 2.904 bestanden, 2 übersprungen. Die geprüfte Kniffel-Einzahl verwendet die vorhandenen deutschen und englischen Zahlformen.
- Im abschließenden Poker-Lauf 16 unmittelbar bestanden. Beide nach einem Zeitlimit einzeln wiederholten Kontrastfälle bestanden. Dazu zählen lesbare Gewinner- und Verliererkarten in beiden Browserprojekten.
- 18 von 18 gezielte Prüfungen für Tastatur, Namen, Kontrast, Ansagen und Sprache. Die Tischprüfung lief für sieben Spiele in beiden Browserprojekten.
- Der engste Hold’em-Tisch zu neunt bestand sechs gezielte Wiederholungen mit Fold, Call, Raise, Pot und offenen Flopkarten. Eine zusätzliche Prüfung bei 640 × 360, 390 × 844 und 320 × 568 bestätigte Abstand zwischen Avatar, Name und Bot-Schwierigkeit in beiden Browserprojekten.
- 78 von 78 im Regressionslauf mit den Zuständen aus 3.50.0 bis 3.50.3. Nach Verdichtung der Leiste erneut 20 von 20 gezielte Fälle, unter anderem UNO, Hütchen, Werwolf, Kartenwerte, Scrollen und Draw-Poker nach Reconnect.
- 20 Basismessungen auf 3.50.3 und 20 F3-Nachmessungen an zehn echten Tischen bei 1440 × 900 und 390 × 844. Die zusätzliche Monopoly-Prüfung mit künstlichem Thema war auf beiden Projekten grün. Sie erfasst Fokus beim Spielstandwechsel, Klick oder Tap und das Umschalten zurück zur Standardansicht.
- Für acht repräsentative Spiele alle angebotenen Spielerzahlen in der Lobby durchlaufen, zusammen 59 Besetzungen. Bei größter Besetzung wurden zehn Fenstergrößen vermessen. Beim Poker zählt am Handy der eigene Platz in der Aktionsleiste. Die Bestandsprüfung erfasst pro Spiel eine gültige Besetzung. Sie spielt die einzelnen Varianten und Spielerzahlen nicht in allen Größen vollständig durch.
- Die Änderungen liegen im Frontend. Die Sichtprüfung und vorhandene Geheimnis-Regressionen erfassen unveränderte Grenzen für Rollen, Karten, zugängliche Orte und Sitznummern. Die Tests ergeben keine neue SVQS-Gesamtwertung.

### Platzbedarf und Sichtbarkeit

Unter gleichen Startbedingungen erhält UNO am Handy 10 px und am Desktop 27 px zusätzliche Spielhöhe. Monopoly gewinnt 12 beziehungsweise 11 px. Bei Scotland Yard und Hütchen passen in der kleinen gemeinsamen Leiste mehr vollständig sichtbare Plätze in die Breite. Langer Rollen- oder Fortschrittstext belegt eine zweite Zeile. Im Mobilvergleich bleiben bei Scotland Yard 34 px, bei Hütchen 33 px und bei Kniffel 23 px weniger Spielhöhe. Volle Namen sind in der Sitzbeschriftung hinterlegt. Bei 390 px können lange Namen in der kompakten Leiste früher gekürzt erscheinen. Die Tischräume von Hütchen und Schach behalten im Desktop-Vergleich ihre Höhe. Ein einzelnes Maß der Leiste beschreibt die Lesbarkeit und die sichtbaren Spielerplätze nur teilweise.

| Spiel-ID | Ansichtsgröße | Plätze | Leiste oder größtes Sitzschild 3.50.3 → F3 | Spielbereich (Höhe) 3.50.3 → F3 |
| --- | --- | ---: | ---: | ---: |
| `farbenchaos` | 1440 × 900 | 4 | 96 px → 68 px | 478 px → 505 px |
| `farbenchaos` | 390 × 844 | 4 | 92 px → 81 px | 346 px → 356 px |
| `scotland-yard` | 1440 × 900 | 4 | 65 px → 66 px | 698 px → 698 px |
| `scotland-yard` | 390 × 844 | 4 | 61 px → 95 px | 557 px → 523 px |
| `poker` | 1440 × 900 | 4 | 70 px → 66 px | 900 px → 900 px |
| `poker` | 390 × 844 | 3 | 92 px → 100 px | 844 px → 844 px |
| `kniffel` | 1440 × 900 | 4 | 57 px → 68 px | 724 px → 713 px |
| `kniffel` | 390 × 844 | 4 | 57 px → 81 px | 633 px → 610 px |
| `schaetzmeister` | 1440 × 900 | 4 | 65 px → 66 px | 642 px → 641 px |
| `schaetzmeister` | 390 × 844 | 4 | 61 px → 79 px | 486 px → 468 px |
| `werwolf` | 1440 × 900 | 6 | 71 px → 91 px | 781 px → 781 px |
| `werwolf` | 390 × 844 | 6 | 61 px → 79 px | 629 px → 612 px |
| `schubsarena` | 1440 × 900 | 4 | 65 px → 66 px | 672 px → 671 px |
| `schubsarena` | 390 × 844 | 4 | 61 px → 65 px | 502 px → 498 px |
| `monopoly` | 1440 × 900 | 4 | 77 px → 66 px | 615 px → 626 px |
| `monopoly` | 390 × 844 | 4 | 108 px → 95 px | 445 px → 457 px |
| `huetchen` | 1440 × 900 | 4 | 71 px → 91 px | 737 px → 737 px |
| `huetchen` | 390 × 844 | 4 | 63 px → 95 px | 584 px → 551 px |
| `schach` | 1440 × 900 | 2 | 71 px → 91 px | 737 px → 737 px |
| `schach` | 390 × 844 | 2 | 61 px → 79 px | 585 px → 568 px |

| Spiel-ID | Belegte Plätze in der Lobby | Plätze bei Partiestart | Fenstergrößen bei Maximalbesetzung |
| --- | --- | ---: | ---: |
| `farbenchaos` | 2, 3, 4, 5, 6, 7, 8 | 8 | 10 |
| `scotland-yard` | 3, 4, 5, 6 | 6 | 10 |
| `poker` | 2, 3, 4, 5, 6, 7, 8, 9 | 9 | 10 |
| `kniffel` | 1, 2, 3, 4, 5, 6 | 6 | 10 |
| `schaetzmeister` | 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 | 12 | 10 |
| `werwolf` | 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18 | 18 | 10 |
| `schubsarena` | 2, 3, 4, 5, 6, 7, 8 | 8 | 10 |
| `huetchen` | 2, 3, 4 | 4 | 10 |

## Bestand je Spiel

Die Angaben zu Spielerzahlen stammen aus der Registrierung. Desktop und Mobil nennen die Anzahl sichtbarer Schilder im Bestandslauf, den Renderer und gegebenenfalls das Spiel-HUD. Poker und Omaha zeigen am Handy die eigenen Karten, Chips und Aktionen im Dock. In den übrigen Spielen folgen Ring und Leiste dem bestehenden Layout des jeweiligen Spiels.

### Karten

| Spiel | ID | Spieler offiziell | Desktop | Mobil | Anbindung |
| --- | --- | ---: | --- | --- | --- |
| Texas Hold'em | `poker` | 2–9 | 4 · Tisch | 3 · Tisch | Eigene räumliche Hold’em-Plätze, Chips, öffentliche Platznummer und Zugring |
| Mau-Mau | `maumau` | 2–8 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| UNO | `farbenchaos` | 2–8 | 4 · Leiste | 4 · Leiste | Öffentliche Kartenzahl, Zug und Aktion, einschließlich UNO-Varianten |
| Phase 10 | `zehnetappen` | 2–6 | 4 · Leiste | 4 · Leiste | Kartenzahl, öffentliche Phase und Partner im Teammodus |
| Skip-Bo | `stapelrennen` | 2–6 | 4 · Leiste | 4 · Leiste | Kartenzahl und öffentlicher Spielstapel am Tisch |
| Schwimmen | `schwimmen` | 2–9 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Blackjack | `blackjack` | 1–7 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Mogeln | `mogeln` | 3–8 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Präsident | `praesident` | 3–8 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Durak | `durak` | 2–6 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Omaha | `omaha` | 2–9 | 4 · Tisch | 3 · Tisch | Eigene räumliche Omaha-Plätze, Chips, öffentliche Platznummer und Zugring |
| 6 nimmt! | `sechs-nimmt` | 2–10 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Monopoly Deal | `monopoly-deal` | 2–5 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Hearts | `hearts` | 3–5 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Five Card Draw | `five-card-draw` | 2–6 | 4 · Leiste | 4 · Leiste | Ring/Leiste, Platznummer aus der öffentlichen Hand, öffentlicher Chip-/Handkartenstand |
| Omaha Hi/Lo | `omaha-hi-lo` | 2–9 | 4 · Leiste | 4 · Leiste | Ring/Leiste, Platznummer aus der öffentlichen Hand, öffentlicher Chip-/Handkartenstand |
| Short Deck Poker | `short-deck` | 2–9 | 4 · Leiste | 4 · Leiste | Ring/Leiste, Platznummer aus der öffentlichen Hand, öffentlicher Chip-/Handkartenstand |
| Seven Card Stud | `seven-card-stud` | 2–7 | 4 · Leiste | 4 · Leiste | Ring/Leiste, Platznummer aus der öffentlichen Hand, öffentlicher Chip-/Handkartenstand |
| Exploding-Deck | `exploding-deck` | 2–10 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Skat | `skat` | 3–3 | 3 · Leiste | 3 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Doppelkopf | `doppelkopf` | 4–4 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Stichmeister | `stichmeister` | 3–6 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |

### Würfel

| Spiel | ID | Spieler offiziell | Desktop | Mobil | Anbindung |
| --- | --- | ---: | --- | --- | --- |
| Mäxchen | `maexchen` | 2–10 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Schocken | `schocken` | 2–8 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Kniffel | `kniffel` | 1–6 | 4 · Leiste | 4 · Leiste | Punkte und Runde an der Anzeige, Würfe am Würfeltablett |
| Shut the Box | `shutthebox` | 1–8 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Zehntausend | `zehntausend` | 2–8 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Würfelpoker | `wuerfelpoker` | 2–6 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Lügenwürfel | `luegenwuerfel` | 2–6 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Chicago | `chicago` | 2–6 | 4 · Ring | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Würfelduell | `wuerfelduell` | 2–4 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Risiko-Würfeln | `risiko-wuerfeln` | 2–8 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Würfeljagd | `wuerfeljagd` | 2–8 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Monsterwürfel | `monsterwuerfel` | 1–6 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |
| Würfel-Auktion | `wuerfel-auktion` | 3–8 | 4 · Leiste | 4 · Leiste | Kit mit bestehender öffentlicher Spielinformation |

### Brett und Strategie

| Spiel | ID | Spieler offiziell | Desktop | Mobil | Anbindung |
| --- | --- | ---: | --- | --- | --- |
| Mensch ärgere Dich nicht | `huetchen` | 2–4 | 4 · Ring | 4 · Leiste | Spielerfarbe, Zielsteine und öffentliche Partner bei Team |
| Schiffe versenken | `schiffe` | 2–2 | 2 · Ring | 2 · Leiste | Bereitschaft und öffentliche Anzahl der verbliebenen Schiffe |
| Vier gewinnt | `viergewinnt` | 2–2 | 2 · Ring | 2 · Leiste | Spielerfarbe |
| Mühle | `muehle` | 2–2 | 2 · Ring | 2 · Leiste | Farbe, Steine und öffentlich sichtbare Spielphase |
| Reversi | `reversi` | 2–2 | 2 · Ring | 2 · Leiste | Farbe und Steine |
| Dame | `dame` | 2–2 | 2 · Ring | 2 · Leiste | Farbe und Steine |
| Domino | `domino` | 2–4 | 4 · Ring | 4 · Leiste | Steinzahl |
| Monopoly | `monopoly` | 2–8 | 4 · Leiste | 4 · Leiste | Öffentliche Bilanz- und Positionsdaten, eigenständige Brettthemen |
| Spiel des Lebens | `spiel-des-lebens` | 2–6 | 4 · Leiste | 4 · Leiste | Geld, Kinder und gekaufte Lebenskarten |
| Scotland Yard | `scotland-yard` | 3–6 | 4 · Leiste | 4 · Leiste | Ermittlerfarben und öffentlich sichtbares Rollen- und Ticketmaterial |
| Hex | `hex` | 2–2 | 2 · Leiste | 2 · Leiste | Spielerfarbe und Spielrichtung |
| Backgammon | `backgammon` | 2–2 | 2 · Leiste | 2 · Leiste | Matchpunkte und Pips |
| Scrabble | `scrabble` | 2–4 | 4 · Leiste | 4 · Leiste | Punkte und Steinzahl |
| Schach | `schach` | 2–2 | 2 · Ring | 2 · Leiste | Spielerfarben und eigene Live-Uhren am Brett |
| Gebietskampf (Risiko-inspiriert) | `gebietskampf` | 2–6 | 4 · Leiste | 4 · Leiste | Spielerfarben, öffentliche Gebiete und Armeen, Brett beibehalten |
| Städtehandel | `staedtehandel` | 3–6 | 4 · Leiste | 4 · Leiste | Siegpunkte, öffentliche Ressourcenanzahlen, Phasen und Brett |
| Labyrinth-Brett | `labyrinth-brett` | 2–4 | 4 · Leiste | 4 · Leiste | Gefundene und offene Schätze |
| Schatzinsel | `schatzinsel` | 2–4 | 4 · Leiste | 4 · Leiste | Schatzanzahl, bereit und ausgeschieden |

### Party, Team und Echtzeit

| Spiel | ID | Spieler offiziell | Desktop | Mobil | Anbindung |
| --- | --- | ---: | --- | --- | --- |
| Schätzmeister | `schaetzmeister` | 2–12 | 4 · Leiste | 4 · Leiste | Öffentliche Punkte und Antworten/Bereitschaft entsprechend der Spielphase |
| Schlagfertig | `schlagfertig` | 3–8 | 4 · Leiste | 4 · Leiste | Öffentliche Punkte, Beiträge und Abstimmung |
| Wer hat das gesagt? | `werhatdasgesagt` | 3–10 | 4 · Leiste | 4 · Leiste | Öffentliche Punkte und Phasenstatus |
| Zahlenzoo | `zahlenzoo` | 2–8 | 4 · Leiste | 4 · Leiste | Gemeinsame Wertung für Aufgaben pro Person |
| Gedächtnisküche | `gedaechtnis-kueche` | 2–8 | 4 · Leiste | 4 · Leiste | Gemeinsame Wertung für Aufgaben pro Person |
| Pfeilfieber | `pfeilfieber` | 2–8 | 4 · Leiste | 4 · Leiste | Gemeinsame Wertung für Aufgaben pro Person |
| Sortierstation | `sortierstation` | 2–8 | 4 · Leiste | 4 · Leiste | Gemeinsame Wertung für Aufgaben pro Person |
| Tickendes Paket | `tickendes-paket` | 3–8 | 4 · Ring | 4 · Leiste | Minuspunkte und Besitz des Pakets |
| Werwolf | `werwolf` | 6–18 | 6 · Ring | 6 · Leiste | Öffentlicher Lebensstatus, Rollen nur bei bestehender öffentlicher Aufdeckung |
| Wer bin ich? | `wer-bin-ich` | 3–10 | 4 · Leiste | 4 · Leiste | Zug, öffentliche Ergebnisse und private Spielbegriffe im zugehörigen Spielbereich |
| Kritzelpost | `kritzelpost` | 3–12 | 4 · Leiste | 4 · Leiste | Tischleiste für öffentliche Phasen, Zeichnen und Weitergeben im Spielfeld |
| Bildunterschrift | `bildunterschrift` | 3–12 | 4 · Leiste | 4 · Leiste | Tischleiste für öffentliche Phasen, Texte und Abstimmung im Spielfeld |
| Meme-Duell | `meme-duell` | 3–12 | 4 · Leiste | 4 · Leiste | Öffentliche Punkte |
| Malen & Raten | `malen-raten` | 3–12 | 4 · Leiste | 4 · Leiste | Tischleiste für öffentliche Phasen, Zeichnen und Raten im Spielfeld |
| Bröckelboden | `broeckelboden` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Kronenjagd | `kronenjagd` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Laser-Hüpfer | `laser-huepfer` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Story-Chaos | `story-chaos` | 3–12 | 4 · Leiste | 4 · Leiste | Öffentliche Beiträge und Wertung nach Spielphase |
| Zahlenreihe | `zahlenreihe` | 2–10 | 4 · Leiste | 4 · Leiste | Punkte und öffentlicher Phasenstatus |
| Doppelagent | `doppelagent` | 3–10 | 4 · Ring | 4 · Leiste | Öffentliche Punkte, Abstimmungsdetails im Spielfeld, private Rollen in der eigenen Akte |
| Lügenbaron | `luegenbaron` | 3–10 | 4 · Leiste | 4 · Leiste | Punkte und Abstimmungsstatus, Aktion am Spielfeld auf kleinen Geräten |
| Jäger & Schatten | `jaeger-schatten` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Infektionsjagd | `infektionsjagd` | 3–12 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Letzter Schutzplatz | `letzter-schutzplatz` | 2–12 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Regelwahnsinn | `regelwahnsinn` | 3–12 | 4 · Leiste | 4 · Leiste | Punkte und Phasenstatus, Aktion am Spielfeld auf kleinen Geräten |
| Geschenkfänger | `geschenkfaenger` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Rhythmus-Rausch | `rhythmus-rausch` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Stillgestanden! | `stillgestanden` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Bomben-Duell | `bomben-duell` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Schubsarena | `schubsarena` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Scheinwerfer-Flucht | `scheinwerfer-flucht` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Minenlauf | `minenlauf` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Labyrinth-Chaos | `labyrinth-chaos` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Puzzle-Panik | `puzzle-panik` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Wortjagd | `wortjagd` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Kistenchaos | `kistenchaos` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Gummiband-Challenge | `gummiband-challenge` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Turmbauer | `turmbauer` | 2–10 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Fallenbauer | `fallenbauer` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Geschenkdiebe | `geschenkdiebe` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Schatzgräber | `schatzgraeber` | 2–8 | 4 · Leiste + HUD | 4 · Leiste + HUD | Kit + Spiel-HUD für laufende Werte |
| Brückenroulette | `brueckenroulette` | 3–8 | 4 · Leiste | 4 · Leiste | Punkte und Phasenstatus, Aktion am Spielfeld auf kleinen Geräten |
| Reaktor-Notfall | `reaktor-notfall` | 2–8 | 4 · Leiste | 4 · Leiste | Punkte und gemeinsame Spielaufgaben |

### Solo

2048 (`2048`), Sudoku (`sudoku`), Wellenwacht (`wellenwacht`), Slot Arcade (`slot-arcade`), Snake (`snake`), Memory (`memory`), Minesweeper (`minesweeper`), Nonogramm (`nonogramm`), Sokoban (`sokoban`), Block Puzzle (`block-puzzle`), Solitaire (`solitaire`), Mahjong Solitaire (`mahjong-solitaire`), Match-3 (`match-3`). Diese Spiele besitzen keine Mehrspieler-Sitze.

## Unteragenten

| ID | Beitrag |
| --- | --- |
| A01 | Gemeinsames F3-Schild, feste Aktionszeile, öffentlicher Zug und stabile Platznummern, Scrollen, Ring und Verdichtung der Leiste. 48 gezielte Node-Tests. |
| A02 | Poker und Omaha, Erhalt von Tischplätzen, Chips, Zugring und Status, Karten- und Würfelprofile geprüft. |
| A03 | 18 Brettspiele, Material für Scotland Yard und Schach, Monopoly-Porträts und stabile Scrolltaste. 73 Node-Tests. |
| A04 | 43 Partyspiele, davon 21 Gesellschaftsprofile und 22 Echtzeitspiele, Werwolf-Status und öffentliche Teamdaten. 112 gezielte Node-Tests. |
| A05 | 22 Echtzeit- und Arcade-Spiele, gemeinsame kompakte HUDs sowie gezieltes Aktualisieren nach Spieler-ID. 28 Node-Tests. |
| A06 | Gezielte Playwright-Fälle für UNO, Werwolf, lange Meldungen, Sprachwechsel, Touch, Tastatur und Draw-Poker-Reconnect. |
| A07 | Unabhängige Prüfung zu öffentlichen Feldern, Lebenszyklus, Design, Testgleichwertigkeit, Poker-Geometrie und Monopoly-Fokus. |

Die Kategorien wurden in überlappenden Arbeitsphasen mit höchstens drei Unteragenten bearbeitet. Die Werkzeuggrenze erforderte mehrere Gruppen. A00 hat die Browserläufe koordiniert, die gemeinsamen Ergebnisse integriert und die Machbarkeit am tatsächlichen Tisch geprüft. Die 192 Bestandsfälle dauerten mit drei Workern 4,5 Minuten.

## Bereinigung und Freigabe

Der ausgewählte Entwurf ist in Kit, Poker und den zuständigen Spiel- und HUD-Komponenten umgesetzt. Der Ordner `docs/design/drafts/player-display-r1` war bereits abwesend. `docs/design/drafts/player-display-compact-r1` ist nach Verweisprüfung entfernt, sieben Dateien mit 43.714 Byte. Ein fehlerhaft gesetzter Playwright-Ausgabepfad hat vorher temporäre Prüfdateien gelöscht, darunter zwei ältere Entwurfsartefakte mit zusammen 197.940 Byte. Die benötigten Basismessungen wurden anschließend wiederholt. Weitere 437 temporäre Dateien dieses Integrationslaufs mit 571.854.827 Byte wurden nach Abschluss der Prüfung entfernt. Die Mengen geben Dateigrößen an.

Der Vault-Abgleich meldete 0 Fehler und 0 Warnungen. 3.51.0 ist aufgrund des spielübergreifenden Gestaltungspakets als Minor-Version lokal vorbereitet. Die ausdrückliche Freigabe für Commit und Push liegt vor. Die aufgeschobene Langzeit-QA von 3.50.3 und die GitHub-Abnahme einer künftigen Veröffentlichung sind weiterhin offen.
