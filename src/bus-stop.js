import * as THREE from 'three';

export const busStopSpawn = { x: -2.1, z: 3.85 };
export const busStopBoardingPoint = { x: -1.42, z: .87 };
export const busStopTheme = {
  id: 'bus-stop', sky: '#59627b', sun: '#f6c99e', sunPower: 1.35,
  ambient: '#c5c1d2', groundLight: '#515260', magic: '#f1d59b',
};

export const busStopCameraShots = {
  wide: { target: [0, 1.05, -1.8], mobileTarget: [.8, 1.05, -2.8], offset: [7.8, 7.4, 13.2], desktopSpan: 9.4, mobileSpan: 10.4 },
  shelter: { target: [-3.0, 1.1, 2.3], mobileTarget: [-2.1, 1.1, 6.0], offset: [4.4, 4.1, 7.2], desktopSpan: 5.9, mobileSpan: 8.6 },
  station: { target: [2.4, 1.5, -5.6], offset: [-5.7, 4.4, 8.6], desktopSpan: 6.1, mobileSpan: 8.9 },
  cars: { target: [1.3, 1.05, -4.2], offset: [6.8, 4.5, 8.0], desktopSpan: 5.8, mobileSpan: 8.7 },
  bus: { target: [-1.9, 1.15, .3], offset: [-6.0, 4.8, 9.6], desktopSpan: 6.2, mobileSpan: 8.8 },
  boarding: { target: [-1.5, 1.05, 1.15], offset: [4.6, 3.9, 7.3], desktopSpan: 5.7, mobileSpan: 8.5 },
};

const BUS_STOP_X = -1.8;
const BUS_START_X = 12.5;
const BUS_ARRIVAL_TIME = 3.1;
const DOOR_CLOSE_TIME = 1.15;
const BUS_DEPARTURE_TIME = 1.6;

