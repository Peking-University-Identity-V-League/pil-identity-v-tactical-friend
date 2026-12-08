import { test, expect, tab, switchMap, read } from './helpers.js';
import { estimateSpawnDistributions, matchSpawnHistory, SPAWN_MODEL_PRESETS, weightSpawnCandidates } from '../../js/zones-and-ciphers/spawn-model.js';
import { SPAWN_DISTANCE_BY_MAP } from '../../js/data/spawn-samples.js';

test('spawn estimates use height as part of the nearest-player distance', () => {
  const candidate = (x, height = 0) => [{ x, y: 0, height, weight: 1 }];
  const flat = [candidate(0), candidate(38), candidate(75), candidate(80), candidate(90)];
  expect(estimateSpawnDistributions(flat, 1)).toBeNull();
  const elevated = [flat[0], candidate(38, 18), ...flat.slice(2)];
  expect(estimateSpawnDistributions(elevated, 1)[1][0].probability).toBe(1);
});

test('sparse replay observations only weakly shift the walkable-area prior', () => {
  const points = [{ x: 0, y: 0, height: 0, area: 1 }, { x: 20, y: 0, height: 0, area: 1 }];
  expect(weightSpawnCandidates(points, [], 1).map(p => p.weight)).toEqual([0.5, 0.5]);
  const [near, far] = weightSpawnCandidates(points, [[0, 0, 0]], 1);
  expect(near.weight).toBeGreaterThan(far.weight);
  expect(near.weight).toBeLessThan(0.52);
  expect(weightSpawnCandidates(points, [[0, 0, 0]], 1, SPAWN_MODEL_PRESETS.samples.off).map(p => p.weight)).toEqual([0.5, 0.5]);
  expect(weightSpawnCandidates(points, [[0, 0, 0]], 1, SPAWN_MODEL_PRESETS.samples.strong)[0].weight).toBeGreaterThan(near.weight);
});

test('spawn estimates distinguish survivor spacing at equal hunter distance', () => {
  const point = (x, y, weight = 1) => ({ x, y, height: 0, weight });
  const pools = [
    [point(0, 0)], [point(44, 0)],
    [point(44, 4, 0.5), point(4, 44, 0.5)],
    [point(44, 45)], [point(68, 30)],
  ];
  const probabilities = estimateSpawnDistributions(pools, 1);
  expect(probabilities[2][1].probability).toBeGreaterThan(probabilities[2][0].probability);
  const relaxed = estimateSpawnDistributions(pools, 1, SPAWN_MODEL_PRESETS.spacing.relaxed);
  const strict = estimateSpawnDistributions(pools, 1, SPAWN_MODEL_PRESETS.spacing.strict);
  expect(relaxed[2][1].probability).toBeLessThan(probabilities[2][1].probability);
  expect(strict[2][1].probability).toBeGreaterThan(probabilities[2][1].probability);
  const recorded = pools.map(([p], slot) => [String(slot), p.x, p.y, p.height]);
  const withJoint = estimateSpawnDistributions(pools, 1, undefined, undefined, [{ points: recorded, weight: 1 }]);
  expect(withJoint[2][0].probability).toBeGreaterThan(probabilities[2][0].probability);
  expect(estimateSpawnDistributions(pools, 1)).toEqual(probabilities);
  for (const distribution of probabilities) {
    expect(distribution.reduce((sum, p) => sum + p.probability, 0)).toBeCloseTo(1);
  }
  // A single rare nearby candidate is still picked when every other point is far away.
  pools[1] = [point(44, 0, 1e-12), point(80, 0, 1 - 1e-12)];
  pools[2] = [point(65, 40)];
  expect(estimateSpawnDistributions(pools, 1)[1].map(p => p.probability)).toEqual([1, 0]);
});

test('larger map distance profiles tolerate wider births with the same nearest opponent', () => {
  const point = (x, y, weight = 1) => ({ x, y, height: 0, weight });
  const pools = [
    [point(0, 0)], [point(44, 0)], [point(66, 28)], [point(54, 65)],
    [point(95, 47, 0.5), point(130, 55, 0.5)],
  ];
  const church = estimateSpawnDistributions(pools, 1, undefined, SPAWN_DISTANCE_BY_MAP[2]);
  const park = estimateSpawnDistributions(pools, 1, undefined, SPAWN_DISTANCE_BY_MAP[4]);
  expect(park[4][1].probability).toBeGreaterThan(church[4][1].probability);
});

