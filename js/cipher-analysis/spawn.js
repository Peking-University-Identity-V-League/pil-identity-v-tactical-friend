import { S } from '../core/state.js';
import { translate } from '../core/i18n.js';
import { loadNavGrid } from '../core/nav-grid.js';
import { MAPS_DATA } from '../data/maps.js';
import { mapsZonesRelative } from '../data/geo.js';
import { SPAWN_SAMPLES } from '../data/spawn-samples.js';
import { buildSpawnCandidates, estimateSpawnDistributions } from './spawn-model.js';
import { renderSpawnHeatmap } from './spawn-heatmap.js';

const tr = (key, params) => translate('ui.cipherAnalysis.spawn.' + key, params);
const byId = suffix => document.getElementById('regionSpawn' + suffix);
const colors = ['#ff6478', '#50b8ff', '#4ee59e', '#ffd658', '#c795ff'];
const all = byId('All'), finish = byId('Finish'), clear = byId('Clear');
const players = byId('Players'), status = byId('Status');
const maxFixed = 3;
const candidateCache = new Map();
const fixed = new Map();
const rows = [];
let panelActive = true;
let zonesBySlot = Array(5).fill(-1);
let mapId = -1, grid = null, gridState = '', picking = null, focus = -1;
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
    const name = slotName(slot);
    const player = makeButton(name, () => selectHeatmap(focus === slot ? -1 : slot));
    player.classList.add('region-spawn-player');
    player.style.setProperty('--spawn-color', color);
    row.insertCell().append(player);
    const zone = row.insertCell();
    const actions = document.createElement('div');
    actions.className = 'region-spawn-actions';
    const pick = makeButton(tr('pickPoint'), () => {
      picking = picking === slot ? null : slot;
      refreshSpawn();
    });
    pick.dataset.spawnPick = String(slot);
    const remove = makeButton(tr('unfixPoint'), () => {
      fixed.delete(slot);
      if (picking === slot) picking = null;
      refreshSpawn();
      redraw();
    });
    remove.setAttribute('aria-label', tr('removeFixed', { player: name }));
    actions.append(pick, remove);
    row.insertCell().append(actions);
    rows.push({ row, player, zone, pick, remove });
  });
  all.addEventListener('click', () => selectHeatmap(-1));
  finish.addEventListener('click', endSpawnPicking);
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

function selectHeatmap(slot) {
  focus = slot;
  heatmap = null;
  refreshSpawn();
  redraw();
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
  selectHeatmap(-1);
}

export function resetSpawnSelection() {
  zonesBySlot = Array(5).fill(-1);
  fixed.clear();
  picking = null;
  focus = -1;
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

function candidatesFor(slot, zone) {
  const camp = slot === 0 ? 0 : 1;
  const key = [mapId, camp, zone].join(':');
  if (!candidateCache.has(key)) {
    const zoneId = MAPS_DATA[mapId].zones[zone]?.game_id;
    const samples = SPAWN_SAMPLES[mapId]?.[camp]?.[zoneId] ?? [];
    candidateCache.set(key, buildSpawnCandidates(mapsZonesRelative[mapId][zone], grid, samples));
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
    void loadNavGrid(requestedMap).then(loaded => {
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
      return point ? [{ x: point.x, y: point.y, weight: 1 }] : candidatesFor(slot, zone);
    });
    result = estimateSpawnDistributions(pools, grid.metersPerCell);
    heatmap = null;
    lastKey = key;
  }
  all.disabled = !result;
  all.setAttribute('aria-pressed', String(focus === -1));
  finish.hidden = picking === null;
  clear.hidden = fixed.size < 2;
  rows.forEach(({ row, player, zone, pick, remove }, slot) => {
    const pinned = fixed.has(slot);
    const selected = picking === slot;
    player.disabled = !result || pinned;
    player.setAttribute('aria-pressed', String(focus === slot));
    zone.textContent = MAPS_DATA[mapId].zones[zonesBySlot[slot]]?.name ?? tr('noZone');
    pick.disabled = !ready || (fixed.size >= maxFixed && !pinned);
    pick.textContent = tr(pinned ? 'movePoint' : 'pickPoint');
    pick.setAttribute('aria-pressed', String(selected));
    row.classList.toggle('is-picking', selected);
    remove.hidden = !pinned;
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
  if (x < 0 || y < 0 || x >= grid.gridW || y >= grid.gridH
    || !grid.grid[Math.floor(y) * grid.gridW + Math.floor(x)]) {
    status.textContent = tr('blocked');
    return true;
  }
  fixed.set(slot, { zone, x, y });
  focus = -1;
  zonesBySlot[slot] = zone;
  assign(slot, zone, own);
  return true;
}

export function drawSpawnHeat(ctx, w, h) {
  if (!panelActive || !grid || !result) return;
  heatmap ??= renderSpawnHeatmap(grid, result.flatMap((points, slot) =>
    fixed.has(slot) || (focus >= 0 && focus !== slot) ? [] :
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
