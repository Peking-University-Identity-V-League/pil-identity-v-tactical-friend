import { existsSync, readFileSync } from 'node:fs';
import { test, expect, tab } from './helpers.js';
import { DEFAULT_SITE, MORE_SITE_CATEGORIES } from '../../js/data/sites.js';

const labels = JSON.parse(readFileSync(new URL('../../locales/zh-CN.json', import.meta.url), 'utf8'));

for (const mobile of [false, true]) {
  test.describe(`WeChat mini programs on ${mobile ? 'Bilibili mobile' : 'desktop'}`, () => {
    if (mobile) test.use({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 13) Chrome/120.0.0.0 Mobile Safari/537.36 BiliApp/7.0.0',
    });

    test('copies each flagged destination without navigating', async ({ page }) => {
      await page.evaluate(async () => {
        const { MORE_SITE_CATEGORIES } = await import('/js/data/sites.js');
        const { renderMoreSites } = await import('/js/more-sites.js');
        MORE_SITE_CATEGORIES[0].sites = [
          { id: 1, url: '小程序甲', source: 'https://example.com/', flag_wechat: { url: true, source: false } },
          { id: 2, url: '小程序乙', source: '来源小程序乙', flag_wechat: { url: true, source: true } },
          { id: 3, url: 'https://example.com/', source: '来源小程序丙', flag_wechat: { url: false, source: true } },
        ];
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true, value: { writeText: async value => { window.copiedSite = value; } },
        });
        renderMoreSites();
      });
      await tab(page, 'moreSites');
      const cards = page.locator('.more-sites-panel').first().locator('.site-card');
      const normalSource = cards.nth(0).locator('.site-btn-source');
      await expect(normalSource).toHaveAttribute('href', 'https://example.com/');
      for (const index of [1, 2]) {
        const wechatSource = cards.nth(index).locator('.site-btn-source');
        await expect(wechatSource).toHaveClass(/site-btn-source-wechat/);
        await expect(wechatSource.locator('svg')).toBeVisible();
      }
      await expect(cards.nth(2).locator('.site-btn-go')).toHaveAttribute('href', 'https://example.com/');
      const originalPage = page.url();
      for (const [index, selector, value] of [
        [0, '.site-btn-go', '小程序甲'],
        [0, '.site-card-url', '小程序甲'],
        [1, '.site-btn-source', '来源小程序乙'],
        [2, '.site-btn-source', '来源小程序丙'],
      ]) {
        const action = cards.nth(index).locator(selector);
        await action.click();
        const dialog = page.getByRole('dialog', { name: '微信小程序' });
        await expect(dialog).toBeVisible();
        await expect(dialog.getByRole('textbox')).toHaveValue(value);
        await dialog.getByRole('button', { name: '复制小程序名称' }).click();
        await expect(dialog).toBeHidden();
        expect(await page.evaluate(() => window.copiedSite)).toBe(value);
        await expect(page).toHaveURL(originalPage);
      }
    });
  });
}

