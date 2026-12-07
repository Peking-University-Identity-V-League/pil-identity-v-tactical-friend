import { SPAWN_CELL_M } from './spawn-model.js';

export function renderSpawnHeatmap(grid, layers) {
  const { grid: walkable, gridW, gridH, metersPerCell } = grid;
  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pixels = ctx.createImageData(gridW, gridH);
  const step = Math.max(1, Math.round(SPAWN_CELL_M / metersPerCell));
  const cols = Math.ceil(gridW / step), rows = Math.ceil(gridH / step);

  for (const { points, color, zone } of layers) {
    const weights = new Float64Array(cols * rows);
    for (const { x, y, probability } of points) {
      weights[Math.floor(y / step) * cols + Math.floor(x / step)] += probability;
    }
    let peak = 0, count = 0, total = 0;
    for (const value of weights) {
      if (!value) continue;
      peak = Math.max(peak, value);
      total += value;
      count++;
    }
    if (!peak) continue;
    // A flat distribution is weak evidence of any specific location.
    const opacity = 0.09 + 0.79 * (1 - total / (count * peak));
    const rgb = [1, 3, 5].map(offset => parseInt(color.slice(offset, offset + 2), 16));
    const left = Math.max(0, Math.ceil(zone.x * gridW - 0.5));
    const right = Math.min(gridW, Math.ceil((zone.x + zone.width) * gridW - 0.5));
    const top = Math.max(0, Math.ceil(zone.y * gridH - 0.5));
    const bottom = Math.min(gridH, Math.ceil((zone.y + zone.height) * gridH - 0.5));
    const value = (col, row) => col >= 0 && col < cols && row >= 0 && row < rows ? weights[row * cols + col] : 0;
    for (let y = top; y < bottom; y++) {
      const gy = (y + 0.5) / step - 0.5, row = Math.floor(gy), dy = gy - row;
      for (let x = left; x < right; x++) {
        const i = y * gridW + x;
        if (!walkable[i]) continue;
        const gx = (x + 0.5) / step - 0.5, col = Math.floor(gx), dx = gx - col;
        const near = value(col, row) * (1 - dx) + value(col + 1, row) * dx;
        const far = value(col, row + 1) * (1 - dx) + value(col + 1, row + 1) * dx;
        const relative = (near * (1 - dy) + far * dy) / peak;
        if (relative < 0.015) continue;
        const offset = i * 4;
        for (let c = 0; c < 3; c++) pixels.data[offset + c] = rgb[c];
        pixels.data[offset + 3] = 255 * opacity * relative ** 1.45;
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
