import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readSaveSlot, restoreSaveSlots, SAVE_SLOT_COUNT, saveToSlot } from '../src/save-slots.js';

test('migrates the old single-save format into the first of three slots', () => {
  const legacy = { variant: 'mist', discovered: true, items: ['meadowPin'], level: 'room' };
  const saves = restoreSaveSlots(legacy);

  assert.equal(SAVE_SLOT_COUNT, 3);
  assert.equal(saves.activeSlot, 0);
  assert.deepEqual(readSaveSlot(saves, 0), legacy);
  assert.equal(readSaveSlot(saves, 1), null);
  assert.equal(readSaveSlot(saves, 2), null);
});

test('restores three independent saves and their active slot', () => {
  const forestSave = { variant: 'sun', level: 'forest' };
  const roomSave = { variant: 'mist', level: 'room' };
  const saves = restoreSaveSlots({
    version: 1,
    activeSlot: 2,
    slots: [{ save: forestSave, savedAt: 100 }, null, { save: roomSave, savedAt: 200 }],
  });

  assert.equal(saves.activeSlot, 2);
  assert.deepEqual(readSaveSlot(saves, 0), forestSave);
  assert.equal(readSaveSlot(saves, 1), null);
  assert.deepEqual(readSaveSlot(saves, 2), roomSave);
  assert.equal(saves.slots[0].savedAt, 100);
});

test('saving to one slot activates it without changing the other saves', () => {
  const forestSave = { variant: 'sun', level: 'forest' };
  const nextSave = { variant: 'star', level: 'room' };
  const saves = restoreSaveSlots({
    activeSlot: 0,
    slots: [{ save: forestSave, savedAt: 100 }, null, null],
  });

  assert.equal(saveToSlot(saves, 2, nextSave, 300), true);
  assert.equal(saves.activeSlot, 2);
  assert.deepEqual(readSaveSlot(saves, 0), forestSave);
  assert.deepEqual(readSaveSlot(saves, 2), nextSave);
  assert.equal(saves.slots[2].savedAt, 300);
});

test('ignores invalid slots and malformed slot records', () => {
  const saves = restoreSaveSlots({
    activeSlot: 7,
    slots: [{ save: 'not a save', savedAt: 100 }, { save: { level: 'room' }, savedAt: 'later' }, null],
  });

  assert.equal(saves.activeSlot, 0);
  assert.equal(readSaveSlot(saves, 0), null);
  assert.equal(saves.slots[1].savedAt, null);
  assert.equal(saveToSlot(saves, 3, { level: 'forest' }, 500), false);
  assert.equal(saveToSlot(saves, 1.5, { level: 'forest' }, 500), false);
  assert.equal(readSaveSlot(saves, 3), null);
});
