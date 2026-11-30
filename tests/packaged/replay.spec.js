import { test, expect } from '@playwright/test';
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import { join } from 'node:path';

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
    const source = new URL('../../replay_reference/01/', import.meta.url);
    const folder = testInfo.outputPath('replay');
    await mkdir(folder, { recursive: true });
    await Promise.all((await readdir(source)).filter(name => name.endsWith('.json')).map(name =>
      copyFile(new URL(name, source), join(folder, name.replace(/\.json$/, '.txt')))));
    await page.locator('#tacReplayFolder').setInputFiles(folder);
    await page.locator('#tacReplayStart').click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible({ timeout: 25000 });
    expect(await page.evaluate(() => window.replayWorkerCompleted === true)).toBe(useWorker);
    expect(errors).toEqual([]);
  });
}
