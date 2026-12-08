
import { backHomeBtn, zonesAndCiphersView, homeView, moreSitesView, pageSubtitle, pageTitle, showToast, tabBar, tacticView } from './core/dom.js';
import { restoreRegionSel, saveRegionSel, tacPersisted } from './core/persist.js';
import { S } from './core/state.js';
import { MAPS_DATA } from './data/maps.js';
import { enterZonesAndCiphers, prepareZonesAndCiphersMap } from './zones-and-ciphers/index.js';
import { enterTactic, tacResetTransient } from './core/tactic-loader.js';
import { rememberMoreSitesPosition, restoreMoreSitesPosition } from './more-sites.js';


import { translate, translateEn } from './core/i18n.js';

export const TAB_TITLES = {
  tactic: [translate("ui.tac.title"), translateEn("ui.tac.title")],
  zonesAndCiphers: [translate('ui.zonesAndCiphers.title'), translateEn('ui.zonesAndCiphers.title')],
  moreSites: [translate('ui.moreSites.title'), translateEn('ui.moreSites.title')],
};

export const HOME_TITLE = [translate("ui.title"), translateEn("ui.title")];

let mapPrepared = false;

export function showView(view) {
  rememberMoreSitesPosition();
  [homeView, tacticView, zonesAndCiphersView, moreSitesView]
    .forEach((v) => v.classList.toggle('active', v === view))
  window.scrollTo({ top: 0, behavior: 'instant' })
}


export function switchTab(tab, tool) {
  if (tab !== 'tactic' && tab !== 'zonesAndCiphers' && tab !== 'moreSites') return;
  const needsMap = !mapPrepared;
  if (needsMap) {
    const cachedMap = tacPersisted?.map;
    selectMap(Number.isInteger(cachedMap) && MAPS_DATA[cachedMap] ? cachedMap : 0);
  }
  backHomeBtn.style.display = 'flex';
  tabBar.style.display = 'flex';
  S.currentTab = tab;
  showView(tab === 'zonesAndCiphers' ? zonesAndCiphersView
    : tab === 'moreSites' ? moreSitesView : tacticView);
  if (tab === 'zonesAndCiphers') enterZonesAndCiphers(tool);
  else if (tab === 'tactic') enterTactic(tool);
  updateTabUi();
  if (tab === 'moreSites') restoreMoreSitesPosition();
  else if (needsMap) saveRegionSel();
}

function selectMap(mapId) {
  S.currentMapId = mapId;
  S.currentCipherIndex = 0;
  prepareZonesAndCiphersMap(mapId);
  restoreRegionSel(mapId);
  mapPrepared = true;
}

export function enterMap(mapId, tacticTool) {
  if (!MAPS_DATA[mapId]) return;
  selectMap(mapId);
  tacResetTransient();
  switchTab('tactic', tacticTool);
  saveRegionSel();
}

export function backToHome() {
  showView(homeView);
  backHomeBtn.style.display = 'none';
  tabBar.style.display = 'none';
  S.currentTab = null;
  updateTabUi();
}

backHomeBtn.addEventListener('click', backToHome);

export function updateTabUi() {
  tabBar.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === S.currentTab);
  });
  const tabsVisible = tabBar.style.display !== 'none';
  document.body.classList.toggle('has-tabs', tabsVisible);
  document.body.classList.toggle('tab-tactic', tabsVisible && S.currentTab === 'tactic');
  document.body.classList.toggle('tab-zones-and-ciphers', tabsVisible && S.currentTab === 'zonesAndCiphers');
  document.body.classList.toggle('tab-more-sites', tabsVisible && S.currentTab === 'moreSites');
  const [zh, en] = tabsVisible ? TAB_TITLES[S.currentTab] : HOME_TITLE;
  pageTitle.textContent = zh;
  pageSubtitle.textContent = en;
}

tabBar.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});
homeView.querySelectorAll('[data-home-tab]').forEach((button) => {
  button.addEventListener('click', () => {
    const tab = button.dataset.homeTab;
    switchTab(tab, tab === 'zonesAndCiphers' ? 'region' : undefined);
  });
});


export const mapSwitchMenu = document.createElement('div')

mapSwitchMenu.className = 'map-switch-menu'

document.body.appendChild(mapSwitchMenu)

export let mapSwitchAnchor = null

export function closeMapSwitch() {
  mapSwitchMenu.classList.remove('open')
  if (mapSwitchAnchor) mapSwitchAnchor.classList.remove('open')
  mapSwitchAnchor = null
}

export function toggleMapSwitch(anchor) {
  if (mapSwitchMenu.classList.contains('open') && mapSwitchAnchor === anchor) {
    closeMapSwitch()
    return
  }
  closeMapSwitch()
  mapSwitchAnchor = anchor
  anchor.classList.add('open')
  mapSwitchMenu.innerHTML = ''
  MAPS_DATA.forEach((map, idx) => {
    const item = document.createElement('button')
    item.type = 'button'
    item.className = 'map-switch-item' + (idx === S.currentMapId ? ' current' : '')
    item.innerHTML = `<span class="msi-zh">${map.mapName}</span>`
      + `<span class="msi-en">${map.mapNameEn}</span>`
    item.addEventListener('click', () => {
      closeMapSwitch()
      switchMap(idx)
    })
    mapSwitchMenu.appendChild(item)
  })
  const r = anchor.getBoundingClientRect()
  const menuW = Math.min(260, window.innerWidth - 24)
  
  mapSwitchMenu.style.visibility = 'hidden'
  mapSwitchMenu.classList.add('open')
  const menuH = Math.min(mapSwitchMenu.scrollHeight + 12,
    window.innerHeight - 24)
  const top = Math.max(12,
    Math.min(r.bottom + 8, window.innerHeight - 12 - menuH))
  mapSwitchMenu.style.top = `${top}px`
  mapSwitchMenu.style.left =
    `${Math.max(12, Math.min(r.left, window.innerWidth - menuW - 12))}px`
  mapSwitchMenu.style.visibility = ''
}


export function switchMap(mapId) {
  if (mapId === S.currentMapId || !MAPS_DATA[mapId]) return
  selectMap(mapId)
  
  tacResetTransient(); 
  
  if (S.currentTab === 'zonesAndCiphers') enterZonesAndCiphers()
  else if (S.currentTab === 'tactic') enterTactic()
  updateTabUi()
  saveRegionSel() 
  showToast(translate("ui.nav.map.note", { name: MAPS_DATA[mapId].mapName }))
}


document.querySelectorAll('.map-title-group').forEach((el) => {
  el.classList.add('map-switch-trigger')
  el.setAttribute('title', translate("ui.nav.map.button.message"))
  const caret = document.createElement('span')
  caret.className = 'map-switch-caret'
  caret.textContent = '▾'
  el.appendChild(caret)
  el.addEventListener('click', (e) => {
    e.stopPropagation()
    toggleMapSwitch(el)
  })
})


document.addEventListener('click', (e) => {
  if (!mapSwitchMenu.classList.contains('open')) return
  if (e.target.closest('.map-switch-menu') || e.target.closest('.map-title-group')) return
  closeMapSwitch()
})

window.addEventListener('scroll', closeMapSwitch, true)

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMapSwitch()
})
