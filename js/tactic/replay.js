import { formatTimelineTime } from '../core/anim.js';
import { showToast, tacMapWrap, tacticView } from '../core/dom.js';
import { bindPortraitScrollbar, bindSettingsRowScrollbars } from '../core/horizontal-scrollbar.js';
import { translate } from '../core/i18n.js';
import { tacBoard, tacDisplay, tacSave } from '../core/persist.js';
import { S } from '../core/state.js';
import { TAC_ITEM_TYPES } from '../data/items.js';
import { COMMON_ICON_URL } from '../data/items_common.js';
import { MAPS_DATA } from '../data/maps.js';
import { TAC_ROLES } from '../data/roles.js';
import { TAC_DISPLAY_DEFAULT, TAC_MANAGE_DEFAULT, TAC_SVG_NS } from '../data/tactic-data.js';
import { switchMap } from '../shell.js';
import { hideTacFixedSpawns, positionDoorProgressLabels, renderTacCiphers, syncTacCipherCard, tacCipherIconFor, tacCipherPctOf, tacCipherSetProgress, tacLayer } from './board.js';
import { mapFloorForHeight, mapFloorView, showsMapFloor } from './map-floors.js';
import { replayItemProfiles as itemProfiles, replayMapProfiles, replayRoleIds as roleIds } from './replay-profiles.js';
import { bindReplayTalentTree, closeReplayTalentTree, openReplayTalentTree } from './replay-talents.js';
import { tacCrossSvg, tacItemMetersToPercent } from './roles-items.js';
import { tacUndoStack } from './selection.js';

const $ = id => document.getElementById('tacReplay' + id);
const tr = (key, params) => translate('ui.replay.' + key, params);
const usable = xy => xy.every(v => Number.isFinite(v) && v >= 0 && v <= 1);
const demoNumbers = Array.from({ length: 9 }, (_, index) => String(index + 1).padStart(2, '0'));

let session = null;
let job = null;
let active = false;
let selectedPanel = 'import';
let time = 0;
let frame = 0;
let previousTick = 0;
let selected = new Set();
let layer;
let rosterNodes = [];
let markerNodes = [];
let roleObjectNodes = [];
let cueTrackNodes = [];
let eventNodes = [];
let cipherRows = [];
let matchProgressRows = null;
let pending = null;
let importMode = 'folder';
let importFolderName = '';
const importFiles = { folder: new Map(), files: new Map(), zip: new Map(), rar: new Map() };
const importArchives = { zip: null, rar: null };
let importListOpen = true;

function replayAssetUrl(path) {
  const assets = document.getElementById('pil-assets');
  const entry = assets ? JSON.parse(assets.textContent)[path] : './' + path;
  const url = new URL(entry || './' + path, document.baseURI);
  if (url.origin !== location.origin) throw new Error('Replay assets must be same origin');
  return url.href;
}

const roleModulePath = 'js/tactic/replay-roles.js';

async function parseLocally(files, map, task) {
  const { parseReplay } = await import('./replay-data.js');
  return parseReplay(files, map, {
    roleIds,
    itemProfiles,
    roleModuleUrl: replayAssetUrl(roleModulePath),
    cancelled: () => task.cancelled,
    progress: (done, total) => progress(task, done, total),
  });
}

function parseWithWorker(files, map, task) {
  return new Promise((resolve, reject) => {
    let worker, startupTimeout;
    const finish = (callback, value) => {
      clearTimeout(startupTimeout);
      worker?.terminate();
      task.stop = null;
      callback(value);
    };
    try {
      worker = new Worker(replayAssetUrl('js/tactic/replay-data.js'), { type: 'module' });
      task.stop = () => finish(reject, { code: 'cancelled' });
      worker.onerror = event => { event.preventDefault(); finish(reject, { fallback: true }); };
      worker.onmessageerror = () => finish(reject, { fallback: true });
      worker.onmessage = ({ data }) => {
        clearTimeout(startupTimeout);
        if (data.error) finish(reject, data.error);
        else if (data.replay) finish(resolve, data.replay);
        else progress(task, data.done, data.total);
      };
      startupTimeout = setTimeout(() => finish(reject, { fallback: true }), 15000);
      // Workers do not inherit the page import map for fingerprinted assets.
      worker.postMessage({ files, map, roleIds, itemProfiles, roleModuleUrl: replayAssetUrl(roleModulePath) });
    } catch {
      finish(reject, { fallback: true });
    }
  });
}

function progress(task, done, total) {
  if (job === task) $('Status').textContent = tr('status.progress', { done, total });
}

const SNAPSHOT_NAME = /^battle_frames_snapshot_(\d+)\.txt$/;
const IMPORT_ORDER = name => name === 'game_info.txt' ? 0 : name === 'total_info.txt' ? 1 : 2;
const importSnapshots = fileMap => new Set([...fileMap.keys()]
  .map(name => SNAPSHOT_NAME.exec(name)).filter(Boolean).map(match => Number(match[1])));
const importMissing = fileMap => {
  const missing = [];
  if (!fileMap.has('game_info.txt')) missing.push('game_info.txt');
  if (!fileMap.has('total_info.txt')) missing.push('total_info.txt');
  const indices = importSnapshots(fileMap);
  if (!indices.size) {
    missing.push('battle_frames_snapshot_*.txt');
  } else {
    const last = Math.max(...indices);
    for (let i = 0; i <= last; i++) {
      if (!indices.has(i)) { missing.push(`battle_frames_snapshot_${i}.txt`); break; }
    }
  }
  return missing;
};
const importComplete = fileMap => importMissing(fileMap).length === 0;
const importOrdered = fileMap => [...fileMap.values()]
  .sort((a, b) => IMPORT_ORDER(a.name) - IMPORT_ORDER(b.name)
    || a.name.localeCompare(b.name, undefined, { numeric: true }));

function renderImportList(files) {
  const list = $('FileList');
  if (!files.size) {
    list.replaceChildren();
    return;
  }
  list.replaceChildren(...importOrdered(files).map(file => {
    const item = document.createElement('li');
    item.className = 'tac-replay-file';
    const name = document.createElement('span');
    name.className = 'tac-replay-file-name';
    name.textContent = file.name;
    name.title = file.name;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'tac-buff-del tac-replay-file-del';
    remove.dataset.file = file.name;
    remove.title = tr('import.files.remove');
    remove.setAttribute('aria-label', `${tr('import.files.remove')} ${file.name}`);
    remove.textContent = '×';
    item.append(name, remove);
    return item;
  }));
}

