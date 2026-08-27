// First-person camera: yaw/pitch + position, produces the matrices. Mouse dx turns right
// (yaw decreases — see mat4 conventions), mouse dy up looks up, pitch clamped short of vertical.

import { fpsView, perspective } from '../core/mat4.js';

export function createCamera() {
  const cam = {
    pos: [0, 1.7, 0],
    yaw: 0,
    pitch: 0,
    fovY: (72 * Math.PI) / 180,
    near: 0.1,
    far: 1200,
    applyLook(dx, dy, sens = 0.0026) {
      cam.yaw -= dx * sens;
      cam.pitch = Math.min(1.5, Math.max(-1.5, cam.pitch - dy * sens));
    },
    view() {
      return fpsView(cam.pos[0], cam.pos[1], cam.pos[2], cam.yaw, cam.pitch);
    },
    proj(aspect) {
      return perspective(cam.fovY, aspect, cam.near, cam.far);
    },
  };
  return cam;
}
