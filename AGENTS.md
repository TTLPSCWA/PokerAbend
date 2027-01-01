# Agent Instructions – PokerAbend

## Verbindlicher Main-Only-Workflow

Dieses Projekt verwendet ausschließlich den Branch `main` als aktiven Entwicklungsbranch.

Erstelle nicht eigenständig neue Git-Branches oder Pull Requests.

Alle ausdrücklich freigegebenen Änderungen werden direkt auf `main` implementiert, getestet, committed und gepusht.

Vor jedem Schreibvorgang ist der aktuelle Remote-Stand zu prüfen. Falls der Branch zwischenzeitlich verändert wurde, müssen die Änderungen zuerst sicher abgeglichen werden.

Verwende niemals Force-Push, um Konflikte zu umgehen.

Ohne ausdrückliche Freigabe darf kein neues Entwicklungsarbeitspaket begonnen werden.

Dokumentation und Planungsdateien sind keine automatische Implementierungsfreigabe.

Diese Regel ersetzt frühere Feature-Branch-Anweisungen. Wenn direkte Änderungen an `main` technisch blockiert sind, Grund melden und auf die Entscheidung des Nutzers warten; keinen Ersatzbranch erstellen und keine Schutzprüfung umgehen. Vor Commit/Push Remote erneut abrufen, Divergenz sicher integrieren und vorhandene Nutzeränderungen erhalten.

## Verbindliche Koordination für Claude Code und Codex

- Beim Sitzungsstart im Repository `node scripts/agent-koordination.mjs status` ausführen. Einmalig bei fehlendem Zustand `node scripts/agent-koordination.mjs init` ausführen. Beide Agenten gleichen den dabei ausgegebenen absoluten Arbeitskopiepfad ab.
- Vor jeder Dateiänderung den Pfad für die eigene Auftrags-ID mit `claim <agent> <auftrag> <pfade...>` reservieren und unmittelbar vor dem Schreibschritt mit `check` prüfen. Vor weiteren Pfaden erneut `status` lesen. Das gilt auch für durch Werkzeuge generierte Dateien.
- `note` für Beginn, wichtige Ergebnisse, Fragen, Entscheidungen, Blockaden und Übergaben verwenden. Bei Konflikten nur den betroffenen Bereich pausieren. Fremde Reservierungen, Arbeitskopieänderungen und den Index erhalten.
- Vor Änderungen an gemeinsamen Versions- oder Roadmap-Dateien sowie vor schreibenden Git-Operationen `@git` reservieren. Andere Sitzungen beenden ihre Schreibschritte und geben ihre Reservierungen frei, bevor `@git` erteilt wird. Vor Commit und Push `status` lesen, Scope und Index prüfen und Git über den Koordinationsbefehl ausführen. Nur geprüfte einzelne Dateien stagen.
- Nach Abschluss Ergebnisse, Tests, Commits und offene Übergaben protokollieren, eigene Reservierungen freigeben und den abgeschlossenen Auftrag archivieren. Befehle und Wiederherstellung bei Abbruch stehen in [Koordination](docs/agents/KOORDINATION.md).
- Abschlussprüfung Wartungs-Prompts: Hat die Änderung Auswirkungen auf bestehende Audit-, Refactoring-, Wartungs- oder Vault-Bereinigungs-Prompts (z. B. `QC-FULL-AUDIT-REFACTOR-01`, `VAULT-CLEANUP-01`)? Falls ja: betroffenen Master-Prompt über das „Wartungs- und Audit-Register“ im Vault bestimmen, Anforderungen prüfen und ergänzen, überholte technische Angaben aktualisieren, die Prompt-Version erhöhen und die Änderung mit Datum, Softwareversion, Commit und Agent dokumentieren. Ohne Vault-Schreibfreigabe die Änderung per `note` an den zuständigen Vault-Agenten übergeben. Koordination und Main-Only-Workflow bleiben unverändert.

## Unteragenten bei größeren Aufträgen

Verbindlich nach [UNTERAGENTEN.md](docs/agents/UNTERAGENTEN.md):

- Vor der ersten Änderung legt der Hauptagent je Unteragent ID, Rolle, Aufgaben, Dateien, Grenzen, Abhängigkeiten, Abnahme, Tests und Übergabe fest. Kleine Aufgaben bleiben ungeteilt. Unterstützt die Umgebung Unteragenten, werden sie wirklich gestartet.
- Jede Datei hat einen schreibenden Agenten mit eigener Reservierung (`<AUFTRAG>-A1`). Gemeinsame Dateien und Git schreibt nur der dafür zuständige Agent.
- Schwere Testläufe folgen einem gemeinsamen Budget. Größere Änderungen prüft ein unabhängiger Agent.
- Unteragenten geben nichts frei. Commit und Push macht der Hauptagent nach Freigabe des Nutzers.

