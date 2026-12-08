import { translate, translateEn } from './core/i18n.js';
import { showWechatSearchPrompt } from './core/toy-link-prompt.js';
import { getToyDestination } from './core/toy-navigation.js';
import { DEFAULT_SITE, MORE_SITE_CATEGORIES } from './data/sites.js';

const CATEGORY_STORAGE_KEY = 'pil-more-sites-category';
const FILTER_STORAGE_KEY = 'pil-more-sites-filter';
const CATEGORY_GAP = 12;
let lastCategory = null;
let selectedFilter = 'all';
let scrollTarget = null;
let categoryObserver;
try {
  lastCategory = localStorage.getItem(CATEGORY_STORAGE_KEY);
  const savedFilter = localStorage.getItem(FILTER_STORAGE_KEY);
  if (MORE_SITE_CATEGORIES.some(({ id }) => id === savedFilter)) selectedFilter = savedFilter;
} catch {}

function sourcePlatform(link) {
  if (getToyDestination(link)) return 'bilibili';
  if (/(^|\.)(douyin|tiktok)\.com$/.test(link.hostname)) return 'douyin';
  if (/(^|\.)(xhslink\.(com|cn)|xiaohongshu\.com)$/.test(link.hostname)) return 'xiaohongshu';
  if (link.hostname === 'mp.weixin.qq.com') return 'wechat';
  if (/(^|\.)x\.com$/.test(link.hostname)) return 'x';
  return null;
}

function sourceIcon(platform) {
  if (platform === 'wechat' || platform === 'x') {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.innerHTML = platform === 'wechat'
      ? '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M14.8 8.1C14 5.2 11.6 3.5 8.5 3.5c-3.9 0-7 2.7-7 6 0 1.7.8 3.2 2.1 4.3L3 16l2.8-1.3c.9.4 1.8.5 2.7.5"/><path d="M22.5 14.5c0 1.5-.7 2.9-1.9 3.8l.5 2.2-2.5-1.2c-.7.2-1.5.4-2.3.4-3.4 0-6.2-2.3-6.2-5.2s2.8-5.2 6.2-5.2 6.2 2.4 6.2 5.2Z"/></g><g fill="currentColor"><circle cx="6.1" cy="8.8" r="1"/><circle cx="10.4" cy="8.8" r="1"/><circle cx="14.5" cy="14" r="1"/><circle cx="18.3" cy="14" r="1"/></g>'
      : '<path fill="currentColor" d="M18.9 2H22l-6.8 7.8L23.2 22H17l-4.9-7.4L5.6 22H2.5l7.9-9L2.7 2H9l4.5 6.8L18.9 2Zm-1.1 18h1.7L8 3.9H6.2L17.8 20Z"/>';
    return icon;
  }
  if (platform === 'xiaohongshu') {
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('fill', 'none');
    icon.setAttribute('stroke', 'currentColor');
    icon.setAttribute('stroke-width', '1.8');
    icon.setAttribute('stroke-linejoin', 'round');
    icon.innerHTML = '<path d="M4 4h5a3 3 0 0 1 3 3v13a4 4 0 0 0-3-2H4zM20 4h-5a3 3 0 0 0-3 3v13a4 4 0 0 1 3-2h5z"/>';
    return icon;
  }
  const tutorial = platform === 'bilibili' ? '#dedLawBtn' : '#dedLawBtnDouyin';
  return document.querySelector(`${tutorial} svg`).cloneNode(true);
}

function makeSiteAction(className, value, wechat) {
  const action = document.createElement(wechat ? 'button' : 'a');
  action.className = className;
  if (wechat) {
    action.type = 'button';
    action.disabled = !value;
    action.setAttribute('aria-haspopup', 'dialog');
    action.addEventListener('click', () => showWechatSearchPrompt(value));
  } else {
    action.href = value;
    action.target = '_blank';
    action.rel = 'noopener noreferrer';
  }
  return action;
}

