import * as THREE from 'three';

export function makeDucatiDesertX() {
  const root = new THREE.Group();
  root.name = 'Ducati DesertX · Voxel';
  const geometry = [];
  const materials = {
    rubber: new THREE.MeshStandardMaterial({ color: '#171a1b', roughness: .94 }),
    red: new THREE.MeshStandardMaterial({ color: '#c82032', roughness: .7 }),
    white: new THREE.MeshStandardMaterial({ color: '#e8e7df', roughness: .74 }),
    black: new THREE.MeshStandardMaterial({ color: '#282c2d', roughness: .78 }),
    metal: new THREE.MeshStandardMaterial({ color: '#9da6a4', metalness: .72, roughness: .38 }),
    fork: new THREE.MeshStandardMaterial({ color: '#bd9847', metalness: .55, roughness: .43 }),
    light: new THREE.MeshStandardMaterial({ color: '#f7edc5', emissive: '#8c7743', emissiveIntensity: .22, roughness: .34 }),
    glass: new THREE.MeshStandardMaterial({ color: '#90afb1', transparent: true, opacity: .72, roughness: .24, side: THREE.DoubleSide }),
  };
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const rod = new THREE.CylinderGeometry(.5, .5, 1, 6);
  geometry.push(cube, rod);
  const up = new THREE.Vector3(0, 1, 0);

  function box(x, y, z, w, h, d, material, yaw = 0) {
    const mesh = new THREE.Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  function cylinder(x, y, z, radius, height, material, radialSegments = 8, rotationZ = 0) {
    const shape = new THREE.CylinderGeometry(radius, radius, height, radialSegments);
    geometry.push(shape);
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rotationZ;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  function beam(from, to, radius, material) {
    const start = new THREE.Vector3(...from);
    const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    const mesh = new THREE.Mesh(rod, material);
    mesh.position.copy(start).add(end).multiplyScalar(.5);
    mesh.quaternion.setFromUnitVectors(up, direction.clone().normalize());
    mesh.scale.set(radius * 2, direction.length(), radius * 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  }
  function wheel(z, radius, centerY) {
    cylinder(0, centerY, z, radius, .16, materials.rubber, 14, Math.PI / 2);
    cylinder(0, centerY, z, .10, .20, materials.metal, 10, Math.PI / 2);
    const rim = new THREE.TorusGeometry(radius * .73, .018, 5, 14);
    geometry.push(rim);
    for (const side of [-1, 1]) {
      const ring = new THREE.Mesh(rim, materials.metal);
      ring.position.set(side * .085, centerY, z);
      ring.rotation.y = Math.PI / 2;
      ring.castShadow = true;
      root.add(ring);
      cylinder(side * .09, centerY, z, radius * .60, .018, materials.metal, 12, Math.PI / 2);
      for (let spoke = 0; spoke < 8; spoke++) {
        const angle = spoke * Math.PI / 4;
        beam(
          [side * .10, centerY, z],
          [side * .10, centerY + Math.cos(angle) * radius * .68, z + Math.sin(angle) * radius * .68],
          .009, materials.metal,
        );
      }
    }
    for (let tread = 0; tread < 12; tread++) {
      const angle = tread * Math.PI / 6;
      box(0, centerY + Math.cos(angle) * (radius + .008), z + Math.sin(angle) * (radius + .008), .17, .045, .075, materials.black, -angle);
    }
  }

  const frontZ = .84;
  const rearZ = -.84;
  wheel(frontZ, .36, .37);
  wheel(rearZ, .34, .35);

  // Compact trellis frame, high-rally suspension and the exposed engine.
  box(0, .64, -.01, .48, .43, .50, materials.black);
  box(0, .66, .02, .34, .30, .38, materials.metal);
  for (const side of [-1, 1]) {
    beam([side * .27, .42, rearZ], [side * .28, .78, -.28], .035, materials.red);
    beam([side * .28, .78, -.28], [side * .24, .72, .28], .035, materials.red);
    beam([side * .24, .72, .28], [side * .25, 1.03, .56], .035, materials.black);
    beam([side * .24, .43, rearZ], [side * .22, .60, .16], .045, materials.metal);
    beam([side * .25, .37, frontZ], [side * .24, 1.18, .52], .055, materials.fork);
    beam([side * .25, .40, frontZ], [side * .24, 1.15, .52], .028, materials.metal);
    beam([side * .40, .52, -.20], [side * .52, .52, -.20], .028, materials.metal);
  }

  // Long saddle, white tank and red rally bodywork.
  box(0, .93, -.25, .44, .14, .62, materials.black);
  box(0, 1.08, .18, .55, .31, .63, materials.white);
  box(0, 1.20, .22, .40, .09, .48, materials.red);
  for (const side of [-1, 1]) {
    box(side * .30, .93, .12, .13, .31, .53, materials.red, side * -.10);
    box(side * .31, .80, -.35, .12, .23, .42, materials.white, side * -.12);
    box(side * .38, .91, .13, .025, .055, .32, materials.white, side * -.10);
    box(side * .40, .82, .07, .10, .11, .18, materials.red, side * -.10);
  }
  box(0, 1.02, -.73, .40, .17, .42, materials.white);
  box(0, 1.11, -.86, .31, .08, .20, materials.red);
  box(0, .73, -.63, .49, .10, .32, materials.red);

  // Tall twin-light front mask, clear screen, bars and hand guards.
  box(0, 1.18, .78, .48, .52, .24, materials.white);
  box(0, 1.34, .92, .40, .18, .09, materials.red);
  box(0, 1.20, .93, .34, .30, .07, materials.black);
  box(0, 1.28, .974, .19, .105, .018, materials.light);
  box(0, 1.12, .974, .19, .105, .018, materials.light);
  box(0, 1.53, .70, .36, .36, .055, materials.glass, -.10);
  beam([-.44, 1.29, .53], [.44, 1.29, .53], .025, materials.metal);
  for (const side of [-1, 1]) {
    beam([side * .35, 1.29, .53], [side * .53, 1.26, .54], .045, materials.black);
    beam([side * .39, 1.31, .51], [side * .47, 1.45, .49], .018, materials.metal);
    box(side * .48, 1.48, .49, .13, .08, .055, materials.black);
    box(side * .37, 1.00, .57, .24, .13, .16, materials.white, side * -.18);
  }
  box(0, .69, 1.01, .58, .12, .30, materials.red);
  box(0, .65, -.98, .39, .12, .34, materials.black);
  box(0, 1.05, -1.02, .23, .07, .12, materials.red);
  box(0, 1.00, -1.09, .18, .055, .035, materials.light);

  // Visible side exhaust and foot controls complete the adventure-bike silhouette.
  for (const side of [-1, 1]) {
    beam([side * .32, .57, -.40], [side * .43, .62, -.71], .055, materials.metal);
    cylinder(side * .43, .63, -.72, .085, .37, materials.black, 8, Math.PI / 2);
    box(side * .40, .55, -.11, .16, .07, .22, materials.metal);
  }

  function dispose() {
    root.clear();
    for (const item of geometry) item.dispose();
    for (const material of Object.values(materials)) material.dispose();
  }

  return { root, riderPose: { x: 0, y: .23, z: -.24, angle: 0 }, dispose };
}
