// Towns: guaranteed GAS + STORE, no building overlaps, clearance from every street,
// everything inside the town bounds.
import { createWorld } from '../../src/world/world.js';

export default async function (t) {
  const w = createWorld('town-t');
  const C = w.config.towns;

  for (const j of w.junctionsIn(0, 30000)) {
    const town = j.town;
    const types = town.buildings.map((b) => b.type);
    t.assert(types.includes('GAS'), `town ${j.id} has a gas station`);
    t.assert(types.includes('STORE'), `town ${j.id} has a store`);
    t.assert(town.buildings.length >= 2, `town ${j.id} has at least two buildings`);

    // Overlaps + street clearance are checked in the town's own street frame (u along, v across).
    for (let i = 0; i < town.buildings.length; i++) {
      const a = town.buildings[i];
      const mainClear = Math.abs(a.v) - a.d / 2;
      t.assert(
        mainClear >= C.streetWidth / 2 + C.setback - 0.01,
        `bldg ${i} clear of main street (town ${j.id})`,
      );
      for (const c of town.crossStreets) {
        t.assert(
          Math.abs(a.u - c.u) - a.w / 2 >= C.crossWidth / 2 - 0.01,
          `bldg ${i} clear of cross street (town ${j.id})`,
        );
      }
      for (let k = i + 1; k < town.buildings.length; k++) {
        const b = town.buildings[k];
        const overlap = Math.abs(a.u - b.u) < (a.w + b.w) / 2 && Math.abs(a.v - b.v) < (a.d + b.d) / 2;
        t.assert(!overlap, `bldgs ${i}/${k} do not overlap (town ${j.id})`);
      }
      const r = (a.w + a.d) / 2;
      t.assert(
        a.x - r >= town.bounds.minX &&
          a.x + r <= town.bounds.maxX &&
          a.y - r >= town.bounds.minY &&
          a.y + r <= town.bounds.maxY,
        `bldg ${i} inside bounds (town ${j.id})`,
      );
    }
  }
}