test('more sites styles source buttons by platform', async ({ page }) => {
  await page.evaluate(async () => {
    const { MORE_SITE_CATEGORIES } = await import('/js/data/sites.js');
    const { renderMoreSites } = await import('/js/more-sites.js');
    MORE_SITE_CATEGORIES[0].sites = [
      'https://www.bilibili.com/video/BV1Wy4y1371k',
      'https://space.bilibili.com/449052844',
      'https://www.bilibili.com/opus/1133885745739595785',
      'https://www.bilibili.com/toy/dwrgdraw',
      'https://www.bilibili.com.example.org/opus/1133885745739595785',
      'https://www.bilibili.com/',
      'https://v.douyin.com/video',
      'https://www.tiktok.com/@creator/video/123',
      'https://xhslink.cn/o/post',
      'https://xhslink.com/post',
      'https://www.xiaohongshu.com/explore/post',
      'https://www.douyin.com.example.org/video',
      'https://mp.weixin.qq.com/s/example',
      'https://x.com/example',
      'https://mp.weixin.qq.com.example.org/s/example',
      'https://x.com.example.org/example',
    ].map((source, index) => ({ id: index + 1, source, url: 'https://www.bilibili.com/toy/dwrgdraw' }));
    renderMoreSites();
  });
  await tab(page, 'moreSites');
  const panel = page.locator('.more-sites-panel').first();
  const colors = await page.locator('.tac-replay-tutorials .law-btn').first().evaluate(button => {
    const { color, borderColor, backgroundColor } = getComputedStyle(button);
    return { color, borderColor, backgroundColor };
  });
  const sources = panel.locator('.site-btn-source');
  for (const index of [0, 1, 2, 3, 6, 7, 8, 9, 10, 12, 13]) {
    const source = sources.nth(index);
    await expect(source.locator('svg:first-child')).toHaveAttribute('aria-hidden', 'true');
    await expect(source).toHaveAccessibleName('来源');
  }
  for (const index of [0, 1, 2, 3]) {
    await expect(sources.nth(index)).toHaveCSS('color', colors.color);
    await expect(sources.nth(index)).toHaveCSS('border-color', colors.borderColor);
    await expect(sources.nth(index)).toHaveCSS('background-color', colors.backgroundColor);
  }
  await expect(sources.nth(4)).not.toHaveCSS('color', colors.color);
  await expect(sources.nth(5)).not.toHaveCSS('color', colors.color);
  const douyinColors = await page.locator('#dedLawBtnDouyin').evaluate(button => {
    const { color, borderColor, backgroundImage } = getComputedStyle(button);
    return { color, borderColor, backgroundImage };
  });
  for (const index of [6, 7, 13]) {
    await expect(sources.nth(index)).toHaveCSS('color', douyinColors.color);
    await expect(sources.nth(index)).toHaveCSS('border-color', douyinColors.borderColor);
    await expect(sources.nth(index)).toHaveCSS('background-image', douyinColors.backgroundImage);
  }
  for (const index of [8, 9, 10]) {
    await expect(sources.nth(index)).toHaveCSS('color', 'rgb(255, 97, 119)');
    await expect(sources.nth(index)).toHaveCSS('border-color', 'rgba(255, 36, 66, 0.5)');
  }
  const wechat = sources.nth(12);
  await expect(wechat).toHaveCSS('color', 'rgb(71, 220, 138)');
  await expect(wechat).toHaveCSS('border-color', 'rgba(7, 193, 96, 0.5)');
  await expect(wechat).toHaveAttribute('href', 'https://mp.weixin.qq.com/s/example');
  for (const index of [11, 14, 15]) {
    await expect(sources.nth(index).locator('svg')).toHaveCount(0);
  }
  await expect(panel.locator('.site-btn-go').first()).not.toHaveCSS('color', colors.color);
  await page.locator('#themeToggle').click();
  await expect(sources.nth(6)).toHaveCSS('background-image', douyinColors.backgroundImage);
  await expect(sources.nth(8)).toHaveCSS('color', 'rgb(208, 22, 60)');
  await expect(wechat).toHaveCSS('color', 'rgb(8, 122, 66)');
});

