# Designwerkzeuge: Prüfung und Empfehlung

Stand: 30.12.2026. Auftrag: GAME-DESIGN-MASTERPLAN-01, Teil SOFTWARE-EVALUATION-01. Es wurde nichts installiert und kein Konto angelegt.

## Empfehlung

**Mit den vorhandenen Werkzeugen weiterarbeiten.** Für die Entwürfe und die Umsetzung von Scotland Yard hat nichts gefehlt:

1. **Blender 4.5.3 LTS**, bereits installiert, ohne Oberfläche per Python-Skript. Es rendert Spielwelten und Gegenstände als Standbilder. Ausgeliefert wird nur das fertige WebP.
2. **SVG, HTML und CSS** für Spielpläne, Zeichen und Oberflächen, direkt mit echten Spielzuständen.
3. **Chromium aus Playwright**, bereits im Repository, für Vorschaubilder, Messungen und die Umwandlung in WebP.

**Eine kleine Ergänzung lohnt sich später:** `sharp` als Entwicklungsabhängigkeit für AVIF und genauere Bildgrößen, sobald mehrere Spiele Titelbilder bekommen. Bis dahin genügt der vorhandene Weg.

**Nur bei konkretem Bedarf:** Krita, wenn jemand von Hand malt. Inkscape, wenn jemand Vektorgrafiken von Hand zeichnet.

**Derzeit nicht:** Figma, Penpot, ComfyUI mit lokalen Bildmodellen, Blender-MCP. Begründung in der Übersicht.

## Lohnt sich Blender für vorgerenderte Objekte?

Ja. Zwei Titelbilder der ersten Entwurfsrunde für Scotland Yard stammten aus Skripten, die sich mit geänderten Werten erneut ausführen lassen. Licht, Perspektive und Maßstab stimmen durch das Verfahren. Ein Bild in voller Größe entsteht auf der vorhandenen Grafikkarte lokal, und im Browser bleibt ein WebP zwischen 43 und 300 KB ohne 3D-Bibliothek übrig. Grenzen: Figuren und Gesichter sind aufwendig, und jedes Motiv braucht mehrere Durchgänge mit Sichtprüfung. Für Stadtpläne ist SVG besser: Bei 50 bis 100 Pixeln Gebäudebreite sind gerenderte Schatten kaum zu sehen, und das Bild hat eine feste Auflösung ([Vergleich](SCOTLAND_YARD_HERITAGE.md)).

## Vorhandene Ausstattung

Eine Grafikkarte mit 10 GB Speicher. Installiert sind Blender 4.5.3, Node 24.22, Python, Docker Desktop und Chromium über Playwright. Nicht installiert sind Figma, Penpot, Inkscape, Krita, ComfyUI, GIMP, ImageMagick und ffmpeg.

## Übersicht

