import { translate } from './core/i18n.js';
import { MORE_SITES } from './data/sites.js';

// 「更多网站」界面：按 js/data/sites.js 的配置渲染网站卡片。
// 卡片结构：3:4 截图 + 网站名 + 网站链接 + 来源/前往 两个按钮。
function buildSiteCard(site) {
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
  go.title = translate(site.msgKey);
  go.textContent = translate('ui.moreSites.go');
  actions.append(source, go);

  card.append(imgWrap, name, url, actions);
  return card;
}

export function renderMoreSites() {
  const grid = document.getElementById('moreSitesGrid');
  if (!grid) return;
  grid.replaceChildren(...MORE_SITES.map(buildSiteCard));
}

renderMoreSites();
