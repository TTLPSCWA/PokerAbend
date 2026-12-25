# Firefox und WebKit in der CI (QA-CROSSBROWSER-01)

Stand 25.11.2026. Die volle Browsermatrix läuft weiter nur in Chromium: `playwright.config.js` mit Desktop und Mobil, nachts in 12 Teilen. Firefox und WebKit prüfen nachts gezielt repräsentative Fälle, statt die gesamte Matrix zu verdreifachen. Konfiguration: [playwright.crossbrowser.config.js](../playwright.crossbrowser.config.js). Workflow-Job: `nightly-crossbrowser` in `.github/workflows/docker.yml`, eine Matrix mit `firefox` und `webkit`. Er läuft zusammen mit dem Volllauf nachts, per Hand oder bei `[pokerabend:full-ci]`; die Push-Rauchprobe läuft weiterhin in Chromium.

## Was läuft wo

| Bereich | Quelle | Firefox | WebKit |
| --- | --- | --- | --- |
| Responsive-Regressionen | B24, `responsive.spec.js` | Desktop 1440×900 | Desktop 1440×900 und iPhone-Emulation mit Touch |
| Tastatur, Touchziele, Safe Areas, Bildschirmtastatur | B24, `b24-a11y.spec.js` | Desktop | Desktop und iPhone mit Touch |
| Tastaturfokus nach jedem Neuzeichnen, gehaltene Tasten, Dialoge, Zurück und Vor | RF-18, `keep-focus.spec.js` | Desktop | Desktop |
| Zoom und vergrößerte Schrift | `b24-a11y.spec.js` mit echter Firefox-Schriftgröße 24 px; `card-ux-audit.spec.js` mit 720×450 (entspricht 200 % auf 1440×900) | ja | ja |
| Kartenbedienung (Auswahl, Ziele, Doppelklick, Überlauf, 44-px-Karten, sichtbare Auswahl) | CARD-UX-01, `card-ux-audit.spec.js` | Desktop und schmal 390×844 | Desktop und iPhone |
| Kartenaktionen (Tastatur, Touch, Ziehen, fehlende Bestätigung, Reconnect, Zuschauer) | `card-ux-actions.spec.js` | Desktop | iPhone mit Touch |
| Zweites Fenster desselben Kontos | CARD-ACTION-01, `card-action.spec.js` | Desktop | iPhone mit Touch |
| Startseite, Navigation und Dialoge in 16 Fenstergrößen | B24, „Hub, Navigation und Dialoge“ aus `b24-responsive-audit.spec.js` | Desktop | Desktop |
| UNO Flip: Materialatlas mit Kontrastprüfung ≥ 4,5:1 | `uno-ultimate.spec.js` (nur Flip) | – | iPhone mit Touch |
| Meldungen am Tisch in zwei Sprachen, Sprachwechsel und Neuladen mitten in der Partie | RF-12, `messages.spec.js` | Desktop | iPhone mit Touch |

## UNO-Ultimate-Flip-Kontrast in WebKit

**Befund:** Der Test scheiterte in WebKit mit „0 Elemente“ (`.fc-material-atlas .fc-w .v`) oder mit `getComputedStyle` auf einem bereits entfernten Element. Unter Last reproduziert: 2 von 6 Läufen mit 4 parallelen Workern. Einzeln bestand er meist.

**Ursache:** Es war kein Kontrastfehler der Karten, sondern ein Rennen im Test.

- Der Test springt von 900×450 auf 1440×1000 und setzt sofort den Materialatlas in `#kg-main` ein.
- Der Wechsel kippt die Media-Query „breit“ (`min-width: 900px` und `min-height: 620px`), auf die der Kit mit einem Neuzeichnen reagiert.
- In WebKit kam dieses Neuzeichnen unter Last erst nach dem Einsetzen und löschte den Atlas vor der Messung.
- Eine Diagnose zeigte in Chromium und Firefox dasselbe Verhalten, nur seltener zum falschen Zeitpunkt.
- Das Kartenrendering ist in WebKit und Chromium identisch.

