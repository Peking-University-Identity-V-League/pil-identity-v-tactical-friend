import './core/polyfills.js';
import { changeLocale, getActiveLocale, initializeI18n, SUPPORTED_LOCALE_LIST, translate } from './core/i18n.js';
import { homeView, tacticView } from './core/dom.js';
import { bindPortraitScrollbar } from './core/horizontal-scrollbar.js';
import { S } from './core/state.js';
import { initToyNavigation } from './core/toy-navigation.js';
import { getSupportedToySdk } from './core/toy-sdk.js';
import { initUpdatesUI } from './updates-ui.js';

const RESUME_VIEW_KEY = 'identityV.resumeView';

const LOCALE_DISPLAY_NAMES = {
  'zh-CN': '简体中文',
  'en-US': 'English',
  'vi-VN': 'Tiếng Việt',
};

function localeDisplayName(locale) {
  return LOCALE_DISPLAY_NAMES[locale] || locale;
}

async function startApplication() {
  bindViewportLayout();
  initToyNavigation();
  await initializeI18n();
  initThemeToggle();
  initUpdatesUI();
  await import('./main.js');
  for (const toolbar of document.querySelectorAll('#tabBar, #tacTopTools, #zonesAndCiphersTools, #moreSitesTools')) {
    bindPortraitScrollbar(toolbar, translate('ui.toolbar.horizontalScroll'));
  }

  const requestedMap = new URLSearchParams(window.location.search).get('map');
  if (/^[0-8]$/.test(requestedMap || '')) {
    const { enterMap } = await import('./shell.js');
    enterMap(Number(requestedMap));
    const clean = new URL(window.location.href);
    clean.searchParams.delete('map');
    history.replaceState(history.state, '', clean);
  } else {
    // 切换语言触发的整页刷新：恢复地图、标签页和工具栏选择
    let resume = null;
    try {
      resume = JSON.parse(sessionStorage.getItem(RESUME_VIEW_KEY) || 'null');
      sessionStorage.removeItem(RESUME_VIEW_KEY);
    } catch { /* sessionStorage 不可用时静默跳过 */ }
    const { MAPS_DATA } = await import('./data/maps.js');
    if (resume && Number.isInteger(resume.map) && resume.map >= 0 && resume.map < MAPS_DATA.length) {
      const { enterMap, switchTab } = await import('./shell.js');
      if (['region', 'deduce', 'duo'].includes(resume.analysisTool)) {
        S.zonesAndCiphersTool = resume.analysisTool;
      }
      enterMap(resume.map, resume.tacticTool);
      if (resume.tab === 'zonesAndCiphers' || resume.tab === 'cipherAnalysis') switchTab('zonesAndCiphers');
      else if (resume.tab === 'deduce' || resume.tab === 'region') switchTab('zonesAndCiphers', resume.tab);
      else if (resume.tab === 'moreSites') switchTab('moreSites');
    }
  }

  const langBtn = document.getElementById('footerLangBtn');
  const langMenu = document.getElementById('footerLangMenu');
  if (!langBtn || !langMenu) return;

  const langCurrent = document.getElementById('footerLangCurrent');
  if (langCurrent) langCurrent.textContent = localeDisplayName(getActiveLocale());

  const renderLangMenu = () => {
    const current = getActiveLocale();
    langMenu.textContent = '';
    SUPPORTED_LOCALE_LIST.forEach((locale) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'footer-lang-option'
        + (locale === current ? ' active' : '');
      option.textContent = localeDisplayName(locale);
      option.setAttribute('role', 'menuitem');
      option.addEventListener('click', () => {
        if (locale !== current) {
          if (!homeView.classList.contains('active')) {
            try {
              const tacticTool = document.querySelector('#tacTopTools .active[data-tool]')?.dataset.tool;
              sessionStorage.setItem(RESUME_VIEW_KEY, JSON.stringify({
                map: S.currentMapId,
                tab: S.currentTab,
                analysisTool: S.zonesAndCiphersTool,
                tacticTool,
              }));
            } catch { /* sessionStorage 不可用时放弃恢复 */ }
          }
          changeLocale(locale);
        }
        else closeMenu();
      });
      langMenu.appendChild(option);
    });
  };

  const closeMenu = () => {
    langMenu.hidden = true;
    langBtn.setAttribute('aria-expanded', 'false');
  };

  langBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (langMenu.hidden) {
      renderLangMenu();
      langMenu.hidden = false;
      langBtn.setAttribute('aria-expanded', 'true');
    } else {
      closeMenu();
    }
  });

  document.addEventListener('click', (event) => {
    if (langMenu.hidden || langBtn.contains(event.target) || langMenu.contains(event.target)) return;
    closeMenu();
  }, { capture: true });
}

