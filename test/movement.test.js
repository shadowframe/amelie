import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clampPoint, driveChase, HOLD_MS, move } from '../src/movement.js';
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
test('chase controls move along the heading and steer without a lateral snap', () => {
  const straight = driveChase(spawn, new Set(['KeyW']), .1, 0, 0, bounds);
  close(straight.x, spawn.x);
  close(straight.z, spawn.z + .26);

  const turningRight = driveChase(spawn, new Set(['KeyW', 'KeyD']), .1, 0, 0, bounds);
  assert.ok(turningRight.angle < 0 && turningRight.angle > -.1);
  assert.ok(turningRight.x < spawn.x);
  close(turningRight.speed, 2.6);

  const turningLeft = driveChase(spawn, new Set(['KeyW', 'KeyA']), .1, 0, 0, bounds);
  assert.ok(turningLeft.angle > 0 && turningLeft.angle < .1);
  assert.ok(turningLeft.x > spawn.x);

  const reverse = driveChase(spawn, new Set(['KeyS']), .1, 0, 0, bounds);
  close(reverse.z, spawn.z - .26);

  const padRight = driveChase(spawn, new Set(['KeyW']), .1, 0, 0, bounds, { x: 1, y: 0 });
  assert.ok(padRight.angle < 0 && padRight.x < spawn.x);

  const reverseRight = driveChase(spawn, new Set(['KeyS', 'KeyD']), .1, 0, 0, bounds);
  const reverseLeft = driveChase(spawn, new Set(['KeyS', 'KeyA']), .1, 0, 0, bounds);
  const reversePadRight = driveChase(spawn, new Set(), .1, 0, 0, bounds, { x: 1, y: -1 });
  assert.ok(reverseRight.angle > 0);
  assert.ok(reverseLeft.angle < 0);
  assert.ok(reversePadRight.angle > 0);

  let reversePosition = spawn;
  let reverseAngle = 0;
  for (let frame = 0; frame < 5; frame++) {
    const reversing = driveChase(reversePosition, new Set(['KeyS']), .05, reverseAngle, 0, bounds);
    close(reversing.angle, reverseAngle);
    assert.equal(reversing.facing, reverseAngle);
    assert.ok(reversing.z < reversePosition.z);
    reversePosition = { x: reversing.x, z: reversing.z };
    reverseAngle = reversing.angle;
  }
});

test('chase steering eases in and out instead of snapping', () => {
  const turning = driveChase(spawn, new Set(['KeyD']), .1, 0, 0, bounds);
  const releasing = driveChase(spawn, new Set(), .1, turning.angle, turning.steering, bounds);
  assert.ok(turning.angle < 0);
  assert.ok(releasing.angle < turning.angle);
  assert.ok(releasing.steering < 0 && Math.abs(releasing.steering) < Math.abs(turning.steering));
});
