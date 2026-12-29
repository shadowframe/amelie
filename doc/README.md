# Amelie · Entwicklungsdokumentation

Diese Anleitung richtet sich an Entwicklerinnen und Entwickler, die das Spiel lokal starten, ändern, testen oder mit **OMP** als Coding-Agent weiterentwickeln möchten. Spielbeschreibung, Steuerung und ein Ablaufdiagramm der Wohnzimmerquest stehen in der [Projekt-README](../README.md). Ein neues Spiel beginnt mit einem Märchen im Kinderzimmer und führt Amelie über Bushaltestelle, Zugfahrt und Zirndorf Kneippallee in Jan's Wohnzimmer. Vorhandene Spielstände starten weiterhin am gespeicherten Schauplatz.

## Voraussetzungen

- **Node.js 22** und npm. Die GitHub-Actions-Pipeline baut mit Node.js 22; die Versionsangabe in `package.json` erzwingt sie derzeit nicht.
- Ein aktueller Browser mit **WebGL 2** für die Three.js-Szene.
- Optional: **OMP** als eigenständiger Coding-Agent. OMP ist weder npm-Abhängigkeit noch Voraussetzung für Build oder Spielbetrieb.

Versionen prüfen:

```sh
node --version
npm --version
```

## Lokal installieren und starten

Nach dem Checkout das Projektverzeichnis öffnen und die festgeschriebenen npm-Abhängigkeiten installieren:

```sh
npm ci
npm run dev
```

Vite gibt die lokale Adresse im Terminal aus; standardmäßig ist das `http://localhost:5173/`. Den Server während der Entwicklung laufen lassen und die angezeigte Adresse in einem WebGL-2-fähigen Browser öffnen. Wenn der Standardport belegt ist, kann Vite einen anderen Port wählen; dann gilt die ausgegebene Adresse.

`npm ci` verwendet `package-lock.json` reproduzierbar. Wenn Abhängigkeiten bewusst geändert werden, die Änderung mit npm vornehmen und `package.json` **und** `package-lock.json` gemeinsam prüfen. `node_modules/` ist lokal und wird nicht versioniert.

## Verfügbare npm-Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Vite-Entwicklungsserver starten; für Änderungen an der Oberfläche im Browser prüfen. |
| `npm test` | Tests mit Node.js' integriertem Test Runner ausführen (`node --test`). |
| `npm run build` | Statische Produktionsdateien nach `dist/` bauen. |

Im `package.json` gibt es derzeit keine separaten `lint`-, `typecheck`- oder `preview`-Skripte. `dist/` ist Build-Ausgabe: nicht von Hand bearbeiten und nicht als Quellcode einchecken.

## OMP für die Entwicklung einrichten

