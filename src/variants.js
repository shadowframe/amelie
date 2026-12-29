export const variants = [
  {
    id: 'sun', name: 'Wiesenlicht', mood: 'Warm & verspielt', location: 'Die Sonnenlichtung', short: 'Sonnenlichtung',
    portrait: { bg: '#f4e3b2', hair: '#815035', light: '#b17449', shirt: '#ecb0a7', bib: '#547e9a', badge: '#f9d473' },
    outfit: { hair: '#623b25', light: '#ab7147', shirt: '#eeb3ab', bib: '#537b9f', seam: '#78a3b9', boot: '#714e3b', badge: '#efc558', accessory: 'flower' },
    sky: '#c4dab1', fog: '#a4bf94', sun: '#ffe1a0', ambient: '#d9ecdc', sunPower: 2.45,
    grass: ['#719a48', '#7da552', '#789e50', '#85a957', '#6c984c', '#8aa758'], grassEdge: '#648444', earth: '#8b6340',
    path: ['#c5a16b', '#d2ae76', '#b99461', '#dab581'], forest: ['#789943', '#a8ad50', '#c4a24d', '#567942', '#9caa4a'],
    flowers: ['#fff0c1', '#f4ce51', '#e79183', '#c5a6e2'], trunk: '#754b35', stone: ['#76776a', '#8f927b', '#a5a38a'], water: '#3e8d83', ripple: '#ace3c4', magic: '#ffda72', seed: 56,
  },
  {
    id: 'mist', name: 'Nebelpfad', mood: 'Still & geheimnisvoll', location: 'Der Flüsterhain', short: 'Flüsterhain',
    portrait: { bg: '#dceae3', hair: '#5d3c30', light: '#936a50', shirt: '#b1c6b0', bib: '#49796c', badge: '#ffc892' },
    outfit: { hair: '#50322c', light: '#997051', shirt: '#bed0ba', bib: '#376459', seam: '#629185', boot: '#59483e', badge: '#f8aa68', accessory: 'scarf' },
    sky: '#a1beb2', fog: '#9ab9af', sun: '#d7e8ce', ambient: '#b9e8dd', sunPower: 1.65,
    grass: ['#558477', '#5a8b7b', '#659482', '#699080', '#4f7d72', '#638a76'], grassEdge: '#476a5e', earth: '#514d4d',
    path: ['#9ca396', '#a9ac9c', '#8d9b8e', '#b0b4a1'], forest: ['#497a6a', '#6a9681', '#829a8a', '#426b61', '#729483'],
    flowers: ['#aee8dd', '#ebc7a6', '#d2c5e9', '#ecdfc8'], trunk: '#544643', stone: ['#6c8382', '#81918d', '#a7b2aa'], water: '#406f74', ripple: '#a1d9cb', magic: '#93ffe0', seed: 102,
  },
  {
    id: 'star', name: 'Sternenwacht', mood: 'Verträumt & magisch', location: 'Die Mondterrassen', short: 'Mondterrassen',
    portrait: { bg: '#e5ddef', hair: '#54364b', light: '#946283', shirt: '#c6a9dc', bib: '#665f9a', badge: '#f5dc8e' },
    outfit: { hair: '#472c43', light: '#93617c', shirt: '#d1b3e1', bib: '#58548b', seam: '#898ac2', boot: '#473a58', badge: '#f6d582', accessory: 'cape' },
    sky: '#333d6d', fog: '#47517c', sun: '#d5cbff', ambient: '#a9bbff', sunPower: 1.8,
    grass: ['#434c75', '#50577c', '#555e85', '#3e5177', '#515582', '#454e79'], grassEdge: '#363f66', earth: '#3f3654',
    path: ['#88839b', '#9a8da4', '#807d97', '#aaa0b7'], forest: ['#454778', '#51528b', '#6963a1', '#41486e', '#62598c'],
    flowers: ['#caa4ff', '#7cddfb', '#f6cb90', '#edb9f5'], trunk: '#463851', stone: ['#68678b', '#7d799b', '#a29bb6'], water: '#383e73', ripple: '#9a9ee9', magic: '#c39dff', seed: 91,
  },
];

export const rune = { x: 0.35, z: -4.85 };
export const spawn = { x: 0.1, z: 2.5 };
export const bounds = { minX: -5.8, maxX: 5.8, minZ: -7.3, maxZ: 5.3 };
export const runeReach = 2.2;
