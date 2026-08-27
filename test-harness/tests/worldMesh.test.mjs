// World geometry: pure builder output pinned headless — counts match stats, ground lies at
// y = 0, roads float above it, every building in range becomes a box, output is deterministic.
import { createWorld } from '../../src/world/world.js';
import { buildWorldGeometry } from '../../src/render/worldMesh.js';

export default async function (t) {
  const world = createWorld('mesh-t');
  const center = world.highway.pos(2000);
  const opts = { groundRadius: 96, tile: 8, roadSpan: 1200 };
  const { data, stats } = buildWorldGeometry(world, center, 2000, opts);

  const expected = (stats.tiles + stats.roadSegs + stats.dashes) * 6 + stats.buildings * 30;
  t.eq(data.count, expected, 'vertex count matches stats');
  t.eq(data.positions.length, data.count * 3, 'positions sized to count');
  t.eq(data.normals.length, data.count * 3, 'normals sized to count');
  t.eq(data.colors.length, data.count * 3, 'colors sized to count');

  const tilesN = Math.ceil((opts.groundRadius * 2) / opts.tile) ** 2;
  t.eq(stats.tiles, tilesN, 'ground covers the requested radius');

  for (let i = 0; i < stats.tiles * 6; i++) {
    t.assert(data.positions[i * 3 + 1] === 0, `ground vertex ${i} at y=0`);
  }
  for (let i = stats.tiles * 6; i < (stats.tiles + stats.roadSegs) * 6; i++) {
    const y = data.positions[i * 3 + 1];
    t.assert(y > 0 && y < 0.1, `road vertex ${i} floats just above ground`);
  }

  const inRange = world.junctionsIn(800, 3200).reduce((n, j) => n + j.town.buildings.length, 0);
  t.eq(stats.buildings, inRange, 'every building in the road span becomes a box');

  const again = buildWorldGeometry(world, center, 2000, opts);
  t.eq(
    JSON.stringify([...data.positions.slice(0, 600)]),
    JSON.stringify([...again.data.positions.slice(0, 600)]),
    'geometry deterministic',
  );
  t.eq(data.count, again.data.count, 'geometry count deterministic');
}
