import { test } from 'node:test';
import assert from 'node:assert/strict';
import { columns, rows, createBlockGame } from '../src/blocks.js';

// A value near 1 leaves each Fisher–Yates swap in place: I, J, L, O, S, T, Z.
const orderedGame = () => createBlockGame(() => 0.999);
const bottom = (game) => Array.from(game.board.slice(-columns));
function steer(game, x) {
  while (game.active.x !== x) assert.ok(game.move(Math.sign(x - game.active.x)));
}
function play(game, placements) {
  for (const [turns, x] of placements) {
    for (let turn = 0; turn < turns; turn++) assert.ok(game.rotate());
    steer(game, x);
    game.hardDrop();
  }
}

test('each bag deals all seven pieces and the preview becomes playable', () => {
  let seed = 321;
  const game = createBlockGame(() => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  });
  const drawn = [];
  for (let i = 0; i < 14; i++) {
    const { id, cells } = game.active;
    drawn.push(id);
    if (i % 3 === 0) steer(game, -Math.min(...cells.map(([x]) => x)));
    if (i % 3 === 1) steer(game, columns - 1 - Math.max(...cells.map(([x]) => x)));
    const next = game.next;
    game.hardDrop();
    assert.equal(game.active.id, next.id);
    assert.deepEqual(game.active.cells, next.cells);
  }
  assert.deepEqual(drawn.slice(0, 7).sort(), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(drawn.slice(7, 14).sort(), [1, 2, 3, 4, 5, 6, 7]);
});

test('the long piece can kick off a side wall and off the floor', () => {
  const game = orderedGame();
  const horizontal = game.active.cells;
  assert.ok(game.rotate());
  steer(game, -2);
  assert.equal(game.move(-1), false);
  assert.ok(game.rotate(-1));
  assert.equal(game.active.x, 0);
  assert.deepEqual(game.active.cells, horizontal);

  const restingY = game.landingY();
  while (game.active.y < restingY) game.step();
  assert.ok(game.rotate());
  assert.equal(game.active.y, restingY - 2);
  assert.equal(game.landingY(), game.active.y);
  game.step();
  assert.equal(game.active.id, 2);
  assert.deepEqual(bottom(game), [0, 0, 1, 0, 0, 0, 0, 0, 0, 0]);
});

test('gravity and drops respect the stack, with points only for manual descent', () => {
  const game = orderedGame();
  assert.equal(game.landingY(), rows - 2);
  game.softDrop();
  game.step();
  assert.equal(game.active.y, 2);
  assert.equal(game.score, 1);
  game.hardDrop();
  assert.equal(game.score, 1 + 2 * (rows - 4));
  assert.deepEqual(bottom(game), [0, 0, 0, 1, 1, 1, 1, 0, 0, 0]);

  assert.equal(game.landingY(), rows - 3);
  steer(game, 0);
  assert.equal(game.landingY(), rows - 2);
  while (game.active.y < rows - 2) game.step();
  assert.equal(game.move(1), false);
  assert.equal(game.active.x, 0);
  game.step();
  assert.equal(game.active.id, 3);
  assert.equal(game.score, 1 + 2 * (rows - 4));
  assert.deepEqual(bottom(game), [2, 2, 2, 1, 1, 1, 1, 0, 0, 0]);
});

test('gameplay clears two rows at once, compacts leftovers, and speeds up after ten lines', () => {
  const game = orderedGame();
  // Each pair gives clockwise turns and the target column of the piece origin.
  const bags = [
    [[0, 3], [2, 5], [1, -1], [0, 7], [1, 0], [3, 2], [1, 3]],
    [[0, 6], [3, 6], [2, 4], [0, 7], [0, 1], [1, -1], [0, 0]],
    [[0, 3], [3, 3], [1, 4], [0, 7], [1, 5], [2, 1], [0, 7]],
    [[1, -2], [2, 7], [0, 1], [0, 0], [0, 5], [2, 3], [0, 7]],
  ];
  const initialInterval = game.interval;
  play(game, bags[0]);
  play(game, bags[1].slice(0, 5));
  assert.equal(game.lines, 3);
  const beforeDouble = game.score;
  play(game, bags[1].slice(5, 6));
  assert.equal(game.lines, 5);
  assert.equal(game.score - beforeDouble, 300 + 2 * 17);
  assert.ok(game.board.subarray(0, -columns).every((cell) => cell === 0));
  assert.deepEqual(bottom(game), [6, 0, 0, 0, 0, 0, 0, 2, 0, 0]);

  play(game, bags[1].slice(6));
  play(game, bags[2]);
  play(game, bags[3].slice(0, 5));
  assert.equal(game.lines, 9);
  assert.equal(game.level, 1);
  assert.equal(game.interval, initialInterval);
  play(game, bags[3].slice(5, 6));
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.ok(game.interval < initialInterval);
  const atLevelTwo = game.score;
  play(game, bags[3].slice(6));
  assert.equal(game.lines, 11);
  assert.equal(game.score - atLevelTwo, 200 + 2 * 18);
});

test('a blocked spawn ends the game, and reset opens a fresh field', () => {
  const game = orderedGame();
  const { board, interval } = game;
  for (let i = 0; i < rows && !game.over; i++) game.hardDrop();
  assert.equal(game.over, true);
  assert.equal(game.active, null);
  assert.equal(game.landingY(), null);
  const stacked = board.slice();
  const { next, score } = game;
  assert.ok(score > 0);

  game.move(1);
  game.rotate();
  game.step();
  game.softDrop();
  game.hardDrop();
  assert.deepEqual(board, stacked);
  assert.equal(game.next, next);
  assert.equal(game.score, score);
  assert.equal(game.over, true);

  game.reset();
  assert.equal(game.over, false);
  assert.equal(game.board, board);
  assert.ok(board.every((cell) => cell === 0));
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.interval, interval);
  assert.equal(game.landingY(), rows - 2);
  game.hardDrop();
  assert.deepEqual(bottom(game), [0, 0, 0, 1, 1, 1, 1, 0, 0, 0]);
});
