import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectItem, discoverMagic, restoreProgress, saveProgress, toggleEquipment } from '../src/progress.js';
import { dropsByWorld, pickupAt, pickupRadius } from '../src/items.js';
import { bounds, spawn } from '../src/variants.js';
import { aquariumPoint, roomBounds, roomObstacles, roomSpawn, tabletopGameBoy } from '../src/room-layout.js';
import { makeNavigation } from '../src/navigation.js';

test('nearby, reachable loot can be collected once and does not apply itself as equipment', () => {
  const progress = restoreProgress(null);
  for (const [location, drops] of Object.entries(dropsByWorld)) {
    assert.equal(pickupAt(location === 'room' ? roomSpawn : spawn, drops), null);
    const { minX, maxX, minZ, maxZ } = location === 'room' ? roomBounds : bounds;
    for (const drop of drops) {
      assert.ok(drop.x >= minX && drop.x <= maxX && drop.z >= minZ && drop.z <= maxZ);
      assert.equal(pickupAt({ x: drop.x + pickupRadius + .01, z: drop.z }, drops), null);
      assert.equal(pickupAt({ x: drop.x + pickupRadius - .01, z: drop.z }, drops)?.id, drop.id);
      assert.ok(collectItem(progress, drop.id));
      assert.equal(collectItem(progress, drop.id), false);
    }
  }
  assert.deepEqual(progress.equipped, { hand: null, back: null, feet: null, accessory: null });
});

test('the room pickups, aquarium and Game Boy can be reached from the entry', () => {
  const nav = makeNavigation(roomBounds, roomObstacles);
  const [aquaPin, shoes] = dropsByWorld.room;
  for (const target of [aquaPin, shoes, aquariumPoint, tabletopGameBoy.approach]) {
    const destination = nav.route(roomSpawn, target).at(-1);
    assert.ok(destination);
    assert.ok(Math.hypot(destination.x - target.x, destination.z - target.z) < .1);
  }
  assert.ok(Math.hypot(aquaPin.x - aquariumPoint.x, aquaPin.z - aquariumPoint.z) < aquariumPoint.reach);
});

test('different slots coexist; replacing a piece leaves it in the bag, and either piece can be removed', () => {
  const progress = restoreProgress(null);
  assert.equal(toggleEquipment(progress, 'mistBoots'), false);
  for (const id of ['trailBoots', 'mistBoots', 'mossCape']) collectItem(progress, id);
  toggleEquipment(progress, 'trailBoots');
  toggleEquipment(progress, 'mossCape');
  assert.deepEqual(progress.equipped, { hand: null, back: 'mossCape', feet: 'trailBoots', accessory: null });
  toggleEquipment(progress, 'mistBoots');
  assert.equal(progress.equipped.feet, 'mistBoots');
  assert.ok(progress.owned.has('trailBoots'));
  toggleEquipment(progress, 'mistBoots');
  assert.equal(progress.equipped.feet, null);
  assert.equal(progress.equipped.back, 'mossCape');
});

test('saving and restoring keeps unequipped loot and equipped items without respawning any owned loot', () => {
  const progress = restoreProgress(null);
  collectItem(progress, 'meadowPin');
  collectItem(progress, 'trailBoots');
  toggleEquipment(progress, 'meadowPin');
  const saved = JSON.parse(JSON.stringify(saveProgress(progress, 'star')));
  assert.equal(saved.variant, 'star');
  const restored = restoreProgress(saved);
  assert.deepEqual(restored, progress);
  assert.deepEqual(dropsByWorld.sun.filter(({ id }) => !restored.owned.has(id)), []);
});

test('saved snapshots keep equipment and items after live progress changes', () => {
  const progress = restoreProgress(null);
  collectItem(progress, 'trailBoots');
  toggleEquipment(progress, 'trailBoots');
  const saved = saveProgress(progress, 'sun');

  toggleEquipment(progress, 'trailBoots');
  collectItem(progress, 'meadowPin');

  assert.equal(saved.equipped.feet, 'trailBoots');
  assert.deepEqual(saved.items, ['trailBoots']);
});

test('legacy saves migrate story flags without changing wand or equipment', () => {
  const progress = restoreProgress({ discovered: true, hand: 'firstWand', items: ['trailBoots'] });
  assert.deepEqual(progress.story, { introduced: false, hasLaptop: false, cutsceneCompleted: false });
  assert.ok(progress.owned.has('firstWand'));
  assert.ok(progress.owned.has('trailBoots'));
  assert.equal(progress.equipped.hand, 'firstWand');
});

test('laptop and completed cutscene restore consistently in either direction', () => {
  for (const saved of [
    { story: { hasLaptop: true } },
    { story: { cutsceneCompleted: true } },
    { items: ['janLaptop'] },
  ]) {
    const progress = restoreProgress(saved);
    assert.equal(progress.story.hasLaptop, true);
    assert.ok(progress.owned.has('janLaptop'));
    assert.equal(progress.story.cutsceneCompleted, saved.story?.cutsceneCompleted === true);
    assert.deepEqual(restoreProgress(saveProgress(progress, 'room')), progress);
  }
  const progress = restoreProgress(null);
  assert.ok(collectItem(progress, 'janLaptop'));
  assert.equal(progress.story.hasLaptop, true);
  const equipment = { ...progress.equipped };
  assert.equal(toggleEquipment(progress, 'janLaptop'), false);
  assert.deepEqual(progress.equipped, equipment);
});

test('story snapshots are isolated and normalize completed cutscenes without mutating progress', () => {
  const progress = restoreProgress(null);
  progress.story.introduced = true;
  progress.story.cutsceneCompleted = true;
  const saved = saveProgress(progress, 'room');
  assert.deepEqual(saved.story, { introduced: true, hasLaptop: true, cutsceneCompleted: true });
  assert.ok(saved.items.includes('janLaptop'));
  assert.equal(progress.story.hasLaptop, false);
  assert.equal(progress.owned.has('janLaptop'), false);
  progress.story.introduced = false;
  progress.story.cutsceneCompleted = false;
  assert.deepEqual(saved.story, { introduced: true, hasLaptop: true, cutsceneCompleted: true });
  assert.ok(restoreProgress(saved).owned.has('janLaptop'));
});

test('old saves keep the wand and only the rune quest grants it', () => {
  const legacy = restoreProgress({ variant: 'mist', discovered: true, hand: 'firstWand' });
  assert.ok(legacy.owned.has('firstWand'));
  assert.equal(legacy.equipped.hand, 'firstWand');
  const newGame = restoreProgress({ items: ['firstWand', 'moonCape', 'missing'], equipped: { hand: 'firstWand', back: 'starPin', feet: 'moonCape' } });
  assert.deepEqual(newGame.owned, new Set(['moonCape']));
  assert.deepEqual(newGame.equipped, { hand: null, back: null, feet: null, accessory: null });
  assert.equal(collectItem(newGame, 'firstWand'), false);
  assert.ok(discoverMagic(newGame));
  assert.equal(discoverMagic(newGame), false);
  assert.ok(newGame.owned.has('firstWand'));
  assert.equal(newGame.equipped.hand, null);
});
