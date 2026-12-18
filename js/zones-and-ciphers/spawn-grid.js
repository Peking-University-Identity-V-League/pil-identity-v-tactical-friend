import { NAV_GRID_MANIFEST } from '../data/nav-grid-manifest.js';
import { MAPS_DATA } from '../data/maps.js';
import { REPLAY_WORLD_UNITS_PER_METER } from '../data/replay-calibration.js';

const cache = new Map();

// Escape-gate outward normals in board-pixel axes, in MAPS_DATA gate order.
// The lock's offset follows the wall and cannot identify the exterior side.
const gateNormals = [
  [[1, 0], [-1, 0]], [[0, 1], [1, 0]], [[0, 1], [0, -1]],
  [[0, 1], [0, -1]], [[0, -1], [0, 1]], [[-1, 0], [0, -1]],
  [[0, -1], [0, 1]], [[0, 1], [0, -1]], [[1, 0], [-1, 0]],
];

export function loadSpawnGrid(mapId) {
  if (!cache.has(mapId)) cache.set(mapId, readSpawnGrid(mapId));
  return cache.get(mapId);
}

async function readSpawnGrid(mapId) {
  const meta = NAV_GRID_MANIFEST[mapId];
  if (!meta) return null;
  try {
    const file = meta.file.replace(/\.png$/, '-spawn.png');
    const assets = JSON.parse(document.getElementById('pil-assets')?.textContent || '{}');
    const response = await fetch(assets[file] || './' + file);
    if (!response.ok) return null;
    const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' });
    const { gridW, gridH } = meta;
    const canvas = document.createElement('canvas');
    canvas.width = gridW;
    canvas.height = gridH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    image.close();
    const floors = ctx.getImageData(0, 0, gridW, gridH).data;
    const grid = new Uint8Array(gridW * gridH);
    for (let i = 0; i < grid.length; i++) grid[i] = Number(floors[i * 4] > 0);
    const gates = MAPS_DATA[mapId].escapeDoors;
    gateNormals[mapId]?.forEach(([dx, dy], index) => {
      const [cx, cy] = gates[index].location;
      // Bound the exclusion to the local exit corridor. Large maps can have
      // valid rooms on the same side of the gate but outside that corridor.
      const halfWidth = 6 / meta.metersPerCell;
      const outsideDepth = 26 / meta.metersPerCell;
      const tolerance = 0.4 / meta.metersPerCell;
      const extentX = dx ? outsideDepth : halfWidth, extentY = dy ? outsideDepth : halfWidth;
      for (let y = Math.max(0, Math.floor(cy - extentY)); y < Math.min(gridH, Math.ceil(cy + extentY)); y++) {
        for (let x = Math.max(0, Math.floor(cx - extentX)); x < Math.min(gridW, Math.ceil(cx + extentX)); x++) {
          const u = x + 0.5 - cx, v = y + 0.5 - cy;
          const outward = u * dx + v * dy;
          if (outward <= tolerance || outward > outsideDepth || Math.abs(u * dy - v * dx) > halfWidth) continue;
          grid[y * gridW + x] = 0;
        }
      }
    });
    return { ...meta, grid, floors };
  } catch {
    return null;
  }
}

export function spawnHeightsAt(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.gridW || y >= grid.gridH) return [];
  const cell = Math.floor(y) * grid.gridW + Math.floor(x);
  if (!grid.grid[cell]) return [];
  const index = 4 * cell;
  const heights = [];
  for (let channel = 0; channel < 3; channel++) {
    const v = grid.floors[index + channel];
    if (v) heights.push((v - 101) * 2 / REPLAY_WORLD_UNITS_PER_METER);
  }
  return heights;
}
