import { S } from '../core/state.js';
import { showToast } from '../core/dom.js';
import { translate } from '../core/i18n.js';
import { loadSpawnGrid, spawnHeightsAt } from './spawn-grid.js';
import { MAPS_DATA } from '../data/maps.js';
import { mapsZonesRelative } from '../data/geo.js';
import { SPAWN_DISTANCE_BY_MAP, SPAWN_REPLAYS } from '../data/spawn-samples.js';
import { buildSpawnCandidates, estimateSpawnDistributions, matchSpawnHistory, SPAWN_MODEL_PRESETS, weightSpawnCandidates } from './spawn-model.js';
import { renderSpawnHeatmap } from './spawn-heatmap.js';
import { rotateMapPoint } from './map-rotation.js';

const tr = (key, params) => translate('ui.zonesAndCiphers.spawn.' + key, params);
const byId = suffix => document.getElementById('regionSpawn' + suffix);
const colors = ['#ff6478', '#50b8ff', '#4ee59e', '#ffd658', '#c795ff'];
const cancel = byId('Cancel'), clear = byId('Clear'), toggleHeat = byId('ToggleHeat');
const heatModes = byId('HeatModes'), heatLegend = byId('HeatLegend');
const mapMode = byId('MapMode');
const players = byId('Players'), status = byId('Status');
const candidateCache = new Map();
const fixed = new Map();
const rows = [];
let panelActive = true;
let zonesBySlot = Array(5).fill(-1);
let mapId = -1, grid = null, gridState = '', picking = null;
let result = null, lastKey = '', redraw;
let heatmap;
let heatVisible = true;
let heatMode = 'hotspots';
let mapFixedMode = false;
const modelSettings = { samples: 'default', spacing: 'default' };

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
  bindModelSettings();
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
    const remove = makeButton(tr('unfixPoint'), () => {
      fixed.delete(slot);
      if (picking === slot) picking = null;
      refreshSpawn();
      redraw();
    });
    const actions = document.createElement('div');
    actions.className = 'region-spawn-actions';
    actions.append(pick, remove);
    row.insertCell().append(actions);
    rows.push({ row, zone, point, pick, remove });
  });
  cancel.addEventListener('click', endSpawnPicking);
  mapMode.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || (picking === null && button.getAttribute('aria-pressed') === 'true')) return;
    setMapFixedMode(button.value === 'fixed');
    refreshSpawn();
  });
  heatModes.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || (button.value === heatMode && heatVisible)) return;
    if (button.value !== heatMode) {
      heatMode = button.value;
      heatmap = null;
    }
    heatVisible = true;
    toggleHeat.textContent = tr('hideHeat');
    for (const candidate of heatModes.querySelectorAll('button')) {
      const active = candidate === button;
      candidate.classList.toggle('active', active);
      candidate.setAttribute('aria-pressed', String(active));
    }
    redraw();
  });
  toggleHeat.addEventListener('click', () => {
    heatVisible = !heatVisible;
    toggleHeat.textContent = tr(heatVisible ? 'hideHeat' : 'showHeat');
    redraw();
  });
  clear.addEventListener('click', () => {
    fixed.clear();
    picking = null;
    refreshSpawn();
    redraw();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !mapMode.getClientRects().length) return;
    if (mapFixedMode) {
      setMapFixedMode(false);
      refreshSpawn();
    } else endSpawnPicking();
  });
}