test('spawn history prefers matching lineups and conditions on fixed points by zone', () => {
  const full = { hunter: ['H', 50, 50, 0], survivors: [
    ['B', 10, 10, 0], ['A', 20, 20, 0], ['C', 30, 30, 0], ['D', 40, 40, 0],
  ] };
  const partial = { hunter: ['X', 50, 50, 0], survivors: [
    ['A', 10, 20, 0], ['B', 30, 10, 0], ['C', 30, 30, 0], ['E', 40, 40, 0],
  ] };
  const zones = ['H', 'A', 'B', 'C', 'D'];
  const matched = matchSpawnHistory([full, partial], zones, new Map(), 1);
  expect(matched.samples[1][0]).toEqual([20, 20, 0, 3]);
  expect(matched.samples[1][1][3]).toBeLessThan(1.4);
  expect(matched.joint).toHaveLength(1);
  expect(matched.joint[0].points[2]).toEqual(full.survivors[0]);
  const fixed = new Map([[2, { x: 35, y: 10 }]]);
  const different = matchSpawnHistory([full, partial], zones, fixed, 1);
  expect(different.samples[1][0][3]).toBeLessThan(matched.samples[1][0][3]);
  expect(different.samples[1][1][3]).toBeGreaterThan(1);
});

test('spawn grid excludes the exit corridor beyond the hospital gate', async ({ page }) => {
  const cells = await page.evaluate(async () => {
    const { loadSpawnGrid, spawnHeightsAt } = await import('/js/zones-and-ciphers/spawn-grid.js');
    const grid = await loadSpawnGrid(1);
    return [515, 545].map(y => ({
      inNavigation: grid.floors[(y * grid.gridW + 326) * 4] > 0,
      canSpawn: spawnHeightsAt(grid, 326, y).length > 0,
    }));
  });
  expect(cells).toEqual([
    { inNavigation: true, canSpawn: true },
    { inNavigation: true, canSpawn: false },
  ]);
});

