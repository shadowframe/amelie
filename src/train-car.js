import * as THREE from 'three';

// The character's legs pivot at y=.70 in its unscaled model. With the
// intro character scaled to .82, this places the seated hips on the cushion.
export const trainCarSpawn = { x: -.8, z: .12 };
export const trainCarSeatY = -.094;
export const trainCarFacing = Math.PI / 2;
export const trainCarTheme = {
  sky: '#b9dbe5', sun: '#fff0cf', sunPower: 1.4,
  ambient: '#e8e2d6', groundLight: '#858a80', magic: '#f1d59b',
};
export const trainCarCameraShots = {
  carWindow: {
    target: [.9, 1.1, -.8], mobileTarget: [.4, -.8, -.8],
    offset: [2, .65, 9], desktopSpan: 5.6, mobileSpan: 7.2,
  },
};

export function makeTrainCar() {
  const root = new THREE.Group();
  root.name = 'train-car';
  const cube = new THREE.BoxGeometry();
  const materials = new Map();
  function mat(color) {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: .88 }));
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

  // The camera looks through the open near side of a continuous carriage.
  box(root, 0, -.12, -.3, 24, .24, 4.4, '#a77c5e');
  box(root, 0, -1.3, 1.83, 24, 2.4, .14, '#746d60');
  box(root, 0, -.19, 1.92, 24, .13, .08, '#bca585');
  for (let x = -11.5; x <= 11.5; x += .5) box(root, x, .005, -.3, .025, .015, 4.4, '#805e4e', false);
  box(root, 0, .51, -1.65, 24, 1.02, .22, '#d6c6a9');
  box(root, 0, 3.18, -1.65, 24, .56, .22, '#e6d9bf');
  box(root, 0, 3.53, -.3, 24, .16, 4.4, '#e6d9bf');
  for (let i = -3; i <= 3; i++) {
    const x = i * 3.3;
    box(root, x + 1.65, 2, -1.65, .5, 1.84, .22, '#e6d9bf');
    for (const side of [-1, 1]) box(root, x + side * 1.4, 2, -1.48, .12, 1.98, .13, '#805f4d');
    for (const y of [1.04, 2.96]) box(root, x, y, -1.48, 2.92, .13, .13, '#805f4d');
    box(root, x, .98, -1.38, 3.02, .11, .38, '#b48e6b');
  }
  box(root, 0, 3.37, -1.5, 24, .12, .5, '#ab8465');

  // Landscape layers sit behind the open window. A broad, repeating strip
  // keeps the view populated as the trees and fields pass by.
  box(root, 0, 2.1, -4.5, 16, 5, .1, '#a8d7e4', false);
  box(root, 0, 1.35, -4.35, 16, .95, .12, '#a7c7ae', false);
  box(root, 0, .85, -4.2, 16, .55, .12, '#7fa67e', false);
  box(root, 0, .5, -4.05, 16, .45, .12, '#b0c985', false);
  // Soft, horizontal foliage trails belong to the scenery, not the camera:
  // they can be hidden entirely when reduced motion is requested.
  const trailGeometry = new THREE.PlaneGeometry(2.4, .8);
  const trailMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { color: { value: new THREE.Color('#709c6e') } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      varying vec2 vUv;
      void main() {
        float horizontal = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.25, 1.0, vUv.x));
        float vertical = 1.0 - smoothstep(0.18, 0.5, abs(vUv.y - 0.5));
        gl_FragColor = vec4(color, horizontal * vertical * 0.32);
      }
    `,
  });
  const scenery = [];
  const trails = [];
  const spacing = 3;
  const count = 7;
  for (let i = 0; i < count; i++) {
    const group = new THREE.Group();
    group.name = 'passing-tree';
    group.position.z = -3.3 - (i % 2) * .22;
    root.add(group);
    const trail = new THREE.Mesh(trailGeometry, trailMaterial);
    trail.name = 'motion-trail';
    trail.position.set(.9, 1.68, -.2);
    group.add(trail);
    trails.push(trail);
    box(group, 0, 1.07, 0, .14, .9, .14, '#806344', false);
    box(group, 0, 1.72, 0, .72, .62, .28, i % 2 ? '#6d9a69' : '#82a970', false);
    box(group, -.2, 1.5, .02, .52, .43, .28, '#729c69', false);
    box(group, .21, 1.53, .02, .48, .48, .28, '#8eb679', false);
    box(group, 1.15, .66, .05, .72, .22, .18, '#d6ca86', false);
    scenery.push(group);
  }
  function animate(time, motion = true) {
    const travel = motion ? time * 1.25 : 0;
    for (const trail of trails) trail.visible = motion;
    const length = spacing * count;
    for (let i = 0; i < count; i++) {
      scenery[i].position.x = ((i * spacing - travel) % length + length) % length - length / 2;
    }
  }
  animate(0);

  // The cutaway shows the end of the bench: its back is to Amelie's left,
  // while the cushion extends beneath her towards her feet on the right.
  for (const x of [-1.04, 1.16, 3.36, 5.56]) {
    box(root, x - .04, .26, .12, .40, .38, .82, '#76544c');
    box(root, x, .43, .12, .88, .1, .84, '#a55f57');
    box(root, x - .44, .79, .12, .18, 1.06, 1.0, '#a55f57');
    box(root, x - .44, 1.34, .12, .23, .1, 1.04, '#c18572');
    box(root, x - .44, .28, .12, .22, .45, 1.04, '#795d50');
    // Armrests and seat divisions make each place readable from the aisle.
    box(root, x + .24, .66, -.28, .56, .09, .12, '#bc9677');
    box(root, x + .5, .54, -.28, .08, .28, .12, '#795d50');
  }
  // Fold-down tables and overhead racks repeat along the passenger compartment.
  for (const x of [.1, 2.3, 4.5]) {
    box(root, x, .72, -.91, .54, .08, .65, '#b79171');
    box(root, x, .37, -1.12, .1, .7, .1, '#73594e');
    box(root, x, 3.02, -.98, 1.8, .08, .65, '#997b67');
    for (const side of [-1, 1]) box(root, x + side * .76, 3.13, -1.08, .08, .24, .38, '#997b67');
  }
  box(root, 2.3, 3.2, -.99, .75, .32, .42, '#6d8d89');
  box(root, 2.3, 3.38, -.99, .3, .06, .12, '#d5ba8e');

  function dispose() {
    root.removeFromParent();
    cube.dispose();
    trailGeometry.dispose();
    trailMaterial.dispose();
    for (const material of materials.values()) material.dispose();
  }
  return { root, animate, dispose };
}
