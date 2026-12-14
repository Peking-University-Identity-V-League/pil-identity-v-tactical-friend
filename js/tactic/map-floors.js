import { $ } from '../core/utils.js';
import { GROUND_FLOOR, HOSPITAL_MAP_ID, hospitalFloorMatches, hospitalStairs, hospitalSurface } from '../core/hospital-route.js';
import { translate } from '../core/i18n.js';
import { tacDisplay, tacSave } from '../core/persist.js';
import { S } from '../core/state.js';
import { hospitalPolygons } from '../data/hospital-navigation.js';
import { MAP_FLOOR_HEIGHTS, MAP_FLOORS } from '../data/map-floors.js';
import { MAPS_DATA } from '../data/maps.js';

const selectedFloors = new Map();
let lastRendered = '';

export const mapFloorView = () => selectedFloors.get(S.currentMapId) ?? 'all';
export const activeMapFloor = () => mapFloorView() === 'all' ? GROUND_FLOOR : mapFloorView();
export const showsMapFloor = floor => mapFloorView() === 'all' || (floor != null && hospitalFloorMatches(mapFloorView(), floor));
export function mapFloorForHeight(height, mapId = S.currentMapId) {
  const limits = MAP_FLOOR_HEIGHTS[mapId];
  if (!limits || !Number.isFinite(height)) return null;
  const [groundMin, groundMax] = limits;
  if (height < groundMin) return 'basement';
  return groundMax != null && height > groundMax ? 'upper' : GROUND_FLOOR;
}
export const hospitalFloorName = floor => translate(floor === 'basement' ? 'common.basement' : 'ui.tac.floor.' + floor);
export function hospitalPointFloor(x, z) {
  const floor = activeMapFloor();
  return floor === 'basement' ? hospitalSurface({ x, z, floor })?.polygon.floor ?? floor : floor;
}
export function resetMapFloor() {
  return selectedFloors.delete(S.currentMapId);
}

function mapStairs(floor) {
  return S.currentMapId === HOSPITAL_MAP_ID ? hospitalStairs(floor) : MAP_FLOORS[S.currentMapId]?.stairs[floor] ?? [];
}

export function bindMapFloors(refresh) {
  const select = floor => {
    if (floor === 'all') resetMapFloor();
    else selectedFloors.set(S.currentMapId, floor.startsWith('basement') ? 'basement' : floor);
    refresh();
    $('tacMapWrap').dispatchEvent(new Event('map-floor-change'));
  };
  $('tacHospitalFloors').addEventListener('change', event => select(event.target.value));
  $('tacHospitalShowStairs').addEventListener('change', event => {
    tacDisplay.floorEntrances = event.currentTarget.checked;
    tacSave();
    refresh();
  });
  const stairs = $('tacHospitalStairs');
  stairs.addEventListener('pointerdown', event => event.stopPropagation());
  stairs.addEventListener('click', event => {
    const button = event.target.closest('[data-stair]');
    if (!button) return;
    const stair = mapStairs(activeMapFloor())[Number(button.dataset.stair)];
    if (!stair) return;
    if (S.currentMapId === HOSPITAL_MAP_ID) {
      $('tacMapWrap').dispatchEvent(new CustomEvent('hospital-stair', { detail: stair }));
    }
    select(stair.target);
  });
}

export function renderMapFloors(rotation) {
  const controls = $('tacHospitalFloors');
  const mapId = S.currentMapId;
  const hospital = mapId === HOSPITAL_MAP_ID;
  const data = MAP_FLOORS[mapId];
  const view = mapFloorView();
  const floor = activeMapFloor();
  const hasOverlay = view === 'upper' || view === 'basement';
  const canvas = $('tacHospitalFootprint');
  const layer = $('tacHospitalStairs');
  controls.hidden = !hospital && !data;
  canvas.hidden = !hasOverlay;
  $('tacRot').classList.toggle('tac-hospital-other-floor', hasOverlay);
  const showStairs = view !== 'all' && tacDisplay.floorEntrances;
  const key = [mapId, view, showStairs, rotation, document.documentElement.lang].join('/');
  if (lastRendered === key) return;
  lastRendered = key;
  layer.replaceChildren();
  if (controls.hidden) return;
  const upperOption = controls.querySelector('[value="upper"]');
  if (hospital || data.outlines.upper) {
    if (!upperOption) {
      const option = new Option(translate('ui.tac.floor.upper'), 'upper');
      option.dataset.i18n = 'ui.tac.floor.upper';
      controls.insertBefore(option, controls.querySelector('[value="basement"]'));
    }
  } else {
    upperOption?.remove();
  }
  controls.value = view;
  const [width, height] = MAPS_DATA[mapId].mapSize;
  if (hasOverlay) {
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = floor === 'upper' ? '#174454' : '#4d3924';
    ctx.strokeStyle = floor === 'upper' ? '#74c7d0' : '#e5ba72';
    ctx.lineWidth = 2 * width / 644;
    const polygons = hospital
      ? hospitalPolygons.filter(([, level]) => hospitalFloorMatches(floor, level)).map(([, , vertices]) => vertices)
      : data.outlines[floor];
    const edges = new Map();
    for (const vertices of polygons) {
      ctx.beginPath();
      vertices.forEach(([x, z], i) => i ? ctx.lineTo(x, z) : ctx.moveTo(x, z));
      ctx.closePath();
      ctx.fill();
      vertices.forEach((from, i) => {
        const to = vertices[(i + 1) % vertices.length];
        const edge = [from.slice(0, 2).join(','), to.slice(0, 2).join(',')].sort().join('/');
        if (edges.has(edge)) edges.delete(edge);
        else edges.set(edge, [from, to]);
      });
    }
    ctx.beginPath();
    for (const [from, to] of edges.values()) {
      ctx.moveTo(from[0], from[1]);
      ctx.lineTo(to[0], to[1]);
    }
    ctx.stroke();
  }
  if (!showStairs) return;
  mapStairs(floor).forEach(({ from, target }, i) => {
    const button = document.createElement('button');
    const direction = target === 'upper' || floor.startsWith('basement') ? '↑' : '↓';
    button.type = 'button';
    button.dataset.stair = i;
    button.textContent = direction;
    button.setAttribute('aria-label', translate('ui.tac.floor.stairs', { floor: hospitalFloorName(target) }));
    button.style.left = from[0] / width * 100 + '%';
    button.style.top = from[1] / height * 100 + '%';
    button.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
    layer.append(button);
  });
}