OMP ist ein externes CLI-Werkzeug. Es wird **nicht** mit `npm install` in dieses Spiel installiert und landet nicht im Browser-Build. Installationsdetails und weitere Plattformen stehen in der [offiziellen OMP-README](https://github.com/can1357/oh-my-pi#install).

### Installation

Auf macOS und Linux ist der offizielle Installer der kürzeste Weg:

```sh
curl -fsSL https://omp.sh/install | sh
omp --version
```

Der Upstream dokumentiert, dass der Installer das vorkompilierte Programm bezieht und dessen SHA-256 prüft. Wer lieber einen Paketmanager nutzt, kann auf macOS Homebrew verwenden:

```sh
brew install can1357/tap/omp
```

Mit Bun ist alternativ möglich:

```sh
bun install -g @oh-my-pi/pi-coding-agent
```

Windows PowerShell:

```powershell
irm https://omp.sh/install.ps1 | iex
omp --version
```

OMP kann anschließend direkt im **Repository-Stamm** gestartet werden:

```sh
omp
```

Oder mit einem konkreten Auftrag:

```sh
omp "Prüfe die Joypad-Navigation im Spielmenü. Ändere nur die betroffenen Dateien, prüfe npm test und npm run build und kontrolliere die Oberfläche im Browser."
```

Für Modellanbieter und Anmeldedaten gelten die OMP-eigenen Einstellungen und Hinweise (`omp --help` bzw. die offizielle Dokumentation). API-Schlüssel und persönliche Zugangsdaten gehören nicht in dieses Repository, in Prompts mit privaten Inhalten oder in `.env`-Dateien, die versioniert werden.

### OMP und die Projektregeln

Die vorhandene [`AGENTS.md`](../AGENTS.md) beschreibt bereits die verbindlichen Projektregeln. OMP erkennt Projekt-`AGENTS.md` im Standardbetrieb automatisch; Kontextdateien dürfen für diese Arbeit nicht mit `--no-context-files` deaktiviert sein. Deshalb ist für dieses Projekt keine zusätzliche OMP-Konfiguration und keine npm-Abhängigkeit nötig.

Die Regeln in `AGENTS.md` sind die erste Anlaufstelle: Tests mit `npm test`, Build mit `npm run build`, Änderungen an der Oberfläche im Browser prüfen, Spielstände migrierbar halten und private Vorlagen aus `temp/` nicht veröffentlichen. Den OMP-Auftrag am besten auf eine konkrete Änderung und ein überprüfbares Ergebnis begrenzen. Änderungen anschließend selbst ansehen und die geforderten Checks ausführen; ein Agenten-Ergebnis ersetzt weder Review noch Browserprüfung.

**Vor jedem OMP-Auftrag:** Bei offenen Änderungen im Arbeitsverzeichnis deren Status beachten. OMP soll nur die angefragten Dateien und Zeilen ändern; fremde oder bereits vorhandene Änderungen nicht überschreiben. Danach den Diff im eigenen Git-Client prüfen und sicherstellen, dass keine privaten Vorlagen, Zugangsdaten oder `dist/`-Artefakte hinzugekommen sind.

## Projektaufbau und Zuständigkeiten

```text
index.html                 UI-Grundgerüst und Dialoge
src/
  main.js                  verbindet Spiel, Quests, Inventar, Dialoge und Intro
  game.js                  Schauplatzwechsel, Eingaben und Interaktionsnähe
  intro-room.js            prozedurales Kinderzimmer für das Spielintro
  bus-stop.js              prozedurale Bushaltestelle, Tankstelle, Figuren und Bus
  train-station.js         prozedurale Bahnsteige und einfahrender Zug
  train-car.js             Zugabteil mit vorbeiziehender Landschaft
  scenes/
    heimscheisserCutscene.js  Ablauf der Wohnzimmer-Cutscene und Dialoge
    surveillanceCanvas.js     prozedurales Überwachungsvideo auf der Leinwand
  dialogue.js              Dialogzeilen für Erzählung, Geräusche und Gedanken
  audio.js                 prozedurale Musik, Geräusche und Toneinstellungen
  room-layout.js           Möbelpositionen, Raumgrenzen und Kollisionsflächen
  room.js                  sichtbare Modelle des Wohnzimmers
  world.js                 Waldszene und Weltobjekte
  movement.js              Bewegungsberechnung
  navigation.js            Wegeplanung und Navigation um Hindernisse
  character.js             prozedurales Modell der Spielfigur
  gear.js, variants.js     Ausrüstung und Look-/Spawn-Konfiguration
  items.js, loot.js        Fundstücke und Loot-Objekte
  progress.js              Inventarbesitz, Ausrüstung und Fortschritt
  save-slots.js            drei lokale Speicherplätze und Altstandmigration
  inventory-view.js        Inventaroberfläche
  gamepad-dialogs.js       Joypad-Navigation in Menü, Inventar und Intro
  blocks.js                unabhängige Tetris-Regeln
  handheld.js              Game-Boy-Oberfläche und Spielablauf
  style.css                allgemeine Oberfläche
  handheld.css             Game-Boy-Stile
test/
  movement.test.js         Bewegung und Touch-Laufziele
  navigation.test.js       Wege und Kollisionen
  progress.test.js         Fundstücke, Ausrüstung und Spielfortschritt
  room-story.test.js       Erreichbarkeit von Wohnzimmer- und Questinteraktionen
  save-slots.test.js       drei Speicherplätze und Altstandmigration
  blocks.test.js           Tetris-Regeln
public/                    statische, veröffentlichbare Assets
temp/                      private Fotovorlagen; niemals veröffentlichen
dist/                      generierter Produktionsbuild; nicht von Hand editieren
doc/README.md              diese Entwicklungsdokumentation
```

Wichtige Grenzen beim Ändern:

- **Wohnzimmermöbel:** Positionen und Kollisionsflächen in `src/room-layout.js` ändern; `src/room.js` baut die Modelle daraus. Laufwege und erreichbare Interaktionen nach einer Änderung mitprüfen.
- **Eingaben, Nähe und Szenen:** Die Spiellogik sitzt in `src/game.js`. Verbindungen zu Quest, Inventar und Dialogen liegen in `src/main.js`.
- **Inventar und Spielstände:** Gegenstandsdefinitionen liegen in `src/items.js`, gespeicherter Fortschritt in `src/progress.js`. Bei Änderungen an Inventardaten den Legacy-Fall in `test/progress.test.js` erhalten und migrierte Spielstände weiter laden können.
- **Tetris:** Regeln bleiben in `src/blocks.js` unabhängig von der Oberfläche in `src/handheld.js`; Regeländerungen dort mit `test/blocks.test.js` prüfen.
- **Assets:** Veröffentlichbare lokale Assets gehören unter `public/` und werden relativ referenziert. Die Vite-Basis `base: './'` in `vite.config.js` muss für GitHub Pages im Repository-Unterpfad erhalten bleiben.

## Oberfläche und Steuerung prüfen

Für Änderungen am DOM, an CSS oder an Dialogen `npm run dev` starten und die tatsächliche Oberfläche im Browser öffnen. Mindestens Desktopbreite und eine schmale Touch-Ansicht prüfen. Das neue Spiel beginnt in Amelies Kinderzimmer; Geräusche, Märchenerzählung und Amelies Gedanken erscheinen als Dialogtext. Anschließend wabert der Traum zur Bushaltestelle: Amelie betritt zuerst die Tankstelle, kauft einen Schokoriegel und kehrt zur Haltestelle zurück. Dort wechseln die Kameraperspektiven; NPC und Autos an der Tankstelle sind zu sehen, der Bus kommt an, Amelie steigt ein und die Türen schließen. Im Intro mit **Enter / A / ×** weitergehen und mit **Esc / B / ○** überspringen. Änderungen an Eingaben zusätzlich mit der betroffenen Eingabeart testen: Tastatur, Touch/Maus und – sofern verfügbar – ein Joypad mit Standardbelegung.

Aktuelle Bedienung im Überblick:

- **M** oder die Schaltfläche im Spielfenster öffnet das Spielmenü; **Esc** schließt es.
- **I** öffnet das Inventar; **E** interagiert in der Welt. Im Menü wählt **A / ×**, **B / ○** schließt; im Intro geht es mit **A / ×** weiter und **B / ○** überspringt. Steuerkreuz oder linker Stick bewegt den Fokus.
- Bei Standard-Gamepads öffnet **Menü/Start** das Spielmenü; im Inventar schließt dieselbe Taste den Dialog. Der linke Stick bzw. das Steuerkreuz bewegt Amelie, **L3** lässt sie rennen.
- Im Wohnzimmer führen Klicks und Berührungen um Möbel herum; gedrückt halten startet nach kurzer Zeit das Rennen.

## Musik und Geräusche

`src/audio.js` erzeugt mit der Web Audio API mehrstimmige, szenenspezifische Grooves: Akkorde, Bass, eine variierende helle Stimme und synthetische Drums. Das Kinderzimmer hat einen eigenen, sanfteren Toniebox-Klang. Beim Szenenwechsel werden die Musikspuren überblendet; Intro-Dialoge senken die Musik ab. Erzähler- und Gesprächszeilen können von kurzem, unverständlichem synthetischem Gemurmel begleitet werden. Gedanken und Geräuschzeilen werden nicht vertont. Es werden keine externen Audiodateien geladen und keine Dialogtexte vorgelesen.

Browser erlauben Ton meist erst nach einer Eingabe. Über das Lautsprechersymbol im Spielfeld lässt sich Ton stummschalten; im Spielmenü gibt es getrennte Regler für Gesamtlautstärke, Musik, Geräusche und Dialoggemurmel. Jeder Regler kann auf `0 %` gestellt werden. Einstellungen liegen unabhängig von den Spielständen unter `amelie-audio-v1` im Browser; ältere Einstellungen erhalten für das neue Gemurmel einen Standardwert. Beim Wechsel in einen Hintergrundtab pausiert die Wiedergabe und läuft beim Zurückkehren weiter.

Bei Änderungen Desktop, Touch und möglichst Kopfhörer oder Lautsprecher prüfen: erste Freigabe, Stummschaltung, Regler, Szenenwechsel und Tab-Wechsel. Falls Audio vom Browser blockiert bleibt, eine Schaltfläche im Spiel anklicken oder antippen.

## Spielstände und Migration

Die drei Speicherplätze liegen in `localStorage` des Browsers. Der Fortschritt wird automatisch im aktiven Platz gespeichert. Im Menü kann ein anderer Platz beschrieben oder geladen werden; nach dem Laden wird dieser zum aktiven Autosave-Platz.

**Neues Spiel beginnen** setzt den aktiven Platz nach einer Bestätigung auf den Anfang zurück und zeigt das Kinderzimmer-Intro. Nach der Bushaltestelle sieht Amelie den Zug einfahren. Sie schaut im Abteil aus dem Fenster und steigt in Zirndorf Kneippallee aus. Danach blendet das Spiel in Jan's Wohnzimmer über. Auch beim Überspringen beginnt das neue Spiel dort. Die anderen zwei Speicherplätze bleiben unberührt. Vorhandene Spielstände mit Schauplatzangabe starten weiterhin direkt dort; ältere Stände ohne Schauplatzangabe starten im Funkenwald.

Frühere Versionen speicherten einen einzelnen Stand direkt unter `amelie-funkenwald-v1`. Beim ersten Start mit dem neuen Format wird dieser alte Stand in **Speicherplatz 1** übernommen. Änderungen an gespeicherten Feldern, Gegenstands-IDs oder Ausrüstung müssen weiter migrierbar bleiben. `test/save-slots.test.js` prüft Slots und Altstandübernahme; `test/progress.test.js` prüft Fortschritt, Ausrüstung und Speichern/Wiederherstellen.

Der Wohnzimmerfortschritt liegt pro Spielstand in `story`: `introduced` merkt die bestätigte Ankunft, `hasLaptop` den Fund und `cutsceneCompleted` den bestätigten Abschluss. `janLaptop` ist ein nicht ausrüstbarer Questgegenstand. Alte Stände ohne diese Felder bleiben ladbar; der Abschluss setzt den Laptopbesitz voraus. Wird eine Cutscene vor der Schlussbestätigung unterbrochen, kann sie mit dem gespeicherten Laptop am Dock erneut begonnen werden. `test/room-story.test.js` prüft zusätzlich, dass die neuen Aktionspunkte und bestehende Interaktionen von der Raum-Startposition erreichbar sind.

Der lokale Spielstand gehört zum jeweiligen Browser-Origin. `localhost:5173` und ein von Vite ausgewählter anderer Port haben getrennten Browser-Speicher.

## Git-Workflow: von der Änderung zur Webseite

Das Projekt nutzt zwei GitHub-Repositories:
- `shadowframe/amelie` enthält den Quellcode. Hier wird entwickelt und gemergt.
- `shadowframe/amelie-pages` enthält die GitHub-Pages-Veröffentlichung: <https://shadowframe.github.io/amelie-pages/>.

Einfach gesagt: Du änderst Dateien lokal, speicherst einen Commit und schickst deinen Branch zum Quell-Repository. Nach dem Merge kommt derselbe Stand auch in `main` des Pages-Repositories. Dort wird die fertige Website gebaut und veröffentlicht.

- **Branch:** ein eigener Arbeitszweig. So bleiben neue Änderungen getrennt von der veröffentlichten Version.
- **Commit:** ein gespeicherter Zwischenstand mit einer kurzen Nachricht.
- **Push:** schickt Commits aus deinem Rechner zu GitHub.
- **Pull Request (PR):** schlägt vor, einen Branch in `main` zu übernehmen. Auf GitHub kann man den Unterschied ansehen und den PR mergen.
- **Merge:** übernimmt die Änderungen aus dem PR in `main`.

```mermaid
flowchart TD
    A["Änderung lokal im Arbeits-Branch"] --> B["Lokal testen<br/>npm test und npm run build"]
    B --> C{"Beide Befehle erfolgreich?"}
    C -- "Nein" --> A
    C -- "Ja" --> D["Commit erstellen"]
    D --> E["Branch zu shadowframe/amelie pushen"]
    E --> F["Pull Request nach main öffnen"]
    F --> G["Änderungen ansehen und mergen"]
    G --> H["Merge landet auf amelie/main"]
    H --> I["origin/main zu amelie-pages/main pushen"]
    I --> J["GitHub Actions startet deploy.yml"]
    J --> K["npm ci → npm test → npm run build"]
    K --> L["Nur dist/ als Pages-Artefakt hochladen"]
    L --> M["GitHub Pages veröffentlicht die neue Version"]
```

### Schritt für Schritt

1. **Lokal entwickeln.** `npm run dev` starten und die Änderung im Browser ansehen.
2. **Vor dem Teilen testen.** `npm test` und `npm run build` ausführen. Wenn ein Befehl fehlschlägt, erst den Fehler beheben.
3. **Commit erstellen.** Nur die beabsichtigten Projektänderungen aufnehmen und eine verständliche Nachricht wählen, zum Beispiel `Verbessert die Joypad-Menünavigation`.
4. **Branch zu GitHub pushen.** Dadurch liegt der Commit im Quell-Repository, ist aber noch nicht Teil der veröffentlichten Version.
5. **Pull Request öffnen.** Im Repository `shadowframe/amelie` als Zielbranch `main` wählen. Diff ansehen und sicherstellen, dass keine privaten Dateien oder Build-Ausgaben enthalten sind.
6. **PR mergen.** Erst dann landen die Änderungen in `main` des Quell-Repositories.
7. **Den Merge-Stand zum Pages-Repository übertragen.** Im Projektordner `git fetch origin` und danach `git push pages origin/main:main` ausführen. Dadurch wird der gleiche `main`-Stand in `shadowframe/amelie-pages` veröffentlicht. Das Remote `pages` ist in diesem Projekt bereits eingerichtet. Bei einem frischen Checkout einmalig mit `git remote add pages git@github.com:shadowframe/amelie-pages.git` hinzufügen.
8. **Veröffentlichung abwarten.** In `shadowframe/amelie-pages` unter **Actions → Deploy to GitHub Pages** warten, bis Build und Deploy erfolgreich sind.

### Wann veröffentlicht GitHub Pages?

Der Workflow `.github/workflows/deploy.yml` liegt in beiden Repositories. Im Quell-Repository `shadowframe/amelie` laufen Tests und Build auf `main`; der Deploy-Schritt ist dort abgeschaltet. Automatisch veröffentlicht wird erst, wenn der gemergte Stand nach `main` des Pages-Repositories `shadowframe/amelie-pages` gepusht wird. Ein Push auf einen Feature-Branch und das bloße Öffnen eines PRs veröffentlichen nichts.

Der Workflow läuft nicht bei jedem Pull Request. Darum `npm test` und `npm run build` vor dem Merge lokal ausführen. Beim Push auf `main` des Pages-Repositories führt GitHub Actions dieselben Schritte nochmals aus:

1. `npm ci` installiert die festgeschriebenen Abhängigkeiten.
2. `npm test` prüft die Spiellogik.
3. `npm run build` erstellt die Website in `dist/`.
4. GitHub Actions lädt **nur `dist/`** als Pages-Artefakt hoch.
5. Der Deploy-Schritt veröffentlicht dieses Artefakt auf GitHub Pages.

Wenn Installation, Tests oder Build fehlschlagen, wird der Deploy-Schritt nicht erfolgreich abgeschlossen. Den Grund zeigt der fehlgeschlagene Schritt im Actions-Lauf. Erst nach einem grünen Lauf ist die neue Version veröffentlicht.

Eine Veröffentlichung kann auch manuell im Repository `shadowframe/amelie-pages` gestartet werden: **GitHub → Actions → Deploy to GitHub Pages → Run workflow**. Für die normale Projektversion `main` als Branch wählen. Die Workflow-Datei läuft bei `push` nach `main` und bei `workflow_dispatch`.

### Regeln für GitHub Pages

1. `base: './'` in `vite.config.js` beibehalten. GitHub Pages stellt das Spiel unter einem Repository-Pfad bereit.
2. Lokale Assets relativ referenzieren, damit sie auch unter diesem Pfad geladen werden.
3. `temp/` niemals nach `public/`, `dist/` oder in andere veröffentlichte Pfade kopieren.
4. Dateien nie direkt in `dist/` korrigieren. Die Quelldatei ändern und den Build neu ausführen.
5. `dist/` nicht von Hand als separate Website hochladen. Der Workflow baut und veröffentlicht es.

## Private Vorlagen und Zugangsdaten

`temp/` enthält private Fotovorlagen und ist in `.gitignore` ausgeschlossen. Diese Dateien bleiben lokale Referenzen: nicht committen, nicht in `public/` kopieren und nicht durch den Build ausliefern. Raumobjekte und Spielfigur bleiben prozedural modelliert. Auch andere private Fotos, Tokens, API-Schlüssel und persönliche Zugangsdaten gehören nicht in Git oder in veröffentlichte Assets.