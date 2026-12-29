import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { floorBands, furniture, projectionScreen, projectorMount, roomBounds, roomPlan, storyDock, storyLaptop, storySensor, tabletopGameBoy } from './room-layout.js';

const wood = ['#805237', '#87573a', '#8e5d3e', '#935e3d', '#996347', '#a16b4b', '#a37051'];
const walnut = '#67432f';
const oak = '#d7ac7d';
const ink = '#292a2b';
const plaster = '#d6c6b5';
const cabinet = '#e5ddd0';
const paper = '#f1eadc';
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

  const { minX: left, maxX: right, minZ: back, maxZ: front } = roomBounds;
  const { partitionX, partitionEnd, hallEnd, nookX, nicheEnd, screenX, kitchenStart } = roomPlan;
  const wallHeight = 3.26;
  for (const { x0, x1, z0, z1 } of floorBands) {
    slab(x0, x1, z0, z1, -.28, .18, '#47362b');
    slab(x0, x1, z0, z1, -.135, .12, '#a27859');
    const rows = Math.ceil((z1 - z0) / .31);
    const rowWidth = (z1 - z0) / rows;
    const woodEnd = z0 === kitchenStart ? 1.53 : x1;
    for (let row = 0; row < rows; row++) {
      const z = z0 + (row + .5) * rowWidth;
      for (let x = x0; x < woodEnd;) {
        const length = x === x0 ? .72 + random() * 1.45 : 1.48 + random() * 1.42;
        const remaining = woodEnd - x;
        const w = remaining < length + .24 ? remaining : length;
        const tone = Math.floor(random() * wood.length);
        box(x + w / 2, -.036, z, w - .005, .072, rowWidth - .006, wood[tone]);
        const grainLength = w * (.22 + random() * .43);
        box(x + w * .51, .0005, z + (random() - .5) * rowWidth * .66, grainLength, .001, .008, wood[Math.max(0, tone - 1)], 'trim');
        x += w;
      }
    }
  }
  const kitchenFloorX = 1.53;
  const slate = ['#42413f', '#484643', '#514e4a', '#474441'];
  slab(kitchenFloorX, right, kitchenStart, front, -.041, .067, '#393733');
  const tileW = (right - kitchenFloorX) / 8, tileD = (front - kitchenStart) / 8;
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    box(kitchenFloorX + (col + .5) * tileW, -.025, kitchenStart + (row + .5) * tileD,
      tileW - .013, .050, tileD - .013, slate[(row * 3 + col * 5 + Math.floor(col / 3)) % slate.length]);
  }

  function wall(x0, x1, z0, z1, height = wallHeight, color = plaster) {
    slab(x0, x1, z0, z1, height / 2, height, color);
    slab(x0, x1, z0, z1, height + .014, .028, '#b8a391', 'trim');
  }
  wall(partitionX - .15, nookX + .15, back - .17, back);
  wall(partitionX - .09, partitionX + .09, back, -1.11, 2.92, '#e1d3c4');
  wall(partitionX - .09, partitionX + .09, -1.11, partitionEnd, .94, '#e1d3c4');
  wall(left, partitionX - .09, hallEnd - .15, hallEnd, 2.83, '#e3d8c8');
  wall(nookX, nookX + .15, back, nicheEnd, 2.92, '#ddd0c2');
  wall(screenX, nookX + .15, nicheEnd, nicheEnd + .16, 2.92, '#ddd0c2');
  wall(screenX, screenX + .16, nicheEnd + .16, kitchenStart, 2.92, '#c7b2a1');
  wall(screenX, right + .15, kitchenStart - .16, kitchenStart, 2.73, '#ded5c7');
  wall(right, right + .15, kitchenStart, front - .16, 2.76, '#d7cabc');
  box(partitionX + .1, .085, (back + partitionEnd) / 2, .043, .17, partitionEnd - back, '#ae907c');
  box((partitionX + nookX) / 2, .08, back + .025, nookX - partitionX, .16, .046, '#ac8c75');

  // Closed interior door at the end of the hall. The divider stops by the sofa.
  const entryDoorX = -4.87;
  box(entryDoorX, 1.196, hallEnd + .04, 1.23, 2.41, .052, '#b7ac9f');
  box(entryDoorX, 1.18, hallEnd + .083, 1.10, 2.30, .043, '#f2eadd');
  box(entryDoorX + .31, 1.12, hallEnd + .12, .107, .042, .056, '#89857c', 'trim');
  box(entryDoorX, .195, hallEnd + .112, .63, .075, .017, '#c2b5a5', 'trim');
  box(entryDoorX, .014, hallEnd + .57, 1.14, .028, .52, '#968578', 'soft');

  // Balcony door between two windows; sheer curtains and low radiators flank it.
  const windowZ = back + .042, windowX = .03;
  const windowW = 5.37, doorW = 1.42;
  box(windowX, 1.86, windowZ, windowW, 2.46, .06, '#a7998b');
  for (const dir of [-1, 1]) {
    const w = (windowW - doorW) / 2;
    const x = windowX + dir * (doorW / 2 + w / 2);
    box(x, 1.88, windowZ + .036, w - .06, 2.32, .052, '#e7e0d3');
    box(x, 1.88, windowZ + .068, w - .19, 2.18, .027, '#749393', 'glow');
    box(x, 2.40, windowZ + .083, w - .21, 1.12, .010, '#a7bdb7', 'glow');
    box(x, 1.43, windowZ + .097, w - .10, .055, .052, paper);
    box(x, .685, windowZ + .132, w, .074, .26, paper);
    box(x, .333, windowZ + .16, w - .155, .46, .18, '#e3dbcf', 'soft');
    for (let i = -7; i <= 7; i++) box(x + i * .108, .333, windowZ + .259, .019, .40, .029, '#f2e9db', 'trim');
    for (let i = 0; i < 13; i++) {
      const curtainX = windowX + dir * (.84 + i * .145);
      const height = 2.67 + Math.sin(i * 1.49) * .045;
      box(curtainX, 3.12 - height / 2, windowZ + .206 + (i % 2) * .059,
        .152, height, .135, i % 2 ? '#f0ebe4' : '#dbd6d1', 'soft');
    }
  }
  box(windowX, 1.53, windowZ + .083, doorW, 3.02, .10, paper);
  box(windowX, 1.56, windowZ + .141, doorW - .19, 2.77, .035, '#4b6a6e', 'glow');
  box(windowX, 2.24, windowZ + .164, doorW - .23, 1.37, .013, '#87a8a9', 'glow');
  box(windowX, .63, windowZ + .164, doorW - .23, .62, .014, '#654f44', 'glow');
  box(windowX, .944, windowZ + .178, doorW - .20, .053, .042, '#9ba6a2', 'trim');
  box(windowX + .51, 1.49, windowZ + .202, .115, .052, .07, '#d9ded5', 'trim');
  box(windowX, .035, windowZ + .18, doorW + .11, .070, .32, '#c3b4a1', 'trim');
  box(windowX, .015, windowZ + .76, 1.18, .030, .48, '#494844', 'soft');
  box(windowX, 3.16, windowZ + .259, 5.89, .055, .057, '#665b52');

  // Projection wall faces the sectional. Its short return forms the plant and guitar niche.
  const screenZ = (nicheEnd + kitchenStart) / 2;
  box(screenX - .026, 1.46, screenZ, .057, 2.89, kitchenStart - nicheEnd - .22, '#413027');
  const slatColors = [walnut, '#85583b', '#9d6a48', '#73503b', '#8f5e40'];
  for (let i = 0; i < 42; i++) {
    box(screenX - .065, 1.46, screenZ + (i - 20.5) * .089, .071, 2.87, .062, slatColors[i % slatColors.length]);
  }
  box(screenX - .119, 1.70, screenZ + .025, .049, 1.94, 3.40, '#ae9a83');
  // The screen surface is a separate mesh so a live projection can replace it.
  box(screenX - .155, .737, screenZ + .025, .050, .034, 3.41, '#817261');
  for (const z of [-3.02, -1.94]) {
    box(partitionX + .123, 1.88, z, .094, 1.51, .81, '#292522');
    box(partitionX + .185, 1.88, z, .052, 1.44, .75, '#9a6849');
    for (let row = -7; row <= 7; row++) {
      box(partitionX + .217, 1.88 + row * .087, z + Math.sin(row * .65) * .045, .016, .024,
        .47 + Math.cos(row * .42) * .115, '#453128', 'trim');
    }
  }
  const { sofa, chaise, table } = furniture;
  function speakerModel(speaker) {
    box(speaker.x, .51, speaker.z, speaker.w, 1.02, speaker.d, walnut, 'soft');
    box(speaker.x - speaker.w / 2, .47, speaker.z, .031, .87, speaker.d - .059, '#2a2b28');
    box(speaker.x - speaker.w / 2 - .018, .254, speaker.z + .16, .014, .027, .035, '#a39152', 'trim');
  }
  speakerModel(furniture.speaker);
  speakerModel(furniture.screenSpeaker);

  box(projectorMount.x, projectorMount.y + .39, projectorMount.z, .50, .04, .36, '#5c5f5c', 'trim');
  box(projectorMount.x, projectorMount.y + .195, projectorMount.z, .075, .39, .075, '#444745', 'trim');
  box(projectorMount.x, projectorMount.y, projectorMount.z, .52, .18, .36, '#777a76', 'soft');
  box(projectorMount.x + .265, projectorMount.y, projectorMount.z, .026, .105, .20, '#4a4e4b', 'trim');
  box(projectorMount.x + .281, projectorMount.y, projectorMount.z, .014, .06, .115, '#181c1d', 'soft');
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
  box(sofa.x + .028, .63, sofa.z - sofa.d / 2 + .14, sofa.w - .055, .625, .247, '#74767d', 'soft');
  box(sofa.x - .213, .59, chaise.z + chaise.d / 2 - .12, 1.07, .536, .19, '#70737a', 'soft');
  for (let i = 0; i < 3; i++) {
    const z = sofa.z - 1.48 + i * 1.03;
    box(sofa.x + .146, .556, z, 1.228, .234, .993, i % 2 ? '#84868a' : '#8a8b8e', 'soft');
    box(sofa.x + .723, .562, z, .02, .014, .91, '#959497', 'trim');
    box(sofa.x - .431, .937, z, .337, .585, .980, i % 2 ? '#818286' : '#898a8d', 'soft', 0, 0, .184);
  }
  box((sofa.x - .413 + chaiseEdge) / 2, .558, chaise.z - .013, chaiseEdge - sofa.x + .386, .237, chaise.d - .072, '#83858a', 'soft');
  box(sofa.x - .441, .943, chaise.z - .009, .336, .593, .915, '#898a8c', 'soft', 0, 0, .166);
  box(sofa.x - .19, .883, sofa.z - .81, .230, .422, .406, '#d7b99b', 'soft', -.122, -.214, .244);
  box(sofa.x - .18, .855, chaise.z + .24, .245, .385, .410, '#acabad', 'soft', .047, .194, .258);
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

  const pocketAngle = -.23;
  const pocketSin = Math.sin(pocketAngle), pocketCos = Math.cos(pocketAngle);
  const pocketBox = (x, y, z, w, h, d, color, kind) =>
    box(tabletopGameBoy.x + x * pocketCos + z * pocketSin, tabletopGameBoy.y + y,
      tabletopGameBoy.z + z * pocketCos - x * pocketSin, w, h, d, color, kind, pocketAngle);
  pocketBox(0, .036, 0, .326, .072, .523, '#bdbbb6', 'soft');
  pocketBox(0, .072, -.083, .267, .024, .226, '#53596a', 'soft');
  pocketBox(0, .087, -.083, .168, .009, .137, '#98ad56', 'glow');
  pocketBox(-.106, .09, -.113, .024, .009, .025, '#aa444b', 'glow');
  pocketBox(-.081, .079, .102, .095, .015, .034, '#31333c', 'trim');
  pocketBox(-.081, .079, .102, .034, .015, .095, '#31333c', 'trim');
  pocketBox(.059, .082, .127, .045, .023, .046, '#77345b', 'soft');
  pocketBox(.112, .082, .094, .045, .023, .046, '#9d4c76', 'soft');
  for (let i = 0; i < 4; i++) pocketBox(.058 + i * .019, .073, .208, .008, .004, .031, '#777582', 'trim');

  // The kitchen turns away from the screen wall: a short microwave run, then
  // the longer sink run along the outside wall. The hob belongs on the island.
  function cabinetRun(run, main) {
    const w = main ? run.d : run.w, d = main ? run.w : run.d;
    const edge = d / 2;
    const local = (x, y, z, width, height, depth, color, kind) => {
      if (main) box(run.x - z, y, run.z + x, width, height, depth, color, kind, -Math.PI / 2);
      else box(run.x + x, y, run.z + z, width, height, depth, color, kind);
    };
    const number = main ? 5 : 3;
    const section = w / number;
    const tall = main ? section : 0;
    const countertop = w - tall;
    local(0, .068, 0, w - .12, .136, d - .15, '#594943');
    local(0, .56, -.028, w - .027, .9, d - .064, cabinet);
    local(-tall / 2, 1.06, 0, countertop, .105, d, '#956a48', 'soft');
    local(-tall / 2, 1.115, 0, countertop - .012, .018, d - .023, '#ad8059', 'trim');
    for (let i = 0; i < number; i++) {
      const x = (i + .5) * section - w / 2;
      if (main && i === number - 1) {
        local(x, 1.36, -.02, section - .015, 2.44, d - .038, cabinet);
        local(x, 1.37, edge - .02, section - .025, 2.40, .044, paper);
        local(x, 1.13, edge + .009, section - .04, .016, .016, '#b8aaa0', 'trim');
        local(x - section * .25, 1.60, edge + .026, .025, .24, .038, ink, 'trim');
        continue;
      }
      const dishwasher = main && i === 1;
      local(x, .575, edge - .032, section - .017, .833, .049, dishwasher ? '#8b8d89' : i % 2 ? cabinet : paper);
      local(x, .895, edge + .006, section * .39, .027, .038, dishwasher ? '#383b39' : '#51493f', 'trim');
      if (!main && i < 2) {
        for (const y of [.39, .64]) local(x, y, edge - .002, section - .03, .014, .012, '#b8a99d', 'trim');
      }
      const microwave = !main && i === 1;
      local(x, 2.17, -edge + .315, section - .016, .93, .57, cabinet);
      local(x, 2.17, -edge + .610, section - .028, .887, .038, microwave ? '#777771' : paper);
      if (microwave) {
        local(x - .061, 2.184, -edge + .640, section - .149, .381, .031, '#373d3d');
        local(x + section * .36, 2.14, -edge + .667, .033, .17, .032, '#adada4', 'trim');
      } else {
        local(x + section * .26, 1.89, -edge + .643, .032, .15, .043, '#51493f', 'trim');
        if (main && i > 1) {
          local(x, 2.315, -edge + .641, section - .135, .44, .016, '#919894');
          local(x, 2.315, -edge + .659, .031, .44, .013, paper, 'trim');
        }
      }
    }
    const tiles = ['#d6ccc2', '#ddd6cc', '#cfc2b4', '#e7ddd0'];
    for (let row = 0; row < 3; row++) for (let col = 0; col < number * 3 - (main ? 3 : 0); col++) {
      const tile = section / 3;
      local((col + .5) * tile - w / 2, 1.22 + row * .175, -edge + .052,
        tile - .01, .163, .042, tiles[(row + col * 3) % tiles.length], 'trim');
    }
    local(-tall / 2, 1.684, -edge + .49, countertop - .09, .022, .052, '#bcac8d', 'glow');
    if (main) {
      const x = w * .087, z = .10;
      local(x, 1.131, z, .655, .019, .497, '#898b84');
      local(x, 1.145, z, .557, .012, .389, '#546460');
      local(x - .155, 1.160, z, .229, .011, .327, '#71817a', 'trim');
      local(x + .072, 1.252, z - .294, .055, .266, .055, metal);
      local(x + .072, 1.379, z - .212, .058, .053, .214, '#a0a8a0', 'trim');
      local(x + .072, 1.348, z - .115, .052, .085, .053, metal);
    }
  }
  cabinetRun(furniture.kitchen, true);
  cabinetRun(furniture.kitchenSide, false);

  const island = furniture.island;
  const { d: width, w: depth } = island;
  const islandBox = (x, y, z, w, h, d, color, kind) =>
    box(island.x - z, y, island.z + x, w, h, d, color, kind, -Math.PI / 2);
  islandBox(0, .078, 0, width - .22, .155, depth - .20, '#554740', 'soft');
  islandBox(0, .574, 0, width - .12, .914, depth - .12, paper, 'soft');
  islandBox(0, 1.058, 0, width, .138, depth, '#8e6344', 'soft');
  islandBox(0, 1.123, 0, width - .042, .023, depth - .034, '#b0835e', 'soft');
  const hobX = .39, hobZ = -.09;
  islandBox(hobX, 1.142, hobZ, .97, .024, .67, '#292b2b', 'soft');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = hobX + sx * .215, z = hobZ + sz * .15;
    islandBox(x, 1.157, z, .265, .010, .247, '#676764', 'trim');
    islandBox(x, 1.166, z, .225, .010, .207, '#343636', 'soft');
  }
  islandBox(hobX + .36, 1.161, hobZ + .268, .073, .012, .035, '#bc856e', 'trim');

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


  const niche = furniture.nookCabinet;
  box(niche.x, .43, niche.z, niche.w - .05, .82, niche.d - .11, '#635047');
  box(niche.x, .88, niche.z, niche.w, .08, niche.d, '#9d7355', 'soft');
  for (const y of [.075, .432]) box(niche.x, y, niche.z, niche.w - .015, .048, niche.d, walnut, 'trim');
  for (let i = 0; i < 10; i++) {
    box(niche.x - .26, .61 + (i % 3) * .014, niche.z - .26 + i * .058,
      .10, .271 + (i % 3) * .028, .040, ['#a29479', '#4b4d46', '#8e7258', '#777b6c'][i % 4], 'trim');
  }
  plant(niche.x + .05, .92, niche.z - .13, .32, .49, '#c2a184');

  // The guitar leans in the niche beside the projection wall.
  const { x: guitarX, z: guitarZ } = furniture.guitar;
  box(guitarX, .33, guitarZ, .145, .35, .375, '#2e5570', 'soft');
  box(guitarX, .51, guitarZ - .025, .145, .271, .252, '#3d7092', 'soft');
  box(guitarX - .079, .377, guitarZ + .029, .028, .211, .143, '#e3d9c7', 'soft');
  box(guitarX + .078, .755, guitarZ - .034, .066, .568, .072, '#755440', 'trim', 0, 0, -.17);
  box(guitarX + .104, 1.054, guitarZ - .018, .092, .16, .118, '#b4895d', 'soft', 0, 0, -.17);
  box(guitarX - .088, .293, guitarZ - .013, .018, .043, .115, '#929896', 'trim');

  // Keep the planted tank geometry in its model coordinates; the room uses a
  // smaller standing tank and the same mapping for its glass, fish and bubbles.
  const aquarium = furniture.aquarium;
  const tank = { ...aquarium, w: 2.08, d: 1.04 };
  const tankSize = new THREE.Vector3(aquarium.w / tank.w, .83, aquarium.d / tank.d);
  const tankOrigin = new THREE.Vector3(tank.x * (1 - tankSize.x), 0, tank.z * (1 - tankSize.z));
  const tankTransform = new THREE.Matrix4().makeScale(...tankSize).setPosition(tankOrigin);
  const tankBatchStart = Object.fromEntries(Object.entries(batches).map(([kind, entries]) => [kind, entries.length]));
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
  for (const [kind, entries] of Object.entries(batches)) {
    for (let i = tankBatchStart[kind]; i < entries.length; i++) entries[i][0].premultiply(tankTransform);
  }
  const tankContents = new THREE.Group();
  tankContents.position.copy(tankOrigin);
  tankContents.scale.copy(tankSize);
  root.add(tankContents);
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

  // Story props are separate from the room's static batches so their visibility
  // can change without altering furniture geometry or navigation.
  const storyMaterial = (color, options = {}) => own(new THREE.MeshStandardMaterial({ color, roughness: .7, ...options }));
  const silver = storyMaterial('#bfc5c8', { metalness: .65, roughness: .38 });
  const dark = storyMaterial('#1b1e22');
  const cloth = storyMaterial('#b4aaa0', { roughness: 1 });
  const red = storyMaterial('#ff1a1a', { emissive: '#ff1a1a', emissiveIntensity: 2 });
  const display = own(new THREE.MeshBasicMaterial({ color: '#91d9f3' }));
  function propBox(parent, material, x, y, z, w, h, d, rotation = 0) {
    const mesh = new THREE.Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.x = rotation;
    parent.add(mesh);
    return mesh;
  }
  const sensor = new THREE.Group();
  sensor.position.set(storySensor.x, storySensor.y, storySensor.z);
  propBox(sensor, dark, 0, 0, 0, .30, .22, .16);
  propBox(sensor, red, 0, 0, .085, .085, .085, .015);
  const sensorLight = new THREE.PointLight('#ff1a1a', .8, 1.6, 2);
  sensorLight.position.set(0, 0, .16);
  sensor.add(sensorLight);
  root.add(sensor);

  const hiddenLaptop = new THREE.Group();
  hiddenLaptop.position.set(storyLaptop.x, 1.145, storyLaptop.z);
  propBox(hiddenLaptop, silver, 0, .025, 0, .59, .05, .40);
  propBox(hiddenLaptop, cloth, -.14, .063, 0, .37, .035, .46, .025);
  propBox(hiddenLaptop, cloth, -.31, .035, 0, .045, .10, .46, 0);
  root.add(hiddenLaptop);

  const dockLaptop = new THREE.Group();
  dockLaptop.position.set(storyDock.x, .56, storyDock.z);
  propBox(dockLaptop, silver, 0, .025, 0, .56, .05, .38);
  propBox(dockLaptop, dark, 0, .053, .02, .49, .009, .25);
  propBox(dockLaptop, silver, 0, .225, -.18, .56, .37, .035, -.12);
  propBox(dockLaptop, display, 0, .225, -.155, .49, .30, .01, -.12);
  root.add(dockLaptop);
  function setStoryState({ hasLaptop = false, cutsceneCompleted = false, cutsceneActive = false } = {}) {
    hiddenLaptop.visible = !hasLaptop;
    dockLaptop.visible = cutsceneActive || cutsceneCompleted;
  }
  setStoryState();

  const screenOriginal = own(new THREE.MeshBasicMaterial({ color: '#f2ebdd' }));
  const screenProjection = own(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  const screen = new THREE.Mesh(cube, screenOriginal);
  screen.position.set(projectionScreen.x, projectionScreen.y, projectionScreen.z);
  screen.scale.set(.021, 1.87, 3.33);
  root.add(screen);

  const projection = new THREE.Group();
  const beamStart = new THREE.Vector3(projectorMount.x + .29, projectorMount.y, projectorMount.z);
  const beamEnd = new THREE.Vector3(projectionScreen.x - .02, projectionScreen.y, projectionScreen.z);
  const beamAxis = beamEnd.clone().sub(beamStart);
  const beamMaterial = own(new THREE.MeshBasicMaterial({
    color: '#d8eaff', transparent: true, opacity: .055, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  }));
  const beam = new THREE.Mesh(own(new THREE.CylinderGeometry(1.38, .025, beamAxis.length(), 32, 1, true)), beamMaterial);
  beam.position.copy(beamStart).add(beamEnd).multiplyScalar(.5);
  beam.quaternion.setFromUnitVectors(up, beamAxis.clone().normalize());
  projection.add(beam);
  const dustPositions = [];
  for (let i = 0; i < 80; i++) {
    const t = .1 + random() * .85;
    const spread = t * .8;
    dustPositions.push(
      beamStart.x + beamAxis.x * t,
      beamStart.y + beamAxis.y * t + (random() - .5) * spread,
      beamStart.z + beamAxis.z * t + (random() - .5) * spread * 1.7,
    );
  }
  const dustGeometry = own(new THREE.BufferGeometry());
  dustGeometry.setAttribute('position', new THREE.Float32BufferAttribute(dustPositions, 3));
  const dustMaterial = own(new THREE.PointsMaterial({ color: '#e5f3ff', size: .025, transparent: true, opacity: .55, depthWrite: false }));
  const dust = new THREE.Points(dustGeometry, dustMaterial);
  projection.add(dust);
  const projectionLight = new THREE.PointLight('#b9d9ff', 2, 4, 2);
  projectionLight.position.copy(beamEnd).add(new THREE.Vector3(-.6, 0, 0));
  projection.add(projectionLight);
  projection.visible = false;
  root.add(projection);
  function setProjection(texture, enabled) {
    const active = Boolean(enabled && texture);
    screenProjection.map = active ? texture : null;
    screenProjection.needsUpdate = true;
    screen.material = active ? screenProjection : screenOriginal;
    projection.visible = active;
  }

  const glassMaterial = own(new THREE.MeshBasicMaterial({ color: '#6ec6ba', transparent: true, opacity: .14, depthWrite: false }));
  const waterMaterial = own(new THREE.MeshBasicMaterial({ color: '#48bfab', transparent: true, opacity: .13, depthWrite: false }));
  const lampMaterial = own(new THREE.MeshStandardMaterial({ color: '#8cf4ed', emissive: '#19dfd4', roughness: .43 }));
  function tankPart(material, x, y, z, w, h, d, order = 0) {
    const mesh = new THREE.Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.renderOrder = order;
    tankContents.add(mesh);
  }
  tankPart(glassMaterial, tx, 1.633, tz + .497, tank.w - .052, 1.052, .012, 2);
  tankPart(glassMaterial, tx + tank.w / 2 - .025, 1.633, tz, .012, 1.052, tank.d - .06, 2);
  tankPart(glassMaterial, tx - tank.w / 2 + .025, 1.633, tz, .012, 1.052, tank.d - .06, 2);
  tankPart(waterMaterial, tx, 2.131, tz - .041, tank.w - .068, .014, tank.d - .119, 3);
  tankPart(lampMaterial, tx, 2.148, tz + .377, tank.w - .15, .029, .051);
  tankPart(lampMaterial, tx, 2.148, tz - .408, tank.w - .15, .029, .051);
  const tankLight = new THREE.PointLight('#35e8dd', 0, 3.2, 2);
  tankLight.position.set(tx, 2.03, tz + .33).applyMatrix4(tankTransform);
  root.add(tankLight);
  const windowLight = new THREE.PointLight('#c2d5ee', 1.1, 4.1, 2);
  windowLight.position.set(windowX, 2.25, windowZ + .53);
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
  tankContents.add(swimmers);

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
  tankContents.add(bubbles);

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
    if (projection.visible) dust.position.y = Math.sin(swimTime * .8) * .045;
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
  return { root, animate, inspect, setStoryState, setProjection, dispose };
}