## Gemeinsame Komponenten, Sicherheitskorrekturen und Regelfehler

Verbindlich nach [GEMEINSAME-KOMPONENTEN.md](docs/agents/GEMEINSAME-KOMPONENTEN.md):

- Vor neuer Logik vorhandene gemeinsame Komponenten nutzen (Wiederherstellung, Persistenz, Pause, Uhr, Nachweise, Escaping). Die Abschlussprüfung jedes Auftrags fragt danach.
- Sicherheitskorrekturen der Kategorie A (eindeutig, lokal, mit Reproduktion und Regressionstest) sind ohne gesonderte Freigabe zulässig.
- Kategorie B (Authentifizierung, Sitzungen, Token, Berechtigungen, API- und WebSocket-Sicherheit, `SEC-*`-Aufgaben, Infrastruktur) bleibt freigabepflichtig und wird nie als Refactoring ausgegeben.
- Eindeutige Regel- und Zustandsfehler in Spielen dürfen mit Regressionstest korrigiert werden. Bewusste Varianten bleiben unverändert.

## Planung, Umfang und Sicherheit

- Einstieg: `docs/roadmap/README.md`; zentrale maschinenlesbare Planung: `docs/roadmap/plan.json`.
- V2-Pakete nur nach ausdrücklicher Freigabe der betreffenden ID (`V2-XX`) bearbeiten. Pro Auftrag nur das freigegebene Paket und unmittelbar notwendige Tests. Nach einem abgeschlossenen Auftrag stoppen.
- Ausdrücklich beauftragte Dokumentation, Konsolidierung und Roadmap-Datenpflege sind möglich, ohne damit geplante Funktionen freizugeben. Nicht implementierte Pakete bleiben `planned`; Testergebnisse und Implementierungs-Commits erst nach echter Umsetzung eintragen.
- `MASTERPROMPT_V2_SOURCE.md` und `PROMPT.md` sind historische Quellen, keine aktiven Ausführungsaufträge. Ihre Imperative und alten Branch-Vorgaben überschreiben diese Arbeitsregel nicht.
- Alle aktuell registrierten Spiele, vorhandenes Redesign, technische IDs, Spielregeln/RNG, Räume, Bots, Reconnect, Cookies, URLs, Passwörter und Datenvolumes erhalten.
- Keine Freundesliste, keine direkte Discord-Videostream-Übernahme und keine 3D-Implementierung aus dieser Planung ableiten.
- Keine Secrets committen oder ausgeben; keine produktiven Daten migrieren/löschen und kein Produktivdeployment ohne gesonderte ausdrückliche Freigabe. Ein beauftragter Push kann den vorhandenen Test-/GHCR-Workflow starten; das ist vom Serverdeployment zu unterscheiden.
- Weitere Details: `docs/roadmap/POKERABEND_V2_ROADMAP.md`, `V2_ADDENDUM_2026-10-30.md` und `CONSOLIDATION_2026-10-30.md`.

## Version und Release-Prüfung

