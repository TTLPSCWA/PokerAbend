# Barrierefreiheit

Maßstab sind die Web Content Accessibility Guidelines (WCAG) 2.2, Stufe AA. Gemessen wird automatisch, durchgesehen von Hand am Bild. Das belegt **keine vollständige Konformität**: Mit echten Screenreadern, Vergrößerungssoftware oder Schaltersteuerung und mit Menschen, die sie täglich nutzen, wurde nicht geprüft.

## Tastaturfokus über das Neuzeichnen hinweg

Jeder neue Stand vom Server zeichnet Tisch, Leisten und Listen neu. Der Knopf, auf dem die Tastatur stand, ist danach ein anderer oder gesperrt, und der Browser finge wieder oben auf der Seite an. Bis 3.37.1 passierte das an jedem der 96 Spieltische bei 38 % aller Bedienelemente. `public/keep-focus.js` setzt den Fokus seit 3.38.0 zurück, auf der ganzen Seite und ohne Zutun der Spiele.

**Wiedererkannt** wird ein Bedienelement in dieser Reihenfolge:

1. an seiner `id`
2. an seinen `data-`-Angaben, dem Ziel eines Links oder dem Namen eines Felds
3. am nächsten Element darüber, das so etwas trägt, zusammen mit der Beschriftung

Die Beschriftung allein genügt nie. Sie ändert sich mit Sprache und Spielstand.

**Wohin der Fokus geht:**

| Was passiert | Danach |
| --- | --- |
| Der Tisch zeichnet sich neu: Zug eines anderen, Bot, Verbindung wieder da, andere Sprache | derselbe Knopf |
| Die Karte ist gespielt, das Feld ist belegt | das nächste bedienbare Element derselben Art, also die Karte, die jetzt dort liegt |
| Alles ist gesperrt, weil andere dran sind | nach 250 ms auf den Bereich, zum Beispiel die Aktionsleiste. Mit dem eigenen Zug kehrt er auf den Knopf zurück |
| Seitenleiste oder Dialog zu | der Knopf, der sie geöffnet hat, auch wenn er inzwischen neu gezeichnet ist |
| Zurück und Vor im Browser | dort, wo man in dieser Ansicht zuletzt war |
| Neuer Tisch | der Anfang der Spielfläche |
| Rundenende | der erste Knopf im Ergebnis. Wer gerade in einer Seitenleiste oder einem Dialog schreibt, bleibt dort |
| Eine Eingabe absichtlich verlassen | bleibt verlassen |
| Ein Textfeld zeichnet sich neu, während jemand tippt | dasselbe Feld mit Schreibmarke und Auswahl. In Zahlenfeldern steht die Schreibmarke am Ende, der Browser verrät sie dort nicht |
| Die Ansicht ist mit Rad oder Finger woandershin geschoben | derselbe Knopf, aber die Ansicht bleibt, wo sie ist |

Wer Maus oder Finger benutzt, merkt nichts davon: Der Baustein wird erst mit der Tastatur oder einem Hilfsmittel tätig. Eine Ausnahme gibt es am Handy: Das Feld, in dem gerade getippt wird, bleibt offen, sonst ginge mitten im Wort die Bildschirmtastatur zu. Mit dem Absenden endet das, damit sie die nächste Frage nicht verdeckt.

## Welche Taste wie oft wirkt

| Art | Beispiele | Gehaltene Taste |
| --- | --- | --- |
| Einmalige Aktion | Enter und Leertaste auf jedem Knopf, Poker-Kürzel F, C und R, ein Zug bei 2048, Rückgängig, Tipp, Pause, Pfeile bei Pfeilfieber | wirkt einmal |
| Auswahl bewegen | Pfeiltasten in Rastern, Listen und Schiebereglern, Schritte bei Sokoban | wiederholt sich |
| Durchgehende Bewegung | Steuerung der Echtzeitspiele, Dehnen und Laufen | hält an, bis man loslässt |
| Fokus rückt von selbst weiter | nächste Karte, erster Knopf im Ergebnis, Rückkehr nach einer Pause | löst nie etwas aus. 350 ms lang nimmt der neue Knopf auch keinen neuen Tastendruck an. Beim Ergebnis ist es eine Sekunde, gerechnet ab dem Moment, in dem es zu sehen ist. Wer weiterdrückt, verlängert das, höchstens auf drei Sekunden. Wer mit Tabulator, Pfeiltaste oder Maus selbst weitergeht, muss nicht warten |

Wer eigene Tasten abfragt, prüft `event.repeat` für alles, was nur einmal gelten soll.

## Regeln für neue Oberflächen

