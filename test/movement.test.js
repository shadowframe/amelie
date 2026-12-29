import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampPoint, HOLD_MS, move } from '../src/movement.js';
import { bounds, spawn } from '../src/variants.js';

const right = { x: .8, z: -.6 };
const forward = { x: -.6, z: -.8 };
const run = ({ position = spawn, keys = [], travel = null, now = 0, dt = .1, controller = null } = {}) =>
  move(position, new Set(keys), travel, now, dt, right, forward, bounds, controller);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('WASD moves in screen directions and S and D turn Amelie along their respective headings', () => {
  for (const [key, x, z] of [['KeyW', -.6, -.8], ['KeyA', -.8, .6], ['KeyS', .6, .8], ['KeyD', .8, -.6]]) {
    const next = run({ keys: [key] });
    close(next.x, spawn.x + x * .26);
    close(next.z, spawn.z + z * .26);
    close(next.facing, Math.atan2(x, z));
  }
});

test('Shift doubles speed without giving diagonals a speed advantage', () => {
  const walking = run({ keys: ['KeyW'] });
  const diagonal = run({ keys: ['KeyW', 'KeyD'] });
  close(diagonal.speed, walking.speed);
  for (const key of ['ShiftLeft', 'ShiftRight']) {
    const sprinting = run({ keys: ['KeyW', 'KeyD', key] });
    close(sprinting.speed, walking.speed * 2);
  }
  assert.equal(run({ keys: ['ShiftLeft'] }).speed, 0);
});

test('the analog stick moves screen-relative and scales walking speed with deflection', () => {
  const half = run({ controller: { x: 0, y: .5 } });
  close(half.x, spawn.x + forward.x * .13);
  close(half.z, spawn.z + forward.z * .13);
  close(half.speed, 1.3);
  const full = run({ controller: { x: 0, y: 1 } });
  close(full.x, run({ keys: ['KeyW'] }).x);
  close(full.z, run({ keys: ['KeyW'] }).z);
});

test('gamepad diagonals stay speed-capped and L3 doubles movement speed', () => {
  close(run({ controller: { x: 1, y: 1 } }).speed, 2.6);
  close(run({ controller: { x: 0, y: 1, running: true } }).speed, 5.2);
  const interrupted = run({ travel: { x: .1, z: -2, heldSince: null }, controller: { x: 1 } });
  assert.equal(interrupted.clearTravel, true);
});

test('tap walks to the destination and clears it without overshoot', () => {
  const travel = { x: .1, z: -2, heldSince: null };
  let position = spawn;
  for (let frame = 0; frame < 20; frame++) {
    position = run({ position, travel });
    if (position.clearTravel) break;
  }
  close(position.z, travel.z);
  assert.ok(position.clearTravel);
});

test('a short final segment reaches the precise waypoint, even during a held touch', () => {
  const travel = { x: spawn.x + .028, z: spawn.z - .014, heldSince: 0 };
  const reached = run({ travel, now: HOLD_MS });
  assert.equal(reached.x, travel.x);
  assert.equal(reached.z, travel.z);
  assert.equal(reached.clearTravel, false);
});

test('a held touch starts running at the threshold and release resumes walking', () => {
  const travel = { x: .1, z: -2, heldSince: 100 };
  close(run({ travel, now: 99 + HOLD_MS }).speed, 2.6);
  close(run({ travel, now: 100 + HOLD_MS }).speed, 5.2);
  close(run({ travel: { ...travel, heldSince: null }, now: 100 + HOLD_MS }).speed, 2.6);
});

test('keyboard interrupts touch travel and cannot cross the play bounds', () => {
  const position = { x: bounds.maxX, z: bounds.maxZ };
  const travel = { ...clampPoint(-100, 100, bounds), heldSince: null };
  assert.deepEqual(travel, { x: bounds.minX, z: bounds.maxZ, heldSince: null });
  const next = run({ position, travel, keys: ['KeyS'] });
  assert.deepEqual([next.x, next.z, next.speed, next.clearTravel], [position.x, position.z, 0, true]);
});
