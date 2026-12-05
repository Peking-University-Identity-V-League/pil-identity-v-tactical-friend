import { test, expect, tab, switchMap, read } from './helpers.js';

test('cipher analysis keeps its selected tool, shares the cipher group and handles maps without deduction', async ({ page }) => {
  await expect(page.locator('#tabBar .tab-btn')).toHaveCount(3);
  const toolbar = page.locator('#appHeader .header-right > #cipherAnalysisTools:has(~ #themeToggle)');
  await expect(toolbar).toBeHidden();
  await tab(page, 'cipherAnalysis');
  await expect(toolbar).toBeVisible();
  await expect(toolbar.locator('[data-analysis-tool]')).toHaveCount(2);
  await expect(page.locator('#tacTopTools')).toBeHidden();
  await expect(page.locator('#deduceView')).toBeVisible();
  await expect(page.locator('#selectView')).toBeHidden();

  await tab(page, 'region');
  await expect(page.locator('#mapCanvas')).toBeVisible();
  await page.locator('#nextCipher').click();
  const cipher = (await read(page)).cipher;
  await tab(page, 'tactic');
  await expect(toolbar).toBeHidden();
  await expect(page.locator('#tacTopTools')).toBeVisible();
  expect((await read(page)).cipher).toBe(cipher);
  await tab(page, 'cipherAnalysis');
  await expect(page.locator('#selectView')).toBeVisible();

  await tab(page, 'deduce');
  await page.evaluate(async () => {
    const { MAPS_DATA } = await import('/js/data/maps.js');
    MAPS_DATA[1].deduction = null;
  });
  await switchMap(page, 1);
  await expect(page.locator('#cipherAnalysisView')).toBeVisible();
  await expect(page.locator('#selectView')).toBeVisible();
  await expect(page.locator('#deduceView')).toBeHidden();
  await expect(page.locator('[data-analysis-tool="deduce"]')).toBeDisabled();
});

test('language changes restore the current map and cipher analysis tool', async ({ page }) => {
  await tab(page, 'region');
  await switchMap(page, 1);
  await page.locator('#footerLangBtn').click();
  await page.getByRole('menuitem', { name: 'Tiếng Việt' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi-VN');
  await expect(page.locator('.tab-btn[data-tab="cipherAnalysis"]')).toHaveText('Phân tích máy mã hóa');
  await expect(page.locator('[data-analysis-tool="region"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#selectView')).toBeVisible();
  expect((await read(page)).map).toBe(1);
});

test('clicking a layout group previews its cipher distribution', async ({ page }) => {
  await tab(page, 'deduce');
  const toolbar = page.locator('#dedToolbar');
  const basis = page.locator('#dedBasisCard');
  const layouts = page.locator('#dedLayoutsCard');
  const rules = page.locator('#dedRulesCard');
  await expect(basis).toBeVisible();
  await expect(layouts).toBeHidden();
  await expect(rules).toBeHidden();
  await toolbar.getByRole('button', { name: '规律速查' }).click();
  await expect(page.locator('#dedLawBtn')).toBeVisible();
  await expect(basis).toBeHidden();
  await toolbar.getByRole('button', { name: '全部布局' }).click();
  await expect(layouts).toBeVisible();
  await expect(rules).toBeHidden();
  const info = await page.evaluate(async () => {
    const { S } = await import('/js/core/state.js');
    const { MAPS_DATA } = await import('/js/data/maps.js');
    const ded = MAPS_DATA[S.currentMapId].deduction;
    const nonLocked = ded.ciphers.filter((c) => !c.locked).length;
    const groupNonLocked = ded.configs[1].filter((id) => !ded.ciphers[id].locked).length;
    return { nonLocked, groupNonLocked };
  });

  // children: [0] = 全部布局 reset item, [1] = 第1组, [2] = 第2组
  await page.locator('#dedLayouts .ded-layout-btn').nth(2).click();
  await expect(page.locator('#dedConclusion')).toHaveText('第 2 组密码机');
  await expect(page.locator('.ded-marker.inf-yes')).toHaveCount(info.groupNonLocked);
  await expect(page.locator('.ded-marker.inf-no')).toHaveCount(info.nonLocked - info.groupNonLocked);

  // clicking the active group again toggles the preview off
  await page.locator('#dedLayouts .ded-layout-btn').nth(2).click();
  await expect(page.locator('#dedConclusion')).not.toHaveText('第 2 组密码机');
  await expect(page.locator('.ded-marker.inf-yes')).toHaveCount(0);

  // the 全部布局 row resets to the normal deduction view
  await page.locator('#dedLayouts .ded-layout-btn').nth(2).click();
  await expect(page.locator('#dedConclusion')).toHaveText('第 2 组密码机');
  await page.locator('#dedLayouts .ded-layout-all').click();
  await expect(page.locator('#dedConclusion')).not.toHaveText('第 2 组密码机');
  await expect(page.locator('.ded-marker.inf-yes')).toHaveCount(0);
});
