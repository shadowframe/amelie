// The same shapes are used for floating loot and for what Amelie wears.
export function modelGear(item, box) {
  const { base, trim, slot, icon } = item;
  if (slot === null) {
    box(0, .025, 0, .62, .05, .40, base);
    box(0, .055, -.025, .53, .012, .23, '#334652');
    for (const z of [-.105, -.045, .015]) {
      for (const x of [-.20, -.12, -.04, .04, .12, .20]) {
        box(x, .064, z, .055, .006, .035, trim);
      }
    }
    box(0, .064, .12, .15, .006, .075, trim);
    box(0, .235, -.185, .62, .40, .045, base);
    box(0, .235, -.159, .54, .32, .009, '#4b8495');
    box(0, .405, -.154, .018, .018, .008, trim);
  } else if (slot === 'hand') {
    box(0, .185, 0, .053, .50, .053, base);
    box(0, .413, 0, .064, .092, .063, trim);
    box(0, .467, 0, .094, .094, .094, trim).rotation.z = Math.PI / 4;
  } else if (slot === 'back') {
    box(0, -.048, 0, .45, .123, .24, trim);
    box(0, -.246, -.057, .53, .32, .112, base);
    box(0, -.467, -.067, .655, .145, .105, base);
    box(0, -.554, -.071, .655, .048, .11, trim);
    for (const x of [-.24, .24]) box(x, -.118, .085, .125, .12, .23, base);
    box(0, -.27, -.119, .105, .105, .02, trim).rotation.z = Math.PI / 4;
    box(0, -.245, .006, .105, .105, .02, trim).rotation.z = Math.PI / 4;
  } else if (slot === 'feet') {
    box(0, .156, -.047, .247, .233, .272, base);
    box(0, .078, .058, .25, .156, .37, base);
    box(0, .238, -.047, .264, .072, .284, trim);
    box(0, .002, .058, .269, .054, .39, '#413c43');
    box(0, .123, .252, .095, .039, .017, trim);
  } else {
    box(0, 0, 0, .153, .153, .053, base).rotation.z = Math.PI / 4;
    const reach = icon === 'flower' ? .067 : .098;
    box(0, 0, .026, .063, reach * 2 + .055, .041, trim);
    box(0, 0, .026, reach * 2 + .055, .063, .041, trim);
    box(0, 0, .055, .073, .073, .033, item.color);
  }
}
