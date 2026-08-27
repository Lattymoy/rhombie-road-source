// First-person walk entry. WASD + mouse (click to lock), Shift to sprint. Spawns on the
// highway facing down-road. window.__walk is the standing debug hook for headless probes.

import { createWorld } from '../world/world.js';
import { createRenderer } from '../engine/renderer.js';
import { createCamera } from '../engine/camera.js';
import { createInput } from '../engine/input.js';
import { createWorldChunks } from '../render/worldMesh.js';
import { createPlayer } from './player.js';
import { hexToRgb } from '../engine/meshBuilder.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
const hud = document.getElementById('hud');
const hint = document.getElementById('hint');

const params = new URLSearchParams(location.search);
const world = createWorld(params.get('seed') || 'rhombie');
const renderer = createRenderer(canvas);
const camera = createCamera();
const input = createInput(canvas);
const player = createPlayer(world, 200);
const chunks = createWorldChunks(world, renderer);

// Face down-road at spawn: forward2(yaw) = tangent  =>  yaw = atan2(-tx, -ty).
const t0 = world.highway.tangent(player.s);
camera.yaw = Math.atan2(-t0.x, -t0.y);

const SKY = hexToRgb('#a8b6c2');
const SUN = { dir: norm3([-0.45, -1, -0.25]), color: [0.95, 0.9, 0.8], ambient: 0.45 };

// Standing debug hook for headless probes.
const __walk = { frames: 0, verts: 0, s: 0 };
/** @type {any} */ (window).__walk = __walk;

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const look = input.consumeLook();
  camera.applyLook(look.dx, look.dy);
  const move = {
    f: (input.isDown('KeyW') ? 1 : 0) - (input.isDown('KeyS') ? 1 : 0),
    r: (input.isDown('KeyD') ? 1 : 0) - (input.isDown('KeyA') ? 1 : 0),
  };
  player.update(dt, move, camera.yaw, input.isDown('ShiftLeft'));

  const chunk = chunks.update(player.pos, player.s);
  camera.pos = [player.pos.x, 1.7, player.pos.y];

  if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;
  }

  // Fog tinted toward the local biome ground color — the sky follows the land.
  const biome = world.biomeAt(player.s);
  const g = hexToRgb(biome.ground);
  const fog = [SKY[0] * 0.72 + g[0] * 0.28, SKY[1] * 0.72 + g[1] * 0.28, SKY[2] * 0.72 + g[2] * 0.28];

  renderer.beginFrame(camera.proj(canvas.width / canvas.height), camera.view(), {
    sunDir: SUN.dir,
    sunColor: SUN.color,
    ambient: SUN.ambient,
    fogColor: fog,
    fogDensity: 0.008,
    camPos: camera.pos,
  });
  renderer.draw(chunk.mesh);

  const next = world.junctionsIn(player.s, player.s + 6000).find((j) => j.exitS >= player.s);
  hud.textContent =
    `${(player.s / 1000).toFixed(2)} km   biome: ${biome.id}   ` +
    `next town: ${next ? `${Math.round(next.exitS - player.s)} m (${next.side > 0 ? 'left' : 'right'})` : '> 6 km'}`;
  hint.style.display = input.locked ? 'none' : 'block';

  __walk.frames++;
  __walk.verts = chunk.mesh.count;
  __walk.s = player.s;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function norm3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
