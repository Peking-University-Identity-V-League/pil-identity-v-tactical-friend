import { test, expect, tool } from './helpers.js';
import { files } from '../fixtures/replay.js';
import { rarReplay, zipReplay } from '../fixtures/replay-archives.js';

test('replay highlights each selected import mode with the same background', async ({ page }) => {
  await tool(page, 'replay');
  const selected = page.locator('.tac-replay-mode [aria-pressed="true"]');
  const background = await selected.evaluate(button => getComputedStyle(button).backgroundImage);
  expect(background).not.toBe('none');
  for (const mode of ['files', 'zip', 'rar', 'folder']) {
    const button = page.locator(`.tac-replay-mode [data-mode="${mode}"]`);
    await button.click();
    await expect(selected).toHaveCount(1);
    await expect(selected).toHaveAttribute('data-mode', mode);
    await expect(button).toHaveCSS('background-image', background);
  }
});

for (const { format, input, pack } of [
  { format: 'zip', input: 'Zip', pack: zipReplay },
  { format: 'rar', input: 'Rar', pack: rarReplay },
]) {
  test(`replay lists and parses a single ${format.toUpperCase()} archive`, async ({ page }) => {
    await tool(page, 'replay');
    await page.locator(`.side-btn[data-mode="${format}"]`).click();
    const start = page.locator('#tacReplayStart');
    const chooser = page.waitForEvent('filechooser');
    await page.locator('#tacReplayPick').click();
    const picked = await chooser;
    expect(picked.isMultiple()).toBe(false);
    expect(await picked.element().getAttribute('id')).toBe('tacReplay' + input);
    const entries = files().map(file => ({ ...file, name: 'match/' + file.name }));
    const archive = { name: 'match.' + format, mimeType: 'application/octet-stream', buffer: pack(entries) };
    await picked.setFiles(archive);
    await expect(page.locator('#tacReplayFileCheck')).toHaveText('文件齐全，请点击「开始解析」。');
    await expect(page.locator('#tacReplayFileList .tac-replay-file-name')).toHaveText([
      'game_info.txt', 'total_info.txt', 'battle_frames_snapshot_0.txt', 'battle_frames_snapshot_1.txt',
    ]);
    await expect(page.locator('#tacReplayTimeline')).toBeHidden();
    await page.getByRole('button', { name: '移除 total_info.txt' }).click();
    await expect(start).toBeDisabled();
    await expect(page.locator('#tacReplayFileCheck')).toHaveText('还需要 total_info.txt。');
    await page.locator('#tacReplay' + input).setInputFiles(archive);
    await expect(start).toBeEnabled();
    await start.click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  });
}

test('replay rejects an archive containing multiple matches', async ({ page }) => {
  await tool(page, 'replay');
  await page.locator('.side-btn[data-mode="zip"]').click();
  const entries = files().flatMap(file => ['first/', 'second/'].map(folder => ({ ...file, name: folder + file.name })));
  await page.locator('#tacReplayZip').setInputFiles({
    name: 'two.zip', mimeType: 'application/zip', buffer: zipReplay(entries),
  });
  await expect(page.locator('#tacReplayStatus')).toContainText('请每次只打包一局');
  await expect(page.locator('#tacReplayStart')).toBeDisabled();
});
