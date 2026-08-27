// Minimal column-major mat4 toolkit — exactly what a flat-shaded FPS view needs, nothing else.
// Conventions: right-handed, -Z is "forward" at yaw 0, +Y up. Camera forward in world space is
// (-sin yaw, 0, -cos yaw) — player movement and spawn orientation derive from the same formula.

export function identity() {
  return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
}

export function multiply(a, b) {
  const out = new Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

export function perspective(fovY, aspect, near, far) {
  const f = 1 / Math.tan(fovY / 2);
  const nf = 1 / (near - far);
  return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0];
}

export function translate(x, y, z) {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

export function rotateX(a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  const m = identity();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

export function rotateY(a) {
  const c = Math.cos(a),
    s = Math.sin(a);
  const m = identity();
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

// First-person view matrix: inverse of T(pos) * Ry(yaw) * Rx(pitch).
export function fpsView(px, py, pz, yaw, pitch) {
  return multiply(rotateX(-pitch), multiply(rotateY(-yaw), translate(-px, -py, -pz)));
}

// Ground-plane movement basis matching fpsView's camera orientation.
export function forward2(yaw) {
  return { x: -Math.sin(yaw), y: -Math.cos(yaw) };
}
export function right2(yaw) {
  return { x: Math.cos(yaw), y: -Math.sin(yaw) };
}
