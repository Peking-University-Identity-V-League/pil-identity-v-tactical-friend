import { test, expect } from '@playwright/test';

const sdkUrl = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const toyPath = '/toy/pil-tactical-friend/test-release/';
const videoPages = 'https://www.bilibili.com/video/**';
const toyHome = 'https://www.bilibili.com/toy/dwrgqyxz/index.html';
const opusId = '1241171666570051585';
const opusUrl = `https://www.bilibili.com/opus/${opusId}/?from=toy#details`;

async function addOpusLink(page) {
  await page.evaluate(href => {
    const link = document.createElement('a');
    link.id = 'testOpusLink';
    link.href = href;
    link.target = '_blank';
    link.textContent = 'Bilibili post';
    document.body.append(link);
  }, opusUrl);
  return page.locator('#testOpusLink');
}

async function mockToy(page, baseURL, sdkScript) {
  await page.route('https://**/*', route => route.fulfill({ status: 404, body: '' }));
  await page.route(`https://www.bilibilitoy.com${toyPath}**`, async route => {
    const { pathname, search } = new URL(route.request().url());
    const response = await route.fetch({ url: new URL(pathname.slice(toyPath.length) + search, baseURL).href });
    await route.fulfill({ response });
  });
  await page.route(sdkUrl, route => route.fulfill({
    contentType: 'application/javascript',
    body: sdkScript,
  }));
}

