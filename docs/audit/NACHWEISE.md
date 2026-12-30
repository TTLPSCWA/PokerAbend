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

### Korrektur 3.34.35: zu Unrecht entfernter Code

Zwei Stellen galten als ungenutzt und waren es nicht. Beide sind behoben und mit Tests abgesichert.

- **QC-F-1055 (aus 3.34.34):** `card-shedding.js` liest `pendingText` aus den Optionen von UNO. Ohne den Text zeichnete der Tisch nicht mehr, solange Strafkarten offen waren. Die lokalen Browserläufe von RF-01 enthielten die Kartenprüfungen nicht, gefunden hat es die CI.
- **QC-F-1056 (aus 3.34.6):** `poker.js` rief eine aus `core.js` entfernte Hilfsfunktion auf. „Fold“ blieb wirkungslos, wenn Checken möglich war.
- **Vorgehen seitdem:** Vor jedem Push prüft ein Linter außerhalb des Projekts alle rund 1.100 Quelldateien auf nicht definierte Namen. Ein zweiter Vergleich zeigt Optionen, die ein Spiel früher an die gemeinsamen Kits übergab und jetzt nicht mehr. Er reicht bis vor den ersten Audit-Lauf zurück. Weitere Fehler dieser Art fanden beide nicht.

## Lauf 18 – Gemeinsame Teile der Idle-Oberflächen (RF-02)

Betraf die Idle-Spiele, die 3.41.0 entfernt hat. Einzelheiten und Messwerte stehen in der Git-Historie dieser Datei (`git show 84bc55a1:docs/audit/NACHWEISE.md`).

## Lauf 19 – Zuhörer, Takte und Zeichenschleifen (RF-03)

Version 3.34.37, Ausgangsstand `e731454`. Betroffen sind QC-F-027, 129, 251, 254, 255, 257 bis 259, 288, 293, 320, 397, 401, 431, 433, 566, 635, 641, 745, 754, 757, 765, 795, 804, 1030 und 1054. Neu gefunden und behoben sind QC-F-1057 und QC-F-1058.

- **Besitz:** Kit-Spiele melden Zuhörer und Takte über `kit.on()` und `kit.every()` an. Sie laufen nur, solange die Ansicht sichtbar ist, und enden beim Verlassen und Parken. Vorher prüfte jeder einzelne Zuhörer selbst, ob sein Spiel offen ist.
- **Eine Bühne für Echtzeitspiele:** `arenaStage` in `realtime-kit.js` übernimmt Zeichenschleife, Einpassung, Tastatur, Halte-Knöpfe und Statuszeilen. `arcade-kit.js` und die drei darauf aufbauenden Kits nutzen sie mit.
- **Pokertisch:** Die Uhrenschleife fordert nur Bilder an, solange eine Uhr läuft.
- **QC-F-1057:** Bomben-Duell verlor die gehaltene Richtung, sobald man die Leertaste losließ.
- **QC-F-1058:** Ein Knopf am Controller löste auch am geparkten Pokertisch eine Aktion aus.
- **Absichtlich unverändert:** Lebenszeichen, Online-Leases, Spieluhren auf dem Server und die Abgabe von Zeitrunden im Solo-Bereich beim Verbergen der Seite.

Gemessen in Chromium in der Übersicht, nach dem Verlassen des Tischs. Gezählt sind Zuhörer an Fenster, Dokument und Medienabfragen, laufende Intervalle und Beobachter.

| Zuletzt offenes Spiel | Zuhörer | Intervalle | Beobachter |
| --- | --- | --- | --- |
| Kniffel | 124 → 114 | 3 → 2 | 8 → 7 |
| Schach | 128 → 117 | 5 → 2 | 8 → 7 |
| Kronenjagd | 130 → 117 | 3 → 2 | 9 → 8 |
| Bomben-Duell | 126 → 113 | 3 → 2 | 9 → 8 |

- **Pokertisch ohne laufende Uhr:** rund 54 Bilder je Sekunde → 0.
- **Zehn Besuche:** In allen fünf Spielen waren die Werte beim zehnten Besuch dieselben wie beim ersten, vorher und nachher. In der Übersicht läuft keine Zeichenschleife, es bleibt kein WebGL-Kontext und höchstens eine Tonausgabe.
- **Einordnung:** Beim Wechsel zu einem anderen Spiel lädt die Seite neu. Es blieb also immer nur das zuletzt offene Spiel aktiv, nichts sammelte sich an. Die Beschreibung von QC-F-1054 war hier zu weit gefasst.
- **Tests:** [`test/arena-stage.test.js`](../../test/arena-stage.test.js), [`test/client-shared-helpers.test.js`](../../test/client-shared-helpers.test.js), [`test/ui/view-resources.spec.js`](../../test/ui/view-resources.spec.js). Räume in Tests schließt jetzt [`test/helpers/rooms.js`](../../test/helpers/rooms.js), auch wenn ein Test scheitert.
- **Zwei Echtzeittests hingen vom Tempo des Rechners ab:** In Geschenkdiebe lief der Dieb beim Ausrichten am Opfer vorbei, weil jeder Schritt über Playwright ging. Der Test steuert diesen Takt jetzt im Browser selbst. In Bröckelboden brach die Startplatte, bevor alle vier Tasten dran waren, und der Test wartete auf Frames einer beendeten Runde. Die Prüfungen selbst sind unverändert.

## Korrektur 3.34.38 – Rückkehr an den Tisch (QC-F-1060)

RF-03 gibt beim Parken eines Tischs dessen Zuhörer frei, `show()` meldet sie wieder an. Der Vorwärts-Knopf des Browsers rief `show()` nicht auf. In 3.34.37 reagierte der Tisch deshalb nach „Zurück“ und „Vorwärts“ auf keinen Klick mehr. Die lokale Prüfung kannte nur den Weg über „Zurück an den Tisch“, gefunden hat den Fehler die CI (`responsive.spec.js`).

- **Korrektur:** `showRoom()` in `public/core.js` zeigt den Tisch beim ersten Öffnen und bei jeder Rückkehr.
- **Tests:** [`test/ui/view-resources.spec.js`](../../test/ui/view-resources.spec.js) geht in fünf Tischarten zweimal zurück und vorwärts und bedient danach Klick, Tastatur und Controller. Ohne die Korrektur scheitern die Prüfungen.

## Lauf 20 – Spiellogik und Räume (RF-04)

Version 3.34.39, Ausgangsstand `faef64d`. Bewertet wurden 74 vorhandene Befunde: 57 behoben, 1 teilweise, 16 nach Prüfung begründet belassen. Die Zuordnung steht je Befund im [Register](qc-coverage.json). Neu gefunden und behoben ist QC-F-1059.

- **Zuguhr:** Monopoly, Monopoly Deal, Sechs nimmt, Schach und Knallkiste nutzen jetzt die Uhr der Raumklasse. Eigene Fristen, etwa für Versteigerung, Antwort oder Einspruch, geben sie über `turnMs()` und `turnKey()` an.
- **Echtzeitspiele:** Eingabeprüfung und Zeitschritt stehen einmal in `realtime-room.js`, Arenamaße, Nachbarfelder und Wegsuche in `games/grid.js`.
- **Partyspiele:** Schlagfertig und Wer hat das gesagt? teilen sich den Ablauf „erst schreiben, dann abstimmen“ (`VotingRoom`).
- **Weitere Doppelungen:** Mischen, Kartentext, Anstupsen, gesicherte Partien, Startchips und das Bild der Einzelspieler.
- **QC-F-1059:** Verließ in Monopoly Deal jemand nach dem Rundenende den Tisch, brach die Ansicht für alle anderen ab. Der Tisch blieb stehen, bis eine neue Runde begann.
- **UNO mit „7 tauscht Hände“:** Wer nicht dran war, wurde nach einem Tauschpartner gefragt, statt die richtige Meldung zu bekommen.

**Vergleich alt und neu:** Alle Spiele und Varianten liefen mit denselben Zufallszahlen, derselben gestellten Uhr und denselben Bots, je drei Startwerte. Verglichen wurden die Ansichten aller Personen und Zuschauer, der Speicherstand und die Zahl der Meldungen.

| Ergebnis | Läufe |
| --- | --- |
| Gesamt (217.648 Schritte) | 345 |
| Gleich, Fristen ausgenommen | 339 |
| Verschieden, nur Monopoly Deal (alter Stand bricht mit QC-F-1059 ab) | 6 |

Mit Fristen unterscheiden sich zusätzlich einzelne Läufe. Dort zeigte der alte Stand nach dem Ende oder Abbruch einer Runde noch die abgelaufene Frist, der neue keine.

- **Nicht nachvollziehbar:** QC-F-231. In 400 zufälligen Schlussrunden von Zehntausend mit Ausstiegen hatte jede Person genau einen Zug.
- **Absichtlich nicht angefasst:** die Uhr von Doppelagent, deren Frist zum Spielstand gehört, und eine ungenutzte Variable in der Anmeldung.
- **Tests:** [`test/room-steps.test.js`](../../test/room-steps.test.js) und [`test/shared-rules.test.js`](../../test/shared-rules.test.js). Gegen den alten Stand scheitern 9 von 15 und 6 von 16, die übrigen halten den unveränderten Vertrag fest.

## Lauf 21 – Wiederholte Berechnungen (RF-05)

Version 3.34.40, Ausgangsstand `f339c43`. Die Zuordnung steht je Befund im [Register](qc-coverage.json). Neu gefunden und behoben ist QC-F-1061.

Alle Zeiten sind Mittelwerte vom selben Rechner (2 Kerne, Node 22, Chromium ohne Grafikkarte), alter und neuer Stand direkt nacheinander.

| Server | vorher | nachher |
| --- | --- | --- |
| Poker: Gewinnchancen vor dem Flop, je Person und Hand (QC-F-1061) | 19,9 ms | 3,5 bis 4,1 ms, bei bekannter Starthand 0 |
| Poker: Gewinnchancen auf dem Flop | 0,75 ms | 0,15 ms |
| Poker: Vergleich von drei Händen nach dem Showdown | 15,8 ms | 4,0 ms |
| Poker und Omaha: 1.000 Hände bewerten | 0,67 ms | 0,30 ms |
| Reaktor-Notfall: neue Aufgabe | 19,3 ms | 1,1 ms |
| Reaktor-Notfall: längste von 200 Aufgaben | 47,7 ms | 3,3 ms |
| Schach: Ansicht für die Person am Zug | 1,2 bis 2,7 ms | 0,01 ms |
| Schach: Datenmenge je Zug nach 120 Halbzügen | 52,9 KB | 44,0 KB |
| Schatzgräber: ein Bot-Schritt | 0,23 ms | 0,02 ms |
| Admin: alle 1.500 Konten auswählen | 8,4 ms, 15 Ranglisten | 0,5 ms, 1 Rangliste |

| Browser | vorher | nachher |
| --- | --- | --- |
| Gebietskampf: Menge oder Würfel wählen | 8,3 ms, Tisch neu aufgebaut (684 Elemente) | 2,2 ms, Tisch bleibt stehen |
| Städtehandel: gleicher Stand, etwa Aktionsleiste | 9,6 ms, Tisch neu aufgebaut (735 Elemente) | 2,5 ms, Tisch bleibt stehen |
| Gebietskampf: `targets()` je Zeichnen | 2 Aufrufe | 1 Aufruf |
| Gebietskampf: Landmassen, Namen, Verbindungen | bei jedem Zeichnen | einmal je Karte und Sprache |
| Meme-Duell: Buchstabe tippen bei eigenem Bild | Bild neu geladen | nur die Schrift wechselt |
| Hütchen: Kopie aller Figuren je Zeichnen | 1 | 0, die alte zweite Bewegung ist entfernt |

- **Was den Server am meisten kostete:** Die Gewinnchancen sind an jedem Pokertisch voreingestellt. Bei sechs Personen stand der Server zu Beginn jeder Hand rund 0,1 Sekunden still, für alle Tische. Vor dem Flop zählen nur die beiden Kartenwerte und ob die Farbe gleich ist. Diese höchstens 169 Fälle merkt sich der Server, ohne Bezug zu Person oder Tisch.
- **Gleiche Ergebnisse:** 600.000 Pokerhände, 40.000 Omaha-Hände, 400 Reaktor-Aufgaben und 1.985 Schachstellungen lieferten dasselbe wie vorher. Die Schätzung vor dem Flop weicht höchstens 0,24 Prozentpunkte ab, das ist ihre Zufallsstreuung.
- **Vergleich ganzer Partien:** 80 Läufe mit 17 Spielen, gleichen Zufallszahlen und gestellter Uhr. Bis auf die Schätzung vor dem Flop und das weggelassene Feld `fen` in der Schach-Zugliste war alles gleich.
- **Kein Merken über Personen hinweg:** Gemerkt werden nur Karten- und Regelwissen. Der Test gibt der Gegenseite andere Karten und vergleicht die eigene Anzeige.

Geprüft und wegen zu kleiner Wirkung verworfen:

| Befund | Gemessen |
| --- | --- |
| Monopoly: Kopie des Bretts je Ansicht (QC-F-122) | 0,003 von 0,022 ms |
| Städtehandel: längste Straße mit 15 Straßen (QC-F-205) | 0,06 ms |
| Zehntausend: alle Teilmengen je Wurf (QC-F-232) | 0,04 ms |
| Wortjagd: Nachbarfelder je Suche (QC-F-220) | 0,03 ms |
| Wellenwacht: Wege je Schritt (QC-F-664, 665) | 0,01 ms alle 50 ms |
| Spielstand je Eingabe speichern (QC-F-548, 661) | 0,01 bis 0,23 ms |
| Anwesenheit: 100 Verbindungen laufen gleichzeitig ab (QC-F-736) | 0,3 ms, einmalig |
| Tonausgabe im verborgenen Tab anhalten (QC-F-669) | 0,5 % eines Kerns, dafür braucht iOS danach eine neue Berührung |
| Unveränderte Stilwerte nicht noch einmal setzen | kein messbarer Unterschied in vier Spielen |

- **Tests:** [`test/repeated-work.test.js`](../../test/repeated-work.test.js) und [`test/ui/steady-table.spec.js`](../../test/ui/steady-table.spec.js). Sie zählen Aufrufe und Elemente statt Zeiten.

## Lauf 22 – Stylesheets (RF-06)

Version 3.34.41, Ausgangsstand `76c9bba`. Die Zuordnung steht je Befund im [Register](qc-coverage.json). Neu gefunden und behoben ist QC-F-1062.

- **Gemeinsame Tische:** `trick-table.css` trägt den Stichtisch von Skat, Doppelkopf und Hearts, `map-table.css` das Kartenbrett von Gebietskampf und Städtehandel, `voting.css` die Punkteliste der Abstimmungsspiele. Die Spiele behalten Farben und eigene Maße. Knobel- und Werkstattspiele teilen Lobby und Steuerleiste über `realtime.css`.
- **Bewegung aus:** `style.css` schaltet Bewegung für alle Elemente ab. 60 Kopien davon in Spielen und Übersicht sind entfernt.
- **`!important`:** 140 → 20. Übrig sind Stellen gegen `style`-Attribute, für versteckte Elemente, die Pause, zwei Linkfarben und „Bewegung aus“.
- **Tote Selektoren:** 14 Klassen, zusammen 15 Regeln und fünf Teile von Regeln.
- **Schreibweise:** Sieben Stylesheets standen in einer Zeile. Die Regeln darin sind vor und nach dem Umbruch gleich.
- **QC-F-1062:** Backgammon hatte Regeln für Handys im Querformat, die kein Browser las. In der Abfrage fehlten Leerzeichen. Eine Prüfung aller 28.725 CSS-Angaben in Chromium fand keinen weiteren Fall.

**Vergleich alt und neu:** Die echte Spiellogik erzeugte 1.362 Ansichten von 115 Spielen und Varianten, dazu Übersicht, Dialoge, Einzelspieler und Idle-Spiele. Jede gezeichnete Seite wurde gesichert und einmal mit den alten, einmal mit den neuen Stylesheets geladen. Verglichen wurden alle berechneten Eigenschaften aller Elemente samt `::before` und `::after`.

| Prüfung in Chromium | Umfang | Unterschiede |
| --- | --- | --- |
| Alle Spiele und Seiten, 1440 × 900 und 390 × 844 | 652 Vergleiche, 287.840 Elemente | 0 |
| Geänderte Spiele, 1920 × 1080, 768 × 1024, 844 × 390, 320 × 568 und 200 % Zoom (640 × 360) | 875 Vergleiche, 410.771 Elemente | 4, nur Backgammon im Querformat |
| System verlangt weniger Bewegung | 326 Vergleiche | 0 |
| Einstellung „Animationen aus“ | 326 Vergleiche | 0 |
| UNO, Skip-Bo, Phase 10 und Knallkiste in acht Größen | 220 Vergleiche | 0 |
| Bildvergleich Pixel für Pixel, fünf Größen | 360 Bildpaare | 1, Backgammon im Querformat |

- **Gegenprobe:** Ein Pixel mehr Abstand am Skattisch wird gemeldet. Eine frühere Fassung des Vergleichs meldete ihn nicht und wurde deshalb verworfen.
- **Zustände:** Für jedes entfernte `!important` ist im selben HTML gesucht, welche Regel sonst gewinnen könnte, auch für `hover`, `focus`, `active` und `disabled`.
- **Beinahe geändert:** Drei Partyspiele laden `party-kit.css` ein zweites Mal. Ohne diesen Import wächst ihr Tisch auf großen Monitoren von 760 auf 998 px. Er bleibt.
- **Nicht vereinheitlicht:** die Grenzen für Bildschirmbreiten. Jede gehört zu einem gemessenen Layout.
- **Größe:** 817.721 → 809.819 Zeichen, obwohl sieben Dateien lesbar umbrochen sind.
- **Tests:** [`test/css-architecture.test.js`](../../test/css-architecture.test.js) verbietet unlesbare Medienabfragen, Kopien von „Bewegung aus“, tote Selektoren und mehr als sechs gleiche Regeln in zwei Spielen. Gegen den alten Stand scheitern alle vier.

