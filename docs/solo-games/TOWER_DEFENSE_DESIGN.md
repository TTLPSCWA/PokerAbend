# Wellenwacht – SOLO-003

Ein eigenes Tower-Defense-Spiel, `/#solo/wellenwacht`. Karten, Namen, Figuren und Bilder sind selbst gemacht. Seit 3.43.0 gibt es eine Kampagne mit 15 Missionen, Endgegner und ein Endlosspiel. Das bisherige freie Spiel mit zwölf Wellen ist geblieben, und alte Spielstände laufen weiter.

## Dateien

| Datei in `public/singleplayer/` | Aufgabe |
| --- | --- |
| `wellenwacht-logic.js` | Regeln, Simulation, Speichern und Prüfen eines Spielstands. Läuft auch unter Node |
| `wellenwacht-maps.js` | Karten, Missionen und Kapitel |
| `wellenwacht-runtime.js`, `wellenwacht.css` | Startseite, Bedienung, Ton |
| `wellenwacht-terrain.js` | malt die Landschaft einmal je Karte |
| `wellenwacht-art.js` | malt Türme, Gegner und Effekte in jedem Bild |

## Missionen

| Nr. | ID | Karte | Wellen | Endgegner in Welle | Ziel |
| --- | --- | --- | --- | --- | --- |
| 1 | `ww-meadow` | Kupferwiesen | 20 | Koloss 20 | überstehen |
| 2 | `ww-delta` | Zwillingsdelta | 20 | Brutmutter 20 | überstehen |
| 3 | `ww-birch` | Birkenpfad | 22 | Koloss 22 | überstehen |
| 4 | `ww-mire` | Nebelmoor | 24 | Koloss 12, Brutmutter 24 | überstehen |
| 5 | `ww-crossing` | Zwei Brücken | 24 | Sturmdrache 24 | höchstens 12 Türme |
| 6 | `ww-grove` | Wurzelhain | 25 | Brutmutter 25 | überstehen |
| 7 | `ww-pass` | Adlerpass | 26 | Sturmdrache 13 und 26 | überstehen |
| 8 | `ww-quarry` | Steinbruch | 28 | Koloss 14 und 28 | nach einer der Wellen 2.600 Münzen besitzen |
| 9 | `ww-dunes` | Dünenmeer | 28 | Brutmutter 14, Sturmdrache 28 | überstehen |
| 10 | `ww-oasis` | Oase | 30 | Brutmutter 15, Koloss 30 | überstehen |
| 11 | `ww-icegate` | Frosttor | 32 | Koloss 16 und 32 | überstehen |
| 12 | `ww-glacier` | Gletscherspalte | 34 | Sturmdrache 17, Brutmutter 34 | überstehen |
| 13 | `ww-ruins` | Alte Festung | 36 | Brutmutter 12, Sturmdrache 24, Koloss 36 | überstehen; erreicht der letzte Endgegner die Basis, ist sie verloren |
| 14 | `ww-caldera` | Caldera | 40 | Koloss 13, Sturmdrache 26, Brutmutter 40 | Wellen folgen von selbst alle 8 Sekunden |
| 15 | `ww-arena` | Sturmarena | 50 | alle zehn Wellen einer | überstehen |

Jede Mission gibt vor, welche Türme es gibt und welche Gegner ab welcher Welle kommen. Eine neue Gegnerart tritt immer in der Welle auf, in der sie freigeschaltet wird. Die Zusammenstellung hängt nur von Mission und Welle ab und ist deshalb bei jedem Versuch gleich.

**Medaillen:** Gold ab 90 % der Basis, Silber ab der Hälfte, sonst Bronze. Auf „Leicht“ gibt es höchstens Silber. Im Endlosspiel zählt die erreichte Welle: Bronze ab Welle 11, Silber ab 21, Gold ab 31.

## Türme

Die Stufen 2 und 3 verbessern Schaden, Tempo und Reichweite. Stufe 4 ist eine Entscheidung zwischen zwei Spezialisierungen.

| Turm | Preis | Besonderheit | Spezialisierung A | Spezialisierung B |
| --- | --- | --- | --- | --- |
| Nadelwerk | 45 | schnell und günstig | Schnellfeuer | Durchschlag: ignoriert Panzerung |
| Glutkessel | 80 | Flächenschaden, nur am Boden | Großkaliber: größere Explosion | Flak: trifft auch Flieger |
| Raureif | 65 | bremst | Tiefkühlung: stärker und länger | Frostwelle: alle in Reichweite |
| Funkenmast | 100 | springt auf drei Gegner | Gewitter: bis zu sieben | Überladung: mehr Schaden |
| Sonnenlinse | 120 | weit, stark, ignoriert Panzerung | Brennglas: doppelt gegen Endgegner | Weitblick: mehr Reichweite |
| Giftdorn | 75 | Schaden über Zeit | Seuche: ganze Gruppe | Nervengift: 25 % mehr Schaden von allen |
| Signalturm | 90 | stärkt Türme daneben | Kriegstrommel: stärker | Goldader: 25 Münzen je Welle |

Jeder Turm lässt sich auf den vordersten, stärksten, nächsten oder noch nicht betroffenen Gegner einstellen. Auf einer Anhöhe schießt er weiter. Verkaufen bringt 65 % zurück.

## Gegner

