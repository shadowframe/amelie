import * as THREE from 'three';
import { makeCharacter } from './character.js';
import { makeLoot } from './loot.js';
import { makeWorld } from './world.js';
import { clampPoint, driveChase, move } from './movement.js';
import { getStandardGamepad, isGamepadButtonDown, standardGamepadButtons } from './gamepad.js';
import { makeNavigation } from './navigation.js';
import { makeRoom } from './room.js';
import { introBounds, introSpawn, introTheme, makeIntroRoom } from './intro-room.js';
import { flurstrasseActions, flurstrasseBounds, flurstrasseMotorcycleAction, flurstrasseObstacles, flurstrasseSpawn, flurstrasseTheme, makeFlurstrasse } from './flurstrasse.js';
import { busStopBoardingPoint, busStopCameraShots, busStopSpawn, busStopTheme, makeBusStopScene, stationApproachPoint, stationDoorPoint, stationWalkPoint } from './bus-stop.js';
import { makeTrainStation, trainExitEnd, trainExitStart, trainStationCameraShots, trainStationSpawn, trainStationTheme } from './train-station.js';
import { makeTrainCar, trainCarCameraShots, trainCarFacing, trainCarSeatY, trainCarSpawn, trainCarTheme } from './train-car.js';
import { aquariumPoint, roomBounds, roomObstacles, roomSpawn, roomTheme, tabletopGameBoy, storySensor, storyLaptop, storyDock, storyDoor } from './room-layout.js';
import { bounds, rune, runeReach, spawn } from './variants.js';
import { makeHeimscheisserCutscene } from './scenes/heimscheisserCutscene.js';

const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bedroomCameraShots = {
  'bedroom-approach': {
    target: [-.2, 1.0, -.05], mobileTarget: [-.2, 1.0, -.05],
    offset: [-3.2, 9.6, 7.6], desktopSpan: 5.4, mobileSpan: 8.2,
  },
  'bedroom-close': {
    target: [-.55, 1.0, -.05], mobileTarget: [-.55, 1.0, -.05],
    offset: [-1.4, 10.5, 4.6], desktopSpan: 4.55, mobileSpan: 7.0,
  },
};

