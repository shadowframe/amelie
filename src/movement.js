export const HOLD_MS = 320;
const WALK_SPEED = 2.6;
const RUN_SPEED = 5.2;
const ARRIVAL = 0.055;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function clampPoint(x, z, bounds) {
  return { x: clamp(x, bounds.minX, bounds.maxX), z: clamp(z, bounds.minZ, bounds.maxZ) };
}

export function move(position, keys, travel, now, dt, right, forward, bounds) {
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
  const depth = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
  const keyboard = side !== 0 || depth !== 0;
  let dx = 0;
  let dz = 0;
  let running = false;
  if (keyboard) {
    dx = side * right.x + depth * forward.x;
    dz = side * right.z + depth * forward.z;
    running = keys.has('ShiftLeft') || keys.has('ShiftRight');
  } else if (travel) {
    dx = travel.x - position.x;
    dz = travel.z - position.z;
    running = travel.heldSince !== null && now - travel.heldSince >= HOLD_MS;
  }
  const length = Math.hypot(dx, dz);
  if (length <= ARRIVAL) return { x: position.x, z: position.z, speed: 0, facing: null, clearTravel: keyboard || Boolean(travel && travel.heldSince === null) };
  const maxStep = (running ? RUN_SPEED : WALK_SPEED) * dt;
  const step = keyboard ? maxStep : Math.min(maxStep, length);
  const x = clamp(position.x + dx / length * step, bounds.minX, bounds.maxX);
  const z = clamp(position.z + dz / length * step, bounds.minZ, bounds.maxZ);
  return {
    x, z, facing: Math.atan2(dx, dz), speed: dt ? Math.hypot(x - position.x, z - position.z) / dt : 0,
    clearTravel: keyboard || Boolean(travel && travel.heldSince === null && length - step <= ARRIVAL),
  };
}