| Werkzeug | Zweck und Qualität | Lizenz und Kosten | Hardware und Speicher | Lokal, Datenschutz | Automatisierung | Export | Einbindung und Wartung | Urteil |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **SVG, Canvas und 3D im Projekt** | Pläne, Zeichen, Oberfläche. Sehr gut für Klares, begrenzt für Atmosphäre | Eigener Code, 0 € | Keine | Lokal | Vollständig | SVG, WebP, PDF | Vorhanden | **Behalten** |
| **Blender 4.5.3 LTS** | Vorgerenderte Welten und Objekte. Hoch, wenn Licht und Kamera geprüft werden | GPL, 0 €. Eigene Ergebnisse gehören dem Projekt | Grafikkarte reicht, Programm schon vorhanden | Lokal | Kommandozeile und Python. Ein MCP-Server existiert, verlangt aber Blender 5.1 und führt fremd erzeugten Code ungeschützt aus | PNG, EXR, GLB | Skripte gehören zum Bild, LTS-Fassung beibehalten | **Behalten**, ohne MCP |
| **sharp 0.35** | Verkleinern, WebP, AVIF. Keine Gestaltung | Apache-2.0, 0 € | Gering | Lokal | Node-Bibliothek | WebP, AVIF, PNG | Eine Entwicklungsabhängigkeit | **Später**, bei mehreren Titelbildern |
| **svgo 4.1** | SVG verkleinern | MIT, 0 € | Gering | Lokal | Kommandozeile | SVG | Eine Abhängigkeit. Unsere SVG entstehen schon knapp aus Skripten | Nicht nötig |
| **Inkscape 1.4.4** | Vektorgrafik von Hand | GPL, 0 € | Gering | Lokal | Kommandozeile mit Aktionen | SVG, PNG, PDF | Zusatzprogramm | Bei Bedarf |
| **Krita 5.3.2** | Malen und Retusche von Hand. Hoch, hängt an der malenden Person | GPL-3.0, 0 €, gewerbliche Nutzung der Bilder erlaubt | Gering | Lokal | Eingeschränkt | PNG, PSD, KRA | Zusatzprogramm | Bei Bedarf |
| **Penpot 2.19** | Gemeinsame Oberflächenentwürfe mit Komponenten | MPL-2.0, selbst betrieben 0 € | Mehrere Docker-Container | Selbst betreibbar | API, offizieller MCP-Server | SVG, PNG, PDF, CSS | Eigener Dienst mit Updates und Sicherung | Nein. Zweite Quelle neben dem Code, kein Gewinn bei einer Person |
| **Figma** | Wie Penpot, großes Umfeld | Kostenlos mit Grenzen. Professional 16 $ je Vollplatz und Monat | Gering | Cloud, Entwürfe liegen beim Anbieter | API und MCP-Server. Umfang im kostenlosen Tarif nicht bestätigt | SVG, PNG, PDF | Konto und Anbieterbindung | Nein. Gleicher Grund, dazu Cloud |
| **ComfyUI 0.50** | Ablaufsteuerung für lokale Bildmodelle | GPL-3.0, 0 € | Rund 10 GB für die Umgebung, dazu 20 bis 60 GB je Modell | Lokal | HTTP-Schnittstelle mit JSON-Abläufen | PNG | Häufige Änderungen, Python-Umgebung, Erweiterungen mit eigenem Risiko | Derzeit nein |
| **Lokale Bildmodelle** | Skizzen, Texturen, Hintergründe. Ergebnisse schwanken, gleiche Gegenstände über mehrere Bilder sind schwierig | Z-Image-Turbo, FLUX.2 klein 4B und Qwen-Image-2512: Apache-2.0. FLUX.2 klein 9B und Qwen-Image 2.1: nicht für gewerbliche Nutzung | 10 GB reichen nur für verkleinerte Fassungen von Z-Image-Turbo und FLUX.2 klein 4B | Lokal | Über ComfyUI | PNG | Prüfaufwand je Bild, volle Dokumentation nach Leitfaden | Derzeit nein |

Angaben zu Preisen, Fassungen und Lizenzen stammen von den Anbieterseiten, abgerufen am 30.12.2026. Der Speicherbedarf für ComfyUI ist geschätzt. Die Laufzeit der Modelle auf dieser Grafikkarte wurde nicht getestet.

## Wann ein Bildmodell sinnvoll wird

Wenn ein Spiel ein Motiv braucht, das weder gezeichnet noch modelliert vertretbar ist, etwa Figuren mit Mimik. Dann genügt ein begrenzter Versuch mit einem Apache-2.0-Modell, eigener Freigabe für den Download, einer Obergrenze für Speicher und höchstens einem Spiel. Entschieden wird am Ergebnis nach dem [Anti-AI-Slop-Leitfaden](ANTI_AI_SLOP.md).

## Quellen

[Figma Preise](https://www.figma.com/pricing/), [Figma MCP](https://help.figma.com/hc/en-us/articles/33459875669015), [Penpot](https://github.com/penpot/penpot), [Penpot MCP](https://penpot.app/ai/mcp-server), [Blender-MCP im Vergleich](https://www.strayspark.studio/blog/official-blender-mcp-server-comparison-2026), [Inkscape](https://inkscape.org/release/), [Krita Lizenz](https://krita.org/en/about/license/), [Krita 5.3.2](https://krita.org/en/posts/2026/krita-5.3.2-released/), [ComfyUI](https://github.com/comfyanonymous/ComfyUI), [Z-Image-Turbo](https://huggingface.co/Tongyi-MAI/Z-Image-Turbo), [FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B), [Qwen-Image-2512](https://huggingface.co/Qwen/Qwen-Image-2512), [sharp](https://www.npmjs.com/package/sharp). Die Lizenzseite von blender.org war nicht abrufbar, die Angabe GPL stammt aus der installierten Fassung.
