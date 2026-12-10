import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { REPLAY_WORLD_TO_PIXEL } from '../../js/data/replay-calibration.js';
import { matchCipherGroup } from '../../js/tactic/replay-data.js';

// DOM/BOM 桩：让模块图在 node 下按浏览器入口（main.js）的求值顺序完成初始化
const elStub = new Proxy(function () {}, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => '' : elStub),
  apply: () => elStub,
  set: () => true,
});
globalThis.document = {
  getElementById: () => elStub,
  querySelectorAll: () => [],
  querySelector: () => elStub,
  createElement: () => elStub,
  createElementNS: () => elStub,
  addEventListener: () => {},
  documentElement: elStub,
  body: elStub,
  title: '',
};
globalThis.window = {
  location: { search: '', href: 'http://localhost/', assign() {}, reload() {} },
  addEventListener: () => {},
  removeEventListener: () => {},
};
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
Object.defineProperty(globalThis, 'navigator', { value: { language: 'zh-CN' }, configurable: true });
globalThis.fetch = async () => { throw new Error('no fetch in unit test'); };
globalThis.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
globalThis.MutationObserver = class { observe() {} disconnect() {} };
globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
globalThis.Image = class { set src(v) {} };

await import('../../js/main.js');
const { MAPS_DATA } = await import('../../js/data/maps.js');
const { mapsZonesRelative } = await import('../../js/data/geo.js');
const { SPAWN_REPLAYS } = await import('../../js/data/spawn-samples.js');
const { dedHelpers, makeDeduction } = await import('../../js/data/deduction.js');
const { deduce } = await import('../../js/zones-and-ciphers/deduce.js');
const { translate } = await import('../../js/core/i18n.js');
const { tacRangeMetersOf } = await import('../../js/tactic.js');
const { TAC_ROLES } = await import('../../js/data/roles.js');

test('replay transforms stay in sync with the 3D board calibration', () => {
  const { maps } = JSON.parse(readFileSync(new URL('../../maps-3d/board-calibration.json', import.meta.url), 'utf8'));
  for (const { mapId, worldToPixel: [a, b, c, d, e, f] } of maps) {
    assert.deepEqual(REPLAY_WORLD_TO_PIXEL[mapId], [-a, -b, c, d, e, f]);
  }
});

test('verified replay projection stays fixed and falls back for different world origins', () => {
  const points = [[-100, -50], [50, 80], [0, -90], [300, 30], [-50, 280], [390, -220], [-180, -370]];
  const ciphers = points.map(([x, z], index) => ({ pos: [x, 0, z], pos_id: index }));
  const targets = points.map(([x, z], index) => ({ id: String(index), pos_id: index, location: [300 + x * 0.4, 300 - z * 0.4] }));
  targets[0].location[0] += 2;
  const map = { ciphers: targets, combinations: [targets.map(({ id }) => id)],
    size: [600, 600], worldToPixel: [0.4, 0, 0, -0.4, 300, 300], scaleRange: [0.3, 0.5] };
  const current = matchCipherGroup(ciphers, map);
  assert.equal(current.group, 0);
  assert.deepEqual(current.toMap([-100, 0, -50]), [260 / 600, 320 / 600]);
  const shifted = ciphers.map(cipher => ({ ...cipher, pos: [cipher.pos[0] + 100, 0, cipher.pos[2]] }));
  const historical = matchCipherGroup(shifted, map);
  assert.equal(historical.group, 0);
  assert.ok(Math.abs(historical.toMap([0, 0, -50])[0] * 600 - 260) < 2);
});

test('single-card range shape (coordinator) resolves meters', () => {
  const cfg = TAC_ROLES.coordinator.ranges;
  assert.equal(cfg.key, 'showTrait');
  assert.equal(tacRangeMetersOf(cfg, {}, false), 10);
  assert.equal(tacRangeMetersOf(cfg, { rangeMeters: 10 }, false), 10);
  const opt = cfg.options[0];
  assert.equal(typeof opt.size_m, 'number');
  assert.equal(opt.label, translate('characters.coordinator.range.flareGunCanUse'));
});


