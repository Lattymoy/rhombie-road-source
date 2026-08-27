// Mesh builder: vertex counts, flat normals (unit, shared per face), CCW convention, box faces.
import { createMeshBuilder, hexToRgb } from '../../src/engine/meshBuilder.js';

export default async function (t) {
  const b = createMeshBuilder();
  b.quad([0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0], [1, 0, 0]);
  const q = b.build();
  t.eq(q.count, 6, 'quad emits 6 vertices');
  for (let i = 0; i < 6; i++) {
    t.close(q.normals[i * 3 + 0], 0, 1e-9, `quad normal x (v${i})`);
    t.close(q.normals[i * 3 + 1], 1, 1e-9, `quad normal is +Y (v${i})`);
    t.close(q.colors[i * 3 + 0], 1, 1e-9, `quad color carried (v${i})`);
  }

  const b2 = createMeshBuilder();
  b2.box(0, 0, 0, 2, 3, 2, 0, [0.5, 0.5, 0.5], [0.2, 0.2, 0.2]);
  const m = b2.build();
  t.eq(m.count, 30, 'box emits 5 faces * 6 vertices');
  const axes = new Set();
  for (let i = 0; i < m.count; i++) {
    const n = [m.normals[i * 3], m.normals[i * 3 + 1], m.normals[i * 3 + 2]];
    t.close(Math.hypot(...n), 1, 1e-6, `box normal unit (v${i})`);
    axes.add(n.map((c) => Math.round(c)).join(','));
  }
  t.eq(axes.size, 5, 'box has 5 distinct face normals');
  t.assert(axes.has('0,1,0'), 'box has a top face');
  const top = m.colors.slice(24 * 3, 30 * 3);
  t.assert(
    [...top].every((c) => Math.abs(c - 0.2) < 1e-6),
    'roof color applied to top face',
  );

  // Rotation swaps side-normal axes.
  const b3 = createMeshBuilder();
  b3.box(0, 0, 0, 2, 3, 2, Math.PI / 2, [1, 1, 1], [1, 1, 1]);
  const m3 = b3.build();
  const n0 = [m3.normals[0], m3.normals[1], m3.normals[2]];
  t.close(Math.abs(n0[0]), 1, 1e-6, 'rotated box front normal now on x');

  t.eq(JSON.stringify(hexToRgb('#ff0080')), JSON.stringify([1, 0, 128 / 255]), 'hexToRgb');
}