## Lauf 23 – Tests (RF-07)

Ausgangsstand `fca73b4` (3.34.41). Geändert sind Tests, Skripte und Doku, deshalb bleibt die Version. Die Zuordnung steht je Befund im [Register](qc-coverage.json). Neu gefunden und behoben sind QC-F-1063 bis QC-F-1068, alle in Tests.

- **Zufall:** Die Räume mischen und würfeln über `crypto.randomInt`. Tests mit festem Startwert hatten nur `Math.random` festgelegt, das Mischen blieb zufällig. `seedAll` legt beide Quellen fest. Für Browser-Tests bekommt der Testserver mit `seed` einen Startwert.
- **Zeit:** `fakeClock` stellt die Uhr. Tests prüfen damit die echten Fristen des Produkts statt verkürzter. Rechenzeit misst `cpuTime` am eigenen Prozess. Die Grenzen sind gleich geblieben. Ein Test, der alle 96 Spiele nacheinander öffnet, kam an sein Zeitlimit und läuft jetzt in drei Teilen.
- **Warten:** Browser-Tests warten auf den nächsten Stand, auf die Antwort des Servers oder auf den Zug auf jeder Seite. Feste Pausen gibt es noch 48, jede mit Begründung: Sie zeigen, dass nichts passiert, oder halten eine Frist des Servers ein.
- **Prüfungen, die nie liefen:** der Partner bei einer Hochzeit und die Erwiderung auf Kontra (Doppelkopf), der Kontrast im Fallenbauer und vier Spiele im Leck-Test. Alle laufen jetzt und bestehen.
- **Helfer:** `test/helpers/` und `test/ui/` tragen Räume, Tische, Anmeldung, Konten, Bildschirmgrößen, Aufnahmen und Arena-Eingaben. Die Übersicht steht in [GEMEINSAME-KOMPONENTEN.md](../agents/GEMEINSAME-KOMPONENTEN.md).
- **Aufräumen:** Ein Node-Lauf ließ rund 160 Testordner liegen, jeder Browser-Test einen. Auf diesem Rechner waren es 1.207 Ordner mit 10 GB. Jetzt bleibt keiner, auch nicht nach einem Abbruch.
- **Wächter:** [`test/test-architecture.test.js`](../../test/test-architecture.test.js) verbietet echten Zufall, lose Ausgaben, eigene Testordner, Server und Größenlisten, ungeprüfte Aktionen, unbegründete Pausen und vergessenes `only` oder `skip`. Zwölf absichtlich eingebaute Verstöße werden alle gemeldet.

**Laufzeit:** Tests, die nur das Ende einer Partie unter Bots brauchen, geben den Bots 60 statt 800 ms Bedenkzeit. Regeln, Stufenuhren und Prüfungen sind gleich. Die alten Zeiten stammen aus der CI, die neuen von diesem Rechner. Die alten Fassungen brauchen hier ähnlich lang, Zehntausend zum Beispiel 2,1 Minuten.

| Partie bis zum Ende | Vorher | Nachher |
| --- | --- | --- |
| Zehntausend | 126 s | 17,8 s |
| Schwimmen | 57 s | 6,6 s |
| Wer hat das gesagt | 36,1 s | 29,2 s |
| Schlagfertig | 24,9 s | 20,4 s |
| Schatzinsel | 23,8 s | 7,5 s |
| Shut the Box | 19,9 s | 4,7 s |
| Würfelduell | 15,7 s | 4,7 s |
| Mäxchen | 14,7 s | 4,1 s |
| Labyrinth | 14,7 s | 7,5 s |

Der längste Node-Test spielt drei Runden Städtehandel und startet den Server neu. Er wartete zweimal 25 Sekunden, bis das Handelsangebot eines Bots verfiel. Jetzt lehnt der Mensch es ab: 69 → 4 Sekunden (QC-F-1068).

**Wacklige Tests in den acht vollen CI-Läufen dieses Auftrags.** Alle bestanden beim zweiten Versuch:

| Test | Ursache | Stand |
| --- | --- | --- |
| Schiffe versenken, Zerstörungsbild | zufällige Flotte | behoben, QC-F-1064 |
| Mau-Mau-Animation (zweimal) und Kartenflug | ein verspäteter Stand ersetzte das Testbild | behoben, QC-F-1065 |
| UNO Ultimate in WebKit | abgebrochene eigene Anfrage zählte als Fehler | behoben, QC-F-1066 |
| Zeichenleistung zweier Themenwelten | Messrauschen bei fünf Paaren | behoben, QC-F-007 |
| Kniffel-Block | einmal 90 statt 9 Sekunden, Protokoll ohne Hinweis | Ursache nicht gefunden |

- **Nicht zusammengelegt:** zwei Durchläufe aller Spiele mit verschiedenen Prüfungen, Massentests mit vielen Partien und vollständige Partien bis zum Ergebnis. Die 91 Massentests brauchen in der CI zusammen gut sechs Minuten auf vier Rechnern, der längste 39 Sekunden.
- **Lokal geprüft:** 2.616 schnelle und 160 lange Node-Tests, dazu alle 918 Browser-Tests auf dem Desktop. Der erste Durchlauf fand zehn Tests, die der Umbau selbst beschädigt hatte, und sieben, die auf einem langsamen Rechner scheitern (QC-F-1067). Alle sind vor der Veröffentlichung behoben.
- **Aufnahme-Skripte:** Alle drei liefen einmal durch, in einer Kopie des Projekts. Sie hinterlassen keine Ordner mehr.

## Lauf 24 – Servermodule (RF-08)

Version 3.34.42, Korrektur 3.34.43, Ausgangsstand `d8a8f9a`. Die Zuordnung steht je Befund im [Register](qc-coverage.json). Neu gefunden und behoben sind QC-F-1069 bis QC-F-1074.

Aus `server/index.js` herausgelöst (1.287 → 1.033 Zeilen):

| Modul | Aufgabe | Test |
| --- | --- | --- |
| `room-switch.js` | Spiel im selben Raum wechseln, Stationen des Abendprogramms | [`room-switch.test.js`](../../test/room-switch.test.js) |
| `round-results.js` | Ergebnis einer Runde verbuchen, Abzeichen ermitteln | [`round-results.test.js`](../../test/round-results.test.js) |
| `results-api.js` | Bestenliste, Rückblicke, Erfolge und Rangliste abfragen | [`results-api.test.js`](../../test/results-api.test.js) |
| `game-catalog.js` | Angaben zu allen Spielen für Startseite und Verwaltung | [`game-catalog.test.js`](../../test/game-catalog.test.js) |
| `save-schedule.js` | wann gespeichert und nach einem Fehler wiederholt wird | [`save-schedule.test.js`](../../test/save-schedule.test.js) |
| `room-view-audit.js` | Kennzeichen, mit denen Browser-Tests Ansichten zuordnen | [`room-view-audit.test.js`](../../test/room-view-audit.test.js) |

- **Zuschnitt:** Jedes Modul bekommt übergeben, was es braucht, und keines bindet `server/index.js` ein. Das prüft [`server-architecture.test.js`](../../test/server-architecture.test.js), auch gegen Kreise zwischen Modulen.
- **Idle-Spiele:** Meilensteine, Bonusformel und Prestige-Prüfung stehen einmal in `server/idle/shared.js`. Kosten, Raten und Regeln bleiben beim Spiel. Die Fabrik baut Materialfluss und Stromnetz je Rechenschritt einmal auf statt bis zu 24-mal.
- **QC-F-1069:** Eine offene Fabrik fragt alle zehn Sekunden nach dem Stand. Der Server rechnete dabei jedes Mal ab dem letzten Befehl. Nach einer Stunde standen dadurch alle Tische bei jeder Abfrage rund 0,2 Sekunden still. Die Anzeige rechnet jetzt vom zuletzt gezeigten Stand weiter. Befehle, Speichern und Import gehen wie bisher vom Stand der Sitzung aus.
- **Kleine Fehler:** Die Einstellungen nahmen Namen wie `constructor` ohne Meldung an (QC-F-1070). Das Pausen-Ereignis war nicht vor Überschreiben geschützt (QC-F-1071).
- **Prüfseiten:** Zwei Seiten für Browser-Tests wurden mit der Webseite ausgeliefert. Sie liegen jetzt bei den Tests.
- **Ausgenommen**, weil der Auftrag es nicht freigibt: An- und Abmeldung, Gruppen-Cookies, Discord-Zugang, Zugang der Sockets, Kontobindung, Zusammenführen und Löschen von Konten, gespeicherte Raumstände, Backup und Restore. Diese Teile sind unverändert.

**Vergleich alt und neu**

| Prüfung | Umfang | Unterschiede |
| --- | --- | --- |
| HTTP-Antworten zweier laufender Server | 43 | 1, die entfernte Prüfseite |
| Socket-Aufrufe an beide Server | 28 | 0 |
| Spielwechsel: dieselben Tests gegen beide Fassungen | 12 | 0 |
| Fabrik, Spielhalle und Studio: Stände, Ansichten, Fehler, Zeitspannen bis 30 Tage | 6.868 | 0 |
| Anzeige in Abfrageschritten gegen eine einzige Berechnung | 537 | 0 |
| Beobachtungen der Computer-Mitspieler aus 21 Spielen | 4.013 | 0 |
| Wortjagd, Kistenchaos und Seven Card Stud | 20.891 | 0 |
| Bilder der Themenwelten, neu erzeugt | 73 Dateien | 0 |

**Rechenzeit** auf demselben Rechner:

| Messung | Vorher | Nachher |
| --- | --- | --- |
| Offene Fabrik: Abfrage eine Stunde nach dem letzten Befehl | 210 ms | 9 ms |
| Fabrik: eine Stunde Fortschritt | 204 ms | 72 ms |
| Fabrik: 30 Tage Fortschritt | 199 ms | 67 ms |
| Startseite: Angaben zu allen Spielen (QC-F-1072) | 1,7 ms | 1,0 ms |
| Abendprogramm je Rundruf mit acht Personen | 0,21 ms | 0,03 ms |
| Abzeichen je Person und Runde bei 400 Runden | 1,7 ms | 0,9 ms |

- **Offen:** Die Prüfung gespeicherter Idle-Stände lässt einige Felder aus (QC-F-716, 725, 731). Strenger zu prüfen entscheidet, welche vorhandenen Stände noch laden, und gehört zum Spielstandvertrag. Englische Zugmeldungen mit Karten oder Namen (QC-F-1052) brauchen ein eigenes Textpaket.
- **Lokal geprüft:** 2.675 schnelle und 160 lange Node-Tests, dazu 271 Browser-Tests zu Start, Verwaltung, Abendprogramm, Einzelspielern, Idle-Spielen und den geänderten Tischen. Vier Tests davon oder aus dem Handy-Lauf waren auf einem langsamen Rechner zu knapp und sind nachgebessert (Nachtrag zu QC-F-1067).
- **Korrektur 3.34.43 (QC-F-1073):** Das Image von 3.34.42 ließ sich nicht bauen. `verify-3d-assets.mjs` band `scripts/lib/image-info.mjs` ein, die 3D-Stufe im Dockerfile kopiert aber nur zwei einzelne Skripte und `graphics/3d`. Die lokalen Tests und die Rauchprobe laufen im vollständigen Repository und konnten das nicht sehen. Der Bau scheiterte erst im letzten CI-Schritt, ein Image 3.34.42 gibt es nicht. Die gemeinsame Datei liegt jetzt in `graphics/3d/image-info.js`, das Dockerfile ist unverändert. [`image-build.test.js`](../../test/image-build.test.js) prüft für jede Stufe, dass alle eingebundenen Dateien mitkopiert werden, und meldet den Stand 3.34.42 als fehlerhaft. Beide Stufen wurden zusätzlich ohne Docker nachgestellt, mit genau den kopierten Dateien und frisch installierten Paketen: 3.34.42 bricht mit derselben Meldung ab wie die CI, 3.34.43 baut, und der Server startet daraus.
- **Übrige CI von 3.34.42:** Bis auf den Image-Bau ist alles grün, darunter alle 1.981 Browser-Tests. Einer davon brauchte in WebKit einen zweiten Versuch: Bricht ein Neuladen das Laden der 3D-Dateien ab, meldet WebKit das manchmal als Seitenfehler statt in der Konsole. Die Ausnahme aus QC-F-1066 galt nur für die Konsole und gilt jetzt für beides.
- **Endlose Durak-Runde (QC-F-1074):** Beim Messen des Ausgangsstands scheiterte der Massentest einmal, eine Partie war nach 4.001 Zügen nicht zu Ende. Ist der Stapel leer, spielte der Bot immer seine niedrigste Karte aus. Kann sie niemand schlagen, geben die letzten drei Spieler dieselben Karten endlos weiter. In 433.600 Partien passierte das fünfmal, immer zu sechst. Jetzt spielt der Bot dann in einem von zehn Fällen eine andere Karte aus. Mit denselben Startwerten bleibt in 433.600 Partien keine mehr hängen. Alle 24 Spiele des Massentests kamen danach in 367.500 Runden immer zum Ende. Der Test spielt alle fünf Endstände von jedem Platz aus durch. Die Spielstärke ändert sich zu zweit und zu viert nicht messbar, zu sechst verliert der Bot 17 statt 16 % der Runden.

## Lauf 25 – Gesamtprüfung von RF-01 bis RF-08

Geprüft ist 3.34.43 (`677cf9f`) gegen den Ausgangsstand 3.34.33 (`312a2f6`). Geändert sind hier nur ein Test, das Register und die Nachweise, deshalb bleibt die Version.

| Kennzahl | Vorher | Nachher |
| --- | ---: | ---: |
| Registrierte Befunde | 1.048 | 1.076 |
| Vollständig behoben | 194 | 898 |
| Begründet nicht sinnvoll | 15 | 172 |
| Teilweise behoben | 7 | 1 |
| Offen | 832 | 5 |
| Offen oder teilweise behoben: hoch / mittel / niedrig | 46 / 317 / 476 | 1 / 2 / 3 |
| Dateien mit offenem Punkt | 368 | 7 |
| Doppelte Blöcke / betroffene Dateien / Zeilen | 22 / 19 / 313 | 15 / 13 / 261 |
| Node-Tests in der CI | 2.654, davon 4 übersprungen | 2.837, keiner übersprungen |
| Browser-Tests in der CI | 1.910 | 1.981 (berichtigt in Lauf 26: 1.975) |
| Zeilenabdeckung `server/` und `games/` | 98,77 % | 99,14 % |
| Zweigabdeckung `server/` und `games/` | 93,2 % | 93,41 % |

- **Unterschied zum Ausgangsstand:** 659 Dateien. Jede Datei gehört zu einem Paket oder zu seinen Tests. Dockerfile, Workflows, Abhängigkeiten und Umgebungsvorlagen sind unverändert. Entfernt sind drei Dateien: `games/singleplayer/english.js` und `games/singleplayer/planned.js`, beide ungenutzt, und die Prüfkonfiguration `test/ui/b24-browsers.config.js`.
- **Reservierungen:** nur eigene, keine fremden.
- **CI:** [Lauf 51277766928](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51277766928) auf `677cf9f`, alle 21 Jobs grün: 2.837 Node-Tests, keiner übersprungen. 1.981 Browser-Tests, keiner brauchte einen zweiten Versuch. Das Image 3.34.43 ist veröffentlicht. 587 Browser-Fälle sind wie im Ausgangsstand nur für ein Gerät gedacht und auf dem anderen übersprungen.
- **Nachgezogene Dateien:** 35 Dateien hatten sich in früheren Aufträgen nach ihrer letzten Prüfung geändert. Bei 23 ist jede Änderung gelesen, 12 waren inhaltlich gleich. Zwei weitere sind neu gelesen. Neue Befunde ergab das nicht. Bei 44 Dateien stand noch „Refactoring erforderlich“, obwohl alle ihre Befunde einzeln abgeschlossen sind. Der Stand der Datei folgt jetzt ihren Befunden.
- **Duplikate:** Sieben der 15 Blöcke sind Spielbeschreibungen, die Server und statischer Client je selbst brauchen. [`content-parity.test.js`](../../test/content-parity.test.js) hält sie gleich.
- **Kein Test weggefallen:** Von den Browser-Tests des Ausgangsstands heißen 14 jetzt anders oder sind aufgeteilt, alle übrigen laufen unverändert unter ihrem Namen. Bei den Node-Tests haben vier einen neuen Namen oder stehen in einer anderen Datei. Vier Tests zur leeren Liste geplanter Spiele sind durch drei ersetzt, die ihre Regeln an einem Beispiel prüfen.
- **Laufzeit der Browser-Tests:** kaum verändert. Vorher 213 Minuten Rechenzeit für Desktop und Handy, in den drei Läufen seit RF-07 zwischen 198 und 212. Die kürzeren Partien sparen etwa 15 Minuten, den größten Teil davon verbrauchen 71 zusätzliche Tests und strengere Prüfungen auf Lecks und Browserfehler.
- **Neu und behoben (QC-F-1076):** Der Test gegen tote Selektoren aus RF-06 scheiterte in einer frischen Kopie, in der `npm run build:3d` noch nicht gelaufen war. Er durchsuchte auch die gebaute 3D-Engine, in deren verkürztem Code Namen wie `r1` zufällig vorkommen. In der CI und in der Arbeitskopie fiel das nicht auf, weil die Engine dort immer gebaut ist. Jetzt zählen erzeugte Dateien nicht mehr. Der Test besteht mit und ohne Engine und meldet zwei erfundene Klassen.
- **Neu und offen (QC-F-1075):** Nach jeder Runde berechnet der Server die Abzeichen jeder Person aus allen gespeicherten Runden neu. Das kostet 2 bis 3 ms je Person bei 2.000 Runden und 23 ms bei 10.000. Beim Poker zählt jede Hand als Runde. Nötig wäre ein fortgeschriebener Stand je Konto.
- **Weiter offen:** Prüfung gespeicherter Idle-Stände (QC-F-716, 725, 731), englische Zugmeldungen mit Karten oder Namen (QC-F-1052) und eine ungenutzte Variable in der Discord-Anmeldung (QC-F-1053).
- **Produktiv bereitgestellt** ist davon noch nichts, das macht der Betreiber.

