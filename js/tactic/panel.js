import {
  showToast,
  tacCarryCard,
  tacCipherCard,
  tacDisplayCard,
  tacDrawCard,
  tacItemSection,
  tacManageCard,
  tacMapTitle,
  tacMapTitleEn,
  tacMeasureCard,
  tacPathCard,
  tacRolesCard,
  tacRolesEl,
  tacRolesHunterEl,
  tacRolesOtherEl,
  tacTextCard,
  tacticView,
  tacTimelineEl,
  tacUndoBtn,
  tacWidthVal,
} from '../core/dom.js';
import { bindPortraitScrollbar } from '../core/horizontal-scrollbar.js';
import { translate } from '../core/i18n.js';
import { isExternalMap3dEntry, MAP_SCENES, measurementEndpoints, resolveMap3dTarget } from '../core/map-handoff.js';
import { promptExternalNavigation } from '../core/toy-navigation.js';
import { flushSave, tacBoard, tacSave } from '../core/persist.js';
import { S } from '../core/state.js';
import { MAPS_DATA } from '../data/maps.js';
import { TAC_ROLES } from '../data/roles.js';
import { buildTacCarryCard, syncTacCarryChairRow, tacCarryDisarm } from './analysis-carry.js';
import { buildTacPathCard, renderTacPathPoints, repaintHospitalPath, tacPathDisarm } from './analysis-path.js';
import { setTacAnimArmed, tacAnimStop, tacTimelineStop } from './animation.js';
import {
  renderTacArrows,
  renderTacBoard,
  renderTacFloorMarkers,
  syncTacImage,
  tacSetPanMode,
  tacUpdateTouchAction,
  tacZoomState,
} from './board.js';
import {
  renderTacTextList,
  setTacDrawing,
  setTacTextPlacing,
  tacArrowWidth,
  updateTacTextUi,
} from './drawing.js';
import { renderTacManage } from './manage.js';
import { resetMapFloor } from './map-floors.js';
import {
  setTacChainRoute,
  setTacMeasureHover,
  setTacMeasurePending,
  setTacSelMeasure,
  tacChainRoute,
  tacMeasurePending,
  tacSelMeasure,
  updateTacMeasureInfo,
} from './measure.js';
import { buildTacItems, setTacItemRole, tacItemRole } from './roles-items.js';
import { bindReplay, syncReplayView } from './replay.js';
import {
  setTacPlaceItem,
  setTacPlaceRole,
  tacPlaceItem,
  tacPlaceRole,
  tacSelected,
  tacSelectedItem,
  tacUndoStack,
} from './selection.js';

let tacTool = 'select';

function updateTacPanel() {
  const board = tacBoard();
  renderTacManage();
  const selTok = tacSelected != null
    ? board.tokens.find((t) => t.tid === tacSelected) : null;
  const selRole = selTok ? selTok.role : null;
  [tacRolesEl, tacRolesHunterEl, tacRolesOtherEl].forEach((box) =>
    box.querySelectorAll('.tac-role').forEach((btn) => {
      const role = btn.dataset.role;
      btn.classList.toggle('placed', board.tokens.some((t) => t.role === role));
      btn.classList.toggle('armed', tacPlaceRole === role);
      btn.classList.toggle('selected', selRole === role);
    }));
  tacticView.classList.toggle('tac-placing', !!(tacPlaceRole || tacPlaceItem));


  const selItem = tacSelectedItem !== null ? board.items[tacSelectedItem] : null;
  const activeRole = tacPlaceRole || selRole
    || (tacPlaceItem && tacPlaceItem.role)
    || (selItem && selItem.role);
  const activeDef = activeRole ? TAC_ROLES[activeRole] : null;
  const showItems = !!(activeDef && activeDef.items && activeDef.items.length);
  tacItemSection.style.display = showItems ? '' : 'none';
  if (showItems) {

    const activeBtn =
      tacRolesEl.querySelector(`.tac-role[data-role="${activeRole}"]`)
      || tacRolesHunterEl.querySelector(`.tac-role[data-role="${activeRole}"]`)
      || tacRolesOtherEl.querySelector(`.tac-role[data-role="${activeRole}"]`);

    if (activeBtn && (tacItemRole !== activeRole
        || activeBtn.nextSibling !== tacItemSection))
      buildTacItems(activeRole, activeBtn);

    if (tacPlaceItem && tacPlaceItem.role !== activeRole) setTacPlaceItem(null);
    document.querySelectorAll('.tac-item').forEach((btn) => {
      btn.classList.toggle('armed',
        !!tacPlaceItem && tacPlaceItem.kind === btn.dataset.kind);
    });
  } else {
    setTacPlaceItem(null);
    setTacItemRole(null);

    tacItemSection.style.display = 'none';
    document.querySelectorAll('.tac-item-section').forEach((s) => {
      if (s !== tacItemSection) s.remove();
    });
  }



  renderTacTextList();
  tacWidthVal.textContent = tacArrowWidth;
  tacUndoBtn.disabled = tacTool === 'replay' || tacUndoStack.length === 0;
  updateTacMeasureInfo();
}

