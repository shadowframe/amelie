import * as THREE from 'three';
import { makeCharacter } from './character.js';
import { makeLoot } from './loot.js';
import { makeWorld } from './world.js';
import { clampPoint, move } from './movement.js';
import { bounds, rune, runeReach, spawn } from './variants.js';

const movementKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight']);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function makeGame(viewport, lootLayer, { onProximity, onPickup }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.20;
  viewport.append(renderer.domElement);
  viewport.tabIndex = 0;
  viewport.setAttribute('aria-label', '3D-Welt. WASD zum Bewegen, Shift zum Rennen.');

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 90);
  const offset = new THREE.Vector3(5.5, 8.4, 12.1);
  const right = new THREE.Vector3(offset.z, 0, -offset.x).normalize();
  const forward = new THREE.Vector3(-offset.x, 0, -offset.z).normalize();
  const target = new THREE.Vector3();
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
  let world, loot, character, travel = null, activePointer = null;
  let width = 0, height = 0, aspect = 1.6;
  let isNear = false;
  let angle = .34;
  let previous = performance.now();
  const keys = new Set();

  function resize() {
    width = viewport.clientWidth;
    height = viewport.clientHeight;
    if (!width || !height) return;
    aspect = width / height;
    const span = aspect < 1.15 ? 11.3 : 10.65;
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
    const pos = character.root.position;
    const lateral = aspect < 1.15 ? .74 : .40;
    const x = pos.x * lateral, z = (pos.z - spawn.z) * .43 - .45;
    target.set(dt ? THREE.MathUtils.damp(target.x, x, 4.3, dt) : x, .36, dt ? THREE.MathUtils.damp(target.z, z, 4.3, dt) : z);
    camera.position.copy(offset).add(target);
    camera.lookAt(target);
    camera.updateMatrixWorld();
  }
  function select(theme, equipped, drops) {
    if (world) {
      world.root.removeFromParent();
      world.dispose();
      loot.root.removeFromParent();
      loot.dispose();
      character.root.removeFromParent();
      character.dispose();
    }
    world = makeWorld(theme);
    loot = makeLoot(lootLayer, drops, (drop) => {
      stop();
      viewport.focus({ preventScroll: true });
      travel = { x: drop.x, z: drop.z, heldSince: null };
    });
    character = makeCharacter(theme.outfit);
    character.root.scale.setScalar(1.13);
    character.equip(equipped);
    character.root.position.set(spawn.x, 0, spawn.z);
    character.root.rotation.y = Math.atan2(offset.x, offset.z) - .07;
    angle = character.root.rotation.y;
    scene.add(world.root, loot.root, character.root);
    sun.color.set(theme.sun);
    sun.intensity = theme.sunPower;
    hemi.color.set(theme.ambient);
    hemi.groundColor.set(theme.id === 'star' ? '#3d4266' : '#56624a');
    hemi.intensity = theme.id === 'star' ? 1.62 : 1.88;
    scene.background = new THREE.Color(theme.sky);
    scene.fog = new THREE.Fog(theme.fog, 15, theme.id === 'mist' ? 31 : 39);
    flash.color.set(theme.magic);
    fxMaterial.color.set(theme.magic);
    markerMaterial.color.set(theme.magic);
    stop();
    isNear = false;
    castTime = -Infinity;
    frameCamera(0);
  }
  function stop() {
    keys.clear();
    travel = null;
    if (activePointer !== null && viewport.hasPointerCapture(activePointer)) viewport.releasePointerCapture(activePointer);
    activePointer = null;
  }
  function pointAt(event, heldSince) {
    const rect = viewport.getBoundingClientRect();
    mouse.set((event.clientX - rect.left) / rect.width * 2 - 1, 1 - (event.clientY - rect.top) / rect.height * 2);
    pointerRay.setFromCamera(mouse, camera);
    if (!pointerRay.ray.intersectPlane(floor, hit)) return;
    travel = { ...clampPoint(hit.x, hit.z, bounds), heldSince };
  }
  viewport.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary || activePointer !== null) return;
    event.preventDefault();
    viewport.focus({ preventScroll: true });
    keys.clear();
    activePointer = event.pointerId;
    viewport.setPointerCapture(activePointer);
    pointAt(event, performance.now());
  });
  viewport.addEventListener('pointermove', (event) => {
    if (event.pointerId === activePointer && travel) pointAt(event, travel.heldSince);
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
    if (!event.code.startsWith('Shift') && document.activeElement !== viewport) viewport.focus({ preventScroll: true });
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
  renderer.setAnimationLoop((now) => {
    if (!character) return;
    const dt = Math.min(Math.max(0, (now - previous) / 1000), .05);
    previous = now;
    const position = character.root.position;
    const next = move(position, keys, travel, now, dt, right, forward, bounds);
    position.x = next.x;
    position.z = next.z;
    if (next.clearTravel) travel = null;
    if (next.facing !== null) angle = next.facing;
    const delta = Math.atan2(Math.sin(angle - character.root.rotation.y), Math.cos(angle - character.root.rotation.y));
    character.root.rotation.y += delta * (1 - Math.exp(-dt * 16));
    const age = (now - castTime) / 1000;
    character.animate(dt, reducedMotion ? 0 : now / 1000, next.speed, age >= 0 && age < .56 ? Math.sin(age / .56 * Math.PI) : 0);
    marker.visible = Boolean(travel && Math.hypot(travel.x - position.x, travel.z - position.z) > .27);
    if (marker.visible) marker.position.set(travel.x, .026, travel.z);
    const near = Math.hypot(rune.x - position.x, rune.z - position.z) < runeReach;
    if (near !== isNear) { isNear = near; onProximity(near); }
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
    world.animate(reducedMotion ? 0 : now / 1000);
    frameCamera(dt);
    loot.animate(now, !reducedMotion, camera, width, height);
    renderer.render(scene, camera);
  });
  return { select, stop, cast, equip: (equipped) => character.equip(equipped) };
}