test('more sites highlights its tab and groups sites into four columns per desktop card', async ({ page }) => {
  const tacticTab = page.locator('.tab-btn[data-tab="tactic"]');
  const activeBackground = await tacticTab.evaluate(button => getComputedStyle(button).backgroundImage);
  expect(activeBackground).not.toBe('none');
  await tab(page, 'moreSites');
  await expect(page.locator('.tab-btn[data-tab="moreSites"]')).toHaveCSS('background-image', activeBackground);
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('#tacticView')).toBeHidden();
  await expect(page.locator('#zonesAndCiphersView')).toBeHidden();

  const categories = page.locator('#moreSitesCategories .more-sites-panel');
  const titles = MORE_SITE_CATEGORIES.map(({ titleKey }) => labels[titleKey]);
  await expect(categories.locator('h2 .ded-sec-zh')).toHaveText(titles);
  const toolbar = page.locator('#appHeader .header-right > #moreSitesTools:has(~ #themeToggle)');
  await expect(toolbar.locator('button')).toHaveText([
    '全部', ...MORE_SITE_CATEGORIES.map(({ labelKey, titleKey }) => labels[labelKey || titleKey]),
  ]);
  await expect(toolbar.locator('[aria-controls="more-sites-pil"]')).toHaveText('PIL');
  await expect(toolbar.locator('[aria-controls="more-sites-banpick"]')).toHaveText('禁选');
  const pil = page.locator('[data-site-category="pil"]');
  await expect(pil.locator('.more-sites-note')).toHaveText(labels['ui.moreSites.category.pil.note']);
  await expect(page.locator('[data-site-category="data"] .more-sites-note')).toHaveText(labels['ui.moreSites.note']);
  await expect(page.locator('[data-site-category="banpick"] .more-sites-note')).toHaveText(labels['ui.moreSites.category.banpick.note']);
  await expect(pil.locator('.site-btn-go[href="https://pkuidv.com"]')).toHaveCount(1);
  await expect(pil.locator('.site-btn-go[href="https://pkuidv.com/lottery"]')).toHaveCount(1);
  const expectedPreviews = MORE_SITE_CATEGORIES.flatMap(({ id, sites }) => sites.map(site =>
    ['webp', 'jpg', 'png'].map(extension => `assets/sites/site_${id}_${site.id}.${extension}`)
      .find(path => existsSync(new URL(`../../${path}`, import.meta.url))) ?? DEFAULT_SITE.img));
  const previews = categories.locator('.site-card-img');
  await previews.evaluateAll(images => images.forEach(img => { img.loading = 'eager'; }));
  await expect.poll(() => previews.evaluateAll(images => images.map(img =>
    img.complete && img.naturalWidth > 0 ? img.getAttribute('src') : null))).toEqual(expectedPreviews);
  for (const { id, sites } of MORE_SITE_CATEGORIES) {
    const group = page.locator(`[data-site-category="${id}"]`);
    await expect(group.locator('.site-card')).toHaveCount(sites.length);
    if (sites.length) await expect(group.locator('.site-card-number')).toHaveText(sites.map((_, i) => String(i + 1)));
    await expect(group.locator('.site-card-recommendation')).toHaveCount(sites.filter(site => site.recommend === true).length);
  }

  const matchGrid = page.locator('[data-site-category="match"] .site-grid');
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(4);

  await expect(categories.locator('summary')).toHaveCount(0);
  await expect(pil.locator('.site-grid')).toBeVisible();
  await toolbar.locator('[aria-controls="more-sites-match"]').click();
  await expect(categories.filter({ visible: true })).toHaveCount(1);
  await expect(matchGrid).toBeVisible();
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(8);
  await toolbar.getByRole('button', { name: '全部' }).click();
  await expect(categories.filter({ visible: true })).toHaveCount(MORE_SITE_CATEGORIES.length);

  const toolkitUrl = 'https://website.homeworkkun.top';
  const toolkit = page.locator('[data-site-category="data"] .site-card').filter({
    has: page.locator(`.site-btn-go[href="${toolkitUrl}"]`),
  });
  const toolkitSite = MORE_SITE_CATEGORIES.find(({ id }) => id === 'data').sites.find(({ url }) => url === toolkitUrl);
  await expect(toolkit.locator('.site-card-img')).toHaveAttribute('src', `assets/sites/site_data_${toolkitSite.id}.webp`);
  await expect(toolkit.locator('.site-card-date')).toHaveText(`发布日期：${toolkitSite.time || DEFAULT_SITE.time}`);
  await expect(pil.locator('.site-card-url + .site-card-date').first()).toHaveText('发布日期：2026-10-27');
  await expect(toolkit.locator('.site-card-name')).toHaveText('作业君的小工具');
  await expect(toolkit.locator('.site-card-recommendation')).toHaveText('推荐');
  await expect(toolkit.locator('.site-card-number')).toHaveCSS('background-color', 'rgb(255, 211, 79)');
  await expect(toolkit.locator('.site-card-number')).toHaveCSS('width', '32px');
  await expect(toolkit.locator('.site-card-recommendation')).toHaveCSS('background-color', 'rgb(255, 211, 79)');
  expect(await toolkit.locator('.site-card-recommendation').evaluate(badge =>
    getComputedStyle(badge, '::before').backgroundColor)).toBe('rgb(203, 25, 47)');
  await expect(toolkit.locator('.site-card-recommendation')).toHaveCSS('clip-path', /^polygon\(/);
  await expect(toolkit.locator('.site-card-url')).toHaveText('website.homeworkkun.top');
  await expect(toolkit.locator('.site-btn-source')).toHaveAttribute('href', toolkitSite.source);
  await expect(toolkit.locator('.site-btn-go')).toHaveAttribute('href', toolkitUrl);
  await expect(toolkit.locator('.site-btn-go')).toHaveAttribute('title', `前往 ${toolkitUrl}`);

  // 每张卡片都有来源和前往操作，微信小程序使用复制按钮。
  const configuredSites = MORE_SITE_CATEGORIES.flatMap(({ sites }) => sites);
  for (const [cls, key] of [['.site-btn-source', 'source'], ['.site-btn-go', 'url']]) {
    const links = categories.locator(cls);
    await expect(links).toHaveCount(configuredSites.length);
    for (const [index, site] of configuredSites.entries()) {
      const action = links.nth(index);
      if (site.flag_wechat?.[key] === true) {
        await expect(action).toHaveAttribute('aria-haspopup', 'dialog');
        await expect(action).not.toHaveAttribute('href');
      } else {
        await expect(action).toHaveAttribute('href', site[key]?.trim() || DEFAULT_SITE[key]);
        await expect(action).toHaveAttribute('target', '_blank');
      }
    }
  }

  // 切走再切回，页签状态正常
  await tab(page, 'tactic');
  await expect(page.locator('#moreSitesView')).toBeHidden();
  await expect(toolbar).toBeHidden();
  await tab(page, 'moreSites');
  await expect(page.locator('#moreSitesView')).toBeVisible();
  await expect(page.locator('.tab-btn[data-tab="moreSites"]')).toHaveClass(/active/);
  await page.setViewportSize({ width: 600, height: 900 });
  expect(await matchGrid.evaluate(grid => getComputedStyle(grid).gridTemplateColumns.split(' ').length)).toBe(3);
});

