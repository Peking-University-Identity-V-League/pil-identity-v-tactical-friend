import { hospitalMetersPerPixel, hospitalPolygons } from '../data/hospital-navigation.js';

export const HOSPITAL_MAP_ID = 1;
export const GROUND_FLOOR = 'ground';
export const hospitalFloorMatches = (view, floor) => view === 'basement'
  ? floor.startsWith('basement') : view === floor;

const byId = new Map(hospitalPolygons.map(([id, floor, vertices, edges]) => [id, { id, floor, vertices, edges }]));
const meters = (a, b) => Math.hypot(
  (a[0] - b[0]) * hospitalMetersPerPixel, (a[1] - b[1]) * hospitalMetersPerPixel, a[2] - b[2]);
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

function projectedPoint(vertices, point) {
  const a = vertices[0];
  for (let i = 1; i + 1 < vertices.length; i++) {
    const b = vertices[i], c = vertices[i + 1];
    const area = cross(a, b, c);
    if (!area) continue;
    const v = cross(a, point, c) / area;
    const w = cross(a, b, point) / area;
    const u = 1 - v - w;
    if (u >= -1e-6 && v >= -1e-6 && w >= -1e-6) return [point[0], point[1], u * a[2] + v * b[2] + w * c[2]];
  }
  let best = null, distance = Infinity;
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i], b = vertices[(i + 1) % vertices.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const length = dx * dx + dz * dz;
    const t = length ? Math.max(0, Math.min(1, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / length)) : 0;
    const edgePoint = a.map((value, j) => value + t * (b[j] - value));
    const gap = Math.hypot(edgePoint[0] - point[0], edgePoint[1] - point[1]);
    if (gap < distance) { best = edgePoint; distance = gap; }
  }
  return best;
}

export function hospitalSurface({ x, z, floor }, maxPixels = 12) {
  let best = null, distance = maxPixels;
  for (const polygon of byId.values()) {
    if (!hospitalFloorMatches(floor, polygon.floor)) continue;
    const pos = projectedPoint(polygon.vertices, [x, z]);
    const gap = Math.hypot(pos[0] - x, pos[1] - z);
    if (gap <= distance) {
      best = { polygon, pos };
      distance = gap;
    }
  }
  return best;
}

export function hospitalStairs(floor) {
  const stairs = [];
  for (const node of byId.values()) {
    if (!hospitalFloorMatches(floor, node.floor)) continue;
    for (const [id, from, to] of node.edges) {
      const target = byId.get(id).floor;
      if (hospitalFloorMatches(floor, target)) continue;
      stairs.push({ floor: node.floor, target, from, to });
    }
  }
  return stairs;
}

function shortestLeg(start, end) {
  const first = { ...start, distance: 0, prev: null };
  const queue = new Set([first]);
  const arrivals = new Map();
  let best = null, distance = Infinity;
  while (queue.size) {
    let current;
    for (const state of queue) if (!current || state.distance < current.distance) current = state;
    queue.delete(current);
    if (current.distance >= distance) break;
    if (current.polygon === end.polygon) {
      const total = current.distance + meters(current.pos, end.pos);
      if (total < distance) { best = current; distance = total; }
    }
    const { edges, id } = current.polygon;
    for (let i = 0; i < edges.length; i++) {
      const [target, exit, entry] = edges[i];
      const polygon = byId.get(target);
      const traveled = current.distance + meters(current.pos, exit) + meters(exit, entry);
      const key = id + ':' + i;
      const previous = arrivals.get(key);
      if (previous && previous.distance <= traveled) continue;
      if (previous) queue.delete(previous);
      const next = { polygon, pos: entry, exit, distance: traveled, prev: current };
      arrivals.set(key, next);
      queue.add(next);
    }
  }
  if (!best) return null;
  const chain = [];
  for (let node = best; node; node = node.prev) chain.push(node);
  chain.reverse();
  const sections = [];
  const append = (floor, [x, z]) => {
    if (sections.at(-1)?.floor !== floor) sections.push({ floor, points: [] });
    const points = sections.at(-1).points;
    if (points.at(-1)?.x !== x || points.at(-1)?.z !== z) points.push({ x, z });
  };
  chain.forEach((node, i) => {
    if (i) append(chain[i - 1].polygon.floor, node.exit);
    append(node.polygon.floor, node.pos);
  });
  append(end.polygon.floor, end.pos);
  return { sections, distance };
}

export function hospitalRoute(points) {
  const surfaces = points.map(point => hospitalSurface(point));
  const invalid = surfaces.findIndex(point => !point);
  if (invalid !== -1) return { invalid };
  const sections = [];
  let distance = 0;
  for (let i = 1; i < surfaces.length; i++) {
    const leg = shortestLeg(surfaces[i - 1], surfaces[i]);
    if (!leg) return { unreachable: true };
    sections.push(...leg.sections);
    distance += leg.distance;
  }
  return { sections, distance };
}