function syncImport() {
  const busy = !!job;
  const files = importFiles[importMode];
  const missing = files.size ? importMissing(files) : [];
  $('Start').disabled = busy || files.size === 0 || missing.length > 0;
  $('Pick').disabled = busy;
  $('Folder').disabled = busy;
  $('Files').disabled = busy;
  $('Zip').disabled = busy;
  $('Rar').disabled = busy;
  $('Demo').disabled = busy;
  $('TryDemo').disabled = busy;
  $('Demos').disabled = busy;
  $('Start').textContent = tr(busy ? 'import.running' : 'import.start');
  $('Cancel').hidden = !busy;
  const hasFiles = Object.values(importFiles).some(files => files.size > 0) || Object.values(importArchives).some(Boolean);
  $('Close').disabled = !session && !pending && !busy && !hasFiles;
  const archive = importArchives[importMode];
  const archiveMode = Object.hasOwn(importArchives, importMode);
  const pickKey = importMode === 'folder' ? 'import.folder.add'
    : archiveMode ? 'import.archive.pick' : 'import.files.pick';
  $('Pick').textContent = tr(pickKey);
  $('Pick').dataset.i18n = 'ui.replay.' + pickKey;
  document.querySelectorAll('.side-btn[data-mode]').forEach(button => {
    const active = button.dataset.mode === importMode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const summary = archive ? tr('import.archive.selected', { name: archive.name, count: files.size })
    : files.size ? tr(importMode === 'folder' ? 'import.folder.selected' : 'import.files.selected',
      { folder: importFolderName, count: files.size })
    : pending?.demo ? pending.folder
      : tr(archiveMode ? 'import.archive.empty' : 'import.files.empty');
  $('Selection').textContent = summary;
  const fileCheck = $('FileCheck');
  const showFileCheck = !busy && files.size > 0;
  fileCheck.hidden = !showFileCheck;
  fileCheck.classList.toggle('is-missing', missing.length > 0);
  fileCheck.textContent = showFileCheck
    ? (missing.length ? tr('import.summary.missing', { files: missing.join('、') }) : tr('import.summary.ready'))
    : '';
  renderImportList(files);
  $('FileHead').hidden = !files.size;
  $('FileWrap').hidden = !files.size || !importListOpen;
  $('ListToggle').textContent = tr('import.list', { value: importListOpen ? '▾' : '▸' });
  $('ListToggle').setAttribute('aria-expanded', String(importListOpen));
}

async function runImport(readReplay, demo = null) {
  cancelImport();
  pause();
  const task = { cancelled: false, stop: null };
  job = task;
  syncImport();
  $('Status').textContent = demo ? tr('import.demoLoading', { number: demo.number }) : tr('status.reading');
  try {
    const result = await readReplay(task);
    if (job !== task) return;
    installSession(result);
    hideTacFixedSpawns(result.mapId);
    if (demo) {
      pending = { demo: demo.number, folder: demo.fileName };
    }
    $('Status').textContent = '';
    if (active && tacticView.classList.contains('active')) goToReplayMap();
  } catch (error) {
    if (job === task) {
      const message = demo ? tr('error.invalid', { file: demo.fileName })
        : tr('error.' + (error.code || 'invalid'), error.params || { file: '' });
      $('Status').textContent = message;
      if (active && tacticView.classList.contains('active')) showToast(message);
    }
  } finally {
    if (job === task) {
      job = null;
      syncImport();
    }
  }
}

function readReplayArchive(file, format, wanted, task) {
  return new Promise((resolve, reject) => {
    const invalid = { code: 'archiveInvalid', params: { file: file.name } };
    const worker = new Worker(replayAssetUrl('js/tactic/replay-archive-worker.js'), { type: 'module' });
    const timeout = setTimeout(() => finish(reject, invalid), 60000);
    function finish(callback, result) {
      clearTimeout(timeout);
      worker.terminate();
      task.stop = null;
      callback(result);
    }
    task.stop = () => finish(reject, { code: 'cancelled' });
    worker.onerror = event => {
      event.preventDefault();
      finish(reject, invalid);
    };
    worker.onmessageerror = () => finish(reject, invalid);
    worker.onmessage = ({ data }) => {
      if (data.entries) finish(resolve, data.entries);
      else finish(reject, { ...invalid, code: data.code });
    };
    try {
      worker.postMessage({
        file, format, wanted,
        runtimeUrl: replayAssetUrl('js/vendor/libarchive/libarchive.js'),
        binaryUrl: replayAssetUrl('js/vendor/libarchive/libarchive-binary.js'),
      });
    } catch {
      finish(reject, invalid);
    }
  });
}

async function selectReplayArchive(mode, file) {
  cancelImport();
  pending = null;
  importMode = mode;
  importArchives[mode] = null;
  importFiles[mode].clear();
  const task = { cancelled: false, stop: null };
  job = task;
  syncImport();
  $('Status').textContent = tr('import.archive.reading');
  try {
    const entries = await readReplayArchive(file, mode, null, task);
    if (job !== task) return;
    importArchives[mode] = file;
    importFiles[mode] = new Map(entries.map(entry => [entry.name, entry]));
    importListOpen = true;
    $('Status').textContent = '';
  } catch (error) {
    if (job === task) $('Status').textContent = tr('error.' + (error.code || 'archiveInvalid'), { file: file.name });
  } finally {
    if (job === task) {
      job = null;
      syncImport();
    }
  }
}

function importReplay(files, archive, mode) {
  return runImport(async task => {
    if (archive) files = await readReplayArchive(archive, mode, files.map(file => file.name), task);
    const map = replayMapProfiles();
    try {
      return await parseWithWorker(files, map, task);
    } catch (error) {
      if (!error.fallback || task.cancelled) throw error;
      return parseLocally(files, map, task);
    }
  });
}

function importDemo(number) {
  const fileName = `replay_${number}.json`;
  const path = 'replay_reference/' + fileName;
  return runImport(async task => {
    const controller = new AbortController();
    task.stop = () => controller.abort();
    const response = await fetch(replayAssetUrl(path), { signal: controller.signal });
    if (!response.ok) throw new Error('Demo replay request failed');
    const replay = await response.json();
    const map = MAPS_DATA[replay?.mapId];
    if (replay?.version !== 1 || !map || !replay.layouts || !Number.isFinite(replay.duration)
      || !Number.isFinite(replay.playbackStart) || !['players', 'ciphers', 'doors', 'events', 'roleObjects', 'staticPoints']
        .every(key => Array.isArray(replay[key]))) throw new Error('Invalid demo replay');
    const ciphers = new Map(map.ciphers.map(cipher => [cipher.id, cipher.name]));
    const doors = new Map(map.escapeDoors.map(door => [door.game_id, door.name]));
    replay.ciphers.forEach(cipher => { cipher.name = ciphers.get(cipher.id) ?? tr('cipher.unknownPoint'); });
    replay.doors.forEach(door => { door.name = doors.get(door.game_id) ?? ''; });
    return replay;
  }, { number, fileName, path });
}

function cancelImport() {
  if (!job) return;
  const task = job;
  job = null;
  task.cancelled = true;
  task.stop?.();
  $('Status').textContent = tr('status.cancelled');
  syncImport();
}

function clock(value) {
  const centiseconds = Math.round(value * 100);
  return Math.floor(centiseconds / 6000) + ':' + String(Math.floor(centiseconds / 100) % 60).padStart(2, '0')
    + '.' + String(centiseconds % 100).padStart(2, '0');
}

function elapsedTime(replay, at) {
  return Math.round((at - replay.playbackStart) * 1000) / 1000;
}

const interpolatedRoleObjects = new Set([
  'cueBall', 'swarmOfInsects', 'sculpture', 'sculptureOfNobility', 'freezingFog', 'projectionLanternLivingImage', 'chainHook',
]);

function floorIndex(points, target, timestamp = point => point[0]) {
  let lo = 0, hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (timestamp(points[mid]) <= target) lo = mid + 1;
    else hi = mid;
  }
  return Math.max(0, lo - 1);
}

function positionAt(player, at) {
  if (player.end !== null && at >= player.end) return null;
  const i = floorIndex(player.track, at);
  const [t, x, y] = player.track[i], next = player.track[i + 1];
  if (!next || next[3] || next[0] <= t) return [x, y];
  const f = Math.max(0, (at - t) / (next[0] - t));
  return [x + (next[1] - x) * f, y + (next[2] - y) * f];
}

function interpolateHeight(height, next, amount) {
  return Number.isFinite(height) && Number.isFinite(next)
    ? height + Math.max(0, Math.min(1, amount)) * (next - height) : height;
}

function playerHeightAt(player, at) {
  const index = floorIndex(player.track, at);
  const [start, , , , height] = player.track[index];
  const next = player.track[index + 1];
  return next && !next[3] && next[0] > start
    ? interpolateHeight(height, next[4], (at - start) / (next[0] - start)) : height;
}

const showsReplayHeight = height => mapFloorView() === 'all' || showsMapFloor(mapFloorForHeight(height));

function visiblePlayerPosition(player, at) {
  return showsReplayHeight(playerHeightAt(player, at)) ? positionAt(player, at) : null;
}

function playerRoleName(player) {
  return TAC_ROLES[player.role]?.name ?? tr('player.unknown', { id: player.pid ?? '?' });
}

function labelPlayer(player, role = playerRoleName(player)) {
  return player.name ? tr('player.label', { role, name: player.name }) : role;
}

function makePlayerRow(player, zones) {
  const row = document.createElement('tr');
  const roleName = playerRoleName(player);
  const playerLabel = labelPlayer(player, roleName);
  const label = document.createElement('label');
  label.className = 'tac-display-toggle';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = true;
  input.setAttribute('aria-label', playerLabel);
  const role = document.createElement('span');
  role.textContent = roleName;
  label.append(input, role);
  row.insertCell().append(label);
  const name = row.insertCell();
  name.className = 'tac-replay-player-name';
  name.textContent = player.name || '--';
  const result = ({ 1: 'eliminated', 4: 'escaped', 5: 'escaped', 6: 'surrendered', 7: 'win', 9: 'loss', 10: 'draw' })[player.result];
  row.insertCell().textContent = result ? tr('player.result.' + result) : '--';
  const zone = row.insertCell();
  zone.className = 'tac-replay-player-zone';
  if (player.zone != null) {
    const zoneName = zones.find(entry => String(entry.game_id) === String(player.zone))?.name;
    zone.textContent = zoneName ?? '#' + player.zone;
  } else zone.textContent = '--';
  const talents = document.createElement('button');
  talents.type = 'button';
  talents.className = 'tac-add-btn';
  talents.textContent = tr('tree.open');
  talents.setAttribute('aria-haspopup', 'dialog');
  talents.setAttribute('aria-label', tr('tree.openFor', { player: playerLabel }));
  talents.addEventListener('click', () => {
    pause();
    openReplayTalentTree(player, playerLabel, talents);
  });
  row.insertCell().append(talents);
  input.addEventListener('change', () => {
    if (input.checked) selected.add(player.uid);
    else selected.delete(player.uid);
    render();
  });
  return row;
}

const replayPlayerMetrics = {
  survivor: ['decode', 'palletHits', 'rescues', 'heals', 'chase'],
  hunter: ['remaining', 'palletBreaks', 'hits', 'shocks', 'downs'],
};
const replayExtendedMetrics = {
  survivor: ['flywheelUses', 'palletDrops', 'palletVaults', 'windowVaults', 'timesChaired'],
  hunter: ['normalAttacks', 'normalMisses', 'targetSwitches', 'windowVaults', 'chairHangs'],
};

function renderPlayerStats(players, camp, table, metrics) {
  const header = document.createElement('tr');
  for (const key of ['role', ...metrics]) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = tr('player.metric.' + key);
    header.append(cell);
  }
  table.replaceChildren(header);
  for (const player of players.filter(entry => entry.camp === camp)) {
    const row = table.insertRow();
    row.insertCell().textContent = playerRoleName(player);
    for (const key of metrics) {
      const value = player.stats?.[key];
      const cell = row.insertCell();
      if (!Number.isFinite(value)) cell.textContent = '--';
      else if (key === 'decode') cell.textContent = value.toFixed(1) + '%';
      else if (key === 'chase') cell.textContent = `${Math.round(value)}s`;
      else cell.textContent = String(value);
    }
  }
}

