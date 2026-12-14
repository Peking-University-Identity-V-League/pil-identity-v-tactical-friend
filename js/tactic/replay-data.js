// The worker and its main-thread fallback use the same bounded, data-only decoder.
const MiB = 1024 * 1024;
const limit = { file: 8 * MiB, total: 64 * MiB, segments: 256, events: 300_000, seconds: 3600 };
const snapshotName = index => 'battle_frames_snapshot_' + index + '.txt';
const uid = value => Number.isSafeInteger(value) && value >= 0;
const position = value => Array.isArray(value) && value.length === 3
  && value.every(v => Number.isFinite(v) && Math.abs(v) < 1e6);
const differentMatch = (a, b) => typeof a === 'string' && typeof b === 'string' && a !== b;

export class ReplayError extends Error {
  constructor(code, params = {}) {
    super(code);
    this.code = code;
    this.params = params;
  }
}

export function collectReplayFiles(files) {
  const byName = new Map(), snapshots = new Map();
  let bytes = 0;
  for (const file of files) {
    if (file.webkitRelativePath && file.webkitRelativePath.split('/').length !== 2) continue;
    const match = /^battle_frames_snapshot_(\d+)\.txt$/.exec(file.name);
    if (!match && file.name !== 'game_info.txt' && file.name !== 'total_info.txt') continue;
    const index = match ? Number(match[1]) : null;
    if (byName.has(file.name) || snapshots.has(index)) throw new ReplayError('duplicate', { file: file.name });
    if (file.size <= 0) throw new ReplayError('invalid', { file: file.name });
    bytes += file.size;
    if (file.size > limit.file || bytes > limit.total || index >= limit.segments) throw new ReplayError('limit');
    byName.set(file.name, file);
    if (match) snapshots.set(index, file);
  }
  const requireFile = (file, name) => {
    if (!file) throw new ReplayError('missing', { file: name });
    return file;
  };
  const game = requireFile(byName.get('game_info.txt'), 'game_info.txt');
  const total = requireFile(byName.get('total_info.txt'), 'total_info.txt');
  const last = Math.max(0, ...snapshots.keys());
  const frames = Array.from({ length: last + 1 }, (_, i) => requireFile(snapshots.get(i), snapshotName(i)));
  return { game, total, frames };
}

const utf8 = new TextDecoder('utf-8', { fatal: true });
const dict = () => Object.create(null);
const opaque = Symbol('ignored pickle object');

// Only decode the pickle instructions supported by this format. Python classes,
// callables, and BSON descriptors remain inert and are never loaded or invoked.
function decodePickle(buffer) {
  const data = new Uint8Array(buffer), view = new DataView(buffer);
  const stack = [], marks = [], memo = new Map();
  let cursor = 0, frameEnd = null, steps = 0;
  const bad = () => { throw new Error('Invalid replay pickle'); };
  const take = size => {
    if (!Number.isSafeInteger(size) || size < 0 || cursor + size > (frameEnd ?? data.length)) bad();
    const at = cursor;
    cursor += size;
    return at;
  };
  const byte = () => data[take(1)];
  const uint = () => view.getUint32(take(4), true);
  const string = size => utf8.decode(data.subarray(take(size), cursor));
  const line = () => {
    const end = data.indexOf(10, cursor);
    if (end < 0 || end - cursor > 4096) bad();
    const result = string(end - cursor);
    take(1);
    return result;
  };
  const pop = () => { if (!stack.length) bad(); return stack.pop(); };
  const top = () => { if (!stack.length) bad(); return stack[stack.length - 1]; };
  const group = () => {
    const start = marks.pop();
    if (start == null || start > stack.length) bad();
    return stack.splice(start);
  };
  const put = (target, key, value) => {
    if (!target || Object.getPrototypeOf(target) !== null) bad();
    // Compound Python keys occur in fields outside the replay model.
    if (typeof key === 'string' || typeof key === 'number' || typeof key === 'bigint') target[key] = value;
  };
  const pairs = (target, values) => {
    if (values.length % 2) bad();
    for (let i = 0; i < values.length; i += 2) put(target, values[i], values[i + 1]);
  };
  const append = (target, values) => {
    if (!Array.isArray(target) || target.length + values.length > 400_000) bad();
    for (const value of values) target.push(value);
  };
  const remember = key => {
    if (!Number.isSafeInteger(key) || key < 0 || memo.size >= 350_000) bad();
    memo.set(key, top());
  };
  const recall = key => { if (!memo.has(key)) bad(); stack.push(memo.get(key)); };
  const long = size => {
    if (size > 32) bad();
    const at = take(size);
    let n = 0n;
    for (let i = size - 1; i >= 0; i--) n = (n << 8n) | BigInt(data[at + i]);
    if (size && data[cursor - 1] & 128) n -= 1n << BigInt(8 * size);
    return Number.isSafeInteger(Number(n)) ? Number(n) : n;
  };
  const inert = count => {
    for (let i = 0; i < count; i++) pop();
    stack.push(opaque);
  };

  while (cursor < data.length) {
    if (frameEnd === cursor) frameEnd = null;
    if (++steps > 5_000_000 || stack.length > 400_000 || marks.length > 128) bad();
    switch (byte()) {
      case 0x2e: // STOP
        if (cursor !== data.length || stack.length !== 1 || marks.length) bad();
        return pop();
      case 0x80: if (byte() > 5) bad(); break;
      case 0x95: {
        if (frameEnd !== null) bad();
        const size = Number(view.getBigUint64(take(8), true));
        if (size > data.length - cursor) bad();
        frameEnd = cursor + size;
        break;
      }
      case 0x28: marks.push(stack.length); break;
      case 0x30: pop(); break;
      case 0x31: group(); break;
      case 0x32: stack.push(top()); break;
      case 0x4e: stack.push(null); break;
      case 0x88: stack.push(true); break;
      case 0x89: stack.push(false); break;
      case 0x47: stack.push(view.getFloat64(take(8), false)); break;
      case 0x4a: stack.push(view.getInt32(take(4), true)); break;
      case 0x4b: stack.push(byte()); break;
      case 0x4d: stack.push(view.getUint16(take(2), true)); break;
      case 0x8a: stack.push(long(byte())); break;
      case 0x8b: stack.push(long(uint())); break;
      case 0x58: stack.push(string(uint())); break;
      case 0x8c: stack.push(string(byte())); break;
      case 0x8d: stack.push(string(Number(view.getBigUint64(take(8), true)))); break;
      case 0x42: case 0x54: take(uint()); stack.push(opaque); break;
      case 0x43: case 0x55: take(byte()); stack.push(opaque); break;
      case 0x8e: case 0x96: take(Number(view.getBigUint64(take(8), true))); stack.push(opaque); break;
      case 0x5d: case 0x29: case 0x8f: stack.push([]); break;
      case 0x7d: stack.push(dict()); break;
      case 0x6c: case 0x74: case 0x91: stack.push(group()); break;
      case 0x64: { const target = dict(); pairs(target, group()); stack.push(target); break; }
      case 0x85: stack.push([pop()]); break;
      case 0x86: { const b = pop(), a = pop(); stack.push([a, b]); break; }
      case 0x87: { const c = pop(), b = pop(), a = pop(); stack.push([a, b, c]); break; }
      case 0x61: { const value = pop(); append(top(), [value]); break; }
      case 0x65: case 0x90: { const values = group(); append(top(), values); break; }
      case 0x73: { const value = pop(), key = pop(); put(top(), key, value); break; }
      case 0x75: { const values = group(); pairs(top(), values); break; }
      case 0x71: remember(byte()); break;
      case 0x72: remember(uint()); break;
      case 0x94: remember(memo.size); break;
      case 0x68: recall(byte()); break;
      case 0x6a: recall(uint()); break;
      case 0x63: line(); line(); stack.push(opaque); break;
      case 0x93: case 0x52: case 0x81: inert(2); break;
      case 0x92: inert(3); break;
      case 0x62: pop(); if (top() !== opaque) bad(); break;
      case 0x82: take(1); stack.push(opaque); break;
      case 0x83: take(2); stack.push(opaque); break;
      case 0x84: take(4); stack.push(opaque); break;
      default: bad();
    }
  }
  return bad();
}

async function readFile(file) {
  try {
    const buffer = typeof file.arrayBuffer === 'function' ? await file.arrayBuffer() : await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsArrayBuffer(file);
    });
    if (buffer.byteLength !== file.size || buffer.byteLength > limit.file) throw new Error('Invalid file size');
    return decodePickle(buffer);
  } catch {
    throw new ReplayError('invalid', { file: file.name });
  }
}

