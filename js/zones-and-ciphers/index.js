import { deduceView, selectView } from '../core/dom.js';
import { translate } from '../core/i18n.js';
import { S } from '../core/state.js';
import { MAPS_DATA } from '../data/maps.js';
import { switchMap } from '../shell.js';
import { enterDeduce } from './deduce.js';
import { enterRegion, prepareRegionMap } from './region.js';
import { bindSelDisplay } from './region-settings.js';

export { prepareRegionMap as prepareZonesAndCiphersMap };

const buttons = document.querySelectorAll('[data-analysis-tool]');
const panels = { deduce: deduceView, region: selectView };
const supportsTool = {
  region: map => map.zones.length > 0,
  deduce: map => !!map.deduction,
  duo: map => !!(map.cipherCombinationsDuoHunters?.length && map.cipherAllDuoHunters?.length),
};

export function enterZonesAndCiphers(requestedTool = S.zonesAndCiphersTool) {
  const map = MAPS_DATA[S.currentMapId];
  const fallback = supportsTool.region(map) ? 'region' : 'deduce';
  const tool = supportsTool[requestedTool]?.(map) ? requestedTool : fallback;
  S.zonesAndCiphersTool = tool;
  for (const button of buttons) {
    const isDeduce = button.dataset.analysisTool === 'deduce';
    const active = button.dataset.analysisTool === tool;
    button.disabled = isDeduce && !supportsTool.deduce(map);
    if (button.disabled) button.title = translate('ui.zonesAndCiphers.deduce.unavailable');
    else button.removeAttribute('title');
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  for (const [name, panel] of Object.entries(panels)) {
    panel.classList.toggle('active', name === (tool === 'duo' ? 'deduce' : tool));
  }
  if (tool === 'region') enterRegion();
  else enterDeduce(tool === 'duo');
}

export function initZonesAndCiphers() {
  bindSelDisplay();
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const tool = button.dataset.analysisTool;
      const supports = supportsTool[tool];
      if (supports(MAPS_DATA[S.currentMapId])) {
        enterZonesAndCiphers(tool);
        return;
      }
      const next = MAPS_DATA.findIndex(supports);
      if (next !== -1) switchMap(next, tool);
    });
  }
}