**Korrektur:** Der Test wartet nach dem Größenwechsel zwei Frames, bis der Layoutwechsel verarbeitet ist, und prüft, dass der Atlas vorhanden ist. Die Kontrastschwelle 4,5:1 und die gemessenen Elemente sind unverändert. Nachweis: 8 von 8 Läufen unter derselben Last.

## Erste CI-Läufe und Befund Vier gewinnt

- **#276 (`2fddff3`):** Firefox grün, WebKit rot. Protokoll und Artefakte sind ohne Anmeldung nicht lesbar. Deshalb meldet der Job Fehlschläge seit `0922156` zusätzlich als öffentliche Annotation (Reporter `github`).
- **#277 (`0922156`):** Firefox 57 bestanden, 18 übersprungen. WebKit 58 bestanden, 33 übersprungen, 1 rot: „B24 Pilot viergewinnt“ bei 390×844 in Linux-WebKit.
  - Das Brett war dort nur 142 px breit, weil `--board-space` aus der freien Höhe auf fast das Minimum fiel.
  - Die Spaltenknöpfe behalten ihre Mindestbreite von 44 px; Spalte 6 und 7 ragten über das Brett hinaus.
  - Unter Windows-WebKit, Firefox und Chromium tritt das nicht auf.
- **Korrektur (3.28.2):** Ab 375 px Breite und 561 px Höhe ist das Brett nie schmaler als seine sieben Spalten (`viergewinnt.css`). Wo das Brett ohnehin breiter ist, ändert sich nichts. Der Nachweis in Linux-WebKit folgt im nächsten Volllauf.

## Ergebnisse lokal

Die gesamte Auswahl umfasst 167 Fälle (163 beim ersten Lauf, vor dem Fall aus CARD-ACTION-01), viele überspringen sich bewusst je Gerät.

- **Erster Lauf:**
  - 106 bestanden, 51 bewusst übersprungen, 4 wackelig (im Wiederholungsversuch grün), 2 fehlgeschlagen.
  - Beide Fehlschläge entstanden, weil ich gleichzeitig einen zweiten Playwright-Lauf gestartet hatte, der `test-results/` leerte (ENOENT beim Speichern der Traces).
- **Wiederholung ohne Parallelbetrieb:** WebKit, WebKit-Touch und Firefox mit großer Schrift ergaben 58 bestanden, 37 bewusst übersprungen, 0 fehlgeschlagen, 0 wackelig.
- **Zweites Fenster:** Der Fall aus CARD-ACTION-01 (`card-action.spec.js`) kam danach zur Auswahl hinzu. Er ist lokal in Chromium Desktop und Mobil grün; Firefox und WebKit weist der erste nächtliche Lauf nach.

## Verbleibende Abdeckungslücken

- Die Spiel- und Solo-Matrix aus B24 („Lobby und laufende Partie in allen Viewports“, „Solo in allen Viewports“, Performance beim Größenwechsel) läuft nur in Chromium, dort [einmal pro Woche](langzeit-qa.md).
- Die übrigen Browserspezifikationen laufen nur in Chromium, darunter Spiele, Erlebnis- und Grafikpakete sowie Brettspiele.
- UNO Ultimate läuft in WebKit nur in der Variante Flip. Die anderen vier Varianten laufen in Chromium.
- In Firefox überspringen sich die Mobilfälle, weil Firefox kein browserseitiges `isMobile` kennt. Touch wird in WebKit geprüft.
- Kein echtes iOS-Safari und kein Android-Chrome, sondern Emulation. Echter Browser-Zoom und Screenreader bleiben manuell zu prüfen.
- Der Push-Schnelltest bleibt bei der Chromium-Rauchprobe. Firefox und WebKit melden sich erst im nächtlichen oder ausgelösten Volllauf.

## CI-Nachweis für `7e73e66` (QA-CARD-FLOW-01)

