import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeTrainCar } from '../src/train-car.js';

test('the compartment has several seats and continuous walls between open windows', () => {
  const car = makeTrainCar();
  car.root.updateMatrixWorld(true);
  for (const x of [-1.04, 1.16, 3.36, 5.56]) {
    const seat = new THREE.Raycaster(new THREE.Vector3(x, .6, .12), new THREE.Vector3(0, -1, 0), 0, .3);
    assert.ok(seat.intersectObject(car.root, true).length > 0, `missing seat at ${x}`);
  }
  function wallAt(x, y) {
    const ray = new THREE.Raycaster(new THREE.Vector3(x, y, 2), new THREE.Vector3(0, 0, -1), 0, 3.8);
    return ray.intersectObject(car.root, true).length > 0;
  }
  for (const x of [-3.3, 0, 3.3]) {
    assert.equal(wallAt(x, 2), false, `window blocked at ${x}`);
    assert.equal(wallAt(x, .6), true, `wall missing below window at ${x}`);
  }
  assert.equal(wallAt(1.65, 2), true, 'window pillar missing');
  car.dispose();
});

test('trees pass the window and reduced motion removes their trails', () => {
  const car = makeTrainCar();
  const trees = car.root.children.filter((child) => child.name === 'passing-tree');
  assert.ok(trees.length > 0);
  const trails = trees.map((tree) => tree.getObjectByName('motion-trail'));
  assert.ok(trails.every((trail) => trail && trail.visible));

  car.animate(1);
  const movingPositions = trees.map((tree) => tree.position.x);
  car.animate(2);
  assert.ok(trees.every((tree, i) => tree.position.x !== movingPositions[i]));

  car.animate(3, false);
  const stillPositions = trees.map((tree) => tree.position.x);
  assert.ok(trails.every((trail) => !trail.visible));
  car.animate(4, false);
  assert.deepEqual(trees.map((tree) => tree.position.x), stillPositions);
  assert.ok(trails.every((trail) => !trail.visible));

  car.animate(5);
  assert.ok(trees.every((tree, i) => tree.position.x !== stillPositions[i]));
  assert.ok(trails.every((trail) => trail.visible));
  car.dispose();
});

test('disposing the car releases shared motion trail resources', () => {
  const car = makeTrainCar();
  const trail = car.root.getObjectByName('motion-trail');
  let geometryDisposed = false;
  let materialDisposed = false;
  trail.geometry.addEventListener('dispose', () => { geometryDisposed = true; });
  trail.material.addEventListener('dispose', () => { materialDisposed = true; });
  car.dispose();
  assert.ok(geometryDisposed);
  assert.ok(materialDisposed);
});
