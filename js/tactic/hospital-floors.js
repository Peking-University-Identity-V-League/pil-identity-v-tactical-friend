import { $ } from '../core/utils.js';
import { GROUND_FLOOR, HOSPITAL_MAP_ID, hospitalFloorMatches, hospitalStairs, hospitalSurface } from '../core/hospital-route.js';
import { translate } from '../core/i18n.js';
import { tacDisplay, tacSave } from '../core/persist.js';
import { S } from '../core/state.js';
import { hospitalPolygons } from '../data/hospital-navigation.js';
import { COMMON_ICON_URL } from '../data/items_common.js';
import { MAPS_DATA } from '../data/maps.js';

let selectedFloor = GROUND_FLOOR;
let lastRendered = '';

export const activeHospitalFloor = () => S.currentMapId === HOSPITAL_MAP_ID ? selectedFloor : GROUND_FLOOR;
export const showsHospitalFloor = floor => hospitalFloorMatches(activeHospitalFloor(), floor);
export const hospitalFloorName = floor => translate(floor === 'basement' ? 'common.basement' : 'ui.tac.floor.' + floor);
export function hospitalPointFloor(x, z) {
  const floor = activeHospitalFloor();
  return floor === 'basement' ? hospitalSurface({ x, z, floor })?.polygon.floor ?? floor : floor;
}
export const resetHospitalFloor = () => { selectedFloor = GROUND_FLOOR; };

export function bindHospitalFloors(refresh) {
  const select = floor => {
    selectedFloor = floor.startsWith('basement') ? 'basement' : floor;
    refresh();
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
    const stair = hospitalStairs(activeHospitalFloor())[Number(button.dataset.stair)];
    if (!stair) return;
    $('tacMapWrap').dispatchEvent(new CustomEvent('hospital-stair', { detail: stair }));
    select(stair.target);
  });
}

export function renderHospitalFloors(rotation) {
  const controls = $('tacHospitalFloors');
  const visible = S.currentMapId === HOSPITAL_MAP_ID;
  const floor = activeHospitalFloor();
  const upperView = visible && floor !== GROUND_FLOOR;
  const canvas = $('tacHospitalFootprint');
  const layer = $('tacHospitalStairs');
  controls.hidden = !visible;
  canvas.hidden = !upperView;
  $('tacRot').classList.toggle('tac-hospital-other-floor', upperView);
  const showStairs = tacDisplay.floorEntrances;
  const key = [visible, floor, showStairs, rotation, document.documentElement.lang].join('/');
  if (lastRendered === key) return;
  lastRendered = key;
  layer.replaceChildren();
  if (!visible) return;
  controls.value = selectedFloor;
  if (upperView) {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = floor === 'upper' ? '#174454' : '#4d3924';
    ctx.strokeStyle = floor === 'upper' ? '#74c7d0' : '#e5ba72';
    ctx.lineWidth = 2;
    const edges = new Map();
    for (const [, layer, vertices] of hospitalPolygons) {
      if (!hospitalFloorMatches(floor, layer)) continue;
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
  if (floor === 'basement') {
    const chairs = Object.values(MAPS_DATA[HOSPITAL_MAP_ID].basements).flatMap(layout => layout.rocketChairs);
    for (const [x, , z] of chairs) {
      const chair = document.createElement('img');
      chair.className = 'tac-hospital-basement-chair';
      chair.src = COMMON_ICON_URL.rocketChair;
      chair.alt = translate('common.rocketChair');
      chair.draggable = false;
      chair.style.left = x / canvas.width * 100 + '%';
      chair.style.top = z / canvas.height * 100 + '%';
      chair.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
      layer.append(chair);
    }
  }
  if (!showStairs) return;
  hospitalStairs(floor).forEach(({ from, target }, i) => {
    const button = document.createElement('button');
    const direction = target === 'upper' || floor.startsWith('basement') ? '↑' : '↓';
    button.type = 'button';
    button.dataset.stair = i;
    button.textContent = direction;
    button.setAttribute('aria-label', translate('ui.tac.floor.stairs', { floor: hospitalFloorName(target) }));
    button.style.left = from[0] / canvas.width * 100 + '%';
    button.style.top = from[1] / canvas.height * 100 + '%';
    button.style.transform = `translate(-50%, -50%) rotate(${rotation}deg)`;
    layer.append(button);
  });
}