// 「更多网站」界面：按 js/data/sites.js 的配置渲染网站卡片。
function buildSiteCard(site, index, categoryId, assets) {
  const stem = Number.isSafeInteger(site?.id) && site.id > 0 ? `site_${categoryId}_${site.id}` : null;
  const nameKey = stem ? `ui.moreSites.${stem}.name` : DEFAULT_SITE.nameKey;
  const siteName = translate(nameKey, {}, DEFAULT_SITE.nameKey);
  const wechatUrl = site?.flag_wechat?.url === true;
  const wechatSource = site?.flag_wechat?.source === true;
  const siteUrl = site?.url?.trim() || (wechatUrl ? '' : DEFAULT_SITE.url);
  const sourceUrl = site?.source?.trim() || (wechatSource ? '' : DEFAULT_SITE.source);
  const card = document.createElement('div');
  card.className = 'site-card';

  const imgWrap = document.createElement('div');
  imgWrap.className = 'site-card-img-wrap';
  const img = document.createElement('img');
  img.className = 'site-card-img';
  const previews = stem ? ['webp', 'jpg', 'png'].map(ext => `assets/sites/${stem}.${ext}`) : [];
  previews.push(DEFAULT_SITE.img);
  const nextPreview = () => {
    const path = previews.shift();
    if (path) img.src = assets[path] ?? path;
    else img.removeEventListener('error', nextPreview);
  };
  img.alt = siteName;
  img.loading = 'lazy';
  img.draggable = false;
  img.addEventListener('error', nextPreview);
  nextPreview();
  imgWrap.appendChild(img);

  const number = document.createElement('span');
  number.className = 'site-card-number';
  number.textContent = String(index + 1);
  imgWrap.appendChild(number);

  if (site?.recommend === true) {
    const badge = document.createElement('span');
    badge.className = 'site-card-recommendation';
    badge.textContent = translate('ui.moreSites.recommended');
    imgWrap.appendChild(badge);
  }

  const name = document.createElement('div');
  name.className = 'site-card-name';
  name.textContent = siteName;

  const url = makeSiteAction('site-card-url', siteUrl, wechatUrl);
  url.textContent = wechatUrl ? siteUrl : siteUrl.replace(/^https?:\/\//, '');

  const date = document.createElement('div');
  date.className = 'site-card-date';
  date.textContent = translate('ui.moreSites.releaseDate', { date: site?.time?.trim() || DEFAULT_SITE.time });

  const actions = document.createElement('div');
  actions.className = 'site-card-actions';
  const source = makeSiteAction('site-btn site-btn-source', sourceUrl, wechatSource);
  const platform = wechatSource ? 'wechat' : sourcePlatform(source);
  if (platform) {
    const blackSource = platform === 'douyin' || platform === 'x';
    source.classList.add(blackSource ? 'douyin-btn' : `site-btn-source-${platform}`);
    const icon = sourceIcon(platform);
    icon.setAttribute('aria-hidden', 'true');
    source.appendChild(icon);
  }
  const sourceLabel = document.createElement('span');
  sourceLabel.textContent = translate('ui.moreSites.source');
  source.appendChild(sourceLabel);
  const go = makeSiteAction('site-btn site-btn-go', siteUrl, wechatUrl);
  go.textContent = translate('ui.moreSites.go');
  go.title = `${go.textContent} ${siteUrl}`;
  actions.append(source, go);

  card.append(imgWrap, name, url, date, actions);
  return card;
}

function buildCategory({ id, group, titleKey, noteKey, sites }, assets) {
  const panel = document.createElement('section');
  panel.className = 'ded-card more-sites-panel';
  panel.id = `more-sites-${id}`;
  panel.dataset.siteCategory = id;
  panel.dataset.siteGroup = String(group);
  const title = document.createElement('h2');
  title.className = 'ded-sec-title';
  const localizedTitle = document.createElement('span');
  localizedTitle.className = 'ded-sec-zh';
  localizedTitle.textContent = translate(titleKey);
  const englishTitle = document.createElement('span');
  englishTitle.className = 'ded-sec-en';
  englishTitle.textContent = translateEn(titleKey);
  title.append(localizedTitle, englishTitle);
  const note = document.createElement('p');
  note.className = 'more-sites-note';
  note.textContent = translate(noteKey?.trim() || 'ui.moreSites.note');
  panel.append(title, note);
  if (sites.length) {
    const grid = document.createElement('div');
    grid.className = 'site-grid';
    grid.append(...sites.map((site, index) => buildSiteCard(site, index, id, assets)));
    panel.append(grid);
  }
  return panel;
}

function layoutCategories(categories) {
  if (selectedFilter !== 'all' || !(categories.offsetWidth > 0)) return;
  const styles = getComputedStyle(categories);
  if (styles.getPropertyValue('--more-sites-columns').trim() !== '2') return;

  // The next card takes the earliest available position in reading order.
  const gap = parseFloat(styles.rowGap);
  const width = parseFloat(styles.width);
  const panels = Array.from(categories.children);
  const panelHeights = panels.map(panel => parseFloat(getComputedStyle(panel).height));
  const columnHeights = [0, 0];
  panels.forEach((panel, index) => {
    const column = columnHeights[0] <= columnHeights[1] ? 0 : 1;
    panel.style.setProperty('--more-sites-top', `${columnHeights[column]}px`);
    panel.style.setProperty('--more-sites-left', `${column * (width + gap) / 2}px`);
    columnHeights[column] += panelHeights[index] + gap;
  });
  categories.style.setProperty('--more-sites-height', `${Math.max(0, Math.max(...columnHeights) - gap)}px`);
}

function categoryScrollTop(panel, header) {
  const top = window.scrollY + panel.getBoundingClientRect().top - header.getBoundingClientRect().height - CATEGORY_GAP;
  const end = document.scrollingElement.scrollHeight - window.innerHeight;
  return Math.max(0, Math.min(top, end));
}

function saveCategory(category) {
  if (category === lastCategory) return;
  lastCategory = category;
  try { localStorage.setItem(CATEGORY_STORAGE_KEY, category); } catch {}
}

function scrollToCategory(panel, header, behavior) {
  scrollTarget = panel;
  saveCategory(panel.dataset.siteCategory);
  window.scrollTo({ top: categoryScrollTop(panel, header), behavior });
}

export function rememberMoreSitesPosition() {
  if (selectedFilter !== 'all') return;
  if (!document.getElementById('moreSitesView')?.classList.contains('active')) return;
  const panels = document.getElementById('moreSitesCategories')?.children;
  const header = document.getElementById('appHeader');
  if (!panels?.length || !header) return;
  // Side-by-side cards can share a scroll destination. Keep the explicitly chosen one.
  if (scrollTarget?.isConnected && Math.abs(window.scrollY - categoryScrollTop(scrollTarget, header)) <= 1) {
    saveCategory(scrollTarget.dataset.siteCategory);
    return;
  }

  let current = panels[0];
  const cutoff = header.getBoundingClientRect().height + CATEGORY_GAP + 1;
  let closestTop = -Infinity;
  for (const panel of panels) {
    const top = panel.getBoundingClientRect().top;
    if (top <= cutoff && (top > closestTop || (top === closestTop && panel.dataset.siteCategory === lastCategory))) {
      current = panel;
      closestTop = top;
    }
  }
  const scrollEnd = document.scrollingElement.scrollHeight - window.innerHeight;
  if (scrollEnd > 0 && window.scrollY >= scrollEnd - 1) current = panels[panels.length - 1];

  saveCategory(current.dataset.siteCategory);
}

export function restoreMoreSitesPosition() {
  if (selectedFilter !== 'all') return;
  const categories = document.getElementById('moreSitesCategories');
  if (categories) layoutCategories(categories);
  if (!lastCategory) return;
  const panel = document.getElementById(`more-sites-${lastCategory}`);
  const header = document.getElementById('appHeader');
  if (panel && header) scrollToCategory(panel, header, 'instant');
}

function applyFilter(categories, toolbar) {
  categories.classList.toggle('is-filtered', selectedFilter !== 'all');
  for (const panel of Array.from(categories.children)) {
    panel.hidden = selectedFilter !== 'all' && panel.dataset.siteCategory !== selectedFilter;
  }
  for (const button of Array.from(toolbar.children)) {
    const active = button.dataset.siteFilter === selectedFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function buildCategoryButton(id, labelKey, controls, categories, toolbar) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tac-tool';
  button.dataset.siteFilter = id;
  button.setAttribute('aria-controls', controls);
  button.textContent = translate(labelKey);
  button.addEventListener('click', () => {
    if (id === selectedFilter) return;
    rememberMoreSitesPosition();
    selectedFilter = id;
    try { localStorage.setItem(FILTER_STORAGE_KEY, id); } catch {}
    applyFilter(categories, toolbar);
    if (id === 'all') restoreMoreSitesPosition();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  });
  return button;
}

export function renderMoreSites() {
  const categories = document.getElementById('moreSitesCategories');
  const toolbar = document.getElementById('moreSitesTools');
  const header = document.getElementById('appHeader');
  if (!categories || !toolbar || !header) return;
  const assetManifest = document.getElementById('pil-assets')?.textContent;
  const assets = typeof assetManifest === 'string' && assetManifest.trim() ? JSON.parse(assetManifest) : {};
  const orderedCategories = [...MORE_SITE_CATEGORIES].sort((a, b) => a.group - b.group);
  const panels = orderedCategories.map(category => buildCategory(category, assets));
  categories.replaceChildren(...panels);
  categoryObserver?.disconnect();
  categoryObserver = new ResizeObserver(() => layoutCategories(categories));
  categoryObserver.observe(categories);
  for (const panel of panels) categoryObserver.observe(panel);
  toolbar.replaceChildren(
    buildCategoryButton('all', 'ui.moreSites.all', categories.id, categories, toolbar),
    ...orderedCategories.map(({ id, labelKey, titleKey }, index) =>
      buildCategoryButton(id, labelKey?.trim() || titleKey, panels[index].id, categories, toolbar)),
  );
  applyFilter(categories, toolbar);
  layoutCategories(categories);
}

renderMoreSites();
window.addEventListener('scroll', rememberMoreSitesPosition, { passive: true });
window.addEventListener('pagehide', rememberMoreSitesPosition);
