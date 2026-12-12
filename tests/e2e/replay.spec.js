import { join } from 'node:path';
import { readFile } from 'node:fs/promises';
import { clickPoint, expect, pickRole, read, switchMap, tab, test, tool } from './helpers.js';
import { files, writeReplayFolder } from '../fixtures/replay.js';

for (const survivorCount of [1, 2, 3]) {
  test(`replay imports one hunter versus ${survivorCount} survivors`, async ({ page }, testInfo) => {
    await tool(page, 'replay');
    const folder = await writeReplayFolder(testInfo, 'small-roster', files({ zoneSelection: false, survivorCount }));
    await page.locator('#tacReplayFolder').setInputFiles(folder);
    await page.locator('#tacReplayStart').click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible();
    await page.locator('#tacReplayToolbar').getByRole('button', { name: '信息', exact: true }).click();
    await expect(page.locator('#tacReplayPlayers tr')).toHaveCount(1 + survivorCount);
  });
}

test('replay filters players, moving objects and their ranges by floor while seeking', async ({ page }) => {
  const replay = JSON.parse(await readFile(new URL('../../replay_reference/replay_06.json', import.meta.url), 'utf8'));
  const start = replay.playbackStart + 120;
  replay.roleObjects.push(
    { type: 'airbag', uid: -1, xy: [0.4, 0.6], start, end: null, height: -65 },
    {
      type: 'cat', uid: -2, xy: [0.4, 0.6], start, end: null, height: 0,
      catMotion: [[start, 0.4, 0.6, 0, 0, null, 0], [start + 3, 0.42, 0.6, 0, 0, null, 65]],
      catFields: { paralysis: [[start, 3, 0, start + 30]] },
    },
  );
  await page.route('**/replay_reference/replay_06.json', route => route.fulfill({ json: replay }));
  await tool(page, 'replay');
  await page.locator('#tacReplayTryDemo').click();
  await page.getByRole('button', { name: '示例06', exact: true }).click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  const floor = page.locator('#tacHospitalFloors');
  const antiquarian = page.locator('.tac-replay-player[title^="古董商"]');
  const airbag = page.locator('.tac-replay-airbag');
  const cat = page.locator('.tac-replay-cat');
  const range = page.locator('.tac-replay-cat-paralysis-range');

  await seek('122');
  await expect(antiquarian).toBeVisible();
  await expect(airbag).toBeVisible();
  await expect(cat).toBeVisible();
  await floor.selectOption('upper');
  await expect(antiquarian).toBeVisible();
  await expect(airbag).toBeHidden();
  await expect(cat).toBeHidden();
  await expect(range).toBeHidden();
  await seek('124');
  await expect(cat).toBeVisible();
  await expect(range).toBeVisible();
  await seek('138');
  await expect(antiquarian).toBeHidden();
  await floor.selectOption('ground');
  await expect(antiquarian).toBeVisible();
  await expect(cat).toBeHidden();
  await floor.selectOption('basement');
  await expect(antiquarian).toBeHidden();
  await expect(airbag).toBeVisible();
  await expect(cat).toBeHidden();
});

