export const SAVE_SLOT_COUNT = 3;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isSlotIndex(index) {
  return Number.isInteger(index) && index >= 0 && index < SAVE_SLOT_COUNT;
}

function restoreEntry(entry) {
  if (!isRecord(entry) || !isRecord(entry.save)) return null;
  return { save: entry.save, savedAt: Number.isFinite(entry.savedAt) ? entry.savedAt : null };
}

export function restoreSaveSlots(stored) {
  if (isRecord(stored) && Array.isArray(stored.slots)) {
    const slots = Array.from({ length: SAVE_SLOT_COUNT }, (_, index) => restoreEntry(stored.slots[index]));
    const activeSlot = isSlotIndex(stored.activeSlot) ? stored.activeSlot : 0;
    return { version: 1, activeSlot, slots };
  }

  const legacySave = isRecord(stored) ? stored : null;
  const slots = Array(SAVE_SLOT_COUNT).fill(null);
  if (legacySave) slots[0] = { save: legacySave, savedAt: null };
  return { version: 1, activeSlot: 0, slots };
}

export function readSaveSlot(saveSlots, index) {
  return isSlotIndex(index) ? saveSlots.slots[index]?.save ?? null : null;
}

export function saveToSlot(saveSlots, index, save, savedAt = Date.now()) {
  if (!isSlotIndex(index) || !isRecord(save)) return false;
  saveSlots.slots[index] = { save, savedAt: Number.isFinite(savedAt) ? savedAt : null };
  saveSlots.activeSlot = index;
  return true;
}
