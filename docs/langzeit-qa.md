# Langzeitprüfungen

Manche Prüfungen dauern für jeden Push zu lange. Früher liefen sie nur, wenn jemand daran dachte. Nach der Reihe RF-01 bis RF-13 kamen so in einer einzigen Nacht drei Anzeigefehler und ein veralteter Test heraus. Seit RF-14 laufen sie einmal pro Woche von selbst.

## Was läuft

| Prüfung | Quelle | Was sie verlangt |
| --- | --- | --- |
| Spiele bis zum Ende | `test/ui/release-games.spec.js` (`RELEASE_AUDIT=1`) | Jedes Spiel startet, hält an, verbindet neu, wechselt die Sprache, zeigt die Regeln und endet von selbst. Auch das Ergebnis ist mit der Tastatur zu bedienen und gut zu lesen. Am Handy ist jeder Knopf und jedes Spielfeld mindestens 44 Pixel groß. Ausnahmen mit mindestens 35 Pixeln sind nur die Felder von Schiffe versenken und, beim ganzen Brett am Handy, die von Sudoku ([Gründe](design/RESPONSIVE.md#felder-unter-44-pixeln)) |
| Einzelspiele bis zum Ende | `test/ui/release-solo.spec.js` (`RELEASE_AUDIT=1`) | Dasselbe für die Einzelspiele, mit echten Zügen statt vorbereiteter Stände. Sudoku wird am Handy in beiden Ansichten gemessen, die große mit 44 Pixeln |
| Oberflächen in 16 Fenstergrößen | `test/ui/b24-responsive-audit.spec.js` (`B24_AUDIT=1`) | Startseite, alle Spiele und Einzelspiele von 320×568 bis 5120×1440 und bei 200 % Zoom: Nichts ragt über den Rand, nichts Bedienbares ist abgeschnitten, verdeckt oder unerreichbar, und am Spieltisch liegt nichts über einem Text |
| Barrierefreiheit | `test/ui/a11y-audit.spec.js` (`A11Y_AUDIT=1`) | Startseite, Dialoge, alle Spiele vor dem Start und in der Runde samt Seitenleisten und Einzelspiele: Alles Bedienbare hat einen Namen, einen sichtbaren Fokus und ist mit der Tastatur erreichbar, Schrift hebt sich ab, nichts redet dazwischen. Dazu die Schrift in allen Themenwelten und je Spiel ein Rundgang: Ein Roboter spielt 15 Sekunden mit, jeder neue Bildschirm wird gemessen ([Einzelheiten](barrierefreiheit.md)) |
| Spielende und Effekte | `test/ui/end-states.spec.js` (`A11Y_AUDIT=1`) | Jedes Spiel mit Computergegnern wird mit festem Startwert zu Ende gespielt. Die Schrift hebt sich im Moment des Spielendes, im Ergebnis und danach ab, dazu während der kurzen Effekte. Die Uhr steht dabei still, sonst wären diese Zustände nach 1 bis 3 Sekunden weg. Spiele mit Erlebnis-Paket laufen auch in jeder Browser-CI |
| Deutsch und Englisch | `test/ui/language-audit.spec.js` (`LANGUAGE_AUDIT=1`) | An jedem Tisch spielt ein Roboter zehn Sekunden mit. Auf keinem Bildschirm steht ein deutsches Wort oder „1 cards“, und nach dem Umschalten mitten in der Partie bleibt nichts englisch. Dazu alle Seitenleisten, das Fenster zum Eröffnen und die Einzelspiele ([Einzelheiten](languages.md)) |
| Spiele bei schlechter Verbindung | `test/ui/bad-connection.spec.js` (`RELEASE_AUDIT=1`) | In jedem Spiel klickt jemand neun Sekunden lang wild, während Nachrichten zu spät kommen und die Verbindung abreißt. Danach zeigt die Seite dasselbe wie frisch geladen |
| Störungen am Tisch | `test/room-disturbances.test.js` (`DISTURB_RUNS`, `DISTURB_SEED`) | Jede Spielvariante übersteht 40 Abläufe mit doppelten, verspäteten und falschen Eingaben, Abgängen, Hostwechsel und Pause. Der Zufall ist jede Woche ein anderer |
| Alle übrigen Node-Tests | `test/*.test.js` (`TEST_SEED`) | Dieselben Tests wie bei jedem Volllauf, aber mit anderen Karten, Würfen und Bot-Zügen |

Der Störungstest gehört auch zum normalen Volllauf, dort mit einem festen Startwert und einem Ablauf je Variante. Auch alle anderen Node-Tests beginnen dort immer an derselben Stelle (`test/helpers/fixed-random.js`). Vorher scheiterte ein seltener Fall einmal und ließ sich nicht wiederholen.

## Wann und wo

- **Von selbst:** sonntags gegen 13:41 Uhr UTC, `.github/workflows/langzeit-qa.yml`. GitHub startet geplante Läufe oft einige Stunden später.
- **Von Hand:** GitHub → Actions → Langzeit-QA → Run workflow. Das Feld „Spiele“ grenzt die Browser-Prüfungen ein, zum Beispiel `poker,schach`.
- **Wenn sich der Ablauf selbst ändert:** Ein Push, der `langzeit-qa.yml` ändert, startet ihn einmal. Alle anderen Pushes bleiben so kurz wie vorher.
- **Lokal:** `npm run test:long`, mit `-- --only=ui` oder `-- --only=node` nur ein Teil. `RELEASE_GAMES=poker,schach`, `B24_GAMES=poker`, `A11Y_GAMES=poker` und `LANGUAGE_GAMES=poker` grenzen ein. Den Zufall in den Rundgängen legen `A11Y_SEED` und `LANGUAGE_SEED` fest, im Ablauf ist es die Nummer des Laufs. Sie steht in jeder Fehlermeldung. Für die Node-Tests heißt er `TEST_SEED`. Die Bilder liegen danach in `artifacts/release` und `artifacts/b24`.

Der Ablauf darf das Repository nur lesen, kennt keine Zugangsdaten, baut kein Image und stellt nichts bereit.

## Auswerten

Die Zusammenfassung des Laufs nennt den geprüften Commit und zählt getrennt: ausgeführt, im ersten Versuch bestanden, im zweiten Versuch bestanden, gescheitert, übersprungen. Sie steht auch im Protokoll des Jobs „Zusammenfassung“. Der Lauf ist rot, sobald etwas scheitert, ein Teil fehlt, abbricht oder einen anderen Commit geprüft hat.

| Artefakt | Inhalt | Aufbewahrung |
| --- | --- | --- |
| `langzeit-bericht-…` | HTML- und JSON-Bericht, bei Fehlern mit Aufzeichnung (trace) | 30 Tage |
| `langzeit-fehler-…` | Bildschirmfotos und Aufzeichnungen gescheiterter Prüfungen | 30 Tage |
| `langzeit-bilder-…` | Bilder aller Oberflächen, auch der bestandenen | 14 Tage |

- **Bilder durchsehen:** Nach größeren Änderungen an der Oberfläche die Bilder ansehen. Ein Kasten mit unlesbarer Schrift und ein Schild über dem Namen eines Mitspielers fielen nur so auf.
- **Node-Test nachstellen:** Der Startwert steht im Protokoll in der Zeile „=== Node-Tests“. Mit `TEST_SEED=<Nummer des Laufs> node --import ./test/helpers/fixed-random.js --test test/<Datei>` spielt die Datei genau dieselben Partien.
- **Störung nachstellen:** Die Meldung nennt Spiel, Variante, Startwert und die letzten Schritte. Mit derselben Nummer läuft derselbe Ablauf: `DISTURB_SEED=<Nummer des Laufs> DISTURB_RUNS=40 node --test --test-name-pattern="UNO" test/room-disturbances.test.js`.

## Wenn ein Test einmal sehr langsam ist

Jeder Browser-Test misst nebenher, was der Rechner tut (`test/ui/machine-watch.js`). Kommt er auf mehr als 60 % seiner Zeitgrenze, steht im Protokoll eine Zeile `[langsam] …` und in der Zusammenfassung ein Eintrag unter „Nahe an der Zeitgrenze“:

- **an fremde Maschinen abgegeben:** Der Rechner bei GitHub teilt sich die Hardware. Ein hoher Anteil heißt, er bekam keine Rechenzeit. Dann ist der Test nicht schuld.
- **Prozessor belegt:** Ein hoher Anteil ohne fremde Maschinen spricht für die Seite, den Server oder den Browser.
- **längste Pause des Testprozesses:** Mehrere Sekunden heißen, dass der ganze Rechner stand.
- **Abschnitte:** Mit `machine.mark('Name')` nennt ein Test seine Abschnitte. Der Kniffel-Test aus QC-F-1103 tut das für jede Fenstergröße.

Mit `WATCH_NEAR=0` meldet sich jeder Test. So lassen sich Zeiten lokal vergleichen, auch unter künstlicher Last.

## Kosten

Das Repository ist öffentlich, die Rechenzeit bei GitHub kostet deshalb nichts. Begrenzt ist die Zahl gleichzeitiger Jobs. Der Lauf teilt sich in sechs Teile mit je zwei gleichzeitigen Browsern und einen für die Node-Tests, der nächtliche Volllauf braucht 18. Der Sonntagnachmittag liegt deshalb abseits der Nacht. Der erste vollständige Lauf dauerte 18 Minuten und brauchte zusammen gut eine Stunde Rechenzeit.

## Eine neue lange Prüfung

Wer eine Prüfung nur auf Wunsch laufen lässt, trägt sie in `scripts/lib/long-qa.mjs` ein. `test/long-qa.test.js` scheitert sonst.