export function makeGame(viewport, lootLayer, { handheldButton, cameraToggleButton, onNearbyAction, onHandheld, onPickup, onStoryAction }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.20;
  viewport.append(renderer.domElement);
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', '3D-Welt. WASD, linker Stick oder Steuerkreuz zum Bewegen. Shift oder L3 zum Rennen.');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 90);
  const offset = new THREE.Vector3(5.5, 8.4, 12.1);
  const defaultCameraOffset = new THREE.Vector3();
  const right = new THREE.Vector3(offset.z, 0, -offset.x).normalize();
  const forward = new THREE.Vector3(-offset.x, 0, -offset.z).normalize();
  const indoorNavigation = makeNavigation(roomBounds, roomObstacles);
  const streetNavigation = makeNavigation(flurstrasseBounds, flurstrasseObstacles);
  const target = new THREE.Vector3();
  const introShotTarget = new THREE.Vector3();
  const introShotOffset = new THREE.Vector3();
  const forestActions = [{ ...rune, reach: runeReach, id: 'rune' }];
  const roomActions = [{ ...tabletopGameBoy.approach, id: 'handheld' }, { ...aquariumPoint, id: 'aquarium' }];
  const storyPoints = [
    { id: 'sensor', label: 'Wand-Sensor', point: storySensor },
    { id: 'laptop', label: 'Laptop', point: storyLaptop },
    { id: 'dock', label: 'Laptop-Dock', point: storyDock },
    { id: 'door', label: 'Wohnungstür', point: storyDoor },
  ];
  const projectedHandheld = new THREE.Vector3();
  const storyButtons = storyPoints.map((entry) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'loot-label tabletop-game-boy';
    button.textContent = entry.label;
    button.hidden = true;
    handheldButton.parentElement.append(button);
    return { ...entry, button };
  });
  const sun = new THREE.DirectionalLight();
  sun.position.set(-6.5, 13, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13.6, right: 13.6, top: 14, bottom: -13, near: .5, far: 36 });
  sun.shadow.normalBias = .026;
  sun.shadow.bias = -.00017;
  sun.shadow.radius = 2;
  sun.target.position.set(0, 0, -3.2);
  const hemi = new THREE.HemisphereLight('#fff2d6', '#47604c', 2.1);
  const fill = new THREE.DirectionalLight('#c8e9da', .57);
  fill.position.set(4, 5, -8);
  scene.add(sun, sun.target, hemi, fill);

  const pointerRay = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const marker = new THREE.Group();
  const markerMaterial = new THREE.MeshBasicMaterial({ color: '#fff2ad', transparent: true, depthWrite: false, opacity: .8 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.20, .239, 24), markerMaterial);
  ring.rotation.x = -Math.PI / 2;
  marker.add(ring);
  scene.add(marker);
  marker.visible = false;

  const fxMaterial = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const fxCube = new THREE.BoxGeometry(.07, .07, .07);
  const burst = new THREE.Group();
  const sparks = Array.from({ length: 28 }, (_, i) => {
    const spark = new THREE.Mesh(fxCube, fxMaterial);
    burst.add(spark);
    return { spark, angle: i * 2.399963, speed: .85 + (i % 5) * .19, lift: .45 + (i % 7) * .20 };
  });
  const flash = new THREE.PointLight('#ffdf92', 0, 4.2);
  scene.add(burst, flash);
  burst.visible = false;
  let castTime = -Infinity;
  let castOriginX = 0, castOriginZ = 0;
  let world, loot, character, travel = null, activePointer = null, pointerSince = 0;
  let indoor = false;
  let introScene = false;
  let introBedroom = false;
  let introSeated = false;
  let currentLevel = 'forest';
  let bikeMounted = false;
  let introCameraShot = null;
  let introMotion = null;
  let playBounds = bounds, start = spawn, actions = forestActions, navigation = null;
  let width = 0, height = 0, aspect = 1.6;
  let nearbyAction = null;
  let roomStory = { introduced: false, hasLaptop: false, cutsceneCompleted: false };
  let cutscene = null, cutsceneElapsed = 0, restoring = null, sensorFocus = 0;
  let returnPosition = null, returnAngle = 0;
  const shotPosition = new THREE.Vector3(), shotTarget = new THREE.Vector3();
  const screenPosition = new THREE.Vector3(-3.3, 2.35, -2.8);
  const screenTarget = new THREE.Vector3(3.089, 1.70, -.465);
  const sensorPosition = new THREE.Vector3(), sensorTarget = new THREE.Vector3(storySensor.x, storySensor.y, storySensor.z);
  let angle = .34;
  let chaseCamera = false;
  let chaseYaw = angle;
  let driveSteering = 0;
  let cameraButtonDown = false;
  let previous = performance.now();
  const keys = new Set();
  const controller = { x: 0, y: 0, running: false };

  function updateControllerInput() {
    const gamepad = getStandardGamepad();
    if (!gamepad) {
      cameraButtonDown = false;
      controller.x = 0;
      controller.y = 0;
      controller.running = false;
      return false;
    }
    const cameraDown = isGamepadButtonDown(gamepad, standardGamepadButtons.camera);
    if (cameraDown && !cameraButtonDown) toggleCameraView();
    cameraButtonDown = cameraDown;
    const axisX = gamepad.axes[0] ?? 0;
    const axisY = gamepad.axes[1] ?? 0;
    const magnitude = Math.hypot(axisX, axisY);
    if (magnitude > .18) {
      const strength = (Math.min(magnitude, 1) - .18) / .82;
      controller.x = axisX / magnitude * strength;
      controller.y = -axisY / magnitude * strength;
    } else {
      controller.x = Number(isGamepadButtonDown(gamepad, standardGamepadButtons.right)) - Number(isGamepadButtonDown(gamepad, standardGamepadButtons.left));
      controller.y = Number(isGamepadButtonDown(gamepad, standardGamepadButtons.up)) - Number(isGamepadButtonDown(gamepad, standardGamepadButtons.down));
    }
    controller.running = isGamepadButtonDown(gamepad, standardGamepadButtons.sprint);
    return controller.x !== 0 || controller.y !== 0;
  }

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    const narrow = aspect < 1.15;
    const span = introScene
      ? introCameraShot ? (narrow ? introCameraShot.mobileSpan : introCameraShot.desktopSpan) : (narrow ? 9.6 : 5.9)
      : chaseCamera ? (narrow ? 11.8 : 9.2)
        : indoor ? (narrow ? 15.1 : 12.45) : (narrow ? 11.3 : 10.65);
    camera.left = -span * aspect / 2;
    camera.right = -camera.left;
    camera.top = span / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  new ResizeObserver(resize).observe(viewport);
  resize();

  function frameCamera(dt) {
    if (introScene && introCameraShot) {
      const shotTarget = aspect < 1.15 ? introCameraShot.mobileTarget ?? introCameraShot.target : introCameraShot.target;
      introShotTarget.set(shotTarget[0], shotTarget[1], shotTarget[2]);
      introShotOffset.set(introCameraShot.offset[0], introCameraShot.offset[1], introCameraShot.offset[2]);
      const blend = !dt || reducedMotion ? 1 : 1 - Math.exp(-dt * 4.3);
      target.lerp(introShotTarget, blend);
      offset.lerp(introShotOffset, blend);
    } else if (chaseCamera) {
      const pos = character.root.position;
      const followBlend = dt && !reducedMotion ? 1 - Math.exp(-dt * 5.2) : 1;
      target.x += (pos.x - target.x) * followBlend;
      target.y += (pos.y + 1.05 - target.y) * followBlend;
      target.z += (pos.z - target.z) * followBlend;
      const yawDelta = Math.atan2(Math.sin(angle - chaseYaw), Math.cos(angle - chaseYaw));
      chaseYaw += yawDelta * (dt && !reducedMotion ? 1 - Math.exp(-dt * 3.2) : 1);
      const cameraBlend = dt && !reducedMotion ? 1 - Math.exp(-dt * 4.2) : 1;
      offset.x += (-Math.sin(chaseYaw) * 7.0 - offset.x) * cameraBlend;
      offset.y += (5.4 - offset.y) * cameraBlend;
      offset.z += (-Math.cos(chaseYaw) * 7.0 - offset.z) * cameraBlend;
    } else {
      const pos = character.root.position;
      const street = currentLevel === 'flurstrasse';
      const lateral = aspect < 1.15 ? .74 : indoor ? .18 : .40;
      const streetAimX = street ? (aspect < 1.15 ? 3.5 : 6.0) : 0;
      const streetAimZ = aspect < 1.15 ? -4.0 : -2.5;
      const x = pos.x * lateral + streetAimX;
      const z = (pos.z - start.z) * (indoor && aspect >= 1.15 ? .16 : .43) + (indoor ? .23 : street ? streetAimZ : -.45);
      const returnBlend = dt && !reducedMotion ? 1 - Math.exp(-dt * 4.2) : 1;
      offset.lerp(defaultCameraOffset, returnBlend);
      target.set(dt ? THREE.MathUtils.damp(target.x, x, 4.3, dt) : x, introScene ? (aspect < 1.15 ? .35 : 1.05) : indoor ? .97 : .36, dt ? THREE.MathUtils.damp(target.z, z, 4.3, dt) : z);
    }
    camera.position.copy(offset).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function syncCameraButton() {
    if (!cameraToggleButton) return;
    const label = chaseCamera ? 'Zur festen Perspektive wechseln' : 'Verfolgeransicht einschalten';
    cameraToggleButton.hidden = introScene;
    cameraToggleButton.setAttribute('aria-pressed', String(chaseCamera));
    cameraToggleButton.setAttribute('aria-label', label);
    cameraToggleButton.title = `${label} (Q / R3)`;
  }

  function toggleCameraView() {
    if (introScene || inputsBlocked()) return chaseCamera;
    chaseCamera = !chaseCamera;
    driveSteering = 0;
    if (chaseCamera) chaseYaw = angle;
    syncCameraButton();
    resize();
    return chaseCamera;
  }

  cameraToggleButton?.addEventListener('click', toggleCameraView);

  function setOutfit(outfit, equipped, keepPosition = true) {
    const next = makeCharacter(outfit);
    next.root.scale.setScalar(1.13);
    next.equip(equipped);
    if (keepPosition && character) {
      next.root.position.copy(character.root.position);
      next.root.rotation.y = character.root.rotation.y;
    } else {
      next.root.position.set(start.x, 0, start.z);
      next.root.rotation.y = angle = Math.atan2(offset.x, offset.z) - .07;
    }
    if (character) {
      character.root.removeFromParent();
      character.dispose();
    }
    character = next;
    scene.add(character.root);
  }
  function select(variant, equipped, drops, level) {
    clearRoomCutscene();
    sensorFocus = 0;
    bikeMounted = false;
    for (const { button } of storyButtons) button.hidden = true;
    if (world) {
      world.root.removeFromParent();
      world.dispose();
      loot.root.removeFromParent();
      loot.dispose();
    }
    currentLevel = level;
    introCameraShot = null;
    introMotion = null;
    const inRoom = level === 'room';
    const inStreet = level === 'flurstrasse';
    introScene = level === 'intro';
    if (introScene) { chaseCamera = false; driveSteering = 0; }
    introBedroom = introScene;
    introSeated = false;
    indoor = inRoom || introScene;
    playBounds = introScene ? introBounds : inRoom ? roomBounds : inStreet ? flurstrasseBounds : bounds;
    start = introScene ? introSpawn : inRoom ? roomSpawn : inStreet ? flurstrasseSpawn : spawn;
    actions = inRoom ? roomActions : inStreet ? flurstrasseActions : introScene ? [] : forestActions;
    navigation = inRoom ? indoorNavigation : inStreet ? streetNavigation : null;
    handheldButton.hidden = true;
    defaultCameraOffset.set(indoor || inStreet ? -5.15 : 5.5, introScene ? 8.8 : indoor || inStreet ? 11.9 : 8.4, introScene ? 13.2 : indoor ? 17.9 : inStreet ? -17.9 : 12.1);
    offset.copy(defaultCameraOffset);
    right.set(offset.z, 0, -offset.x).normalize();
    forward.set(-offset.x, 0, -offset.z).normalize();
    const theme = inRoom ? roomTheme : introScene ? introTheme : inStreet ? flurstrasseTheme : variant;
    world = inRoom ? makeRoom() : introScene ? makeIntroRoom() : inStreet ? makeFlurstrasse() : makeWorld(variant);
    if (inRoom) setRoomStory(roomStory);
    loot = makeLoot(lootLayer, drops, (drop) => {
      if (inputsBlocked()) return;
      stop();
      viewport.focus({ preventScroll: true });
      beginTravel(drop, null);
    });
    setOutfit(variant.outfit, equipped, false);
    if (introScene) {
      character.root.scale.setScalar(.76);
      character.root.position.set(introSpawn.x, 1.0, introSpawn.z);
      character.root.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    } else {
      character.root.scale.setScalar(1);
      character.root.rotation.set(0, angle, 0);
    }
    if (chaseCamera) chaseYaw = angle;
    syncCameraButton();
    scene.add(world.root, loot.root);
    sun.position.set(indoor ? 5 : -6.5, 13, indoor ? 8 : 5);
    sun.target.position.z = indoor ? -.4 : -3.2;
    sun.color.set(theme.sun);
    sun.intensity = theme.sunPower;
    hemi.color.set(theme.ambient);
    hemi.groundColor.set(theme.groundLight ?? (theme.id === 'star' ? '#3d4266' : '#56624a'));
    hemi.intensity = indoor ? 1.74 : theme.id === 'star' ? 1.62 : 1.88;
    scene.background = new THREE.Color(theme.sky);
    scene.fog = indoor ? null : new THREE.Fog(theme.fog, 15, theme.id === 'mist' ? 31 : 39);
    flash.color.set(theme.magic);
    fxMaterial.color.set(theme.magic);
    markerMaterial.color.set(indoor ? '#ffdf9a' : theme.magic);
    stop();
    nearbyAction = null;
    castTime = -Infinity;
    resize();
    frameCamera(0);
    renderer.render(scene, camera);
  }

  function setIntroScene(sceneId) {
    if (currentLevel !== 'intro' || !['bus-stop', 'train-station', 'train-car', 'train-destination'].includes(sceneId)) return false;
    introBedroom = false;
    introSeated = sceneId === 'train-car';
    world?.root.removeFromParent();
    world?.dispose();
    const isTrainStation = sceneId === 'train-station' || sceneId === 'train-destination';
    const destination = sceneId === 'train-destination';
    const theme = introSeated ? trainCarTheme : isTrainStation ? trainStationTheme : busStopTheme;
    start = introSeated ? trainCarSpawn : destination ? trainExitStart : isTrainStation ? trainStationSpawn : busStopSpawn;
    world = introSeated ? makeTrainCar() : isTrainStation ? makeTrainStation({ destination }) : makeBusStopScene();
    if (destination) world.animate(performance.now() / 1000, !reducedMotion);
    scene.add(world.root);
    playBounds = introBounds;
    character.root.visible = !destination;
    character.root.scale.setScalar(.82);
    character.root.position.set(start.x, introSeated ? trainCarSeatY : 0, start.z);
    angle = introSeated ? trainCarFacing : Math.PI;
    character.root.rotation.set(0, angle, 0);
    introMotion = null;
    sun.color.set(theme.sun);
    sun.intensity = theme.sunPower;
    hemi.color.set(theme.ambient);
    hemi.groundColor.set(theme.groundLight);
    hemi.intensity = 1.74;
    scene.background = new THREE.Color(theme.sky);
    flash.color.set(theme.magic);
    fxMaterial.color.set(theme.magic);
    markerMaterial.color.set('#ffdf9a');
    introCameraShot = introSeated ? trainCarCameraShots.carWindow : isTrainStation ? (destination ? trainStationCameraShots.destinationArrival : trainStationCameraShots.platform) : busStopCameraShots.wide;
    resize();
    frameCamera(0);
    renderer.render(scene, camera);
    return true;
  }
  function setIntroCamera(shotName) {
    if (!introScene) return;
    introCameraShot = bedroomCameraShots[shotName] ?? trainCarCameraShots[shotName] ?? trainStationCameraShots[shotName] ?? busStopCameraShots[shotName] ?? busStopCameraShots.wide;
    resize();
  }
  function moveIntroCharacter(route, duration, speed, hideWhenDone) {
    const points = [
      character.root.position.clone(),
      ...route.map(({ x, z }) => new THREE.Vector3(x, 0, z)),
    ];
    const lengths = points.slice(1).map((point, index) => point.distanceTo(points[index]));
    const totalDistance = lengths.reduce((total, length) => total + length, 0);
    angle = Math.atan2(points[1].x - points[0].x, points[1].z - points[0].z);
    if (reducedMotion) {
      character.root.position.copy(points.at(-1));
      character.root.visible = !hideWhenDone;
      introMotion = null;
      return;
    }
    introMotion = { points, lengths, totalDistance, startedAt: performance.now(), duration, speed, hideWhenDone };
  }
  function setIntroBeat(beat) {
    if (!introScene) return;
    world?.setBeat?.(beat, !reducedMotion);
    if (beat === 'station-entry') {
      character.root.visible = true;
      moveIntroCharacter([stationWalkPoint, stationApproachPoint, stationDoorPoint], 5900, 2.4, true);
    } else if (beat === 'station-exit') {
      character.root.position.set(stationDoorPoint.x, 0, stationDoorPoint.z);
      character.root.visible = true;
      moveIntroCharacter([stationApproachPoint, stationWalkPoint, busStopSpawn], 5900, 2.4, false);
    } else if (beat === 'boarding') {
      character.root.visible = true;
      moveIntroCharacter([busStopBoardingPoint], 1450, 1.2, true);
    } else if (beat === 'train-exit') {
      character.root.position.set(trainExitStart.x, 0, trainExitStart.z);
      character.root.visible = true;
      moveIntroCharacter([trainExitEnd], 2400, 1.2, false);
    }
  }

  function cancelTravel() {
    travel = null;
    if (activePointer !== null && viewport.hasPointerCapture(activePointer)) viewport.releasePointerCapture(activePointer);
    activePointer = null;
  }
  function stop() {
    keys.clear();
    driveSteering = 0;
    controller.x = 0;
    controller.y = 0;
    controller.running = false;
    cancelTravel();
  }
  function inputsBlocked() {
    return Boolean(cutscene || restoring || document.querySelector('dialog[open]'));
  }
  function beginTravel(destination, heldSince, onArrive) {
    if (bikeMounted) return;
    const path = navigation
      ? navigation.route(character.root.position, destination)
      : [clampPoint(destination.x, destination.z, playBounds)];
    travel = path.length ? { ...path[0], path, index: 0, heldSince, onArrive } : null;
  }
  handheldButton.addEventListener('click', () => {
    if (inputsBlocked() || currentLevel !== 'room') return;
    stop();
    viewport.focus({ preventScroll: true });
    if (nearbyAction === 'handheld') onHandheld();
    else beginTravel(tabletopGameBoy.approach, null, () => {
      if (currentLevel === 'room' && !inputsBlocked() && nearbyAction === 'handheld') onHandheld();
    });
  });
  function storyEnabled(id) {
    if (id === 'laptop') return !roomStory.hasLaptop;
    if (id === 'dock') return roomStory.hasLaptop && !roomStory.cutsceneCompleted;
    if (id === 'door') return roomStory.cutsceneCompleted;
    return true;
  }
  function setRoomStory(story) {
    roomStory = { introduced: Boolean(story?.introduced), hasLaptop: Boolean(story?.hasLaptop), cutsceneCompleted: Boolean(story?.cutsceneCompleted) };
    roomActions.splice(2, roomActions.length - 2, ...storyPoints.filter(({ id }) => storyEnabled(id)).map(({ id, point }) => ({ ...point.approach, id })));
    if (currentLevel === 'room') world?.setStoryState({ ...roomStory, cutsceneActive: Boolean(cutscene || restoring) });
    for (const { id, button } of storyButtons) if (currentLevel !== 'room' || !storyEnabled(id)) button.hidden = true;
    if (nearbyAction && !actions.some(({ id }) => id === nearbyAction)) {
      nearbyAction = null;
      onNearbyAction(null);
    }
  }
  for (const { id, point, button } of storyButtons) {
    button.addEventListener('click', () => {
      if (currentLevel !== 'room' || inputsBlocked() || !storyEnabled(id)) return;
      stop();
      viewport.focus({ preventScroll: true });
      const activate = () => {
        if (currentLevel === 'room' && !inputsBlocked() && storyEnabled(id)
          && Math.hypot(character.root.position.x - point.approach.x, character.root.position.z - point.approach.z) < point.approach.reach) onStoryAction?.(id);
      };
      if (Math.hypot(character.root.position.x - point.approach.x, character.root.position.z - point.approach.z) < point.approach.reach) activate();
      else beginTravel(point.approach, null, activate);
    });
  }
  function projectStoryButtons() {
    for (const { id, point, button } of storyButtons) {
      if (!storyEnabled(id) || inputsBlocked()) { button.hidden = true; continue; }
      projectedHandheld.set(point.x, point.y + .4, point.z).project(camera);
      const x = (1 + projectedHandheld.x) * width / 2;
      const y = (1 - projectedHandheld.y) * height / 2;
      button.hidden = x < 42 || x > width - 42 || y < 32 || y > height - 19;
      const narrowDock = aspect < 1.15 && id === 'dock';
      const labelX = narrowDock ? Math.min(width - 48, Math.max(x, width * .68)) : x;
      const labelY = Math.max(y, narrowDock ? 165 : aspect < 1.15 ? 130 : 110);
      if (!button.hidden) button.style.transform = `translate(${Math.round(labelX)}px,${Math.round(labelY)}px) translate(-50%,-100%)`;
    }
  }
  function clearRoomCutscene() {
    if (cutscene) {
      world?.setProjection?.(null, false);
      cutscene.dispose();
      cutscene = null;
    }
    restoring = null;
    returnPosition = null;
    camera.zoom = 1;
    camera.updateProjectionMatrix();
  }
  function startRoomCutscene({ onLine, onCue, onFinal }) {
    if (currentLevel !== 'room' || cutscene || restoring) return false;
    stop();
    sensorFocus = 0;
    returnPosition = character.root.position.clone();
    returnAngle = angle;
    character.root.visible = true;
    character.root.position.set(-2.70, .54, -1.55);
    character.root.rotation.set(0, Math.PI / 2, 0);
    angle = Math.PI / 2;
    shotPosition.copy(camera.position);
    shotTarget.copy(target);
    cutsceneElapsed = 0;
    cutscene = makeHeimscheisserCutscene({ onLine, onCue, onFinal });
    sun.intensity = roomTheme.sunPower * .18;
    hemi.intensity = .42;
    fill.intensity = .14;
    world.setStoryState({ ...roomStory, cutsceneActive: true });
    world.setProjection(cutscene.texture, true);
    return true;
  }
  function finishRoomCutscene(onRestored) {
    if (!cutscene || restoring) return;
    world.setProjection(null, false);
    cutscene.dispose();
    cutscene = null;
    character.root.position.copy(returnPosition);
    character.root.rotation.set(0, returnAngle, 0);
    angle = returnAngle;
    returnPosition = null;
    world.setStoryState({ ...roomStory, cutsceneActive: false });
    sun.intensity = roomTheme.sunPower;
    hemi.intensity = 1.74;
    fill.intensity = .57;
    restoring = { elapsed: 0, position: camera.position.clone(), target: target.clone(), zoom: camera.zoom, onRestored };
  }
  function focusRoomSensor() {
    if (currentLevel !== 'room' || cutscene || restoring) return;
    sensorFocus = .001;
  }
  function updateRoomCamera(dt) {
    sensorTarget.set(storySensor.x - (aspect < 1.15 ? .4 : 0), storySensor.y - (aspect < 1.15 ? .55 : 0), storySensor.z);
    if (cutscene) {
      const isSensor = cutsceneElapsed >= 25.5;
      sensorPosition.set(storySensor.x - .55, storySensor.y + .15, storySensor.z + 2.7);
      const progress = reducedMotion ? 1 : THREE.MathUtils.smoothstep(isSensor ? (cutsceneElapsed - 25.5) / 1.5 : Math.max(0, cutsceneElapsed - .5) / 2.5, 0, 1);
      const screenZoom = (aspect < 1.15 ? 15.1 : 12.45) * Math.min(aspect * .7 / 3.33, .7 / 1.87);
      if (isSensor) {
        camera.position.lerpVectors(screenPosition, sensorPosition, progress);
        target.lerpVectors(screenTarget, sensorTarget, progress);
      } else {
        camera.position.lerpVectors(shotPosition, screenPosition, progress);
        target.lerpVectors(shotTarget, screenTarget, progress);
      }
      camera.zoom = isSensor ? THREE.MathUtils.lerp(screenZoom, 7, progress) : THREE.MathUtils.lerp(1, screenZoom, progress);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    } else if (restoring) {
      restoring.elapsed += dt;
      const progress = reducedMotion ? 1 : THREE.MathUtils.smoothstep(restoring.elapsed / 1.2, 0, 1);
      camera.position.lerpVectors(restoring.position, camera.position, progress);
      target.lerpVectors(restoring.target, target, progress);
      camera.zoom = THREE.MathUtils.lerp(restoring.zoom, 1, progress);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (progress === 1) {
        const callback = restoring.onRestored;
        restoring = null;
        callback?.();
      }
    } else if (sensorFocus) {
      sensorFocus += dt;
      const weight = reducedMotion ? (sensorFocus < 1.6 ? 1 : 0) : Math.min(1, sensorFocus * 3, Math.max(0, (2.1 - sensorFocus) * 2));
      sensorPosition.set(storySensor.x - .8, storySensor.y + .3, storySensor.z + 2.8);
      camera.position.lerp(sensorPosition, weight);
      target.lerp(sensorTarget, weight);
      camera.zoom = THREE.MathUtils.lerp(1, 4, weight);
      camera.lookAt(target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      if (sensorFocus >= 2.1) { sensorFocus = 0; camera.zoom = 1; camera.updateProjectionMatrix(); }
    }
  }
  function projectHandheld() {
    projectedHandheld.set(tabletopGameBoy.x, tabletopGameBoy.y + .40, tabletopGameBoy.z).project(camera);
    const x = (1 + projectedHandheld.x) * width / 2;
    const y = (1 - projectedHandheld.y) * height / 2;
    handheldButton.hidden = x < 42 || x > width - 42 || y < 32 || y > height - 19;
    if (!handheldButton.hidden) {
      const transform = `translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-100%)`;
      if (handheldButton.style.transform !== transform) handheldButton.style.transform = transform;
    }
  }
  function pointAt(event) {
    const rect = viewport.getBoundingClientRect();
    mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    pointerRay.setFromCamera(mouse, camera);
    if (!pointerRay.ray.intersectPlane(floor, hit)) return;
    beginTravel(hit, pointerSince);
  }
  viewport.addEventListener('pointerdown', (event) => {
    if (introScene || bikeMounted || inputsBlocked() || !character || event.button !== 0 || !event.isPrimary || activePointer !== null) return;
    event.preventDefault();
    viewport.focus({ preventScroll: true });
    keys.clear();
    activePointer = event.pointerId;
    pointerSince = performance.now();
    viewport.setPointerCapture(activePointer);
    pointAt(event);
  });
  viewport.addEventListener('pointermove', (event) => {
    if (!inputsBlocked() && event.pointerId === activePointer) pointAt(event);
  });
  function release(event) {
    if (event.pointerId !== activePointer) return;
    if (travel) {
      if (event.type === 'pointerup') travel.heldSince = null;
      else travel = null;
    }
    activePointer = null;
  }
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', release);
  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyQ') {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || inputsBlocked()) return;
      if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return;
      event.preventDefault();
      toggleCameraView();
      return;
    }
    if (!movementKeys.has(event.code) || bikeMounted || event.ctrlKey || event.metaKey || event.altKey || inputsBlocked()) return;
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || event.target.matches('input, textarea, select'))) return;
    if (!event.code.startsWith('Shift')) {
      if (travel || activePointer !== null) cancelTravel();
      if (document.activeElement !== viewport) viewport.focus({ preventScroll: true });
    }
    keys.add(event.code);
  });
  document.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

  function cast(fromRune) {
    const now = performance.now();
    if (now - castTime < 650) return;
    castTime = now;
    castOriginX = fromRune ? rune.x : character.root.position.x;
    castOriginZ = fromRune ? rune.z - .28 : character.root.position.z;
  }
  function frame(now) {
    if (!character) return;
    const dt = Math.min(Math.max(0, (now - previous) / 1000), .05);
    previous = now;
    const position = character.root.position;
    if (inputsBlocked()) stop();
    if (introScene || inputsBlocked()) {
      controller.x = 0;
      controller.y = 0;
      controller.running = false;
    } else if (updateControllerInput() && (travel || activePointer !== null)) cancelTravel();
    let next;
    if (bikeMounted) {
      driveSteering = 0;
      next = { x: position.x, z: position.z, speed: 0, facing: null, clearTravel: false };
    } else if (chaseCamera && !introScene && !travel) {
      next = driveChase(position, keys, dt, angle, driveSteering, playBounds, controller);
      angle = next.angle;
      driveSteering = next.steering;
    } else {
      driveSteering = 0;
      next = move(position, keys, travel, now, dt, right, forward, playBounds, controller);
    }
    if (navigation && !travel && next.speed) {
      // Reverse motion follows the existing heading; facing the travel vector would flip S every frame.
      const preserveFacing = chaseCamera && !introScene;
      navigation.slide(position, next, next);
      const movedX = next.x - position.x, movedZ = next.z - position.z;
      next.speed = dt ? Math.hypot(movedX, movedZ) / dt : 0;
      if (!next.speed) next.facing = null;
      else if (!preserveFacing) next.facing = Math.atan2(movedX, movedZ);
    }
    position.x = next.x;
    position.z = next.z;
    if (introScene && introMotion) {
      const progress = THREE.MathUtils.clamp((now - introMotion.startedAt) / introMotion.duration, 0, 1);
      const eased = progress * progress * (3 - 2 * progress);
      let remaining = eased * introMotion.totalDistance;
      let segment = 0;
      while (segment < introMotion.lengths.length - 1 && remaining > introMotion.lengths[segment]) {
        remaining -= introMotion.lengths[segment];
        segment += 1;
      }
      const from = introMotion.points[segment];
      const to = introMotion.points[segment + 1];
      const segmentProgress = introMotion.lengths[segment] > 0 ? remaining / introMotion.lengths[segment] : 1;
      position.lerpVectors(from, to, THREE.MathUtils.clamp(segmentProgress, 0, 1));
      angle = Math.atan2(to.x - from.x, to.z - from.z);
      if (progress === 1) {
        character.root.visible = !introMotion.hideWhenDone;
        introMotion = null;
      }
    }
    let onArrive;
    if (travel && position.x === travel.x && position.z === travel.z && travel.index + 1 < travel.path.length) {
      const waypoint = travel.path[++travel.index];
      travel.x = waypoint.x;
      travel.z = waypoint.z;
    } else if (next.clearTravel) {
      onArrive = travel?.onArrive;
      travel = null;
    }
    if (!introBedroom) {
      if (next.facing !== null) angle = next.facing;
      const delta = Math.atan2(Math.sin(angle - character.root.rotation.y), Math.cos(angle - character.root.rotation.y));
      character.root.rotation.y += delta * (1 - Math.exp(-dt * 16));
    }
    const age = (now - castTime) / 1000;
    character.animate(dt, reducedMotion ? 0 : now / 1000, bikeMounted ? 0 : introMotion?.speed ?? next.speed, age >= 0 && age < .56 ? Math.sin(age / .56 * Math.PI) : 0, introSeated || bikeMounted || Boolean(cutscene));
    const destination = travel?.path.at(-1);
    marker.visible = Boolean(destination && Math.hypot(destination.x - position.x, destination.z - position.z) > .27);
    if (marker.visible) marker.position.set(destination.x, currentLevel === 'flurstrasse' ? .13 : .026, destination.z);
    let near = null, nearestDistance = Infinity;
    if (!inputsBlocked()) for (const action of actions) {
      const distance = (action.x - position.x) ** 2 + (action.z - position.z) ** 2;
      if (distance >= action.reach ** 2 || distance >= nearestDistance) continue;
      nearestDistance = distance;
      near = action.id === 'motorcycle' && bikeMounted ? 'motorcycle-mounted' : action.id;
    }
    if (near !== nearbyAction) { nearbyAction = near; onNearbyAction(near); }
    const found = inputsBlocked() || bikeMounted ? null : loot.collect(position, now);
    if (found) onPickup(found);
    burst.visible = age >= 0 && age < 1.15;
    flash.intensity = burst.visible ? (1 - age / 1.15) * 7 : 0;
    if (burst.visible) {
      flash.position.set(castOriginX, .9, castOriginZ);
      fxMaterial.opacity = 1 - age / 1.15;
      for (const { spark, angle: a, speed, lift } of sparks) {
        spark.position.set(castOriginX + Math.cos(a) * age * speed, .55 + Math.sin(age * 2.25) * lift, castOriginZ + Math.sin(a) * age * speed);
        spark.rotation.set(a + age, age * 3, a);
      }
    }
    if (introScene) world.animate(now / 1000, !reducedMotion, character.root);
    else world.animate(reducedMotion ? 0 : now / 1000);
    if (cutscene) cutsceneElapsed = cutscene.update(dt);
    frameCamera(dt);
    updateRoomCamera(dt);
    if (currentLevel === 'room') {
      if (cutscene || restoring) handheldButton.hidden = true;
      else projectHandheld();
      projectStoryButtons();
    }
    loot.animate(now, !reducedMotion, camera, width, height);
    renderer.render(scene, camera);
    // Pause outside Three's frame callback, after it queues its next frame.
    if (onArrive) queueMicrotask(onArrive);
  }
  function toggleFlurstrasseMotorcycle() {
    if (currentLevel !== 'flurstrasse') return false;
    const mounting = !bikeMounted;
    if (mounting ? nearbyAction !== 'motorcycle' : nearbyAction !== 'motorcycle-mounted') return false;
    stop();
    bikeMounted = mounting;
    const seat = world.motorcycleSeat;
    if (bikeMounted) {
      character.root.position.set(seat.x, seat.y, seat.z);
      angle = seat.angle;
    } else {
      character.root.position.set(flurstrasseMotorcycleAction.x, 0, flurstrasseMotorcycleAction.z);
      angle = seat.angle;
    }
    character.root.rotation.set(0, angle, 0);
    if (chaseCamera) chaseYaw = angle;
    onNearbyAction(bikeMounted ? 'motorcycle-mounted' : 'motorcycle');
    return bikeMounted;
  }

  function pause() {
    stop();
    renderer.setAnimationLoop(null);
  }
  function resume() {
    previous = performance.now();
    renderer.setAnimationLoop(frame);
  }
  resume();
  return {
    select, stop, pause, resume, cast, setOutfit, setIntroScene, setIntroCamera, setIntroBeat, setRoomStory,
    focusRoomSensor, startRoomCutscene, finishRoomCutscene,
    inspectAquarium: () => { if (currentLevel === 'room') world.inspect(); },
    toggleFlurstrasseGarage: () => currentLevel === 'flurstrasse' ? (world?.toggleGarage?.() ?? false) : false,
    toggleFlurstrasseMotorcycle,
    equip: (equipped) => character.equip(equipped),
  };
}