test('buildTacRangeRows renders range manage box (dreamWitch)', async () => {
  const { buildTacRangeRows } = await import('../../js/tactic.js');
  const cfg = TAC_ROLES.dreamWitch.ranges;
  const rows = [];
  const keepCreate = globalThis.document.createElement;
  globalThis.document.createElement = () => {
    const el = {
      innerHTML: '', className: '', dataset: {}, style: {},
      appendChild() {}, querySelectorAll: () => [], querySelector: () => null,
      addEventListener() {},
    };
    rows.push(el);
    return el;
  };
  try {
    const settings = { appendChild() {} };
    const opts = { labelPrefix: '显示', labelPostfix: '范围', hostRole: 'dreamWitch', groupKind: 'trait' };
    const allText = (r) => `${r.innerHTML || ''}${r.textContent || ''}`;

    // 猎人一级按钮统一为：显示特质范围 / 显示天赋范围 / 隐藏范围
    rows.length = 0;
    buildTacRangeRows(settings, cfg, { rangeBox: { tab: 'range', subs: [0, 1, 2], talents: {}, fill: false } }, false, opts);
    assert.ok(rows.some((r) => r.className === 'tac-manage-box'),
      'range manage box rendered');
    assert.ok(rows.some((r) => allText(r).includes(translate('ui.tac.manangeBox.range.showTrait'))),
      'unified level-1 buttons rendered');
    ['20m', '42.2m', '59.1m'].forEach((m) => assert.ok(
      rows.some((r) => allText(r).includes(m)), `${m} description line rendered`));
    assert.ok(rows.some((r) =>
      (r.innerHTML.match(/tac-range-opt tac-range-sub/g) || []).length >= 3),
      'all three card subs rendered');
    assert.ok(!rows.some((r) => allText(r).includes('（固定）')),
      'no fixed suffix anywhere');
  } finally {
    globalThis.document.createElement = keepCreate;
  }
});


test('zone game IDs match map grid positions and replay samples', () => {
  assert.deepEqual(mapsZonesRelative[0].map(({ game_id }) => game_id), ['1', '4', '7', '2', '5', '8', '3', '6', '9']);
  assert.deepEqual(mapsZonesRelative[3].map(({ game_id }) => game_id), ['28', '32', '36', '29', '33', '37', '30', '34', '38', '31', '35', '39']);
  assert.deepEqual(mapsZonesRelative[6].map(({ game_id }) => game_id), ['63', '62', '61', '66', '65', '64', '69', '68', '67', '70']);

  for (const { mapId, zones } of MAPS_DATA) {
    const gameIds = zones.map(({ game_id }) => game_id);
    assert.deepEqual(gameIds.map(Number), gameIds.map(Number).sort((a, b) => a - b));
    assert.deepEqual(new Set(mapsZonesRelative[mapId].map(({ game_id }) => game_id)), new Set(gameIds));
    for (const { hunter, survivors } of SPAWN_REPLAYS[mapId] ?? []) {
      for (const [gameId] of [hunter, ...survivors]) assert.ok(gameIds.includes(gameId), `map ${mapId}: unknown sample zone ${gameId}`);
    }
  }
});

