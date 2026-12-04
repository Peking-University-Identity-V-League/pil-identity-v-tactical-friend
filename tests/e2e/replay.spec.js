import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect, read, tab, test, tool } from './helpers.js';

// A small protocol 4 fixture with synthetic positions and no player identifiers
// from a real match. The last empty segment is valid.
function pickle(value) {
  const chunks = [Buffer.from([0x80, 4])];
  function emit(item) {
    if (item === null) chunks.push(Buffer.from('N'));
    else if (typeof item === 'boolean') chunks.push(Buffer.from([item ? 0x88 : 0x89]));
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

function files({ zoneSelection = true, attachments = false, cageEvents = [], swarm = false, backstep = false,
  eliminationEvents = [], foolsGoldMatch = false, props = false, hunterDashSkill = null, umbrellaAndMusicboxes = false,
  sculptor = false, bloodyQueen = false, naiad = false, projectionAndWarp = false } = {}) {
  const world = ([x, y]) => [(x - 630) / 0.786, 0, (640 - y) / 0.788];
  const spawn = zoneSelection ? [[550, 700], [150, 395], [288, 880], [422, 310], [906, 720]]
    : [[894, 974], [602, 266], [237, 401], [1018, 463], [352, 805]];
  const machines = [[261, 442], [412, 952], [896, 399], [1059, 548], [1074, 880], [534, 278], [673, 733]];
  if (!zoneSelection) machines[0] = [379, 265];
  const basement = [[887, 453], [945, 467], [907, 526], [952, 526]];
  const dashHunter = { 1612: 63, 1617: 63, 3212: 105, 3216: 105 }[hunterDashSkill];
  const entities = Object.fromEntries([
    ...spawn.map((point, i) => [i + 1, {
      uid: i + 1, pid: (foolsGoldMatch ? [133, 94, 146, 17, 131]
        : [dashHunter ?? (cageEvents.length || backstep ? 140 : umbrellaAndMusicboxes ? 66 : sculptor ? 101
          : bloodyQueen ? 85 : naiad ? 109 : 136),
          props ? 139 : umbrellaAndMusicboxes ? 36 : 107, 152,
          props ? 91 : 17, swarm ? 100 : 131])[i],
      unit_type: i === 0 ? 1 : 2, pos: world(point),
      player_name: 'ReplayPlayer' + (i + 1),
    }]),
    ...machines.map((point, i) => [i + 6, { uid: i + 6, unit_type: 3, pos: world(point) }]),
    [13, { uid: 13, unit_type: 10, pos: world([661, 134]) }],
    [18, { uid: 18, unit_type: 6, pos: world([1214, 772]) }],
    ...(attachments ? [[19, { uid: 19, unit_type: 4, pos: world([629, 735]) }]] : []),
    ...basement.map((point, i) => {
      const [x, , z] = world(point);
      return [i + 14, { uid: i + 14, unit_type: 4, pos: [x, -68, z] }];
    }),
  ]);
  const moves = spawn.map(([x, y], i) => [1007 + i / 100, {
    data: { func: 'handle_joystick_move_self_event', args: [{ uid: i + 1, pos: world([x + 10, y]) }] },
  }]);
  const cipherEvents = [
    [1005.5, { data: { func: 'broadcast_all', args: [{ opt: 1, uid: 2, target_uid: 6 }] } }],
    [1005.51, { data: { id: 494, func: 'client_update_process', args: [25, 10, { 2: 1 }] } }],
    [1006.5, { data: { func: 'broadcast_all', args: [{ opt: 1, uid: 4, target_uid: 7 }] } }],
    [1006.51, { data: { id: 506, func: 'client_update_process', args: [30, 0, { 4: 1 }] } }],
    [1008, { data: { id: 494, func: 'process_fix_compete', args: [[2], 4, [2]] } }],
    [1008.5, { data: { id: 506, func: 'complete_fixed_by_door', args: [0] } }],
    [1008.5, { data: { id: 506, func: 'client_update_process', args: [100, 0, {}] } }],
  ];
  const intro = zoneSelection ? [] : [
    [1005.25, { et: 10150, key: 'rot_end' }],
    [1006, { et: 8, opt: 'camera_rot_end' }],
  ];
  const gateEvents = zoneSelection ? [] : [
    [1008.65, { key: 'sync_position_and_direction', uid: 2, sync_position: true, position: world([50, 180]) }],
    [1008.75, { data: { func: 'on_open_door_success', args: [2, true] } }],
  ];
  const state = (time, uid, state_id, params) => [time, { et: 202, uid, op: 0, state_id, params }];
  const move = (time, uid, point) => [time, {
    key: 'sync_position_and_direction', uid, sync_position: true, position: world(point),
  }];
  const warpArgs = { wormhole_id: 60, another_uid: 61, end_pos: world([790, 700]), target_dir: [1, 0, 0] };
  const projectionAndWarpEvents = projectionAndWarp ? [
    [1005.6, { et: 202, op: 1, uid: 1, params: { new_state_args: { skill_id: 8803 }, server_pos: world([550, 700]) } }],
    [1005.6, { et: 54, opt: 8, uid: 1, skill_id: 8803, args: warpArgs }],
    [1006.8, { et: 54, opt: 4, uid: 1, skill_id: 8803, args: warpArgs }],
    [1005.8, { et: 11007, opt: 7, uid: 62, pos: world([300, 500]) }],
    [1006.4, { et: 11007, opt: 15, uid: 62, position: world([420, 500]) }],
    [1006.8, { et: 11007, opt: 10, uid: 62 }],
    [1007.2, { et: 11007, opt: 7, uid: 62, pos: world([500, 500]) }],
    [1008, { et: 11007, opt: 10, uid: 62 }],
  ] : [];
  const attachmentEvents = attachments ? [
    state(1005.55, 1, 10, { catch_uid: 2 }),
    [1005.7, { et: 202, uid: 1, op: 1, state_id: 10 }],
    state(1005.7, 1, 11, { carry_uid: 2 }),
    move(1005.7, 1, [550, 700]),
    move(1006.2, 1, [560, 700]),
    [1006.6, { data: { func: 'broadcast_hang_param', args: [{ hang_uid: 2, butcher_uid: 1 }] } }],
    [1006.6, { et: 202, uid: 1, op: 1, state_id: 11 }],
    state(1006.602, 2, 19, { inter_pos_params: { uid: 14 } }),
    [1007.3, { data: { func: 'handle_rescure_event', args: [{ opt: 3, saved_uid: 2 }] } }],
    move(1007.45, 2, [250, 240]),
    state(1007.7, 1, 11, { carry_uid: 2 }),
    move(1007.7, 1, [560, 700]),
    move(1008, 1, [580, 700]),
    state(1008.2, 2, 25, {}),
    move(1008.35, 2, [250, 250]),
    state(1008.5, 1, 10, { catch_uid: 2 }),
    [1008.7, { et: 202, uid: 1, op: 1, state_id: 10 }],
  ] : [];
  const swarmPacket = (at, opt, fields) => [at, { et: 133, opt, beewall_uid: 100, ...fields }];
  const swarmEvents = swarm ? [
    swarmPacket(1005.5, 15, { civ_uid: 5, is_enter_beewall: true, fixed_pos: world([900, 720]) }),
    swarmPacket(1005.75, 0, { pos: world([875, 720]), dir: [-1, 0] }),
    swarmPacket(1006, 0, { pos: world([850, 720]), dir: [-1, 0] }),
    swarmPacket(1006.1, 6, { target_pos: world([500, 400]) }),
    swarmPacket(1006.25, 0, { pos: world([825, 720]), dir: [-1, 0] }),
    swarmPacket(1006.5, 15, { civ_uid: 5, is_enter_beewall: false, fixed_pos: world([820, 720]) }),
    swarmPacket(1006.6, 0, { pos: world([600, 550]), dir: [0, -1] }),
    move(1006.75, 5, [805, 720]),
  ] : [];
  const backstepEvent = (at, opt, skill_id) => [at, { et: 54, uid: 1, opt, skill_id }];
  const windup = (at, point) => [at, {
    et: 202, uid: 1, op: 1, params: { server_pos: world(point), new_state_args: { skill_id: 14015 } },
  }];
  const backstepEvents = backstep ? [
    windup(1005.5, [550, 700]),
    backstepEvent(1005.7, 8, 14016),
    backstepEvent(1006.35, 4, 14016),
    move(1006.35, 1, [645, 700]),
    windup(1007.05, [560, 700]),
    backstepEvent(1007.25, 8, 14016),
    [1007.7, { et: 10999, data: { func: 'handle_dir_sync_event', args: [
      { pos: world([840, 700]), dir: [1, 0], immdiate: true, need_reset_move_params: true },
    ] } }],
    [1007.7, { et: 10070, opt: 1, uid: 1, dir: [1, 0, 0], cross_info: { intersect_pos: world([615, 700]) } }],
    move(1008.6, 1, [900, 700]),
    backstepEvent(1008.6, 5, 14016),
  ] : [];
  const foolsGoldEvents = foolsGoldMatch ? [
    ...[550, 590, 630].map((x, i) => [1005.5 + i / 10, { et: 140, opt: 19, uid: 1, p: world([x, 700]) }]),
    state(1006.6, 2, 19, { inter_pos_params: { uid: 14 } }),
    [1007.2, { et: 10311, key: 'do_hook_escape', uid: 2, source_civilian: 2, source_uid: 14, dest_uid: 15 }],
    [1007.5, { et: 10311, key: 'end_hook_escape', uid: 2, source_civilian: 2, source_uid: 14, dest_uid: 15 }],
    [1008, { data: { func: 'handle_rescure_event', args: [{ opt: 3, saved_uid: 2 }] } }],
    move(1008.2, 2, [300, 400]),
  ] : [];
  const pushStart = (time, uid, point) => [time, {
    et: 54, opt: 8, uid, skill_id: 13807, args: { will_cast: true, civilian_pos: world(point), civilian_dir: [1, 0, 0] },
  }];
  const pushPosition = (time, uid, point) => [time, { et: 11000, opt: 5, uid, skill_id: 13807, self_pos: world(point) }];
  const propEvents = props ? [
    [1005.6, { et: 104, op: 0, info: { uid: 30, unit_type: 450, pos: world([320, 410]) } }],
    [1005.7, { et: 11000, opt: 1, info: { uid: 31, unit_type: 1060, state: 1, pos: world([600, 500]) } }],
    [1005.8, { et: 10311, key: 'create_smokelight', info: { uid: 32, unit_type: 146, pos: world([700, 500]) } }],
    [1006, { et: 11000, opt: 2, info: { uid: 31, new_state: 5, pos: world([680, 500]) } }],
    pushStart(1006.05, 2, [630, 500]),
    pushPosition(1006.15, 2, [658, 500]),
    pushPosition(1006.25, 2, [680, 500]),
    move(1006.35, 2, [697, 500]),
    [1006.1, { et: 10312, opt: 'sync_pos', uid: 32, pos: world([750, 510]) }],
    [1006.2, { et: 10061, opt: 15, uid: 30 }],
    [1006.3, { et: 422, key: 'add', info: { type: 75, related_uid: 32, position: world([750, 510]) } }],
    [1006.4, { et: 1236, opt: 12, board_uid: 30 }],
    pushStart(1006.45, 4, [680, 500]),
    pushPosition(1006.55, 4, [709, 500]),
    pushPosition(1006.65, 4, [727, 500]),
    move(1006.75, 4, [743, 500]),
    [1006.7, { et: 11000, opt: 2, info: { uid: 31, new_state: 10 } }],
    [1007.2, { et: 10061, opt: 15, uid: 31 }],
    [1007.6, { et: 10311, key: 'remove_smokelight', smoke_uid: 32 }],
  ] : [];
  const dashSamples = [[1005.85, 580], [1006, 610], [1006.2, 650]];
  const dashEvents = dashHunter === 63 ? [
    [1005.7, { et: 202, op: 1, uid: 1, params: { new_state_args: { skill_id: hunterDashSkill }, server_pos: world([550, 700]) } }],
    ...dashSamples.map(([t, x]) => [t, {
      et: 416, key: 'sync_server_pos', uid: 1, skill_id: hunterDashSkill, info: { pos: world([x, 700]) },
    }]),
    [1006.3, { et: 32, opt: 6, uid: 1, pos: world([690, 700]) }],
  ] : dashHunter === 105 ? [
    state(1005.7, 1, 47, { skill_id: hunterDashSkill, sync_lb_pos: { pos: world([550, 700]), dir: [1, 0] } }),
    ...dashSamples.map(([t, x]) => [t, { et: 448, opt: 13, uid: 1, skill_id: hunterDashSkill, pos: world([x, 700]) }]),
    [1006.2998, { et: 10999, data: { func: 'process_root_motion_event', args: [
      { op: 'sync_end_pos_dir', anim_name: 'spike_ex', end_pos: world([690, 700]), end_dir: [1, 0, 0] },
    ] } }],
    [1006.3, { et: 54, opt: 4, uid: 1, skill_id: hunterDashSkill }],
  ] : [];
  const musicboxEvents = umbrellaAndMusicboxes ? [
    [1005.5, { et: 422, key: 'add', uid: 2, info: { type: 3, mfid: 1, position: world([320, 410]), size_rate: 1 } }],
    [1005.7, { et: 422, key: 'add', uid: 2, info: { type: 4, mfid: 2, position: world([550, 500]), size_rate: 0.7 } }],
    [1005.8, { et: 421, key: 'create_umbrella', info: { unit_type: 401, uid: 30, pos: world([800, 650]) } }],
    [1006.05, { et: 422, key: 'del', uid: 1, mfid: 1 }],
    [1006.2, { et: 54, opt: 8, skill_id: 30001, uid: 2, args: { s_s_p: world([410, 400]) } }],
    [1006.4, { et: 54, opt: 8, skill_id: 30002, uid: 2, args: { s_s_p: world([410, 400]) } }],
    [1006.8, { et: 421, key: 'destroy_umbrella', umbrella_uid: 30 }],
    [1006.9, { et: 54, opt: 4, skill_id: 30002, uid: 2, args: { slide_end: world([510, 400]) } }],
    [1007.1, { et: 422, key: 'del', uid: 2, mfid: 1, break: true }],
    [1007.5, { et: 422, key: 'del', uid: 2, mfid: 2, break: false }],
  ] : [];
  const graveyardEvents = sculptor ? [
    [1005.5, { et: 10999, data: { func: 'create_unit_client', args: [
      { info: { unit_type: 315, uid: 30, pos: world([800, 650]), duration: 12, state: 0 } },
    ] } }],
    [1006, { et: 10999, data: { func: 'handle_sculptor_event', args: [
      { key: 'enter_state', uid: 30, state: 1 },
    ] } }],
    [1007, { et: 1055, destroy_uid: 30 }],
  ] : [];
  const statueSpawn = (time, uid, unitType, xy, component) => [time, { et: 10999, data: {
    func: 'create_unit_client', args: [{ info: {
      unit_type: unitType, uid, owner_uid: 1, pos: world(xy),
      combat: { components: { [component]: { shadow_instance_id: uid + 100 } } },
    } }],
  } }];
  const statueEvents = sculptor ? [
    statueSpawn(1005.6, 41, 312, [390, 500], 151),
    statueSpawn(1005.6, 42, 313, [550, 500], 151),
    [1006.4, { et: 10999, data: { func: 'handle_statue_event', args: [{
      key: 'sync_statue_pos', uid2pos: { 41: world([465, 500]), 42: world([475, 500]) },
    }] } }],
    statueSpawn(1006.5, 43, 314, [470, 500], '.unit_character.butcher.sculptor.StatueComponent'),
    [1006.5, { et: 1055, destroy_uid: 41 }],
    [1006.5, { et: 1055, destroy_uid: 42 }],
    [1006.9, { et: 10999, data: { func: 'handle_statue_event', id: 143, args: [{
      key: 'change_direction', position: world([580, 500]),
    }] } }],
    [1007.3, { et: 1055, destroy_uid: 43 }],
  ] : [];
  const mirrorEvents = bloodyQueen ? [
    [1005.5, { et: 439, key: 'create', info: {
      uid: 30, unit_type: 246, owner_uid: 1, pos: world([650, 700]), direction: [1, 0, 0], duration: 13,
    } }],
    [1006, { et: 439, key: 'create_image', info: {
      uid: 31, unit_type: 247, owner_uid: 1, mary_mirror_id: 30, pos: world([750, 700]),
    } }],
    [1006.3, { et: 439, key: 'rotate', mirror_uid: 30, direction: [0, 0, 1] }],
    [1006.5, { et: 439, key: 'exchange', self_uid: 1, mirror_image_uid: 31, target_position: world([570, 660]) }],
    [1007, { et: 439, key: 'destroy', mirror_uid: 30 }],
  ] : [];
  const planted = naiad === 'planted';
  const harpoonComponent = planted ? '154' : '.unit_character.butcher.mermaid.HarpoonComponent';
  const harpoonEvents = naiad ? [
    [planted ? 1006 : 1005.5, { et: 10999, data: { func: 'create_unit_client', args: [{ info: {
      uid: 30, unit_type: 422, owner_uid: 1, pos: world(planted ? [660, 700] : [550, 700]),
      combat: { components: { [harpoonComponent]: { shadow_instance_id: 31 } } },
    } }] } }],
    move(1005.7, 1, [550, 725]),
    [1006, { et: 10999, data: { func: 'handle_harpoon_event', id: 31,
      args: [planted ? { opt: 0, to_state: 7, args: {} }
        : { opt: 0, to_state: 2, args: { pos: world([660, 700]) } }] } }],
    move(1006.1, 1, [580, 735]),
    [1006.2, { et: 54, uid: 1, opt: 8, skill_id: 3331, args: { will_cast: true } }],
    [1006.7, { et: 54, uid: 1, opt: 4, skill_id: 3331 }],
    [1006.75, { data: { func: 'handle_joystick_move_self_event', args: [{ uid: 1, pos: world([665, 738]) }] } }],
    [1006.9, { et: 10999, data: { func: 'handle_harpoon_event', id: 31, args: [{ opt: 0, to_state: 4 }] } }],
    [1007.3, { et: 10999, data: { func: 'handle_harpoon_event', id: 31, args: [{ opt: 2 }] } }],
  ] : [];
  const recording = {
    'game_info.txt': { genius_data: {} },
    'total_info.txt': {
      version: 1, begin_battle_time_client: 1000, first_happen_time: 1005,
      video_frame: { 0: { t1: 1005, t2: 1009 }, 1: { t1: null, t2: null } },
      markers: [
        ...(zoneSelection ? [{ time: 3, type: 'cipher_done', extra: { uid: 6, fixers: [2] } }] : []),
        ...(zoneSelection ? [{ time: 3.75, type: 'gate_open', extra: { door_uid: 18, opener_uid: 2 } }] : []),
        { time: 4, type: 'eliminate', extra: { uid: 3 } },
      ],
      ...(zoneSelection ? { zone_select_info: { scene_id: 75, player_info: [
        { role_id: 107, unit_type: 2, zone_id: 81 },
        { role_id: 152, zone_id: 84 },
        { role_id: 17, unit_type: 2, zone_id: 999 },
      ] } } : {}),
    },
    'battle_frames_snapshot_1.txt': { data: [] },
    'battle_frames_snapshot_0.txt': {
      data: [{ snap_shot: { event_data: { scene_id: 75, entities, has_select_zone_stage: zoneSelection,
        entities_in_scene: { 18: { uid: 18, unit_type: 6, door_idx: '2' } } } },
        battle_event: [
          ...intro, ...moves, ...cipherEvents, ...gateEvents, ...attachmentEvents, ...cageEvents,
          ...swarmEvents, ...backstepEvents, ...eliminationEvents, ...foolsGoldEvents, ...propEvents, ...dashEvents, ...musicboxEvents,
          ...graveyardEvents, ...statueEvents, ...mirrorEvents, ...harpoonEvents, ...projectionAndWarpEvents,
        ]
          .sort((a, b) => a[0] - b[0]) }],
    },
  };
  return Object.entries(recording).map(([name, item]) => ({ name, mimeType: 'text/plain', buffer: pickle(item) }));
}

async function writeReplayFolder(testInfo, name, entries) {
  const path = testInfo.outputPath(name);
  await mkdir(path, { recursive: true });
  await Promise.all(entries.map(file => writeFile(join(path, file.name), file.buffer)));
  return path;
}

test('replay folder import checks files, jumps to a cipher event and transfers selected roles with undo', async ({ page }, testInfo) => {
  await expect(page.locator('#tacCipherCard')).toBeVisible();
  await tool(page, 'replay');
  await expect(page.locator('#tacCipherCard')).toBeHidden();
  const timeline = page.locator('#tacReplayTimeline');
  const footer = page.locator('.footer');
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  const input = page.locator('#tacReplayFolder');
  const pathInput = page.locator('#tacReplayPath');
  const selectFolder = async (name, entries) => {
    const path = await writeReplayFolder(testInfo, name, entries);
    await input.setInputFiles(path);
  };
  const recording = files();
  await expect(page.locator('#tacReplayImportCard input[type=file]')).toHaveCount(1);
  await expect(page.locator('.tac-replay-folder-row #tacReplayFolderButton + #tacReplayPath')).toBeVisible();
  await expect(page.locator('#tacReplayFolderButton')).toHaveText('选择文件夹');
  await expect(pathInput).toHaveAccessibleName('回放文件夹路径');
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
  await expect(dialog).toContainText('1、回放只在本地读取解析，不会上传服务器。支持匹配与排位模式对局回放。');
  await expect(dialog).toContainText('2、通常回放的前十秒为加载阶段，如果开局人物长时间不动，是正常现象。');
  await expect(dialog).toContainText('3、文件夹内需要有以下文件：');
  await expect(dialog).toContainText('battle_frames_snapshot_**.txt');
  await expect(dialog).toContainText('4、没有回放文件？');
  await expect(dialog.getByRole('button', { name: '点我体验' })).toBeVisible();
  await dialog.getByRole('button', { name: '关闭' }).click();
  await expect(dialog).toBeHidden();
  await expect(help).toBeFocused();
  await selectFolder('incomplete', recording.filter(file => !file.name.endsWith('_1.txt')));
  await expect(pathInput).toHaveValue('incomplete');
  await expect(page.locator('#tacReplaySelection')).toContainText('「incomplete」');
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayStatus')).toContainText('battle_frames_snapshot_1.txt');
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  const fullPath = testInfo.outputPath('complete');
  await pathInput.fill('"' + fullPath + '"');
  await selectFolder('complete', recording);
  await expect(pathInput).toHaveValue(fullPath);
  await expect(pathInput).toHaveAttribute('title', fullPath);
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
  await expect(page.locator('#tacReplayMatchCard ~ #tacReplayInfoCard')).toBeVisible();
  const cipherCard = page.locator('#tacReplayCipherCard');
  await expect(cipherCard).toBeVisible();
  const machines = cipherCard.locator('li');
  await expect(machines).toHaveCount(7);
  await expect(machines.first()).toContainText('未知');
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
  await seek('6.51');
  await expect(machines.first()).toContainText('35.0%');
  await expect(page.locator('.tac-replay-cipher-pct').first()).toBeVisible();
  await expect(page.locator('.tac-replay-cipher-pct').first()).toHaveText('35%');
  await seek('8.5');
  await expect(machines.first()).toContainText('100.0%');
  await expect(machines.nth(1)).toContainText('30.0%');
  await expect(machines.nth(1)).toContainText('大门解锁');
  await seek('0');
  await expect(machines.first()).toContainText('未知');
  await expect(page.locator('.tac-replay-cipher-pct').first()).toBeHidden();
  for (const id of ['tacReplayEvents', 'tacReplayPlayers', 'tacReplayScene']) {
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
    '玩具商', 'ReplayPlayer2', '中上 河道上段', '查看天赋',
  ]);
  await expect(players.locator('.tac-replay-player-zone')).toHaveText(['中上 河道上段', '中心 中场', '#999', '', '']);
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
  await page.locator('#tacReplayPlayers input').first().uncheck();
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(4);
  await selectFolder('invalid', [{ name: 'total_info.txt', buffer: Buffer.from('invalid') }]);
  await expect(pathInput).toHaveValue('');
  await expect(page.locator('#tacReplaySelection')).toContainText('「invalid」');
  await page.locator('#tacReplayStart').click();
  await expect(page.locator('#tacReplayStatus')).toContainText('game_info.txt');
  await expect(page.locator('.tac-replay-player:visible')).toHaveCount(4);
  await page.locator('#tacReplayMatchCard').getByRole('button', { name: '将此刻置入战术面板' }).click();
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
  await expect(page.locator('.tac-token:visible')).toHaveCount(4);
  const placedCiphers = page.locator('#tacCipherCard .tac-cipher-row');
  await expect(page.locator('#tacCipherCardText')).toHaveText(/^第 3 \/ \d+ 组$/);
  await expect(placedCiphers).toHaveCount(7);
  await expect(placedCiphers.locator('.tac-cipher-row-val')).toHaveText(['100%', '30%', '', '', '', '', '']);
  await expect(placedCiphers.first().locator('img')).toHaveAttribute('src', doneIcon);
  await page.locator('#tacUndoBtn').click();
  await expect(page.locator('.tac-token:visible')).toHaveCount(0);
  await expect(page.locator('#tacCipherCard .tac-cipher-row-val').filter({ hasText: '%' })).toHaveCount(0);
  await tool(page, 'replay');
  await expect(timeline).toBeVisible();
  await tool(page, 'anim');
  await expect(timeline).toBeHidden();
  await expect(page.locator('#tacTimeline')).toBeVisible();
  await expect(footer).toBeHidden();
  await tool(page, 'replay');
  await page.locator('#tacReplayClose').click();
  await expect(timeline).toBeHidden();
  await expect(footer).toBeVisible();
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
  for (const toggle of await page.locator('#tacReplayPlayers input').all()) await toggle.uncheck();
  await page.locator('#tacReplayMatchCard').getByRole('button', { name: '将此刻置入战术面板' }).click();
  await expect(page.locator('.tac-token:visible')).toHaveCount(0);
  await expect(page.locator('#tacCipherCard .tac-cipher-row-val')).toHaveText(['100%', '30%', '', '', '', '', '']);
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
  expect(escapedX).toBeCloseTo(rescuedX, 3);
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
  expect(imageX).toBeCloseTo(hunterX, 2);
  expect(imageY + hunterY).toBeCloseTo(2 * mirrorY, 2);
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
  await page.locator('#tacReplayHelp').click();
  const dialog = page.getByRole('dialog', { name: '导入须知' });
  const demo = dialog.getByRole('button', { name: '点我体验' });
  const options = dialog.locator('#tacReplayDemos');
  await expect(options).toBeHidden();
  await demo.click();
  await expect(demo).toHaveAttribute('aria-expanded', 'true');
  await expect(options.getByRole('button')).toHaveText(Array.from({ length: 8 }, (_, i) => `示例0${i + 1}`));
  expect(requests).toEqual([]);
  const demo04 = options.getByRole('button', { name: '示例04' });
  await demo04.click();
  try {
    await expect(dialog.getByRole('status')).toHaveText('正在导入示例04，请稍等……');
    await expect(dialog.getByRole('status')).toBeVisible();
    await expect(demo04).toBeDisabled();
  } finally {
    finishDownload();
  }
  await expect(page.locator('#tacReplayPath')).toHaveValue('replay_reference/replay_04.json');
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

  const settings = page.getByRole('group', { name: '角色设置' });
  const circle = settings.getByRole('checkbox', { name: '圆框' });
  const arrow = toyMerchant.locator('.tac-replay-bearing');
  const direction = settings.getByRole('checkbox', { name: '朝向' });
  const trail = settings.getByRole('checkbox', { name: '轨迹线', exact: true });
  const size = settings.getByRole('slider', { name: '图标大小' });
  const trailLength = settings.getByRole('slider', { name: '轨迹线长度' });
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
  await page.locator('#tacReplayStart').click();
  await expect.poll(() => requests).toEqual(Array(2).fill('/replay_reference/replay_04.json'));
  await expect(page.locator('#tacReplayStart')).toBeEnabled();
});
