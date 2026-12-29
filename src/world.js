import * as THREE from 'three';
import { rune } from './variants.js';

const TILE = .69;
const pick = (items, random) => items[Math.floor(random() * items.length)];
const pathCenter = (z) => Math.sin((z + .9) * .49) * .83 + .48;
const xyKey = (x, z) => `${x},${z}`;

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function makeWorld(theme) {
  const root = new THREE.Group();
  const geom = new THREE.BoxGeometry();
  const random = seeded(theme.seed);
  const buckets = { solid: [], detail: [], water: [], glow: [] };
  const scratch = new THREE.Object3D();
  function box(x, y, z, w, h, d, color, kind = 'solid', angle = 0) {
    scratch.position.set(x, y, z);
    scratch.scale.set(w, h, d);
    scratch.rotation.y = angle;
    scratch.updateMatrix();
    buckets[kind].push([scratch.matrix.clone(), new THREE.Color(color)]);
  }
  const spread = (extent) => (random() - .5) * extent * 2;
  const grass = () => pick(theme.grass, random);
  const stone = () => pick(theme.stone, random);
  const darkEarth = new THREE.Color(theme.earth).multiplyScalar(.69);
  const leafLight = theme.forest.map((color) => new THREE.Color(color).multiplyScalar(1.19));
  const leafShadow = theme.forest.map((color) => new THREE.Color(color).multiplyScalar(.74));
  const groundLevels = new Map();

  function layout(i, j) {
    const x = i * TILE, z = j * TILE;
    if (i >= -9 && i <= 9 && j >= -11 && j <= 8) return 0;
    const mainland = x > -9.1 + Math.cos(z * .5) * 1.4 && x < 9 + Math.cos(z * .37) * 1.5 && z > -12 - Math.cos(x * .44) * 2 && z < 6.7 - Math.cos(x * .71) * 1.15;
    const west = ((x + 12.5) / 4.7) ** 2 + ((z + 6.6) / 6.5) ** 2 < 1;
    const east = ((x - 13.2) / 4.15) ** 2 + ((z + 9.9) / 6.4) ** 2 < 1;
    const north = ((x - .1) / 13) ** 2 + ((z + 15.5) / 4.25) ** 2 < 1;
    if (!mainland && !west && !east && !north) return null;
    if (mainland) {
      if (z < -9.3 && (Math.abs(x) > 2.6 || z < -11.3)) return .46 + (z < -11.5 || Math.abs(x) > 6.5 ? .47 : 0);
      if (Math.abs(x) > 6.5 && z < 2.8 && z > -8.7) return .28 + (Math.abs(x) > 7.7 ? .48 : 0);
      return z > 5.95 ? -.26 : 0;
    }
    return (north ? .93 : .32) + (Math.cos(x * .87) + Math.sin(z * .7) > .62 ? .46 : 0);
  }
  function tuft(x, z, y, scale = 1) {
    const a = grass(), b = grass();
    for (let k = -1; k <= 1; k++) {
      const h = (.12 + random() * .24) * scale;
      box(x + k * .08 * scale, y + h / 2, z + spread(.08), .052 * scale, h, .065 * scale, k ? a : b, 'detail', spread(.55));
    }
  }
  function flower(x, z, y, size, color) {
    const h = (.22 + random() * .18) * size;
    box(x, y + h / 2, z, .045 * size, h, .042 * size, '#53764b', 'detail');
    box(x - .053 * size, y + h * .49, z, .12 * size, .043 * size, .065 * size, grass(), 'detail');
    const d = .104 * size;
    box(x, y + h, z, d * 1.95, d * .60, d, color, 'detail');
    box(x, y + h, z, d, d * .60, d * 1.95, color, 'detail');
    box(x, y + h + d * .40, z, d * .60, d * .29, d * .60, '#e8a64d', 'detail');
  }
  function pebble(x, z, y, size) {
    box(x, y + size * .22, z, size, size * .44, size * .78, stone(), 'detail', spread(.44));
    if (size > .39) box(x + size * .13, y + size * .54, z - size * .03, size * .60, size * .23, size * .61, stone());
  }
  for (let j = -29; j <= 11; j++) for (let i = -26; i <= 26; i++) {
    const y = layout(i, j);
    if (y === null) continue;
    groundLevels.set(xyKey(i, j), y);
    const x = i * TILE, z = j * TILE;
    const pathDistance = Math.abs(x - pathCenter(z));
    const trail = z > -8.25 && z < 5.9 && pathDistance < .80 + random() * .59;
    const plaza = Math.hypot((x - rune.x) * .85, z - rune.z) < 1.62;
    box(x, y - .078, z, TILE + .001, .155, TILE + .001, trail || plaza ? pick(theme.path, random) : grass());
    if ([[1,0],[-1,0],[0,1],[0,-1]].some(([di,dj]) => layout(i + di, j + dj) !== y)) {
      box(x, y - .25, z, TILE, .20, TILE, theme.grassEdge);
      box(x, (y - .98) / 2 - .16, z, TILE, y + .66, TILE, random() > .36 ? theme.earth : darkEarth);
    }
    if (trail || plaza) {
      if (random() < .44) pebble(x + spread(.25), z + spread(.23), y, .06 + random() * .10);
      continue;
    }
    if (random() < .36) tuft(x + spread(.25), z + spread(.23), y);
    if (random() < .085) flower(x + spread(.24), z + spread(.25), y, .68 + random() * .35, pick(theme.flowers, random));
    if (random() < .043 && (Math.abs(x) > 5.9 || z < -7.8)) pebble(x, z, y, .23 + random() * .50);
  }

  function tree(x, z, size, hue) {
    const y = groundLevels.get(xyKey(Math.round(x / TILE), Math.round(z / TILE)));
    if (y === undefined) return;
    const col = theme.forest[hue], high = leafLight[hue], shade = leafShadow[hue];
    const s = size;
    const block = (dx, dy, dz, w, h, d, color, angle) => box(x + dx * s, y + dy * s, z + dz * s, w * s, h * s, d * s, color, 'solid', angle);
    block(0, .87, 0, .40, 1.74, .41, theme.trunk);
    block(.055, 1.82, -.025, .31, 1.02, .32, theme.trunk);
    block(.34, 1.34, -.07, .54, .23, .24, theme.trunk);
    block(.57, 1.55, -.07, .21, .53, .21, theme.trunk);
    block(-.34, 1.52, .015, .42, .20, .22, theme.trunk);
    block(.10, .095, .25, .26, .19, .45, theme.trunk);
    block(-.25, .079, -.10, .40, .16, .22, theme.trunk);
    if (theme.id === 'star') {
      for (let layer = 0; layer < 5; layer++) {
        const w = 1.78 - layer * .315;
        block(.05 - layer * .025, 1.12 + layer * .41, 0, w, .46, w * .78, layer % 2 ? high : col);
        block(.05, 1.26 + layer * .41, .15, w * .73, .21, w * .81, col);
      }
      block(-.05, 3.04, 0, .247, .37, .249, high);
      return;
    }
    block(0, 1.96, 0, 1.58, .63, 1.48, shade);
    block(-.49, 2.16, .2, 1.23, .66, 1.10, col);
    block(.49, 2.20, -.10, 1.30, .65, 1.18, col);
    block(-.07, 2.53, -.16, 1.42, .75, 1.40, col);
    block(-.25, 2.96, -.23, 1.0, .26, .98, high);
    block(.38, 2.65, .25, .73, .43, .76, high);
    block(-.54, 2.45, .2, .70, .31, .75, high);
    block(.84, 2.14, -.11, .65, .43, .77, col);
    block(-.62, 1.86, .43, .53, .34, .58, shade);
    block(.37, 1.91, .54, .50, .33, .53, col);
    if (theme.id === 'mist') {
      block(-.70, 1.62, .29, .20, .59, .24, shade);
      block(.68, 1.70, -.38, .20, .61, .22, shade);
    }
  }
  const silhouettes = [
    [-6.65, -1.4, 1.50, 2], [-7.2, 2.1, 1.20, 1], [-7.8, -5.0, 1.45, 0], [-4.6, -7.75, 1.25, 1], [-3.1,-9.6,1.05,3],
    [6.8, -2.95, 1.44, 2], [6.6, 1.35, 1.17, 0], [8.6, -.2, 1.10, 3], [4.85, -8.45, 1.33, 1], [6.95,-7.2,1.52,4],
    [-8.7,-8.7,1.34,2], [-10,-10.65,1.22,0], [-11.9,-6.8,1.20,3], [-12.7,-2.9,1.31,1],
    [-7.8,-13.7,1.30,4], [-4.5,-13.4,1.41,3], [-1.4,-12.1,.98,0], [1.0,-13.6,1.28,3], [3.1,-12,1.13,0],
    [6.9,-12.3,1.56,0], [10.2,-11.65,1.40,3], [11.8,-8.3,1.12,2], [13.35,-12.7,1.53,4], [14.2,-7.1,1.0,0],
  ];
  for (const [x,z,s,h] of silhouettes) tree(x,z,s,h);
  for (let i = 0; i < 27; i++) tree(spread(15), -14.1 - random() * 5, .61 + random() * .69, Math.floor(random() * 5));

  // Deliberate foreground clusters frame the path without blocking travel.
  for (const [x,z,s] of [[-2.85,2.1,1],[-3.4,.85,.85],[3.4,3.8,1.12],[2.5,-.35,.90],[-3.7,-4.4,1.14],[3.6,-4.2,1.12],[-5.15,4,1.15],[4.3,1.8,.95]]) {
    const color = pick(theme.flowers, random);
    for (let i = 0; i < 13; i++) {
      const dx = spread(.70), dz = spread(.54);
      if (i % 3 === 0) tuft(x + dx, z + dz, 0, s);
      else flower(x + dx, z + dz, 0, s * (.6 + random() * .59), i % 4 === 0 ? pick(theme.flowers, random) : color);
    }
  }
  function lantern(x,z) {
    box(x, .18, z, .37, .36, .34, theme.stone[0]);
    box(x, .39, z, .26, .10, .24, theme.stone[1]);
    box(x, .53, z, .15, .20, .15, theme.magic, 'glow');
    box(x, .66, z, .27, .09, .27, theme.stone[1]);
  }
  lantern(-1.48, -3.55);
  lantern(1.99, -4.09);
  if (theme.id === 'mist') {
    for (const [x, z] of [[-4.4, -2.2], [3.9, -.9], [-2.7, -5.9], [4.4, 3.2], [-3.6, 3.9]]) {
      for (let i = 0; i < 6; i++) {
        const mx = x + spread(.43), mz = z + spread(.37), h = .15 + random() * .25;
        box(mx, h / 2, mz, .077, h, .077, '#b8c4a4');
        box(mx, h, mz, .24, .10, .22, '#9ab8ad');
        box(mx, h + .066, mz, .16, .055, .15, '#ccdfcd', 'glow');
      }
    }
  } else if (theme.id === 'star') {
    for (const [x, z] of [[-4.5, 1.5], [4.3, .65], [-4.8, -4.2], [3.6, -6.3], [3.8, 4.65]]) {
      for (let i = 0; i < 4; i++) {
        const mx = x + spread(.57), mz = z + spread(.42), h = .21 + random() * .58;
        const color = i % 2 ? '#81cae1' : '#9a82d1';
        box(mx, h / 2, mz, .19, h, .20, color, 'solid', Math.PI / 4);
        box(mx, h, mz, .09, .11, .10, color, 'glow', Math.PI / 4);
        pebble(mx + .12, mz + .1, 0, .28);
      }
    }
  }
  const rx = rune.x, rz = rune.z;
  box(rx, .055, rz - .24, 2.72, .11, 1.72, theme.stone[0]);
  box(rx, .11, rz - .21, 2.47, .12, 1.49, theme.stone[1]);
  box(rx, .145, rz + .65, 1.73, .12, .40, theme.stone[2]);
  for (const sign of [-1, 1]) {
    box(rx + sign * .85, .44, rz - .79, .58, .70, .62, theme.stone[0]);
    box(rx + sign * .87, .97, rz - .79, .49, .42, .52, theme.stone[1]);
    box(rx + sign * .70, 1.255, rz - .79, .61, .24, .54, theme.stone[2]);
    box(rx + sign * .52, 1.43, rz - .79, .62, .23, .49, theme.stone[1]);
    box(rx + sign * .84, .282, rz - .44, .49, .18, .18, theme.grassEdge);
    box(rx + sign * .84, .875, rz - .515, .10, .39, .041, theme.magic, 'glow');
  }
  box(rx, 1.55, rz - .79, .64, .22, .48, theme.stone[2]);
  box(rx, 1.717, rz - .79, .39, .12, .43, theme.grassEdge);
  box(rx, .26, rz - .30, .62, .23, .61, theme.stone[2]);
  box(rx, .425, rz - .30, .49, .15, .49, theme.stone[0], 'solid', Math.PI / 4);

  box(0, -.68, -6, 93, .12, 88, theme.water, 'water');
  for (let i = 0; i < 330; i++) {
    const x = spread(23), z = -6 + spread(16);
    if (groundLevels.has(xyKey(Math.round(x / TILE), Math.round(z / TILE)))) continue;
    box(x, -.612, z, .14 + random() * .76, .009, .038 + random() * .059, random() < .35 ? theme.ripple : theme.water, 'detail');
  }
  const materials = [];
  for (const [kind, items] of Object.entries(buckets)) {
    const mat = kind === 'glow' ? new THREE.MeshBasicMaterial() : new THREE.MeshStandardMaterial({ roughness: kind === 'water' ? .62 : .95 });
    materials.push(mat);
    const batch = new THREE.InstancedMesh(geom, mat, items.length);
    for (let index = 0; index < items.length; index++) {
      const [matrix, color] = items[index];
      batch.setMatrixAt(index, matrix);
      batch.setColorAt(index, color);
    }
    batch.castShadow = kind === 'solid';
    batch.receiveShadow = kind !== 'glow';
    root.add(batch);
  }

  const crystalMaterial = new THREE.MeshStandardMaterial({ color: theme.magic, emissive: theme.magic, emissiveIntensity: .72, roughness: .48 });
  const crystalGeometry = new THREE.OctahedronGeometry(.28);
  const crystal = new THREE.Mesh(crystalGeometry, crystalMaterial);
  crystal.scale.y = 1.48;
  root.add(crystal);
  const size = 48;
  const pixels = new Uint8Array(size * size * 4);
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const radius = Math.hypot((i + .5) / size - .5, (j + .5) / size - .5) * 2;
    const index = (j * size + i) * 4;
    pixels[index] = pixels[index + 1] = pixels[index + 2] = 255;
    pixels[index + 3] = 255 * Math.max(0, 1 - radius) ** 2.4;
  }
  const haloTexture = new THREE.DataTexture(pixels, size, size);
  haloTexture.magFilter = THREE.LinearFilter;
  haloTexture.minFilter = THREE.LinearFilter;
  haloTexture.needsUpdate = true;
  const haloMaterial = new THREE.SpriteMaterial({ map: haloTexture, color: theme.magic, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .76 });
  const halo = new THREE.Sprite(haloMaterial);
  halo.scale.setScalar(2.65);
  root.add(halo);
  const mistMaterial = theme.id === 'mist' ? new THREE.SpriteMaterial({ map: haloTexture, color: '#cfede2', depthWrite: false, opacity: .45 }) : null;
  const wisps = [];
  if (mistMaterial) {
    for (const [x, z] of [[-5,-2.8], [5,-3], [-3.8,-7.2], [3.7,-8.7], [-8,1.35], [5,3.8], [-9,-6.8]]) {
      const sprite = new THREE.Sprite(mistMaterial);
      sprite.scale.set(6.7, 1.15, 1);
      wisps.push({ sprite, x, z });
      root.add(sprite);
    }
  }
  const light = new THREE.PointLight(theme.magic, 2.8, 4.5, 1.65);
  light.position.set(rx, .95, rz - .35);
  root.add(light);

  const motes = [];
  const moteMaterial = new THREE.MeshBasicMaterial({ color: theme.magic, transparent: true, opacity: .76 });
  for (let i = 0; i < 47; i++) {
    const mote = new THREE.Mesh(geom, moteMaterial);
    const s = .025 + random() * .047;
    mote.scale.setScalar(s);
    const nearRune = i < 14;
    const x = nearRune ? rx + spread(1.5) : spread(9.4);
    const z = nearRune ? rz + spread(1.25) : spread(10.3) - 2.6;
    motes.push({ mote, x, z, y: (nearRune ? .46 : .25) + random() * (nearRune ? 1.9 : 2.8), phase: random() * 8 });
    root.add(mote);
  }
  function animate(time) {
    crystal.position.set(rx, .82 + Math.sin(time * 2) * .095, rz - .31);
    halo.position.copy(crystal.position);
    haloMaterial.opacity = .76 + Math.sin(time * 2.3) * .17;
    for (const { sprite, x, z } of wisps) sprite.position.set(x + Math.sin(time * .21 + z) * .64, .37, z);
    crystal.rotation.y = time * .67;
    crystal.rotation.z = Math.sin(time * 1.4) * .12;
    crystalMaterial.emissiveIntensity = .72 + Math.sin(time * 2.3) * .22;
    for (const { mote, x, z, y, phase } of motes) {
      mote.position.set(x + Math.sin(time * .65 + phase) * .21, y + Math.sin(time * .92 + phase) * .23, z + Math.cos(time * .66 + phase) * .19);
      mote.rotation.y = time + phase;
    }
  }
  function dispose() {
    for (const child of root.children) if (child.isInstancedMesh) child.dispose();
    geom.dispose();
    crystalGeometry.dispose();
    crystalMaterial.dispose();
    haloMaterial.dispose();
    haloTexture.dispose();
    mistMaterial?.dispose();
    moteMaterial.dispose();
    for (const material of materials) material.dispose();
  }
  return { root, animate, dispose };
}
