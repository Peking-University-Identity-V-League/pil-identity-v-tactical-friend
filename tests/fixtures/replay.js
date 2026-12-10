import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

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

export function files({ zoneSelection = true, attachments = false, cageEvents = [], swarm = false, backstep = false,
  eliminationEvents = [], foolsGoldMatch = false, props = false, hunterDashSkill = null, umbrellaAndMusicboxes = false,
  sculptor = false, bloodyQueen = false, naiad = false, projectionAndWarp = false, scoreboard = false,
  rescueReport = false, smileyParts = false, survivorCount = 4 } = {}) {
  const world = ([x, y]) => [(x - 630) / 0.786, 0, (640 - y) / 0.788];
  const spawn = (zoneSelection ? [[550, 700], [150, 395], [288, 880], [422, 310], [906, 720]]
    : [[894, 974], [602, 266], [237, 401], [1018, 463], [352, 805]]).slice(0, 1 + survivorCount);
  const machines = [[261, 442], [412, 952], [896, 399], [1059, 548], [1074, 880], [534, 278], [673, 733]];
  if (!zoneSelection) machines[0] = [379, 265];
  const basement = [[887, 453], [945, 467], [907, 526], [952, 526]];
  const dashHunter = { 1612: 63, 1617: 63, 3212: 105, 3216: 105 }[hunterDashSkill];
  const entities = Object.fromEntries([
    ...spawn.map((point, i) => [i + 1, {
      uid: i + 1, pid: (foolsGoldMatch ? [133, 94, 146, 17, 131]
        : [dashHunter ?? (cageEvents.length || backstep ? 140 : umbrellaAndMusicboxes ? 66 : sculptor ? 101
          : bloodyQueen ? 85 : naiad ? 109 : smileyParts ? 2 : 136),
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
  const statsEvents = scoreboard ? [
    [1005.2, { et: 47, key: 'sync_state', uid: 2, chase_uid: 1, flag: true }],
    [1006.2, { et: 47, key: 'sync_state', uid: 2, chase_uid: 1, flag: false }],
    [1008.71, { et: 47, key: 'sync_state', uid: 3, chase_uid: 1, flag: true }],
    [1008.72, { et: 47, key: 'sync_state', uid: 3, chase_uid: 1, flag: true }],
    [1008.8, { et: 47, key: 'sync_state', uid: 2, chase_uid: 1, flag: true }],
    [1006.5, { et: 79, uid: 3, fear_state: 2 }],
    [1006.6, { et: 79, uid: 3, fear_state: 2 }],
    [1006.7, { et: 202, op: 0, uid: 1, state_id: 46 }],
    [1007.05, { data: { func: 'on_tag_add', eid: 2, args: ['Player.ImmuneControl.Flywheel'] } }],
    [1007.06, { data: { func: 'on_tag_add', eid: 2, args: ['Player.ImmuneDamage.Flywheel'] } }],
    [1007.08, { et: 202, op: 0, uid: 2, state_id: 39 }],
    [1007.1, { et: 202, op: 0, uid: 2, state_id: 6 }],
    [1007.2, { data: { func: 'handle_rescure_event', channel: 13, id: 22, args: [{ opt: 3, saved_uid: 3 }] } }],
    [1007.4, { data: { func: 'handle_cure_event', eid: 2, args: [{ opt: 3, cured_uid: 3 }] } }],
    [1007.41, { data: { func: 'handle_cured_event', eid: 3, args: [{ opt: 6, curer_uids: [2] }] } }],
    [1007.42, { data: { func: 'handle_cured_event', eid: 4, args: [{ opt: 6, curer_uids: [3] }] } }],
    [1007.45, { data: { func: 'client_update_process', id: 88, args: [0, 1, { 3: 3, 5: 1 }] } }],
    [1007.55, { data: { func: 'client_update_process', id: 88, args: [20, 1, { 3: 3, 5: 1 }] } }],
    [1007.56, { et: 202, op: 0, state_id: 38, uid: 2, params: { panel_uid: 41 } }],
    [1007.57, { data: { func: 'handle_panel_event', eid: 2, args: [{ opt: 2, wood_uid: 41 }] } }],
    [1007.57, { et: 202, op: 0, state_id: 18, uid: 1, params: { putdown_uid: 2 } }],
    [1007.58, { et: 8900, lst: [{ opt: 'panel_hit', h: true }, { opt: 'panel_hit', h: true }] }],
    [1007.6, { data: { func: 'handle_panel_event', args: [{ opt: 3, panel_uid: 40 }] } }],
    [1007.7, { data: { func: 'handle_attack_event', args: [{ opt: 2, hit_uid: 3, is_shock_hit: 1, is_normal_attack: true }] } }],
    [1007.701, { data: { func: 'handle_attack_event', args: [{ opt: 2, hit_uid: 2, is_normal_attack: true }] } }],
    [1007.702, { data: { func: 'handle_attack_event', args: [{ opt: 2, hit_uid: 5, is_normal_attack: true }] } }],
    [1007.72, { data: { func: 'handle_attack_event', args: [{ opt: 2, hit_uid: 4, is_shock_hit: 3 }] } }],
    [1007.9, { et: 202, op: 0, uid: 1, state_id: 6 }],
    [1008.1, { et: 202, op: 0, state_id: 38, uid: 3, params: { panel_uid: 42 } }],
    [1008.11, { et: 8900, lst: [{ opt: 'panel_hit', h: true }] }],
    [1008.5, { et: 202, op: 0, state_id: 38, uid: 4, params: { panel_uid: 43 } }],
    [1008.51, { et: 8900, lst: [{ opt: 'panel_hit', h: false }] }],
    [1008.6, { et: 202, op: 0, uid: 1, state_id: 46 }],
    [1008.7, { data: { func: 'broadcast_hang_param', args: [{ butcher_uid: 1, hang_uid: 2 }] } }],
  ] : [];
  const hang = time => [time, { data: { func: 'broadcast_hang_param', args: [{ butcher_uid: 1, hang_uid: 2 }] } }];
  const rescue = (time, eid, opt) => [time, { data: { func: 'handle_rescure_event', eid, args: [{ opt, saved_uid: 2 }] } }];
  const rescueEvents = rescueReport ? [
    hang(1005.05),
    state(1005.2, 2, 20, {}),
    rescue(1005.4, 3, 4),
    rescue(1005.4, 3, 4),
    rescue(1005.5, 3, 4),
    state(1005.6, 2, 20, {}),
    rescue(1005.7, 4, 4),
    rescue(1006.2, 4, 3),
    hang(1006.6),
    state(1006.8, 2, 20, {}),
    rescue(1007, 3, 4),
    [1007.1, { et: 79, uid: 3, fear_state: 2 }],
    rescue(1007.2, 4, 4),
    rescue(1007.8, 4, 3),
    hang(1008.3),
    state(1008.6, 2, 20, {}),
    state(1008.6, 2, 60, {}),
  ] : [];
  const recording = {
    'game_info.txt': { genius_data: {}, ...(scoreboard ? {
      all_player_result: [{ pid: entities[2].pid, utype: 2, res_type: 5 }],
      self_result: { base_info: { uid: 2 }, spec_info: { fix_rate: 125 } },
    } : {}) },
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
        ...(scoreboard ? { combat_core_info: {
          survivor: { entity_id: 2, components: { action: { shadow_instance_id: 22 } } },
          cipher: { entity_id: 8, components: { progress: { shadow_instance_id: 88 } } },
        } } : {}),
        entities_in_scene: {
          18: { uid: 18, unit_type: 6, door_idx: '2' },
          ...(smileyParts ? {
            20: { uid: 20, owner_uid: 1, unit_type: 209, creature_id: 17, position: world([300, 500]) },
          } : {}),
        } } },
        battle_event: [
          ...intro, ...moves, ...cipherEvents, ...gateEvents, ...attachmentEvents, ...cageEvents,
          ...swarmEvents, ...backstepEvents, ...eliminationEvents, ...foolsGoldEvents, ...propEvents, ...dashEvents, ...musicboxEvents,
          ...graveyardEvents, ...statueEvents, ...mirrorEvents, ...harpoonEvents, ...projectionAndWarpEvents, ...statsEvents,
          ...rescueEvents,
        ]
          .sort((a, b) => a[0] - b[0]) }],
    },
  };
  return Object.entries(recording).map(([name, item]) => ({ name, mimeType: 'text/plain', buffer: pickle(item) }));
}

export async function writeReplayFolder(testInfo, name, entries) {
  const path = testInfo.outputPath(name);
  await mkdir(path, { recursive: true });
  await Promise.all(entries.map(file => writeFile(join(path, file.name), file.buffer)));
  return path;
}
