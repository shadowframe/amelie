import './handheld.css';
import { columns, createBlockGame, rows } from './blocks.js';

const tile = 12;
const previewSize = 4 * tile;
const storageKey = 'amelie-tetris-bestwert';
const states = {
  ready: ['Bereit?', 'Drücke Start.', 'Start'],
  running: ['Spiel läuft.', '', 'Pause'],
  paused: ['Pause', 'Mit Weiter fortsetzen.', 'Weiter'],
  over: ['Spiel vorbei', 'Start für eine neue Runde.', 'Start'],
};
const shortcuts = new Map([
  ['arrowleft', 'left'], ['arrowright', 'right'], ['arrowdown', 'down'],
  ['arrowup', 'up'], ['x', 'rotate'], ['z', 'reverse'], [' ', 'drop'],
  ['p', 'start'], ['r', 'restart'],
]);

function readBest() {
  try {
    const value = Number(localStorage.getItem(storageKey));
    return Number.isSafeInteger(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function drawBlock(context, x, y, ghost = false) {
  if (y < 0) return;
  if (ghost) {
    context.fillStyle = '#859350';
    context.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    context.fillStyle = '#abb76c';
    context.fillRect(x + 3, y + 3, tile - 6, tile - 6);
    return;
  }
  context.fillStyle = '#29391d';
  context.fillRect(x + 1, y + 1, tile - 2, tile - 2);
  context.fillStyle = '#5c7032';
  context.fillRect(x + 2, y + 2, tile - 4, tile - 4);
  context.fillStyle = '#9fab58';
  context.fillRect(x + 2, y + 2, tile - 4, 1);
  context.fillRect(x + 2, y + 3, 1, tile - 5);
  context.fillStyle = '#3b4e23';
  context.fillRect(x + 4, y + 4, tile - 8, tile - 8);
}

function drawBoard(context, game) {
  const width = columns * tile;
  const height = rows * tile;
  context.fillStyle = '#bdc77b';
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#afb96f';
  for (let x = tile; x < width; x += tile) context.fillRect(x, 0, 1, height);
  for (let y = tile; y < height; y += tile) context.fillRect(0, y, width, 1);

  const { active, board } = game;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (board[y * columns + x]) drawBlock(context, x * tile, y * tile);
    }
  }
  if (!active) return;
  const landing = game.landingY();
  if (landing > active.y) {
    for (const [x, y] of active.cells) drawBlock(context, (active.x + x) * tile, (landing + y) * tile, true);
  }
  for (const [x, y] of active.cells) drawBlock(context, (active.x + x) * tile, (active.y + y) * tile);
}

function drawPreview(context, { cells }) {
  context.fillStyle = '#a8b465';
  context.fillRect(0, 0, previewSize, previewSize);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of cells) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const offsetX = (previewSize - (minX + maxX + 1) * tile) / 2;
  const offsetY = (previewSize - (minY + maxY + 1) * tile) / 2;
  for (const [x, y] of cells) drawBlock(context, offsetX + x * tile, offsetY + y * tile);
}