test('more sites maintains reading order while continuing both columns between groups', async ({ page }) => {
  await tab(page, 'moreSites');
  const categories = page.locator('#moreSitesCategories');
  const geometry = () => categories.evaluate(container => {
    const { left, top, width, height } = container.getBoundingClientRect();
    const panels = [...container.children].map(panel => {
      const rect = panel.getBoundingClientRect();
      return { id: panel.dataset.siteCategory, group: panel.dataset.siteGroup, left: rect.left - left, top: rect.top - top, height: rect.height };
    });
    return { panels, width, height, gap: parseFloat(getComputedStyle(container).rowGap) };
  });
  await expect.poll(async () => (await geometry()).panels[1].left).toBeGreaterThan(0);
  const { panels, width, height, gap } = await geometry();
  expect(panels.map(panel => panel.group)).toEqual(['1', '1', '1', '2', '2', '2', '3', '3']);
  const columns = [0, 0];
  for (const panel of panels) {
    const column = columns[0] <= columns[1] ? 0 : 1;
    expect(panel.left).toBeCloseTo(column * (width + gap) / 2, 1);
    expect(panel.top).toBeCloseTo(columns[column], 1);
    columns[column] += panel.height + gap;
  }
  const readingOrder = [...panels].sort((a, b) => a.top - b.top || a.left - b.left).map(panel => panel.id);
  expect(readingOrder).toEqual(panels.map(panel => panel.id));
  expect(readingOrder.indexOf('banpick')).toBeLessThan(readingOrder.indexOf('entertainment'));
  expect(height).toBeCloseTo(Math.max(...columns) - gap, 1);

  await page.setViewportSize({ width: 390, height: 900 });
  const mobile = await geometry();
  let top = 0;
  for (const panel of mobile.panels) {
    expect(panel.left).toBe(0);
    expect(panel.top).toBeCloseTo(top, 1);
    top += panel.height + mobile.gap;
  }
});

test('more sites restores the selected category filter across reloads', async ({ page }) => {
  await tab(page, 'moreSites');
  const all = page.locator('#moreSitesTools [data-site-filter="all"]');
  const competition = page.locator('#moreSitesTools [data-site-filter="competition"]');
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await competition.click();
  await tab(page, 'tactic');
  await tab(page, 'moreSites');
  await expect(competition).toHaveAttribute('aria-pressed', 'true');

  await page.reload();
  await page.locator('.home-card').first().click();
  await tab(page, 'moreSites');
  await expect(competition).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.more-sites-panel:visible')).toHaveAttribute('id', 'more-sites-competition');
  await page.setViewportSize({ width: 390, height: 900 });
  const grid = page.locator('#more-sites-competition .site-grid');
  expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(3);
  await all.click();
  await expect(all).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.more-sites-panel:visible')).toHaveCount(MORE_SITE_CATEGORIES.length);
});