function renderRescues(replay) {
  const table = $('Rescues');
  table.replaceChildren();
  if (!replay.rescues?.length) {
    const cell = table.insertRow().insertCell();
    cell.colSpan = 7;
    cell.textContent = '--';
    return;
  }
  const names = new Map(replay.players.map(player => [player.uid, playerRoleName(player)]));
  for (const { time, player, number, rescuer, touches, result, seconds } of replay.rescues) {
    const row = table.insertRow();
    const values = [
      clock(Math.max(0, elapsedTime(replay, time))), names.get(player), number, names.get(rescuer), touches,
      result ? tr('rescue.' + result) : null, seconds == null ? null : `${Math.round(seconds)}s`,
    ];
    for (const value of values) row.insertCell().textContent = value ?? '--';
  }
}

function selectPlayerPanel(button) {
  for (const candidate of $('PlayerNav').querySelectorAll('button')) {
    const selected = candidate === button;
    candidate.classList.toggle('active', selected);
    candidate.setAttribute('aria-pressed', String(selected));
    document.getElementById(candidate.getAttribute('aria-controls')).hidden = !selected;
  }
}

function renderScene(replay) {
  const layouts = replay.layouts;
  const rows = [
    [tr('scene.ciphers'), replay.group],
    [translate('common.dungeon'), layouts.dungeonGroup],
    [tr('object.chair'), layouts.chairGroup],
    [tr('scene.basement'), layouts.basementGroup],
  ];
  if (!replay.hasZoneSelection) rows.push([translate('common.spawnPoint'), layouts.spawnGroup]);
  $('Scene').replaceChildren(...rows.map(([object, index]) => {
    const row = document.createElement('li');
    row.textContent = index == null ? tr('scene.unknown', { object }) : tr('scene.group', { group: index + 1, object });
    return row;
  }));
}

function makeMatchProgressSlider(label) {
  const bar = document.createElement('input');
  bar.type = 'range';
  bar.min = '0';
  bar.max = '100';
  bar.step = '0.1';
  bar.value = '0';
  bar.tabIndex = -1;
  bar.className = 'tac-cipher-row-slider tac-replay-cipher-slider';
  bar.setAttribute('aria-label', label);
  return bar;
}

function buildCipherRows(ciphers, roles) {
  const list = $('Ciphers');
  list.replaceChildren();
  return ciphers.map(cipher => {
    const row = document.createElement('li');
    const icon = document.createElement('img');
    icon.className = 'tac-cipher-row-icon';
    icon.src = COMMON_ICON_URL.cipherMachine;
    icon.alt = cipher.name;
    icon.draggable = false;
    const name = document.createElement('span');
    name.className = 'tac-cipher-row-name';
    name.textContent = cipher.name;
    const bar = makeMatchProgressSlider(cipher.name);
    const percent = document.createElement('span');
    percent.className = 'tac-cipher-row-val';
    const fixers = document.createElement('span');
    fixers.className = 'tac-replay-cipher-fixers';
    const time = document.createElement('span');
    time.className = 'tac-replay-cipher-time';
    const samples = cipher.samples.map(sample => ({
      ...sample,
      fixers: [...new Set(sample.players.map(id => roles.get(id)))].concat(
        sample.unknownFixer ? [tr('cipher.unknownRole')] : []).join(' · '),
    }));
    row.append(icon, name, bar, percent, fixers, time);
    list.append(row);
    return { cipher, samples, icon, bar, percent, fixers, time };
  });
}

function cipherStateAt(cipher, at) {
  const done = cipher.doneAt != null && at >= cipher.doneAt;
  const forced = !done && cipher.forcedAt != null && at >= cipher.forcedAt;
  const lookupTime = forced ? cipher.forcedAt : at;
  const { samples } = cipher;
  const index = samples.length && lookupTime >= samples[0].time
    ? floorIndex(samples, lookupTime, point => point.time) : -1;
  const sample = samples[index];
  const estimated = sample && lookupTime > sample.time && sample.rate !== 0;
  const value = done ? 100 : !sample ? null : estimated
    ? Math.max(0, Math.min(99.9, sample.value + (lookupTime - sample.time) * sample.rate)) : sample.value;
  const pct = value == null ? null : done ? 100 : Math.min(99, Math.round(value));
  // 停止破译（rate 归零）后沿用最后一次有效速率，保留最后一刻的「还需 n s」
  let lastRate = 0;
  for (let i = index; i >= 0; i--) {
    if (samples[i].rate > 0) { lastRate = samples[i].rate; break; }
  }
  return { done, forced, index, estimated, value, pct, lastRate };
}

function renderCipherRows(at) {
  for (const { cipher, samples, icon, bar, percent, fixers, time } of cipherRows) {
    const { done, forced, index, value, pct, lastRate } = cipherStateAt(cipher, at);
    const rounded = value == null ? null : Math.round(value * 10) / 10;
    const shown = rounded == null ? tr('cipher.unknown') : rounded.toFixed(1) + '%';
    const actors = done ? tr('event.cipher') : forced ? tr('cipher.forced') : samples[index]?.fixers || '—';
    const remaining = done ? 0 : forced ? null : (value == null || !lastRate) ? null : (100 - value) / lastRate;
    const timeText = remaining == null ? '—' : tr('time.remaining', { seconds: Math.max(0, Math.round(remaining)) });
    if (percent.textContent !== shown) {
      percent.textContent = shown;
      // 用 visibility 而非 hidden：保留滑块占位，「无进度」行与有进度行按列对齐
      bar.style.visibility = value == null ? 'hidden' : 'visible';
      if (rounded != null) bar.value = rounded;
      const src = tacCipherIconFor(pct);
      if (icon.getAttribute('src') !== src) icon.src = src;
    }
    if (fixers.textContent !== actors) fixers.textContent = actors;
    if (time.textContent !== timeText) time.textContent = timeText;
  }
}

function buildMatchProgressRows(replay, roles) {
  function makeRow(list, iconUrl, label, cells) {
    const el = document.createElement('li');
    const icon = document.createElement('img');
    icon.className = 'tac-cipher-row-icon';
    icon.src = iconUrl;
    icon.alt = '';
    const name = document.createElement('span');
    name.className = 'tac-cipher-row-name';
    name.textContent = label;
    const bar = makeMatchProgressSlider(label);
    const extra = Array.from({ length: cells }, () => document.createElement('span'));
    list.append(el);
    return { el, icon, name, bar, extra };
  }
  const chairList = $('ChairRows'), doorList = $('DoorRows');
  chairList.replaceChildren();
  doorList.replaceChildren();
  const map = MAPS_DATA[replay.mapId];
  const [width, height] = map.mapSize;
  const chairNames = new Map();
  const defaultChairName = translate('common.rocketChair');
  for (const point of replay.staticPoints) {
    if (point.type !== 'chair') continue;
    if (point.basement) {
      chairNames.set(point.uid, translate('common.basement'));
      continue;
    }
    if (!point.xy || !usable(point.xy)) continue;
    const [x, y] = point.xy;
    // Use the same pixel tolerance as replay chair layout matching.
    let nearestDistance = 14;
    let name = defaultChairName;
    for (const chair of map.rocketChairs) {
      const [chairX, chairY] = chair.location;
      const distance = Math.hypot(chairX - x * width, chairY - y * height);
      if (distance >= nearestDistance) continue;
      nearestDistance = distance;
      name = chair.name;
    }
    chairNames.set(point.uid, name);
  }
  const chairs = replay.players.filter(player => player.camp === 'survivor').flatMap(player => {
    const intervals = [];
    let previous;
    for (const [start, end, uid] of player.chairVisibility ?? []) {
      if (uid == null) continue;
      const seated = previous?.end === start ? previous.seated : start;
      previous = { start, end, seated };
      intervals.push({ ...previous, uid, name: chairNames.get(uid) ?? defaultChairName });
    }
    if (!intervals.length) return [];
    const row = makeRow(chairList, COMMON_ICON_URL.rocketChair, intervals[0].name, 3);
    row.name.title = intervals[0].name;
    const [percent, occupant, duration] = row.extra;
    const track = document.createElement('span');
    track.className = 'tac-replay-chair-track';
    track.append(row.bar);
    occupant.className = 'tac-replay-cipher-fixers';
    occupant.textContent = roles.get(player.uid);
    row.bar.setAttribute('aria-label', `${row.name.textContent} · ${occupant.textContent}`);
    percent.className = 'tac-cipher-row-val';
    duration.className = 'tac-replay-cipher-time';
    row.el.append(row.icon, row.name, track, percent, occupant, duration);
    return [{ ...row, player, intervals, track, percent, duration,
      samples: replay.matchProgress?.chair?.[player.uid] ?? [] }];
  });
  const gates = replay.events.filter(event => event.type === 'gate');
  const completed = replay.ciphers.map(cipher => cipher.doneAt).filter(Number.isFinite).sort((a, b) => a - b);
  const ready = replay.matchProgress?.doorsReady ?? Math.min(completed[4] ?? Infinity,
    ...replay.ciphers.map(cipher => cipher.forcedAt ?? Infinity), ...gates.map(event => event.time));
  const doors = replay.doors.map(door => {
    const row = makeRow(doorList, COMMON_ICON_URL.escapeDoor, door.name, 3);
    const [percent, actor, time] = row.extra;
    actor.className = 'tac-replay-cipher-fixers';
    percent.className = 'tac-cipher-row-val';
    time.className = 'tac-replay-cipher-time';
    row.el.append(row.icon, row.name, row.bar, percent, actor, time);
    return { ...row, doorId: door.game_id, percent, actor, time, samples: replay.matchProgress?.doors?.[door.game_id] ?? [],
      openedAt: gates.find(event => event.doorId === door.game_id)?.time ?? Infinity };
  });
  return { chairs, doors, ready, roles };
}