test('replay import clears tactical fixed spawns and shows only recorded Smiley Face parts', async ({ page }, testInfo) => {
  await switchMap(page, 8);
  const roles = [
    ['photographer', '显示照相机点位'],
    ['madEyes', '显示控制台点位'],
    ['professor', '显示开局鳞片点位'],
    ['smileyFace', '显示开局零件点位'],
  ];
  const settings = page.locator('#tacManageList');
  for (const [index, [role, label]] of roles.entries()) {
    await tool(page, 'roles');
    await pickRole(page, role);
    await clickPoint(page, 0.14 + index * 0.2, 0.35);
    await tool(page, 'select');
    await clickPoint(page, 0.14 + index * 0.2, 0.35);
    await settings.getByRole('checkbox', { name: label }).check();
    if (role === 'madEyes') await settings.getByRole('checkbox', { name: /显示可控制范围/ }).check();
  }
  await expect(page.locator('.tac-fixed-spawn')).not.toHaveCount(0);
  await expect(page.locator('.tac-fixed-spawn-range')).not.toHaveCount(0);

  await switchMap(page, 0);
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'smiley-parts', files({ smileyParts: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  const recordedParts = page.locator('.tac-replay-smiley-part');
  await expect(recordedParts).toHaveCount(1);
  await expect(recordedParts.first()).toBeVisible();
  await expect(page.locator('.tac-fixed-spawn, .tac-fixed-spawn-range')).toHaveCount(0);
  expect((await read(page)).board.tokens.map(({ role, showFixedSpawns, showFixedSpawnRange }) =>
    [role, showFixedSpawns, showFixedSpawnRange])).toEqual(roles.map(([role]) => [role, false, false]));

  await tool(page, 'select');
  for (const [index, [, label]] of roles.entries()) {
    await clickPoint(page, 0.14 + index * 0.2, 0.35);
    await expect(settings.getByRole('checkbox', { name: label })).not.toBeChecked();
  }
});

test('replay folder import checks files, jumps to a cipher event and transfers selected roles with undo', async ({ page }, testInfo) => {
  await expect(page.locator('#tacCipherCard')).toBeVisible();
  await tool(page, 'replay');
  await expect(page.locator('#tacCipherCard')).toBeHidden();
  const toolbar = page.locator('#tacReplayToolbar');
  const importPanel = toolbar.getByRole('button', { name: '导入', exact: true });
  const infoPanel = toolbar.getByRole('button', { name: '信息', exact: true });
  const matchPanel = toolbar.getByRole('button', { name: '对局', exact: true });
  await expect(importPanel).toHaveAttribute('aria-pressed', 'true');
  await expect(infoPanel).toBeDisabled();
  await expect(matchPanel).toBeDisabled();
  const timeline = page.locator('#tacReplayTimeline');
  const footer = page.locator('.footer');
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  const input = page.locator('#tacReplayFolder');
  const filesInput = page.locator('#tacReplayFiles');
  const pick = page.locator('#tacReplayPick');
  const selectFolder = async (name, entries) => {
    const path = await writeReplayFolder(testInfo, name, entries);
    await input.setInputFiles(path);
  };
  const recording = files();
  await expect(page.locator('#tacReplayImportCard input[type=file]')).toHaveCount(4);
  await expect(pick).toHaveText('添加文件夹');
  await expect(page.locator('#tacReplaySelection')).toHaveText('尚未选择文件');
  const importCard = page.locator('#tacReplayImportCard');
  await expect(importCard.locator('hr')).toBeVisible();
  await expect(importCard).toContainText('如何获取回放文件？');
  await expect(importCard.getByRole('link', { name: '移动端' }))
    .toHaveAttribute('href', 'https://www.bilibili.com/video/BV1Wy4y1371k');
  await expect(importCard.getByRole('link', { name: 'PC端' }))
    .toHaveAttribute('href', 'https://www.bilibili.com/video/BV1CQ4y1K7us');
  const help = importCard.getByRole('button', { name: '导入须知' });
  const dialog = page.getByRole('dialog', { name: '导入须知' });
  await help.click();
  await expect(dialog).toContainText('1、回放只在本地读取解析，不会上传服务器。支持一名监管者对一名或多名求生者的对局。');
  await expect(dialog).toContainText('2、通常回放的前十秒为加载阶段，如果开局人物长时间不动，是正常现象。');
  await expect(dialog).toContainText('3、文件夹内需要有以下文件：');
  await expect(dialog).toContainText('battle_frames_snapshot_**.txt');
  await expect(dialog).toContainText('4、没有回放文件？');
  await expect(dialog.getByRole('button', { name: '点我体验' })).toBeVisible();
  await dialog.getByRole('button', { name: '关闭' }).click();
  await expect(dialog).toBeHidden();
  await expect(help).toBeFocused();
  await selectFolder('incomplete', recording.filter(file => !file.name.endsWith('_0.txt')));
  await expect(page.locator('#tacReplaySelection')).toContainText('「incomplete」');
  await expect(page.locator('#tacReplayFileList li')).toHaveCount(recording.length - 1);
  await expect(page.locator('#tacReplayStart')).toBeDisabled();
  await expect(page.locator('#tacReplayFileCheck')).toHaveText('还需要 battle_frames_snapshot_0.txt。');
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  await selectFolder('complete', recording);
  await expect(page.locator('#tacReplayFileList li')).toHaveCount(recording.length);
  await expect(page.locator('#tacReplayStart')).toBeEnabled();
  await expect(page.locator('#tacReplayInfoCard')).toBeHidden();
  await page.locator('#tacReplayStart').click();
  await expect(timeline).toBeVisible();
  await expect(timeline).toHaveCSS('position', 'fixed');
  await expect(timeline).toHaveCSS('bottom', '0px');
  await expect(footer).toBeHidden();
  const matchControls = page.locator('#tacReplayMatchCard .tac-replay-match-controls');
  const cardPlay = matchControls.locator('#tacReplayCardPlay');
  const cardSpeed = matchControls.getByRole('combobox', { name: '倍速' });
  await expect(cardPlay).toBeVisible();
  await expect(matchControls.getByRole('button', { name: '将此刻置入战术面板' })).toBeVisible();
  await expect(timeline.locator('#tacReplayAdd')).toHaveCount(0);
  await expect(matchPanel).toHaveAttribute('aria-pressed', 'true');
  await expect(importCard).toBeHidden();
  await expect(page.locator('#tacReplayInfoCard')).toBeHidden();
  const cipherCard = page.locator('#tacReplayCipherCard');
  await expect(cipherCard).toBeVisible();
  const machines = cipherCard.locator('#tacReplayCiphers li');
  await expect(machines).toHaveCount(7);
  await expect(machines.first()).toContainText('无进度');
  await cipherCard.locator('summary').click();
  await expect(machines.first()).toBeHidden();
  await cipherCard.locator('summary').click();
  const seek = at => page.locator('#tacReplayScrub').evaluate((control, time) => {
    control.value = time;
    control.dispatchEvent(new Event('input'));
  }, at);
  await seek('5.51');
  await expect(machines.first().locator(':scope > .tac-cipher-row-slider + .tac-cipher-row-val')).toHaveText('25.0%');
  await expect(machines.first()).toContainText('玩具商');
  await expect(machines.first().locator('.tac-replay-cipher-time')).toContainText('还需');
  await seek('6.51');
  await expect(machines.first()).toContainText('35.0%');
  await expect(page.locator('.tac-replay-cipher-pct').first()).toBeVisible();
  await expect(page.locator('.tac-replay-cipher-pct').first()).toHaveText('35%');
  await seek('8.5');
  await expect(machines.first()).toContainText('100.0%');
  await expect(machines.nth(1)).toContainText('30.0%');
  await expect(machines.nth(1)).toContainText('大门解锁');
  await seek('0');
  await expect(machines.first()).toContainText('无进度');
  await expect(page.locator('.tac-replay-cipher-pct').first()).toBeHidden();
  for (const id of ['tacReplayEvents', 'tacReplayPlayers', 'tacReplayScene']) {
    if (id === 'tacReplayPlayers') {
      await infoPanel.click();
      await expect(page.locator('#tacReplayMatchCard')).toBeHidden();
      await expect(cipherCard).toBeHidden();
      await expect(timeline).toBeVisible();
    }
    const content = page.locator('#' + id);
    const toggle = page.locator(`.tac-replay-section:has(#${id}) > summary`);
    await expect(content).toBeVisible();
    await toggle.click();
    await expect(content).toBeHidden();
    await toggle.click();
    await expect(content).toBeVisible();
  }
  await expect(page.locator('#tacReplayScene li')).toHaveText([
    '第3组密码机', '第1组地窖', '未知组别狂欢之椅', '第1组地下室',
  ]);
  await expect(page.locator('#tacReplaySummary')).toHaveCount(0);
  const players = page.getByRole('table', { name: '角色信息' }).getByRole('row');
  await expect(players).toHaveCount(5);
  await expect(players.first().getByRole('cell')).toHaveText([
    '玩具商', 'ReplayPlayer2', '--', '中上 河道上段', '查看天赋',
  ]);
  await expect(players.locator('.tac-replay-player-zone')).toHaveText(['中上 河道上段', '中心 中场', '#999', '--', '--']);
  await expect(players.locator('.tac-replay-player-name')).toHaveText([
    'ReplayPlayer2', 'ReplayPlayer3', 'ReplayPlayer4', 'ReplayPlayer5', 'ReplayPlayer1',
  ]);
  await players.first().getByRole('button', { name: /ReplayPlayer2/ }).click();
  await expect(page.locator('#tacReplayTalentDialog')).toBeVisible();
  await expect(page.locator('#tacReplayTalentPlayer')).toContainText('ReplayPlayer2');
  await page.locator('#tacReplayTalentClose').click();
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(5);
  await expect(page.locator('.tac-replay-cipher:visible')).toHaveCount(7);
  expect((await read(page)).board.tokens).toHaveLength(0);
  await matchPanel.click();
  const eventList = page.locator('#tacReplayEvents');
  const event = eventList.getByRole('button', { name: '跳转到 0:08.00' });
  await expect(eventList.locator('li').first().locator(':scope > span')).toHaveText(['0:08.00', '破译完成·篝火堆', '玩具商']);
  await expect(eventList.locator('li > button:first-child').first()).toHaveText('↪');
  await expect(event).toHaveCSS('width', '48px');
  for (const id of ['tacTimelineSpeed', 'tacReplaySpeed']) {
    await expect(page.locator('#' + id + ' option').first()).toHaveCSS('color', 'rgb(0, 0, 0)');
  }
  const columns = await eventList.locator('li').evaluateAll(rows =>
    rows.map(row => Array.from(row.children, cell => cell.getBoundingClientRect().x)));
  expect(columns).toHaveLength(3);
  expect(columns[0]).toEqual(columns[1]);
  expect(columns[0]).toEqual(columns[2]);
  await expect(eventList).toContainText('逃生门打开·侧门');
  await expect(page.locator('#tacReplayEvents')).not.toContainText('ReplayPlayer');
  const play = timeline.locator('#tacReplayPlay');
  const timelineSpeed = timeline.getByRole('combobox', { name: '倍速' });
  await expect(cardSpeed).toHaveValue('2');
  await expect(timelineSpeed).toHaveValue('2');
  await cardSpeed.selectOption('4');
  await expect(timelineSpeed).toHaveValue('4');
  await timelineSpeed.selectOption('1');
  await expect(cardSpeed).toHaveValue('1');
  await expect(play).toHaveText('▶');
  await expect(play).toHaveAccessibleName('播放');
  await cardPlay.click();
  await expect(cardPlay).toHaveText('⏸');
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await play.click();
  await expect(cardPlay).toHaveText('▶');
  await play.click();
  await expect(play).toHaveText('⏸');
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await tab(page, 'region');
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  await tab(page, 'tactic');
  await expect(timeline).toBeVisible();
  await expect(play).toHaveText('▶');
  await expect(play).toHaveAttribute('aria-pressed', 'false');
  await expect(cardPlay).toHaveAttribute('aria-pressed', 'false');
  await expect(footer).toBeHidden();
  await event.click();
  await expect(page.locator('#tacReplayTime')).toHaveText('0:08 / 0:09');
  const doneIcon = await page.evaluate(async () =>
    (await import('/js/data/items_common.js')).COMMON_ICON_URL.cipherMachineDone);
  await expect(page.locator('.tac-replay-cipher').first().locator('img')).toHaveAttribute('src', doneIcon);
  await expect(page.locator('.tac-replay-cipher-pct').first()).toHaveText('100%');
  for (const type of ['cipher', 'door']) {
    await expect(page.locator('.tac-replay-' + type).first().locator('.tac-replay-badge')).toHaveCSS('border-radius', '0px');
  }
  await infoPanel.click();
  await page.locator('#tacReplayPlayers input').first().uncheck();
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(4);
  await importPanel.click();
  await selectFolder('invalid', [{ name: 'total_info.txt', buffer: Buffer.from('invalid') }]);
  await expect(page.locator('#tacReplaySelection')).toContainText('「invalid」');
  await expect(page.locator('#tacReplayFileCheck')).toContainText('game_info.txt');
  await expect(page.locator('#tacReplayStart')).toBeDisabled();
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(4);
  await matchPanel.click();
  await page.locator('#tacReplayMatchCard').getByRole('button', { name: '将此刻置入战术面板' }).click();
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  await expect(page.locator('.tac-token:visible')).toHaveCount(4);
  const placedCiphers = page.locator('#tacCipherList .tac-cipher-row');
  await expect(page.locator('#tacCipherCardText')).toHaveText(/^第 3 \/ \d+ 组$/);
  await expect(placedCiphers).toHaveCount(7);
  await expect(placedCiphers.locator('.tac-cipher-row-val')).toHaveText(['100%', '30%', '', '', '', '', '']);
  await expect(placedCiphers.first().locator('img')).toHaveAttribute('src', doneIcon);
  await page.locator('#tacUndoBtn').click();
  await expect(page.locator('.tac-token:visible')).toHaveCount(0);
  await expect(page.locator('#tacCipherList .tac-cipher-row-val').filter({ hasText: '%' })).toHaveCount(0);
  await tool(page, 'replay');
  await expect(timeline).toBeVisible();
  await tool(page, 'anim');
  await expect(timeline).toBeHidden();
  await expect(page.locator('#tacTimeline')).toBeVisible();
  await expect(footer).toBeHidden();
  await tool(page, 'replay');
  await importPanel.click();
  await page.locator('#tacReplayClose').click();
  await expect(infoPanel).toBeDisabled();
  await expect(matchPanel).toBeDisabled();
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
});

test('only the add control opens the picker when no replay files are selected', async ({ page }) => {
  await tool(page, 'replay');
  const start = page.locator('#tacReplayStart');
  await expect(start).toBeDisabled();
  await page.locator('.side-btn[data-mode="files"]').click();
  await expect(start).toBeDisabled();
  const chooser = page.waitForEvent('filechooser', { timeout: 5000 });
  await page.locator('#tacReplayPick').click();
  expect(await (await chooser).element().getAttribute('id')).toBe('tacReplayFiles');
});

test('selecting a folder after a demo imports the folder instead of the demo', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayTryDemo').click();
  await page.getByRole('dialog', { name: '内置回放文件' }).getByRole('button', { name: '示例04' }).click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '导入', exact: true }).click();
  const folder = await writeReplayFolder(testInfo, 'after-demo', files());
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await expect(page.locator('#tacReplaySelection')).toHaveText('已选文件夹「after-demo」，共 4 个文件。');
  await expect(page.locator('#tacReplayFileCheck')).toHaveText('文件齐全，请点击「开始解析」。');
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplaySelection')).toContainText('after-demo');
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
});

