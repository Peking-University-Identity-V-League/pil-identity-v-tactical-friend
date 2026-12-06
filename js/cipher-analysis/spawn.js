import { S } from '../core/state.js';
import { translate } from '../core/i18n.js';
import { loadSpawnGrid, spawnHeightsAt } from './spawn-grid.js';
import { MAPS_DATA } from '../data/maps.js';
import { mapsZonesRelative } from '../data/geo.js';
import { SPAWN_SAMPLES } from '../data/spawn-samples.js';
import { buildSpawnCandidates, estimateSpawnDistributions, weightSpawnCandidates } from './spawn-model.js';
import { renderSpawnHeatmap } from './spawn-heatmap.js';

const tr = (key, params) => translate('ui.cipherAnalysis.spawn.' + key, params);
const byId = suffix => document.getElementById('regionSpawn' + suffix);
const colors = ['#ff6478', '#50b8ff', '#4ee59e', '#ffd658', '#c795ff'];
const cancel = byId('Cancel'), unfix = byId('Unfix'), clear = byId('Clear');
const players = byId('Players'), status = byId('Status');
const maxFixed = 3;
const candidateCache = new Map();
const fixed = new Map();
const rows = [];
let panelActive = true;
let zonesBySlot = Array(5).fill(-1);
let mapId = -1, grid = null, gridState = '', picking = null;
let result = null, lastKey = '', redraw;
let heatmap;

const slotName = slot => slot === 0 ? translate('common.hunter') : tr('survivor', { number: slot });

function makeButton(label, activate) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tac-add-btn';
  button.textContent = label;
  button.addEventListener('click', activate);
  return button;
}

export function bindSpawnControls(draw) {
  redraw = draw;
  colors.forEach((color, slot) => {
    const row = players.insertRow();
    const player = document.createElement('span');
    player.textContent = slotName(slot);
    player.classList.add('region-spawn-player');
    player.style.setProperty('--spawn-color', color);
    row.insertCell().append(player);
    const zone = row.insertCell();
    const point = row.insertCell();
    point.className = 'region-spawn-point';
    const pick = makeButton(tr('pickPoint'), () => {
      picking = picking === slot ? null : slot;
      refreshSpawn();
    });
    pick.dataset.spawnPick = String(slot);
    row.insertCell().append(pick);
    rows.push({ row, zone, point, pick });
  });
  cancel.addEventListener('click', endSpawnPicking);
  unfix.addEventListener('click', () => {
    fixed.delete(picking);
    endSpawnPicking();
    redraw();
  });
  clear.addEventListener('click', () => {
    fixed.clear();
    picking = null;
    refreshSpawn();
    redraw();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') endSpawnPicking();
  });
}

function endSpawnPicking() {
  if (picking === null) return;
  picking = null;
  refreshSpawn();
}

export function setSpawnPanelActive(active) {
  if (panelActive === active) return;
  panelActive = active;
  picking = null;
  refreshSpawn();
  redraw();
}

export function resetSpawnSelection() {
  zonesBySlot = Array(5).fill(-1);
  fixed.clear();
  picking = null;
  lastKey = '';
  result = null;
  heatmap = null;
}

function reconcileZones() {
  zonesBySlot[0] = S.hunterState.findIndex(state => state < 0);
  for (let slot = 1; slot < 5; slot++) {
    if (!(S.survivorState[zonesBySlot[slot]] > 0)) zonesBySlot[slot] = -1;
  }
  S.survivorState.forEach((state, zone) => {
    if (state > 0 && !zonesBySlot.includes(zone)) {
      const slot = zonesBySlot.indexOf(-1, 1);
      if (slot >= 0) zonesBySlot[slot] = zone;
    }
  });
  for (const [slot, point] of fixed) {
    if (zonesBySlot[slot] !== point.zone) fixed.delete(slot);
  }
}

function samplesFor(slot, zone) {
  const zoneId = MAPS_DATA[mapId].zones[zone]?.game_id;
  return SPAWN_SAMPLES[mapId]?.[slot === 0 ? 0 : 1]?.[zoneId] ?? [];
}

function candidatesFor(slot, zone) {
  const camp = slot === 0 ? 0 : 1;
  const key = [mapId, camp, zone].join(':');
  if (!candidateCache.has(key)) {
    candidateCache.set(key, buildSpawnCandidates(mapsZonesRelative[mapId][zone], grid, samplesFor(slot, zone)));
  }
  return candidateCache.get(key);
}

