import { test, expect, reloadMap, tab, tool, waitForSave } from './helpers.js';

test('the tactical settings control only the tactical map toolbar and persist', async ({ page }) => {
  const toolbar = page.locator('#tacticMapToolbar');
  await expect(toolbar).toBeVisible();
  await tool(page, 'display');
  const setting = page.getByRole('checkbox', { name: '显示地图顶栏' });
  await expect(setting).toBeChecked();
  await setting.uncheck();
  await expect(toolbar).toBeHidden();
  await expect(page.locator('#tacMapWrap')).toBeVisible();
  await waitForSave(page);

  for (const [name, id] of [['region', 'regionMapToolbar'], ['deduce', 'deduceMapToolbar']]) {
    await tab(page, name);
    await expect(page.locator('#' + id)).toBeVisible();
  }
  await reloadMap(page);
  await expect(toolbar).toBeHidden();
  await tool(page, 'display');
  await expect(setting).not.toBeChecked();
  await setting.check();
  await expect(toolbar).toBeVisible();
});

test('top toolbar buttons are visible in the sticky header', async ({ page }) => {
  const tools = page.locator('#tacTopTools .tac-tool');
  await expect(tools).toHaveCount(11);
  await expect(page.locator('#tacTopTools .tac-tool[data-tool="select"]')).toBeVisible();
  await expect(page.locator('#tacTopTools .tac-tool[data-tool="replay"]')).toBeVisible();
  await expect(page.locator('#tacTopTools #tacExportBtn')).toBeVisible();
  // 管理卡片仍是面板第一张卡片，可折叠展开
  const card = page.locator('#tacManageCard');
  await expect(card).toHaveJSProperty('open', true);
  await card.locator('summary').first().click();
  await expect(card).toHaveJSProperty('open', false);
  await card.locator('summary').first().click();
  await expect(card).toHaveJSProperty('open', true);
});

test('switching tools reopens the matching sub card', async ({ page }) => {
  await tool(page, 'roles');
  const rolesCard = page.locator('#tacRolesCard');
  await expect(rolesCard).toBeVisible();
  await rolesCard.locator('summary').click();
  await expect(rolesCard).toHaveJSProperty('open', false);
  await tool(page, 'select');
  await expect(page.locator('#tacManageCard')).toHaveJSProperty('open', true);
  await page.locator('#tacManageCard summary').click();
  await expect(page.locator('#tacManageCard')).toHaveJSProperty('open', false);
  await tool(page, 'measure');
  await expect(page.locator('#tacMeasureCard')).toHaveJSProperty('open', true);
  await tool(page, 'display');
  await expect(page.locator('#tacDisplayCard')).toHaveJSProperty('open', true);
});
