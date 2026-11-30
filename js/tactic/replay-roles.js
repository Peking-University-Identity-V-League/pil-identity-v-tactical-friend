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

export function readRoleMovement(event) {
  switch (event.et) {
    case 1236:
      return readToyMerchantFlight(event);
    default:
      return null;
  }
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
