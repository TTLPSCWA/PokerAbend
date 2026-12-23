# Statische Prüfung (ESLint)

```bash
npm run lint
```

Prüft rund 1.170 Dateien in etwa 20 Sekunden und endet bei jeder Meldung mit einem Fehler. `npm run test:fast` startet sie zuerst. Damit läuft sie vor jedem Image-Bau auch in der CI, am Workflow musste dafür nichts geändert werden.

Der Anlass: Eine Funktion war aus `core.js` entfernt und wurde in `poker.js` noch gebraucht (QC-F-1056), eine Spieloption fehlte bei UNO (QC-F-1055). Beides fiel erst im Browser auf. ESLint sieht immer nur eine Datei, deshalb liest die Konfiguration vorher aus dem Quelltext, was die Dateien einander bereitstellen.

| Datei | Inhalt |
| --- | --- |
| `eslint.config.js` | Einstieg für ESLint |
| `scripts/lint/config.mjs` | Regeln, Umgebungen, Ausnahmen |
| `scripts/lint/project-index.mjs` | gemeinsame Namen, Optionen der Baukästen, Mitglieder gemeinsamer Objekte, Exporte. Nichts davon ist von Hand gepflegt |
| `scripts/lint/rules.mjs` | drei eigene Regeln |
| `test/lint.test.js` | baut Fehler ein und verlangt, dass die Prüfung sie findet |

ESLint und die Namensliste `globals` sind Entwicklungswerkzeuge mit fester Version, das Image enthält sie nicht. ESLint 10 braucht Node 20.19, 22.13 oder ab 24.

## Umgebungen

| Bereich | Bekannte Namen |
| --- | --- |
| Server, Spielregeln, Skripte, Node-Tests | Node |
| Klassische Skripte der Seite (`index.html` und je Spiel eines) | Browser, `io` und die Namen der anderen Skripte. Die eigenen gelten als fremd, damit eine zweite Definition auffällt |
| Module im Browser (`public/idle`, `public/singleplayer`, `graphics/3d` …) | Browser und die Namen der Seite |
| Verwaltung (`server/admin`) | Browser, ohne die Skripte der Spiele |
| Service Worker, Physik-Worker | Worker |
| Browser-Tests, Aufnahme-Skripte | Node außen, Seite innen (`page.evaluate`) |

Wer im Browser `name`, `event`, `status` oder `top` schreibt und die eigene Variable vergessen hat, bekommt ohne Fehler `window.name`. Solche Namen sind dort nur als `window.name` erlaubt.

## Regeln

Aufgenommen ist nur, was einen echten Fehler bedeutet. Stil und Formatierung prüft hier nichts.

- **Namen:** nicht definiert, doppelt vergeben, vor der Zuweisung benutzt, Konstanten und Importe überschrieben
- **Ungenutztes:** Variablen, Importe, private Felder, Ausdrücke ohne Wirkung. Parameter bleiben frei, weil Rückrufe und geerbte Methoden sie vorgeben, ebenso `{ weg, ...rest }`
- **Doppeltes:** Schlüssel, Methoden, `case`, `else if`, Zuweisung und Vergleich mit sich selbst
- **Ablauf:** unerreichbarer Code, Bedingungen mit festem Ergebnis, vergessenes `break` oder `return`, `return` in `finally`
- **Fehlerbehandlung:** kein leeres `catch` ohne Grund, beim Weiterwerfen bleibt die Ursache erhalten (`cause`), geworfen wird immer ein `Error`
- **Vergleiche und Text:** `===` außer bei `== null`, `NaN`, `typeof`, ungültige Muster, `${…}` in normalen Anführungszeichen
- **Text als Code:** kein `eval`, kein `new Function`
- **`spieleabend/kit-options`:** Jedes Spiel gibt dem Baukasten mit, was dieser ohne Nachfrage verwendet. Optionen, die der Baukasten nicht kennt oder die kein Spiel mitgibt, fallen ebenfalls auf
- **`spieleabend/shared-members`:** `I18n.…`, `BacklogKit.…`, `kit.…` und andere gemeinsame Objekte: nur Mitglieder, die es gibt
- **`spieleabend/module-names`:** Datei und Name jedes Imports sind vorhanden, auch bei `await import()`

Geprüft und bewusst weggelassen:

| Regel | Grund |
| --- | --- |
| `no-useless-assignment` | meldete hier nur sichere Startwerte |
| `no-sparse-arrays`, `no-control-regex`, `no-regex-spaces`, `no-useless-escape` | bewusst so geschrieben oder reine Schreibweise |
| `require-atomic-updates`, `no-unmodified-loop-condition`, `no-promise-executor-return` | fast nur Fehlalarme. Die 28 Treffer von `require-atomic-updates` sind in RF-13 einzeln gelesen: Jede Stelle schützt eine Sperre, eine laufende Nummer oder eine Prüfung nach dem Warten. Den einen echten Fall dieser Art (Bestenliste am Tisch, QC-F-1108) meldete die Regel nicht |
| `no-implicit-globals`, `no-shadow`, `consistent-return`, `no-duplicate-imports` | widersprechen dem Aufbau der Seite oder sind Stilfragen |

## Nicht geprüft

- `public/vendor`, `public/assets`: fremde Bibliotheken und erzeugte Dateien
- `test/fixtures`, `games/*/fixtures`: eingefrorene Vergleichsstände. Eine Korrektur würde die Nachweise ungültig machen
- `artifacts`, `reports`, `test-results`: Ausgaben

## Eine Meldung ist unberechtigt

1. Zuerst prüfen, ob sich der Code klarer schreiben lässt.
2. Sonst eine einzelne Zeile ausnehmen und den Grund dazuschreiben: `// eslint-disable-next-line no-new-func -- führt nur den eigenen Quelltext aus`. Eine Ausnahme, die nichts mehr unterdrückt, ist selbst ein Fehler.
3. Eine Regel ganz abschalten nur mit Begründung in `scripts/lint/config.mjs`.

Derzeit gibt es drei solche Zeilen in Tests und eine Ausnahme für `server/auth-discord.js`: Die Discord-Anmeldung ist von Aufräumarbeiten ausgenommen, dort bleibt eine ungenutzte Variable (QC-F-1053).

Neue Spiele, gemeinsame Funktionen und Baukästen erkennt die Prüfung von selbst. Eine Option, die ein Baukasten nur in manchen Spielen braucht, liest er mit `?.` oder nach einer Abfrage. Lässt sich das nicht am Code erkennen, gehört sie mit Grund in `SOMETIMES` in `scripts/lint/rules.mjs`.
