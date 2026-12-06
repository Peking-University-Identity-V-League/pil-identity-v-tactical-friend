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
  await page.locator('#tacTopTools [data-tool="replay"]').click();
  const tutorial = page.locator('.tac-replay-tutorials a').first();
  await tutorial.click();
  await page.locator('[data-tab="cipherAnalysis"]').click();
  await page.locator('[data-analysis-tool="deduce"]').click();
  await page.locator('[data-analysis-tool="deduce"]').click();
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
  await page.goto('https://www.bilibilitoy.com' + toyPath);
  await page.locator('.home-card').first().click();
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
