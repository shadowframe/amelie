import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { furniture, roomBounds } from './room-layout.js';

const wood = ['#805237', '#87573a', '#8e5d3e', '#935e3d', '#996347', '#a16b4b', '#a37051'];
const walnut = '#67432f';
const oak = '#d7ac7d';
const ink = '#292a2b';
const plaster = '#d6c6b5';
const cabinet = '#e5ddd0';
const paper = '#f1eadc';
const softStone = '#d0bfae';
const rail = '#aaa298';
const metal = '#707e7d';
const up = new THREE.Vector3(0, 1, 0);
const tau = Math.PI * 2;

export function makeRoom() {
  const root = new THREE.Group();
  const resources = [];
  const own = (resource) => { resources.push(resource); return resource; };
  const cube = own(new THREE.BoxGeometry());
  const batches = { solid: [], trim: [], soft: [], glow: [] };
  const pose = new THREE.Object3D();
  const axis = new THREE.Vector3();
  const tint = new THREE.Color();
  let seed = 3919;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function box(x, y, z, w, h, d, color, kind = 'solid', yaw = 0, pitch = 0, roll = 0) {
    pose.position.set(x, y, z);
    pose.scale.set(w, h, d);
    pose.rotation.set(pitch, yaw, roll);
    pose.updateMatrix();
    batches[kind].push([pose.matrix.clone(), color]);
  }
  function stem(x, y, z, tx, ty, tz, width, color) {
    axis.set(tx - x, ty - y, tz - z);
    pose.scale.set(width, axis.length(), width);
    pose.position.set((x + tx) / 2, (y + ty) / 2, (z + tz) / 2);
    pose.quaternion.setFromUnitVectors(up, axis.normalize());
    pose.updateMatrix();
    batches.trim.push([pose.matrix.clone(), color]);
  }
  function slab(x0, x1, z0, z1, y, h, color, kind = 'solid') {
    box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, h, z1 - z0, color, kind);
  }

  const left = roomBounds.minX - .18, right = roomBounds.maxX + .18;
  const back = roomBounds.minZ - .34, front = roomBounds.maxZ + .18;
  const wallHeight = 3.87, innerLeft = left + .18, innerBack = back + .18;
  // The cut edges show the thickness and joinery of the floor, not a second wall.
  slab(left + .08, right - .08, back + .05, front - .06, -.32, .16, '#423025');
  slab(left, right, back, front, -.19, .23, '#674331');
  slab(left, right, back, front, -.078, .060, '#4b3226');
  box((left + right) / 2, -.113, front - .006, right - left, .027, .016, '#aa7954', 'trim');
  box(right - .006, -.113, (back + front) / 2, .016, .027, front - back, '#aa7954', 'trim');
  const rows = 33;
  const rowWidth = (front - back) / rows;
  for (let row = 0; row < rows; row++) {
    const z = back + (row + .5) * rowWidth;
    for (let x = left; x < right;) {
      const remaining = right - x;
      if (remaining < .01) break;
      const length = x === left ? .82 + random() * 2.28 : 1.96 + random() * 1.33;
      const w = remaining < length + .48 ? remaining : length;
      const tone = Math.floor(random() * wood.length);
      box(x + w / 2, -.029, z, w - .009, .058, rowWidth - .009, wood[tone]);
      const n = w > 2.4 ? 2 : 1;
      for (let line = 0; line < n; line++) {
        const stroke = w * (.12 + random() * .30);
        const gx = x + stroke / 2 + (w - stroke) * (.13 + random() * .73);
        const gz = z + (random() - .5) * rowWidth * .66;
        box(gx, .0005, gz, stroke, .001, .007 + random() * .009, wood[tone === 0 ? 1 : tone - 1], 'trim');
      }
      x += w;
    }
  }

  slab(left, right, back, innerBack, wallHeight / 2, wallHeight, plaster);
  slab(left, innerLeft, innerBack, front, wallHeight / 2, wallHeight, '#e1d3c4');
  slab(left, right, back, innerBack + .015, wallHeight + .018, .036, '#b8a391');
  slab(left, innerLeft + .015, innerBack + .015, front, wallHeight + .018, .036, '#b8a391');
  box(0, .076, innerBack + .023, right - left - .31, .152, .046, '#ac8c75');
  box(innerLeft + .021, .076, .01, .042, .152, 10.02, '#ae907c');
  box(0, .153, innerBack + .035, right - left - .33, .023, .034, '#d7bda4', 'trim');
  box(innerLeft + .033, .153, .01, .034, .023, 10.02, '#d7bda4', 'trim');

  // Daylight window: pale glazing behind folded curtain panels on the side wall.
  const windowZ = -1.52, windowY = 2.10;
  box(innerLeft + .018, windowY, windowZ, .04, 2.47, 4.28, '#a18f82');
  box(innerLeft + .042, windowY, windowZ, .030, 2.34, 4.13, paper);
  box(innerLeft + .064, windowY, windowZ, .019, 2.19, 3.98, '#b9d1cf', 'glow');
  box(innerLeft + .075, windowY + .61, windowZ, .013, .91, 3.98, '#cce0d9', 'glow');
  box(innerLeft + .086, windowY - .86, windowZ, .021, .40, 3.98, '#d5ddd1', 'glow');
  for (const z of [-3.48, -2.15, -.88, .44]) box(innerLeft + .082, windowY, z, .045, 2.23, .052, paper);
  box(innerLeft + .084, windowY + .09, windowZ, .047, .056, 4.03, paper);
  for (const y of [1.01, 3.19]) box(innerLeft + .092, y, windowZ, .058, .071, 4.09, paper);
  box(innerLeft + .135, .905, windowZ, .27, .075, 4.41, '#f3e8d8');
  box(innerLeft + .17, 3.51, windowZ, .082, .062, 4.75, '#5e5045');
  for (const side of [-1, 1]) {
    box(innerLeft + .173, 3.51, windowZ + side * 2.38, .11, .10, .09, walnut);
    for (let fold = 0; fold < 8; fold++) {
      const z = windowZ + side * (1.45 + fold * .116);
      const h = 2.83 + Math.sin(fold * .84) * .046;
      const x = innerLeft + .161 + (fold % 2) * .059 + fold * .005;
      box(x, 3.46 - h / 2, z, .14, h, .126, fold % 2 ? '#f3eee6' : '#dbd6d1', 'soft');
      box(innerLeft + .176, 3.49, z, .052, .078, .038, '#bfb0a3', 'trim');
    }
  }

  // A blank, matte projection surface stands away from the slat panel.
  const screenX = -.46;
  box(screenX, 1.98, innerBack + .028, 4.35, 3.75, .057, '#433229');
  const slatColors = [walnut, '#85583b', '#9d6a48', '#73503b', '#8f5e40'];
  for (let i = 0; i < 38; i++) {
    box(screenX + (i - 18.5) * .112, 1.98, innerBack + .073, .082, 3.75, .071, slatColors[i % slatColors.length]);
  }
  box(screenX, 3.658, innerBack + .124, 3.98, .10, .107, '#47372e');
  box(screenX, 2.55, innerBack + .125, 3.77, 2.12, .047, '#c2ae94');
  box(screenX, 2.55, innerBack + .154, 3.70, 2.055, .018, '#f5ead6', 'glow');
  box(screenX, 1.487, innerBack + .157, 3.84, .048, .052, '#756657');
  const console = furniture.console;
  box(console.x, .137, console.z, console.w - .22, .25, console.d - .17, '#332c2a');
  box(console.x, .36, console.z - .006, console.w - .03, .44, console.d - .035, '#4a3c35');
  box(console.x, .605, console.z, console.w, .075, console.d, '#8e6245');
  for (let i = -1; i <= 1; i++) {
    box(console.x + i * .948, .37, console.z + .355, .922, .407, .026, i ? '#72513c' : '#513c32');
    box(console.x + i * .948, .506, console.z + .372, .228, .022, .013, '#aa8466', 'trim');
  }
  box(console.x, .704, console.z + .045, 1.22, .119, .216, ink, 'soft');
  box(console.x, .704, console.z + .156, 1.13, .064, .010, '#3f403e', 'trim');

  // Living area: low woven rug, offset sectional, and a thin oak slab on steel legs.
  box(-3.71, .012, .15, 4.16, .025, 4.65, '#b4a48f');
  box(-3.71, .027, .15, 4.03, .013, 4.52, '#d3c2a9', 'trim');
  box(-3.71, .035, .15, 3.73, .010, 4.22, '#c8b7a0', 'trim');
  for (const s of [-1, 1]) {
    for (const offset of [1.91, 1.96]) box(-3.71 + s * offset, .037, .15, .017, .007, 4.49, '#e0cfb7', 'trim');
    for (const offset of [2.15, 2.20]) box(-3.71, .037, .15 + s * offset, 4, .007, .017, '#e0cfb7', 'trim');
    for (let i = 0; i < 44; i++) box(-5.65 + i * .09, .013, .15 + s * 2.36, .019, .013, .11, '#bca88d', 'trim');
  }
  for (let i = 0; i < 15; i++) {
    box(-2.01, .041, -1.77 + i * .271, .113, .005, .012, '#d4c2aa', 'trim');
  }
  const { sofa, chaise, table } = furniture;
  const couchEdge = sofa.x + sofa.w / 2;
  const chaiseEdge = chaise.x + chaise.w / 2;
  function sofaBase(x, z, w, d) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      box(x + sx * (w / 2 - .14), .121, z + sz * (d / 2 - .13), .13, .19, .13, '#423b37');
    }
    box(x, .294, z, w, .29, d, '#67686d', 'soft');
    box(x, .438, z, w - .024, .061, d - .027, '#5f6065', 'soft');
  }
  sofaBase(sofa.x, sofa.z, sofa.w, sofa.d);
  sofaBase((couchEdge + chaiseEdge) / 2, chaise.z, chaiseEdge - couchEdge, chaise.d);
  box(sofa.x - .62, .754, sofa.z, .311, 1.008, sofa.d - .028, '#676a72', 'soft');
  box(sofa.x + .028, .63, sofa.z - 1.937, 1.48, .625, .247, '#74767d', 'soft');
  box(sofa.x - .213, .59, chaise.z + .412, 1.07, .536, .19, '#70737a', 'soft');
  for (let i = 0; i < 3; i++) {
    const z = sofa.z - 1.298 + i * .913;
    box(sofa.x + .146, .556, z, 1.228, .234, .892, i % 2 ? '#84868a' : '#8a8b8e', 'soft');
    box(sofa.x + .723, .562, z, .02, .014, .77, '#959497', 'trim');
    box(sofa.x - .431, .937, z, .337, .585, .884, i % 2 ? '#818286' : '#898a8d', 'soft', 0, 0, .184);
  }
  box((sofa.x - .413 + chaiseEdge) / 2, .558, chaise.z - .013, chaiseEdge - sofa.x + .386, .237, chaise.d - .072, '#83858a', 'soft');
  box(sofa.x - .441, .943, chaise.z - .009, .336, .593, .915, '#898a8c', 'soft', 0, 0, .166);
  box(-4.937, .883, -1.52, .230, .422, .406, '#d7b99b', 'soft', -.122, -.214, .244);
  box(-4.922, .855, 1.40, .245, .385, .410, '#acabad', 'soft', .047, .194, .258);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(table.x + sx * .438, .256, table.z + sz * .853, .043, .445, .046, ink);
  }
  for (const sx of [-1, 1]) box(table.x + sx * .438, .459, table.z, .044, .049, 1.76, ink);
  box(table.x, .514, table.z, table.w, .090, table.d, oak, 'soft');
  box(table.x, .482, table.z, table.w - .026, .027, table.d - .026, '#b4845d');
  for (let i = 0; i < 6; i++) box(table.x - .41 + i * .159, .559, table.z + .09 * (i % 3 - 1), .008, .002, 1.18 + .19 * (i % 2), '#c39469', 'trim');
  box(table.x - .12, .577, table.z - .34, .27, .036, .38, '#536d69', 'trim', .113);
  box(table.x - .127, .579, table.z - .331, .263, .018, .365, '#ded4be', 'trim', .113);
  box(table.x - .12, .593, table.z - .34, .27, .009, .38, '#6d8881', 'trim', .113);

  // The base and wall cabinetry share a restrained palette with the island.
  const kitchen = furniture.kitchen;
  const kx0 = kitchen.x - kitchen.w / 2, kx1 = kitchen.x + kitchen.w / 2;
  const kz0 = kitchen.z - kitchen.d / 2, kz1 = kitchen.z + kitchen.d / 2;
  const counterY = 1.102, sinkX = 3.54, sinkZ = -4.63, sinkW = .60, sinkD = .48;
  const sinkX0 = sinkX - sinkW / 2, sinkX1 = sinkX + sinkW / 2;
  const sinkZ0 = sinkZ - sinkD / 2, sinkZ1 = sinkZ + sinkD / 2;
  function cabinetBase(x, z, w, d) {
    box(x, .063, z, w - .16, .126, d - .16, '#5e4d44');
    box(x, .574, z - .022, w - .029, .921, d - .065, cabinet);
  }
  function door(x, y, z, w, h, color, pullY) {
    box(x, y, z, w, h, .043, color);
    box(x, pullY, z + .032, Math.min(.25, w * .56), .023, .028, '#594e47', 'trim');
  }
  cabinetBase(kitchen.x, kitchen.z, kitchen.w, kitchen.d);
  for (const [x, w] of [[2.88, .484], [3.50, .716], [4.23, .703], [4.87, .547], [6.16, .366]]) {
    door(x, .586, kz1 - .043, w, .811, x > 4 ? cabinet : paper, .889);
  }
  const rangeX = 5.52;
  box(rangeX, .598, kz1 - .044, .69, .803, .051, '#4b4c4a');
  box(rangeX, .534, kz1 - .013, .584, .463, .025, ink);
  box(rangeX, .526, kz1 + .002, .489, .324, .010, '#59605e', 'trim');
  box(rangeX, .73, kz1 + .006, .522, .035, .038, '#a8a39c', 'trim');
  for (let i = -1; i <= 1; i++) box(rangeX + i * .142, .891, kz1 - .006, .058, .053, .037, '#bfbbb2', 'trim');
  slab(kx0, sinkX0, kz0, kz1, counterY, .135, paper);
  slab(sinkX1, kx1, kz0, kz1, counterY, .135, paper);
  slab(sinkX0, sinkX1, kz0, sinkZ0, counterY, .135, paper);
  slab(sinkX0, sinkX1, sinkZ1, kz1, counterY, .135, paper);
  box(kitchen.x, 1.052, kz1 - .01, kitchen.w, .036, .023, softStone, 'trim');
  box(sinkX, 1.047, sinkZ, sinkW - .041, .023, sinkD - .048, '#424e4a');
  for (const s of [-1, 1]) {
    box(sinkX + s * (sinkW / 2 - .019), 1.107, sinkZ, .037, .105, sinkD, metal);
    box(sinkX, 1.107, sinkZ + s * (sinkD / 2 - .019), sinkW, .105, .038, metal);
    box(sinkX + s * sinkW / 2, 1.175, sinkZ, .033, .018, sinkD + .033, '#9ca7a1', 'trim');
    box(sinkX, 1.175, sinkZ + s * sinkD / 2, sinkW, .018, .032, '#9ca7a1', 'trim');
  }
  box(sinkX + .09, 1.292, sinkZ - .34, .056, .247, .052, '#9ca7a1');
  box(sinkX + .09, 1.401, sinkZ - .246, .056, .051, .236, '#9ca7a1');
  box(sinkX + .09, 1.373, sinkZ - .13, .057, .082, .058, '#9ca7a1');
  box(rangeX, 1.181, kitchen.z + .027, .74, .023, .64, ink);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = rangeX + sx * .18, z = kitchen.z + sz * .14 + .027;
    box(x, 1.198, z, .218, .013, .189, '#707370', 'trim');
    box(x, 1.207, z, .169, .012, .142, '#383e3c', 'soft');
  }
  box(kitchen.x, 1.667, innerBack + .042, kitchen.w, .995, .067, '#ab9b8b');
  const tileColors = ['#dad0c1', '#d2c8bc', '#dbd2c6', '#e3d9cd'];
  for (let row = 0; row < 5; row++) for (let col = 0; col < 12; col++) {
    box(kx0 + (col + .5) * kitchen.w / 12, 1.27 + row * .197, innerBack + .084,
      kitchen.w / 12 - .012, .184, .024, tileColors[(row * 3 + col) % tileColors.length], 'trim');
  }
  box(kitchen.x, 2.729, innerBack + .32, kitchen.w, 1.14, .61, '#d9cdbf');
  for (let i = 0; i < 5; i++) {
    door(kx0 + (i + .5) * kitchen.w / 5, 2.729, innerBack + .631, kitchen.w / 5 - .018, 1.10, i % 2 ? cabinet : paper, 2.308);
  }
  box(kitchen.x, 3.318, innerBack + .325, kitchen.w + .03, .059, .66, paper);
  box(kitchen.x, 2.151, innerBack + .416, kitchen.w - .16, .018, .050, '#ffe2ac', 'glow');
  box(rangeX, 2.117, innerBack + .428, .73, .077, .499, '#78736a');
  box(rangeX, 2.079, innerBack + .596, .55, .013, .049, '#ebcc9d', 'glow');

  const island = furniture.island;
  cabinetBase(island.x, island.z, island.w, island.d);
  const iz = island.z + island.d / 2;
  for (let i = -1; i <= 1; i++) door(island.x + i * .751, .578, iz - .042, .725, .824, i ? cabinet : paper, .873);
  box(island.x, counterY, island.z, island.w, .135, island.d, paper);
  box(island.x, 1.055, iz - .01, island.w, .035, .022, softStone, 'trim');
  const islandEnd = island.x + island.w / 2;
  box(islandEnd - .027, .577, island.z - .028, .052, .849, island.d - .125, '#d8ccba');
  box(islandEnd - .001, .572, island.z - .027, .010, .718, 1.095, oak, 'trim');
  for (let i = -6; i <= 6; i++) box(islandEnd + .004, .572, island.z - .027 + i * .081, .012, .702, .017, '#af845f', 'trim');
  box(island.x + .31, 1.194, island.z - .23, .464, .047, .330, '#b7865d', 'soft', -.15);
  box(island.x + .31, 1.215, island.z - .23, .375, .009, .252, '#cb9d70', 'trim', -.15);

  function plant(x, y, z, size, height, potColor) {
    const pot = size * .82, potH = size * .79;
    box(x, y + potH * .39, z, pot * .85, potH * .78, pot * .85, potColor, 'soft');
    box(x, y + potH * .802, z, pot, potH * .27, pot, potColor, 'soft');
    box(x, y + potH * .941, z, pot * .76, .016, pot * .76, '#4f4135', 'trim');
    const bottom = y + potH * .88;
    stem(x, bottom, z, x + .08 * size, bottom + height * .92, z - .06 * size, size * .055, '#536346');
    const colors = ['#618757', '#456e4e', '#8b9b66', '#59795b'];
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399;
      const r = size * (.29 + .31 * Math.sin((i + 1) * .64) ** 2);
      const by = bottom + height * (.15 + i * .068);
      const tx = x + Math.cos(a) * r, tz = z + Math.sin(a) * r, ty = by + height * (.19 + .025 * (i % 3));
      stem(x, by, z, tx, ty, tz, size * .029, '#648054');
      box(tx, ty, tz, size * (.31 + (i % 3) * .046), size * .084, size * (.18 + .029 * (i % 3)),
        colors[i % colors.length], 'soft', -a, .09 * Math.sin(i), .28 + .11 * (i % 3));
    }
  }
  const planter = furniture.planter;
  plant(planter.x, 0, planter.z, Math.min(planter.w, planter.d), 1.14, '#ae8064');
  const shelf = furniture.plantShelf;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(shelf.x + sx * (shelf.w / 2 - .033), .725, shelf.z + sz * (shelf.d / 2 - .032), .047, 1.45, .046, ink);
  }
  for (const y of [.265, .765, 1.318]) {
    box(shelf.x, y - .017, shelf.z, shelf.w, .042, shelf.d, ink);
    box(shelf.x, y + .021, shelf.z, shelf.w - .045, .052, shelf.d - .047, '#b08866');
  }
  plant(shelf.x - .15, 1.365, shelf.z - .035, .310, .392, '#e8d8bc');
  plant(shelf.x + .176, .812, shelf.z + .034, .270, .271, '#b9826c');
  box(shelf.x - .04, .445, shelf.z + .015, .526, .265, .401, '#a38260', 'soft');
  box(shelf.x - .04, .565, shelf.z + .015, .552, .077, .424, '#ac8a65', 'soft');
  for (let i = -4; i <= 4; i++) box(shelf.x - .04 + i * .053, .435, shelf.z + .214, .021, .171, .013, '#ba9973', 'trim');

  // One blue guitar, hung above the floor so it does not occupy a navigation tile.
  const guitarX = innerLeft + .133, guitarZ = 2.98;
  box(guitarX - .107, 2.69, guitarZ, .067, .17, .21, walnut);
  box(guitarX, 1.597, guitarZ, .202, .31, .525, '#2e5570', 'soft');
  box(guitarX, 1.810, guitarZ - .03, .199, .309, .337, '#3d7092', 'soft');
  box(guitarX + .001, 1.94, guitarZ - .137, .188, .211, .165, '#487e9e', 'soft');
  box(guitarX + .107, 1.689, guitarZ + .055, .026, .229, .178, '#e3d9c7', 'soft');
  box(guitarX + .069, 2.218, guitarZ - .035, .097, .686, .097, '#755440');
  box(guitarX + .118, 2.207, guitarZ - .035, .026, .67, .092, '#504036');
  box(guitarX + .059, 2.638, guitarZ - .017, .106, .201, .143, '#b4895d', 'soft');
  box(guitarX + .124, 1.614, guitarZ - .035, .032, .047, .126, '#959e98');
  for (let i = 0; i < 8; i++) box(guitarX + .133, 1.936 + i * .064, guitarZ - .035, .006, .009, .099, '#b4a38c', 'trim');
  for (let i = -1; i <= 1; i++) {
    box(guitarX + .139, 2.105, guitarZ - .035 + i * .024, .006, .981, .005, '#d0c3ab', 'trim');
    box(guitarX + .065, 2.572 + (i + 1) * .066, guitarZ + .071, .047, .032, .045, '#dad1bf', 'trim');
  }

  const tank = furniture.aquarium;
  const tx = tank.x, tz = tank.z, waterBottom = 1.125, waterTop = 2.17;
  box(tx, .066, tz, tank.w - .15, .132, tank.d - .115, ink);
  box(tx, .583, tz - .011, tank.w - .062, .925, tank.d - .054, '#3a3b3b');
  for (const s of [-1, 1]) {
    box(tx + s * .503, .577, tz + .478, .975, .838, .045, s < 0 ? '#404442' : '#4a4b47');
    box(tx + s * .115, .774, tz + .511, .034, .144, .021, '#a6a296', 'trim');
  }
  box(tx, 1.058, tz, tank.w, .136, tank.d, '#2d3331');
  box(tx, waterTop + .021, tz + .455, tank.w, .063, .130, '#253731');
  box(tx, waterTop + .024, tz - .403, tank.w, .070, .234, '#253731');
  box(tx, waterTop + .062, tz - .399, tank.w - .10, .012, .187, '#355650', 'trim');
  for (const s of [-1, 1]) box(tx + s * (tank.w / 2 - .031), waterTop + .021, tz + .052, .062, .063, .682, '#253731');
  box(tx, 1.645, tz - .478, tank.w - .10, 1.053, .03, '#1b5151');
  box(tx, waterBottom + .043, tz, tank.w - .086, .086, tank.d - .084, '#87a694');
  const gravel = ['#527a6d', '#b4b79c', '#9ba38b', '#668d80', '#a6c4ac'];
  for (let i = 0; i < 47; i++) {
    const w = .045 + random() * .069, h = .016 + random() * .039;
    box(tx + (random() - .5) * 1.89, waterBottom + .085 + h / 2, tz + (random() - .5) * .856,
      w, h, w * .81, gravel[i % gravel.length], 'trim', random() * tau);
  }
  for (const [dx, dz, w, h, a] of [[-.31, -.13, .34, .23, .18], [-.10, -.21, .29, .16, -.26], [.44, .14, .27, .16, -.26], [.67, .07, .22, .22, .22]]) {
    box(tx + dx, 1.21 + h / 2, tz + dz, w, h, w * .72, '#3e736a', 'soft', a);
    box(tx + dx - .035, 1.21 + h, tz + dz - .023, w * .59, .058, w * .45, '#719c82', 'soft', a);
  }
  const kelp = ['#65a768', '#9abd65', '#3d916d', '#73ad86'];
  for (const [dx, dz, h] of [[-.78, -.30, .65], [-.60, -.21, .53], [-.46, -.34, .72], [-.24, -.36, .51], [.18, -.35, .58], [.44, -.29, .74], [.72, -.30, .66], [.79, -.09, .46]]) {
    const x = tx + dx, z = tz + dz;
    const sway = .063 * (random() - .5);
    stem(x, 1.195, z, x + sway, 1.195 + h, z, .028, '#427f58');
    for (let leaf = 0; leaf < 5; leaf++) {
      const s = leaf % 2 ? 1 : -1;
      box(x + sway * (leaf / 5) + s * .064, 1.30 + h * leaf * .19, z + .004 * leaf,
        .153 - leaf * .01, .051, .070, kelp[leaf % kelp.length], 'trim', .15 * s, 0, .39 * s);
    }
  }
  for (const s of [-1, 1]) {
    box(tx + s * (tank.w / 2 - .025), 1.636, tz + tank.d / 2 - .026, .033, 1.037, .032, '#77ad9e', 'trim');
    box(tx + s * (tank.w / 2 - .025), 1.636, tz - tank.d / 2 + .026, .033, 1.037, .032, '#548985', 'trim');
  }
  box(tx, 2.128, tz + .487, tank.w - .07, .023, .016, '#aed5bf', 'glow');
  const finishes = {
    solid: [cube, own(new THREE.MeshStandardMaterial({ roughness: .86 })), true],
    trim: [cube, own(new THREE.MeshStandardMaterial({ roughness: .84 })), false],
    soft: [own(new RoundedBoxGeometry(1, 1, 1, 1, .085)), own(new THREE.MeshStandardMaterial({ roughness: .96 })), true],
    glow: [cube, own(new THREE.MeshBasicMaterial()), false],
  };
  for (const [kind, entries] of Object.entries(batches)) {
    const [geometry, material, castShadow] = finishes[kind];
    const mesh = own(new THREE.InstancedMesh(geometry, material, entries.length));
    for (let i = 0; i < entries.length; i++) {
      const [matrix, color] = entries[i];
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, tint.set(color));
    }
    mesh.castShadow = castShadow;
    mesh.receiveShadow = kind !== 'glow';
    root.add(mesh);
    entries.length = 0;
  }

  const glassMaterial = own(new THREE.MeshBasicMaterial({ color: '#6ec6ba', transparent: true, opacity: .14, depthWrite: false }));
  const waterMaterial = own(new THREE.MeshBasicMaterial({ color: '#48bfab', transparent: true, opacity: .13, depthWrite: false }));
  const lampMaterial = own(new THREE.MeshStandardMaterial({ color: '#a7f3d9', emissive: '#48f5c2', roughness: .43 }));
  function tankPart(material, x, y, z, w, h, d, order = 0) {
    const mesh = new THREE.Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.renderOrder = order;
    root.add(mesh);
  }
  tankPart(glassMaterial, tx, 1.633, tz + .497, tank.w - .052, 1.052, .012, 2);
  tankPart(glassMaterial, tx + tank.w / 2 - .025, 1.633, tz, .012, 1.052, tank.d - .06, 2);
  tankPart(glassMaterial, tx - tank.w / 2 + .025, 1.633, tz, .012, 1.052, tank.d - .06, 2);
  tankPart(waterMaterial, tx, 2.131, tz - .041, tank.w - .068, .014, tank.d - .119, 3);
  tankPart(lampMaterial, tx, 2.148, tz + .377, tank.w - .15, .029, .051);
  tankPart(lampMaterial, tx, 2.148, tz - .408, tank.w - .15, .029, .051);
  const tankLight = new THREE.PointLight('#55efbf', 0, 3.5, 2);
  tankLight.position.set(tx, 2.03, tz + .33);
  root.add(tankLight);
  const windowLight = new THREE.PointLight('#fff0ce', 2.25, 4.1, 2);
  windowLight.position.set(innerLeft + .25, 2.42, windowZ);
  root.add(windowLight);

  // Pixel bodies stay opaque beneath the glass; a single dynamic batch draws the school.
  const fishParts = [
    [-.033, 0, 0, .205, .103, .096, 0], [.072, .003, 0, .123, .130, .103, 0],
    [.145, -.008, 0, .065, .082, .087, 0], [-.002, .064, 0, .156, .035, .080, 1],
    [.041, -.069, 0, .115, .029, .082, 2], [-.136, .008, 0, .073, .046, .068, 1],
    [-.185, .031, 0, .055, .115, .056, 0], [-.222, .071, 0, .029, .060, .05, 1],
    [-.212, -.033, 0, .040, .058, .046, 1], [.022, .095, 0, .068, .029, .053, 1],
    [.121, .023, .054, .026, .026, .014, 3], [.121, .023, -.054, .026, .026, .014, 3],
    [-.004, -.026, .057, .063, .036, .016, 1], [-.004, -.026, -.057, .063, .036, .016, 1],
  ];
  const fish = [
    { scale: 1.02, rx: .65, rz: .17, y: 1.76, z: .11, phase: .37, speed: 1.23, colors: ['#ff9149', '#ffbc65', '#e8703c', '#372a2b'] },
    { scale: .80, rx: .67, rz: .16, y: 1.51, z: .17, phase: 3.3, speed: 1.51, colors: ['#fa637c', '#ff9cac', '#cc547d', '#382a43'] },
    { scale: .70, rx: .76, rz: .21, y: 1.94, z: -.055, phase: 4.05, speed: 1.30, colors: ['#7ab7fb', '#9deaf8', '#6588df', '#233448'] },
    { scale: .59, rx: .72, rz: .14, y: 1.64, z: -.094, phase: 1.92, speed: 1.67, colors: ['#f5d477', '#fff1aa', '#d29e4e', '#423841'] },
  ];
  const fishMaterial = own(new THREE.MeshBasicMaterial());
  const swimmers = own(new THREE.InstancedMesh(cube, fishMaterial, fish.length * fishParts.length));
  swimmers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  swimmers.frustumCulled = false;
  const partMatrices = fishParts.map(([x, y, z, w, h, d]) => {
    pose.position.set(x, y, z);
    pose.rotation.set(0, 0, 0);
    pose.scale.set(w, h, d);
    pose.updateMatrix();
    return pose.matrix.clone();
  });
  for (let i = 0; i < fish.length; i++) for (let j = 0; j < fishParts.length; j++) {
    swimmers.setColorAt(i * fishParts.length + j, tint.set(fish[i].colors[fishParts[j][6]]));
  }
  root.add(swimmers);

  const bubbleMaterial = own(new THREE.MeshBasicMaterial({ color: '#dbfff2', transparent: true, opacity: .67, depthWrite: false }));
  const bubbles = own(new THREE.InstancedMesh(cube, bubbleMaterial, 16));
  bubbles.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bubbles.frustumCulled = false;
  bubbles.renderOrder = 1;
  const bubbleSeeds = Array.from({ length: bubbles.count }, (_, i) => ({
    x: (i % 3 === 0 ? -.67 : .69) + (random() - .5) * .16,
    z: (i % 3 === 0 ? .06 : .26) + (random() - .5) * .17,
    size: .013 + random() * .026,
    rate: .21 + random() * .31,
    phase: random(),
  }));
  root.add(bubbles);

  const partMatrix = new THREE.Matrix4();
  let lastTime, swimTime = 0, inspectUntil = 0, inspectTimer;
  function setTankLight(activity) {
    lampMaterial.emissiveIntensity = .74 + 1.75 * activity;
    waterMaterial.opacity = .13 + .10 * activity;
    tankLight.intensity = 2.1 + 6.6 * activity;
    bubbleMaterial.opacity = .57 + .26 * activity;
  }
  function animate(time) {
    const activity = THREE.MathUtils.clamp((inspectUntil - performance.now()) / 530, 0, 1);
    setTankLight(activity);
    const initial = lastTime === undefined;
    const dt = initial ? 0 : THREE.MathUtils.clamp(time - lastTime, 0, .12);
    lastTime = time;
    if (!initial && !dt) return;
    swimTime += dt * (1 + 1.35 * activity);
    for (let i = 0; i < fish.length; i++) {
      const { scale, rx, rz, y, z, phase, speed } = fish[i];
      const angle = swimTime * speed + phase;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      pose.position.set(tx + sin * rx, y + Math.sin(angle * 2) * .059, tz + cos * rz + z);
      pose.rotation.set(0, Math.atan2(sin * rz, cos * rx), Math.cos(angle * 2) * .095);
      pose.scale.setScalar(scale);
      pose.updateMatrix();
      for (let j = 0; j < fishParts.length; j++) {
        swimmers.setMatrixAt(i * fishParts.length + j, partMatrix.multiplyMatrices(pose.matrix, partMatrices[j]));
      }
    }
    swimmers.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < bubbleSeeds.length; i++) {
      const { x, z, size, rate, phase } = bubbleSeeds[i];
      const height = (phase + swimTime * rate) % 1;
      const s = size * Math.min(1, height * 8, (1 - height) * 12);
      pose.position.set(tx + x + Math.sin(height * 8 + phase * tau) * .048, 1.22 + height * .907, tz + z);
      pose.rotation.set(height * 2, phase * tau, height * 4);
      pose.scale.set(s, s * 1.09, s);
      pose.updateMatrix();
      bubbles.setMatrixAt(i, pose.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
  }
  animate(0);
  function inspect() {
    clearTimeout(inspectTimer);
    inspectUntil = performance.now() + 2600;
    setTankLight(1);
    inspectTimer = setTimeout(() => setTankLight(0), 2600);
  }
  function dispose() {
    clearTimeout(inspectTimer);
    for (let i = resources.length - 1; i >= 0; i--) resources[i].dispose();
  }
  return { root, animate, inspect, dispose };
}
