import * as THREE from 'three';
import { modelGear } from './gear.js';
import { items } from './items.js';

export function makeCharacter(outfit) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const cube = new THREE.BoxGeometry();
  const palette = new Map();
  function voxel(parent, x, y, z, w, h, d, color) {
    if (!palette.has(color)) palette.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
    const mesh = new THREE.Mesh(cube, palette.get(color));
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function pivot(parent, x, y, z) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  }
  const skin = '#ebb089';
  const warmSkin = '#d99370';
  const hairColor = new THREE.Color(outfit.hair);
  const hairShadow = hairColor.clone().multiplyScalar(0.66);
  const hairMid = hairColor.clone().lerp(new THREE.Color(outfit.light), .18);
  const hairHighlight = hairColor.clone().lerp(new THREE.Color(outfit.light), .32);
  const top = pivot(body, 0, 1.24, 0);
  voxel(top, 0, 0.28, 0, .66, .64, .62, skin);
  voxel(top, 0, -.048, 0, .24, .20, .23, warmSkin);
  voxel(top, 0, .36, -.31, .76, .68, .18, hairShadow);
  voxel(top, 0, .635, -.012, .75, .19, .68, outfit.hair);
  const crownStrand = voxel(top, -.14, .739, -.08, .34, .018, .055, hairMid);
  crownStrand.rotation.y = -.28;
  for (const sign of [-1, 1]) {
    voxel(top, sign * .344, .38, .008, .135, .57, .62, outfit.hair);
    voxel(top, sign * .392, .15, .16, .15, .63, .28, sign === 1 ? hairMid : outfit.hair);
    voxel(top, sign * .36, .12, -.18, .16, .72, .37, hairShadow);
    voxel(top, sign * .412, .01, .22, .10, .35, .19, outfit.hair);
    voxel(top, sign * .385, .35, .326, .035, .13, .024, hairHighlight);
    voxel(top, sign * .383, .17, .326, .032, .10, .022, hairMid);
    voxel(top, sign * .161, .301, .315, .087, .069, .026, '#44352e');
    voxel(top, sign * .152, .32, .33, .023, .022, .01, '#fff1cb');
    voxel(top, sign * .23, .219, .316, .076, .036, .018, '#da8a77');
    voxel(top, sign * .157, .386, .317, .094, .023, .012, outfit.hair);
  }
  voxel(top, -.177, .544, .326, .354, .17, .086, outfit.hair);
  voxel(top, -.256, .482, .329, .15, .09, .086, outfit.hair);
  voxel(top, -.308, .415, .326, .092, .081, .085, outfit.hair);
  voxel(top, -.15, .605, .372, .20, .022, .018, hairHighlight);
  voxel(top, -.23, .55, .379, .026, .075, .018, hairMid);
  voxel(top, .185, .569, .32, .266, .11, .069, outfit.hair);
  voxel(top, .273, .512, .342, .062, .032, .025, hairMid);
  voxel(top, 0, .242, .331, .068, .058, .05, '#e99f7c');
  voxel(top, 0, .145, .317, .117, .026, .016, '#98544a');
  voxel(top, 0, .154, .328, .071, .014, .012, '#fff0d6');

  voxel(body, 0, .95, 0, .54, .52, .35, outfit.shirt);
  voxel(body, 0, .79, .005, .55, .28, .38, outfit.bib);
  voxel(body, 0, .947, .185, .36, .27, .075, outfit.bib);
  voxel(body, 0, .915, .228, .19, .105, .02, outfit.seam);
  voxel(body, 0, .937, .241, .14, .02, .014, outfit.bib);
  const legs = [], lowerLegs = [], arms = [], defaultBoots = [], defaultBack = new THREE.Group();
  body.add(defaultBack);
  for (const sign of [-1, 1]) {
    voxel(body, sign * .148, 1.087, .179, .075, .23, .048, outfit.bib);
    voxel(body, sign * .147, 1.015, .212, .047, .047, .025, outfit.badge);
    const arm = pivot(body, sign * .316, 1.105, 0);
    arms.push(arm);
    voxel(arm, 0, -.051, 0, .17, .19, .24, outfit.shirt);
    voxel(arm, 0, -.213, .01, .13, .22, .135, skin);
    voxel(arm, 0, -.325, .025, .146, .10, .15, skin);
    const leg = pivot(body, sign * .139, .70, 0);
    legs.push(leg);
    voxel(leg, 0, -.087, 0, .223, .20, .245, outfit.bib);
    const lowerLeg = pivot(leg, 0, -.187, 0);
    lowerLegs.push(lowerLeg);
    voxel(lowerLeg, 0, -.10, 0, .223, .20, .245, outfit.bib);
    voxel(lowerLeg, 0, -.175, .006, .229, .073, .252, outfit.seam);
    const boot = pivot(lowerLeg, 0, 0, 0);
    defaultBoots.push(boot);
    voxel(boot, 0, -.289, .019, .218, .20, .24, outfit.boot);
    voxel(boot, 0, -.390, .087, .239, .144, .36, outfit.boot);
    voxel(boot, 0, -.480, .084, .249, .067, .363, '#433b3b');
  }
  if (outfit.accessory === 'flower') {
    for (const [x, y] of [[.33,.532],[.408,.532],[.37,.57],[.37,.495]]) voxel(top, x, y, .372, .054, .061, .041, '#fff0c8');
    voxel(top, .369, .532, .404, .046, .046, .028, outfit.badge);
    voxel(defaultBack, -.27, .826, -.205, .23, .22, .19, '#b68b58');
  } else if (outfit.accessory === 'scarf') {
    voxel(body, 0, 1.177, .003, .50, .115, .42, '#cd8055');
    voxel(body, -.235, 1.065, .223, .13, .23, .042, '#cd8055');
    voxel(body, -.235, .955, .23, .145, .046, .045, outfit.badge);
    voxel(defaultBack, .244, .806, -.21, .24, .24, .20, '#87654a');
  } else {
    const cape = pivot(defaultBack, 0, 1.17, -.20);
    cape.rotation.x = .18;
    voxel(cape, 0, -.193, 0, .50, .42, .075, '#5c4d83');
    voxel(cape, 0, -.415, -.01, .64, .13, .08, '#7969a1');
    voxel(body, 0, 1.161, .204, .088, .088, .043, outfit.badge).rotation.z = Math.PI / 4;
    voxel(top, -.307, .535, .382, .096, .035, .039, outfit.badge);
    voxel(top, -.307, .535, .382, .035, .096, .039, outfit.badge);
  }
  const anchors = {
    hand: [pivot(arms[0], -.016, -.323, .12)],
    back: [pivot(body, 0, 1.165, -.195)],
    feet: lowerLegs.map((leg) => pivot(leg, 0, -.487, .035)),
    accessory: [pivot(body, .165, 1.055, .245)],
  };
  anchors.hand[0].rotation.x = Math.PI / 2.8;
  anchors.back[0].rotation.x = .18;
  anchors.accessory[0].scale.setScalar(.68);
  const worn = {};
  function equip(equipped) {
    for (const [slot, groups] of Object.entries(anchors)) {
      const id = equipped[slot];
      if (id === worn[slot]) continue;
      worn[slot] = id;
      for (const group of groups) {
        group.clear();
        if (id) modelGear(items[id], (...args) => voxel(group, ...args));
      }
    }
    defaultBack.visible = !equipped.back;
    for (const boot of defaultBoots) boot.visible = !equipped.feet;
  }

  let phase = 0;
  let stride = 0;
  function animate(dt, time, speed, casting, seated = false) {
    stride = THREE.MathUtils.damp(stride, Math.min(speed / 2.6, 1.55), 12, dt);
    phase += dt * (5.8 + speed * 1.24);
    const step = Math.sin(phase) * stride;
    legs[0].rotation.x = seated ? -Math.PI * .43 : step * .50;
    legs[1].rotation.x = seated ? -Math.PI * .43 : -step * .50;
    lowerLegs[0].rotation.x = seated ? Math.PI * .43 : 0;
    lowerLegs[1].rotation.x = seated ? Math.PI * .43 : 0;
    arms[0].rotation.x = seated ? -.32 : -step * .37 - casting * 1.65;
    arms[1].rotation.x = seated ? -.32 : step * .37;
    arms[0].rotation.z = -.04 - casting * .18;
    arms[1].rotation.z = .05;
    body.position.y = Math.abs(Math.sin(phase)) * stride * .059 + Math.sin(time * 2.8) * .013;
    body.rotation.x = stride * .085;
    top.rotation.z = Math.sin(time * 1.8) * .022;
  }
  function dispose() {
    cube.dispose();
    for (const material of palette.values()) material.dispose();
  }
  return { root, animate, dispose, equip };
}