// 深浅主题切换：localStorage 优先，默认暗色
const THEME_KEY = 'pil-theme';
function initThemeToggle() {
  const btn = document.getElementById('themeToggle');
  if (!btn) return;
  const root = document.documentElement;
  const header = btn.parentElement;
  const footer = document.querySelector('.footer-lang');
  const portrait = window.matchMedia('(orientation: portrait) and (max-width: 768px)');
  const apply = (theme) => {
    root.dataset.theme = theme;
    const toDark = theme !== 'dark';
    btn.textContent = toDark ? '☀️' : '🌙';
    btn.title = translate(toDark ? 'ui.theme.toDark' : 'ui.theme.toLight');
    btn.setAttribute('aria-label', btn.title);
  };
  const moveButton = () => {
    (portrait.matches ? footer : header).appendChild(btn);
  };
  portrait.addEventListener('change', moveButton);
  moveButton();
  apply(root.dataset.theme === 'light' ? 'light' : 'dark');
  btn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* 忽略隐私模式 */ }
    apply(next);
  });
}

function bindViewportLayout() {
  const supportsZoom = globalThis.CSS?.supports('zoom', '0.5');
  const orientation = window.matchMedia('(orientation: landscape)');
  const landscape = window.matchMedia('(orientation: landscape) and (max-height: 500px) and (pointer: coarse)');
  const root = document.documentElement;
  const container = document.querySelector('.main-container');
  const workspace = tacticView.querySelector('.tac-workspace');
  const grid = workspace.querySelector('.content-grid');
  const desktopWidth = 1440;
  let toyState;
  root.style.setProperty('--landscape-desktop-width', `${desktopWidth}px`);
  // 用变换缩放交互区，使触点和地图边界都使用视口坐标；外层按缩放后的高度占位。
  const fitHeight = () => {
    if (tacticView.classList.contains('tac-scaled')) {
      workspace.style.setProperty('--tac-workspace-height', `${grid.getBoundingClientRect().height}px`);
    }
  };
  const fit = () => {
    const direction = orientation.matches ? 'landscape' : 'portrait';
    const state = !toyState?.orientation || toyState.orientation === direction ? toyState : null;
    for (const [side, property] of [['top', '--toy-safe-t'], ['left', '--safe-l'], ['right', '--safe-r'], ['bottom', '--safe-b']]) {
      const inset = state?.safeArea?.[side];
      if (Number.isFinite(inset) && inset >= 0) {
        root.style.setProperty(property, `${inset}px`);
      } else {
        root.style.removeProperty(property);
      }
    }
    const style = getComputedStyle(container);
    const toyWidth = state?.viewport?.width;
    const viewportWidth = Number.isFinite(toyWidth) && toyWidth > 0
      ? Math.min(container.clientWidth, toyWidth) : container.clientWidth;
    const width = viewportWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const scaled = Boolean(supportsZoom && landscape.matches && width > 0 && width < desktopWidth);
    if (scaled) root.style.setProperty('--landscape-scale', String(Math.floor(width / desktopWidth * 10000) / 10000));
    root.classList.toggle('mobile-landscape-scaled', scaled);
    tacticView.classList.toggle('tac-scaled', scaled);
    fitHeight();
  };
  new ResizeObserver(fit).observe(container);
  new ResizeObserver(fitHeight).observe(grid);
  landscape.addEventListener('change', fit);
  orientation.addEventListener('change', fit);
  fit();

  bindToyContainerState((state) => {
    toyState = state;
    fit();
  });
}

function bindToyContainerState(update) {
  let receivedChange = false;
  void getSupportedToySdk('getContainerState').then(async (sdk) => {
    if (!sdk) return;
    try {
      const state = await sdk.getContainerState();
      if (!receivedChange) update(state);
    } catch {
      // 容器状态也可由 onContainerChange 的首次通知提供。
    }
  });
  void getSupportedToySdk('onContainerChange').then((sdk) => {
    if (!sdk) return;
    try {
      sdk.onContainerChange((state) => {
        receivedChange = true;
        update(state);
      });
    } catch {
      // 保留已取得的容器状态。
    }
  });
}

// 软键盘遮挡：iOS 键盘不压缩布局窗口，靠 visualViewport 把焦点输入框滚回可视区
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', () => {
    const ae = document.activeElement;
    if (ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName)) {
      ae.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  });
}

startApplication().catch((error) => {
  console.error('Application initialization failed.', error);
});
