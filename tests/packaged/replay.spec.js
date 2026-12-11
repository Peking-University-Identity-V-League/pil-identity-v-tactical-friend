import { test, expect } from '@playwright/test';
import { files, writeReplayFolder } from '../fixtures/replay.js';
import { zipReplay } from '../fixtures/replay-archives.js';

test.use({ viewport: { width: 1600, height: 1400 } });

for (const useWorker of [true, false]) {
  test(`published replay loads role rules via ${useWorker ? 'the Worker' : 'the main-thread fallback'}`, async ({ page }, testInfo) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://**/*', route => route.fulfill(route.request().resourceType() === 'script'
      ? { contentType: 'application/javascript', body: '' }
      : {
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="750" height="644"/>',
      }));
    await page.addInitScript(enableWorker => {
      window.Worker = new Proxy(window.Worker, {
        construct(NativeWorker, args) {
          if (!String(args[0]).endsWith('/js/tactic/replay-data.js')) return new NativeWorker(...args);
          if (!enableWorker) throw new Error('Test main-thread replay parsing');
          const worker = new NativeWorker(...args);
          worker.addEventListener('message', ({ data }) => {
            if (data.replay) window.replayWorkerCompleted = true;
          });
          return worker;
        },
      });
    }, useWorker);

    await page.goto('/tactical-friend/');
    await page.locator('.home-card').first().click();
    await expect(page.locator('#tacCipherList .tac-cipher-row').first()).toBeVisible();
    const assets = JSON.parse(await page.locator('#pil-assets').textContent());
    const workerPath = assets['js/tactic/replay-data.js'];
    const rolePath = assets['js/tactic/replay-roles.js'];
    expect(rolePath).toMatch(/^\.\/_assets\/[a-f0-9]{64}\/js\/tactic\/replay-roles\.js$/);
    expect(rolePath.split('/')[2]).not.toBe(workerPath.split('/')[2]);
    await page.locator('.tac-tool[data-tool="replay"]').click();
    const folder = await writeReplayFolder(testInfo, 'replay', files({ props: true }));
    await page.locator('#tacReplayFolder').setInputFiles(folder);
    await page.locator('#tacReplayStart').click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible({ timeout: 25000 });
    await page.locator('#tacReplayScrub').evaluate(input => {
      input.value = '5.8';
      input.dispatchEvent(new Event('input'));
    });
    await expect(page.locator('.tac-replay-catapult')).toBeVisible();
    expect(await page.evaluate(() => window.replayWorkerCompleted === true)).toBe(useWorker);
    expect(errors).toEqual([]);
  });
}

test('published replay loads the archive reader and WASM via versioned assets', async ({ page }) => {
  const archiveAssets = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (/\/(libarchive(?:-binary)?|replay-archive-worker)\.js$/.test(path)) archiveAssets.push(path);
  });
  await page.route('https://**/*', route => route.abort());
  await page.goto('/tactical-friend/?lang=zh-CN');
  await page.locator('.home-card').first().click();
  await expect(page.locator('#tacCipherList .tac-cipher-row').first()).toBeVisible();
  await page.locator('.tac-tool[data-tool="replay"]').click();
  await page.locator('.side-btn[data-mode="zip"]').click();
  await page.locator('#tacReplayZip').setInputFiles({
    name: 'match.zip', mimeType: 'application/zip', buffer: zipReplay(files()),
  });
  await expect(page.locator('#tacReplayFileCheck')).toContainText('文件齐全');
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const unique = [...new Set(archiveAssets)];
  expect(unique).toHaveLength(3);
  for (const path of unique) expect(path).toMatch(/^\/tactical-friend\/_assets\/[a-f0-9]{64}\//);
});
