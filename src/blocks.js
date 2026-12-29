export const columns = 10;
export const rows = 20;

// The size describes the rotation square. The O piece does not rotate.
const pieces = [
  [4, [[0, 1], [1, 1], [2, 1], [3, 1]]],
  [3, [[0, 0], [0, 1], [1, 1], [2, 1]]],
  [3, [[2, 0], [0, 1], [1, 1], [2, 1]]],
  [0, [[1, 0], [2, 0], [1, 1], [2, 1]]],
  [3, [[1, 0], [2, 0], [0, 1], [1, 1]]],
  [3, [[1, 0], [0, 1], [1, 1], [2, 1]]],
  [3, [[0, 0], [1, 0], [1, 1], [2, 1]]],
].map(([size, cells], index) => {
  const rotations = [cells];
  for (let turn = 1; size && turn < 4; turn++) {
    rotations.push(rotations[turn - 1].map(([x, y]) => [size - 1 - y, x]));
  }
  for (const shape of rotations) {
    shape.forEach(Object.freeze);
    Object.freeze(shape);
  }
  return { rotations, preview: Object.freeze({ id: index + 1, cells }) };
});

// Prefer staying put, then shifting sideways at the same height, then lifting
// off the floor or stack. The longer I piece can need a two-cell correction.
const kicks = [[0, 0], [-1, 0], [1, 0], [0, -1], [-1, -1], [1, -1]];
const longKicks = [
  [0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0],
  [0, -1], [-1, -1], [1, -1], [0, -2], [-1, -2], [1, -2],
];
const linePoints = [0, 100, 300, 500, 800];
const initialInterval = 800;

export function createBlockGame(random = Math.random) {
  const board = new Uint8Array(columns * rows);
  const bag = new Array(pieces.length);
  let bagIndex, active, next, rotation, score, lines, level, interval;

  function draw() {
    if (bagIndex === bag.length) {
      for (let i = 0; i < bag.length; i++) bag[i] = pieces[i];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        const other = bag[j];
        bag[j] = bag[i];
        bag[i] = other;
      }
      bagIndex = 0;
    }
    return bag[bagIndex++];
  }

  function fits(x, y, cells) {
    for (const [dx, dy] of cells) {
      const col = x + dx;
      const row = y + dy;
      if (col < 0 || col >= columns || row >= rows || (row >= 0 && board[row * columns + col])) {
        return false;
      }
    }
    return true;
  }

  function spawn() {
    const { id, cells } = next.preview;
    next = draw();
    const x = Math.floor((columns - 4) / 2);
    active = fits(x, 0, cells) ? { x, y: 0, id, cells } : null;
    rotation = 0;
  }

  function reset() {
    board.fill(0);
    score = 0;
    lines = 0;
    level = 1;
    interval = initialInterval;
    bagIndex = bag.length;
    next = draw();
    spawn();
  }

  function clearRows() {
    let write = rows - 1;
    for (let read = rows - 1; read >= 0; read--) {
      const start = read * columns;
      let col = 0;
      while (col < columns && board[start + col]) col++;
      if (col === columns) continue;
      if (read !== write) board.copyWithin(write * columns, start, start + columns);
      write--;
    }
    const cleared = write + 1;
    if (cleared) board.fill(0, 0, cleared * columns);
    return cleared;
  }

  function lock() {
    const { x, y, id, cells } = active;
    // A kick may put cells above the field. If they cannot come down, top out.
    if (y < 0 && cells.some(([, dy]) => y + dy < 0)) {
      active = null;
      return;
    }
    for (const [dx, dy] of cells) board[(y + dy) * columns + x + dx] = id;
    const cleared = clearRows();
    if (cleared) {
      lines += cleared;
      score += linePoints[cleared] * level;
      const newLevel = 1 + Math.floor(lines / 10);
      if (newLevel !== level) {
        level = newLevel;
        interval = Math.max(70, Math.round(initialInterval * 0.82 ** (level - 1)));
      }
    }
    spawn();
  }

  function move(dx) {
    if (!active || !fits(active.x + dx, active.y, active.cells)) return false;
    active.x += dx;
    return true;
  }

  function rotate(direction = 1) {
    if (!active) return false;
    const { x, y, id } = active;
    const { rotations } = pieces[id - 1];
    if (rotations.length === 1) return false;
    const turn = (rotation + (direction < 0 ? 3 : 1)) % rotations.length;
    const cells = rotations[turn];
    for (const [dx, dy] of id === 1 ? longKicks : kicks) {
      if (!fits(x + dx, y + dy, cells)) continue;
      active.x = x + dx;
      active.y = y + dy;
      active.cells = cells;
      rotation = turn;
      return true;
    }
    return false;
  }

  function landingY() {
    if (!active) return null;
    const { x, y, cells } = active;
    let landing = y;
    while (fits(x, landing + 1, cells)) landing++;
    return landing;
  }

  function drop(points) {
    if (!active) return false;
    if (fits(active.x, active.y + 1, active.cells)) {
      active.y++;
      score += points;
    } else {
      lock();
    }
    return true;
  }

  function hardDrop() {
    if (!active) return false;
    const landing = landingY();
    score += 2 * (landing - active.y);
    active.y = landing;
    lock();
    return true;
  }

  reset();
  return {
    board,
    get active() { return active; },
    get next() { return next.preview; },
    get score() { return score; },
    get lines() { return lines; },
    get level() { return level; },
    get interval() { return interval; },
    get over() { return active === null; },
    landingY,
    move,
    rotate,
    step: () => drop(0),
    softDrop: () => drop(1),
    hardDrop,
    reset,
  };
}
