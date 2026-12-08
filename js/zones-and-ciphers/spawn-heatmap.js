import { SPAWN_CELL_M } from './spawn-model.js';

const hotspotThreshold = 1.5;
const distanceBinMeters = SPAWN_CELL_M / 2;

export function renderSpawnHeatmap(grid, layers, mode = 'full', fixedHunter = null) {
  const { grid: walkable, gridW, gridH, metersPerCell } = grid;
  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pixels = ctx.createImageData(gridW, gridH);
  const step = Math.max(1, Math.round(SPAWN_CELL_M / metersPerCell));
  const cols = Math.ceil(gridW / step), rows = Math.ceil(gridH / step);
  const hotspotsOnly = mode === 'hotspots';
  const distanceBin = hotspotsOnly && fixedHunter
    ? (x, y) => Math.floor(Math.hypot(x + 0.5 - fixedHunter.x, y + 0.5 - fixedHunter.y) * metersPerCell / distanceBinMeters)
    : null;
  let hasHotspots = false;

  for (const { points, color, zone } of layers) {
    const weights = new Float64Array(cols * rows);
    for (const { x, y, probability } of points) {
      weights[Math.floor(y / step) * cols + Math.floor(x / step)] += probability;
    }
    const left = Math.max(0, Math.ceil(zone.x * gridW - 0.5));
    const right = Math.min(gridW, Math.ceil((zone.x + zone.width) * gridW - 0.5));
    const top = Math.max(0, Math.ceil(zone.y * gridH - 0.5));
    const bottom = Math.min(gridH, Math.ceil((zone.y + zone.height) * gridH - 0.5));
    if (hotspotsOnly) {
      const areas = new Uint32Array(weights.length);
      let totalArea = 0;
      // Match the candidate builder's grid bounds for the uniform baseline.
      const areaLeft = Math.max(0, Math.ceil(zone.x * gridW));
      const areaTop = Math.max(0, Math.ceil(zone.y * gridH));
      const areaRight = Math.min(gridW, (zone.x + zone.width) * gridW);
      const areaBottom = Math.min(gridH, (zone.y + zone.height) * gridH);
      for (let y = areaTop; y < areaBottom; y++) {
        for (let x = areaLeft; x < areaRight; x++) {
          if (!walkable[y * gridW + x]) continue;
          areas[Math.floor(y / step) * cols + Math.floor(x / step)]++;
          totalArea++;
        }
      }
      const totalProbability = weights.reduce((sum, weight) => sum + weight, 0);
      if (!totalProbability || !totalArea) continue;
      const baseline = totalProbability / totalArea;
      for (let i = 0; i < weights.length; i++) {
        weights[i] = areas[i] ? weights[i] / (areas[i] * baseline) : 0;
      }
    }
    let peak = 0, count = 0, total = 0;
    for (const value of weights) {
      if (!value) continue;
      peak = Math.max(peak, value);
      total += value;
      count++;
    }
    if (!peak || (hotspotsOnly && peak < hotspotThreshold)) continue;
    // A flat distribution is weak evidence of any specific location.
    const opacity = 0.09 + 0.79 * (1 - total / (count * peak));
    const rgb = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16));
    const value = (col, row) => col >= 0 && col < cols && row >= 0 && row < rows ? weights[row * cols + col] : 0;
    const densityAt = (x, y) => {
      const gy = (y + 0.5) / step - 0.5, row = Math.floor(gy), dy = gy - row;
      const gx = (x + 0.5) / step - 0.5, col = Math.floor(gx), dx = gx - col;
      const near = value(col, row) * (1 - dx) + value(col + 1, row) * dx;
      const far = value(col, row + 1) * (1 - dx) + value(col + 1, row + 1) * dx;
      return near * (1 - dy) + far * dy;
    };
    const radialMeans = [];
    if (distanceBin) {
      const radialAreas = [];
      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          if (!walkable[y * gridW + x]) continue;
          const bin = distanceBin(x, y);
          radialMeans[bin] = (radialMeans[bin] ?? 0) + densityAt(x, y);
          radialAreas[bin] = (radialAreas[bin] ?? 0) + 1;
        }
      }
      for (const bin of Object.keys(radialAreas)) radialMeans[bin] /= radialAreas[bin];
    }
    for (let y = top; y < bottom; y++) {
      for (let x = left; x < right; x++) {
        const i = y * gridW + x;
        if (!walkable[i]) continue;
        const density = densityAt(x, y);
        // Highlight local peaks above the baseline shared by candidates at the same distance.
        const contrast = distanceBin ? density / Math.max(1, radialMeans[distanceBin(x, y)]) : density;
        if (contrast < (hotspotsOnly ? hotspotThreshold : 0.015 * peak)) continue;
        const alpha = hotspotsOnly
          ? 0.12 + 0.7 * (1 - Math.exp(-(contrast - hotspotThreshold) / 1.5))
          : opacity * (density / peak) ** 1.45;
        const offset = i * 4;
        for (let c = 0; c < 3; c++) pixels.data[offset + c] = rgb[c];
        pixels.data[offset + 3] = 255 * alpha;
        if (hotspotsOnly) hasHotspots = true;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return { canvas, hasHotspots };
}
