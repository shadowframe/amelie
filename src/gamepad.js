export const standardGamepadButtons = Object.freeze({
  confirm: 0,
  cancel: 1,
  menu: 9,
  sprint: 10,
  camera: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
});

export function getStandardGamepad() {
  const gamepads = navigator.getGamepads?.();
  if (!gamepads) return null;
  for (const gamepad of gamepads) {
    if (gamepad?.connected && gamepad.mapping === 'standard') return gamepad;
  }
  return null;
}

export function isGamepadButtonDown(gamepad, index) {
  const button = gamepad.buttons[index];
  return Boolean(button && (button.pressed || button.value > .5));
}