function* permutations(values, start = 0) {
  if (start === values.length) { yield values; return; }
  for (let i = start; i < values.length; i++) {
    [values[start], values[i]] = [values[i], values[start]];
    yield* permutations(values, start + 1);
    [values[start], values[i]] = [values[i], values[start]];
  }
}

function legacyCipherOrders(axes, pool, evaluate) {
  // Use the widest triangle so the provisional transform stays stable over the other anchors.
  let triangle, area = 0;
  for (let i = 0; i < axes.length - 2; i++) {
    for (let j = i + 1; j < axes.length - 1; j++) {
      for (let k = j + 1; k < axes.length; k++) {
        const [[x, z], [u, v], [s, t]] = [axes[i], axes[j], axes[k]];
        const cross = (u - x) * (t - z) - (s - x) * (v - z);
        if (Math.abs(cross) > Math.abs(area)) {
          area = cross;
          triangle = [i, j, k];
        }
      }
    }
  }
  if (!triangle) return;
  const [i, j, k] = triangle;
  const [[x, z], [u, v], [s, t]] = triangle.map(index => axes[index]);
  const remaining = axes.flatMap(([px, pz], index) => {
    if (triangle.includes(index)) return [];
    const b = ((px - x) * (t - z) - (s - x) * (pz - z)) / area;
    const c = ((u - x) * (pz - z) - (px - x) * (v - z)) / area;
    return [{ index, a: 1 - b - c, b, c }];
  });
  const order = new Array(axes.length);
  function assign(candidates, depth, used) {
    if (depth === candidates.length) {
      evaluate(order);
      return;
    }
    const { index, targets } = candidates[depth];
    for (const target of targets) {
      if (used.has(target)) continue;
      order[index] = target;
      used.add(target);
      assign(candidates, depth + 1, used);
      used.delete(target);
    }
  }
  for (const first of pool) {
    for (const second of pool) {
      if (second === first) continue;
      for (const third of pool) {
        if (third === first || third === second) continue;
        const candidates = remaining.map(({ index, a, b, c }) => {
          const px = a * first.location[0] + b * second.location[0] + c * third.location[0];
          const py = a * first.location[1] + b * second.location[1] + c * third.location[1];
          // Each of the three triangle points and the candidate may deviate up to 6 px.
          return { index, targets: pool.filter(p => Math.hypot(px - p.location[0], py - p.location[1]) <= 24) };
        });
        if (candidates.some(({ targets }) => !targets.length)) continue;
        order[i] = first;
        order[j] = second;
        order[k] = third;
        assign(candidates, 0, new Set([first, second, third]));
      }
    }
  }
}

function matchCalibratedCiphers(ciphers, map) {
  if (!map.worldToPixel) return null;
  const [a, b, c, d, e, f] = map.worldToPixel;
  const toPixels = ([x, , z]) => [a * x + c * z + e, b * x + d * z + f];
  const byPos = new Map();
  for (const cipher of map.ciphers) {
    if (!Number.isInteger(cipher.pos_id)) continue;
    if (!byPos.has(cipher.pos_id)) byPos.set(cipher.pos_id, []);
    byPos.get(cipher.pos_id).push(cipher);
  }
  const targets = [];
  let squares = 0, max = 0;
  for (const cipher of ciphers) {
    const [x, y] = toPixels(cipher.pos);
    const candidates = byPos.get(cipher.pos_id) ?? map.ciphers;
    const [best, next] = candidates.map(target => ({ target,
      distance: Math.hypot(x - target.location[0], y - target.location[1]),
    })).sort((first, second) => first.distance - second.distance);
    if (!best || best.distance > 6 || (next && next.distance - best.distance < 2)
        || targets.includes(best.target)) return null;
    targets.push(best.target);
    squares += best.distance ** 2;
    max = Math.max(max, best.distance);
  }
  const rms = Math.sqrt(squares / ciphers.length);
  if (rms > 3) return null;
  const ids = new Set(targets.map(target => target.id));
  const group = map.combinations.findIndex(layout => layout.length === ids.size && layout.every(id => ids.has(id)));
  return { rms, max, group: group < 0 ? null : group, targets,
    toMap: pos => toPixels(pos).map((coord, axis) => coord / map.size[axis]) };
}

export function matchCipherGroup(ciphers, map) {
  const n = ciphers.length;
  if (n !== 7) throw new ReplayError('calibration');
  const calibrated = matchCalibratedCiphers(ciphers, map);
  if (calibrated) return calibrated;
  // Some maps use rotated board axes relative to replay X/Z.
  const mapAxes = ([x, , z]) => map.rotateWorldAxes ? [-z, x] : [x, z];
  const anchorAxes = ciphers.map(({ pos }) => mapAxes(pos));
  const meanX = anchorAxes.reduce((sum, [x]) => sum + x, 0) / n;
  const meanZ = anchorAxes.reduce((sum, [, z]) => sum + z, 0) / n;
  const centered = anchorAxes.map(([x, z]) => [x - meanX, z - meanZ]);
  let xx = 0, xz = 0, zz = 0;
  for (const [x, z] of centered) { xx += x * x; xz += x * z; zz += z * z; }
  const det = xx * zz - xz * xz;
  if (!(det > 1)) throw new ReplayError('calibration');
  const labels = new Map(map.ciphers.map(cipher => [cipher.id, cipher]));
  const knownPositions = new Set(map.ciphers.map(cipher => cipher.pos_id).filter(Number.isInteger));
  const [minScale, maxScale] = map.scaleRange;
  let best = null, second = Infinity;
  function evaluate(order, group, meanU, meanV) {
    let xu = 0, zu = 0, xv = 0, zv = 0;
    for (let i = 0; i < n; i++) {
      const posId = ciphers[i].pos_id;
      if (knownPositions.has(posId) && order[i].pos_id !== posId) return;
      const [x, z] = centered[i], [u, v] = order[i].location;
      xu += x * (u - meanU); zu += z * (u - meanU);
      xv += x * (v - meanV); zv += z * (v - meanV);
    }
    const a = (zz * xu - xz * zu) / det, b = (xx * zu - xz * xu) / det;
    const c = (zz * xv - xz * zv) / det, d = (xx * zv - xz * xv) / det;
    // Once oriented, the first axis increases with pixel X and the second decreases with pixel Y.
    // Reject reflected/swapped or degenerate fits, even if they align seven anchor points.
    if (a < minScale || a > maxScale || -d < minScale || -d > maxScale
        || Math.abs(b) > minScale * 0.24 || Math.abs(c) > minScale * 0.24) return;
    let sum = 0, max = 0;
    for (let i = 0; i < n; i++) {
      const [x, z] = centered[i], [u, v] = order[i].location;
      const error = Math.hypot(a * x + b * z + meanU - u, c * x + d * z + meanV - v);
      sum += error ** 2; max = Math.max(max, error);
    }
    const rms = Math.sqrt(sum / n);
    if (!best || rms < best.rms) {
      second = best?.rms ?? Infinity;
      best = { rms, max, group, targets: [...order], toMap: pos => {
        const [x, z] = mapAxes(pos);
        return [
          (a * (x - meanX) + b * (z - meanZ) + meanU) / map.size[0],
          (c * (x - meanX) + d * (z - meanZ) + meanV) / map.size[1],
        ];
      } };
    } else second = Math.min(second, rms);
  }
  const center = points => [
    points.reduce((sum, p) => sum + p.location[0], 0) / n,
    points.reduce((sum, p) => sum + p.location[1], 0) / n,
  ];
  const reliable = maxRms => best && best.rms <= maxRms && best.max <= 6 && second - best.rms >= 2;
  map.combinations.forEach((ids, group) => {
    if (ids.length !== n || ids.some(id => !labels.has(id))) return;
    const targets = ids.map(id => labels.get(id));
    const [meanU, meanV] = center(targets);
    for (const order of permutations(targets)) evaluate(order, group, meanU, meanV);
  });
  if (reliable(3)) return best;
  best = null;
  second = Infinity;
  legacyCipherOrders(anchorAxes, map.ciphers, order => evaluate(order, null, ...center(order)));
  // Some hand-measured legacy points add a small amount of error across all seven anchors.
  if (!reliable(4)) throw new ReplayError('calibration');
  return best;
}

const roundTime = time => Math.round(time * 1000) / 1000;
const isTime = time => Number.isFinite(time) && time >= 0 && time <= limit.seconds;

