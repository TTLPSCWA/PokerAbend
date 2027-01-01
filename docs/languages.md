# Deutsch und Englisch

Stand: 25.12.2026, Version 3.39.0. Startseite, alle 96 Tische, die Einzelspiele, Meldungen, Anmeldung, Datenschutzseite und Verwaltung gibt es auf Deutsch und Englisch. In der Auswahl steht weiterhin „English (Beta)“, weil noch kein Mensch die Übersetzung im Ganzen gelesen hat ([was dabei zu prüfen ist](#sprachliche-abnahme-durch-einen-menschen)).

## Bedienung

- Die Sprache steht auf der Anmeldung, oben auf der Startseite, unter Einstellungen → Anzeige und am Tisch unter **Ich → Sprache**. In der Verwaltung steht sie in der Kopfzeile.
- Deutsch ist der Standard. Die Wahl liegt unter `poker:language` in diesem Browser, mit Konto zusätzlich in den Einstellungen. Jeder am Tisch wählt für sich, andere Tabs desselben Browsers übernehmen die Änderung.
- Umschalten lädt nichts neu und startet keine Runde. Entwürfe in Eingabefeldern, eine angefangene Zeichnung und der Fortschritt der Einzelspiele bleiben.
- Sperrt der Browser den lokalen Speicher, gilt die Wahl für die offene Seite.

## Was woher kommt

| Oberfläche | Text entsteht | Englische Fassung | Wächter |
| --- | --- | --- | --- |
| Feste Beschriftungen, Knöpfe, Tooltips, leere Zustände, Dialoge | Seite: `I18n.html`, `I18n.t`, `uiText`, `BacklogKit.tx` | `public/i18n-en.js` oder als Paar direkt daneben | `test/ui-texts.test.js` |
| HTML-Dateien (Startseite, Anmeldung, Datenschutz, Verwaltung) | `data-i18n`, `data-i18n-attrs` | `public/i18n-en.js`, `public/i18n-admin-en.js` | `test/ui-texts.test.js` |
| Name, Beschreibung, Varianten, Einstellungen, Felder beim Eröffnen | `games/<id>/index.js`, `games/variants.js` | `EN_GAMES` und `EN` in `public/i18n-en.js` | `test/ui-texts.test.js` |
| Spielregeln und „Kurz erklärt“ | Seite, je Spiel | als Paar beim Spiel oder in `public/i18n-en.js`, Variantenregeln in `public/i18n-rules-en.js` | `test/ui-texts.test.js`, `test/ui/language-audit.spec.js` |
| Sprechblasen, Verlauf, Rundenende, Ereigniskarten, Status am Tisch | Raum: `msg`, `word`, `number`, `joined` | `public/i18n-messages-en.js` | `test/messages.test.js` |
| Abgelehnte Aktionen am Tisch | Raum: `new Error('…')` oder `refusal(msg…)` | `public/i18n-messages-en.js` | `test/messages.test.js` |
| Fehler der Dienste: Tickets, Abendplanung, Konto, Einstellungen, Verwaltung | Server: `refused`, `explain` (`server/refused.js`) | `public/i18n-messages-en.js` | `test/messages.test.js` |
| Abzeichen: Name, Beschreibung, Fortschritt | Server: `server/achievements.js` mit Vorlage | `public/i18n-messages-en.js` | `test/messages.test.js` |
| Roadmap auf der Startseite | `games/roadmap.js`, `games/planned.js` | `public/i18n-en.js` | `test/planning-consistency.test.js`, `test/ui/language-hub.spec.js` |
| Mitgelieferte Aufgaben (Schätzmeister, Schlagfertig, Wer hat das gesagt?) | je Spiel | im selben Eintrag, `games/party-english.js` | `test/i18n.test.js` |
| Begriffe zum Raten und Zeichnen, Sätze vom Computer | `games/drawing.js`, `games/wer-bin-ich/begriffe-en.json`, `games/story-chaos` | im selben Eintrag oder daneben | `test/word-lists.test.js` |
| Dateien zum Speichern: Rückblick und Tickets als Text | `public/review-text.js`, `server/tickets.js` | Wörterbuch der Seite, `?lang=en` | `test/evening-reviews.test.js`, `test/ticket-api.test.js` |

Im Wörterbuch der Seite stehen rund 3.300 Einträge, dazu 2.200 Meldungen und 420 Einträge der Verwaltung.

## Wörterbücher laden bei Bedarf

Auf einer deutschen Seite lädt kein Wörterbuch. Gemessen im Handyprofil mit vierfach gebremstem Prozessor und 1,6 Mbit/s: Die Seite ist nach 5,4 statt 6,8 Sekunden bereit, lädt 1,30 statt 1,66 MB und belegt 0,7 MB weniger Speicher. Das erste Bild erscheint wie vorher nach 2 Sekunden.

- Welche Dateien eine Seite braucht, steht an ihrem Skript: `<script src="/i18n.js" data-en="/i18n-en.js …">`. Jede meldet sich am Ende mit `I18n.loaded(…)`.
- Wer schon Englisch gewählt hat, bekommt sie vor den übrigen Skripten. Der erste Bildschirm steht also gleich auf Englisch da.
- Beim Umschalten holt `I18n.select('en')` die Dateien und wechselt dann alles auf einmal. Bis dahin bleibt die Seite deutsch, gemischte Zustände gibt es nicht. Wer die Auswahl berührt, bekommt die Dateien schon vorher.
- Lädt eine Datei nicht, bleibt die Seite deutsch und sagt Bescheid. Sobald die Verbindung wieder da ist, wechselt sie von selbst.
- Eine noch offene Seite aus einer älteren Version lädt die Wörterbücher wie früher vorab und funktioniert weiter.

Geprüft in `test/i18n-loading.test.js` und `test/ui/language-loading.spec.js`.

## Meldungen des Servers

Der Server kennt die Sprache der Mitspieler nicht. Er schickt deshalb beides: den fertigen deutschen Satz und dessen Vorlage mit den eingesetzten Werten.

```js
this.say(msg`${this.name(id)} spielt ${word(this.cardName(card))}`);
// Ansicht: { text: 'Anna spielt Pik Dame', m: ['{0} spielt {1}', 'Anna', ['Pik Dame']] }
// Seite:   Anna spielt Pik Dame   |   Anna plays Queen of Spades
```

- `public/message.js` baut Meldungen auf dem Server und in der gemeinsamen Solo-Logik: `msg` für Sätze, `word` für übersetzbare Wörter (Karten, Felder, Kategorien), `number` für Zahlen mit Tausenderpunkt, `joined` für Aufzählungen, `refusal` für abgelehnte Aktionen, `spoken` und `restored` für das Speichern und Laden.
- `messageText(entry)` in `public/core.js` zeigt eine Meldung in der Sprache der Seite. Namen, Eingaben und Zahlen setzt sie genau einmal ein und schlägt sie nie nach: Wer „Rot“ oder „Pik Dame“ heißt, behält seinen Namen. `refusalText(antwort)` zeigt den Grund einer Absage, `errorText(fehler)` den Fehler eines Dienstes, `serverText(wort)` ein einzelnes Wort vom Server, fertig für HTML.
- `EN_MESSAGES_BY_GAME` gilt, wo dasselbe deutsche Wort je Spiel etwas anderes heißt („zieht“).
- `text` bleibt immer der deutsche Satz. Ältere Seiten zeigen ihn wie bisher, ein Verlauf aus früheren Versionen hat nur ihn. Fehlt eine Übersetzung oder passt die Vorlage nicht zu den Werten, steht er da.
- Die Vorlage enthält nur, was auch im Satz steht. Verdeckte Karten und geheime Rollen bleiben also dort verborgen, wo es der Satz schon tat. Begriffe zum Raten schickt der Server nur denen in beiden Sprachen, die sie sehen dürfen.
- Nach einem Spielwechsel am Tisch merkt sich der ältere Verlauf sein Spiel (`game`), damit er weiter mit dessen Wörtern erscheint.

## Einzahl und Mehrzahl

- **Deutsch:** Die Vorlage nennt die Mehrzahl (`${n} Karten`). Kommt eine 1 hinein, setzt `I18n` das Wort dahinter in die Einzahl. Die Endungen stehen in `ONE` (`public/i18n.js`).
- **Englisch:** Die Übersetzung nennt beide Formen: `{0|card|cards}`.
- **Ohne Vorlage:** `I18n.count(n, 'Karten', 'card|cards')`.

`test/number-forms.test.js` setzt in jede Vorlage und jeden Aufruf eine 1 ein. Er findet auch eine englische Mehrzahl, die im Quelltext direkt hinter einer Zahl steht.

## Einen neuen Text schreiben

1. **Auf der Seite:** in `I18n.html` oder `I18n.t` schreiben und die englische Fassung in `public/i18n-en.js` ergänzen. In Spielen geht auch das Paar `tx('Deutsch', 'English')`.
2. **Vom Server:** am Tisch `msg` und `word`, bei einem Dienst `refused(status, msg…)`. Die englische Fassung kommt in `public/i18n-messages-en.js`. Eine Begründung ohne eingesetzte Werte bleibt `new Error('Gerade läuft keine Runde')`.
3. **Fenster und Editoren, die offen bleiben können:** mit einer Funktion füllen statt mit fertigem HTML (`openFilled`, `showHelp`, `openLook`, `ask(() => ({ … }))`). Dann folgen sie dem Sprachwechsel. Ein eigenes Fenster meldet mit `filled.set(dialog, neuFüllen)`, wie es sich neu füllt. Getipptes und Angekreuztes bleibt dabei stehen.
4. `npm run test:fast` nennt jede Stelle, an der etwas fehlt: eine englische Fassung, ein Wert, eine Einzahl oder ein Satz, der an den Bausteinen vorbei zusammengesetzt ist. Steht ein Text erst zur Laufzeit fest, nennt der Test die Stelle; die möglichen Werte gehören dann in seine Tabelle `SOURCES`.

Fehler, die niemand am Tisch sieht, stehen mit Grund in der Liste `INTERNAL` in `test/messages.test.js`.

## Was auf Englisch deutsch bleibt

| Was | Warum |
| --- | --- |
| Namen, Chat, Antworten, eigene Fragen und Begriffe, Tickets, Kommentare | Von Menschen geschrieben. Nichts davon wird nachgeschlagen |
| Admin-Protokoll, Änderungsprotokoll, Verlauf und Spielstände aus älteren Versionen | Bleiben, wie sie geschrieben wurden |
| Antworten der Computer in Schlagfertig und Wer hat das gesagt?, Zettel der Computer in Wer bin ich? („Gegenseitig“) | Eine mitgeschickte Übersetzung würde verraten, dass sie vom Computer sind |
| Wörter in Scrabble und Wortjagd auf Deutsch | Das Spiel verwendet deutsche Wörter. Wortjagd lässt sich beim Eröffnen auf Englisch stellen |
| Straßen, Orte und Gebiete auf den Spielbrettern, Quellen der Fakten in Lügenbaron und Schätzmeister | Eigennamen |
| Kurze Einblendungen und Hinweise am Rand | Behalten die Sprache, in der sie erschienen, und verschwinden nach wenigen Sekunden |

Umgekehrt heißen die Aktionskarten bei Monopoly Deal, die Pokerbegriffe, der Ausruf „Kniffel!“, Schachzüge („Bxb7“) und die Namen einiger Spiele in beiden Sprachen gleich.

## Prüfungen

| Prüfung | Was sie sicherstellt |
| --- | --- |
| `test/ui-texts.test.js` | Liest den Quelltext aller Seiten: Jeder verfasste Text hat eine englische Fassung |
| `test/messages.test.js` | Liest den Quelltext aller Räume und Dienste und spielt alle 96 Spiele: Jede Meldung steht in beiden Sprachen richtig da |
| `test/number-forms.test.js`, `test/word-lists.test.js`, `test/i18n-loading.test.js`, `test/i18n.test.js` | Einzahl, Begriffe, Laden, Rückfall und Speicherung |
| `test/page-language.test.js`, `test/ui/page-language.spec.js` | Meldungen, die in beiden Sprachen gleich lauten („Kniffel!“), sind einzeln beurteilt, ohne dass sie im Rundgang zufällig erscheinen müssen. Erlaubt ist nur der ganze Text und nur in diesem Spiel (`SAME_MESSAGE` in `test/ui/page-language.js`) |
| `test/ui/language.spec.js` | Jedes Spiel auf Englisch im Browser, mit allen Leisten; Umschalten in der Runde, zwei Sprachen an einem Tisch, Zahleneingabe |
| `test/ui/language-hub.spec.js` | Startseite mit echtem Ticket, Abend, Rückblick und Abzeichen; offene Fenster und Zeichenbrett beim Umschalten; gespeicherte Dateien |
| `test/ui/admin-language.spec.js` | Verwaltung mit allen Bereichen und Rückfragen; zurück auf Deutsch steht alles wie vorher |
| `test/ui/language-loading.spec.js` | Laden bei Bedarf, erster Bildschirm, ohne Netz |
| `test/ui/language-audit.spec.js` | Einmal pro Woche: An jedem Tisch spielt ein Roboter mit. Auf jedem neuen Bildschirm wird umgeschaltet und nach deutschen Resten, englischen Resten und falscher Einzahl gesucht ([Langzeitprüfungen](langzeit-qa.md)) |

Ob ein Wort deutsch ist, entscheidet `test/german.js` anhand der beiden Wortlisten von Wortjagd. Was dort in beiden Sprachen steht („Hand“, „Pause“), fällt nicht auf. Falsch gewählte Wörter und holprige Sätze findet keine dieser Prüfungen.

## Sprachliche Abnahme durch einen Menschen

Offen. Am meisten lohnt sich:

- **Regeln und „Kurz erklärt“** der Spiele, zuerst Skat, Doppelkopf, Scotland Yard, Gebietskampf, Städtehandel und Monopoly mit seinen Varianten. Hier entscheidet der Fachbegriff, ob jemand die Regel versteht.
- **Eigene Spielnamen und Rollen**, zum Beispiel Lügenbaron, Regelwahnsinn, Jäger & Schatten, Doppelagent.
- **Abzeichen, Sprüche beim Anstupsen und Witze.** Wortspiele sind sinngemäß übertragen, nicht wörtlich.
- **Begriffe zum Raten** in Wer bin ich? und beim Zeichnen: Kennt man die Figur oder die Redensart auch ohne Deutsch?
- **Lange Beschriftungen am Handy.** Abgeschnitten oder verdeckt ist nichts, das messen die Prüfungen. Ob eine Kürzung verständlich ist, sehen sie nicht.

Die Schreibweise ist durchgehend britisch („colour“, „programme“), Zahlen und Daten folgen `en-GB`.
