import { items, slots } from './items.js';

export function restoreProgress(saved) {
  const discovered = saved?.discovered === true;
  const owned = new Set((Array.isArray(saved?.items) ? saved.items : []).filter((id) => Object.hasOwn(items, id) && id !== 'firstWand'));
  if (discovered) owned.add('firstWand');
  const story = {
    introduced: saved?.story?.introduced === true,
    hasLaptop: saved?.story?.hasLaptop === true || saved?.story?.cutsceneCompleted === true || owned.has('janLaptop'),
    cutsceneCompleted: saved?.story?.cutsceneCompleted === true,
  };
  if (story.hasLaptop) owned.add('janLaptop');
  const previous = saved?.equipped ?? { hand: saved?.hand };
  const equipped = Object.fromEntries(slots.map(({ id }) => {
    const item = previous[id];
    return [id, owned.has(item) && items[item].slot === id ? item : null];
  }));
  return { discovered, owned, equipped, story };
}

export function saveProgress({ discovered, owned, equipped, story }, variant) {
  const hasLaptop = story?.hasLaptop === true || story?.cutsceneCompleted === true || owned.has('janLaptop');
  const savedItems = [...owned];
  if (hasLaptop && !owned.has('janLaptop')) savedItems.push('janLaptop');
  return {
    variant, discovered, items: savedItems, equipped: { ...equipped },
    story: {
      introduced: story?.introduced === true,
      hasLaptop,
      cutsceneCompleted: story?.cutsceneCompleted === true,
    },
  };
}

export function collectItem(progress, id) {
  if (!Object.hasOwn(items, id) || id === 'firstWand' || progress.owned.has(id)) return false;
  progress.owned.add(id);
  if (id === 'janLaptop') progress.story.hasLaptop = true;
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
  if (!slot) return false;
  progress.equipped[slot] = progress.equipped[slot] === id ? null : id;
  return true;
}
