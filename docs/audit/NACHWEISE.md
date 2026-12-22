# Quell-Prüfsummen in Nachweisen (QC-09)

Nachweise (BACKLOG-, V2-, Release-, Party- und Kartenbedienungs-Nachweise) halten fest, auf welchem Quellstand ihre Screenshots und Abnahmen beruhen. Diese Stände sind **historisch**. Der aktuelle Produktcode darf sich weiterentwickeln.

## Verfahren

- Jeder Eintrag `{ path, sha256 }` (auch `baseline_sha256` und `current_sha256`) belegt einen archivierten Stand. Format: SHA-256 über den UTF-8-Text mit LF-Zeilenenden.
- Der Stand liegt byte-gleich aus Git unter `test/fixtures/source-archive/<sha256>/<path>`. Ältere Archive, die ein Nachweis selbst nennt (`archive`), gelten weiter.
- Tests prüfen nur das Archiv (`test/evidence-sources.js`). Die aktuelle Datei wird **nie** gegen eine Nachweis-Prüfsumme geprüft. Ihr Verhalten sichern Funktions- und Regressionstests.
- `test/evidence-source-policy.test.js` wacht darüber:
  - Jede Prüfsumme hat ihren archivierten Stand.
  - Das Archiv enthält nichts Unbelegtes.
  - Kein Test greift auf die früheren Live-Helfer zurück.
- Welche Nachweis-Dateien dazugehören, steht in `scripts/evidence-files.mjs`.

## Neuer Nachweis

1. Die Prüfsummen in den Nachweis schreiben. Dafür muss der Stand committet sein.
2. `node scripts/archive-evidence-sources.mjs` ausführen. Das Skript übernimmt den passenden Git-Stand ins Archiv. Mit `--check` wird nur geprüft.
3. Prüfsummen bestehender Nachweise **nie** ändern, um Tests grün zu machen. Ein historischer Beleg bleibt, wie er ist.

## Lauf 12 – Adapter und gemeinsame Spielmodule

Die [Abdeckungsmatrix](qc-coverage.json) führt die 27 Adapterbefunde mit ihrem Ursprungsbeleg weiter. 17 wurden in 3.34.28 bearbeitet, fünf waren bereits in früheren Commits behoben und bei fünf ist die Entfernung fachlich unbegründet. In der Gesamtmatrix wurden einschließlich der zugehörigen Maßnahmen 41 Befunde einzeln behandelt.

- **Blackjack:** Aktionsanzeige und Ausführung verwenden dieselben Prüfungen für Split und Double. Der Ausstieg setzt den Handindex zurück und nutzt die bestehende Auswahl der nächsten offenen Hand. Die gesonderte Pausenfrage bleibt unter QC-F-034 offen.
- **Bots:** Die 87 Einträge behalten Reihenfolge und Aufrufe. Die Worker-Strategie und ihre Ausweichaktion teilen pro Spiel ihre Registrierung. Eine direkte Vergleichsprüfung sichert Auswahl und delegierte Argumente.
- **Dame:** Legale Teilzüge werden pro erlaubter Ansicht einmal bestimmt. Die gemeinsame Umwandlungsprüfung bleibt getrennt von der Zugvalidierung und der Simulation.
- **Echtzeit:** Punktabschluss, Countdown und Fehleranzeige greifen auf gemeinsame Teile zurück. Die unterschiedlichen Spielerbedingungen, Kurs-ID und fortlaufenden Sequenzen bleiben in ihren jeweiligen Klassen und Clients.
- **Browser-Fixtures:** BACKLOG-10 bis BACKLOG-12 übernehmen die vorhandene Zuschaueranmeldung im isolierten Kontext. Regeln, Ereignisse und zustandsbezogene Assertions bleiben in den jeweiligen Tests.

Eine neue Quell-Prüfsumme dokumentiert den neuen Korrekturstand. Historische SHA-256-Nachweise werden weiterhin über ihr jeweiliges Archiv validiert.

## Lauf 13 – Pausenpfade und gemeinsame Raumgrenzen

Die registrierte Socket-Aktion durchläuft zuerst die zentrale Pausenrichtlinie. Direkte Aktionen an einem Spielraum nutzen den gemeinsamen Zustand der Raum-Uhr. Der [Befundbestand](qc-coverage.json) trennt diese beiden Aufrufpfade. Abgewiesene direkte Aufrufe werden auf unveränderte Karten, Einsätze, Eingaben, Wertung und Ablaufdaten geprüft. Die Bot-Planung und die aufgeschobene Teilnehmerentfernung bleiben an ihren vorhandenen Grenzen.

