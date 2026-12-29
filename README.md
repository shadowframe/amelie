# Amelie · Der erste Funke

Ein spielbares Three.js-Voxel-RPG mit drei Looks und drei dazugehörigen Welten: Wiesenlicht (Sonnenlichtung), Nebelpfad (Flüsterhain) und Sternenwacht (Mondterrassen).

```sh
npm install
npm run dev
```

Die von Vite ausgegebene Adresse in einem Browser mit WebGL 2 öffnen. `npm test` prüft Bewegung und Inventar, `npm run build` erstellt die statische Version in `dist/`.

- **WASD:** Gehen und in die jeweilige Bewegungsrichtung drehen. **Shift + WASD:** Rennen.
- **Touch oder Maus:** Tippen oder klicken, um zum Zielfeld zu gehen. Gedrückt halten, um nach kurzer Zeit zu rennen. Beim Loslassen geht Amelie zum gewählten Ziel weiter.
- **Fundstücke:** Schwebende Gegenstände mit Leuchtring, Funken und Namensschild lassen sich einsammeln. Geh zu ihnen oder tippe das Namensschild an. Amelie hebt sie in der Nähe automatisch auf.
- **Inventar (I):** Gefundene Stiefel, Umhänge, Broschen und der Haselstab lassen sich an- und ablegen. Pro Platz passt ein Gegenstand; beim Wechsel bleibt der alte im Rucksack.
- **Quest:** Zum leuchtenden Stein gehen und ihn mit **E** oder der Aktionstaste im Spielfeld untersuchen. Danach den Haselstab im Inventar anlegen und mit der **Leertaste** oder der Aktionstaste zaubern.

Fundstücke, angelegte Ausrüstung, Look und Magie bleiben im Browser gespeichert. Beim Wechsel der Welt startet Amelie wieder am Startpunkt.
