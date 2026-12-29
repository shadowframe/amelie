# Amelie · Der erste Funke

Ein spielbares Three.js-Voxel-RPG mit einem Märchen-Intro im Kinderzimmer, einer Traum-Bushaltestelle, dem Funkenwald und Jan's Wohnzimmer.

Ausführliche Hinweise zu Installation, Architektur, Tests, GitHub Pages und OMP stehen in der [Entwicklungsdokumentation](doc/README.md).

```sh
npm ci
npm run dev
```

Die von Vite ausgegebene Adresse in einem Browser mit WebGL 2 öffnen. `npm test` prüft Bewegung, Wege um Möbel und Inventar; `npm run build` erstellt die statische Version in `dist/`.

- **Schauplatz:** Im Spielmenü (Schaltfläche im Spielfeld, **M** oder Joypad-Menütaste) zwischen Funkenwald und Jan's Wohnzimmer wechseln. Im Zimmer führen Klicks und Berührungen Amelie um Möbel herum.
- **WASD:** Gehen und in die jeweilige Bewegungsrichtung drehen. **Shift + WASD:** Rennen. **M:** Spielmenü; **Esc** schließt es.
- **Ton:** Die Lautsprecher-Schaltfläche im Spielfeld schaltet den Ton stumm oder wieder ein. Im Spielmenü lassen sich Gesamtlautstärke, Musik, Geräusche und das synthetische Dialoggemurmel getrennt einstellen; `0 %` schaltet die jeweilige Spur aus. Die Wiedergabe startet nach der ersten Eingabe, die Einstellungen bleiben im Browser gespeichert. Musik und Geräusche werden prozedural erzeugt; Dialogtexte werden nicht vorgelesen.
- **Neues Spiel:** Beginnt im Kinderzimmer mit einer Märchengeschichte aus der Toniebox. Wenn Amelie an Jan denkt, wabert der Traum zur Bushaltestelle gegenüber einer Tankstelle. Nach einem Schokoriegel fährt sie mit dem Bus und steigt in den Zug. Auf der Fahrt schaut sie aus dem Fenster, bevor sie in Zirndorf Kneippallee aussteigt. Danach blendet das Intro aus und das Spiel beginnt in Jan's Wohnzimmer. Mit **Enter** oder **A / ×** geht es weiter; **Esc** oder **B / ○** überspringt das Intro. Bereits gespeicherte Spielstände beginnen weiterhin an ihrem gespeicherten Schauplatz.
- **Touch oder Maus:** Tippen oder klicken, um zum Zielfeld zu gehen. Gedrückt halten, um nach kurzer Zeit zu rennen. Beim Loslassen geht Amelie zum gewählten Ziel weiter.
- **Fundstücke:** Schwebende Gegenstände mit Leuchtring, Funken und Namensschild lassen sich einsammeln. Geh zu ihnen oder tippe das Namensschild an. Amelie hebt sie in der Nähe automatisch auf.
- **Inventar (I):** Gefundene Stiefel, Umhänge, Broschen und der Haselstab lassen sich an- und ablegen. Pro Platz passt ein Gegenstand; beim Wechsel bleibt der alte im Rucksack.
- **Spielstände im Spielmenü:** Drei Speicherplätze. Der aktive Platz speichert den Fortschritt automatisch; **Speichern** legt einen Stand in einen anderen Platz, **Laden** wechselt zurück. **Neues Spiel beginnen** setzt nach Bestätigung nur den aktiven Platz zurück und startet das Kinderzimmer-Intro; die anderen bleiben erhalten.
- **Joypad (Standardbelegung):** Linker Stick oder Steuerkreuz bewegt Amelie; **L3** lässt sie rennen. Die Menütaste (**Start / Menü**) öffnet und schließt das Spielmenü. Darin navigiert Steuerkreuz/Stick, **A / ×** wählt und **B / ○** schließt. Im Intro geht es mit **A / ×** weiter; **B / ○** überspringt es.
- **Interagieren:** Mit **E** oder der Aktionstaste den Runenstein im Wald untersuchen, in Jan's Wohnzimmer die Fische beobachten oder am Couchtisch den Game Boy öffnen. Das Game-Boy-Schild führt Amelie direkt zum Gerät. Im Wohnzimmer kann Amelie außerdem Jans Laptop suchen und am Couchtisch anschließen; der Wand-Sensor und die Wohnungstür lassen sich untersuchen. Der Runenstein gibt Amelie den Haselstab. Mit angelegtem Stab zaubert sie per **Leertaste**.
- **Tetris:** Auf dem Game Boy mit **Start** beginnen. Pfeiltasten bewegen und drehen die Steine; **Leertaste** lässt sie sofort fallen. Alternativ die Bildschirmtasten benutzen. **Esc** schließt den Game Boy.

Drei Spielstände, Fundstücke, Ausrüstung, Schauplatz und Magie bleiben lokal im Browser gespeichert. Neue Spielstände verwenden Wiesenlicht als Standardlook; bereits gespeicherte Spielstände behalten ihre bisherige Figur. Beim Wechsel des Schauplatzes startet Amelie wieder am Startpunkt.

Jan's Wohnzimmer folgt den privaten Panoramen: Sofa und Leinwand stehen sich gegenüber, das Aquarium steht neben der Balkontür und Küche und Flur schließen seitlich an. Einzelne Gegenstände wie die abgestellten Solarmodule wurden weggelassen. Die Originalfotos aus `temp/` sind nicht Teil des Projekts oder des Builds.