test('Toy routes replay tutorials, deduction tutorials and site cards through the SDK', async ({ page, baseURL }) => {
  await mockToy(page, baseURL, `window.toyRequests = [];
      window.toy = {
        isSupport: async ability => ability === 'navigate',
        navigate: async request => {
          window.toyRequests.push({ ...request, active: navigator.userActivation.isActive });
          if (window.failToyNavigation) throw new Error('Mock SDK error');
        }
      };`);
  await page.route(videoPages, route => route.fulfill({ body: 'Video fallback' }));
  await page.route(toyHome, route => route.fulfill({ body: 'Toy fallback' }));

  await page.goto('https://www.bilibilitoy.com' + toyPath);
  await page.locator('.home-card').first().click();
  await expect(page.locator('#tacMapImage')).toHaveAttribute('src', /assets\/maps\//);
  await page.locator('#tacTopTools [data-tool="replay"]').click();
  const tutorial = page.locator('.tac-replay-tutorials a').first();
  await tutorial.click();
  await page.locator('[data-tab="zonesAndCiphers"]').click();
  const deduce = page.locator('[data-analysis-tool="deduce"]');
  await deduce.click();
  await expect(deduce).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#dedToolbar').getByRole('button', { name: '规律速查' }).click();
  await page.locator('#dedLawBtn').click();
  await page.locator('[data-tab="moreSites"]').click();
  const source = page.locator('.site-btn-source[href^="https://www.bilibili.com/video/"]').first();
  const sourceUrl = await source.getAttribute('href');
  await source.click();
  const profile = page.locator('.footer-contact a[href^="https://space.bilibili.com/"]');
  await profile.click();
  const toy = page.locator(`.site-btn-go[href="${toyHome}"]`);
  await toy.click();
  await page.locator('.site-btn-go[href="https://www.bilibili.com/toy/dwrgdraw"]').click();
  const requests = await page.evaluate(() => window.toyRequests);
  expect(requests).toEqual([
    { type: 'video', id: 'BV1Wy4y1371k', active: true },
    { type: 'video', id: 'BV1oauC6kEy9', active: true },
    { type: 'video', id: new URL(sourceUrl).pathname.split('/')[2], active: true },
    { type: 'space', id: '449052844', active: true },
    { type: 'toy', id: 'dwrgqyxz', active: true },
    { type: 'toy', id: 'dwrgdraw', active: true },
  ]);

  await page.evaluate(() => { window.failToyNavigation = true; });
  await toy.click();
  await expect(page).toHaveURL(toyHome);
});

test('Toy exports a PNG to the album and offers long-press saving if the SDK fails', async ({ page, baseURL }) => {
  await mockToy(page, baseURL, `window.toy = {
    isSupport: async ability => ability === 'saveImageToAlbum',
    saveImageToAlbum: async ({ base64Data }) => {
      if (window.failAlbumSave) throw new Error('Permission denied');
      window.savedImage = base64Data;
      return { localPath: 'mock.png' };
    }
  };`);
  await page.route('https://patchwiki.biligame.com/images/**', route => route.fulfill({
    contentType: 'image/svg+xml',
    headers: { 'access-control-allow-origin': '*' },
    body: '<svg xmlns="http://www.w3.org/2000/svg" width="750" height="644"><rect width="750" height="644" fill="#ccc"/></svg>',
  }));
  await page.goto('https://www.bilibilitoy.com' + toyPath);
  await page.locator('.home-card').first().click();
  await expect(page.locator('#tacMapImage')).toBeVisible();
  await page.locator('#tacExportBtn').click();
  await expect.poll(() => page.evaluate(() => window.savedImage?.slice(0, 30))).toMatch(/^data:image\/png;base64,/);
  await expect(page.locator('#tacSaveOverlay')).toBeHidden();
  await page.evaluate(() => { window.failAlbumSave = true; });
  await page.locator('#tacExportBtn').click();
  await expect(page.locator('#tacSaveOverlay')).toBeVisible();
});

test('Toy routes Bilibili posts through the SDK and preserves the original URL on failure', async ({ page, baseURL }) => {
  await mockToy(page, baseURL, `window.toy = {
    isSupport: async ability => ability === 'navigate',
    navigate: async request => {
      window.opusRequest = { ...request, active: navigator.userActivation.isActive };
      if (window.failToyNavigation) throw new Error('Mock SDK error');
    }
  };`);
  await page.route('https://www.bilibili.com/opus/**', route => route.fulfill({ body: 'Bilibili post' }));
  await page.goto('https://www.bilibilitoy.com' + toyPath);
  const link = await addOpusLink(page);
  await link.click();
  await expect.poll(() => page.evaluate(() => window.opusRequest)).toEqual({ type: 'opus', id: opusId, active: true });
  await page.evaluate(() => { window.failToyNavigation = true; });
  await link.click();
  await expect(page).toHaveURL(opusUrl);
});

test.describe('Toy external links inside the Bilibili app', () => {
  test.use({
    userAgent: 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) '
      + 'Chrome/120.0.0.0 Mobile Safari/537.36 BiliApp/7.0.0',
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });

  test('offers a copy prompt instead of navigating to an external site', async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async (text) => { window.__toyCopied = text; } },
      });
    });
    await mockToy(page, baseURL, `window.toy = {
      isSupport: async ability => ability === 'navigate',
      navigate: async () => {}
    };`);
    await page.goto('https://www.bilibilitoy.com' + toyPath);
    const overlay = page.locator('#toyLinkOverlay');
    await page.locator('.footer-brand-link').click();
    await expect(overlay).toBeVisible();
    await expect(page.locator('#toyLinkUrl')).toHaveValue('https://pkuidv.com/');
    await overlay.getByRole('button', { name: '关闭' }).click();
    await page.locator('.home-card').first().click();
    await page.locator('[data-tab="moreSites"]').click();

    const external = page.locator('.site-btn-go[href="https://pkuidv.com"]').first();
    await external.click();
    await expect(page).toHaveURL('https://www.bilibilitoy.com' + toyPath);
    await expect(overlay).toBeVisible();
    await expect(page.locator('.toy-link-title')).toHaveText('站外链接');
    await expect(page.locator('#toyLinkUrl')).toHaveValue('https://pkuidv.com/');

    await page.locator('#toyLinkCopy').click();
    await expect(overlay).toBeHidden();
    await expect(page.locator('#toastMessage')).toHaveText('链接已复制，请到浏览器中粘贴打开');
    expect(await page.evaluate(() => window.__toyCopied)).toBe('https://pkuidv.com/');

    // B站站内链接仍然交给 SDK，不弹复制框。
    await page.locator('.site-btn-source[href^="https://www.bilibili.com/video/"]').first().click();
    await expect(overlay).toBeHidden();
  });

  test('uses the copy prompt on the official deployment inside the app', async ({ page, baseURL }) => {
    const official = 'https://pkuidv.com/tactical-friend/';
    await page.route('https://**/*', route => route.fulfill({ status: 404, body: '' }));
    await page.route(`${official}**`, async route => {
      const response = await route.fetch({ url: new URL(route.request().url().slice(official.length), baseURL).href });
      await route.fulfill({ response });
    });
    await page.goto(official);
    const overlay = page.locator('#toyLinkOverlay');
    await page.locator('.footer-brand-link').click();
    await expect(overlay).toBeVisible();
    await expect(page.locator('#toyLinkUrl')).toHaveValue('https://pkuidv.com/');
    await overlay.getByRole('button', { name: '关闭' }).click();
    await page.locator('.footer-sponsor svg').click();
    await expect(page.locator('#toyLinkUrl')).toHaveValue('https://afdian.com/a/pkuidv');
    await expect(page).toHaveURL(official);
  });

  test('keeps the prompt open with the link selected when copying is unavailable', async ({ page, baseURL }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async () => { throw new Error('Clipboard denied'); } },
      });
      Object.defineProperty(document, 'execCommand', {
        configurable: true,
        value: () => false,
      });
    });
    await mockToy(page, baseURL, `window.toy = {
      isSupport: async ability => ability === 'navigate',
      navigate: async () => {}
    };`);
    await page.goto('https://www.bilibilitoy.com' + toyPath);
    await page.locator('.home-card').first().click();
    await page.locator('[data-tab="moreSites"]').click();
    await page.locator('.site-btn-go[href="https://pkuidv.com"]').first().click();

    await page.locator('#toyLinkCopy').click();
    const overlay = page.locator('#toyLinkOverlay');
    await expect(overlay).toBeVisible();
    await expect(page.locator('#toastMessage')).toHaveText('复制失败，请长按链接手动复制');
    const selected = await page.locator('#toyLinkUrl').evaluate((input) =>
      input.value.slice(input.selectionStart, input.selectionEnd));
    expect(selected).toBe('https://pkuidv.com/');
  });
});