test('replay file import adds and removes individual files before starting', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const modeFiles = page.locator('.side-btn[data-mode="files"]');
  const pick = page.locator('#tacReplayPick');
  const start = page.locator('#tacReplayStart');
  const list = page.locator('#tacReplayFileList li');
  const selection = page.locator('#tacReplaySelection');
  const fileCheck = page.locator('#tacReplayFileCheck');
  const dark = await page.locator('html').getAttribute('data-theme') === 'dark';
  await expect(modeFiles).toHaveAttribute('aria-pressed', 'false');
  await modeFiles.click();
  await expect(modeFiles).toHaveAttribute('aria-pressed', 'true');
  await expect(pick).toHaveText('添加文件');
  const recording = files();
  const folder = await writeReplayFolder(testInfo, 'files', recording);
  const file = name => join(folder, name);
  await page.locator('#tacReplayFiles').setInputFiles([
    file('game_info.txt'), file('total_info.txt'), file('battle_frames_snapshot_0.txt'),
  ]);
  await expect(selection).toHaveText('已选 3 个文件。');
  await expect(selection).toHaveCSS('font-weight', '400');
  await expect(selection).toHaveCSS('color', dark ? 'rgb(227, 184, 85)' : 'rgb(168, 123, 31)');
  await expect(fileCheck).toHaveText('文件齐全，请点击「开始解析」。');
  await expect(fileCheck).toHaveCSS('font-weight', '700');
  await expect(fileCheck).toHaveCSS('color', dark ? 'rgb(52, 211, 153)' : 'rgb(22, 101, 52)');
  await expect(list).toHaveCount(3);
  await expect(start).toHaveText('开始解析');
  await expect(start).toBeEnabled();
  // 移除必需文件后不能开始导入
  await list.filter({ hasText: 'total_info.txt' }).locator('.tac-replay-file-del').click();
  await expect(list).toHaveCount(2);
  await expect(selection).toHaveText('已选 2 个文件。');
  await expect(selection).toHaveCSS('font-weight', '400');
  await expect(fileCheck).toHaveText('还需要 total_info.txt。');
  await expect(fileCheck).toHaveCSS('font-weight', '700');
  await expect(fileCheck).toHaveCSS('color', dark ? 'rgb(252, 165, 165)' : 'rgb(185, 28, 28)');
  await expect(start).toBeDisabled();
  // 补回文件后恢复
  await page.locator('#tacReplayFiles').setInputFiles([file('total_info.txt')]);
  await expect(list).toHaveCount(3);
  await expect(start).toBeEnabled();
  // 展开/收起文件列表
  await page.locator('#tacReplayListToggle').click();
  await expect(page.locator('#tacReplayFileWrap')).toBeHidden();
  await page.locator('#tacReplayListToggle').click();
  await expect(page.locator('#tacReplayFileWrap')).toBeVisible();
  // 切到空的文件夹模式后，清空回放也会清除文件模式的列表
  await page.locator('.side-btn[data-mode="folder"]').click();
  await expect(list).toHaveCount(0);
  await page.locator('#tacReplayClose').click();
  await modeFiles.click();
  await expect(list).toHaveCount(0);
  await expect(selection).toHaveText('尚未选择文件');
  await expect(selection).toHaveCSS('font-weight', '400');
  await expect(fileCheck).toBeHidden();
  await expect(start).toBeDisabled();
  // 选齐后可以导入
  await page.locator('#tacReplayFiles').setInputFiles(recording.map(entry => file(entry.name)));
  await expect(start).toBeEnabled();
  await start.click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
});

test('replay player overview and statistics show camp-specific columns and leave unavailable values blank', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'stats', files({ scoreboard: true })));
  await page.locator('#tacReplayStart').click();
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '信息', exact: true }).click();
  const overview = page.locator('#tacReplayPlayerOverview');
  const nav = page.locator('#tacReplayPlayerNav');
  await expect(overview.locator('tr').first().locator('td')).toHaveText(['玩具商', 'ReplayPlayer2', '逃脱', '中上 河道上段', '查看天赋']);
  await nav.getByRole('button', { name: '数据' }).click();
  await expect(overview).toBeHidden();
  const stats = page.locator('#tacReplayPlayerStats');
  await expect(stats.getByRole('row')).toHaveCount(7);
  const survivors = stats.locator('#tacReplaySurvivorStats');
  await expect(survivors.locator('th')).toHaveText(['角色', '破译进度', '砸板命中', '救人', '治疗', '牵制监管者']);
  await expect(survivors.locator('tr').nth(1).locator('td')).toHaveText(['玩具商', '125.0%', '1', '1', '1', '1s']);
  await expect(survivors.locator('tr').nth(2).locator('td').nth(1)).toHaveText('15.0%');
  await expect(survivors.locator('tr').nth(2).locator('td').nth(2)).toHaveText('1');
  await expect(survivors.locator('tr').nth(2).locator('td').nth(4)).toHaveText('1');
  await expect(survivors.locator('tr').nth(2).locator('td').nth(5)).toHaveText('--');
  await expect(survivors.locator('tr').nth(3).locator('td').nth(1)).toHaveText('30.0%');
  await expect(survivors.locator('tr').nth(3).locator('td').nth(2)).toHaveText('0');
  await expect(survivors.locator('tr').nth(4).locator('td').nth(1)).toHaveText('5.0%');
  const hunter = stats.locator('#tacReplayHunterStats');
  await expect(hunter.locator('th')).toHaveText(['角色', '剩余密码机', '破坏板子', '命中求生者', '恐惧震慑', '击倒']);
  await expect(hunter.locator('td').nth(1)).toHaveText('4');
  await expect(hunter.locator('td').nth(2)).toHaveText('1');
  await expect(hunter.locator('td').nth(3)).toHaveText('4');
  await expect(hunter.locator('td').nth(4)).toHaveText('1');
  await expect(hunter.locator('td').nth(5)).toHaveText('1');
  await nav.getByRole('button', { name: '扩展' }).click();
  await expect(stats).toBeHidden();
  const extended = page.locator('#tacReplayPlayerExtended');
  await expect(extended.getByRole('row')).toHaveCount(7);
  const survivorExtended = extended.locator('#tacReplaySurvivorExtended');
  const hunterExtended = extended.locator('#tacReplayHunterExtended');
  await expect(survivorExtended.locator('th')).toHaveText(['角色', '飞轮效应', '放下木板', '翻越木板', '翻越窗户', '上椅']);
  await expect(hunterExtended.locator('th')).toHaveText(['角色', '普通攻击', '未命中', '切换目标', '翻越窗户', '挂椅']);
  await expect(survivorExtended.locator('tr').nth(1).locator('td')).toHaveText(['玩具商', '1', '1', '1', '1', '1']);
  await expect(hunterExtended.locator('td').nth(1)).toHaveText('2');
  // 三条普攻受击记录来自同一刀，另一刀仍应计为未命中。
  await expect(hunterExtended.locator('td').nth(2)).toHaveText('1');
  await expect(hunterExtended.locator('td').nth(3)).toHaveText('2');
  await expect(hunterExtended.locator('td').nth(4)).toHaveText('1');
  await expect(hunterExtended.locator('td').nth(5)).toHaveText('1');
  await nav.getByRole('button', { name: '概览' }).click();
  await expect(overview).toBeVisible();
});

test('replay rescue information distinguishes assists and downed rescuers on each chairing', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'rescue', files({ rescueReport: true })));
  await page.locator('#tacReplayStart').click();
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '信息', exact: true }).click();
  const table = page.getByRole('table', { name: '救援信息' });
  await expect(table.locator('th')).toHaveText(['时间', '上椅者', '上挂', '救援者', '摸椅', '结果', '坐椅']);
  const rows = table.locator('tbody tr');
  await expect(rows).toHaveCount(5);
  await expect(rows.nth(0).locator('td')).toHaveText(['0:05.20', '玩具商', '1', '斗牛士', '2', '辅救', '1s']);
  await expect(rows.nth(1).locator('td')).toHaveText(['0:05.20', '玩具商', '1', '园丁', '1', '救下', '1s']);
  await expect(rows.nth(2).locator('td')).toHaveText(['0:06.80', '玩具商', '2', '斗牛士', '1', '失败', '1s']);
  await expect(rows.nth(3).locator('td')).toHaveText(['0:06.80', '玩具商', '2', '园丁', '1', '救下', '1s']);
  await expect(rows.nth(4).locator('td')).toHaveText(['0:08.60', '玩具商', '3', '--', '--', '--', '0s']);
});

