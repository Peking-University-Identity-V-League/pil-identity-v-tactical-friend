import { expect, read, test, tool } from './helpers.js';

// A small protocol 4 fixture with synthetic positions and no player identifiers
// from a real match. The last empty segment is valid.
function pickle(value) {
  const chunks = [Buffer.from([0x80, 4])];
  function emit(item) {
    if (item === null) chunks.push(Buffer.from('N'));
    else if (typeof item === 'number') {
      const bytes = Buffer.alloc(9);
      bytes[0] = 0x47;
      bytes.writeDoubleBE(item, 1);
      chunks.push(bytes);
    } else if (typeof item === 'string') {
      const bytes = Buffer.from(item, 'utf8');
      chunks.push(Buffer.from([0x8c, bytes.length]), bytes);
    } else if (Array.isArray(item)) {
      chunks.push(Buffer.from(']('));
      item.forEach(emit);
      chunks.push(Buffer.from('e'));
    } else {
      chunks.push(Buffer.from('}('));
      Object.entries(item).forEach(([key, val]) => { emit(key); emit(val); });
      chunks.push(Buffer.from('u'));
    }
  }
  emit(value);
  chunks.push(Buffer.from('.'));
  return Buffer.concat(chunks);
}

function files() {
  const world = ([x, y]) => [(x - 630) / 0.786, 0, (640 - y) / 0.788];
  const spawn = [[550, 700], [150, 395], [288, 880], [422, 310], [906, 720]];
  const machines = [[261, 442], [412, 952], [896, 399], [1059, 548], [1074, 880], [534, 278], [673, 733]];
  const entities = Object.fromEntries([
    ...spawn.map((point, i) => [i + 1, {
      uid: i + 1, pid: [136, 107, 152, 17, 131][i], unit_type: i === 0 ? 1 : 2, pos: world(point),
    }]),
    ...machines.map((point, i) => [i + 6, { uid: i + 6, unit_type: 3, pos: world(point) }]),
  ]);
  const moves = spawn.map(([x, y], i) => [1007 + i / 100, {
    data: { func: 'handle_joystick_move_self_event', args: [{ uid: i + 1, pos: world([x + 10, y]) }] },
  }]);
  const recording = {
    'game_info.txt': { genius_data: {} },
    'total_info.txt': {
      version: 1, begin_battle_time_client: 1000, first_happen_time: 1005,
      video_frame: { 0: { t1: 1005, t2: 1009 }, 1: { t1: null, t2: null } },
      markers: [{ time: 3, type: 'cipher_done', extra: { uid: 6, fixers: [2] } }],
    },
    'battle_frames_snapshot_1.txt': { data: [] },
    'battle_frames_snapshot_0.txt': {
      data: [{ snap_shot: { event_data: { scene_id: 75, entities } }, battle_event: moves }],
    },
  };
  return Object.entries(recording).map(([name, item]) => ({ name, mimeType: 'text/plain', buffer: pickle(item) }));
}

test('replay import checks files, jumps to a cipher event and transfers selected roles with undo', async ({ page }) => {
  await tool(page, 'replay');
  const input = page.locator('#tacReplayFiles');
  const recording = files();
  await input.setInputFiles(recording.filter(file => !file.name.endsWith('_1.txt')));
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayStatus')).toContainText('battle_frames_snapshot_1.txt');
  await input.setInputFiles(recording);
  await expect(page.locator('#tacReplayInfoCard')).toBeHidden();
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplaySummary')).toContainText('第 3 组密码机');
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(5);
  await expect(page.locator('.tac-replay-cipher:visible')).toHaveCount(7);
  expect((await read(page)).board.tokens).toHaveLength(0);
  await page.locator('#tacReplayEvents button').filter({ hasText: '密码机点亮' }).click();
  await expect(page.locator('#tacReplayTime')).toHaveText('0:08.00 / 0:09.00');
  await expect(page.locator('.tac-replay-cipher.is-complete')).toHaveCount(1);
  await page.locator('#tacReplayPlayers input').first().uncheck();
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(4);
  await input.setInputFiles([{ name: 'total_info.txt', mimeType: 'text/plain', buffer: Buffer.from('invalid') }]);
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayStatus')).toContainText('game_info.txt');
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(4);
  await page.locator('#tacReplayAdd').click();
  await expect(page.locator('.tac-token:visible')).toHaveCount(4);
  await page.locator('#tacUndoBtn').click();
  await expect(page.locator('.tac-token:visible')).toHaveCount(0);
});
