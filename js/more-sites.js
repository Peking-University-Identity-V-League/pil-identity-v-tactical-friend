import { translate } from './core/i18n.js';
import { MORE_SITE_CATEGORIES } from './data/sites.js';

// 「更多网站」界面：按 js/data/sites.js 的配置渲染网站卡片。
// 卡片结构：3:4 截图 + 网站名 + 网站链接 + 来源/前往 两个按钮。
function buildSiteCard(site, index) {
  const card = document.createElement('div');
  card.className = 'site-card';

  const imgWrap = document.createElement('div');
  imgWrap.className = 'site-card-img-wrap';
  const img = document.createElement('img');
  img.className = 'site-card-img';
  img.src = site.img;
  img.alt = translate(site.nameKey);
  img.loading = 'lazy';
  img.draggable = false;
  imgWrap.appendChild(img);

  const number = document.createElement('span');
  number.className = 'site-card-number';
  number.textContent = String(index + 1);
  imgWrap.appendChild(number);

  if (site.recommend === true) {
    const badge = document.createElement('span');
    badge.className = 'site-card-recommendation';
    badge.textContent = translate('ui.moreSites.recommended');
    imgWrap.appendChild(badge);
  }

  const name = document.createElement('div');
  name.className = 'site-card-name';
  name.textContent = translate(site.nameKey);

  const url = document.createElement('a');
  url.className = 'site-card-url';
  url.href = site.url;
  url.target = '_blank';
  url.rel = 'noopener noreferrer';
  url.textContent = site.url.replace(/^https?:\/\//, '');

  const actions = document.createElement('div');
  actions.className = 'site-card-actions';
  const source = document.createElement('a');
  source.className = 'site-btn site-btn-source';
  source.href = site.source;
  source.target = '_blank';
  source.rel = 'noopener noreferrer';
  source.textContent = translate('ui.moreSites.source');
  const go = document.createElement('a');
  go.className = 'site-btn site-btn-go';
  go.href = site.url;
  go.target = '_blank';
  go.rel = 'noopener noreferrer';
  go.textContent = translate('ui.moreSites.go');
  go.title = `${go.textContent} ${site.url}`;
  actions.append(source, go);

  card.append(imgWrap, name, url, actions);
  return card;
}

function buildCategory({ id, titleKey, noteKey, sites }) {
  const panel = document.createElement('section');
  panel.className = 'more-sites-panel';
  panel.dataset.siteCategory = id;
  const title = document.createElement('h2');
  title.className = 'ded-sec-title';
  title.textContent = translate(titleKey);
  const note = document.createElement('p');
  note.className = 'more-sites-note';
  note.textContent = translate(noteKey);
  panel.append(title, note);
  if (sites.length) {
    const grid = document.createElement('div');
    grid.className = 'site-grid';
    grid.append(...sites.map(buildSiteCard));
    panel.append(grid);
  }
  return panel;
}

export function renderMoreSites() {
  const categories = document.getElementById('moreSitesCategories');
  if (!categories) return;
  categories.replaceChildren(...MORE_SITE_CATEGORIES.map(buildCategory));
}

renderMoreSites();
