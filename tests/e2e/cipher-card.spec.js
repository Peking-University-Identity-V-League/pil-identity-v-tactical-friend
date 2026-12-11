import { test, expect, tool } from './helpers.js';

// 密码机卡片：进度设置、图标切换、与显示设置共享行的双向同步
test('cipher card progress & shared row sync', async ({ page }) => {
  await tool(page, 'select');
  const card = page.locator('#tacCipherCard');
  await expect(card).toBeVisible();

  // 首行共享状态与显示设置一致
  await expect(page.locator('#tacCipherCardText')).toHaveText(await page.locator('#tacDispCipherText').textContent());
  await expect(page.locator('#tacCipherCardShow')).toBeChecked();

  // 列表行数等于当前组密码机数量
  const rows = card.locator('#tacCipherList .tac-cipher-row');
  const cipherCount = await page.locator('#tacMapWrap img.tac-cipher').count();
  await expect(rows).toHaveCount(cipherCount);

  // 开启第 1 台进度：滑条启用，地图出现百分比数字
  const first = rows.nth(0);
  const enable = first.locator('input[type="checkbox"]');
  const slider = first.locator('.tac-cipher-row-slider');
  await expect(slider).toBeDisabled();
  await enable.check();
  await expect(slider).toBeEnabled();
  await expect(first.locator('.tac-cipher-row-val')).toHaveText('0%');
  await expect(page.locator('.tac-cipher-pct')).toHaveCount(1);

  // 拖到 50%：图标仍为默认图标（仅 100% 才换图标）
  await slider.fill('50');
  await expect(first.locator('.tac-cipher-row-val')).toHaveText('50%');
  const mapIcons = page.locator('#tacMapWrap img.tac-cipher');
  const srcs = await mapIcons.evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  expect(srcs.every((s) => !s.includes('470e117e'))).toBe(true);
  await expect(page.locator('.tac-cipher-pct')).toHaveText('50%');

  // 拖到 100%：图标换成完成图标
  await slider.fill('100');
  const srcs2 = await mapIcons.evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  expect(srcs2.filter((s) => s.includes('470e117efe38e8ff949c47249932ec73262863779'))).toHaveLength(1);

  // 取消勾选：百分比数字消失，图标恢复默认
  await enable.uncheck();
  await expect(page.locator('.tac-cipher-pct')).toHaveCount(0);
  const srcs3 = await mapIcons.evaluateAll((els) => els.map((e) => e.getAttribute('src')));
  expect(srcs3.every((s) => !s.includes('470e117e'))).toBe(true);

  // 双向同步：显示设置里取消显示密码机 → 卡片勾选同步取消
  await tool(page, 'display');
  await page.locator('#tacShowCiphers').uncheck();
  await tool(page, 'select');
  await expect(page.locator('#tacCipherCardShow')).not.toBeChecked();
  await expect(page.locator('#tacMapWrap img.tac-cipher')).toHaveCount(0);
  // 卡片里重新勾选 → 显示设置同步
  await page.locator('#tacCipherCardShow').check();
  await expect(page.locator('#tacShowCiphers')).toBeChecked();
  await expect(page.locator('#tacMapWrap img.tac-cipher')).toHaveCount(cipherCount);

  // 卡片切组 → 显示设置文本同步
  const initialGroupText = await page.locator('#tacDispCipherText').textContent();
  await page.locator('#tacCipherCardNext').click();
  const groupText = await page.locator('#tacDispCipherText').textContent();
  expect(groupText).not.toBe(initialGroupText);
  await expect(page.locator('#tacCipherCardText')).toHaveText(groupText);
  await expect(rows).toHaveCount(cipherCount);

  // 图标大小共享：卡片滑条改动 → 显示设置滑条同步
  await page.locator('#tacCipherCardSize').fill('9');
  await expect(page.locator('#tacCipherSize')).toHaveValue('9');
  await expect(page.locator('#tacCipherCardSizeDef')).not.toBeChecked();
});

test('door progress is per door and shares display controls', async ({ page }) => {
  await tool(page, 'select');
  const card = page.locator('#tacCipherCard');
  await expect(card.locator('.ded-sec-zh')).toContainText('进度');
  const rows = card.locator('#tacDoorList .tac-cipher-row');
  const icons = page.locator('#tacMapWrap .tac-door');
  await expect(rows).toHaveCount(await icons.count());
  const first = rows.first();
  const enable = first.getByRole('checkbox');
  const slider = first.getByRole('slider');
  const labels = page.locator('#tacMapWrap .tac-door-pct');
  await expect(slider).toBeDisabled();
  await enable.check();
  await slider.fill('65');
  await expect(slider).toHaveCSS('accent-color', 'rgb(245, 158, 11)');
  await expect(first.locator('.tac-cipher-row-val')).toHaveCSS('color', 'rgb(245, 158, 11)');
  await expect(labels).toHaveText(['65%']);
  const originalTop = await labels.first().evaluate(el => el.style.top);
  await page.locator('#tacDoorCardLock').check();
  await expect(page.locator('#tacDoorLock')).toBeChecked();
  expect(await labels.first().evaluate(el => el.style.top)).not.toBe(originalTop);
  await page.locator('#tacDoorCardSize').fill('9');
  await expect(page.locator('#tacDoorSize')).toHaveValue('9');
  await tool(page, 'display');
  await page.locator('#tacDoorSizeDef').check();
  await expect(page.locator('#tacDoorCardSize')).toHaveValue('6');
  await page.locator('#tacShowDoors').uncheck();
  await expect(page.locator('#tacDoorCardShow')).not.toBeChecked();
  await expect(labels).toHaveCount(0);
  await tool(page, 'select');
  await page.locator('#tacDoorCardShow').check();
  await expect(page.locator('#tacShowDoors')).toBeChecked();
  await expect(labels).toHaveText(['65%']);
  await enable.uncheck();
  await expect(labels).toHaveCount(0);
});

test('door progress moves above a door at the map edge', async ({ page }) => {
  await tool(page, 'select');
  const label = page.locator('#tacMapWrap .tac-door-pct');
  const moveFirstDoor = y => page.evaluate(async fraction => {
    const { MAPS_DATA } = await import('/js/data/maps.js');
    const { S } = await import('/js/core/state.js');
    const { renderTacLandmarks } = await import('/js/tactic/board.js');
    const map = MAPS_DATA[S.currentMapId];
    map.escapeDoors[0].location = [map.mapSize[0] / 2, map.mapSize[1] * fraction];
    renderTacLandmarks();
  }, y);
  await moveFirstDoor(1);
  await page.locator('#tacDoorList .tac-cipher-row').first().getByRole('checkbox').check();
  await expect(label).toHaveClass(/\bis-above\b/);
  expect(await label.evaluate(el => {
    const number = el.getBoundingClientRect();
    const door = el.previousElementSibling.getBoundingClientRect();
    const map = el.closest('#tacMapWrap').getBoundingClientRect();
    return number.bottom < (door.top + door.bottom) / 2 && number.top >= map.top && number.bottom <= map.bottom;
  })).toBe(true);
  await moveFirstDoor(0.5);
  await expect(label).not.toHaveClass(/\bis-above\b/);
});