function setMapFixedMode(active) {
  mapFixedMode = active;
  picking = null;
  for (const button of mapMode.querySelectorAll('button')) {
    const selected = button.value === (active ? 'fixed' : 'zone');
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
}

function bindModelSettings() {
  const toggle = byId('AdvancedToggle'), body = byId('AdvancedBody');
  const buttons = [...body.querySelectorAll('[data-spawn-setting]')];
  const reset = byId('AdvancedReset');
  const update = () => {
    for (const button of buttons) {
      const selected = modelSettings[button.dataset.spawnSetting] === button.value;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    }
    reset.disabled = Object.values(modelSettings).every(value => value === 'default');
    refreshSpawn();
    redraw();
  };
  toggle.addEventListener('click', () => {
    body.hidden = !body.hidden;
    toggle.setAttribute('aria-expanded', String(!body.hidden));
  });
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const setting = button.dataset.spawnSetting;
      if (modelSettings[setting] === button.value) return;
      modelSettings[setting] = button.value;
      update();
    });
  }
  reset.addEventListener('click', () => {
    modelSettings.samples = modelSettings.spacing = 'default';
    update();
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
  setMapFixedMode(false);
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

function candidatesFor(zone) {
  const key = [mapId, zone].join(':');
  if (!candidateCache.has(key)) {
    candidateCache.set(key, buildSpawnCandidates(mapsZonesRelative[mapId][zone], grid));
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
  if (!gridState) {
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
  const key = JSON.stringify([mapId, zonesBySlot, [...fixed], modelSettings]);
  if (!grid || zonesBySlot.includes(-1)) {
    result = null;
    heatmap = null;
    lastKey = '';
  } else if (key !== lastKey) {
    const sampleInfluence = SPAWN_MODEL_PRESETS.samples[modelSettings.samples];
    const zoneIds = zonesBySlot.map(zone => String(MAPS_DATA[mapId].zones[zone].game_id));
    const history = matchSpawnHistory(sampleInfluence ? SPAWN_REPLAYS[mapId] ?? [] : [], zoneIds, fixed, grid.metersPerCell);
    const pools = zonesBySlot.map((zone, slot) => {
      const point = fixed.get(slot);
      if (!point) return weightSpawnCandidates(candidatesFor(zone), history.samples[slot], grid.metersPerCell, sampleInfluence);
      const { x, y } = point;
      const elevations = spawnHeightsAt(grid, x, y).map(height => ({ x, y, height, area: 1 }));
      return weightSpawnCandidates(elevations, history.samples[slot], grid.metersPerCell, sampleInfluence);
    });
    result = estimateSpawnDistributions(
      pools, grid.metersPerCell, SPAWN_MODEL_PRESETS.spacing[modelSettings.spacing], SPAWN_DISTANCE_BY_MAP[mapId],
      history.joint, sampleInfluence,
    );
    heatmap = null;
    lastKey = key;
  }
  cancel.hidden = picking === null;
  if (picking !== null) {
    const player = picking === 0 ? slotName(0) : tr('shortSurvivor', { number: picking });
    cancel.textContent = tr('cancelPick', { player });
  }
  clear.hidden = fixed.size < 2;
  rows.forEach(({ row, zone, point, pick, remove }, slot) => {
    const pinned = fixed.get(slot);
    const selected = picking === slot;
    zone.textContent = MAPS_DATA[mapId].zones[zonesBySlot[slot]]?.name ?? tr('noZone');
    point.textContent = pinned ? `${Math.round(pinned.x)}, ${Math.round(pinned.y)}` : tr('unfixed');
    pick.disabled = !panelActive || !grid;
    pick.textContent = tr(pinned ? 'movePoint' : 'pickPoint');
    pick.setAttribute('aria-pressed', String(selected));
    remove.hidden = !pinned;
    row.classList.toggle('is-picking', selected);
  });
  if (!panelActive) status.textContent = '';
  else if (!grid) status.textContent = tr(gridState);
  else if (picking !== null || mapFixedMode) {
    const instruction = picking === null ? tr('mapFixHint') : tr('choosePoint', { player: slotName(picking) });
    status.textContent = !result && !zonesBySlot.includes(-1) ? instruction + ' · ' + tr('noLayout') : instruction;
  }
  else if (missing || zonesBySlot[0] < 0) status.textContent = tr('missing', { survivors: missing, hunter: Number(zonesBySlot[0] < 0) });
  else status.textContent = result ? '' : tr('noLayout');
}

export function trySpawnPick(zone, rx, ry, assign) {
  if (!mapFixedMode && (picking === null || !panelActive)) return false;
  const reject = key => {
    if (panelActive) status.textContent = tr(key);
    else showToast(tr(key));
    return true;
  };
  if (!grid) return reject(gridState || 'loading');
  if (zone < 0) return reject('emptyZone');
  const occupant = zonesBySlot.indexOf(zone);
  if (picking !== null && occupant >= 0 && (occupant === 0) !== (picking === 0)) {
    const note = picking === 0 ? 'false1' : 'false2';
    showToast(translate('ui.zonesAndCiphers.region.nav.note.' + note));
    return true;
  }
  const slot = occupant >= 0 ? occupant
    : picking ?? (S.currentSide < 0 ? 0 : zonesBySlot.indexOf(-1, 1));
  if (slot < 0) return reject('mapFixNoFreeSurvivor');
  const x = rx * grid.gridW, y = ry * grid.gridH;
  if (!spawnHeightsAt(grid, x, y).length) return reject('blocked');
  const own = zonesBySlot[slot];
  if (picking !== null) picking = slot;
  fixed.set(slot, { zone, x, y });
  zonesBySlot[slot] = zone;
  assign(slot, zone, own);
  return true;
}

export function drawSpawnHeat(ctx, w, h) {
  heatLegend.hidden = !heatVisible;
  if (!heatVisible) return;
  if (fixed.size === zonesBySlot.length) {
    const message = tr('allFixed');
    if (heatLegend.textContent !== message) heatLegend.textContent = message;
    return;
  }
  const fixedHunter = fixed.get(0);
  if (grid && result) {
    heatmap ??= renderSpawnHeatmap(grid, result.flatMap((points, slot) =>
      fixed.has(slot) ? [] :
        [{ points, color: colors[slot], zone: mapsZonesRelative[mapId][zonesBySlot[slot]] }]), heatMode, fixedHunter);
  }
  const message = heatMode === 'full' ? [tr('estimate'), fixedHunter && tr('fixedHunterFullLegend')].filter(Boolean).join(' ')
    : tr(heatmap && !heatmap.hasHotspots ? 'noHotspots' : fixedHunter ? 'fixedHunterHotspotsLegend' : 'hotspotsLegend');
  if (heatLegend.textContent !== message) heatLegend.textContent = message;
  if (!heatmap) return;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(heatmap.canvas, 0, 0, w, h);
  ctx.restore();
}

export function hasFixedSpawnInZone(zone) {
  return fixed.has(zonesBySlot.indexOf(zone));
}

export function drawFixedSpawnPoints(ctx, width, height, size, compact, turn = 0) {
  if (!grid || !fixed.size) return;
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = compact ? 1 : 2;
  const radius = Math.max(0.5, (size - ctx.lineWidth) / 2);
  for (const [slot, point] of fixed) {
    ctx.fillStyle = colors[slot];
    ctx.shadowColor = compact ? 'transparent' : colors[slot];
    ctx.shadowBlur = compact ? 0 : 6;
    ctx.beginPath();
    ctx.arc(point.x / grid.gridW * width, point.y / grid.gridH * height, radius, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
  }
  const fontSize = compact ? 7 : 11;
  const labelOffset = Math.max(compact ? 9 : 15, size / 2 + fontSize / 2 + 2);
  ctx.font = `700 ${fontSize}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = compact ? 1.5 : 2.5;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.shadowBlur = 0;
  const [screenWidth, screenHeight] = turn % 2 ? [height, width] : [width, height];
  ctx.translate(width / 2, height / 2);
  ctx.rotate(turn * Math.PI / 2);
  ctx.translate(-screenWidth / 2, -screenHeight / 2);
  for (const [slot, point] of fixed) {
    const label = slotName(slot);
    const margin = ctx.measureText(label).width / 2 + ctx.lineWidth;
    const [rx, ry] = rotateMapPoint(point.x / grid.gridW, point.y / grid.gridH, turn);
    const x = Math.max(margin, Math.min(screenWidth - margin, rx * screenWidth));
    const pointY = ry * screenHeight;
    const y = pointY - labelOffset < fontSize ? pointY + labelOffset : pointY - labelOffset;
    ctx.fillStyle = colors[slot];
    ctx.strokeText(label, x, y);
    ctx.fillText(label, x, y);
  }
  ctx.restore();
}
