import assert from 'node:assert/strict';
import test from 'node:test';
import { makeNavigation } from '../src/navigation.js';
import { furniture, roomBounds, roomSpawn } from '../src/room-layout.js';

const radius = .28;
const footprints = Object.entries(furniture);
const navigation = makeNavigation(roomBounds, Object.values(furniture));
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
  for (const [name, box] of footprints) {
    assert.ok(x <= west(box) || x >= east(box) || z <= north(box) || z >= south(box), `inside ${name} at ${x}, ${z}`);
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

test('routes around the connected table and sectional to the other side', () => {
  const start = { x: -3, z: 2.55 };
  const target = { x: -3.35, z: -2.55 };
  const route = navigation.route(start, target);
  assert.deepEqual(route.at(-1), target);
  assert.ok(route.some(point => point.x >= east(furniture.table)));
  clearsRoute(start, route);
});

test('snaps furniture clicks to the nearest exposed side, including at the wall', () => {
  const tableClick = { x: -2.34, z: furniture.table.z };
  const tableStart = { x: -.4, z: tableClick.z };
  const tableRoute = navigation.route(tableStart, tableClick);
  near(tableRoute.at(-1).x, east(furniture.table));
  near(tableRoute.at(-1).z, tableClick.z);
  clearsRoute(tableStart, tableRoute);

  const overlapRoute = navigation.route(roomSpawn, { x: -2.0, z: .88 });
  near(overlapRoute.at(-1).x, east(furniture.chaise));
  near(overlapRoute.at(-1).z, south(furniture.table));
  clearsRoute(roomSpawn, overlapRoute);

  const aquariumRoute = navigation.route(roomSpawn, { x: furniture.aquarium.x, z: roomBounds.minZ });
  near(aquariumRoute.at(-1).x, furniture.aquarium.x);
  near(aquariumRoute.at(-1).z, south(furniture.aquarium));
  clearsRoute(roomSpawn, aquariumRoute);
});

test('clamps a click beyond the room and routes clear of wall-bound furniture', () => {
  const target = { x: 100, z: furniture.plantShelf.z };
  const route = navigation.route(roomSpawn, target);
  const destination = route.at(-1);
  near(destination.x, roomBounds.maxX - radius);
  near(Math.abs(destination.z - target.z), furniture.plantShelf.d / 2 + radius);
  clearsRoute(roomSpawn, route);
  assert.deepEqual(navigation.route(destination, destination), []);
});

test('sweeps cardinal keyboard movement without tunneling, even when output aliases target', () => {
  const start = { x: -.8, z: furniture.table.z };
  for (const x of [-2.2, -20]) {
    const target = { x, z: start.z };
    navigation.slide(start, target, target);
    near(target.x, east(furniture.table));
    assert.equal(target.z, start.z);
    clear(target);
    navigation.slide(target, { x, z: start.z }, target);
    near(target.x, east(furniture.table));
    assert.equal(target.z, start.z);
  }
  const approach = { x: furniture.table.x, z: -2.5 };
  navigation.slide(approach, { x: approach.x, z: 3 }, approach);
  assert.equal(approach.x, furniture.table.x);
  near(approach.z, north(furniture.table));
  clear(approach);
});

test('keeps tangential keyboard movement and sweeps it against the next obstacle', () => {
  const start = { x: -.8, z: .5 };
  const target = { x: -2, z: -1 };
  const out = navigation.slide(start, target, {});
  near(out.x, east(furniture.table));
  assert.equal(out.z, target.z);
  clear(out);

  navigation.slide(start, { x: -12, z: -15 }, out);
  near(out.x, east(furniture.table));
  near(out.z, south(furniture.console));
  clear(out);

  navigation.slide(roomSpawn, { x: 3, z: 20 }, out);
  assert.equal(out.x, 3);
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
