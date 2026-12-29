import assert from 'node:assert/strict';
import test from 'node:test';
import { makeNavigation } from '../src/navigation.js';
import {
  aquariumPoint, roomBounds, roomObstacles, roomSpawn, storyDock, storyDoor,
  storyLaptop, storySensor, tabletopGameBoy,
} from '../src/room-layout.js';

const navigation = makeNavigation(roomBounds, roomObstacles);
const points = [
  ['sensor', storySensor.approach],
  ['laptop', storyLaptop.approach],
  ['dock', storyDock.approach],
  ['door', storyDoor.approach],
  ['Game Boy', tabletopGameBoy.approach],
  ['aquarium', aquariumPoint],
];

test('story and existing interactions remain reachable from the room spawn', () => {
  for (const [name, { x, z }] of points) {
    const target = { x, z };
    const route = navigation.route(roomSpawn, target);
    assert.deepEqual(route.at(-1), target, `${name} must be reachable without snapping`);
    let previous = roomSpawn;
    for (const waypoint of route) {
      const reached = navigation.slide(previous, waypoint, {});
      assert.ok(Math.abs(reached.x - waypoint.x) < 1e-6 && Math.abs(reached.z - waypoint.z) < 1e-6,
        `${name} route must not cross an obstacle`);
      previous = waypoint;
    }
  }
});

test('story approach points are within interaction range of their objects', () => {
  for (const point of [storySensor, storyLaptop, storyDock, storyDoor]) {
    assert.ok(Math.hypot(point.x - point.approach.x, point.z - point.approach.z) <= point.approach.reach);
  }
});