function normalizeTrack(points, toMap) {
  points.sort((a, b) => a.time - b.time || a.priority - b.priority);
  const unique = [];
  for (const point of points) {
    const last = unique[unique.length - 1];
    if (last?.time === point.time) unique[unique.length - 1] = point;
    else unique.push(point);
  }
  const output = [];
  for (let i = 0; i < unique.length; i++) {
    const { time, pos, keep, gap } = unique[i], prev = unique[i - 1];
    const broken = !!prev && (gap ?? (time - prev.time > 1.5 || Math.hypot(pos[0] - prev.pos[0], pos[2] - prev.pos[2]) > 80
      || Math.abs(pos[1] - prev.pos[1]) > 35));
    const last = output[output.length - 1];
    if (i === unique.length - 1 || !last || broken || keep || time - last[0] >= 0.15) {
      if (broken && prev.time !== last?.[0]) output.push([prev.time, ...toMap(prev.pos), false, prev.pos[1]]);
      output.push([time, ...toMap(pos), broken, pos[1]]);
    }
  }
  return output;
}

function normalizeDirections(directions, toMap, size) {
  const [originX, originY] = toMap([0, 0, 0]);
  const headings = [];
  for (const { time, direction } of directions.sort((a, b) => a.time - b.time)) {
    const [x, y] = toMap(direction);
    const dx = (x - originX) * size[0], dy = (y - originY) * size[1];
    if (Math.hypot(dx, dy) < 1e-6) continue;
    const angle = Math.round(Math.atan2(dy, dx) * 180 / Math.PI);
    const last = headings.at(-1);
    if (last?.[0] === time) last[1] = angle;
    else if (last?.[1] !== angle) headings.push([time, angle]);
  }
  return headings;
}

