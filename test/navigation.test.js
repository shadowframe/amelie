import assert from 'node:assert/strict';
import test from 'node:test';
import { makeNavigation } from '../src/navigation.js';
import { flurstrasseActions, flurstrasseBounds, flurstrasseMotorcycle, flurstrasseMotorcycleAction, flurstrasseObstacles, flurstrasseParkedCar, flurstrasseRoadWidth, flurstrasseSpawn } from '../src/flurstrasse.js';
import { furniture, roomBounds, roomObstacles, roomPlan, roomSpawn } from '../src/room-layout.js';

const radius = .28;
const navigation = makeNavigation(roomBounds, roomObstacles);
const west = box => box.x - box.w / 2 - radius;
const east = box => box.x + box.w / 2 + radius;
const north = box => box.z - box.d / 2 - radius;
const south = box => box.z + box.d / 2 + radius;

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, `expected ${actual} to be near ${expected}`);
}

function clear({ x, z }) {
  assert.ok(x >= roomBounds.minX + radius && x <= roomBounds.maxX - radius, `x outside room: ${x}`);
  assert.ok(z >= roomBounds.minZ + radius && z <= roomBounds.maxZ - radius, `z outside room: ${z}`);
  for (const box of roomObstacles) {
    assert.ok(x <= west(box) || x >= east(box) || z <= north(box) || z >= south(box), `inside an obstacle at ${x}, ${z}`);
  }
}

function clearsRoute(start, route) {
  for (const point of route) {
    assert.notDeepEqual(point, start);
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      clear({ x: start.x * (1 - t) + point.x * t, z: start.z * (1 - t) + point.z * t });
    }
    const advanced = navigation.slide(start, point, {});
    near(advanced.x, point.x);
    near(advanced.z, point.z);
    start = point;
  }
}

test('routes around the sectional and coffee table toward the balcony', () => {
  const start = { x: -1.60, z: 1.55 };
  const target = { x: -1.55, z: -3.25 };
  const route = navigation.route(start, target);
  assert.deepEqual(route.at(-1), target);
  assert.ok(route.some(point => point.x >= east(furniture.table)));
  clearsRoute(start, route);
});

test('snaps furniture clicks to the nearest exposed side', () => {
  const tableClick = { x: furniture.table.x, z: furniture.table.z };
  const tableStart = { x: .79, z: tableClick.z };
  const tableRoute = navigation.route(tableStart, tableClick);
  near(tableRoute.at(-1).x, east(furniture.table));
  near(tableRoute.at(-1).z, tableClick.z);
  clearsRoute(tableStart, tableRoute);

  const aquariumRoute = navigation.route(roomSpawn, { x: furniture.aquarium.x, z: furniture.aquarium.z });
  near(aquariumRoute.at(-1).x, furniture.aquarium.x);
  near(aquariumRoute.at(-1).z, south(furniture.aquarium));
  clearsRoute(roomSpawn, aquariumRoute);
});

test('finds a route from the kitchen aisle around the divider into the hall', () => {
  const kitchenAisle = { x: 4.66, z: 5.48 };
  const hall = { x: -4.77, z: -2.14 };
  const route = navigation.route(kitchenAisle, hall);
  assert.deepEqual(route.at(-1), hall);
  assert.ok(route.length > 1);
  clearsRoute(kitchenAisle, route);
});

test('the turned island blocks its front end but leaves the front aisle walkable', () => {
  const edge = roomBounds.maxZ - radius;
  const start = { x: 2.95, z: edge };
  const stopped = navigation.slide(start, { x: start.x, z: 4.22 }, {});
  assert.ok(stopped.z > 5.7);
  clear(stopped);
  const target = { x: 4.35, z: 6.05 };
  const route = navigation.route(start, target);
  assert.deepEqual(route, [target]);
  clearsRoute(start, route);
});

test('snaps clicks outside the cutaway floor to its front or screen-side edge', () => {
  const outside = { x: -.20, z: 100 };
  const frontRoute = navigation.route(roomSpawn, outside);
  const destination = frontRoute.at(-1);
  near(destination.x, outside.x);
  near(destination.z, roomBounds.maxZ - radius);
  clearsRoute(roomSpawn, frontRoute);
  assert.deepEqual(navigation.route(destination, destination), []);

  const cutout = { x: 4.18, z: -.9 };
  const cutoutRoute = navigation.route(roomSpawn, cutout);
  near(cutoutRoute.at(-1).x, roomPlan.screenX - radius);
  near(cutoutRoute.at(-1).z, cutout.z);
  clearsRoute(roomSpawn, cutoutRoute);
});