function enterTactic(requestedTool) {
  tacMapTitle.textContent = MAPS_DATA[S.currentMapId].mapName;
  tacMapTitleEn.textContent = MAPS_DATA[S.currentMapId].mapNameEn;
  for (const button of document.querySelectorAll('[data-map-3d]')) {
    button.disabled = button.hidden = !MAP_SCENES[S.currentMapId];
  }
  tacAnimStop(true);
  tacTimelineStop(true);
  setTacMeasurePending(null);
  setTacMeasureHover(null);
  setTacChainRoute(null);
  setTacSelMeasure(null);
  syncTacImage();
  if (requestedTool && requestedTool !== tacTool && Array.from(document.querySelectorAll('#tacTopTools [data-tool]'))
    .some((button) => button.dataset.tool === requestedTool)) {
    setTacTool(requestedTool);
  }
  renderTacBoard();
  syncReplayView(tacTool === 'replay');
}

function syncTacSubCards() {
  syncReplayView(tacTool === 'replay');
  tacTimelineEl.hidden = tacTool !== 'anim';
  // 「删除」与「撤销」一样是即时动作，不影响下方卡片
  if (tacTool === 'delete') return;
  tacManageCard.style.display = (tacTool === 'select' || tacTool === 'anim') ? '' : 'none';
  if (tacCipherCard) tacCipherCard.style.display = tacTool === 'select' ? '' : 'none';
  tacRolesCard.style.display = tacTool === 'roles' ? '' : 'none';
  tacDrawCard.style.display = tacTool === 'draw' ? '' : 'none';
  tacTextCard.style.display = tacTool === 'draw' ? '' : 'none';
  tacMeasureCard.style.display = tacTool === 'measure' ? '' : 'none';
  if (tacCarryCard) {
    tacCarryCard.style.display = tacTool === 'deduce' ? '' : 'none';
    if (tacTool === 'deduce') syncTacCarryChairRow();
  }
  if (tacPathCard) tacPathCard.style.display = tacTool === 'deduce' ? '' : 'none';
  tacDisplayCard.style.display = tacTool === 'display' ? '' : 'none';
  if (tacTool === 'select' || tacTool === 'anim') {
    tacManageCard.open = true;
    if (tacTool === 'select' && tacCipherCard) tacCipherCard.open = true;
  }
  if (tacTool === 'roles') tacRolesCard.open = true;
  if (tacTool === 'draw') { tacDrawCard.open = true; tacTextCard.open = true; }
  if (tacTool === 'measure') tacMeasureCard.open = true;
  if (tacTool === 'deduce' && tacCarryCard) tacCarryCard.open = true;
  if (tacTool === 'display') tacDisplayCard.open = true;
}

