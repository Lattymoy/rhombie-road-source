// Road network: edges reference real nodes, polylines land on their nodes, the whole graph is
// connected, and overlapping query windows agree byte-for-byte on shared junction content.
import { createWorld } from '../../src/world/world.js';
import { dist } from '../../src/core/curve.js';

export default async function (t) {
  const w = createWorld('net-t');
  const net = w.networkIn(0, 8000);
  const byId = new Map(net.nodes.map((n) => [n.id, n]));

  t.assert(net.edges.length > 10, `edges present (got ${net.edges.length})`);
  for (const e of net.edges) {
    t.assert(byId.has(e.a) && byId.has(e.b), `edge ${e.id} endpoints exist`);
    const a = byId.get(e.a),
      b = byId.get(e.b);
    t.close(dist(e.polyline[0], a), 0, 0.6, `edge ${e.id} polyline starts at node a`);
    t.close(dist(e.polyline[e.polyline.length - 1], b), 0, 0.6, `edge ${e.id} polyline ends at node b`);
    t.assert(e.polyline.length >= 2, `edge ${e.id} has a polyline`);
  }

  // Connectivity: BFS over undirected adjacency reaches every node.
  const adj = new Map(net.nodes.map((n) => [n.id, []]));
  for (const e of net.edges) {
    adj.get(e.a).push(e.b);
    adj.get(e.b).push(e.a);
  }
  const seen = new Set([net.nodes[0].id]);
  const q = [net.nodes[0].id];
  while (q.length)
    for (const nb of adj.get(q.shift()))
      if (!seen.has(nb)) {
        seen.add(nb);
        q.push(nb);
      }
  t.eq(seen.size, net.nodes.length, 'graph fully connected');

  // Window stability: junction-owned edges identical across overlapping queries.
  const netB = w.networkIn(4000, 12000);
  const owned = (n) =>
    new Map(
      n.edges
        .filter((e) => !e.id.startsWith('hwy:') && !e.id.startsWith('bnd'))
        .map((e) => [e.id, JSON.stringify(e)]),
    );
  const ea = owned(net),
    eb = owned(netB);
  let shared = 0;
  for (const [id, json] of ea)
    if (eb.has(id)) {
      shared++;
      t.eq(json, eb.get(id), `edge ${id} stable across windows`);
    }
  t.assert(shared > 4, `overlap actually shared edges (got ${shared})`);
}
