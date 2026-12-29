import { icon } from './art.js';
import { items, slots } from './items.js';

function itemArt(item, fallback) {
  return `<span class="item-art"${item ? ` style="--item-color:${item.color}"` : ''}>${icon(item?.icon ?? fallback)}</span>`;
}

export function makeInventoryView(dialog, progress, onToggle) {
  const slotsView = dialog.querySelector('#gear-slots');
  const bagView = dialog.querySelector('#bag-items');
  const inventoryCounter = document.getElementById('inventory-count');
  const bagCounter = dialog.querySelector('#bag-count');
  const closeButton = dialog.querySelector('.close-button');

  function updateCount() {
    inventoryCounter.textContent = progress.owned.size;
  }
  function render() {
    slotsView.innerHTML = slots.map(({ id, name, icon: fallback }) => {
      const item = items[progress.equipped[id]];
      return `<li class="gear-slot${item ? ' filled' : ''}">${itemArt(item, fallback)}<span><small>${name}</small><strong>${item?.name ?? 'Leer'}</strong></span></li>`;
    }).join('');
    bagCounter.textContent = `${progress.owned.size} / ${Object.keys(items).length}`;
    bagView.innerHTML = progress.owned.size ? [...progress.owned].map((id) => {
      const item = items[id];
      const equipped = progress.equipped[item.slot] === id;
      return `<li class="bag-item${equipped ? ' equipped' : ''}">
        <div class="bag-item-heading">${itemArt(item)}<div><strong>${item.name}</strong><small>${equipped ? 'Angelegt' : slots.find(({ id: slot }) => slot === item.slot).name}</small></div></div>
        <p>${item.description}</p><button type="button" class="equip-button" aria-label="${item.name} ${equipped ? 'ablegen' : 'anlegen'}" data-item="${id}">${equipped ? 'Ablegen' : 'Anlegen'}</button>
      </li>`;
    }).join('') : `<li class="bag-empty">${icon('spark')}<div><strong>Noch nichts gefunden</strong><p>Geh zu einem leuchtenden Fundstück. Amelie sammelt es in der Nähe ein.</p></div></li>`;
  }
  bagView.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-item]');
    if (!button) return;
    onToggle(button.dataset.item);
    render();
    bagView.querySelector(`[data-item="${button.dataset.item}"]`).focus({ preventScroll: true });
  });
  function open() {
    render();
    dialog.showModal();
    closeButton.focus();
  }
  updateCount();
  return { open, updateCount };
}