function setTacTool(tool) {
  tacAnimStop(true);
  tacTimelineStop(true);
  setTacAnimArmed(tool === 'anim');
  tacTool = tool;
  if (!['select', 'measure', 'deduce', 'delete', 'display'].includes(tool) && resetMapFloor()) {
    renderTacFloorMarkers();
  }
  tacUpdateTouchAction();
  setTacPlaceRole(null);
  setTacPlaceItem(null);
  setTacDrawing(null);
  setTacMeasurePending(null);
  setTacMeasureHover(null);
  setTacTextPlacing(false);
  updateTacTextUi();
  setTacChainRoute(null);
  setTacSelMeasure(null);
  if (tool !== 'deduce') { tacCarryDisarm(); tacPathDisarm(); }
  document.querySelectorAll('.tac-tool[data-tool]').forEach((b) =>
    b.classList.toggle('active', b.dataset.tool === tool));
  tacticView.classList.toggle('tac-mode-draw', tool === 'draw');
  tacticView.classList.toggle('tac-mode-delete', tool === 'delete');
  tacticView.classList.toggle('tac-mode-measure', tool === 'measure');
  tacticView.classList.toggle('tac-mode-anim', tool === 'anim');
  if (tacZoomState.pan) tacSetPanMode(false);
  syncTacSubCards();
  renderTacArrows();
  renderTacPathPoints();
  repaintHospitalPath();
  updateTacPanel();
}

export function initializeAnalysisCards() {
  buildTacCarryCard();

  buildTacPathCard();
}

function bindSettingsScrollbars() {
  // 兼容旧内核：不用 :is()（Chrome < 88 的 querySelectorAll 会抛 SyntaxError），
  // 改为等价的逗号分隔选择器。
  const rows = document.querySelectorAll(
    '#tacCipherCard .tac-manage-entry, #tacCarryCard .tac-manage-entry, #tacDisplayCard .tac-manage-entry');
  for (const row of rows) {
    if (!row.querySelector('.tac-display-row')) continue;
    const scrollbar = bindPortraitScrollbar(row, translate('ui.tac.settings.horizontalScroll'));
    if (!scrollbar) continue;
    row.classList.add('tac-settings-scroller');
    scrollbar.classList.add('tac-settings-scrollbar');
  }
}

function bindTimelineFooter() {
  const timelines = [...document.querySelectorAll('#tacticView > .tac-timeline')];
  if (!timelines.length) return;
  const sync = () => {
    const visible = tacticView.classList.contains('active') && timelines.some(timeline => !timeline.hidden);
    document.body.classList.toggle('tac-timeline-visible', visible);
  };
  const observer = new MutationObserver(sync);
  observer.observe(tacticView, { attributeFilter: ['class'] });
  for (const timeline of timelines) observer.observe(timeline, { attributeFilter: ['hidden'] });
  sync();
}

export function bindToolbar() {
  bindSettingsScrollbars();
  bindTimelineFooter();
  bindReplay(() => {
    setTacTool('select');
    renderTacBoard();
  });
  document.querySelectorAll('.tac-tool[data-tool]').forEach((btn) =>
    btn.addEventListener('click', () => setTacTool(btn.dataset.tool)));
  syncTacSubCards();
  document.getElementById('tacTopTools').inert = false;
}

export function bindMap3dNavigation() {
  for (const button of document.querySelectorAll('[data-map-3d]')) {
    button.addEventListener('click', async () => {
      try {
        const map = MAPS_DATA[S.currentMapId];
        if (!MAP_SCENES[map.mapId]) return;
        const endpoints = measurementEndpoints(tacBoard().measures, {
          selectedIndex: tacSelMeasure?.idx, pending: tacMeasurePending, activeChain: tacChainRoute,
        });
        const target = await resolveMap3dTarget({
          mapId: S.currentMapId, image: map.mapImage, size: map.mapSize,
          pathname: location.pathname, origin: location.origin, ...endpoints,
        });
        tacSave();
        flushSave();
        // Off-origin deployments (e.g. the bilibili toy) cannot host the 3D assets:
        // open the official 3D page in a new window; closing it returns to the 2D board.
        // B站 App 会拦截站外跳转，改为复制链接提示。
        const external = isExternalMap3dEntry(target);
        if (external && !promptExternalNavigation(target)) window.open(target, '_blank', 'noopener');
        else if (!external) window.location.assign(target);
      } catch {
        showToast(translate('ui.map3d.error'));
      }
    });
  }
}

export {
  enterTactic,
  setTacTool,
  syncTacSubCards,
  tacTool,
  updateTacPanel,
};