export function makeHandheld(dialog) {
  dialog.innerHTML = `
    <header class="handheld-header">
      <div>
        <p class="handheld-edition">TRAGBARE SPIELKONSOLE</p>
        <h2 id="handheld-title">Game Boy</h2>
      </div>
      <form method="dialog">
        <button type="submit" class="handheld-close" aria-label="Game Boy schließen" title="Schließen">×</button>
      </form>
    </header>
    <div class="handheld-body">
      <div class="handheld-bezel">
        <div class="handheld-bezel-label" aria-hidden="true"><i></i> PUNKTMATRIX <span></span></div>
        <div class="handheld-lcd">
          <div class="handheld-lcd-title"><strong>Tetris</strong><span aria-hidden="true"></span></div>
          <div class="handheld-display">
            <div class="handheld-well">
              <canvas id="handheld-board" width="${columns * tile}" height="${rows * tile}" tabindex="-1"
                aria-label="Tetris-Spielfeld" aria-describedby="handheld-hint">Tetris-Spielfeld</canvas>
              <p class="handheld-splash" role="status" aria-atomic="true"><strong></strong><span></span></p>
            </div>
            <div class="handheld-readout">
              <dl class="handheld-stats">
                <div><dt>Punkte</dt><dd data-stat="score">0</dd></div>
                <div><dt>Bestwert</dt><dd data-stat="high-score">0</dd></div>
                <div><dt>Reihen</dt><dd data-stat="lines">0</dd></div>
                <div><dt>Stufe</dt><dd data-stat="level">1</dd></div>
              </dl>
              <div class="handheld-preview">
                <span>Nächster</span>
                <canvas width="${previewSize}" height="${previewSize}" aria-label="Nächster Stein">Nächster Stein</canvas>
              </div>
            </div>
          </div>
        </div>
        <p class="handheld-bezel-note" aria-hidden="true">MONOCHROMES LCD</p>
      </div>
      <div class="handheld-deck">
        <div class="handheld-controls">
          <div class="handheld-dpad" role="group" aria-label="Steuerkreuz">
            <button type="button" data-command="up" aria-label="Im Uhrzeigersinn drehen" title="Drehen">▴</button>
            <button type="button" data-command="left" aria-label="Nach links bewegen" title="Nach links">◂</button>
            <span aria-hidden="true"></span>
            <button type="button" data-command="right" aria-label="Nach rechts bewegen" title="Nach rechts">▸</button>
            <button type="button" data-command="down" aria-label="Absenken" title="Absenken">▾</button>
          </div>
          <div class="handheld-ab" role="group" aria-label="Aktionstasten">
            <button type="button" data-command="drop" aria-label="B: Fallen lassen" title="Fallen lassen">B</button>
            <button type="button" data-command="rotate" aria-label="A: Drehen" title="Drehen">A</button>
          </div>
        </div>
        <div class="handheld-system">
          <div class="handheld-pills">
            <button type="button" data-command="restart" aria-keyshortcuts="R">Neustart</button>
            <button type="button" data-command="start" aria-keyshortcuts="P">Start</button>
          </div>
          <div class="handheld-grille" aria-hidden="true"></div>
        </div>
        <p id="handheld-hint" class="handheld-hint">← → Bewegen · ↓ Absenken · ↑ / X / Z Drehen<br>Leertaste Fallen lassen · P Start/Pause · R Neustart<br>Am Gerät: A dreht · B lässt fallen</p>
      </div>
    </div>`;

  const game = createBlockGame();
  const playfield = dialog.querySelector('#handheld-board');
  const boardContext = playfield.getContext('2d', { alpha: false });
  const previewContext = dialog.querySelector('.handheld-preview canvas').getContext('2d', { alpha: false });
  const splashTitle = dialog.querySelector('.handheld-splash strong');
  const splashHint = dialog.querySelector('.handheld-splash span');
  const startButton = dialog.querySelector('[data-command="start"]');
  const score = dialog.querySelector('[data-stat="score"]');
  const best = dialog.querySelector('[data-stat="high-score"]');
  const lines = dialog.querySelector('[data-stat="lines"]');
  const level = dialog.querySelector('[data-stat="level"]');
  let highScore = readBest();
  let state;
  let frame = null;
  let nextStep = 0;

  function setState(next) {
    if (state === next) return;
    state = next;
    dialog.dataset.state = next;
    [splashTitle.textContent, splashHint.textContent, startButton.textContent] = states[next];
    if (state === 'running') {
      frame = requestAnimationFrame(tick);
    } else if (frame !== null) {
      cancelAnimationFrame(frame);
      frame = null;
    }
  }

  function render() {
    if (game.score > highScore) {
      highScore = game.score;
      try { localStorage.setItem(storageKey, String(highScore)); } catch { /* The session best still updates. */ }
    }
    drawBoard(boardContext, game);
    drawPreview(previewContext, game.next);
    updateStat(score, game.score);
    updateStat(best, highScore);
    updateStat(lines, game.lines);
    updateStat(level, game.level);
    if (game.over) setState('over');
  }

  function tick(now) {
    frame = null;
    if (!dialog.open || document.hidden) {
      setState('paused');
      return;
    }
    if (now >= nextStep) {
      game.step();
      nextStep += game.interval;
      if (nextStep <= now) nextStep = now + game.interval;
      render();
    }
    if (state === 'running') frame = requestAnimationFrame(tick);
  }

  function start(reset) {
    if (reset) {
      game.reset();
      render();
    }
    nextStep = performance.now() + game.interval;
    setState('running');
    playfield.focus({ preventScroll: true });
  }

  function command(name) {
    if (!dialog.open || document.hidden) return;
    if (name === 'start') {
      if (state === 'running') setState('paused');
      else start(state === 'over');
      return;
    }
    if (name === 'restart') {
      start(true);
      return;
    }
    if (state !== 'running') return;
    switch (name) {
      case 'left': game.move(-1); break;
      case 'right': game.move(1); break;
      case 'up':
      case 'rotate': game.rotate(); break;
      case 'reverse': game.rotate(-1); break;
      case 'down':
        game.softDrop();
        nextStep = performance.now() + game.interval;
        break;
      case 'drop':
        game.hardDrop();
        nextStep = performance.now() + game.interval;
        break;
      default: return;
    }
    render();
  }

  function pause() {
    if (state === 'running') setState('paused');
  }

  dialog.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-command]');
    if (button) command(button.dataset.command);
  });
  dialog.addEventListener('keydown', (event) => {
    event.stopPropagation();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const name = shortcuts.get(event.key.toLowerCase());
    if (!name || (name === 'drop' && event.target.closest('button, a'))) return;
    event.preventDefault();
    if (!event.repeat || name === 'left' || name === 'right' || name === 'down') command(name);
  });
  dialog.addEventListener('cancel', pause);
  dialog.addEventListener('close', () => { if (!dialog.open) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

  setState('ready');
  render();

  return {
    open() {
      if (dialog.open) return;
      pause();
      dialog.showModal();
      startButton.focus({ preventScroll: true });
    },
  };
}

function updateStat(node, value) {
  const text = String(value);
  if (node.textContent !== text) node.textContent = text;
}
