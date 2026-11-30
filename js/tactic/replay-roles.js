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

export function createRoleMovementReader(isUid, isPosition, lastPosition) {
  const swarmRiders = new Map();
  const readGeishaDash = createGeishaDashReader(isPosition, lastPosition);
  const readUndeadSprint = createUndeadSprintReader(isPosition);
  const readAirbagMovement = createAirbagMovementReader(lastPosition);
  const readGoatmanBackstep = createGoatmanBackstepReader(isUid, isPosition, lastPosition);
  return (event, time, record) => {
    readAirbagMovement(event, time, record);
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
const cageUnitsPerMeter = 11.85;

export function createRoleObjectRecorder(isUid, isPosition) {
  const objects = new Map();
  const create = (type, info, time, extra = {}) => {
    if (!isUid(info.uid) || !isPosition(info.pos) || objects.has(info.uid) || objects.size >= 1024) return;
    objects.set(info.uid, { type, uid: info.uid, pos: info.pos, start: time, end: null, ...extra });
  };
  const end = (type, uid, time) => {
    const object = objects.get(uid);
    if (object?.type === type && time >= object.start && (object.end === null || time < object.end)) object.end = time;
  };
  const active = (type, uid, time) => {
    const object = objects.get(uid);
    return object?.type === type && time >= object.start && (object.end === null || time < object.end) ? object : null;
  };
  const move = (object, pos, time) => {
    if (!object || !isPosition(pos)) return;
    const previous = object.moves?.at(-1)?.pos ?? object.pos;
    if (pos.some((value, axis) => value !== previous[axis])) (object.moves ??= []).push({ time, pos });
  };
  return {
    read(event, time) {
      const { et, opt, op, info } = event;
      if (et === 104 && op === 0 && info?.unit_type === 450) {
        create('catapult', info, time);
        return;
      }
      if (et === 1236 && opt === 12) {
        end('catapult', event.board_uid, time);
        return;
      }
      if (et === 11000) {
        if (opt === 1 && info?.unit_type === 1060) {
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
      if (et === 422 && event.key === 'add' && info?.type === 75) {
        const thurible = active('thurible', info.related_uid, time);
        if (thurible) {
          thurible.rangeStart ??= time;
          move(thurible, info.position, time);
        }
        return;
      }
      if (et === 10070 && opt === 6) {
        end('cage', event.uid, time);
        return;
      }
      if (et !== 54 || event.skill_id !== 14014 || (opt !== 5 && opt !== 8)) return;
      const args = event.args;
      if (args?.unit_type !== 1100 || args.will_cast === false || !Number.isFinite(args.radius) || args.radius <= 0) return;
      create('cage', args, time, { radiusM: args.radius / cageUnitsPerMeter });
    },
    toMap(project) {
      return [...objects.values()].filter(object => !object.waitingForLanding).map(({ pos, moves, ...object }) => {
        const xy = project(pos);
        return moves?.length ? {
          ...object, xy, positions: [[object.start, ...xy], ...moves.sort((a, b) => a.time - b.time)
            .map(({ time, pos }) => [time, ...project(pos)])],
        } : { ...object, xy };
      });
    },
  };
}
