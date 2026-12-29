import * as THREE from 'three';

export const introBounds = { minX: -3.65, maxX: 3.65, minZ: -3.05, maxZ: 3.05 };
export const introSpawn = { x: .1, z: -.05 };
export const introTheme = {
  id: 'intro', sky: '#48506c', sun: '#ffd8ad', sunPower: 1.25,
  ambient: '#c8c3d5', groundLight: '#55516a', magic: '#f1d59b',
};

export function makeIntroRoom() {
  const root = new THREE.Group();
  const cube = new THREE.BoxGeometry();
  const materials = new Map();
  const extraGeometries = [];
  const pointLights = [];

  function material(color, roughness = .88) {
    const key = `${color}:${roughness}`;
    if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness }));
    return materials.get(key);
  }

  function block(x, y, z, width, height, depth, color, options = {}) {
    const mesh = new THREE.Mesh(cube, material(color, options.roughness));
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = options.castShadow ?? true;
    mesh.receiveShadow = options.receiveShadow ?? true;
    root.add(mesh);
    return mesh;
  }

  function sphere(x, y, z, radius, color) {
    const geometry = new THREE.SphereGeometry(radius, 12, 8);
    extraGeometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    root.add(mesh);
    return mesh;
  }

  // A small, open-front room lets the camera read the bedtime scene at a glance.
  block(0, -.14, 0, 7.65, .28, 6.45, '#927d83');
  block(0, 1.55, -3.2, 7.65, 3.1, .18, '#d8c6d2');
  block(-3.74, 1.55, 0, .18, 3.1, 6.45, '#e7d7cd');
  block(0, 3.06, -3.16, 7.6, .12, .28, '#b99fae');
  block(0, .025, .1, 4.4, .05, 3.25, '#d8b8c8', { castShadow: false });

  // Bed, pillow and folded blanket; Amelie is posed over the mattress by makeGame.
  block(.05, .3, -.05, 3.55, .38, 2.02, '#755463');
  block(.05, .62, -.05, 3.42, .28, 1.9, '#f5e9df');
  block(-1.72, .94, -.05, .17, 1.08, 2.06, '#805e70');
  block(-1.31, .81, -.05, .57, .16, .88, '#fff3eb');
  block(.35, 1.17, -.05, 2.4, .28, 1.78, '#ba829b');
  block(.35, 1.325, -.05, 2.2, .025, 1.54, '#d69ab0');
  block(-.2, 1.36, -.05, .08, .035, 1.45, '#f1d7c4', { castShadow: false });
  block(.48, 1.36, -.05, .08, .035, 1.45, '#f1d7c4', { castShadow: false });
  block(1.14, 1.36, -.05, .08, .035, 1.45, '#f1d7c4', { castShadow: false });

  // A bedside table, warm lamp and a running Toniebox with its little figure.
  block(-2.25, .36, -.84, .68, .62, .62, '#9a735e');
  block(-2.25, .69, -.84, .79, .12, .72, '#bd9574');
  block(-2.49, .37, -1.08, .08, .64, .08, '#75574e');
  block(-2.01, .37, -1.08, .08, .64, .08, '#75574e');
  block(-2.49, .37, -.6, .08, .64, .08, '#75574e');
  block(-2.01, .37, -.6, .08, .64, .08, '#75574e');

  block(-2.23, .91, -.82, .4, .4, .4, '#75a69d');
  block(-2.23, 1.13, -.612, .23, .11, .025, '#4f7974');
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      block(-2.30 + column * .07, .91 + row * .065, -.596, .025, .025, .012, '#315d5a', { castShadow: false });
    }
  }
  sphere(-2.08, .84, -.592, .027, '#f3d28d');
  block(-2.23, 1.17, -.82, .2, .08, .2, '#eed39a');
  block(-2.23, 1.29, -.82, .14, .17, .14, '#d88b62');
  sphere(-2.23, 1.42, -.82, .105, '#e8b778');
  block(-2.31, 1.51, -.82, .045, .09, .07, '#b97157');
  block(-2.15, 1.51, -.82, .045, .09, .07, '#b97157');
  block(-2.31, 1.42, -.729, .025, .025, .015, '#473d4d', { castShadow: false });
  block(-2.15, 1.42, -.729, .025, .025, .015, '#473d4d', { castShadow: false });

  block(-2.47, .83, -.67, .08, .08, .08, '#e5bd79');
  block(-2.47, .91, -.67, .05, .08, .05, '#e5bd79');
  block(-2.47, .99, -.67, .18, .18, .18, '#f0d39b');
  const lamp = new THREE.PointLight('#ffd29b', 2.1, 4.2, 2);
  lamp.position.set(-2.38, 1.3, -.8);
  root.add(lamp);
  pointLights.push(lamp);

  // Moonlit window, curtains, simple wall art and a toy shelf.
  block(1.87, 1.94, -3.08, 1.72, 1.45, .08, '#9b7889');
  block(1.87, 1.94, -3.025, 1.48, 1.2, .035, '#68718e', { castShadow: false });
  block(1.87, 1.94, -2.99, .06, 1.18, .04, '#d8c6d2', { castShadow: false });
  block(1.87, 1.94, -2.99, 1.45, .06, .04, '#d8c6d2', { castShadow: false });
  sphere(2.16, 2.2, -2.96, .17, '#f5dfab');
  block(1.08, 1.94, -3.01, .24, 1.48, .18, '#a87c91');
  block(2.66, 1.94, -3.01, .24, 1.48, .18, '#a87c91');
  block(-.24, 2.28, -3.06, .46, .46, .07, '#f0d8a8');
  block(-.24, 2.28, -3.005, .12, .48, .025, '#d5aa79');
  block(-.24, 2.28, -3.005, .48, .12, .025, '#d5aa79');
  block(-.8, 2.67, -3.07, .09, .32, .05, '#f0d8a8');
  block(-.8, 2.67, -3.07, .32, .09, .05, '#f0d8a8');
  block(3.13, .96, -2.43, .82, .13, .52, '#94715e');
  block(3.13, 1.37, -2.43, .82, .13, .52, '#94715e');
  block(3.13, 1.78, -2.43, .82, .13, .52, '#94715e');
  for (let i = 0; i < 4; i++) {
    block(2.88 + i * .16, 1.16, -2.43, .1, .3 + (i % 2) * .08, .34, ['#d48a70', '#7b9a89', '#e6c17f', '#8c829d'][i]);
    block(2.88 + i * .16, 1.57, -2.43, .1, .3 + ((i + 1) % 2) * .08, .34, ['#89a8a2', '#d9a5aa', '#b99c77', '#71859d'][i]);
  }

  // A plush toy on the rug gives the room a child-sized, lived-in feel.
  block(2.15, .23, .73, .42, .36, .32, '#d5ae86');
  sphere(2.15, .48, .79, .2, '#e4c198');
  block(2.03, .66, .79, .08, .22, .09, '#e4c198');
  block(2.27, .66, .79, .08, .22, .09, '#e4c198');
  block(2.09, .49, .968, .035, .035, .02, '#55424d', { castShadow: false });
  block(2.21, .49, .968, .035, .035, .02, '#55424d', { castShadow: false });

  return {
    root,
    animate() {},
    dispose() {
      root.removeFromParent();
      cube.dispose();
      for (const geometry of extraGeometries) geometry.dispose();
      for (const item of materials.values()) item.dispose();
      for (const light of pointLights) light.dispose?.();
    },
  };
}
