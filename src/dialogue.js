const kindLabels = {
  sound: 'GERÄUSCH',
  narration: 'MÄRCHEN',
  speech: 'GESPRÄCH',
  thought: 'GEDANKE',
};

export function makeDialogue(dialog, onComplete) {
  const kind = dialog.querySelector('[data-dialogue-kind]');
  const speaker = dialog.querySelector('[data-dialogue-speaker]');
  const text = dialog.querySelector('[data-dialogue-text]');
  const progress = dialog.querySelector('[data-dialogue-progress]');
  const heading = dialog.querySelector('[data-dialogue-heading]');
  const nextButton = dialog.querySelector('[data-dialogue-next]');
  const skipButton = dialog.querySelector('[data-dialogue-skip]');
  let lines = [];
  let index = 0;
  let finishStory = onComplete;
  let skipStory = onComplete;
  let nextLabel = 'Abenteuer beginnen';
  let headingText = 'ABENDGESCHICHTE AUS DER TONIEBOX';
  let onLine = () => {};
  let holdTimer = 0;
  let holdUntil = 0;

  function render() {
    const line = lines[index];
    if (!line) return;
    clearTimeout(holdTimer);
    dialog.dataset.kind = line.kind;
    dialog.dataset.voice = line.voice ?? '';
    kind.textContent = kindLabels[line.kind] ?? 'DIALOG';
    speaker.textContent = line.speaker;
    text.textContent = line.text;
    progress.textContent = `${index + 1} / ${lines.length}`;
    if (heading) heading.textContent = headingText;
    nextButton.textContent = index === lines.length - 1 ? nextLabel : 'Weiter';
    holdUntil = line.holdMs ? performance.now() + line.holdMs : 0;
    nextButton.setAttribute('aria-disabled', String(Boolean(line.holdMs)));
    onLine(line, index);
    if (line.holdMs) {
      holdTimer = setTimeout(() => {
        if (dialog.open && lines[index] === line) {
          holdUntil = 0;
          nextButton.setAttribute('aria-disabled', 'false');
        }
      }, line.holdMs);
    }
  }

  function complete(handler) {
    if (!dialog.open) return;
    clearTimeout(holdTimer);
    holdUntil = 0;
    dialog.close();
    handler?.();
  }

  function finish() { complete(finishStory); }
  function skip() { complete(skipStory); }

  function advance() {
    if (!dialog.open || performance.now() < holdUntil) return;
    if (index + 1 === lines.length) { finish(); return; }
    index += 1;
    render();
  }

  function start(storyLines, options = {}) {
    lines = storyLines;
    index = 0;
    finishStory = options.onComplete ?? onComplete;
    skipStory = options.onSkip ?? onComplete;
    nextLabel = options.nextLabel ?? 'Abenteuer beginnen';
    headingText = options.heading ?? 'ABENDGESCHICHTE AUS DER TONIEBOX';
    dialog.dataset.scene = options.scene ?? 'bedroom';
    onLine = options.onLine ?? (() => {});
    render();
    if (!dialog.open) dialog.show();
    nextButton.focus({ preventScroll: true });
  }

  nextButton.addEventListener('click', advance);
  skipButton.addEventListener('click', skip);
  dialog.addEventListener('cancel', (event) => event.preventDefault());

  return { start, advance, skip, get open() { return dialog.open; } };
}
