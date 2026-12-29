import * as THREE from 'three';
import { icon } from './art.js';
import { makeCharacter } from './character.js';
import { modelGear } from './gear.js';
import { items, slots } from './items.js';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cameraDirection = new THREE.Vector3(2.6, 1.8, 3.8).normalize();

function itemArt(item, fallback) {
  return `<span class="item-art"${item ? ` style="--item-color:${item.color}"` : ''}>${icon(item?.icon ?? fallback)}</span>`;
}

function itemIcon(id, item) {
  if (id !== 'janLaptop') return icon(item.icon);
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="12" rx="1"/><path d="M4 16 2 20h20l-2-4M9 18h6"/></svg>';
}

export function makeInventoryView(dialog, progress, onToggle) {
  const slotsView = dialog.querySelector('#gear-slots');
  const bagView = dialog.querySelector('#bag-items');
  const inventoryCounter = document.getElementById('inventory-count');
  const bagCounter = dialog.querySelector('#bag-count');
  const closeButton = dialog.querySelector('.close-button');
  const showcase = dialog.querySelector('.inventory-showcase');
  const canvas = dialog.querySelector('.inventory-canvas');
  let renderer, scene, avatar, avatarCamera, avatarOutfit, frameRequest = 0, lastFrame = 0;
  const itemModels = new Map();
  const materials = new Map();

  function updateCount() {
    inventoryCounter.textContent = progress.owned.size;
  }

  function buildItemModel(id, item) {
    const model = new THREE.Group();
    for (const offset of item.slot === 'feet' ? [-.16, .16] : [0]) {
      const piece = new THREE.Group();
      piece.position.x = offset;
      model.add(piece);
      modelGear(item, (x, y, z, width, height, depth, color) => {
        let material = materials.get(color);
        if (!material) {
          material = new THREE.MeshStandardMaterial({ color, roughness: .72, flatShading: true });
          materials.set(color, material);
        }
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
        mesh.position.set(x, y, z);
        piece.add(mesh);
        return mesh;
      });
    }
    const bounds = new THREE.Box3().setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    model.position.sub(center);
    scene.add(model);
    model.visible = false;
    itemModels.set(id, {
      model,
      framing: Math.max(size.x, size.y, size.z) * .83,
      camera: new THREE.OrthographicCamera(-1, 1, 1, -1, .01, 30),
    });
  }

  function initialize3D(outfit) {
    if (renderer) return;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    } catch {
      showcase.dataset.webgl = 'unavailable';
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.autoClear = false;
    scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#fff4df', '#6a775e', 2.15));
    const key = new THREE.DirectionalLight('#fff1d1', 3.0);
    key.position.set(-3.5, 6, 5);
    scene.add(key);
    const fill = new THREE.DirectionalLight('#d1eedc', 1.0);
    fill.position.set(4, 2.5, -3);
    scene.add(fill);

    avatarCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
    avatar = makeCharacter(outfit);
    avatarOutfit = outfit;
    avatar.root.scale.setScalar(1.14);
    avatar.equip(progress.equipped);
    scene.add(avatar.root);
    for (const [id, item] of Object.entries(items)) buildItemModel(id, item);
  }

  function setOutfit(outfit) {
    if (!renderer || !outfit) return;
    if (avatarOutfit === outfit) {
      avatar.equip(progress.equipped);
      return;
    }
    avatar.root.removeFromParent();
    avatar.dispose();
    avatar = makeCharacter(outfit);
    avatarOutfit = outfit;
    avatar.root.scale.setScalar(1.14);
    avatar.equip(progress.equipped);
    scene.add(avatar.root);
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
      const slot = slots.find(({ id: slotId }) => slotId === item.slot);
      return `<li class="bag-item${equipped ? ' equipped' : ''}">
        <div class="item-model" data-model-view="item:${id}" style="--item-color:${item.color}" aria-label="3D-Modell: ${item.name}"><span class="item-model-fallback">${itemIcon(id, item)}</span></div>
        <div class="bag-item-copy">
          <div class="bag-item-heading"><div><strong>${item.name}</strong><small>${equipped ? 'Angelegt' : slot?.name ?? 'Questgegenstand'}</small></div></div>
          <p>${item.description}</p>
          ${slot ? `<button type="button" class="equip-button" aria-label="${item.name} ${equipped ? 'ablegen' : 'anlegen'}" data-item="${id}">${equipped ? 'Ablegen' : 'Anlegen'}</button>` : ''}
        </div>
      </li>`;
    }).join('') : `<li class="bag-empty">${icon('spark')}<div><strong>Noch nichts gefunden</strong><p>Geh zu einem leuchtenden Fundstück. Amelie sammelt es in der Nähe ein.</p></div></li>`;
  }

  function renderFrame(now) {
    frameRequest = requestAnimationFrame(renderFrame);
    if (now - lastFrame < 40 || !renderer || !dialog.open) return;
    lastFrame = now;
    const width = showcase.clientWidth;
    const height = showcase.clientHeight;
    if (!width || !height) return;
    if (canvas.width !== Math.round(width * renderer.getPixelRatio()) || canvas.height !== Math.round(height * renderer.getPixelRatio())) {
      renderer.setSize(width, height, false);
    }
    renderer.setScissorTest(false);
    renderer.clear(true, true, true);
    const stageBounds = showcase.getBoundingClientRect();
    const views = showcase.querySelectorAll('[data-model-view]');
    const seconds = now / 1000;
    avatar.root.rotation.y = reducedMotion ? -.12 : Math.sin(seconds * .34) * .16;
    avatar.animate(0, reducedMotion ? 0 : seconds, 0, 0);

    for (const view of views) {
      const rect = view.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1 || rect.bottom <= stageBounds.top || rect.top >= stageBounds.bottom ||
          rect.right <= stageBounds.left || rect.left >= stageBounds.right) continue;
      const left = Math.max(rect.left, stageBounds.left) - stageBounds.left;
      const top = Math.max(rect.top, stageBounds.top) - stageBounds.top;
      const right = Math.min(rect.right, stageBounds.right) - stageBounds.left;
      const bottom = Math.min(rect.bottom, stageBounds.bottom) - stageBounds.top;
      const viewWidth = right - left;
      const viewHeight = bottom - top;
      const x = left;
      const y = height - bottom;
      const itemId = view.dataset.modelView.startsWith('item:') ? view.dataset.modelView.slice(5) : null;
      const itemModel = itemId ? itemModels.get(itemId) : null;
      for (const model of itemModels.values()) model.model.visible = model === itemModel;
      avatar.root.visible = !itemModel;
      if (itemModel) {
        itemModel.model.rotation.y = reducedMotion ? .28 : .28 + Math.sin(seconds * .45) * .13;
        itemModel.camera.left = -itemModel.framing * viewWidth / viewHeight;
        itemModel.camera.right = itemModel.framing * viewWidth / viewHeight;
        itemModel.camera.top = itemModel.framing;
        itemModel.camera.bottom = -itemModel.framing;
        itemModel.camera.position.copy(cameraDirection).multiplyScalar(itemModel.framing * 4.4);
        itemModel.camera.lookAt(0, 0, 0);
        itemModel.camera.updateProjectionMatrix();
        renderer.setViewport(x, y, viewWidth, viewHeight);
        renderer.setScissor(x, y, viewWidth, viewHeight);
        renderer.setScissorTest(true);
        renderer.clear(true, true, true);
        renderer.render(scene, itemModel.camera);
      } else {
        const frustum = 1.30;
        avatarCamera.left = -frustum * viewWidth / viewHeight;
        avatarCamera.right = frustum * viewWidth / viewHeight;
        avatarCamera.top = frustum;
        avatarCamera.bottom = -frustum;
        avatarCamera.position.set(2.05, 2.0, 4.9);
        avatarCamera.lookAt(0, 1.02, 0);
        avatarCamera.updateProjectionMatrix();
        renderer.setViewport(x, y, viewWidth, viewHeight);
        renderer.setScissor(x, y, viewWidth, viewHeight);
        renderer.setScissorTest(true);
        renderer.clear(true, true, true);
        renderer.render(scene, avatarCamera);
      }
    }
    for (const model of itemModels.values()) model.model.visible = false;
    avatar.root.visible = true;
    renderer.setScissorTest(false);
  }

  function startRender() {
    if (!renderer || frameRequest) return;
    lastFrame = 0;
    frameRequest = requestAnimationFrame(renderFrame);
  }

  function stopRender() {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
  }

  bagView.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-item]');
    if (!button) return;
    onToggle(button.dataset.item);
    if (avatar) avatar.equip(progress.equipped);
    render();
    bagView.querySelector(`[data-item="${button.dataset.item}"]`).focus({ preventScroll: true });
  });

  function open(outfit) {
    render();
    dialog.showModal();
    initialize3D(outfit);
    setOutfit(outfit);
    if (!renderer) return closeButton.focus();
    startRender();
    closeButton.focus();
  }

  dialog.addEventListener('close', stopRender);
  updateCount();
  return { open, updateCount, setOutfit };
}
