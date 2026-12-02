import { readFileSync } from 'node:fs';
import { test, expect, tab } from './helpers.js';
import { DEFAULT_SITE, MORE_SITE_CATEGORIES } from '../../js/data/sites.js';

const labels = JSON.parse(readFileSync(new URL('../../locales/zh-CN.json', import.meta.url), 'utf8'));

test('more sites highlights its tab and groups sites into six desktop columns', async ({ page }) => {
  const tacticTab = page.locator('.tab-btn[data-tab="tactic"]');
  const activeBackground = await tacticTab.evaluate(button => getComputedStyle(button).backgroundImage);
  expect(activeBackground).not.toBe('none');
  await tab(page, 'moreSites');
  await expect(page.locator('.tab-btn[data-tab="moreSites"]')).toHaveCSS('background-image', activeBackground);
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('#tacticView')).toBeHidden();
  await expect(page.locator('#cipherAnalysisView')).toBeHidden();

  const categories = page.locator('#moreSitesCategories .more-sites-panel');
  const titles = MORE_SITE_CATEGORIES.map(({ titleKey }) => labels[titleKey]);
  await expect(categories.locator('h2 .ded-sec-zh')).toHaveText(titles);
  const toolbar = page.locator('#appHeader .header-right > #moreSitesTools:has(+ #themeToggle)');
  await expect(toolbar.locator('button')).toHaveText(MORE_SITE_CATEGORIES.map(({ labelKey, titleKey }) => labels[labelKey || titleKey]));
  await expect(toolbar.locator('[aria-controls="more-sites-pil"]')).toHaveText('PIL');
  await expect(toolbar.locator('[aria-controls="more-sites-banpick"]')).toHaveText('禁选');
  const pil = page.locator('[data-site-category="pil"]');
  await expect(pil.locator('.more-sites-note')).toHaveText('北京大学第五人格赛事（PIL）出品的网站');
  await expect(page.locator('[data-site-category="data"] .more-sites-note')).toHaveText(labels['ui.moreSites.note']);
  await expect(page.locator('[data-site-category="banpick"] .more-sites-note')).toHaveText(labels['ui.moreSites.category.banpick.note']);
  await expect(pil.locator('.site-btn-go[href="https://pkuidv.com"]')).toHaveCount(1);
  await expect(pil.locator('.site-btn-go[href="https://pkuidv.com/lottery"]')).toHaveCount(1);
  const previews = await categories.locator('.site-card-img').evaluateAll(images => Promise.all(images.map(async img => {
    img.loading = 'eager';
    await img.decode();
    return { src: img.getAttribute('src'), width: img.naturalWidth };
  })));
  expect(previews.map(({ src }) => src)).toEqual(MORE_SITE_CATEGORIES.flatMap(({ sites }) => sites.map(site => site.img)));
  expect(previews.every(({ src, width }) => src.endsWith('.webp') && width > 0)).toBe(true);
  for (const { id, sites } of MORE_SITE_CATEGORIES) {
    const group = page.locator(`[data-site-category="${id}"]`);
    await expect(group.locator('.site-card')).toHaveCount(sites.length);
    if (sites.length) await expect(group.locator('.site-card-number')).toHaveText(sites.map((_, i) => String(i + 1)));
    await expect(group.locator('.site-card-recommendation')).toHaveCount(sites.filter(site => site.recommend === true).length);
  }

  const matchGrid = page.locator('[data-site-category="match"] .site-grid');
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(6);

  await expect(categories.locator('summary')).toHaveCount(0);
  await expect(pil.locator('.site-grid')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toolbar.locator('[aria-controls="more-sites-match"]').click();
  await expect.poll(() => page.locator('#more-sites-match').evaluate(panel =>
    Math.round(panel.getBoundingClientRect().top - document.getElementById('appHeader').getBoundingClientRect().bottom)
  )).toBe(12);

  const first = page.locator('[data-site-category="data"] .site-card').first();
  const firstDataSite = MORE_SITE_CATEGORIES.find(({ id }) => id === 'data').sites[0];
  await expect(first.locator('.site-card-img')).toHaveAttribute('src', firstDataSite.img);
  await expect(first.locator('.site-card-name')).toHaveText('作业君的小工具');
  await expect(first.locator('.site-card-recommendation')).toHaveText('推荐');
  await expect(first.locator('.site-card-number')).toHaveCSS('background-color', 'rgb(255, 211, 79)');
  await expect(first.locator('.site-card-number')).toHaveCSS('width', '32px');
  await expect(first.locator('.site-card-recommendation')).toHaveCSS('background-color', 'rgb(255, 211, 79)');
  expect(await first.locator('.site-card-recommendation').evaluate(badge =>
    getComputedStyle(badge, '::before').backgroundColor)).toBe('rgb(203, 25, 47)');
  await expect(first.locator('.site-card-recommendation')).toHaveCSS('clip-path', /^polygon\(/);
  await expect(first.locator('.site-card-url')).toHaveText('website.homeworkkun.top');
  await expect(first.locator('.site-btn-source')).toHaveAttribute('href', firstDataSite.source);
  await expect(first.locator('.site-btn-go')).toHaveAttribute('href', 'https://website.homeworkkun.top');
  await expect(first.locator('.site-btn-go')).toHaveAttribute('title', '前往 https://website.homeworkkun.top');

  // 每张卡片都有 来源 / 前往 两个外链按钮
  const configuredSites = MORE_SITE_CATEGORIES.flatMap(({ sites }) => sites);
  for (const [cls, key] of [['.site-btn-source', 'source'], ['.site-btn-go', 'url']]) {
    const links = categories.locator(cls);
    await expect(links).toHaveCount(configuredSites.length);
    for (const [index, site] of configuredSites.entries()) {
      await expect(links.nth(index)).toHaveAttribute('href', site[key]);
      await expect(links.nth(index)).toHaveAttribute('target', '_blank');
    }
  }

  // 切走再切回，页签状态正常
  await tab(page, 'tactic');
  await expect(page.locator('#moreSitesView')).toBeHidden();
  await expect(toolbar).toBeHidden();
  await tab(page, 'moreSites');
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('.tab-btn[data-tab="moreSites"]')).toHaveClass(/active/);
  await page.setViewportSize({ width: 600, height: 900 });
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(2);
});

