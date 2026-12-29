import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { makeTrainStation, trainExitStart, trainExitEnd } from '../src/train-station.js';

test('train approaches the platform and stops instead of moving indefinitely', () => {
  const station = makeTrainStation();
  const train = station.root.getObjectByName('intro-train');
  assert.equal(train.visible, false);
  station.animate(10);
  station.setBeat('train-arriving');
  const startingX = train.position.x;
  assert.equal(train.visible, true);
  station.animate(12);
  assert.ok(train.position.x < startingX);
  station.animate(14);
  const stoppedX = train.position.x;
  assert.ok(stoppedX < 0);
  station.animate(20);
  assert.equal(train.position.x, stoppedX);
  station.dispose();
});

test('reduced motion presents the train at the platform immediately', () => {
  const station = makeTrainStation();
  const train = station.root.getObjectByName('intro-train');
  station.setBeat('train-arriving', false);
  assert.equal(train.visible, true);
  const stoppedX = train.position.x;
  station.animate(10, false);
  assert.equal(train.position.x, stoppedX);
  station.dispose();
});

test('both train ends and the carriage junction are closed across their height and width', () => {
  for (const destination of [false, true]) {
    const station = makeTrainStation({ destination });
    const train = station.root.getObjectByName('intro-train');
    station.setBeat('train-arriving', false);
    station.root.updateMatrixWorld(true);

    for (const [label, startX, direction] of [
      ['front', -9, 1],
      ['rear', 9, -1],
      ['junction', 0, 1],
    ]) {
      for (const y of [.45, 1.4, 2.85]) {
        for (const z of [-1.1, 0, 1.1]) {
          const ray = new THREE.Raycaster(
            new THREE.Vector3(train.position.x + startX, y, train.position.z + z),
            new THREE.Vector3(direction, 0, 0),
            0,
            .8,
          );
          assert.ok(ray.intersectObject(train, true).length > 0,
            `${destination ? 'destination' : 'intro'} ${label} is open at y=${y}, z=${z}`);
        }
      }
    }
    station.dispose();
  }
});

test('destination train arrives and its doors open a clear platform passage', () => {
  const station = makeTrainStation({ destination: true });
  const train = station.root.getObjectByName('intro-train');
  const left = train.getObjectByName('train-door-left');
  const right = train.getObjectByName('train-door-right');
  assert.equal(train.visible, false);
  station.animate(10);
  station.setBeat('train-arriving');
  const startX = train.position.x;
  station.animate(12);
  assert.ok(train.position.x < startX);
  station.animate(14);
  assert.equal(train.position.x, -1);

  const passageBlocked = (x, y) => {
    station.root.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(
      new THREE.Vector3(trainExitStart.x + x, y, trainExitStart.z),
      new THREE.Vector3(0, 0, 1),
      0,
      trainExitEnd.z - trainExitStart.z,
    );
    return ray.intersectObject(train, true).length > 0;
  };
  assert.ok(passageBlocked(0, 1.4));
  const leftClosed = left.position.x;
  const rightClosed = right.position.x;
  station.setBeat('train-doors-open');
  station.animate(14.5);
  assert.ok(left.position.x < leftClosed);
  assert.ok(right.position.x > rightClosed);
  station.animate(15);
  for (const x of [-.27, 0, .27]) {
    for (const y of [.5, 1.4, 2.2]) {
      assert.equal(passageBlocked(x, y), false, `exit blocked at x=${x}, y=${y}`);
    }
  }
  assert.ok(trainExitStart.z < trainExitEnd.z);
  for (const point of [trainExitStart, trainExitEnd]) {
    assert.ok(point.x >= -3.65 && point.x <= 3.65);
    assert.ok(point.z >= -3.05 && point.z <= 3.05);
  }
  station.dispose();
});

test('destination reduced motion immediately arrives and opens the passage', () => {
  const station = makeTrainStation({ destination: true });
  const train = station.root.getObjectByName('intro-train');
  station.setBeat('train-arriving', false);
  assert.equal(train.visible, true);
  assert.equal(train.position.x, -1);
  station.setBeat('train-doors-open', false);
  station.root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(
    new THREE.Vector3(trainExitStart.x, 1.4, trainExitStart.z),
    new THREE.Vector3(0, 0, 1),
    0,
    trainExitEnd.z - trainExitStart.z,
  );
  assert.equal(ray.intersectObject(train, true).length, 0);
  station.dispose();
});
