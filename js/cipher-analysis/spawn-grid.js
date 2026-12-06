import { NAV_GRID_MANIFEST } from '../data/nav-grid-manifest.js';

const cache = new Map();
const sourceUnitsPerMeter = 11.85;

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
    return { ...meta, grid, floors };
  } catch {
    return null;
  }
}

export function spawnHeightsAt(grid, x, y) {
  if (x < 0 || y < 0 || x >= grid.gridW || y >= grid.gridH) return [];
  const index = 4 * (Math.floor(y) * grid.gridW + Math.floor(x));
  const heights = [];
  for (let channel = 0; channel < 3; channel++) {
    const v = grid.floors[index + channel];
    if (v) heights.push((v - 101) * 2 / sourceUnitsPerMeter);
  }
  return heights;
}