function renderMatchProgress(at, chairProgress) {
  if (!matchProgressRows) return;
  const { chairs, doors, ready, roles } = matchProgressRows;
  let chairVisible = false;
  for (const row of chairs) {
    const { el, player, intervals, name, samples, track, bar, percent, duration } = row;
    const interval = intervals[floorIndex(intervals, at, item => item.start)];
    el.hidden = at < interval.start || at >= interval.end || (player.end != null && at >= player.end);
    if (el.hidden) continue;
    chairVisible = true;
    if (name.textContent !== interval.name) {
      name.textContent = interval.name;
      name.title = interval.name;
      bar.setAttribute('aria-label', `${interval.name} · ${roles.get(player.uid)}`);
    }
    const start = samples.find(sample => sample[0] >= interval.seated && sample[0] <= at && sample[2] > 0);
    const index = floorIndex(samples, at);
    const sample = samples[index];
    const value = start ? Math.min(100, Math.max(0, 100 - sample[1] + (at - sample[0]) * sample[2])) : null;
    if (value != null) chairProgress?.set(interval.uid, Math.round(value));
    let activeRate = 0;
    if (start) {
      for (let i = index; i >= 0 && samples[i][0] >= start[0]; i--) {
        if (samples[i][2] <= 0) continue;
        activeRate = samples[i][2];
        break;
      }
    }
    // m/n 直接由进度百分比换算：再次上椅时进度从 50% 开始，即 30/60s
    const full = activeRate ? Math.round(100 / activeRate) : 60;
    const used = value == null ? 0 : Math.round(value * full / 100);
    percent.textContent = value == null ? tr('cipher.unknown') : value.toFixed(1) + '%';
    duration.textContent = `${used}/${full}s`;
    track.style.visibility = value == null ? 'hidden' : 'visible';
    el.classList.toggle('is-half-or-more', value >= 50);
    if (value != null) bar.value = value;
  }
  $('ChairProgress').hidden = !chairVisible;
  $('DoorProgress').hidden = at < ready || !doors.length;
  if (at < ready) return;
  for (const { bar, percent, actor, time, samples, openedAt } of doors) {
    const index = samples.length && at >= samples[0][0] ? floorIndex(samples, at) : -1;
    const sample = samples[index];
    const opened = at >= openedAt || sample?.[1] === 100;
    const value = opened ? 100 : sample ? Math.min(100, sample[1] + (at - sample[0]) * sample[2]) : null;
    bar.style.visibility = value == null ? 'hidden' : 'visible';
    bar.value = value ?? 0;
    percent.textContent = value == null ? tr('cipher.unknown') : value.toFixed(1) + '%';
    actor.textContent = opened ? tr('event.gate') : roles.get(sample?.[3]) ?? '—';
    // 停止点门（rate 归零）时沿用最后一次有效速率，保留最后一刻的「还需 n s」
    let lastRate = 0;
    for (let i = index; i >= 0; i--) {
      if (samples[i][2] > 0) { lastRate = samples[i][2]; break; }
    }
    const remaining = opened ? 0 : (value == null || !lastRate) ? null : (100 - value) / lastRate;
    time.textContent = remaining == null ? '—' : tr('time.remaining', { seconds: Math.max(0, Math.round(remaining)) });
  }
}

function makePin(className, url, label) {
  const el = document.createElement('span');
  el.className = 'tac-replay-pin ' + className;
  el.title = label;
  const badge = document.createElement('span');
  badge.className = 'tac-replay-badge';
  const img = document.createElement('img');
  img.src = url;
  img.alt = '';
  img.draggable = false;
  badge.append(img);
  el.append(badge);
  return { el, img };
}

function makeProgressLabel(type, xy) {
  const label = document.createElement('span');
  label.className = 'tac-cipher-pct tac-replay-progress-pct tac-replay-' + type + '-pct';
  label.hidden = true;
  movePin(label, xy);
  return label;
}

function renderProgressLabel(label, value, width) {
  label.hidden = value == null;
  if (label.hidden) return;
  const text = value + '%';
  if (label.textContent !== text) label.textContent = text;
  label.style.setProperty('--cipher-offset', (width / 2 + 0.05) + 'cqw');
}

function movePin(el, xy) {
  el.style.left = xy[0] * 100 + '%';
  el.style.top = xy[1] * 100 + '%';
}

function makeRoleObjectPins(replay, svg) {
  const mirrors = new Map();
  const latestAbysses = new Map();
  const nodes = replay.roleObjects.flatMap(object => {
    if (object.type === 'revisionZone') {
      const outline = document.createElementNS(TAC_SVG_NS, 'path');
      outline.classList.add('tac-replay-revision-outline');
      svg.prepend(outline);
      return [{ ...object, outline }];
    }
    const item = TAC_ITEM_TYPES[object.type];
    if (!item?.icon || (!object.positions && !usable(object.xy))) return [];
    let width;
    if (object.type === 'cage') {
      const radius = item.ranges.options[0].size_m.find(m => Math.abs(m - object.radiusM) < 0.02);
      if (radius == null) return [];
      width = tacItemMetersToPercent(radius, replay.mapId);
      if (width == null) return [];
    }
    const styleRange = node => {
      if (item.color) node.style.setProperty('--ic', item.color);
      if (item.fill) node.style.setProperty('--ic-fill', item.fill);
      if (item.glow) node.style.setProperty('--ic-glow', item.glow);
    };
    const makeRange = className => {
      const node = document.createElement('span');
      node.className = 'tac-replay-pin tac-replay-item-range ' + className;
      styleRange(node);
      node.hidden = true;
      layer.append(node);
      return node;
    };
    let range;
    const rangeOption = item.ranges?.options?.[object.rangeTier === 1 ? 1 : 0];
    const size = rangeOption?.size_m;
    const cross = rangeOption?.crossWidth != null;
    const radius = cross || ['thurible', 'umbrella', 'hieroglyphicGraveyard', 'cueBall', 'corruptedOstracon', 'memoryFragment',
      'meteoriteMagnetN', 'meteoriteMagnetS', 'revision'].includes(object.type) ? size
      : object.rangeScale > 0 ? size?.max * object.rangeScale : null;
    if (radius > 0) {
      const diameter = tacItemMetersToPercent(radius, replay.mapId);
      if (diameter != null) {
        range = makeRange('tac-replay-' + object.type + '-range');
        range.style.width = diameter + '%';
        if (cross) {
          range.classList.add('tac-item-cross');
          range.insertAdjacentHTML('beforeend', tacCrossSvg(rangeOption, radius, 0));
        }
      }
    }
    if (object.type === 'revision') {
      if (!range) return [];
      movePin(range, object.xy);
      return [{ ...object, range }];
    }
    const paralysisSamples = object.catFields?.paralysis;
    const paralysisRange = paralysisSamples?.length ? makeRange('tac-replay-cat-paralysis-range') : null;
    if (paralysisRange) paralysisRange.title = item.ranges.options[1].label;
    const { el } = makePin('tac-replay-item tac-replay-' + object.type, item.icon, item.name);
    if (object.smileyPart) el.classList.add('tac-replay-smiley-part');
    movePin(el, object.xy);
    if (width != null) {
      styleRange(el);
      el.style.width = width + '%';
    }
    el.hidden = true;
    layer.append(el);
    const node = { ...object, el, range, paralysisRange, paralysisSamples };
    if (object.type === 'yithian' && object.riderUid != null) {
      node.rider = replay.players.find(player => player.uid === object.riderUid);
      el.classList.add('tac-replay-yithian-attached');
    }
    if (object.type === 'spearfishing') {
      node.owner = replay.players.find(player => player.uid === object.ownerUid);
      if (node.owner) {
        node.abyss = document.createElementNS(TAC_SVG_NS, 'path');
        node.abyss.classList.add('tac-replay-abyss');
        svg.prepend(node.abyss);
        const previous = latestAbysses.get(object.ownerUid);
        if (previous) previous.abyssUntil = object.start;
        latestAbysses.set(object.ownerUid, node);
      }
    }
    if (object.type === 'aquaMirror' || object.type === 'mirrorImage') {
      const line = document.createElementNS(TAC_SVG_NS, 'path');
      line.classList.add('tac-replay-mirror-link');
      line.setAttribute('stroke', '#7dd3fc');
      svg.append(line);
      node.line = line;
      if (object.type === 'aquaMirror') {
        mirrors.set(object.uid, node);
        node.owner = replay.players.find(player => player.uid === object.ownerUid);
      }
    }
    if (object.type === 'chainHook') {
      node.owner = replay.players.find(player => player.uid === object.ownerUid);
      node.hookedPlayer = replay.players.find(player => player.uid === object.hookTargetUid);
    }
    if (object.warpPeerUid != null || object.noteLink || node.type === 'chainHook') {
      const line = document.createElementNS(TAC_SVG_NS, 'path');
      line.classList.add(`tac-replay-${object.type}-link`);
      line.setAttribute('stroke', item.linkColor);
      line.setAttribute('stroke-linecap', 'round');
      line.style.strokeWidth = item.linkWidth + 'px';
      svg.prepend(line);
      node.itemLine = line;
    }
    return [node];
  });
  for (const image of nodes.filter(node => node.type === 'mirrorImage')) {
    image.mirror = mirrors.get(image.mirrorUid);
    const owner = image.mirror?.owner;
    if (owner) image.ownerAtCreation = positionAt(owner, image.start);
  }
  const itemPins = new Map(nodes.filter(node => node.type === 'warp' || node.type === 'musicNote').map(node => [node.uid, node]));
  for (const node of itemPins.values()) node.itemPeer = itemPins.get(node.warpPeerUid ?? node.noteLink?.peerUid);
  return nodes;
}