test('legacy cipher positions import without a group and show non-zone spawns', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'legacy', files({ zoneSelection: false }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayScene li')).toHaveText([
    '未知组别密码机', '第1组地窖', '未知组别狂欢之椅', '第1组地下室', '第1组出生点',
  ]);
  await expect(page.locator('.tac-replay-cipher:visible')).toHaveCount(7);
  await expect(page.locator('#tacReplayEvents li').first()).toContainText('破译完成·');
  await expect(page.locator('#tacReplayEvents li').first()).not.toContainText('未知点位');
  await expect(page.locator('#tacReplayEvents')).toContainText('逃生门打开·侧门');
  await expect(page.locator('#tacReplayTime')).toHaveText('0:0 / 0:03');
  await expect(page.locator('#tacReplayScrub')).toHaveValue('0');
  await expect(page.locator('#tacReplayCiphers li').first()).toContainText('29.9%');
  await page.getByRole('button', { name: '跳转到 0:02.00' }).click();
  await expect(page.locator('#tacReplayTime')).toHaveText('0:02 / 0:03');
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '信息', exact: true }).click();
  for (const toggle of await page.locator('#tacReplayPlayers input').all()) await toggle.uncheck();
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '对局', exact: true }).click();
  await page.locator('#tacReplayMatchCard').getByRole('button', { name: '将此刻置入战术面板' }).click();
  await expect(page.locator('.tac-token:visible')).toHaveCount(0);
  await expect(page.locator('#tacCipherList .tac-cipher-row-val')).toHaveText(['100%', '30%', '', '', '', '', '']);
  await expect(page.locator('#tacCipherCardText')).toHaveText('未知组别');
});

test('replay tracks follow the hunter and chair, then return to independent movement', async ({ page }, testInfo) => {
  await tool(page, 'display');
  await page.locator('#tacShowChairs').uncheck();
  await page.locator('#tacShowChairBasement').uncheck();
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'attachments', files({ attachments: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  const hunter = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
  const survivor = page.locator('.tac-replay-player[title$="ReplayPlayer2"]');
  const chair = page.locator('.tac-replay-object').first();
  const visibleChairs = page.locator('.tac-replay-object:visible');
  await expect(hunter).toBeVisible();
  await expect(hunter).toHaveCSS('--replay-player', '#f7586c');
  for (const [index, color] of ['#38bdf8', '#6de8aa', '#f3c153', '#c597ff'].entries()) {
    await expect(page.locator(`.tac-replay-player[title$="ReplayPlayer${index + 2}"]`))
      .toHaveCSS('--replay-player', color);
  }
  for (const role of [hunter, survivor]) {
    expect(await role.evaluate(element => element.getBoundingClientRect().width /
      element.parentElement.getBoundingClientRect().width)).toBeCloseTo(0.04, 2);
  }
  const point = locator => locator.evaluate(element => [element.style.left, element.style.top].map(parseFloat));
  const expectSamePoint = async (a, b) => {
    const [x, y] = await point(a);
    const [otherX, otherY] = await point(b);
    expect(x).toBeCloseTo(otherX, 4);
    expect(y).toBeCloseTo(otherY, 4);
  };
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  await expect(visibleChairs).toHaveCount(0);
  await seek('5.6');
  await expect(visibleChairs).toHaveCount(5);
  await seek('6.1');
  await expect(visibleChairs).toHaveCount(5);
  await expectSamePoint(survivor, hunter);
  await page.getByRole('button', { name: '跳转到 0:06.60' }).click();
  await expectSamePoint(survivor, chair);
  await expect(visibleChairs).toHaveCount(1);
  await expect(chair).toBeVisible();
  await seek('7.2');
  await expectSamePoint(survivor, chair);
  await seek('7.45');
  await expect(visibleChairs).toHaveCount(0);
  const [rescuedX, rescuedY] = await point(survivor);
  expect(rescuedX).not.toBeCloseTo((await point(chair))[0], 2);
  await seek('8');
  await expect(visibleChairs).toHaveCount(5);
  await expectSamePoint(survivor, hunter);
  await seek('8.35');
  await expect(visibleChairs).toHaveCount(0);
  const [escapedX, escapedY] = await point(survivor);
  // The calibrated projection can map motion along one world axis to both screen axes.
  expect(Math.abs(escapedX - rescuedX)).toBeLessThan(0.005);
  expect(escapedY).toBeGreaterThan(rescuedY);
  await seek('8.6');
  await expect(visibleChairs).toHaveCount(5);
  await seek('8.75');
  await expect(visibleChairs).toHaveCount(0);
  await tool(page, 'display');
  await page.locator('#tacShowChairs').check();
  await tool(page, 'replay');
  await expect(visibleChairs).toHaveCount(1);
  await expect(chair).toBeHidden();
});

test('Fool’s Gold advances during the dash and chair transfers move the occupied chair', async ({ page }, testInfo) => {
  await tool(page, 'display');
  await page.locator('#tacShowChairs').uncheck();
  await page.locator('#tacShowChairBasement').uncheck();
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'fools-gold', files({ foolsGoldMatch: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const hunter = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
  const postman = page.locator('.tac-replay-player[title$="ReplayPlayer2"]');
  const chairs = page.locator('.tac-replay-object:visible');
  const point = locator => locator.evaluate(el => [el.style.left, el.style.top].map(parseFloat));
  const seek = time => page.locator('#tacReplayScrub').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, time);
  await seek('5.5');
  const [start] = await point(hunter);
  await seek('5.575');
  const [middle] = await point(hunter);
  await seek('5.7');
  const [end] = await point(hunter);
  expect(middle - start).toBeGreaterThan(2);
  expect(end - middle).toBeGreaterThan(2);
  await seek('7.199');
  await expect(chairs).toHaveCount(1);
  const oldChair = await point(chairs);
  expect(await point(postman)).toEqual(oldChair);
  await seek('7.2');
  await expect(chairs).toHaveCount(1);
  const newChair = await point(chairs);
  expect(newChair).not.toEqual(oldChair);
  expect(await point(postman)).toEqual(newChair);
  await seek('7.6');
  expect(await point(postman)).toEqual(newChair);
  await seek('8.2');
  await expect(chairs).toHaveCount(0);
  expect(await point(postman)).not.toEqual(newChair);
  await seek('7.199');
  expect(await point(postman)).toEqual(oldChair);
});

test('eliminated survivors disappear at the recorded time and reappear when seeking back', async ({ page }, testInfo) => {
  const eliminationEvents = [
    [1007.2, { et: 202, op: 0, state_id: 19, uid: 2 }],
    [1007.9, { et: 202, op: 0, state_id: 60, uid: 2 }],
    [1008.1, { et: 41, uid: 2, data: { res_type: 1 } }],
    [1008.25, { et: 41, uid: 4, data: { res_type: 1 } }],
  ];
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'eliminations', files({ eliminationEvents }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const toyMerchant = page.locator('.tac-replay-player[title$="ReplayPlayer2"]');
  const otherSurvivor = page.locator('.tac-replay-player[title$="ReplayPlayer4"]');
  const seek = at => page.locator('#tacReplayScrub').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, at);
  await seek('7.899');
  await expect(toyMerchant).toBeVisible();
  await seek('7.9');
  await expect(toyMerchant).toBeHidden();
  await expect(otherSurvivor).toBeVisible();
  await seek('8.25');
  await expect(otherSurvivor).toBeHidden();
  await expect(page.locator('#tacReplayEvents').getByText('角色淘汰', { exact: true })).toHaveCount(3);
  await seek('7.899');
  await expect(toyMerchant).toBeVisible();
  await expect(otherSurvivor).toBeVisible();
});

test('replay role objects follow recorded lifetimes and show a range only for smoke', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'props', files({ props: true })));
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const catapult = page.locator('.tac-replay-catapult');
  const airbag = page.locator('.tac-replay-airbag');
  const thurible = page.locator('.tac-replay-thurible');
  const smokeRange = page.locator('.tac-replay-thurible-range');
  const seek = time => page.locator('#tacReplayScrub').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, time);
  await seek('5.599');
  await expect(catapult).toBeHidden();
  await seek('5.6');
  await expect(catapult).toBeVisible();
  await expect(airbag).toBeHidden();
  await seek('5.999');
  await expect(airbag).toBeHidden();
  await seek('6');
  await expect(airbag).toBeVisible();
  for (const object of [catapult, airbag]) await expect(object).toHaveCSS('border-top-width', '0px');
  const x = () => airbag.evaluate(el => parseFloat(el.style.left));
  const landing = await x();
  expect(landing).toBeCloseTo(680 / 1247 * 100, 0);
  await seek('6.2');
  expect(await x()).toBeCloseTo(landing);
  await expect(catapult).toBeVisible();
  await expect(thurible).toBeVisible();
  await expect(smokeRange).toBeHidden();
  await seek('6.3');
  await expect(smokeRange).toBeVisible();
  await expect(smokeRange).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await smokeRange.evaluate(el => el.style.left)).toBe(await thurible.evaluate(el => el.style.left));
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '信息', exact: true }).click();
  const info = page.locator('#tacReplayInfoCard');
  const roles = info.getByRole('group', { name: '角色设置' });
  const items = info.getByRole('group', { name: '道具设置' });
  const itemSize = items.getByRole('slider', { name: '图标大小' });
  const roleSize = roles.getByRole('slider', { name: '图标大小' });
  const itemCircle = items.getByRole('checkbox', { name: '圆框', exact: true });
  const itemDefault = items.getByRole('checkbox', { name: '默认' });
  const props = [catapult, airbag, thurible];
  const role = page.locator('.tac-replay-player:visible').first();
  const width = pin => pin.evaluate(el => el.getBoundingClientRect().width);
  const defaultWidth = await width(role);
  const rangeWidth = await width(smokeRange);
  await expect(itemSize).toHaveValue('3');
  await expect(roleSize).toHaveValue('4');
  await expect(itemCircle).not.toBeChecked();
  await expect(itemDefault).toBeChecked();
  for (const prop of props) {
    expect((await width(prop)) / defaultWidth).toBeCloseTo(0.75, 2);
    await expect(prop.locator('.tac-replay-badge')).toHaveCSS('border-top-width', '0px');
  }
  await itemCircle.check();
  for (const prop of props) {
    const badge = prop.locator('.tac-replay-badge');
    await expect(badge).toHaveCSS('border-top-color', 'rgb(255, 255, 255)');
    await expect(badge).toHaveCSS('border-radius', '50%');
    await expect(badge).toHaveCSS('overflow', 'hidden');
    expect(await width(badge.locator('img'))).toBeLessThan(await width(badge));
  }
  await itemSize.fill('8');
  await expect(itemDefault).not.toBeChecked();
  for (const prop of props) expect((await width(prop)) / defaultWidth).toBeCloseTo(2, 2);
  expect(await width(role)).toBeCloseTo(defaultWidth);
  expect(await width(smokeRange)).toBeCloseTo(rangeWidth);
  await expect.poll(async () => (await read(page)).stored?.display).toMatchObject({ replayItemCircle: true, replayItemIconSize: 8 });
  await itemDefault.check();
  await expect(itemSize).toHaveValue('3');
  expect((await width(airbag)) / defaultWidth).toBeCloseTo(0.75, 2);
  await itemCircle.uncheck();
  await expect(airbag.locator('.tac-replay-badge')).toHaveCSS('border-top-width', '0px');
  await seek('6.4');
  await expect(catapult).toBeHidden();
  await seek('6.8');
  await expect(airbag).toBeVisible();
  await seek('7.2');
  await expect(airbag).toBeHidden();
  await expect(smokeRange).toBeVisible();
  await seek('7.6');
  await expect(thurible).toBeHidden();
  await expect(smokeRange).toBeHidden();
  await seek('5.7');
  await expect(catapult).toBeVisible();
  await expect(airbag).toBeHidden();
  await expect(thurible).toBeHidden();
  await seek('6');
  await expect(airbag).toBeVisible();
  expect(await x()).toBeCloseTo(landing);
});

