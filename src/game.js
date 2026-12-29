import * as THREE from 'three';
import { makeCharacter } from './character.js';
import { makeLoot } from './loot.js';
import { makeWorld } from './world.js';
import { clampPoint, move } from './movement.js';
import { getStandardGamepad, isGamepadButtonDown, standardGamepadButtons } from './gamepad.js';
import { makeNavigation } from './navigation.js';
import { makeRoom } from './room.js';
import { introBounds, introSpawn, introTheme, makeIntroRoom } from './intro-room.js';
import { busStopBoardingPoint, busStopCameraShots, busStopSpawn, busStopTheme, makeBusStopScene, stationApproachPoint, stationDoorPoint, stationWalkPoint } from './bus-stop.js';
import { makeTrainStation, trainExitEnd, trainExitStart, trainStationCameraShots, trainStationSpawn, trainStationTheme } from './train-station.js';
import { makeTrainCar, trainCarCameraShots, trainCarFacing, trainCarSeatY, trainCarSpawn, trainCarTheme } from './train-car.js';
import { aquariumPoint, roomBounds, roomObstacles, roomSpawn, roomTheme, tabletopGameBoy } from './room-layout.js';
import { bounds, rune, runeReach, spawn } from './variants.js';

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

export function makeGame(viewport, lootLayer, { handheldButton, onNearbyAction, onHandheld, onPickup }) {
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
  const right = new THREE.Vector3(offset.z, 0, -offset.x).normalize();
  const forward = new THREE.Vector3(-offset.x, 0, -offset.z).normalize();
  const indoorNavigation = makeNavigation(roomBounds, roomObstacles);
  const target = new THREE.Vector3();
  const introShotTarget = new THREE.Vector3();
  const introShotOffset = new THREE.Vector3();
  const forestActions = [{ ...rune, reach: runeReach, id: 'rune' }];
  const roomActions = [{ ...tabletopGameBoy.approach, id: 'handheld' }, { ...aquariumPoint, id: 'aquarium' }];
  const projectedHandheld = new THREE.Vector3();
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
  let introCameraShot = null;
  let introMotion = null;
  let playBounds = bounds, start = spawn, actions = forestActions;
  let width = 0, height = 0, aspect = 1.6;
  let nearbyAction = null;
  let angle = .34;
  let previous = performance.now();
  const keys = new Set();
  const controller = { x: 0, y: 0, running: false };

  function updateControllerInput() {
    const gamepad = getStandardGamepad();
    if (!gamepad) {
      controller.x = 0;
      controller.y = 0;
      controller.running = false;
      return false;
    }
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
    } else {
      const pos = character.root.position;
      const lateral = aspect < 1.15 ? .74 : indoor ? .18 : .40;
      const x = pos.x * lateral;
      const z = (pos.z - start.z) * (indoor && aspect >= 1.15 ? .16 : .43) + (indoor ? .23 : -.45);
      target.set(dt ? THREE.MathUtils.damp(target.x, x, 4.3, dt) : x, introScene ? (aspect < 1.15 ? .35 : 1.05) : indoor ? .97 : .36, dt ? THREE.MathUtils.damp(target.z, z, 4.3, dt) : z);
    }
    camera.position.copy(offset).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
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
    introScene = level === 'intro';
    introBedroom = introScene;
    introSeated = false;
    indoor = inRoom || introScene;
    playBounds = introScene ? introBounds : inRoom ? roomBounds : bounds;
    start = introScene ? introSpawn : inRoom ? roomSpawn : spawn;
    actions = inRoom ? roomActions : introScene ? [] : forestActions;
    handheldButton.hidden = true;
    offset.set(indoor ? -5.15 : 5.5, introScene ? 8.8 : indoor ? 11.9 : 8.4, introScene ? 13.2 : indoor ? 17.9 : 12.1);
    right.set(offset.z, 0, -offset.x).normalize();
    forward.set(-offset.x, 0, -offset.z).normalize();
    const theme = inRoom ? roomTheme : introScene ? introTheme : variant;
    world = inRoom ? makeRoom() : introScene ? makeIntroRoom() : makeWorld(variant);
    loot = makeLoot(lootLayer, drops, (drop) => {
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
    cancelTravel();
  }
  function beginTravel(destination, heldSince, onArrive) {
    const path = currentLevel === 'room'
      ? indoorNavigation.route(character.root.position, destination)
      : [clampPoint(destination.x, destination.z, playBounds)];
    travel = path.length ? { ...path[0], path, index: 0, heldSince, onArrive } : null;
  }
  handheldButton.addEventListener('click', () => {
    stop();
    viewport.focus({ preventScroll: true });
    if (nearbyAction === 'handheld') onHandheld();
    else beginTravel(tabletopGameBoy.approach, null, onHandheld);
  });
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
    if (introScene || !character || event.button !== 0 || !event.isPrimary || activePointer !== null) return;
    event.preventDefault();
    viewport.focus({ preventScroll: true });
    keys.clear();
    activePointer = event.pointerId;
    pointerSince = performance.now();
    viewport.setPointerCapture(activePointer);
    pointAt(event);
  });
  viewport.addEventListener('pointermove', (event) => {
    if (event.pointerId === activePointer) pointAt(event);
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
    if (!movementKeys.has(event.code) || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return;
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
    if (introScene) {
      controller.x = 0;
      controller.y = 0;
      controller.running = false;
    } else if (updateControllerInput() && (travel || activePointer !== null)) cancelTravel();
    const next = move(position, keys, travel, now, dt, right, forward, playBounds, controller);
    if (currentLevel === 'room' && !travel && next.speed) {
      indoorNavigation.slide(position, next, next);
      next.speed = Math.hypot(next.x - position.x, next.z - position.z) / dt;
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
    character.animate(dt, reducedMotion ? 0 : now / 1000, introMotion?.speed ?? next.speed, age >= 0 && age < .56 ? Math.sin(age / .56 * Math.PI) : 0, introSeated);
    const destination = travel?.path.at(-1);
    marker.visible = Boolean(destination && Math.hypot(destination.x - position.x, destination.z - position.z) > .27);
    if (marker.visible) marker.position.set(destination.x, .026, destination.z);
    let near = null;
    for (const action of actions) {
      if ((action.x - position.x) ** 2 + (action.z - position.z) ** 2 >= action.reach ** 2) continue;
      near = action.id;
      break;
    }
    if (near !== nearbyAction) { nearbyAction = near; onNearbyAction(near); }
    const found = loot.collect(position, now);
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
    frameCamera(dt);
    if (currentLevel === 'room') projectHandheld();
    loot.animate(now, !reducedMotion, camera, width, height);
    renderer.render(scene, camera);
    // Pause outside Three's frame callback, after it queues its next frame.
    if (near === 'handheld' && onArrive) queueMicrotask(onArrive);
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
  return { select, stop, pause, resume, cast, setOutfit, setIntroScene, setIntroCamera, setIntroBeat, inspectAquarium: () => { if (currentLevel === 'room') world.inspect(); }, equip: (equipped) => character.equip(equipped) };
}
