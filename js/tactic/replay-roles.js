function readToyMerchantFlight(event) {
  // Flight uses dedicated packets through takeoff, glide and landing.
  switch (event.opt) {
    case 5:
      return { uid: event.uid, pos: event.sync_pos, direction: event.sync_dir, priority: 2 };
    case 28:
      return { uid: event.uid, pos: event.target_pos, direction: event.target_dir, priority: 1 };
    case 8:
      return { uid: event.uid, direction: event.sync_v_dir_xz };
    default:
      return null;
  }
}

function worldDirection(heading) {
  return Array.isArray(heading) && heading.length === 2 ? [heading[0], 0, heading[1]] : heading;
}

function createGeishaDashReader(isPosition, lastPosition) {
  const dashes = new Map();
  const isDash = skill => skill === 1612 || skill === 1617;
  return (event, time, record) => {
    const { uid, et, opt, skill_id: skill, params } = event;
    const previous = dashes.get(uid);
    if (et === 202 && event.op === 1 && isDash(params?.new_state_args?.skill_id) && isPosition(params.server_pos)) {
      record(time, uid, params.server_pos, 4, null, { keep: true });
      dashes.set(uid, { skill: params.new_state_args.skill_id, time });
    } else if (et === 54 && isDash(skill) && opt === 8 && event.args?.will_cast !== false) {
      if (previous?.skill === skill && time - previous.time <= 0.02) return;
      const pos = lastPosition(uid);
      if (!pos) return;
      record(time, uid, pos, 4, null, { keep: true });
      dashes.set(uid, { skill, time });
    } else if (et === 416 && event.key === 'sync_server_pos' && isDash(skill) && isPosition(event.info?.pos)) {
      const gap = previous?.skill === skill && time - previous.time <= 0.5 ? false : undefined;
      record(time, uid, event.info.pos, 4, null, { keep: true, gap });
      dashes.set(uid, { skill, time });
    } else if (et === 32 && opt === 6 && previous && time - previous.time <= 0.5 && isPosition(event.pos)) {
      record(time, uid, event.pos, 4, worldDirection(event.dir), { keep: true, gap: false });
      dashes.delete(uid);
    } else if (et === 54 && isDash(skill) && (opt === 4 || opt === 5) && previous?.skill === skill) {
      dashes.delete(uid);
    }
  };
}

function createUndeadSprintReader(isPosition) {
  const sprints = new Map();
  const isSprint = skill => skill === 3212 || skill === 3216;
  let rootMotionEnd;
  return (event, time, record) => {
    const { uid, et, opt, skill_id: skill, params } = event;
    if (et === 10999 && event.data?.func === 'process_root_motion_event') {
      const motion = event.data.args?.[0];
      if (motion?.op === 'sync_end_pos_dir' && motion.anim_name === 'spike_ex' && isPosition(motion.end_pos)) {
        rootMotionEnd = { time, pos: motion.end_pos, direction: motion.end_dir };
      }
      return;
    }
    const previous = sprints.get(uid);
    if (et === 202 && event.op === 0 && isSprint(params?.skill_id)) {
      const pos = params.sync_lb_pos?.pos ?? params.lock_bone_param?.anim_start_pos;
      record(time, uid, pos, 4, worldDirection(params.sync_lb_pos?.dir), { keep: true });
      sprints.set(uid, { skill: params.skill_id, time });
    } else if (et === 54 && opt === 8 && isSprint(skill) && event.args?.will_cast !== false) {
      if (previous?.skill === skill && time - previous.time <= 0.02) return;
      record(time, uid, event.args?.state_args?.lock_bone_param?.anim_start_pos, 4, null, { keep: true });
      sprints.set(uid, { skill, time });
    } else if (et === 448 && opt === 13 && isSprint(skill) && isPosition(event.pos)) {
      const gap = previous?.skill === skill && time - previous.time <= 0.5 ? false : undefined;
      record(time, uid, event.pos, 4, null, { keep: true, gap });
      sprints.set(uid, { skill, time });
    } else if (et === 54 && (opt === 4 || opt === 5) && isSprint(skill) && previous?.skill === skill) {
      // The root-motion endpoint has no UID. Pair it with the matching sprint completion.
      if (rootMotionEnd && time >= rootMotionEnd.time && time - rootMotionEnd.time <= 0.02) {
        record(rootMotionEnd.time, uid, rootMotionEnd.pos, 4, worldDirection(rootMotionEnd.direction), { keep: true, gap: false });
        rootMotionEnd = null;
      }
      sprints.delete(uid);
    }
  };
}

function createAirbagMovementReader(lastPosition) {
  const lastPushTime = new Map();
  return (event, time, record) => {
    const { uid, et, opt, skill_id: skill } = event;
    if (skill === 13807) {
      const starts = et === 54 && opt === 8 && event.args?.will_cast !== false;
      const moves = et === 11000 && opt === 5;
      // The packet UID identifies whoever used the airbag, independent of its owner.
      if ((!starts && !moves) || !lastPosition(uid)) return;
      lastPushTime.set(uid, time);
      const pos = starts ? event.args?.civilian_pos : event.self_pos;
      const direction = starts ? worldDirection(event.args?.civilian_dir ?? event.args?.move_dir) : null;
      record(time, uid, pos, 4, direction, { keep: true });
      return;
    }
    if (event.key !== 'sync_position_and_direction' || !event.sync_position) return;
    const last = lastPushTime.get(uid);
    if (last === undefined) return;
    lastPushTime.delete(uid);
    // Keep the immediate final position sync before ordinary movement resumes.
    if (time >= last && time - last <= 0.25) record(time, uid, event.position, 4, null, { keep: true });
  };
}

function createGoatmanBackstepReader(isUid, isPosition, lastPosition) {
  const backsteps = new Map();
  let immediateSync;
  return (event, time, record) => {
    if (event.et === 10999 && event.data?.func === 'handle_dir_sync_event') {
      const sync = event.data.args?.[0];
      if (sync?.immdiate === true && sync.need_reset_move_params === true && isPosition(sync.pos)) {
        immediateSync = { time, pos: sync.pos, direction: worldDirection(sync.dir) };
      }
      return;
    }
    const { uid, et, opt, skill_id: skill } = event;
    if (!isUid(uid)) return;
    const previous = backsteps.get(uid);
    if (et === 202 && event.op === 1 && event.params?.new_state_args?.skill_id === 14015
      && isPosition(event.params.server_pos)) {
      backsteps.set(uid, { windup: time, pos: event.params.server_pos });
      return;
    }
    if (et === 54 && opt === 8 && skill === 14015) {
      if (previous?.windup == null || time - previous.windup > 0.1) {
        const guess = event.args?.suspect_client_pos;
        backsteps.set(uid, { windup: time, pos: isPosition(guess) ? guess : lastPosition(uid) });
      }
      return;
    }
    if (et === 54 && opt === 8 && skill === 14016 && event.args?.will_cast !== false) {
      if (previous?.start != null && time - previous.start <= 0.1) return;
      const pos = previous?.windup != null && time - previous.windup <= 1 ? previous.pos : lastPosition(uid);
      backsteps.set(uid, { start: time });
      record(time, uid, pos, 4, null, { keep: true });
      return;
    }
    if (previous?.start == null) return;
    if (time - previous.start > 3 || (previous.end != null && time - previous.end > 0.12)) {
      backsteps.delete(uid);
      return;
    }
    if ((et === 54 && skill === 14016 && (opt === 4 || opt === 5))
      || (et === 202 && event.op === 1 && event.state_id === 151)) {
      previous.end ??= time;
      return;
    }
    if (et === 10070 && opt === 1 && (previous.end == null || time <= previous.end)
      && event.not_real_loop !== true && isPosition(event.cross_info?.intersect_pos)) {
      // Replay timestamps are rounded to milliseconds. Keep the entrance just before the exit.
      const entranceTime = Math.round((time - 0.001) * 1000) / 1000;
      if (entranceTime > previous.start) {
        record(entranceTime, uid, event.cross_info.intersect_pos, 4, null, { keep: true, gap: false });
      }
      // The immediate position RPC has no player UID. Pair it with the crossing by time and direction.
      const direction = worldDirection(event.dir);
      const exit = immediateSync && time >= immediateSync.time && time - immediateSync.time <= 0.02
        && isPosition(immediateSync.direction) && isPosition(direction)
        && Math.hypot(immediateSync.direction[0] - direction[0], immediateSync.direction[2] - direction[2]) < 0.01;
      previous.crossing = time;
      previous.missingExit = !exit;
      if (exit) {
        record(time, uid, immediateSync.pos, 4, direction, { keep: true, gap: true });
        immediateSync = null;
      }
    } else if (event.key === 'sync_position_and_direction' && event.sync_position && isPosition(event.position)) {
      const gap = previous.missingExit === true || previous.crossing === time;
      record(time, uid, event.position, 4, null, { keep: true, gap });
      previous.missingExit = false;
      if (previous.end != null) backsteps.delete(uid);
    }
  };
}

function createNaiadDashReader(isUid, isPosition, lastPosition) {
  const dashes = new Map();
  return (event, time, record) => {
    if (event.et === 54 && event.skill_id === 3331 && isUid(event.uid)) {
      if (event.opt === 8 && event.args?.will_cast !== false) {
        record(time, event.uid, lastPosition(event.uid), 4, null, { keep: true, gap: false });
        dashes.set(event.uid, { end: null });
      } else if (event.opt === 4 || event.opt === 5) {
        const dash = dashes.get(event.uid);
        if (dash) dash.end = time;
      }
      return;
    }
    const { func, args } = event.data ?? {};
    if (func !== 'handle_joystick_move_self_event' && func !== 'handle_joystick_move_all_event') return;
    const move = args?.[0];
    const dash = dashes.get(move?.uid);
    if (dash?.end == null || time < dash.end || !isPosition(move.pos)) return;
    dashes.delete(move.uid);
    // The first movement update after the dash supplies its endpoint.
    if (time - dash.end <= 0.5) record(time, move.uid, move.pos, 4, null, { keep: true, gap: false });
  };
}

