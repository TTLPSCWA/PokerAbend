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
