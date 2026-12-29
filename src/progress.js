import { items, slots } from './items.js';

export function restoreProgress(saved) {
  const discovered = saved?.discovered === true;
  const owned = new Set((Array.isArray(saved?.items) ? saved.items : []).filter((id) => Object.hasOwn(items, id) && id !== 'firstWand'));
  if (discovered) owned.add('firstWand');
  const previous = saved?.equipped ?? { hand: saved?.hand };
  const equipped = Object.fromEntries(slots.map(({ id }) => {
    const item = previous[id];
    return [id, owned.has(item) && items[item].slot === id ? item : null];
  }));
  return { discovered, owned, equipped };
}

export function saveProgress({ discovered, owned, equipped }, variant) {
  return { variant, discovered, items: [...owned], equipped: { ...equipped } };
}

export function collectItem(progress, id) {
  if (!Object.hasOwn(items, id) || id === 'firstWand' || progress.owned.has(id)) return false;
  progress.owned.add(id);
  return true;
}

export function discoverMagic(progress) {
  if (progress.discovered) return false;
  progress.discovered = true;
  progress.owned.add('firstWand');
  return true;
}

export function toggleEquipment(progress, id) {
  if (!progress.owned.has(id)) return false;
  const { slot } = items[id];
  progress.equipped[slot] = progress.equipped[slot] === id ? null : id;
  return true;
}