function createQueenBeeDashReader(isPosition) {
  let dash;
  return (event, time, record) => {
    const { et, opt, uid, skill_id: skill, data } = event;
    if (et === 54 && skill === 15118) {
      if (opt === 8 && event.args?.will_cast !== false) {
        dash = { uid, time };
      } else if (dash?.uid === uid && (opt === 4 || opt === 5)) {
        // The position RPCs bracket the dash, but don't carry the player's UID.
        if (dash.end && time - dash.end.time <= 0.03) {
          record(dash.start.time, uid, dash.start.pos, 4, dash.start.dir, { keep: true });
          record(dash.end.time, uid, dash.end.pos, 4, dash.end.dir, { keep: true, gap: false });
        }
        dash = null;
      }
    } else if (dash && time - dash.time <= 2 && et === 10999 && data?.func === 'handle_dir_sync_event') {
      const sync = data.args?.[0];
      const dir = worldDirection(sync?.dir);
      if (sync?.include_self !== true || !isPosition(sync.pos) || !isPosition(dir)) return;
      const sample = { time, pos: sync.pos, dir };
      if (!dash.start && time - dash.time <= 0.03) {
        dash.start = sample;
        dash.component = data.id;
      } else if (dash.start && data.id === dash.component) {
        dash.end = sample;
      }
    }
  };
}

function createDiscipleDashReader(isPosition, lastPosition) {
  const isCatwalk = skill => skill === 2815 || skill === 2819;
  let dash;
  return (event, time, record) => {
    const { et, opt, uid, skill_id: skill, params, data } = event;
    if (et === 202 && event.op === 1 && isCatwalk(params?.new_state_args?.skill_id)) {
      record(time, uid, params.server_pos, 4, null, { keep: true });
    } else if (et === 54 && isCatwalk(skill)) {
      if (opt === 8 && event.args?.will_cast !== false) {
        dash = { uid, skill, start: time, component: null };
        record(time, uid, lastPosition(uid), 4, null, { keep: true });
      } else if ((opt === 4 || opt === 5) && dash?.uid === uid && dash.skill === skill) {
        dash = null;
      }
    } else if (dash && time - dash.start <= 2 && et === 10999 && data?.func === 'handle_dir_sync_event') {
      const move = data.args?.[0];
      // The setup RPC names the skill; subsequent position packets only identify its component.
      if (move?.rotate_by_cam_cond?.[1] === dash.skill && Number.isSafeInteger(data.id)) dash.component = data.id;
      if (dash.component === null || data.id !== dash.component) return;
      const pos = move?.args?.check_type === 201 ? move.pos : move?.server_pos;
      if (isPosition(pos)) record(time, dash.uid, pos, 4, worldDirection(move.dir), { keep: true, gap: false });
    }
  };
}

function createSurvivorRushReader(isUid, isPosition, lastPosition) {
  const dashes = new Map();
  return (event, time, record) => {
    const { et, opt, uid, skill_id: skill, args, data } = event;
    if (et === 54 && (skill === 3130 || skill === 3003) && isUid(uid)) {
      if (opt === 8 && args?.will_cast !== false) {
        const pos = lastPosition(uid) ?? args?.pos;
        if (!isPosition(pos)) return;
        dashes.set(uid, { uid, pos, time, component: null, kind: skill === 3130 ? 'minder_rush' : 'sprint' });
        record(time, uid, pos, 4, worldDirection(args?.dir), { keep: true });
      } else if (opt === 4 || opt === 5) {
        const dash = dashes.get(uid);
        if (dash?.kind === 'sprint' && !dash.collision && dash.component !== null) dash.end = time;
        else dashes.delete(uid);
      }
      return;
    }
    if (et === 8889 && event.key === 'qianfeng_sprint' && dashes.get(uid)?.kind === 'sprint') {
      record(time, uid, event.server_pos, 4, worldDirection(event.server_dir), { keep: true, gap: false });
      dashes.get(uid).collision = true;
      return;
    }
    if (!dashes.size || et !== 10999 || data?.func !== 'handle_dir_sync_event' || !isUid(data.id)) return;
    const move = data.args?.[0];
    const kind = move?.args?.sync_type;
    if (!isPosition(move?.pos)) return;
    if (kind === 'sprint' && move.args.check_type === 304) {
      for (const dash of dashes.values()) {
        if (dash.component !== data.id || dash.end == null) continue;
        // A sprint without a collision sends its final position in a separate sync.
        if (time - dash.end <= 0.25) {
          record(dash.end, dash.uid, move.pos, 4, worldDirection(move.dir), { keep: true, gap: false });
        }
        dashes.delete(dash.uid);
        break;
      }
      return;
    }
    if (!((kind === 'sprint' && move.args.check_type === 301)
      || (kind === 'minder_rush' && move.args.check_type === 801))) return;
    let nearest, distance = 45;
    for (const dash of dashes.values()) {
      if (dash.kind !== kind || dash.end != null) continue;
      if (dash.component === data.id) { nearest = dash; break; }
      if (dash.component !== null || time - dash.time > 0.5) continue;
      // Position packets omit the player UID. Match their first sample to the nearby cast origin.
      const delta = Math.hypot(...move.pos.map((value, axis) => value - dash.pos[axis]));
      if (delta < distance) { nearest = dash; distance = delta; }
    }
    if (!nearest) return;
    nearest.component = data.id;
    record(time, nearest.uid, move.pos, 4, worldDirection(move.dir), { keep: true, gap: false });
  };
}

function createMemoryFragmentMovementReader(isUid, isPosition, lastPosition) {
  const pushes = new Map();
  return (event, time, record) => {
    const { et, op, uid, params, key, extra_info: info } = event;
    if (!isUid(uid)) return;
    if (et === 202 && op === 1 && params?.new_state_args?.src_mf_type === 55) {
      // The movement component is shared by other skills. Only follow a push started by a page.
      pushes.set(uid, { time, pos: params.server_pos, motion: null });
      return;
    }
    if (et !== 511) return;
    const push = pushes.get(uid);
    if (!push) return;
    if (key === 'activate_component') {
      if (time - push.time > 0.25 || !isUid(info?.motion_id)) {
        pushes.delete(uid);
        return;
      }
      push.motion = info.motion_id;
      const pos = isPosition(push.pos) ? push.pos : lastPosition(uid);
      record(time, uid, pos, 4, null, { keep: true });
    } else if (key === 'sync_move_position' && push.motion !== null && Array.isArray(info?.entries)
        && info.entries.some(entry => entry?.motion_id === push.motion)) {
      record(time, uid, info.pos, 4, null, { keep: true, gap: false });
    } else if (key === 'inactivate_component' && push.motion !== null && info?.motion_id === push.motion) {
      record(time, uid, info.pos, 4, null, { keep: true, gap: false });
      pushes.delete(uid);
    }
  };
}

function createWarpMovementReader(isUid, isPosition, lastPosition) {
  const departures = new Map();
  const crossings = new Map();
  return (event, time, record) => {
    const { et, op, opt, uid, skill_id: skill, args, params } = event;
    if (!isUid(uid)) return;
    if (et === 202 && op === 1 && params?.new_state_args?.skill_id === 8803 && isPosition(params.server_pos)) {
      departures.set(uid, { time, pos: params.server_pos });
    }
    if (et !== 54 || skill !== 8803) return;
    if (opt === 8 && args?.will_cast !== false && isUid(args?.wormhole_id) && isUid(args?.another_uid)) {
      const departure = departures.get(uid);
      departures.delete(uid);
      const pos = departure && Math.abs(time - departure.time) <= 0.05 ? departure.pos : lastPosition(uid);
      if (!isPosition(pos)) return;
      crossings.set(uid, { time, entrance: args.wormhole_id, exit: args.another_uid });
      record(time, uid, pos, 4, null, { keep: true });
    } else if (opt === 4 || opt === 5) {
      const crossing = crossings.get(uid);
      crossings.delete(uid);
      if (opt === 4 && crossing && time > crossing.time
          && args?.wormhole_id === crossing.entrance && args?.another_uid === crossing.exit) {
        // Use the recorded travel interval even when no ordinary movement packets arrive in transit.
        record(time, uid, args.end_pos, 4, worldDirection(args.target_dir), { keep: true, gap: false });
      }
    }
  };
}

function createAcrobatJumpReader(isUid, isPosition) {
  const jumps = new Map();
  const landings = new Map();
  const completed = new Map();
  return (event, time, record) => {
    const { et, op, opt, uid, params, data, args } = event;
    if (et === 54 && opt === 8 && event.skill_id === 3070 && isPosition(args?.roll_position)) {
      const landed = completed.get(uid);
      completed.delete(uid);
      if (landed != null && time - landed <= 0.15) {
        record(landed, uid, args.roll_position, 4, worldDirection(args.roll_direction), { keep: true, gap: false });
      }
      return;
    }
    if (et === 10999 && data?.func === 'process_root_motion_event') {
      const motion = data.args?.[0];
      if (motion?.op === 'sync_end_pos_dir' && isPosition(motion.end_pos)
          && typeof motion.anim_name === 'string' && motion.anim_name.startsWith('jump_over_')) {
        landings.set(motion.anim_name, { time, motion, component: data.id });
      } else if (motion?.op === 'block' && isPosition(motion.param?.fixed_pos)) {
        for (const landing of landings.values()) {
          if (landing.component !== data.id || time - landing.time > 0.05) continue;
          landing.time = time;
          landing.motion = { end_pos: motion.param.fixed_pos, end_dir: motion.param.fixed_dir };
        }
      }
      return;
    }
    if (et !== 202 || event.state_id !== 110 || !isUid(uid)) return;
    if (op === 0 && [3060, 3062, 3063].includes(params?.skill_id)) {
      const position = params.sync_lb_pos?.pos ?? params.lock_bone_param?.anim_start_pos;
      if (!isPosition(position)) return;
      jumps.set(uid, { time, animation: params.anim_name?.[0], plannedEnd: params.natural_final_pos });
      record(time, uid, position, 4, worldDirection(params.sync_lb_pos?.dir), { keep: true });
    } else if (op === 1) {
      const jump = jumps.get(uid);
      if (!jump) return;
      jumps.delete(uid);
      const landing = landings.get(jump.animation);
      // The root-motion packet has no UID. Match it to the animation leaving the jump state.
      if (landing && landing.time >= jump.time && landing.time <= time && time - landing.time <= 0.05
          && jump.animation && landing.motion.anim_name === jump.animation) {
        record(landing.time, uid, landing.motion.end_pos, 4, worldDirection(landing.motion.end_dir), { keep: true, gap: false });
        completed.set(uid, landing.time);
        landings.delete(jump.animation);
      } else if (params?.break_flag === false) {
        record(time, uid, params.sync_lb_pos?.pos ?? jump.plannedEnd, 4, null, { keep: true, gap: false });
        completed.set(uid, time);
      }
    }
  };
}