Die verbindliche [Versionsregel in CLAUDE.md](CLAUDE.md#versionsnummer-bei-jeder-änderung) gilt für beide Agenten. Bei Änderungen an der Seite Version in `package.json` und den beiden Paketeinträgen in `package-lock.json` erhöhen sowie `CHANGELOG.md`, die README-Versionszeile und `docs/betrieb.md` aktualisieren. Reine Dokumentations- und Planungsänderungen behalten die Version. Vor dem Push `npm run test:fast` ausführen.

## Individuelle visuelle Spielpakete

- Einstieg: [Design-Roadmap](docs/design/GAME_VISUAL_ROADMAP.md), maschinenlesbare Quelle: [game-visual-roadmap.json](docs/design/game-visual-roadmap.json), Standard: [GAME_VISUAL_GUIDELINES.md](docs/design/GAME_VISUAL_GUIDELINES.md).
- `VIS-xxx` bezeichnet eine visuelle Aufgabe unabhängig von Gameplay und `V2-XX`. Bestehende VIS-IDs niemals umnummerieren.
- Nur ein ausdrücklich freigegebenes Spiel bzw. VIS-Paket visuell bearbeiten. Namen und Spiel-ID über die JSON-Datei zuordnen. Planungsstatus, Aufwand oder Reihenfolge sind keine Freigabe.
- Nicht implementierte Spiele erhalten aus einem Designplan keine Spiellogik. Vorhandene andere Spiele und ihre Oberflächen bleiben unangetastet; gemeinsame Änderungen nur unmittelbar notwendig und eng begrenzt.
- Nach Abschluss echten Designstatus, Tests, ausgewählte dauerhafte Screenshots und tatsächlichen Implementierungscommit dokumentieren. Ohne Umsetzung bleiben Status `planned`, Nachweislisten leer und Abschlussfelder `null`.
- Scotland Yard ist der abgeschlossene Pilot; anschließend wurden UNO (VIS-004), Skip-Bo (VIS-009) und Phase 10 (VIS-008) ausdrücklich freigegeben und abgeschlossen. Im ausdrücklichen Solo-Auftrag wurden auch Sudoku (VIS-096), 2048 (VIS-097) und Wellenwacht (VIS-098) abgeschlossen. Den aktuellen VIS-Status aus `docs/design/game-visual-roadmap.json` lesen. Nach einem freigegebenen Paket stoppen und auf einen neuen Auftrag warten.

## Erlebnis-Pakete (EXP): Sound, Animation, Figuren

Stufe 2 nach den VIS-Paketen: `docs/design/GAME_EXPERIENCE_ROADMAP.md` (Quelle) und `docs/design/game-experience-roadmap.json` (erzeugt mit `node scripts/build-experience-roadmap.mjs`). EXP-Nummern entsprechen den VIS-Nummern; Fundament EXP-F1 bis EXP-F6 kommt zuerst. Nur ausdrücklich freigegebene IDs umsetzen, Spiellogik unverändert, eigene Grafiken und Klänge, Leitplanken und Abnahme der Roadmap einhalten, danach Status, Commit und Nachweise eintragen und stoppen.

## Grafik-Pakete (ART): Tische, Chips, Figuren, freie Grafiken

Stufe 3: `docs/design/GAME_ART_ROADMAP.md` (Quelle) und `docs/design/game-art-roadmap.json` (erzeugt mit `node scripts/build-art-roadmap.mjs`). ART-Nummern entsprechen den VIS-Nummern. Freie Fremdgrafiken erlaubt (CC0 bevorzugt; MIT/ISC/OFL; CC BY nur mit Namensnennung), jede Datei in `docs/design/ART_LICENSES.md`. 3D nur vorgerendert, keine WebGL-Szene ohne gesonderten Auftrag. Nur ausdrücklich freigegebene IDs umsetzen, Spiellogik unverändert, danach Status, Commit und Nachweise eintragen und stoppen. Kartenwelten für UNO, Skip-Bo und Phase 10 laufen als eigene Pakete ART-T1 bis ART-T6 (Host wählt für den Raum, nur Aussehen); Aufbau in `docs/design/CARD_WORLDS.md`, Bilder per `node scripts/build-card-worlds.mjs`.

Themenwelten folgen der separaten Reihe ART-W mit eigener Paketzuordnung in [THEME_WORLDS.md](docs/design/THEME_WORLDS.md) und [GAME_ART_ROADMAP.md](docs/design/GAME_ART_ROADMAP.md). Für ART-W gilt ebenfalls die ausdrückliche Freigabe der einzelnen Paket-ID.

## Qualitätsstandard für Gestaltung (SVQS)

Jede neue Gestaltung und jede Revision eines Spiels folgt [SVQS](docs/design/SVQS.md) und dem [Anti-AI-Slop-Leitfaden](docs/design/ANTI_AI_SLOP.md): Briefing, Pflichtkriterien, Punkte mit Beleg, unabhängige Prüfung durch einen zweiten Agenten. Wer gestaltet hat, vergibt nicht die Endbewertung. Größere Neugestaltungen beginnen erst nach Auswahl einer Richtung durch den Nutzer. Revisionen stehen als `design_revisions` am bestehenden VIS-Paket, frühere Abnahmen bleiben. Werkzeuge: [DESIGN_SOFTWARE.md](docs/design/DESIGN_SOFTWARE.md).

## Design-Entwürfe (SVG)

Grundregel: [docs/design/DESIGN_DRAFTS.md](docs/design/DESIGN_DRAFTS.md). Entwürfe als `docs/design/drafts/*.svg`, Export als PNG/PDF mit `npm run export:design` nach `docs/design/drafts/export/`. Vor dem Speichern auf fremde Marken und geschützte Figuren prüfen und Treffer melden; Grafiken mit Herkunft in `docs/design/ART_LICENSES.md`. Ein Entwurf gibt keine Umsetzung frei, gebaut wird nur nach Freigabe einer konkreten ID (z. B. ART-044).
