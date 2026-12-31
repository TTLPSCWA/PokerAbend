# Spielbanner

Jedes Spiel hat ein eigenes Breitbild. Es erscheint in der Kachel, in der Liste, im Hostdialog und in der Lobby. Auftrag: GAME-DESIGN-ROLLOUT-01 (GAME-BANNERS-01). Es gelten [SVQS](SVQS.md) und der [Anti-AI-Slop-Leitfaden](ANTI_AI_SLOP.md).

## Dateien

| Datei | Aufgabe |
| --- | --- |
| `scripts/banner/zeichnen.mjs` | Gemeinsame Bausteine: Karte, Würfel, Marke, Figur, Quader, Farbtöne, Ziffern |
| `scripts/banner/<gruppe>.mjs` | Eine Szene je Spiel-ID, `{ grund, bild }` |
| `scripts/banner/bauen.mjs` | Schreibt `public/games/banners/<spiel>.svg`, mit `--check` nur Vergleich |

Die kleinen Symbole aus `games/art-kit.js` bleiben für Auswahllisten und geplante Spiele.

## Regeln für jedes Bild

1. **Eine Situation aus dem Spiel.** Das Bild zeigt den Moment, um den es geht, nicht nur das Material. Verwandte Spiele unterscheiden sich in Motiv, Ort und Farbe, nicht nur in einem Detail.
2. **Ein Ort.** Tisch, Raum oder Landschaft füllt das ganze Bild bis an den Rand. Kein Gegenstand schwebt auf einer Farbfläche.
3. **Ein Hauptmotiv.** Es ist groß und liegt im mittleren Quadrat (x 140 bis 500), denn die Liste schneidet am Handy die Seiten ab (4:3, x 107 bis 533). Oben rechts (x über 560, y unter 70) liegt der Favoritenstern, dort steht nichts Wichtiges.
4. **Licht von links oben.** Jeder Körper hat eine helle Oberseite, eine mittlere Vorderseite und eine dunkle rechte Seite. Der Schlagschatten fällt nach rechts unten, ist hart und durchscheinend.
5. **Flächen statt Effekte.** Keine Verläufe, keine Unschärfe, kein Leuchten, keine Partikel, keine Umrisslinien um alles. Fünf bis sieben Farben je Bild.
6. **Keine Schrift.** Ziffern und Buchstaben nur auf echtem Spielmaterial und nur über `wert()`.
7. **Stimmt.** Würfel, Karten, Bretter und Figuren sind regelgerecht: Augen gegenüber ergeben sieben, Schachbrett mit hellem Feld rechts, richtige Startaufstellung oder eine mögliche Stellung.
8. **Verrät nichts und kopiert nichts.** Keine Marken, Schachteln, Pläne, Kartenrahmen oder Figuren fremder Spiele. Eigene Themen des Projekts dürfen vorkommen.
9. **Trägt klein.** Das Motiv ist bei 175 Pixel Breite und in der Handyliste (72 × 54 Pixel) zu erkennen.
10. **Höchstens 40 KB** je Datei, Zielgröße unter 20 KB.

## Umgebungen am Tisch

Spiele aus der Liste `orte` in [game-design.js](../../public/game-design.js) spielen an einem gezeichneten Ort. Er ersetzt Farbverlauf und Muster. Eine gewählte Themenwelt oder Kartenwelt hat Vorrang.

| Datei | Aufgabe |
| --- | --- |
| `scripts/banner/ort-*.mjs` | Szene je Spiel: `grund`, `bild` und bei Arenaspielen `feld` |
| `public/games/orte/<spiel>.svg` | Umgebung, 1600 × 1000, mittig beschnitten |
| `public/games/orte/<spiel>-feld.svg` | Boden der Arena, 900 × 600, deckungsgleich mit der Zeichenfläche |

Es gelten die Regeln 2, 4, 5, 6, 8 und 10 von oben. Dazu:

- **Ruhige Mitte.** Gegenstände stehen am Rand (x unter 330 oder über 1270). Am Handy ist nur das mittlere Drittel zu sehen, auf Breitbild fehlen oben und unten je ein Viertel.
- **Der Spielkasten ist ein Gegenstand** aus diesem Ort: Brett, Tuch, Tafel, Papierbogen. Er hat Kanten und einen harten Schatten statt eines Leuchtrahmens.
- **Kein Rechteck auf dem Bild.** Der Boden einer Arena läuft in die Umgebung über oder endet an einer echten Kante wie Ufer, Mauer oder Holzrahmen.
- **Der Boden zeigt nur, was fest ist.** Bewegliches und Zustände zeichnet das Spiel selbst. Geheimes gehört in keines der Bilder.