function mirrorImagePoint(image, at) {
  const { mirror, ownerAtCreation } = image;
  const axes = mirror.axes ?? [];
  const axis = axes[floorIndex(axes, at)];
  const owner = mirror.owner && positionAt(mirror.owner, at);
  if (!axis || !owner || !ownerAtCreation) return image.xy;
  const [axisTime, nx, ny, tx, ty] = axis;
  const determinant = nx * ty - ny * tx;
  if (!determinant) return image.xy;
  // Use the recorded image spawn as the anchor until the mirror rotates or exchanges.
  const anchored = axisTime <= image.start && at < (image.exchangeTime ?? Infinity);
  const [ox, oy] = anchored ? ownerAtCreation : mirror.xy;
  const [ax, ay] = anchored ? image.xy : mirror.xy;
  const dx = owner[0] - ox, dy = owner[1] - oy;
  const normalComponent = 2 * (dx * ty - dy * tx) / determinant;
  return [ax + dx - normalComponent * nx, ay + dy - normalComponent * ny];
}

const svgPoint = ([x, y]) => (x * 1000).toFixed(2) + ',' + (y * 1000).toFixed(2);

function renderRevisionZone({ start, end, height, outlines, outline }, at) {
  const visible = at >= start && (end == null || at < end) && showsReplayHeight(height);
  const shape = visible && outlines[floorIndex(outlines, at)];
  if (shape && at >= shape[0]) outline.setAttribute('d', 'M' + shape[1].map(svgPoint).join('L') + 'Z');
  else outline.removeAttribute('d');
}

function makeCueTrackNodes(tracks, svg) {
  const def = TAC_ITEM_TYPES.contactPoint;
  const pins = new Map(roleObjectNodes.filter(node => node.type === 'contactPoint').map(node => [node.uid, node]));
  return tracks.map(track => {
    const line = document.createElementNS(TAC_SVG_NS, 'path');
    const close = document.createElementNS(TAC_SVG_NS, 'path');
    for (const path of [line, close]) {
      path.classList.add('tac-replay-cue-track');
      path.setAttribute('stroke', def.linkColor);
      path.style.strokeWidth = def.linkWidth + 'px';
      svg.prepend(path);
    }
    close.setAttribute('stroke-dasharray', '8 6');
    return { ...track, pins, line, close };
  });
}

function renderCueTrack({ history, end, pins, line, close }, at) {
  const [start, closed, ids] = history[floorIndex(history, at)];
  const points = at >= start && (end === null || at < end)
    ? ids.map(id => {
      const node = pins.get(id);
      return node && !node.el.hidden ? node.xy : null;
    }) : [];
  let path = '';
  for (let i = 1; i < points.length; i++) {
    if (!points[i - 1] || !points[i]) continue;
    if (i === 1 || !points[i - 2]) path += 'M' + svgPoint(points[i - 1]);
    path += 'L' + svgPoint(points[i]);
  }
  if (path) line.setAttribute('d', path);
  else line.removeAttribute('d');
  if (closed && points.length >= 3 && points.every(Boolean)) drawReplayLink(close, points.at(-1), points[0]);
  else close.removeAttribute('d');
}

function drawReplayLink(line, from, to) {
  if (from && to && usable(from) && usable(to)) {
    line.setAttribute('d', 'M' + svgPoint(from) + 'L' + svgPoint(to));
  } else {
    line.removeAttribute('d');
  }
}

function chainHookPoint(node, tip, at) {
  const { hookHitTime, hookedPlayer, hookRetractTime, owner, end } = node;
  if (at < hookHitTime) return tip;
  const retracting = hookRetractTime != null && at >= hookRetractTime && end > hookRetractTime;
  if (hookedPlayer) {
    const atHit = positionAt(hookedPlayer, hookHitTime);
    const player = positionAt(hookedPlayer, retracting ? hookRetractTime : at);
    if (atHit && player) tip = tip.map((value, axis) => value + player[axis] - atHit[axis]);
  }
  if (!retracting || !owner) return tip;
  const ownerPoint = positionAt(owner, at);
  const amount = (at - hookRetractTime) / (end - hookRetractTime);
  return ownerPoint ? tip.map((value, axis) => value + (ownerPoint[axis] - value) * amount) : tip;
}

function renderAbyss({ abyss, owner, xy, height, start, throwTime, recallTime, abyssUntil = Infinity }, at) {
  const launch = visiblePlayerPosition(owner, throwTime);
  if (at < start || at >= abyssUntil || !launch || !usable(launch) || !showsReplayHeight(height)) {
    abyss.removeAttribute('d');
    return;
  }
  const end = Math.min(at, recallTime ?? Infinity);
  let path = 'M' + svgPoint(xy) + 'L' + svgPoint(launch);
  let previous = launch;
  let interrupted = false, connected = true;
  for (let i = floorIndex(owner.track, throwTime) + 1; i < owner.track.length; i++) {
    const [t, x, y, gap, sampleHeight] = owner.track[i];
    if (t > end) break;
    if (!showsReplayHeight(sampleHeight)) {
      interrupted = true;
      connected = false;
      continue;
    }
    // A pause in movement can also yield a track gap. Only break the outline at a jump.
    const jump = gap && Math.hypot(x - previous[0], y - previous[1]) > 0.02;
    interrupted ||= jump;
    path += (jump || !connected ? 'M' : 'L') + svgPoint([x, y]);
    previous = [x, y];
    connected = true;
  }
  const head = visiblePlayerPosition(owner, end);
  if (head && connected) path += 'L' + svgPoint(head);
  const closed = recallTime != null && at >= recallTime && !interrupted;
  abyss.classList.toggle('is-closed', closed);
  abyss.setAttribute('d', closed ? path + 'Z' : path);
}

