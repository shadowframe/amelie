import * as THREE from 'three';

export const trainStationSpawn = { x: -2.0, z: 2.0 };
export const trainExitStart = { x: 0, z: -1.8 };
export const trainExitEnd = { x: 0, z: .7 };
export const trainStationTheme = {
  sky: '#7d91a4', sun: '#ffe2b7', sunPower: 1.55,
  ambient: '#d8dfe2', groundLight: '#6f7776', magic: '#f1d59b',
};
export const trainStationCameraShots = {
  platform: { target: [-.8, 1.05, -.35], mobileTarget: [-1.4, -.4, 2.0], offset: [6.8, 5.8, 10.2], desktopSpan: 8.5, mobileSpan: 11.5 },
  trainArrival: { target: [.7, 1.15, -.7], mobileTarget: [.4, -.8, -.2], offset: [7.6, 6.0, 10.5], desktopSpan: 10.5, mobileSpan: 14.0 },
  destinationArrival: { target: [2.8, 1.15, -.7], mobileTarget: [.6, -1.7, -.2], offset: [7.6, 6.0, 10.5], desktopSpan: 9, mobileSpan: 10 },
};

const TRAIN_START_X = 20;
const TRAIN_STOP_X = -1;
const ARRIVAL_SECONDS = 4;
const DOOR_SECONDS = 1;

