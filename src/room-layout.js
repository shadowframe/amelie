export const roomBounds = { minX: -6.02, maxX: 6.55, minZ: -5.68, maxZ: 6.52 };
export const roomSpawn = { x: .65, z: 2.48 };
export const aquariumPoint = { x: -2.28, z: -4.16, reach: 1.26 };

export const roomPlan = {
  partitionX: -3.67, partitionEnd: -.51, hallEnd: -2.76,
  nookX: 3.98, nicheEnd: -2.52, screenX: 3.24, kitchenStart: 1.54,
};
export const projectorMount = { x: -3.30, y: 2.84, z: -1.55 };
export const projectionScreen = { x: 3.089, y: 1.70, z: -.465 };
export const storySensor = { x: 2.95, y: 1.65, z: -5.48, approach: { x: 2.3, z: -4.7, reach: 1.1 } };
export const storyLaptop = { x: 2.95, y: 1.18, z: 3.43, approach: { x: 1.84, z: 3.43, reach: 1.25 } };
export const storyDock = { x: -.84, y: .85, z: -2.25, approach: { x: .32, z: -2.25, reach: 1.3 } };
export const storyDoor = { x: -4.87, y: 1.20, z: -2.64, approach: { x: -4.87, z: -2.10, reach: .85 } };
const { minX: left, maxX: right, minZ: back, maxZ: front } = roomBounds;
const { partitionX, partitionEnd, hallEnd, nookX, nicheEnd, screenX, kitchenStart } = roomPlan;
export const floorBands = [
  { x0: partitionX, x1: nookX, z0: back, z1: hallEnd },
  { x0: left, x1: nookX, z0: hallEnd, z1: nicheEnd },
  { x0: left, x1: screenX, z0: nicheEnd, z1: kitchenStart },
  { x0: left, x1: right, z0: kitchenStart, z1: front },
];

// Centers and complete ground footprints, shared by models and navigation.
export const furniture = {
  sofa: { x: -2.81, z: -1.55, w: 1.60, d: 4.38 },
  chaise: { x: -2.06, z: .20, w: 3.10, d: 1.20 },
  table: { x: -.84, z: -1.55, w: 1.07, d: 1.90 },
  aquarium: { x: -2.94, z: -4.98, w: 1.27, d: .78 },
  nookCabinet: { x: 3.42, z: -3.76, w: .74, d: .76 },
  guitar: { x: 3.60, z: -2.95, w: .25, d: .38 },
  speaker: { x: 2.89, z: 1.14, w: .57, d: .50 },
  screenSpeaker: { x: 2.25, z: -2.98, w: .57, d: .50 },
  kitchen: { x: 5.87, z: 4.18, w: 1.26, d: 3.92 },
  kitchenSide: { x: 4.58, z: 2.06, w: 1.82, d: .96 },
  island: { x: 2.95, z: 4.22, w: 1.42, d: 2.53 },
  plantShelf: { x: -5.63, z: 1.38, w: .62, d: 1.01 },
  planter: { x: 2.98, z: -3.00, w: .69, d: .58 },
};

export const tabletopGameBoy = {
  x: furniture.table.x + .07, y: .559, z: furniture.table.z + .23,
  approach: { x: furniture.table.x + furniture.table.w / 2 + .63, z: furniture.table.z + .23, reach: .95 },
};

function footprint(x0, x1, z0, z1) {
  return { x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0 };
}
export const roomObstacles = [
  ...Object.values(furniture),
  footprint(left, partitionX, back, hallEnd),
  footprint(nookX, right, back, kitchenStart),
  footprint(screenX, nookX, nicheEnd, kitchenStart),
  footprint(partitionX - .09, partitionX + .09, hallEnd, partitionEnd),
];

export const roomTheme = {
  id: 'room', sky: '#78869c', sun: '#c4cee7', sunPower: 1.05,
  ambient: '#c3cbd6', groundLight: '#514e59', magic: '#a4e7df',
};
