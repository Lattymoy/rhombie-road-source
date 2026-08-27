// Top-down debug map. Draws a window of the world around a highway position: biome bands,
// the highway with center dashes, ramps, town streets, buildings colored by type, and
// distance markers every 500 m. This is a verification tool, not the game renderer.

const BUILDING_COLORS = { GAS: '#e0b84f', STORE: '#7fa8d9', DINER: '#d98f7f', HOUSE: '#b9b2a6' };

export function drawMap(ctx, world, view) {
  const { canvas } = ctx;
  const { centerS, lateral, scale } = view;
  const cam = world.highway.posAt(centerS, lateral);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101210';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  // World -> screen: y flipped so the world is y-up on screen.
  ctx.setTransform(scale, 0, 0, -scale, canvas.width / 2 - cam.x * scale, canvas.height / 2 + cam.y * scale);

  const span = (Math.hypot(canvas.width, canvas.height) / scale) * 0.75 + 800;
  const sMin = Math.max(0, centerS - span);
  const sMax = centerS + span;

  // Biome bands: thick strokes along the highway paint the ground in rough perpendicular bands.
  const step = 60;
  for (let s = sMin; s < sMax; s += step) {
    const b = world.biomeAt(s + step / 2);
    ctx.strokeStyle =
      b.edgeT < 1 && b.neighbor ? blendHex(b.ground, b.neighbor.ground, 0.5 - b.edgeT / 2) : b.ground;
    ctx.lineWidth = 1400;
    ctx.beginPath();
    const a = world.highway.pos(s);
    const c = world.highway.pos(s + step + 2);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(c.x, c.y);
    ctx.stroke();
  }

  // Roads from the network graph.
  const net = world.networkIn(sMin, sMax);
  const byKind = { HIGHWAY: '#3c3f3b', RAMP: '#46493f', STREET: '#4a4c44', CROSS: '#4a4c44' };
  for (const kind of ['CROSS', 'STREET', 'RAMP', 'HIGHWAY']) {
    for (const e of net.edges) {
      if (e.kind !== kind) continue;
      strokePoly(ctx, e.polyline, byKind[kind], e.width);
    }
  }
  // Highway center dashes on top.
  ctx.setLineDash([6, 9]);
  for (const e of net.edges) {
    if (e.kind !== 'HIGHWAY') continue;
    strokePoly(ctx, e.polyline, '#c8c25a', 0.8);
  }
  ctx.setLineDash([]);

  // Towns: buildings as oriented rects, junction dots at exits/merges.
  for (const j of world.junctionsIn(sMin, sMax)) {
    for (const b of j.town.buildings) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(j.town.angle);
      ctx.fillStyle = BUILDING_COLORS[b.type];
      ctx.fillRect(-b.w / 2, -b.d / 2, b.w, b.d);
      ctx.strokeStyle = '#22241f';
      ctx.lineWidth = 1;
      ctx.strokeRect(-b.w / 2, -b.d / 2, b.w, b.d);
      ctx.restore();
    }
  }

  // Distance markers every 500 m.
  ctx.fillStyle = '#e8e4d8';
  for (let s = Math.ceil(sMin / 500) * 500; s <= sMax; s += 500) {
    const p = world.highway.posAt(s, world.highway.width / 2 + 6);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(1 / scale, -1 / scale); // undo world scale + flip so text is readable
    ctx.font = '12px monospace';
    ctx.fillText(`${s}`, 4, 4);
    ctx.restore();
    const q = world.highway.pos(s);
    ctx.beginPath();
    ctx.arc(q.x, q.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function strokePoly(ctx, pts, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
}

function blendHex(a, b, t) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (sh) => Math.round(((pa >> sh) & 255) * (1 - t) + ((pb >> sh) & 255) * t);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
}
