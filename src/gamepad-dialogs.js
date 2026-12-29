import { getStandardGamepad, isGamepadButtonDown, standardGamepadButtons } from './gamepad.js';

const AXIS_DEADZONE = .55;
const INITIAL_REPEAT_DELAY = 360;
const REPEAT_INTERVAL = 125;

function directionOf(gamepad) {
  if (isGamepadButtonDown(gamepad, standardGamepadButtons.up) || isGamepadButtonDown(gamepad, standardGamepadButtons.left)) return -1;
  if (isGamepadButtonDown(gamepad, standardGamepadButtons.down) || isGamepadButtonDown(gamepad, standardGamepadButtons.right)) return 1;
  const x = gamepad.axes[0] ?? 0;
  const y = gamepad.axes[1] ?? 0;
  if (Math.max(Math.abs(x), Math.abs(y)) < AXIS_DEADZONE) return 0;
  return Math.abs(y) >= Math.abs(x) ? Math.sign(y) : Math.sign(x);
}

export function connectGamepadDialogs({ inventory, menu, intro, hint, onMenu, isBlocked, onInteract }) {
  const dialogs = [inventory, menu, intro].filter(Boolean);
  let frame = 0;
  let activeIndex = -1;
  let previousConfirm = false;
  let previousCancel = false;
  let previousMenu = false;
  let heldDirection = 0;
  let nextRepeatAt = 0;

  function clearFocus() {
    for (const dialog of dialogs) {
      for (const element of dialog.querySelectorAll('.gamepad-focus')) element.classList.remove('gamepad-focus');
    }
  }

  function firstAction(dialog) {
    if (dialog === inventory) return dialog.querySelector('#bag-items button[data-item]') ?? dialog.querySelector('.close-button');
    if (dialog === intro) return dialog.querySelector('[data-dialogue-next]') ?? dialog.querySelector('[data-dialogue-skip]');
    return dialog.querySelector('.level-option[aria-pressed="true"]') ?? dialog.querySelector('.level-option') ?? dialog.querySelector('.close-button');
  }

  function focusControl(dialog, element) {
    if (!element) return;
    clearFocus();
    element.classList.add('gamepad-focus');
    element.focus();
  }

  function focusFirstAction(dialog) {
    focusControl(dialog, firstAction(dialog));
  }

  function moveFocus(dialog, direction) {
    const controls = [...dialog.querySelectorAll('button:not(:disabled), input[type="range"]:not(:disabled)')].filter((control) => !control.closest('[hidden]'));
    if (!controls.length) return;
    const current = controls.indexOf(document.activeElement);
    const next = (current < 0 ? (direction > 0 ? -1 : 0) : current) + direction;
    focusControl(dialog, controls[(next + controls.length) % controls.length]);
  }

  function activateFocus(dialog) {
    let control = dialog.querySelector('.gamepad-focus') ?? document.activeElement;
    if (dialog.contains(control) && control.matches('input[type="range"]')) return;
    if (!dialog.contains(control) || !control.matches('button:not(:disabled)')) control = firstAction(dialog);
    if (!control) return;
    const itemId = dialog === inventory ? control.dataset.item : null;
    control.click();
    if (!dialog.open) return;
    if (!itemId) {
      const focused = document.activeElement;
      if (dialog.contains(focused) && focused.matches('button:not(:disabled)')) focusControl(dialog, focused);
      return;
    }
    for (const button of dialog.querySelectorAll('#bag-items button[data-item]')) {
      if (button.dataset.item === itemId) { focusControl(dialog, button); break; }
    }
  }

  function closeDialog(dialog) {
    if (dialog === intro) dialog.querySelector('[data-dialogue-skip]')?.click();
    else dialog.close();
  }

  function resetButtons() {
    previousConfirm = false;
    previousCancel = false;
    previousMenu = false;
    heldDirection = 0;
    nextRepeatAt = 0;
  }

  function stopPolling() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  function poll(now) {
    frame = 0;
    const gamepad = getStandardGamepad();
    if (!gamepad) { updateAvailability(); return; }
    frame = requestAnimationFrame(poll);
    if (gamepad.index !== activeIndex) {
      activeIndex = gamepad.index;
      resetButtons();
    }

    const confirm = isGamepadButtonDown(gamepad, standardGamepadButtons.confirm);
    const cancel = isGamepadButtonDown(gamepad, standardGamepadButtons.cancel);
    const menuButton = isGamepadButtonDown(gamepad, standardGamepadButtons.menu);
    const confirmPressed = confirm && !previousConfirm;
    const cancelPressed = cancel && !previousCancel;
    const menuPressed = menuButton && !previousMenu;
    previousConfirm = confirm;
    previousCancel = cancel;
    previousMenu = menuButton;
    if (confirmPressed || cancelPressed || menuPressed) onInteract?.();

    if (isBlocked()) { heldDirection = 0; return; }
    const activeDialog = inventory.open ? inventory : menu.open ? menu : intro?.open ? intro : null;
    if (menuPressed) {
      heldDirection = 0;
      if (activeDialog) closeDialog(activeDialog);
      else { onMenu(); if (menu.open) focusFirstAction(menu); }
      return;
    }
    if (!activeDialog) { heldDirection = 0; return; }
    if (cancelPressed) { closeDialog(activeDialog); heldDirection = 0; return; }
    if (confirmPressed) activateFocus(activeDialog);

    const slider = activeDialog === menu && document.activeElement.matches('input[type="range"]') ? document.activeElement : null;
    const horizontal = isGamepadButtonDown(gamepad, standardGamepadButtons.left) ? -1
      : isGamepadButtonDown(gamepad, standardGamepadButtons.right) ? 1
        : Math.abs(gamepad.axes[0] ?? 0) >= AXIS_DEADZONE ? Math.sign(gamepad.axes[0]) : 0;
    const vertical = isGamepadButtonDown(gamepad, standardGamepadButtons.up) ? -1
      : isGamepadButtonDown(gamepad, standardGamepadButtons.down) ? 1
        : Math.abs(gamepad.axes[1] ?? 0) >= AXIS_DEADZONE ? Math.sign(gamepad.axes[1]) : 0;
    const adjustSlider = slider && horizontal && !vertical;
    const direction = slider ? (vertical || horizontal) : directionOf(gamepad);
    if (!direction) { heldDirection = 0; return; }
    const action = () => {
      if (adjustSlider) {
        slider.value = Math.max(Number(slider.min), Math.min(Number(slider.max), Number(slider.value) + direction * 5));
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      } else moveFocus(activeDialog, direction);
    };
    if (direction !== heldDirection) {
      heldDirection = direction;
      action();
      nextRepeatAt = now + INITIAL_REPEAT_DELAY;
    } else if (now >= nextRepeatAt) {
      action();
      nextRepeatAt = now + REPEAT_INTERVAL;
    }
  }

  function updateAvailability() {
    const gamepad = getStandardGamepad();
    hint.hidden = !gamepad;
    if (!gamepad) {
      stopPolling();
      activeIndex = -1;
      resetButtons();
      clearFocus();
      return;
    }
    if (document.hidden) { stopPolling(); return; }
    if (!frame) frame = requestAnimationFrame(poll);
  }

  function onVisibilityChange() {
    if (document.hidden) stopPolling();
    else updateAvailability();
  }

  for (const dialog of dialogs) {
    dialog.addEventListener('close', clearFocus);
    dialog.addEventListener('pointerdown', clearFocus);
    dialog.addEventListener('keydown', clearFocus);
  }
  window.addEventListener('gamepadconnected', updateAvailability);
  window.addEventListener('gamepaddisconnected', updateAvailability);
  document.addEventListener('visibilitychange', onVisibilityChange);
  updateAvailability();

  return () => {
    stopPolling();
    for (const dialog of dialogs) {
      dialog.removeEventListener('close', clearFocus);
      dialog.removeEventListener('pointerdown', clearFocus);
      dialog.removeEventListener('keydown', clearFocus);
    }
    window.removeEventListener('gamepadconnected', updateAvailability);
    window.removeEventListener('gamepaddisconnected', updateAvailability);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}
