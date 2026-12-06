import { TAC_LS_KEY, saveRegionSel } from '../core/persist.js';
import { bindPortraitScrollbar } from '../core/horizontal-scrollbar.js';
import { translate } from '../core/i18n.js';
import { drawCanvas, switchCipher } from './region.js';

const compactTouchLayout = globalThis.window?.matchMedia?.(
  '(orientation: portrait) and (max-width: 768px), (orientation: landscape) and (max-height: 500px) and (pointer: coarse)',
);
export const spawnPortraitLayout = globalThis.window?.matchMedia?.('(orientation: portrait) and (max-width: 768px)');
export const SEL_DISPLAY_DEFAULT = { roleSize: 25, fixedSpawnDiameter: 12, cipherSize: 5.2, doorSize: 6 };
export const selDisplay = {
  roles: true, fixedSpawns: true, ciphers: true, doors: false, doorLock: false, cipherAll: false, lockCipher: true, lockStyle: 'icon',
  ...SEL_DISPLAY_DEFAULT, roleSize: null, fixedSpawnDiameter: null,
};

const byId = id => document.getElementById(id);
const defaultRoleSize = () => compactTouchLayout?.matches ? 50 : SEL_DISPLAY_DEFAULT.roleSize;
const defaultFixedSpawnSize = () => spawnPortraitLayout?.matches ? 7 : SEL_DISPLAY_DEFAULT.fixedSpawnDiameter;
export const regionRoleSize = () => selDisplay.roleSize ?? defaultRoleSize();
export const fixedSpawnDiameter = () => selDisplay.fixedSpawnDiameter ?? defaultFixedSpawnSize();

export function bindSelDisplay() {
  try {
    const saved = JSON.parse(localStorage.getItem(TAC_LS_KEY) || 'null')?.selDisplay;
    if (saved) {
      const { fixedSpawnSize: oldFixedSize, fixedSpawnPointSize: lastFixedSize, ...display } = saved;
      Object.assign(selDisplay, display);
      const customSize = Number.isFinite(lastFixedSize) && lastFixedSize !== 6 ? lastFixedSize
        : Number.isFinite(oldFixedSize) && oldFixedSize !== 4 ? oldFixedSize : null;
      if (!Object.hasOwn(display, 'fixedSpawnDiameter')) {
        selDisplay.fixedSpawnDiameter = customSize;
      }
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
    ['selShowFixedSpawns', 'fixedSpawns'], ['selCipherAll', 'cipherAll'], ['selShowLockCipher', 'lockCipher'],
  ]) {
    const checkbox = byId(id);
    checkbox.checked = selDisplay[key];
    checkbox.addEventListener('change', () => {
      selDisplay[key] = checkbox.checked;
      apply();
    });
  }
  const styleButtons = byId('selLockStyle').querySelectorAll('button');
  if (selDisplay.lockStyle !== 'ring') selDisplay.lockStyle = 'icon';
  const syncLockStyle = () => {
    for (const button of styleButtons) {
      const active = button.dataset.lockStyle === selDisplay.lockStyle;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
  };
  syncLockStyle();
  for (const button of styleButtons) {
    button.addEventListener('click', () => {
      selDisplay.lockStyle = button.dataset.lockStyle;
      syncLockStyle();
      apply();
    });
  }

  for (const [id, key, responsiveDefault, media] of [
    ['Role', 'roleSize', defaultRoleSize, compactTouchLayout],
    ['FixedSpawn', 'fixedSpawnDiameter', defaultFixedSpawnSize, spawnPortraitLayout],
    ['Cipher', 'cipherSize'], ['Door', 'doorSize'],
  ]) {
    const slider = byId('sel' + id + 'Size');
    const reset = byId('sel' + id + 'SizeDef');
    const fallback = responsiveDefault ?? (() => SEL_DISPLAY_DEFAULT[key]);
    const sync = () => {
      slider.value = selDisplay[key] ?? fallback();
      reset.checked = responsiveDefault ? selDisplay[key] === null : selDisplay[key] === fallback();
    };
    sync();
    slider.addEventListener('input', () => {
      selDisplay[key] = responsiveDefault && slider.valueAsNumber === fallback() ? null : slider.valueAsNumber;
      sync();
      apply();
    });
    reset.addEventListener('change', () => {
      if (reset.checked) {
        selDisplay[key] = responsiveDefault ? null : fallback();
        apply();
      }
      sync();
    });
    media?.addEventListener('change', sync);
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