Die Party-Basisklasse übernimmt das gewöhnliche Weiterschalten und das Aufräumen am Fragenende. Der Reaktor kann weiterhin keine ungelöste Aufgabe überspringen. Brückenroulette und Lügenbaron behalten ihre Einschränkung auf Teilnehmer beim Antworten. Poker entfernt beim vollständigen Neustart einen noch vorhandenen Hinweis-Timer.

Historische Maskierungs- und Gruppenuhr-Befunde sind an ihre ursprünglichen Änderungen gebunden. Die Figurenwahl in Monopoly ist als offener Fachpunkt erfasst, weil Darstellung und Wirkung auf die Zuguhr getrennt geprüft werden müssen.

## Lauf 14 – Ressourcenbesitz und Wiederaufnahme

Die [Abdeckungsmatrix](qc-coverage.json) führt 19 behandelte Befunde. 13 in diesem Lauf behoben, eine frühere Korrektur nachgetragen, zwei Maßnahmen mit Begründung verworfen, drei Einträge weiterhin offen oder teilweise behoben. 867 Registereinträge in 370 Dateien verbleiben. Der FULL-Audit bleibt in Arbeit.

| Besitzer | Aktiv | Parken, Schließen oder Abbruch | Wiederaufnahme |
| --- | ---: | ---: | ---: |
| Hold’em und Omaha, Witzanzeige | 1 | 0 | 1, gleicher DOM-Knoten |
| Identitätsdialog, Kopplungscode | 1 | 0 | 1 bis zum ursprünglichen Ablauf |
| RealtimeRoom und PartyArenaRoom, Server-Schleife | 1 nativ | 0 nativ bei Pause, logische Kennung bleibt | dieselbe Kennung, 1 nativ |
| Factory / Studio / Spielhalle, je Mount | 5 / 11 / 4 Ansichts-Listener und je 1 Intervall | 0 Listener und 0 Intervalle | wie beim ersten Mount |
| Verbindungswarnung, Wartungsbanner, Solo-Simulation | je 1 bei Bedarf | je 0 ohne sichtbare Aufgabe | je 1 bei Bedarf |

- **Identität.** Erzeugungsanfragen sind serialisiert. Der Code bleibt ausschließlich im Arbeitsspeicher der Seite. Das Datum aus der Serverantwort ist verbindlich, auch bei einer erst später wieder sichtbaren Anzeige. Nach Ablauf wird keine neue Intervallkennung angelegt.
- **Plattform.** Die einmalige Versionsmeldung wird direkt beim Aufbau der Client-Verbindung empfangen und dem später geladenen Betriebsmodul bei Bedarf übergeben. Der Presence-Heartbeat verlängert absichtlich auch bei verborgenem Tab die Online-Lease. Das bestehende geschaltete Arcade-Intervall stammt aus 1e79682.
- **Audio und Wetter.** Slot-Töne durchlaufen den zentralen Mixer und werden beim Ansichtswechsel freigegeben. Anschlag, Tonhöhenverlauf und lokaler Regler bleiben erhalten. Die Wintermusik nutzt ihren vorhandenen Themen-Scope und wartet auf einen sichtbaren Tab. Der Browserfall misst tatsächliche Musikabrufe. Der Schneeeffekt behält denselben Scope beim Abschalten und beim Parken.
- **Socket-Pause.** Tests vergleichen frische Serveransichten für Teilnehmer und Zuschauer nach dem Reconnect. Sie prüfen den Stillstand und anschließende erlaubte Aktionen in Poker/Omaha, Blackjack, Monopoly, Karten-, Echtzeit- und Partyräumen. Die Pausenrichtlinie ist unverändert.
- **Monopoly QC-F-123.** Das Ich-Menü bietet die Figurenwahl auch während der laufenden Partie an. Bei Standard/Speed ist die Kopplung an den Zugtimer im Quellcode bestätigt. Junior hat einen eigenen Darstellungsweg. Die beabsichtigte Zeitwirkung bleibt eine offene Entscheidung.

## Lauf 15 – Zuguhr, Wiederherstellung und Ressourcenbesitz

