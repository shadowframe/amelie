import './style.css';
import { icon, portrait } from './art.js';
import { makeGame } from './game.js';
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
const progress = restoreProgress(saved);
let nearRune = false;
let notice = null;
let noticeTimer;
let game;
const stage = get('stage');
const spell = get('spell');
const inventory = get('inventory');
const variantList = get('variants');
const bag = makeInventoryView(inventory, progress, (id) => {
  if (!toggleEquipment(progress, id)) return;
  game?.equip(progress.equipped);
  save();
  notice = null;
  refreshQuest();
});

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(saveProgress(progress, selected.id))); } catch { /* Play remains available when storage is disabled. */ }
}
function refreshQuest() {
  const { discovered, equipped } = progress;
  const canCast = equipped.hand === 'firstWand';
  get('quest-label').textContent = notice?.title ?? (discovered ? 'MAGIE ENTDECKT' : 'DEIN ERSTES ABENTEUER');
  get('quest-text').textContent = notice?.text ?? (!discovered
    ? (nearRune ? 'Untersuche den Stein mit E.' : 'Finde den leuchtenden Stein.')
    : (canCast ? 'Leertaste: einen Funken zaubern.' : 'Lege den Haselstab im Inventar an.'));
  const action = discovered ? 'Einen Funken zaubern' : 'Den Runenstein untersuchen';
  spell.title = action;
  spell.setAttribute('aria-label', action);
  spell.dataset.ready = String(discovered ? canCast : nearRune);
  spell.querySelector('kbd').textContent = discovered ? '␣' : 'E';
}
function showNotice(text, title) {
  clearTimeout(noticeTimer);
  notice = { text, title };
  refreshQuest();
  noticeTimer = setTimeout(() => { notice = null; refreshQuest(); }, 2900);
}
function refreshFinds() {
  const drops = dropsByWorld[selected.id];
  const found = drops.filter(({ id }) => progress.owned.has(id)).length;
  get('loot-count').textContent = `${found} / ${drops.length} Funde`;
  bag.updateCount();
}
function select(variant) {
  selected = variant;
  nearRune = false;
  notice = null;
  get('location-name').textContent = variant.location;
  get('caption-name').textContent = variant.short;
  for (const button of variantList.children) button.setAttribute('aria-pressed', String(button.dataset.variant === variant.id));
  game?.select(variant, progress.equipped, dropsByWorld[variant.id].filter(({ id }) => !progress.owned.has(id)));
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
  button.addEventListener('click', () => { if (variant !== selected) select(variant); });
  variantList.append(button);
}
try {
  game = makeGame(get('viewport'), get('loot-labels'), {
    onProximity: (near) => { nearRune = near; refreshQuest(); },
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
select(selected);

function useMagic() {
  if (!game) return;
  if (!progress.discovered) {
    if (!nearRune) { showNotice('Geh näher an den leuchtenden Stein.'); return; }
    discoverMagic(progress);
    save();
    bag.updateCount();
    game.cast(true);
    showNotice('Ein Funke! Der Haselstab liegt im Inventar.');
    return;
  }
  if (progress.equipped.hand !== 'firstWand') { showNotice('Lege zuerst den Haselstab an.'); return; }
  game.cast(false);
}
spell.addEventListener('click', useMagic);
function openInventory() {
  game?.stop();
  bag.open();
}
get('inventory-open').addEventListener('click', openInventory);
document.addEventListener('keydown', (event) => {
  if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target;
  if (target.isContentEditable || target.matches?.('input, textarea, select')) return;
  if (event.code === 'KeyI') {
    event.preventDefault();
    if (inventory.open) inventory.close();
    else openInventory();
    return;
  }
  if (inventory.open) return;
  if ((event.code === 'KeyE' && !progress.discovered) || (event.code === 'Space' && progress.discovered && !target.matches?.('button, a'))) {
    event.preventDefault();
    useMagic();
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
  if (event.key === 'Escape' && !inventory.open && stage.classList.contains('expanded')) {
    stage.classList.remove('expanded');
    refreshFullscreen();
  }
});
