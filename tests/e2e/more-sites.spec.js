import { test, expect, tab } from './helpers.js';

test('more sites groups the ten sites into four categories with six desktop columns', async ({ page }) => {
  await tab(page, 'moreSites');
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('#tacticView')).toBeHidden();
  await expect(page.locator('#cipherAnalysisView')).toBeHidden();

  const categories = page.locator('#moreSitesCategories .more-sites-panel');
  await expect(categories.getByRole('heading')).toHaveText(['北京大学第五人格赛事出品', '对局型', '娱乐型', '加页手记']);
  const pil = categories.filter({ has: page.getByRole('heading', { name: '北京大学第五人格赛事出品' }) });
  await expect(pil.locator('.more-sites-note')).toHaveText('北京大学第五人格赛事（PIL）出品的网站');
  await expect(pil.locator('.site-card')).toHaveCount(2);
  await expect(pil.locator('.site-btn-go').nth(0)).toHaveAttribute('href', 'https://pkuidv.com');
  await expect(pil.locator('.site-btn-go').nth(1)).toHaveAttribute('href', 'https://pkuidv.com/lottery');
  await expect(pil.locator('.site-btn-source').nth(1)).toHaveAttribute('href', 'https://space.bilibili.com/449052844');
  for (const image of await pil.locator('img').all()) {
    expect(await image.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
  }
  await expect(page.locator('[data-site-category="entertainment"] .site-card, [data-site-category="notes"] .site-card')).toHaveCount(0);

  const matchGrid = page.locator('[data-site-category="match"] .site-grid');
  const cards = matchGrid.locator('.site-card');
  await expect(cards).toHaveCount(8);
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(6);

  const first = cards.first();
  await expect(first.locator('.site-card-img')).toHaveAttribute('src', /assets\/sites\/site1\.webp$/);
  await expect(first.locator('.site-card-name')).toHaveText('作业君的小工具（强烈推荐）');
  await expect(first.locator('.site-card-url')).toHaveText('website.homeworkkun.top');
  await expect(first.locator('.site-btn-source')).toHaveAttribute('href', /website\.homeworkkun\.top\/WIKI/);
  await expect(first.locator('.site-btn-go')).toHaveAttribute('href', 'https://website.homeworkkun.top');

  // 每张卡片都有 来源 / 前往 两个外链按钮
  for (const cls of ['.site-btn-source', '.site-btn-go']) {
    const links = categories.locator(cls);
    await expect(links).toHaveCount(10);
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('href', /^https:\/\//);
      await expect(link).toHaveAttribute('target', '_blank');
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