export function makeTrainStation({ destination = false } = {}) {
  const root = new THREE.Group();
  const cube = new THREE.BoxGeometry();
  const cylinder = new THREE.CylinderGeometry(.3, .3, .2, 12);
  cylinder.rotateX(Math.PI / 2);
  const materials = new Map();
  function mat(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .86 }));
    return materials.get(color);
  }
  function box(parent, x, y, z, width, height, depth, color, shadow = true) {
    const mesh = new THREE.Mesh(cube, mat(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // A cutaway platform runs beside two rails; the camera looks from the platform side.
  box(root, 0, -.2, 0, 24, .4, 11, '#8a8b81');
  box(root, 0, -.01, -2.2, 24, .13, 3.2, '#5d6060');
  for (let x = -11.5; x <= 11.5; x += .75) box(root, x, .08, -2.2, .28, .13, 2.25, '#6c5650');
  for (const z of [-2.95, -1.45]) {
    box(root, 0, .17, z, 24, .1, .11, '#989d99');
    box(root, 0, .23, z, 24, .035, .055, '#c6c8bd', false);
  }
  box(root, 0, .12, 1.5, 24, .24, 4.2, '#c9c4b8');
  box(root, 0, .25, -.53, 24, .035, .15, '#f2d578', false);
  for (let x = -11; x <= 11; x += 2.4) box(root, x, .255, -.77, 1.35, .02, .08, '#f6eee0', false);
  for (let x = -11; x <= 11; x += 1.4) box(root, x, .245, 1.4, .025, .02, 3.8, '#b3afa4', false);

  // Shelter, seats, station marker and lamps establish a readable waiting area.
  box(root, -4.1, 2.65, 2.0, 4.1, .18, 1.85, '#71929c');
  box(root, -4.1, 2.53, 2.0, 3.94, .08, 1.72, '#c5d3c9');
  for (const x of [-5.95, -2.25]) for (const z of [1.32, 2.68]) box(root, x, 1.4, z, .1, 2.55, .1, '#596d71');
  box(root, -4.1, .82, 2.35, 2.7, .14, .6, '#997365');
  box(root, -4.1, 1.22, 2.61, 2.7, .14, .14, '#997365');
  for (const x of [-5.15, -3.05]) box(root, x, .47, 2.35, .11, .7, .14, '#64524d');
  let signTexture;
  let signMaterial;
  if (destination) {
    for (const x of [3.1, 5.9]) box(root, x, 1.48, 2.75, .12, 2.85, .12, '#5f7072');
    box(root, 4.5, 2.52, 2.75, 3.35, .9, .15, '#385d76');
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      canvas.width = 1024;
      canvas.height = 256;
      const context = canvas.getContext('2d');
      if (context) {
        context.fillStyle = '#385d76';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#ffffff';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.font = 'bold 100px sans-serif';
        context.fillText('Zirndorf', 512, 70);
        context.fillText('Kneippallee', 512, 184);
        signTexture = new THREE.CanvasTexture(canvas);
        signTexture.colorSpace = THREE.SRGBColorSpace;
        signMaterial = new THREE.MeshBasicMaterial({ map: signTexture });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.12, .78), signMaterial);
        sign.name = 'destination-sign';
        sign.position.set(4.5, 2.52, 2.831);
        root.add(sign);
      }
    }
  } else {
    box(root, 2.75, 1.48, 2.75, .12, 2.85, .12, '#5f7072');
    box(root, 2.75, 2.47, 2.75, 1.45, .68, .15, '#385d76');
    box(root, 2.75, 2.47, 2.66, 1.16, .08, .03, '#e8ede7', false);
  }
  for (const x of [-8.8, 7.3]) {
    box(root, x, 1.7, 2.8, .13, 3.35, .13, '#637173');
    box(root, x, 3.37, 2.66, .55, .14, .38, '#ece4ca');
  }
  box(root, 6.8, .65, 1.85, .65, 1.3, .62, '#70898a');
  box(root, 6.8, 1.34, 1.85, .72, .12, .68, '#526b6e');
  for (const x of [-8.4, 8.4]) {
    box(root, x, .4, -4.65, .25, .8, .25, '#795d4b');
    box(root, x, 1.1, -4.65, 1.4, 1.0, 1.2, '#82977d');
    box(root, x, 1.68, -4.65, .95, .65, .85, '#a3ad88');
  }

  // Two articulated-looking carriages, windows and doors; no borrowed train branding.
  const train = new THREE.Group();
  train.name = 'intro-train';
  root.add(train);
  const doors = [];
  for (const center of [-4.3, 4.3]) {
    const exitCar = destination && center === 4.3;
    if (exitCar) {
      // The near wall is built around a real doorway, rather than over a solid body.
      box(train, center, 1.65, -1.17, 8.35, 2.5, .11, '#d7e2db');
      // Close both ends between the side walls without reaching the sliding doors.
      for (const x of [center - 4.12, center + 4.12]) {
        box(train, x, 1.65, 0, .11, 2.5, 2.23, '#d7e2db');
      }
      box(train, .2375, 1.65, 1.17, .225, 2.5, .11, '#d7e2db');
      box(train, 5.075, 1.65, 1.17, 6.8, 2.5, .11, '#d7e2db');
      box(train, 1, 2.72, 1.17, 1.3, .36, .11, '#d7e2db');
      box(train, center, .37, 0, 8.35, .12, 2.45, '#aebeb8');
      for (const side of [-1, 1]) {
        const door = new THREE.Group();
        door.name = side < 0 ? 'train-door-left' : 'train-door-right';
        door.position.set(1 + side * .325, 0, 1.25);
        box(door, 0, 1.42, 0, .65, 2.0, .09, '#829ca4', false);
        box(door, 0, 1.8, .06, .46, .72, .025, '#b9d1cc', false);
        train.add(door);
        doors.push({ mesh: door, side });
      }
      box(train, 1, .32, 1.5, 1.3, .08, .65, '#aebeb8');
    } else {
      box(train, center, 1.65, 0, 8.35, 2.5, 2.45, '#d7e2db');
      box(train, center, .64, 0, 8.35, .35, 2.48, '#415a66');
      box(train, center, 1.0, 1.24, 8.25, .18, .04, '#be765b', false);
    }
    box(train, center, 2.94, 0, 8.15, .12, 2.25, '#7b9292');
    for (const x of [-2.9, -1.65, -.4, .85, 2.1]) {
      if (!exitCar || center + x - .47 >= 1.65) {
        box(train, center + x, 2.0, 1.24, .94, .84, .04, '#668897', false);
      }
      box(train, center + x, 2.0, -1.24, .94, .84, .04, '#668897', false);
    }
    box(train, center + 3.25, 1.46, 1.26, 1.06, 1.98, .05, '#829ca4', false);
    box(train, center + 3.25, 1.78, 1.295, .72, .8, .025, '#b9d1cc', false);
    for (const x of exitCar ? [-1.9, 2.8] : [-2.8, 2.8]) for (const z of [-1.08, 1.08]) {
      const wheel = new THREE.Mesh(cylinder, mat('#343c43'));
      wheel.position.set(center + x, .38, z);
      train.add(wheel);
    }
  }
  box(train, -8.55, 1.65, 0, .15, 2.36, 2.3, '#4d6971');
  box(train, -8.65, 2.05, 0, .08, .94, 1.85, '#7dabb4', false);
  for (const z of [-.78, .78]) box(train, -8.7, .8, z, .08, .18, .3, '#f9df9e', false);
  box(train, 0, .75, 0, .38, .5, 1.2, '#495b63');
  train.position.set(TRAIN_START_X, 0, -2.2);
  train.visible = false;

  let lastTime = 0;
  let startedAt = 0;
  let arriving = false;
  let opening = false;
  let doorStartedAt = 0;
  function setDoorProgress(progress) {
    for (const { mesh, side } of doors) mesh.position.x = 1 + side * (.325 + .65 * progress);
  }
  function setBeat(beat, motion = true) {
    if (beat === 'train-arriving') {
      train.visible = true;
      train.position.x = motion ? TRAIN_START_X : TRAIN_STOP_X;
      startedAt = lastTime;
      arriving = motion;
      opening = false;
      setDoorProgress(0);
    } else if (beat === 'train-doors-open' && destination) {
      train.visible = true;
      train.position.x = TRAIN_STOP_X;
      arriving = false;
      doorStartedAt = lastTime;
      opening = motion;
      setDoorProgress(motion ? 0 : 1);
    }
  }
  function animate(time, motion = true) {
    lastTime = time;
    if (arriving) {
      const progress = motion ? THREE.MathUtils.clamp((time - startedAt) / ARRIVAL_SECONDS, 0, 1) : 1;
      const eased = 1 - (1 - progress) ** 3;
      train.position.x = THREE.MathUtils.lerp(TRAIN_START_X, TRAIN_STOP_X, eased);
      if (progress === 1) arriving = false;
    }
    if (opening) {
      const progress = motion ? THREE.MathUtils.clamp((time - doorStartedAt) / DOOR_SECONDS, 0, 1) : 1;
      setDoorProgress(progress);
      if (progress === 1) opening = false;
    }
  }
  function dispose() {
    root.removeFromParent();
    cube.dispose();
    cylinder.dispose();
    const sign = root.getObjectByName('destination-sign');
    if (sign) sign.geometry.dispose();
    signTexture?.dispose();
    signMaterial?.dispose();
    for (const material of materials.values()) material.dispose();
  }
  return { root, setBeat, animate, dispose };
}
