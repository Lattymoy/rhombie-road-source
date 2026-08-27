// CPU-side mesh assembly: flat-shaded triangles with per-vertex position, normal, color.
// quad(a, b, c, d, color): vertices counter-clockwise as seen from the side the normal should
// face; the normal is cross(b - a, c - a) and every vertex of both triangles shares it — that
// is the whole flat-shading trick, no shader branching needed.

export function createMeshBuilder() {
  const positions = [];
  const normals = [];
  const colors = [];

  function vert(p, n, c) {
    positions.push(p[0], p[1], p[2]);
    normals.push(n[0], n[1], n[2]);
    colors.push(c[0], c[1], c[2]);
  }

  function quad(a, b, c, d, color) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let nx = u[1] * v[2] - u[2] * v[1];
    let ny = u[2] * v[0] - u[0] * v[2];
    let nz = u[0] * v[1] - u[1] * v[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    const n = [nx / l, ny / l, nz / l];
    vert(a, n, color);
    vert(b, n, color);
    vert(c, n, color);
    vert(a, n, color);
    vert(c, n, color);
    vert(d, n, color);
  }

  // Upright box: center (cx, cz) on the ground, base at y0, rotated by angle around +Y.
  // Emits 4 sides + top (no bottom — nobody ever sees it). Roof gets its own color.
  function box(cx, y0, cz, w, h, d, angle, sideColor, topColor) {
    const ca = Math.cos(angle),
      sa = Math.sin(angle);
    const p = (lx, ly, lz) => [cx + lx * ca - lz * sa, y0 + ly, cz + lx * sa + lz * ca];
    const hw = w / 2,
      hd = d / 2;
    quad(p(-hw, 0, hd), p(hw, 0, hd), p(hw, h, hd), p(-hw, h, hd), sideColor);
    quad(p(hw, 0, -hd), p(-hw, 0, -hd), p(-hw, h, -hd), p(hw, h, -hd), sideColor);
    quad(p(hw, 0, hd), p(hw, 0, -hd), p(hw, h, -hd), p(hw, h, hd), sideColor);
    quad(p(-hw, 0, -hd), p(-hw, 0, hd), p(-hw, h, hd), p(-hw, h, -hd), sideColor);
    quad(p(-hw, h, hd), p(hw, h, hd), p(hw, h, -hd), p(-hw, h, -hd), topColor || sideColor);
  }

  function build() {
    return {
      positions: new Float32Array(positions),
      normals: new Float32Array(normals),
      colors: new Float32Array(colors),
      count: positions.length / 3,
    };
  }

  return { quad, box, build };
}

export function hexToRgb(hex) {
  const p = parseInt(hex.slice(1), 16);
  return [((p >> 16) & 255) / 255, ((p >> 8) & 255) / 255, (p & 255) / 255];
}