- **Kein eigener Lauf:** Für den Push von `7e73e66` hat GitHub keinen eigenen Workflow-Lauf angelegt.
- **Schnelltests:** Lauf #272 auf dem Folgecommit `1fa16e5` bestand mit `npm run test:fast`. Er enthält `test/card-flow.test.js` unverändert.
- **Volllauf:** Lauf #273 auf `a8d49f0` (`[pokerabend:full-ci]`) enthält `7e73e66` unverändert.
  - Alle vier Node-Teile sind grün, einschließlich `test/card-flow.test.js`.
  - Die Browser-Teile 5 und 8 waren rot. Sie enthalten keine Tests aus `7e73e66`; Codex untersucht die Wackler unter QA-FLAKE-02.
  - Die folgenden Volläufe ab `cf43be3` decken die Tests erneut ab.

## Firefox-3D im Linux-Workflow

Im Trace von GitHub-Lauf [#295](https://github.com/TTLPSCWA/PokerAbend/actions/runs/46111076238) meldete Firefox bei `getContext('webgl2')` `AllowWebgl2:false`. In einem Linux-Container mit Playwright 1.64.1 scheiterte der unveränderte Test ebenfalls headless. Dieselben Szenen lieferten unter Xvfb sichtbare Pixel mit Mesa-Softwaregrafik.

Der Firefox-Job verwendet deshalb `LIBGL_ALWAYS_SOFTWARE=1 xvfb-run -a -s "-screen 0 1600x1000x24" npx playwright test -c playwright.crossbrowser.config.js --project="firefox*" --headed`. Der Negativtest prüft weiterhin den 2D-Rückfall, indem er WebGL2 gezielt fehlen lässt. Chromium und WebKit behalten ihre bisherigen Startoptionen.

## GitHub Actions: Browser-Installation

Firefox und WebKit laufen auf `ubuntu-24.04` in einem offiziellen, per Digest festgelegten Playwright-Noble-Image. Dessen Version muss zu `playwright-core` aus `npm ci` passen. Der Workflow prüft die ausführbare Browserdatei vor dem Testlauf. Das Image bringt Browser und Systempakete mit, einschließlich Xvfb für Firefox. Testauswahl, Einzeltestlimits, Wiederholungen und Firefox-Softwaregrafik gelten weiter. Firefox startet mit `runuser` in der Umgebung des aktiven Containerkontos. So verwendet der Browser sein eigenes Benutzerverzeichnis, während die Tests im Checkout mit dem von Actions eingerichteten Node 22 laufen. Das Joblimit liegt bei 60 Minuten, das Playwright-Gesamtlimit bei 50 Minuten, damit der Reporter bei einem überlangen Testlauf Zeit zum Schreiben hat. Beim Aktualisieren von Playwright sind Tag und Digest gemeinsam zu aktualisieren.

Seit CI-BROWSER-INFRA-02 verwenden auch die zwölf Chromium-Shards und der Push-Job mit Schnelltests und Rauchprobe dieses Image. Die drei Browser-Jobs teilen sich den Pin und die Prüfung durch `scripts/check-ci-browser.mjs`. Dadurch entfällt die APT-Installation pro Chromium-Job. Der Container verwendet `--init` und 1 GiB geteilten Speicher. Chromium-Channel, Desktop-/Mobilprojekte, Testlimits, Retries, Coverage und Artefaktpfade bleiben erhalten. Die Chromium-Shards behalten das 40-Minuten-Joblimit.

In CI #346 dauerte die Browserinstallation in Chromium-Teil 6 bzw. 8 in Versuch 1 23:53 bzw. 25:51 Minuten und in Teil 6 in Versuch 2 15:03 Minuten. Für den Vergleich die Job-Schritte für Containerinitialisierung, Versionsprüfung und eigentlichen Browserlauf getrennt auswerten.

In CI #334 beanspruchten die Systempakete auf Ubuntu 26.04 in beiden WebKit-Versuchen rund 27 Minuten. Beim grünen Vergleichslauf #333 dauerte der eigentliche WebKit-Test 29,6 Minuten. Die Jobprotokolle trennen diese Zeiten und die Testzusammenfassung belegt das Ergebnis. [CI #334](https://github.com/TTLPSCWA/PokerAbend/actions/runs/46898325635) · [CI #333](https://github.com/TTLPSCWA/PokerAbend/actions/runs/46891059353) · [Playwright-Dokumentation](https://playwright.dev/docs/docker)
