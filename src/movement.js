export const HOLD_MS = 320;
const WALK_SPEED = 2.6;
const RUN_SPEED = 5.2;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function clampPoint(x, z, bounds) {
  return { x: clamp(x, bounds.minX, bounds.maxX), z: clamp(z, bounds.minZ, bounds.maxZ) };
}

export function move(position, keys, travel, now, dt, right, forward, bounds, controller = null) {
  const side = Number(keys.has('KeyD')) - Number(keys.has('KeyA')) + (controller?.x ?? 0);
  const depth = Number(keys.has('KeyW')) - Number(keys.has('KeyS')) + (controller?.y ?? 0);
  const manual = side !== 0 || depth !== 0;
  let dx = 0;
  let dz = 0;
  let running = false;
  if (manual) {
    dx = side * right.x + depth * forward.x;
    dz = side * right.z + depth * forward.z;
    running = keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(controller?.running);
  } else if (travel) {
    dx = travel.x - position.x;
    dz = travel.z - position.z;
    running = travel.heldSince !== null && now - travel.heldSince >= HOLD_MS;
  }
  const length = Math.hypot(dx, dz);
  if (!length) return { x: position.x, z: position.z, speed: 0, facing: null, clearTravel: Boolean(travel && travel.heldSince === null) };
  const strength = manual ? Math.min(Math.hypot(side, depth), 1) : 1;
  const step = (running ? RUN_SPEED : WALK_SPEED) * dt * strength;
  const arrived = !manual && step >= length;
  const x = clamp(arrived ? travel.x : position.x + dx / length * step, bounds.minX, bounds.maxX);
  const z = clamp(arrived ? travel.z : position.z + dz / length * step, bounds.minZ, bounds.maxZ);
  return {
    x, z, facing: Math.atan2(dx, dz), speed: dt ? Math.hypot(x - position.x, z - position.z) / dt : 0,
    clearTravel: manual || Boolean(arrived && travel.heldSince === null),
  };
}
export function driveChase(position, keys, dt, angle, steering, bounds, controller = null) {
  const throttle = clamp(Number(keys.has('KeyW')) - Number(keys.has('KeyS')) + (controller?.y ?? 0), -1, 1);
  const steeringDirection = throttle < 0 ? -1 : 1;
  const steeringInput = clamp((Number(keys.has('KeyA')) - Number(keys.has('KeyD')) - (controller?.x ?? 0)) * steeringDirection, -1, 1);
  const steeringBlend = 1 - Math.exp(-dt * 5.5);
  const nextSteering = steering + (steeringInput - steering) * steeringBlend;
  const nextAngle = angle + nextSteering * 1.9 * dt;
  const running = keys.has('ShiftLeft') || keys.has('ShiftRight') || Boolean(controller?.running);
  const step = throttle * (running ? RUN_SPEED : WALK_SPEED) * dt;
  const next = clampPoint(position.x + Math.sin(nextAngle) * step, position.z + Math.cos(nextAngle) * step, bounds);
  const speed = dt ? Math.hypot(next.x - position.x, next.z - position.z) / dt : 0;
  return {
    x: next.x,
    z: next.z,
    angle: nextAngle,
    steering: nextSteering,
    speed,
    facing: throttle ? nextAngle : null,
    clearTravel: false,
  };
}
