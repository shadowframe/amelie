export const roomBounds = { minX: -6.26, maxX: 6.26, minZ: -4.98, maxZ: 4.86 };
export const roomSpawn = { x: .70, z: 2.67 };
export const aquariumPoint = { x: -3.74, z: -3.50, reach: 1.34 };

// Centers and complete ground footprints, shared by models and navigation.
export const furniture = {
  sofa: { x: -4.80, z: -.05, w: 1.55, d: 4.15 },
  chaise: { x: -3.76, z: 1.52, w: 3.18, d: 1.03 },
  table: { x: -2.44, z: -.28, w: 1.12, d: 1.98 },
  aquarium: { x: -3.74, z: -4.53, w: 2.08, d: 1.04 },
  console: { x: -.53, z: -4.84, w: 2.92, d: .74 },
  kitchen: { x: 4.48, z: -4.59, w: 3.76, d: 1.29 },
  island: { x: 4.01, z: -.55, w: 2.32, d: 1.41 },
  plantShelf: { x: 5.57, z: 2.71, w: .97, d: .68 },
  planter: { x: -5.60, z: -3.55, w: .63, d: .62 },
};

export const roomTheme = {
  id: 'room', sky: '#c9bbaa', sun: '#ffdab3', sunPower: 1.82,
  ambient: '#e5e2e1', groundLight: '#70605c', magic: '#b5efde',
};
