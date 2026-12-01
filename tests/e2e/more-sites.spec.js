import { test, expect, tab } from './helpers.js';

test('more sites tab renders one card per site with source and go links', async ({ page }) => {
  await tab(page, 'moreSites');
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('#tacticView')).toBeHidden();
  await expect(page.locator('#cipherAnalysisView')).toBeHidden();

  const cards = page.locator('#moreSitesGrid .site-card');
  await expect(cards).toHaveCount(8);

  const first = cards.first();
  await expect(first.locator('.site-card-img')).toHaveAttribute('src', /assets\/sites\/site1\.webp$/);
  await expect(first.locator('.site-card-name')).toHaveText('作业君的小工具（强烈推荐）');
  await expect(first.locator('.site-card-url')).toHaveText('website.homeworkkun.top');
  await expect(first.locator('.site-btn-source')).toHaveAttribute('href', /website\.homeworkkun\.top\/WIKI/);
  await expect(first.locator('.site-btn-go')).toHaveAttribute('href', 'https://website.homeworkkun.top');

  // 每张卡片都有 来源 / 前往 两个外链按钮
  for (const cls of ['.site-btn-source', '.site-btn-go']) {
    const links = cards.locator(cls);
    expect(await links.count()).toBe(8);
    for (let i = 0; i < 8; i++) {
      await expect(links.nth(i)).toHaveAttribute('href', /^https:\/\//);
      await expect(links.nth(i)).toHaveAttribute('target', '_blank');
    }
  }

  // 切走再切回，页签状态正常
  await tab(page, 'tactic');
  await expect(page.locator('#moreSitesView')).toBeHidden();
  await tab(page, 'moreSites');
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('.tab-btn[data-tab="moreSites"]')).toHaveClass(/active/);
});