function createChainPullReader(isPosition, lastPosition, isHunter) {
  const pulls = new Map();
  return (event, time, record) => {
    const { uid, et, op, opt, params } = event;
    if (et === 202 && op === 0 && event.state_id === 74 && params?.stage === 3
        && isHunter(params.butcher_uid) && !isHunter(uid) && params.time > 0 && params.time <= 2) {
      const pos = lastPosition(uid);
      if (isPosition(pos)) pulls.set(uid, { time, pos, end: time + params.time });
    } else if (et === 32 && opt === 6 && isPosition(event.pos)) {
      const pull = pulls.get(uid);
      if (!pull || time < pull.end - 0.2) return;
      pulls.delete(uid);
      if (time > pull.end + 0.2) return;
      record(pull.time, uid, pull.pos, 4, null, { keep: true });
      record(time, uid, event.pos, 4, worldDirection(event.dir), { keep: true, gap: false });
    }
  };
}

function createMagnetMovementReader(isUid, isPosition, componentOwner, isHunter) {
  const motions = new Map();
  return (event, time, record) => {
    const { uid, et, op, state_id: state, params, data } = event;
    if (et === 202 && isHunter(uid)) {
      const next = op === 1 ? params?.new_state : state;
      const args = op === 1 ? params?.new_state_args : params;
      if ((op === 0 || op === 1) && (next === 61 || next === 62)
          && isUid(args?.magnet_stun_creator) && isPosition(args.start_pos)) {
        if (motions.get(uid)?.start !== time) {
          motions.set(uid, { start: time, state: next });
          record(time, uid, args.start_pos, 4, null, { keep: true });
        }
      } else if (op === 1 && motions.get(uid)?.state === state && next !== state) {
        motions.get(uid).exit = time;
      }
      return;
    }
    const packet = data?.args?.[0];
    const owner = et === 10999 && data?.func === 'handle_magnet_event' && packet?.opt === 9
      ? componentOwner(data.id) : event.key === 'sync_position_and_direction' && event.sync_position ? uid : null;
    const motion = motions.get(owner);
    if (!motion) return;
    const pos = packet?.pos ?? event.position;
    if (time - motion.start > 2 || (motion.exit != null && time - motion.exit > 0.15)) {
      motions.delete(owner);
      return;
    }
    if (isPosition(pos)) {
      record(time, owner, pos, 4, worldDirection(packet?.dir) ?? event.direction, { keep: true, gap: false });
      if (motion.exit != null || packet?.opt === 9) motions.delete(owner);
    }
  };
}

function createSmileyDashReader(isPosition, lastPosition, isSmiley) {
  const dashes = new Map();
  const isDash = skill => skill === 1312 || skill === 1322 || skill === 1352;
  return (event, time, record) => {
    const { et, opt, uid, params, skill_id: skill } = event;
    if (et === 8900 && Array.isArray(event.lst)) {
      if (!dashes.size) return;
      // The hit-check broadcast contains the hunter's actual positions along the rush.
      const samples = event.lst.filter(sample => sample?.opt === 'range'
        && isDash(sample.attack_info?.skill_id) && isSmiley(sample.attack_info.attacker_uid)
        && isPosition(sample.s_p));
      if (!samples.length) return;
      const last = samples.at(-1);
      const who = last.attack_info.attacker_uid;
      const dash = dashes.get(who);
      if (!dash || dash.end !== undefined || time < dash.last) return;
      const first = samples.find(sample => sample.f_id === last.f_id && sample.attack_info.attacker_uid === who);
      const span = Math.min(0.1, time - dash.last);
      if (first && first !== last && span > 0.004 && Number.isFinite(first.f_rat) && Number.isFinite(last.f_rat)) {
        const earlier = Math.round((time - span * Math.min(1, Math.max(0, last.f_rat - first.f_rat))) * 1000) / 1000;
        if (earlier > dash.last && earlier < time) {
          record(earlier, who, first.s_p, 4, first.s_d, { keep: true, gap: time - dash.last <= 0.5 ? false : undefined });
        }
      }
      record(time, who, last.s_p, 4, last.s_d, { keep: true, gap: time - dash.last <= 0.5 ? false : undefined });
      dash.last = time;
      return;
    }
    if (!isSmiley(uid)) return;
    const dash = dashes.get(uid);
    const start = et === 202 && event.op === 1 && isDash(params?.new_state_args?.skill_id);
    if (start || (et === 54 && opt === 8 && isDash(skill) && event.args?.will_cast !== false)) {
      if (dash?.start === time) return;
      const pos = isPosition(params?.server_pos) ? params.server_pos : lastPosition(uid);
      if (pos) record(time, uid, pos, 4, null, { keep: true });
      dashes.set(uid, { start: time, last: time });
    } else if (dash && et === 54 && (opt === 4 || opt === 5) && isDash(skill)) {
      dash.end = time;
    } else if (dash && et === 32 && opt === 6 && (dash.end === undefined || time - dash.end <= 0.15)) {
      record(time, uid, event.pos, 4, worldDirection(event.dir), { keep: true, gap: time - dash.last <= 0.5 ? false : undefined });
      dash.last = time;
    }
  };
}

export function createRoleMovementReader(isUid, isPosition, lastPosition, componentOwner, isHunter, isSmiley) {
  const swarmRiders = new Map();
  const cueistTrackOwners = new Map();
  const readGeishaDash = createGeishaDashReader(isPosition, lastPosition);
  const readUndeadSprint = createUndeadSprintReader(isPosition);
  const readAirbagMovement = createAirbagMovementReader(lastPosition);
  const readGoatmanBackstep = createGoatmanBackstepReader(isUid, isPosition, lastPosition);
  const readNaiadDash = createNaiadDashReader(isUid, isPosition, lastPosition);
  const readQueenBeeDash = createQueenBeeDashReader(isPosition);
  const readDiscipleDash = createDiscipleDashReader(isPosition, lastPosition);
  const readSurvivorRush = createSurvivorRushReader(isUid, isPosition, lastPosition);
  const readWarpMovement = createWarpMovementReader(isUid, isPosition, lastPosition);
  const readMemoryFragmentMovement = createMemoryFragmentMovementReader(isUid, isPosition, lastPosition);
  const readAcrobatJump = createAcrobatJumpReader(isUid, isPosition);
  const readChainPull = createChainPullReader(isPosition, lastPosition, isHunter);
  const readMagnetMovement = createMagnetMovementReader(isUid, isPosition, componentOwner, isHunter);
  const readSmileyDash = createSmileyDashReader(isPosition, lastPosition, isSmiley);
  return (event, time, record) => {
    if (event.et === 410 && isHunter(event.uid)) {
      if (event.opt === 28) record(time, event.uid, event.new_pos, 4, event.cam_dir, { keep: true });
      if (event.opt === 8 && event.hit_col) {
        record(time, event.uid, lastPosition(event.uid), 4, null, { keep: true });
      }
      if (event.opt === 29) record(time, event.uid, event.pos, 4, null, { keep: true, gap: false });
    }
    if ([32, 54, 202, 8900].includes(event.et)) readSmileyDash(event, time, record);
    readMagnetMovement(event, time, record);
    readAcrobatJump(event, time, record);
    readChainPull(event, time, record);
    readWarpMovement(event, time, record);
    readMemoryFragmentMovement(event, time, record);
    readAirbagMovement(event, time, record);
    readNaiadDash(event, time, record);
    readQueenBeeDash(event, time, record);
    readDiscipleDash(event, time, record);
    readSurvivorRush(event, time, record);
    if (event.et === 1110 && event.opt === 1) {
      // Wheel movement has a separate position and heading broadcast.
      record(time, event.uid, event.target_pos, 3, event.target_dir);
      return;
    }
    if (event.et === 10999) {
      const { func, id, eid, args } = event.data ?? {};
      if (func === 'on_sync_create_dynamic_component' && args?.[0] === 147
          && isUid(eid) && isUid(args[2]?.shadow_instance_id)) {
        cueistTrackOwners.set(args[2].shadow_instance_id, eid);
      } else if (func === 'on_sync_move' && cueistTrackOwners.has(id) && isPosition(args?.[0]?.p)) {
        record(time, cueistTrackOwners.get(id), args[0].p, 4, args[0].dir, { keep: true, gap: false });
      }
    }
    if (event.et === 439 && event.key === 'exchange') {
      record(time, event.self_uid, event.target_position, 4, event.target_direction, { keep: true, gap: true });
      return;
    }
    if (event.et === 54 && event.skill_id >= 30001 && event.skill_id <= 30003) {
      const { uid, opt, skill_id: skill, args } = event;
      if (opt === 8 && (skill === 30001 || skill === 30002) && args?.will_cast !== false) {
        record(time, uid, args?.s_s_p, 4, worldDirection(args?.s_s_d), { keep: true });
      } else if ((skill === 30002 && opt === 4) || (skill === 30003 && opt === 8 && args?.will_cast !== false)) {
        // The replay stores the glide endpoints, so the ordinary timeline interpolates the move.
        record(time, uid, args?.slide_end, 4, null, { keep: true, gap: false });
      }
      return;
    }
    if ([32, 54, 202, 416].includes(event.et)) readGeishaDash(event, time, record);
    if ([54, 202, 448, 10999].includes(event.et)) readUndeadSprint(event, time, record);
    if (event.et === 1236) {
      const movement = readToyMerchantFlight(event);
      if (movement) record(time, movement.uid, movement.pos, movement.priority, movement.direction);
      return;
    }
    if (event.et === 140 && event.opt === 19) {
      // Fool's Gold sends his position while pulling himself toward the pickaxe.
      record(time, event.uid, event.p, 4, null, { keep: true });
      return;
    }
    if (event.et !== 133) {
      readGoatmanBackstep(event, time, record);
      return;
    }
    if (event.opt === 5) {
      swarmRiders.delete(event.uid);
      return;
    }
    const swarm = event.beewall_uid;
    if (!isUid(swarm)) return;
    let riders = swarmRiders.get(swarm);
    if (event.opt === 15 && isUid(event.civ_uid)) {
      const rider = event.civ_uid;
      if (event.is_enter_beewall === true) {
        if (!riders) swarmRiders.set(swarm, riders = new Set());
        riders.add(rider);
      } else if (event.is_enter_beewall === false) {
        if (!riders?.delete(rider)) return;
        if (!riders.size) swarmRiders.delete(swarm);
      } else return;
      record(time, rider, event.fixed_pos, 3, null, { keep: true });
      return;
    }
    if (!riders) return;
    if (event.opt === 0 || event.opt === 7) {
      // Option 6 broadcasts the intended destination. Use the swarm's actual positions.
      const heading = event.opt === 0 ? event.dir : event.end_dir;
      const direction = worldDirection(heading);
      const options = event.opt === 7 ? { keep: true } : undefined;
      for (const rider of riders) record(time, rider, event.pos, 3, direction, options);
    } else if (event.opt === 3 && event.is_leave_push_state === true) {
      for (const rider of riders) {
        if (!Object.hasOwn(event.uid2pos ?? {}, rider)) continue;
        record(time, rider, event.uid2pos[rider], 3, null, { keep: true });
        riders.delete(rider);
      }
      if (!riders.size) swarmRiders.delete(swarm);
    }
  };
}

