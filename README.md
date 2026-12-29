# Amelie · Der erste Funke

Ein kleines, spielbares Voxel-Abenteuer mit Three.js und Vite. Amelie träumt davon, ihren Onkel Jan zu besuchen. Ihre Reise führt sie vom Kinderzimmer über eine Bushaltestelle und einen Bahnhof nach **Zirndorf Kneippallee** – und schließlich in **Jan's Wohnzimmer**.

Dort warten Fundstücke, ein Aquarium, ein spielbarer Game Boy und eine Geschichte über Jans verschwundenen Laptop und einen ungewöhnlichen Smart-Home-Hub. Der Funkenwald lässt sich ebenfalls erkunden.

**[Spiel im Browser öffnen](https://shadowframe.github.io/amelie-pages/)** · **[Ausführliche Entwicklungsdokumentation](doc/README.md)** · **[Quellcode auf GitHub](https://github.com/shadowframe/amelie)**

## Inhalt

- [Schnellstart](#schnellstart)
- [Spiel und Schauplätze](#spiel-und-schauplätze)
- [Steuerung](#steuerung)
- [Quest-Ablauf: Heimscheisser](#quest-ablauf-heimscheisser)
- [Inventar und Fundstücke](#inventar-und-fundstücke)
- [Spielstände](#spielstände)
- [Ton und Barrierearmut](#ton-und-barrierearmut)
- [Entwicklung und Tests](#entwicklung-und-tests)
- [Projektstruktur](#projektstruktur)
- [Veröffentlichung](#veröffentlichung)
- [Häufige Fragen](#häufige-fragen)

## Schnellstart

### Direkt spielen

Öffne <https://shadowframe.github.io/amelie-pages/> in einem aktuellen Browser mit aktiviertem **WebGL 2**. Das Spiel benötigt keine Anmeldung. Spielstände werden lokal im jeweiligen Browser gespeichert.

### Lokal installieren

Voraussetzungen:

- **Node.js 22** und npm. GitHub Actions verwendet Node.js 22; `package.json` erzwingt die Version derzeit nicht.
- Git zum Herunterladen des Projekts.
- Ein aktueller Browser mit WebGL 2.

```sh
git clone https://github.com/shadowframe/amelie.git
cd amelie
npm ci
npm run dev
```

Öffne die Adresse, die Vite im Terminal ausgibt. Normalerweise ist das `http://localhost:5173/`. Ist der Port belegt, wählt Vite einen anderen: Verwende dann die tatsächlich ausgegebene Adresse. Beende den Entwicklungsserver mit **Strg + C** im Terminal.

`npm ci` installiert die in `package-lock.json` festgelegten Abhängigkeiten. Für das Spielen und Bauen sind weder OMP noch ein kostenpflichtiger Dienst erforderlich.

## Spiel und Schauplätze

### Das Intro

Ein neues Spiel beginnt abends in Amelies Kinderzimmer. Aus der Toniebox wird ein Märchen erzählt; langsam vermischt es sich mit Amelies Gedanken. Ein Traumeffekt führt zur Bushaltestelle gegenüber einer Tankstelle. Amelie holt einen Schokoriegel, wartet auf den Bus und steigt ein. Danach sieht sie einen Zug einfahren, schaut während der Fahrt aus dem Fenster und steigt in Zirndorf Kneippallee aus.

Nach der Ankunft beginnt das Spiel in Jan's Wohnzimmer. Das Intro lässt sich mit **Esc**, **B / ○** oder der Schaltfläche **Überspringen** überspringen. Das neue Spiel beginnt dann ebenfalls im Wohnzimmer. Ein bereits gespeicherter Spielstand startet weiterhin an seinem gespeicherten Schauplatz.

### Jan's Wohnzimmer

Im Wohnzimmer stehen sich Sofa und Beamer-Leinwand gegenüber. Neben der Balkontür befindet sich ein Aquarium; Küche und Flur schließen seitlich an. Der Game Boy liegt auf dem Couchtisch. Klicks und Berührungen führen Amelie über begehbare Wege um Möbel herum.

Im Verlauf der Geschichte kann Amelie Jans Laptop finden, den Wand-Sensor untersuchen und den Laptop am Couchtisch anschließen. Das Questziel steht oben links unter dem Ortsnamen. Die Quest ist weiter unten als [Ablaufdiagramm](#quest-ablauf-heimscheisser) beschrieben.

### Funkenwald

Im Spielmenü lässt sich zwischen **Funkenwald** und **Jan's Wohnzimmer** wechseln. Im Wald gibt es leuchtende Fundstücke und einen Runenstein. Untersuche den Stein, um den Haselstab zu erhalten. Lege ihn anschließend im Inventar an, um mit **Leertaste** einen Funken zu zaubern.

Beim Schauplatzwechsel erscheint Amelie am jeweiligen Startpunkt. Bereits gefundene Gegenstände und der Questfortschritt bleiben im aktiven Speicherplatz erhalten.

### Game Boy

Auf dem Couchtisch liegt ein Game Boy mit einem Tetris-Spiel. Klicke oder tippe sein Namensschild an, damit Amelie zum Tisch läuft und das Gerät öffnet. In der Nähe funktioniert auch **E** beziehungsweise die Aktionstaste im Spielfenster.

Starte das Spiel mit **Start** auf dem Gerät. Pfeiltasten bewegen und drehen die Steine; **Leertaste** lässt sie sofort fallen. Alternativ sind die Bildschirmtasten nutzbar. **Esc** oder das **×** schließt den Game Boy. Der Tetris-Bestwert wird separat im Browser gespeichert.

## Steuerung

### Tastatur, Maus und Touch

| Eingabe | Funktion |
| --- | --- |
| **W A S D** | Amelie bewegen und in die Laufrichtung drehen. |
| **Shift + W A S D** | Rennen. |
| **M** | Spielmenü öffnen; dort Schauplatz, Speicherplätze und Ton einstellen. |
| **I** | Inventar öffnen oder schließen. |
| **E** | In der Nähe mit einem Objekt interagieren; Wohnzimmerdialoge bestätigen. |
| **Leertaste** | Mit angelegtem Haselstab zaubern; im Game Boy einen Stein sofort fallen lassen. |
| **Enter** | Dialog fortsetzen beziehungsweise bestätigen. |
| **Esc** | Menü schließen oder überspringbare Dialoge und Intro überspringen. |
| **Klick oder Tippen** | Amelie zum gewählten Punkt laufen lassen oder eine Schaltfläche auswählen. |
| **Klick oder Berührung halten** | Nach kurzer Zeit rennen; beim Loslassen läuft Amelie zum gewählten Ziel weiter. |
| **Namensschild anklicken oder antippen** | Zu einem Fundstück oder einer beschrifteten Interaktion laufen. |

Die Schaltflächen für Menü, Inventar und Aktion befinden sich auch direkt im Spielfenster. Bei einer Interaktion mit **E** muss Amelie nahe genug am betreffenden Objekt stehen. Ist ein Namensschild sichtbar, kann es auch direkt gewählt werden.

### Joypad

Das Spiel unterstützt Gamepads mit der **Standardbelegung** des Browsers:

- **Linker Stick oder Steuerkreuz:** Amelie bewegen; in Menü und Inventar den Fokus bewegen.
- **L3:** beim Bewegen rennen.
- **Menü / Start:** Spielmenü öffnen oder einen geöffneten Menü- beziehungsweise Inventardialog schließen. Überspringbare Intro- und Storydialoge lassen sich damit ebenfalls verlassen.
- **A / ×:** Auswahl in Menüs und Dialogen bestätigen; im Intro weiterschalten.
- **B / ○:** Menü schließen oder einen überspringbaren Dialog beziehungsweise das Intro überspringen.
- Bei Lautstärkereglern im Menü: **links / rechts** einstellen, **oben / unten** den Fokus wechseln.

Ob ein Controller erkannt wird, hängt von Browser und Gerätebelegung ab. Das Spiel verwendet nur als `standard` gemeldete Gamepads.

## Quest-Ablauf: Heimscheisser

> **Achtung, Spoiler:** Das Diagramm verrät den bisherigen Ablauf der Wohnzimmergeschichte und das Ende der Cutscene.

```mermaid
flowchart TD
    A["Neues Spiel oder Wohnzimmer betreten"] --> B["Ankunft: Amelie sucht Onkel Jan"]
    B --> C["Questziel: Jans Laptop finden und anschließen"]
    C --> D{"Wand-Sensor untersuchen?"}
    D -- "Optional" --> E["Aufkleber: Projekt HEIMSCHEISSER v2.4"]
    E --> D
    D -- "Weiter suchen" --> F["Laptop unter dem Geschirrtuch in der Küche finden"]
    F --> G["Laptop liegt als Questgegenstand im Inventar"]
    G --> H["Laptop-Dock am Couchtisch auswählen"]
    H --> I["Cutscene: Amelie sitzt auf dem Sofa; der Beamer startet"]
    I --> J["Überwachungsvideo: Gas, Jan und Saugroboter"]
    J --> K["Bildrauschen; Kamera zum roten Auge; Tür verriegelt"]
    K --> L["Heimscheissers Ansprache bestätigen"]
    L --> M["Zurück im Wohnzimmer: Questfortschritt gespeichert"]
    M --> N["Wohnungstür untersuchen: elektronisch verriegelt"]
    M --> O["Aktuelles Ziel: herausfinden, wo Jan ist"]
```

Der Wand-Sensor ist optional und kann unabhängig von der Laptop-Suche untersucht werden. Das **Laptop-Dock** erscheint erst, wenn der Laptop gefunden wurde. Der Game Boy und das Aquarium bleiben eigene Interaktionen.

Während des Überwachungsvideos sind Bewegung, Menü und Inventar gesperrt. Die Schlussansprache wird mit **Enter**, **E**, **A / ×** oder der Schaltfläche bestätigt. Danach fährt die Kamera zurück und die Steuerung wird wieder freigegeben. Das aktuelle Questziel nach der Cutscene markiert den bisherigen Stand der Geschichte; eine weitere Auflösung ist noch nicht im Spiel enthalten.

## Inventar und Fundstücke

Fundstücke sind in der Welt durch Leuchtringe und Namensschilder markiert. Gehe in ihre Nähe, um sie einzusammeln, oder wähle ihr Schild. Ein Fund wird nur einmal eingesammelt und erscheint anschließend im Inventar.

Öffne den Rucksack mit **I** oder der Inventarschaltfläche. Ausrüstbare Gegenstände können an- und abgelegt werden. Es gibt je einen Platz für **Hand**, **Rücken**, **Füße** und **Schmuck**. Wird ein Gegenstand ersetzt, bleibt er im Rucksack und kann später erneut angelegt werden.

**Jans Laptop** ist ein Questgegenstand mit eigener 3D-Vorschau. Er gehört nicht zu den Ausrüstungsplätzen und wird nicht an Amelie angelegt. Nach dem Fund bleibt er im Inventar; das Andocken am Couchtisch startet die Geschichte.

## Spielstände

Das Spiel besitzt **drei Speicherplätze** im Spielmenü:

1. Der **aktive Speicherplatz** wird automatisch gespeichert, etwa beim Einsammeln, Ausrüsten oder Ändern des Schauplatzes.
2. Mit **Speichern** kann der aktuelle Stand auf einen anderen Platz geschrieben werden. Dieser Platz wird anschließend aktiv.
3. Mit **Laden** wird ein belegter Platz geladen und zum aktiven Speicherplatz.
4. **Neues Spiel beginnen** setzt nach einer Bestätigung nur den aktiven Platz zurück. Die anderen beiden Plätze bleiben erhalten.

Gespeichert werden unter anderem Schauplatz, Figur, Fundstücke, Ausrüstung, entdeckte Magie und der Wohnzimmer-Questfortschritt. Der Abschluss der Cutscene wird nach Bestätigung der Schlussansprache gespeichert. Wird die Seite während der Cutscene verlassen, bevor sie bestätigt wurde, bleibt der gefundene Laptop erhalten und die Cutscene kann am Dock erneut gestartet werden.

Ältere Einzelspielstände werden in den ersten Speicherplatz übernommen. Bei älteren Ständen ohne Wohnzimmer-Questdaten beginnt diese Geschichte ohne bereits gefundenen Laptop. Ein älterer Stand ohne Schauplatzangabe startet im Funkenwald.

Die Daten liegen im **lokalen Speicher des Browsers**, nicht auf einem Server. Ein anderer Browser, ein anderes Gerät oder eine andere Adresse hat eigene Daten. Insbesondere sind `localhost:5173` und `localhost:5174` getrennte Speicherorte. Werden Browserdaten gelöscht, können auch Spielstände, Audioeinstellungen und der Tetris-Bestwert verloren gehen.

## Ton und Barrierearmut

Musik, Geräusche und das kurze, unverständliche Dialoggemurmel werden prozedural mit der Web Audio API erzeugt. Dialogtexte werden **nicht vorgelesen**. Die Stimme des Wand-Hubs verwendet ein tieferes synthetisches Gemurmel; Beamer, Rauschen und Türschloss nutzen die Geräuschspur.

- Das **Lautsprechersymbol** im Spielfenster schaltet den Ton stumm und wieder ein.
- Im Spielmenü gibt es getrennte Regler für **Gesamtlautstärke**, **Musik**, **Geräusche** und **Gemurmel**. `0 %` schaltet die jeweilige Spur aus.
- Browser erlauben die Tonwiedergabe oft erst nach einer ersten Eingabe. Klicke, tippe oder drücke eine Taste, falls zunächst kein Ton zu hören ist.
- Audioeinstellungen werden getrennt von den Spielständen lokal gespeichert.
- Bei aktivierter Systemeinstellung **Bewegung reduzieren** werden unter anderem Kamerafahrten und Teile der Intro-Animation vereinfacht; die Geschichte bleibt sichtbar.
- Dialoge und Geräusche werden als Text angezeigt. Die Oberfläche unterstützt Tastatur, Maus, Touch und Standard-Gamepads.

## Entwicklung und Tests

| Befehl | Zweck |
| --- | --- |
| `npm ci` | Abhängigkeiten aus der Lockdatei installieren. |
| `npm run dev` | Lokalen Vite-Entwicklungsserver starten. |
| `npm test` | Spiel- und Szenentests mit dem integrierten Node.js-Test-Runner ausführen. |
| `npm run build` | Statischen Produktionsbuild in `dist/` erzeugen. |

Bei Änderungen an Oberfläche oder Szenen die tatsächliche Darstellung im Browser prüfen; bei Änderungen an der Steuerung zusätzlich eine schmale Touch-Größe prüfen. `npm test` deckt unter anderem Bewegung, Navigation, Inventar, Speicherstände, Zuganimation und Erreichbarkeit der Wohnzimmerinteraktionen ab.

Für die Entwicklung mit **OMP**: OMP ist ein externes Werkzeug und keine Projektabhängigkeit. Installation, Beispielaufträge und der Umgang mit der Projektdatei [`AGENTS.md`](AGENTS.md) stehen in der [Entwicklungsdokumentation](doc/README.md#omp-für-die-entwicklung-einrichten). Dort sind auch Git-Workflow, Fehlerprüfung und Projektkonventionen ausführlicher beschrieben.

## Projektstruktur

| Pfad | Zuständigkeit |
| --- | --- |
| `index.html`, `src/style.css` | Spielfenster, Menüs, Dialoge und allgemeines Layout. |
| `src/main.js` | Verbindet Szenen, Quests, Inventar, Dialoge und Speicherplätze. |
| `src/game.js` | Szenenwechsel, Eingaben, Kameras, Nähe zu Interaktionen und Cutscene-Einbindung. |
| `src/room-layout.js`, `src/room.js` | Wohnzimmerpositionen und Kollisionsflächen beziehungsweise sichtbare Modelle. |
| `src/intro-room.js`, `src/bus-stop.js`, `src/train-station.js`, `src/train-car.js` | Prozedurale Intro-Schauplätze. |
| `src/scenes/heimscheisserCutscene.js` | Zeitlicher Ablauf der Wohnzimmer-Cutscene und ihrer Dialoge. |
| `src/scenes/surveillanceCanvas.js` | Prozedural gezeichnetes Überwachungsvideo für die Leinwand. |
| `src/navigation.js`, `src/movement.js` | Laufwege, Kollisionen und Bewegung. |
| `src/items.js`, `src/progress.js`, `src/save-slots.js` | Gegenstände, Fortschritt und drei Speicherplätze. |
| `src/inventory-view.js`, `src/gear.js` | Inventaransicht und 3D-Gegenstandsmodelle. |
| `src/dialogue.js`, `src/audio.js` | Dialoganzeige beziehungsweise prozeduraler Ton. |
| `src/blocks.js`, `src/handheld.js` | Unabhängige Tetris-Regeln beziehungsweise Game-Boy-Oberfläche. |
| `test/` | Automatisierte Tests für Spielregeln, Fortschritt, Navigation und Szenen. |
| `public/` | Veröffentlichbare statische Dateien. |
| `doc/README.md` | Ausführliche Entwicklungs- und Veröffentlichungsanleitung. |

**Wichtig für Änderungen am Wohnzimmer:** Möbelpositionen, Aktionspunkte und Kollisionsflächen gehören nach `src/room-layout.js`; `src/room.js` baut daraus die sichtbaren Modelle. Nach Änderungen müssen Laufwege und Interaktionen erreichbar bleiben. Änderungen an gespeicherten Gegenständen oder Questdaten müssen ältere Spielstände weiter laden können.

## Veröffentlichung

Das Projekt nutzt zwei Repositories:

- [`shadowframe/amelie`](https://github.com/shadowframe/amelie): Quellcode und Entwicklung.
- [`shadowframe/amelie-pages`](https://github.com/shadowframe/amelie-pages): Veröffentlichung unter <https://shadowframe.github.io/amelie-pages/>.

Ein Feature-Branch wird im Quell-Repository per Pull Request nach `main` übernommen. Der gemergte Stand von `amelie/main` wird anschließend nach `amelie-pages/main` übertragen. Erst dort veröffentlicht GitHub Actions die Seite: Der Workflow installiert Abhängigkeiten, führt Tests und Build aus und lädt ausschließlich `dist/` als Pages-Artefakt hoch. Der vollständige Ablauf mit Zeichnung und Befehlen steht in der [Entwicklungsdokumentation](doc/README.md#git-workflow-von-der-änderung-zur-webseite).

GitHub Pages stellt das Spiel unter einem Repository-Pfad bereit. Deshalb bleibt `base: './'` in `vite.config.js` erhalten; lokale Assets werden relativ referenziert. `dist/` ist generiert und wird nicht von Hand bearbeitet.

## Häufige Fragen

**Das Spielfeld bleibt leer oder meldet einen WebGL-Fehler.**  
Einen aktuellen Browser mit aktiviertem WebGL 2 verwenden und prüfen, ob Hardwarebeschleunigung verfügbar ist.

**Ich höre nichts.**  
Zuerst auf die Seite klicken oder eine Taste drücken. Danach Lautsprechersymbol und die Regler im Spielmenü prüfen. Ein Regler auf `0 %` oder die Stummschaltung deaktiviert die entsprechende Wiedergabe.

**Wo ist mein Spielstand?**  
Im Spielmenü die drei Plätze prüfen. Gespeichert wird nur im jeweiligen Browser und für die jeweilige Adresse. Ein anderer Vite-Port oder das Löschen der Browserdaten kann wie ein neuer Spielstand aussehen.

**Wie beginne ich das Intro erneut?**  
Im Spielmenü **Neues Spiel beginnen** wählen und bestätigen. Dabei wird nur der aktive Speicherplatz zurückgesetzt. Wer den aktuellen Stand behalten möchte, sollte ihn vorher auf einen anderen Platz speichern.

**Warum lässt sich das Laptop-Dock nicht auswählen?**  
Das Dock wird für die Quest erst angezeigt, nachdem Amelie den Laptop in der Küche gefunden hat. Nach abgeschlossener Cutscene wird es nicht erneut als Questaktion angeboten.

**Darf ich Fotos aus `temp/` veröffentlichen?**  
Nein. `temp/` enthält private Fotovorlagen und gehört weder in Commits noch nach `public/` oder `dist/`. Die Spielobjekte bleiben prozedurale Modelle. Zugangsdaten und API-Schlüssel gehören ebenfalls nicht ins Repository.
