# Unteragenten: große Aufträge aufteilen

Verbindlich für Claude Code, Codex und weitere Agenten. Auftrag: MULTI-AGENT-ORCHESTRATION-01, Fassung 1.0 vom 31.12.2026. Freigaben, Main-Only-Workflow und [Koordination](KOORDINATION.md) gelten unverändert. Dieser Standard gibt nichts zur Umsetzung frei und startet keinen abgeschlossenen Auftrag neu.

## Wann aufteilen

| Auftrag | Unteragenten |
| --- | --- |
| Kleine Einzelaufgabe | keine |
| Mittlere Aufgabe | 2 bis 4 |
| Größere Entwicklungsaufgabe | 5 bis 8 |
| Projektweiter Audit | 8 bis 12 |

Das sind Richtwerte, keine Quoten. Mehr Agenten lohnen sich nur, wenn die Bereiche wirklich unabhängig sind und Rechner und Nutzungskontingent reichen. Wünscht der Nutzer sparsames Arbeiten, hat das Vorrang.

Kann die Umgebung Unteragenten starten, werden sie wirklich gestartet. Eine nur beschriebene Aufteilung zählt nicht. Kann sie es nicht, steht das im Auftrag, zusammen mit der gewählten Ersatzlösung, zum Beispiel nacheinander bearbeiteten Bereichen.

## Plan vor dem Start

Bei jedem größeren Auftrag legt der Hauptagent vor der ersten Änderung eine Tabelle an. „Nutze Unteragenten“ genügt nicht, auch nicht in Aufträgen, die an andere Agenten weitergegeben werden.

| Feld | Inhalt |
| --- | --- |
| ID | Auftrags-ID mit Endung, zum Beispiel `VIS-012-A1` |
| Rolle | siehe unten |
| Aufgaben | was genau zu tun ist |
| Dateien | Pfade, für die der Agent verantwortlich ist |
| Erlaubt / nicht erlaubt | Grenzen der Änderungen |
| Hängt ab von | andere Agenten oder Ergebnisse |
| Ergebnis und Abnahme | woran man erkennt, dass es fertig ist |
| Tests | welche, und wer sie startet |
| Übergabe | wann und an wen |

Der Plan steht in der Aufgabennotiz im Vault oder, ohne Vault-Zugang, in einer `note` der Koordination.

**Rollen nach Bedarf:** Architektur und gemeinsame Komponenten, Frontend, Backend, Spielmechanik, UI und Design, Grafiken, Testautomatisierung, Sicherheit, Leistung, unabhängiges Review, Dokumentation und Vault. Spielaufgaben nach Kategorie, technischer Abhängigkeit oder getrennten Ordnern teilen.

## Aufgaben des Hauptagenten

Er plant, verteilt, reserviert, legt gemeinsame Schnittstellen fest, löst Konflikte, führt zusammen, nimmt technisch ab und spricht mit dem Nutzer. Delegierte Arbeit macht er nicht noch einmal. Er prüft sie an Nachweisen und Stichproben. Sicherheitsbefunde und fachliche Verdachtsfälle prüft er selbst im Code.

Wird ein Agent fertig oder ist er blockiert, verteilt der Hauptagent neu und passt die Reservierungen an.

## Dateien und Git

- Jede Datei hat genau einen schreibenden Agenten. Jeder schreibende Unteragent reserviert unter seiner eigenen ID: `node scripts/agent-koordination.mjs claim claude VIS-012-A1 <Pfade>`.
- Gemeinsame Dateien ändert nur der dafür benannte Agent, die anderen melden ihm ihre Wünsche. Das betrifft gemeinsame CSS- und JavaScript-Module, Übersetzungen, Spielregistrierung, Konfiguration, Auditregister, Versionsdateien, Changelog, Roadmaps und Vault-Register.
- Git-Schreibzugriffe macht nur der Hauptagent. Dafür geben die Unteragenten ihre Reservierungen frei, danach reserviert er `@git`.
- Keine neuen Branches, keine dauerhaften Kopien des Repositorys, kein eigenmächtiges Reset, Clean oder Stash-Pop.

## Rechner und Tests

Agenten dürfen parallel arbeiten, schwere Prozesse nur nach Plan. Volle Browserläufe, Builds, Solver und Leistungsmessungen startet der Hauptagent oder der Agent, den er dafür nennt.

- **Budget:** Der Hauptagent legt vorher fest, wie viele Browser-Worker, Node-Prozesse und Testserver zusammen laufen. Er berücksichtigt CPU, Arbeitsspeicher, GPU, Datenträger und Nutzungskontingent.
- **Startwert für den aktuellen Rechner (8 Kerne):** höchstens 4 Browser-Worker zusammen. In GAME-DESIGN-ROLLOUT-01 brauchten Läufe mit 6 Workern gut 30 Wiederholungen, Läufe mit 4 fast keine.
- **Ports und Ausgaben:** Die Testhelfer lassen den Port vom System vergeben. Wer einen Server von Hand startet, bekommt einen eigenen Port. Jeder gleichzeitige Playwright-Lauf braucht ein eigenes `--output`.
- **Leistung** nur ohne andere Last messen.
- **Zeitüberschreitungen** sind nicht von selbst „Rechner überlastet“. Fehlermeldung und die Messung aus `test/ui/machine-watch.js` lesen, den Test allein wiederholen und den Grund festhalten. Bleibt er allein rot, ist es ein Fehler.
- Kein Test wird gelockert oder entfernt, damit er unter Last grün wird.

## Unabhängige Prüfung

Wer etwas gebaut hat, nimmt es nicht allein ab. Bei größeren Aufträgen prüft ein lesender Review-Agent: Seiteneffekte, gemeinsame Schnittstellen, falsche Annahmen, Regressionen, Sicherheit, doppelte Umsetzung, unnötige Komplexität, entfernte oder gelockerte Tests. Bei Gestaltung zusätzlich [SVQS](../design/SVQS.md), [Anti-AI-Slop](../design/ANTI_AI_SLOP.md), einheitliches Bild, Bedienbarkeit und Fenstergrößen.

## Abschlussbericht je Unteragent

Kurz und prüfbar: erledigte Aufgaben, geänderte Dateien, gefundene und behobene Befunde, gelaufene Tests mit Ergebnis, offene Probleme, Abhängigkeiten, Nachweise, freigegebene Reservierungen. Der Hauptagent macht daraus einen Gesamtbericht.

## Auswertung bei größeren Aufträgen

Der Gesamtbericht nennt: Zahl der Unteragenten, wirklich parallel bearbeitete Bereiche, blockierte Aufgaben, Doppelarbeit, Konflikte, wiederholte Tests, Auslastung und, soweit gemessen, die Gesamtdauer. Daran richtet sich die Aufteilung beim nächsten Mal. Beschleunigungen nur nennen, wenn sie gemessen sind.

## Freigaben

Unteragenten haben keine Release-Freigabe. Commit und Push macht nur der Hauptagent nach ausdrücklicher Freigabe des Nutzers. Keine Sicherheitsänderungen ohne Freigabe, kein SSH-Zugriff, kein Produktivdeployment. Das Live-Deployment macht der Projektinhaber von Hand.