test('the umbrella and scaled music boxes follow their lifetimes and the dancer glides between recorded positions', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'musicbox-and-umbrella', files({ umbrellaAndMusicboxes: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const umbrella = page.locator('.tac-replay-umbrella');
  const umbrellaRange = page.locator('.tac-replay-umbrella-range');
  const fast = page.locator('.tac-replay-fastMusicbox');
  const slow = page.locator('.tac-replay-slowMusicbox');
  const fastRange = page.locator('.tac-replay-fastMusicbox-range');
  const slowRange = page.locator('.tac-replay-slowMusicbox-range');
  const dancer = page.locator('.tac-replay-player[title$="ReplayPlayer2"]');
  const x = locator => locator.evaluate(el => parseFloat(el.style.left));
  const width = locator => locator.evaluate(el => parseFloat(el.style.width));
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  await seek('5.49');
  await expect(fast).toBeHidden();
  await seek('6.1');
  await expect(fast).toBeVisible();
  await expect(slow).toBeVisible();
  await expect(umbrella).toBeVisible();
  for (const range of [fastRange, slowRange, umbrellaRange]) await expect(range).toBeVisible();
  await expect(fastRange).toHaveCSS('background-color', 'rgba(244, 114, 182, 0.22)');
  await expect(slowRange).toHaveCSS('background-color', 'rgba(96, 165, 250, 0.22)');
  expect(await width(slowRange) / await width(fastRange)).toBeCloseTo(0.7);
  await seek('6.4');
  const start = await x(dancer);
  await seek('6.65');
  const midpoint = await x(dancer);
  await seek('6.8');
  await expect(umbrella).toBeHidden();
  await expect(umbrellaRange).toBeHidden();
  await seek('6.9');
  expect(midpoint - start).toBeGreaterThan(3);
  expect(await x(dancer) - midpoint).toBeGreaterThan(3);
  await seek('7.1');
  await expect(fast).toBeHidden();
  await expect(fastRange).toBeHidden();
  await expect(slow).toBeVisible();
  await seek('7.5');
  await expect(slow).toBeHidden();
  await expect(slowRange).toBeHidden();
  await seek('6.1');
  await expect(umbrella).toBeVisible();
  await expect(fast).toBeVisible();
  await expect(slow).toBeVisible();
});

test('the graveyard range is centered on the landed chisel until it is destroyed', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'sculptor', files({ sculptor: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const graveyard = page.locator('.tac-replay-hieroglyphicGraveyard');
  const range = page.locator('.tac-replay-hieroglyphicGraveyard-range');
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  const center = locator => locator.evaluate(el => [el.style.left, el.style.top].map(Number.parseFloat));

  await seek('5.8');
  await expect(graveyard).toBeHidden();
  await expect(range).toBeHidden();
  await seek('6.1');
  await expect(graveyard).toBeVisible();
  await expect(range).toBeVisible();
  expect(await center(range)).toEqual(await center(graveyard));
  const [x, y] = await center(range);
  expect(Math.abs(x - 800 / 12.6)).toBeLessThan(1.5);
  expect(Math.abs(y - 650 / 12.8)).toBeLessThan(1.5);
  await seek('7.1');
  await expect(graveyard).toBeHidden();
  await expect(range).toBeHidden();
  await seek('6.5');
  await expect(range).toBeVisible();
});

test('statues move from their recorded positions and are replaced by the combined statue', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'statues', files({ sculptor: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const statues = page.locator('.tac-replay-sculpture:visible');
  const combined = page.locator('.tac-replay-sculptureOfNobility');
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  const xOf = locator => locator.evaluate(el => parseFloat(el.style.left));

  await seek('5.55');
  await expect(statues).toHaveCount(0);
  await seek('5.6');
  await expect(statues).toHaveCount(2);
  const starting = await xOf(statues.first());
  await seek('6');
  const middle = await xOf(statues.first());
  await seek('6.4');
  expect(middle).toBeGreaterThan(starting);
  expect(middle).toBeLessThan(await xOf(statues.first()));
  await expect(combined).toBeHidden();
  await seek('6.5');
  await expect(statues).toHaveCount(0);
  await expect(combined).toBeVisible();
  const startCombined = await xOf(combined);
  expect(Math.abs(startCombined - 470 / 12.6)).toBeLessThan(1.5);
  await seek('6.8');
  expect(await xOf(combined)).toBeGreaterThan(startCombined);
  await seek('7.3');
  await expect(combined).toBeHidden();
  await seek('6.4');
  await expect(statues).toHaveCount(2);
});

test('the Bloody Queen and her image stay linked to the recorded mirror until it is destroyed', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'bloody-queen', files({ bloodyQueen: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const mirror = page.locator('.tac-replay-aquaMirror');
  const image = page.locator('.tac-replay-mirrorImage');
  const hunter = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
  const links = page.locator('.tac-replay-mirror-link[d]');
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  const center = locator => locator.evaluate(el => [el.style.left, el.style.top].map(Number.parseFloat));

  await seek('5.8');
  await expect(mirror).toBeVisible();
  await expect(image).toBeHidden();
  await expect(links).toHaveCount(1);
  await seek('6');
  await expect(image).toBeVisible();
  await expect(links).toHaveCount(2);
  const [spawnX] = await center(image);
  expect(Math.abs(spawnX - 750 / 12.6)).toBeLessThan(1.5);
  await seek('6.4');
  expect(Math.abs((await center(image))[0] - spawnX)).toBeGreaterThan(5);
  await seek('6.5');
  const [hunterX, hunterY] = await center(hunter);
  const [, mirrorY] = await center(mirror);
  const [imageX, imageY] = await center(image);
  // The recorded world-space mirror is nearly horizontal after projection.
  expect(Math.abs(imageX - hunterX)).toBeLessThan(0.03);
  expect(Math.abs(imageY + hunterY - 2 * mirrorY)).toBeLessThan(0.03);
  await seek('7.1');
  await expect(mirror).toBeHidden();
  await expect(image).toBeHidden();
  await expect(links).toHaveCount(0);
  await seek('6.1');
  await expect(links).toHaveCount(2);
});

for (const [label, naiad] of [['landed harpoon', true], ['already planted harpoon with component 154', 'planted']]) {
  test(`Naiad draws her path from the ${label} and closes it when she recalls it`, async ({ page }, testInfo) => {
    await tool(page, 'replay');
    const folder = await writeReplayFolder(testInfo, 'naiad', files({ naiad }));
    await page.locator('#tacReplayFolder').setInputFiles(folder);
    await page.locator('#tacReplayStart').click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible();
    const pin = page.locator('.tac-replay-spearfishing');
    const abyss = page.locator('.tac-replay-abyss');
    const hunter = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
    const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
      input.value = time;
      input.dispatchEvent(new Event('input'));
    }, value);
    const hunterX = () => hunter.evaluate(el => parseFloat(el.style.left));

    await seek('5.9');
    await expect(pin).toBeHidden();
    await expect(page.locator('.tac-replay-abyss[d]')).toHaveCount(0);
    await seek('6');
    await expect(pin).toBeVisible();
    const path = await abyss.getAttribute('d');
    const pinX = await pin.evaluate(el => parseFloat(el.style.left));
    expect(Math.abs(pinX - 660 / 12.6)).toBeLessThan(1.5);
    expect(Number(path.match(/^M([^,]+)/)[1]) / 10).toBeCloseTo(pinX, 2);
    await seek('6.2');
    const startX = await hunterX();
    await seek('6.5');
    expect(await hunterX()).toBeGreaterThan(startX + 1);
    await seek('6.8');
    expect((await abyss.getAttribute('d')).length).toBeGreaterThan(path.length);
    await expect(abyss).not.toHaveClass(/is-closed/);
    await seek('6.95');
    await expect(abyss).toHaveClass(/is-closed/);
    await expect(abyss).toHaveAttribute('d', /Z$/);
    const closed = await abyss.getAttribute('d');
    await seek('7.4');
    await expect(pin).toBeHidden();
    await expect(abyss).toHaveAttribute('d', closed);
    await seek('6.2');
    await expect(pin).toBeVisible();
    await expect(abyss).not.toHaveClass(/is-closed/);
  });
}

for (const [title, skill] of [['Geisha dash', 1612], ['Geisha upgraded dash', 1617], ['Undead sprint', 3212], ['Undead enhanced sprint', 3216]]) {
  test(`${title} interpolates the recorded movement and reaches its endpoint`, async ({ page }, testInfo) => {
    await tool(page, 'replay');
    const folder = await writeReplayFolder(testInfo, 'hunter-dash', files({ hunterDashSkill: skill }));
    await page.locator('#tacReplayFolder').setInputFiles(folder);
    await page.locator('#tacReplayStart').click();
    await expect(page.locator('#tacReplayTimeline')).toBeVisible();
    const marker = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
    const xAt = async time => {
      await page.locator('#tacReplayScrub').evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event('input'));
      }, time);
      return marker.evaluate(el => parseFloat(el.style.left));
    };
    const start = await xAt('5.7');
    const middle = await xAt('5.925');
    const end = await xAt('6.3');
    expect(middle - start).toBeGreaterThan(3);
    expect(end - middle).toBeGreaterThan(6);
    expect(end).toBeCloseTo(690 / 1247 * 100, 0);
    expect(await xAt('5.925')).toBeCloseTo(middle);
  });
}