function installSession(replay) {
  closeReplayTalentTree();
  pause();
  session = replay;
  selectedPanel = 'match';
  time = replay.playbackStart;
  selected = new Set(replay.players.map(p => p.uid));
  const roster = $('Players'), events = $('Events');
  roster.replaceChildren();
  events.replaceChildren();
  layer?.remove();
  layer = document.createElement('div');
  layer.className = 'tac-replay-layer';
  layer.hidden = true;
  layer.setAttribute('aria-hidden', 'true');
  const svg = document.createElementNS(TAC_SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 1000');
  svg.setAttribute('preserveAspectRatio', 'none');
  layer.append(svg);
  tacLayer().append(layer);
  roleObjectNodes = makeRoleObjectPins(replay, svg);
  cueTrackNodes = makeCueTrackNodes(replay.cueTracks ?? [], svg);

  const zones = MAPS_DATA[replay.mapId].zones;
  const playersByCamp = ['survivor', 'hunter'].flatMap(camp => replay.players.filter(player => player.camp === camp));
  roster.append(...playersByCamp.map(player => makePlayerRow(player, zones)));
  renderPlayerStats(playersByCamp, 'survivor', $('SurvivorStats'), replayPlayerMetrics.survivor);
  renderPlayerStats(playersByCamp, 'hunter', $('HunterStats'), replayPlayerMetrics.hunter);
  renderPlayerStats(playersByCamp, 'survivor', $('SurvivorExtended'), replayExtendedMetrics.survivor);
  renderPlayerStats(playersByCamp, 'hunter', $('HunterExtended'), replayExtendedMetrics.hunter);
  renderRescues(replay);
  selectPlayerPanel($('PlayerNav').querySelector('button'));
  const survivorColors = ['#38bdf8', '#6de8aa', '#f3c153', '#c597ff'];
  let survivorIndex = 0;
  rosterNodes = replay.players.map(player => {
    const icon = TAC_ROLES[player.role]?.icon ?? COMMON_ICON_URL[player.camp];
    const pin = makePin('tac-replay-player', icon, labelPlayer(player));
    const bearing = document.createElement('span');
    bearing.className = 'tac-replay-bearing';
    bearing.hidden = true;
    bearing.setAttribute('aria-hidden', 'true');
    pin.el.append(bearing);
    const path = document.createElementNS(TAC_SVG_NS, 'path');
    const color = player.camp === 'hunter' ? '#f7586c' : survivorColors[survivorIndex++];
    path.classList.add('tac-replay-trail');
    path.setAttribute('stroke', color);
    pin.el.style.setProperty('--replay-player', color);
    svg.append(path);
    layer.append(pin.el);
    return { player, path, bearing, icon, ...pin };
  });
  markerNodes = replay.ciphers.map(cipher => {
    const pin = makePin('tac-replay-cipher', COMMON_ICON_URL.cipherMachine, cipher.name);
    movePin(pin.el, cipher.xy);
    const pctLabel = makeProgressLabel('cipher', cipher.xy);
    layer.append(pin.el, pctLabel);
    const mapCipher = MAPS_DATA[replay.mapId].ciphers.find(entry => entry.id === cipher.id);
    const floor = mapCipher?.floor ?? mapFloorForHeight(cipher.height, replay.mapId) ?? 'ground';
    return { ...pin, type: 'cipher', floor, cipher, pctLabel };
  });
  replay.doors.forEach(({ xy, name, game_id }) => {
    const pin = makePin('tac-replay-door', COMMON_ICON_URL.escapeDoor, name);
    movePin(pin.el, xy);
    const pctLabel = makeProgressLabel('door', xy);
    pctLabel.classList.add('tac-door-progress-pct');
    layer.append(pin.el, pctLabel);
    markerNodes.push({ ...pin, type: 'gate', floor: 'ground', doorId: game_id, pctLabel });
  });
  for (const point of replay.staticPoints) {
    if (point.type === 'gate' || !usable(point.xy)) continue;
    const pin = makePin('tac-replay-object', COMMON_ICON_URL[point.type === 'chair' ? 'rocketChair' : 'box'], tr('object.' + point.type));
    movePin(pin.el, point.xy);
    layer.append(pin.el);
    const pctLabel = point.type === 'chair' ? makeProgressLabel('chair', point.xy) : null;
    if (pctLabel) layer.append(pctLabel);
    const floor = mapFloorForHeight(point.height, replay.mapId) ?? (point.basement ? 'basement' : 'ground');
    markerNodes.push({ ...pin, type: point.type, uid: point.uid, floor, pctLabel });
  }
  const roles = new Map(replay.players.map(p => [p.uid, playerRoleName(p)]));
  cipherRows = buildCipherRows(replay.ciphers, roles);
  matchProgressRows = buildMatchProgressRows(replay, roles);
  // 把逃生门的进度样本挂到地图上的门标记，供渲染帧更新「开门进度」
  const doorRows = new Map(matchProgressRows.doors.map(row => [row.doorId, row]));
  for (const node of markerNodes) {
    if (node.type !== 'gate') continue;
    const row = doorRows.get(node.doorId);
    if (row) { node.samples = row.samples; node.openedAt = row.openedAt; }
  }
  const ciphers = new Map(replay.ciphers.map(p => [p.uid, p.name]));
  const doors = new Map(replay.doors.map(door => [door.game_id, door.name]));
  eventNodes = replay.events.filter(event => event.time >= replay.playbackStart).map(event => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tac-add-btn';
    const target = event.type === 'cipher' ? ciphers.get(event.target) ?? tr('cipher.unknownPoint')
      : event.type === 'gate' ? doors.get(event.doorId) : '';
    const moment = document.createElement('span');
    moment.className = 'tac-timeline-time';
    moment.textContent = clock(elapsedTime(replay, event.time));
    const action = document.createElement('span');
    action.className = 'tac-replay-event-action';
    const label = tr('event.' + event.type);
    action.textContent = target ? tr('event.withTarget', { event: label, target }) : label;
    action.title = action.textContent;
    const participants = document.createElement('span');
    participants.textContent = event.players.map(id => roles.get(id)).filter(Boolean).join(' · ');
    button.textContent = '↪';
    button.title = tr('event.seek', { time: moment.textContent });
    button.setAttribute('aria-label', button.title);
    button.addEventListener('click', () => {
      if (S.currentMapId !== replay.mapId) goToReplayMap();
      pause();
      seek(event.time);
    });
    const row = document.createElement('li');
    row.append(button, moment, action, participants);
    events.append(row);
    return { event, row };
  });
  $('Scrub').max = String(elapsedTime(replay, replay.duration));
  renderScene(replay);
  $('InfoCard').open = true;
  $('MatchCard').open = true;
  $('CipherCard').open = true;
  syncReplayView();
}

function goToReplayMap() {
  if (session && S.currentMapId !== session.mapId) switchMap(session.mapId);
  syncReplayView();
}

function snapshotTokens() {
  if (!session || S.currentMapId !== session.mapId) return [];
  const tokens = [];
  for (const player of session.players) {
    if (!selected.has(player.uid)) continue;
    const xy = positionAt(player, time);
    if (!xy || !usable(xy)) continue;
    tokens.push({ role: TAC_ROLES[player.role] ? player.role : 'custom', x: xy[0], y: xy[1], size: TAC_MANAGE_DEFAULT.roleSize });
  }
  return tokens;
}

function addSnapshot(onAdd) {
  if (!session || S.currentMapId !== session.mapId) return;
  const tokens = snapshotTokens();
  pause();
  const board = tacBoard();
  const ids = tokens.map(token => {
    token.tid = ++board.tokenSeq;
    board.tokens.push(token);
    return token.tid;
  });
  const mapId = session.mapId;
  const previousLayout = board.cipherSnapshotIds;
  const previousCiphers = session.ciphers.map(cipher => [cipher.id, tacCipherPctOf(mapId, cipher.id)]);
  board.cipherSnapshotIds = session.ciphers.map(cipher => cipher.id);
  tacCipherSetProgress(mapId, session.ciphers.map(cipher => [cipher.id, cipherStateAt(cipher, time).pct]));
  tacUndoStack.push({ type: 'replaySnapshot', ids, previousCiphers, previousLayout });
  onAdd();
  renderTacCiphers();
  syncTacCipherCard();
  showToast(tr('status.added', { count: ids.length }));
}

