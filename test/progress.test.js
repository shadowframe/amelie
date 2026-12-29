import { test } from 'node:test';
import assert from 'node:assert/strict';
import { collectItem, discoverMagic, restoreProgress, saveProgress, toggleEquipment } from '../src/progress.js';
import { dropsByWorld, pickupAt, pickupRadius } from '../src/items.js';
import { bounds, spawn } from '../src/variants.js';

test('nearby, reachable loot can be collected once and does not apply itself as equipment', () => {
  const progress = restoreProgress(null);
  for (const drops of Object.values(dropsByWorld)) {
    assert.equal(pickupAt(spawn, drops), null);
    for (const drop of drops) {
      assert.ok(drop.x >= bounds.minX && drop.x <= bounds.maxX && drop.z >= bounds.minZ && drop.z <= bounds.maxZ);
      assert.equal(pickupAt({ x: drop.x + pickupRadius + .01, z: drop.z }, drops), null);
      assert.equal(pickupAt({ x: drop.x + pickupRadius - .01, z: drop.z }, drops)?.id, drop.id);
      assert.ok(collectItem(progress, drop.id));
      assert.equal(collectItem(progress, drop.id), false);
    }
  }
  assert.deepEqual(progress.equipped, { hand: null, back: null, feet: null, accessory: null });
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
