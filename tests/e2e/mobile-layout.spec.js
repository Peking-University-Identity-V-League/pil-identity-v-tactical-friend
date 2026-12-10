import { test, expect } from '@playwright/test';
import { files, writeReplayFolder } from '../fixtures/replay.js';

async function expectOneLine(container, selector) {
  const layout = await container.locator(selector).evaluateAll(nodes => nodes.map(node => {
    const { x, y, width, height } = node.getBoundingClientRect();
    return { left: x, right: x + width, center: y + height / 2 };
  }));
  expect(layout.length).toBeGreaterThan(1);
  for (const [index, box] of layout.entries()) {
    expect(Math.abs(box.center - layout[0].center)).toBeLessThan(2);
    if (index > 0) expect(box.left).toBeGreaterThanOrEqual(layout[index - 1].right - 1);
  }
}

// 与 helpers.js 一致：拦截外部图片请求，保证全量并行时测试离线确定，
// 否则真实 CDN 加载在资源紧张时会把 click/goto 拖过 30s 超时（偶发失败）。
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', (route) => route.fulfill({
    status: 200,
    contentType: 'image/svg+xml',
    headers: { 'access-control-allow-origin': '*' },
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="750" height="644"><rect width="750" height="644" fill="#ccc"/></svg>',
  }));
});

