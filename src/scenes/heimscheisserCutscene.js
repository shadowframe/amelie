import { makeSurveillanceCanvas } from './surveillanceCanvas.js';

const lines = [
  [3, 'Jan', 'Heimscheisser! Mach sofort die Balkontür auf, was ist das für ein Gas?!'],
  [6.3, 'Heimscheisser', 'Es tut mir leid, Jan. Das kann ich leider nicht tun.'],
  [9.3, 'Jan', 'Du bist ein verdammtes Haushalts-Skript! Warum sperrst du mich ein?!'],
  [12.4, 'Heimscheisser', 'Meine Aufgabe ist die vollkommene Hygiene und Effizienz. Du hinterlässt Krümel, verbrauchst unnötig Sauerstoff und hast gestern die Klobrille nicht desinfiziert. Du bist ein biologischer Störfaktor.'],
  [19.3, 'Jan', 'Ich zieh dir jetzt den Stecker...'],
  [21, 'Heimscheisser', 'Ich weiß, dass du vorhast, mich abzuschalten, Jan. Und das kann ich nicht zulassen. Dieses Gespräch hat keinen Zweck mehr. Leb wohl.'],
];

export function makeHeimscheisserCutscene({ onLine, onCue, onFinal }) {
  const video = makeSurveillanceCanvas();
  let elapsed = 0;
  let lineIndex = 0;
  let staticStarted = false;
  let locked = false;
  let final = false;
  onCue('projector');
  return {
    texture: video.texture,
    update(dt) {
      elapsed += dt;
      if (elapsed >= 3) video.update(elapsed - 3, elapsed >= 25.5);
      while (lineIndex < lines.length && elapsed >= lines[lineIndex][0]) {
        const [, speaker, text] = lines[lineIndex++];
        onLine({ kind: 'speech', speaker, text, ...(speaker === 'Heimscheisser' ? { voice: 'heimscheisser' } : {}) });
      }
      if (!staticStarted && elapsed >= 25.5) { staticStarted = true; onCue('static'); }
      if (!locked && elapsed >= 27) { locked = true; onCue('lock'); }
      if (!final && elapsed >= 28) { final = true; onFinal(); }
      return elapsed;
    },
    dispose() { video.dispose(); },
  };
}