- **Knöpfe wiedererkennbar machen:** `data-g`, `data-card` und Ähnliches vorher und nachher gleich. Kein eigener Code, der den Fokus zurücksetzt.
- **Erscheint etwas von selbst und bekommt den Fokus,** etwa ein Ergebnis: `KeepFocus.arrive(el)` statt `el.focus()`. Sonst schließt es, wer im Spiel noch auf eine Taste drückt. Bleibt es zuerst verborgen, kommt die Wartezeit in Millisekunden dazu.
- **Den Fokus nie bei jedem neuen Stand setzen.** Für „das Eingabefeld ist jetzt dran“ gibt es `kit.focusInput(selector, key)`: einmal je `key`.
- **Etwas liegt über dem Tisch?** Was darunter liegt, bekommt `inert`. Das Ergebnis macht das schon.
- **Ansagen** mit `announce(text)` in den festen Bereich `#say`. Ein Meldebereich, der mit dem Tisch neu gezeichnet wird, bleibt stumm oder redet dauernd. Uhren tragen `aria-live="off"`.
- **Felder auf gezeichneten Karten** (SVG) sind `<g role="button" tabindex="0" data-g=…>` mit `aria-label`. Enter und Leertaste übernimmt `kitGame`.
- **Farbe nie allein:** dazu Form, Zeichen oder Wort. `colorMark` liefert die Farbsymbole, `body.marks` schaltet sie (Einstellung „Farbsymbole auf Karten“, von Anfang an ausgewählt).
- **Schrift** mindestens 4,5 : 1 zum Hintergrund, ab 24 px oder 18,7 px fett 3 : 1. Wer einen Kasten einfärbt, setzt auch seine Schriftfarbe.
- **Ausgestiegen, abwesend, unterlegen:** entfärben und abdunkeln (`filter: saturate(…) brightness(…)`), nicht durchscheinend machen. Mit `opacity` verschwimmt die Schrift mit dem Tisch darunter.
- **Themenwelten:** Der Tisch darf hell sein, deshalb steht kleine Schrift dort auf einem Schildchen (`--cwt-plate`). Schrift in der Akzentfarbe nimmt `--cw-accent-text`, die Zahl auf der Karte `--cwn` auf `--cwm`. `scripts/build-card-worlds.mjs` stimmt diese Farben ab, `test/card-worlds.test.js` rechnet nach.
- **Leisten, die beim Scrollen stehen bleiben,** brauchen `scroll-padding` am scrollenden Bereich, sonst liegt der Knopf mit dem Fokus darunter.

## Was geprüft wird

| Prüfung | WCAG | Wann |
| --- | --- | --- |
| Fokus nach dem Neuzeichnen, gehaltene Tasten, Dialoge, Zurück und Vor, Sprache, Verbindung (`test/ui/keep-focus.spec.js`) | 2.1.1, 2.4.3, 3.2.1 | jede Browser-CI, auch in Firefox und WebKit |
| Jede Oberfläche (`test/ui/a11y-audit.spec.js`, Ergebnisse in `release-games.spec.js`), jeweils Rechner und Handy | | einmal pro Woche ([Langzeitprüfungen](langzeit-qa.md)) |
| – Bedienelemente und Bilder haben einen Namen | 4.1.2, 1.1.1 | |
| – Alles Anklickbare erreicht auch die Tastatur, niemand drängt sich in der Reihenfolge vor | 2.1.1, 2.4.3 | |
| – Der Fokus ist zu sehen und nicht ganz verdeckt | 2.4.7, 2.4.11 | |
| – Kontrast, gemessen am gezeichneten Bild. Ist ein Bauteil durchscheinend, zählt die gemischte Schriftfarbe (`test/ui/a11y-measure.spec.js`) | 1.4.3 | |
| – Mit „Animationen reduzieren“ bewegt sich nichts von selbst | 2.2.2, 2.3.3 | |
| – Kein Bereich meldet sich mehr als zweimal in drei Sekunden | 4.1.3 | |
| – Rundgang: Ein Roboter spielt in jedem Spiel mit. Namen, Tastatur und Kontrast gelten auf jedem neuen Bildschirm, also auch in späteren Phasen | 1.1.1, 1.4.3, 2.1.1, 2.4.7, 2.4.11 | |
| – Kontrast am Spielende und während kurzer Effekte (`test/ui/end-states.spec.js`) | 1.4.3 | Spiele mit Erlebnis-Paket: jede Browser-CI |
| – Kontrast in allen 198 Themenwelten der 40 Spiele, die welche haben | 1.4.3 | |
| Farben der Kartenwelten und Brettwelten (`test/card-worlds.test.js`, `test/art-w3-board-worlds.test.js`) | 1.4.3 | jeder Push |
| Größe der Ziele, Zoom, schmale und flache Fenster ([RESPONSIVE.md](design/RESPONSIVE.md)) | 1.4.10, 2.5.8 | jede Browser-CI und wöchentlich |

Lokal: `A11Y_AUDIT=1 A11Y_GAMES=maumau,skat npx playwright test test/ui/a11y-audit.spec.js`. Einen Rundgang wiederholt man mit dem Startwert aus der Fehlermeldung, zum Beispiel `A11Y_SEED=7`. Mitspieler und Bots reagieren trotzdem nicht auf die Millisekunde gleich.

### Ausnahmen

- **Zahl in der Kartenecke:** Sie wiederholt die große Zahl in der Mitte.
- **Spielfiguren:** Eine Figur steht auf ihrem Feld und verdeckt dessen Beschriftung. Der Name des Felds steht im `aria-label`. Beim Spiel des Lebens stehen am Start alle Autos hintereinander; wem welches gehört, sagt die Liste daneben.
- **Hinter einer Seitenleiste oder einem Dialog** wird nicht gemessen. Wer sie geöffnet hat, schließt sie mit Escape und sieht den Rest wieder.
- **Gesperrte Knöpfe und Schmuck** nimmt WCAG 1.4.3 selbst aus.

## Bekannte Grenzen

- **Echtzeitspiele** lassen sich mit der Tastatur steuern, blind aber nicht spielen: Was in der Arena geschieht, steht nur im Bild.
- **3D-Ansichten** sind zusätzlich. Dieselben Aktionen gibt es immer auch als Knöpfe.
- **Zeichenspiele** brauchen Maus, Stift oder Finger. Raten und Abstimmen gehen mit der Tastatur.
- **Kleine Schrift:** Einige Zusatzangaben auf Karten und Brettern sind am Handy 8 bis 10 px groß. Zoom ist überall erlaubt.