test('more sites falls back for missing fields and images that fail to load', async ({ page }) => {
  await page.route('**/assets/sites/missing-preview.webp', route => route.fulfill({ status: 404 }));
  await tab(page, 'moreSites');
  await page.evaluate(async () => {
    const { MORE_SITE_CATEGORIES } = await import('/js/data/sites.js');
    const { renderMoreSites } = await import('/js/more-sites.js');
    MORE_SITE_CATEGORIES[0].sites.push(
      { img: '', url: ' ', source: null },
      { img: 'assets/sites/missing-preview.webp', nameKey: 'ui.moreSites.site_pil1.name', url: 'https://pkuidv.com' },
    );
    renderMoreSites();
  });
  const cards = page.locator('[data-site-category="pil"] .site-card');
  const empty = cards.nth(-2);
  const brokenPreview = cards.last();
  await expect(empty.locator('.site-card-name')).toHaveText('未命名网站');
  await expect(empty.locator('.site-btn-go')).toHaveAttribute('href', DEFAULT_SITE.url);
  await expect(empty.locator('.site-btn-source')).toHaveAttribute('href', DEFAULT_SITE.source);
  await expect(brokenPreview.locator('.site-card-name')).toHaveText(labels['ui.moreSites.site_pil1.name']);
  await expect(brokenPreview.locator('.site-btn-go')).toHaveAttribute('href', 'https://pkuidv.com');
  for (const card of [empty, brokenPreview]) {
    const preview = card.locator('.site-card-img');
    await preview.evaluate(img => { img.loading = 'eager'; });
    await expect(preview).toHaveAttribute('src', DEFAULT_SITE.img);
    expect(await preview.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
  }
});
