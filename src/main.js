import './style.css';
import { icon, portrait } from './art.js';
import { makeGame } from './game.js';
import { makeHandheld } from './handheld.js';
import { makeInventoryView } from './inventory-view.js';
import { dropsByWorld, items } from './items.js';
import { collectItem, discoverMagic, restoreProgress, saveProgress, toggleEquipment } from './progress.js';
import { variants } from './variants.js';

for (const node of document.querySelectorAll('[data-icon]')) node.innerHTML = icon(node.dataset.icon);
const get = (id) => document.getElementById(id);
const storageKey = 'amelie-funkenwald-v1';
let saved;
try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch { saved = null; }
let selected = variants.find((variant) => variant.id === saved?.variant) ?? variants[0];
let level = saved?.level === 'room' ? 'room' : 'forest';
const progress = restoreProgress(saved);
let nearAction = null;
let notice = null;
let noticeTimer;
let game;
const stage = get('stage');
const spell = get('spell');
const inventory = get('inventory');
const handheld = get('handheld');
const minigame = makeHandheld(handheld);
const variantList = get('variants');
const levelButtons = document.querySelectorAll('.level-option');
const levelDescription = get('level-description');
const forestDescription = levelDescription.textContent;
const roomDescription = 'Erkunde Amelies Wohnzimmer, beobachte die Fische und entdecke, was zwischen Sofa und Aquarium funkelt.';
const bag = makeInventoryView(inventory, progress, (id) => {
  if (!toggleEquipment(progress, id)) return;
  game?.equip(progress.equipped);
  save();
  notice = null;
  refreshQuest();
});

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify({ ...saveProgress(progress, selected.id), level })); } catch { /* Play remains available when storage is disabled. */ }
}
function refreshQuest() {
  const { discovered, equipped } = progress;
  const indoor = level === 'room';
  const canCast = equipped.hand === 'firstWand';
  const playingNearby = nearAction === 'handheld';
  const action = indoor
    ? playingNearby ? 'Tetris auf dem Game Boy spielen' : nearAction === 'aquarium' ? 'Aquarium beobachten' : 'Im Wohnzimmer interagieren'
    : discovered ? 'Einen Funken zaubern' : 'Den Runenstein untersuchen';
  const title = indoor ? 'AMELIES WOHNZIMMER' : discovered ? 'MAGIE ENTDECKT' : 'DEIN ERSTES ABENTEUER';
  const roomComplete = indoor && dropsByWorld.room.every(({ id }) => progress.owned.has(id));
  const text = indoor
    ? (playingNearby ? 'Spiele Tetris am Game Boy mit E.' : nearAction === 'aquarium' ? 'Beobachte die Fische mit E.'
      : roomComplete ? 'Alle Fundstücke im Wohnzimmer gefunden.' : 'Entdecke die leuchtenden Fundstücke.')
    : !discovered
      ? (nearAction ? 'Untersuche den Stein mit E.' : 'Finde den leuchtenden Stein.')
      : (canCast ? 'Leertaste: einen Funken zaubern.' : 'Lege den Haselstab im Inventar an.');
  get('quest-label').textContent = notice?.title ?? title;
  get('quest-text').textContent = notice?.text ?? text;
  spell.title = action;
  spell.setAttribute('aria-label', action);
  spell.dataset.ready = String(!indoor && discovered ? canCast : Boolean(nearAction));
  spell.querySelector('kbd').textContent = !indoor && discovered ? '␣' : 'E';
  const actionIcon = spell.querySelector('[data-icon]');
  const iconName = indoor ? playingNearby ? 'gamepad' : nearAction === 'aquarium' ? 'fish' : 'pointer' : 'wand';
  if (actionIcon.dataset.icon !== iconName) {
    actionIcon.dataset.icon = iconName;
    actionIcon.innerHTML = icon(iconName);
  }
}
function showNotice(text, title) {
  clearTimeout(noticeTimer);
  notice = { text, title };
  refreshQuest();
  noticeTimer = setTimeout(() => { notice = null; refreshQuest(); }, 2900);
}
function activeDrops() {
  return dropsByWorld[level === 'room' ? 'room' : selected.id];
}
function refreshFinds() {
  const drops = activeDrops();
  const found = drops.filter(({ id }) => progress.owned.has(id)).length;
  get('loot-count').textContent = `${found} / ${drops.length} Funde`;
  bag.updateCount();
}
function syncOutfitButtons() {
  for (const button of variantList.children) button.setAttribute('aria-pressed', String(button.dataset.variant === selected.id));
}
function selectLevel() {
  nearAction = null;
  notice = null;
  const indoor = level === 'room';
  get('location-name').textContent = indoor ? 'Amelies Wohnzimmer' : selected.location;
  get('caption-name').textContent = indoor ? 'Bei Amelie' : selected.short;
  get('level-name').textContent = indoor ? 'WOHNZIMMER' : 'FUNKENWALD';
  get('variant-kicker').textContent = indoor ? 'CHARAKTER' : 'CHARAKTER & WELT';
  get('variant-description').textContent = indoor ? 'Drei Looks für Amelie.' : 'Drei Looks, drei Stimmungen.';
  variantList.setAttribute('aria-label', indoor ? 'Amelies Look auswählen' : 'Amelie und Welt auswählen');
  levelDescription.textContent = indoor ? roomDescription : forestDescription;
  for (const button of levelButtons) button.setAttribute('aria-pressed', String(button.dataset.level === level));
  syncOutfitButtons();
  game?.select(selected, progress.equipped, activeDrops().filter(({ id }) => !progress.owned.has(id)), level);
  refreshFinds();
  refreshQuest();
  save();
}
for (const variant of variants) {
  const button = document.createElement('button');
  button.className = 'variant';
  button.type = 'button';
  button.dataset.variant = variant.id;
  button.innerHTML = `${portrait(variant)}<span><strong>${variant.name}</strong><small>${variant.mood}</small></span><span class="variant-check" data-icon="check">${icon('check')}</span>`;
  button.addEventListener('click', () => {
    if (variant === selected) return;
    selected = variant;
    if (level === 'room') {
      game?.stop();
      game?.setOutfit(variant.outfit, progress.equipped);
      syncOutfitButtons();
      save();
    } else selectLevel();
  });
  variantList.append(button);
}
for (const button of levelButtons) button.addEventListener('click', () => {
  if (level === button.dataset.level) return;
  level = button.dataset.level;
  selectLevel();
});
try {
  game = makeGame(get('viewport'), get('loot-labels'), {
    handheldButton: get('tabletop-game-boy'),
    onNearbyAction: (near) => { nearAction = near; refreshQuest(); },
    onHandheld: openHandheld,
    onPickup: (id) => {
      if (!collectItem(progress, id)) return;
      save();
      refreshFinds();
      showNotice(`${items[id].name} eingesammelt.`, 'NEU IM RUCKSACK');
    },
  });
} catch (error) {
  if (!String(error.message).includes('WebGL')) throw error;
  get('render-error').hidden = false;
  spell.disabled = true;
}
selectLevel();