export function readRoleChairTransfer(event) {
  if (event.et !== 10311 || event.key !== 'do_hook_escape' || event.uid !== event.source_civilian) return null;
  return { survivor: event.uid, source: event.source_uid, target: event.dest_uid };
}

// The sample's two recorded radii, 106.65 and 177.75, correspond to 9 m and 15 m.
const worldUnitsPerMeter = 11.85;
const acrobatBombByField = new Map([[15, 'stickyBomb'], [16, 'fireBomb'], [17, 'nitroBomb']]);

function catFieldRadius(sample, time) {
  const [start, radius, growth, until] = sample;
  return radius + growth * Math.max(0, Math.min(time, until) - start);
}

function initialCatField(time, info, params) {
  const radius = info?.field_radius;
  if (!Number.isFinite(radius) || radius <= 0) return [];
  const [, growth, , growSeconds] = typeof params === 'string' ? params.split(',').map(Number) : [];
  const growing = info.state === 1 && Number.isFinite(growth) && growth >= 0
    && Number.isFinite(growSeconds) && growSeconds > 0;
  return [[time, radius, growing ? growth : 0, growing ? time + growSeconds : time]];
}

function projectMirrorAxis(project, time, direction) {
  const [x, , z] = direction;
  const [ox, oy] = project([0, 0, 0]);
  const [nx, ny] = project([x, 0, z]);
  const [tx, ty] = project([-z, 0, x]);
  return [time, nx - ox, ny - oy, tx - ox, ty - oy];
}