test('replay shows reused Living Images and interpolates the hunter through Warp', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  const folder = await writeReplayFolder(testInfo, 'projection-warp', files({ projectionAndWarp: true }));
  await page.locator('#tacReplayFolder').setInputFiles(folder);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const images = page.locator('.tac-replay-projectionLanternLivingImage');
  const hunter = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
  const seek = time => page.locator('#tacReplayScrub').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, time);
  const x = marker => marker.evaluate(el => parseFloat(el.style.left));

  await seek('5.6');
  await expect(images.first()).toBeHidden();
  expect(await x(hunter)).toBeCloseTo(550 / 1247 * 100, 0);
  await seek('6.2');
  await expect(images.first()).toBeVisible();
  expect(await x(images.first())).toBeCloseTo(380 / 1247 * 100, 0);
  expect(await x(hunter)).toBeCloseTo(670 / 1247 * 100, 0);
  await seek('6.8');
  await expect(images.first()).toBeHidden();
  expect(await x(hunter)).toBeCloseTo(790 / 1247 * 100, 0);
  await seek('7.2');
  await expect(images.last()).toBeVisible();
  expect(await x(images.last())).toBeCloseTo(500 / 1247 * 100, 0);
  await seek('8');
  await expect(images.last()).toBeHidden();
});

test('airbag movement samples animate the investigator and another survivor', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'airbag-push', files({ props: true })));
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  for (const [name, times] of [['ReplayPlayer2', ['6.05', '6.2', '6.35']], ['ReplayPlayer4', ['6.45', '6.6', '6.75']]]) {
    const marker = page.locator(`.tac-replay-player[title$="${name}"]`);
    const points = [];
    for (const time of times) {
      await page.locator('#tacReplayScrub').evaluate((input, value) => {
        input.value = value;
        input.dispatchEvent(new Event('input'));
      }, time);
      points.push(await marker.evaluate(el => parseFloat(el.style.left)));
    }
    expect(points[1] - points[0]).toBeGreaterThan(2);
    expect(points[2] - points[1]).toBeGreaterThan(1);
  }
});

test('Goatman cages appear at the recorded size and disappear independently when seeking', async ({ page }, testInfo) => {
  const create = (at, uid, opt, radius, x) => [at, {
    et: 54, skill_id: 14014, opt, uid: 1,
    args: { uid, unit_type: 1100, radius, pos: [x, 0, 100], will_cast: true },
  }];
  const remove = (at, uid, reason) => [at, {
    et: 10070, opt: 6, uid, params: reason ? { reason } : {},
  }];
  const cageEvents = [
    create(1005.5, 100, 8, 106.65, 20),
    create(1006, 101, 5, 142.2, 60),
    create(1006.5, 102, 8, 177.75, 100),
    remove(1007, 101, 'attack'),
    remove(1007.5, 100, 'break'),
    remove(1008, 102),
  ];
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'goatman', files({ cageEvents })));
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const cages = page.locator('.tac-replay-cage');
  const visible = cages.filter({ visible: true });
  const seek = at => page.locator('#tacReplayScrub').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, at);
  await seek('5.49');
  await expect(visible).toHaveCount(0);
  await seek('6.5');
  await expect(visible).toHaveCount(3);
  await expect(cages.first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(cages.first()).toHaveCSS('border-top-color', 'rgb(226, 232, 240)');
  const cageIcon = cages.first().locator('.tac-replay-badge');
  const roleIcon = page.locator('.tac-replay-player:visible .tac-replay-badge').first();
  const iconWidth = locator => locator.evaluate(el => el.getBoundingClientRect().width);
  const defaultWidth = await iconWidth(roleIcon);
  expect((await iconWidth(cageIcon)) / defaultWidth).toBeCloseTo(0.75, 2);
  await page.locator('#tacReplayToolbar').getByRole('button', { name: '信息', exact: true }).click();
  const items = page.getByRole('group', { name: '道具设置' });
  await items.getByRole('checkbox', { name: '圆框', exact: true }).check();
  await expect(cageIcon).toHaveCSS('border-top-color', 'rgb(255, 255, 255)');
  await expect(cages.first()).toHaveCSS('border-top-style', 'dashed');
  const cageRange = await iconWidth(cages.first());
  await items.getByRole('slider', { name: '图标大小' }).fill('8');
  expect((await iconWidth(cageIcon)) / defaultWidth).toBeCloseTo(2, 2);
  expect(await iconWidth(cages.first())).toBeCloseTo(cageRange);
  const widths = await cages.evaluateAll(nodes => nodes.map(node => parseFloat(node.style.width)));
  expect(widths[1] / widths[0]).toBeCloseTo(12 / 9);
  expect(widths[2] / widths[0]).toBeCloseTo(15 / 9);
  await seek('7');
  await expect(cages.nth(1)).toBeHidden();
  await expect(visible).toHaveCount(2);
  await seek('8');
  await expect(visible).toHaveCount(0);
  await seek('5.75');
  await expect(cages.first()).toBeVisible();
  await expect(visible).toHaveCount(1);
});

test('Goatman moves throughout a backstep and only jumps at the cage crossing', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'backstep', files({ backstep: true })));
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const marker = page.locator('.tac-replay-player[title$="ReplayPlayer1"]');
  const xAt = async time => {
    await page.locator('#tacReplayScrub').evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }, time);
    await expect(marker).toBeVisible();
    return marker.evaluate(el => parseFloat(el.style.left));
  };
  const start = await xAt('5.7');
  const middle = await xAt('6');
  const stop = await xAt('6.35');
  expect(middle - start).toBeGreaterThan(2);
  expect(stop - middle).toBeGreaterThan(2);
  const beforeCrossing = await xAt('7.699');
  const afterCrossing = await xAt('7.7');
  const finish = await xAt('8.6');
  expect(beforeCrossing - await xAt('7.25')).toBeGreaterThan(3);
  expect(afterCrossing - beforeCrossing).toBeGreaterThan(15);
  expect(finish - await xAt('8.1')).toBeGreaterThan(2);
  expect(await xAt('7.699')).toBeCloseTo(beforeCrossing);
});

test('the Entomologist follows recorded swarm positions until she dismounts', async ({ page }, testInfo) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayFolder').setInputFiles(await writeReplayFolder(testInfo, 'swarm', files({ swarm: true })));
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const marker = page.locator('.tac-replay-player[title^="昆虫学者"]');
  const xAt = async time => {
    await page.locator('#tacReplayScrub').evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }, time);
    await expect(marker).toBeVisible();
    return marker.evaluate(el => parseFloat(el.style.left));
  };
  const boarding = await xAt('5.5');
  const moving = await xAt('6');
  expect(boarding - moving).toBeGreaterThan(3);
  expect(moving - await xAt('6.1')).toBeLessThan(2);
  const dismounted = await xAt('6.5');
  expect(dismounted - await xAt('6.6')).toBeLessThan(2);
  expect(dismounted - await xAt('6.75')).toBeGreaterThan(0.5);
  expect(await xAt('6')).toBeCloseTo(moving);
});