function openHandheld() {
  game.pause();
  notice = null;
  refreshQuest();
  minigame.open();
}
handheld.addEventListener('close', () => game?.resume());
function useWorldAction() {
  if (!game) return;
  if (level === 'room') {
    if (nearAction === 'handheld') { openHandheld(); return; }
    if (nearAction !== 'aquarium') { showNotice('Geh zum Game Boy oder zum Aquarium.'); return; }
    game.inspectAquarium();
    showNotice('Die Fische ziehen einen Kreis.', 'AM AQUARIUM');
    return;
  }
  if (!progress.discovered) {
    if (!nearAction) { showNotice('Geh näher an den leuchtenden Stein.'); return; }
    discoverMagic(progress);
    save();
    bag.updateCount();
    game.cast(true);
    showNotice('Ein Funke! Der Haselstab liegt im Inventar.');
    return;
  }
  castSpell();
}
function castSpell() {
  if (progress.equipped.hand !== 'firstWand') { showNotice('Lege zuerst den Haselstab an.'); return; }
  game?.cast(false);
}
spell.addEventListener('click', useWorldAction);
function openInventory() {
  game?.stop();
  bag.open();
}
get('inventory-open').addEventListener('click', openInventory);
document.addEventListener('keydown', (event) => {
  if (handheld.open || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target.isContentEditable || target.matches?.('input, textarea, select')) return;
  if (event.code === 'KeyI') {
    event.preventDefault();
    if (inventory.open) inventory.close();
    else openInventory();
    return;
  }
  if (inventory.open) return;
  if (event.code === 'KeyE' && (level === 'room' || !progress.discovered)) {
    event.preventDefault();
    useWorldAction();
  } else if (event.code === 'Space' && progress.discovered && !target.matches?.('button, a')) {
    event.preventDefault();
    castSpell();
  }
});

const fullscreen = get('fullscreen');
function refreshFullscreen() {
  const full = document.fullscreenElement === stage || stage.classList.contains('expanded');
  fullscreen.innerHTML = `<span data-icon="${full ? 'collapse' : 'expand'}">${icon(full ? 'collapse' : 'expand')}</span>`;
  fullscreen.title = full ? 'Vollbild verlassen' : 'Vollbild';
  fullscreen.setAttribute('aria-label', fullscreen.title);
}
fullscreen.addEventListener('click', async () => {
  if (stage.classList.contains('expanded')) stage.classList.remove('expanded');
  else if (document.fullscreenElement === stage) await document.exitFullscreen();
  else {
    try { await stage.requestFullscreen(); } catch { stage.classList.add('expanded'); }
  }
  refreshFullscreen();
});
document.addEventListener('fullscreenchange', refreshFullscreen);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !inventory.open && !handheld.open && stage.classList.contains('expanded')) {
    stage.classList.remove('expanded');
    refreshFullscreen();
  }
});
