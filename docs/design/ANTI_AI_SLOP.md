# Anti-AI-Slop-Leitfaden

Stand: 30.12.2026, Fassung 1.1. Teil des [SVQS](SVQS.md), Pflichtkriterium P8.

Gemeint ist Gestaltung, die nach Standardausgabe eines Generators aussieht: austauschbar, überladen, ohne Bezug zum Spiel. Der Leitfaden gilt für alle Oberflächen, Bilder und Texte, egal ob von einem Menschen, einem Agenten oder einem Bildmodell.

## Grundfrage

Zu jedem auffälligen Element muss es eine Antwort geben: **Was erfährt oder tut man dadurch in diesem Spiel?** Ohne Antwort fällt es weg. Ein Stilmittel aus der Liste ist erlaubt, wenn es im Briefing steht und zur Welt des Spiels gehört. Beispiel: Leuchten darf in einer nächtlichen Stadt die erreichbaren Straßen zeigen. Als Schein um einen Knopf hat es keine Aufgabe.

## 1. Oberfläche

| Merkmal | Ausschluss, wenn | Prüfung |
| --- | --- | --- |
| Verläufe | Farbverlauf als Hintergrund oder Knopffüllung ohne Lichtquelle im Bild | Jeder Verlauf im CSS ist im Briefing begründet |
| Neon und Schein | Leuchtrand an Bedienelementen als Dekoration | `box-shadow` und `text-shadow` mit Farbe einzeln ansehen |
| Milchglas | Unscharfer Hintergrund hinter Karten | `backdrop-filter` kommt nicht vor oder ist begründet |
| Gerundete Kästen | Fast alle Inhalte liegen in gleichen Kästen mit gleicher Rundung | Inhalt ohne Rahmen denkbar? Dann ohne Rahmen |
| Pillen | Status, Filter und Knöpfe haben dieselbe Kapselform | Höchstens eine Bedeutung je Form |
| Kleine Versalzeile | Gesperrte Großbuchstaben über Überschriften | Kommt nicht vor |
| Symbole | Symbol vor jeder Zeile, ohne Unterscheidung zu leisten | Symbol weglassen. Fehlt etwas, bleibt es |
| Zierrahmen, Ecken, Trennlinien | Schmuck ohne Trennung oder Zuordnung | Weglassen und vergleichen |
| Zahlenkacheln | Große Zahl mit kleiner Beschriftung, dreimal nebeneinander | Hilft die Zahl bei einer Entscheidung? |
| Partikel | Schwebende Punkte, Funken, Staub | Nur als Folge eines Spielereignisses |

## 2. Bilder

Jedes Bild wird vor der Übernahme bei 100 und 200 Prozent angesehen. Ein Treffer bedeutet: überarbeiten oder verwerfen.

- [ ] Licht kommt überall aus derselben Richtung, Schatten passen dazu.
- [ ] Perspektive und Maßstab stimmen: Türen, Fenster, Figuren, Gegenstände.
- [ ] Hände, Gesichter, Kleidung und Mechanik sind anatomisch und technisch möglich.
- [ ] Keine sichtbaren Objektgrenzen: kein Rechteck, keine Platte und kein Farbsprung um ein eingesetztes Gebäude oder Objekt. Prüfung ohne Beschriftung und Linien, mindestens dreifach vergrößert. Bei einem Treffer die Ursache im Aufbau suchen (Zuschnitt, Bodenfarbe, Perspektive) und nicht überdecken.
- [ ] Muster wiederholen sich nicht sichtbar, Kanten verschmelzen nicht.
- [ ] Keine Schrift, keine Scheinschrift und keine Logos im Bild. Ausnahme: gesetzte, geprüfte Beschriftung auf echtem Spielmaterial, das ohnehin aus dem Spiel stammt.
- [ ] Das Motiv zeigt eine Situation dieses Spiels. Allgemeine Fantasy-, Kino- oder Stimmungsbilder genügen nicht.
- [ ] Hintergrund und Figur sind aus einer Welt, Schärfe und Körnung passen zusammen.
- [ ] Die Aussage trägt auch bei 160 Pixel Breite.
- [ ] Keine erkennbare Nähe zu Schachteln, Plänen, Figuren oder Marken fremder Spiele.

**Bilder aus Bildmodellen** kommen nie ungeprüft in den Produktivcode. Zusätzlich zu [ART_LICENSES.md](ART_LICENSES.md) werden festgehalten: Werkzeug, Modell mit Version, Lizenz des Modells, Eingabetext, Startwert und Einstellungen, Ausgangsbilder, Nachbearbeitung und prüfende Person. Verworfene Entwürfe werden gelöscht. Bisher enthält das Projekt aus diesem Auftrag kein Bild aus einem Bildmodell.

## 3. Typografie

- Höchstens zwei Familien je Spiel, lokal eingebunden, als Teilmenge.
- Jede Rolle hat Größe, Gewicht, Zeilenhöhe und Laufweite. Mehr als sechs Größen brauchen einen Grund.
- Nichts unter 14 Pixel. Spielrelevante Zahlen ab 16 Pixel.
- Ziffern stehen in Tabellen untereinander (`tabular-nums`). Mediävalziffern nicht für Stationsnummern, Punkte oder Uhren.
- Hierarchie entsteht durch Größe, Gewicht und Platz. Farbe und Versalien kommen erst danach.
- Die Schrift passt zur Welt des Spiels. Eine Serifenschrift allein macht nichts hochwertig.

## 4. Texte

- Der Text nennt, was passiert, und was als Nächstes zu tun ist: „Station im Plan antippen“.
- Nicht verwenden: Werbesätze („Tauche ein“, „Erlebe“), dramatische Paare aus zwei Kurzsätzen („Eine Stadt. Ein Geheimnis.“), Dreierreihen aus Adjektiven, Ausrufezeichen ohne Anlass, Gedankenstriche als Effekt.
- Fachwörter der Spielwelt sind erwünscht, wenn sie den Ablauf erklären: „Fahrschein“, „Meldung“.
- Ein Begriff bleibt in Oberfläche, Regeln und Verlauf derselbe.
- Tooltips und Bildbeschreibungen verraten keine geheime Lage.

## 5. Gesamteindruck

- [ ] **Tauschprobe:** Farben und Titel eines anderen Spiels einsetzen. Passt es ebenso gut, fehlt die eigene Idee.
- [ ] **Weglassprobe:** Die drei auffälligsten Schmuckelemente ausblenden. Fehlt beim Spielen nichts, bleiben sie weg.
- [ ] **Graustufenprobe:** Hierarchie und Zustände bleiben erkennbar.
- [ ] **Nachbarprobe:** Vier weitere Spiele daneben legen. Aufbau und Stimmung unterscheiden sich.

## Ergebnis der Prüfung

Die Prüfung notiert Fundstelle, Merkmal und Entscheidung. Erlaubt ist „behoben“ oder „begründet, siehe Briefing“. „Gefällt mir“ reicht nicht als Begründung. Wer gestaltet hat, füllt die Liste zuerst aus. Die unabhängige Prüfung macht es danach erneut, ohne die erste Fassung zu lesen.
