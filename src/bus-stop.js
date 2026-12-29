import * as THREE from 'three';

export const busStopSpawn = { x: -2.1, z: 3.85 };
export const busStopBoardingPoint = { x: -1.42, z: 1.18 };
export const stationWalkPoint = { x: -2.1, z: 2.0 };
export const stationApproachPoint = { x: -2.1, z: -5.85 };
export const stationDoorPoint = { x: 4.25, z: -6.2 };
export const busStopTheme = {
  id: 'bus-stop', sky: '#59627b', sun: '#f6c99e', sunPower: 1.35,
  ambient: '#c5c1d2', groundLight: '#515260', magic: '#f1d59b',
};

export const busStopCameraShots = {
  wide: { target: [0, 1.05, -1.8], mobileTarget: [.8, 1.05, -2.8], offset: [7.8, 7.4, 13.2], desktopSpan: 11.6, mobileSpan: 17.0 },
  busarrival: { target: [0, 1.05, -1.8], mobileTarget: [-1.9, -2.0, .65], offset: [7.8, 7.4, 13.2], desktopSpan: 11.6, mobileSpan: 12.5 },
  shelter: { target: [-1.8, -.4, 2.3], mobileTarget: [-2.1, 1.1, 6.0], offset: [4.4, 4.1, 7.2], desktopSpan: 6.5, mobileSpan: 8.6 },
  station: { target: [2.4, 1.5, -5.6], offset: [-5.7, 4.4, 8.6], desktopSpan: 8.0, mobileSpan: 10.5 },
  cars: { target: [1.3, 1.05, -4.2], offset: [6.8, 4.5, 8.0], desktopSpan: 7.4, mobileSpan: 10.0 },
  storefront: { target: [4.6, 1.45, -6.3], mobileTarget: [4.6, 1.55, -6.2], offset: [-5.8, 4.8, 9.2], desktopSpan: 8.0, mobileSpan: 10.5 },
  stationwalk: { target: [.3, 1.1, -2.0], mobileTarget: [1.6, 1.1, -2.8], offset: [-6.3, 5.0, 9.2], desktopSpan: 11.0, mobileSpan: 16.5 },
  bus: { target: [-1.9, 1.35, .65], mobileTarget: [-1.9, -2.0, .65], offset: [-6.0, 5.3, 10.2], desktopSpan: 6.7, mobileSpan: 12.5 },
  boarding: { target: [-1.5, 1.05, 1.85], mobileTarget: [-1.5, -2.0, 1.85], offset: [4.6, 3.9, 7.3], desktopSpan: 5.7, mobileSpan: 12.5 },
};