test.describe('Toy mobile container', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test('uses SDK dimensions and insets for landscape and clears them in portrait', async ({ page, baseURL }) => {
    await mockToy(page, baseURL, `window.toy = {
      isSupport: async ability => ['getContainerState', 'onContainerChange'].includes(ability),
      getContainerState: async () => ({ orientation: 'landscape', viewport: { width: 780 }, safeArea: { left: 20, right: 10, bottom: 8 } }),
      onContainerChange: listener => { window.emitContainerState = listener; return () => {}; }
    };`);
    await page.goto('https://www.bilibilitoy.com' + toyPath);
    await page.locator('.home-card').first().click();
    const root = page.locator('html');
    const scale = () => root.evaluate(el => Number(el.style.getPropertyValue('--landscape-scale')));
    await expect.poll(scale).toBeCloseTo((780 - 50) / 1440, 3);
    await expect(root).toHaveCSS('--toy-safe-bottom', 'max(0px, 8px)');
    await page.waitForFunction(() => typeof window.emitContainerState === 'function');
    await page.evaluate(() => window.emitContainerState({ orientation: 'landscape', viewport: { width: 720 }, safeArea: { left: 10 } }));
    await expect.poll(scale).toBeCloseTo((720 - 30) / 1440, 3);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(root).not.toHaveClass(/mobile-landscape-scaled/);
    await expect.poll(() => root.evaluate(el => el.style.getPropertyValue('--safe-l'))).toBe('');
  });
});

test('standalone deployment keeps ordinary links and does not load the Toy SDK', async ({ page, context }) => {
  const sdkRequests = [];
  page.on('request', request => { if (request.url() === sdkUrl) sdkRequests.push(request.url()); });
  await context.route('https://**/*', route => route.fulfill({ status: 404, body: '' }));
  await context.route(videoPages, route => route.fulfill({ body: 'Video page' }));
  await context.route('https://space.bilibili.com/**', route => route.fulfill({ body: 'Profile page' }));
  await context.route(toyHome, route => route.fulfill({ body: 'Toy page' }));
  await context.route('https://www.bilibili.com/opus/**', route => route.fulfill({ body: 'Bilibili post' }));
  await page.goto('/');
  await page.locator('.home-card').first().click();
  await expect(page.locator('#tacMapImage')).toHaveAttribute('src', /assets\/maps\//);
  await page.locator('#tacTopTools [data-tool="replay"]').click();
  const tutorial = page.locator('.tac-replay-tutorials a').first();
  const href = await tutorial.getAttribute('href');
  const [video] = await Promise.all([context.waitForEvent('page'), tutorial.click()]);
  await expect(video).toHaveURL(href);
  await page.locator('[data-tab="moreSites"]').click();
  for (const link of [page.locator('.footer-contact a[href^="https://space.bilibili.com/"]'),
    page.locator(`.site-btn-go[href="${toyHome}"]`), await addOpusLink(page)]) {
    const href = await link.getAttribute('href');
    const [popup] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await expect(popup).toHaveURL(href);
  }
  expect(sdkRequests).toEqual([]);
});