export function refreshSpawn() {
  if (mapId !== S.currentMapId) {
    mapId = S.currentMapId;
    grid = null;
    gridState = '';
    resetSpawnSelection();
  }
  reconcileZones();
  if (panelActive && !gridState) {
    gridState = 'loading';
    const requestedMap = mapId;
    void loadSpawnGrid(requestedMap).then(loaded => {
      if (requestedMap !== mapId) return;
      grid = loaded;
      gridState = grid ? 'ready' : 'unavailable';
      refreshSpawn();
      redraw?.();
    });
  }
  const missing = zonesBySlot.slice(1).filter(zone => zone < 0).length;
  const ready = panelActive && !!grid;
  const key = JSON.stringify([mapId, zonesBySlot, [...fixed]]);
  if (!ready || zonesBySlot.includes(-1)) {
    result = null;
    heatmap = null;
    lastKey = '';
  } else if (key !== lastKey) {
    const pools = zonesBySlot.map((zone, slot) => {
      const point = fixed.get(slot);
      if (!point) return candidatesFor(slot, zone);
      const { x, y } = point;
      const elevations = spawnHeightsAt(grid, x, y).map(height => ({ x, y, height, area: 1 }));
      return weightSpawnCandidates(elevations, samplesFor(slot, zone), grid.metersPerCell);
    });
    result = estimateSpawnDistributions(pools, grid.metersPerCell);
    heatmap = null;
    lastKey = key;
  }
  cancel.hidden = picking === null;
  unfix.hidden = !fixed.has(picking);
  clear.hidden = fixed.size < 2;
  rows.forEach(({ row, zone, point, pick }, slot) => {
    const pinned = fixed.get(slot);
    const selected = picking === slot;
    zone.textContent = MAPS_DATA[mapId].zones[zonesBySlot[slot]]?.name ?? tr('noZone');
    point.textContent = pinned ? `${Math.round(pinned.x)}, ${Math.round(pinned.y)}` : tr('unfixed');
    pick.disabled = !ready || (fixed.size >= maxFixed && !pinned);
    pick.textContent = tr(pinned ? 'movePoint' : 'pickPoint');
    pick.setAttribute('aria-pressed', String(selected));
    row.classList.toggle('is-picking', selected);
  });
  if (!panelActive) status.textContent = '';
  else if (!grid) status.textContent = tr(gridState);
  else if (picking !== null) {
    const instruction = tr('choosePoint', { player: slotName(picking) });
    status.textContent = !result && !zonesBySlot.includes(-1) ? instruction + ' · ' + tr('noLayout') : instruction;
  }
  else if (missing || zonesBySlot[0] < 0) status.textContent = tr('missing', { survivors: missing, hunter: Number(zonesBySlot[0] < 0) });
  else status.textContent = tr(result ? 'estimate' : 'noLayout');
  if (panelActive && grid && picking === null && fixed.size >= maxFixed) status.textContent += ' · ' + tr('fixedLimit');
}

export function trySpawnPick(zone, rx, ry, assign) {
  if (picking === null || !panelActive || !grid) return false;
  const slot = picking;
  const own = zonesBySlot[slot];
  if (zone < 0 || (zone !== own && zonesBySlot.includes(zone))) {
    status.textContent = tr('emptyZone');
    return true;
  }
  const x = rx * grid.gridW, y = ry * grid.gridH;
  if (!spawnHeightsAt(grid, x, y).length) {
    status.textContent = tr('blocked');
    return true;
  }
  fixed.set(slot, { zone, x, y });
  zonesBySlot[slot] = zone;
  assign(slot, zone, own);
  return true;
}

export function drawSpawnHeat(ctx, w, h) {
  if (!panelActive || !grid || !result) return;
  heatmap ??= renderSpawnHeatmap(grid, result.flatMap((points, slot) =>
    fixed.has(slot) ? [] :
      [{ points, color: colors[slot], zone: mapsZonesRelative[mapId][zonesBySlot[slot]] }]));
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(heatmap, 0, 0, w, h);
  ctx.restore();
}

export function drawFixedSpawn(ctx, w, h) {
  if (!panelActive || !grid || !fixed.size) return;
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [slot, point] of fixed) {
    const x = point.x / grid.gridW * w, y = point.y / grid.gridH * h;
    ctx.fillStyle = colors[slot];
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#152034';
    ctx.fillText(slot || 'H', x, y);
  }
  ctx.restore();
}

export function spawnZoneMark(zone) {
  if (!panelActive) return null;
  const slot = zonesBySlot.indexOf(zone);
  if (slot < 0) return null;
  return { color: colors[slot], label: slot || 'H', fixed: fixed.has(slot) };
}
