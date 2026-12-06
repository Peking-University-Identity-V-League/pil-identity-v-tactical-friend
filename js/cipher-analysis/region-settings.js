import { TAC_LS_KEY, saveRegionSel } from '../core/persist.js';
import { bindPortraitScrollbar } from '../core/horizontal-scrollbar.js';
import { translate } from '../core/i18n.js';
import { drawCanvas, switchCipher } from './region.js';

const compactTouchLayout = globalThis.window?.matchMedia?.(
  '(orientation: portrait) and (max-width: 768px), (orientation: landscape) and (max-height: 500px) and (pointer: coarse)',
);
export const SEL_DISPLAY_DEFAULT = { roleSize: 25, cipherSize: 5.2, doorSize: 6 };
export const selDisplay = {
  roles: true, ciphers: true, doors: false, doorLock: false, cipherAll: false, pixelCoords: true, lockCipher: true,
  ...SEL_DISPLAY_DEFAULT, roleSize: null,
};

const byId = id => document.getElementById(id);
const defaultRoleSize = () => compactTouchLayout?.matches ? 50 : SEL_DISPLAY_DEFAULT.roleSize;
export const regionRoleSize = () => selDisplay.roleSize ?? defaultRoleSize();

export function bindSelDisplay() {
  try {
    const saved = JSON.parse(localStorage.getItem(TAC_LS_KEY) || 'null')?.selDisplay;
    if (saved) {
      Object.assign(selDisplay, saved);
      // Existing saves used 50 as the default and did not store a display switch.
      if (!Object.hasOwn(saved, 'roles') && saved.roleSize === 50) selDisplay.roleSize = null;
    }
  } catch { /* ignore unavailable storage */ }

  const apply = () => {
    drawCanvas();
    saveRegionSel();
  };
  for (const [id, key] of [
    ['selShowRoles', 'roles'], ['selShowCiphers', 'ciphers'], ['selShowDoors', 'doors'], ['selDoorLock', 'doorLock'],
    ['selCipherAll', 'cipherAll'], ['selShowPixelCoords', 'pixelCoords'], ['selShowLockCipher', 'lockCipher'],
  ]) {
    const checkbox = byId(id);
    const sync = () => {
      checkbox.checked = selDisplay[key];
      if (key === 'pixelCoords') byId('regionPixelCoordRow').hidden = !checkbox.checked;
    };
    sync();
    checkbox.addEventListener('change', () => {
      selDisplay[key] = checkbox.checked;
      sync();
      apply();
    });
  }

  for (const [id, key] of [['Role', 'roleSize'], ['Cipher', 'cipherSize'], ['Door', 'doorSize']]) {
    const slider = byId('sel' + id + 'Size');
    const reset = byId('sel' + id + 'SizeDef');
    const fallback = () => key === 'roleSize' ? defaultRoleSize() : SEL_DISPLAY_DEFAULT[key];
    const sync = () => {
      slider.value = selDisplay[key] ?? fallback();
      reset.checked = key === 'roleSize' ? selDisplay[key] === null : selDisplay[key] === fallback();
    };
    sync();
    slider.addEventListener('input', () => {
      selDisplay[key] = key === 'roleSize' && slider.valueAsNumber === fallback() ? null : slider.valueAsNumber;
      sync();
      apply();
    });
    reset.addEventListener('change', () => {
      if (reset.checked) {
        selDisplay[key] = key === 'roleSize' ? null : fallback();
        apply();
      }
      sync();
    });
    if (key === 'roleSize') compactTouchLayout?.addEventListener('change', sync);
  }
  byId('selCipherPrev').addEventListener('click', () => switchCipher(-1));
  byId('selCipherNext').addEventListener('click', () => switchCipher(1));
  for (const row of document.querySelectorAll('#regionSettingsCard .tac-manage-entry:has(.tac-display-row)')) {
    const scrollbar = bindPortraitScrollbar(row, translate('ui.tac.settings.horizontalScroll'));
    if (!scrollbar) continue;
    row.classList.add('tac-settings-scroller');
    scrollbar.classList.add('tac-settings-scrollbar');
  }
}