test('more sites aligns corresponding card fields when titles wrap', async ({ page }) => {
  await tab(page, 'moreSites');
  await page.locator('#footerLangBtn').click();
  await page.getByRole('menuitem', { name: 'English', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-US');
  const cards = page.locator('#more-sites-entertainment .site-card');
  await expect(cards.first()).toBeVisible();
  const names = cards.locator('.site-card-name');
  await names.first().evaluate(name => { name.textContent = 'Essence'; });
  await names.nth(1).evaluate(name => { name.textContent = 'Identity V Crossover Essences Archive'; });

  for (const [width, columns] of [[1600, 4], [390, 3], [320, 3]]) {
    await page.setViewportSize({ width, height: 900 });
    const row = await cards.evaluateAll((list, columns) => list.slice(0, columns).map(card => ({
      top: card.getBoundingClientRect().top,
      fields: [...card.children].map(field => field.getBoundingClientRect().top),
      actionsFit: card.querySelector('.site-card-actions').scrollWidth <= card.querySelector('.site-card-actions').clientWidth,
    })), columns);
    expect(row).toHaveLength(columns);
    expect(row.every(card => card.top === row[0].top && card.actionsFit)).toBe(true);
    for (const card of row) expect(card.fields).toEqual(row[0].fields);
    const lineCount = await names.nth(1).evaluate(name => {
      const range = document.createRange();
      range.selectNodeContents(name);
      return range.getClientRects().length;
    });
    expect(lineCount).toBeGreaterThan(1);
  }
});

test('more sites resumes the category reached by scrolling after switching tabs or reopening', async ({ page }) => {
  await tab(page, 'moreSites');
  const competition = page.locator('#more-sites-competition');
  const gapBelowHeader = () => competition.evaluate(panel =>
    Math.round(panel.getBoundingClientRect().top - document.getElementById('appHeader').getBoundingClientRect().bottom));

  await competition.evaluate(panel => {
    panel.scrollIntoView({ block: 'start', behavior: 'instant' });
    window.scrollBy({ top: 25, behavior: 'instant' });
  });
  await expect.poll(gapBelowHeader).toBeLessThan(0);
  await tab(page, 'tactic');
  await tab(page, 'moreSites');
  await expect.poll(gapBelowHeader).toBe(12);

  await page.reload();
  await page.locator('.home-card').first().click();
  await tab(page, 'moreSites');
  await expect.poll(gapBelowHeader).toBe(12);
});

test('more sites falls back for missing fields and images that fail to load', async ({ page }) => {
  const previewBody = readFileSync(new URL('../../assets/sites/site_default.webp', import.meta.url));
  await page.route(/\/assets\/sites\/site_pil_[23]\.(webp|jpg|png)$/, route => {
    const path = new URL(route.request().url()).pathname;
    return /_2\.jpg$|_3\.png$/.test(path)
      ? route.fulfill({ contentType: 'image/webp', body: previewBody })
      : route.fulfill({ status: 404 });
  });
  await tab(page, 'moreSites');
  await page.evaluate(async () => {
    const { MORE_SITE_CATEGORIES } = await import('/js/data/sites.js');
    const { renderMoreSites } = await import('/js/more-sites.js');
    MORE_SITE_CATEGORIES[0].sites.push(
      { url: ' ', source: null },
      { id: 999, url: 'https://pkuidv.com' },
    );
    renderMoreSites();
  });
  const cards = page.locator('[data-site-category="pil"] .site-card');
  const empty = cards.nth(-2);
  const brokenPreview = cards.last();
  await expect(empty.locator('.site-card-name')).toHaveText('未命名网站');
  await expect(empty.locator('.site-card-date')).toHaveText(`发布日期：${DEFAULT_SITE.time}`);
  await expect(empty.locator('.site-btn-go')).toHaveAttribute('href', DEFAULT_SITE.url);
  await expect(empty.locator('.site-btn-source')).toHaveAttribute('href', DEFAULT_SITE.source);
  await expect(brokenPreview.locator('.site-card-name')).toHaveText('未命名网站');
  await expect(brokenPreview.locator('.site-btn-go')).toHaveAttribute('href', 'https://pkuidv.com');
  for (const card of [empty, brokenPreview]) {
    const preview = card.locator('.site-card-img');
    await preview.evaluate(img => { img.loading = 'eager'; });
    await expect(preview).toHaveAttribute('src', DEFAULT_SITE.img);
    expect(await preview.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
  }
  for (const file of ['site_pil_2.jpg', 'site_pil_3.png']) {
    const card = cards.filter({ has: page.locator('.site-card-name', {
      hasText: labels[`ui.moreSites.${file.split('.')[0]}.name`],
    }) });
    const preview = card.locator('.site-card-img');
    await preview.evaluate(img => { img.loading = 'eager'; });
    await expect(preview).toHaveAttribute('src', 'assets/sites/' + file);
    expect(await preview.evaluate(async img => { await img.decode(); return img.naturalWidth; })).toBeGreaterThan(0);
  }
});