test('Guard 26 demo shows bomb cross ranges and continuous magnet pulls', async ({ page }) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayTryDemo').click();
  await page.getByRole('dialog', { name: '内置回放文件' }).getByRole('button', { name: '示例09' }).click();
  await expect(page.locator('#tacReplaySelection')).toHaveText('replay_09.json');
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();

  const seek = time => page.locator('#tacReplayScrub').evaluate((input, value) => {
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }, time);
  const timed = page.locator('.tac-replay-timeBomb:visible');
  const remote = page.locator('.tac-replay-remoteControlledBomb:visible');
  const timedCross = page.locator('.tac-replay-timeBomb-range:visible');
  const remoteCross = page.locator('.tac-replay-remoteControlledBomb-range:visible');
  await seek('48.5');
  await expect(timed).toHaveCount(0);
  await expect(timedCross).toHaveCount(0);
  await seek('49');
  await expect(timed).toHaveCount(1);
  await expect(timedCross.locator('svg rect')).toHaveCount(2);
  const hunter = page.locator('.tac-replay-player[title^="26号守卫"]');
  const xAt = async time => {
    await seek(time);
    return hunter.evaluate(marker => parseFloat(marker.style.left));
  };
  const startX = await xAt('48.966');
  const midX = await xAt('49.216');
  const endX = await xAt('49.466');
  expect(startX - endX).toBeGreaterThan(1);
  expect(midX).toBeCloseTo((startX + endX) / 2, 1);
  await seek('51');
  await expect(timed).toHaveCount(0);
  await expect(timedCross).toHaveCount(0);
  await seek('103');
  await expect(remote).toHaveCount(0);
  await seek('103.3');
  await expect(remote).toHaveCount(1);
  await expect(remoteCross.locator('svg rect')).toHaveCount(2);
  const basicWidth = await remoteCross.evaluate(range => parseFloat(range.style.width));
  await seek('104');
  await expect(remote).toHaveCount(0);
  await expect(remoteCross).toHaveCount(0);
  await seek('103.3');
  await expect(remote).toHaveCount(1);
  await seek('145.9');
  await expect(remoteCross).toHaveCount(1);
  expect(await remoteCross.evaluate(range => parseFloat(range.style.width))).toBeCloseTo(basicWidth * 13 / 10.5);
});

test('Game Keeper demo animates Chain Hook misses, obstacles and survivor hits', async ({ page }) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayTryDemo').click();
  await page.getByRole('button', { name: '示例04' }).click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const tip = page.locator('.tac-replay-chainHook:visible');
  const link = page.locator('.tac-replay-chainHook-link[d]');
  const hunter = page.locator('.tac-replay-player[title^="鹿头"]');
  const archer = page.locator('.tac-replay-player[title^="弓箭手"]');
  const acrobat = page.locator('.tac-replay-player[title^="杂技演员"]');
  const teleport = page.locator('.tac-replay-teleport');
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  const point = pin => pin.evaluate(el => [parseFloat(el.style.left), parseFloat(el.style.top)]);
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  await seek('42.04');
  await expect(tip).toBeVisible();
  await expect(link).toHaveCSS('stroke', 'rgb(248, 250, 252)');
  await expect(link).toHaveCSS('stroke-width', '2px');
  const launch = await point(tip);
  await seek('42.26');
  const flight = await point(tip);
  await seek('42.5');
  const obstacle = await point(tip);
  expect(distance(launch, flight)).toBeGreaterThan(0.5);
  expect(distance(flight, obstacle)).toBeGreaterThan(0.5);
  const pullStart = await point(hunter);
  const initialLink = await link.getAttribute('d');
  await seek('42.72');
  expect(distance(await point(hunter), pullStart)).toBeGreaterThan(0.5);
  expect(distance(await point(tip), obstacle)).toBeLessThan(0.01);
  await expect(link).not.toHaveAttribute('d', initialLink);
  await seek('43.08');
  await expect(tip).toHaveCount(0);
  await expect(link).toHaveCount(0);

  await seek('157.84');
  const hooked = await point(tip);
  await seek('158.61');
  const archerStart = await point(archer);
  await seek('158.85');
  const archerMid = await point(archer);
  expect(distance(await point(tip), hooked)).toBeGreaterThan(2);
  await seek('159.12');
  expect(distance(archerMid, archerStart)).toBeGreaterThan(2);
  expect(distance(await point(archer), archerMid)).toBeGreaterThan(2);
  await expect(tip).toHaveCount(0);

  await seek('363.995');
  const missOrigin = await point(tip);
  await seek('364.466');
  const missed = await point(tip);
  const meters = await page.evaluate(async ([from, to]) => {
    const { MAPS_DATA } = await import('/js/data/maps.js');
    const { mapSize: [w, h], widthM } = MAPS_DATA[0];
    return Math.hypot(to[0] - from[0], (to[1] - from[1]) * h / w) * widthM / 100;
  }, [missOrigin, missed]);
  expect(meters).toBeCloseTo(16.9, 2);
  await seek('364.75');
  expect(distance(await point(tip), missed)).toBeGreaterThan(2);
  await seek('365.03');
  await expect(link).toHaveCount(0);

  await seek('122.55');
  const jumpStart = await point(acrobat);
  await seek('122.90');
  const jumpMid = await point(acrobat);
  await seek('123.26');
  const jumpEnd = await point(acrobat);
  expect(distance(jumpStart, jumpMid)).toBeGreaterThan(1);
  expect(distance(jumpMid, jumpEnd)).toBeGreaterThan(1);
  expect(distance(jumpStart, jumpMid) + distance(jumpMid, jumpEnd)).toBeCloseTo(distance(jumpStart, jumpEnd), 1);

  await seek('300.19');
  await expect(teleport).toBeHidden();
  await seek('300.22');
  await expect(teleport).toBeVisible();
  const destination = await point(teleport);
  await seek('301.9');
  await expect(teleport).toBeVisible();
  expect(await point(teleport)).toEqual(destination);
  await seek('302.22');
  await expect(teleport).toBeHidden();
});

test('match progress shows occupied chairs and unlocked doors at the current replay time', async ({ page }) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayTryDemo').click();
  await page.getByRole('button', { name: '示例04' }).click();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible();
  const chair = page.locator('#tacReplayChairProgress');
  const doors = page.locator('#tacReplayDoorProgress');
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, value);
  await expect(chair).toBeHidden();
  await expect(doors).toBeHidden();
  await seek('125');
  await expect(chair).toBeVisible();
  const occupied = chair.locator('li:visible');
  await expect(occupied).toHaveCount(1);
  await expect(occupied).toContainText('玩具商');
  await expect(occupied.locator('.tac-cipher-row-name')).toHaveText('伐木林');
  await expect(occupied).toHaveCSS('border-top-width', '0px');
  await expect(occupied).toContainText('10/60s');
  const chairSlider = occupied.locator('input[type="range"]');
  await expect(chairSlider).toBeVisible();
  await expect(chairSlider).toHaveCSS('accent-color', 'rgb(234, 179, 8)');
  await expect(occupied.locator('.tac-cipher-row-val')).toHaveCSS('color', 'rgb(234, 179, 8)');
  const chairToggle = page.locator('#tacReplayShowChairProgress');
  const cipherToggle = page.locator('#tacReplayShowCipherProgress');
  const chairLabels = page.locator('.tac-replay-chair-pct:visible');
  const cipherLabels = page.locator('.tac-replay-cipher-pct:visible');
  await expect(chairToggle).not.toBeChecked();
  await expect(chairLabels).toHaveCount(0);
  await chairToggle.check();
  await expect(chairLabels).toHaveCount(1);
  await chairToggle.uncheck();
  await expect(chairLabels).toHaveCount(0);
  await expect(occupied).toBeVisible();
  await expect(cipherToggle).toBeChecked();
  await expect(cipherLabels).not.toHaveCount(0);
  await cipherToggle.uncheck();
  await expect(cipherLabels).toHaveCount(0);
  await cipherToggle.check();
  await expect(cipherLabels).not.toHaveCount(0);
  await seek('138');
  await expect(chair).toBeHidden();
  await seek('273');
  await expect(cipherLabels).toHaveCount(0);
  const doorToggle = page.locator('#tacReplayShowDoorProgress');
  const doorLabels = page.locator('.tac-replay-door-pct:visible');
  await expect(doorToggle).toBeChecked();
  await expect(doorLabels).toHaveCount(1);
  await doorToggle.uncheck();
  await expect(doorLabels).toHaveCount(0);
  await doorToggle.check();
  await expect(doorLabels).toHaveCount(1);
  const doorAtEdge = await doorLabels.evaluate(label => {
    const pin = label.previousElementSibling;
    pin.style.top = label.style.top = '100%';
    document.getElementById('tacReplayShowDoorProgress').dispatchEvent(new Event('change'));
    return label.getBoundingClientRect().bottom < pin.getBoundingClientRect().top;
  });
  expect(doorAtEdge).toBe(true);
  await expect(doors.locator('li')).toHaveCount(2);
  const sideDoor = doors.locator('li').filter({ hasText: '侧门' });
  const doorSlider = sideDoor.locator('input[type="range"]');
  await expect(sideDoor).toContainText('玩具商');
  await expect(doorSlider).toHaveCSS('accent-color', 'rgb(245, 158, 11)');
  expect(Number(await doorSlider.inputValue())).toBeGreaterThan(20);
  await expect(sideDoor.locator('.tac-cipher-row-val')).toContainText('%');
  await expect(sideDoor.locator('.tac-cipher-row-val')).toHaveCSS('color', 'rgb(245, 158, 11)');
  await expect(sideDoor.locator('.tac-replay-cipher-time')).toContainText('还需');
  await seek('282');
  await expect(sideDoor).not.toContainText('玩具商');
  expect(Number(await doorSlider.inputValue())).toBeCloseTo(63.8, 1);
  await seek('304');
  // m/n 由进度百分比换算（再次上椅时进度从 50% 起步，不再是墙钟秒数）
  await expect.poll(async () => {
    const pct = parseFloat(await occupied.locator('.tac-cipher-row-val').textContent());
    const [used, full] = (await occupied.locator('.tac-replay-cipher-time').textContent()).replace('s', '').split('/').map(Number);
    return Math.abs(used - pct * full / 100) < 1;
  }).toBe(true);
  await expect(chairSlider).toHaveCSS('accent-color', 'rgb(239, 68, 68)');
  await expect(occupied.locator('.tac-cipher-row-val')).toHaveCSS('color', 'rgb(239, 68, 68)');
  await seek('325');
  await expect(doorSlider).toHaveValue('100');
  await seek('125');
  await expect(cipherLabels).not.toHaveCount(0);
  await seek('0');
  await expect(doors).toBeHidden();
});