- **Monopoly:** Die Figurenwahl verwendet in Classic und Speed die gemeinsame Aktionsaufzeichnung, die weder den Zugzähler noch die Zuguhr verändert. Junior behält seine bisherige Figurenanpassung. Die autorisierte Wahl, die Aktionsanzeige und die Pausenrichtlinie bleiben erhalten. Kontrollierte Raumzeit und frische Socket-Ansichten prüfen alle drei Varianten. Spiel des Lebens verwendet denselben Aufzeichnungspfad für Bankgeschäfte.
- **Ansichten:** Gummiband-Challenge weist beim wiederholten Parken zwei, null und erneut zwei Tastatur-Listener nach. Scrabble restauriert die Brettposition nach dem aktualisierten DOM. Skat nutzt die bestehende Eingabedelegation. Städtehandel behält Build-Tastatursteuerung und SVG-Fallback bei einem Bildfehler.
- **Konsolidierung:** Die Varianteninitialisierung teilt die Nachbearbeitung von Erzeugung und Wiederherstellung. Der Block-Puzzle-Tipp verwendet eine Arbeitskopie des Rasters und dieselbe Punkteberechnung wie der Spielzug. Test-Fixtures geben ihre Räume auch bei abgebrochener Prüfung frei.
- **Restore-Prüfung:** Windows-Tests mit synthetischen Konten, Räumen und Wertungen bestätigen Teilzustände nach I/O-Fehlern und Prozessabbruch. Die geprüfte Vorsicherung ermöglichte einen ausdrücklich gestarteten zweiten Durchlauf. Die Restore-Architektur bleibt ein offener Folgepunkt im Befundregister.

## Lauf 17 – Gemeinsame Client-Helfer (RF-01)

Version 3.34.34, Ausgangsstand `312a2f6`. Die [Abdeckungsmatrix](qc-coverage.json) führt jeden behandelten Befund mit `package: RF-01`, die neuen Befunde sind QC-F-1049 bis QC-F-1054.

| Umsetzung | Vorher | Nachher | Gemeinsame Stelle |
| --- | ---: | ---: | --- |
| Sprachauswahl für Textpaare | 31 | 1 | `I18n.content`; `celebrate.js` bekommt die Sprache als Wert |
| Dialog anlegen | 11 | 1 | `dialogElement` |
| Schutz-Kopfzeile außerhalb der Idle-Spiele | 9 | 1 | `apiOptions` |
| Link kopieren | 4 | 1 | `copyLink` |
| Klasse für reduzierte Bewegung | 4 | 1 | `ui-theme.js` |
| Richtungsstick, Bildspeicher, Seitennavigation | je 3 | je 1 | `virtualStick`, `spriteCache`, `pagerHTML` |
| Tischteile der Pokerspiele mit Kit | 2 | 1 | `PokerChips.forKit` |

- **Sprache:** 854 Textstücke in Vorlagen hatten keine englische Fassung, übrig sind 48, die in beiden Sprachen gleich lauten. Die Ausnahmeliste der englischen Browserprüfung ist entfallen. Ganze Sätze der „Ersten Schritte“ gehen vor Einzelwörtern, weil Wörter wie „Karte“ oder „Setzen“ je Spiel etwas anderes bedeuten.
- **Gefundene Fehler:** Das Kennzeichen „Gewertet“ blieb in Hold’em und Omaha auf dem ersten Stand stehen. Der Knopf „Karte“ hieß im englischen Blackjack „Map“. Abgelehnte Aktionen wurden in mehreren Spielen zweimal gemeldet. Fehlgeschlagene Nachladeversuche ließen vier Spiele bei „Lade …“ stehen.
- **Bewusst getrennt:** Aktionen von Werkstatt- und Herausforderungsräumen (anderer Serververtrag), Punktvorschau im Browser und Wertung auf dem Server. Für Zehntausend (923 Würfe, zwei Einstellungen) und Schwimmen (4.960 Hände, mit und ohne Feuer) weisen Tests gleiche Ergebnisse nach.
- **Wächter:** `test/client-shared-helpers.test.js` verbietet neue Kopien von Sprachauswahl, Schutz-Kopfzeile, Seitennavigation und zweiten Fehlermeldungen nach `send()`.
- **Prüfsummen:** `scripts/audit-coverage.mjs` rechnet jetzt unabhängig von Zeilenenden. Vorher galten 447 unter Windows geprüfte Dateien auf Linux als geändert, tatsächlich waren es 97. Dateien, die frühere Aufträge nach ihrer letzten Prüfung verändert haben, stehen ehrlich auf `geaendert-seit-pruefung`, bis ein Paket sie wieder prüft.
- **Offen:** Zugmeldungen mit eingesetzten Zahlen, Karten oder Namen (QC-F-1052). Zuhörer und Sekundentakt geladener, aber verlassener Kit-Spiele (QC-F-1054, folgt in RF-03).
