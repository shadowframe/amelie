# Amelie · Der erste Funke

Ein spielbares Three.js-Voxel-RPG mit drei Looks und zwei Schauplätzen: dem Funkenwald mit seinen drei Stimmungen und Amelies Wohnzimmer.

```sh
npm install
npm run dev
```

Die von Vite ausgegebene Adresse in einem Browser mit WebGL 2 öffnen. `npm test` prüft Bewegung, Wege um Möbel und Inventar; `npm run build` erstellt die statische Version in `dist/`.

- **Schauplatz:** Oben zwischen Funkenwald und Wohnzimmer wechseln. Im Zimmer führen Klicks und Berührungen Amelie um Möbel herum.
- **WASD:** Gehen und in die jeweilige Bewegungsrichtung drehen. **Shift + WASD:** Rennen.
- **Touch oder Maus:** Tippen oder klicken, um zum Zielfeld zu gehen. Gedrückt halten, um nach kurzer Zeit zu rennen. Beim Loslassen geht Amelie zum gewählten Ziel weiter.
- **Fundstücke:** Schwebende Gegenstände mit Leuchtring, Funken und Namensschild lassen sich einsammeln. Geh zu ihnen oder tippe das Namensschild an. Amelie hebt sie in der Nähe automatisch auf.
- **Inventar (I):** Gefundene Stiefel, Umhänge, Broschen und der Haselstab lassen sich an- und ablegen. Pro Platz passt ein Gegenstand; beim Wechsel bleibt der alte im Rucksack.
- **Interagieren:** Mit **E** oder der Aktionstaste den Runenstein im Wald untersuchen, im Wohnzimmer die Fische beobachten oder am Couchtisch den Game Boy öffnen. Das Game-Boy-Schild führt Amelie direkt zum Gerät. Der Runenstein gibt Amelie den Haselstab. Mit angelegtem Stab zaubert sie per **Leertaste**.
- **Tetris:** Auf dem Game Boy mit **Start** beginnen. Pfeiltasten bewegen und drehen die Steine; **Leertaste** lässt sie sofort fallen. Alternativ die Bildschirmtasten benutzen. **Esc** schließt den Game Boy.

Fundstücke, Ausrüstung, Look, Schauplatz und Magie bleiben im Browser gespeichert. Beim Wechsel des Schauplatzes startet Amelie wieder am Startpunkt. Im Wohnzimmer bleibt sie beim Wechsel des Looks an ihrem Platz.

Das Wohnzimmer folgt den privaten Panoramen: Sofa und Leinwand stehen sich gegenüber, das Aquarium steht neben der Balkontür und Küche und Flur schließen seitlich an. Einzelne Gegenstände wie die abgestellten Solarmodule wurden weggelassen. Die Originalfotos aus `temp/` sind nicht Teil des Projekts oder des Builds.