test('replay progress derives chair time from progress and keeps the stopped door time on the map', async ({ page }) => {
  await tool(page, 'replay');
  await page.locator('#tacReplayTryDemo').click();
  await page.getByRole('button', { name: '示例03' }).click();
  await page.locator('#tacReplayTimeline').waitFor({ timeout: 60000 });
  const seek = value => page.locator('#tacReplayScrub').evaluate((input, time) => {
    input.value = time;
    input.dispatchEvent(new Event('input'));
  }, String(value));

  // 3:40 舞女再次上椅：m/n 等于百分比进度（50% 即 30/60s）
  await seek('221');
  const chair = page.locator('#tacReplayChairRows li:visible');
  await expect(chair).toHaveCount(1);
  await expect(chair.locator('.tac-cipher-row-val')).toContainText('%');
  await expect.poll(async () => {
    const pct = parseFloat(await chair.locator('.tac-cipher-row-val').textContent());
    const [used, full] = (await chair.locator('.tac-replay-cipher-time').textContent()).replace('s', '').split('/').map(Number);
    return { used, expected: Math.round(pct * full / 100), full };
  }).toEqual({ used: 30, expected: 30, full: 60 });

  // 4:49 木偶师停止点门：保留最后一刻的「还需 4s」，地图上的门显示进度
  await seek('289');
  const doors = page.locator('#tacReplayDoorRows li');
  await expect(doors).toHaveCount(2);
  const stopped = doors.filter({ hasText: '还需 4s' });
  await expect(stopped).toHaveCount(1);
  await expect(stopped.locator('.tac-replay-cipher-time')).toHaveText('还需 4s');
  const mapPct = page.locator('.tac-replay-door-pct:visible');
  await expect(mapPct).toHaveCount(2);
  await expect(mapPct.filter({ hasText: '77%' })).toHaveCount(1);
});

test('demo picker imports the chosen bundled reference replay', async ({ page }) => {
  const requests = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if (path.includes('/replay_reference/')) requests.push(path);
  });
  let finishDownload;
  const download = new Promise(resolve => { finishDownload = resolve; });
  await page.route('**/replay_reference/replay_04.json', async route => {
    await download;
    await route.continue();
  });
  await tool(page, 'replay');
  const demoDialog = page.getByRole('dialog', { name: '内置回放文件' });
  const options = demoDialog.locator('#tacReplayDemos');
  const cardDemo = page.locator('#tacReplayTryDemo');
  await cardDemo.click();
  await expect(demoDialog).toBeVisible();
  await expect(options.getByRole('button')).toHaveText(Array.from({ length: 9 }, (_, i) => `示例0${i + 1}`));
  await demoDialog.getByRole('button', { name: '关闭' }).click();
  await expect(demoDialog).toBeHidden();
  await page.locator('#tacReplayHelp').click();
  const dialog = page.getByRole('dialog', { name: '导入须知' });
  const demo = dialog.getByRole('button', { name: '点我体验' });
  await expect(options).toBeHidden();
  await demo.click();
  await expect(demoDialog).toBeVisible();
  expect(requests).toEqual([]);
  const demo04 = options.getByRole('button', { name: '示例04' });
  await demo04.click();
  try {
    await expect(demoDialog).toBeHidden();
    await expect(dialog).toBeHidden();
    const cardStatus = page.locator('#tacReplayStatus');
    await expect(cardStatus).toHaveText('正在导入示例04，请稍等……');
    await expect(cardStatus).toBeVisible();
    await expect(cardDemo).toBeDisabled();
  } finally {
    finishDownload();
  }
  await expect(page.locator('#tacReplaySelection')).toHaveText('replay_04.json');
  await expect(dialog).toBeHidden();
  await expect(page.locator('#tacReplayTimeline')).toBeVisible({ timeout: 60000 });
  expect(requests).toEqual(['/replay_reference/replay_04.json']);
  await expect(page.locator('#tacReplayCiphers li')).not.toHaveCount(0);
  const toyMerchant = page.locator('.tac-replay-player[title^="玩具商"]');
  const seekToPoint = async time => {
    await page.locator('#tacReplayScrub').evaluate((input, value) => {
      input.value = value;
      input.dispatchEvent(new Event('input'));
    }, time);
    await expect(toyMerchant).toBeVisible();
    return toyMerchant.evaluate(icon => [parseFloat(icon.style.left), parseFloat(icon.style.top)]);
  };
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const takeoff = await seekToPoint('17.684');
  const gliding = await seekToPoint('21');
  const landing = await seekToPoint('26.9');
  const walking = await seekToPoint('27.215');
  expect(distance(takeoff, gliding)).toBeGreaterThan(5);
  expect(distance(gliding, landing)).toBeGreaterThan(5);
  expect(distance(landing, walking)).toBeLessThan(1);

  const toolbar = page.locator('#tacReplayToolbar');
  await toolbar.getByRole('button', { name: '信息', exact: true }).click();
  const settings = page.getByRole('group', { name: '角色设置' });
  const circle = settings.getByRole('checkbox', { name: '圆框' });
  const arrow = toyMerchant.locator('.tac-replay-bearing');
  const direction = settings.getByRole('checkbox', { name: '朝向' });
  const trail = settings.getByRole('checkbox', { name: '轨迹线', exact: true });
  const size = settings.getByRole('slider', { name: '图标大小' });
  const trailLength = settings.getByRole('slider', { name: '轨迹线长度' });
  const trailSlider = await trailLength.boundingBox();
  const trailSeconds = await settings.locator('output').boundingBox();
  expect(trailSeconds.x - (trailSlider.x + trailSlider.width)).toBeCloseTo(5, 0);
  const rows = page.locator('#tacReplayInfoCard .tac-replay-settings .tac-display-row:visible');
  for (const row of await rows.all()) {
    const gaps = await row.evaluate(el => {
      const [first, ...rest] = [...el.children].map(control => control.getBoundingClientRect());
      return [first.left - el.getBoundingClientRect().left,
        ...rest.map((rect, i) => rect.left - (i ? rest[i - 1] : first).right)];
    });
    expect(Math.max(...gaps)).toBeLessThanOrEqual(12);
  }
  await expect(circle).not.toBeChecked();
  await expect(direction).toBeChecked();
  await expect(trail).toBeChecked();
  await expect(size).toHaveValue('4');
  await expect(trailLength).toHaveValue('8');
  const badge = toyMerchant.locator('.tac-replay-badge');
  await expect(badge).toHaveCSS('border-radius', '0px');
  await circle.check();
  await expect(badge).toHaveCSS('border-radius', '50%');
  const setRange = (control, value) => control.evaluate((input, newValue) => {
    input.value = newValue;
    input.dispatchEvent(new Event('input'));
  }, value);
  await setRange(size, '7');
  await expect(page.locator('.tac-replay-layer')).toHaveCSS('--replay-role-size', '7%');
  await settings.getByRole('checkbox', { name: '默认' }).check();
  await expect(size).toHaveValue('4');
  await expect(page.locator('.tac-replay-layer')).toHaveCSS('--replay-role-size', '4%');
  await seekToPoint('21');
  await expect(arrow).toBeVisible();
  await direction.uncheck();
  await expect(arrow).toBeHidden();
  await direction.check();
  const middleHeading = await arrow.evaluate(icon => icon.style.transform);
  await seekToPoint('26.5');
  expect(await arrow.evaluate(icon => icon.style.transform)).not.toBe(middleHeading);
  const paths = page.locator('.tac-replay-layer svg path');
  const pathLength = () => paths.evaluateAll(elements =>
    elements.reduce((total, path) => total + (path.getAttribute('d')?.length ?? 0), 0));
  const longTrail = await pathLength();
  await setRange(trailLength, '1');
  await expect(settings.locator('output')).toHaveText('1 秒');
  expect(await pathLength()).toBeLessThan(longTrail);
  await trail.uncheck();
  await expect(trailLength).toBeDisabled();
  await expect(page.locator('.tac-replay-layer svg path[d]')).toHaveCount(0);
  await expect.poll(async () => (await read(page)).stored?.display?.replayTrail).toBe(false);
  await toolbar.getByRole('button', { name: '导入', exact: true }).click();
  await expect(page.locator('#tacReplayStart')).toBeDisabled();
  const chooser = page.waitForEvent('filechooser', { timeout: 5000 });
  await page.locator('#tacReplayPick').click();
  expect(await (await chooser).element().getAttribute('id')).toBe('tacReplayFolder');
  await expect.poll(() => requests).toEqual(['/replay_reference/replay_04.json']);
  await expect(toolbar.getByRole('button', { name: '导入', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