Kriecher, Flitzer, Schwärmer und Panzerling wie bisher. Neu sind Bollwerk (gepanzert), Segler (fliegt geradeaus zur Basis), Heiler, Knospe (teilt sich in drei) und Glutläufer (lässt sich nicht bremsen). Endgegner kosten sechs Punkte der Basis: Der Koloss ist gepanzert, die Brutmutter setzt unterwegs Schwärmer ab, der Sturmdrache fliegt und lähmt Türme.

Die Liste neben dem Feld zeigt vor jeder Welle, was kommt und welche Eigenschaft wichtig ist.

## Wege und Gelände

Auf offenen Karten sucht eine Breitensuche von der Basis aus den kürzesten Weg für alle Gegner. Wer baut, formt den Weg um. Ganz versperren lässt er sich nicht, auch nicht für Gegner, die schon unterwegs sind. Auf Karten mit festem Weg gibt es Bauplätze daneben. Morast bremst, Wasser und Lava sind nicht bebaubar.

## Ablauf und Speichern

Die Simulation rechnet in festen Schritten von 50 ms und kommt bei 10 und bei 60 Bildern je Sekunde zum selben Ergebnis. Ein Bild kann höchstens 250 ms nachholen. Tempo 1×, 2× und 3×; auf Wunsch startet die nächste Welle automatisch. Beim Verlassen, beim Tab-Wechsel und beim Schließen pausiert das Spiel und speichert. Ein geladener Stand beginnt immer pausiert.

Beim Laden prüft `restore` jedes Feld: Karte, Mission, erlaubte Türme, Stufe und Spezialisierung, Gegner, Wege, Münzen und Leben. Ein unstimmiger Stand wird nicht geladen und erst beim Start eines neuen Spiels ersetzt. Medaillen und Bestwerte liegen getrennt davon unter `poker:singleplayer:wellenwacht:progress`.

## Oberfläche

Drei Aufteilungen wurden mit demselben Spielstand verglichen ([Bild](wellenwacht-screenshots/aufteilungen.jpg)):

| | Aufteilung | Ergebnis |
| --- | --- | --- |
| **A** | Werte oben, Feld groß, Bauleiste darunter, Angaben rechts | **gewählt.** Die ganze Karte ist frei, auf dem Handy bleibt die Reihenfolge gleich |
| B | alles schwebt über einem noch größeren Feld | Basis und Bauplätze am Rand sind verdeckt |
| C | Türme links, Feld in der Mitte, Angaben rechts | Das Feld wird ein Viertel schmaler |

Jede der zehn Landschaften hat eigene Farben und Formen. Türme und Gegner unterscheiden sich auch ohne Farbe durch ihren Umriss.

- **Maus und Finger:** Der erste Tipp zeigt Reichweite und Vorschau, der zweite baut.
- **Tastatur:** Pfeiltasten wählen das Feld, 1 bis 7 den Turm, Eingabe baut, U verbessert, N startet die Welle, Leertaste pausiert.
- **Handy:** Felder sind 44 Pixel groß und die Karte ist verschiebbar. Ohne „Große Felder“ ist sie ganz zu sehen.
- **Ton:** Schüsse, Wellenbeginn und Ergebnis laufen über den Regler für Effekte, die Umgebung über den für Atmosphäre. Beides endet beim Pausieren und Verlassen.
- **Weniger Bewegung:** Funken, Wackeln, Wasser und Einblendungen entfallen. Die Gegner laufen weiter, sonst wäre das Spiel nicht lesbar.

## Leistung

Gemessen am 27.12.2026 mit einer laufenden Bosswelle auf dem Adlerpass, 1440×900:

| Browser | Rechenzeit je Bild (Mitte / 95 %) | Abstand der Bilder |
| --- | --- | --- |
| Chromium | 0,6 / 0,9 ms | 8,3 ms |
| Firefox | 3 / 4 ms | 8,3 ms |
| WebKit unter Windows | 1 / 2 ms | 31 ms |

Das Spiel zeichnet höchstens rund 120 Bilder je Sekunde. Mit vierfach gebremster CPU lag die Auslastung in Chromium bei 65 %, vorher bei 60 % mit halb so vielen Gegnern. WebKit unter Windows arbeitet ohne Grafikkarte. Dort bremst das Zusammensetzen der Seite, nicht das Spiel. Das ist keine Messung von Safari auf einem echten Gerät.

Sind die Bilder dauerhaft langsam, zeichnet das Spiel weniger Funken und auf eine kleinere Fläche.

## Nachweise

- `test/wellenwacht.test.js`: Karten, Wege, Türme, Gegner, Wellen, Medaillen, Speichern, alte Spielstände und gefälschte Stände.
- **Jede Mission ist schaffbar:** Ein planender Testspieler gewinnt alle 15 auf allen drei Stufen, nur mit erlaubten Zügen. Ein einfacher Testspieler, der ohne Plan baut, verliert auf „Normal“ die schweren. Ob es Menschen Spaß macht, zeigt erst das Spielen.
- `test/ui/wellenwacht.spec.js`: Bedienung in Chromium, Firefox und WebKit, am Rechner, auf dem Handy und bis 5120×1440. Nach 30 Besuchen laufen weder Bilder noch Ton weiter.
- Aufnahmen: [vorher und nachher](wellenwacht-screenshots/vorher-nachher.jpg), [weitere](wellenwacht-screenshots/).

## Grenzen

Keine 3D-Engine, kein Karteneditor, kein Mehrspieler, keine öffentliche Rangliste. Ergebnisse liegen nur im Browser und sind kein Leistungsnachweis.