const BUS_STOP_X = -1.8;
const BUS_STOP_Z = .65;
const PASSING_CAR_Z = -2.25;
const BUS_START_X = 16.5;
const BUS_ARRIVAL_TIME = 3.1;
const DOOR_OPEN_TIME = 1.05;
const DOOR_CLOSE_TIME = 1.15;
const BUS_DEPARTURE_TIME = 2.2;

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
    box(group, 0, .6, 0, 4.2, .64, 1.72, color);
    box(group, -.12, 1.06, 0, 2.28, .56, 1.42, '#b4d0d1');
    box(group, -.12, 1.08, .73, 1.68, .38, .035, '#617e8a', { castShadow: false });
    box(group, -.12, 1.08, -.73, 1.68, .38, .035, '#617e8a', { castShadow: false });
    box(group, -1.93, .65, .88, .18, .16, .035, '#f4d99c', { castShadow: false });
    box(group, 1.93, .65, .88, .18, .16, .035, '#d27b6d', { castShadow: false });
    const wheels = [];
    for (const x of [-1.28, 1.28]) for (const z of [-.81, .81]) wheels.push(wheel(group, x, z, .32));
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
  box(root, 0, .025, -.15, 20, .05, 6.4, '#4b505b', { castShadow: false });
  box(root, 0, .11, 3.05, 20, .22, .36, '#c9bca6');
  box(root, 0, .10, -3.35, 20, .2, .35, '#c9bca6');
  for (const x of [-8.2, -5.4, -2.6, .2, 3.0, 5.8, 8.6]) {
    box(root, x, .06, -.8, 1.2, .035, .14, '#e7dbb7', { castShadow: false });
  }
  for (const x of [-.2, .4, 1.0, 1.6, 2.2]) {
    box(root, x, .065, -.15, .3, .04, 5.45, '#ded9ca', { castShadow: false });
  }
  box(root, 0, .04, 3.7, 20, .08, 2.05, '#baaa97');
  box(root, 0, .035, -6.4, 20, .07, 5.9, '#a99c8e');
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

  // The 10.2m bus, 4.2m cars and 1.6m child now share realistic traffic and station clearances.
  box(root, 1.8, 3.72, -4.95, 10.0, .24, 3.45, '#d7a968');
  box(root, 1.8, 3.56, -4.95, 9.7, .08, 3.2, '#e9d4a9');
  for (const x of [-3.0, 6.6]) for (const z of [-6.1, -3.8]) {
    box(root, x, 1.79, z, .18, 3.58, .18, '#77716c');
  }

  // Store shell with a clear entrance opening on the road-facing side.
  box(root, 5.65, .12, -8.15, 4.1, .24, 2.75, '#a99a88');
  box(root, 5.65, 1.48, -9.55, 4.3, 2.7, .15, '#d8c7ae');
  for (const x of [3.57, 7.73]) box(root, x, 1.48, -8.15, .15, 2.7, 2.85, '#d8c7ae');
  box(root, 5.65, 2.92, -8.15, 4.3, .18, 2.95, '#826970');
  box(root, 3.57, 1.47, -6.675, .14, 2.94, .15, '#d8c7ae');
  box(root, 6.32, 1.47, -6.675, 2.95, 2.94, .15, '#d8c7ae');
  box(root, 4.25, 2.57, -6.675, 1.2, .74, .15, '#d8c7ae');
  box(root, 4.25, 1.1, -6.85, 1.05, 2.2, .04, '#354149', { castShadow: false });
  box(root, 4.25, .09, -6.55, 1.2, .18, .4, '#bdb5a4');
  for (const x of [3.65, 4.85]) box(root, x, 1.12, -6.57, .08, 2.24, .12, '#e6d6bc');
  box(root, 4.25, 2.24, -6.57, 1.28, .08, .12, '#e6d6bc');
  box(root, 6.25, 1.48, -6.56, 2.45, 1.12, .045, '#5f7b88', { castShadow: false });
  for (const x of [5.03, 7.47]) box(root, x, 1.48, -6.52, .12, 1.12, .06, '#e6d6bc', { castShadow: false });
  box(root, 6.25, 2.95, -6.58, 2.8, .52, .12, '#cf855b');
  box(root, 6.25, 2.95, -6.50, 2.1, .16, .035, '#f6e5bf', { castShadow: false });
  box(root, 6.15, .88, -7.45, 2.3, .88, .28, '#8c7154');
  for (const x of [5.35, 5.95, 6.55, 7.15]) box(root, x, 1.35, -7.39, .3, .38, .24, '#b77d5e', { castShadow: false });

  for (const x of [-.65, 1.35, 3.35]) {
    box(root, x, .78, -5.75, .7, 1.38, .62, '#d6d0c4');
    box(root, x, 1.44, -5.75, .64, .16, .56, '#71949a');
    box(root, x, .74, -5.75, .35, .35, .66, '#b8ae9d');
    box(root, x + .4, 1.12, -5.75, .035, .45, .04, '#444951');
  }
  const attendant = makePerson(-3.0, 0, -4.55, '#73918c', '#4d5964');
  attendant.armPivot.rotation.z = -.42;
  const stationCar = makeCar('#c87864');
  stationCar.group.position.set(.6, 0, -4.4);
  const secondCar = makeCar('#d2b56f');
  secondCar.group.position.set(4.7, 0, -4.4);
  secondCar.group.scale.setScalar(.85);

  // A slow car passes the pumps and keeps the station alive during the waiting shots.
  const passingCar = makeCar('#7d99a1');
  const passingWheels = passingCar.wheels;

  // A bus is about 2.8m high and 10m long, with a full-height doorway.
  const bus = new THREE.Group();
  root.add(bus);
  box(bus, 0, 1.52, 0, 10.2, 2.45, 2.55, '#638d8e');
  box(bus, 0, .72, 0, 10.16, .55, 2.58, '#d8d7c6');
  box(bus, 0, 2.76, 0, 10.0, .14, 2.42, '#567a7c');
  for (const x of [-4.2, -2.7, 2.7, 4.2]) {
    box(bus, x, 1.93, 1.291, 1.08, .94, .045, '#b8d2d1', { castShadow: false });
    box(bus, x, 1.93, -1.291, 1.08, .94, .045, '#b8d2d1', { castShadow: false });
  }
  box(bus, -5.105, 1.95, 0, .05, 1.16, 2.0, '#a9c8ca', { castShadow: false });
  box(bus, -5.11, .88, .9, .06, .18, .34, '#f7e2a8', { castShadow: false });
  box(bus, -5.11, .88, -.9, .06, .18, .34, '#f7e2a8', { castShadow: false });
  for (const x of [-3.35, 3.35]) for (const z of [-1.2, 1.2]) {
    const tire = new THREE.Mesh(wheelGeometry, material('#293039'));
    tire.scale.setScalar(.42 / .28);
    tire.position.set(x, .43, z);
    bus.add(tire);
  }
  box(bus, 0, 1.49, 1.292, 1.9, 2.14, .035, '#29363d', { castShadow: false });
  box(bus, 0, .38, 1.34, 1.9, .16, .18, '#aeb8b1', { castShadow: false });
  for (const x of [-.98, .98]) box(bus, x, 1.49, 1.35, .1, 2.2, .08, '#e1e4d9', { castShadow: false });
  box(bus, 0, 2.59, 1.35, 2.05, .1, .08, '#e1e4d9', { castShadow: false });
  const leftDoor = box(bus, -.43, 1.49, 1.35, .86, 1.94, .07, '#dce5df', { castShadow: false });
  const rightDoor = box(bus, .43, 1.49, 1.35, .86, 1.94, .07, '#dce5df', { castShadow: false });
  const leftDoorWindow = box(bus, -.43, 1.68, 1.392, .58, .86, .025, '#62868d', { castShadow: false });
  const rightDoorWindow = box(bus, .43, 1.68, 1.392, .58, .86, .025, '#62868d', { castShadow: false });
  const busWheels = [...bus.children].filter((child) => child.geometry === wheelGeometry);
  bus.position.set(BUS_START_X, 0, BUS_STOP_Z);
  bus.visible = false;

  const chocolate = new THREE.Group();
  root.add(chocolate);
  box(chocolate, 0, 0, 0, .4, .17, .2, '#6d3c32', { castShadow: false });
  box(chocolate, 0, .01, .111, .4, .075, .035, '#d3a04b', { castShadow: false });
  chocolate.visible = false;
  const chocolateOffset = new THREE.Vector3(.38, 1.03, .28);
  const chocolatePosition = new THREE.Vector3();
  const worldUp = new THREE.Vector3(0, 1, 0);

  const stationLight = new THREE.PointLight('#ffe0a5', 2.3, 8, 2);
  stationLight.position.set(1.5, 3.15, -5.2);
  root.add(stationLight);
  lights.push(stationLight);

  let beat = 'waiting';
  let beatStarted = performance.now() / 1000;
  let lastTime = beatStarted;
  let doorOpen = 0;
  let busX = BUS_START_X;
  let carriesChocolate = false;

  function setBeat(nextBeat, motion = true) {
    beat = nextBeat;
    beatStarted = lastTime;
    if (nextBeat === 'station-entry') {
      carriesChocolate = false;
    } else if (nextBeat === 'chocolate' || nextBeat === 'station-exit') {
      carriesChocolate = true;
    } else if (nextBeat === 'bus-arriving') {
      bus.visible = true;
      busX = motion ? BUS_START_X : BUS_STOP_X;
      doorOpen = 0;
      if (!motion) beat = 'bus-stopped';
    } else if (nextBeat === 'doors-open') {
      bus.visible = true;
      busX = BUS_STOP_X;
      doorOpen = motion ? 0 : 1;
      if (motion) beat = 'doors-opening';
      else beat = 'bus-stopped';
    } else if (nextBeat === 'boarding') {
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

  function animate(time, motion = true, characterRoot = null) {
    lastTime = time;
    if (carriesChocolate && characterRoot?.visible) {
      chocolatePosition.copy(chocolateOffset).multiplyScalar(characterRoot.scale.x)
        .applyAxisAngle(worldUp, characterRoot.rotation.y)
        .add(characterRoot.position);
      chocolate.position.copy(chocolatePosition);
      chocolate.rotation.y = characterRoot.rotation.y;
      chocolate.visible = true;
    } else chocolate.visible = false;

    if (motion) {
      passingCar.group.position.set(10 - ((time * 1.9) % 20), 0, PASSING_CAR_Z);
      for (const tire of passingWheels) tire.rotation.z = time * 3.8;
      attendant.armPivot.rotation.z = -.42 + Math.sin(time * 2.2) * .18;
    } else {
      passingCar.group.position.set(4.8, 0, PASSING_CAR_Z);
      attendant.armPivot.rotation.z = -.42;
    }

    if (beat === 'bus-arriving') {
      const raw = motion ? THREE.MathUtils.clamp((time - beatStarted) / BUS_ARRIVAL_TIME, 0, 1) : 1;
      const eased = raw * raw * (3 - 2 * raw);
      busX = THREE.MathUtils.lerp(BUS_START_X, BUS_STOP_X, eased);
      if (raw === 1) beat = 'bus-stopped';
    } else if (beat === 'doors-opening') {
      doorOpen = motion ? THREE.MathUtils.clamp((time - beatStarted) / DOOR_OPEN_TIME, 0, 1) : 1;
      if (doorOpen === 1) beat = 'bus-stopped';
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
    leftDoor.position.x = leftDoorWindow.position.x = -.43 - doorOpen;
    rightDoor.position.x = rightDoorWindow.position.x = .43 + doorOpen;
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
