import { spawnHeightsAt } from './spawn-grid.js';

// Nested bands approximate the observed nearest hunter–survivor distance.
// Outer bands allow for projection error without treating distant layouts as plausible.
const distanceBands = [[39, 51, 0.025], [41, 48, 0.155], [42, 46.5, 0.82]];
export const SPAWN_CELL_M = 3;

export function buildSpawnCandidates(zone, grid, samples) {
  const { grid: walkable, gridW, gridH, metersPerCell } = grid;
  const [left, top, right, bottom] = [
    zone.x * gridW, zone.y * gridH,
    (zone.x + zone.width) * gridW, (zone.y + zone.height) * gridH,
  ];
  const step = Math.max(1, Math.round(SPAWN_CELL_M / metersPerCell));
  const cells = new Map();
  // Each occupied cell contributes according to its walkable area.
  for (let y = Math.max(0, Math.ceil(top)); y < Math.min(gridH, bottom); y++) {
    for (let x = Math.max(0, Math.ceil(left)); x < Math.min(gridW, right); x++) {
      if (!walkable[y * gridW + x]) continue;
      const col = Math.floor(x / step), row = Math.floor(y / step);
      const key = row * gridW + col;
      const delta = (x - (col + 0.5) * step) ** 2 + (y - (row + 0.5) * step) ** 2;
      if (!cells.has(key)) cells.set(key, []);
      const layers = cells.get(key);
      for (const height of spawnHeightsAt(grid, x, y)) {
        const cell = layers.find(point => Math.abs(point.height - height) < 0.65);
        if (!cell) layers.push({ x: x + 0.5, y: y + 0.5, height, area: 1, delta });
        else {
          cell.area++;
          if (delta < cell.delta) Object.assign(cell, { x: x + 0.5, y: y + 0.5, height, delta });
        }
      }
    }
  }
  return weightSpawnCandidates([...cells.values()].flat(), samples, metersPerCell);
}

export function weightSpawnCandidates(points, samples, metersPerCell) {
  const candidates = points.map(point => ({
    ...point,
    density: samples.reduce((sum, [sx, sy, height]) => {
      const planar = ((sx - point.x) ** 2 + (sy - point.y) ** 2) * metersPerCell ** 2;
      return sum + (planar < 144 ? Math.exp(-planar / 32 - ((height - point.height) ** 2) / 2) : 0);
    }, 0),
  }));
  const totalArea = candidates.reduce((sum, c) => sum + c.area, 0);
  const totalDensity = candidates.reduce((sum, c) => sum + c.area * c.density, 0);
  return candidates.map(({ x, y, height, area, density }) => ({
    x, y, height, weight: totalDensity ? 0.25 * area / totalArea + 0.75 * area * density / totalDensity : area / totalArea,
  }));
}

export function estimateSpawnDistributions(pools, metersPerPixel) {
  if (pools.length !== 5 || pools.some(pool => !pool.length)) return null;
  const [hunters, ...survivors] = pools;
  const masses = pools.map(pool => new Float64Array(pool.length));
  const product = (values, skip) => values.reduce((p, v, index) => index === skip ? p : p * v, 1);
  let total = 0;
  for (const [hi, hunter] of hunters.entries()) {
    const distances = survivors.map(pool => pool.map(p =>
      ((p.x - hunter.x) ** 2 + (p.y - hunter.y) ** 2) * metersPerPixel ** 2
      + ((p.height ?? 0) - (hunter.height ?? 0)) ** 2));
    for (const [min, max, bandWeight] of distanceBands) {
      const low = min ** 2, high = max ** 2;
      const admitted = [], far = [];
      for (const [si, pool] of survivors.entries()) {
        admitted[si] = 0;
        far[si] = 0;
        for (const [pi, point] of pool.entries()) {
          const d = distances[si][pi];
          if (d >= low) admitted[si] += point.weight;
          if (d > high) far[si] += point.weight;
        }
      }
      // Nearest in the band = all four above the lower bound minus all four above the upper bound.
      const jointWeight = hunter.weight * bandWeight;
      const mass = jointWeight * Math.max(0, product(admitted) - product(far));
      if (!mass) continue;
      total += mass;
      masses[0][hi] += mass;
      for (const [si, pool] of survivors.entries()) {
        const othersAdmitted = product(admitted, si), othersFar = product(far, si);
        for (const [pi, point] of pool.entries()) {
          const d = distances[si][pi];
          if (d >= low) masses[si + 1][pi] += jointWeight * point.weight *
            Math.max(0, othersAdmitted - (d > high ? othersFar : 0));
        }
      }
    }
  }
  if (total <= 1e-8) return null;
  return pools.map((pool, slot) => pool.map(({ x, y }, i) => ({
    x, y, probability: masses[slot][i] / total,
  })));
}
