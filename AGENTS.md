# Arbeitsregeln für dieses Projekt

- Starte mit `npm run dev`. Prüfe Spiellogik mit `npm test` und den statischen Produktionsbuild mit `npm run build`. Änderungen an der Oberfläche im Browser prüfen, Änderungen an der Steuerung auch auf Touch-Größe.
- Im Wohnzimmer gehören die Möbelpositionen und Kollisionsflächen in `src/room-layout.js`; `src/room.js` baut daraus die sichtbaren Modelle. Bei Änderungen an Möbeln auch Laufwege und die Erreichbarkeit von Interaktionen prüfen.
- Szenenwechsel, Eingaben und Nähe zu Interaktionen sitzen in `src/game.js`. Quest, Inventar und Dialoge werden in `src/main.js` verbunden. Die Tetris-Regeln in `src/blocks.js` bleiben unabhängig von der Oberfläche in `src/handheld.js`.
- Spielstände im Browser müssen weiterhin geladen werden können. Beim Ändern der Inventardaten den Migrationsfall in `test/progress.test.js` berücksichtigen.
- GitHub Pages lädt die Seite unter einem Repository-Pfad. `base: './'` beibehalten, lokale Assets relativ referenzieren und nur `dist/` als Pages-Artefakt hochladen.
- `temp/` enthält private Fotovorlagen. Nicht committen, in `public/` kopieren oder im Build ausliefern; die Raumobjekte bleiben prozedurale Modelle.
