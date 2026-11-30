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
