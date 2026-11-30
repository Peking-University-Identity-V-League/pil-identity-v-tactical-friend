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
  const readGoatmanBackstep = createGoatmanBackstepReader(isUid, isPosition, lastPosition);
  return (event, time, record) => {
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
  const cages = new Map();
  return {
    read(event, time) {
      if (event.et === 10070 && event.opt === 6) {
        const cage = cages.get(event.uid);
        if (cage && time >= cage.start && (cage.end === null || time < cage.end)) cage.end = time;
        return;
      }
      if (event.et !== 54 || event.skill_id !== 14014 || (event.opt !== 5 && event.opt !== 8)) return;
      const args = event.args;
      if (args?.unit_type !== 1100 || args.will_cast === false || !isUid(args.uid) || !isPosition(args.pos)
        || !Number.isFinite(args.radius) || args.radius <= 0 || cages.has(args.uid) || cages.size >= 1024) return;
      cages.set(args.uid, {
        type: 'cage', uid: args.uid, pos: args.pos, radiusM: args.radius / cageUnitsPerMeter, start: time, end: null,
      });
    },
    toMap(project) {
      return [...cages.values()].map(({ pos, ...cage }) => ({ ...cage, xy: project(pos) }));
    },
  };
}
