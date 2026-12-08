import { deduceView, selectView } from '../core/dom.js';
import { translate } from '../core/i18n.js';
import { S } from '../core/state.js';
import { MAPS_DATA } from '../data/maps.js';
import { enterDeduce } from './deduce.js';
import { enterRegion, prepareRegionMap } from './region.js';
import { bindSelDisplay } from './region-settings.js';

export { prepareRegionMap as prepareZonesAndCiphersMap };

const buttons = document.querySelectorAll('[data-analysis-tool]');
const panels = { deduce: deduceView, region: selectView };

export function enterZonesAndCiphers(requestedTool = S.zonesAndCiphersTool) {
  const hasDeduction = !!MAPS_DATA[S.currentMapId]?.deduction;
  const tool = requestedTool === 'region' || !hasDeduction ? 'region' : 'deduce';
  S.zonesAndCiphersTool = tool;
  for (const button of buttons) {
    const isDeduce = button.dataset.analysisTool === 'deduce';
    const active = button.dataset.analysisTool === tool;
    button.disabled = isDeduce && !hasDeduction;
    if (button.disabled) button.title = translate('ui.zonesAndCiphers.deduce.unavailable');
    else button.removeAttribute('title');
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
  for (const [name, panel] of Object.entries(panels)) {
    panel.classList.toggle('active', name === tool);
  }
  if (tool === 'deduce') enterDeduce();
  else enterRegion();
}

export function initZonesAndCiphers() {
  bindSelDisplay();
  for (const button of buttons) {
    button.addEventListener('click', () => enterZonesAndCiphers(button.dataset.analysisTool));
  }
}
