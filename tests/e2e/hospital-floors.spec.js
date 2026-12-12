import { test, expect, clickPoint, read, switchMap, tool } from './helpers.js';

const clickMap = (page, x, z) => clickPoint(page, x / 644, z / 604);
const floor = page => page.locator('#tacHospitalFloors');
const stairs = page => page.locator('#tacHospitalStairs button');
const showEntrances = page => page.getByRole('checkbox', { name: '显示楼层入口' });
const pick = async (page, name, x, z) => {
  await page.locator('#tacPathPick' + name).click();
  await clickMap(page, x, z);
};

test('all tactical maps offer basements and only supported maps offer a second floor', async ({ page }) => {
  const secondFloorMaps = new Set([1, 3, 4, 5, 6, 7, 8]);
  const footprint = page.locator('#tacHospitalFootprint');
  for (let map = 0; map <= 8; map++) {
    if (map !== 0) await switchMap(page, map);
    const levels = secondFloorMaps.has(map) ? ['全楼层', '一楼', '二楼', '地下室'] : ['全楼层', '一楼', '地下室'];
    await expect(floor(page)).toBeVisible();
    await expect(floor(page)).toHaveValue('all');
    await expect(floor(page).locator('option')).toHaveText(levels);
    if (secondFloorMaps.has(map)) {
      await floor(page).selectOption('upper');
      await expect(footprint).toBeVisible();
      await expect(stairs(page).first()).toBeVisible();
    }
    await floor(page).selectOption('basement');
    await expect(footprint).toBeVisible();
    expect(await footprint.evaluate(canvas => canvas.getContext('2d')
      .getImageData(0, 0, canvas.width, canvas.height).data
      .some((value, index) => index % 4 === 3 && value > 0))).toBe(true);
    await expect(stairs(page).first()).toHaveText('↑');
    await stairs(page).first().click();
    await expect(floor(page)).toHaveValue('ground');
  }
});

test('hospital selects overlapping points on different floors and routes via stairs', async ({ page }) => {
  await expect(floor(page).locator('option')).toHaveText(['全楼层', '一楼', '地下室']);
  await switchMap(page, 1);
  await tool(page, 'display');
  await expect(floor(page)).toBeVisible();
  await expect(floor(page)).toHaveValue('all');
  await expect(floor(page).locator('option:checked')).toHaveText('全楼层');
  const mapImage = page.locator('#tacMapImage');
  const mapOpacity = await mapImage.evaluate(image => getComputedStyle(image).opacity);
  const footprint = page.locator('#tacHospitalFootprint');
  await expect(footprint).toBeHidden();
  await expect(page.locator('#tacDisplayCard label:has(#tacShowMapToolbar) + label #tacHospitalShowStairs')).toBeVisible();
  await expect(showEntrances(page)).toBeChecked();
  await expect(stairs(page)).toHaveCount(0);
  await floor(page).selectOption('upper');
  await expect(footprint).toBeVisible();
  await expect(footprint).toHaveCSS('opacity', '0.6');
  await expect(mapImage).toHaveCSS('opacity', mapOpacity);
  await expect(stairs(page)).toHaveText(['↓', '↓']);
  await floor(page).selectOption('basement');
  await expect(footprint).toBeVisible();
  await expect(footprint).toHaveCSS('opacity', '0.6');
  await expect(mapImage).toHaveCSS('opacity', mapOpacity);
  await floor(page).selectOption('all');
  await expect(footprint).toBeHidden();
  await expect(stairs(page)).toHaveCount(0);
  await floor(page).selectOption('ground');
  await expect(stairs(page)).toHaveText(['↓', '↑', '↑', '↓']);
  await showEntrances(page).uncheck();
  await expect(stairs(page)).toHaveCount(0);
  await tool(page, 'deduce');
  await expect(floor(page)).toHaveValue('ground');
  await expect(page.locator('#tacZoom > select + #tacZoomLock')).toHaveCount(1);
  await expect(stairs(page)).toHaveCount(0);
  const initial = await page.locator('#tacMapWrap').boundingBox();
  await pick(page, 'A', 315, 290);
  await floor(page).selectOption('upper');
  await expect(page.locator('#tacHospitalFootprint')).toBeVisible();
  const upper = await page.locator('#tacMapWrap').boundingBox();
  expect(upper.width).toBe(initial.width);
  expect(upper.height).toBe(initial.height);
  await pick(page, 'B', 315, 290);
  await expect(page.locator('#tacPathStatusA')).toContainText('一楼');
  await expect(page.locator('#tacPathStatusB')).toContainText('二楼');
  await expect(page.locator('.tac-path-point.a')).toHaveCount(0);
  await page.locator('#tacPathRun').click();
  const summary = page.locator('#tacPathSummary');
  await expect(summary).toContainText(/总距离 [\d.]+ m/);
  expect(Number((await summary.textContent()).match(/[\d.]+/)[0])).toBeGreaterThan(1);
  await expect(page.locator('#tacPathFixNote')).toHaveText('一楼 → 二楼');
  await expect(page.locator('.tac-path-canvas[data-hospital-route]')).toBeVisible();
  await floor(page).selectOption('ground');
  await expect(page.locator('.tac-path-point.a')).toBeVisible();
  await expect(page.locator('.tac-path-point.b')).toHaveCount(0);
});

