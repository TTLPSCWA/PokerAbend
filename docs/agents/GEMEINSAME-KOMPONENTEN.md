# Gemeinsame Komponenten und Sicherheitskorrekturen

Verbindlich für Claude Code, Codex und weitere Agenten. Ergänzt `AGENTS.md` und `CLAUDE.md`. Freigaberegeln und Main-Only-Workflow bleiben davon unberührt.

## Vor jeder neuen Funktion: Gibt es das schon zentral?

Vor dem Schreiben neuer Logik prüfen, ob eine der folgenden Komponenten den Fall abdeckt. Neue Spiele und Funktionen nutzen sie, statt sie zu kopieren. Wer eine nötige Abweichung findet, begründet sie im Code.

| Aufgabe | Gemeinsame Stelle | Wächter |
| --- | --- | --- |
| Raum wiederherstellen | `TurnRoom.restore` / `restoreInto` (`server/turn-room.js`) | `test/room-restore.test.js` verbietet Kopien |
| Tische speichern und laden | `server/room-store.js` | `test/room-store.test.js` |
| Speichern bündeln, sofort speichern, nach einem Fehler erneut | `createSaveSchedule` (`server/save-schedule.js`) | `test/save-schedule.test.js` |
| Spielwechsel im selben Raum, Stationen des Abendprogramms | `createRoomSwitch` (`server/room-switch.js`) | `test/room-switch.test.js` |
| Was ein laufendes Abendprogramm sperrt | `assertAllowedDuringProgram` (`server/party-program.js`) | `test/party-program.test.js` |
| Rundenergebnis verbuchen: Bestenliste, Rangliste, Abzeichen | `createRoundResults` (`server/round-results.js`) | `test/round-results.test.js` |
| Gewertete Runden je Konto zusammenzählen, älteste Runde finden | `createRoundIndex` (`server/round-index.js`), genutzt von der Bestenliste. Wer gespeicherte Runden oder die Zuordnung von Konten ändert, ruft danach `index.forget()` und legt geänderte Runden neu an ([Ablauf](../bestenliste.md)) | `test/round-index.test.js` vergleicht mit der vollständigen Berechnung |
| Bestenliste speichern | `save()` am Rundenende, `close()` beim Beenden (`server/leaderboard.js`). Wer etwas anderes ändert als eine neue Runde, setzt `whole`, dann wird die ganze Datei geschrieben; wer endgültig löscht, setzt dazu `erased`. Das Journal (`server/leaderboard-journal.js`) gilt nur mit `LEADERBOARD_JOURNAL=on` | `test/leaderboard-journal.test.js` vergleicht beide Speicherwege nach jedem Ereignis |
| Ergebnisse, Rückblicke und Erfolge abfragen | `mountResultsAPI` (`server/results-api.js`) | `test/results-api.test.js` |
| Namen, Arten und Listen aller Spiele | `server/game-catalog.js` für Raum-, Einzel- und Idle-Spiele, Texte der Idle-Spiele in `server/idle/catalog.js` | `test/game-catalog.test.js` |
| Ein Tisch, wie ihn andere sehen dürfen | `tableCard` (`server/lobby-feed.js`) | `test/lobby-feed.test.js` |
| Ereignisnamen der Plattform | `PLATFORM_EVENTS` (`server/socket-actions.js`); ein Spiel darf keinen davon belegen | `test/socket-actions.test.js` |
| Computer-Mitspieler: was der Rechenprozess wissen und tun darf | ein Eintrag je Spiel in `server/bot-observation.js` | `test/bot-decisions.test.js`, `test/bot-difficulty-privacy.test.js` |
| Idle-Spiele: Meilensteine, Prestige, Wertebereiche | `server/idle/shared.js` | `test/idle-shared.test.js` |
| Idle-Spielstände prüfen | Bausteine `record`, `list`, `table`, `amount`, `brokenRule` in `server/idle/shared.js`, Aufbau und Regeln je Spiel in `server/idle/<spiel>-state.js`, volle Prüfung mit `engine.check` ([Ablauf](../idle-engine.md#prüfung-eines-spielstands-rf-10)) | `test/idle-validation.test.js` verlangt zu jeder Regel einen Fall |
| Module zusammensetzen | nur `server/index.js`; andere Module binden sich nicht im Kreis ein | `test/server-architecture.test.js` |
| Spielpause: was erlaubt ist | `server/pause-policy.js`, aufgeschobene Abgänge in `BaseRoom` | `test/pause-policy.test.js`, `test/pause-server.test.js` |
| Timer, die die Pause beachten | `this.clock` (`server/room-clock.js`), nie direkt `setTimeout` im Raum | `test/game-pause.test.js` |
| Stichspiel-Serien | `games/trick-series-room.js` | `test/trick-series-room.test.js` |
| Uhr für Züge und Entscheidungen | `TurnRoom.syncTimer` mit den Haken `turnMs()` (Frist), `turnKey()` (wann die Uhr neu anläuft), `expireTurn()` und `clearTurnTimer()`. `onTimeout(id)` entscheidet nur für diesen Platz, denn damit ersetzt `server/bots.js` auch einen gescheiterten Computerzug; ohne `id` für alle, die noch fehlen. Ohne diesen Haken bekommt der Host eine Meldung | `test/room-steps.test.js` verbietet Kopien, `test/bot-strategy.test.js` lässt Computerzüge scheitern |
| Laufende Partie sichern | `TurnRoom.saveRound` / `loadRound` für Räume, deren ganzer Stand in `this.s` liegt | `test/shared-rules.test.js` |
| Schritt und Eingabe der Echtzeitspiele | `arenaStep`, `arenaBody`, `requireDirection`, `liveInput` (`games/realtime-room.js`) | `test/room-steps.test.js` verbietet Kopien |
| Rechnen auf Arena und Raster | `games/grid.js`: Grenzen, Abstand, Startkreis, Feldmitte, Nachbarn, kürzester Weg, Richtung zum Ziel (`toward`) | `test/shared-rules.test.js`, `test/repeated-work.test.js` |
| Erst schreiben, dann abstimmen | `VotingRoom` (`games/voting-room.js`) | `test/shared-rules.test.js` |
| Anstupsen, Menschen am Tisch | `passNudge`, `sendNudge`, `humanOnline` in `BaseRoom` | `test/shared-rules.test.js`, `test/room-steps.test.js` |
| Mischen und Würfeln auf dem Server | `server/random.js`; Tests geben ihren Zufall als Parameter mit | `test/shared-rules.test.js` |
| JSON-Schreibschutz, Antwort nicht zwischenspeichern | `rejectUnsafeWrite`, `noStore` (`server/security.js`) | `test/write-guard.test.js`, `test/results-api.test.js` |
| Spielerlisten sortieren | `games/game-sort.js` | – |
| Nachweise mit Quell-Prüfsummen | `test/evidence-sources.js`, `scripts/archive-evidence-sources.mjs` ([Verfahren](../audit/NACHWEISE.md)) | `test/evidence-source-policy.test.js` |
| Spielernamen im Client | `BacklogKit.name` / `nameOf` für HTML (immer escapt), `BacklogKit.plainName` für Stellen, die selbst escapen. Ausgaben von `hint()` sind HTML | `test/client-hint-escape.test.js`, `test/client-shared-helpers.test.js` |
| Deutsche und englische Texte im Client | `I18n.content(de, en)` für Textpaare, in Spielen als `BacklogKit.tx`, in `experience.js` als `t` aus `public/games/experience-common.js`. `I18n.t` schlägt im Wörterbuch nach, `I18n.count(n, 'Karten', 'card\|cards')` setzt Zahl und Wort. `I18n.html` nur für Text mit Auszeichnung, nie für CSS, Selektoren oder interne Schlüssel ([neuen Text schreiben](../languages.md#einen-neuen-text-schreiben)) | `test/ui-texts.test.js` verlangt jede englische Fassung, `test/number-forms.test.js` die Einzahl, `test/client-shared-helpers.test.js` verbietet Kopien |
| Meldungen vom Server: Sprechblase, Zugliste, Verlauf, Rundenende, Grund einer Ablehnung | im Raum `msg`, `word`, `number`, `joined` und `refusal` (ein fester Grund bleibt `new Error('…')`), zum Speichern `spoken` und `restored` (alle `public/message.js`), die englische Fassung in `public/i18n-messages-en.js`, Anzeige mit `messageText` (`public/core.js`) ([Ablauf](../languages.md#meldungen-des-servers)) | `test/messages.test.js` liest den Quelltext aller Räume und Dienste (`test/message-scan.js`) und verlangt jede Fassung; `test/ui/messages.spec.js` |
| Eine Anfrage an einen Dienst ablehnen (Tickets, Planung, Konto, Verwaltung) | `throw refused(status, text)` und in der Antwort `explain(error)` (`server/refused.js`), Anzeige mit `errorText` (`public/core.js`). Die Seite entscheidet nach `status` oder einem Schlüssel, nie nach dem Wortlaut | `test/messages.test.js` |
| Namen der Karten im französischen Blatt | `cardName`, `SUIT_NAME` (`games/french-cards.js`) | `test/messages.test.js` |
| Aktion oder Anfrage an den Server | `send` für Aktionen am Tisch, `request` für alles andere (`public/core.js`). Reißt die Verbindung vor der Antwort ab, liefern beide `{ ok: false, lost: true }`; wer bis zur Antwort etwas sperrt, gibt es dann frei. Ohne Verbindung lehnt `send` sofort ab. Beitreten über die Adresse: `joinByUrl` | `test/ui/lost-answers.spec.js` |
| Adminseite: Listen laden | `latest(ansicht, abfragen, zeigen)` (`server/admin/admin.js`): Nur die letzte Abfrage je Ansicht zählt, ältere werden abgebrochen | `test/ui/admin-lists.spec.js` |
| Abgelehnte Aktionen melden | `send()` meldet den Fehler selbst und übersetzt ihn, danach keine zweite Meldung. Ohne Verbindung lehnt es gleich ab, für Klicks außerhalb des Tischs macht das `attempt()`. `request()` wartet auf die nächste Verbindung und passt nur, wo niemand geklickt hat. Für eigenes `socket.emit` gibt es `toastFailure`, für Text in einem Dialog oder einer Leiste `refusalText`. Der Grund vom Server (`error`) ist immer deutsch und erscheint nie direkt | `test/client-shared-helpers.test.js` verbietet es, `test/ui/messages.spec.js` |
| Wörter vom Server und aus Spieldaten | `serverText(wort)` für Punktename, Farbe, Phase oder Kartenname, nie `esc(wort)` allein. Eigene Texte der Seite: `uiText` | `test/ui/language.spec.js` prüft jedes Spiel |
| Farben eines eigenen Kastens | Wer einem gemeinsamen Baustein einen Hintergrund gibt, setzt auch `color`, auch für die Absätze darin | `test/css-architecture.test.js` (Fragekasten `.pk-q`), `test/ui/ui-redesign.spec.js` misst jedes Spiel |
| Tastaturfokus | `public/keep-focus.js` setzt ihn nach jedem Neuzeichnen von selbst zurück, in Textfeldern samt Schreibmarke. Knöpfe tragen dafür vorher und nachher dieselben `data-`-Angaben, eigener Code zum Zurücksetzen entfällt. Ein Eingabefeld, das an der Reihe ist: `kit.focusInput(selector, key)`. Etwas, das von selbst erscheint: `KeepFocus.arrive(el)`. Enter und Leertaste wirken gehalten nur einmal, eigene Tasten prüfen `event.repeat` ([Regeln](../barrierefreiheit.md)) | `test/ui/keep-focus.spec.js`, `test/ui/a11y-audit.spec.js` |
| Ansagen für Bildschirmleser | `announce(text)` (`public/core.js`). Der Hinweis über der Hand wird schon angesagt | `test/ui/a11y-audit.spec.js` |
| Auf Meldungen des Servers neu zeichnen | `mousePress.hold(ansicht, zeichnen)` (`public/core.js`), schon eingebaut für den Tisch, die Tischliste und die Anwesenheit. Zwischen Drücken und Loslassen der Maus bleibt die Seite stehen, sonst meldet der Browser keinen Klick | `test/ui/view-lifecycle.spec.js` |
| Doppelte Klicks und unbestätigte Aktionen | `repeatedClick(e)` (`public/core.js`) erkennt den zweiten Klick eines Doppelklicks, nie `e.detail` allein. `BacklogKit.commands` sperrt bis zur Serverantwort, gibt den Hinweis und lädt neu. `commands.next` ist der Knopf, mit dem der Host zum nächsten Blatt weitergeht, auch als `watchDock`, falls er nur zuschaut | `test/client-shared-helpers.test.js` verbietet eigene Prüfungen, `test/release-language.test.js`, `test/card-interaction.test.js` |
| Aktionsleiste nur bei Bedarf neu zeichnen | `dockKey(S)` nennt, wovon die eigenen Knöpfe und Felder abhängen. Phase, Runde, Platz, Host, Zahl der Mitspieler und Abendprogramm kennt der Baukasten (`public/games/kit.js`) selbst. Ändern sich nur die, zieht halb getippter Text in das neue Feld um, wenn es eine `id` hat. Ein Spiel ohne `dockKey` merkt sich ihn selbst, und zwar bei `input`: `change` melden Firefox und Safari nicht, wenn das Feld verschwindet | `test/ui/table-frame.spec.js`, `test/ui/a11y-audit.spec.js` |
| Spieldaten nachladen | `BacklogKit.loadData` (meldet einen Ladefehler, statt dauerhaft „Lade …“ zu zeigen) | `test/client-shared-helpers.test.js` |
| Eingabefeld nach dem Senden | `clearSent(field, text)` aus `public/core.js`, erst wenn der Server zugesagt hat: Es nimmt nur weg, was abgeschickt ist. Das Feld vorher frisch suchen, es kann inzwischen ein neues sein. In Partyspielen bleibt es mit `pkForm({ kind: 'keep' })` offen, etwa beim Raten | `test/ui/lost-answers.spec.js`, `test/ui/drawing.spec.js` |
| Dialoge | `ask(() => ({ title, text, ok … }))` für Rückfragen, `openLook` für offene Informationen, `dialogElement` für eigene Dialoge (`public/core.js`). Ein Fenster, das beim Sprachwechsel offen sein kann, füllt `openFilled` mit einer Funktion, ein eigenes meldet sie mit `filled.set`. `close` kommt erst nach dem Schließen an: Ist da schon das nächste Fenster offen, gilt es nicht | `test/client-shared-helpers.test.js` |
| Link teilen, eigene API anfragen | `copyLink`, `apiOptions` (Schutz-Kopfzeile, Sitzung, kein Zwischenspeicher), `profileRequest`, `DiscordAccess.json`; eine im Browser entstandene Datei speichert `saveFile` (alle `public/core.js`) | `test/client-shared-helpers.test.js` |
| Blättern in Listen | `pagerHTML` (`public/core.js`), Knöpfe mit `data-<name>-page` | `test/client-shared-helpers.test.js` |
| Pokerspiele mit Spiel-Kit | `PokerChips.forKit` (Chips und Chip-Flüge am eigenen Tisch, Nachkauf, Betrag zum Erhöhen), Name eines Blatts in der Sprache der Seite: `PokerChips.handText` | `test/client-shared-helpers.test.js` |
| Knöpfe der Welt-Auswahl | `ThemeWorlds.pickButton`, `standardButton`, `pickHint` | `test/client-shared-helpers.test.js` |
| Arena-Steuerung am Handy | `virtualStick` (`public/games/realtime-kit.js`) | `test/client-shared-helpers.test.js` |
| Bühne der Echtzeitspiele | `arenaStage` (`public/games/realtime-kit.js`): Zeichenschleife, Einpassung, Tastatur, Halte-Knöpfe, Statuszeilen; Zoom-Knopf mit `zoomButton` und `showZoom` | `test/arena-stage.test.js`, `test/ui/view-resources.spec.js` |
| Zierbilder mit Rückfall auf ein Zeichen | `kit.imageFallback` | `test/client-shared-helpers.test.js` |
| Oberfläche der Idle-Spiele | `public/idle/client.js`: `createRequest`, `createLease`, `pollSession`, `importFile`, `downloadFile`, `confirmDialog`, `markup`, Fokus und Reiter | `test/idle-client.test.js`, `test/ui/idle-quality.spec.js` |
| Einzelspieler: gesperrter Speicher, Bestwerte, Zeitangabe | `openStorage`, `recordFor`, `withRecord`, `formatTime` (`public/singleplayer/storage.js`) | `test/singleplayer.test.js` |
| Zugtexte, die ein Client auswertet | Der Wortlaut entsteht im Raum (`act`), das Muster steht im Client | `test/move-texts.test.js` spielt die Züge im echten Raum |
| Vorgemalte Canvas-Bilder | `spriteCache` (`public/games/experience-common.js`) | `test/client-shared-helpers.test.js` |
| Gleichzeitige Spielaktionen mit Frist | `TurnRoom.syncGroupTimer` (`server/turn-room.js`) | `test/game-pause.test.js` |
| Ressourcen einer Spielansicht freigeben | `kit.on` und `kit.every` für Zuhörer und Takte eines Kit-Spiels, `onHide` bei `registerGame` oder `kitGame`, Größenüberwachung `Responsive.observe` mit Abmeldung, gemeinsame 3D-Architektur `createTableView` | `test/ui/three-d-table.spec.js`, Brett- und Arena-Lebenszyklustests |
| Großes Brett nicht unnötig neu aufbauen | `steadyMain: true` bei `kitGame`: Ein gleicher Tisch bleibt stehen. Nur für Bretter, deren Elemente niemand sonst verändert | `test/ui/steady-table.spec.js` |
| Aussehen verwandter Spiele | `trick-table.css` (Stichtisch), `map-table.css` (Kartenbrett mit Seitenspalte), `voting.css` (Punkte nach einer Abstimmung), `realtime.css` (Arena, Lobby und Steuerleiste), `world-kit.css` (Spielwelten). Eigene Farben und Maße beim Spiel. Klassen, denen ein Stylesheet der Seite eine feste Lage gibt, benutzt ein Spiel nur, um dieses Bauteil anzupassen | `test/css-architecture.test.js` |
| Rahmen am Spieltisch: Spielname, Schild, Status, „?“ | `GameDesign.head` und `rankedHint` (`public/game-design.js`), Spielerleiste und „?“ in `kitGame`. Ein Schild oder Knopf, der zu allen Spielen gehört, bekommt einen Platz in Kopf- oder Spielerleiste und liegt nie über der Spielfläche ([Übersicht](../design/RESPONSIVE.md#was-wo-steht)) | `test/ui/table-frame.spec.js` |
| Größe eines Bretts | `GameDesign.fit` (`public/game-design.js`) misst den freien Platz und gibt ihn als `--board-space` an das Brett. Felder nie so vergrößern, dass sie übereinanderliegen ([Regeln und Ausnahmen](../design/RESPONSIVE.md#felder-unter-44-pixeln)) | `test/ui/board-size.spec.js` |
| Bewegung aus | `style.css` für alle Elemente. Spiele schreiben dafür keine eigenen Regeln | `test/css-architecture.test.js` |
| Browser-Tests: Server, Anmeldung, Konten | Fixture `app` (`test/ui/helpers.js`) mit den Optionen `seed` (fester Zufall), `botDelay` (kürzere Denkpause), `seedFiles`, `discordOAuth`, `idle…` und `expectedErrors` (Meldungen, die der Test selbst hervorruft); dazu `login`, `enterSite`, `openAdmin`, `openAdminLogin`, `pageApi`, `linkDevice`, `holdRoute`. Fertige Konten: `test/ui/accounts-fixture.js` | `test/test-architecture.test.js` verbietet eigene Server und Anmeldungen |
| Browser-Tests: Tisch mit mehreren Menschen | `hostRoom`, `openTable`, `watch`, `takeTurns`, `switchGame`, `inGame` (wartet, bis die Seite nach einem Spielwechsel neu geladen ist), voller Tisch mit Computern oder weiteren Browsern: `fullTable`. `takeSeat` und `startRound` drücken die echten Knöpfe der Aktionsleiste (alle `test/ui/table.js`); einzelner Mitspieler mit `openRoomPeer` (`test/ui/helpers.js`), der Aufrufer schließt den Kontext | Mehrspieler- und Zuschauertests aller Spiele |
| Browser-Tests: auf den Spielstand warten | `roomState`, `mark`, `nextState`, `nextTick`, `tick`, `acted`, `clickIf`, `playAlong`, `pace` (`test/ui/room-state.js`) statt fester Pausen | `test/test-architecture.test.js` verlangt für jede feste Pause einen Grund |
| Browser-Tests: Sprache | `germanTexts`, `leftovers` und `wrongNumbers` (`test/ui/page-language.js`) lesen, was auf der Seite steht. Was in einem Spiel deutsch bleiben darf, steht dort mit Grund in `STAYS_GERMAN`. Ohne Browser: `german` (`test/german.js`), `i18nContext` (`test/i18n-harness.js`) | `test/ui/language*.spec.js`, `test/ui/admin-language.spec.js` |
| Browser-Tests: Größen und Bildnachweise | `SCREENS`, `eachScreen`, `fitsWidth`, `expectDockInView`, `takeShot` (`test/ui/screens.js`) | `test/test-architecture.test.js` verbietet eigene Größenlisten |
| Browser-Tests: verdeckter Text, verdeckte Knöpfe | `resize`, `measureText`, `measureLayout` (`test/ui/responsive-measure.js`) | `test/ui/table-frame.spec.js`, einmal pro Woche jedes Spiel in 16 Größen |
| Browser-Tests: Prüfseiten für Baukästen | `openTestPage` (`test/ui/helpers.js`) mit Seiten aus `test/ui/pages`; sie werden nicht ausgeliefert | Specs zu Material und Bewegung |
| Browser-Tests: Tasten, Berührungen, Serverbilder | `holdDirection`, `touchElement`, `swipe`, `tapCell`, `recordFrames`, `latestFrame` (`test/ui/arena-input.js`) | `test/test-architecture.test.js` verbietet eigene Berührungsfolgen |
| Browser-Tests: Bildrate und Kosten einer Optik | `expectSmoothMotion` (`test/ui/helpers.js`), `paintCost` mit `expectAffordable` (`test/ui/paint-cost.js`) | `test/ui/experience-helpers.spec.js` |
| Browser-Tests: Idle-Spiele | `openIdleGame`, `expectWritable`, `expectHidden` (`test/ui/idle-play.js`) | Specs der drei Idle-Spiele |
| Browser-Aktionsquittung | `expectRoomAction` oder `sendRoomAction` in `test/ui/room-action.js` | Echte Ablehnung, fehlende und ungültige Antwort in `test/ui/room-action.spec.js`; `test/test-architecture.test.js` verbietet ungeprüfte Aktionen |
| Schreibfehler und Abbrüche prüfen | `brokenDisk` (`test/helpers/broken-disk.js`): Der n-te schreibende Aufruf von `node:fs` wirkt nur zum Teil und scheitert, einmal, mehrmals oder für immer wie bei einem toten Prozess | `test/leaderboard-journal.test.js` |
| Browser-Tests: Aussehen vergleichen | `drawn` (`test/ui/table.js`) wartet, bis der Tisch gezeichnet und sein Erlebnis-Paket samt Stildateien geladen ist. `lastState` allein ist der Anzeige manchmal voraus | die Specs der Themenwelten `art-w2` bis `art-w4` |
| Browser-Tests: schlechte Verbindung | `badLine` (`test/ui/bad-line.js`): Antwort oder Anfrage geht verloren, Antwort wartet, Leitung reißt ab, Verspätung; dazu `reconnectFast` | `test/ui/lost-answers.spec.js`, für jedes Spiel einmal pro Woche `test/ui/bad-connection.spec.js` |
| Browser-Tests: warum war einer so langsam | Fixture `machine` (`test/ui/machine-watch.js`) misst bei jedem Test den Rechner mit und meldet Tests nahe der Zeitgrenze. `machine.mark('Name')` benennt einen Abschnitt | [Langzeitprüfungen](../langzeit-qa.md#wenn-ein-test-einmal-sehr-langsam-ist) |
| Lange Prüfungen nur auf Wunsch | Liste in `scripts/lib/long-qa.mjs`, Auswahl und Bewertung mit `selection` und `layoutProblems` (`test/ui/long-audit.js`), Start mit `npm run test:long`, einmal pro Woche in `langzeit-qa.yml` | `test/long-qa.test.js` |
| Testberichte der CI lesen | `readCases` (`scripts/lib/playwright-cases.mjs`) und `findReports` (`scripts/lib/find-reports.mjs`) | `test/long-qa.test.js` |
| Node-Tests: Server und Verbindungen | `startServer` (`test/helpers/server.js`, endet mit dem Testprozess, Option `botDelay` für kürzere Denkpausen), `inProcessServer`, `socketClients`, `cookieBrowser`, `discordBrowser` (alle `test/helpers/`) | `test/test-architecture.test.js`, `test/test-helpers.test.js` |
| Node-Tests: Zufall, Uhr, Testordner | fester Zufall je Testdatei (`test/helpers/fixed-random.js`, von selbst bei `npm test`, `test:fast` und `test:all`; `TEST_SEED` wählt anderen), `seedAll` und `seeded` (`seeded-random.js`), `fakeClock`, `settle`, `cpuTime`, `within` (`clock.js`), `tempDir`, `testDirectory` (`temp-dir.js`) | `test/test-helpers.test.js`, `test/seeded-random.test.js` |
| Node-Tests: Räume und Partien | `ownRoom` (schließt den Raum nach dem Test) und `rolls` (`test/helpers/rooms.js`), `playOut`, `after`, `flush` und `hostContinues` (`play.js`: eine Partie mit Bots wie auf dem Server, mit ablaufenden Uhren und dem Klick des Hosts auf „Weiter“), `pokerRoom`, `botSeries`, `idleGame`, `NEEDS_HUMANS` (`games.js`) | `test/games.test.js`, `test/test-helpers.test.js` |
| Node-Tests: Spiele ohne Browser zeichnen | `roomClient`, `kitStub`, `cardMarkup`, `backlogKitFor` (`test/helpers/client-helpers.js`), Kontraste mit `contrast.js` | `test/client-shared-helpers.test.js` |
| Aufnahme-Skripte | `capture` (`scripts/capture-page.mjs`): Testserver, Browser, angemeldete Seite | `test/test-architecture.test.js` |
| Zeichenskripte der Themenwelten, Bildköpfe lesen | `scripts/lib/world-art.mjs`, `graphics/3d/image-info.js` | `test/monopoly-theme-assets.test.js`, Tests der Themenwelten |
| Fehlende Namen, Optionen, Importe | `npm run lint` ([Regeln und Ausnahmen](../lint.md)), läuft am Anfang von `npm run test:fast` | `test/lint.test.js` |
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