export function createRoleObjectRecorder(isUid, isPosition, itemProfiles = {}) {
  const objects = new Map();
  const matchesUnit = (kind, unitType) => Number.isSafeInteger(unitType) && itemProfiles[kind]?.unit_type === unitType;
  const creatureTypes = new Map(Object.entries(itemProfiles).flatMap(([kind, { unit_type, creature_id }]) =>
    Number.isSafeInteger(unit_type) && Number.isSafeInteger(creature_id) ? [[`${unit_type}:${creature_id}`, kind]] : []));
  const musicboxTypes = new Map(['fastMusicbox', 'slowMusicbox'].flatMap(kind => {
    const fieldType = itemProfiles[kind]?.field_type;
    return Number.isSafeInteger(fieldType) ? [[fieldType, kind]] : [];
  }));
  const magnetTypes = ['meteoriteMagnetN', 'meteoriteMagnetS'];
  let smileyFace;
  const warpsByComponent = new Map();
  const hooksByOwner = new Map();
  const teleportsByOwner = new Map();
  const livingImages = new Map();
  const thrownPickaxes = new Set();
  const guardBombs = new Map();
  const bombsByComponent = new Map();
  const magnetsByComponent = new Map();
  const latestMagnetByController = new Map();
  const violinNotesByComponent = new Map();
  const violinChordsByComponent = new Map();
  const harpoonByComponent = new Map();
  const statueByComponent = new Map();
  const ostracons = new Map();
  const revisionCorners = new Map();
  const revisionZonesByComponent = new Map();
  let yithian;
  let ripper;
  const cueZones = new Map();
  const cueZonesByRpc = new Map();
  const cueBallsByRpc = new Map();
  const cueBallsByTrack = new Map();
  const followers = new Map();
  const appearances = new Map();
  const graveKeepers = new Set();
  const puppeteers = new Set();
  let queenBeeSwarm;
  let breakingWheel;
  let disciple;
  let unsplitCat;
  const create = (type, info, time, extra = {}, key = info.uid) => {
    if (!isUid(info.uid) || !isPosition(info.pos) || objects.has(key) || objects.size >= 1024) return;
    objects.set(key, { type, uid: key, pos: info.pos, start: time, end: null, ...extra });
  };
  const end = (type, uid, time) => {
    const object = objects.get(uid);
    if (object?.type === type && time >= object.start && (object.end === null || time < object.end)) object.end = time;
  };
  function setAppearance(uid, time, icon) {
    const history = appearances.get(uid) ?? [];
    const last = history.at(-1);
    if ((last?.[1] ?? null) === icon) return;
    if (last?.[0] === time) last[1] = icon;
    else history.push([time, icon]);
    appearances.set(uid, history);
  }
  const active = (type, uid, time) => {
    const object = objects.get(uid);
    return object?.type === type && time >= object.start && (object.end === null || time < object.end) ? object : null;
  };
  const move = (object, pos, time, keep = false) => {
    if (!object || !isPosition(pos)) return;
    if (object.moves?.at(-1)?.time === time) {
      object.moves.at(-1).pos = pos;
      return;
    }
    const previous = object.moves?.at(-1)?.pos ?? object.pos;
    if (keep || pos.some((value, axis) => value !== previous[axis])) (object.moves ??= []).push({ time, pos });
  };

  function readChainHook(event, time) {
    const { uid, et, opt, clasp_uid: clasp, info } = event;
    if (et === 410 && opt === 1 && matchesUnit('chainHook', info?.unit_type)) {
      const action = event.creature_action?.[1];
      if (action === 'cast_chain' && isPosition(info.pos) && isUid(clasp) && isUid(uid)) {
        hooksByOwner.set(uid, { clasp, time, pos: info.pos, direction: worldDirection(info.direction) });
      } else if (action === 'extend_chain') {
        const hook = hooksByOwner.get(uid);
        if (hook?.clasp === clasp && isPosition(info.pos)) {
          hook.pos = info.pos;
          hook.direction = worldDirection(info.direction);
        }
      }
      return;
    }
    const hook = hooksByOwner.get(uid);
    if (!hook) return;
    if (et === 410 && opt === 28 && isPosition(event.new_pos)) {
      // Capture the cast packet before the late extend_chain animation message.
      hook.time = time;
      hook.pos = event.new_pos;
      hook.direction = event.cam_dir;
    } else if (et === 410 && opt === 8 && clasp === hook.clasp) {
      hook.hitTime = time;
    } else if (et === 410 && opt === 5 && clasp === hook.clasp) {
      end('chainHook', clasp, time);
      hooksByOwner.delete(uid);
    } else if (et === 54 && opt === 8 && event.args?.socket === 'pendant_chain') {
      const args = event.args;
      const action = args.creature_action?.[1];
      if (action === 'recuit_chain') {
        const object = active('chainHook', hook.clasp, time);
        if (object) object.hookRetractTime = time;
        return;
      }
      const missed = action === 'unhit_chain';
      if (!missed && action !== 'hit_chain' && action !== 'hit_collision_chain') return;
      let tip = args.hit_pos;
      const missRangeM = itemProfiles.chainHook?.linkMaxM;
      if (missed && isPosition(hook.direction)) {
        const [dx, , dz] = hook.direction;
        const length = Math.hypot(dx, dz);
        const range = missRangeM * worldUnitsPerMeter;
        if (length > 0 && Number.isFinite(range)) {
          const [x, y, z] = hook.pos;
          tip = [x + dx * range / length, y, z + dz * range / length];
        }
      }
      const hitTime = missed ? time : hook.hitTime ?? time;
      if (!isPosition(tip) || hitTime < hook.time) return;
      const target = action === 'hit_chain' && isUid(args.hit_uid) ? args.hit_uid : null;
      create('chainHook', { uid: hook.clasp, pos: hook.pos }, hook.time, {
        ownerUid: uid, hookHitTime: hitTime, hookTargetUid: target,
        ...(missed ? { hookRetractTime: time, missRangeM } : {}),
        // The clasp destruction normally replaces this bound.
        end: time + 3,
      });
      move(active('chainHook', hook.clasp, hitTime), tip, hitTime, true);
    }
  }
  function readTeleport(event, time) {
    const { uid, opt, args, skill_id: skill } = event;
    if (skill !== 744 || !isUid(uid)) return;
    const previous = teleportsByOwner.get(uid);
    if (opt === 8 && args?.will_cast !== false && isPosition(args?.target_pos)) {
      if (previous) end('teleport', previous, time);
      const key = `teleport:${uid}:${time}`;
      create('teleport', { uid, pos: args.target_pos }, time, { end: time + 2.2 }, key);
      teleportsByOwner.set(uid, key);
    } else if ((opt === 4 || opt === 5) && previous) {
      const object = objects.get(previous);
      if (object && isPosition(args?.finish_pos)) object.pos = args.finish_pos;
      end('teleport', previous, time);
      teleportsByOwner.delete(uid);
    }
  }
  function readWarp(component, packet, time) {
    if (!isUid(component)) return;
    const closePair = () => {
      for (const uid of warpsByComponent.get(component) ?? []) end('warp', uid, time);
      warpsByComponent.delete(component);
    };
    if (packet?.key === 'destroy') {
      closePair();
    } else if (packet?.key === 'create') {
      const { info_far: far, info_aside: aside } = packet;
      if (far?.unit_type !== 10070 || aside?.unit_type !== 10070 || !isUid(far.owner_uid)
        || far.owner_uid !== aside.owner_uid || far.uid === aside.uid || objects.size > 1022
        || ![far, aside].every(info => isUid(info.uid) && isPosition(info.pos) && !objects.has(info.uid))) return;
      closePair();
      const durations = [far, aside].map(info => info.remaining_time ?? info.duration)
        .filter(seconds => Number.isFinite(seconds) && seconds >= 0);
      const endTime = durations.length ? time + Math.min(...durations) : null;
      create('warp', far, time, { end: endTime, warpPeerUid: aside.uid });
      create('warp', aside, time, { end: endTime });
      warpsByComponent.set(component, [far.uid, aside.uid]);
    }
  }
  function readLivingImage(event, time) {
    const { uid, opt, pos } = event;
    if (!isUid(uid)) return;
    const type = 'projectionLanternLivingImage';
    const current = livingImages.get(uid);
    if (opt === 7 && isPosition(pos)) {
      const key = `livingImage:${uid}:${time}`;
      if (key === current) return;
      if (current !== undefined) end(type, current, time);
      // The same puppet UID is reused for later casts.
      create(type, { uid, pos }, time, {}, key);
      livingImages.set(uid, key);
    } else if (opt === 15 || opt === 9) {
      move(active(type, current, time), event.position ?? event.anim_trace_info?.at(-1)?.pos, time);
    } else if (opt === 10) {
      end(type, current, time);
      livingImages.delete(uid);
    }
  }
  function readMagnet(component, packet, time) {
    if (!isUid(component)) return;
    const { opt, info, state, state_args: args } = packet ?? {};
    if (opt === 1 && isUid(info?.uid) && typeof info.pos_flag === 'boolean') {
      const type = magnetTypes.find(kind => matchesUnit(kind, info.unit_type) && info.pos_flag === itemProfiles[kind].pos_flag);
      if (!type) return;
      const components = info.combat?.components;
      const legacy = components && Object.keys(components).find(key => key.endsWith('.MagnetComponent'));
      const rpc = (components?.[216] ?? components?.[legacy])?.shadow_instance_id;
      if (!isUid(rpc)) return;
      const magnet = { uid: info.uid, type, grounded: false };
      magnetsByComponent.set(rpc, magnet);
      latestMagnetByController.set(component, magnet);
      if (info.state === 3) {
        create(type, info, time);
        magnet.grounded = true;
      }
    } else if (opt === 4 || opt === 2) {
      const magnet = magnetsByComponent.get(component);
      if (!magnet) return;
      if (opt === 4 && state === 3 && isPosition(args?.land_pos)) {
        create(magnet.type, { uid: magnet.uid, pos: args.land_pos }, time);
        magnet.grounded = true;
      } else if (opt === 2 || state === 4) {
        end(magnet.type, magnet.uid, time);
        if (opt === 2) {
          magnet.removed = time;
          magnetsByComponent.delete(component);
        }
      }
    } else if (opt === 5 || opt === 8) {
      const magnet = latestMagnetByController.get(component);
      if (!magnet || magnet.grounded) return;
      if (opt === 5 && isUid(packet.target_uid) && packet.pos_flag === itemProfiles[magnet.type].pos_flag) {
        magnet.hit = time;
      } else if (opt === 8 && time - magnet.hit <= 0.05 && time - magnet.removed <= 0.05) {
        // A direct hit reports a contact point but leaves no magnet on the ground.
        create(magnet.type, { uid: magnet.uid, pos: packet.pos }, time, { end: time + 0.5 });
      }
    }
  }
  function createViolinObject(info, time) {
    const isNote = info.unit_type === 272;
    const components = info.combat?.components;
    const name = isNote ? 'ViolinNoteComponent' : 'ViolinChordComponent';
    const component = Object.entries(components ?? {}).find(([key]) => key.endsWith(name))?.[1]?.shadow_instance_id;
    if (!isUid(component)) return;
    if (isNote) {
      create('musicNote', info, time, { waitingForLanding: info.cur_state === 1 });
      if (objects.get(info.uid)?.type === 'musicNote') violinNotesByComponent.set(component, info.uid);
    } else if (isUid(info.note1_uid) && isUid(info.note2_uid) && info.note1_uid !== info.note2_uid) {
      violinChordsByComponent.set(component, { first: info.note1_uid, second: info.note2_uid,
        duration: info.total_duration, start: null, end: null });
    }
  }
  function readViolinObject(component, packet, time) {
    const uid = violinNotesByComponent.get(component);
    if (uid != null) {
      const note = active('musicNote', uid, time);
      if (note?.waitingForLanding && packet?.opt === 13 && isPosition(packet.info?.pos)) {
        note.pos = packet.info.pos;
        note.start = time;
        delete note.waitingForLanding;
      } else if (packet?.opt === 2) {
        end('musicNote', uid, time);
        violinNotesByComponent.delete(component);
      }
    }
    const chord = violinChordsByComponent.get(component);
    if (!chord) return;
    if (packet?.opt === 4) chord.start ??= time;
    else if (packet?.opt === 5) chord.end ??= time;
  }
  function readFreezingFog({ opt, info, uid, hit_params: hit }, time) {
    if (opt === 2 && info?.id === 57 && info.unit_type === 16 && info.owner_uid === ripper && isUid(ripper)) {
      create('freezingFog', { uid: info.uid, pos: info.position }, time);
    } else if (opt === 1) {
      const fog = active('freezingFog', uid, time);
      if (!fog) return;
      // The replay can encode the projectile center as "<x, y, z>" at impact.
      const air = hit?.air_pos;
      const pos = typeof air === 'string' && air.startsWith('<') && air.endsWith('>')
        ? air.slice(1, -1).split(',').map(part => part.trim() ? Number(part) : NaN) : air;
      move(fog, isPosition(pos) ? pos : hit?.hit_point, time);
      end('freezingFog', uid, time);
    }
  }
  function readFoolsGold({ opt, info, uid, state, pos }, time) {
    if (opt === 1 && info?.unit_type === 86 && isUid(info.uid)) {
      thrownPickaxes.add(info.uid);
    } else if (opt === 3 && thrownPickaxes.has(uid)) {
      // These two states report a resting pickaxe on the ground or embedded in a wall.
      if (state === 32 || state === 34) create('pickaxe', { uid, pos }, time);
      else if (state === 96) end('pickaxe', uid, time);
    } else if (opt === 2 && thrownPickaxes.delete(info?.uid)) {
      end('pickaxe', info.uid, time);
    }
  }
  function landGuardBomb(bomb, pos, time) {
    if (!isPosition(pos)) return;
    create(bomb.type, { uid: bomb.uid, pos }, time, { duration: bomb.duration, rangeTier: bomb.rangeTier });
  }
  function endGuardBomb(bomb, time) {
    if (!bomb) return;
    end(bomb.type, bomb.uid, time);
    guardBombs.delete(bomb.uid);
    if (bombsByComponent.get(bomb.component) === bomb) bombsByComponent.delete(bomb.component);
  }
  function readGuardBomb(func, component, packet, time) {
    if (func === 'handle_bomber_event') {
      if (packet?.key === 'destroy_bomb') {
        endGuardBomb(guardBombs.get(packet.bomb_uid), time);
        return;
      }
      const info = packet?.info;
      if (packet?.key !== 'create_bomb' || (info?.state !== 1 && info?.state !== 3)
          || !isUid(info.uid) || objects.has(info.uid) || guardBombs.has(info.uid)
          || guardBombs.size >= 1024) return;
      const type = info.unit_type === 310 ? 'timeBomb' : info.unit_type === 311 ? 'remoteControlledBomb' : null;
      if (!type) return;
      const rpc = info.combat?.components;
      const bomb = {
        uid: info.uid, type, component: rpc?.[161]?.shadow_instance_id,
        duration: info.left_explode_time, ground: info.throw_info_dict?.ground_hit_point, rangeTier: info.is_promoted === true ? 1 : 0,
      };
      guardBombs.set(bomb.uid, bomb);
      if (isUid(bomb.component)) bombsByComponent.set(bomb.component, bomb);
      // State 0 is still held. State 3 starts on the ground, without a flight.
      if (info.state === 3) {
        landGuardBomb(bomb, info.pos, time);
        bomb.confirmed = true;
      }
      return;
    }
    const bomb = bombsByComponent.get(component);
    if (!bomb) return;
    if (packet?.key === 'set_explode_timer') landGuardBomb(bomb, bomb.ground, time);
    else if (packet?.key === 'explode') endGuardBomb(bomb, time);
  }
  function createStatue(info, time) {
    const type = info.unit_type === 314 ? 'sculptureOfNobility' : 'sculpture';
    create(type, info, time);
    if (objects.get(info.uid)?.type !== type) return;
    const components = info.combat?.components;
    const component = (components?.[151] ?? components?.['.unit_character.butcher.sculptor.StatueComponent'])?.shadow_instance_id;
    if (isUid(component)) statueByComponent.set(component, info.uid);
  }
  function moveStatue(uid, pos, time) {
    const type = objects.get(uid)?.type;
    if (type === 'sculpture' || type === 'sculptureOfNobility') move(active(type, uid, time), pos, time, true);
  }
  function readStatue(component, packet, time) {
    if (packet?.key === 'sync_statue_pos') {
      for (const [uid, pos] of Object.entries(packet.uid2pos ?? {})) moveStatue(Number(uid), pos, time);
    } else if (packet?.key === 'change_direction' || packet?.key === 'do_attract') {
      moveStatue(statueByComponent.get(component), packet.position, time);
    }
  }
  function showYithian(time, pos, riderUid = null) {
    yithian.key = `yithian:${yithian.uid}:${time}:${riderUid ?? 'free'}`;
    create('yithian', { uid: yithian.uid, pos }, time, { riderUid }, yithian.key);
  }
  function readYithian(event, time) {
    if (!yithian) return;
    const { func, args } = event.data ?? {};
    const packet = args?.[0];
    if (func === 'handle_phantom_ghost_event') {
      const { opt, unit_info: info, possess_uid: rider } = packet ?? {};
      if (opt === 13 && info?.unit_type === 1066 && info.owner_uid === yithian.owner && isUid(info._id)) {
        create('corruptedOstracon', info, time);
        if (objects.get(info.uid)?.type === 'corruptedOstracon') ostracons.set(info._id, info.uid);
      } else if (opt === 14) {
        end('corruptedOstracon', ostracons.get(packet._id), time);
        ostracons.delete(packet._id);
      } else if (opt === 26 && yithian.rider !== (rider ?? null)) {
        end('yithian', yithian.key, time);
        yithian.key = null;
        yithian.rider = isUid(rider) ? rider : null;
        if (yithian.rider !== null && yithian.pos) showYithian(time, yithian.pos, yithian.rider);
      }
      return;
    }
    if (yithian.rider !== null) return;
    const joystick = func === 'handle_joystick_move_self_event' || func === 'handle_joystick_move_all_event';
    const uid = joystick ? packet?.uid : event.uid;
    if (uid !== yithian.uid) return;
    const sync = event.et === 442 && event.key === 'sync_position_and_direction' && event.sync_position;
    const pos = sync ? event.position : joystick ? packet.pos : event.et === 201 ? event.pos : null;
    if (!isPosition(pos)) return;
    // The preallocated ghost is moved below the map when it returns to its owner.
    if (pos[1] < -900) {
      end('yithian', yithian.key, time);
      yithian.key = null;
      return;
    }
    yithian.pos = pos;
    if (!yithian.key) showYithian(time, pos);
    else move(active('yithian', yithian.key, time), pos, time, true);
  }
  function recordCatMotion(cat, time, pos, dir) {
    const previous = cat.motion.at(-1);
    const nextPos = isPosition(pos) ? pos : previous.pos.map((value, axis) =>
      value + (time - previous.time) * previous.velocity[axis]);
    const direction = worldDirection(dir);
    if (isPosition(direction)) cat.direction = direction;
    const velocity = cat.moving ? cat.direction.map(value => value * cat.speed) : [0, 0, 0];
    const sample = { time, pos: nextPos, velocity, rider: cat.rider };
    if (previous?.time === time) cat.motion[cat.motion.length - 1] = sample;
    else cat.motion.push(sample);
  }
  function readDiscipleObjects({ et, opt, uid, pos, dir, data }, time) {
    if (disciple === undefined) return;
    if (et === 32 && opt === 6 && isPosition(pos)) {
      const cat = active('cat', uid, time);
      if (cat) recordCatMotion(cat, time, pos, dir);
      return;
    }
    const { func, args } = data ?? {};
    const packet = args?.[0];
    if (et !== 10999 || packet?.et !== 1066) return;
    const { info, cat_uid: catUid, st_id: state, st_args: stateArgs } = packet;
    if (func === 'handle_joan_event' && packet.opt === 1 && info?.owner_uid === disciple) {
      if (info.unit_type === 268) {
        const duration = info.left_time ?? info.duration;
        const endTime = Number.isFinite(duration) && duration > 0 ? time + duration : null;
        create('guide', info, time, { end: endTime });
      } else if ([266, 267].includes(info.unit_type) && isPosition(info.pos)) {
        const cat = {
          motion: [], moving: true, rider: null, direction: [0, 0, 0],
          speed: Number.isFinite(info.speed) && info.speed > 0 ? info.speed : 0,
          catFields: {
            alert: initialCatField(time, info.attach_field_info, info.creature_params1),
            paralysis: initialCatField(time, info.stun_field_info, info.creature_params2),
          },
        };
        recordCatMotion(cat, time, info.pos, info.direction);
        create('cat', info, time, cat);
        if (info.unit_type === 266) unsplitCat = info.uid;
        else {
          const parent = active('cat', unsplitCat, time);
          if (parent) {
            recordCatMotion(parent, time, info.pos);
            end('cat', unsplitCat, time);
          }
          unsplitCat = null;
        }
      }
    } else if (func === 'handle_cat_mark_event' && packet.opt === 2) {
      end('guide', catUid, time);
    } else if (func === 'handle_joan_cat_event') {
      const cat = active('cat', catUid ?? packet.uid, time);
      if (!cat) return;
      if (packet.opt === 2) end('cat', catUid, time);
      else if (packet.opt === 4) {
        if ((state === 4 || state === 5) && isUid(stateArgs?.attach_uid)) {
          cat.rider = stateArgs.attach_uid;
          for (const field of Object.values(cat.catFields)) {
            const previous = field.at(-1);
            if (previous?.[2] > 0) field.push([time, catFieldRadius(previous, time), 0, time]);
          }
        } else if (state === 1 || state === 2 || state === 3) cat.rider = null;
        const moving = state === 3 || state === 2 && cat.uid === unsplitCat;
        if (moving !== cat.moving || cat.rider !== cat.motion.at(-1).rider) {
          cat.moving = moving;
          recordCatMotion(cat, time);
        }
      } else if (packet.opt === 7 || packet.opt === 8) {
        const isAlert = packet.opt === 7;
        const field = isAlert ? cat.catFields.alert : cat.catFields.paralysis;
        const info = isAlert ? packet.attach_field_info : packet.stun_field_info;
        const radius = info?.field_radius;
        if (Number.isFinite(radius) && radius >= 0) field.push([time, radius, 0, time]);
      }
    }
  }
  function updateFollower(follower, state, time) {
    follower.state = state;
    if (state < 1 || state > 4) {
      end('follower', follower.key, time);
      follower.key = null;
      return;
    }
    if (!follower.key && follower.pos) {
      follower.key = `follower:${follower.uid}:${time}`;
      create('follower', follower, time, {}, follower.key);
    }
    move(active('follower', follower.key, time), follower.pos, time);
  }
  function readFollowers(event, time) {
    if (!followers.size) return;
    if (event.et === 122 && event.key === 'sync_yidhra_puppets_state') {
      for (const follower of followers.values()) {
        const state = event.uid2state?.[follower.uid];
        if (!Number.isInteger(state)) continue;
        const pos = event.uid2pos?.[follower.uid];
        // Periodic positions can lag behind a follower under direct control.
        if (state >= 1 && state <= 4 && isPosition(pos) && time - follower.lastMove > 1) follower.pos = pos;
        updateFollower(follower, state, time);
      }
      return;
    }
    const { func, args } = event.data ?? {};
    const joystick = func === 'handle_joystick_move_self_event' || func === 'handle_joystick_move_all_event';
    const follower = followers.get(joystick ? args?.[0]?.uid : event.uid);
    if (!follower) return;
    if (event.et === 122 && event.key === 'update_puppet_state' && Number.isInteger(event.state)) {
      updateFollower(follower, event.state, time);
      return;
    }
    const pos = joystick ? args[0].pos : event.et === 32 && event.opt === 6 ? event.pos
      : event.key === 'sync_position_and_direction' && event.sync_position ? event.position : null;
    if (isPosition(pos)) {
      follower.pos = pos;
      follower.lastMove = time;
      if (follower.state >= 1 && follower.state <= 4) updateFollower(follower, follower.state, time);
    }
  }
  function readQueenBeeSwarm(event, time) {
    const swarm = queenBeeSwarm;
    if (!swarm) return;
    if (event.et === 54 && event.uid === swarm.owner && event.skill_id === 15111 && event.opt === 8
      && event.args?.will_cast !== false) swarm.cast = time;
    if (event.et !== 10999) return;
    const { func, id, args } = event.data ?? {};
    const arg = args?.[0];
    if (func === 'change_state_client' && isUid(id)) {
      if (arg === 2 && time - swarm.cast <= 0.03) swarm.stateComponent ??= id;
      if (id !== swarm.stateComponent) return;
      if (arg === 2) {
        swarm.deployed = time;
        const object = active('swarmOfInsects', swarm.key, time);
        if (object) move(object, object.moves?.at(-1)?.pos ?? object.pos, time, true);
      } else if (arg === 4 || arg === 5) {
        // The swarm and its owner share a position in the merged state.
        end('swarmOfInsects', swarm.key, time);
        swarm.key = null;
        swarm.deployed = null;
      }
    } else if (func === 'sync_path_move_pos' && isUid(id) && swarm.deployed !== null && isPosition(arg?.pos)) {
      swarm.positionComponent ??= id;
      if (id !== swarm.positionComponent) return;
      if (!swarm.key) {
        swarm.key = `swarm:${swarm.uid}:${swarm.deployed}`;
        create('swarmOfInsects', { uid: swarm.uid, pos: arg.pos }, swarm.deployed, {}, swarm.key);
      }
      move(active('swarmOfInsects', swarm.key, time), arg.pos, time);
    }
  }
  function readBreakingWheel({ et, opt, uid, info, pos, state }, time) {
    const wheel = breakingWheel;
    if (!wheel) return;
    if (et === 1111) {
      if (opt === 1 && info?.unit_type === 276 && info.owner_uid === wheel.uid) {
        create('nailBoard', info, time, { waitingForLanding: info.state !== 4 });
      } else if (opt === 6 && state === 4 && isPosition(pos)) {
        const board = active('nailBoard', uid, time);
        if (board?.waitingForLanding) {
          board.pos = pos;
          board.start = time;
          delete board.waitingForLanding;
        }
      } else if (opt === 2) {
        end('nailBoard', info?.uid, time);
      } else if (opt === 5 && info?.uid === wheel.uid && (info.skill_id === 11303 || info.skill_id === 11203)) {
        // The form switch equips a different set of skills.
        wheel.rolling = info.skill_id === 11303;
        if (!wheel.rolling) wheel.spikes.clear();
      } else return;
    } else if (et === 1110 && opt === 3 && wheel.rolling && info?.unit_type === 277
      && info.owner_uid === wheel.uid && isUid(info.uid)) {
      wheel.spikes.add(info.uid);
    } else if (et === 1110 && opt === 4) {
      if (!wheel.spikes.delete(info?.uid)) return;
    } else return;
    const icon = wheel.rolling ? (wheel.spikes.size ? 'wheelOfImpalement' : 'wheelForm') : null;
    setAppearance(wheel.uid, time, icon);
  }
  function readCueist({ func, id, args }, time) {
    const arg = args?.[0];
    const instance = arg?.entity_id;
    if (func === 'on_server_create_instance' && Number.isSafeInteger(instance)) {
      if (arg.unit_type === 1131 && isUid(arg.shadow_instance_id) && cueZones.size < 128) {
        const zone = { end: null, history: [] };
        cueZones.set(instance, zone);
        cueZonesByRpc.set(arg.shadow_instance_id, zone);
      } else if (arg.unit_type === 1129) {
        create('contactPoint', { uid: Math.abs(instance), pos: arg.pos }, time, {}, `cueist-point:${instance}`);
      } else if (arg.unit_type === 1130 && isUid(arg.shadow_instance_id)) {
        const ball = { instance, duration: arg.life_time, key: null };
        cueBallsByRpc.set(arg.shadow_instance_id, ball);
        const track = arg.components?.[147]?.shadow_instance_id;
        if (isUid(track)) cueBallsByTrack.set(track, ball);
      }
    } else if (func === 'on_server_destroy_instance' && Number.isSafeInteger(arg)) {
      end('contactPoint', `cueist-point:${arg}`, time);
      const zone = cueZones.get(arg);
      if (zone) zone.end ??= time;
      for (const ball of cueBallsByRpc.values()) {
        if (ball.instance === arg) end('cueBall', ball.key, time);
      }
    } else if (func === 'sync_server_data') {
      const zone = cueZonesByRpc.get(id);
      if (zone && Array.isArray(arg?.point_list) && arg.point_list.length <= 4
          && arg.point_list.every(Number.isSafeInteger)) {
        const points = arg.point_list.map(uid => `cueist-point:${uid}`);
        const closed = arg.is_build === true;
        const previous = zone.history.at(-1);
        if (!previous || previous[1] !== closed || previous[2].join() !== points.join()) {
          zone.history.push([time, closed, points]);
        }
      }
    } else if (func === 'on_sync_move') {
      const ball = cueBallsByTrack.get(id);
      if (ball) move(active('cueBall', ball.key, time), arg?.p, time);
    } else {
      const ball = cueBallsByRpc.get(id);
      if (!ball) return;
      if (func === 'start_upline' && isPosition(arg)) {
        end('cueBall', ball.key, time);
        ball.key = `cueist-ball:${ball.instance}:${time}`;
        const endTime = Number.isFinite(ball.duration) && ball.duration > 0 ? time + ball.duration : null;
        create('cueBall', { uid: Math.abs(ball.instance), pos: arg }, time, { end: endTime }, ball.key);
      } else if (func === 'recall_civi' || func === 'catch_timeout') {
        end('cueBall', ball.key, time);
      }
    }
  }
  const isMirrorDirection = direction => isPosition(direction) && Math.hypot(direction[0], direction[2]) > 0;
  function readMirror(event, time) {
    const { key, info } = event;
    if (key === 'create' && info?.unit_type === 246 && isUid(info.owner_uid)) {
      const directions = isMirrorDirection(info.direction) ? [[time, info.direction]] : [];
      const duration = info.remaining_time ?? info.duration;
      create('aquaMirror', info, time, { ownerUid: info.owner_uid, directions, duration });
    } else if (key === 'create_image' && info?.unit_type === 247) {
      const mirror = active('aquaMirror', info.mary_mirror_id, time);
      if (mirror && mirror.ownerUid === info.owner_uid) {
        create('mirrorImage', info, time, { mirrorUid: mirror.uid });
      }
    } else if (key === 'rotate') {
      const mirror = active('aquaMirror', event.mirror_uid, time);
      if (mirror && isMirrorDirection(event.direction)) mirror.directions.push([time, event.direction]);
    } else if (key === 'exchange') {
      const image = active('mirrorImage', event.mirror_image_uid, time);
      if (image && objects.get(image.mirrorUid)?.ownerUid === event.self_uid) image.exchangeTime = time;
    } else if (key === 'destroy') {
      end('aquaMirror', event.mirror_uid, time);
    }
  }
  function readHarpoon({ func, id }, arg, time) {
    if (func === 'create_unit_client' && arg?.info?.unit_type === 422) {
      const info = arg.info;
      const components = info.combat?.components;
      const component = (components?.[154] ?? components?.['.unit_character.butcher.mermaid.HarpoonComponent'])?.shadow_instance_id;
      if (!isUid(component) || !isUid(info.owner_uid)) return;
      create('spearfishing', info, time, {
        ownerUid: info.owner_uid, throwTime: time, waitingForLanding: true,
      });
      if (objects.get(info.uid)?.type === 'spearfishing') harpoonByComponent.set(component, info.uid);
    }
    if (func !== 'handle_harpoon_event') return;
    const uid = harpoonByComponent.get(id) ?? arg?.uid;
    const harpoon = active('spearfishing', uid, time);
    if (!harpoon) return;
    const landing = arg?.to_state === 2 ? arg.args?.pos : arg?.to_state === 7 ? arg.args?.pos ?? harpoon.pos : null;
    if (arg?.opt === 0 && harpoon.waitingForLanding && isPosition(landing)) {
      // State 7 starts with the harpoon already planted at its spawn coordinates.
      harpoon.start = time;
      harpoon.pos = landing;
      delete harpoon.waitingForLanding;
    } else if (arg?.opt === 0 && arg.to_state === 4) {
      harpoon.recallTime ??= time;
    } else if (arg?.opt === 2) {
      harpoon.recallTime ??= time;
      end('spearfishing', uid, time);
      harpoonByComponent.delete(id);
    }
  }

  function createRevisionObject(info, time) {
    const isZone = info?.unit_type === 523;
    if (!isZone && !matchesUnit('revision', info?.unit_type)) return;
    const components = info.combat?.components;
    const remaining = components?.[251]?.remain_time ?? info.life_time;
    const duration = Number.isFinite(remaining) && remaining >= 0 && remaining <= 25 ? remaining : 25;
    if (!isZone) {
      create('revision', info, time, { ownerUid: info.owner_uid, duration });
      return;
    }
    const component = components?.[277];
    const direction = worldDirection(component?.direction ?? info.dir);
    create('revisionZone', info, time, { ownerUid: info.owner_uid, duration,
      pushDirections: isPosition(direction) ? [[time, direction]] : [] });
    if (objects.get(info.uid)?.type === 'revisionZone' && isUid(component?.shadow_instance_id)) {
      revisionZonesByComponent.set(component.shadow_instance_id, info.uid);
    }
  }

  function readRevision({ func, args, id, kwargs }, time) {
    const arg = args?.[0];
    if (func === 'create_summon_client') {
      createRevisionObject(arg?.info, time);
    } else if (func === 'delete_summon_client') {
      const item = objects.get(arg);
      if (item?.type === 'revisionZone' || item?.type === 'revision') end(item.type, arg, time);
    } else if (func === 's2c_sync_add_sfx_data') {
      const { pos, from_uid: zoneId } = arg?.sfx_data ?? {};
      const corner = arg?.wrapper_type - 1053;
      if (arg?.basic_data?.t_s !== 4001 || arg.basic_data.t_id !== 1 || !Number.isInteger(corner)
          || corner < 0 || corner > 3 || !isUid(zoneId) || !isPosition(pos)) return;
      if (!revisionCorners.has(zoneId) && revisionCorners.size < 1024) {
        revisionCorners.set(zoneId, { pending: new Map(), shapes: [] });
      }
      const outline = revisionCorners.get(zoneId);
      if (!outline) return;
      outline.pending.set(corner, pos);
      if (outline.pending.size === 4) {
        outline.shapes.push([time, [0, 1, 2, 3].map(index => outline.pending.get(index))]);
        outline.pending.clear();
      }
    } else if (func === 'sync_ring_dir') {
      const zone = active('revisionZone', revisionZonesByComponent.get(id), time);
      const { x, y, z } = kwargs?.dir ?? {};
      const direction = worldDirection([x, y, z]);
      if (zone && isPosition(direction)) zone.pushDirections.push([time, direction]);
    }
  }
  return {
    readInitialEntities(entities, hunter) {
      if (entities.some(entity => entity?.uid === hunter && entity.unit_type === 1 && entity.pid === 2)) smileyFace = hunter;
      for (const entity of entities) {
        if (!isUid(entity?.uid)) continue;
        createRevisionObject(entity, 0);
        const partType = entity.owner_uid === smileyFace && isUid(smileyFace)
          && Number.isSafeInteger(entity.unit_type) && Number.isSafeInteger(entity.creature_id)
          ? creatureTypes.get(`${entity.unit_type}:${entity.creature_id}`) : undefined;
        if (partType) {
          create(partType, { uid: entity.uid, pos: entity.position }, 0, { smileyPart: true });
        } else if (entity.unit_type === 236 && entity.master_uid === hunter) {
          const state = entity.yidhra_puppet_state;
          const follower = { uid: entity.uid, key: null, pos: null, lastMove: -Infinity };
          followers.set(entity.uid, follower);
          if (state >= 1 && state <= 4 && isPosition(entity.pos)) {
            follower.pos = entity.pos;
            updateFollower(follower, state, 0);
          }
        } else if (entity.unit_type === 1222 && entity.owner_uid === hunter) {
          queenBeeSwarm ??= { uid: entity.uid, owner: hunter, cast: -Infinity, deployed: null, key: null };
        } else if (entity.unit_type === 1 && entity.uid === hunter && entity.pid === 102) {
          breakingWheel ??= { uid: hunter, rolling: false, spikes: new Set() };
        } else if (entity.unit_type === 2 && entity.pid === 96) {
          graveKeepers.add(entity.uid);
          if (Array.isArray(entity.state?.states) && entity.state.states.includes(124)) setAppearance(entity.uid, 0, 'shovel');
        } else if (entity.unit_type === 2 && entity.pid === 134) {
          puppeteers.add(entity.uid);
        } else if (entity.unit_type === 1 && entity.uid === hunter && entity.pid === 95) {
          disciple = hunter;
        } else if (entity.unit_type === 22 && entity.owner_uid === hunter) {
          create('tentacles', entity, 0);
        } else if (entity.unit_type === 1 && entity.uid === hunter && entity.pid === 30) {
          ripper = hunter;
        } else if (entity.unit_type === 1065 && entity.pid === 137 && entity.owner_uid === hunter && !yithian) {
          yithian = { uid: entity.uid, owner: hunter, key: null, pos: null, rider: null };
          if (isPosition(entity.pos) && entity.pos[1] >= -900) {
            yithian.pos = entity.pos;
            showYithian(0, entity.pos);
          }
        }
      }
    },
    read(event, time) {
      const { et, opt, op, info } = event;
      if (et === 410 || et === 54) readChainHook(event, time);
      if (et === 54) readTeleport(event, time);
      if (et === 420 && event.key === 'pick' && isUid(smileyFace) && event.owner_uid === smileyFace) {
        const part = objects.get(event.uid);
        if (part?.smileyPart) end(part.type, event.uid, time);
        return;
      }
      if (et === 442 && event.key === 'sync_position_and_direction' && event.sync_position && isPosition(event.position)) {
        const bomb = guardBombs.get(event.uid);
        if (bomb && !bomb.confirmed) {
          // The landing sync can differ from the trajectory's original ground target.
          landGuardBomb(bomb, event.position, time);
          const object = active(bomb.type, bomb.uid, time);
          if (object) object.pos = event.position;
          bomb.confirmed = true;
        }
        return;
      }
      if (et === 11007) {
        readLivingImage(event, time);
        return;
      }
      readFollowers(event, time);
      readQueenBeeSwarm(event, time);
      readDiscipleObjects(event, time);
      readYithian(event, time);
      if (et === 202 && event.state_id === 124 && graveKeepers.has(event.uid)) {
        if (op === 0 || op === 1) setAppearance(event.uid, time, op === 0 ? 'shovel' : null);
      }
      if (et === 60 && event.bid === 73 && puppeteers.has(event.uid)) {
        // Buff removal marks the return to normal form, including when the cast is interrupted.
        if (opt === 1 || opt === 3) setAppearance(event.uid, time, 'louis');
        else if (opt === 2) setAppearance(event.uid, time, null);
      }
      if (et === 425) {
        // The fragrance marker belongs to the item, regardless of the user’s character.
        if (event.key === 'create_image' && info?.unit_type === 212 && info.skill_id === 3015) {
          create('euphoriaPerfume', { uid: info.uid, pos: info.image_position }, time);
        } else if (event.key === 'destroy_image') {
          end('euphoriaPerfume', event.uid, time);
        }
        return;
      }
      if (et === 206) {
        readFreezingFog(event, time);
        return;
      }
      if (et === 140) {
        readFoolsGold(event, time);
        return;
      }
      if (et === 1110 || et === 1111) {
        readBreakingWheel(event, time);
        return;
      }
      if (et === 138 && opt === 'create_dead_forest_trap' && info?.unit_type === 290) {
        const key = isUid(info.owner_uid) && isUid(info.mf_id) ? `field:${info.owner_uid}:${info.mf_id}` : info.uid;
        create('trap', info, time, {}, key);
        return;
      }
      if (et === 439) {
        readMirror(event, time);
        return;
      }
      if (et === 10999) {
        if (event.data) readRevision(event.data, time);
        const { func, args, id } = event.data ?? {};
        const arg = args?.[0];
        if (func === 'handle_bomber_event' || func === 'handle_bomb_event') {
          readGuardBomb(func, id, arg, time);
          return;
        }
        if (func === 'process_magic_clone_create' && arg?.info?.unit_type === 17
            && arg.info.create_reason === 'magic_blink') {
          // Use the item's creation packet, independent of who uses the wand.
          // Some replays only give the stealth window. Use it as a marker fallback, not a confirmed lifetime.
          const duration = arg.info.remaining_time ?? arg.info.duration ?? arg.steal_time;
          create('wand', arg.info, time, { duration });
          return;
        }
        if (func === 'handle_attack_event') end('wand', arg?.hit_uid, time);
        if (func === 'handle_girl_event' && arg?.key === 'create_page' && arg.info?.unit_type === 425) {
          create('memoryFragment', arg.info, time);
          return;
        }
        if (func === 'handle_wormhole_event') {
          readWarp(id, arg, time);
          return;
        }
        if (func === 'handle_magnet_event') {
          readMagnet(id, arg, time);
          return;
        }
        if (func === 'create_unit_client' && [272, 273].includes(arg?.info?.unit_type)) {
          createViolinObject(arg.info, time);
          return;
        }
        if (func === 'handle_battle_event' && (violinNotesByComponent.has(id) || violinChordsByComponent.has(id))) {
          readViolinObject(id, arg, time);
          return;
        }
        if (event.data) readCueist(event.data, time);
        if (func === 'handle_harpoon_event' || (func === 'create_unit_client' && arg?.info?.unit_type === 422)) {
          readHarpoon(event.data, arg, time);
          return;
        }
        if (func === 'create_unit_client' && [312, 313, 314].includes(arg?.info?.unit_type)) {
          createStatue(arg.info, time);
          return;
        }
        if (func === 'handle_statue_event') {
          readStatue(id, arg, time);
          return;
        }
        if (func === 'create_unit_client' && arg?.info?.unit_type === 315) {
          // The chisel packet carries the target center before the field becomes active.
          create('hieroglyphicGraveyard', arg.info, time, {
            waitingForLanding: true,
            duration: arg.info.duration,
          });
        }
        if (func === 'handle_sculptor_event' && arg?.key === 'enter_state' && arg.state === 1) {
          const graveyard = active('hieroglyphicGraveyard', arg.uid, time);
          if (graveyard?.waitingForLanding) {
            graveyard.start = time;
            if (Number.isFinite(graveyard.duration) && graveyard.duration > 0) graveyard.end = time + graveyard.duration;
            delete graveyard.waitingForLanding;
            delete graveyard.duration;
          }
        }
        return;
      }
      if (et === 1055) {
        const type = objects.get(event.destroy_uid)?.type;
        if (type === 'sculpture' || type === 'sculptureOfNobility' || type === 'hieroglyphicGraveyard'
            || type === 'memoryFragment' || type === 'wand') {
          end(type, event.destroy_uid, time);
        }
        return;
      }
      if (et === 104 && op === 0 && matchesUnit('catapult', info?.unit_type)) {
        create('catapult', info, time);
        return;
      }
      if (et === 104 && op === 0 && info?.unit_type === 22) {
        create('tentacles', info, time);
        return;
      }
      if (et === 104 && op === 3) {
        end('tentacles', event.uid, time);
        return;
      }
      if (et === 1236 && opt === 12) {
        end('catapult', event.board_uid, time);
        return;
      }
      if (et === 421) {
        if (event.key === 'create_umbrella' && info?.unit_type === 401) create('umbrella', info, time);
        if (event.key === 'destroy_umbrella') end('umbrella', event.umbrella_uid, time);
        return;
      }
      if (et === 11000) {
        if (opt === 1 && matchesUnit('airbag', info?.unit_type)) {
          const waitingForLanding = info.state !== 5 && info.state !== 6;
          create('airbag', info, time, waitingForLanding ? { waitingForLanding } : undefined);
        }
        if (opt === 2 && (info?.new_state === 5 || info?.new_state === 6)) {
          const airbag = active('airbag', info.uid, time);
          if (airbag?.waitingForLanding && isPosition(info.pos)) {
            airbag.start = time;
            airbag.pos = info.pos;
            delete airbag.waitingForLanding;
          } else {
            move(airbag, info.pos, time);
          }
        }
        return;
      }
      if (et === 10061 && opt === 15) {
        end('airbag', event.uid, time);
        return;
      }
      if (et === 10311) {
        if (event.key === 'create_smokelight' && info?.unit_type === 146) create('thurible', info, time);
        if (event.key === 'remove_smokelight') end('thurible', event.smoke_uid, time);
        return;
      }
      if (et === 10312 && opt === 'sync_pos') {
        move(active('thurible', event.uid, time), event.pos, time);
        return;
      }
      if (et === 422) {
        const bomb = acrobatBombByField.get(info?.type);
        const musicbox = musicboxTypes.get(info?.type);
        if (event.key === 'add' && bomb && isUid(event.uid)) {
          create(bomb, { uid: info.mfid, pos: info.position }, time, {}, `field:${event.uid}:${info.mfid}`);
        } else if (event.key === 'add' && info?.type === 75) {
          const thurible = active('thurible', info.related_uid, time);
          if (thurible) {
            thurible.rangeStart ??= time;
            move(thurible, info.position, time);
          }
        } else if (event.key === 'add' && musicbox && isUid(event.uid)) {
          const rangeScale = Number.isFinite(info.size_rate) && info.size_rate > 0 ? info.size_rate : null;
          create(musicbox, { uid: info.mfid, pos: info.position }, time, { rangeScale }, `field:${event.uid}:${info.mfid}`);
        } else if (event.key === 'add' && info?.type === 10 && info.outline_unit_type === 30 && isUid(event.uid)) {
          create('witchMark', { uid: info.mfid, pos: info.position }, time, {}, `field:${event.uid}:${info.mfid}`);
        } else if (event.key === 'del') {
          // Field IDs are scoped to their owner. Other skills can use the same number.
          const key = `field:${event.uid}:${event.mfid}`;
          const field = objects.get(key);
          if (field) end(field.type, key, time);
        }
        return;
      }
      if (et === 10070 && opt === 6) {
        end('cage', event.uid, time);
        return;
      }
      if (et !== 54 || event.skill_id !== 14014 || (opt !== 5 && opt !== 8)) return;
      const args = event.args;
      if (!matchesUnit('cage', args?.unit_type) || args.will_cast === false || !Number.isFinite(args.radius) || args.radius <= 0) return;
      create('cage', args, time, { radiusM: args.radius / worldUnitsPerMeter });
    },
    appearanceFor(uid) {
      return appearances.get(uid);
    },
    cueTracks() {
      return [...cueZones.values()].filter(zone => zone.history.length);
    },
    toMap(project, map) {
      for (const { first, second, start, end, duration } of violinChordsByComponent.values()) {
        if (start === null) continue;
        const note = objects.get(first);
        if (note?.type !== 'musicNote' || objects.get(second)?.type !== 'musicNote') continue;
        const until = end ?? (Number.isFinite(duration) && duration > 0 ? start + duration : null);
        note.noteLink = { peerUid: second, start, end: until };
      }
      return [...objects.values()].filter(object => !object.waitingForLanding).map(({
        pos, moves, directions, duration, motion, catFields, moving, rider, direction, speed, missRangeM, pushDirections, ...object
      }) => {
        const xy = project(pos);
        if ((object.type === 'revision' || object.type === 'revisionZone') && object.end === null) {
          object.end = object.start + duration;
        }
        if (object.type === 'revisionZone') {
          const outlines = (revisionCorners.get(object.uid)?.shapes ?? []).sort((a, b) => a[0] - b[0])
            .map(([time, corners]) => [time, corners.map(project)]);
          const arrows = pushDirections.sort((a, b) => a[0] - b[0]).map(([time, direction]) => [time, project(pos.map((value, axis) =>
            value + direction[axis] * 5 * worldUnitsPerMeter))]);
          return { ...object, xy, outlines, arrows };
        }
        if (object.end === null && Number.isFinite(duration) && duration > 0
            && (directions || ['wand', 'timeBomb', 'remoteControlledBomb'].includes(object.type))) {
          object.end = object.start + duration;
        }
        if (directions) {
          object.axes = directions.map(([time, direction]) => projectMirrorAxis(project, time, direction));
        }
        if (motion) {
          const origin = project([0, 0, 0]);
          object.catMotion = motion.map(({ time, pos, velocity, rider }) => {
            const [dx, dy] = project(velocity);
            return [time, ...project(pos), dx - origin[0], dy - origin[1], rider];
          });
          object.catFields = Object.fromEntries(Object.entries(catFields).map(([kind, field]) =>
            [kind, field.map(([time, radius, growth, until]) =>
              [time, radius / worldUnitsPerMeter, growth / worldUnitsPerMeter, until])]));
        }
        if (!moves?.length) return { ...object, xy };
        const positions = [[object.start, ...xy], ...moves.sort((a, b) => a.time - b.time)
          .map(({ time, pos }) => [time, ...project(pos)])];
        if (missRangeM > 0 && map?.widthM > 0) {
          const [time, x, y] = positions.at(-1);
          const dx = x - xy[0], dy = y - xy[1];
          const range = Math.hypot(dx, dy * map.size[1] / map.size[0]) * map.widthM;
          if (range > 0) positions[positions.length - 1] = [time, xy[0] + dx * missRangeM / range, xy[1] + dy * missRangeM / range];
        }
        return { ...object, xy, positions };
      });
    },
  };
}
