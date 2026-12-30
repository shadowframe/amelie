import * as THREE from 'three';
import { makeDucatiDesertX } from './ducati-desert-x.js';

export const flurstrasseBounds = { minX: -15.5, maxX: 15.5, minZ: -12, maxZ: 12 };
export const flurstrasseSpawn = { x: 0, z: 0 };
export const flurstrasseTheme = {
  id: 'flurstrasse', sky: '#b7c9d1', fog: '#b7c9d1', sun: '#fff0d2', sunPower: 1.9,
  ambient: '#dce7df', groundLight: '#687366', magic: '#e7e1ac',
};

const streetHouses = [
  { x: -7.45, z: -6.15, wall: '#d8c7ac', roof: '#81533f', door: '#60766c', trim: '#e9dfcd' },
  { x: -7.45, z: -.15, wall: '#c9d2c6', roof: '#705043', door: '#789084', trim: '#e5e1d3' },
  { x: 7.35, z: 9.15, wall: '#d8d2c3', roof: '#914f42', door: '#536d70', trim: '#eee6d5' },
  {
    x: 7.35, z: -.15, width: 5.8, depth: 5.4, wallHeight: 4.05, lowerHeight: 1.18,
    wall: '#dc8d67', lowerColor: '#737a7a', roof: '#5b6262', trim: '#e8ded0', door: '#536d70',
    flatRoof: true, number: 11, windowRows: [2.15, 3.45], windowOffsets: [-1.55, 1.55],
  },
];
const streetGarage = { x: 6.20, z: -5.85, width: 3.70, depth: 6.00 };
export const flurstrasseRoadWidth = 4.65;
export const flurstrasseParkedCar = { x: -3.30, z: -6.15, w: 1.92, d: 3.75 };
export const flurstrasseMotorcycle = { x: -3.05, z: -1.40, w: 1.00, d: 2.40 };
export const flurstrasseMotorcycleAction = { id: 'motorcycle', x: -1.90, z: -1.40, reach: 1.55 };
export const flurstrasseActions = [
  { id: 'garage', x: 3.15, z: streetGarage.z + 1.45, reach: 1.6 },
  flurstrasseMotorcycleAction,
];
export const flurstrasseObstacles = [
  ...streetHouses.map(({ x, z, width = 4.8, depth = 4.4 }) => ({ x, z, w: width + .18, d: depth + .18 })),
  { x: streetGarage.x, z: streetGarage.z, w: streetGarage.width + .20, d: streetGarage.depth + .24 },
  flurstrasseParkedCar,
  flurstrasseMotorcycle,
];