test('every map deduction has well-formed rules and ruleBook', () => {
  for (const map of MAPS_DATA) {
    const d = map.deduction;
    assert.ok(d, `map ${map.mapId}: missing deduction`);
    const n = d.ciphers.length;

    assert.ok(Array.isArray(d.rules) && d.rules.length > 0, `map ${map.mapId}: no rules`);
    assert.equal(d.ruleBook.length, d.rules.length, `map ${map.mapId}: ruleBook/rules length mismatch`);
    assert.ok(d.emptyHint, `map ${map.mapId}: emptyHint missing`);

    d.rules.forEach((r, i) => {
      for (const p of r.positions) {
        assert.ok(p >= 0 && p < n, `map ${map.mapId} rule#${i}(${r.kind}): position ${p} out of range ${n}`);
      }
      for (const key of ['pres', 'cons', 'targets', 'region']) {
        for (const p of r[key]) {
          assert.ok(p >= 0 && p < n, `map ${map.mapId} rule#${i}(${r.kind}): ${key} ${p} out of range`);
        }
      }
      if (r.marker != null) {
        assert.ok(r.marker >= 0 && r.marker < n, `map ${map.mapId} rule#${i}(link): marker out of range`);
      }
    });

    d.configs.forEach((g, gi) => g.forEach((ci) => {
      assert.ok(ci >= 0 && ci < n, `map ${map.mapId} config#${gi}: cipher index ${ci} out of range`);
    }));
  }
});

test('deduction visibility and conclusions follow cipher flags on every map', () => {
  for (const map of MAPS_DATA) {
    const d = map.deduction;
    const visibleIds = d.ciphers.filter((cipher) => !cipher.dedHidden).map((cipher) => cipher.id);
    assert.deepEqual(visibleIds, map.ciphers.filter((cipher) =>
      !cipher.flag_duoHunters && !cipher.legacy).map((cipher) => cipher.id));
    assert.deepEqual(d.configs.map((layout) => layout.map((index) => d.ciphers[index].id)), map.cipherCombinations);

    const { steps } = deduce(d, {});
    for (const { conclusions, scope } of steps) {
      assert.ok(conclusions.every(({ id }) => !d.ciphers[id].dedHidden));
      assert.ok((scope.positions ?? []).every((id) => !d.ciphers[id].dedHidden));
    }
  }
});

test('a standard cipher stays visible even when no known layout contains it', () => {
  const ciphers = [
    { id: 'A', name: 'A' }, { id: 'B', name: 'B' },
    { id: 'C', name: 'C', flag_duoHunters: true }, { id: 'D', name: 'D', legacy: true },
  ];
  const { fixed } = dedHelpers(ciphers);
  const d = makeDeduction({ ciphers, cipherCombinations: [['A', 'C']], rules: [fixed({ cipherNames: ['D'] })] });
  assert.deepEqual(d.ciphers.map((cipher) => Boolean(cipher.dedHidden)), [false, false, true, true]);
  assert.deepEqual(d.configs, [[0]]);
  assert.deepEqual(d.ruleBook, []);
  assert.deepEqual(deduce(d, { 2: 'yes', 3: 'yes' }).state, ['yes', 'no', null, null]);
});

test('chinaTown chainRun loop closure: lion house + grocery => arcade and theater no', () => {
  const map = MAPS_DATA.find((m) => m.ciphers.some(
    (c) => c.name === translate('maps.chinaTown.cipher.m1.name')));
  const d = map.deduction;
  const idx = (key) => d.ciphers.findIndex((c) => c.name === translate(key));
  const marks = {
    [idx('maps.chinaTown.cipher.w3.name')]: 'yes', // 狮子楼
    [idx('maps.chinaTown.cipher.w4.name')]: 'yes', // 杂货店
  };
  const { state } = deduce(d, marks);
  assert.equal(state[idx('maps.chinaTown.cipher.m4.name')], 'no', // 红伞巷
    '红伞巷 should be ruled out');
  assert.equal(state[idx('maps.chinaTown.cipher.m2.name')], 'no', // 剧院
    '剧院 should be ruled out');
});

test('solver resolves fixed rules from empty marks on every map', () => {
  for (const map of MAPS_DATA) {
    const d = map.deduction;
    const { state } = deduce(d, {});
    d.rules
      .filter((r) => r.kind === 'fixed')
      .forEach((r, fi) => {
        for (const p of r.positions) {
          assert.equal(state[p], 'yes',
            `map ${map.mapId}: fixed rule#${fi} did not resolve position ${p}`);
        }
      });
  }
});