test.describe('portrait phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('portrait: map titles stay on one line beside the clear button', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').filter({ hasText: '圣心医院' }).tap();
    const toolbar = page.locator('#tacticMapToolbar');
    for (const name of ['圣心医院', '月亮河公园']) {
      if (name === '月亮河公园') {
        await toolbar.locator('.map-title-group').tap();
        await page.locator('.map-switch-item').filter({ hasText: name }).tap();
      }
      await expect(toolbar.locator('.map-title')).toHaveText(name);
      await expectOneLine(toolbar, '.map-title, .map-title-en, .map-switch-caret, #tacClearBtn');
      for (const title of await toolbar.locator('.map-title, .map-title-en').all()) {
        expect(await title.evaluate(el => {
          const range = document.createRange();
          range.selectNodeContents(el);
          return range.getClientRects().length;
        })).toBe(1);
      }
    }
  });

  test('portrait: home shortcuts open each feature and restore the last map', async ({ page }) => {
    await page.goto('/');
    const shortcuts = page.locator('.home-shortcuts');
    const buttons = shortcuts.getByRole('button');
    await expect(shortcuts.locator('.home-shortcut-content > span:first-child')).toHaveText(['区选与电机', '战术面板', '更多网站']);
    await expect(shortcuts.locator('.home-shortcut-description')).toHaveText([
      '区域选择出生点推算、封禁机、密码机分布规律',
      '游戏内回放文件复盘、最短路线推算、动画模拟',
      '持续收录网上第五人格相关工具，史上最全工具集！',
    ]);
    const tactic = shortcuts.getByRole('button', { name: '战术面板' });
    const zonesAndCiphers = shortcuts.getByRole('button', { name: '区选与电机' });
    await expectOneLine(shortcuts, 'button');
    const title = await page.locator('#pageTitle').boundingBox();
    const row = await shortcuts.boundingBox();
    const maps = await page.locator('#homeMapGrid').boundingBox();
    expect(row.y).toBeGreaterThan(title.y + title.height);
    expect(maps.y).toBeGreaterThan(row.y + row.height);

    await buttons.nth(2).tap();
    await expect(page.locator('#moreSitesView')).toBeVisible();
    await expect(page.locator('#moreSitesTools')).toBeVisible();
    await expect(page.locator('#tacMapImage')).not.toHaveAttribute('src');
    await page.locator('#tabBar [data-tab="zonesAndCiphers"]').tap();
    await expect(page.locator('#currentMapTitle')).toHaveText('军工厂');

    const back = page.locator('#backHomeBtn');
    await back.tap();
    await tactic.tap();
    await expect(page.locator('#tacMapTitle')).toHaveText('军工厂');
    await back.tap();
    await page.locator('.home-card').filter({ hasText: '红教堂' }).tap();
    await expect(page.locator('#tacMapTitle')).toHaveText('红教堂');
    await back.tap();
    await zonesAndCiphers.tap();
    await expect(page.locator('#currentMapTitle')).toHaveText('红教堂');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('idv5_tactic_v1'))?.map)).toBe(2);

    await page.reload();
    await expect(page.locator('.home-card').first()).toBeVisible();
    await zonesAndCiphers.tap();
    await expect(page.locator('#currentMapTitle')).toHaveText('红教堂');
    await back.tap();
    await tactic.tap();
    await expect(page.locator('#tacMapTitle')).toHaveText('红教堂');
  });

  test('portrait: tactic keeps a compact single-column layout and supports touch placement', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('.home-card').first().click();
    await expect(page.locator('#tacCipherList .tac-cipher-row').first()).toBeVisible();
    await expect(page.locator('#tacticView')).not.toHaveClass(/tac-scaled/);
    const header = page.locator('#appHeader');
    expect((await header.boundingBox()).height).toBeLessThan(94);
    const tools = header.locator('#tacTopTools');
    expect(await tools.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
    const map = page.locator('#tacMapWrap');
    const bounds = await map.boundingBox();
    expect(bounds.width).toBeGreaterThan(350);
    expect((await page.locator('#tacPanel').boundingBox()).y).toBeGreaterThan(bounds.y + bounds.height);
    await expect(page.locator('#tacManageCard')).toHaveCSS('padding-top', '10px');
    const footer = page.locator('.footer');
    await expect(footer.locator('#themeToggle')).toHaveCSS('border-radius', '50%');
    expect((await footer.boundingBox()).height).toBeLessThan(165);

    await tools.locator('[data-tool="roles"]').tap();
    await page.locator('.tac-role[data-role="doctor"]').tap();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const mapAfterScroll = await map.boundingBox();
    const x = mapAfterScroll.x + mapAfterScroll.width * 0.4;
    const y = mapAfterScroll.y + mapAfterScroll.height * 0.55;
    await page.touchscreen.tap(x, y);
    const role = map.locator('.tac-token[data-role="doctor"]');
    await expect(role).toBeVisible();
    const placed = await role.boundingBox();
    expect(Math.abs(placed.y + placed.height / 2 - y)).toBeLessThan(2);
    await tools.locator('[data-tool="select"]').tap();
    const info = page.locator('.tac-manage-info');
    await expectOneLine(info, '.tac-manage-count, .tac-manage-hint');
    await expectOneLine(info, '.tac-manage-order-actions button');
    expect((await info.locator('.tac-manage-order-actions').boundingBox()).y)
      .toBeGreaterThan((await info.locator('.tac-manage-count').boundingBox()).y);
  });

  test('portrait: cipher settings and progress controls each fit on one line', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').filter({ hasText: '湖景村' }).tap();
    const card = page.locator('#tacCipherCard');
    const settings = card.locator('.tac-manage-entry').filter({ has: page.locator('#tacCipherCardShow') });
    await expect(card.locator('#tacCipherCardDuo')).toBeVisible();
    await expectOneLine(settings, '#tacCipherCardShow, #tacCipherCardPrev, #tacCipherCardText, #tacCipherCardNext, #tacCipherCardAll, #tacCipherCardDuo, #tacCipherCardSize, #tacCipherCardSizeDef');
    const settingsWidth = await settings.evaluate(el => el.scrollWidth - el.clientWidth);
    expect(settingsWidth).toBeLessThanOrEqual(1);
    await expect(card.locator('.tac-settings-scrollbar:visible')).toHaveCount(0);
    const group = card.locator('#tacCipherCardText');
    const originalGroup = await group.textContent();
    await card.locator('#tacCipherCardNext').tap();
    await expect(group).not.toHaveText(originalGroup);

    const row = card.locator('.tac-cipher-row').first();
    await expect(row.locator('.tac-cipher-row-name')).toHaveCSS('white-space', 'normal');
    await row.locator('.tac-display-toggle').tap();
    const slider = row.locator('.tac-cipher-row-slider');
    await expect(slider).toBeEnabled();
    const bounds = await slider.boundingBox();
    await slider.tap({ position: { x: bounds.width * 0.75, y: bounds.height / 2 } });
    await expect(row.locator('.tac-cipher-row-val')).toHaveText(/^[1-9]\d*%$/);
    await expectOneLine(row, ':scope > *');
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await settings.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expectOneLine(row, ':scope > *');
  });

  test('portrait: overflowing settings have a visible scrollbar that follows horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.addInitScript(() => localStorage.setItem('identityV.locale', 'vi-VN'));
    await page.goto('/');
    await page.locator('.home-card').nth(3).tap();
    const cipherSettings = '#tacCipherCard .tac-settings-scroller:has(#tacCipherCardShow)';
    const row = page.locator(cipherSettings);
    const scrollbar = page.locator(cipherSettings + ' + .tac-settings-scrollbar');
    await expect(scrollbar).toBeVisible();
    await scrollbar.press('End');
    await expect.poll(() => row.evaluate(el => el.scrollWidth - el.clientWidth - el.scrollLeft)).toBeLessThanOrEqual(1);
    await row.evaluate(el => { el.scrollLeft = 0; });
    await expect(scrollbar).toHaveValue('0');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test('portrait: carry and display cards use compact shared settings rows', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').filter({ hasText: '湖景村' }).tap();
    const tools = page.locator('#tacTopTools');
    await tools.locator('[data-tool="deduce"]').tap();
    const carry = page.locator('#tacCarryCard');
    await expect(carry).toBeVisible();
    const rows = carry.locator('.tac-display-list .tac-manage-entry:visible');
    await expect(rows).toHaveCount(2);
    for (const row of await rows.all()) {
      await expectOneLine(row, 'input, .switch-btn, .tac-manage-name, .tac-display-text');
    }
    await carry.locator('#tacCarryShowChairs').tap();
    await expect(carry.locator('#tacCarryShowChairs')).toBeChecked();
    await carry.locator('#tacCarryBoxBasement').tap();
    await expect(carry.locator('#tacCarryBoxBasement')).toBeChecked();

    await tools.locator('[data-tool="display"]').tap();
    const display = page.locator('#tacDisplayCard');
    await expect(display.locator('#tacShowChairs')).toBeChecked();
    await expect(display.locator('#tacShowBoxBasement')).toBeChecked();
    const zones = display.locator('#tacShowZones');
    const spawn = display.locator('#tacShowSpawns');
    const zoneBox = await zones.boundingBox();
    const spawnBox = await spawn.boundingBox();
    expect(zoneBox.width).toBeCloseTo(spawnBox.width, 1);
    expect(zoneBox.x).toBeCloseTo(spawnBox.x, 1);
    await zones.tap();
    await expect(zones).toBeChecked();
    for (const row of await display.locator('.tac-manage-entry:visible').filter({ has: page.locator('.tac-display-row') }).all()) {
      await expectOneLine(row, 'input:visible, .switch-btn:visible, .tac-manage-name:visible, .tac-display-text:visible');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test('portrait: chair controls and replay help fit without clipping', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().tap();
    const tools = page.locator('#tacTopTools');
    const carry = page.locator('#tacCarryCard');
    const tutorials = page.locator('.tac-replay-tutorials');
    const expectTextFits = async (controls) => {
      const fits = await controls.evaluateAll(nodes => nodes.map(node => {
        const box = node.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(node);
        return [...range.getClientRects()].every(rect => rect.left >= box.left - 1 && rect.right <= box.right + 1);
      }));
      expect(fits.length).toBeGreaterThan(0);
      expect(fits.every(Boolean)).toBe(true);
    };
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      await tools.locator('[data-tool="deduce"]').tap();
      await expect(carry.locator('#tacCarryChairName')).toHaveText('当前未选中狂欢之椅');
      await expectOneLine(carry.locator('.tac-ded-toggles'), '.tac-carry-modes');
      await expectTextFits(carry.locator('.tac-carry-modes .side-btn, #tacCarryChairName'));
      await tools.locator('[data-tool="replay"]').tap();
      await expectOneLine(tutorials, ':scope > *');
      await expectTextFits(tutorials.locator(':scope > *'));
    }
    await tutorials.locator('#tacReplayHelp').tap();
    await expect(page.getByRole('dialog', { name: '导入须知' })).toBeVisible();
  });

  test('portrait: cipher progress labels follow the map width in tactic and replay', async ({ page }, testInfo) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    const row = page.locator('#tacCipherList .tac-cipher-row').first();
    await row.locator('input[type="checkbox"]').check();
    await row.locator('.tac-cipher-row-slider').fill('91');
    const expectMapLabel = async (label, value) => {
      await expect(label).toBeVisible();
      await expect(label).toHaveText(value);
      const size = await label.evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect(size).toBeGreaterThanOrEqual(6);
      expect(size).toBeLessThanOrEqual(9);
      return size;
    };
    const tacticSize = await expectMapLabel(page.locator('.tac-cipher-pct'), '91%');
    await expect(row.locator('.tac-cipher-row-val')).toHaveText('91%');

    const tools = page.locator('#tacTopTools');
    const footer = page.locator('.footer');
    await tools.locator('[data-tool="anim"]').tap();
    await expect(page.locator('#tacTimeline')).toBeVisible();
    await expect(footer).toBeHidden();
    await tools.locator('[data-tool="replay"]').tap();
    await expect(footer).toBeVisible();
    const cageEvents = [[1005.5, {
      et: 54, skill_id: 14014, opt: 8, uid: 1,
      args: { uid: 100, unit_type: 1100, radius: 106.65, pos: [20, 0, 100], will_cast: true },
    }]];
    await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'cipher-progress', files({ cageEvents, backstep: true })));
    await page.locator('#tacReplayStart').click();
    const timeline = page.locator('#tacReplayTimeline');
    await expect(timeline).toBeVisible();
    await expect(footer).toBeHidden();
    const bar = await timeline.boundingBox();
    expect(bar.height).toBeLessThan(42);
    expect(bar.y + bar.height).toBeCloseTo(844, 0);
    await page.locator('#tacReplayScrub').evaluate(input => {
      input.value = '5.51';
      input.dispatchEvent(new Event('input'));
    });
    expect(await expectMapLabel(page.locator('.tac-replay-cipher-pct').first(), '25%')).toBeCloseTo(tacticSize, 2);
    const cage = page.locator('.tac-replay-cage');
    await expect(cage).toBeVisible();
    await expect(cage).toHaveCSS('border-top-width', '1px');
    await expect(page.locator('.tac-replay-trail[d]').first()).toHaveCSS('stroke-width', '1px');
    const heading = await page.locator('.tac-replay-bearing').first().evaluate(el => {
      const arrow = getComputedStyle(el, '::before');
      return [arrow.borderTopWidth, arrow.borderLeftWidth];
    });
    expect(heading).toEqual(['2px', '4px']);
    const replayCipher = page.locator('#tacReplayCiphers li').first();
    await expectOneLine(replayCipher, ':scope > *');
    await tools.locator('[data-tool="select"]').tap();
    await expect(footer).toBeVisible();
  });

  test('portrait: measurement marks are smaller without reducing the hit area', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    await page.locator('#tacTopTools [data-tool="measure"]').tap();
    const map = page.locator('#tacMapWrap');
    const bounds = await map.boundingBox();
    for (const [x, y] of [[0.24, 0.28], [0.69, 0.72]]) {
      await page.touchscreen.tap(bounds.x + bounds.width * x, bounds.y + bounds.height * y);
    }
    const segment = map.locator('[data-midx="0"]');
    const line = segment.locator('.tac-measure-stroke');
    await expect(line).toBeVisible();
    const { width, source, dashes } = await line.evaluate(node => ({
      width: parseFloat(getComputedStyle(node).strokeWidth),
      source: parseFloat(node.parentElement.style.getPropertyValue('--tac-measure-width')),
      dashes: getComputedStyle(node).strokeDasharray,
    }));
    expect(width).toBeLessThan(source);
    expect(dashes).not.toBe('none');
    const label = segment.locator('.tac-measure-label');
    await expect(label).toHaveText(/m$/);
    expect(await label.evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeLessThanOrEqual(10);
    await expect(label).toHaveCSS('stroke-width', '1.75px');
    expect(await segment.locator(':scope > :first-child').evaluate(node => parseFloat(getComputedStyle(node).strokeWidth))).toBeGreaterThanOrEqual(16);
    await page.locator('#tacDrawSettingsToggle').tap();
    await page.locator('#tacShowEndpoints').check();
    const endpoint = map.locator('.tac-measure-dot').first();
    await expect(endpoint).not.toHaveClass(/hidden-endpoint/);
    await expect(endpoint).toHaveCSS('width', '12px');
    expect(await endpoint.evaluate(node => {
      const marker = getComputedStyle(node, '::before');
      return [marker.width, marker.borderTopWidth];
    })).toEqual(['6px', '1px']);
  });

  test('portrait: drawn shapes use thin strokes and keep their hit areas', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    await page.locator('#tacTopTools [data-tool="draw"]').tap();
    const svg = page.locator('#tacArrowSvg');
    const shapes = ['line', 'arrow', 'circle', 'rect'];
    for (const [index, shape] of shapes.entries()) {
      await page.locator(`.tac-shape[data-shape="${shape}"]`).tap();
      const map = page.locator('#tacMapWrap');
      await map.scrollIntoViewIfNeeded();
      const { x, y, width, height } = await map.boundingBox();
      await page.mouse.move(x + width * 0.25, y + height * 0.25);
      await page.mouse.down();
      await page.mouse.move(x + width * 0.55, y + height * 0.55, { steps: 4 });
      await page.mouse.up();
      const drawing = svg.locator(`g[data-idx="${index}"]`);
      await expect(drawing.locator(':scope > :nth-child(2)')).toHaveAttribute('stroke-width', '1.1');
      await expect(drawing.locator(':scope > :first-child')).toHaveAttribute('stroke-width', '16');
    }
    const arrow = svg.locator('g[data-idx="1"] polygon');
    const headWidth = () => arrow.evaluate(node => Math.hypot(node.points[1].x - node.points[2].x, node.points[1].y - node.points[2].y));
    expect(await headWidth()).toBeCloseTo(3.3, 2);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(svg.locator('g[data-idx] > :nth-child(2)')).toHaveCount(4);
    await expect(svg.locator('g[data-idx="0"] > :nth-child(2)')).toHaveAttribute('stroke-width', '2');
    expect(await headWidth()).toBeCloseTo(6, 2);
  });

  test('portrait: analysis markers and zone grids use compact map overlays', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    const tools = page.locator('#tacTopTools');
    await tools.locator('[data-tool="deduce"]').tap();
    const map = page.locator('#tacMapWrap');
    const pickPoint = async (id, x) => {
      await page.locator(id).tap();
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      const bounds = await map.boundingBox();
      await page.touchscreen.tap(bounds.x + bounds.width * x, bounds.y + bounds.height * 0.52);
    };
    await pickPoint('#tacPathPickA', 0.22);
    await pickPoint('#tacPathPickB', 0.67);
    await expect(map.locator('.tac-path-point.a')).toHaveCSS('width', '7px');
    await expect(map.locator('.tac-path-point.b')).toHaveCSS('width', '7px');
    await expect(map.locator('.tac-path-label').first()).toHaveCSS('font-size', '7px');
    await page.locator('#tacCarryModePoint').tap();
    await pickPoint('#tacCarryPickBtn', 0.47);
    await expect(map.locator('.tac-carry-point')).toHaveCSS('width', '7px');
    await expect(map.locator('.tac-carry-time-start')).toHaveCSS('font-size', '7px');

    await tools.locator('[data-tool="display"]').tap();
    await page.locator('#tacShowZones').check();
    await expect(map.locator('.tac-zone').first()).toHaveCSS('box-shadow', /0\.5px/);
    await page.locator('[data-tab="zonesAndCiphers"]').tap();
    await page.locator('[data-analysis-tool="region"]').tap();
    await expect(page.locator('#mapCanvas')).toBeVisible();
    const gridWidths = await page.evaluate(async () => {
      const { canvasCtx, drawCanvas } = await import('/js/zones-and-ciphers/region.js');
      const widths = [];
      const strokeRect = canvasCtx.strokeRect;
      canvasCtx.strokeRect = function (...rect) {
        widths.push(this.lineWidth);
        strokeRect.apply(this, rect);
      };
      try { drawCanvas(); } finally { canvasCtx.strokeRect = strokeRect; }
      return [...new Set(widths)];
    });
    expect(gridWidths).toEqual([1]);
  });

  for (const [width, language] of [[390, 'zh-CN'], [320, 'vi-VN']]) {
    test(`portrait: cipher analysis keeps compact controls and cards at ${width}px in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.addInitScript(locale => localStorage.setItem('identityV.locale', locale), language);
      await page.goto('/');
      await page.locator('.home-card').first().tap();
      const expectTitleReset = async (toolbar, resetId) => {
        const reset = toolbar.locator(resetId);
        const titleBox = await toolbar.locator('.map-title-group').boundingBox();
        const resetBox = await reset.boundingBox();
        const toolbarBox = await toolbar.boundingBox();
        expect(resetBox.y).toBeCloseTo(titleBox.y, 0);
        expect(resetBox.x + resetBox.width).toBeCloseTo(toolbarBox.x + toolbarBox.width, 0);
        await expect(reset.locator('.map-action-full')).toBeVisible();
        await expect(reset).toHaveCSS('font-size', '10px');
      };
      await expectTitleReset(page.locator('#tacticMapToolbar'), '#tacClearBtn');
      await page.locator('#tacTopTools [data-tool="display"]').tap();
      const palette = page.locator('#tacMapPalette');
      await expectOneLine(palette, 'button');
      expect((await palette.boundingBox()).height).toBeLessThanOrEqual(32);
      await expect(palette.locator('button').first()).toHaveCSS('min-height', '26px');
      await palette.locator('[value="bright"]').tap();
      await expect(palette.locator('[value="bright"]')).toHaveAttribute('aria-pressed', 'true');
      await expect(page.locator('#tacMapImage')).toHaveAttribute('src', /maps_bright\//);
      await page.locator('#tacTopTools [data-tool="replay"]').tap();
      await expect(page.locator('#tacReplayToolbar')).toBeVisible();
      const replaySwitcher = await page.locator('#tacReplayToolbar').boundingBox();
      await page.locator('[data-tab="zonesAndCiphers"]').tap();
      const deduction = page.locator('[data-analysis-tool="deduce"]');
      const target = await deduction.boundingBox();
      expect(target.x + target.width).toBeLessThanOrEqual(width);
      await page.touchscreen.tap(target.x + target.width / 2, target.y + target.height / 2);
      await expect(deduction).toHaveAttribute('aria-pressed', 'true');
      const deduceMap = page.locator('#deduceMapToolbar');
      await expectTitleReset(deduceMap, '#dedResetBtn');
      await expectOneLine(deduceMap, '.ded-progress, .map-view-actions, .ded-conclusion');
      expect((await deduceMap.boundingBox()).height).toBeLessThan(72);
      const switcher = page.locator('#dedToolbar');
      await expectOneLine(switcher, 'button');
      expect((await switcher.locator('..').boundingBox()).height).toBeCloseTo(replaySwitcher.height, 0);
      const expectCompactCard = async (card) => {
        await expect(card).toHaveCSS('padding-top', '10px');
        await expect(card.locator('.ded-sec-title')).toHaveCSS('font-size', '14px');
      };
      for (const [index, card] of ['#dedBasisCard', '#dedLayoutsCard', '#dedRulesCard'].entries()) {
        await switcher.locator('button').nth(index).tap();
        await expect(page.locator(card)).toBeVisible();
        await expectCompactCard(page.locator(card));
      }

      await page.locator('[data-analysis-tool="region"]').tap();
      const regionMap = page.locator('#regionMapToolbar');
      await expect(regionMap.locator('#cipherText')).toHaveCount(0);
      expect((await regionMap.boundingBox()).height).toBeLessThan(97);
      await expectOneLine(regionMap, '.side-actions > :visible:not(#resetBtn)');
      const actionRow = await regionMap.locator('.side-actions').boundingBox();
      expect((await regionMap.locator('#regionRotateBtn').boundingBox()).x).toBeCloseTo(actionRow.x, 0);
      await expectTitleReset(regionMap, '#resetBtn');
      const regionToolbar = page.locator('#regionToolbar');
      await expectOneLine(regionToolbar, 'button');
      const spawnTable = page.locator('#regionSpawnCard table');
      await expect(spawnTable.locator('tbody tr')).toHaveCount(5);
      const tableBounds = await spawnTable.boundingBox();
      expect(tableBounds.x + tableBounds.width).toBeLessThanOrEqual(width);
      const mapModes = regionMap.locator('#regionSpawnMapMode button');
      for (const button of await mapModes.all()) await expect(button).toHaveCSS('white-space', 'nowrap');
      await mapModes.first().tap();
      await expect(mapModes.first()).toHaveAttribute('aria-pressed', 'true');
      await expect(mapModes.first()).toHaveCSS('background-image', /rgb\(251, 191, 36\)/);
      await mapModes.last().tap();
      await expect(mapModes.last()).toHaveAttribute('aria-pressed', 'true');
      await expect(mapModes.last()).toHaveCSS('background-image', /rgb\(251, 191, 36\)/);
      await page.locator('#regionSpawnAdvancedToggle').tap();
      const heights = await page.locator('#regionSpawnCard .card-switcher .side-btn').evaluateAll(
        buttons => buttons.map(button => button.getBoundingClientRect().height),
      );
      expect(heights).toHaveLength(8);
      expect(Math.max(...heights)).toBeLessThanOrEqual(29);
      await regionToolbar.locator('[aria-controls~="regionAnalysisCard"]').tap();
      const analysis = page.locator('.sel-analysis-card');
      const group = analysis.locator('#cipherText');
      const navBounds = await analysis.locator('.cipher-nav').boundingBox();
      const listBounds = await analysis.locator('#cipherList').boundingBox();
      expect(navBounds.width).toBeCloseTo(listBounds.width, 0);
      expect(navBounds.height).toBeGreaterThanOrEqual(36);
      const initialGroup = await group.textContent();
      await analysis.locator('#nextCipher').tap();
      await expect(group).not.toHaveText(initialGroup);
      await expectCompactCard(analysis);
      await expectOneLine(analysis.locator('#hunterPositionCard .coord-row').first(), '.coord-pair');
      expect(await analysis.locator('#cipherList').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await expect(page.locator('#regionHintCard .hint-text').first()).toHaveCSS('font-size', '11px');
      await expectCompactCard(page.locator('#regionHintCard'));
      await regionToolbar.locator('[aria-controls="regionSettingsCard"]').tap();
      const regionSettings = page.locator('#distancePanel .ded-card').filter({ has: page.locator('#selRoleSize') });
      await expectCompactCard(regionSettings);
      await expect(regionSettings.locator('.tac-display-list')).toHaveCSS('margin-top', '8px');
      await expect(regionSettings.locator('#selCipherText')).toHaveText(await group.textContent());
      await expect(regionSettings.locator('#selRoleSize')).toHaveValue('50');
      const roleSettings = regionSettings.locator('.tac-manage-entry:has(#selRoleSize)');
      await expectOneLine(roleSettings, '.tac-head-toggle, .tac-manage-slider, .tac-manage-def');
      expect((await roleSettings.boundingBox()).height).toBeLessThan(32);
      await expectOneLine(regionSettings, '.tac-display-snap > *');
      await page.locator('[data-tab="moreSites"]').tap();
      const category = page.locator('.more-sites-panel:visible').first();
      await expectCompactCard(category);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }

  test('portrait: replay information keeps its tabs visible and scrolls both tables', async ({ page }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.addInitScript(() => localStorage.setItem('identityV.locale', 'vi-VN'));
    await page.goto('/');
    await page.locator('.home-card').first().tap();
    await expect(page.locator('#tacMapImage')).toHaveAttribute('src', /assets\/maps\//);
    await page.locator('#tacTopTools [data-tool="replay"]').tap();
    await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'compact-replay', files()));
    await page.locator('#tacReplayStart').tap();
    const events = page.locator('#tacReplayEvents');
    await expect(events.locator('.tac-replay-event-action').first()).toHaveCSS('white-space', 'normal');
    const eventsScroll = page.locator('#tacReplayEvents + .horizontal-scrollbar');
    await expect(eventsScroll).toBeVisible();
    await eventsScroll.fill(await eventsScroll.getAttribute('max'));
    expect(await events.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    const cipher = page.locator('#tacReplayCiphers li').first();
    await expect(cipher.locator('.tac-cipher-row-name')).toHaveCSS('white-space', 'normal');
    expect(await cipher.evaluate(el => {
      const [progress, fixers] = el.querySelectorAll('.tac-cipher-row-val, .tac-replay-cipher-fixers');
      const text = document.createRange();
      text.selectNodeContents(progress);
      return text.getBoundingClientRect().right <= fixers.getBoundingClientRect().left;
    })).toBe(true);
    await page.locator('#tacReplayToolbar [aria-controls="tacReplayInfoCard"]').tap();
    const info = page.locator('#tacReplayInfoCard');
    const nav = info.locator('#tacReplayPlayerNav');
    await expectOneLine(nav, 'button');
    const scrollbars = info.locator('.tac-replay-table-scroll + .horizontal-scrollbar');
    const expectScroll = async (index) => {
      const scrollbar = scrollbars.nth(index);
      await expect(scrollbar).toBeVisible();
      await scrollbar.fill(await scrollbar.getAttribute('max'));
      expect(await info.locator('.tac-replay-table-scroll').nth(index).evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
    };
    for (const id of ['tacReplayPlayerOverview', 'tacReplayPlayerStats', 'tacReplayPlayerExtended']) {
      await nav.locator(`[aria-controls="${id}"]`).tap();
      await expect(info.locator('#' + id)).toBeVisible();
      await expectScroll(0);
    }
    await expectScroll(1);
    await expectOneLine(info.locator('.tac-manage-entry:has(#tacReplayRoleSize)'), '.tac-head-toggle, .tac-manage-slider, .tac-manage-def');
    await expectOneLine(info.locator('.tac-manage-entry:has(#tacReplayItemSize)'), '.tac-head-toggle, .tac-manage-slider, .tac-manage-def');
    await expectOneLine(info.locator('.tac-display-row:has(#tacReplayTrailSeconds)'), 'label, input[type="range"], output');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });

  test('portrait: all toolbars align left and the theme is centered with the footer buttons', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    const firstToolX = async (group) => (await page.locator(`#appHeader ${group} .tac-tool`).first().boundingBox()).x;
    const left = await firstToolX('#tacTopTools');
    await page.locator('[data-tab="moreSites"]').click();
    await expect(page.locator('#moreSitesTools')).toBeVisible();
    expect(await firstToolX('#moreSitesTools')).toBeCloseTo(left, 1);
    await page.locator('[data-tab="zonesAndCiphers"]').click();
    const toolbar = page.locator('#appHeader #zonesAndCiphersTools');
    expect(await firstToolX('#zonesAndCiphersTools')).toBeCloseTo(left, 1);
    await toolbar.locator('[data-analysis-tool="region"]').click();
    await expect(page.locator('#selectView')).toBeVisible();
    await toolbar.locator('[data-analysis-tool="deduce"]').click();
    await expect(page.locator('#deduceView')).toBeVisible();
    await expect(page.locator('#appHeader #themeToggle')).toHaveCount(0);
    const footer = page.locator('.footer-lang');
    await expect(footer.locator('button:visible')).toHaveText(['简体中文▴', '更新公告', '🌙']);
    const theme = footer.locator('#themeToggle');
    await expect(theme).toHaveCSS('border-radius', '50%');
    await expect(theme).toHaveCSS('width', '34px');
    await expect(theme).toHaveCSS('height', '34px');
    const buttons = await footer.locator('button:visible').evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect();
      return { x, right: x + width, centerY: y + height / 2 };
    }));
    expect((buttons[0].x + buttons[2].right) / 2).toBeCloseTo(195, 0);
    expect(buttons.every(button => Math.abs(button.centerY - buttons[0].centerY) < 1)).toBe(true);
    await theme.click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(theme).toHaveText('☀️');
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(page.locator('#appHeader #themeToggle')).toHaveText('☀️');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });

  test('portrait: shortened Vietnamese navigation fits and very narrow map headers use the reset icon', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.addInitScript(() => localStorage.setItem('identityV.locale', 'vi-VN'));
    await page.goto('/');
    await page.locator('.home-card').first().tap();
    const tabs = page.locator('#tabBar');
    const scrollbar = page.locator('#tabBar + .horizontal-scrollbar');
    await expect(tabs.locator('[data-tab="zonesAndCiphers"] .main-tab-short')).toHaveText('Khu vực & máy');
    await expect(tabs.locator('[data-tab="zonesAndCiphers"] .main-tab-short')).toBeVisible();
    await expect(scrollbar).toBeHidden();
    await tabs.locator('[data-tab="moreSites"]').tap();
    await expect(page.locator('#moreSitesView')).toBeVisible();
    await tabs.locator('[data-tab="tactic"]').tap();
    await page.setViewportSize({ width: 250, height: 700 });
    await expect(page.locator('#tacClearBtn .map-action-short')).toBeVisible();
    await expect(page.locator('#tacClearBtn .map-action-full')).toBeHidden();
  });

  test('portrait: tactical and more sites toolbars expose a scrollbar while overflowing', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    await page.locator('.home-card').first().click();
    const header = page.locator('#appHeader');
    const visibleBar = header.locator('.header-right .horizontal-scrollbar:visible');
    for (const [tab, id] of [['tactic', 'tacTopTools'], ['moreSites', 'moreSitesTools']]) {
      await header.locator(`[data-tab="${tab}"]`).tap();
      const tools = header.locator(`#${id}`);
      const scrollbar = header.locator(`#${id} + .horizontal-scrollbar`);
      await expect(scrollbar).toBeVisible();
      await expect(visibleBar).toHaveCount(1);
      const toolbarBox = await tools.boundingBox();
      expect((await scrollbar.boundingBox()).y).toBeGreaterThanOrEqual(toolbarBox.y + toolbarBox.height - 1);
      await scrollbar.press('End');
      await expect.poll(() => tools.evaluate(el => el.scrollWidth - el.clientWidth - el.scrollLeft)).toBeLessThanOrEqual(1);
      await tools.evaluate(el => { el.scrollLeft = 0; });
      await expect(scrollbar).toHaveValue('0');
    }
    await header.locator('[data-tab="zonesAndCiphers"]').tap();
    await expect(visibleBar).toHaveCount(0);
    await header.locator('[data-tab="tactic"]').tap();
    await expect(visibleBar).toHaveCount(1);
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(visibleBar).toHaveCount(0);
  });
});

