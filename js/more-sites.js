import { translate, translateEn } from './core/i18n.js';
import { DEFAULT_SITE, MORE_SITE_CATEGORIES } from './data/sites.js';

// 「更多网站」界面：按 js/data/sites.js 的配置渲染网站卡片。
// 卡片结构：3:4 截图 + 网站名 + 网站链接 + 来源/前往 两个按钮。
function buildSiteCard(site, index) {
  const preview = site?.img?.trim() || DEFAULT_SITE.img;
  const siteName = translate(site?.nameKey?.trim() || DEFAULT_SITE.nameKey);
  const siteUrl = site?.url?.trim() || DEFAULT_SITE.url;
  const sourceUrl = site?.source?.trim() || DEFAULT_SITE.source;
  const card = document.createElement('div');
  card.className = 'site-card';

  const imgWrap = document.createElement('div');
  imgWrap.className = 'site-card-img-wrap';
  const img = document.createElement('img');
  img.className = 'site-card-img';
  if (preview !== DEFAULT_SITE.img) {
    img.addEventListener('error', () => { img.src = DEFAULT_SITE.img; }, { once: true });
  }
  img.src = preview;
  img.alt = siteName;
  img.loading = 'lazy';
  img.draggable = false;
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

  card.append(imgWrap, name, url, actions);
  return card;
}

function buildCategory({ id, titleKey, noteKey, sites }) {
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
    grid.append(...sites.map(buildSiteCard));
    panel.append(grid);
  }
  return panel;
}

function buildCategoryButton(panel, { labelKey, titleKey }, header) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'tac-tool';
  button.setAttribute('aria-controls', panel.id);
  button.textContent = translate(labelKey?.trim() || titleKey);
  button.addEventListener('click', () => {
    const top = window.scrollY + panel.getBoundingClientRect().top - header.offsetHeight - 12;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    window.scrollTo({ top, behavior });
  });
  return button;
}

export function renderMoreSites() {
  const categories = document.getElementById('moreSitesCategories');
  const toolbar = document.getElementById('moreSitesTools');
  const header = document.getElementById('appHeader');
  if (!categories || !toolbar || !header) return;
  const panels = MORE_SITE_CATEGORIES.map(buildCategory);
  categories.replaceChildren(...panels);
  toolbar.replaceChildren(...MORE_SITE_CATEGORIES.map((category, index) =>
    buildCategoryButton(panels[index], category, header)));
}

renderMoreSites();