## Lauf 26 – Statische Prüfung im Projekt (RF-09)

Bisher suchte ein Linter außerhalb des Projekts nach nicht definierten Namen, gestartet von Hand. Jetzt gehört die Prüfung zum Projekt: `npm run lint`, enthalten in `npm run test:fast` und damit in der CI. Regeln, Umgebungen und Ausnahmen stehen in [lint.md](../lint.md).

- **Umfang:** 1.166 Dateien, 65 Regeln von ESLint und drei eigene, rund 20 Sekunden. Nicht geprüft werden fremde Bibliotheken, erzeugte Dateien und eingefrorene Vergleichsstände.
- **Warum eigene Regeln:** ESLint sieht immer nur eine Datei. Die Fehler aus RF-01 lagen aber zwischen zwei Dateien. Die Konfiguration liest deshalb vorher aus dem Quelltext, welche Namen, Optionen und Exporte sich die Dateien bereitstellen.
- **Nachweis:** [`lint.test.js`](../../test/lint.test.js) baut Fehler ein und verlangt eine Meldung. Darunter sind beide früheren Fälle: die aus `core.js` entfernte Funktion (QC-F-1056) und die bei UNO fehlende Option, die Mau-Mau weiter mitgibt (QC-F-1055). Ohne den eingebauten Fehler darf dieselbe Datei nichts melden.
- **Regelauswahl:** 73 Regeln lieferten im ersten Lauf 1.483 Meldungen, gesichtet je Regel. Regeln, die hier nur Schreibweisen oder sichere Startwerte meldeten, sind weggelassen und in `lint.md` begründet. Es blieben 110 Stellen, dazu 17 aus der strengeren Prüfung der Spieloptionen. Alle sind einzeln bearbeitet.
- **Was dabei auffiel:** Im Tisch von Mau-Mau standen 14 Haken für UNO, das seit der zweistufigen Kartenbedienung einen eigenen Tisch hat (QC-F-1078). Dazu kamen ungenutzte Variablen und Optionen in acht Dateien der Oberfläche (QC-F-1079) und in 30 Testdateien (QC-F-1080). Einen Fehler mit sichtbarer Wirkung fand die Prüfung nicht.
- **Vergleich alt und neu:** Der alte und der neue Tisch der Ablegespiele zeigen in 12.054 Ständen echter Partien dasselbe. Verglichen sind 187.185 Ausgaben und 26.233 Bedienschritte in Mau-Mau und vier UNO-Varianten, auf Deutsch und Englisch.
- **Abhängigkeiten:** `eslint` 10.17.0 und `globals` 17.15.1, fest in der Lockdatei und nur für die Entwicklung. 67 Pakete kommen hinzu, keines mit Installationsskript. Das Image enthält keines davon.
- **Frische Kopie:** `npm ci` und `npm run lint` laufen ohne Vorbereitung, auch ohne gebaute 3D-Engine. Mit einem eingebauten Fehler endet der Befehl mit Status 1.
- **Berichtigung zu Lauf 25:** Die CI enthielt 1.975 verschiedene Browser-Tests, nicht 1.981. Die sechs Rauchtests waren doppelt gezählt, weil sie auch im Bau-Job laufen. Der Zuwachs gegenüber dem Ausgangsstand beträgt damit 65.
- **Weiter offen:** die ungenutzte Variable in der Discord-Anmeldung (QC-F-1053). Der Bereich ist ausgenommen, die Regel dort begründet abgeschaltet.

## Lauf 27 – Prüfung gespeicherter Idle-Stände (RF-10)

Betraf die Idle-Spiele, die 3.41.0 entfernt hat. Einzelheiten und Messwerte stehen in der Git-Historie dieser Datei (`git show 84bc55a1:docs/audit/NACHWEISE.md`).

- **CI von RF-09:** [Lauf 51306264141](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51306264141) auf `dc77dfa`, 3.34.44. Im ersten Durchgang waren 19 von 21 Jobs grün. Der Browser-Teil 7 scheiterte am Handy-Test der Schatzinsel, auch im zweiten Versuch, und damit auch die Zusammenfassung. Als wiederholter Job bestand er ohne Änderung. RF-09 berührt dieses Spiel nicht. Das Image 3.34.44 ist veröffentlicht.
- **Offen (QC-F-1084):** Warum der Test scheiterte, ist nicht geklärt. Er bestand lokal 52-mal hintereinander bei voll ausgelasteten Kernen. Seine Meldung nennt jetzt den Grund, falls es wieder vorkommt. Geprüft wird dasselbe wie vorher.
- **Neu und behoben (QC-F-1083):** Der Test N04 zu den Einstellungen wartete auf den vorletzten Schalter und las danach auch den letzten.
- **CI von RF-10, erster Stand:** [Lauf 51318298889](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51318298889) auf `a97d063`, 3.34.45. 19 von 21 Jobs grün: alle vier Node-Teile, zwölf Browser-Teile, Firefox, WebKit und die Zusammenfassung. Der Schnelltest scheiterte an einem einzigen Test (QC-F-1085), deshalb entstand kein Image. Die Korrektur ist ein eigener Commit und ändert nur diesen Test: [Lauf 51325325830](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51325325830) auf `fcad71f`, Schnelltest und Image grün. Das Image 3.34.45 ist veröffentlicht.
- **Neu und behoben (QC-F-1085):** Der Test zu den Zugtexten von Schwimmen gab echt zufällige Karten. Bei 31 oder drei Assen gibt das Spiel sofort neu, dann fängt ein anderer an und der Test scheitert. Mit 1.500 Startwerten traf es ihn 23-mal, mit festem Startwert nie. Er stammt aus RF-08.

## Lauf 28 – Abzeichen fortschreiben statt neu berechnen (RF-11)

Nach jeder Runde berechnete der Server die Abzeichen jeder Person aus allen gespeicherten Runden (QC-F-1075). Jetzt führt er je Konto einen Stand fort. Datenquelle, Lebenszyklus und Grenzen beschreibt [bestenliste.md](../bestenliste.md).

**Vergleich mit der alten vollständigen Berechnung**

| Prüfung | Umfang | Ergebnis |
| --- | --- | --- |
| Bestände mit 100, 1.000, 10.000, 50.000 und 100.000 Runden, je vier Zusammensetzungen: 2 bis 400 Konten, nur Poker bis alle Spiele, Varianten, Abendprogramme, ausgeblendete Runden, gelöschte und zusammengeführte Konten, danach je 40 weitere Runden | 20 Bestände | Abzeichenwerte, Abzeichen, Ranglisten und Kontostatistik gleich |
| Zufällige Abfolgen aus neuen und doppelten Runden, Ausblenden, Zusammenführen, Übernehmen, Löschen, Zurückstellen der Uhr und Neustart, alte und neue Fassung im Gleichschritt | 16.000 Schritte, 487 MB geschriebene Dateien | alle Ansichten gleich, die Dateien Byte für Byte |
| Eingebaute Fehler in Index und Ablage | 18 | alle vom Test bemerkt |

Einziger gewollter Unterschied: Die interne Liste der Spiele eines Kontos ist jetzt nach Kennung geordnet. Kein Abzeichen und keine Ansicht hängt daran.

**Messungen** (zwei Kerne, Node 22, Mittelwert aus drei Läufen, 24 Konten, 70 % Poker, zwei bis sechs Personen je Runde)

| Gespeicherte Runden | Abzeichen je Person | Rundenende mit vier Personen | Start mit 24 Konten | Neuaufbau nach einem Eingriff | Speicher zusätzlich |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 0,24 → 0,02 ms | 3,0 → 2,1 ms | 28 → 10 ms | 0,3 → 0,8 ms | 0,2 MB |
| 1.000 | 1,6 → 0,04 ms | 10,6 → 4,2 ms | 56 → 23 ms | 2,8 → 3,3 ms | 1,3 MB |
| 10.000 | 17 → 0,06 ms | 95 → 15 ms | 429 → 86 ms | 24 → 30 ms | 11,5 MB |
| 50.000 | 94 → 0,09 ms | 567 → 55 ms | 2.647 → 331 ms | 107 → 192 ms | 56 MB |
| 100.000 | 108 → 0,08 ms | 563 → 56 ms | 5.039 → 639 ms | 201 → 330 ms | 57 MB |

- **Neuaufbau:** Vorher galt die Zeit für ein Konto, jetzt für alle zusammen. Nötig ist er nur beim ersten Lesen und nach Ausblenden, Zusammenführen oder Löschen.
- **100.000 Runden:** Die Ablage behält 50.000. Mit der ersten neuen Runde fallen die übrigen weg, danach gelten dieselben Zeiten wie bei 50.000.
- **Andere Räume:** Alles läuft im Hauptthread. Bei 50.000 Runden kam der 50-ms-Takt der Echtzeitspiele an jedem Rundenende bis zu 600 ms zu spät, jetzt höchstens 48. Bei 10.000 Runden waren es bis zu 147 ms, jetzt höchstens 17.
- **Was übrig bleibt:** Über 90 % des Rundenendes sind jetzt das Schreiben der ganzen Datei, 28 MB bei 50.000 Runden (QC-F-1086 behoben, soweit es ohne neues Speicherformat geht). Ein Anhängen neuer Runden wäre der nächste Schritt und braucht eine Entscheidung, weil Sicherung und Wiederherstellung davon abhängen.
- **Nebenwirkung:** Ranglisten und Profile lesen bei 50.000 Runden mindestens doppelt so schnell, weil die Runden jetzt in einer Map liegen.
- **Unverändert:** Voraussetzungen aller Abzeichen, Berechtigungen, Datenschutzschalter, Dateiformat und Sicherungen. Freigeschaltete Abzeichen stehen weiter beim Konto.
- **Neu und behoben (QC-F-1087):** Der Browser-Test zu Blackjack scheiterte in der CI von `a97d063` im ersten Versuch, weil zufällig ein Blackjack lag. Mit Startwert 3 lässt sich das immer nachstellen, er läuft jetzt mit Startwert 1.

## Lauf 29 – Meldungen des Servers auf Deutsch und Englisch (RF-12)