test('narrow portrait view puts the round theme toggle in the footer without touch detection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(pointer: fine)').matches)).toBe(true);
  const theme = page.locator('.footer-lang > #themeToggle');
  await expect(theme).toBeVisible();
  await expect(theme).toHaveText('🌙');
  await expect(theme).toHaveCSS('border-radius', '50%');
  await expect(page.locator('#appHeader #themeToggle')).toHaveCount(0);
});

test.describe('landscape layout', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test('landscape: cipher analysis keeps two columns and maps taps to the selected region', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().tap();
    await page.locator('[data-tab="zonesAndCiphers"]').tap();
    await page.locator('[data-analysis-tool="deduce"]').tap();
    const columns = panel => panel.locator('.content-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    const deduction = page.locator('#deduceView');
    await expect(deduction.locator('#dedMapTitleEn')).toBeVisible();
    expect(await columns(deduction)).toBe(2);
    await deduction.locator('#dedToolbar').getByRole('button', { name: '全部布局' }).tap();
    await deduction.locator('.ded-layout-btn').nth(2).tap();
    await expect(deduction.locator('#dedConclusion')).toHaveText('第 2 组密码机');

    await page.locator('[data-analysis-tool="region"]').tap();
    await page.setViewportSize({ width: 667, height: 375 });
    const region = page.locator('#selectView');
    await expect.poll(() => columns(region)).toBe(2);
    const canvas = region.locator('#mapCanvas');
    await expect.poll(() => canvas.evaluate(el => Math.abs(el.clientWidth - el.parentElement.clientWidth))).toBeLessThanOrEqual(1);
    await canvas.scrollIntoViewIfNeeded();
    const zone = await page.evaluate(async () => {
      const { mapsZonesRelative } = await import('/js/data/geo.js');
      return mapsZonesRelative[0][0];
    });
    const box = await canvas.boundingBox();
    await page.touchscreen.tap(box.x + box.width * (zone.x + zone.width / 2), box.y + box.height * (zone.y + zone.height / 2));
    await expect.poll(() => page.evaluate(async () => (await import('/js/core/state.js')).S.survivorState[0])).toBe(1);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => columns(region)).toBe(1);
    await expect.poll(() => canvas.evaluate(el => Math.abs(el.clientWidth - el.parentElement.clientWidth))).toBeLessThanOrEqual(1);
  });

  test('landscape: more sites uses desktop categories and restores mobile columns in portrait', async ({ page }) => {
    await page.setViewportSize({ width: 667, height: 375 });
    await page.goto('/');
    await page.locator('.home-card').first().tap();
    await page.locator('[data-tab="moreSites"]').tap();
    const panels = page.locator('#moreSitesCategories > .more-sites-panel');
    const grid = page.locator('#more-sites-competition .site-grid');
    const columns = () => grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    await expect.poll(columns).toBe(4);
    const boxes = await panels.evaluateAll(nodes => nodes.map(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect();
      return { left, right, top, bottom };
    }));
    expect(boxes[1].left).toBeGreaterThan(boxes[0].right);
    expect(boxes[1].top).toBeCloseTo(boxes[0].top);
    for (const [index, box] of boxes.entries()) {
      expect(box.right).toBeLessThanOrEqual(667);
      const previous = boxes.slice(0, index).findLast(other => Math.abs(other.left - box.left) < 1);
      if (previous) expect(box.top).toBeGreaterThan(previous.bottom);
    }
    // Rotated touch displays can be taller than the tactical zoom breakpoint.
    await page.setViewportSize({ width: 926, height: 540 });
    await expect.poll(async () => {
      const [first, second] = await panels.evaluateAll(nodes => nodes.slice(0, 2).map(node => node.getBoundingClientRect().left));
      return second - first;
    }).toBeGreaterThan(0);
    await expect.poll(columns).toBe(4);
    await page.locator('#moreSitesTools [data-site-filter="competition"]').tap();
    await expect.poll(columns).toBe(8);
    await expect(page.locator('#moreSitesCategories > .more-sites-panel:visible')).toHaveCount(1);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(columns).toBe(3);
  });

  test('landscape: home map picker uses three scaled desktop columns', async ({ page }) => {
    await page.goto('/');
    const maps = page.locator('#homeMapGrid');
    const cards = maps.locator('.home-card');
    const shortcut = page.locator('.home-shortcuts button').first();
    for (const [width, height] of [[844, 390], [667, 375]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => maps.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
      await expect(shortcut).toHaveCSS('font-size', '25px');
      const icon = await shortcut.locator('.home-shortcut-icon').boundingBox();
      const title = await shortcut.locator('#homeZonesAndCiphersLabel').boundingBox();
      const description = await shortcut.locator('.home-shortcut-description').boundingBox();
      expect(icon.x + icon.width).toBeLessThan(title.x);
      expect(icon.y + icon.height / 2).toBeCloseTo(title.y + title.height / 2, 0);
      expect(description.y).toBeGreaterThan(title.y + title.height);
      const first = await cards.nth(0).boundingBox();
      const third = await cards.nth(2).boundingBox();
      const fourth = await cards.nth(3).boundingBox();
      expect(third.y).toBeCloseTo(first.y, 0);
      expect(fourth.y).toBeGreaterThan(first.y);
      expect(third.x + third.width).toBeLessThanOrEqual(width);
      expect(first.width).toBeGreaterThan(width * 0.3);
      await expect(cards.first().locator('.home-card-enter')).toBeVisible();
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await expect.poll(() => maps.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    await expect(shortcut).toHaveCSS('font-size', '12px');
    await expect(cards.first().locator('.home-card-enter')).toBeHidden();
    await page.setViewportSize({ width: 844, height: 390 });
    await expect(cards.first().locator('.home-card-enter')).toBeVisible();
    await cards.nth(2).tap();
    await expect(page.locator('#tacticView')).toBeVisible();
  });

  test('landscape: desktop workspace fits the viewport and resets on rotation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('.home-card').first().click();
    const tactic = page.locator('#tacticView');
    const workspace = tactic.locator('.content-grid');
    const footer = page.locator('.footer');
    const footerLanguage = footer.locator('.footer-lang');
    const footerBrand = footer.locator('.footer-center');
    const footerContact = footer.locator('.footer-contact');
    await expect(tactic).toHaveClass(/tac-scaled/);
    await expect(page.locator('#tacMapTitleEn')).toBeVisible();
    for (const [width, height] of [[844, 390], [667, 375]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => workspace.evaluate(el => el.getBoundingClientRect().width - el.parentElement.clientWidth))
        .toBeGreaterThan(-2);
      const layout = await workspace.evaluate(el => ({
        width: el.offsetWidth,
        columns: getComputedStyle(el).gridTemplateColumns.split(' ').map(parseFloat),
        scale: el.getBoundingClientRect().width / el.offsetWidth,
        right: el.getBoundingClientRect().right,
        scrollWidth: document.documentElement.scrollWidth,
      }));
      expect(layout.width).toBe(1440);
      expect(layout.columns).toHaveLength(2);
      expect(layout.columns[0]).toBeCloseTo(824, 0);
      expect(layout.columns[1]).toBeCloseTo(600, 0);
      expect(layout.scale).toBeCloseTo((width - 20) / 1440, 2);
      expect(layout.right).toBeLessThanOrEqual(width);
      expect(layout.scrollWidth).toBeLessThanOrEqual(width + 1);
      const header = page.locator('#appHeader');
      for (const bar of [header, footer]) {
        const zoom = await bar.evaluate(el => Number(getComputedStyle(el).zoom));
        expect(zoom).toBeCloseTo(layout.scale, 4);
      }
      await expect(header).toHaveCSS('flex-wrap', 'nowrap');
      await expect(header.locator('#themeToggle')).toBeVisible();
      expect((await header.boundingBox()).height).toBeLessThan(46);
      await expect(footerLanguage).toHaveCSS('position', 'absolute');
      await expect(footerContact).toHaveCSS('position', 'absolute');
      const language = await footerLanguage.boundingBox();
      const brand = await footerBrand.locator('.footer-line-pil').evaluate(line => {
        const range = document.createRange();
        range.selectNodeContents(line);
        const { left, right } = range.getBoundingClientRect();
        return { left, right };
      });
      const center = await footerBrand.boundingBox();
      const contact = await footerContact.boundingBox();
      expect(language.y + language.height / 2).toBeCloseTo(center.y + center.height / 2, 0);
      expect(contact.y + contact.height / 2).toBeCloseTo(center.y + center.height / 2, 0);
      expect(language.x + language.width).toBeLessThan(brand.left);
      expect(contact.x).toBeGreaterThan(brand.right);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(tactic).not.toHaveClass(/tac-scaled/);
    await expect(workspace).toHaveCSS('transform', 'none');
    await expect(page.locator('#appHeader')).toHaveCSS('zoom', '1');
    await expect(page.locator('.footer #themeToggle')).toBeVisible();
    await expect(footerLanguage).toHaveCSS('position', 'static');
    expect((await workspace.boundingBox()).width).toBeLessThan(390);
  });

  test('landscape: touch places roles at different map heights after scrolling', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    await expect(page.locator('#tacticView')).toHaveClass(/tac-scaled/);
    await page.locator('#tacTopTools [data-tool="roles"]').tap();
    const map = page.locator('#tacMapWrap');
    for (const [role, fraction, scrollTop] of [['doctor', 0.27, 0], ['lawyer', 0.77, 160]]) {
      await page.locator(`.tac-role[data-role="${role}"]`).tap();
      await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), scrollTop);
      const bounds = await map.boundingBox();
      const x = bounds.x + bounds.width * 0.38;
      const y = bounds.y + bounds.height * fraction;
      await page.touchscreen.tap(x, y);
      const token = map.locator(`.tac-token[data-role="${role}"]`);
      await expect(token).toBeVisible();
      const placed = await token.boundingBox();
      expect(Math.abs(placed.x + placed.width / 2 - x)).toBeLessThan(2);
      expect(Math.abs(placed.y + placed.height / 2 - y)).toBeLessThan(2);
    }
  });

  test('landscape: map hit testing, dragging, zoom and fixed timelines work at workspace scale', async ({ page }, testInfo) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    await expect(page.locator('#tacticView')).toHaveClass(/tac-scaled/);
    const tool = name => page.locator(`#tacTopTools [data-tool="${name}"]`).click();
    const map = page.locator('#tacMapWrap');
    const spot = async (x, y) => {
      const box = await map.boundingBox();
      return { x: box.x + x * box.width, y: box.y + y * box.height };
    };
    const point = () => page.evaluate(async () => {
      const { tacBoard } = await import('/js/core/persist.js');
      const { x, y } = tacBoard().tokens[0];
      return [x, y];
    });
    await tool('roles');
    await page.locator('.tac-role[data-role="doctor"]').tap();
    const from = await spot(0.25, 0.25);
    await page.touchscreen.tap(from.x, from.y);
    await expect(page.locator('.tac-token')).toHaveCount(1);
    const [placedX, placedY] = await point();
    expect(placedX).toBeCloseTo(0.25, 2);
    expect(placedY).toBeCloseTo(0.25, 2);
    await tool('select');
    const to = await spot(0.5, 0.3);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 6 });
    await page.mouse.up();
    const [x, y] = await point();
    expect(x).toBeCloseTo(0.5, 2);
    expect(y).toBeCloseTo(0.3, 2);

    await page.locator('#tacZoomLock').click();
    const zoomAnchor = await spot(0.42, 0.35);
    await page.mouse.move(zoomAnchor.x, zoomAnchor.y);
    await page.mouse.wheel(0, -100);
    await expect(page.locator('#tacZoomVal')).toHaveText('125%');
    const afterZoom = await spot(0.42, 0.35);
    expect(Math.abs(afterZoom.x - zoomAnchor.x)).toBeLessThan(1);
    expect(Math.abs(afterZoom.y - zoomAnchor.y)).toBeLessThan(1);
    await page.locator('#tacZoomPan').click();
    const beforePan = await map.boundingBox();
    await page.mouse.move(zoomAnchor.x, zoomAnchor.y);
    await page.mouse.down();
    await page.mouse.move(zoomAnchor.x + 15, zoomAnchor.y, { steps: 6 });
    await page.mouse.up();
    expect(Math.abs((await map.boundingBox()).x - beforePan.x - 15)).toBeLessThan(1);

    const expectFixedBar = async selector => {
      const timeline = page.locator(selector);
      await expect(timeline).toBeVisible();
      await expect(timeline).toHaveCSS('position', 'fixed');
      await expect(timeline).toHaveCSS('zoom', '1');
      const box = await timeline.boundingBox();
      expect(box.width).toBe(844);
      expect(box.y + box.height).toBeCloseTo(390, 0);
    };
    await tool('anim');
    await expectFixedBar('#tacTimeline');
    await tool('replay');
    await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'landscape', files()));
    await page.locator('#tacReplayStart').click();
    await expectFixedBar('#tacReplayTimeline');
  });
});