test('sweeps cardinal keyboard movement without tunneling, even when output aliases target', () => {
  const start = { x: .59, z: furniture.table.z };
  for (const x of [furniture.table.x, -20]) {
    const target = { x, z: start.z };
    navigation.slide(start, target, target);
    near(target.x, east(furniture.table));
    assert.equal(target.z, start.z);
    clear(target);
    navigation.slide(target, { x, z: start.z }, target);
    near(target.x, east(furniture.table));
    assert.equal(target.z, start.z);
  }
  const approach = { x: furniture.table.x, z: -3.20 };
  navigation.slide(approach, { x: approach.x, z: 3 }, approach);
  assert.equal(approach.x, furniture.table.x);
  near(approach.z, north(furniture.table));
  clear(approach);
});

test('slides along the coffee table and stops at the front floor edge', () => {
  const start = { x: .86, z: -1.22 };
  const target = { x: -1.1, z: -2.15 };
  const out = navigation.slide(start, target, {});
  near(out.x, east(furniture.table));
  assert.equal(out.z, target.z);
  clear(out);

  navigation.slide(roomSpawn, { x: -.45, z: 20 }, out);
  assert.equal(out.x, -.45);
  near(out.z, roomBounds.maxZ - radius);
  clear(out);
});

test('snaps a click in a disconnected area to the reachable side of the barrier', () => {
  const navigation = makeNavigation({ minX: -3, maxX: 3, minZ: -3, maxZ: 3 }, [{ x: 0, z: 0, w: 1, d: 6 }]);
  const route = navigation.route({ x: -2, z: 0 }, { x: 2, z: 0 });
  assert.equal(route.length, 1);
  near(route[0].x, -.5 - radius);
  assert.equal(route[0].z, 0);
});
test('parked car sits in front of the opposite-side house without overlapping obstacles', () => {
  const roadEdge = flurstrasseRoadWidth / 2;
  assert.ok(flurstrasseParkedCar.x < -roadEdge);
  assert.ok(flurstrasseParkedCar.x + flurstrasseParkedCar.w / 2 < -roadEdge + .02);
  for (const obstacle of flurstrasseObstacles) {
    if (obstacle === flurstrasseParkedCar) continue;
    const separated = Math.abs(flurstrasseParkedCar.x - obstacle.x) >= (flurstrasseParkedCar.w + obstacle.w) / 2
      || Math.abs(flurstrasseParkedCar.z - obstacle.z) >= (flurstrasseParkedCar.d + obstacle.d) / 2;
    assert.ok(separated, 'parked car overlaps another scene obstacle');
  }
});

test('the Ducati approach is reachable and stays outside the motorcycle footprint', () => {
  const navigation = makeNavigation(flurstrasseBounds, flurstrasseObstacles);
  const action = flurstrasseActions.find(({ id }) => id === 'motorcycle');
  assert.ok(action);
  assert.ok(flurstrasseObstacles.includes(flurstrasseMotorcycle));
  assert.ok(Math.hypot(action.x - flurstrasseMotorcycle.x, action.z - flurstrasseMotorcycle.z) < action.reach);
  const route = navigation.route(flurstrasseSpawn, action);
  assert.ok(route.length > 0);
  near(route.at(-1).x, action.x);
  near(route.at(-1).z, action.z);
});

test('Flurstraße movement stops at houses and click routes go around them', () => {
  const navigation = makeNavigation(flurstrasseBounds, flurstrasseObstacles);
  const stopped = navigation.slide({ x: 3.5, z: 0 }, { x: 12, z: 0 }, {});
  assert.ok(stopped.x < 4.36);
  assert.equal(stopped.z, 0);

  const start = { x: 0, z: 0 }, destination = { x: 12, z: 0 };
  const route = navigation.route(start, destination);
  assert.ok(route.length > 1);
  assert.deepEqual(route.at(-1), destination);
  let previous = start;
  for (const waypoint of route) {
    const reached = navigation.slide(previous, waypoint, {});
    near(reached.x, waypoint.x);
    near(reached.z, waypoint.z);
    previous = waypoint;
  }
});
