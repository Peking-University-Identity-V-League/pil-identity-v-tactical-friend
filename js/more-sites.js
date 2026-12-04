import { translate, translateEn } from './core/i18n.js';
import { DEFAULT_SITE, MORE_SITE_CATEGORIES } from './data/sites.js';

const CATEGORY_STORAGE_KEY = 'pil-more-sites-category';
const CATEGORY_GAP = 12;
let lastCategory = null;
let scrollTarget = null;
let categoryObserver;
try { lastCategory = localStorage.getItem(CATEGORY_STORAGE_KEY); } catch {}

// 「更多网站」界面：按 js/data/sites.js 的配置渲染网站卡片。
function buildSiteCard(site, index, categoryId, assets) {
  const stem = Number.isSafeInteger(site?.id) && site.id > 0 ? `site_${categoryId}_${site.id}` : null;
  const nameKey = stem ? `ui.moreSites.${stem}.name` : DEFAULT_SITE.nameKey;
  const siteName = translate(nameKey, {}, DEFAULT_SITE.nameKey);
  const siteUrl = site?.url?.trim() || DEFAULT_SITE.url;
  const sourceUrl = site?.source?.trim() || DEFAULT_SITE.source;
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

  const url = document.createElement('a');
  url.className = 'site-card-url';
  url.href = siteUrl;
  url.target = '_blank';
  url.rel = 'noopener noreferrer';
  url.textContent = siteUrl.replace(/^https?:\/\//, '');

  const date = document.createElement('div');
  date.className = 'site-card-date';
  date.textContent = translate('ui.moreSites.releaseDate', { date: site?.time?.trim() || DEFAULT_SITE.time });

  const actions = document.createElement('div');
  actions.className = 'site-card-actions';
  const source = document.createElement('a');
  source.className = 'site-btn site-btn-source';
  source.href = sourceUrl;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = translate('ui.moreSites.source');
  const go = document.createElement('a');
  go.className = 'site-btn site-btn-go';
  go.href = siteUrl;
  go.target = '_blank';
  go.rel = 'noopener noreferrer';
  go.textContent = translate('ui.moreSites.go');
  go.title = `${go.textContent} ${siteUrl}`;
  actions.append(source, go);

  card.append(imgWrap, name, url, date, actions);
  return card;
}

function buildCategory({ id, titleKey, noteKey, sites }, assets) {
  const panel = document.createElement('section');
  panel.className = 'ded-card more-sites-panel';
  panel.id = `more-sites-${id}`;
  panel.dataset.siteCategory = id;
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
  if (!(categories.offsetWidth > 0)) return;
  const styles = getComputedStyle(categories);
  if (styles.getPropertyValue('--more-sites-columns').trim() !== '2') return;

  // Keep DOM and keyboard order, while placing each panel below the shorter column.
  const gap = parseFloat(styles.rowGap);
  const width = categories.getBoundingClientRect().width;
  const panels = Array.from(categories.children);
  const panelHeights = panels.map(panel => panel.getBoundingClientRect().height);
  const heights = [0, 0];
  panels.forEach((panel, index) => {
    const column = heights[0] <= heights[1] ? 0 : 1;
    panel.style.setProperty('--more-sites-top', `${heights[column]}px`);
    panel.style.setProperty('--more-sites-left', `${column * (width + gap) / 2}px`);
    heights[column] += panelHeights[index] + gap;
  });
  categories.style.setProperty('--more-sites-height', `${Math.max(0, Math.max(...heights) - gap)}px`);
}

function categoryScrollTop(panel, header) {
  const top = window.scrollY + panel.getBoundingClientRect().top - header.offsetHeight - CATEGORY_GAP;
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
  const cutoff = header.offsetHeight + CATEGORY_GAP + 1;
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
  const categories = document.getElementById('moreSitesCategories');
  if (categories) layoutCategories(categories);
  if (!lastCategory) return;
  const panel = document.getElementById(`more-sites-${lastCategory}`);
  const header = document.getElementById('appHeader');
  if (panel && header) scrollToCategory(panel, header, 'instant');
}

function buildCategoryButton(panel, { labelKey, titleKey }, header) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tac-tool';
  button.setAttribute('aria-controls', panel.id);
  button.textContent = translate(labelKey?.trim() || titleKey);
  button.addEventListener('click', () => {
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    scrollToCategory(panel, header, behavior);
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
  const panels = MORE_SITE_CATEGORIES.map(category => buildCategory(category, assets));
  categories.replaceChildren(...panels);
  categoryObserver?.disconnect();
  categoryObserver = new ResizeObserver(() => layoutCategories(categories));
  categoryObserver.observe(categories);
  for (const panel of panels) categoryObserver.observe(panel);
  layoutCategories(categories);
  toolbar.replaceChildren(...MORE_SITE_CATEGORIES.map((category, index) =>
    buildCategoryButton(panels[index], category, header)));
}

renderMoreSites();
window.addEventListener('scroll', rememberMoreSitesPosition, { passive: true });
window.addEventListener('pagehide', rememberMoreSitesPosition);