export function makeFlurstrasse() {
  const root = new THREE.Group();
  root.name = "Flurstraße 11 · Zirndorf";
  const cube = new THREE.BoxGeometry();
  const pose = new THREE.Object3D();
  const batches = { ground: [], solid: [], trim: [], glow: [] };
  const resources = [];
  const garageSlats = [];
  let disposed = false;
  let garageOpen = false;
  let garageProgress = 0;
  let previousTime = null;

  function box(x, y, z, w, h, d, color, kind = 'solid', yaw = 0, pitch = 0, roll = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(pitch, yaw, roll);
    pose.updateMatrix();
    batches[kind].push([pose.matrix.clone(), color]);
  }

  function textPlate(text, width, height, x, y, z, yaw, background, foreground) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    context.fillStyle = background;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = foreground;
    context.font = `700 ${text.length > 4 ? 62 : 84}px sans-serif`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, canvas.width / 2, canvas.height / 2 + 1, canvas.width - 24);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide, toneMapped: false });
    const geometry = new THREE.PlaneGeometry(width, height);
    const plate = new THREE.Mesh(geometry, material);
    plate.position.set(x, y, z);
    plate.rotation.y = yaw;
    plate.castShadow = true;
    root.add(plate);
    resources.push(texture, material, geometry);
  }

  function house(plan) {
    const {
      x, z, width = 4.8, depth = 4.4, wallHeight = 3, roofRise = 1.35,
      wall, roof, trim = '#e7dfd0', door = '#56706b', number,
      lowerColor, lowerHeight = 1.12, flatRoof = false,
      windowRows = [2.02], windowOffsets = [-1.34, 1.34],
    } = plan;
    const base = .02;
    const eave = base + wallHeight;
    const face = x > 0 ? -1 : 1;
    const frontX = x + face * (width / 2 + .055);

    box(x, .16, z, width + .18, .28, depth + .18, '#8a8375', 'trim');
    if (lowerColor) {
      const lower = Math.min(lowerHeight, wallHeight - .30);
      box(x, base + lower / 2, z, width, lower, depth, lowerColor, 'solid');
      box(x, base + lower + (wallHeight - lower) / 2, z, width, wallHeight - lower, depth, wall, 'solid');
    } else {
      box(x, base + wallHeight / 2, z, width, wallHeight, depth, wall, 'solid');
    }

    if (flatRoof) {
      box(x, eave + .10, z, width + .28, .20, depth + .28, roof, 'solid');
      box(x, eave + .23, z, width + .12, .08, depth + .12, trim, 'trim');
    } else {
      const halfWidth = width / 2;
      const roofRun = Math.hypot(halfWidth, roofRise);
      const pitch = Math.atan2(roofRise, halfWidth);
      box(x - halfWidth / 2, eave + roofRise / 2, z, roofRun, .18, depth + .38, roof, 'solid', 0, 0, pitch);
      box(x + halfWidth / 2, eave + roofRise / 2, z, roofRun, .18, depth + .38, roof, 'solid', 0, 0, -pitch);
      box(x, eave + roofRise + .04, z, .24, .18, depth + .45, roof, 'trim');

      for (const end of [-1, 1]) {
        const shape = new THREE.Shape();
        shape.moveTo(-width / 2, 0);
        shape.lineTo(0, roofRise);
        shape.lineTo(width / 2, 0);
        shape.closePath();
        const geometry = new THREE.ShapeGeometry(shape);
        const material = new THREE.MeshStandardMaterial({ color: wall, roughness: .86, side: THREE.DoubleSide });
        const gable = new THREE.Mesh(geometry, material);
        gable.position.set(x, eave, z + end * (depth / 2 + .025));
        if (end < 0) gable.rotation.y = Math.PI;
        gable.castShadow = true;
        gable.receiveShadow = true;
        root.add(gable);
        resources.push(geometry, material);
      }

      const chimneyX = x + Math.sign(x) * width * .26;
      box(chimneyX, eave + roofRise * .66, z - depth * .23, .42, .86, .48, trim, 'trim');
      box(chimneyX, eave + roofRise * .66 + .43, z - depth * .23, .52, .12, .56, roof, 'solid');
    }

    const doorZ = z + .10;
    box(frontX, 1.22, doorZ, .12, 1.94, .94, trim, 'trim');
    box(frontX + face * .075, 1.22, doorZ, .055, 1.72, .72, door, 'solid');
    box(frontX + face * .11, 1.15, doorZ - .24, .05, .11, .05, '#c9a667', 'glow');
    if (!flatRoof) {
      box(frontX + face * .36, 2.34, doorZ, .88, .14, 1.25, roof, 'solid');
      box(frontX + face * .69, 1.20, doorZ - .48, .075, 1.92, .075, trim, 'trim');
      box(frontX + face * .69, 1.20, doorZ + .48, .075, 1.92, .075, trim, 'trim');
      box(frontX + face * .18, .20, doorZ, .58, .30, 1.15, '#aaa398', 'trim');
    }

    for (const rowY of windowRows) for (const offset of windowOffsets) {
      const windowZ = z + offset;
      box(frontX, rowY, windowZ, .11, 1.12, .94, trim, 'trim');
      box(frontX + face * .075, rowY, windowZ, .055, .88, .70, '#789a9b', 'glow');
      box(frontX + face * .11, rowY, windowZ, .055, .83, .055, '#eee8dc', 'trim');
      box(frontX + face * .11, rowY, windowZ, .055, .055, .66, '#eee8dc', 'trim');
      box(frontX + face * .12, rowY - .59, windowZ, .14, .09, 1.06, trim, 'trim');
    }

    if (number) {
      const plaqueZ = doorZ - 1.0;
      textPlate(String(number), .48, .28, frontX + face * .14, 2.48, plaqueZ, face * Math.PI / 2, '#eee5d3', '#27312d');
    }
    if (!flatRoof) for (const offset of [-1.8, 1.8]) {
      box(frontX + face * .42, .62, z + offset, .72, .66, .82, offset < 0 ? '#6e8a60' : '#81976b', 'solid');
    }
  }

  function garage() {
    const { x, z, width, depth } = streetGarage;
    const frontX = x - width / 2;
    const endZ = depth / 2;
    const firstDoorZ = z - 1.45;
    const secondDoorZ = z + 1.45;
    const doorWidth = 2.44;
    const doorHeight = 2.20;

    box(x, .05, z, width, .12, depth, '#7f8581', 'ground');
    box(x + width / 2 - .12, 1.39, z, .24, 2.66, depth, '#8c9694', 'solid');
    for (const end of [-1, 1]) box(x, 1.39, z + end * (endZ - .10), width, 2.66, .20, '#b8b9b1', 'solid');
    box(x, 2.83, z, width + .20, .20, depth + .24, '#626867', 'solid');
    box(frontX, 2.58, z, .18, .34, depth - .16, '#d98b65', 'solid');
    for (const zPost of [z - endZ + .13, z, z + endZ - .13]) {
      box(frontX, 1.39, zPost, .22, 2.64, .24, '#b9b8ad', 'trim');
      box(frontX - .035, .39, zPost, .08, .66, .24, '#6d7575', 'solid');
    }

    // First bay stays shut; the active second bay opens onto a recessed interior.
    box(frontX + .18, 1.25, firstDoorZ, .10, 2.20, doorWidth, '#474c4f', 'solid');
    for (let row = 0; row < 6; row++) {
      box(frontX + .115, .34 + row * .36, firstDoorZ, .035, .035, doorWidth - .08, '#74797a', 'trim');
    }
    box(x + width / 2 - .31, 1.25, secondDoorZ, .10, 2.20, doorWidth, '#424746', 'solid');
    box(x + width / 2 - .52, 1.18, secondDoorZ + .50, .56, 1.46, .72, '#76624b', 'trim');
    box(x + width / 2 - .50, 1.95, secondDoorZ + .50, .58, .10, .76, '#b08e68', 'trim');
    box(x + width / 2 - .50, .94, secondDoorZ + .50, .58, .10, .76, '#b08e68', 'trim');
    box(x + width / 2 - .56, .42, secondDoorZ - .62, .64, .68, .62, '#b58b5e', 'solid');
    box(x + width / 2 - .48, .92, secondDoorZ - .55, .52, .34, .54, '#d3b17a', 'solid');

    const slatHeight = doorHeight / 6;
    const slatGeometry = new THREE.BoxGeometry(.12, slatHeight - .025, doorWidth);
    const seamGeometry = new THREE.BoxGeometry(.025, .025, doorWidth - .04);
    const slatMaterial = new THREE.MeshStandardMaterial({ color: '#f0ad78', roughness: .76 });
    const seamMaterial = new THREE.MeshStandardMaterial({ color: '#c98153', roughness: .82 });
    const rollerGeometry = new THREE.CylinderGeometry(.11, .11, doorWidth + .12, 8);
    const rollerMaterial = new THREE.MeshStandardMaterial({ color: '#915b3f', roughness: .76 });
    resources.push(slatGeometry, seamGeometry, slatMaterial, seamMaterial, rollerGeometry, rollerMaterial);
    const roller = new THREE.Mesh(rollerGeometry, rollerMaterial);
    roller.rotation.x = Math.PI / 2;
    roller.position.set(frontX - .20, 2.43, secondDoorZ);
    roller.castShadow = true;
    root.add(roller);
    for (let index = 0; index < 6; index++) {
      const slat = new THREE.Group();
      const panel = new THREE.Mesh(slatGeometry, slatMaterial);
      panel.castShadow = true;
      panel.receiveShadow = true;
      slat.add(panel);
      const seam = new THREE.Mesh(seamGeometry, seamMaterial);
      seam.position.set(-.067, -slatHeight / 2 + .015, 0);
      slat.add(seam);
      slat.position.set(frontX - .10, .12 + (index + .5) * slatHeight, secondDoorZ);
      root.add(slat);
      garageSlats.push({ slat, closedY: slat.position.y, openY: 2.38 + index * .035 });
    }
  }

  function balcony() {
    const house = streetHouses[3];
    const wallZ = house.z - house.depth / 2;
    const centerX = streetGarage.x;
    const width = 2.65, depth = 1.55;
    const centerZ = wallZ - .75;
    const outerZ = centerZ - depth / 2;

    box(centerX, 3.10, centerZ, width, .18, depth, '#c5b9a5', 'trim');
    box(centerX, 3.94, outerZ, width, .08, .08, '#596562', 'trim');
    for (const offset of [-1.22, -.61, 0, .61, 1.22]) {
      box(centerX + offset, 3.58, outerZ, .07, .78, .07, '#66716d', 'trim');
    }
    for (const side of [-1, 1]) {
      const railX = centerX + side * width / 2;
      box(railX, 3.94, centerZ, .08, .08, depth, '#596562', 'trim');
      for (const along of [.35, .82, 1.28]) {
        box(railX, 3.58, wallZ - along, .07, .78, .07, '#66716d', 'trim');
      }
    }

    box(centerX, 3.59, wallZ - .02, 1.28, .96, .14, house.trim, 'trim');
    box(centerX, 3.59, wallZ - .105, 1.02, .72, .04, '#789a9b', 'glow');
    box(centerX, 3.59, wallZ - .13, .06, .72, .04, house.trim, 'trim');
  }

  // A short residential stretch: the wide street, two sidewalks and its small junction.
  box(0, -.25, 0, 40, .40, 32, '#849674', 'ground');
  box(0, -.015, 0, flurstrasseRoadWidth, .11, 27.5, '#55585a', 'ground');
  box(0, -.015, -10.0, 36, .11, 4.25, '#55585a', 'ground');
  for (const side of [-1, 1]) {
    box(side * 2.42, .025, 0, .20, .18, 27.5, '#858984', 'trim');
    box(side * 3.05, .035, 0, 1.04, .16, 27.5, '#b5b2a8', 'ground');
    box(side * 2.42, .025, -10, .20, .18, 4.25, '#858984', 'trim');
    box(side * 3.05, .035, -10, 1.04, .16, 4.25, '#b5b2a8', 'ground');
  }
  for (const roadZ of [-5.2, -2.4, .4, 3.2, 6.0, 8.8]) box(0, .048, roadZ, .10, .018, .95, '#dedbd1', 'trim');
  for (let x = -1.72; x <= 1.73; x += .58) box(x, .052, -7.62, .38, .018, .48, '#e2ded3', 'trim');

  // Five homes and one pocket green, arranged like the residential blocks around Flurstraße.
  for (const plan of streetHouses) house(plan);
  balcony();
  garage();

  // A short apron connects the northern garage to the sidewalk; the parked car stays on the street.
  const frontX = streetGarage.x - streetGarage.width / 2;
  box(frontX - .39, .004, streetGarage.z, .78, .07, streetGarage.depth, '#a9a79e', 'ground');
  box(frontX - .39, .05, streetGarage.z, .66, .035, streetGarage.depth - .16, '#c0bbb0', 'trim');
  box(flurstrasseParkedCar.x, .59, flurstrasseParkedCar.z, 1.88, .63, 3.62, '#647f86', 'solid');
  box(flurstrasseParkedCar.x, .96, flurstrasseParkedCar.z + .05, 1.48, .58, 1.92, '#586d72', 'solid');
  box(flurstrasseParkedCar.x, .98, flurstrasseParkedCar.z + .05, 1.32, .39, 1.65, '#9ab6b6', 'glow');
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    box(flurstrasseParkedCar.x + side * .84, .30, flurstrasseParkedCar.z + end * 1.12, .24, .40, .55, '#282b2b', 'solid');
  }
  for (const end of [-1, 1]) box(flurstrasseParkedCar.x, .58, flurstrasseParkedCar.z + end * 1.82, .42, .20, .11, end < 0 ? '#e9d49b' : '#b95d4d', 'glow');

  const motorcycle = makeDucatiDesertX();
  motorcycle.root.position.set(flurstrasseMotorcycle.x, 0, flurstrasseMotorcycle.z);
  root.add(motorcycle.root);
  const motorcycleSeat = {
    x: flurstrasseMotorcycle.x + motorcycle.riderPose.x,
    y: motorcycle.riderPose.y,
    z: flurstrasseMotorcycle.z + motorcycle.riderPose.z,
    angle: motorcycle.riderPose.angle,
  };

  for (let z = -3.35; z <= -1.25; z += .38) {
    box(4.0, .40, z, .11, .70, .11, '#8a6548', 'trim');
    box(4.0, .74, z, .11, .08, .11, '#d7c7a9', 'trim');
  }
  box(4.0, .68, -2.30, .11, .10, 1.95, '#8a6548', 'trim');
  box(4.0, .52, -.10, .12, .98, .12, '#7b573d', 'trim');
  box(4.0, 1.06, -.10, .52, .42, .40, '#d0b779', 'solid');
  box(4.0, 1.10, -.10, .54, .08, .42, '#665644', 'trim');

  // A small planted edge and bench echo the green spaces beside the nearby streets.
  box(-8.85, -.004, 6.0, 8.15, .07, 8.4, '#91a47a', 'ground');
  box(-5.25, .01, 6.0, 1.05, .08, 5.9, '#b7af9f', 'ground');
  function tree(x, z, scale, leaves) {
    box(x, .82 * scale, z, .28 * scale, 1.64 * scale, .30 * scale, '#76563b', 'solid');
    box(x, 1.68 * scale, z, 1.55 * scale, .68 * scale, 1.36 * scale, '#55734f', 'solid');
    box(x - .43 * scale, 1.95 * scale, z + .04 * scale, .98 * scale, .69 * scale, 1.02 * scale, leaves, 'solid');
    box(x + .43 * scale, 1.98 * scale, z - .02 * scale, 1.03 * scale, .69 * scale, 1.05 * scale, leaves, 'solid');
    box(x, 2.32 * scale, z, 1.18 * scale, .69 * scale, 1.14 * scale, leaves, 'solid');
    box(x - .12 * scale, 2.67 * scale, z + .08 * scale, .65 * scale, .43 * scale, .68 * scale, '#9ab27c', 'solid');
  }
  tree(-10.8, 3.3, 1.03, '#78966b');
  tree(-8.6, 8.7, .92, '#6f8b64');
  tree(-5.45, 8.1, .78, '#86a173');
  tree(-10.2, -2.5, .78, '#79946a');
  for (const [x, z] of [[-9.6, 5.6], [-7.5, 3.5], [-6.0, 7.2], [-9.0, 9.4]]) {
    box(x, .42, z, .92, .60, .76, '#708c63', 'solid');
    box(x + .11, .72, z - .03, .48, .28, .44, '#91aa75', 'solid');
  }
  box(-4.75, .38, 5.9, .10, .64, 3.3, '#896947', 'trim');
  for (let z = 4.25; z <= 7.55; z += .38) box(-4.75, .38, z, .13, .72, .13, '#98734f', 'trim');
  box(-8.55, .51, 5.95, 1.65, .16, .48, '#805a3d', 'trim');
  box(-8.55, .89, 5.75, 1.65, .13, .12, '#805a3d', 'trim');
  for (const side of [-1, 1]) box(-8.55 + side * .62, .35, 5.95, .12, .58, .14, '#604a37', 'trim');

  function lamp(x, z) {
    box(x, 1.28, z, .10, 2.56, .10, '#56605c', 'trim');
    box(x, 2.62, z, .48, .13, .34, '#56605c', 'trim');
    box(x, 2.51, z, .30, .10, .23, '#f3dfaa', 'glow');
  }
  lamp(-3.72, -4.0);
  lamp(3.72, 3.9);
  lamp(-3.72, 8.2);

  box(-3.40, 1.15, -7.60, .09, 2.30, .09, '#6d756d', 'trim');
  box(-3.40, 2.36, -7.60, 2.04, .48, .13, '#47685b', 'solid');
  textPlate('Flurstraße', 1.90, .38, -3.40, 2.36, -7.52, 0, '#47685b', '#f4eedf');

  const materials = {
    ground: new THREE.MeshStandardMaterial({ roughness: .98 }),
    solid: new THREE.MeshStandardMaterial({ roughness: .86 }),
    trim: new THREE.MeshStandardMaterial({ roughness: .74 }),
    glow: new THREE.MeshBasicMaterial(),
  };
  const meshes = [];
  for (const [kind, items] of Object.entries(batches)) {
    if (!items.length) continue;
    const batch = new THREE.InstancedMesh(cube, materials[kind], items.length);
    for (let index = 0; index < items.length; index++) {
      batch.setMatrixAt(index, items[index][0]);
      batch.setColorAt(index, new THREE.Color(items[index][1]));
    }
    batch.castShadow = kind === 'solid' || kind === 'trim';
    batch.receiveShadow = kind !== 'glow';
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    root.add(batch);
    meshes.push(batch);
  }

  function animate(time) {
    const target = garageOpen ? 1 : 0;
    if (time === 0) {
      garageProgress = target;
    } else {
      const dt = previousTime === null ? 1 / 60 : Math.min(.1, Math.max(0, time - previousTime));
      previousTime = time;
      garageProgress += (target - garageProgress) * (1 - Math.exp(-8 * dt));
    }
    const eased = garageProgress * garageProgress * (3 - 2 * garageProgress);
    for (const { slat, closedY, openY } of garageSlats) slat.position.y = THREE.MathUtils.lerp(closedY, openY, eased);
  }

  function toggleGarage() {
    garageOpen = !garageOpen;
    return garageOpen;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const mesh of meshes) mesh.dispose();
    for (const resource of resources) resource.dispose();
    for (const material of Object.values(materials)) material.dispose();
    motorcycle.dispose();
    cube.dispose();
    root.clear();
  }

  return { root, animate, toggleGarage, motorcycleSeat, dispose };
}