function render() {
  if (!session) return;
  const here = S.currentMapId === session.mapId;
  const show = active && here;
  layer.hidden = !show;
  tacMapWrap.classList.toggle('tac-show-replay', show);
  $('Go').hidden = here;
  $('Play').disabled = !here;
  $('CardPlay').disabled = !here;
  $('Scrub').disabled = !here;
  $('Add').disabled = !here;
  $('Scrub').value = String(elapsedTime(session, time));
  $('Time').textContent = formatTimelineTime(elapsedTime(session, time), elapsedTime(session, session.duration));
  const chairProgress = show && $('ShowChairProgress').checked ? new Map() : null;
  if (active) {
    renderMatchProgress(time, chairProgress);
    renderCipherRows(time);
  }

  for (const { event, row } of eventNodes) row.classList.toggle('is-past', event.time <= time);
  if (!show) return;
  const doorsReady = time >= (matchProgressRows?.ready ?? Infinity);
  const showCiphers = !doorsReady && $('ShowCipherProgress').checked;
  const showDoors = doorsReady && $('ShowDoorProgress').checked;
  for (const node of roleObjectNodes) {
    if (node.type === 'revisionZone') {
      renderRevisionZone(node, time);
      continue;
    }
    if (node.type === 'revision') {
      node.range.hidden = time < node.start || (node.end != null && time >= node.end) || !showsReplayHeight(node.height);
      continue;
    }
    const { el, start, end, positions, xy, range, rangeStart = start, line, owner, mirror } = node;
    const mirrorAlive = mirror && time >= mirror.start && (mirror.end === null || time < mirror.end);
    const present = time >= start && (end === null || time < end) && (node.type !== 'mirrorImage' || mirrorAlive);
    let point = present && mirror ? mirrorImagePoint(node, time) : xy;
    let height = node.height;
    if (present && node.rider) {
      point = positionAt(node.rider, time);
      height = playerHeightAt(node.rider, time);
    } else if (present && node.catMotion) {
      const samples = node.catMotion;
      const index = floorIndex(samples, time);
      const [sampleTime, x, y, vx, vy, rider, sampleHeight] = samples[index];
      const next = samples[index + 1];
      const attached = rider == null ? null : session.players.find(player => player.uid === rider);
      const elapsed = time - sampleTime;
      height = sampleHeight ?? height;
      if (attached) {
        point = positionAt(attached, time);
        height = playerHeightAt(attached, time);
      } else if ((vx || vy) && next && next[5] == null && next[0] > sampleTime) {
        const f = elapsed / (next[0] - sampleTime);
        point = [x + f * (next[1] - x), y + f * (next[2] - y)];
        height = interpolateHeight(height, next[6], f);
      } else point = [x + elapsed * vx, y + elapsed * vy];
    } else if (present && positions) {
      const index = floorIndex(positions, time);
      const [sampleTime, x, y, sampleHeight] = positions[index];
      const next = positions[index + 1];
      height = sampleHeight ?? height;
      const interpolate = interpolatedRoleObjects.has(node.type) || (node.type === 'yithian' && next?.[0] - sampleTime <= 0.25);
      if (interpolate && next && next[0] > sampleTime) {
        const amount = (time - sampleTime) / (next[0] - sampleTime);
        point = [x + amount * (next[1] - x), y + amount * (next[2] - y)];
        height = interpolateHeight(height, next[3], amount);
      } else point = [x, y];
    }
    if (present && node.type === 'chainHook') {
      point = chainHookPoint(node, point, time);
      if (node.hookedPlayer && time >= node.hookHitTime) {
        height = playerHeightAt(node.hookedPlayer, Math.min(time, node.hookRetractTime ?? Infinity)) ?? height;
      }
    }
    el.hidden = !present || !point || !usable(point) || !showsReplayHeight(height)
      || (node.smileyPart && !tacDisplay.replaySmileyParts);
    if (!el.hidden && (positions || mirror || node.catMotion || node.rider)) movePin(el, point);
    if (line) {
      const from = mirror ? (showsReplayHeight(mirror.height) ? mirror.xy : null)
        : owner && selected.has(owner.uid) ? visiblePlayerPosition(owner, time) : null;
      drawReplayLink(line, from, el.hidden ? null : point);
    }
    if (node.itemLine && node.type === 'chainHook') {
      const from = !el.hidden && owner && selected.has(owner.uid) ? visiblePlayerPosition(owner, time) : null;
      drawReplayLink(node.itemLine, from, point);
    } else if (node.itemLine) {
      const link = node.noteLink ?? node;
      const peer = node.itemPeer;
      const visible = !el.hidden && peer && showsReplayHeight(peer.height) && time >= Math.max(link.start, peer.start)
        && time < Math.min(link.end ?? Infinity, peer.end ?? Infinity);
      drawReplayLink(node.itemLine, visible ? peer.xy : null, point);
    }
    if (node.abyss) renderAbyss(node, time);
    const { paralysisRange, paralysisSamples } = node;
    if (paralysisRange) {
      const [start, base, growth, until] = paralysisSamples[floorIndex(paralysisSamples, time)];
      const radius = base + growth * Math.max(0, Math.min(time, until) - start);
      const width = tacItemMetersToPercent(radius, session.mapId);
      paralysisRange.hidden = el.hidden || time < start || !(width > 0);
      if (!paralysisRange.hidden) {
        paralysisRange.style.width = width + '%';
        movePin(paralysisRange, point);
      }
    }
    if (!range) continue;
    range.hidden = el.hidden || time < rangeStart;
    if (!range.hidden) movePin(range, point);
  }
  for (const track of cueTrackNodes) renderCueTrack(track, time);
  layer.classList.toggle('tac-replay-circle', tacDisplay.replayCircle);
  layer.style.setProperty('--replay-role-size', tacDisplay.replayRoleSize + '%');
  layer.classList.toggle('tac-replay-item-circle', tacDisplay.replayItemCircle);
  layer.style.setProperty('--replay-item-size', tacDisplay.replayItemIconSize);
  layer.style.setProperty('--replay-smiley-part-size', tacDisplay.replaySmileyPartSize);
  let showAllChairs = false;
  const occupiedChairs = new Set();
  for (const player of session.players) {
    const { chairVisibility, end } = player;
    if (!chairVisibility.length || (end != null && time >= end)) continue;
    const [start, until, chair] = chairVisibility[floorIndex(chairVisibility, time)];
    if (time < start || time >= until) continue;
    if (chair == null) showAllChairs = true;
    else occupiedChairs.add(chair);
  }
  for (const { el, img, type, uid, floor, cipher, pctLabel, samples, openedAt } of markerNodes) {
    const basement = floor === 'basement';
    const [enabled, width] = type === 'cipher' ? [tacDisplay.ciphers, tacDisplay.cipherSize]
      : type === 'gate' ? [tacDisplay.escapeDoors, tacDisplay.escapeDoorSize]
        : type === 'chair' ? [showAllChairs || occupiedChairs.has(uid)
          || (basement ? tacDisplay.rocketChairsBasement : tacDisplay.rocketChairs), tacDisplay.rocketChairSize]
          : [basement ? tacDisplay.boxesBasement : tacDisplay.boxes, tacDisplay.boxSize];
    const visible = enabled && showsMapFloor(floor);
    el.hidden = !visible;
    el.style.width = width + '%';
    if (type === 'cipher') {
      const { pct } = cipherStateAt(cipher, time);
      const src = tacCipherIconFor(pct);
      if (img.getAttribute('src') !== src) img.src = src;
      renderProgressLabel(pctLabel, visible && showCiphers ? pct : null, width);
    } else if (type === 'gate') {
      // 地图上显示逃生门开启进度，样式与密码机进度一致
      const index = samples?.length && time >= samples[0][0] ? floorIndex(samples, time) : -1;
      const sample = index >= 0 ? samples[index] : null;
      const opened = time >= (openedAt ?? Infinity) || sample?.[1] === 100;
      const value = opened ? 100 : sample ? Math.min(100, sample[1] + (time - sample[0]) * sample[2]) : null;
      renderProgressLabel(pctLabel, visible && showDoors && value > 0 ? Math.round(value) : null, width);
    } else if (type === 'chair') {
      renderProgressLabel(pctLabel, visible ? chairProgress?.get(uid) : null, width);
    }
  }
  for (const { player, el, img, path, bearing, icon } of rosterNodes) {
    const xy = selected.has(player.uid) ? positionAt(player, time) : null;
    if (!xy || !usable(xy)) {
      el.hidden = true;
      path.removeAttribute('d');
      continue;
    }
    el.hidden = !showsReplayHeight(playerHeightAt(player, time));
    movePin(el, xy);
    if (player.appearance?.length) {
      const [start, type] = player.appearance[floorIndex(player.appearance, time)];
      const src = (start <= time && TAC_ITEM_TYPES[type]?.icon) || icon;
      if (img.getAttribute('src') !== src) img.src = src;
    }
    const heading = tacDisplay.replayDirection ? player.headings[floorIndex(player.headings, time)] : null;
    bearing.hidden = !heading || heading[0] > time;
    if (!bearing.hidden) bearing.style.transform = `rotate(${heading[1]}deg)`;
    if (!tacDisplay.replayTrail) { path.removeAttribute('d'); continue; }
    const start = Math.max(session.playbackStart, time - tacDisplay.replayTrailSeconds);
    const tail = visiblePlayerPosition(player, start);
    let connected = Boolean(tail && usable(tail));
    let d = connected ? 'M' + svgPoint(tail) : '';
    for (let i = floorIndex(player.track, start) + 1; i < player.track.length; i++) {
      const [t, x, y, gap, height] = player.track[i];
      if (t > time) break;
      if (!usable([x, y])) continue;
      if (!showsReplayHeight(height)) {
        connected = false;
        continue;
      }
      d += (gap || !connected ? 'M' : 'L') + svgPoint([x, y]);
      connected = true;
    }
    if (d) {
      const next = player.track[floorIndex(player.track, time) + 1];
      if (connected && !el.hidden && !next?.[3]) d += 'L' + svgPoint(xy);
    }
    path.setAttribute('d', d);
  }
  positionDoorProgressLabels();
}

function seek(at) {
  time = Math.min(session.duration, Math.max(session.playbackStart, at));
  render();
}

function setPlayLabel(playing) {
  const label = tr(playing ? 'control.pause' : 'control.play');
  for (const play of [$('Play'), $('CardPlay')]) {
    play.textContent = playing ? '⏸' : '▶';
    play.title = label;
    play.setAttribute('aria-label', label);
    play.setAttribute('aria-pressed', String(playing));
  }
}

function pause() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  previousTick = 0;
  if ($('Play')) setPlayLabel(false);
}

function tick(now) {
  if (!active || S.currentMapId !== session.mapId || !tacticView.classList.contains('active')) { pause(); return; }
  if (previousTick) seek(time + (now - previousTick) / 1000 * Number($('Speed').value));
  if (time >= session.duration) { pause(); return; }
  previousTick = now;
  frame = requestAnimationFrame(tick);
}

