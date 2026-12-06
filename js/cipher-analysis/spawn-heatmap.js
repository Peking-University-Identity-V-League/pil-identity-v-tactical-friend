import { SPAWN_CELL_M } from './spawn-model.js';

export function renderSpawnHeatmap(grid, layers) {
  const { grid: walkable, gridW, gridH, metersPerCell } = grid;
  const canvas = document.createElement('canvas');
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const radius = 0.95 * SPAWN_CELL_M / metersPerCell;

  for (const { points, color, zone } of layers) {
    const peak = points.reduce((max, point) => Math.max(max, point.probability), 0);
    if (!peak) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(zone.x * gridW, zone.y * gridH, zone.width * gridW, zone.height * gridH);
    ctx.clip();
    for (const { x, y, probability } of points) {
      const relative = probability / peak;
      if (relative < 0.015) continue;
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, relative >= 0.65 ? '#fff' : color);
      glow.addColorStop(0.35, color);
      glow.addColorStop(1, color + '00');
      ctx.globalAlpha = 0.1 + 0.9 * relative ** 1.6;
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
    ctx.restore();
  }

  // Clip the painted glow as well as the candidate positions. A brush centered
  // on a walkable pixel can span walls or window bands a few pixels away.
  const pixels = ctx.getImageData(0, 0, gridW, gridH);
  for (let index = 0; index < walkable.length; index++) {
    if (!walkable[index]) pixels.data[index * 4 + 3] = 0;
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}
