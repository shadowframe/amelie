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
  pointer: '<path d="M7 14V5a1.5 1.5 0 0 1 3 0v6l1-1 2 1 1-.7 2 1 1-.3 2 1v3c0 3-1.5 4.3-3 5.5H9l-5-6a1.55 1.55 0 0 1 2-2L7 14Z"/>',
  check: '<path d="m5 12 4 4 10-9"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

export function portrait({ id, portrait: c }) {
  const accessory = id === 'sun' ? `<path fill="#fff6d2" d="M29 9h2v2h2v2h-2v2h-2v-2h-2v-2h2Z"/><path fill="${c.badge}" d="M29 11h2v2h-2Z"/>` : id === 'mist' ? `<path fill="#c78262" d="M13 26h15v3h-3v6h-4v-6h-8Z"/>` : `<path fill="${c.badge}" d="M27 8h2v3h3v2h-3v3h-2v-3h-3v-2h3Z"/>`;
  return `<svg class="variant-portrait" viewBox="0 0 42 42" shape-rendering="crispEdges" aria-hidden="true">
    <path fill="${c.bg}" d="M0 0h42v42H0z"/><path fill="#fff" opacity=".61" d="M5 8h1v5H5zM3 10h5v1H3zM34 25h5v1h-5zM36 23h1v5h-1zM34 4h2v2h-2zM6 24h2v2H6z"/>
    <path fill="${c.hair}" d="M14 6h14v2h4v4h2v16h-4v4H12v-4H8V13h2V9h4Z"/>
    <path fill="${c.light}" d="M15 7h13v2H15zM11 12h3v15h-3zM30 14h2v15h-2z"/>
    <path fill="#c88568" d="M17 23h8v8h-8z"/><path fill="${c.shirt}" d="M12 28h6v2h6v-2h6v2h3v4h2v8H7v-8h2v-4h3Z"/>
    <path fill="#edb48e" d="M12 16h3v-4h12v3h3v7h-3v4h-3v2h-7v-2h-3v-3h-2Z"/>
    <path fill="${c.hair}" d="M14 10h11v2h-4v2h-4v2h-4v2h-2v-6h3z"/>
    <path fill="#473628" d="M16 17h2v3h-2zM24 17h2v3h-2z"/><path fill="#d78975" d="M14 21h3v2h-3zM25 21h3v2h-3z"/><path fill="#954c43" d="M19 23h4v1h-4z"/>
    <path fill="${c.bib}" d="M13 31h4v4h8v-4h4v11H13z"/><path fill="${c.badge}" d="M14 35h2v2h-2zM26 35h2v2h-2z"/>${accessory}</svg>`;
}