function syncReplayCards() {
  if (!session) selectedPanel = 'import';
  $('SmileyPartsRow').hidden = !session?.players.some(player => player.camp === 'hunter'
    && (player.role === 'smileyFace' || player.pid === 2));
  const toolbar = $('Toolbar');
  toolbar.hidden = !active;
  for (const button of toolbar.querySelectorAll('[data-replay-panel]')) {
    const panel = button.dataset.replayPanel;
    const selected = panel === selectedPanel;
    button.disabled = !session && panel !== 'import';
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
    for (const id of button.getAttribute('aria-controls').split(' ')) {
      document.getElementById(id).hidden = !active || !selected;
    }
  }
}

export function syncReplayView(enabled = active) {
  if (!enabled) closeReplayTalentTree();
  if (!enabled || !session || S.currentMapId !== session.mapId) pause();
  const entering = enabled && !active;
  active = enabled;
  syncReplayCards();
  $('Timeline').hidden = !enabled || !session;
  if (entering) $('ImportCard').open = true;
  syncImport();
  render();
}

function bindReplaySettings() {
  const length = $('TrailSeconds');
  const sizes = [
    ['RoleSize', TAC_DISPLAY_DEFAULT.replayIconSize],
    ['ItemSize', TAC_DISPLAY_DEFAULT.replayItemIconSize],
    ['SmileyPartSize', TAC_DISPLAY_DEFAULT.replaySmileyPartSize],
  ].map(([id, defaultSize]) => ({ size: $(id), reset: $(id + 'Default'), defaultSize }));
  const sync = () => {
    for (const { size, reset } of sizes) reset.checked = size.value === size.defaultValue;
    $('TrailLength').textContent = tr('settings.seconds', { seconds: length.value });
    length.disabled = !tacDisplay.replayTrail;
  };
  for (const { size, reset, defaultSize } of sizes) {
    size.defaultValue = String(defaultSize);
    reset.addEventListener('change', () => {
      if (!reset.checked) return;
      size.value = size.defaultValue;
      size.dispatchEvent(new Event('input'));
    });
  }
  for (const [id, key] of [
    ['Circle', 'replayCircle'], ['RoleSize', 'replayRoleSize'], ['Direction', 'replayDirection'],
    ['Trail', 'replayTrail'], ['TrailSeconds', 'replayTrailSeconds'],
    ['ItemCircle', 'replayItemCircle'], ['ItemSize', 'replayItemIconSize'],
    ['SmileyParts', 'replaySmileyParts'], ['SmileyPartSize', 'replaySmileyPartSize'],
  ]) {
    const control = $(id);
    const checkbox = control.type === 'checkbox';
    if (checkbox) control.checked = tacDisplay[key];
    else control.value = tacDisplay[key];
    control.addEventListener(checkbox ? 'change' : 'input', () => {
      tacDisplay[key] = checkbox ? control.checked : Number(control.value);
      sync();
      tacSave();
      render();
    });
  }
  sync();
}

export function bindReplay(onAdd) {
  tacMapWrap.addEventListener('map-floor-change', render);
  bindReplayTalentTree();
  bindReplaySettings();
  for (const type of ['Chair', 'Door', 'Cipher']) {
    $('Show' + type + 'Progress').addEventListener('change', render);
  }
  const scrollLabel = translate('ui.tac.settings.horizontalScroll');
  bindPortraitScrollbar($('Events'), scrollLabel);
  for (const table of $('InfoCard').querySelectorAll('.tac-replay-table-scroll')) {
    bindPortraitScrollbar(table, scrollLabel);
  }
  for (const settings of $('InfoCard').querySelectorAll('.tac-replay-settings')) {
    bindSettingsRowScrollbars(settings, scrollLabel);
  }
  for (const button of $('PlayerNav').querySelectorAll('button')) {
    button.addEventListener('click', () => selectPlayerPanel(button));
  }
  for (const button of $('Toolbar').querySelectorAll('[data-replay-panel]')) {
    button.addEventListener('click', () => {
      selectedPanel = button.dataset.replayPanel;
      syncReplayCards();
    });
  }
  const help = $('HelpDialog');
  $('Help').addEventListener('click', () => help.showModal());
  help.addEventListener('click', event => { if (event.target === help) help.close(); });
  const demoDialog = $('DemoDialog');
  const openDemoDialog = () => demoDialog.showModal();
  $('Demo').addEventListener('click', openDemoDialog);
  $('TryDemo').addEventListener('click', openDemoDialog);
  demoDialog.addEventListener('click', event => { if (event.target === demoDialog) demoDialog.close(); });
  const demos = $('Demos');
  for (const number of demoNumbers) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tac-add-btn';
    button.textContent = tr('import.demoOption', { number });
    button.addEventListener('click', () => {
      demoDialog.close();
      if (help.open) help.close();
      void importDemo(number);
    });
    demos.appendChild(button);
  }
  const folderInput = $('Folder');
  const filesInput = $('Files');
  const modeInputs = { folder: folderInput, files: filesInput, zip: $('Zip'), rar: $('Rar') };
  document.querySelectorAll('.side-btn[data-mode]').forEach(button => {
    button.addEventListener('click', () => {
      importMode = button.dataset.mode;
      syncImport();
    });
  });
  $('Pick').addEventListener('click', () => modeInputs[importMode].click());
  for (const mode of Object.keys(importArchives)) {
    const input = modeInputs[mode];
    input.addEventListener('change', () => {
      const file = input.files[0];
      input.value = '';
      if (file) void selectReplayArchive(mode, file);
    });
  }
  folderInput.addEventListener('change', () => {
    const files = Array.from(folderInput.files);
    folderInput.value = '';
    if (!files.length) return;
    // 目录选择器只暴露相对路径；手机上 webkitdirectory 不可用时会退化成单文件，交给「按文件导入」处理
    const folder = files[0].webkitRelativePath.split('/')[0] || '';
    const direct = files.filter(file => file.webkitRelativePath.split('/').length === 2);
    pending = null;
    importFolderName = folder;
    importFiles.folder = new Map(direct.map(file => [file.name, file]));
    importMode = 'folder';
    importListOpen = true;
    $('Status').textContent = '';
    syncImport();
  });
  filesInput.addEventListener('change', () => {
    const files = Array.from(filesInput.files);
    filesInput.value = '';
    if (!files.length) return;
    pending = null;
    for (const file of files) importFiles.files.set(file.name, file);
    importMode = 'files';
    importListOpen = true;
    $('Status').textContent = '';
    syncImport();
  });
  $('FileList').addEventListener('click', event => {
    const remove = event.target.closest('[data-file]');
    if (!remove) return;
    importFiles[importMode].delete(remove.dataset.file);
    syncImport();
  });
  $('ListToggle').addEventListener('click', () => {
    importListOpen = !importListOpen;
    syncImport();
  });
  $('Start').addEventListener('click', () => {
    const files = importFiles[importMode];
    if (job || !files.size || !importComplete(files)) return;
    void importReplay([...files.values()], importArchives[importMode], importMode);
  });
  $('Cancel').addEventListener('click', cancelImport);
  $('Go').addEventListener('click', goToReplayMap);
  $('Scrub').addEventListener('input', () => {
    if (!session) return;
    pause();
    seek(Math.round((session.playbackStart + Number($('Scrub').value)) * 1000) / 1000);
  });
  const togglePlayback = () => {
    if (!session || frame) { pause(); return; }
    if (time >= session.duration) seek(session.playbackStart);
    setPlayLabel(true);
    frame = requestAnimationFrame(tick);
  };
  $('Play').addEventListener('click', togglePlayback);
  $('CardPlay').addEventListener('click', togglePlayback);
  const speed = $('Speed'), cardSpeed = $('CardSpeed');
  speed.addEventListener('change', () => { cardSpeed.value = speed.value; });
  cardSpeed.addEventListener('change', () => { speed.value = cardSpeed.value; });
  $('Add').addEventListener('click', () => addSnapshot(onAdd));
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => {
      if (active && !tacticView.classList.contains('active')) {
        pause();
        closeReplayTalentTree();
      }
    }).observe(tacticView, { attributes: true, attributeFilter: ['class'] });
  }
  $('Close').addEventListener('click', () => {
    closeReplayTalentTree();
    cancelImport();
    pause();
    session = null;
    pending = null;
    selected.clear();
    for (const files of Object.values(importFiles)) files.clear();
    for (const mode of Object.keys(importArchives)) importArchives[mode] = null;
    importFolderName = '';
    rosterNodes = [];
    markerNodes = [];
    roleObjectNodes = [];
    cueTrackNodes = [];
    eventNodes = [];
    cipherRows = [];
    matchProgressRows = null;
    $('Players').replaceChildren();
    $('SurvivorStats').replaceChildren();
    $('HunterStats').replaceChildren();
    $('SurvivorExtended').replaceChildren();
    $('HunterExtended').replaceChildren();
    $('Rescues').replaceChildren();
    $('Events').replaceChildren();
    $('Ciphers').replaceChildren();
    $('Scene').replaceChildren();
    $('Status').textContent = '';
    tacMapWrap.classList.remove('tac-show-replay');
    layer?.remove();
    layer = null;
    syncReplayView();
    syncImport();
  });
}
