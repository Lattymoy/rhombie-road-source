// mat4: identity/multiply behavior, perspective shape, and the fps view convention that the
// player controller depends on (forward2 must agree with fpsView).
import { identity, multiply, perspective, fpsView, forward2, right2 } from '../../src/core/mat4.js';

const apply = (m, v) => [
  m[0] * v[0] + m[4] * v[1] + m[8] * v[2] + m[12],
  m[1] * v[0] + m[5] * v[1] + m[9] * v[2] + m[13],
  m[2] * v[0] + m[6] * v[1] + m[10] * v[2] + m[14],
];

export default async function (t) {
  const I = identity();
  const M = multiply(I, perspective(1.2, 1.6, 0.1, 1000));
  t.eq(
    JSON.stringify(M),
    JSON.stringify(perspective(1.2, 1.6, 0.1, 1000)),
    'identity is multiplicative identity',
  );
  t.eq(perspective(1.2, 1.6, 0.1, 1000)[11], -1, 'perspective w row');

  // Camera at origin, yaw 0: a point 5 ahead (world -Z) stays at view z = -5.
  const v0 = apply(fpsView(0, 0, 0, 0, 0), [0, 0, -5]);
  t.close(v0[2], -5, 1e-9, 'yaw 0 forward is -Z');

  // Any yaw: the point at pos + forward2 * 5 must land at view (0, 0, -5).
  for (const yaw of [0.4, Math.PI / 2, -2.3]) {
    const f = forward2(yaw);
    const p = apply(fpsView(10, 1.7, -4, yaw, 0), [10 + f.x * 5, 1.7, -4 + f.y * 5]);
    t.close(p[0], 0, 1e-9, `forward2 agrees with view (yaw ${yaw}) x`);
    t.close(p[2], -5, 1e-9, `forward2 agrees with view (yaw ${yaw}) z`);
    const r = right2(yaw);
    const q = apply(fpsView(0, 0, 0, yaw, 0), [r.x * 3, 0, r.y * 3]);
    t.close(q[0], 3, 1e-9, `right2 agrees with view (yaw ${yaw})`);
  }

  // Camera position maps to the view origin.
  const o = apply(fpsView(7, 2, -9, 1.1, 0.3), [7, 2, -9]);
  t.close(Math.hypot(...o), 0, 1e-9, 'camera position is view origin');
}
