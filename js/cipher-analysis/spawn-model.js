import { SPAWN_DISTANCE_DEFAULT } from '../data/spawn-samples.js';
import { spawnHeightsAt } from './spawn-grid.js';

// Nested bands approximate the observed nearest hunter–survivor distance.
// Outer bands allow for projection error without treating distant layouts as plausible.
const distanceBands = [[39, 51, 0.025], [41, 48, 0.155], [42, 46.5, 0.82]];
const minHunterDistance = distanceBands[0][0];
const nearestHunterLimit = distanceBands[0][1];
const sampleBases = [2, 3, 5, 7, 11];
export const SPAWN_CELL_M = 3;
export const SPAWN_MODEL_PRESETS = {
  samples: { off: 0, default: 0.25, strong: 0.5 },
  spacing: { relaxed: 25, default: 17, strict: 10 },
};

export function buildSpawnCandidates(zone, grid, samples, sampleInfluence) {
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
  return weightSpawnCandidates([...cells.values()].flat(), samples, metersPerCell, sampleInfluence);
}

export function weightSpawnCandidates(points, samples, metersPerCell, sampleInfluence = SPAWN_MODEL_PRESETS.samples.default) {
  if (!sampleInfluence) samples = [];
  const candidates = points.map(point => ({
    ...point,
    density: samples.reduce((sum, [sx, sy, height]) => {
      const planar = ((sx - point.x) ** 2 + (sy - point.y) ** 2) * metersPerCell ** 2;
      return sum + (planar < 144 ? Math.exp(-planar / 32 - ((height - point.height) ** 2) / 2) : 0);
    }, 0),
  }));
  const totalArea = candidates.reduce((sum, c) => sum + c.area, 0);
  const totalDensity = candidates.reduce((sum, c) => sum + c.area * c.density, 0);
  const meanDensity = totalDensity / totalArea;
  const sampleStrength = sampleInfluence * samples.length / (samples.length + 16);
  // Even a dense cluster of replays can only modestly increase a cell's prior.
  const weighted = candidates.map(({ x, y, height, area, density }) => ({
    x, y, height,
    weight: area * (1 + (meanDensity ? sampleStrength * Math.min(3, density / meanDensity) : 0)),
  }));
  const normalizer = weighted.reduce((sum, point) => sum + point.weight, 0);
  for (const point of weighted) point.weight /= normalizer;
  return weighted;
}

function radicalInverse(index, base) {
  let value = 0, place = 1 / base;
  while (index) {
    value += (index % base) * place;
    index = Math.floor(index / base);
    place /= base;
  }
  return value;
}

function sampleIndex(cumulative, target) {
  let low = 0, high = cumulative.length - 1;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (target < cumulative[mid]) high = mid;
    else low = mid + 1;
  }
  return low;
}

function distance(a, b, metersPerPixel) {
  const dx = (a.x - b.x) * metersPerPixel, dy = (a.y - b.y) * metersPerPixel;
  const dz = (a.height ?? 0) - (b.height ?? 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function distanceWeight(distance, min, max, falloff) {
  const deviation = Math.max(min - distance, distance - max, 0) / falloff;
  return 1 / (1 + deviation * deviation);
}

export function estimateSpawnDistributions(
  pools, metersPerPixel, spacingFalloff = SPAWN_MODEL_PRESETS.spacing.default, distanceProfile = SPAWN_DISTANCE_DEFAULT,
) {
  if (pools.length !== 5 || pools.some(pool => !pool.length)) return null;
  const [survivorMin, survivorMax, hunterFar] = distanceProfile;
  const [hunters, ...survivors] = pools;
  const masses = pools.map(pool => new Float64Array(pool.length));
  // Stratify by hunter position, then use deterministic joint draws of all four survivors.
  const trialCount = Math.max(128, Math.min(4096, Math.ceil(65536 / hunters.length)));
  const quantiles = sampleBases.map(base => Float64Array.from(
    { length: trialCount }, (_, i) => radicalInverse(i + 1, base),
  ));
  const chosen = new Int32Array(survivors.length);
  const positions = Array(survivors.length);
  let total = 0;
  for (const [hi, hunter] of hunters.entries()) {
    const distances = survivors.map(pool => pool.map(point => distance(point, hunter, metersPerPixel)));
    const distributions = survivors.map((pool, slot) => {
      const near = [], far = [];
      for (const [index, point] of pool.entries()) {
        const d = distances[slot][index];
        if (d < minHunterDistance) continue;
        const group = d <= nearestHunterLimit ? near : far;
        group.push({ index, weight: point.weight * distanceWeight(d, minHunterDistance, hunterFar, 24) });
      }
      const candidates = near.concat(far);
      let sum = 0;
      const cumulative = candidates.map(({ weight }) => {
        sum += weight;
        return sum;
      });
      return { candidates, cumulative, nearMass: cumulative[near.length - 1] ?? 0, sum };
    });
    // Partition valid layouts by the first survivor within the outer nearest-distance band.
    // This avoids missing a valid layout when qualifying cells are rare.
    let validMass = 0;
    const partitions = distributions.map((_, firstNear) => {
      validMass += distributions.reduce((mass, { sum, nearMass }, slot) =>
        mass * (slot < firstNear ? sum - nearMass : slot === firstNear ? nearMass : sum), 1);
      return validMass;
    });
    const proposalMass = hunter.weight * validMass;
    if (!proposalMass) continue;
    for (let i = 0; i < trialCount; i++) {
      const firstNear = sampleIndex(partitions, quantiles[4][i] * validMass);
      let nearest = Infinity;
      for (const [slot, { candidates, cumulative, nearMass, sum }] of distributions.entries()) {
        const lower = slot < firstNear ? nearMass : 0;
        const upper = slot === firstNear ? nearMass : sum;
        const sample = sampleIndex(cumulative, lower + quantiles[slot][i] * (upper - lower));
        const { index } = candidates[sample];
        chosen[slot] = index;
        positions[slot] = survivors[slot][index];
        nearest = Math.min(nearest, distances[slot][index]);
      }
      let layoutWeight = 0;
      for (const [min, max, weight] of distanceBands) {
        if (nearest >= min && nearest <= max) layoutWeight += weight;
      }
      if (!layoutWeight) continue;
      // Replay quantiles guide survivor separation, with soft tails for less common layouts.
      for (let a = 0; a < positions.length; a++) {
        for (let b = a + 1; b < positions.length; b++) {
          layoutWeight *= distanceWeight(distance(positions[a], positions[b], metersPerPixel), survivorMin, survivorMax, spacingFalloff);
        }
      }
      const mass = proposalMass * layoutWeight / trialCount;
      total += mass;
      masses[0][hi] += mass;
      for (let slot = 0; slot < chosen.length; slot++) masses[slot + 1][chosen[slot]] += mass;
    }
  }
  if (!total) return null;
  return pools.map((pool, slot) => pool.map(({ x, y }, i) => ({
    x, y, probability: masses[slot][i] / total,
  })));
}
