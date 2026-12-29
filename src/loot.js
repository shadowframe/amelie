import * as THREE from 'three';
import { icon } from './art.js';
import { modelGear } from './gear.js';
import { items, pickupAt } from './items.js';

export function makeLoot(layer, drops, goTo) {
  const root = new THREE.Group();
  const resources = new Set();
  const use = (resource) => { resources.add(resource); return resource; };
  const cube = use(new THREE.BoxGeometry());
  const ringGeometry = use(new THREE.RingGeometry(.39, .445, 32));
  const baseGeometry = use(new THREE.PlaneGeometry(1.43, 1.43));
  const beamGeometry = use(new THREE.CylinderGeometry(.075, .31, 1.13, 16, 1, true));
  const screen = new THREE.Vector3();
  const materials = new Map();
  const active = [];
  const fading = [];
  function box(group, x, y, z, w, h, d, color) {
    if (!materials.has(color)) materials.set(color, use(new THREE.MeshStandardMaterial({ color, roughness: .8, emissive: color, emissiveIntensity: .19 })));
    const mesh = new THREE.Mesh(cube, materials.get(color));
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    group.add(mesh);
    return mesh;
  }
  function glow(color, fragment) {
    return use(new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(color) } },
      vertexShader: 'varying vec2 uv0; void main(){ uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `uniform vec3 tint; varying vec2 uv0; void main(){ gl_FragColor=vec4(tint, ${fragment}); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    }));
  }
  for (const drop of drops) {
    const item = items[drop.id];
    const group = new THREE.Group();
    group.position.set(drop.x, 0, drop.z);
    root.add(group);
    const ringMaterial = use(new THREE.MeshBasicMaterial({ color: item.color, transparent: true, depthWrite: false, toneMapped: false }));
    const ring = new THREE.Mesh(ringGeometry, ringMaterial);
    ring.position.y = .029;
    ring.rotation.x = -Math.PI / 2;
    group.add(ring);
    const pool = new THREE.Mesh(baseGeometry, glow(item.color, '0.55 * pow(max(0.0, 1.0 - length(uv0-0.5)*2.0), 1.45)'));
    pool.position.y = .022;
    pool.rotation.x = -Math.PI / 2;
    group.add(pool);
    const beam = new THREE.Mesh(beamGeometry, glow(item.color, '0.19 * sin(uv0.y * 3.14159) * (1.0 - uv0.y * 0.6)'));
    beam.position.y = .61;
    group.add(beam);
    const model = new THREE.Group();
    group.add(model);
    const modelParts = (parent) => modelGear(item, (...args) => box(parent, ...args));
    if (item.slot === 'feet') {
      for (const sign of [-1, 1]) {
        const foot = new THREE.Group();
        foot.position.x = sign * .15;
        foot.position.z = sign * .055;
        model.add(foot);
        modelParts(foot);
      }
    } else {
      modelParts(model);
      if (item.slot === 'accessory') model.scale.setScalar(1.75);
    }
    const sparkMaterial = use(new THREE.MeshBasicMaterial({ color: item.color, transparent: true, depthWrite: false, toneMapped: false }));
    const sparks = Array.from({ length: 10 }, (_, i) => {
      const spark = new THREE.Mesh(cube, sparkMaterial);
      spark.scale.setScalar(i % 3 === 0 ? .063 : .041);
      group.add(spark);
      return spark;
    });
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'loot-label';
    label.style.setProperty('--loot-color', item.color);
    label.title = `${item.name} einsammeln`;
    label.setAttribute('aria-label', label.title);
    label.dataset.loot = drop.id;
    label.innerHTML = `${icon('spark')}<span>${item.name}</span>`;
    label.hidden = true;
    label.addEventListener('click', () => goTo(drop));
    layer.append(label);
    active.push({ drop, group, ring, ringMaterial, pool, beam, model, baseHeight: item.slot === 'back' ? 1.03 : .65, sparks, sparkMaterial, label });
  }
  const available = active.map(({ drop }) => drop);

  function collect(position, now) {
    const drop = pickupAt(position, available);
    if (!drop) return null;
    const index = available.indexOf(drop);
    available.splice(index, 1);
    const [node] = active.splice(index, 1);
    node.label.remove();
    node.model.visible = node.beam.visible = node.pool.visible = false;
    node.start = now;
    fading.push(node);
    return drop.id;
  }

  function animate(now, animateMotion, camera, width, height) {
    const t = animateMotion ? now / 1000 : 0;
    for (const { drop, label, model, baseHeight, ring, ringMaterial, sparks } of active) {
      const phase = t * 2.45 + drop.x;
      model.position.y = baseHeight + Math.sin(phase) * .10;
      model.rotation.y = Math.sin(t * 1.15 + drop.x) * .45 + .40;
      ring.scale.setScalar(1 + .21 * (1 + Math.sin(phase)));
      ringMaterial.opacity = .66 + Math.cos(phase) * .31;
      for (let i = 0; i < sparks.length; i++) {
        const a = i * 2.399963 + t * .45;
        sparks[i].position.set(Math.cos(a) * (.31 + (i % 3) * .12), .17 + ((i / sparks.length + t * .29) % 1) * 1.05, Math.sin(a) * .47);
        sparks[i].rotation.set(a, a * .4, a);
      }
      screen.set(drop.x, 1.21, drop.z).project(camera);
      const x = (screen.x + 1) * width / 2;
      const y = (1 - screen.y) * height / 2;
      label.hidden = x < 12 || x > width - 12 || y < 24 || y > height - 19;
      if (!label.hidden) label.style.transform = `translate(${Math.round(Math.max(66, Math.min(width - 66, x)))}px,${Math.round(y)}px) translate(-50%,-100%)`;
    }
    for (let index = fading.length - 1; index >= 0; index--) {
      const { group, start, ring, ringMaterial, sparks, sparkMaterial } = fading[index];
      const age = Math.max(0, (now - start) / 650);
      if (age >= 1) {
        group.removeFromParent();
        fading.splice(index, 1);
        continue;
      }
      ring.scale.setScalar(1 + age * (animateMotion ? 1.65 : .25));
      ringMaterial.opacity = sparkMaterial.opacity = 1 - age;
      if (animateMotion) for (let i = 0; i < sparks.length; i++) {
        const a = i * 2.399963;
        const r = .22 + age * (.50 + (i % 4) * .18);
        sparks[i].position.set(Math.cos(a) * r, .5 + Math.sin(age * 2.4) * (.26 + (i % 4) * .16), Math.sin(a) * r);
      }
    }
  }
  function dispose() {
    layer.replaceChildren();
    for (const resource of resources) resource.dispose();
  }
  return { root, collect, animate, dispose };
}
