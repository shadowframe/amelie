const icons = {
  spark: '<path d="M11 2c1 5 3 8 8 9-5 1-7 4-8 9-1-5-4-8-9-9 5-1 8-4 9-9Z"/><path d="M18.5 2v5m-2.5-2.5h5"/>',
  bag: '<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V5a3 3 0 0 1 6 0v2m-6 7h6v4H9z"/>',
  cape: '<path d="M8 3h8l2 5 3 12c-6 2-12 2-18 0L6 8l2-5Zm-2 5 6 2 6-2m-6 2v3"/>',
  boot: '<path d="M9 3h7v10l3 2c2 1 2 3 2 5H3v-4l6-3V3Zm0 4h7m-7 3h7M3 17h17"/>',
  jewel: '<path d="M12 2 4 9l8 13 8-13-8-7ZM4 9h16m-8-7-3 7 3 13 3-13-3-7Z"/>',
  flower: '<path d="M12 9c-9-9 9-9 0 0 9-9 9 9 0 0 9 9-9 9 0 0-9 9-9-9 0 0Zm0 6v6m0-2 4-2"/>',
  pin: '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 0 1 14 0Z"/><circle cx="12" cy="10" r="2.3"/>',
  house: '<path d="m3 11 9-8 9 8M5.5 9.5V21h13V9.5M10 21v-6h4v6"/>',
  tree: '<path d="m12 2-6 7h3l-5 6h4l-3 3h14l-3-3h4l-5-6h3l-6-7Zm0 16v4"/>',
  fish: '<path d="M15.5 12C13 8 7 6 3.5 12c3.5 6 9.5 4 12 0Zm0 0 5-3v6l-5-3Z"/><path d="M7.5 11.5h.02M11 5h.02m5-2h.02"/>',
  expand: '<path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5"/>',
  collapse: '<path d="M4 9h5V4m6 0v5h5M9 20v-5H4m16 0h-5v5"/>',
  wand: '<path d="m4 20 12-12 3 3L7 23l-3-3Zm9-9 3 3M5 4v6M2 7h6m11-5v4m-2-2h4" transform="translate(0 -1)"/>',
  gamepad: '<path d="M6 8h12c2 0 3 1 4 5s0 6-2 6c-1 0-3-2-4-3H8c-1 1-3 3-4 3-2 0-3-2-2-6s2-5 4-5Zm1 3v4m-2-2h4m6 .5h.02m3-2h.02"/>',
  camera: '<path d="M4 7h3l1.5-2h7L17 7h3v12H4V7Z"/><circle cx="12" cy="13" r="3"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  sound: '<path d="M4 9v6h4l5 4V5L8 9H4Zm12 0c1.6 1.7 1.6 4.3 0 6m2-9c3.2 3.3 3.2 8.7 0 12"/>',
  muted: '<path d="M4 9v6h4l5 4V5L8 9H4Zm12 1 4 4m0-4-4 4"/>',
  pointer: '<path d="M7 14V5a1.5 1.5 0 0 1 3 0v6l1-1 2 1 1-.7 2 1 1-.3 2 1v3c0 3-1.5 4.3-3 5.5H9l-5-6a1.55 1.55 0 0 1 2-2L7 14Z"/>',

  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}


