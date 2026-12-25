# Betrieb: Spieleabend aufsetzen, aktualisieren, sichern, reparieren

Stand: Version **3.38.0** (25. Dezember 2026). Eine eigene Build-Stufe erzeugt die [lokalen 3D-Dateien](design/THREE_D_ASSETS.md#betrieb-und-verwendung) für Hold’em und Kniffel. Meme-Duell verwaltet redaktionelle Beiträge im Admin-Bereich und optionale Chart-Metadaten in `meme-packs.json`. Die Datei liegt im Datenverzeichnis, zusammen mit den vorhandenen Sicherungsdaten. [Moderation und Quellen](meme-duell.md#externe-vorlagen). Die technische Monopoly-Anbindung enthält keine privaten Theme-Inhalte. Diese Datei ist die vollständige Betriebsanleitung. Das README beschreibt die Spiele und die Entwicklung, hier steht alles für den Server.

Für einen autorisierten, isolierten Testserver können Betreiber [Die Spielhalle](spielhalle.md), [Game Studio Tycoon](studio.md) und [Factory Empire](factory.md) über ihre getrennten Spielschalter und einen gültigen serverseitigen [Idle-Schlüsselring](idle-engine.md#schlüsselring-und-rotation) verfügbar machen. Die drei Einstellungen sind standardmäßig aus. Der einzelne schreibende Prozess braucht ein eigenes, beschreibbares Datenverzeichnis.

**Inhalt**

Lokale, unveröffentlichte Monopoly-Grafikvorschau: `MONOPOLY_PRIVATE_THEME_DIR` benennt ein externes privates Bundle; `HOST` ist dabei ausschließlich Loopback. Diese Entwicklungsparameter werden absichtlich nicht an Produktionscontainer weitergereicht. Die Vorschau verweigert `NODE_ENV=production` und benötigt ein eigenes `DATA_DIR` unter dem privaten Arbeitsbereich. Ohne diese Aktivierung bleibt das öffentliche Verhalten unverändert. Details: [Lokale Szenenintegration](design/MONOPOLY_V4_LOCAL.md).

1. [So läuft es](#1-so-läuft-es)
2. [Server von null einrichten](#2-server-von-null-einrichten)
3. [Alle Einstellungen (.env)](#3-alle-einstellungen-env)
4. [Funktionen und Spiele ein- und ausschalten](#4-funktionen-und-spiele-ein--und-ausschalten)
5. [Update vom alten Stand auf Version 3.0.0](#5-update-vom-alten-stand-auf-version-300)
6. [Jedes weitere Update](#6-jedes-weitere-update)
7. [Sichern und Wiederherstellen](#7-sichern-und-wiederherstellen)
8. [Fehlersuche](#8-fehlersuche)
9. [Was Sebi für Traefik wissen muss](#9-was-sebi-für-traefik-wissen-muss)
10. [Release-Check vor dem Aufspielen](#10-release-check-vor-dem-aufspielen)

---

## 1. So läuft es

* **Ein Container** (`poker`, Image `ghcr.io/ttlpscwa/pokerabend`), Node 22, Port 3000 nur im Docker-Netz.
* **Ein Daten-Volume** `poker-data` → `/app/data`. Dort liegt alles, was bleiben muss (Liste in [Abschnitt 5](#5-update-vom-alten-stand-auf-version-300)). Der Rest ist austauschbar.
* **Traefik** (zentraler Proxy auf dem Server) macht HTTPS und leitet auf Port 3000 weiter. Die App ist nicht direkt von außen erreichbar.
* **Nur eine Instanz.** Tische liegen im Arbeitsspeicher und werden beim Beenden gespeichert. Zwei Container nebeneinander (Skalierung) würden sich gegenseitig die Tische wegnehmen.
* **Abmelden wirkt auch auf offene Verbindungen (seit 3.29.0).** Der Server prüft den Seitenzugang jeder Socket-Verbindung bei jeder Nachricht und für ruhige Verbindungen jede Minute neu. Nach Logout, Ablauf des Cookies oder Entzug des Discord-Zugangs wird die Verbindung getrennt; der Platz bleibt nach den normalen Offline-Regeln (`PLAYER_TIMEOUT_MIN`) frei. Grenze bis zur festen Sitzungsdauer (SEC-SESSION-01): Ein abgemeldetes Gruppen-Cookie wird nur bis zum nächsten Neustart gesperrt.
* **Nichts passiert automatisch auf dem Server.** Der GitHub-Workflow baut das Image und schiebt es nach `ghcr.io`. Aufspielen (`pull`, `up -d`) macht ein Mensch.

## 2. Server von null einrichten

Voraussetzungen: ein Linux-Server mit Docker (Compose v2), ein zentraler Traefik, eine Domain, deren DNS-A-Record auf den Server zeigt.

1. **Traefik-Netz prüfen.** Das externe Docker-Netz `proxy` muss existieren (Traefik hängt daran, Entrypoint `websecure`, Zertifikats-Resolver `letsencrypt`):

   ```bash
   docker network ls | grep -w proxy || docker network create proxy
   ```

2. **Dateien auf den Server legen** (in einen eigenen Ordner, z. B. `/srv/spieleabend`): `docker-compose.yml`, `docker-compose.prod.yml`, `.env.example` und den Ordner `scripts/` (Backup, Restore-Test, Release-Check). Am einfachsten: das Repository klonen.

   ```bash
   git clone https://github.com/TTLPSCWA/PokerAbend.git /srv/spieleabend
   cd /srv/spieleabend
   ```

3. **`.env` anlegen und ausfüllen** (Werte siehe [Abschnitt 3](#3-alle-einstellungen-env)). Für den Produktivbetrieb unter `poker.scwagaming.com` mindestens `DOMAIN=poker.scwagaming.com`, `IMAGE` und `SITE_PASSWORD` setzen; empfohlen auch `ADMIN_PASSWORD` und `TICKET_ADMIN_PASSWORD`:

   ```bash
   cp .env.example .env
   chmod 600 .env          # nur der Besitzer darf lesen
   nano .env
   ```

   Die `.env` kommt **nie** zu GitHub und nie in einen Chat. Sie steht in `.gitignore`.

4. **Den Docker-Kontext `projekt` auswählen und den Produktivbetrieb starten.** Prüfen, dass `docker context show` anschließend `projekt` ausgibt:

   ```bash
   docker context use projekt
   docker context show
   docker compose -f ./docker-compose.yml -f ./docker-compose.prod.yml --env-file .env pull
   docker compose -f ./docker-compose.yml -f ./docker-compose.prod.yml --env-file .env up -d
   ```

   `pull` holt das aktuelle Image (bei `IMAGE=…:latest` sonst nicht garantiert). Danach mit `docker context use default` wieder auf den eigenen Rechner zurückschalten, damit lokale Tests nicht auf dem Server landen.

   Die `.env` muss `DOMAIN=poker.scwagaming.com` und die erforderlichen Image- und Passwortwerte enthalten. Ohne `SITE_PASSWORD` oder `DOMAIN` bricht Compose mit einer verständlichen Meldung ab. Das ist Absicht: Auf dem Server soll nie etwas ohne Gruppenpasswort laufen.

5. **Prüfen:**

   ```bash
   docker compose -f ./docker-compose.yml -f ./docker-compose.prod.yml --env-file .env ps
   curl -s https://poker.scwagaming.com/health
   ```

   Im Browser `https://poker.scwagaming.com` öffnen, mit dem Gruppenpasswort anmelden. Mit `ADMIN_PASSWORD` ist unter `https://poker.scwagaming.com/admin` die Admin-Seite erreichbar.

6. **Sicherung einrichten** (siehe [Abschnitt 7](#7-sichern-und-wiederherstellen)) und **einmal den Release-Check laufen lassen** ([Abschnitt 10](#10-release-check-vor-dem-aufspielen)).

7. **Optional Discord** einrichten: README, Abschnitt „Discord-Anmeldung einrichten“. Ohne die drei Werte `DISCORD_CLIENT_ID`/`DISCORD_CLIENT_SECRET`/`PUBLIC_URL` bleibt Discord komplett aus.

Lokal ausprobieren (ohne Traefik, Port 3000 offen, ohne Passwort): `docker compose up --build`, dann `http://localhost:3000`.

## 3. Alle Einstellungen (.env)

Die Datei `.env` liegt neben den Compose-Dateien. Compose liest sie ein und reicht die Werte an den Container durch (`docker-compose.yml`). **Leer oder weggelassen = Standardwert.** Echte Werte nie in Git oder Chats. Die Beispiele unten sind erfunden.

### Pflicht auf dem Server

| Variable | Beispiel | Bedeutung |
| --- | --- | --- |
| `DOMAIN` | `spiele.example.org` | Domain ohne `https://` und ohne Pfad. Daraus entsteht die Traefik-Regel `Host(...)`. Compose bricht ohne Wert ab. |
| `IMAGE` | `ghcr.io/ttlpscwa/pokerabend:3.0.0` | Welches Image läuft. Besser eine feste Version als `:latest`: Dann gibt es einen klaren Rückweg. |
| `SITE_PASSWORD` | `ein-langes-gruppenpasswort` | Gruppenpasswort für die ganze Seite. Ohne den Wert startet nichts. Wer es ändert, meldet alle ab (Cookies werden ungültig). |

### Empfohlen

| Variable | Beispiel | Standard | Bedeutung |
| --- | --- | --- | --- |
| `ADMIN_PASSWORD` | `ein-anderes-langes-passwort` | leer = `/admin` aus (404) | Admin-Seite: Räume schließen, Update ankündigen, Moderation, Funktionen & Spiele umlegen. Nicht dasselbe Passwort wie `SITE_PASSWORD`. |
| `TICKET_ADMIN_PASSWORD` | `noch-ein-passwort` | leer = Verwaltung des Ticket-Boards aus | Status ändern und moderieren im Ticket-Board. |

### Anmeldung mit Discord (optional)

Alles oder nichts: `DISCORD_CLIENT_SECRET` und `PUBLIC_URL` müssen zusammen gesetzt sein, sonst ist Discord aus.

| Variable | Beispiel | Bedeutung |
| --- | --- | --- |
| `DISCORD_CLIENT_ID` | `1563578924007694346` | Anwendungs-ID der Discord-App (öffentlich). |
| `DISCORD_CLIENT_SECRET` | `(nur in der .env, nie weitergeben)` | Aus dem Discord Developer Portal (OAuth2 → Client Secret). |
| `PUBLIC_URL` | `https://spiele.example.org` | Öffentliche Adresse **ohne** Schrägstrich am Ende. Daraus entsteht die Redirect-URI `PUBLIC_URL/auth/discord/callback`, die im Portal eingetragen sein muss. |
| `DISCORD_GUILD_ID` | `900000000000000001` | Optional. Mit Server-ID ermöglicht bestätigte Mitgliedschaft den Seitenzugang per Discord. Ohne Server-ID stehen OAuth und Verknüpfung nach regulärem Seitenzugang zur Verfügung. |
| `DISCORD_ROLE_ID` | `900000000000000002` | Optional: nur Mitglieder mit dieser Rolle kommen per Discord hinein. |
| `DISCORD_EXCLUSIVE_MODULES` | `off` | Standard aus. Mit `on` erfordern Tickets, Abendplanung, Ranglisten, Altnamen und Abend-Rückblicke einschließlich Modulexporten eine aktive, zum Konto passende Discord-Sitzung. |
| `IDLE_SAVE_KEYRING` | leer | Serverseitiger JSON-Schlüsselring für die Signatur von Idle-Spielständen. Einrichtung und Rotation stehen in der [Idle-Betriebsdokumentation](idle-engine.md#schlüsselring-und-rotation). |
| `IDLE_SPIELHALLE_ENABLED` | `off` | Schaltet die Spielhalle auf diesem Server ausdrücklich frei. Sichtbar im Hub nur mit gültigem Idle-Schlüsselring. |
| `IDLE_STUDIO_ENABLED` | `off` | Schaltet Game Studio Tycoon auf diesem Server ausdrücklich frei. Sichtbar im Hub nur mit gültigem Idle-Schlüsselring. |
| `IDLE_FACTORY_ENABLED` | `off` | Schaltet Factory Empire auf diesem Server ausdrücklich frei. Sichtbar im Hub nur mit gültigem Idle-Schlüsselring. |

Den Exklusivschalter erst nach einer gesonderten Betriebsfreigabe setzen. Eine gesetzte Rollen-ID setzt eine gültige Guild-ID voraus. Fehlende OAuth-Pflichtwerte, eine ungültige Mitgliedsrichtlinie oder deaktiviertes Discord führen bei aktiver Modulsperre zu HTTP 503 mit `discord-configuration`. Eine fehlende, widerrufene oder kontofremde Sitzung führt zu HTTP 403 mit `discord-required`. Das Gruppenpasswort gilt unverändert. Der unabhängige Adminzugang unter `/admin` enthält Ticket- und Statistikmoderation. Ticket-Markdown ist dort unter `/admin/api/tickets/export.md` und `/admin/api/tickets/:id/export.md` abrufbar.

Ranked verlangt unabhängig vom Exklusivschalter eine gültige Sitzung pro Sitzplatz bei Rundenstart und Ergebnisbuchung. Mindestens zwei unterschiedliche Konten müssen teilnehmen. Mehrfachsitze, Bots und ein nachgewiesener Sitzungsverlust führen zu einer ungewerteten Partie. Eine Wiederanmeldung mit einer neuen Sitzung wertet dieselbe Partie nicht auf. Ein Reconnect mit derselben gültigen Sitzung kann die Wertung erhalten. Über einen Serverneustart wiederhergestellte Runden ohne verifizierbaren Sitzungsnachweis bleiben ungewertet.

Discord-Sitzungen laufen nach 30 Tagen oder 14 Tagen Inaktivität ab. Bei bestätigtem Widerruf erlischt die Berechtigung. Bei vorübergehendem Providerausfall behalten bereits nach der geltenden Richtlinie bestätigte Sitzungen ihre reguläre Gültigkeitsgrenze. Neue Anmeldungen brauchen einen erfolgreichen Providernachweis.

### Funktionen und Spiele ein-/ausschalten (V2-10)

Siehe [Abschnitt 4](#4-funktionen-und-spiele-ein--und-ausschalten).

| Variable | Beispiel | Standard | Bedeutung |
| --- | --- | --- | --- |
| `FEATURE_DISCORD` | `off` | an | Discord-Anmeldung abschalten, obwohl sie eingerichtet ist. |
| `FEATURE_RANKED` | `off` | an | Ranked-Wertung abschalten (neue Runden zählen nicht für die Ranked-Bestenliste). |
| `FEATURE_CAMERA` | `on` | **aus** | Reserviert für die spätere Video-Funktion; heute ohne Wirkung. |
| `DISABLED_GAMES` | `blackjack,sudoku` | leer = alle an | Spiel-IDs, kommagetrennt. |

### Grenzen und Feinabstimmung (alle optional)

| Variable | Beispiel | Standard | Bedeutung |
| --- | --- | --- | --- |
| `SESSION_SECRET` | `(zufälliger langer Text)` | leer = der Server erzeugt `secret.key` im Datenordner | Schlüssel für Cookies. Nur setzen, wenn er fest vorgegeben sein soll. Ändern = alle melden sich neu an. |
| `MAX_ROOMS` | `50` | 50 | Gleichzeitig offene Tische. |
| `CREATE_LIMIT` | `6` | 6 | Neue Tische je Anschluss und 10 Minuten. |
| `API_LIMIT` | `900` | 900 | Anfragen an `/api` je Anschluss und Minute (danach HTTP 429). |
| `NEW_ACCOUNT_LIMIT` | `30` | 30 | Neue Gast-Konten je Anschluss und 10 Minuten. |
| `MAX_CONN_PER_IP` | `30` | 30 | Gleichzeitige Verbindungen je Anschluss. |
| `PLAYER_TIMEOUT_MIN` | `5` | 5 | So lange darf ein Spieler offline sein, bevor er den Platz verliert. |
| `UPDATE_ANNOUNCE_MIN` | `5` | 5 | Vorlauf bei einer Update-Ankündigung per Signal (`SIGUSR2`). |
| `UPDATE_DRAIN_MAX_MIN` | `15` | 15 | So lange dürfen laufende Runden nach Ablauf der Frist noch fertig werden. |
| `LEADERBOARD_JOURNAL` | `on` | `off` | Hängt neue Runden an ein Journal an, statt nach jeder Runde die ganze Bestenliste zu schreiben. Lohnt sich erst bei sehr vielen Runden: [Bestenliste mit Journal](#bestenliste-mit-journal-optional-seit-3360). |

Die Anschluss-Grenzen zählen pro IP-Adresse. In der Produktionsvariante aktiviert `docker-compose.prod.yml` die Weitergabe vom direkten Traefik-Proxy. Mit `TRUST_PROXY_PEERS` lässt sich dessen Vertrauensgrenze auf konkrete Adressen begrenzen. [Abschnitt 9](#9-was-sebi-für-traefik-wissen-muss)

### Werte aus der Compose-Konfiguration

| Variable | Wert | Wo |
| --- | --- | --- |
| `PORT` | `3000` | Dockerfile. Muss zum Traefik-Label `loadbalancer.server.port` passen. |
| `DATA_DIR` | `/app/data` | Dockerfile. Das Volume hängt hier. |
| `TRUST_PROXY` | `1` | `docker-compose.prod.yml` (Besucher-IP und HTTPS vom unmittelbaren Proxy). |
| `TRUST_PROXY_PEERS` | leer | Optional in `.env` setzen. Beide Compose-Varianten übernehmen die kommagetrennte Liste konkreter Traefik-Adressen (IPv4 oder IPv6). |
| `NODE_ENV` | `production` | Dockerfile. |
| `APP_COMMIT` | Commit-Hash | Build-Argument `GIT_COMMIT`; steht unter „Ich“ und auf `/health`. |

### Nur für Tests und Skripte

`POKER_NO_DOTENV=1` (ignoriert die `.env`), `SOCKET_ACCESS_SWEEP_MS` (Prüfabstand für ruhige Socket-Verbindungen, Standard 60000), `DISCORD_API_BASE`, `DISCORD_AUTHORIZE_URL`, `DISCORD_RECHECK_MIN`, `DISCORD_RATE_MAX` (nachgebautes Discord in den Tests), `PLAYWRIGHT_CHANNEL`, `TEST_ALL_NODE_GLOB` (Testläufe). Für `scripts/backup.sh`: `BACKUP_DIR`, `KEEP_DAYS`, `VOLUME`, `BACKUP_RSYNC_TARGET`, `BACKUP_RCLONE_TARGET`. Für `scripts/release-check.sh`: siehe dessen Kopf. Im Betrieb der App nicht nötig.

## 4. Funktionen und Spiele ein- und ausschalten

Drei Funktionen und jedes einzelne Spiel lassen sich abschalten, ohne etwas zu löschen. Zwei Wege, die zusammenarbeiten:

1. **`.env`** legt die Grundeinstellung fest (`FEATURE_*`, `DISABLED_GAMES`). Gilt nach einem Neustart des Containers (`up -d`).
2. **`/admin` → „Funktionen & Spiele“** schaltet **sofort** um und überlebt Neustarts (gespeichert in `features.json` im Datenordner). „Zurücksetzen“ nimmt die Admin-Einstellung wieder weg, dann gilt die `.env` bzw. der Standard.

Reihenfolge: **Admin-Einstellung → `.env` → Standard.** Die Seite zeigt je Eintrag die Quelle (Admin-Einstellung, .env oder Standard).

| Funktion | Standard | Aus bedeutet |
| --- | --- | --- |
| Discord-Anmeldung | an (wirkt nur, wenn Discord eingerichtet ist) | Kein Discord-Knopf, `/auth/discord/*` antwortet 404, Discord-Sitzungen geben keinen Zugang mehr (das Gruppenpasswort funktioniert weiter). Konten und Verknüpfungen bleiben gespeichert; beim Einschalten gelten dieselben Sitzungen wieder. |
| Ranked-Wertung | an | Neue Runden zählen nicht für die Ranked-Bestenliste (Anzeige „Nicht gewertet: Ranked-Wertung ausgeschaltet“). Die alte Namensstatistik, Erfolge und bisherige Ranked-Ergebnisse bleiben. |
| Kamera / Video | **aus** | Heute ohne Wirkung. Der Schalter ist reserviert, damit die spätere Video-Funktion von Anfang an abschaltbar ist. |
| Einzelnes Spiel | an | Das Spiel verschwindet aus den Listen, neue Tische dafür und das Wechseln dorthin werden abgelehnt („… ist gerade ausgeschaltet“); ein Abendprogramm mit diesem Spiel startet nicht. **Laufende Tische spielen weiter.** Lokale Einzelspieler (Sudoku, 2048, …) werden nur ausgeblendet. |

Die Spiel-IDs stehen in der Admin-Liste. Sie sind kleingeschrieben, z. B. `blackjack`, `maumau`, `wuerfelpoker`. Ungültige Werte in der `.env` werden beim Start im Log gemeldet (`docker compose ... logs poker`) und ignoriert; der Release-Check findet sie vorher.

## 5. Update vom alten Stand auf Version 3.0.0

Gemeint ist der Stand **vor den Konten** (Version 2.0.0 vom 1. November 2026 oder älter, ohne Game-IDs, Discord, Ranked, Profile). Die Daten werden **nur ergänzt, nie umgebaut**: Alte Einträge bleiben unverändert, es kommen Felder und Dateien hinzu. Eine ältere Version kann das neue Format weiterlesen.

### Was passiert mit welchen Daten?

| Datei im Datenordner | Was beim ersten Start passiert | Was ihr merkt |
| --- | --- | --- |
| `leaderboard.json` (alte Statistik) | Wird auf das neue Format gehoben (Rundenspeicher für Ranked). **Vorher** entsteht einmalig `leaderboard.json.pre-v2-03`; der alte Bestand bleibt unverändert. | Die alte Namensstatistik steht weiter unter „Statistik“. Ranked beginnt bei null. Jeder kann seine alten Einträge unter *Ich → Identität → Meine alten Statistiken übernehmen* seinem Konto zuordnen (wer zuerst kommt). |
| `rooms.json` (offene Tische) | Wird unverändert gelesen. Plätze werden beim ersten Beitritt an das Konto gebunden. Ist die Datei defekt, wird sie vorher als `rooms.json.unlesbar-<Zeit>` kopiert. | Tische sind nach dem Neustart wieder da; der Host drückt einmal auf „Spiel starten“. Alte Plätze und Tokens funktionieren weiter. |
| `tickets.json` | Format bleibt (Version 1). Besitzer-Kennungen aus der Zeit vor den Konten werden beim nächsten Besuch des Besitzers durch seine Konto-ID ersetzt. | Eigene Tickets bleiben „meine“; Autoren bekannter Spieler zeigen ihre Game-ID. |
| `evening-plans.json`, `evening-reviews.json` | Wie Tickets: Besitzer werden beim nächsten Besuch ans Konto gebunden. | Planungen und Rückblicke bleiben erhalten. |
| `monopoly-boards.json`, `admin-log.json`, `history-*.json` | Unverändert. | – |
| `secret.key` | Unverändert. **Nicht löschen:** Sonst gelten alle Cookies nicht mehr (alle melden sich neu an, Gäste bekommen ein neues Konto). | – |
| **neu:** `accounts.json` | Entsteht beim ersten Seitenaufruf: ein Gast-Konto je Browser mit Game-ID (`#K7Q2`). | Unter „Ich“ steht die Game-ID. |
| **neu:** `backups/pre-v2-01/` | Einmalige Kopie von `leaderboard.json`, `rooms.json`, `tickets.json`, `evening-plans.json`, `evening-reviews.json`, `monopoly-boards.json`, `admin-log.json` **vor** der ersten Umstellung. | Bleibt liegen, wird nie überschrieben. |
| **neu (nur mit Discord):** `discord-sessions.json` | Discord-Sitzungen, nur als Hash; Provider-Tokens verschlüsselt. | – |
| **neu (nur nach Umlegen im Admin):** `features.json` | Admin-Einstellungen für Funktionen und Spiele. | – |

Zusätzlich: Das Passwort-Cookie `pa_auth` bleibt gültig, solange `SITE_PASSWORD` und `secret.key` gleich bleiben. Alte Browser ohne neues Cookie bekommen ein neues Gast-Konto, nie das eines anderen.

### Schritt für Schritt

1. **Vorher: sichern und prüfen** (auf dem Server):

   ```bash
   scripts/backup.sh                        # frische Sicherung des ganzen Datenordners
   scripts/restore-test.sh                  # beweist, dass sich diese Sicherung wieder einspielen lässt
   ```

2. **Aktuellen Stand und IMAGE merken.** Für den Rückweg: welcher Tag läuft jetzt?

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml images
   grep '^IMAGE=' .env
   ```

3. **Neue Dateien holen:** `git pull` im Serverordner (oder `docker-compose.yml`, `docker-compose.prod.yml`, `.env.example` und `scripts/` neu hochladen). **Wichtig:** `docker-compose.yml` reicht jetzt alle `.env`-Werte an den Container durch. Bei einer alten Compose-Datei kämen z. B. die Discord-Werte aus der `.env` nie im Container an.

4. **`.env` ergänzen:** neue Einträge aus `.env.example` übernehmen (am Ende steht der Block „Funktionen ein-/ausschalten“). Neue Pflichtwerte gibt es nicht. `IMAGE` auf die neue Version setzen, z. B. `ghcr.io/ttlpscwa/pokerabend:3.0.0` (erst eintragen, wenn die Version im Workflow gebaut ist).

5. **Release-Check vorher:**

   ```bash
   scripts/release-check.sh vorher
   ```

   Fehler beheben, bis er mit „keine Fehler“ endet. Warnungen lesen und bewusst entscheiden.

6. **Update ankündigen.** `/admin` → „Update ankündigen“ (z. B. 10 Minuten) oder `docker kill -s USR2 <container>`. Ab dann starten keine neuen Runden; laufende dürfen fertig werden. Nach der Frist speichert der Server alles und beendet sich selbst.

7. **Aufspielen:**

   ```bash
   docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
   docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
   ```

8. **Release-Check nachher:**

   ```bash
   scripts/release-check.sh nachher        # wartet bis zu 45 s auf einen gesunden Start und prüft die Version
   docker compose -f docker-compose.yml -f docker-compose.prod.yml logs --tail 50 poker
   ```

   Im Log stehen beim ersten Start u. a. „Sicherung vor der Konto-Umstellung: … Datei(en) in backups/pre-v2-01“.

9. **Von Hand prüfen:** anmelden, „Ich“ öffnen (Game-ID, Version 3.0.0), einen Tisch anlegen, `/admin` öffnen und unter „Funktionen & Spiele“ nachsehen, dass alles auf „Standard“ steht.

10. **Freunden Bescheid geben.** Der Text steht in der [CHANGELOG.md](../CHANGELOG.md) (Abschnitt 3.0.0).

### Rückweg

* **Schnell, ohne Datenverlust:** `IMAGE` in der `.env` auf den gemerkten alten Tag setzen, `up -d`. Die alte Version liest das neue Datenformat weiter (unbekannte Felder werden ignoriert; `accounts.json` bleibt ungenutzt liegen). Kontoabhängige Dinge (Game-IDs, Ranked) sind dann nicht sichtbar, kommen aber zurück, sobald wieder 3.0.0 läuft.
* **Sicher, auf den Stand vor dem Update:** Container stoppen, Sicherung aus Schritt 1 zurückspielen ([Abschnitt 7](#7-sichern-und-wiederherstellen)), altes Image starten. Zwischenzeitlich gespielte Runden sind dann weg.
* **Seit 3.18.0 (Anzeigeeinstellungen):** Ein Zurückrollen auf eine ältere Version als 3.18.0 verwirft in den Konten gespeicherte Anzeigelisten, die `tables` oder `idle` enthalten, aus der Ansicht (keine Spiel- oder Kontodaten). Die Werte bleiben gespeichert, solange dort an dieser Liste nichts geändert wird, und gelten nach dem erneuten Aktualisieren wieder.
* **Nur eine Datei zurück:** Aus `backups/pre-v2-01/` (Stand vor den Konten) oder `leaderboard.json.pre-v2-03` (Stand der Bestenliste vor Ranked) die Datei in den Datenordner kopieren, bei gestopptem Container.

## 6. Jedes weitere Update

```bash
scripts/backup.sh && scripts/release-check.sh vorher          # sichern und prüfen
# /admin → Update ankündigen (oder docker kill -s USR2 <container>); warten, bis der Server sich beendet hat
git pull                                                       # neue Compose-Dateien/Skripte
docker compose -f docker-compose.yml -f docker-compose.prod.yml pull
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
scripts/release-check.sh nachher
```

**Hinweis ab Version 3.18.0 (Zurückrollen):** Die Anzeigeeinstellungen kennen jetzt die Kennungen `tables` (Offene Tische) und `idle` (Kategorie Idle). Ein älterer Server weist ein Speichern mit diesen Kennungen mit Fehler 400 ab und verwirft gespeicherte Listen, die sie enthalten (z. B. alle ausgeblendeten Bereiche eines Kontos). Das betrifft nur die Anzeige, keine Spiel- oder Kontodaten; mit Version 3.18.0 oder neuer sind die Werte wieder da. Server und Seite laufen im selben Image und werden gemeinsam aus- und zurückgerollt. Nach einem Zurückrollen können offene Browser-Tabs mit der neuen Seite ihre Einstellungen vorübergehend nicht speichern, bis sie neu geladen werden.

Tische bleiben erhalten: Gespeichert wird beim Beenden, der Host startet nach dem Neustart die nächste Runde. Mitten in einer Runde wird nie abgebrochen, wenn die Frist reicht (`UPDATE_DRAIN_MAX_MIN`).

### Öffentliche Roadmap und Freigabeschalter (seit 3.19.0)

Die Besucher-Roadmap kommt aus der kuratierten Datei `docs/roadmap/public-roadmap.json` (sechs Abschnitte: Neu veröffentlicht, In Entwicklung, Als Nächstes, Geplant, Ideen, Pausiert; Texte auf Deutsch und Englisch). Der Server liefert sie über `/api/roadmap` als Whitelist-Projektion aus; interne Zuordnungen und Belege verlassen den Server nie.

* **Freigabeschalter `approved`:** Steht er in der Datei auf `false`, liefert `/api/roadmap` keine Einträge und der Hub zeigt weiter die bisherige Roadmap. Erst nach der redaktionellen Freigabe wird er auf `true` gesetzt; das ist eine Änderung der Datei (Commit, Version, Image-Build, Aufspielen), keine Einstellung im Betrieb.
* **Neu veröffentlicht nur mit Beleg:** Ein Eintrag erscheint dort nur, wenn der **laufende Build** ihn belegt: Version und Build müssen zum festgehaltenen Produktivbeleg passen. Ein Rollback auf einen älteren Stand, dieselbe Version mit anderem Build oder ein unbekannter Build halten den Eintrag zurück. Ein grüner CI-Lauf, ein Push oder ein veröffentlichtes Image sind **kein** Produktivdeployment: Umgesetzt (committet), CI-abgenommen (Volllauf grün) und produktiv bereitgestellt (Healthcheck mit passendem Build) sind drei getrennte Stufen.
* **Image:** Vor dem Docker-Build prüft Git im vollständigen Checkout, ob der beobachtete Produktivcommit die Umsetzung enthält und zum neuen Image-Commit gehört. Der Workflow legt den entsprechenden Nachweis in `server/roadmap-build-proof.json` ab. Die Dockerfile übernimmt den Nachweis mit `server/`. Git und seine Historie bleiben außerhalb des Images. Der Server verlangt die exakte Übereinstimmung von voller Commit-ID und Version mit dem Manifest. Bei gleicher Version wie im Produktivbeleg muss es derselbe Produktivcommit sein.
* **Lokaler Build:** Für ein Image mit Belegen zuerst `node scripts/build-roadmap-proof.mjs "$(git rev-parse HEAD)"` aus einem vollständigen Checkout mit unveränderten versionierten Dateien ausführen und denselben SHA als `GIT_COMMIT` übergeben. Fehlt der Buildnachweis oder passt er nicht, bleiben veröffentlichte Einträge verborgen. Fehlt die kuratierte Besucherdatei, liefert `/api/roadmap` nur `approved: false`.
* **Bisherige Roadmap erhalten:** `/roadmap` und `/api/whats-new` sind unverändert. Die ausführliche frühere Roadmap bleibt unter `#roadmap/verlauf` erreichbar; die Änderungshistorie („Was ist neu“) bleibt getrennt von der Veröffentlichungsübersicht.
* **Zurückrollen:** Ein älterer Server kennt `/api/roadmap` nicht; die neue Seite fällt dann auf die bisherige Roadmap zurück. Ein älterer Browser-Tab mit neuem Server nutzt weiter `/roadmap`. Es gehen keine Daten verloren. Server und Seite werden wie sonst gemeinsam aus- und zurückgerollt.
* **Index:** Änderungen an der Besucherdatei oder anderen Planungsquellen verlangen `node scripts/build-roadmap-index.mjs --write` (siehe `docs/roadmap/INDEX.md`).

## 7. Sichern und Wiederherstellen

### Gesperrten kontogebundenen Platz wiederherstellen

Meldet die Tischübersicht im Adminbereich eine nicht auflösbare Kontobindung, bleibt die gespeicherte Zuordnung erhalten. Die Warnung im Admin-Protokoll enthält den Tisch und den Sitz. Beim Laden wird der Befund je Platz einmal erfasst. Eine Partie mit einem solchen Teilnehmer erhält keinen Eintrag in Bestenliste, Ranked oder Erfolgen.

- Eine gültige Sicherung prüfen, die das ursprüngliche Konto und den zugehörigen Tischstand belegt. Den Wiederherstellungsablauf in einer isolierten Kopie prüfen, bevor eine Sicherung für den laufenden Betrieb übernommen wird. Nach dem Wiederanlauf ist der Platz bei gültiger ursprünglicher Bindung regulär wiederaufnehmbar.
- Alternativ entfernt der Host den alten Platz über die bestehende Spielfunktion. Im Adminbereich steht für einen gesperrten Platz eine gezielte Entfernung mit Bestätigung bereit. Anschließend kann die Person regulär neu beitreten.
- Fehlt die Referenz bereits in der Raumdatei, ist keine eindeutige Wiederherstellung aus dem aktuellen Raumzustand möglich. Für eine Zuordnung sind übereinstimmende frühere Sicherungen erforderlich.

Kontodaten werden vor abhängigen Tischständen über die bestehende atomare Dateispeicherung geschrieben. Schlägt der Kontoschreibvorgang fehl, bleibt der letzte gespeicherte Tischstand erhalten. Ein fehlgeschlagener Raumschreibvorgang kann bereits neue Kontodaten hinterlassen. Beide Dateien haben getrennte Commit-Punkte. Alte Referenzen bleiben im Fehlerfall erhalten und werden beim Laden einzeln geprüft. Der Server wiederholt ausstehende Speicherschritte. Scheitert der abschließende Schreibvorgang beim Herunterfahren, signalisiert der Prozess den Fehler über seinen Exitcode.


**Was gesichert wird:** das ganze Volume (`/app/data`): Tische, Verläufe, Bestenliste, Konten, Tickets, Planungen, Admin-Protokoll, `secret.key`, `features.json`.

Sobald Idle-Bestandsdaten unter `/app/data/idle` vorliegen, Server für eine konsistente Sicherung von Konten und Idle-Savepoints stoppen. Die Schlüsselkonfiguration getrennt sichern. Hinweise zu Writer-Sperre, defekten Daten und Wiederherstellung stehen in der [Idle-Betriebsdokumentation](idle-engine.md#datenablage-und-betrieb).

**Einrichten** (einmal auf dem Server):

```bash
chmod +x scripts/backup.sh scripts/restore-test.sh scripts/release-check.sh
sudo install -d -m 0700 -o "$(id -un)" /var/backups/spieleabend
scripts/backup.sh                                              # einmal von Hand testen
crontab -e                                                      # täglich um 4:30 Uhr:
30 4 * * * /srv/spieleabend/scripts/backup.sh >> /var/log/spieleabend-backup.log 2>&1
0 5 * * 0  /srv/spieleabend/scripts/restore-test.sh >> /var/log/spieleabend-restore-test.log 2>&1   # sonntags: beweist, dass sich die Sicherung einspielen lässt
```

`backup.sh` verwendet unter Debian Bash und GNU-Werkzeuge. Es akzeptiert ein vorhandenes, eindeutig bestimmtes Daten-Volume. Bei mehreren Treffern `VOLUME` setzen. Der Sicherungscontainer liest das Volume ohne eigenes Netzwerk. Das Hostskript schreibt und prüft das Archiv zuerst temporär und veröffentlicht es dann exklusiv als `spieleabend-JJJJ-MM-TT_HHMM.tar.gz` mit Dateimodus `0600`. Dazu benötigt das Ziel ein lokales Dateisystem mit Hardlinks. Das Verzeichnis muss dem Sicherungskonto gehören und darf für andere Konten nicht beschreibbar sein. Ein Verzeichnis mit Modus `0700` schützt zusätzlich die Dateinamen. Bestehende Dateien und ihre Berechtigungen werden nicht geändert.

`KEEP_DAYS` (standardmäßig 14) steuert die Meldung zur manuellen Aufbewahrungsprüfung. Es findet keine automatische Löschung statt. Ein fehlgeschlagener Offsite-Transfer lässt das lokale Archiv bestehen. Optionale Ziele werden wie bisher über `BACKUP_RSYNC_TARGET` beziehungsweise `BACKUP_RCLONE_TARGET` angegeben. Die Skriptmeldungen geben das Ziel nicht aus. Da das Archiv auch Schlüsselmaterial enthalten kann, muss der Betreiber Zugriffsschutz und Verschlüsselung am Ziel gesondert sicherstellen.

Der Restore-Test läuft mit Node.js aus dem Projektverzeichnis. Ohne Pfad verwendet er die neueste reguläre Sicherungsdatei aus `BACKUP_DIR`. Unter Windows lässt sich `scripts/restore-test.sh` mit Git Bash starten. Mit Node.js ist auch `node scripts/restore-test.mjs <Archivpfad>` möglich.

Das Skript entpackt reguläre Dateien und Verzeichnisse in einen privaten temporären Datenordner. Archive mit Links, Sonderdateien, erweiterten Tar-Einträgen oder ungültigen Pfaden werden abgewiesen. Der Prüfserver bindet ausschließlich an `127.0.0.1` und erhält seinen freien Port vom Betriebssystem. Für den API-Test wird eine eigene temporäre Anmeldung erzeugt. Das Skript setzt die interne Markierung `POKER_RESTORE_CHECK` ausschließlich für seinen Prüfprozess. Produktionskonfiguration und Originalarchiv bleiben getrennt. Nach dem Test oder einem abfangbaren Abbruch werden Server und Datenordner bereinigt. Nach einem erzwungenen Prozessabbruch oder Systemausfall den eventuell verbliebenen Ordner `pokerabend-restore-*` im temporären Verzeichnis des ausführenden Kontos prüfen und bei Bedarf separat bereinigen.

**Daten-Rollback:** Vor der Freigabe das Archiv mit `scripts/restore-test.sh` prüfen. Die Daten in ein neues, eindeutig benanntes Volume wiederherstellen und das bisherige Volume unverändert aufbewahren. Vor dem Umschalten den vorgesehenen Image-Digest mit dieser Kopie, dem richtigen Schlüsselstand und geeigneten isolierten Zugangsdaten prüfen. Ein reiner Image-Rollback kann dasselbe Volume nur verwenden, wenn die Rückwärtskompatibilität für den tatsächlichen Datenstand belegt ist. Nach Freigabe und Umschaltung den aktiven Mount und `scripts/release-check.sh nachher` kontrollieren.

`secret.key`, ein separat gesetztes `SESSION_SECRET` und der Idle-Signaturschlüsselring haben getrennte Aufgaben. Die Volume-Sicherung erfasst die Datei im Volume. Separat gesetzte Geheimnisse müssen zum restaurierten Stand passen und getrennt gesichert sein. Ein abweichender Sitzungsschlüssel entwertet die damit signierten Zugangs- und Gast-Cookies. Idle-Dateien verwenden den eigenen Signaturschlüsselring.

### Bestenliste mit Journal (optional, seit 3.36.0)

Der Server schreibt nach jeder Runde die ganze `leaderboard.json`. Das ist einfach und reicht lange. Erst ab etwa 10.000 gespeicherten Runden (Datei größer als 7 MB) stockt es beim Schreiben spürbar. Dann hilft `LEADERBOARD_JOURNAL=on` in der `.env`: Neue Runden kommen als kurze Zeile in eine zweite Datei `leaderboard.journal-…`, und nur alle 1.000 Runden wird die ganze Datei geschrieben.

* **Einschalten:** Sicherung anlegen und mit `scripts/restore-test.sh` prüfen, Schalter setzen, Container neu starten. Umgestellt wird mit der ersten neuen Runde. Eine Umrechnung der Daten gibt es nicht.
* **Ausschalten:** Schalter auf `off`, Container neu starten. Der Server beendet sich dabei regulär und schreibt vorher alles in `leaderboard.json`.
* **Sichern:** `scripts/backup.sh` läuft wie bisher, auch im Betrieb. Beide Dateien gehören zusammen. Wer Dateien einzeln kopiert, stoppt vorher den Server, dann reicht `leaderboard.json`.
* **Ältere Version starten:** Nach regulärem Beenden ist nichts zu tun. Nach einem Absturz startet Docker den Server von selbst neu, danach genügt es ebenfalls, ihn regulär zu beenden. Nur wenn die neue Version gar nicht mehr startet, bei gestopptem Container einmal ausführen:

  ```bash
  docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm --no-deps poker node scripts/leaderboard-journal.mjs /app/data
  ```

  Das geht nur mit dem neuen Image, also bevor `IMAGE` auf den alten Tag zeigt. Wer es vergisst, verliert nichts: Die Runden kommen dazu, sobald wieder eine neue Version läuft.

Ablauf, Fehlerfälle und Messwerte stehen in [bestenliste.md](bestenliste.md#journal-nur-anhängen-statt-alles-schreiben).

## 8. Fehlersuche

Zuerst immer: Zustand und Log ansehen.

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml ps
docker compose -f docker-compose.yml -f docker-compose.prod.yml logs --tail 100 poker
curl -s https://DEINE-DOMAIN/health
scripts/release-check.sh                                         # prüft .env, Sicherung und Healthcheck in einem Rutsch
```

| Symptom | Wahrscheinliche Ursache | Was tun |
| --- | --- | --- |
| `up -d` bricht ab: „Bitte SITE_PASSWORD in der .env setzen“ | `.env` fehlt oder liegt im falschen Ordner. | `.env` neben die Compose-Dateien legen, `ls -la .env`. |
| Container startet immer wieder neu | Log lesen. Häufig: Datenordner nicht schreibbar, Port belegt, kaputte Datei. | `logs --tail 100 poker`; Volume-Rechte prüfen (der Container läuft als Benutzer `node`). |
| Browser: „404 page not found“ (kleiner Text, kein Spiel) | Traefik kennt den Router nicht: Netz `proxy` fehlt, Container nicht im Netz, Label falsch. | `docker network ls`, `docker inspect <container>` auf das Netz `proxy`; [Abschnitt 9](#9-was-sebi-für-traefik-wissen-muss). |
| Zertifikatsfehler / Browser warnt | DNS zeigt noch nicht auf den Server, oder Let's Encrypt konnte nicht prüfen. | `dig +short DEINE-DOMAIN`, Traefik-Log ansehen. |
| Seite lädt, aber „Verbindung getrennt“ / Tisch lädt nicht | WebSocket-Upgrade kommt nicht durch (Proxy davor, Firewall). | Siehe Abschnitt 9; im Browser-Netzwerkreiter die `socket.io`-Anfrage ansehen. |
| Alle sehen „Zu viele Anfragen“ / „Zu viele neue Geräte“ (HTTP 429) | `TRUST_PROXY` fehlt: Alle Besucher teilen sich die Proxy-Adresse und damit die Grenzen. | Prod-Compose benutzen (`-f docker-compose.prod.yml`); Traefik muss `X-Forwarded-For` setzen. |
| Passwort richtig, Anmeldung klappt trotzdem nicht | Cookie wird nicht gespeichert (Browser blockiert) oder `SITE_PASSWORD` enthält ein Anführungszeichen/Leerzeichen am Ende. | `.env`-Wert ansehen; anderes Gerät testen. |
| Alle mussten sich neu anmelden | `SITE_PASSWORD`, `SESSION_SECRET` oder `secret.key` hat sich geändert. | Erwartetes Verhalten. Beim Zurückspielen darauf achten, dass `secret.key` mitkommt. |
| `/admin` zeigt 404 | `ADMIN_PASSWORD` ist leer. | In der `.env` setzen, `up -d`. |
| „Mit Discord anmelden“ fehlt | Discord nicht vollständig eingerichtet, `DISCORD_GUILD_ID` fehlt (Knopf nur dann), `FEATURE_DISCORD=off`, oder im Admin ausgeschaltet. | `scripts/release-check.sh vorher`; `/admin` → Funktionen. |
| Discord meldet „redirect_uri“ ungültig | `PUBLIC_URL` weicht von der im Portal eingetragenen Adresse ab. | Im Portal `PUBLIC_URL/auth/discord/callback` eintragen; `PUBLIC_URL` ohne Schrägstrich am Ende. |
| Ein Spiel fehlt in der Liste | Es ist ausgeschaltet. | `/admin` → Funktionen & Spiele, oder `DISABLED_GAMES` prüfen. |
| Runden zählen nicht für Ranked | Ranked aus, oder Gäste/Bots/zu wenige registrierte Menschen am Tisch. | Unter „Stand“ am Tisch („Nicht gewertet · Grund“), `/admin` → Funktionen. |
| Tische nach dem Neustart weg | `rooms.json` fehlt/ist defekt, oder das Volume wurde neu angelegt. | Im Datenordner nach `rooms.json.unlesbar-*` suchen; ggf. Sicherung zurückspielen. |
| Spieler meldet: „Dein gespeicherter Stand … wurde deshalb nicht geöffnet“ | Der Idle-Spielstand widerspricht den Regeln, ist beschädigt oder stammt aus einer anderen Version. Er liegt unverändert auf dem Server. | [Idle-Spielstand lässt sich nicht öffnen](#ein-idle-spielstand-lässt-sich-nicht-öffnen) |
| Update-Banner hängt | Eine Runde läuft noch. | Läuft maximal `UPDATE_DRAIN_MAX_MIN` Minuten nach Fristende; sonst `/admin` → Raum schließen. |
| Container „unhealthy“ | `/health` antwortet nicht in 3 s. | `logs poker`; `docker exec <container> wget -qO- http://localhost:3000/health`. |
| Datenträger voll | Alte Sicherungen, Verläufe. | `df -h`, `BACKUP_DIR` aufräumen (`KEEP_DAYS`), `/admin` → Datendateien zeigt die Größen. |

### Ein Idle-Spielstand lässt sich nicht öffnen

Der Server ersetzt oder repariert einen solchen Stand nie von selbst. Die Datei unter `/app/data/idle/<spiel>/` bleibt, wie sie ist. Nicht löschen und nicht von Hand ändern.

1. **Grund ansehen:** `logs poker | grep "Idle-Spielstand"`. Die Zeile nennt Spiel, Fehlercode, verletzte Regel und Zeitpunkt des Stands, zum Beispiel `Idle-Spielstand factory: invalid-game-state, Auftragsstand (Stand vom 2026-12-20T18:04:11.000Z)`. Konto und Inhalt stehen nicht darin.
2. **Nach dem Fehlercode vorgehen:**
   - `unsupported-version`: Der Stand kommt aus einer anderen Version des Spiels, meist nach einem Zurückrollen. Mit dem Image, das ihn geschrieben hat, geht er wieder auf.
   - `invalid-game-state` bei mehreren Spielern oder gleich nach einem Update: wahrscheinlich eine zu strenge Regel. Die Protokollzeile an die Entwicklung geben. Mit der Korrektur öffnen sich die Stände wieder.
   - `invalid-game-state` bei einem einzelnen Stand oder `corrupt-save`: Die Daten sind beschädigt. Eine Sicherung von vor dem Schaden prüfen und zurückspielen, Ablauf unter [Sichern und Wiederherstellen](#7-sichern-und-wiederherstellen). Welche Fälle eine Entscheidung des Betreibers brauchen, steht in der [Entscheidungsvorlage](idle-engine.md#entscheidungsvorlage-zur-wiederherstellung).
3. **Dem Spieler sagen**, dass sein Stand noch da ist. Den Rohinhalt bekommt er in den Einstellungen über „Meine Daten herunterladen“.

`unsaved-state` heißt: Der laufende Stand einer Sitzung hat sich widersprochen und wurde nicht gespeichert. Das ist ein Programmfehler. Der letzte gespeicherte Stand ist in Ordnung, die Protokollzeile gehört an die Entwicklung.

## 9. Was Sebi für Traefik wissen muss

Kurz: Die App braucht nichts Besonderes, nur ein normales Docker-Routing. Alles Nötige steht in den Labels von `docker-compose.prod.yml`.

* **Netz:** Der Container hängt an dem externen Docker-Netz **`proxy`** (und an seinem eigenen Standardnetz). Traefik muss ebenfalls in `proxy` sein. `traefik.docker.network=proxy` ist gesetzt.
* **Entrypoint und Zertifikate:** Router `poker` auf Entrypoint **`websecure`**, TLS an, Resolver **`letsencrypt`**. Regel: `Host(`${DOMAIN}`)`.
* **Port:** Dienst-Port **3000** (`loadbalancer.server.port`). Die App veröffentlicht **keinen** Port auf dem Host (`ports: !reset []`, nur `expose`). Wer Port 3000 nach außen öffnet, umgeht HTTPS, Anmeldung auf IP-Basis und die Header-Prüfung: nicht tun.
* **Genau eine Instanz.** Keine Replikas, keine zwei Container hinter einem Router. Tische liegen im Arbeitsspeicher. „Sticky Sessions“ ändern daran nichts.
* **WebSocket (Socket.IO):** funktioniert mit Traefik ohne Zusatzkonfiguration. Der Upgrade läuft über denselben Router. Bitte keine Timeouts einstellen, die ruhige Verbindungen nach wenigen Sekunden kappen (der Browser verbindet sich selbst neu, aber es fällt unangenehm auf). Standardwerte von Traefik sind in Ordnung.
* **Weitergereichte Header:** Die App prüft die unmittelbare TCP-Gegenstelle. Ohne explizite Adressliste bleiben Loopback, private IPv4-Netze und IPv6-ULA im Kompatibilitätsmodus zulässig. Im geteilten Docker-Netz kann dabei auch ein anderer privater Peer zulässig sein. Setze deshalb `TRUST_PROXY_PEERS` auf die tatsächlich eingesetzten Traefik-Adressen und berücksichtige Adresswechsel beim Neustart. Die App verwendet nur den letzten gültigen Eintrag am Ende von `X-Forwarded-For` und den einzelnen Wert `https` aus `X-Forwarded-Proto`. Für API- und Socket-Herkunft zählt der originale HTTP-Host. Traefik reicht ihn mit seinem Standard `passHostHeader: true` durch. Eine vorgeschaltete CDN-Vertrauenskette erfordert eine eigene Konfiguration und Abnahme. [Traefik-Entrypoints](https://doc.traefik.io/traefik/reference/install-configuration/entrypoints/) · [Traefik-Dienste](https://doc.traefik.io/traefik/reference/routing-configuration/http/load-balancing/service/)
* **Header nicht doppelt setzen:** Die App setzt selbst CSP, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, Cross-Origin-Header und (nur über HTTPS) HSTS. Bitte in Traefik keine abweichenden Sicherheits-Header-Middleware davorhängen, sonst widersprechen sich die Werte.
* **Kompression:** Die Middleware `poker-gzip` (`compress=true`) hängt am Router. Die App komprimiert nicht selbst.
* **Healthcheck:** `/health` ist ohne Anmeldung erreichbar und liefert `{"ok":true,"version":"…","commit":"…","uptime":…}`. Das Image hat einen eigenen `HEALTHCHECK` (intern auf `localhost:3000`). Ein externer Wächter (Uptime Kuma o. Ä.) sollte `https://DOMAIN/health` auf das Stichwort `"ok":true` prüfen.
* **Admin und Tickets liegen unter derselben Domain** (`/admin`, `/api/tickets`). Wer die Admin-Seite zusätzlich schützen will (IP-Liste, Basic-Auth davor), kann das mit einer Traefik-Middleware nur auf dem Pfad `/admin` tun; die App bleibt davon unberührt, hat aber ihr eigenes Passwort.
* **Updates ohne Traefik-Eingriff:** Das Image ändert sich, Labels und Netz nicht. Ein Neustart des Containers genügt; Traefik erkennt ihn selbst.
* **Nach dem Umbau prüfen:**

  ```bash
  curl -sI https://DOMAIN/ | head -3                                            # 302 auf /login ist richtig (ohne Cookie)
  curl -s https://DOMAIN/health                                                 # ok
  curl -sI -H 'Accept-Encoding: gzip' https://DOMAIN/hub.js | grep -i content-encoding   # gzip
  curl -sI https://DOMAIN/ | grep -i strict-transport-security                  # kommt nur über HTTPS
  ```

## 10. Release-Check vor dem Aufspielen

`scripts/release-check.sh` **prüft nur und verändert nichts** (kein `pull`, kein `up`, keine Schreibzugriffe; Passwörter erscheinen nie in der Ausgabe).

```bash
scripts/release-check.sh vorher       # .env, Docker-Image-Version, Sicherung (und der aktuelle Healthcheck zur Info)
scripts/release-check.sh nachher      # Healthcheck muss ok sein und die erwartete Version melden
scripts/release-check.sh              # beides nacheinander
```

Für die Abnahme `EXPECTED_VERSION` und `EXPECTED_COMMIT` des vorgesehenen Builds angeben. `nachher` verlangt die Versionsangabe und den angeforderten Commit-Nachweis auch bei erfolgreichem HTTP-Status. `/health` liefert sieben hexadezimale Stellen. Prüfe den vollständigen Commit und den Digest zusätzlich am tatsächlich laufenden Image. Ein Match des kurzen Health-Werts allein identifiziert keinen vollständigen Image-Digest.

Was geprüft wird:

* **`.env`:** Datei vorhanden und nicht für alle lesbar, nicht in Git eingecheckt, `DOMAIN`/`IMAGE`/`SITE_PASSWORD` gesetzt, Passwörter nicht leer/kurz/Platzhalter, Discord ganz oder gar nicht, `PUBLIC_URL` mit https ohne Schrägstrich, Discord-IDs nur Ziffern, `FEATURE_*` = on/off, `DISABLED_GAMES` mit gültigen IDs, Zahlenwerte positiv, unbekannte Variablen (Tippfehler).
* **Docker-Image:** feste Version statt `:latest`, Image lokal vorhanden, Version im Image gleich der erwarteten (`package.json`), Compose-Dateien gültig, kein veröffentlichter Port in `docker-compose.prod.yml`. Zeigt den aktiven Docker-Kontext an.
* **Sicherung:** Ordner und neueste `spieleabend-*.tar.gz` vorhanden, nicht älter als `MAX_BACKUP_AGE_H` (26 Stunden), Archiv lesbar, Datendateien und `secret.key` enthalten.
* **Healthcheck:** `/health` von `HEALTH_URL` (Standard `https://$DOMAIN/health`) antwortet `"ok":true`, Version (und optional Commit) stimmt, Container meldet `healthy`.

Ende 0 = keine Fehler (Warnungen sind erlaubt), Ende 1 = mindestens ein Fehler: **nicht aufspielen**. Alle Einstellungen stehen im Kopf des Skripts (`ENV_FILE`, `BACKUP_DIR`, `HEALTH_URL`, `EXPECTED_VERSION`, `EXPECTED_COMMIT`, `HEALTH_WAIT_S`, `COMPOSE_FILES`, `RELEASE_CHECK_SKIP_DOCKER`, `RELEASE_CHECK_NO_RUN`).

## Spieler und Bestenliste bereinigen (Adminseite)

- **Spieler löschen** nutzt die Konto-Löschung der App (Konto, Geräte, Discord-Verknüpfung, Einstellungen, Erfolge, Idle-Spielstände). Ergebnisse anderer bleiben, der Name wird anonymisiert; Tickets und Planungen verlieren nur die Kontozuordnung. Spieler an einem Tisch werden nicht gelöscht.
- **Alle Spieler löschen** verlangt aktuelle Voranzeige, Admin-Passwort, den Text „ALLE SPIELER LÖSCHEN“ und eine erfolgreich geprüfte Sicherung (`data/backups/…`).
- **Statistik endgültig löschen / Bestenliste zurücksetzen** entfernt Runden und Zähler (`leaderboard.json`), nicht die Konten und nicht bereits freigeschaltete Erfolge. „Gesamte Bestenliste“ verlangt zusätzlich Passwort und Text „BESTENLISTE ZURÜCKSETZEN“. Ausblenden einzelner Partien bleibt umkehrbar im Bereich „Partien“.
- Vor jeder dieser Aktionen entsteht eine geprüfte Sicherung mit allen aktiven Datendateien. Für eine Rückkehr den folgenden Offline-Ablauf verwenden.

### Sicherung und Wiederherstellung (Admin-Aktionen)

- Jede Sicherung enthält `MANIFEST.json` mit der SHA-256-Summe jeder Datei; Sicherungen werden nie überschrieben (bei gleichem Zeitstempel kommt ein Zähler dazu).
- Mit `BACKUP_DIR=/absoluter/pfad` (z. B. anderes Volume) liegen die Sicherungen außerhalb des Datenvolumes; ohne die Variable unter `data/backups/`.
1. Alle App-Instanzen und sonstige Schreiber des Datenvolumes stoppen und automatische Neustarts bis zum Abschluss aussetzen. Die Startprüfung greift ab Anlage von `.restore-operation` und wird beim Prozessstart ausgeführt. Datenverzeichnis, Sicherungsort und bei Bedarf den absoluten `BACKUP_DIR` prüfen. Bei Docker das tatsächlich verwendete Volume mit derselben Berechtigung einhängen. Der Script-Einstieg ist ab diesem Release auch im Image vorhanden.
2. `node scripts/restore-data-backup.mjs <Datenordner> <Sicherungsordner>` prüft Dateiliste und SHA-256. Für die Wiederherstellung denselben Aufruf mit `--ja` ausführen. Das Script prüft den Zielbestand im Datenvolume, legt unter `vor-wiederherstellung-…` eine vollständige Vorsicherung an und fixiert beide Manifest-Prüfsummen im Journal.
3. Bei Unterbrechung alle Schreiber offline lassen. Mit `node scripts/restore-data-backup.mjs <Datenordner> --resume` denselben Vorgang fortsetzen oder mit `--rollback` zur festgeschriebenen Vorsicherung zurückkehren. `--resume` setzt auch einen bereits begonnenen Rücksprung fort. `--worker-stopped` ist für den Wechsel der Ausführungsumgebung vorgesehen, wenn der Stillstand des vorherigen Restore-Prozesses ausdrücklich geprüft wurde. Derselbe konfigurierte Sicherungsordner muss für die Wiederherstellung aktiver Daten erneut erreichbar sein. Bei einem Abbruch mit gültiger Vorbereitungsmarkierung beenden beide Befehle die Vorbereitung sicher. Die aktive Dateiliste wurde dann noch nicht verändert. Für einen neuen Versuch die Sicherung erneut mit `--ja` wählen. Sobald der Rücksprung angenommen ist, speichert das Skript die Richtung vor dem Kopieren der Rücksprungdaten.
4. Erst nach der Erfolgsmeldung die App starten. Sie verweigert den Start, solange `.restore-operation` vorhanden ist. Bei beschädigtem oder fehlendem Journal Datenordner, Vorsicherung und Arbeitsordner erhalten. Den Bestand bei gestoppter App anhand des verifizierten ursprünglichen oder ausgewählten Manifests manuell abgleichen und zuerst in einem isolierten Verzeichnis wiederherstellen. Den Sperrordner erst nach vollständiger Prüfung des wiederhergestellten Bestands und eindeutiger Zuordnung durch den Betreiber auflösen.

Der Daten-Mountpoint bleibt bestehen. Aktive Dateien werden einzeln atomar ersetzt. Journal und abschließender vollständiger Hashvergleich sichern den Wiederanlauf über mehrere Dateien. Reservierte Sicherungs- und Arbeitsverzeichnisse gehören nicht zum Satz aktiver Dateien. Bei älteren externen Sicherungen wird ein eingebettetes `backups/` vollständig geprüft. Der lokale Sicherungsverlauf bleibt erhalten. Verschachtelte Fremd-Mounts im aktiven Datenbaum werden auf Linux erkannt. Für Staging, Vorsicherung und die jeweils veröffentlichte Datei muss ausreichend Speicherplatz verfügbar sein.

Dateiinhalte werden vor der Veröffentlichung synchronisiert. Unter Linux synchronisiert das Script auch die betroffenen Verzeichnisse. Unter Windows stellt Node dafür keine Verzeichnissynchronisation bereit. Dort belegt die Testmatrix Prozessabbrüche, keine Stromausfälle.
- Löschen mehrerer Konten ist keine Datenbank-Transaktion: jedes Konto wird einzeln und vollständig gelöscht oder bleibt unberührt; Fehler werden pro Konto gemeldet. Die vorherige Sicherung ist der Weg zurück.
