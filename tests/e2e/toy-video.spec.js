import { test, expect } from '@playwright/test';

const sdkUrl = 'https://s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
const toyPath = '/toy/pil-tactical-friend/test-release/';
const videoPages = 'https://www.bilibili.com/video/**';

test('Toy routes replay tutorials, deduction tutorials and site cards through the SDK', async ({ page, baseURL }) => {
  await page.route('https://**/*', route => route.fulfill({ status: 404, body: '' }));
  await page.route(`https://www.bilibilitoy.com${toyPath}**`, async route => {
    const { pathname, search } = new URL(route.request().url());
    const response = await route.fetch({ url: new URL(pathname.slice(toyPath.length) + search, baseURL).href });
    await route.fulfill({ response });
  });
  await page.route(sdkUrl, route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.toyRequests = [];
      window.toy = {
        isSupport: async ability => ability === 'navigate',
        navigate: async request => {
          window.toyRequests.push({ ...request, active: navigator.userActivation.isActive });
          if (window.failToyNavigation) throw new Error('Mock SDK error');
        }
      };`,
  }));
  await page.route(videoPages, route => route.fulfill({ body: 'Video fallback' }));

  await page.goto('https://www.bilibilitoy.com' + toyPath);
  await page.locator('.home-card').first().click();
  await page.locator('#tacTopTools [data-tool="replay"]').click();
  const tutorial = page.locator('.tac-replay-tutorials a').first();
  await tutorial.click();
  await page.locator('[data-tab="cipherAnalysis"]').click();
  await page.locator('[data-analysis-tool="deduce"]').click();
  await page.locator('.ded-rules > summary').click();
  await page.locator('#dedLawBtn').click();
  await page.locator('[data-tab="moreSites"]').click();
  const source = page.locator('.site-btn-source[href^="https://www.bilibili.com/video/"]').first();
  const sourceUrl = await source.getAttribute('href');
  await source.click();
  const requests = await page.evaluate(() => window.toyRequests);
  expect(requests).toEqual([
    { type: 'video', id: 'BV1Wy4y1371k', active: true },
    { type: 'video', id: 'BV1oauC6kEy9', active: true },
    { type: 'video', id: new URL(sourceUrl).pathname.split('/')[2], active: true },
  ]);

  await page.evaluate(() => { window.failToyNavigation = true; });
  await source.click();
  await expect(page).toHaveURL(sourceUrl);
});

test('standalone deployment keeps ordinary video links and does not load the Toy SDK', async ({ page, context }) => {
  const sdkRequests = [];
  page.on('request', request => { if (request.url() === sdkUrl) sdkRequests.push(request.url()); });
  await context.route('https://**/*', route => route.fulfill({ status: 404, body: '' }));
  await context.route(videoPages, route => route.fulfill({ body: 'Video page' }));
  await page.goto('/');
  await page.locator('.home-card').first().click();
  await page.locator('#tacTopTools [data-tool="replay"]').click();
  const tutorial = page.locator('.tac-replay-tutorials a').first();
  const href = await tutorial.getAttribute('href');
  const [video] = await Promise.all([context.waitForEvent('page'), tutorial.click()]);
  await expect(video).toHaveURL(href);
  expect(sdkRequests).toEqual([]);
});
