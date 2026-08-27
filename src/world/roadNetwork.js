// The unified road graph over a queried s-window: nodes + edges with polylines, kinds, and
// widths. This is the structure gameplay consumes — car constraint on roads, zombie spawn
// placement, and later the collider set handed to the navmesh bake at scavenge stops.
//
// Id scheme (window-independent so overlapping queries agree byte-for-byte on shared content):
//   hx:<w>:exit / hx:<w>:merge     highway nodes at a junction's exit and merge points
//   tw:<w>:in / tw:<w>:out         town main street endpoints (mainA / mainB)
//   tw:<w>:x<k> (+ :a / :b)        cross-street intersection and its two dead ends
//   bnd:<s>                        query-boundary nodes (the only window-dependent ids)
// Edge kinds: HIGHWAY, RAMP, STREET, CROSS.

export function buildNetwork(world, s0, s1) {
  const cfg = world.config;
  const H = world.highway;
  const nodes = new Map();
  const edges = [];

  const addNode = (id, p, kind) => {
    if (!nodes.has(id)) nodes.set(id, { id, x: p.x, y: p.y, kind });
    return id;
  };
  const addEdge = (id, kind, a, b, polyline, width) => {
    edges.push({ id, kind, a, b, polyline, width });
  };

  const sampleHighway = (sa, sb) => {
    const n = Math.max(2, Math.ceil((sb - sa) / cfg.network.sampleStep));
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(H.pos(sa + ((sb - sa) * i) / n));
    return pts;
  };

  // Highway spine: nodes at every junction exit/merge in range plus the two query boundaries,
  // edges between consecutive events.
  const junctions = world.junctionsIn(s0, s1);
  const events = [
    { s: Math.max(0, s0), id: `bnd:${Math.max(0, s0)}` },
    { s: s1, id: `bnd:${s1}` },
  ];
  for (const j of junctions) {
    events.push({ s: j.exitS, id: `hx:${j.id}:exit` });
    events.push({ s: j.mergeS, id: `hx:${j.id}:merge` });
  }
  events.sort((a, b) => a.s - b.s);
  const uniq = events.filter((e, i) => i === 0 || e.s - events[i - 1].s > 1);
  for (const e of uniq) addNode(e.id, H.pos(e.s), 'HIGHWAY');
  for (let i = 0; i + 1 < uniq.length; i++) {
    addEdge(
      `hwy:${uniq[i].id}:${uniq[i + 1].id}`,
      'HIGHWAY',
      uniq[i].id,
      uniq[i + 1].id,
      sampleHighway(uniq[i].s, uniq[i + 1].s),
      cfg.highway.width,
    );
  }

  // Per junction: ramps + town streets. Main street is split at every cross-street node so the
  // graph is truthful at intersections.
  for (const j of junctions) {
    const t = j.town;
    const inId = addNode(`tw:${j.id}:in`, t.mainA, 'TOWN');
    const outId = addNode(`tw:${j.id}:out`, t.mainB, 'TOWN');

    addEdge(`ramp:out:${j.id}`, 'RAMP', `hx:${j.id}:exit`, inId, j.outRoad, cfg.junctions.rampWidth);
    addEdge(`ramp:ret:${j.id}`, 'RAMP', outId, `hx:${j.id}:merge`, j.returnRoad, cfg.junctions.rampWidth);

    let prevId = inId;
    let prevP = t.mainA;
    t.crossStreets.forEach((c, k) => {
      const xId = addNode(`tw:${j.id}:x${k}`, c.mid, 'TOWN');
      addEdge(`st:${j.id}:${k}`, 'STREET', prevId, xId, [prevP, c.mid], cfg.towns.streetWidth);
      const aId = addNode(`tw:${j.id}:x${k}:a`, c.aEnd, 'DEADEND');
      const bId = addNode(`tw:${j.id}:x${k}:b`, c.bEnd, 'DEADEND');
      addEdge(`cx:${j.id}:${k}:a`, 'CROSS', xId, aId, [c.mid, c.aEnd], cfg.towns.crossWidth);
      addEdge(`cx:${j.id}:${k}:b`, 'CROSS', xId, bId, [c.mid, c.bEnd], cfg.towns.crossWidth);
      prevId = xId;
      prevP = c.mid;
    });
    addEdge(`st:${j.id}:end`, 'STREET', prevId, outId, [prevP, t.mainB], cfg.towns.streetWidth);
  }

  return { s0, s1, nodes: [...nodes.values()], edges };
}
