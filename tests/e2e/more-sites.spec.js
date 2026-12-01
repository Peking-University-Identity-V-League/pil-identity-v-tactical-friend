import { readFileSync } from 'node:fs';
import { test, expect, tab } from './helpers.js';
import { MORE_SITE_CATEGORIES } from '../../js/data/sites.js';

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
  await expect(categories.locator('summary .ded-sec-zh')).toHaveText(MORE_SITE_CATEGORIES.map(({ titleKey }) => labels[titleKey]));
  const pil = page.locator('[data-site-category="pil"]');
  await expect(pil.locator('.more-sites-note')).toHaveText('北京大学第五人格赛事（PIL）出品的网站');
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
  const cards = matchGrid.locator('.site-card');
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(6);

  await expect(pil).toHaveJSProperty('open', true);
  await pil.locator('summary').click();
  await expect(pil).toHaveJSProperty('open', false);
  await expect(pil.locator('.more-sites-note')).toBeHidden();
  await expect(pil.locator('.site-grid')).toBeHidden();
  await expect(matchGrid).toBeVisible();
  await pil.locator('summary').click();
  await expect(pil.locator('.site-grid')).toBeVisible();

  const first = cards.first();
  const firstMatchSite = MORE_SITE_CATEGORIES.find(({ id }) => id === 'match').sites[0];
  await expect(first.locator('.site-card-img')).toHaveAttribute('src', firstMatchSite.img);
  await expect(first.locator('.site-card-name')).toHaveText('作业君的小工具');
  await expect(first.locator('.site-card-recommendation')).toHaveText('推荐');
  await expect(first.locator('.site-card-url')).toHaveText('website.homeworkkun.top');
  await expect(first.locator('.site-btn-source')).toHaveAttribute('href', firstMatchSite.source);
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
  await tab(page, 'moreSites');
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('.tab-btn[data-tab="moreSites"]')).toHaveClass(/active/);
  await page.setViewportSize({ width: 600, height: 900 });
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(2);
});
