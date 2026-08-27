// The main highway: an infinite deterministic centerline. s (meters of highway traveled,
// s >= 0) is the world's primary coordinate and the game's loop metric.
//
// Construction: a heading walk. Segment i turns by delta(i) = fast jitter + slow drift, both
// hashed from (seed, i) — so control point i is a pure function of the seed, reachable by
// walking forward once. Points are cached incrementally; querying s = 50 km the first time
// costs one O(n) walk (n ~ 160 points), after which everything is O(1) lookups.
// Elevation is deliberately absent in v1 — the world is flat (y is the map's second ground
// axis, not height). Terrain height joins when the renderer lands.

import { hash01 } from '../core/rng.js';
import { catmullRom, norm, sub, rot90 } from '../core/curve.js';

export function createHighway(su, cfg) {
  const C = cfg.highway;
  const pts = [{ x: 0, y: 0 }];  // control point i sits at s = i * segmentLength
  const headings = [0];          // heading of segment i (pts[i] -> pts[i+1]); starts due +x

  function delta(i) {
    const fast = (hash01(su, 'hwyF', i) * 2 - 1) * C.maxTurnFast;
    const slow = (hash01(su, 'hwyS', (i / C.slowBlock) | 0) * 2 - 1) * C.maxTurnSlow;
    return fast + slow;
  }

  function ensure(n) {
    while (pts.length <= n) {
      const i = pts.length - 1;
      const h = headings[i] + delta(i);
      headings.push(h);
      pts.push({
        x: pts[i].x + Math.cos(h) * C.segmentLength,
        y: pts[i].y + Math.sin(h) * C.segmentLength,
      });
    }
  }

  // Control point with a mirrored phantom at i = -1 so Catmull-Rom stays defined at s = 0.
  function ctrl(i) {
    if (i < 0) {
      ensure(1);
      return { x: pts[0].x * 2 - pts[1].x, y: pts[0].y * 2 - pts[1].y };
    }
    ensure(i);
    return pts[i];
  }

  function pos(s) {
    s = Math.max(0, s);
    const f = s / C.segmentLength;
    const i = Math.floor(f);
    const t = f - i;
    ensure(i + 2);
    return catmullRom(ctrl(i - 1), ctrl(i), ctrl(i + 1), ctrl(i + 2), t);
  }

  // Central-difference tangent — smooth enough for ramps, normals, and the debug camera.
  function tangent(s) {
    const a = pos(Math.max(0, s - 2));
    const b = pos(s + 2);
    return norm(sub(b, a));
  }

  // Left of travel direction.
  function normal(s) {
    return rot90(tangent(s));
  }

  // Point at lateral offset from the centerline (positive = left of travel).
  function posAt(s, lat) {
    const p = pos(s);
    const n = normal(s);
    return { x: p.x + n.x * lat, y: p.y + n.y * lat };
  }

  return { pos, tangent, normal, posAt, segmentLength: C.segmentLength, width: C.width };
}
