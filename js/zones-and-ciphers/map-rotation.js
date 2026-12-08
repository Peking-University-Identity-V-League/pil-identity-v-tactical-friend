import { savedRot, tacSave } from '../core/persist.js';
import { S } from '../core/state.js';

export function mapTurn() {
  return (savedRot[S.currentMapId] ?? 0) & 3;
}

export function bindMapRotation(button, update) {
  button.addEventListener('click', () => {
    savedRot[S.currentMapId] = (mapTurn() + 1) % 4;
    tacSave();
    update();
  });
}

export function applyMapRotation(frame, layer, button, [width, height]) {
  const turn = mapTurn();
  const odd = turn % 2;
  frame.style.aspectRatio = odd ? `${height} / ${width}` : `${width} / ${height}`;
  layer.style.aspectRatio = `${width} / ${height}`;
  layer.style.width = odd ? `${width / height * 100}%` : '100%';
  layer.style.transform = `translate(-50%, -50%) rotate(${-90 * turn}deg)`;
  layer.style.setProperty('--map-upright', `${90 * turn}deg`);
  button.classList.toggle('active', turn !== 0);
}

// Convert normalized coordinates from the original map to its rotated viewport.
export function rotateMapPoint(x, y, turn) {
  switch (turn & 3) {
    case 1: return [y, 1 - x];
    case 2: return [1 - x, 1 - y];
    case 3: return [1 - y, x];
    default: return [x, y];
  }
}