test('hospital floor filter follows cipher and basement display settings', async ({ page }) => {
  await switchMap(page, 1);
  await tool(page, 'display');
  const ciphers = page.locator('#tacRot .tac-cipher');
  const upperCipher = ciphers.and(page.getByAltText('医院二楼', { exact: true }));
  const chairs = page.locator('#tacRot img.tac-chair');
  const lockers = page.locator('#tacRot .tac-locker');
  const boxes = page.locator('#tacRot .tac-box');
  const basementToggles = ['#tacShowChairBasement', '#tacShowLockerBasement', '#tacShowBoxBasement']
    .map(selector => page.locator(selector));
  await page.locator('#tacCipherAll').check();
  await page.locator('#tacShowChairs').uncheck();
  await page.locator('#tacShowLockers').uncheck();
  await page.locator('#tacShowBoxes').uncheck();
  for (const toggle of basementToggles) await toggle.check();
  await expect(floor(page)).toHaveValue('all');
  await expect(ciphers).toHaveCount(11);
  await expect(chairs).toHaveCount(4);
  await expect(lockers).toHaveCount(2);
  await expect(boxes).toHaveCount(1);
  await floor(page).selectOption('ground');
  await expect(ciphers).toHaveCount(10);
  await expect(upperCipher).toHaveCount(0);
  await floor(page).selectOption('upper');
  await expect(ciphers).toHaveCount(1);
  await expect(upperCipher).toBeVisible();
  await page.locator('#tacShowCiphers').uncheck();
  await expect(ciphers).toHaveCount(0);
  await floor(page).selectOption('basement');
  await expect(chairs).toHaveCount(8);
  await expect(chairs.first()).toBeVisible();
  await expect(lockers).toHaveCount(4);
  await expect(lockers.first()).toBeVisible();
  await expect(boxes).toHaveCount(2);
  await expect(boxes.first()).toBeVisible();
  for (const toggle of basementToggles) await toggle.uncheck();
  await expect(chairs).toHaveCount(0);
  await expect(lockers).toHaveCount(0);
  await expect(boxes).toHaveCount(0);
});

test('hospital routes via the second floor and into the chosen basement', async ({ page }) => {
  await switchMap(page, 1);
  await tool(page, 'deduce');
  await pick(page, 'A', 290, 405);
  await pick(page, 'B', 295, 405);
  await floor(page).selectOption('upper');
  await pick(page, 'Via', 315, 290);
  await page.locator('#tacPathRun').click();
  await expect(page.locator('#tacPathFixNote')).toHaveText('一楼 → 二楼 → 一楼');
  await page.locator('#tacPathClearVia').click();
  await floor(page).selectOption('basement');
  await pick(page, 'B', 295, 295);
  await page.locator('#tacPathRun').click();
  await expect(page.locator('#tacPathFixNote')).toHaveText('一楼 → 地下室 1');
  await expect(page.locator('#tacRot img.tac-chair')).toHaveCount(0);
  await expect(stairs(page)).toHaveText(['↑', '↑']);
  await pick(page, 'B', 491, 155);
  await page.locator('#tacPathRun').click();
  await expect(page.locator('#tacPathFixNote')).toHaveText('一楼 → 地下室 2');
});

test('hospital route line continues through a clicked stairway', async ({ page }) => {
  await switchMap(page, 1);
  await tool(page, 'measure');
  await page.locator('[data-mmode="route"]').click();
  await floor(page).selectOption('ground');
  await expect(stairs(page)).toHaveText(['↓', '↑', '↑', '↓']);
  await clickMap(page, 290, 405);
  await page.getByRole('button', { name: '楼梯：去二楼', exact: true }).first().click();
  await expect(floor(page)).toHaveValue('upper');
  await clickMap(page, 315, 290);
  await expect(page.locator('g[data-hospital-route]')).toHaveCount(1);
  const [{ hospitalRoute }] = (await read(page)).board.measures;
  expect(hospitalRoute.sections.map(s => s.floor)).toEqual(expect.arrayContaining(['ground', 'upper']));
  expect(hospitalRoute.distance).toBeGreaterThan(1);
  await floor(page).selectOption('ground');
  await expect(page.locator('g[data-hospital-route]')).toHaveCount(1);
});