Sprechblasen, Zuglisten, Verlauf und Rundenende blieben in der englischen Oberfläche deutsch, sobald ein Name, eine Karte oder eine Zahl darin vorkam (QC-F-1052). Jetzt schickt der Server neben dem fertigen deutschen Satz dessen Vorlage mit den eingesetzten Werten, die Seite übersetzt die Vorlage. Aufbau, Regeln und der Weg für neue Meldungen: [languages.md](../languages.md#meldungen-des-servers).

**Bestand der Meldungen**, gelesen aus dem Quelltext aller Räume und der gemeinsamen Dienste

| Art | Zahl | Beispiel |
| --- | ---: | --- |
| Vorlagen mit eingesetzten Werten | 588 | „{0} stiehlt eine Karte von {1}“ |
| Feste Sätze | 323 | „Der Host setzt das Spiel fort“ |
| Übersetzbare Wörter im Quelltext | 159 | „U-Bahn“, „eine Siedlung“ |
| Mit allen Karten, Feldern, Phasen, Spielen und Varianten | 1.973 | „Pik Dame“, „Grün Ober“, „Rot 7“ |

Darin enthalten sind Karten, Farben, Würfe, Punkte, Einsätze, Gewinner, Rundenwechsel, Abbruch, Abstimmungen, Zeitüberschreitung, Abgänge und abgelehnte Aktionen. Gefunden hat der Scan mehr als der Befund nannte: Auch Ereigniskarten, Abrechnungen, das Nachtprotokoll von Werwolf, Begründungen einer Ablehnung und die Sprüche beim Anstupsen waren betroffen.

**Nachweise**

| Prüfung | Umfang | Ergebnis |
| --- | --- | --- |
| Jede gefundene Meldung mit Beispielwerten auf Deutsch und Englisch: alle Werte da, kein deutsches Wort übrig | 1.973 Texte | bestanden |
| Partien aller Spiele mit Bots im Dauertest: Satz und Vorlage gleich, Übersetzung vollständig, für Mitspieler und Zuschauer dieselbe, nach Speichern und Laden unverändert | 96 Spiele, 4.566 verschiedene Meldungen | bestanden |
| Einmalig breiter: alle Varianten und Hausregeln, 14 Startwerte | 318.116 Meldungen, 55.444 verschiedene | keine Auffälligkeit |
| Alter gegen neuen Stand, gleiche Startwerte, deutscher Wortlaut | je 210.129 Zeilen | 201.921 gleich, 8.208 gewollt anders (siehe unten) |
| Eingebaute Fehler: fehlende Fassung, Satz ohne `msg`, unmarkiertes Wort, neue Tabellenzeile, Text an `spoken` vorbei | 14 | alle bemerkt |
| Namen aus dem Wörterbuch, mit HTML, Platzhaltern, Sonderzeichen, 400 Zeichen; fehlende Werte, unbekannte und unlesbare Vorlagen, alte Einträge | `test/messages.test.js` | bestanden |
| Ein Tisch mit deutschem Gastgeber, englischem Gast und Zuschauer: Sprachwechsel mitten in der Partie, Neuladen, ganzer Verlauf, abgelehnte Aktion | `test/ui/messages.spec.js`, Desktop und Handy | bestanden |

- **Gewollt anders im Deutschen:** Kartennamen statt interner Kürzel, richtige Mehrzahl bei mehreren Gewinnern, „Werwölfe“ statt „Werwolfwölfe“ (QC-F-1088, 1089). Sieben weitere Zeilen stammen aus Zahlenreihe, dessen Punkte von der echten Zeit abhängen.
- **Nichts Neues verraten:** Die Vorlage muss genau den Satz ergeben, der schon in der Ansicht steht. Der Dauertest prüft das für jede Meldung jeder Ansicht.
- **Alte Seiten, alte Stände:** `text` ist unverändert vorhanden. Einträge ohne Vorlage erscheinen wie bisher, eine gespeicherte Vorlage gilt nur, wenn sie zum Satz daneben passt.
- **Kosten:** Eine Ansicht wächst im Mittel von 6,8 auf 8,3 KB und entsteht in 0,17 statt 0,15 ms. Das Wörterbuch ist 25 KB groß (komprimiert).
- **Weiter deutsch:** Namen und Beschreibungen der Abzeichen und die in [languages.md](../languages.md) genannten Texte.
- **CI von RF-11:** [Lauf 51330256995](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51330256995) auf `db4297a`, 3.34.46. Alle 21 Jobs im ersten Durchgang grün, 1.983 Browser-Tests (Desktop 925, Handy 854, Firefox 97, WebKit 107), kein Test brauchte einen zweiten Versuch. Das Image 3.34.46 ist veröffentlicht.
- **CI von RF-12, erster Stand:** [Lauf 51353897574](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51353897574) auf `a0c7fdb`, 3.35.0, 1.998 Browser-Tests (Desktop 930, Handy 858, Firefox 100, WebKit 110). 19 von 21 Jobs waren grün, darunter Schnelltest, Image, Node-Teile, Firefox und WebKit. Browser-Teil 4 und damit die Zusammenfassung scheiterten, in beiden Versuchen am neuen Browser-Test zum deutschen Blatt: Er verlangte, dass die zufällige erste Karte dort anders heißt, „Herz 9“ heißt aber in beiden Blättern gleich. Die Korrektur ist ein eigener Commit und ändert nur diesen Test.

## Lauf 30 – Gegenprüfung der Änderungen aus RF-01 bis RF-12 (RF-13)

Geprüft wurde, was sich zwischen `312a2f6` (3.34.33) und `e86453f` (3.35.0) tatsächlich geändert hat, nicht die Berichte darüber. Ein zweiter Agent las und verglich unabhängig in eigenen Kopien, ohne etwas zu ändern. Seine Befunde sind einzeln nachgestellt, bevor sie hier stehen. Daneben liefen eigene Suchläufe.

**Behoben in 3.35.1**

| Befund | Was man davon merkte | Seit | Nachweis: mit altem Code rot, jetzt grün |
| --- | --- | --- | --- |
| QC-F-1093 | Schwimmen und Würfelpoker: Nach der ersten Runde mit Verlierer liegt eine rötliche Fläche über dem Tisch und verdeckt die Knöpfe zum Würfeln, Tauschen und Schieben | mindestens 3.14.0 | `test/ui/lost-round.spec.js`, Wächter in `test/css-architecture.test.js` |
| QC-F-1098 | Poker und Omaha: Die eigene Restzeit wird zu „–“, sobald man einen Einsatz auswählt | 3.34.37 (RF-03) | `test/ui/poker-layout.spec.js` |
| QC-F-1099 | Monopoly und Monopoly Deal: Ein offener Dialog bleibt nach „Zurück“ mit toten Knöpfen über der Startseite stehen | 3.34.37 (RF-03) | `test/ui/view-lifecycle.spec.js` |
| QC-F-1100 | Dreifach-Kniffel: Steht jemand auf, zeichnet das Punkteblatt bei niemandem mehr weiter | vor der Reihe | `test/release-language.test.js` |
| QC-F-1094 | Scheitert ein Computerzug in einer gemeinsamen Phase, entscheidet der Ersatz auch für die Menschen (Hearts, Schatzinsel, 6 nimmt!, Exploding-Deck, Städtehandel) | vor der Reihe | `test/bot-strategy.test.js` |
| QC-F-1095 | 19 Spiele ohne Ersatzzug wiederholen einen gescheiterten Computerzug endlos, statt es dem Host zu sagen | vor der Reihe | `test/bot-strategy.test.js` |
| QC-F-1101 | Fabrik: Ein gültiger Stand wird abgelehnt, solange ein voll belieferter Auftrag wieder aktiv ist | 3.34.45 (RF-10) | `test/idle-validation.test.js` |
| QC-F-1102 | Tickendes Paket auf Englisch: Es fehlt, wer das Paket hat | 3.34.34 (RF-01) | `test/i18n.test.js`, prüft alle 770 Textvorlagen der Seite |
| QC-F-1092, 1096, 1097 | Fünf Tests waren nur manchmal rot: Sie hingen am zufälligen Blatt, an der laufenden Partie oder an der Startzeit eines Prozesses | – | je mit absichtlich ungünstigem Zustand bzw. unter Last wiederholt |

Vier dieser Fehler stammen aus der Reihe selbst (QC-F-1098, 1099, 1101, 1102).

**Behoben in 3.35.2.** Alle bis auf den Hinweis bei QC-F-1104 gab es schon vor der Reihe, mindestens seit 3.14.0.

| Befund | Was man davon merkte | Nachweis: mit altem Code rot, jetzt grün |
| --- | --- | --- |
| QC-F-1104 | Auf Englisch standen feste Begründungen weiter auf Deutsch da, etwa „Gerade läuft keine Runde“. RF-12 hatte nur Sätze mit eingesetzten Werten erfasst, das Änderungsprotokoll von 3.35.0 versprach mehr | `test/messages.test.js` verlangt jetzt auch dafür jede Fassung (633 neue), `test/ui/messages.spec.js` |
| QC-F-1105 | Poker und Omaha: Nach einem Sprachwechsel heißt jedes offene Fenster „Verlauf“ | `test/ui/poker-layout.spec.js` |
| QC-F-1106 | Echtzeitspiele: Die Überschrift der Arena bleibt bis zur nächsten Runde in der alten Sprache | `test/ui/realtime.spec.js` |
| QC-F-1107 | Ein Mausklick geht verloren, wenn zwischen Drücken und Loslassen ein neuer Stand ankommt. Das betraf Tisch, Tischliste und Anwesenheit. Ein Fingertipp trifft den neuen Knopf | `test/ui/view-lifecycle.spec.js` |
| QC-F-1108 | Die Bestenliste am Tisch geht nach dem Schließen von selbst wieder auf, wenn die Antwort erst danach kommt. Nach zwei schnellen Auswahlen kann die ältere stehen bleiben | `test/ui/ranked-board.spec.js` |
| QC-F-1109 | Durak bleibt stehen, wenn jemand geht, nachdem der Angreifer seine letzte Karte gelegt hat | `test/paeckchen4.test.js` |
| QC-F-1110 | Schwimmen nimmt von einer veränderten Seite einen halben Kartenplatz an. Eine Karte verschwindet, und niemand am Tisch bekommt mehr einen Stand | `test/schwimmen.test.js` |
| QC-F-1111 | Spiel des Lebens und Monopoly nehmen eingebaute Namen wie `toString` als Weg oder Figur an. Beim Spiel des Lebens ist der Tisch danach ebenso unbrauchbar | `test/spiel-des-lebens.test.js`, `test/monopoly-variants.test.js` |
| QC-F-1112 | Unsere Prüfung auf hängende Runden konnte bei rundenbasierten Spielen nichts bemerken: Der Helfer hielt `next()` für den Klick auf „Weiter“, dort schaltet es aber den Zug weiter | Ein eingebauter Hänger bei 6 nimmt!: Der alte Helfer bemerkt ihn nicht, der neue schon |
| QC-F-1113 | Kein dauerhafter Test störte laufende Runden in allen Spielen | `test/room-disturbances.test.js`, siehe unten |
| QC-F-1114 | Die Prüfung vor dem Aufspielen meldet manchmal fälschlich, in der Sicherung fehlten Spieldaten oder `secret.key` (5 von 300 bei 66 Dateien). Der Test dazu war unter Last ab und zu rot | `test/release-check.test.js` verbietet die Ursache „\| grep -q“ in allen Skripten |
| QC-F-1115 | Der Browser-Test zu Malen & Raten scheiterte unter Last ab und zu, weil die Seite beim Spielwechsel vor der Bestätigung neu lädt | `switchGame` in `test/ui/table.js`, jetzt in allen fünf Fällen |

**Behoben in 3.35.3**

| Befund | Was man davon merkte | Nachweis: mit altem Code rot, jetzt grün |
| --- | --- | --- |
| QC-F-1084 | In 18 Spielen blieb ein Klick wirkungslos, wenn direkt davor einer auf den noch gesperrten Knopf ging. Daran scheiterte in der CI zweimal der Handy-Test der Schatzinsel | `test/ui/view-lifecycle.spec.js`, `test/client-shared-helpers.test.js` |
| QC-F-1117 | Auf Englisch blieb die Begründung einer Absage deutsch, wo sie stehen bleibt: in der Leiste unter dem Tisch, beim Eröffnen und beim Beitreten. Übersetzt war bisher nur der kurze Hinweis | `test/ui/messages.spec.js`, `test/card-interaction.test.js`, Wächter in `test/client-shared-helpers.test.js` |
| QC-F-264, 1118 | Tastatur: In 21 Spielen war nach der Auswahl eines Würfels, Felds oder Einsatzes der Fokus weg, und man begann wieder oben auf der Seite | `test/ui/keyboard-controls.spec.js` |
| QC-F-1120 | Reversi und Dame: Am Handy waren alle Reihen höher, in denen man etwas antippen konnte. Felder und Steine waren dort länglich (39×61 statt 45×45 Pixel), bei Dame auch am Rechner. Das gab es schon in 3.34.33 | `test/ui/board-cells.spec.js` |
| QC-F-1121 | Kaum lesbar, schon in 3.34.33: der Kasten mit der Aufgabe in Würfeljagd, Würfel-Auktion und Bildunterschrift (dunkle Schrift auf dunklem Grund), bei Nonogramm der Link zurück und die Einstellungen, beim Schach die Buchstaben und Zahlen am Brettrand auf dunklen Feldern | `faintText` in `test/ui/text-checks.js` misst jetzt den Kontrast in jedem Spiel und in den neun Einzelspielen der Sammlung, Wächter in `test/css-architecture.test.js` |
| QC-F-1124 | Am Handy verdeckte das Schild „Nicht gewertet …“ bei Poker und Omaha den obersten Mitspieler mit Bild und Namen und beim Schach eine Uhr, die andere lag unter dem Hilfe-Knopf. Auch das gab es schon vor der Reihe. Am Handy steht jetzt nur noch „Nicht gewertet“ da, der ganze Satz unter „Stand“ | `test/ui/ranked-note.spec.js` |
| QC-F-1122 | UNO, Skip-Bo und Phase 10: Nach dem Ende einer Runde stand „? ist dran“ über der Hand | `test/ui/card-ux.spec.js` |
| QC-F-1123 | Auf Englisch standen einzelne Wörter deutsch da, obwohl es die Übersetzung gibt: Punktename und Farben, Karten bei Monopoly Deal, Felder beim Spiel des Lebens, Einstellungen, Chancen und Verlauf beim Poker, Malfarben und einiges im Host-Menü | `untranslated` in `test/ui/text-checks.js` prüft jetzt jedes Spiel am Tisch und in allen vier Leisten |
| QC-F-1116 | Nur der Test: Beim Szenentest von Werwolf war die Runde ab und zu vorbei, bevor der Zuschauer da war | Mit den neuen Einstellungen 0 von 7.000 Partien, vorher 131 von 5.500 |
| QC-F-1119 | Nur der Test: Die lange Freigabeprüfung aller Spiele, die nicht in der CI läuft, erwartete bei Meme-Duell Computerspieler | Alle 96 Spiele und 12 Einzelspiele laufen im Browser bis zum Ende, siehe unten |

**Behoben in 3.35.4**

| Befund | Was man davon merkte | Nachweis: mit altem Code rot, jetzt grün |
| --- | --- | --- |
| QC-F-1125 | Wer eine Karte schnell mit der Maus zog, sah das Ergebnis bis zu einer halben Sekunde zu spät. Eigener Fehler aus 3.35.2 (QC-F-1107): Die Seite hält neue Stände fest, solange die Maustaste gedrückt ist, und beim Ziehen meldet der Browser das Loslassen nur mit `dragend`. Gemessen: losgelassen nach 261 ms, neuer Stand da nach 346 ms, gezeichnet erst nach 501 ms. In der CI von 3.35.3 brauchte deshalb ein UNO-Test einen zweiten Versuch | `test/ui/card-ux-actions.spec.js` |

**Wie es zu QC-F-1084 kam.** In der CI von 3.35.1 scheiterte der Test erneut, und seine neue Meldung zeigte: Die drei Felder waren gewählt, das Bestätigen kam nie an, und es gab keinen Fehler. Damit ließ sich die Ursache nachstellen:

1. Genau beim Tippen kommt ein neuer Stand, weil ein Bot fertig ist, und der Knopf wird ausgetauscht.
2. Playwright verwirft diesen Tipp und tippt sofort noch einmal.
3. Der Browser zählt beide zusammen und meldet einen Doppeltipp. Das Spiel ignorierte jeden zweiten Klick eines Doppelklicks, also auch diesen.

`repeatedClick` in `core.js` verlangt jetzt, dass die Seite den ersten Klick an derselben Stelle wirklich gesehen hat. Ein echter Doppelklick zieht weiter nur einmal.

**Belassene Befunde.** Alle 172 Begründungen sind noch einmal gelesen, gezielt dort, wo die Priorität hoch war, sie auf einer Annahme beruhten oder sich die Dateien geändert hatten.

- **Wieder geöffnet:** QC-F-264. Die Begründung, Backgammon setze den Fokus eben nicht zurück, beschrieb den Fehler und nicht seine Harmlosigkeit.
- **Nachgemessen (QC-F-122, 205, 724, 732):** Eine Ansicht kostet 0,17 ms (Spielhalle), 0,34 ms (Studio), 0,07 ms (Monopoly) und 0,15 ms (Städtehandel). Die Begründungen gelten weiter.
- **Nachvollzogen (QC-F-231):** In der letzten Runde von Zehntausend sind die Offenen immer die nächsten in der Reihe. Ein Ausstieg kann deshalb niemandem einen zweiten Zug geben.
- **Bestätigt (QC-F-715):** Ansehen verändert keinen Idle-Spielstand, siehe unten.
- **Ohne Sicherheitsbefund (QC-F-400, 438, 587):** Ein Name, der wie HTML aussieht, bleibt in allen 96 Spielen Text, am Tisch und in jeder Leiste, auf Deutsch und Englisch.
- **Grenzwerte für die Bildrate (QC-F-906, 935, 967):** Auch in acht weiteren vollen CI-Läufen nicht gerissen.

**Woher die Sicherheit kommt**

| Prüfung | Umfang | Ergebnis |
| --- | --- | --- |
| Frühere Fehler wieder eingebaut, darunter QC-F-1055, 1056, 1059, 1060, 1073 und 1074, Fold beim Poker, Monopoly Deal nach einem Abgang, liegen gebliebene Zuhörer, Zeichenschleife und Wintereffekte, fünf Idle-Fehler | 16 | alle von dauerhaften Tests bemerkt |
| CSS-Prüfung ohne gebaute 3D-Engine (QC-F-1076) | 1 | besteht auch in frischer Kopie |
| Erste Suche mit zufälligen Störungen in allen Spielen und Varianten: doppelte und veraltete Züge, Abgänge, Aufstehen, offline, Hostwechsel, Pause, Abbruch, abgelaufene Zeit, kaputte Eingaben | 237.485 Schritte | ohne Befund. Sie war zu grob: Die gezielte Suche danach fand QC-F-1109 bis 1111 |
| Gezielte Suche: Vor einem echten Zug kommt derselbe Zug mit genau einer falschen Angabe | 56.285 falsche Angaben | QC-F-1110 und 1111, danach keine mehr |
| Der dauerhafte Störungstest mit anderen Startwerten, nach den Korrekturen: 96 Spiele, 115 Varianten, 26 Startwerte | 717.600 Schritte | ohne Befund. Eine Absage verändert in keinem Spiel etwas, und jede Runde geht weiter |
| Sieben absichtlich eingebaute Fehler: hängender Zug, liegen gebliebene Uhren, stehen gebliebenes Aufdecken, Tisch ohne Host, kaputte Zuschaueransicht, halb ausgeführte Aktion, NaN in der Ansicht | 7 | alle vom Störungstest bemerkt |
| Ansehen verändert keinen Idle-Spielstand (QC-F-715, abgelehnter Befund) | 399 eingefrorene Stände der drei Durchläufe | bestätigt |
| Ungetestete Varianten: aufgezeichnet, welche Runden die Tests starten und beenden | 113 Varianten außer Poker und Omaha, die eigene Tests haben | jede wird beendet. Phase 10 kurz und Monopoly Deal kurz bisher nur mit gestelltem Ende, der Störungstest spielt sie ganz |
| Wettläufe nach dem Warten auf eine Antwort (`require-atomic-updates`) | 28 Treffer gelesen | alle geschützt. Der echte Fall QC-F-1108 fiel beim Lesen auf |
| Dauerlauf des Servers: je Durchgang 96 Tische geöffnet, 70 davon angespielt, verlassen und geschlossen | 9 Durchgänge | Speicher nach dem Aufräumen 75,9 bis 77,7 MB, zuletzt unter 0,2 MB Zuwachs je Durchgang, kein Timer übrig, gleich viele Zuhörer |
| Statische Suche nach Tests ohne Wirkung: ohne Prüfung, Prüfung ohne `await` oder ohne Vergleich, Vergleich mit sich selbst, `assert.rejects` ohne `await` | alle Testdateien | keine Fundstelle |
| Verschluckte Ausnahmen in Tests | alle Testdateien | jede Stelle ist begründet oder wird danach geprüft; Browser-Fehler nehmen nur zwei Tests gezielt aus |

**Was der zweite Agent verglich**, alter gegen neuen Stand mit gleichem Zufall, gleicher Uhr und gleichen Eingaben. Abweichungen gab es nur bei den Fehlern oben und bei gewollten Änderungen.

- Alle 96 Spiele: 571 Partien mit 76.470 Schritten, dazu 238 gespeicherte Räume des alten Stands weitergespielt
- Poker: 266.240 Vergleiche. Bestenliste, Ränge und Abzeichen: 113.549 Vergleiche
- Idle-Spiele: 134.050 Stände, keiner fälschlich abgelehnt, 8.135 Übernahmen alter Fabrikstände
- Seite: rund 22.500 Ansichten, Sprachwechsel und Verbindungsabbrüche. Beim Parken eines Tisches bleiben 34 Zuhörer und kein Takt, vor der Reihe waren es 925 und 97
- 13 absichtlich eingebaute Fehler hat er alle gefunden

Nicht geprüft hat er das Aussehen nach den Stiländerungen, 3D, hörbaren Ton, die Qualität der Übersetzungen, Discord und den Container. 204 alte Testdateien gegen den neuen Code laufen zu lassen, hat eine automatische Sicherheitsprüfung angehalten. Das blieb deshalb offen.

**Die lange Freigabeprüfung** (`RELEASE_AUDIT=1`) spielt jedes Spiel bis zum Ende, liest dabei die Regeln, wechselt die Sprache, pausiert, verbindet neu und misst am Handy jeden Knopf. Sie läuft nur auf Wunsch und lief für 3.35.3 zum ersten Mal seit der Reihe.

- Rechner: 107 von 108 im ersten Lauf, Handy: 105 von 108. Am Rechner fehlte Meme-Duell (QC-F-1119), am Handy fielen Reversi und Dame durch die länglichen Felder auf (QC-F-1120). Nach den Korrekturen liefen diese drei, Poker, Omaha, Schach, Monopoly Deal und Spiel des Lebens noch einmal.
- Am Handy verlangt die Prüfung für jeden Knopf 44 Pixel. Darunter bleiben drei Bretter: Reversi (39), Dame (41) und Schiffe (31), weil acht oder zehn Felder nebeneinander passen müssen. Diese drei gelten in dieser Prüfung deshalb weiter als nicht bestanden.
- Beim Durchsehen der Bilder fielen QC-F-1121 und QC-F-1124 auf. Danach liefen drei Suchen über alle 96 Spiele: schwacher Kontrast, ungleiche Felder und was das Schild verdeckt.
- Die Layoutprüfung aller Oberflächen (`B24_AUDIT=1`) lief ebenfalls: Startseite, 96 Spiele, 13 Einzelspiele und die Idle-Spiele in 16 Fenstergrößen von 320×568 bis 5120×1440. In 3.664 Messungen am Rechner und ebenso vielen mit Handy-Bedienung ragte nichts über den Rand, war nichts Bedienbares abgeschnitten oder überdeckt.
- Verdeckt bleiben je nach Fenster Überschriften, die nur schmücken, etwa bei Monopoly, Spiel des Lebens und einigen Echtzeitspielen, und auf dem Plan von Scotland Yard die Nummern zweier Stationen. Antippen kann man sie trotzdem.

- **Ein Test bleibt ungeklärt:** Der Kniffel-Test für 13 Bildschirmgrößen brauchte in Lauf 51116807248 90 statt 9 Sekunden (QC-F-1103). In 16 anderen vollständigen Läufen waren es 6 bis 9. Lokal bestand er 34-mal ohne Ausreißer, 20-mal davon auf dem damaligen Stand. Ohne nachgestellte Ursache gibt es keine Korrektur.
- **Beobachtung ohne Korrektur:** Steigt beim Mogeln zu dritt jemand aus, kommen zwei Computer oft nicht zum Ende (26 von 40 Partien nach 30.000 Zügen). Beide kennen dann alle Karten. Das Spiel ist ab drei Personen gedacht, der Host kann abbrechen.
- **Störungstest:** `test/room-disturbances.test.js` spielt jede Variante mit 160 Störungen und danach zu Ende. Er gehört zu den Langläufern (`SLOW` in `scripts/test-fast.mjs`) und läuft in jeder vollen CI.
- **CI von 3.35.1:** [Lauf 51442675456](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51442675456) auf `d006699`. Alle 21 Jobs im ersten Durchgang grün, 2.958 Node-Tests, 1.999 Browser-Tests (Desktop 930, Handy 859, Firefox 100, WebKit 110). Der Schatzinsel-Test am Handy brauchte einen zweiten Versuch (QC-F-1084).
- **CI von 3.35.2:** [Lauf 51461538364](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51461538364) auf `3c75856`. Alle 21 Jobs im ersten Durchgang grün, 3.058 Node-Tests, 2.009 Browser-Tests (Desktop 935, Handy 864, Firefox 100, WebKit 110). Nur der Szenentest von Werwolf brauchte einen zweiten Versuch (QC-F-1116).
- **CI von 3.35.3:** [Lauf 51545100672](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51545100672) auf `50f7992`. Alle 21 Jobs im ersten Durchgang grün, 3.062 Node-Tests, 2.030 Browser-Tests (Desktop 944, Handy 872, Firefox 102, WebKit 112), 588 übersprungen. Ein UNO-Test brauchte einen zweiten Versuch (QC-F-1125).
- **Berichtigung der Browser-Zahlen:** Die Angaben in den Läufen 28 und 29 und bisher auch hier zählten die sechs Rauchtests aus dem Bau-Job doppelt und wiederholte Versuche mit. Der Eintrag zu 3.35.1 nannte 2.006 Tests ohne zweiten Versuch, das war falsch. Verschiedene Tests waren es 1.975 (Ausgangsstand und RF-09), 1.977 (RF-10 und RF-11), 1.989 (RF-12), 1.999 (3.35.1), 2.009 (3.35.2) und 2.030 (3.35.3).
- **Rot im ersten Versuch:** In den acht vollen Läufen von RF-09 bis 3.35.3 geschah das elfmal in Browser-Tests, zweimal davon auch im zweiten Versuch. Jeder Fall ist geklärt und behoben (QC-F-1084, 1087, 1092, 1093, 1096, 1116, 1125).
- **CI von RF-12:** [Lauf 51361106075](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51361106075) auf `e86453f`, 3.35.0. Alle 21 Jobs grün, 1.989 Browser-Tests, kein Test brauchte einen zweiten Versuch.

## Lauf 31 – Lange Prüfungen einmal pro Woche (RF-14)

Drei lange Prüfungen liefen nur, wenn jemand sie startete: jedes Spiel bis zum Ende, jedes Einzelspiel bis zum Ende, jede Oberfläche in 16 Fenstergrößen. In Lauf 30 kamen dabei drei Anzeigefehler und ein veralteter Test heraus. Jetzt laufen sie sonntags von selbst und jederzeit von Hand. Ablauf, Auswertung und Kosten: [langzeit-qa.md](../langzeit-qa.md).

| Befund | Was man davon merkte | Nachweis |
| --- | --- | --- |
| QC-F-1126 | Die langen Prüfungen liefen nur auf Wunsch | `test/long-qa.test.js`: Wer eine weitere Prüfung nur auf Wunsch laufen lässt, muss sie dort eintragen |
| QC-F-1127 | Der Bericht des nächtlichen Volllaufs war unvollständig: Die vier Node-Teile haben gleichnamige Dateien und überschrieben sich beim Zusammenführen. Übrig blieb eine | derselbe Test verbietet das Zusammenlegen in einen Ordner. Die Zusammenfassung steht jetzt auch im Protokoll |
| QC-F-1128 | Die Prüfung der 16 Fenstergrößen maß nur und verlangte nichts. Abgeschnittenes oder Verdecktes stand in einer Datei, der Test war trotzdem grün | `layoutProblems` in `test/ui/long-audit.js`. Gilt auch für den Ausschnitt, der nachts in Firefox und WebKit läuft. Gemessen wird erst, wenn ein Dialog eingefahren ist (`resize`), sonst war der Test am Handy ab und zu rot |
| QC-F-1129 | UNO No Mercy: Geht jemand, nachdem andere mit 25 Karten ausgeschieden sind, läuft die Runde mit einem einzigen Spieler weiter, oder ein Ausgeschiedener ist dran | `test/uno-variants.test.js`, mit altem Code rot |

- **Wie QC-F-1129 auffiel:** Der Störungstest hat im Volllauf einen festen Startwert. Mit `DISTURB_RUNS` und `DISTURB_SEED` laufen jetzt mehr Abläufe mit anderem Zufall. Schon der erste Versuch mit 25 je Variante fand den Fehler. Nach der Korrektur blieben 60 je Variante mit neuen Startwerten ohne Befund, das sind 1,1 Millionen Schritte.
- **Rechte:** Der Ablauf darf nur lesen, bekommt keine Zugangsdaten, baut kein Image. Der normale Push bleibt so lang wie vorher.
- **Bekannt rot:** Reversi, Dame und Schiffe verfehlen am Handy die 44 Pixel je Feld, siehe Lauf 30. Darüber entscheidet RF-17.
- **Kniffel-Test (QC-F-1103), weiter offen.** Neu ausgewertet ist das Protokoll des Jobs:
  - Er lief auf dem langsamsten Rechner aller Vergleichsläufe. Von 158 Tests dieses Jobs brauchten 102 länger als in jedem von elf anderen Läufen, im Mittel dauerte jeder 22 % länger als üblich.
  - Der Abbruch traf eine Abfrage, auf die der Browser nie antwortete. Der zweite Versuch brauchte 11,6 Sekunden, sonst sind es 6,0 bis 9,5.
  - Lokal verlängert Last ihn nur gleichmäßig: 6 Sekunden ohne, 12 bis 14 mit sechs Dauerschleifen auf zwei Kernen. Kein Abschnitt fällt heraus.
  - Das spricht für den Rechner, beweist es aber nicht. Beim nächsten Mal steht im Protokoll, wie viel Rechenzeit der Rechner an andere abgeben musste, wie lange er stand und welche Fenstergröße hing.
- **Berichtigung zu Lauf 30:** Der geplante Nachtlauf [51549222533](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51549222533) auf `50f7992` (3.35.3) war rot. „UNO desktop drag submits“ scheiterte in beiden Versuchen (QC-F-1125), alles andere bestand. Behoben ist das seit 3.35.4, im Bericht zu Lauf 30 fehlte er.
- **CI von 3.35.4:** [Lauf 51555579779](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51555579779) auf `84998e8`. Alle 21 Jobs im ersten Durchgang grün, 3.062 Node-Tests, 2.031 Browser-Tests (Desktop 945, Handy 872, Firefox 102, WebKit 112), 591 übersprungen, kein zweiter Versuch.

## Lauf 32 – Spielstabilität, Bots und verspätete Antworten (RF-15)

**Mogeln zu zweit (QC-F-1131).** Mit festem Startwert nachgestellt: Bleiben nach einem Abgang zwei Computer übrig, enden 12 von 40 Partien. Die anderen drehen sich im Kreis:

1. Zu zweit weiß jeder, was der andere hat. Wer keine passende Karte hat, muss lügen, und der andere hält alle vier.
2. Beide Computer deckten jede sichere Lüge sofort auf. Der Lügner nahm dabei die vier Karten auf, die der andere gerade ehrlich gelegt hatte, und war mit genau dem Wert dran, den er selbst vollständig hatte.
3. So wechselten Vierer hin und her. In allen 28 endlosen Partien stand nach 91 oder 182 Ansagen genau dieselbe Lage wieder da. Zufälliges Zweifeln reichte nicht, um daraus auszubrechen.

Zu zweit wartet der Computer jetzt mit dem Aufdecken, bis 20 Karten daliegen oder der andere höchstens zwei hat. Regeln, Siegbedingung und Ansichten sind unverändert, er benutzt nur, was sein Platz sehen darf.

| Vergleich, je 2.000 Partien | vorher | nachher |
| --- | --- | --- |
| Zwei Computer, höchstens 4 / 3 / 2 / 1 Karten pro Zug: zu Ende gespielt (vorher je 100 Partien, Grenze 30.000 Züge) | 31 / 31 / 19 / 5 % | alle |
| Züge im Median | – | 51 / 66 / 111 / 299 |
| Siege des ersten Platzes | – | 50 / 53 / 50 / 49 % |
| Gegen den alten Computer (Grenze 3.000 Züge) | 281 : 281, 1.438 offen | 1.089 : 891, 20 offen |
| Gegen jemanden, der ehrlich spielt und nur sicher zweifelt | 41 : 310, 1.649 offen | 1.151 : 802, 47 offen |
| Gegen jemanden, der oft zweifelt | 120 : 45, 1.835 offen | 1.836 : 152, 12 offen |
| Gegen jemanden, der oft blufft | 19 : 49, 1.932 offen | 1.650 : 326, 24 offen |
| Drei bis acht Plätze, jede Kartengrenze, gleicher Startwert | – | 2.400 von 2.400 Partien Zug für Zug gleich |

Verworfen sind drei andere Wege: sichere Lügen zufällig laufen lassen (erst ab 30 % endet jede Partie, im Median nach 788 Zügen), echte Karten zurückhalten und andere unterschieben (endet immer, verliert aber fast jede Partie gegen ehrliche Spieler) und mehr Karten auf einmal lügen (endet seltener).

**Adminseite (QC-F-1132 bis 1134).** Je Ansicht zählt nur noch die letzte Abfrage. Dabei fielen zwei ernstere Fehler auf: Beim Zusammenführen galt die Auswahl nach dem Vergleich, nicht die verglichene, und „Alle Treffer auswählen“ nahm Eingaben, die noch niemand abgeschickt hatte.

**Verspätete, verlorene und doppelte Nachrichten.** Der Server ist mit dem Störungstest geprüft, die Seite mit einer Leitung, die der Test steuert (`test/ui/bad-line.js`): Er verzögert Nachrichten, lässt gezielt eine Anfrage oder nur ihre Antwort verloren gehen und reißt die Verbindung ab.

| Befund | Was man davon merkte |
| --- | --- |
| QC-F-1135 | Antwort verloren: leere Seite nach dem Öffnen eines Links, „Abgegeben“ in vier Spielen, obwohl nichts ankam |
| QC-F-1136 | Weiter gedrückt während eines Abrisses: Platz weg, nach etwa 140 Eingaben verbindet sich die Seite nie wieder |
| QC-F-1137 | Schnell zurück: Die späte Antwort holt einen doch an den Tisch |
| QC-F-1138 | Doppelklick auf „Tisch erstellen“: zwei Tische |
| QC-F-1141 | Echtzeitspiele: Nach dem Neuladen in der Pause steht nur „Arena bereit“ da statt des Spielstands |
| QC-F-1130 | UNO No Mercy: Ein abgelehntes Ziehen verändert trotzdem etwas. Fund des ersten Langzeitlaufs |

- **Alle Tests dazu sind mit altem Code rot:** alle neun Verbindungstests, alle sechs Admin-Tests, beide Mogeln-Tests und der Arena-Test.
- **Störungstest:** 150 Abläufe je Variante mit neuem Zufall, 2,8 Millionen Schritte, ohne weiteren Befund. Er verlangt jetzt auch, dass jede Runde endet (QC-F-1140).
- **Endlose Runden in anderen Spielen:** gezielt gesucht in 108 Varianten mit je 20 und in 26 Spielen mit je 150 Abgängen. Am längsten braucht Gebietskampf, höchstens 17.399 Schritte in 1.500 Partien. Mogeln war der einzige Fall.
- **Computerzüge nach dem Ende einer Runde:** `createBotRunner` prüft Raum, Pause und Reihenfolge erst beim Zug selbst. Antworten des Rechenprozesses gelten nur für genau den Stand, für den sie berechnet sind.
- **Jedes Spiel bei schlechter Verbindung:** Ein neuer Langzeittest (`test/ui/bad-connection.spec.js`) lässt in allen 96 Spielen jemanden neun Sekunden lang wild klicken und tippen, die Sprache wechseln und zur Startseite und zurück gehen. Nachrichten kommen dabei bis zu 350 ms zu spät, und die Verbindung reißt ab. Danach muss die Seite dasselbe zeigen wie frisch geladen, am Computer und am Handy. Er fand QC-F-1141, sonst nichts. Er läuft ab jetzt jede Woche mit.
- **Ein falscher Alarm (QC-F-1139):** Beim Poker hielt die Suche nach verratenen Karten die Beschriftung „3D“ für die Karo Drei.
- **Die volle CI von 3.35.6 war rot:** [Lauf 51607760626](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51607760626) auf `3bbc518`. 13 Tests in 9 Dateien parken den Platz und holen ihn mit `returnToRoom()` zurück, ohne die Adresse zu ändern. Der neue Vergleich aus QC-F-1137 hielt das für „inzwischen woanders“ (QC-F-1142). Im Betrieb kommt dieser Fall nicht vor. 3.35.7 vergleicht mit der Adresse beim Aufruf, die Tests blieben unverändert. Dabei fielen drei Tests der Themenwelten auf, die unter Last zu früh messen (QC-F-1143). Lehre: Vor dem Push laufen jetzt alle Browser-Tests, die eine geänderte Funktion beim Namen nennen.
- **Erster Langzeitlauf:** [Lauf 51581167407](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51581167407) auf `ee499e0` (3.35.5), 18 Minuten. 540 Prüfungen, davon 444 im Browser, kein zweiter Versuch, nichts übersprungen. Rot waren Reversi, Dame und Schiffe am Handy (bekannt) und die Störungen bei UNO No Mercy (QC-F-1130). Der Start von Hand mit zwei ausgewählten Spielen ist ebenfalls geprüft ([Lauf 51584846427](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51584846427)).
- **CI von 3.35.5:** [Lauf 51581167412](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51581167412) auf `ee499e0`. Alle 21 Jobs im ersten Durchgang grün, 3.070 Node-Tests, 2.031 Browser-Tests (Desktop 945, Handy 872, Firefox 102, WebKit 112), 591 übersprungen. Ein Poker-Test brauchte einen zweiten Versuch (QC-F-1139).

- **CI von 3.35.7:** [Lauf 51618104204](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51618104204) auf `6b84050`. Alle 21 Jobs grün, 32 Minuten, 3.075 Node-Tests, 2.063 Browser-Tests (Desktop 961, Handy 888, Firefox 102, WebKit 112), 783 übersprungen, kein zweiter Versuch.

## Lauf 33 – Speichern der Bestenliste (RF-16)

**Ausgangslage, gemessen mit 3.35.7.** Runden erfunden, im Schnitt vier Personen, zwei Kerne:

| Gespeicherte Runden | 100 | 1.000 | 10.000 | 50.000 |
| --- | --- | --- | --- | --- |
| Datei | 0,1 MB | 0,8 MB | 6,8 MB | 29,4 MB |
| Speichern am Rundenende | 0,4 ms | 2,5 ms | 10 ms | 35 ms |
| davon Schreiben, der Rest ist Zusammensetzen | 0,2 ms | 0,7 ms | 3,7 ms | 16 ms |
| Erstes Speichern nach dem Start | 1 ms | 5 ms | 34 ms | 138 ms |
| Laden beim Start | 0,6 ms | 4 ms | 34 ms | 286 ms |

Die Datei wird nicht eigens auf die Festplatte gesichert (`fsync`), das entscheidet das Betriebssystem. Sie wächst höchstens bis 50.000 Runden.

**Umgesetzt** ist ein Journal, das nur mit `LEADERBOARD_JOURNAL=on` gilt. Aufbau, Fehlerfälle, Rückweg und der Vergleich beider Wege stehen in [bestenliste.md](../bestenliste.md#journal-nur-anhängen-statt-alles-schreiben).

| Prüfung | Ergebnis |
| --- | --- |
| Zufällige Abfolgen von Runden, Ausblenden, Zusammenführen, Übernehmen, Löschen, Neustart, Absturz und Umschalten | Nach jedem von 1.500 Ereignissen dieselbe Datei wie beim bisherigen Weg, Zeichen für Zeichen |
| Der Prozess stirbt bei jedem einzelnen Schreibschritt, der gar nicht, halb oder ganz wirkt | Alles Bestätigte ist da, die laufende Runde ganz oder gar nicht. Danach geht es zum selben Ende weiter |
| Jeder Schreibschritt scheitert einmal oder dreimal (Platte voll, Lesefehler), der Server läuft weiter | Am Ende derselbe Stand, nichts doppelt |
| Letzte Zeile an jeder möglichen Stelle abgeschnitten, Zeilen wiederholt, vertauscht, beschädigt | Es gelten genau die vollständigen Zeilen, Schäden werden gemeldet und aufgehoben |
| Echte Prozesse, hart beendet | 400 Abbrüche, 10.578 Runden, keine bestätigte fehlt, keine doppelt |
| Echte volle Festplatte (3 MB), fünfmal voll und wieder frei | 1.400 Runden, danach dieselbe Datei wie beim bisherigen Weg |
| Sicherung mit `tar`, während alle 4 ms eine Runde endet | 300 von 300 Archiven ergeben einen Stand, den es gab |
| Wechsel mit der echten Version 3.35.4, regulär beendet | 15.000 Ereignisse, 1.224 Wechsel in alle Richtungen, jede Datei Zeichen für Zeichen gleich |
| Wechsel mit 3.35.4 nach einem Absturz, ohne Vorbereitung | 1.567 Abstürze, am Ende jede Runde genau einmal, Zähler und Abzeichenstand gleich |
| Alle Node-Tests mit eingeschaltetem Journal | grün |
| 22 absichtlich eingebaute Fehler im neuen Code | jeder macht mindestens einen Test rot. Zwei fielen erst durch, die Tests dazu sind ergänzt |

- **Befund nebenbei (QC-F-1144):** Auf einer vollen Festplatte blieb die halbe Zwischendatei liegen und nahm kleineren Dateien den Platz. Das betraf alle Datendateien, unabhängig vom Journal.
- **Entscheidung:** Der bisherige Weg bleibt Standard (QC-F-1145 teilweise behoben). Bis etwa 10.000 Runden bringt das Journal am Tisch nichts Spürbares, darüber viel. Eingeschaltet wird es nur vom Betreiber.
- **Grenze:** Einen Stromausfall kann hier niemand nachstellen. Jede Zeile wird gleich nach dem Schreiben im Hintergrund auf die Festplatte gesichert, das Rundenende wartet nicht darauf.
- **CI von 3.36.0:** [Lauf 51620455970](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51620455970) auf `bbf708a`. Alle 21 Jobs grün, 32 Minuten, 3.096 Node-Tests, 2.063 Browser-Tests (Desktop 961, Handy 888, Firefox 102, WebKit 112), 783 übersprungen, kein zweiter Versuch.

## Lauf 34 – Darstellung in kleinen und flachen Fenstern (RF-17)

**Gemessen** wurde jedes der 96 Spiele in 16 Fenstergrößen, einmal mit Maus und einmal mit Touch, mit langen Namen und vier Plätzen: 3.072 Messungen vor und nach der Änderung. Dazu 576 auf Englisch in sechs Größen und 792 über alle 198 Themenwelten in vier Größen. Eine neue Messung findet Text, über dem etwas anderes liegt.

| | 3.36.0 | 3.37.0 |
| --- | --- | --- |
| Spiele, in denen das Schild „Nicht gewertet“ Text verdeckt | rund 60 | 0 |
| Spiele, in denen das „?“ über Angaben liegt | rund 40 | 0 |
| Spielname bei 1024 × 768 abgeschnitten | 85 | 0 |
| Partyspiele und Arenen mit weniger als 250 px Spielhöhe bei 640 × 360 | 43 | 0 |
| Kleinstes Feld am Handy (390 × 844): Reversi, Dame, Schiffe versenken | 38, 40, 34 px | 47, 48, 35 px |
| Kleinstes Feld bei 640 × 360: Reversi, Dame, Schiffe versenken | 15, 16, 14 px | 30, 32, 24 px |

Was übrig bleibt, gehört so: Spielfiguren stehen auf „Los“, Schachfiguren über der Koordinate ihres Feldes, der Pfeil der Spielrichtung liegt am großen Tisch hinter dem Spielbrett.

**Beim Durchsehen der Bilder** kamen Fehler dazu, die keine Messung gemeldet hatte:

| Befund | Was man sah |
| --- | --- |
| QC-F-1154 | Mühle ohne Rahmen und Überschrift, wenn es das erste Spiel des Abends war |
| QC-F-1155 | Poker: Die Wertung nach jeder Hand lag am Handy über „Nächste Hand“ und dem Gewinner |
| QC-F-1156 | Poker: In der Pause rutschten alle Mitspieler an den oberen Rand |
| QC-F-1157 | Winterwelten: Schnee- und Musikknopf lagen auf der ersten Handkarte |
| QC-F-1158 | Skip-Bo im Winter: Überschriften dunkelgrün auf dunklem Grund |

**Tests:** Die Regressionstests für diese Punkte liegen in `table-frame`, `poker-small` und `board-size` (je `test/ui/….spec.js`). Gegen 3.36.0 scheitern 25 von 26, auf beiden Geräteprofilen. Dazu liefen lokal alle 95 Spec-Dateien, die eine geänderte Stelle berühren: 790 bestandene Tests am Computer, 649 am Handy. Was dabei rot war:

- **Name in der Kopfleiste (5 Tests):** Das Schild steckte im selben Element wie der Spielname. Es hat jetzt ein eigenes.
- **Bildrate (3 Tests am Computer, 2 am Handy):** Auf dem voll ausgelasteten Rechner unter der Grenze, einzeln wiederholt darüber.
- **Zwei Tests** griffen zu, bevor der Tisch gezeichnet war (`party-features`, `poker-layout`). Sie warten jetzt darauf.
- **QC-F-1160:** ein echter Fehler außerhalb dieses Pakets. Wer während des Ladens zurückgeht, fand seinen Tisch nicht unter „Weiterspielen“. Behoben, mit Test in `history.spec.js`.

### Nachlauf 3.37.1

3.37.0 war in der vollen CI (Lauf 51660180139) und in der Langzeitprüfung (Lauf 51660195572) rot. Die eigene Messung hatte nur laufende Runden erfasst und mit den Schriften dieses Rechners gerechnet.

| Prüfung | Rot | Ursache |
| --- | --- | --- |
| Browser-Teile 2 und 8 | Schach bei 1280 × 720 | Das Brett passte hier auf den Pixel genau, auf den CI-Rechnern fehlte ein Pixel (QC-F-1161) |
| Oberflächen-Audit | Poker, Omaha, Phase 10, Skip-Bo vor dem Start bei 640 × 360 | Rand und Kartenbilder über dem Hinweis (QC-F-1162, QC-F-1163) |
| Oberflächen-Audit | Geschenkdiebe, Schatzgräber, Schubsarena, Scheinwerfer-Flucht | Die Pfeile links und rechts lagen schon immer hinter dem Knauf. Die Messung sieht das erst seit 3.37.0 (QC-F-1164) |
| Störungen am Tisch, Startwert 3 | Poker, Omaha | Fehler der Prüfung: Ein Pokertisch ohne Hand galt als laufende Runde, und „Nächste Hand“ tat ohne zweiten Mitspieler wortlos nichts (QC-F-1167, QC-F-1168) |
| Störungen am Tisch, Startwert 3 | Labyrinth-Brett | Zwei mittlere Bots schoben dieselben Reihen endlos hin und her (QC-F-1166) |

**Labyrinth-Brett**, zwei Bots, drei Aufgaben, höchstens 1.000 Züge: Mit dem alten Bot endeten 11 von 200 Partien nie, mit dem neuen keine von 2.000. Alt gegen neu ist gleich stark: 741 zu 758 Siege zu zweit, 407 zu 393 zu viert.

**Störungen** mit demselben Startwert und 40 Abläufen je Variante: jetzt 96 von 96.

**Beim Nachprüfen** fiel ein weiterer Fehler auf: Zu acht und zu neunt lagen „Fold“ und „Call“ am Handy bis zu 17 Pixel unter dem nächsten Schild, vor allem sobald „Heute noch?“ dem Tisch Höhe nahm (QC-F-1165). Gemessen in 14 Fenstergrößen mit 4, 6, 8 und 9 Personen, mit und ohne Anstupser, als trüge jeder beide Plaketten:

| | 3.37.0 | 3.37.1 |
| --- | --- | --- |
| Lagen mit verdeckter Plakette | 24 von 112 | 0 |
| Verdeckte Plaketten insgesamt | 85 | 0 |

**Tests:** Sieben von acht neuen oder erweiterten Layout-Tests scheitern mit 3.37.0, der achte (UNO vor dem Start) war dort schon in Ordnung. Rot mit altem Stand sind auch die Tests für Plaketten, Labyrinth-Bot und „Nächste Hand“.

**CI für 3.37.1** (Commit `830fa4d`): volle CI [51671267693](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51671267693) mit 21 von 21 Aufträgen grün, 3.099 Node-Tests und 2.131 Browser-Tests (Computer 995, Handy 922, Firefox 102, WebKit 112), 783 übersprungen, ein zweiter Versuch (QC-F-1182). Langzeitprüfung [51671278853](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51671278853): 732 Prüfungen, alle im ersten Versuch.

## Lauf 35 – Tastatur, Lesbarkeit und Hilfsmittel (RF-18)

Was gilt und wie gemessen wird, steht in [barrierefreiheit.md](../barrierefreiheit.md). Maßstab ist WCAG 2.2, Stufe AA. Eine vollständige Konformität belegt das nicht: Mit echten Screenreadern und mit Menschen, die sie täglich nutzen, wurde nicht geprüft.

### Fokus beim Neuzeichnen

Jeder der 96 Tische wurde einmal mit demselben Stand neu gezeichnet, während der Fokus nacheinander auf jedem Bedienelement lag:

| | 3.37.0 | 3.38.0 |
| --- | --- | --- |
| Bedienelemente | 1.970 | 1.969 |
| Fokus bleibt | 1.206 | 1.969 |
| Fokus verloren | 741 in allen 96 Spielen | 0 |
| Fokus auf einem anderen Element | 23 | 0 |

`keep-focus.spec.js` prüft dazu Züge anderer, Bots, Rundenwechsel, Dialoge, Wiederverbinden, Sprachwechsel, Zurück und Vor, entfernte Elemente und gehaltene Tasten: 15 Tests je Geräteprofil, dazu in Firefox und WebKit. Die fünf Tests am echten Tisch scheitern alle mit 3.37.0.

### Lesbarkeit

Gemessen wird am gezeichneten Bild ohne Schrift, also auch auf Verläufen und Bildern.

| | Vorher | Nachher |
| --- | --- | --- |
| Spiele mit zu blasser Schrift | 56 (195 Stellen, ohne gesperrte Knöpfe) | 0 |
| Themenwelten mit zu blasser Schrift | 60 von 198 | 0 |
| Kartenfarben, auf denen die Zahl zu blass ist | 92 von 160 | 0 |
| Spiele, die allein mit Farbe unterscheiden (91 in Graustufen durchgesehen) | 1 | 0 |

Drei Dinge fand erst der **Rundgang**, bei dem ein Roboter in jedem Spiel mitspielt und jeder neue Bildschirm gemessen wird: die unsichtbaren Zutatennamen in der Gedächtnisküche (QC-F-1176), die Wertung beim Poker, die hinter der Liste der Pokerhände verschwand (QC-F-1186), und die 3D-Fläche, die sich in der Tabulatorreihenfolge vordrängte (QC-F-1187). Der Audit hatte bis dahin nur den Anfang jeder Partie gemessen.

Lokal grün, je am Computer und am Handy: 96 Tische mit Seitenleisten und den Zuständen ausgestiegen, ausgeschieden, Pause und ohne Verbindung, 96 Ergebnisse, 96 Rundgänge, 198 Themenwelten, 13 Einzelspiele, 3 Idle-Spiele, Startseite und Dialoge. Die Adminseite wurde einmal von Hand mit derselben Messung geprüft.

### Labyrinth-Brett

Der zweite Versuch in der CI von 3.37.1 hatte einen echten Grund: Auch zwei schwere Bots kamen in 2 von 1.000 Partien nie ans Ziel (QC-F-1182). Jetzt enden alle 16.000 Partien zu zweit und 12.000 zu dritt und viert. Alt gegen neu, Siege:

| | Alt | Neu |
| --- | --- | --- |
| zu zweit, mittel | 2.001 | 1.999 |
| zu zweit, schwer | 2.058 | 1.940 |
| zu viert, mittel | 2.009 | 1.991 |
| zu viert, schwer | 2.018 | 1.982 |

### Tests

`npm run test:fast`: 2.843 von 2.843. Mit altem Stand rot sind die neuen Tests für die Gedächtnisküche, die Poker-Wertung, die 3D-Fläche, die Farben der Kartenwelten und Brettwelten sowie der Labyrinth-Bot. Zwei vorhandene Tests hatten bei Phase 10 unlesbaren Text als lesbar bestätigt, weil sie nur eine dunkle Schriftfarbe verlangten (QC-F-1188). Sie messen jetzt den Kontrast.

### Nachlauf 3.38.1

**CI für 3.38.0** (Commit `e7144da`): volle CI [51726144192](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51726144192) mit 21 von 21 Aufträgen grün, 3.101 Node-Tests und 2.195 Browser-Tests (Computer 1.012, Handy 939, Firefox 117, WebKit 127), 1.281 übersprungen, ein zweiter Versuch (QC-F-1191). Übersprungen sind vor allem die Langzeitprüfungen, darunter 498 neue aus dem Audit der Barrierefreiheit.

**Langzeitprüfung** [51726144161](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51726144161): rot. 1.133 von 1.134 Prüfungen grün, drei davon erst im zweiten Versuch. Alle vier Stellen sind geklärt:

| Prüfung | Ursache |
| --- | --- |
| Block-Puzzle bis zum Ende, Handy | Fehler im Spiel: Eine ruhende Maus überstimmte Pfeiltasten und Tipps (QC-F-1190) |
| Rundgang Blackjack und Monopoly Deal | Fehler der Prüfung: Während der Messung ging das Ergebnis oder ein Dialog auf (QC-F-1193) |
| Fenstergrößen Werwolf | Fehler der Prüfung: Die Rollenkarte schwebt etwa drei Sekunden über dem Text (QC-F-1194) |

Beim Nachstellen des zweiten Versuchs in der CI fielen zwei Fehler am Pokertisch auf (QC-F-1191, QC-F-1192). Der Test stellt den ungünstigsten Fall jetzt selbst her: Alle Karten gewinnen, und die Meldung ist lang.

**CI für 3.38.1** (Commit `62404be`): volle CI [51735574492](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51735574492) mit 21 von 21 Aufträgen grün, 3.101 Node-Tests und 2.197 Browser-Tests (Computer 1.013, Handy 940, Firefox 117, WebKit 127), 1.281 übersprungen, ein zweiter Versuch (WebKit, „Spiel wechseln“ im Host-Menü).

**Langzeitprüfung** [51735592596](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51735592596): Alle 1.134 Browser-Prüfungen im ersten Versuch grün. Rot war der Störungstest in 1 von 96 Spielen: Eine Partie Monopoly Junior zu zweit ging nie zu Ende. Das gab es schon vorher, der Startwert wechselt jede Woche. Den Fehler behandelt RF-20.

## Lauf 36 – Deutsch und Englisch (RF-19)

Was woher kommt, was deutsch bleibt und wie ein neuer Text entsteht, steht in [languages.md](../languages.md).

### Lücken vorher und nachher

| | 3.38.1 | 3.39.0 |
| --- | --- | --- |
| Texte der Seiten ohne englische Fassung | 124 | 0 |
| Texte, die am Übersetzungsbaustein vorbei zusammengesetzt sind | 263 | 0 |
| Fehlersätze der Dienste ohne englische Fassung | 262 | 0 |
| Texte der Verwaltung ohne englische Fassung | 421 | 0 |
| Roadmap-Texte ohne englische Fassung | 218 von 525 | 0 |
| Deutsche Stellen beim Rundgang auf Englisch, 96 Tische | 205 | 0 |
| Deutsche Stellen auf der Startseite mit echten Einträgen | 89 | 0 |

Beim Rundgang fielen auch Fehler auf, die mit fehlenden Übersetzungen nichts zu tun haben: „1 Karten“ (QC-F-1202), alte Sprache in offenen Fenstern und am Zeichenbrett (QC-F-1203), ein interner Name auf einer Monopoly-Karte (QC-F-1204).

### Laden bei Bedarf

Handyprofil, Prozessor vierfach gebremst, 1,6 Mbit/s, Median aus 6 Ladevorgängen:

| | Mit Wörterbüchern | Ohne |
| --- | --- | --- |
| Erstes Bild | 2,05 s | 2,05 s |
| Seite bereit | 6,8 s | 5,4 s |
| Übertragen | 1,66 MB | 1,30 MB |
| Belegter Speicher | 4,17 MB | 3,48 MB |

### Tests

- **Wächter über den Quelltext:** jede Seite und jede Tabelle (`ui-texts`), alle Räume und Dienste (`messages`: 622 Vorlagen, 1.280 feste Sätze), Einzahl (`number-forms`), mitgelieferte Begriffe (`word-lists`), Laden (`i18n-loading`). Mit 3.38.1 scheitert jeder der neuen Wächter.
- **Im Browser:** `language-hub`, `language-loading` und `admin-language` scheitern mit 3.38.1 in allen sieben Tests und sind jetzt auf beiden Geräteprofilen grün. `language.spec.js` öffnet jetzt jede Leiste, die ein Tisch anbietet.
- **Rundgang** (`language-audit`, künftig einmal pro Woche): An jedem der 96 Tische spielt ein Roboter mit. Auf jedem neuen Bildschirm wird auf Deutsch und zurück geschaltet. Dazu 13 Einzelspiele und das Fenster zum Eröffnen. Auf beiden Geräteprofilen grün.
- **Vorhandene Browser-Tests:** lokal gut 900 Prüfungen der betroffenen Bereiche auf Computer und Handy. Sie fanden einen eigenen Fehler: Die Sprüche am Pokertisch begannen nach dem Parken wieder von vorn. Behoben vor der Veröffentlichung.
- **Falsch bestätigt:** Der Test für den Rückblick als Datei prüfte eine Antwort mit Status 500 (QC-F-1206).

Offen bleibt die sprachliche Abnahme durch einen Menschen. Kein Test merkt, ob ein Satz holprig klingt oder ein Fachbegriff danebenliegt.

### Nachlauf 3.39.0

- **Volle CI:** [Lauf 51782803244](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51782803244) auf `611970e`. Alle 21 Jobs grün, 32 Minuten, 3.122 Node-Tests, 2.211 Browser-Tests (Desktop 1.020, Handy 947, Firefox 117, WebKit 127), 1.501 übersprungen, kein zweiter Versuch.
- **Langzeitlauf:** [Lauf 51782803269](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51782803269), 45 Minuten. Alle 1.354 Browser-Prüfungen bestanden, 6 davon im zweiten Versuch. Der Störungstest beendete 95 von 96 Spielen, Monopoly Junior lief endlos (QC-F-1209).
- Die sechs zweiten Versuche waren Fehler der Messung, kein einziger lag an der Seite (QC-F-1239): Der Kontrast wurde zwischen zwei Bildern gemessen, ein Ergebnis lag über dem Tisch, „Matterhorn“ galt als deutsches Wort.

## Lauf 37 – Übergreifende Prüfung der Reihe (RF-20)

Zwei unabhängige Prüfer bekamen je eine eigene Kopie von 3.39.0 und daneben 3.35.4. Der eine nahm sich den Server vor, der andere die Seite im Browser. Beide lasen die Änderungen und stellten jeden Verdacht nach. Sie fanden zusammen 15 Fehler und mehrere schwache Tests. Den Rest fanden eigene Messungen.

### Gefundene Fehler

„Neu“ heißt: durch RF-14 bis RF-19 entstanden.

| Fehler | Seit | Vorher | Jetzt |
| --- | --- | --- | --- |
| Monopoly Junior zu zweit endet nie (QC-F-1209) | alt | 106 von 4.000 Partien nach 5.000 Zügen offen | 0 von 10.000, nach 300 Zügen ist Schluss |
| UNO No Mercy steht, wenn der Vorletzte während einer Farbwahl geht (QC-F-1210) | alt | der Letzte bleibt allein am Zug | 6.000 Zufallsrunden enden |
| Wer bin ich: Ein anderer, ähnlich klingender Begriff gilt als richtig (QC-F-1211) | neu, 3.39.0 | 36 verwechselbare Paare | 0 |
| Poker: Fliegende Einsätze verdoppeln sich mit jeder Straße, im Hintergrund ohne Ende (QC-F-1225) | alt | 8.190 Elemente nach 12 Wechseln, dann steht der Tab | höchstens 24, im Hintergrund keines |
| „Runde starten“ bleibt nach dem Hinsetzen gesperrt (QC-F-1223) | alt | in 9 Spielen | in keinem der 96 |
| Schaut der Host nur zu, kommt das Match nach dem ersten Blatt nicht weiter (QC-F-1224) | alt | in 5 Spielen kein Knopf | Knopf in der Leiste |
| Weitergetippte Zeichen landen vorn im Feld (QC-F-1226) | neu, 3.38.0 | aus 12 und 5 wird 512 | 125 |
| Handy: Nach dem Senden springt der Fokus zurück ins Feld (QC-F-1227) | neu, 3.38.0 | Tastatur verdeckt die nächste Frage | bleibt zu |
| Eine mit dem Rad verschobene Ansicht springt zurück (QC-F-1228) | neu, 3.38.0 | bei jedem Zug der anderen | bleibt |
| „&nbsp;“ steht als Text in Schlagfertig (QC-F-1229) | neu, 3.39.0 | bei jeder Aufgabe mit Lücke | Lücke |
| Zeitspiel läuft ab, während man auf der Startseite ist (QC-F-1231) | alt | 162 Anfragen, dann trennt der Server | eine Abgabe, seit 3.40.3 keine (Nachlauf 3.40.3) |
| Trennt der Server, verbindet sich die Seite nicht neu (QC-F-1232) | alt | bis zum Neuladen tot | nach 2 s wieder da |
| Ein Rechenprozess startet nicht (QC-F-1219) | alt | die Ausnahme beendet den Server | der Bot zieht ohne Rechnen |
| Der Hex-Bot hält alle Tische an (QC-F-1221) | alt | bis 81 ms je Zug | bis 10 ms, dieselben Züge |
| Wortjagd hält beim ersten Start alle Tische an (QC-F-1222) | alt | 343 bis 806 ms, 76 MB | 50 bis 71 ms, 11 MB |

Dazu vier Fälle im Journal der Bestenliste, das im Auslieferungszustand aus ist (QC-F-1214 bis 1217), zwei beim Verteilen eigener Begriffe (QC-F-1212, 1213), und Kleineres (QC-F-1218, 1220, 1233 bis 1236).

### Langzeit

| Messung | Umfang | Ergebnis |
| --- | --- | --- |
| Server: Tische öffnen, spielen, schließen | 960 Tische aller 96 Spiele, 24 gleichzeitig | Speicher 75,7 → 77,2 MB, danach gleich. Kein Raum, kein Timer, keine Verbindung übrig |
| Server: Verzögerung dabei | dieselben 960 | 99 % unter 5 ms |
| Seite: am selben Tisch bleiben | 90 Spiele, 10 bis 60 s im Schnellgang, bis 39 Runden | Speicher höchstens +0,3 MB, Elemente, Zuhörer und Tonausgaben gleich |
| Seite im Hintergrund: Der Browser zeichnet nicht, keine Animation wird fertig | 60 Spiele | vorher Poker ohne Grenze und 6 nimmt! mit jeder Reihe, jetzt kein Zuwachs |
| Idle-Spiele: 8 Stunden offen, gestellte Uhr | alle drei | 3,5 → 4,4 MB nach 2.700 bis 4.600 Abfragen, Elemente und Zuhörer gleich |

### Spielregeln und Zustände

- **Alt gegen neu mit gleichem Zufall:** 281 von 281 Partien zwischen 3.35.4 und 3.40.0 Schritt für Schritt gleich. Danach 62 von 64, nur das Labyrinth weicht ab, dort ist der Bot seit 3.37.1 gewollt anders.
- **Zuschauer:** In 94 Spielen bietet die Seite Zuschauern nur Ansicht (Zoom, Verlauf, Drehen). Keinen einzigen Knopf lehnt der Server ab.
- **Die Prüfer versuchten vergeblich:** Punkte doppelt oder gar nicht zu verbuchen (16.000 Zufallsschritte, 400 Wechsel zwischen 3.35.4 und 3.39.0, volle Festplatte), fremde Namen als HTML auszugeben (alle 96 Spiele in beiden Sprachen), gespeicherte Spiele in der einen oder anderen Richtung zu verlieren (115 Varianten).

### Tests

- **Eingebaute Fehler:** Ein Werkzeug verdreht in 26 Modulen, fast alle vom Server, einzelne Bedingungen und schaut, ob ein Test es merkt. Vieles blieb unbemerkt, vor allem bei der Prüfung gespeicherter Dateien und beim Abendprogramm. Jede dieser Prüfungen hat jetzt einen eigenen Fall: 127 unmögliche Angaben in Planungen, Tickets, Programmen und Rückblicken (QC-F-1230). Was bleibt, ist gleichwertig, zum Beispiel eine Grenze, die nur den Zeitpunkt eines Aufräumens verschiebt.
- **Zusicherungen gezählt:** 15 Untertests liefen durch, ohne etwas zu prüfen. Sechs weitere Tests waren auch mit dem Fehler grün, den sie finden sollten (QC-F-1241).
- **Reihenfolge gewürfelt:** 16 Tests in 7 Dateien bauen aufeinander auf. Das ist Absicht, sie teilen sich einen Server. Es steht jetzt am Anfang der Datei (QC-F-1242).
- **Übersprungen:** Von 1.501 gehören 1.356 zu den langen Prüfungen, die einmal pro Woche laufen. 139 laufen auf dem jeweils anderen Gerät. Sechs sind alte Aufnahmen vom Stand vor einem Umbau.
- **Fliegende Teile:** Chips, Karten und Konfetti hängen lose auf der Seite. Eine Quelltextregel verlangt jetzt bei jedem Push, dass sie im Hintergrund gar nicht erst starten oder ein eigener Timer sie wegräumt. Ein wöchentlicher Rundgang durch alle Tische im Hintergrund war auch ausprobiert (91 Spiele, 8 Minuten). Er blieb mit dem alten, fehlerhaften Stand grün und kam deshalb nicht dazu.
- **Echte Knöpfe:** `hostRoom` und `fullTable` nehmen Platz und starten jetzt über die Aktionsleiste statt über den Server. So laufen alle Browser-Tests und die langen Prüfungen durch dieselbe Tür wie ein Mensch.
- **Die alten Testdateien:** Der Versuch aus RF-13, sie gegen den neuen Code laufen zu lassen, war an einer automatischen Sicherheitsprüfung gescheitert. Diesmal lief ein gewöhnlicher Aufruf in einer eigenen Kopie ohne Sperre durch. 228 Dateien von 3.34.33, dem Stand vor RF-01, mit 2.531 Tests: 2.458 grün, 4 übersprungen, 69 rot. Rot sind sie, weil ihr Gerüst Bausteine nicht lädt, die es damals nicht gab, weil eine Funktion heute anders heißt oder weil sich etwas mit Absicht geändert hat, etwa die Übernahme alter Fabrikstände. 54 davon gibt es heute unter demselben Namen, alle grün. Eine Regression war nicht dabei.

### Architektur

- 648 Module, kein Kreis in den Importen. 15 doppelte Blöcke mit 261 Zeilen wie vor der Reihe.
- `public/i18n-en.js` wuchs von 205 auf 272 KB. Es lädt nur, wenn jemand Englisch liest.
- Der Schlüssel, nach dem eine Aktionsleiste neu gezeichnet wird, stand in 14 Spielen und Baukästen mit denselben Angaben. Diese Angaben kennt jetzt der gemeinsame Baukasten.
- Die zwei letzten Alteinträge ohne eigenen Befund sind zugeordnet (QC-F-1246 bis 1249). Was die Discord-Anmeldung betrifft, wartet auf eine Freigabe.

### Abschluss

- Schnelltest: 2.890 von 2.890. Die neuen Tests sind mit 3.39.0 rot.
- Offen bleiben QC-F-1103 (Ursache unbekannt), QC-F-1145 (das Journal schaltet der Betreiber ein), QC-F-1053 und QC-F-1247 (Discord-Anmeldung, brauchen eine Freigabe).

### Nachlauf 3.40.1

3.40.0 war in der vollen CI und im Langzeitlauf rot. Alles, was dabei auffiel, war schon vorher falsch, die neuen Prüfungen sehen es nur zum ersten Mal.

- **Volle CI:** [Lauf 51828865036](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51828865036) auf `afbee63`. 3.148 Node-Tests und 2.259 Browser-Tests grün, 2 rot, 1.501 übersprungen, kein zweiter Versuch. Rot war derselbe neue Test in Firefox und in WebKit.
- **Langzeitlauf:** [Lauf 51828881586](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51828881586). Der Störungstest beendet zum ersten Mal alle 96 Spiele. Von 1.354 Browser-Prüfungen sind 1.349 sofort grün, 2 im zweiten Versuch, 3 rot.

| Prüfung | Ursache |
| --- | --- |
| Blackjack in Firefox und WebKit | Setzt jemand anderes, während man tippt, ist die getippte Zahl weg. Beide Browser melden sie nicht, wenn das Feld verschwindet. In Chrome wurde aus einer angefangenen 1 sofort der Mindesteinsatz 10 (QC-F-1250) |
| Sprach-Rundgang Doppelagent und Monopoly | Offene Rückfragen und die Fenster von Monopoly bleiben in der alten Sprache (QC-F-1253) |
| Sprach-Rundgang Kniffel | „1 points“ (QC-F-1254) |
| Solitaire bis zum Ende, Handy | Fehler der Prüfung: Sie las nach dem Austeilen noch die vorige Partie und tippte auf eine Karte, die es nicht mehr gab (QC-F-1255) |

Beim Nachsehen kamen zwei Fehler dazu, die jeder am Tisch bemerken konnte:

- **Partyspiele und Wortjagd (QC-F-1251):** Setzt sich während der Runde jemand dazu, verschwindet die halb geschriebene Antwort. Geprüft in vier Spielen, in allen vier.
- **Monopoly und Monopoly Deal (QC-F-1252):** Löst ein Fenster ein anderes ab, fängt es mit jedem weiteren Stand von vorn an. Bei einer Versteigerung war das eigene Gebot nach jedem fremden weg.

Alle neuen Tests dazu sind mit 3.40.0 rot. Der Solitaire-Test spielt jetzt ein zufälliges Blatt, das aufgeht, statt bis zu zwölf auf gut Glück. Knapp jedes dritte geht auf, in 1,6 % der Läufe war keins dabei. 16 von 16 Wiederholungen sind grün, je unter 70 Sekunden.

### Nachlauf 3.40.2

- **Volle CI zu 3.40.1:** [Lauf 51843439530](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51843439530) auf `91897e6`, rot. 3.149 Node-Tests grün. Drei Dinge gingen schief:

| Teil | Ursache |
| --- | --- |
| WebKit | Blackjack: Wer aus dem Feld heraus auf „Setzen“ drückt, setzt in Safari nicht (QC-F-1256). Hier in WebKitGTK 2.52 nachgestellt und behoben |
| Browser-Teil 5 | Fehler in einem eigenen Test aus 3.40.0: Das Backgammon-Match war schon entschieden (QC-F-1258) |
| Browser-Teil 1 | Abgebrochen nach 40 Minuten. Das Herunterladen des Repositorys dauerte auf diesem Rechner 25 Minuten statt 7 Sekunden. Die Tests danach waren so schnell wie sonst |

- **Langzeitlauf zu 3.40.1:** [Lauf 51843454731](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51843454731), Störungen 96 von 96, Browser 1.353 von 1.354. Rot war der Sprach-Rundgang in Lügenbaron, ein Fehler der Messung (QC-F-1259). Im zweiten Versuch grün war Monopoly Deal, dort steckte ein echter Fehler (QC-F-1257).
- **Vor dem Push:** 2.891 von 2.891 im schnellen Lauf, 122 von 122 in den betroffenen Browser-Dateien, dazu der Sprach-Rundgang mit dem Startwert des nächsten Langzeitlaufs auf beiden Geräteprofilen.

### Nachlauf 3.40.3

- **Volle CI zu 3.40.2:** [Lauf 51854550250](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51854550250) auf `534e612`, grün. 3.149 Node-Tests, 2.277 Browser-Tests, 1.501 übersprungen, kein zweiter Versuch.
- **Langzeitlauf zu 3.40.2:** [Lauf 51854565578](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51854565578), grün. Störungen 96 von 96, Browser 1.354 von 1.354, drei davon im zweiten Versuch. Zwei zeigen einen echten Fehler, den Schatten auf der eigenen Karte beim Poker (QC-F-1268), einer einen Fehler im Test (QC-F-1269).

**Unabhängige Prüfung der Änderungen aus RF-20.** Der erste Durchgang in RF-20 galt den Paketen davor. Die Korrekturen selbst (3.39.0 bis 3.40.2, 52 Dateien Produktcode) hatte noch niemand außer mir gelesen. Ein Prüfer mit eigener Kopie fand sieben eigene Fehler, alle nachgestellt:

| Fehler | seit | mit 3.40.2 | jetzt |
| --- | --- | --- | --- |
| Zeitspiel, Startseite, anderer Tisch: Der alte Platz bleibt besetzt (QC-F-1260) | 3.40.0 | Die anderen warten 11,7 und 18,1 s je Runde, der Tisch schließt nie | sofort frei |
| Wer bin ich?: „Кошка“ gilt als „Москва“ (QC-F-1261) | 3.40.0 | Treffer | die anderen stimmen ab |
| Wer bin ich?: „Elefant“ für den Zettel „Elefanten“ (QC-F-1262) | 3.40.0 | Abstimmung | Treffer |
| Halb getippter Text steht in der nächsten Partie im Feld (QC-F-1263) | 3.40.1 | „4711“ | leer |
| Wortjagd: Ein angenommenes Wort bleibt im Feld (QC-F-1264) | 3.40.1 | „POLEAB“ | „AB“ |
| Monopoly: Der Haken wandert auf ein anderes Grundstück (QC-F-1265) | 3.40.1 | Feld 5 statt 14 | Feld 14 |
| Malen & Raten am Handy: Nach jeder falschen Vermutung ist das Feld zu (QC-F-1266) | 3.40.0 | zu | offen |

- **Zeitspiele:** 3.40.0 hielt den Platz bis zur Abgabe besetzt, damit der Stand auch von der Startseite aus zählt. Das ist zurückgenommen. Wer beim Ende der Zeit nicht am Tisch ist, bekommt null Punkte, wie bis 3.39.0. Die Flut von Anfragen (QC-F-1231) bleibt behoben.
- **Nachprüfung der Korrekturen:** Derselbe Prüfer sah sich auch diese an. Er fand einen älteren Fehler, der ebenfalls besetzte Plätze hinterlässt (QC-F-1270), und zwei Lücken in den Korrekturen, die vor dem Push geschlossen sind.
- **Ohne Befund:** 6.000 Partien Monopoly Junior, 6.000 zufällige Runden der UNO-Varianten mit Abgängen, 12.000 Wegkosten bei Hex, 800.000 Proben im Wörterbuch und 3.000 Vergleiche der Bestenliste mit 3.39.0, dazu 150 Läufe des Journals mit einer Kopie nach jedem Schritt. Bei Wer bin ich? gelten alle 535 Begriffe unter ihren 1.230 Namen und keiner von rund 657.000 fremden.

Alle neuen Tests dazu sind mit 3.40.2 rot. **Vor dem Push:** 2.895 von 2.895 im schnellen Lauf, 106 von 106 in den am stärksten betroffenen Browser-Dateien auf beiden Geräteprofilen, 222 von 222 in zehn weiteren am Computer.

- **Volle CI zu 3.40.3:** [Lauf 51868594550](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51868594550) auf `0266630`, grün. 3.154 Node-Tests, 2.295 Browser-Tests, 1.501 übersprungen, kein zweiter Versuch. Abdeckung 99,30 % der Zeilen, 94,61 % der Zweige, 97,36 % der Funktionen.
- **Langzeitlauf zu 3.40.3:** [Lauf 51868616099](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51868616099), grün. Störungen 96 von 96, Browser 1.354 von 1.354, einer davon im zweiten Versuch. Das war ein Fehler im Sprach-Rundgang selbst (QC-F-1271), behoben ohne Änderung an der Seite.
- **Gegenprobe zu QC-F-1270:** In allen 96 Spielen mitten in der Runde jemanden entfernt, über den echten Server. Jeder erfährt es sofort, danach kommt nichts mehr an, der Tisch läuft weiter und lässt sich schließen. Mit 3.40.2 erfahren es Entfernte bei Poker und Omaha nicht.
- **Volle CI auf dem nächsten Commit, nur Tests und Doku:** [Lauf 51875140624](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51875140624) auf `467ced5`, rot. Alle 2.295 Browser-Tests grün ohne zweiten Versuch, aber einer von 3.154 Node-Tests scheiterte, „Spiel des Lebens“. Das Spiel rechnet richtig. Der Test verlangte auch nach der Endabrechnung mindestens null Geld, dort gehen aber die Kredite ab (QC-F-1272). Er mischte mit echtem Zufall und scheiterte deshalb nur in etwa jedem sechzigsten Lauf.
- **Langzeitlauf dazu, zehn Spiele:** [Lauf 51875139768](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51875139768), grün. Browser 136 von 136, Störungen 96 von 96.

**Zufall in den Node-Tests.** 81 Tests in 41 Dateien spielten Partien mit echtem Zufall (QC-F-1273). Jede Testdatei beginnt jetzt immer an derselben Stelle ([`fixed-random.js`](../../test/helpers/fixed-random.js)), und der wöchentliche Lauf spielt alle Node-Tests mit neuem Zufall. Damit das keine seltenen Fehler nur zudeckt, liefen vorher 32 Dateien mit solchen Partien (714 Tests) mit 19 verschiedenen Startwerten, die meisten davon auch achtmal mit echtem Zufall. Alles grün. Die ganze Node-Suite lief zweimal, einmal mit dem festen Startwert und einmal mit dem des nächsten Langzeitlaufs: jeweils 3.157 von 3.157.

### Nachlauf 3.40.4

- **Volle CI auf `246e9eb`, nur Tests:** [Lauf 51882383583](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51882383583), grün. 3.157 Node-Tests, 2.295 Browser-Tests, 1.501 übersprungen, einer davon im zweiten Versuch. Der zeigt einen echten Fehler (QC-F-1274).
- **Langzeitlauf dazu, zum ersten Mal mit allen Node-Tests:** [Lauf 51882383626](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51882383626), rot. Alle Node-Tests mit neuem Zufall grün, im Browser 1.353 von 1.354. Der eine zeigt einen alten Schönheitsfehler (QC-F-1276).

Beim Nachstellen fielen weitere auf:

| Fehler | seit | vorher | jetzt |
| --- | --- | --- | --- |
| Der Fokus rückt von selbst weiter, man geht mit Tabulator, Pfeiltaste oder Maus zum nächsten Knopf, und die Taste dort geht verloren (QC-F-1274) | 3.38.0 | bis 350 ms lang | gilt sofort |
| Wer beim Rundenende noch auf die Leertaste drückt, schließt das Ergebnis und bekommt es nicht wieder (QC-F-1275) | alt | nach rund 100 ms weg, in 3.35.4 genauso | bleibt mindestens eine Sekunde, beim Weiterdrücken bis zu drei. Wer selbst weitergeht, muss nicht warten |
| Karten, die nur gezeigt werden, und gesperrte Stapel haben den Zeigefinger wie ein Knopf (QC-F-1276) | alt | Skip-Bo und Phase 10 | in 20 Karten- und Würfelspielen nur, was sich drücken lässt |
| Am Spieltisch steht rechts eine Bildlaufleiste, unter der nichts ist (QC-F-1277) | 3.38.0 | 15 px breit, Seite 1 px höher als das Fenster | weg |
| Nach dem Abschicken einer Antwort ist am Computer selten kein Feld mehr ausgewählt (QC-F-1279) | alt | wenn die Bestätigung vor dem neuen Stand ankommt | bleibt immer |

- **Unabhängige Prüfung vor dem Push, zwei Durchgänge:** Ein Prüfer, der die Korrekturen nicht geschrieben hat, fand im ersten drei Lücken. Spielbare Handkarten hätten statt des Zeigefingers eine Greifhand gezeigt, nach einem Schachmatt lief die Pause ab, bevor das Ergebnis zu sehen war, und wer in ruhigem Takt weiterdrückte, schloss es nach einer Sekunde doch. Im zweiten fand er eine weitere: Startete gleich die nächste Runde, galt die Pause dort noch. Alle sind geschlossen, seine Abläufe laufen jetzt wie gewollt.
- **Ein Test sah im falschen Moment nach (QC-F-1278):** Bei Schach suchte er das Konfetti, das nach gut einer Sekunde wieder weg ist. Mit zwei Browsern gleichzeitig scheiterten so 5 von 12 Läufen mit 3.40.3. Jetzt schreibt er mit, wie lange es zu sehen war: 12 von 12 grün.
- **Warum die Bildlaufleiste nicht auffiel:** Die Testbrowser blenden solche Leisten aus, und gemessen wurde nur die Breite. Der Rahmentest und der wöchentliche Lauf messen jetzt auch die Höhe der Seite am Tisch. Mit dem alten Stand rot, jetzt in 16 Spielen und 16 Fenstergrößen grün.
- **Der Schutz aus RF-18 bleibt:** Eine gehaltene Taste und eine, die noch dem alten Knopf galt, lösen weiterhin nichts aus.

### Nachlauf 3.40.5

- **Volle CI zu 3.40.4:** [Lauf 51898572136](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51898572136) auf `c228398`, grün. 3.157 Node-Tests, 2.307 Browser-Tests, 1.501 übersprungen, kein zweiter Versuch. Abdeckung 99,30 % der Zeilen, 94,59 % der Zweige.
- **Langzeitlauf zu 3.40.4:** [Lauf 51898571144](https://github.com/TTLPSCWA/PokerAbend/actions/runs/51898571144), rot. Alle Node-Tests grün, im Browser 1.350 von 1.354. Die vier sind zwei Fälle, je einmal am Rechner und am Handy:
  - **Blackjack bei 640 × 360 (QC-F-1280, alt):** Der neue Höhentest fand einen Vorlesetext in der Aktionsleiste, der die Seite 14 px höher machte als das Fenster. Vorlesetexte liegen jetzt grundsätzlich außerhalb der Seite, damit fällt diese Fehlerart weg.
  - **Wer bin ich? auf Englisch (QC-F-1281, nur der Test):** Der Sprach-Rundgang beanstandete „Igel“ und „Krokodil“. In „Gegenseitig“ füllt der Computer leere Zettel mit Absicht auf Deutsch, eine Übersetzung würde verraten, welcher von ihm ist. Das weiß die Messung jetzt.
- **Vor dem Push:** Schneller Lauf 2.898 von 2.898, Rahmentest in 11 Spielen auf beiden Geräteprofilen, Barrierefreiheit in sechs Spielen mit Vorlesetexten 35 von 35, Sprach-Rundgang mit demselben Startwert 4 von 4.

### Nicht geprüft

Echtes iOS-Safari, Bildschirmtastatur und Screenreader. Der Weg über das echte Discord. Windows. Ein echter Stromausfall. Firefox und WebKit laufen vollständig nur in der CI.

## QC-BOT-ENDLOSSPIELE-01 · lokaler Kandidat 3.40.6

Ausgangscommit `ff1b05f80b4d640ccd94dacd1162f9797cc562a4`. Runden ohne menschlichen Spielplatz nutzen in der Spätphase vorhandene legale Aktionen konsequenter. Menschliche Zuschauer können wie bisher eine reine Bot-Partie beobachten. Die Bot-Strategie erhält nur die aus den öffentlichen Spielplätzen abgeleitete Angabe. Bei leerem Tisch bleibt die bestehende Anwesenheitsbedingung maßgeblich.

| Befund | 3.40.5 | Kandidat |
| --- | --- | --- |
| QC-F-1282 | Fünf feste Startwerte nach zwei Abgängen bleiben nach jeweils 6.090 Aktionen aktiv. | 666–1.831 Aktionen, 251–753 Züge. Alle fünf Runden enden mit einem regulären Sieger. |
| QC-F-1283 | Sieben von acht leichten Bot-Duellen erreichen nach 6.500 Aktionen noch kein Ergebnis. | Zehn von zehn leichten Bot-Duellen enden nach 1.103–1.325 Aktionen. Mittlere und schwere Stufen wurden separat geprüft. |
| QC-F-1284 | Große Karte, Startwert 2, Zug 667 nach 10.000 Aktionen. Weitere lange Basisspiele enden regulär. | Startwert 2 endet nach 3.719 Aktionen bei Zug 365. Kleine und große Karte sowie Missionen separat geprüft. |

Die vier neuen Regressionen scheiterten am Vorgänger in den vorgesehenen Zuständen. 53 deterministische Kandidatenpartien endeten regulär. Die Aussage gilt für die getesteten Startwerte und Budgets. Die Einträge und Datei-Hashes im Befundregister beschreiben den lokalen Kandidaten. Ein neuer veröffentlichter Commit, GitHub-Volllauf und Image-Nachweis stehen aus.

## QC-FINAL-01 · Windows- und Bot-Abnahme für 3.40.6

- **QC-F-1285, Journal.** Der Hintergrund-Flush hielt zeitweise die bereits veröffentlichte Bestenlistendatei offen. Windows verweigert dann den Austausch des Ziels. Die neue Journalgeneration und der temporäre Schnappschuss werden vor der Veröffentlichung gespült. Das Anhängen bleibt im normalen Betrieb ohne Warten auf den Hintergrund-Flush.
- **QC-F-1286 und QC-F-1287, Tests.** Der Sprachscanner wertet auf Windows dieselben relativen Importpfade aus wie in der CI. Die Prüfungen der Workflow-Struktur und der Spielanleitungen behandeln CRLF und LF gleich.
- **Lokal.** 2.901 Schnelltests bestanden, zwei plattformbedingt vorgesehene Auslassungen. Der erweiterte Störungslauf (`DISTURB_RUNS=8`, `DISTURB_SEED=412`) mit Bot-, Timer-, Privatsphäre- und Ergebnisprüfungen bestand mit 240 Fällen für 96 Spielgruppen. Die originalen 53 simulierten Bot-Partien, 68 Spieltests und 22 Browserfälle gelten weiterhin für den unveränderten Bot-Diff.
- **Offen.** Main-Nachweis und vollständige CI für den neuen Commit sind separat auszuweisen. QC-F-1053 und QC-F-1247 brauchen eine eigene Sicherheitsfreigabe. Für QC-F-1103 ist der historische Timeout weiterhin ohne reproduzierte Ursache. Die produktive Journal-Aktivierung (QC-F-1145) bleibt eine Betreiberentscheidung.

## QC-DISCORD-WARTUNG-01 und Abschluss der letzten vier Befunde (3.48.1)

- **QC-F-1053 und QC-F-1247, Discord-Anmeldung.** Freigegeben war nur ein Umbau ohne Verhaltensänderung. `cookieLine` steht jetzt einmal in `server/security.js`, die Discord-Anmeldung und das Gast-Cookie nutzen es gemeinsam. Die ungenutzte Laufvariable und zwei nirgends importierte Exporte sind weg. Damit entfällt auch die Lint-Ausnahme für `server/auth-discord.js`.
- **Nachweis.** `test/discord-cookies.test.js` hält jeden `Set-Cookie`-Header Zeichen für Zeichen fest: Start, Rücksprung, erneute Anmeldung, falscher Rücksprung, Abmelden, überall abmelden und Trennen, je über HTTP und hinter einem HTTPS-Proxy. Die Tests waren am unveränderten Code grün und sind es nach dem Umbau ohne Anpassung.
- **Bewusst unverändert (QC-F-1247).** Die Aufteilung von `createDiscordAuth`, die Markierung in `sessionReference` und die Kopie einer unlesbaren Sitzungsdatei. Das beträfe Sitzungen und Kontobindung, ein Fehler im Verhalten ist nicht bekannt.
- **QC-F-1103, Kniffel-Test.** Als derzeit nicht reproduzierbar geschlossen. `test/ui/machine-watch.js` und die Abschnittsmarken bleiben. Tritt die Verzögerung wieder auf, bekommt der Befund den Status `erneut-aufgetreten`.
- **QC-F-1145, Bestenlisten-Journal.** Technisch fertig. Es bleibt ausgeschaltet, bis etwa 10.000 Runden oder 7 MB `leaderboard.json` erreicht sind. Vor dem Einschalten gehören eine Sicherung und ein Restore-Test dazu ([Ablauf](../betrieb.md#bestenliste-mit-journal-optional-seit-3360)).
- **Deltaprüfung.** Die 56 Dateien, die sich mit 3.40.6 und 3.41.0 seit ihrer Prüfung geändert hatten oder neu waren, sind gegen `ff1b05f` nachgelesen. Kein neuer Befund. Vorbereitet war die Wartung als 3.41.1. Veröffentlicht ist sie nach erneuter Prüfung gegen 3.48.0 mit 3.48.1.

## SINGLEPLAYER-FINAL-01 · Abnahme und Deltaprüfung der Einzelspiele (3.48.1)

**Level.** `node scripts/solo-acceptance.mjs` hat alle 801 Level an ihrer Definition geprüft, ohne Auffälligkeit. 481 sind nachweislich lösbar, 320 mit Zufallsanteil statistisch geprüft. Zahlen je Spiel: [LEVEL-NACHWEIS.md](../solo-games/LEVEL-NACHWEIS.md).

**Befunde, alle behoben:**

- **QC-F-1288, kostenloser Prüfknopf.** Bei verbrauchtem Budget antwortete „Feld auflösen“ auf einen richtigen Eintrag anders als auf einen falschen. Durch Ausprobieren waren 100 von 120 Sudokus und alle 106 Nonogramme mit Silber zu lösen. Nach der Korrektur keines.
- **QC-F-1289, Fehlerhinweis im Nonogramm.** Ein bezahlter Fehlerhinweis ließ sich weiter auf andere Felder anwenden. Er gilt jetzt nur für das genannte Feld.
- **QC-F-1290, Siege nur mit Hilfe.** Einzelne kleine Level in Sokoban, Match-3 und Nonogramm gingen allein mit Hilfeknöpfen auf. Der gewinnende Schritt bleibt jetzt beim Spielenden, 5×5 hat ein kleineres Budget. `test/solo-help-budget.test.js` prüft alle Level mit Hilfe, bei Solitaire eine Stichprobe.
- **QC-F-1291, Tageswechsel.** Über Mitternacht zeigte eine offene Seite weiter die Aufgaben von gestern.
- **QC-F-1292, Sprache.** Ein Sprachwechsel am Tisch galt nicht als ungespeicherte Änderung. Nach sofortigem Neuladen gewann der alte Stand vom Server. Das war auch die Ursache des roten WebKit-Tests in Lauf #419.
- **QC-F-1293, Ziehen.** In Browsern, die einen Größen-Container noch als Bezug für `position:fixed` nehmen, schwebten Karten und Formen rund 300 Pixel daneben. Nachgestellt in Chromium, Firefox und WebKit.
- **QC-F-1294, abgeschwächte Tests.** Nach Lauf #419 waren sieben Zusicherungen beim Umbau auf die neuen Oberflächen schwächer geworden. Sie sind wieder da, etwa ruhende Maus nach dem Neuzeichnen, Pause mit Neuladen und die englischen Regeltexte.
- **QC-F-1295, Journal-Test.** Ein Test wartete fest 20 Millisekunden und scheiterte unter Last (1 von 6 Läufen). Er wartet jetzt auf die Meldung, danach 14 von 14 Läufen grün. Das Journal selbst ist unverändert.
- **QC-F-1296, toter Code.** Drei ungenutzte Exporte, eine überschriebene Stilzeile und eine nie erfüllte Bedingung sind weg. Der gleiche Stilblock für Levelkacheln stand in fünf Dateien und steht jetzt einmal in `logic.css`.

**Ohne Befund:** Ereignishörer hängen alle an einem Abbruchsignal. Zeitgeber, Animationen und Größenbeobachter enden beim Verlassen. Der größte Spielstand hat 67.601 von erlaubten 250.000 Zeichen. Die Suche nach einem Minenfeld ohne Raten dauert höchstens 0,5 Sekunden.

**SEC-SOCKET-01.** Lauf #414 gilt als Ersatznachweis. `server/socket-access.js` und `test/ui/sec-socket-01.spec.js` sind seit der geprüften Fassung bytegleich. Die ursprüngliche Testdatei mit ihren elf Fällen besteht unverändert gegen den heutigen Code, die umgebaute ebenfalls. Alle 41 Zusicherungen sind erhalten, eine kam dazu. Lauf #284 bleibt als roter Lauf dokumentiert, der Mau-Mau-Fehler daraus bleibt ein eigener offener Punkt.

## SCOTLAND-YARD-DESIGN-FINAL-01 · Neuer Stadtplan (3.49.0)

**Umfang.** Oberfläche, Karte und Bewegungen von Scotland Yard. Regeln, Serverdaten, Bots und Rechte sind unverändert: kein Unterschied in `games/scotland-yard/room.js`, `map.js`, `server/` und `public/games/kit.js`. Gestaltung und Messwerte: [SCOTLAND_YARD_HERITAGE.md](../design/SCOTLAND_YARD_HERITAGE.md).

**Geheimhaltung.** Eine zweite Claude-Instanz hat Serversicht und erzeugtes HTML bei verschiedener geheimer Lage verglichen, für Detektive und Zuschauende. In fünf Läufen mit zusammen 57.116 Vergleichen gab es keinen Unterschied. Ein verdeckter Zug bewegt den Ausschnitt nicht (`test/ui/scotland-map.spec.js`).

**Bei der Prüfung gefunden und vor der Veröffentlichung behoben:**

- **Tastatur nach dem Ziehen.** Wer den Plan mit der Maus gezogen hatte, konnte danach mit Enter keine Station mehr wählen. Regressionstest vorhanden.
- **Gleiche Figuren.** Zwei Personen mit gleichem Anfangsbuchstaben waren nur an der Farbe zu unterscheiden. Regressionstest vorhanden.
- **Sichtung außerhalb des Ausschnitts.** Sie war am Handy nicht zu sehen. Der Plan zeigt sie jetzt kurz. Wer dabei selbst rollt, behält seinen Ausschnitt.
- **Reiseverlauf.** Nach dem Drehen oder Verkleinern des Fensters folgte er nicht mehr dem letzten Zug. Regressionstest vorhanden.
- **Ergebnis über dem Plan.** Zwischen 801 und 895 Pixeln Breite verdeckte es den Fundort. Regressionstest für fünf Breiten vorhanden.

**Nach dem ersten Push gefunden:** Im GitHub-Lauf #425 schlugen „Schnelle Tests“ und Viertel 3 der Node-Tests fehl. Der Kartengenerator nutzte `**` und `Math.hypot`. Beide dürfen je nach Node-Version und Betriebssystem in der letzten Stelle abweichen, und schon eine solche Abweichung verschiebt Häuser im Plan. `scripts/scotland-map/rechnen.mjs` rechnet beides mit genau festgelegten Schritten, ein Test verhindert den Rückfall. Das ausgelieferte Bild ist Byte für Byte dasselbe, die Version bleibt 3.49.0.

**Altbestand, unverändert:** Verlässt ein Detektiv die Partie, rücken die Nummern der übrigen nach.