test('zone selection estimates unpinned players and keeps fixed points editable', async ({ page }) => {
  await tab(page, 'region');
  const map = page.locator('#mapCanvas');
  const point = async (x, y) => {
    const { width, height } = await map.boundingBox();
    await map.click({ position: { x: width * x / 750, y: height * y / 644 } });
  };
  const status = page.locator('#regionSpawnStatus');
  const clear = page.locator('#regionSpawnClear');
  const players = page.locator('#regionSpawnPlayers');
  const pick = slot => players.locator(`[data-spawn-pick="${slot}"]`);
  const fixed = players.locator('.region-spawn-point').filter({ hasText: /^\d+, \d+$/ });
  const cancel = page.locator('#regionSpawnCancel');
  await expect(page.getByRole('table', { name: '出生推算' }).getByRole('columnheader')).toHaveText(['玩家', '区域', '出生点', '选择']);
  await expect(players.getByRole('row')).toHaveCount(5);
  await expect(players.locator('.region-spawn-player')).toHaveText(['监管者', '求生者1', '求生者2', '求生者3', '求生者4']);
  await expect(pick(4)).toBeEnabled();
  await expect(pick(4)).toHaveText('选择固定点');
  for (const [x, y] of [[361, 100], [588, 565], [352, 334]]) await point(x, y);
  await expect(players.getByRole('row').filter({ hasText: '求生者1' }).getByRole('cell').nth(1)).toHaveText('中上 伐木林');
  await page.locator('#sideToggle [data-side="-1"]').click();
  await point(385, 534);
  await expect(players.getByRole('row').filter({ hasText: '监管者' }).getByRole('cell').nth(1)).toHaveText('中下 装卸区');
  await pick(4).click();
  await expect(cancel).toHaveText('取消选择求生4');
  const toast = page.locator('#toastMessage');
  await point(385, 534);
  await expect(toast).toHaveText('该区域已被监管者选择，求生者无法选择');
  await expect(fixed).toHaveCount(0);
  await expect(pick(4)).toHaveAttribute('aria-pressed', 'true');
  await point(361, 100);
  await expect(cancel).toHaveText('取消选择求生1');
  await expect(pick(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(players.getByRole('row').nth(1).locator('.region-spawn-point')).toHaveText(/^36\d, (99|10[01])$/);
  await expect(players.getByRole('row').nth(4).locator('.region-spawn-point')).toHaveText('未固定');
  await players.getByRole('row').nth(1).getByRole('button', { name: '取消固定' }).click();
  await pick(4).click();
  await point(181, 530);
  await expect(fixed).toHaveCount(1);
  const readMarkers = () => page.evaluate(async () => {
    const { canvasCtx, canvasWidth, canvasHeight, drawCanvas } = await import('/js/zones-and-ciphers/region.js');
    const { roleIcons } = await import('/js/map-icons.js');
    const draw = canvasCtx.drawImage;
    const arc = canvasCtx.arc;
    const fillText = canvasCtx.fillText;
    const survivors = [];
    const points = [];
    const shadows = [];
    const labels = [];
    canvasCtx.drawImage = function (image, ...args) {
      if (image === roleIcons.survivor.img) {
        const [x, y, size] = args;
        survivors.push([(x + size / 2) / canvasWidth * 750, (y + size / 2) / canvasHeight * 644]);
        shadows.push(this.shadowBlur);
      }
      return draw.call(this, image, ...args);
    };
    canvasCtx.arc = function (x, y, radius, ...args) {
      points.push([x / canvasWidth * 750, y / canvasHeight * 644, radius, this.fillStyle]);
      return arc.call(this, x, y, radius, ...args);
    };
    canvasCtx.fillText = function (label, ...args) {
      labels.push(label);
      return fillText.call(this, label, ...args);
    };
    try {
      drawCanvas();
    } finally {
      canvasCtx.drawImage = draw;
      canvasCtx.arc = arc;
      canvasCtx.fillText = fillText;
    }
    return { survivors, points, shadows, labels };
  });
  const roleDraws = await readMarkers();
  expect(roleDraws.survivors).toHaveLength(3);
  expect(roleDraws.shadows).toEqual([0, 0, 0]);
  expect(roleDraws.points).toHaveLength(1);
  const [[dotX, dotY, radius, color]] = roleDraws.points;
  expect(Math.hypot(dotX - 181, dotY - 530)).toBeLessThan(3);
  expect(radius).toBe(5);
  expect(color).toBe('#c795ff');
  expect(roleDraws.labels).toContain('求生者4');
  await expect(pick(4)).toHaveText('重新选择');
  await expect(players.getByRole('row').nth(4).getByRole('button')).toHaveText(['重新选择', '取消固定']);
  await expect(pick(4)).toHaveAttribute('aria-pressed', 'true');
  await point(170, 150);
  expect((await read(page)).survivors).toEqual([1, 0, 0, 1, 1, 0, 0, 0, 1]);
  await expect(fixed.first()).toHaveText(/^\d+, \d+$/);
  const [fixedX, fixedY] = (await fixed.first().textContent()).split(', ').map(Number);
  expect(Math.hypot(fixedX - 170, fixedY - 150)).toBeLessThan(2);
  await point(181, 530);
  expect((await read(page)).survivors).toEqual([0, 0, 1, 1, 1, 0, 0, 0, 1]);
  await expect(players.getByRole('button', { name: '求生者1' })).toHaveCount(0);
  await cancel.click();
  await expect(cancel).toBeHidden();
  await expect(fixed).toHaveCount(1);
  await pick(0).click();
  await expect(cancel).toHaveText('取消选择监管者');
  await point(361, 100);
  await expect(toast).toHaveText('该区域已被求生者选择，监管者无法选择');
  await expect(pick(0)).toHaveAttribute('aria-pressed', 'true');
  await point(385, 534);
  await expect(fixed).toHaveCount(2);
  await expect(clear).toBeVisible();
  await pick(1).click();
  await point(361, 100);
  await expect(fixed).toHaveCount(3);
  const captureMap = () => map.evaluate(node => node.toDataURL());
  const heatModes = page.locator('#regionSpawnHeatModes');
  const hotspots = heatModes.getByRole('button', { name: '高概率区' });
  const fullHeat = heatModes.getByRole('button', { name: '完整分布' });
  await expect(hotspots).toHaveAttribute('aria-pressed', 'true');
  const hotspotMap = await captureMap();
  await fullHeat.click();
  expect(await captureMap()).not.toBe(hotspotMap);
  await expect(fixed).toHaveCount(3);
  const withFixed = await captureMap();
  const advanced = page.locator('#regionSpawnAdvancedBody');
  const advancedToggle = page.locator('#regionSpawnAdvancedToggle');
  await expect(advanced).toBeHidden();
  await advancedToggle.click();
  await expect(advancedToggle).toHaveAttribute('aria-expanded', 'true');
  const sampleButtons = advanced.getByRole('group', { name: '回放样本影响' });
  const spacingButtons = advanced.getByRole('group', { name: '求生者间距偏好' });
  const resetModel = advanced.getByRole('button', { name: '恢复默认' });
  await expect(resetModel).toBeDisabled();
  await sampleButtons.getByRole('button', { name: '关闭' }).click();
  await expect(sampleButtons.getByRole('button', { name: '关闭' })).toHaveAttribute('aria-pressed', 'true');
  const noSamples = await captureMap();
  expect(noSamples).not.toBe(withFixed);
  await spacingButtons.getByRole('button', { name: '严格' }).click();
  expect(await captureMap()).not.toBe(noSamples);
  await expect(fixed).toHaveCount(3);
  await resetModel.click();
  await expect(advanced.getByRole('button', { name: '默认', exact: true, pressed: true })).toHaveCount(2);
  expect(await captureMap()).toBe(withFixed);
  await advancedToggle.click();
  const heatToggle = page.locator('#regionSpawnToggleHeat');
  await expect(heatToggle).toHaveText('隐藏出生概率分布');
  await heatToggle.click();
  await expect(heatToggle).toHaveText('显示出生概率分布');
  expect(await captureMap()).not.toBe(withFixed);
  expect((await readMarkers()).points).toHaveLength(3);
  expect((await readMarkers()).labels).toEqual(expect.arrayContaining(['监管者', '求生者1', '求生者4']));
  await heatToggle.click();
  expect(await captureMap()).toBe(withFixed);
  await page.locator('#regionToolbar').getByRole('button', { name: '设置' }).click();
  expect(await captureMap()).toBe(withFixed);
  await page.locator('#selFixedSpawnSize').fill('8');
  expect((await readMarkers()).points.map(([, , r]) => r)).toEqual([3, 3, 3]);
  await page.locator('#selShowFixedSpawns').uncheck();
  expect((await readMarkers()).points).toHaveLength(0);
  await page.locator('#selFixedSpawnSizeDef').check();
  await page.locator('#selShowFixedSpawns').check();
  expect(await captureMap()).toBe(withFixed);
  await page.locator('#regionToolbar').getByRole('button', { name: '出生推算' }).click();
  await expect(pick(2)).toBeEnabled();
  await expect(pick(0)).toBeEnabled();
  await players.getByRole('row').first().getByRole('button', { name: '取消固定' }).click();
  await expect(fixed).toHaveCount(2);
  await clear.click();
  await expect(fixed).toHaveCount(0);
  await expect(status).toBeEmpty();
  await expect(page.locator('.region-spawn-legend')).toContainText('颜色越亮，估计概率越高');
  const withHeat = await captureMap();
  await page.locator('#regionToolbar').getByRole('button', { name: '封禁分析' }).click();
  expect(await captureMap()).toBe(withHeat);
  await page.locator('#regionToolbar').getByRole('button', { name: '出生推算' }).click();
  expect(await captureMap()).toBe(withHeat);
  await page.locator('#resetBtn').click();
  await expect(clear).toBeHidden();
  await expect(players.getByText('未固定')).toHaveCount(5);
  await expect(players.getByText('未选区')).toHaveCount(5);
});

test('the map toolbar toggles direct fixed points for both camps and restores zone selection', async ({ page }) => {
  await tab(page, 'region');
  const toolbar = page.locator('#regionMapToolbar');
  const mode = toolbar.locator('#regionSpawnMapMode');
  const fixedMode = mode.getByRole('button', { name: '固定点', exact: true });
  const zoneMode = mode.getByRole('button', { name: '区域', exact: true });
  await expect(toolbar.locator('[data-map-3d]')).toHaveCount(0);
  await expect(mode.getByRole('button')).toHaveText(['固定点', '区域']);
  await expect(zoneMode).toHaveAttribute('aria-pressed', 'true');
  const map = page.locator('#mapCanvas');
  const tapPoint = async (x, y) => {
    const { width, height } = await map.boundingBox();
    await map.click({ position: { x: width * x / 750, y: height * y / 644 } });
  };
  const rows = page.locator('#regionSpawnPlayers tr');
  const fixedAt = index => rows.nth(index).locator('.region-spawn-point');
  await expect(rows.locator('[data-spawn-pick="0"]')).toBeEnabled();
  await toolbar.locator('[data-side="-1"]').click();
  await tapPoint(385, 534);
  await toolbar.locator('[data-side="1"]').click();
  await fixedMode.click();
  await expect(fixedMode).toHaveAttribute('aria-pressed', 'true');
  await tapPoint(361, 100);
  await expect(fixedAt(1)).toHaveText(/^\d+, \d+$/);
  await tapPoint(385, 534);
  await expect(fixedAt(0)).toHaveText(/^\d+, \d+$/);
  await expect(page.locator('#regionSpawnCancel')).toBeHidden();
  await zoneMode.click();
  await expect(zoneMode).toHaveAttribute('aria-pressed', 'true');
  await tapPoint(352, 334);
  await expect(fixedAt(2)).toHaveText('未固定');
  await expect(rows.nth(2).locator('td').nth(1)).not.toHaveText('未选区');
  await expect(fixedAt(0)).toHaveText(/^\d+, \d+$/);
  await expect(fixedAt(1)).toHaveText(/^\d+, \d+$/);
  await fixedMode.click();
  for (const [x, y] of [[352, 334], [588, 565], [181, 530]]) await tapPoint(x, y);
  await expect(rows.locator('.region-spawn-point').filter({ hasText: /^\d+, \d+$/ })).toHaveCount(5);
  const legend = page.locator('#regionSpawnHeatLegend');
  await expect(legend).toContainText('五名玩家的出生点均已固定');
  const original = await fixedAt(1).textContent();
  await tapPoint(360, 104);
  await expect(fixedAt(1)).not.toHaveText(original);
  await rows.nth(4).getByRole('button', { name: '取消固定' }).click();
  await expect(fixedAt(4)).toHaveText('未固定');
  await expect(legend).not.toContainText('五名玩家的出生点均已固定');
});

test('region panel toolbar groups blocking analysis and tips and ends point selection', async ({ page }) => {
  await tab(page, 'region');
  const toolbar = page.locator('#regionToolbar');
  const spawn = page.locator('#regionSpawnCard');
  const analysis = page.locator('#regionAnalysisCard');
  const tips = page.locator('#regionHintCard');
  const settings = page.locator('#regionSettingsCard');
  await expect(toolbar.getByRole('button')).toHaveText(['出生推算', '封禁分析', '设置']);
  await expect(spawn).toBeVisible();
  await expect(analysis).toBeHidden();
  await expect(tips).toBeHidden();
  await expect(settings).toBeHidden();
  const finish = page.locator('#regionSpawnCancel');
  await page.locator('[data-spawn-pick="0"]').click();
  await expect(finish).toBeVisible();
  await toolbar.getByRole('button', { name: '封禁分析' }).click();
  await expect(analysis).toBeVisible();
  await expect(tips).toBeVisible();
  await expect(spawn).toBeHidden();
  await toolbar.getByRole('button', { name: '设置' }).click();
  await expect(settings).toBeVisible();
  await expect(analysis).toBeHidden();
  await expect(tips).toBeHidden();
  await toolbar.getByRole('button', { name: '出生推算' }).click();
  await expect(finish).toBeHidden();
  await expect(settings).toBeHidden();
});

test('map rotation is shared by tactic, region selection and deduction', async ({ page }) => {
  await page.locator('#tacRotateBtn').click();
  await tab(page, 'region');
  await expect(page.locator('#mapWrapper')).toHaveCSS('transform', /^matrix\(0, -1, 1, 0,/);
  const map = page.locator('#mapCanvas');
  const hit = async (x, y) => {
    const box = await map.boundingBox();
    await map.click({ position: { x: box.width * y / 644, y: box.height * (1 - x / 750) } });
  };
  await hit(361, 100);
  expect((await read(page)).survivors).toEqual([0, 0, 0, 1, 0, 0, 0, 0, 0]);
  const pick = page.locator('[data-spawn-pick="1"]');
  await pick.click();
  await hit(361, 100);
  await expect(page.locator('#regionSpawnPlayers .region-spawn-point').nth(1)).toHaveText(/^36\d, (99|10[01])$/);
  await tab(page, 'deduce');
  await expect(page.locator('#dedRot')).toHaveCSS('transform', /^matrix\(0, -1, 1, 0,/);
  const cipher = page.locator('#dedRot button.ded-marker:enabled').first();
  await expect(cipher).toHaveCSS('transform', /^matrix\(0, 1, -1, 0,/);
  await cipher.click();
  await expect(cipher).toHaveClass(/user-yes/);
  await page.locator('#dedRotateBtn').click();
  await tab(page, 'tactic');
  await expect(page.locator('#tacRot')).toHaveCSS('transform', /^matrix\(-1, 0, 0, -1,/);
});

test('both cipher analysis maps display loading and failure overlays', async ({ page }) => {
  for (const [tabName, frame, image] of [
    ['region', '#regionMapContainer', 'mapImage'], ['deduce', '#dedMapWrap', 'dedMapImage'],
  ]) {
    const url = await page.evaluate(async toolName => {
      const { MAPS_DATA, getImageUrl } = await import('/js/data/maps.js');
      return toolName === 'region' ? getImageUrl(0) : MAPS_DATA[0].deduction.mapImage;
    }, tabName);
    let fail;
    const pending = new Promise(resolve => { fail = resolve; });
    const block = async route => {
      await pending;
      await route.abort();
    };
    await page.route(url, block);
    try {
      await tab(page, tabName);
      const loading = page.locator(`${frame} .loading-overlay`);
      await expect(loading).toBeVisible();
      await expect(loading).toContainText('加载地图资源...');
      fail();
      const error = page.locator(`${frame} .image-error`);
      await expect(error).toBeVisible();
      await expect(error).toContainText('地图资源加载失败');
      await expect(loading).toBeHidden();
      await expect(page.locator('#' + image)).toHaveCSS('visibility', 'hidden');
    } finally {
      fail();
      await page.unroute(url, block);
    }
  }
});

test('spawn heatmap clips walls and distinguishes high and low probability', async ({ page }) => {
  const alpha = await page.evaluate(async () => {
    const { renderSpawnHeatmap } = await import('/js/zones-and-ciphers/spawn-heatmap.js');
    const gridW = 30, gridH = 12;
    const walkable = new Uint8Array(gridW * gridH).fill(1);
    walkable[6 * gridW + 6] = 0;
    const { canvas } = renderSpawnHeatmap({ grid: walkable, gridW, gridH, metersPerCell: 1 }, [{
      points: [{ x: 5.5, y: 6.5, probability: 0.8 }, { x: 20.5, y: 6.5, probability: 0.2 }],
      color: '#50b8ff',
      zone: { x: 0, y: 0, width: 1, height: 1 },
    }]);
    const ctx = canvas.getContext('2d');
    return [5, 6, 20].map(x => ctx.getImageData(x, 6, 1, 1).data[3]);
  });
  expect(alpha[1]).toBe(0);
  expect(alpha[2]).toBeGreaterThan(0);
  expect(alpha[0]).toBeGreaterThan(alpha[2] * 3);
});

test('hotspot mode compares density against walkable area and leaves uniform zones clear', async ({ page }) => {
  const modes = await page.evaluate(async () => {
    const { renderSpawnHeatmap } = await import('/js/zones-and-ciphers/spawn-heatmap.js');
    const grid = { grid: new Uint8Array(27).fill(1), gridW: 9, gridH: 3, metersPerCell: 1 };
    grid.grid[9] = 0;
    const render = (probabilities, mode) => {
      const { canvas, hasHotspots } = renderSpawnHeatmap(grid, [{
        points: probabilities.map((probability, i) => ({ x: 1.5 + 3 * i, y: 1.5, probability })),
        color: '#50b8ff',
        zone: { x: 0, y: 0, width: 1, height: 1 },
      }], mode);
      const ctx = canvas.getContext('2d');
      return { hasHotspots, alphas: [0, 1, 4, 7].map(x => ctx.getImageData(x, 1, 1, 1).data[3]) };
    };
    return {
      flat: render([8 / 26, 9 / 26, 9 / 26], 'hotspots'),
      hotspots: render([0.8, 0.1, 0.1], 'hotspots'),
      full: render([0.8, 0.1, 0.1], 'full'),
    };
  });
  expect(modes.flat).toEqual({ hasHotspots: false, alphas: [0, 0, 0, 0] });
  expect(modes.hotspots.hasHotspots).toBe(true);
  expect(modes.hotspots.alphas).toEqual([0, expect.any(Number), 0, 0]);
  expect(modes.hotspots.alphas[1]).toBeGreaterThan(0);
  expect(modes.full.alphas[2]).toBeGreaterThan(0);
  expect(modes.full.alphas[3]).toBeGreaterThan(0);
});

test('pinned hunter hotspot view suppresses a uniform ring and retains a local peak', async ({ page }) => {
  const results = await page.evaluate(async () => {
    const { renderSpawnHeatmap } = await import('/js/zones-and-ciphers/spawn-heatmap.js');
    const size = 25, center = { x: 12.5, y: 12.5 };
    const grid = { grid: new Uint8Array(size ** 2).fill(1), gridW: size, gridH: size, metersPerCell: 3 };
    const ring = [];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const radius = Math.hypot(x - 12, y - 12);
        if (radius >= 7 && radius < 9) ring.push({ x: x + 0.5, y: y + 0.5, probability: 1 });
      }
    }
    const zone = { x: 0, y: 0, width: 1, height: 1 };
    const render = (mode, hunter) => renderSpawnHeatmap(grid, [{ points: ring, color: '#50b8ff', zone }], mode, hunter);
    const full = render('full', center).canvas.getContext('2d').getImageData(20, 12, 1, 1).data[3];
    const uniform = render('hotspots', center).hasHotspots;
    ring.find(p => p.x === 20.5 && p.y === 12.5).probability = 4;
    const local = render('hotspots', center);
    const ctx = local.canvas.getContext('2d');
    return { full, uniform, peak: ctx.getImageData(20, 12, 1, 1).data[3], opposite: ctx.getImageData(4, 12, 1, 1).data[3] };
  });
  expect(results.uniform).toBe(false);
  expect(results.full).toBeGreaterThan(0);
  expect(results.peak).toBeGreaterThan(0);
  expect(results.opposite).toBe(0);
});

test('cipher analysis keeps its selected tool, shares the cipher group and handles maps without deduction', async ({ page }) => {
  await expect(page.locator('#tabBar .tab-btn')).toHaveCount(3);
  const toolbar = page.locator('#appHeader .header-right > #zonesAndCiphersTools:has(~ #themeToggle)');
  await expect(toolbar).toBeHidden();
  await tab(page, 'zonesAndCiphers');
  await expect(toolbar).toBeVisible();
  await expect(toolbar.locator('[data-analysis-tool]')).toHaveText(['区域选择', '密码机推演']);
  await expect(page.locator('#tacTopTools')).toBeHidden();
  await expect(page.locator('#selectView')).toBeVisible();
  await expect(page.locator('#deduceView')).toBeHidden();

  await tab(page, 'region');
  await expect(page.locator('#mapCanvas')).toBeVisible();
  await page.locator('#regionToolbar').getByRole('button', { name: '封禁分析' }).click();
  await page.locator('#nextCipher').click();
  const cipher = (await read(page)).cipher;
  await tab(page, 'tactic');
  await expect(toolbar).toBeHidden();
  await expect(page.locator('#tacTopTools')).toBeVisible();
  expect((await read(page)).cipher).toBe(cipher);
  await tab(page, 'zonesAndCiphers');
  await expect(page.locator('#selectView')).toBeVisible();

  await tab(page, 'deduce');
  await page.evaluate(async () => {
    const { MAPS_DATA } = await import('/js/data/maps.js');
    MAPS_DATA[1].deduction = null;
  });
  await switchMap(page, 1);
  await expect(page.locator('#zonesAndCiphersView')).toBeVisible();
  await expect(page.locator('#selectView')).toBeVisible();
  await expect(page.locator('#deduceView')).toBeHidden();
  await expect(page.locator('[data-analysis-tool="deduce"]')).toBeDisabled();
});

test('region settings share the cipher group and control the map overlays independently', async ({ page }) => {
  await tab(page, 'region');
  const toolbar = page.locator('#regionToolbar');
  const analysis = toolbar.getByRole('button', { name: '封禁分析' });
  const settings = toolbar.getByRole('button', { name: '设置' });
  await page.locator('#sideToggle [data-side="-1"]').click();
  await page.locator('#mapCanvas').click({ position: { x: 40, y: 60 } });
  await settings.click();
  await expect(page.locator('#selRoleSize')).toHaveValue('25');
  const initial = await page.locator('#selCipherText').textContent();
  await page.locator('#selCipherNext').click();
  await expect(page.locator('#selCipherText')).not.toHaveText(initial);
  const selected = await page.locator('#selCipherText').textContent();
  await analysis.click();
  await expect(page.locator('#cipherText')).toHaveText(selected);
  await expect(page.locator('#regionPixelCoordRow')).toBeVisible();
  await page.locator('#prevCipher').click();
  await page.locator('#cipherRows .cipher-row:not(.locked)').first().click();
  await settings.click();
  await expect(page.locator('#selCipherText')).toHaveText(initial);

  const countDraws = () => page.evaluate(async () => {
    const { canvasCtx, drawCanvas, RING_STYLE } = await import('/js/zones-and-ciphers/region.js');
    const { blockedCipherIcon, chosenCipherIcon, cipherIcon, doorIcon } = await import('/js/map-icons.js');
    const draw = canvasCtx.drawImage, arc = canvasCtx.arc;
    let ciphers = 0, lock = 0, selected = 0, chosen = 0, blocked = 0, circles = 0;
    const doors = [];
    canvasCtx.drawImage = function (image, ...args) {
      if (image === cipherIcon.img) ciphers++;
      if (image === chosenCipherIcon.img) chosen++;
      if (image === blockedCipherIcon.img) blocked++;
      if (image === doorIcon.img) doors.push(args.slice(0, 2));
      return draw.call(this, image, ...args);
    };
    canvasCtx.arc = function (...args) {
      if (this.strokeStyle === RING_STYLE.lock.color) lock++;
      if (this.strokeStyle === RING_STYLE.selected.color) selected++;
      circles++;
      return arc.apply(this, args);
    };
    try { drawCanvas(); } finally { canvasCtx.drawImage = draw; canvasCtx.arc = arc; }
    return { ciphers, lock, selected, chosen, blocked, circles, doors };
  });
  await expect(page.locator('[data-lock-style="icon"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-lock-style="icon"]')).toHaveCSS('min-width', '52px');
  await expect.poll(async () => (await countDraws()).blocked).toBe(1);
  await expect.poll(async () => (await countDraws()).chosen).toBe(1);
  expect((await countDraws()).circles).toBe(0);
  await page.locator('#selShowLockCipher').uncheck();
  expect((await countDraws()).blocked).toBe(0);
  expect((await countDraws()).chosen).toBe(1);
  await page.locator('#selShowLockCipher').check();
  await page.locator('[data-lock-style="ring"]').click();
  await expect.poll(async () => (await countDraws()).ciphers).toBe(7);
  await expect.poll(async () => (await countDraws()).lock).toBeGreaterThan(0);
  expect((await countDraws()).selected).toBeGreaterThan(0);
  await page.locator('#selCipherAll').check();
  expect((await countDraws()).ciphers).toBeGreaterThan(7);
  await page.locator('#selShowCiphers').uncheck();
  expect((await countDraws()).ciphers).toBe(0);
  await page.locator('#selShowLockCipher').uncheck();
  expect((await countDraws()).lock).toBe(0);
  await page.locator('#selShowDoors').check();
  await expect.poll(async () => (await countDraws()).doors.length).toBe(2);
  const gatePositions = (await countDraws()).doors;
  await page.locator('#selDoorLock').check();
  expect((await countDraws()).doors).not.toEqual(gatePositions);
  await expect(page.locator('#selShowPixelCoords')).toHaveCount(0);
  await analysis.click();
  await expect(page.locator('#regionPixelCoordRow')).toBeVisible();
});

test('language changes restore the current map and zones and ciphers tool', async ({ page }) => {
  await tab(page, 'region');
  await switchMap(page, 1);
  await page.locator('#footerLangBtn').click();
  await page.getByRole('menuitem', { name: 'Tiếng Việt' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'vi-VN');
  await expect(page.locator('.tab-btn[data-tab="zonesAndCiphers"]')).toHaveAccessibleName('Chọn khu vực và máy mã hóa');
  await expect(page.locator('[data-analysis-tool="region"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#selectView')).toBeVisible();
  expect((await read(page)).map).toBe(1);
});

test('a saved session with the old tab name restores its map and deduction tool', async ({ page }) => {
  await page.evaluate(() => sessionStorage.setItem('identityV.resumeView', JSON.stringify({
    map: 1,
    tab: 'cipherAnalysis',
    analysisTool: 'deduce',
  })));
  await page.reload();
  await expect(page.locator('#zonesAndCiphersView')).toBeVisible();
  await expect(page.locator('[data-analysis-tool="deduce"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#deduceView')).toBeVisible();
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