export function makeBusStopScene() {
  const root = new THREE.Group();
  const cube = new THREE.BoxGeometry();
  const wheelGeometry = new THREE.CylinderGeometry(.28, .28, .15, 12);
  wheelGeometry.rotateX(Math.PI / 2);
  const materials = new Map();
  const lights = [];

  function material(color, roughness = .86) {
    const key = `${color}:${roughness}`;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness }));
    return materials.get(key);
  }

  function box(parent, x, y, z, width, height, depth, color, options = {}) {
    const mesh = new THREE.Mesh(cube, material(color, options.roughness));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? true;
    parent.add(mesh);
    return mesh;
  }

  function wheel(parent, x, z, radius = .28) {
    const mesh = new THREE.Mesh(wheelGeometry, material('#283038'));
    mesh.scale.setScalar(radius / .28);
    mesh.position.set(x, .36, z);
    parent.add(mesh);
    return mesh;
  }

  function makeCar(color, parent = root) {
    const group = new THREE.Group();
    parent.add(group);
    box(group, 0, .64, 0, 2.15, .62, 1.12, color);
    box(group, -.08, 1.02, 0, 1.16, .42, .92, '#b4d0d1');
    box(group, -.08, 1.02, .47, .78, .31, .035, '#617e8a', { castShadow: false });
    box(group, -.08, 1.02, -.47, .78, .31, .035, '#617e8a', { castShadow: false });
    box(group, -.97, .71, .575, .16, .16, .03, '#f4d99c', { castShadow: false });
    box(group, .98, .71, .575, .16, .16, .03, '#d27b6d', { castShadow: false });
    const wheels = [];
    for (const x of [-.68, .68]) for (const z of [-.53, .53]) wheels.push(wheel(group, x, z, .23));
    return { group, wheels };
  }

  function makePerson(x, y, z, jacket, pants) {
    const person = new THREE.Group();
    person.position.set(x, y, z);
    root.add(person);
    box(person, 0, .94, 0, .42, .65, .29, jacket);
    box(person, 0, 1.43, 0, .36, .38, .34, '#c78f6b');
    box(person, 0, 1.64, 0, .4, .12, .37, '#5f5b76');
    box(person, -.12, .35, 0, .15, .55, .17, pants);
    box(person, .12, .35, 0, .15, .55, .17, pants);
    const armPivot = new THREE.Group();
    armPivot.position.set(.25, 1.15, 0);
    person.add(armPivot);
    box(armPivot, .12, -.17, 0, .18, .44, .18, jacket);
    box(person, -.25, 1.03, 0, .16, .46, .17, jacket);
    box(person, -.07, 1.49, .185, .045, .045, .025, '#403e4a', { castShadow: false });
    box(person, .07, 1.49, .185, .045, .045, .025, '#403e4a', { castShadow: false });
    return { group: person, armPivot };
  }

  // Quiet suburban street: the bus stop is near the camera, the station across the road.
  box(root, 0, -.17, -1.6, 20, .34, 15, '#828479');
  box(root, 0, .025, -.15, 20, .05, 4.8, '#4b505b', { castShadow: false });
  box(root, 0, .11, 2.48, 20, .22, .36, '#c9bca6');
  box(root, 0, .10, -2.55, 20, .2, .35, '#c9bca6');
  for (const x of [-8.2, -5.4, -2.6, .2, 3.0, 5.8, 8.6]) {
    box(root, x, .06, -.15, 1.2, .035, .14, '#e7dbb7', { castShadow: false });
  }
  box(root, 0, .04, 3.7, 20, .08, 2.05, '#baaa97');
  box(root, 0, .035, -6.4, 20, .07, 5.5, '#a99c8e');
  box(root, -4.1, .075, 2.58, 3.4, .15, 1.45, '#d8cab5');

  // Shelter and bench.
  box(root, -4.15, 2.52, 2.7, 3.45, .18, 1.62, '#78909a');
  box(root, -4.15, 2.36, 2.7, 3.28, .08, 1.48, '#a5b7b5');
  for (const x of [-5.68, -2.62]) {
    box(root, x, 1.32, 2.16, .12, 2.55, .12, '#5e6c70');
    box(root, x, 1.32, 3.28, .12, 2.55, .12, '#5e6c70');
  }
  box(root, -4.15, .73, 3.0, 2.0, .13, .48, '#815f57');
  box(root, -4.15, 1.08, 3.2, 2.0, .12, .14, '#815f57');
  for (const x of [-4.92, -3.38]) box(root, x, .39, 3.0, .11, .66, .14, '#6a4e4a');
  box(root, -2.2, 1.55, 2.75, .12, 2.9, .12, '#586568');
  box(root, -2.2, 2.72, 2.75, .75, .68, .12, '#e9e2c7');
  box(root, -2.2, 2.72, 2.68, .11, .42, .035, '#50836e', { castShadow: false });
  box(root, -2.2, 2.72, 2.68, .42, .11, .035, '#50836e', { castShadow: false });

  // Station canopy, shop, pumps, attendant and cars.
  box(root, 1.4, 3.0, -5.5, 6.8, .24, 3.45, '#d7a968');
  box(root, 1.4, 2.84, -5.5, 6.5, .08, 3.2, '#e9d4a9');
  for (const x of [-1.5, 4.3]) for (const z of [-6.65, -4.35]) {
    box(root, x, 1.43, z, .18, 2.82, .18, '#77716c');
  }
  box(root, 5.65, 1.32, -8.15, 4.3, 2.64, 2.95, '#d8c7ae');
  box(root, 5.65, 2.72, -8.15, 4.45, .2, 3.08, '#826970');
  box(root, 5.65, 1.5, -6.62, 3.4, 1.04, .045, '#5f7b88', { castShadow: false });
  box(root, 4.75, 1.48, -6.58, .12, 1.0, .06, '#e6d6bc', { castShadow: false });
  box(root, 6.55, 1.48, -6.58, .12, 1.0, .06, '#e6d6bc', { castShadow: false });
  box(root, 5.65, 2.95, -6.58, 2.65, .52, .12, '#cf855b');
  box(root, 5.65, 2.95, -6.50, 2.1, .16, .035, '#f6e5bf', { castShadow: false });
  for (const x of [-.65, 1.35, 3.35]) {
    box(root, x, .78, -5.5, .7, 1.38, .62, '#d6d0c4');
    box(root, x, 1.44, -5.5, .64, .16, .56, '#71949a');
    box(root, x, .74, -5.5, .35, .35, .66, '#b8ae9d');
    box(root, x + .4, 1.12, -5.5, .035, .45, .04, '#444951');
  }
  const attendant = makePerson(.12, 0, -4.55, '#73918c', '#4d5964');
  attendant.armPivot.rotation.z = -.42;
  const stationCar = makeCar('#c87864');
  stationCar.group.position.set(1.6, 0, -4.6);
  const secondCar = makeCar('#d2b56f');
  secondCar.group.position.set(5.0, 0, -4.8);
  secondCar.group.scale.setScalar(.88);

  // A slow car passes the pumps and keeps the station alive during the waiting shots.
  const passingCar = makeCar('#7d99a1');
  const passingWheels = passingCar.wheels;

  // Bus starts beyond the right edge, then pulls into the stop on the near lane.
  const bus = new THREE.Group();
  root.add(bus);
  box(bus, 0, 1.42, 0, 5.9, 1.84, 2.18, '#638d8e');
  box(bus, 0, .73, 0, 5.88, .52, 2.2, '#d8d7c6');
  box(bus, 0, 2.36, 0, 5.72, .12, 2.03, '#567a7c');
  for (const x of [-2.35, -1.2, .1, 1.45, 2.45]) {
    if (Math.abs(x - .1) < .5) continue;
    box(bus, x, 1.77, 1.104, .88, .78, .045, '#b8d2d1', { castShadow: false });
    box(bus, x, 1.77, -1.104, .88, .78, .045, '#b8d2d1', { castShadow: false });
  }
  box(bus, -2.98, 1.78, 0, .045, .82, 1.58, '#a9c8ca', { castShadow: false });
  box(bus, -2.99, .9, .58, .08, .17, .3, '#f7e2a8', { castShadow: false });
  box(bus, -2.99, .9, -.58, .08, .17, .3, '#f7e2a8', { castShadow: false });
  for (const x of [-2.05, 2.05]) for (const z of [-1.06, 1.06]) {
    const tire = new THREE.Mesh(wheelGeometry, material('#293039'));
    tire.position.set(x, .42, z);
    bus.add(tire);
  }
  const leftDoor = box(bus, -.12, 1.34, 1.115, .34, 1.32, .045, '#d8e4dc', { castShadow: false });
  const rightDoor = box(bus, .24, 1.34, 1.115, .34, 1.32, .045, '#d8e4dc', { castShadow: false });
  const leftDoorWindow = box(bus, -.12, 1.39, 1.143, .23, .62, .012, '#78969a', { castShadow: false });
  const rightDoorWindow = box(bus, .24, 1.39, 1.143, .23, .62, .012, '#78969a', { castShadow: false });
  const busWheels = [...bus.children].filter((child) => child.geometry === wheelGeometry);
  bus.position.x = BUS_START_X;
  bus.visible = false;

  const stationLight = new THREE.PointLight('#ffe0a5', 2.3, 8, 2);
  stationLight.position.set(1.5, 2.5, -5.2);
  root.add(stationLight);
  lights.push(stationLight);

  let beat = 'waiting';
  let beatStarted = performance.now() / 1000;
  let lastTime = beatStarted;
  let doorOpen = 0;
  let busX = BUS_START_X;

  function setBeat(nextBeat, motion = true) {
    beat = nextBeat;
    beatStarted = lastTime;
    if (nextBeat === 'bus-arriving') {
      bus.visible = true;
      busX = motion ? BUS_START_X : BUS_STOP_X;
      doorOpen = 0;
      if (!motion) beat = 'bus-stopped';
    } else if (nextBeat === 'doors-open' || nextBeat === 'boarding') {
      bus.visible = true;
      busX = BUS_STOP_X;
      doorOpen = 1;
    } else if (nextBeat === 'doors-closing') {
      bus.visible = true;
      busX = BUS_STOP_X;
      doorOpen = 1;
      if (!motion) {
        doorOpen = 0;
        busX = BUS_START_X;
        bus.visible = false;
        beat = 'gone';
      }
    }
  }

  function animate(time, motion = true) {
    lastTime = time;
    if (motion) {
      passingCar.group.position.set(10 - ((time * 1.9) % 20), 0, -1.56);
      for (const tire of passingWheels) tire.rotation.z = time * 3.8;
      attendant.armPivot.rotation.z = -.42 + Math.sin(time * 2.2) * .18;
    } else {
      passingCar.group.position.set(4.8, 0, -1.56);
      attendant.armPivot.rotation.z = -.42;
    }

    if (beat === 'bus-arriving') {
      const raw = motion ? THREE.MathUtils.clamp((time - beatStarted) / BUS_ARRIVAL_TIME, 0, 1) : 1;
      const eased = raw * raw * (3 - 2 * raw);
      busX = THREE.MathUtils.lerp(BUS_START_X, BUS_STOP_X, eased);
      if (raw === 1) beat = 'bus-stopped';
    } else if (beat === 'doors-closing') {
      const raw = motion ? THREE.MathUtils.clamp((time - beatStarted) / DOOR_CLOSE_TIME, 0, 1) : 1;
      doorOpen = 1 - raw;
      if (raw === 1) {
        beat = 'departing';
        beatStarted = time;
      }
    } else if (beat === 'departing') {
      const raw = motion ? THREE.MathUtils.clamp((time - beatStarted) / BUS_DEPARTURE_TIME, 0, 1) : 1;
      const eased = raw * raw * (3 - 2 * raw);
      busX = THREE.MathUtils.lerp(BUS_STOP_X, BUS_START_X, eased);
      if (raw === 1) {
        bus.visible = false;
        beat = 'gone';
      }
    }

    bus.position.x = busX;
    leftDoor.position.x = leftDoorWindow.position.x = -.12 - doorOpen * .34;
    rightDoor.position.x = rightDoorWindow.position.x = .24 + doorOpen * .34;
    if (motion && (beat === 'bus-arriving' || beat === 'departing')) {
      for (const tire of busWheels) tire.rotation.z = time * 1.6;
    }
  }

  return {
    root,
    animate,
    setBeat,
    dispose() {
      root.removeFromParent();
      cube.dispose();
      wheelGeometry.dispose();
      for (const item of materials.values()) item.dispose();
      for (const light of lights) light.dispose?.();
    },
  };
}
