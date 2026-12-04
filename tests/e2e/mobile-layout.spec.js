import { test, expect } from '@playwright/test';
import { files, writeReplayFolder } from '../fixtures/replay.js';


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

  test('portrait: tactic keeps its unscaled layout', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('.home-card').first().click();
    await expect(page.locator('#tacCipherList .tac-cipher-row').first()).toBeVisible();
    await expect(page.locator('#tacticView')).not.toHaveClass(/tac-scaled/);
    const pos = await page.locator('#tacPanel').evaluate((el) => getComputedStyle(el).position);
    expect(pos).not.toBe('fixed');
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
      expect(size).toBeGreaterThanOrEqual(8);
      expect(size).toBeLessThanOrEqual(11);
    };
    await expectMapLabel(page.locator('.tac-cipher-pct'), '91%');
    await expect(row.locator('.tac-cipher-row-val')).toHaveText('91%');

    await page.locator('#tacTopTools [data-tool="replay"]').click();
    await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'cipher-progress', files()));
    await page.locator('#tacReplayStart').click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible();
    await page.locator('#tacReplayScrub').evaluate(input => {
      input.value = '5.51';
      input.dispatchEvent(new Event('input'));
    });
    await expectMapLabel(page.locator('.tac-replay-cipher-pct').first(), '25%');
  });

  test('portrait: analysis tools stay in the header and theme is centered with the footer buttons', async ({ page }) => {
    await page.goto('/');
    await page.locator('.home-card').first().click();
    await page.locator('[data-tab="cipherAnalysis"]').click();
    const toolbar = page.locator('#appHeader #cipherAnalysisTools');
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
