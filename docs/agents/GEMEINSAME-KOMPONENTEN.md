# Gemeinsame Komponenten und Sicherheitskorrekturen

Verbindlich für Claude Code, Codex und weitere Agenten. Ergänzt `AGENTS.md` und `CLAUDE.md`. Freigaberegeln und Main-Only-Workflow bleiben davon unberührt.

## Vor jeder neuen Funktion: Gibt es das schon zentral?

Vor dem Schreiben neuer Logik prüfen, ob eine der folgenden Komponenten den Fall abdeckt. Neue Spiele und Funktionen nutzen sie, statt sie zu kopieren. Wer eine nötige Abweichung findet, begründet sie im Code.

| Aufgabe | Gemeinsame Stelle | Wächter |
| --- | --- | --- |
| Raum wiederherstellen | `TurnRoom.restore` / `restoreInto` (`server/turn-room.js`) | `test/room-restore.test.js` verbietet Kopien |
| Tische speichern und laden | `server/room-store.js` | `test/room-store.test.js` |
| Spielpause: was erlaubt ist | `server/pause-policy.js`, aufgeschobene Abgänge in `BaseRoom` | `test/pause-policy.test.js`, `test/pause-server.test.js` |
| Timer, die die Pause beachten | `this.clock` (`server/room-clock.js`), nie direkt `setTimeout` im Raum | `test/game-pause.test.js` |
| Stichspiel-Serien | `games/trick-series-room.js` | `test/trick-series-room.test.js` |
| JSON-Schreibschutz | `rejectUnsafeWrite` | `test/write-guard.test.js` |
| Spielerlisten sortieren | `games/game-sort.js` | – |
| Nachweise mit Quell-Prüfsummen | `test/evidence-sources.js`, `scripts/archive-evidence-sources.mjs` ([Verfahren](../audit/NACHWEISE.md)) | `test/evidence-source-policy.test.js` |
| Spielernamen im Client | `esc()`, `BacklogKit.name`, Ausgaben von `hint()` sind HTML | `test/client-hint-escape.test.js` |
| Gleichzeitige Spielaktionen mit Frist | `TurnRoom.syncGroupTimer` (`server/turn-room.js`) | `test/game-pause.test.js` |
| Ressourcen einer Spielansicht freigeben | `onHide` bei `registerGame` oder `kitGame`, Größenüberwachung `Responsive.observe` mit Abmeldung, gemeinsame 3D-Architektur `createTableView` | `test/ui/three-d-table.spec.js`, Brett- und Arena-Lebenszyklustests |
| Separate Browser-Sitzung am gleichen Tisch | `openRoomPeer` (`test/ui/helpers.js`) wartet auf die erste Ansicht; Aufrufer schließt den zurückgegebenen Kontext | Mehrspieler- und Zuschauertests für Karten-, Brett- und Würfelspiele |
| Browser-Aktionsquittung | `expectRoomAction` oder `sendRoomAction` in `test/ui/room-action.js` | Echte Ablehnung, fehlende und ungültige Antwort in `test/ui/room-action.spec.js` |
| Test-Zufallsfolgen | `test/helpers/seeded-random.js` für vorhandene 32-Bit-Sequenzen und Ganzzahlabbildungen | `test/seeded-random.test.js` |
| Doppelter Code | `npm run audit:duplicates`, `scripts/audit-compare-methods.mjs` | – |

Abschlussprüfung jedes Auftrags: Wurde etwas neu geschrieben, das eine dieser Stellen schon kann? Wenn ja, die gemeinsame Stelle nutzen oder die Abweichung begründen.

## Sicherheitskorrekturen

**Kategorie A – eindeutige lokale Sicherheitskorrektur.** Darf ohne gesonderte Freigabe umgesetzt werden, wenn Fachlogik, Sicherheitsarchitektur und Berechtigungen unverändert bleiben. Beispiele:
- fehlendes HTML-Escaping und unsichere DOM-Ausgabe
- fehlende, bereits vorgesehene Eingabeprüfung
- vertrauliche Angaben in Fehlermeldungen
- fehlerhafte Ressourcenbereinigung
- lokale Umgehung einer schon festgelegten Schutzmaßnahme

Für Kategorie A gilt:
- Der Fehler ist reproduzierbar.
- Das Schutzprinzip ist eindeutig.
- Die Auswirkungen sind untersucht.
- Ein Regressionstest liegt vor.
- Die Änderung ist separat dokumentiert (Changelog, Laufprotokoll).

**Kategorie B – Sicherheitsarchitektur und Fachentscheidungen.** Nur mit ausdrücklicher Freigabe. Dazu gehören:
- Authentifizierung, Sitzungsdauer, Token und Schlüssel
- Reconnect-Konzept, WebSocket-Authentifizierung
- Berechtigungs- und Adminmodell
- API-Sicherheitsarchitektur, Verschlüsselung und Hashing
- laufende `SEC-*`-Aufgaben
- Infrastruktur und Produktivserver

Eine Änderung der Kategorie B wird nie als Refactoring oder lokale Fehlerkorrektur ausgegeben.

## Regelfehler in Spielen

Eindeutige Implementierungsfehler und unbeabsichtigte Zustandsfehler (z. B. Hänger nach einem Ausstieg) dürfen mit Reproduktion und Regressionstest korrigiert werden (Beispiel: `test/qc13-regeln.test.js`). Bewusste Varianten bleiben unverändert. Erkennbar sind sie an Tests, README-Abweichungen oder Regeltexten. Bei mehrdeutigen Regeln wird eine Entscheidungsvorlage erstellt.

## Lebenszyklus von 3D-Spielansichten

Kompatible 3D-Spiele nutzen `createTableView` und geben ihre Ressourcen über `onHide` frei.
Jeder Start besitzt seine Engine, seinen nativen WebGL-Kontext und seine Canvas-Elemente. Die
asynchrone Initialisierung ist abbrechbar. Ein alter Start greift nach dem Abbruch nur noch auf
eigene Ressourcen zu. Bei Kniffel liegen Rendering und sichtbare Präsentation auf verschiedenen Canvas.

Die Freigabe trennt Listener vor dem absichtlichen Kontextverlust und lässt die 2D-Darstellung
bedienbar. Tests prüfen Parken, Wiederaufnahme am selben Platz, vollständiges Verlassen und Wechsel
während des Ladens. Sie zählen erzeugte, explizit freigegebene und aktive Kontexte sowie aktive Engines
getrennt. Zusätzliche Engines oder eigene Lebenszyklen erfordern eine dokumentierte technische Begründung.
