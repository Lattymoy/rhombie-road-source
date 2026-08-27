// Debug map entry. Drive the slider (or drag) to travel the highway; change the seed to get a
// different world. HUD shows current biome and distance to the next town — the two facts the
// real game HUD will also live on.

import { createWorld } from './world/world.js';
import { drawMap } from './debug/mapView.js';

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('map'));
const ctx = canvas.getContext('2d');
const seedInput = /** @type {HTMLInputElement} */ (document.getElementById('seed'));
const distInput = /** @type {HTMLInputElement} */ (document.getElementById('dist'));
const sval = document.getElementById('sval');
const hud = document.getElementById('hud');

let world = createWorld(seedInput.value);
const view = { centerS: Number(distInput.value), lateral: 0, scale: 1.4 };

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  render();
}

function render() {
  drawMap(ctx, world, view);
  sval.textContent = `${(view.centerS / 1000).toFixed(2)} km`;
  const b = world.biomeAt(view.centerS);
  const next = world.junctionsIn(view.centerS, view.centerS + 6000).find((j) => j.exitS >= view.centerS);
  hud.textContent = `biome: ${b.id}   next town: ${next ? `${Math.round(next.exitS - view.centerS)} m (${next.side > 0 ? 'left' : 'right'})` : '> 6 km'}`;
}

seedInput.addEventListener('change', () => {
  world = createWorld(seedInput.value);
  render();
});
distInput.addEventListener('input', () => {
  view.centerS = Number(distInput.value);
  render();
});
canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    view.scale = Math.min(8, Math.max(0.25, view.scale * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    render();
  },
  { passive: false },
);

// Drag: horizontal motion travels along s, vertical motion slides laterally off the road.
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY };
});
window.addEventListener('pointerup', () => {
  drag = null;
});
window.addEventListener('pointermove', (e) => {
  if (!drag) return;
  view.centerS = Math.max(0, view.centerS - (e.clientX - drag.x) / view.scale);
  view.lateral += (e.clientY - drag.y) / view.scale;
  drag = { x: e.clientX, y: e.clientY };
  distInput.value = String(Math.round(view.centerS));
  render();
});

window.addEventListener('resize', resize);
resize();
