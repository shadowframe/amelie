const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
// Keep even tangent paths clear of the furniture, including where footprints touch.
const CLEARANCE = 1e-7;
const DIRECT = -1;
const UNREACHABLE = -2;

// Time when the segment enters the open interior of a rectangle. Moving along
// an edge or merely touching a corner is safe at the padded collision boundary.
function entryTime(x, z, dx, dz, box) {
  let nearX = -Infinity, farX = Infinity;
  let nearZ = -Infinity, farZ = Infinity;
  if (dx) {
    nearX = ((dx > 0 ? box.minX : box.maxX) - x) / dx;
    farX = ((dx > 0 ? box.maxX : box.minX) - x) / dx;
  } else if (x <= box.minX || x >= box.maxX) return Infinity;
  if (dz) {
    nearZ = ((dz > 0 ? box.minZ : box.maxZ) - z) / dz;
    farZ = ((dz > 0 ? box.maxZ : box.minZ) - z) / dz;
  } else if (z <= box.minZ || z >= box.maxZ) return Infinity;
  const enter = Math.max(0, nearX, nearZ);
  return enter < Math.min(1, farX, farZ) ? enter : Infinity;
}

// Starts are positions already on the walkable floor.
export function makeNavigation(bounds, furniture, radius = .28) {
  const minX = bounds.minX + radius, maxX = bounds.maxX - radius;
  const minZ = bounds.minZ + radius, maxZ = bounds.maxZ - radius;
  const padding = radius + CLEARANCE;
  const obstacles = furniture.map(({ x, z, w, d }) => ({
    minX: x - (w / 2 + padding), maxX: x + (w / 2 + padding),
    minZ: z - (d / 2 + padding), maxZ: z + (d / 2 + padding),
  }));

  function free(x, z) {
    if (x < minX || x > maxX || z < minZ || z > maxZ) return false;
    for (const box of obstacles) {
      if (x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ) return false;
    }
    return true;
  }

  function visible(x, z, tx, tz) {
    const dx = tx - x, dz = tz - z;
    for (const box of obstacles) {
      if (entryTime(x, z, dx, dz, box) !== Infinity) return false;
    }
    return true;
  }

  const vertical = [], horizontal = [];
  for (const box of [{ minX, maxX, minZ, maxZ }, ...obstacles]) {
    vertical.push({ at: box.minX, min: box.minZ, max: box.maxZ }, { at: box.maxX, min: box.minZ, max: box.maxZ });
    horizontal.push({ at: box.minZ, min: box.minX, max: box.maxX }, { at: box.maxZ, min: box.minX, max: box.maxX });
  }

  // Edge intersections include corners of each footprint, of overlapping
  // footprints, and of obstacles clipped by the room walls.
  const corners = [];
  const seen = new Map();
  for (const side of vertical) {
    const x = side.at;
    if (x < minX || x > maxX) continue;
    let heights = seen.get(x);
    if (!heights) seen.set(x, heights = new Set());
    for (const edge of horizontal) {
      const z = edge.at;
      if (z < side.min || z > side.max || x < edge.min || x > edge.max || heights.has(z) || !free(x, z)) continue;
      corners.push({ x, z });
      heights.add(z);
    }
  }
  const graph = corners.map(() => []);
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i];
    for (let j = 0; j < i; j++) {
      const b = corners[j];
      if (!visible(a.x, a.z, b.x, b.z)) continue;
      const cost = Math.hypot(a.x - b.x, a.z - b.z);
      graph[i].push([j, cost]);
      graph[j].push([i, cost]);
    }
  }

  function route(start, target) {
    const sx = start.x, sz = start.z;
    if (!free(sx, sz)) return [];
    let x = clamp(target.x, minX, maxX), z = clamp(target.z, minZ, maxZ);
    const targetFree = free(x, z);
    if (targetFree && visible(sx, sz, x, z)) return x === sx && z === sz ? [] : [{ x, z }];

    const count = corners.length;
    const distances = new Float64Array(count);
    const previous = new Int32Array(count).fill(DIRECT);
    const visited = new Uint8Array(count);
    for (let i = 0; i < count; i++) {
      const corner = corners[i];
      distances[i] = visible(sx, sz, corner.x, corner.z) ? Math.hypot(corner.x - sx, corner.z - sz) : Infinity;
    }
    for (;;) {
      let current = UNREACHABLE, shortest = Infinity;
      for (let i = 0; i < count; i++) {
        if (!visited[i] && distances[i] < shortest) {
          shortest = distances[i];
          current = i;
        }
      }
      if (current === UNREACHABLE) break;
      visited[current] = 1;
      for (const [next, cost] of graph[current]) {
        const distance = shortest + cost;
        if (distance < distances[next]) {
          distances[next] = distance;
          previous[next] = current;
        }
      }
    }

    function bestCorner(tx, tz) {
      let via = UNREACHABLE, shortest = Infinity;
      for (let i = 0; i < count; i++) {
        if (distances[i] === Infinity) continue;
        const corner = corners[i];
        const distance = distances[i] + Math.hypot(corner.x - tx, corner.z - tz);
        if (distance < shortest && visible(corner.x, corner.z, tx, tz)) {
          shortest = distance;
          via = i;
        }
      }
      return via;
    }

    let via = targetFree ? bestCorner(x, z) : UNREACHABLE;
    if (via === UNREACHABLE) {
      let closest = Infinity, shortest = Infinity;
      function consider(tx, tz) {
        const distance = (tx - target.x) ** 2 + (tz - target.z) ** 2;
        if (distance > closest || !free(tx, tz)) return;
        const direct = visible(sx, sz, tx, tz);
        const index = direct ? DIRECT : bestCorner(tx, tz);
        if (index === UNREACHABLE) return;
        const pathLength = direct ? Math.hypot(tx - sx, tz - sz)
          : distances[index] + Math.hypot(tx - corners[index].x, tz - corners[index].z);
        if (distance === closest && pathLength >= shortest) return;
        closest = distance;
        shortest = pathLength;
        x = tx;
        z = tz;
        via = index;
      }
      // A closest point on an exposed edge is either its projection or a
      // corner where that edge ends, meets another obstacle, or hits a wall.
      for (const edge of vertical) consider(edge.at, clamp(target.z, edge.min, edge.max));
      for (const edge of horizontal) consider(clamp(target.x, edge.min, edge.max), edge.at);
      for (const corner of corners) consider(corner.x, corner.z);
      if (via === UNREACHABLE) return [];
    }

    const path = [{ x, z }];
    for (let i = via; i !== DIRECT; i = previous[i]) {
      const corner = corners[i];
      if (corner.x === sx && corner.z === sz) continue;
      const last = path[path.length - 1];
      if (corner.x !== last.x || corner.z !== last.z) path.push({ x: corner.x, z: corner.z });
    }
    return x === sx && z === sz ? [] : path.reverse();
  }

  function slide(start, target, out) {
    let x = start.x, z = start.z;
    let tx = target.x, tz = target.z;
    // Each impact removes at least one moving axis. A second sweep checks
    // the remaining tangent displacement against the rest of the room.
    for (let sweep = 0; sweep < 2; sweep++) {
      const dx = tx - x, dz = tz - z;
      if (!dx && !dz) break;
      let time = 1, stopX, stopZ;
      const wallX = clamp(tx, minX, maxX), wallZ = clamp(tz, minZ, maxZ);
      if (wallX !== tx) {
        time = (wallX - x) / dx;
        stopX = wallX;
      }
      if (wallZ !== tz) {
        const hit = (wallZ - z) / dz;
        if (hit <= time) {
          if (hit < time) stopX = undefined;
          time = hit;
          stopZ = wallZ;
        }
      }
      for (let i = 0; i < obstacles.length; i++) {
        const box = obstacles[i];
        const hit = entryTime(x, z, dx, dz, box);
        if (hit > time) continue;
        if (hit < time) {
          time = hit;
          stopX = stopZ = undefined;
        }
        const faceX = dx > 0 ? box.minX : box.maxX;
        // At an exact corner either tangent is valid; prefer the X face.
        if (dx && (faceX - x) / dx === hit) stopX = faceX;
        else stopZ = dz > 0 ? box.minZ : box.maxZ;
      }
      if (stopX === undefined && stopZ === undefined) {
        x = tx;
        z = tz;
        break;
      }
      if (stopX === undefined) x += dx * time;
      else x = tx = stopX;
      if (stopZ === undefined) z += dz * time;
      else z = tz = stopZ;
    }
    out.x = x;
    out.z = z;
    return out;
  }

  return { route, slide };
}
