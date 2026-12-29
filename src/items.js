export const slots = [
  { id: 'hand', name: 'Hand', icon: 'wand' },
  { id: 'back', name: 'Rücken', icon: 'cape' },
  { id: 'feet', name: 'Füße', icon: 'boot' },
  { id: 'accessory', name: 'Schmuck', icon: 'jewel' },
];

export const items = Object.freeze({
  firstWand: { name: 'Haselstab', slot: 'hand', icon: 'wand', color: '#ffe094', base: '#96683f', trim: '#f5cb6a', description: 'Ein Stab mit einem Funken aus dem Runenstein. Damit kann Amelie zaubern.' },
  meadowPin: { name: 'Wiesenbrosche', slot: 'accessory', icon: 'flower', color: '#ffe3a2', base: '#ba824e', trim: '#ffd769', description: 'Eine kleine Messingblüte, so warm wie die Sonnenlichtung.' },
  trailBoots: { name: 'Pfadfinderstiefel', slot: 'feet', icon: 'boot', color: '#ffcb8d', base: '#a94b34', trim: '#f3aa68', description: 'Rostrote Lederstiefel mit einem hellen Saum.' },
  mossCape: { name: 'Moosumhang', slot: 'back', icon: 'cape', color: '#a8ffcb', base: '#275c44', trim: '#9ac56c', description: 'Ein weicher, grüner Umhang mit einem Saum aus kleinen Blättern.' },
  mistBoots: { name: 'Nebelstiefel', slot: 'feet', icon: 'boot', color: '#a9f5fc', base: '#376881', trim: '#a0dfda', description: 'Blaue Stiefel mit einem Saum in der Farbe des Morgennebels.' },
  moonCape: { name: 'Mondumhang', slot: 'back', icon: 'cape', color: '#d7bcff', base: '#5d4cb1', trim: '#b3afff', description: 'Ein violetter Umhang mit einem silbernen Zeichen auf dem Rücken.' },
  starPin: { name: 'Sternenbrosche', slot: 'accessory', icon: 'jewel', color: '#ffc7fb', base: '#754d99', trim: '#ffbcec', description: 'Ein funkelnder Stern aus den Mondterrassen.' },
  aquaPin: { name: 'Aquamarinbrosche', slot: 'accessory', icon: 'jewel', color: '#a7fce9', base: '#327d83', trim: '#75dad8', description: 'Eine kleine Brosche, die wie das Wasser im Aquarium schimmert.' },
  houseShoes: { name: 'Filzschuhe', slot: 'feet', icon: 'boot', color: '#ffd7a0', base: '#825b78', trim: '#efb9a2', description: 'Weiche Hausschuhe mit einem warmen Filzsaum.' },
  janLaptop: { name: 'Jans Laptop', slot: null, icon: 'gamepad', color: '#b8d7e5', base: '#596c7a', trim: '#a6bdc9', description: 'Jans Laptop. Vielleicht verrät er mehr über das Geheimnis des Hauses.' },
});

// Positions are on the walkable ground; each item can be found once across all worlds.
export const dropsByWorld = {
  sun: [{ id: 'meadowPin', x: -1.95, z: 1.57 }, { id: 'trailBoots', x: 2.45, z: -1.27 }],
  mist: [{ id: 'mossCape', x: 2.17, z: 1.32 }, { id: 'mistBoots', x: -2.12, z: -2.98 }],
  star: [{ id: 'moonCape', x: -1.72, z: .20 }, { id: 'starPin', x: 2.20, z: -2.04 }],
  room: [{ id: 'aquaPin', x: -1.88, z: -4.06 }, { id: 'houseShoes', x: -.87, z: 1.72 }],
};

export const pickupRadius = .70;

export function pickupAt(position, drops) {
  let nearest = null;
  let best = pickupRadius ** 2;
  for (const drop of drops) {
    const distance = (position.x - drop.x) ** 2 + (position.z - drop.z) ** 2;
    if (distance <= best) { nearest = drop; best = distance; }
  }
  return nearest;
}