function trackIndex(track, time) {
  let lo = 0, hi = track.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (track[mid][0] < time) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function trackPointAt(track, time, nextIndex) {
  const next = track[nextIndex], prev = track[Math.max(0, nextIndex - 1)];
  if (next?.[0] === time) return [...next];
  const ratio = next && !next[3] && next[0] > prev[0] ? (time - prev[0]) / (next[0] - prev[0]) : 0;
  return [time, prev[1] + ratio * ((next?.[1] ?? prev[1]) - prev[1]),
    prev[2] + ratio * ((next?.[2] ?? prev[2]) - prev[2]), false, prev[4]];
}

function applyPositionAttachments(base, changes, tracks, chairs, duration) {
  const chairVisibility = [];
  if (!changes.length) return { track: base, chairVisibility };
  const result = [];
  let active = null, baseIndex = 0;
  const append = point => {
    if (result.at(-1)?.[0] === point[0]) result[result.length - 1] = point;
    else result.push(point);
  };
  const appendBase = until => {
    while (baseIndex < base.length && base[baseIndex][0] < until) append(base[baseIndex++]);
  };
  const appendAttached = (attachment, until) => {
    const { time, kind, target } = attachment;
    if (until <= time) return;
    if (kind === 'chair') {
      const [x, y, height] = chairs.get(target);
      append([time, x, y, true, height]);
      append([until, x, y, false, height]);
    } else {
      const carrier = tracks.get(target);
      let index = trackIndex(carrier, time);
      const start = trackPointAt(carrier, time, index);
      start[3] = true;
      append(start);
      if (carrier[index]?.[0] === time) index++;
      while (index < carrier.length && carrier[index][0] < until) append(carrier[index++]);
      append(trackPointAt(carrier, until, index));
    }
    // Independent coordinates can describe the old position while attached.
    while (baseIndex < base.length && base[baseIndex][0] < until) baseIndex++;
  };
  const finishAttachment = until => {
    if (!active) {
      appendBase(until);
      return;
    }
    if (until > active.time) {
      chairVisibility.push([active.time, until, active.kind === 'chair' ? active.target : null]);
    }
    if (active.kind === 'pickup') appendBase(until);
    else appendAttached(active, until);
  };
  for (const change of changes.sort((a, b) => a.time - b.time)) {
    const { kind, time, target } = change;
    if (kind === 'releasePickup' && active?.kind !== 'pickup') continue;
    if (kind === 'releaseCarry' && active?.kind !== 'carry' && active?.kind !== 'pickup') continue;
    if (kind === 'releaseChair' && active?.kind !== 'chair') continue;
    if (kind === 'pickup' && (!tracks.has(target) || active?.kind === 'carry' || active?.kind === 'chair')) continue;
    if (kind === 'carry' && (!tracks.has(target) || active?.kind === 'chair')) continue;
    if (kind === 'chair' && (!chairs.has(target)
      || (change.source != null && (active?.kind !== 'chair' || active.target !== change.source)))) continue;
    if (active?.kind === kind && active.target === target) continue;
    finishAttachment(time);
    active = kind === 'pickup' || kind === 'carry' || kind === 'chair' ? change : null;
  }
  // Include the final frame if the replay ends before the attachment is released.
  finishAttachment(active ? duration + 0.001 : Infinity);
  return { track: result.length ? result : base, chairVisibility };
}

function recordPositionAttachment(event, time, players, carriedBy, chairs) {
  if (event.et !== 202) return;
  const player = players.get(event.uid);
  if (!player) return;
  const { op, state_id: state } = event;
  const params = event.params ?? {};
  const attach = (kind, survivor, hunter) => {
    if (players.get(survivor)?.camp !== 'survivor' || players.get(hunter)?.camp !== 'hunter') return;
    if (kind === 'pickup' && carriedBy.get(hunter)?.kind === 'carry') return;
    carriedBy.set(hunter, { survivor, kind });
    players.get(survivor).attachments.push({ time, kind, target: hunter });
  };
  const clearCarrier = survivor => {
    for (const [hunter, held] of carriedBy) {
      if (held.survivor === survivor) carriedBy.delete(hunter);
    }
  };
  const chair = (survivor, target) => {
    const rider = players.get(survivor);
    if (rider?.camp !== 'survivor' || !chairs.has(target)) return;
    clearCarrier(survivor);
    const start = rider.hangTime != null && Math.abs(rider.hangTime - time) <= 0.05 ? rider.hangTime : time;
    rider.attachments.push({ time: start, kind: 'chair', target });
  };
  if (player.camp === 'hunter') {
    if (op === 0 && state === 10) attach('pickup', params.catch_uid, player.uid);
    if (op === 0 && state === 11) attach('carry', params.carry_uid, player.uid);
    if (op === 0 && state === 12) chair(params.action_rate_slave_uid, params.inter_pos_params?.uid);
    const held = carriedBy.get(player.uid);
    if (op === 1 && (state === 10 && held?.kind === 'pickup' || state === 11 && held?.kind === 'carry')) {
      players.get(held.survivor).attachments.push({ time, kind: state === 10 ? 'releasePickup' : 'releaseCarry' });
      carriedBy.delete(player.uid);
    }
    return;
  }
  if (op === 0 && state === 17) attach('pickup', player.uid, params.butcher_uid);
  if (op === 0 && state === 18) attach('carry', player.uid, params.butcher_uid);
  if (op === 0 && (state === 19 || state === 20)) chair(player.uid, params.inter_pos_params?.uid);
  if (op === 0 && (state === 25 || state === 26)) {
    clearCarrier(player.uid);
    player.attachments.push({ time, kind: 'releaseCarry' });
  }
  // A failed rescue returns from state 21 to the chair state. A natural exit frees the survivor.
  if ((op === 1 && state === 21 && params.new_state == null && params.break_flag === false) || (op === 0 && state === 60)) {
    player.attachments.push({ time, kind: 'releaseChair' });
  }
}

function identifySpawnGroup(players, groups, toPixels) {
  const hunter = players.find(p => p.camp === 'hunter');
  const survivors = players.filter(p => p.camp === 'survivor').map(p => toPixels(p.points[0].pos));
  const [hx, hy] = toPixels(hunter.points[0].pos);
  const scores = groups.flatMap(({ hunter: [x, y], survivor }, index) => {
    const hunterDistance = Math.hypot(hx - x, hy - y);
    if (hunterDistance > 40 || survivor.length !== survivors.length) return [];
    let best = Infinity;
    for (const order of permutations([...survivor])) {
      const distances = order.map(([px, py], i) => Math.hypot(px - survivors[i][0], py - survivors[i][1]));
      // A first snapshot can already contain movement away from the spawn point.
      if (distances.some(distance => distance > 100)) continue;
      const rms = Math.sqrt((hunterDistance ** 2 + distances.reduce((sum, d) => sum + d ** 2, 0)) / players.length);
      best = Math.min(best, rms);
    }
    return Number.isFinite(best) ? [{ index, rms: best }] : [];
  }).sort((a, b) => a.rms - b.rms);
  return scores.length && (scores[1]?.rms ?? Infinity) - scores[0].rms >= 15 ? scores[0].index : null;
}

function identifyLayouts(points, map, dungeon) {
  const chairs = points.filter(point => point.type === 'chair');
  const ground = chairs.filter(point => !point.basement);
  const underground = chairs.filter(point => point.basement);
  const matches = (anchors, recorded) => {
    const available = new Set(recorded);
    return anchors.length > 0 && anchors.every(point => {
      const [x, , z] = point.length === 3 ? point : [point[0], 0, point[1]];
      let nearest = null, distance = 14;
      for (const candidate of available) {
        const d = Math.hypot(x - candidate.xy[0] * map.size[0], z - candidate.xy[1] * map.size[1]);
        if (d < distance) { distance = d; nearest = candidate; }
      }
      return nearest !== null && available.delete(nearest);
    });
  };
  const groups = map.chairGroups;
  const chairSets = groups?.sets.length === 0 ? [[]] : groups?.sets ?? [];
  // A shorter layout can be a subset of another layout. Prefer the full match.
  const fullMatches = chairSets.flatMap((set, index) =>
    groups.fixed.length + set.length === ground.length && matches([...groups.fixed, ...set], ground) ? [index] : []);
  const chairMatches = fullMatches.length ? fullMatches : chairSets.flatMap((set, index) =>
    matches(groups.sets.length ? set : groups.fixed, ground) ? [index] : []);
  const basements = (map.basements ?? []).map((b, index) => matches(b.rocketChairs, underground) ? index : -1)
    .filter(index => index >= 0);
  const dungeons = dungeon ? map.dungeons.flatMap(([x, y], index) =>
    Math.hypot(x - dungeon[0], y - dungeon[1]) <= 18 ? [index] : []) : [];
  return {
    dungeonGroup: dungeons.length === 1 ? dungeons[0] : null,
    chairGroup: chairMatches.length === 1 ? chairMatches[0] : null,
    basementGroup: basements.length === 1 ? basements[0] : null,
  };
}

function createCipherRecorder() {
  const streams = new Map();
  const starts = new Map();
  // Index starts by player and time so nearby broadcasts can be matched without scanning the whole replay.
  const bucket = time => Math.floor(time / 0.05);
  const nearby = (time, player) => {
    const b = bucket(time);
    return [b - 1, b, b + 1].flatMap(i => starts.get(player + ':' + i) ?? [])
      .filter(start => Math.abs(start.time - time) <= 0.05);
  };
  return {
    read(time, data, ciphers, players) {
      const { func, id, args } = data ?? {};
      if (func === 'broadcast_all') {
        const start = args?.[0];
        if (start?.opt !== 1 || !players.has(start.uid) || !ciphers.has(start.target_uid)) return;
        const key = start.uid + ':' + bucket(time);
        if (!starts.has(key)) starts.set(key, []);
        starts.get(key).push({ time, target: start.target_uid });
        return;
      }
      if (!uid(id) || !Array.isArray(args)) return;
      const [value, rate, fixers] = args;
      const isProgress = func === 'client_update_process' && fixers && typeof fixers === 'object'
        && !Array.isArray(fixers) && Number.isFinite(value) && value >= 0 && value <= 100 && Number.isFinite(rate);
      const isDone = func === 'process_fix_compete' && Array.isArray(value)
        && Number.isInteger(rate) && rate >= 0 && rate <= 4;
      const isForced = func === 'complete_fixed_by_door';
      if (!isProgress && !isDone && !isForced) return;
      if (!streams.has(id)) streams.set(id, { id, samples: [], done: null, forcedAt: null });
      const stream = streams.get(id);
      if (isProgress) {
        const fixerIds = Object.keys(fixers).map(Number).filter(uid);
        stream.samples.push({ time, value, rate, players: fixerIds.filter(player => players.has(player)),
          weights: fixerIds.map(player => [player, fixers[player]]),
          unknownFixer: fixerIds.some(player => !players.has(player)) });
      }
      if (isDone && stream.done === null) {
        const participants = [...value, ...(Array.isArray(fixers) ? fixers : [])];
        stream.done = { time, order: rate, players: [...new Set(participants.filter(player => players.has(player)))] };
      }
      if (isForced && stream.forcedAt === null) stream.forcedAt = time;
    },
    resolve(ciphers, markers, events, ownerByComponent) {
      const tracks = new Map([...ciphers].map(uid => [uid, { samples: [], doneAt: null, forcedAt: null }]));
      for (const stream of streams.values()) {
        const done = stream.done;
        const sameTime = done ? markers.filter(mark => Math.abs(mark.time - done.time) <= 0.15) : [];
        const sameOrder = sameTime.filter(mark => mark.order === done.order);
        const candidates = sameOrder.length ? sameOrder : sameTime.filter(mark => mark.order == null);
        stream.marker = candidates.length === 1 ? candidates[0] : null;
        const owner = ownerByComponent.get(stream.id);
        const knownTarget = ciphers.has(owner) ? owner : ciphers.has(stream.id) ? stream.id : null;
        const strong = stream.marker?.target ?? knownTarget;
        const related = new Set();
        if (strong == null) {
          for (const sample of stream.samples) {
            for (const player of sample.players) {
              const matches = new Set(nearby(sample.time, player).map(start => start.target));
              if (matches.size === 1) related.add(matches.values().next().value);
            }
          }
        }
        stream.target = strong ?? (related.size === 1 ? related.values().next().value : null);
      }
      const byTarget = new Map();
      for (const stream of streams.values()) {
        if (stream.target == null) continue;
        if (!byTarget.has(stream.target)) byTarget.set(stream.target, []);
        byTarget.get(stream.target).push(stream);
      }
      for (const [target, sources] of byTarget) {
        if (sources.length !== 1) continue;
        const { samples, forcedAt } = sources[0];
        const track = tracks.get(target);
        track.samples = samples.filter(sample => forcedAt == null || sample.time < forcedAt - 0.05 || sample.value < 100)
          .sort((a, b) => a.time - b.time);
        track.forcedAt = forcedAt;
      }
      for (const marker of markers) {
        const { target, time, players } = marker;
        events.push({ type: 'cipher', target, time, players });
        const track = tracks.get(target);
        if (track.doneAt == null) {
          track.doneAt = time;
          track.finishers = players;
        }
      }
      for (const { done, target, marker } of streams.values()) {
        if (!done || marker) continue;
        const track = tracks.get(target);
        if (track?.doneAt != null && Math.abs(track.doneAt - done.time) <= 0.15) continue;
        if (track && track.doneAt == null) {
          track.doneAt = done.time;
          track.finishers = done.players;
        }
        events.push({ type: 'cipher', time: done.time, target, players: done.players });
      }
      const cutoff = Math.min(Infinity, ...markers.filter(marker => marker.order === 0).map(marker => marker.time),
        ...[...streams.values()].filter(stream => stream.done?.order === 0).map(stream => stream.done.time));
      return { tracks, cutoff };
    },
  };
}

function replayResults(gameInfo, players) {
  const results = Array.isArray(gameInfo.all_player_result) ? gameInfo.all_player_result.filter(Boolean) : [];
  const accounts = new Map(Object.entries(gameInfo.genius_data).map(([account, entry]) => [entry?.uid, account]));
  const base = gameInfo.self_result?.base_info;
  const codes = new Map();
  for (const player of players.values()) {
    const account = accounts.get(player.uid);
    const camp = player.camp === 'hunter' ? 1 : 2;
    const sameRole = results.filter(result => result.utype === camp && result.pid === player.pid);
    const byAccount = account != null && sameRole.find(result => String(result.unique_id) === account);
    const byRole = sameRole.length === 1 && [...players.values()].filter(other =>
      other.camp === player.camp && other.pid === player.pid).length === 1 && sameRole[0];
    const code = (byAccount || byRole)?.res_type ?? (base?.uid === player.uid ? base.res_type : null);
    if (Number.isSafeInteger(code)) codes.set(player.uid, code);
  }
  return codes;
}

function replayComponentOwners(combatCore, hasEntity) {
  const ownerByComponent = new Map();
  const seen = new WeakSet();
  const pending = [combatCore];
  while (pending.length) {
    const node = pending.pop();
    if (!node || typeof node !== 'object' || seen.has(node)) continue;
    seen.add(node);
    if (hasEntity(node.entity_id)) {
      if (uid(node.shadow_instance_id)) ownerByComponent.set(node.shadow_instance_id, node.entity_id);
      for (const component of Object.values(node.components ?? {})) {
        if (uid(component?.shadow_instance_id)) ownerByComponent.set(component.shadow_instance_id, node.entity_id);
      }
    }
    for (const child of Object.values(node)) if (child && typeof child === 'object') pending.push(child);
  }
  return ownerByComponent;
}

function createMatchProgressRecorder() {
  const chair = Object.create(null);
  const doorStreams = new Map();
  const interactions = new Map();
  let doorsReady = Infinity;
  function read({ id, func, args }, time, players, doorIds, componentOwners) {
    if (!Array.isArray(args)) return;
    const [value, rate, flag, actor] = args;
    if (func === 'client_update_attack_normal' && players.get(value)?.camp === 'survivor'
        && Number.isFinite(rate) && rate >= 0 && Number.isFinite(flag) && flag >= 0 && flag <= 100) {
      (chair[value] ??= []).push([time, flag, rate]);
    } else if (func === 'door_set_can_open' && value === true) {
      doorsReady = Math.min(doorsReady, time);
    } else if (func === 'broadcast_all' && value?.opt === 1 && doorIds.has(value.door_uid)
        && players.get(value.uid)?.camp === 'survivor') {
      interactions.set(value.uid, { time, door: doorIds.get(value.door_uid) });
    } else if (func === 'client_update_process' && uid(id) && typeof flag === 'boolean'
        && Number.isFinite(value) && value >= 0 && value <= 100 && Number.isFinite(rate) && rate >= 0
        && (actor == null || players.get(actor)?.camp === 'survivor')) {
      if (!doorStreams.has(id)) doorStreams.set(id, { samples: [], doors: new Set() });
      const stream = doorStreams.get(id);
      stream.samples.push([time, value, rate, actor]);
      const knownDoor = doorIds.get(componentOwners.get(id));
      const hint = interactions.get(actor);
      if (knownDoor != null) stream.doors.add(knownDoor);
      else if (hint && Math.abs(time - hint.time) <= 0.15) stream.doors.add(hint.door);
    }
  }
  return {
    read,
    finish(events, decodingCutoff) {
      const doors = Object.create(null);
      for (const { samples, doors: matches } of doorStreams.values()) {
        if (matches.size !== 1) continue;
        (doors[[...matches][0]] ??= []).push(...samples);
      }
      for (const samples of [...Object.values(chair), ...Object.values(doors)]) samples.sort((a, b) => a[0] - b[0]);
      const ready = Math.min(doorsReady, decodingCutoff, ...Object.values(doors).map(samples => samples[0][0]),
        ...events.filter(e => e.type === 'gate').map(e => e.time));
      return { chair, doors, doorsReady: Number.isFinite(ready) ? ready : null };
    },
  };
}

function estimateDecoding(stats, tracks, cutoff, survivors) {
  let observed = false;
  const add = (delta, workers) => {
    if (delta <= 0 || !workers.some(([id]) => survivors.has(id))) return;
    const sum = workers.reduce((total, [, weight]) => total + (Number.isFinite(weight) && weight > 0 ? weight : 0), 0);
    observed = true;
    for (const [id, weight] of workers) {
      if (!survivors.has(id)) continue;
      const share = sum > 0 ? (Number.isFinite(weight) && weight > 0 ? weight / sum : 0) : 1 / workers.length;
      const row = stats.get(id);
      row.decode = (row.decode ?? 0) + delta * share;
    }
  };
  for (const track of tracks.values()) {
    let previous = 0;
    let workers = [];
    const cutoffAt = Math.min(cutoff, track.forcedAt ?? Infinity, track.doneAt ?? Infinity);
    for (const sample of track.samples) {
      if (sample.time > cutoffAt || (sample.value === 100 && sample.time >= (track.forcedAt ?? Infinity))) break;
      add(sample.value - previous, workers.length ? workers : sample.weights);
      previous = sample.value;
      workers = sample.weights;
    }
    if (track.doneAt != null && track.doneAt <= cutoff && track.doneAt < (track.forcedAt ?? Infinity)) {
      add(100 - previous, workers.length ? workers : (track.finishers ?? []).map(id => [id, 1]));
    }
    for (const sample of track.samples) delete sample.weights;
    delete track.finishers;
  }
  if (observed) for (const id of survivors) stats.get(id).decode ??= 0;
}

function createRescueRecorder() {
  const chairs = [];
  const active = new Map();

  function endChair(player, time) {
    const chair = active.get(player);
    if (!chair) return;
    chair.end = time;
    active.delete(player);
  }

  return {
    hang(player, number, time) {
      const chair = { player, number, time, seated: null, end: null, saved: false, attempts: new Map() };
      chairs.push(chair);
      active.set(player, chair);
    },
    seated(player, time) {
      const chair = active.get(player);
      // State 20 can restart when a rescuer lets go of the chair.
      if (chair) chair.seated ??= time;
    },
    endChair,
    down(rescuer) {
      for (const chair of active.values()) {
        const attempt = chair.attempts.get(rescuer);
        if (attempt) attempt.downed = true;
      }
    },
    interact(player, rescuer, opt, time) {
      const chair = active.get(player);
      if (!chair) return;
      if (rescuer != null) {
        if (!chair.attempts.has(rescuer)) chair.attempts.set(rescuer, { touches: 0, lastTouch: null });
        const attempt = chair.attempts.get(rescuer);
        if (opt === 4 && attempt.lastTouch !== time) {
          attempt.touches++;
          attempt.lastTouch = time;
          attempt.downed = false;
        }
      }
      if (opt === 3) {
        chair.saved = true;
        chair.winner = rescuer;
        endChair(player, time);
      }
    },
    finish(players) {
      for (const [player, chair] of active) {
        const end = players.get(player)?.end;
        if (Number.isFinite(end) && end >= (chair.seated ?? chair.time)) endChair(player, end);
      }
      return chairs.sort((a, b) => (a.seated ?? a.time) - (b.seated ?? b.time)).flatMap(chair => {
        const time = chair.seated ?? chair.time;
        const seconds = chair.end === null ? null : roundTime(Math.max(0, chair.end - time));
        const row = { time, player: chair.player, number: chair.number, seconds };
        if (!chair.attempts.size) return [row];
        return [...chair.attempts].map(([rescuer, attempt]) => {
          let result;
          if (rescuer === chair.winner) result = 'saved';
          else if (attempt.downed || (chair.end !== null && !chair.saved)) result = 'failed';
          else if (chair.winner != null) result = 'assist';
          return { ...row, rescuer, touches: attempt.touches, result };
        });
      });
    },
  };
}

function createReplayStats(gameInfo, players, ownerByComponent, sceneEntities) {
  const survivors = new Set([...players.values()].filter(player => player.camp === 'survivor').map(player => player.uid));
  const hunter = [...players.values()].find(player => player.camp === 'hunter').uid;
  const stats = new Map([...players.keys()].map(id => [id, survivors.has(id)
    ? { rescues: 0, heals: 0, palletHits: 0, flywheelUses: 0, palletDrops: 0, palletVaults: 0, windowVaults: 0, timesChaired: 0 }
    : { shocks: 0, windowVaults: 0, chairHangs: 0 }]));
  const hunterStats = stats.get(hunter);
  const results = replayResults(gameInfo, players);
  const selfUid = gameInfo.self_result?.base_info?.uid;
  const fixRate = gameInfo.self_result?.spec_info?.fix_rate;
  const counted = new Set();
  const lastInteraction = new Map();
  const health = new Map();
  const chases = new Map();
  let lastChaseTarget;
  const rescues = createRescueRecorder();
  const shockTimes = new Map();
  const entityTypes = new Map(sceneEntities.filter(entity => entity?.unit_type === 7 || entity?.unit_type === 8)
    .map(entity => [entity.uid, entity.unit_type]));
  const rpcVaults = new Map();
  const palletStateHits = [];
  const palletSmashes = [];
  const palletCollisions = [];
  const normalSwings = [];
  const normalHitTimes = [];
  const increment = (player, metric, target, time) => {
    const key = `${metric}:${player}:${target}:${time}`;
    if (counted.has(key)) return;
    counted.add(key);
    const row = stats.get(player);
    row[metric] = (row[metric] ?? 0) + 1;
  };
  const remaining = value => {
    if (Number.isInteger(value) && value >= 0 && value <= 4) {
      hunterStats.remaining = Math.min(hunterStats.remaining ?? 5, value);
    }
  };
  const dedupAction = (actor, metric, target, time, interval = 0.15) => {
    const key = `${metric}:${actor}:${target}`;
    if (Math.abs(time - (lastInteraction.get(key) ?? -Infinity)) <= interval) return false;
    lastInteraction.set(key, time);
    return true;
  };
  const countAction = (actor, metric, target, time, interval) => {
    if (!dedupAction(actor, metric, target, time, interval)) return;
    increment(actor, metric, target, time);
  };
  const countInteraction = (actor, metric, target, time) => {
    if (actor !== target && survivors.has(actor) && survivors.has(target)) countAction(actor, metric, target, time);
  };
  return {
    read(time, event) {
      const survivor = players.get(event.uid)?.camp === 'survivor';
      if (event.et === 202 && event.op === 0) {
        const { putdown_uid: attacker, panel_uid: pallet } = event.params ?? {};
        if (event.uid === hunter && event.state_id === 18 && survivors.has(attacker)) {
          palletStateHits.push({ time, attacker });
        }
        if (survivor && event.state_id === 38 && uid(pallet)) {
          palletSmashes.push({ time, attacker: event.uid });
          countAction(event.uid, 'palletDrops', pallet, time, 1);
        }
        if (stats.has(event.uid) && event.state_id === 6) countAction(event.uid, 'windowVaults', null, time);
        if (survivor && event.state_id === 39) countAction(event.uid, 'palletVaults', null, time);
        if (event.uid === hunter && event.state_id === 46 && dedupAction(hunter, 'normalAttacks', null, time)) {
          normalSwings.push(time);
        }
        if (survivor && event.state_id === 20) rescues.seated(event.uid, time);
        if (survivor && event.state_id === 60) {
          rescues.seated(event.uid, time);
          rescues.endChair(event.uid, time);
        }
      }
      if (event.et === 8900 && Array.isArray(event.lst)
        && event.lst.some(entry => entry?.opt === 'panel_hit' && entry.h === true)) palletCollisions.push(time);
      if (survivor && event.et === 42) results.set(event.uid, 5);
      if (survivor && event.et === 41 && [1, 6].includes(event.data?.res_type)) {
        results.set(event.uid, event.data.res_type);
        rescues.endChair(event.uid, time);
      }
      if (survivor && event.et === 79 && [0, 1, 2].includes(event.fear_state)) {
        if (event.fear_state === 2 && health.get(event.uid) !== 2) {
          increment(hunter, 'downs', event.uid, time);
          rescues.down(event.uid);
        }
        health.set(event.uid, event.fear_state);
      }
      if (survivor && event.et === 47 && event.key === 'sync_state' && event.chase_uid === hunter) {
        if (!chases.has(event.uid)) chases.set(event.uid, { seconds: 0, start: null, complete: false });
        const chase = chases.get(event.uid);
        if (event.flag === true) {
          if (chase.start === null) {
            hunterStats.targetSwitches ??= 0;
            if (lastChaseTarget != null && lastChaseTarget !== event.uid) hunterStats.targetSwitches++;
            lastChaseTarget = event.uid;
            chase.start = time;
          }
        } else if (event.flag === false && chase.start !== null) {
          chase.seconds += Math.max(0, time - chase.start);
          chase.start = null;
          chase.complete = true;
        }
      }

      const { func, args, channel, id, eid } = event.data ?? {};
      const arg = args?.[0];
      const owner = channel === 13 ? ownerByComponent.get(id) : eid;
      if (func === 'process_fix_compete' && Array.isArray(arg)) remaining(args[1]);
      if (func === 'handle_attack_event' && arg?.opt === 2 && players.get(arg.hit_uid)?.camp === 'survivor') {
        increment(hunter, 'hits', arg.hit_uid, time);
        if (arg.is_normal_attack === true) normalHitTimes.push(time);
        // 只有值 1 与受击者结算的 frighten_num 一致，值 3 是其他受击类型。
        if (arg.is_shock_hit === 1 && Math.abs(time - (shockTimes.get(arg.hit_uid) ?? -Infinity)) > 0.15) {
          shockTimes.set(arg.hit_uid, time);
          increment(hunter, 'shocks', arg.hit_uid, time);
        }
      }
      if (func === 'handle_panel_event' && arg?.opt === 3 && uid(arg.panel_uid ?? arg.wood_uid)) {
        increment(hunter, 'palletBreaks', arg.panel_uid ?? arg.wood_uid, time);
      }
      if (func === 'handle_panel_event' && arg?.opt === 2 && survivors.has(owner) && uid(arg.wood_uid)) {
        countAction(owner, 'palletDrops', arg.wood_uid, time, 1);
      }
      if (func === 'on_tag_add' && survivors.has(owner)
        && ['Player.ImmuneControl.Flywheel', 'Player.ImmuneDamage.Flywheel'].includes(arg)) {
        countAction(owner, 'flywheelUses', null, time, 1);
      }
      if (func === 'handle_span_check_event' && stats.has(owner)) {
        const entityType = entityTypes.get(arg?.wood_uid);
        const key = entityType === 7 ? 'windowVaults' : entityType === 8 && survivors.has(owner) ? 'palletVaults' : null;
        if (key && dedupAction(owner, 'rpc:' + key, arg.wood_uid, time)) {
          if (!rpcVaults.has(owner)) rpcVaults.set(owner, {});
          const row = rpcVaults.get(owner);
          row[key] = (row[key] ?? 0) + 1;
        }
      }
      if (func === 'broadcast_hang_param' && survivors.has(arg?.hang_uid)
        && dedupAction(hunter, 'chairHangs', arg.hang_uid, time, 0.5)) {
        increment(hunter, 'chairHangs', arg.hang_uid, time);
        increment(arg.hang_uid, 'timesChaired', hunter, time);
        rescues.hang(arg.hang_uid, stats.get(arg.hang_uid).timesChaired, time);
      }
      if (func === 'handle_rescure_event' && [3, 4].includes(arg?.opt) && survivors.has(arg.saved_uid)) {
        const rescuer = survivors.has(owner) && owner !== arg.saved_uid ? owner : null;
        if (arg.opt === 3) countInteraction(rescuer, 'rescues', arg.saved_uid, time);
        rescues.interact(arg.saved_uid, rescuer, arg.opt, time);
      }
      if (func === 'handle_cure_event' && arg?.opt === 3) {
        countInteraction(owner, 'heals', arg.cured_uid, time);
      }
      if (func === 'handle_cured_event' && arg?.opt === 6 && Array.isArray(arg.curer_uids)) {
        for (const actor of arg.curer_uids) countInteraction(actor, 'heals', owner, time);
      }
    },
    finish(tracks, cutoff) {
      estimateDecoding(stats, tracks, cutoff, survivors);
      // 翻越状态与交互广播可能同时出现。取两个来源中记录更完整的一组。
      for (const [owner, counts] of rpcVaults) {
        const row = stats.get(owner);
        for (const [key, count] of Object.entries(counts)) row[key] = Math.max(row[key], count);
      }
      const settlement = gameInfo.self_result?.battle_result_extra_info;
      if (selfUid === hunter && Number.isSafeInteger(settlement?.attack_count) && Number.isSafeInteger(settlement?.attack_hit)
        && settlement.attack_count >= settlement.attack_hit && settlement.attack_hit >= 0) {
        hunterStats.normalAttacks = settlement.attack_count;
        hunterStats.normalHits = settlement.attack_hit;
        hunterStats.normalMisses = hunterStats.normalAttacks - hunterStats.normalHits;
      } else if (normalSwings.length) {
        normalSwings.sort((a, b) => a - b);
        normalHitTimes.sort((a, b) => a - b);
        hunterStats.normalAttacks = normalSwings.length;
        const hitSwings = new Set();
        let swingIndex = -1;
        // A single swing can report a hit for several survivors (e.g. shared damage).
        // A hit with no nearby swing makes the miss count unreliable.
        const allHitsMatched = normalHitTimes.every(time => {
          while (normalSwings[swingIndex + 1] <= time) swingIndex++;
          if (swingIndex < 0 || time - normalSwings[swingIndex] > 2) return false;
          hitSwings.add(swingIndex);
          return true;
        });
        if (allHitsMatched) {
          hunterStats.normalHits = hitSwings.size;
          hunterStats.normalMisses = normalSwings.length - hitSwings.size;
        }
      }
      if (survivors.has(selfUid) && Number.isFinite(fixRate) && fixRate > 0) stats.get(selfUid).decode = fixRate;
      // 监管者被板砸的状态直接带下板者。缺少该状态时，命中判定只归给同期唯一的砸板者。
      const confirmedPalletHits = [...palletStateHits];
      for (const time of palletCollisions) {
        if (palletStateHits.some(hit => Math.abs(hit.time - time) <= 0.15)) continue;
        const candidates = new Set(palletSmashes.filter(smash => Math.abs(smash.time - time) <= 0.15)
          .map(smash => smash.attacker));
        if (candidates.size === 1) confirmedPalletHits.push({ time, attacker: candidates.values().next().value });
      }
      const lastPalletHit = new Map();
      for (const { time, attacker } of confirmedPalletHits.sort((a, b) => a.time - b.time)) {
        if (time - (lastPalletHit.get(attacker) ?? -Infinity) <= 0.2) continue;
        lastPalletHit.set(attacker, time);
        increment(attacker, 'palletHits', hunter, time);
      }
      for (const [id, chase] of chases) {
        if (chase.complete) stats.get(id).chase = chase.seconds;
      }
      return stats;
    },
    resultFor: id => results.get(id),
    rescueRows: () => rescues.finish(players),
    remaining,
  };
}

export async function parseReplay(files, maps, {
  roleIds = {}, itemProfiles = {}, roleModuleUrl = './replay-roles.js', progress = () => {}, cancelled = () => false,
} = {}) {
  const { game, total, frames } = collectReplayFiles(files);
  const { createRoleMovementReader, createRoleObjectRecorder, readRoleChairTransfer } = await import(roleModuleUrl);
  const gameInfo = await readFile(game);
  if (!gameInfo?.genius_data || typeof gameInfo.genius_data !== 'object') throw new ReplayError('invalid', { file: game.name });
  const meta = await readFile(total);
  if (!meta || typeof meta !== 'object') throw new ReplayError('invalid', { file: total.name });
  if (differentMatch(gameInfo.room_guuid, meta.room_guuid)) throw new ReplayError('mixed', { file: game.name });
  if (meta.version !== 1) {
    throw new ReplayError('version', { version: typeof meta.version === 'number' ? meta.version : '?' });
  }
  const t0 = meta.begin_battle_time_client, origin = meta.first_happen_time;
  const markers = meta.markers ?? [];
  if (!Number.isFinite(t0) || !isTime(origin - t0) || !Array.isArray(markers) || markers.length > 1000) {
    throw new ReplayError('invalid', { file: total.name });
  }
  for (const [index, span] of Object.entries(meta.video_frame ?? {})) {
    const i = Number(index);
    const emptyTail = span && span.t1 == null && span.t2 == null;
    if (!Number.isInteger(i) || i < 0 || i >= limit.segments || !span || (!emptyTail
        && (!Number.isFinite(span.t1) || !Number.isFinite(span.t2)
          || !isTime(span.t1 - t0) || !isTime(span.t2 - t0) || span.t2 < span.t1))) {
      throw new ReplayError('invalid', { file: total.name });
    }
    if (i >= frames.length) throw new ReplayError('missing', { file: snapshotName(i) });
  }

  let map, players, ciphers, entities, calibration, hasZoneSelection, count = 0, duration = 0;
  let cameraEnd = Infinity, rotationEnd = Infinity, matchStats, ownerByComponent;
  const events = [];
  const gateEvents = [];
  const doorIdByUid = new Map();
  const chairPositions = new Map();
  const realChairByUid = new Map();
  const carriedBy = new Map();
  const cipherRecorder = createCipherRecorder();
  const progressRecorder = createMatchProgressRecorder();
  const roleObjects = createRoleObjectRecorder(uid, position, itemProfiles);
  const readRoleMovement = createRoleMovementReader(
    uid, position, who => players.get(who)?.points.at(-1)?.pos,
    component => ownerByComponent?.get(component), who => players.get(who)?.camp === 'hunter',
    who => players.get(who)?.camp === 'hunter' && players.get(who)?.pid === 2,
  );
  function recordMovement(time, who, pos, priority, direction, options) {
    const mover = players.get(who);
    if (!mover) return;
    if (position(pos)) mover.points.push({ time, pos, priority, keep: options?.keep, gap: options?.gap });
    if (position(direction)) mover.directions.push({ time, direction });
  }
  const cipherMarkers = [];
  let cipherUids;
  const talentByUid = new Map(Object.values(gameInfo.genius_data).filter(p => uid(p?.uid)).map(p => [p.uid, p]));
  for (let index = 0; index < frames.length; index++) {
    if (cancelled()) throw new ReplayError('cancelled');
    const file = frames[index], segment = await readFile(file);
    if (!Array.isArray(segment?.data)) throw new ReplayError('invalid', { file: file.name });
    if (index === 0) {
      const first = segment.data[0]?.snap_shot?.event_data;
      if (!first?.entities || !Number.isInteger(first.scene_id)) throw new ReplayError('invalid', { file: file.name });
      map = maps.find(profile => profile.sceneId === first.scene_id);
      if (!map) throw new ReplayError('map', { scene: first.scene_id });
      if (differentMatch(first.guuid, meta.room_guuid)
          || (meta.zone_select_info?.scene_id != null && meta.zone_select_info.scene_id !== first.scene_id)) {
        throw new ReplayError('mixed', { file: file.name });
      }
      hasZoneSelection = typeof first.has_select_zone_stage === 'boolean' ? first.has_select_zone_stage : !!meta.zone_select_info;
      // Photo-world copies point to their real-world counterpart via out_photo_uid.
      // Survivor puppets share the player unit type, but do not belong to the roster.
      entities = Object.values(first.entities).filter(e => uid(e?.uid) && position(e.pos)
        && !(uid(e.out_photo_uid) && e.out_photo_uid > 0) && e.is_civilian_puppet !== true);
      const sceneEntities = [...Object.values(first.entities), ...Object.values(first.entities_in_scene ?? {})];
      for (const e of sceneEntities) {
        if (e?.unit_type === 4 && uid(e.uid) && position(e.pos)) {
          chairPositions.set(e.uid, e.pos);
          if (uid(e.out_photo_uid) && e.out_photo_uid > 0) realChairByUid.set(e.uid, e.out_photo_uid);
        }
        if (e?.unit_type !== 6 || !uid(e.uid)) continue;
        const doorId = String(e.door_idx);
        if (map.doors.some(door => door.game_id === doorId)) doorIdByUid.set(e.uid, doorId);
      }
      const zonePlayers = Array.isArray(meta.zone_select_info?.player_info) ? meta.zone_select_info.player_info : [];
      players = new Map(entities.filter(e => e.unit_type === 1 || e.unit_type === 2).map(e => {
        const info = talentByUid.get(e.uid);
        const pid = Number.isSafeInteger(e.pid) ? e.pid : null;
        const talents = Object.values(info?.show_genius_dict ?? {}).flatMap(branch => Array.isArray(branch)
          ? branch.filter(pair => Array.isArray(pair) && Number.isSafeInteger(pair[0]) && Number.isSafeInteger(pair[1]))
            .map(([id, level]) => [id, level]) : []);
        // Older recordings omit unit_type from the zone selection records.
        const matches = pid == null ? [] : zonePlayers.filter(p =>
          p?.role_id === pid && (p.unit_type == null || p.unit_type === e.unit_type));
        const camp = e.unit_type === 1 ? 'hunter' : 'survivor';
        return [e.uid, { uid: e.uid, pid, role: roleIds[camp]?.[pid] ?? null, camp,
          name: typeof e.player_name === 'string' ? e.player_name.slice(0, 64) : '',
          zone: matches.length === 1 && Number.isSafeInteger(matches[0].zone_id) ? matches[0].zone_id : null,
          talents, points: [{ time: 0, pos: e.pos, priority: 0 }], directions: [], attachments: [], end: null }];
      }));
      const hunterCount = [...players.values()].filter(player => player.camp === 'hunter').length;
      if (hunterCount !== 1 || players.size === hunterCount) throw new ReplayError('roster');
      roleObjects.readInitialEntities(sceneEntities, entities.find(e => e.unit_type === 1).uid);
      ciphers = entities.filter(e => e.unit_type === 3);
      cipherUids = new Set(ciphers.map(cipher => cipher.uid));
      ownerByComponent = replayComponentOwners(first.combat_core_info, id => players.has(id) || cipherUids.has(id) || doorIdByUid.has(id));
      matchStats = createReplayStats(gameInfo, players, ownerByComponent, sceneEntities);
      calibration = matchCipherGroup(ciphers, map);
    }
    const span = meta.video_frame?.[index];
    if (span?.t2 > 0) duration = Math.max(duration, span.t2 - t0);
    for (const frame of segment.data) {
      if (!frame || !Array.isArray(frame.battle_event)) throw new ReplayError('invalid', { file: file.name });
      const snapshot = frame.snap_shot?.event_data;
      if (differentMatch(snapshot?.guuid, meta.room_guuid)
          || (snapshot?.scene_id != null && snapshot.scene_id !== map.sceneId)) {
        throw new ReplayError('mixed', { file: file.name });
      }
      for (const entry of frame.battle_event) {
        if (++count > limit.events) throw new ReplayError('limit');
        if (!Array.isArray(entry) || !entry[1] || !isTime(entry[0] - t0)) throw new ReplayError('invalid', { file: file.name });
        const [stamp, event] = entry;
        if (span && (span.t2 <= 0 || stamp < span.t1 - 1 || stamp > span.t2 + 1)) throw new ReplayError('mixed', { file: file.name });
        const time = roundTime(stamp - t0);
        matchStats.read(time, event);
        duration = Math.max(duration, time);
        if (stamp >= origin) {
          if (event.et === 8 && event.opt === 'camera_rot_end') cameraEnd = Math.min(cameraEnd, time);
          if (event.et === 10150 && event.key === 'rot_end') rotationEnd = Math.min(rotationEnd, time);
        }
        const { func, args } = event.data ?? {}, arg = args?.[0];
        if (func) progressRecorder.read(event.data, time, players, doorIdByUid, ownerByComponent);
        let who, pos, priority, direction;
        if (func === 'handle_joystick_move_self_event' || func === 'handle_joystick_move_all_event') {
          who = arg?.uid; pos = arg?.pos; priority = 1; direction = arg?.dir;
        } else if (event.key === 'sync_position_and_direction') {
          who = event.uid; pos = event.sync_position ? event.position : null; priority = 2;
          direction = event.direction ?? event.dir;
        } else if (event.et === 109 || event.et === 201) {
          who = event.uid; direction = event.dir;
        }
        readRoleMovement(event, time, recordMovement);
        if (who !== undefined) recordMovement(time, who, pos, priority, direction);
        if (func === 'handle_attack_event' && players.has(arg?.hit_uid)) events.push({ time, type: 'hit', players: [arg.hit_uid] });
        if (func === 'broadcast_hang_param' && players.has(arg?.hang_uid)) {
          players.get(arg.hang_uid).hangTime = time;
          events.push({ time, type: 'chair', players: [arg.hang_uid] });
        }
        recordPositionAttachment(event, time, players, carriedBy, chairPositions);
        const transfer = readRoleChairTransfer(event);
        if (transfer && chairPositions.has(transfer.source)) {
          const rider = players.get(transfer.survivor);
          if (rider?.camp === 'survivor') {
            rider.attachments.push({ time, kind: 'chair', source: transfer.source, target: transfer.target });
          }
        }
        roleObjects.read(event, time);
        if (func === 'handle_rescure_event' && arg?.opt === 3 && players.has(arg.saved_uid)) {
          players.get(arg.saved_uid).attachments.push({ time, kind: 'releaseChair' });
          events.push({ time, type: 'rescue', players: [arg.saved_uid] });
        }
        if (func === 'on_open_door_success' && args?.[1] === true && players.has(arg)) {
          gateEvents.push({ time, type: 'gate', players: [arg] });
        }
        // State 60 begins the chair launch. Some recordings also report the final result later.
        if ((event.et === 202 && event.op === 0 && event.state_id === 60)
          || (event.et === 41 && event.data?.res_type === 1)) {
          const player = players.get(event.uid);
          if (player?.camp === 'survivor') player.end = Math.min(time, player.end ?? Infinity);
        }
        cipherRecorder.read(time, event.data, cipherUids, players);
      }
    }
    progress(index + 1, frames.length);
    if (index < frames.length - 1) await new Promise(resolve => setTimeout(resolve, 0));
  }
  if (!count || [...players.values()].some(player => player.points.length < 2)) throw new ReplayError('empty');
  for (const marker of markers) {
    if (!marker || !Number.isFinite(marker.time) || marker.time < 0) throw new ReplayError('invalid', { file: total.name });
    const time = roundTime(marker.time + origin - t0), extra = marker.extra ?? {};
    if (!isTime(time)) throw new ReplayError('invalid', { file: total.name });
    duration = Math.max(duration, time);
    if (marker.type === 'cipher_done' && cipherUids.has(extra.uid)) {
      matchStats.remaining(extra.generator_num);
      cipherMarkers.push({ time, target: extra.uid, order: extra.generator_num,
        players: Array.isArray(extra.fixers) ? extra.fixers.filter(id => players.has(id)) : [] });
    } else if (marker.type === 'gate_open') {
      events.push({ time, type: 'gate', target: uid(extra.door_uid) ? extra.door_uid : null,
        players: players.has(extra.opener_uid) ? [extra.opener_uid] : [] });
    } else if (marker.type === 'eliminate' && players.has(extra.uid)) {
      const player = players.get(extra.uid);
      player.end = Math.min(time, player.end ?? Infinity);
    }
  }
  for (const { uid, end } of players.values()) {
    if (end !== null) events.push({ time: end, type: 'eliminate', players: [uid] });
  }
  const { tracks: cipherTracks, cutoff: decodingCutoff } = cipherRecorder.resolve(cipherUids, cipherMarkers, events, ownerByComponent);
  for (const event of gateEvents) {
    if (!events.some(other => other.type === 'gate' && Math.abs(other.time - event.time) < 1
      && other.players[0] === event.players[0])) events.push(event);
  }
  events.sort((a, b) => a.time - b.time);
  const { toMap, group, rms, targets } = calibration;
  const toPixels = pos => toMap(pos).map((coord, axis) => coord * map.size[axis]);
  const spawnGroup = hasZoneSelection ? null : identifySpawnGroup([...players.values()], map.spawnGroups, toPixels);
  const tracks = new Map([...players.values()].map(player => [player.uid, normalizeTrack(player.points, toMap)]));
  const chairAnchors = new Map([...chairPositions].map(([uid, pos]) => [uid, [...toMap(pos), pos[1]]]));
  const stats = matchStats.finish(cipherTracks, decodingCutoff);
  const roster = [...players.values()].map(({ points, directions, attachments, hangTime, ...player }) => {
    const { track, chairVisibility } = applyPositionAttachments(
      tracks.get(player.uid), attachments, tracks, chairAnchors, duration);
    const appearance = roleObjects.appearanceFor(player.uid);
    return { ...player, track, headings: normalizeDirections(directions, toMap, map.size),
      result: matchStats.resultFor(player.uid), stats: stats.get(player.uid),
      ...(appearance?.length ? { appearance } : {}),
      chairVisibility: chairVisibility.map(([start, end, chair]) =>
      [start, end, realChairByUid.get(chair) ?? chair]) };
  });
  const relative = ([x, y]) => [x / map.size[0], y / map.size[1]];
  const doors = map.doors.map(({ game_id, name, location, location_lock }) =>
    ({ game_id, name, xy: relative(location), lockXY: relative(location_lock ?? location) }));
  const staticPoints = entities.filter(e => [4, 5, 6].includes(e.unit_type))
    .map(e => ({ uid: e.uid, type: e.unit_type === 4 ? 'chair' : e.unit_type === 5 ? 'box' : 'gate',
      xy: toMap(e.pos), height: e.pos[1], basement: e.pos[1] < -20 }));
  for (const event of events) {
    if (event.type !== 'gate') continue;
    const doorId = doorIdByUid.get(event.target);
    if (doorId != null) {
      event.doorId = doorId;
      continue;
    }
    const entity = staticPoints.find(point => point.type === 'gate' && point.uid === event.target);
    const opener = roster.find(player => player.uid === event.players[0]);
    // A door's RPC UID is not always the UID of an entity in the first snapshot.
    const nearestTrackPoint = opener?.track.reduce((nearest, point) =>
      !nearest || Math.abs(point[0] - event.time) < Math.abs(nearest[0] - event.time) ? point : nearest, null);
    const xy = entity?.xy ?? (nearestTrackPoint && Math.abs(nearestTrackPoint[0] - event.time) < 2
      ? nearestTrackPoint.slice(1, 3) : null);
    const distances = xy ? doors.map(door => ({
      id: door.game_id,
      d: Math.min(...[door.xy, door.lockXY].map(([x, y]) => Math.hypot(x - xy[0], y - xy[1]))),
    }))
      .sort((a, b) => a.d - b.d) : [];
    if (distances[0]?.d < 0.05 && (distances[1]?.d ?? Infinity) - distances[0].d > 0.03) event.doorId = distances[0].id;
  }
  const dungeons = entities.filter(e => e.unit_type === 10);
  const dungeon = dungeons.length === 1 ? toPixels(dungeons[0].pos) : null;
  const playbackStart = [cameraEnd, rotationEnd].find(time => time < roundTime(duration)) ?? 0;
  return {
    version: 1, mapId: map.id, group, rms, duration: roundTime(duration), playbackStart,
    matchType: Number.isSafeInteger(meta.match_type) ? meta.match_type : null,
    players: roster, rescues: matchStats.rescueRows(),
    ciphers: ciphers.map((c, i) => ({ uid: c.uid, id: targets[i].id, name: targets[i].name,
      xy: targets[i].location.map((coord, axis) => coord / map.size[axis]), height: c.pos[1], ...cipherTracks.get(c.uid) })),
    staticPoints, doors, events, hasZoneSelection, roleObjects: roleObjects.toMap(toMap, map),
    matchProgress: progressRecorder.finish(events, decodingCutoff),
    cueTracks: roleObjects.cueTracks(),
    layouts: { ...identifyLayouts(staticPoints, map, dungeon), spawnGroup },
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async ({ data: { files, map, roleIds, itemProfiles, roleModuleUrl } }) => {
    try {
      const replay = await parseReplay(files, map, {
        roleIds, itemProfiles, roleModuleUrl, progress: (done, total) => self.postMessage({ done, total }),
      });
      self.postMessage({ replay });
    } catch (error) {
      self.postMessage({ error: { code: error.code ?? 'invalid', params: error.params ?? { file: '' } } });
    }
  };
}
