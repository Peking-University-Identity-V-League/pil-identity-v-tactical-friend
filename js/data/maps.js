
import { translate, translateEn } from '../core/i18n.js';
import { dedHelpers, makeDeduction } from './deduction.js';

const FIXED_SPAWN_DEFS = {
  professor: { icon: 'scale' },
  photographer: { icon: 'camera', flag_orientation: true },
  madEyes: {
    icon: 'console',
    flag_orientation: true,
    rangeM: 21.11,
    rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
  },
};

function buildFixedSpawns(pointsByRole) {
  return Object.fromEntries(Object.entries(pointsByRole).map(([role, points]) => {
    const item = { ...FIXED_SPAWN_DEFS[role], points };
    if (item.flag_orientation && points.every(Array.isArray)) item.flag_orientation = false;
    return [role, { label: translate(`maps.fixedSpawns.${role}`), item }];
  }));
}

function zoneName(direction, nameKey) {
  return translate('maps.default.zoneNames.format', {
    direction: translate('maps.default.zoneNames.' + direction),
    name: translate(nameKey),
  });
}

// zones 按 game_id 排列，id 是每张地图从 1 开始的区域编号。
export const MAPS_DATA = [
  (() => {
    const mapId = 0;
    const mapName = translate("maps.armsFactory.mapName");
    const mapNameEn = translateEn("maps.armsFactory.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/thumb/4/44/bk8sfefxhz54qr2uxqq6grugfshrczs.png/750px-%E5%86%9B%E5%B7%A5%E5%8E%82_%E4%BF%AF%E8%A7%86%E5%9B%BE_%E5%85%A8.png';
    const mapSize = [750, 644];

    const game_id = 6;
    const scaleRange = [0.31, 0.46];
    const rotateWorldAxes = true;

    const widthM = 166.2;
    const zonesInfo = [27, 30, 226.1, 197, 3, 3];
    const zones = [
      { id: '1', game_id: '1', name: zoneName("topLeft", "maps.armsFactory.zoneNames.zoneNames1") },
      { id: '2', game_id: '2', name: zoneName("topCenter", "maps.armsFactory.zoneNames.zoneNames2") },
      { id: '3', game_id: '3', name: zoneName("topRight", "maps.armsFactory.zoneNames.zoneNames3") },
      { id: '4', game_id: '4', name: zoneName("midLeft", "maps.armsFactory.zoneNames.zoneNames4") },
      { id: '5', game_id: '5', name: zoneName("center", "maps.armsFactory.zoneNames.zoneNames5") },
      { id: '6', game_id: '6', name: zoneName("midRight", "maps.armsFactory.zoneNames.zoneNames6") },
      { id: '7', game_id: '7', name: zoneName("bottomLeft", "maps.armsFactory.zoneNames.zoneNames7") },
      { id: '8', game_id: '8', name: zoneName("bottomCenter", "maps.armsFactory.zoneNames.zoneNames8") },
      { id: '9', game_id: '9', name: zoneName("bottomRight", "maps.armsFactory.zoneNames.zoneNames9") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1oauC6kEy9', 'https://v.douyin.com/b_OabxYks7k/'];

    const ciphers = [
      { id: 'M_4', pos_id: 61408, name: translate("maps.armsFactory.cipher.m4.name"), location: [283.5, 529.1], feature: translate("maps.armsFactory.cipher.m4.feature"), locked: true },
      { id: 'M_1', pos_id: 61413, name: translate("maps.armsFactory.cipher.m1.name"), location: [444.0, 102.7], feature: translate("maps.armsFactory.cipher.m1.feature") },
      { id: 'M_2', pos_id: 61407, name: translate("maps.armsFactory.cipher.m2.name"), location: [459.4, 296.6], feature: translate("maps.armsFactory.cipher.m2.feature") },
      { id: 'M_3', pos_id: 61404, name: translate("maps.armsFactory.cipher.m3.name"), location: [398.5, 377.5], feature: translate("maps.armsFactory.cipher.m3.feature") },
      { id: 'E_1', pos_id: 61402, name: translate("maps.armsFactory.cipher.e1.name"), location: [576.1, 174.5], feature: translate("maps.armsFactory.cipher.e1.feature") },
      { id: 'E_2', pos_id: 61411, name: translate("maps.armsFactory.cipher.e2.name"), location: [606.2, 259.8], feature: translate("maps.armsFactory.cipher.e2.feature") },
      { id: 'E_3', pos_id: 61405, name: translate("maps.armsFactory.cipher.e3.name"), location: [544.5, 522.9], feature: translate("maps.armsFactory.cipher.e3.feature") },
      { id: 'E_4', pos_id: 61412, name: translate("maps.armsFactory.cipher.e4.name"), location: [502.9, 568.8], feature: translate("maps.armsFactory.cipher.e4.feature") },
      { id: 'W_1', pos_id: 61409, name: translate("maps.armsFactory.cipher.w1.name"), location: [240.8, 85.0], feature: translate("maps.armsFactory.cipher.w1.feature") },
      { id: 'W_2', pos_id: 61406, name: translate("maps.armsFactory.cipher.w2.name"), location: [250.7, 192.7], feature: translate("maps.armsFactory.cipher.w2.feature") },
      { id: 'W_3', pos_id: 61401, name: translate("maps.armsFactory.cipher.w3.name"), location: [182.0, 248.8], feature: translate("maps.armsFactory.cipher.w3.feature") },
      { id: 'W_4', pos_id: 61410, name: translate("maps.armsFactory.cipher.w4.name"), location: [107.7, 486.3], feature: translate("maps.armsFactory.cipher.w4.feature") },
    ];

    const cipherCombinations = [
      ['M_4', 'M_1', 'M_3', 'W_4', 'W_1', 'E_2', 'E_4'],
      ['M_4', 'M_2', 'W_4', 'W_1', 'W_2', 'E_2', 'E_4'],
      ['M_4', 'M_1', 'M_3', 'W_4', 'W_2', 'E_1', 'E_4'],
      ['M_4', 'M_2', 'M_3', 'W_1', 'W_3', 'E_1', 'E_3'],
      ['M_4', 'M_1', 'M_3', 'W_4', 'W_3', 'E_2', 'E_3']
    ];

    const cipherAll = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.armsFactory.fixedHint");
    const hints = [
      translate("maps.armsFactory.hint.hint0"),
      translate("maps.armsFactory.hint.hint1"),
      translate("maps.armsFactory.hint.hint0"),
      translate("maps.armsFactory.hint.hint3"),
      translate("maps.armsFactory.hint.hint0")
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [684.6, 249.2], location_lock: [682, 260] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [51.4, 321.5], location_lock: [45, 300] },
    ];

    const dungeons = [[388.5, 556.5], [176.0, 138.1], [432.9, 287.0]];

    const rocketChairs = [
      { id: '1', location: [117.1, 138.3], name: translate("maps.armsFactory.rocketChair.rc1.name") },
      { id: '2', location: [122.8, 561.9], name: translate("maps.armsFactory.rocketChair.rc2.name") },
      { id: '3', location: [128.0, 220.1], name: translate("maps.armsFactory.rocketChair.rc3.name") },
      { id: '4', location: [128.0, 220.1], name: translate("maps.armsFactory.rocketChair.rc4.name") },
      { id: '5', location: [190.9, 325.5], name: translate("maps.armsFactory.rocketChair.rc5.name") },
      { id: '6', location: [215.5, 136.5], name: translate("maps.armsFactory.rocketChair.rc6.name") },
      { id: '7', location: [232.8, 560.1], name: translate("maps.armsFactory.rocketChair.rc7.name") },
      { id: '8', location: [290.7, 317.9], name: translate("maps.armsFactory.rocketChair.rc8.name") },
      { id: '9', location: [329.7, 118.9], name: translate("maps.armsFactory.rocketChair.rc9.name") },
      { id: '10', location: [379.2, 367.5], name: translate("maps.armsFactory.rocketChair.rc10.name") },
      { id: '11', location: [407.3, 549.1], name: translate("maps.armsFactory.rocketChair.rc11.name") },
      { id: '12', location: [415.8, 221.6], name: translate("maps.armsFactory.rocketChair.rc12.name") },
      { id: '13', location: [475.9, 159.6], name: translate("maps.armsFactory.rocketChair.rc13.name") },
      { id: '14', location: [532.2, 282.2], name: translate("maps.armsFactory.rocketChair.rc14.name") },
      { id: '15', location: [602.5, 113.0], name: translate("maps.armsFactory.rocketChair.rc15.name") },
      { id: '16', location: [618.9, 567.0], name: translate("maps.armsFactory.rocketChair.rc16.name") },
      { id: '17', location: [670.9, 362.7], name: translate("maps.armsFactory.rocketChair.rc17.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['15', '14', '5', '17', '10', '11', '7', '2', '16'],
      sets: [
        ['6', '13', '3'],
        ['9', '1'],
        ['6', '1', '12'],
        ['9', '12', '4'],
        ['9', '1', '8'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);


    const lockers = [
      { location: [201.8, 596.6], model_name: 'dm65_scene_cabinet_01_3460' },
      { location: [404.5, 370.1], model_name: 'dm65_scene_cabinet_01_34631' },
      { location: [380.1, 571.1], model_name: 'dm65_scene_cabinet_01_34652' },
      { location: [264.8, 600.8], model_name: 'dm65_scene_cabinet_01_3466' },
      { location: [620.9, 195.4], model_name: 'dm65_scene_cabinet_01_3468' },
      { location: [676.3, 178.3], model_name: 'dm65_scene_cabinet_01_3473' },
      { location: [553.6, 117.1], model_name: 'dm65_scene_cabinet_01_3477' },
      { location: [597.8, 204.6], model_name: 'dm65_scene_cabinet_01_3480' },
      { location: [313.4, 183.1], model_name: 'dm65_scene_cabinet_01_3481' },
      { location: [136.3, 179.2], model_name: 'dm65_scene_cabinet_01_3482' },
    ];

    const chests = [[129.3, 139.5], [570.4, 186.2], [201.8, 302.7], [381.9, 357.0]];

    const basements = {
      basement_1: {
        rocketChairs: [[516.7, -33, 467.5], [564.9, -33, 487.4], [548.3, -33, 491.5], [526.5, -33, 499.0]],
        lockers: [[508.6, -32.9, 495.1], [515.5, -32.9, 495.1], [534.1, -32.9, 452.1]],
        chests: [[546.9, -33, 457.4]],
      },
      basement_2: {
        rocketChairs: [[277.1, -33, 217.2], [314.5, -33, 220.6], [321.9, -33, 249.2], [286.1, -33, 253.2]],
        lockers: [[273.2, -32.6, 244.3], [279.0, -32.6, 244.3], [297.3, -32.6, 201.7], [303.1, -32.6, 201.7]],
        chests: [[343.1, -33, 229.3]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [132, 344] },
        { id: 's_2', location: [143, 235] },
        { id: 's_3', location: [156, 262] },
        { id: 's_4', location: [212, 238] },
        { id: 's_5', location: [292, 250] },
        { id: 's_6', location: [316, 376] },
        { id: 's_7', location: [366, 382] },
        { id: 's_8', location: [400, 200] },
        { id: 's_9', location: [403, 496] },
        { id: 's_10', location: [408, 272] },
        { id: 's_11', location: [440, 594] },
        { id: 's_12', location: [456, 132] },
        { id: 's_13', location: [498, 452] },
        { id: 's_14', location: [542, 306] },
        { id: 's_15', location: [630, 414] },
        { id: 's_16', location: [672, 182] },
      ],
      hunter: [
        { id: 'h_1', location: [105, 556] },
        { id: 'h_2', location: [150, 345] },
        { id: 'h_3', location: [248, 272] },
        { id: 'h_4', location: [430, 450] },
        { id: 'h_5', location: [450, 136] },
        { id: 'h_6', location: [556, 212] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_2', 's_5', 's_7', 's_13'], hunter: 'h_6' },
      { survivor: ['s_1', 's_5', 's_8', 's_16'], hunter: 'h_4' },
      { survivor: ['s_3', 's_6', 's_9', 's_11'], hunter: 'h_1' },
      { survivor: ['s_12', 's_10', 's_9', 's_11'], hunter: 'h_2' },
      { survivor: ['s_12', 's_14', 's_9', 's_15'], hunter: 'h_3' },
      { survivor: ['s_1', 's_4', 's_6', 's_13'], hunter: 'h_5' },
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[348, 551], [389, 144]],
      photographer: [
        { p: [201, 266], d: [0.32, 0.21] },
        { p: [462, 139], d: [-0.01, -0.38] },
        { p: [351, 364], d: [-0.38, 0] },
        { p: [522, 518], d: [0, -0.38] },
        { p: [272, 172], d: [0, -0.38] },
        { p: [442, 308], d: [-0.38, 0] },
        { p: [296, 507], d: [-0.19, 0.33] },
        { p: [233, 110], d: [-0.38, 0] },
        { p: [240, 450], d: [0.38, 0] },
        { p: [607, 248], d: [-0.36, -0.13] },
        { p: [479, 585], d: [0.37, -0.1] },
        { p: [132, 566], d: [0.01, 0.38] },
        { p: [619, 556], d: [-0.37, -0.09] },
        { p: [131, 383], d: [-0.3, 0.23] },
        { p: [157, 217], d: [-0.38, -0.01] },
      ],
      madEyes: [
        { p: [223, 547], d: [0.38, 0.00] },
        { p: [606, 529], d: [0.15, -0.35] },
        { p: [466, 144], d: [0.10, 0.37] },
        { p: [526, 388], d: [-0.29, -0.24] },
        { p: [387, 509], d: [-0.00, -0.38] },
        { p: [647, 212], d: [-0.00, -0.38] },
        { p: [262, 128], d: [0.10, 0.37] },
        { p: [351, 309], d: [0.38, 0.00] },
        { p: [100, 121], d: [-0.05, -0.38] },
        { p: [118, 301], d: [-0.25, 0.29] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests,
      basements, spawnPoints, spawnPointCombinations, fixedSpawns,
      deduction: (() => {
        const { fixed, region, exactly, either } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.armsFactory.cipher.e1.name"), translate("maps.armsFactory.cipher.e2.name"), translate("maps.armsFactory.cipher.e3.name"), translate("maps.armsFactory.cipher.e4.name")];
        const CIPHERS_MIDDLE = [translate("maps.armsFactory.cipher.m1.name"), translate("maps.armsFactory.cipher.m2.name"), translate("maps.armsFactory.cipher.m3.name"), translate("maps.armsFactory.cipher.m4.name")];
        const CIPHERS_WEST = [translate("maps.armsFactory.cipher.w1.name"), translate("maps.armsFactory.cipher.w2.name"), translate("maps.armsFactory.cipher.w3.name"), translate("maps.armsFactory.cipher.w4.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.armsFactory.cipher.m4.name")] }),
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 2 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 3 }),
          either({ cipherNames: [translate("maps.armsFactory.cipher.e1.name"), translate("maps.armsFactory.cipher.e2.name")] }),
          either({ cipherNames: [translate("maps.armsFactory.cipher.e3.name"), translate("maps.armsFactory.cipher.e4.name")] }),
          either({ cipherNames: [translate("maps.armsFactory.cipher.m2.name"), translate("maps.armsFactory.cipher.m1.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.armsFactory.cipher.w4.name"), translate("maps.armsFactory.cipher.m3.name"), translate("maps.armsFactory.cipher.m2.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.armsFactory.cipher.m1.name"), translate("maps.armsFactory.cipher.w1.name"), translate("maps.armsFactory.cipher.w2.name"), translate("maps.armsFactory.cipher.w3.name")] }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 1;
    const mapName = translate("maps.sacredHeartHospital.mapName");
    const mapNameEn = translateEn("maps.sacredHeartHospital.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/6/64/1znuvz3676hq8xyjdd26vxz99l3n3ds.png';
    const mapSize = [644, 604];

    const game_id = 18;
    const scaleRange = [0.29, 0.44];
    const rotateWorldAxes = true;

    const widthM = 151.5;
    const zonesInfo = [65.5, 19.5, 188, 174.5, 3, 3];
    const zones = [
      { id: '1', game_id: '19', name: zoneName("topLeft", "maps.sacredHeartHospital.zoneNames.zoneNames19") },
      { id: '2', game_id: '20', name: zoneName("topCenter", "maps.sacredHeartHospital.zoneNames.zoneNames20") },
      { id: '3', game_id: '21', name: zoneName("topRight", "maps.sacredHeartHospital.zoneNames.zoneNames21") },
      { id: '4', game_id: '22', name: zoneName("midLeft", "maps.sacredHeartHospital.zoneNames.zoneNames22") },
      { id: '5', game_id: '23', name: zoneName("center", "maps.sacredHeartHospital.zoneNames.zoneNames23") },
      { id: '6', game_id: '24', name: zoneName("midRight", "maps.sacredHeartHospital.zoneNames.zoneNames24") },
      { id: '7', game_id: '25', name: zoneName("bottomLeft", "maps.sacredHeartHospital.zoneNames.zoneNames25") },
      { id: '8', game_id: '26', name: zoneName("bottomCenter", "maps.sacredHeartHospital.zoneNames.zoneNames26") },
      { id: '9', game_id: '27', name: zoneName("bottomRight", "maps.sacredHeartHospital.zoneNames.zoneNames27") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV117tB6pE5R', 'https://v.douyin.com/WLJ-VhInJbE'];

    const ciphers = [
      { id: 'A_1', pos_id: 82010, name: translate("maps.sacredHeartHospital.cipher.a1.name"), location: [355.8, 296.8], floor: 'upper', feature: translate("maps.sacredHeartHospital.cipher.a1.feature") },
      { id: 'A_2', pos_id: 82004, name: translate("maps.sacredHeartHospital.cipher.a2.name"), location: [324.2, 396.3], feature: translate("maps.sacredHeartHospital.cipher.a2.feature") },
      { id: 'B_1', pos_id: 82006, name: translate("maps.sacredHeartHospital.cipher.b1.name"), location: [510.4, 145.9], feature: translate("maps.sacredHeartHospital.cipher.b1.feature") },
      { id: 'B_2', pos_id: 82005, name: translate("maps.sacredHeartHospital.cipher.b2.name"), location: [377.6, 75.8], feature: translate("maps.sacredHeartHospital.cipher.b2.feature") },
      { id: 'B_3', pos_id: 82008, name: translate("maps.sacredHeartHospital.cipher.b3.name"), location: [247.8, 94.9], feature: translate("maps.sacredHeartHospital.cipher.b3.feature") },
      { id: 'C_1', pos_id: 82011, name: translate("maps.sacredHeartHospital.cipher.c1.name"), location: [149.1, 202.1], feature: translate("maps.sacredHeartHospital.cipher.c1.feature") },
      { id: 'C_2', pos_id: 82003, name: translate("maps.sacredHeartHospital.cipher.c2.name"), location: [128.9, 414.9], feature: translate("maps.sacredHeartHospital.cipher.c2.feature") },
      { id: 'C_3', pos_id: 82002, name: translate("maps.sacredHeartHospital.cipher.c3.name"), location: [226.0, 480.0], feature: translate("maps.sacredHeartHospital.cipher.c3.feature") },
      { id: 'D_1', pos_id: 82007, name: translate("maps.sacredHeartHospital.cipher.d1.name"), location: [421.7, 469.8], feature: translate("maps.sacredHeartHospital.cipher.d1.feature") },
      { id: 'D_2', pos_id: 82009, name: translate("maps.sacredHeartHospital.cipher.d2.name"), location: [518.8, 506.3], feature: translate("maps.sacredHeartHospital.cipher.d2.feature") },
      { id: 'D_3', pos_id: 82001, name: translate("maps.sacredHeartHospital.cipher.d3.name"), location: [527.0, 345.9], feature: translate("maps.sacredHeartHospital.cipher.d3.feature") },
    ];

    const cipherCombinations = [
      ['A_2', 'B_1', 'B_3', 'C_1', 'C_2', 'D_1', 'D_3'],
      ['A_2', 'B_2', 'B_3', 'C_1', 'C_3', 'D_2', 'D_3'],
      ['A_1', 'B_1', 'B_3', 'C_2', 'C_3', 'D_1', 'D_3'],
      ['A_1', 'B_1', 'B_2', 'C_1', 'C_3', 'D_1', 'D_2'],
      ['A_2', 'B_1', 'B_2', 'C_1', 'C_2', 'D_1', 'D_2']
    ];

    const cipherAll = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.sacredHeartHospital.fixedHint");
    const hints = [
      '',
      translate("maps.sacredHeartHospital.hint.hint1"),
      translate("maps.sacredHeartHospital.hint.hint2"),
      translate("maps.sacredHeartHospital.hint.hint3"),
      translate("maps.sacredHeartHospital.hint.hint4")
    ];

    const escapeDoors = [
      { game_id: '2', name: translate("maps.default.escapeDoor.mainEntrance"), location: [321.8, 533.0], location_lock: [311, 530] },
      { game_id: '1', name: translate("maps.default.escapeDoor.sideEntrance"), location: [610.5, 88.9], location_lock: [615, 104] },
    ];

    const dungeons = [[144.9, 325.0], [510.5, 483.9], [579.1, 300.3]];

    const rocketChairs = [
      { id: '1', location: [137.0, 471.3], name: translate("maps.sacredHeartHospital.rocketChair.rc1.name") },
      { id: '2', location: [149.4, 222.1], name: translate("maps.sacredHeartHospital.rocketChair.rc2.name") },
      { id: '3', location: [241.2, 412.1], name: translate("maps.sacredHeartHospital.rocketChair.rc3.name") },
      { id: '4', location: [242.2, 322.0], name: translate("maps.sacredHeartHospital.rocketChair.rc4.name") },
      { id: '5', location: [243.7, 140.6], name: translate("maps.sacredHeartHospital.rocketChair.rc5.name") },
      { id: '6', location: [278.7, 505.1], name: translate("maps.sacredHeartHospital.rocketChair.rc6.name") },
      { id: '7', location: [343.4, 171.6], name: translate("maps.sacredHeartHospital.rocketChair.rc7.name") },
      { id: '8', location: [361.1, 60.9], name: translate("maps.sacredHeartHospital.rocketChair.rc8.name") },
      { id: '9', location: [424.4, 503.1], name: translate("maps.sacredHeartHospital.rocketChair.rc9.name") },
      { id: '10', location: [486.6, 397.5], name: translate("maps.sacredHeartHospital.rocketChair.rc10.name") },
      { id: '11', location: [538.5, 114.5], name: translate("maps.sacredHeartHospital.rocketChair.rc11.name") },
      { id: '12', location: [545.0, 396.2], name: translate("maps.sacredHeartHospital.rocketChair.rc12.name") },
      { id: '13', location: [552.0, 503.3], name: translate("maps.sacredHeartHospital.rocketChair.rc13.name") },
      { id: '14', location: [588.2, 307.3], name: translate("maps.sacredHeartHospital.rocketChair.rc14.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['8', '11', '5', '7', '2', '14', '4', '3', '1', '13', '6'],
      sets: [
        ['12', '9'],
        ['10', '9'],
        ['12', '10'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [154.3, 304.4], model_name: 'dm65_scene_cabinet_01_3893' },
      { location: [266.9, 46.5], model_name: 'dm65_scene_cabinet_01_3894' },
      { location: [574.5, 277.4], model_name: 'dm65_scene_cabinet_01_3895' },
      { location: [101.6, 295.1], model_name: 'dm65_scene_cabinet_01_3897' },
    ];

    const chests = [[239.6, 57.4], [292.3, 107.6], [373.1, 1, 194.8], [149.9, 344.8], [390.9, 348.2], [365.2, 475.8], [563.1, 495.3]];

    const basements = {
      basement_1: {
        rocketChairs: [[295.6, -28, 281.5], [302.7, -28, 290.7], [312.1, -28, 297.6], [279.6, -28, 322.6]],
        lockers: [[326.1, -27.7, 320.0], [329.9, -27.7, 323.9]],
        chests: [[267.0, -28, 278.5]],
      },
      basement_2: {
        rocketChairs: [[505.3, -31, 141.4], [474.9, -31, 156.1], [475.2, -31, 169.2], [476.1, -31, 183.5]],
        lockers: [[483.3, -30.8, 124.8], [483.3, -30.8, 130.5]],
        chests: [[514.4, -31, 178.4]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [192, 475] },
        { id: 's_2', location: [200, 113] },
        { id: 's_3', location: [229, 305] },
        { id: 's_4', location: [250, 72] },
        { id: 's_5', location: [266, 220] },
        { id: 's_6', location: [291, 343] },
        { id: 's_7', location: [317, 49] },
        { id: 's_8', location: [347, 466] },
        { id: 's_9', location: [361, 336] },
        { id: 's_10', location: [362, 87] },
        { id: 's_11', location: [395, 482] },
        { id: 's_12', location: [420, 309] },
        { id: 's_13', location: [443, 179] },
        { id: 's_14', location: [482, 298] },
        { id: 's_15', location: [487, 202] },
        { id: 's_16', location: [516, 92] },
      ],
      hunter: [
        { id: 'h_1', location: [167, 179] },
        { id: 'h_2', location: [181, 305] },
        { id: 'h_3', location: [252, 46] },
        { id: 'h_4', location: [370, 302] },
        { id: 'h_5', location: [433, 41] },
        { id: 'h_6', location: [537, 398] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_4', 's_10', 's_12', 's_11'], hunter: 'h_2' },
      { survivor: ['s_13', 's_9', 's_8', 's_1'], hunter: 'h_1' },
      { survivor: ['s_16', 's_15', 's_3', 's_9'], hunter: 'h_3' },
      { survivor: ['s_2', 's_5', 's_14', 's_9'], hunter: 'h_5' },
      { survivor: ['s_16', 's_13', 's_5', 's_6'], hunter: 'h_6' },
      { survivor: ['s_7', 's_16', 's_2', 's_1'], hunter: 'h_4' },
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[395, 454], [250, 202]],
      photographer: [
        { p: [537, 366], d: [0.00, 0.36] },
        { p: [272, 509], d: [0.00, 0.36] },
        { p: [178, 384], d: [-0.03, -0.36] },
        { p: [312, 385], d: [0.36, -0.02] },
        { p: [401, 58], d: [0.36, -0.00] },
        { p: [511, 179], d: [-0.00, -0.36] },
        { p: [441, 444], d: [-0.14, -0.33] },
        { p: [196, 111], d: [-0.23, -0.27] },
        { p: [516, 485], d: [-0.36, 0.00] },
        { p: [177, 181], d: [0.03, 0.36] },
        { p: [129, 469], d: [-0.03, -0.36] },
        { p: [329, 165], d: [0.11, -0.34] },
        { p: [235, 281], d: [-0.32, -0.16] },
        { p: [379, 314], d: [-0.36, 0.00] },
        { p: [302, 79], d: [-0.36, 0.00] },
      ],
      madEyes: [
        { p: [321, 299], d: [0.03, 0.36] },
        { p: [375, 111], d: [0.36, -0.00] },
        { p: [556, 131], d: [-0.36, 0.02] },
        { p: [554, 377], d: [0.26, -0.25] },
        { p: [469, 464], d: [-0.32, 0.16] },
        { p: [239, 127], d: [0.08, -0.35] },
        { p: [296, 505], d: [-0.03, -0.36] },
        { p: [484, 254], d: [-0.24, -0.27] },
        { p: [132, 439], d: [0.01, -0.36] },
        { p: [157, 263], d: [0.17, -0.31] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests,
      basements, spawnPoints, spawnPointCombinations, fixedSpawns,
      deduction: (() => {
        const { exactly, either, same, atLeast1, chain } = dedHelpers(ciphers);
        const rules = [
          either({ cipherNames: [translate("maps.sacredHeartHospital.cipher.a1.name"), translate("maps.sacredHeartHospital.cipher.a2.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.sacredHeartHospital.cipher.b1.name"), translate("maps.sacredHeartHospital.cipher.b2.name"), translate("maps.sacredHeartHospital.cipher.b3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.sacredHeartHospital.cipher.c1.name"), translate("maps.sacredHeartHospital.cipher.c2.name"), translate("maps.sacredHeartHospital.cipher.c3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.sacredHeartHospital.cipher.d1.name"), translate("maps.sacredHeartHospital.cipher.d2.name"), translate("maps.sacredHeartHospital.cipher.d3.name")] }),
          same({ cipherNames: [translate("maps.sacredHeartHospital.cipher.b1.name"), translate("maps.sacredHeartHospital.cipher.d1.name")] }),
          same({ cipherNames: [translate("maps.sacredHeartHospital.cipher.b2.name"), translate("maps.sacredHeartHospital.cipher.d2.name")] }),
          same({ cipherNames: [translate("maps.sacredHeartHospital.cipher.b3.name"), translate("maps.sacredHeartHospital.cipher.d3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.sacredHeartHospital.cipher.a2.name"), translate("maps.sacredHeartHospital.cipher.c3.name"), translate("maps.sacredHeartHospital.cipher.d1.name")] }),
          atLeast1({ cipherNames: [translate("maps.sacredHeartHospital.cipher.c1.name"), translate("maps.sacredHeartHospital.cipher.b1.name")] }),
          chain({
            name: translate("deduction.rule.type.chain.sacredHeartHospital"),
            cipherNames: [translate("maps.sacredHeartHospital.cipher.b1.name"), translate("maps.sacredHeartHospital.cipher.b2.name"), translate("maps.sacredHeartHospital.cipher.b3.name"), translate("maps.sacredHeartHospital.cipher.c1.name"), translate("maps.sacredHeartHospital.cipher.c2.name"),
            translate("maps.sacredHeartHospital.cipher.c3.name"), translate("maps.sacredHeartHospital.cipher.d1.name"), translate("maps.sacredHeartHospital.cipher.d2.name"), translate("maps.sacredHeartHospital.cipher.d3.name")],
            suffix: 'circleNoTwoAbsent',
            mode: 'no', cyclic: true
          }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 2;
    const mapName = translate("maps.theRedChurch.mapName");
    const mapNameEn = translateEn("maps.theRedChurch.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/2/21/tqsaom4k0h9tijgczzutlq6tyatxtty.png';
    const mapSize = [596, 599];

    const game_id = 11;
    const scaleRange = [0.26, 0.40];
    const rotateWorldAxes = false;

    const widthM = 153.5;
    const zonesInfo = [72.5, 104.3, 163.7, 141.7, 3, 3];
    const zones = [
      { id: '1', game_id: '10', name: zoneName("topLeft", "maps.theRedChurch.zoneNames.zoneNames10") },
      { id: '2', game_id: '11', name: zoneName("topCenter", "maps.theRedChurch.zoneNames.zoneNames11") },
      { id: '3', game_id: '12', name: zoneName("topRight", "maps.theRedChurch.zoneNames.zoneNames12") },
      { id: '4', game_id: '13', name: zoneName("midLeft", "maps.theRedChurch.zoneNames.zoneNames13") },
      { id: '5', game_id: '14', name: zoneName("center", "maps.theRedChurch.zoneNames.zoneNames14") },
      { id: '6', game_id: '15', name: zoneName("midRight", "maps.theRedChurch.zoneNames.zoneNames15") },
      { id: '7', game_id: '16', name: zoneName("bottomLeft", "maps.theRedChurch.zoneNames.zoneNames16") },
      { id: '8', game_id: '17', name: zoneName("bottomCenter", "maps.theRedChurch.zoneNames.zoneNames17") },
      { id: '9', game_id: '18', name: zoneName("bottomRight", "maps.theRedChurch.zoneNames.zoneNames18") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV169Y66PEiS', 'https://v.douyin.com/t7aa5IHJh9M'];

    const ciphers = [
      { id: 'E_4', pos_id: 11011, name: translate("maps.theRedChurch.cipher.e4.name"), location: [527.2, 435.0], feature: translate("maps.theRedChurch.cipher.e4.feature"), locked: true },
      { id: 'E_1', pos_id: 11008, name: translate("maps.theRedChurch.cipher.e1.name"), location: [443.7, 160.2], feature: translate("maps.theRedChurch.cipher.e1.feature") },
      { id: 'E_2', pos_id: 11010, name: translate("maps.theRedChurch.cipher.e2.name"), location: [511.0, 242.2], feature: translate("maps.theRedChurch.cipher.e2.feature") },
      { id: 'E_3', pos_id: 11002, name: translate("maps.theRedChurch.cipher.e3.name"), location: [401.3, 271.7], feature: translate("maps.theRedChurch.cipher.e3.feature") },
      { id: 'M_1', pos_id: 11007, name: translate("maps.theRedChurch.cipher.m1.name"), location: [287.0, 142.7], feature: translate("maps.theRedChurch.cipher.m1.feature") },
      { id: 'M_2', pos_id: 11009, name: translate("maps.theRedChurch.cipher.m2.name"), location: [296.2, 313.1], feature: translate("maps.theRedChurch.cipher.m2.feature") },
      { id: 'M_3', pos_id: 11004, name: translate("maps.theRedChurch.cipher.m3.name"), location: [341.8, 498.9], feature: translate("maps.theRedChurch.cipher.m3.feature") },
      { id: 'W_1', pos_id: 11006, name: translate("maps.theRedChurch.cipher.w1.name"), location: [121.3, 177.2], feature: translate("maps.theRedChurch.cipher.w1.feature") },
      { id: 'W_2', pos_id: 11005, name: translate("maps.theRedChurch.cipher.w2.name"), location: [167.9, 239.9], feature: translate("maps.theRedChurch.cipher.w2.feature") },
      { id: 'W_3', pos_id: 11001, name: translate("maps.theRedChurch.cipher.w3.name"), location: [130.5, 355.8], feature: translate("maps.theRedChurch.cipher.w3.feature") },
      { id: 'W_4', pos_id: 11003, name: translate("maps.theRedChurch.cipher.w4.name"), location: [128.2, 475.2], feature: translate("maps.theRedChurch.cipher.w4.feature") },
    ];

    const cipherCombinations = [
      ['E_4', 'E_3', 'M_1', 'M_3', 'W_1', 'W_3', 'W_4'],
      ['E_4', 'E_1', 'M_2', 'M_3', 'W_1', 'W_2', 'W_4'],
      ['E_4', 'E_1', 'E_3', 'M_1', 'M_2', 'W_1', 'W_4'],
      ['E_4', 'E_1', 'E_2', 'M_2', 'M_3', 'W_1', 'W_3'],
      ['E_4', 'E_2', 'M_1', 'M_2', 'M_3', 'W_2', 'W_4']
    ];

    const cipherAll = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.theRedChurch.fixedHint");
    const hints = [
      translate("maps.theRedChurch.hint.hint0"),
      translate("maps.theRedChurch.hint.hint1"),
      translate("maps.theRedChurch.hint.hint2"),
      '',
      translate("maps.theRedChurch.hint.hint4")
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [296.3, 546.4], location_lock: [283, 543] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [473.7, 95.7], location_lock: [488, 90] },
    ];

    const dungeons = [[119.6, 476.6], [415.9, 419.2], [536.7, 228.2]];

    // 狂欢之椅（回放数据提取）：fixed 固定椅，sets 随机椅刷点组，basements 两处地下室各4把
    const rocketChairs = [
      { id: '1', location: [134.8, 411.3], name: translate("maps.theRedChurch.rocketChair.rc1.name") },
      { id: '2', location: [155.2, 275.8], name: translate("maps.theRedChurch.rocketChair.rc2.name") },
      { id: '3', location: [166.7, 143.9], name: translate("maps.theRedChurch.rocketChair.rc3.name") },
      { id: '4', location: [210.4, 500.1], name: translate("maps.theRedChurch.rocketChair.rc4.name") },
      { id: '5', location: [212.9, 346.0], name: translate("maps.theRedChurch.rocketChair.rc5.name") },
      { id: '6', location: [253.3, 170.7], name: translate("maps.theRedChurch.rocketChair.rc6.name") },
      { id: '7', location: [266.6, 449.3], name: translate("maps.theRedChurch.rocketChair.rc7.name") },
      { id: '8', location: [348.4, 75.5], name: translate("maps.theRedChurch.rocketChair.rc8.name") },
      { id: '9', location: [354.0, 181.4], name: translate("maps.theRedChurch.rocketChair.rc9.name") },
      { id: '10', location: [355.8, 439.9], name: translate("maps.theRedChurch.rocketChair.rc10.name") },
      { id: '11', location: [381.9, 375.0], name: translate("maps.theRedChurch.rocketChair.rc11.name") },
      { id: '12', location: [431.4, 174.4], name: translate("maps.theRedChurch.rocketChair.rc12.name") },
      { id: '13', location: [444.7, 306.4], name: translate("maps.theRedChurch.rocketChair.rc13.name") },
      { id: '14', location: [451.2, 226.0], name: translate("maps.theRedChurch.rocketChair.rc14.name") },
      { id: '15', location: [506.8, 184.6], name: translate("maps.theRedChurch.rocketChair.rc15.name") },
      { id: '16', location: [510.9, 440.6], name: translate("maps.theRedChurch.rocketChair.rc16.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['5', '16', '7'],
      sets: [
        ['8', '12', '14', '13', '1', '10', '4', '3'],
        ['6', '12', '9', '2', '13', '11', '4', '3'],
        ['8', '6', '15', '14', '2', '11', '1', '10', '3'],
        ['8', '12', '14', '13', '1', '10', '9', '2'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [546.6, 139.2], model_name: 'dm65_scene_cabinet_01_2221' },
      { location: [126.6, 297.9], model_name: 'dm65_scene_cabinet_01_2222' },
      { location: [419.5, 148.1], model_name: 'dm65_scene_cabinet_01_2224' },
      { location: [515.5, 255.3], model_name: 'dm65_scene_cabinet_01_2225' },
      { location: [358.2, 518.4], model_name: 'dm65_scene_cabinet_01_2226' },
      { location: [201.3, 499.2], model_name: 'dm65_scene_cabinet_01_2227' },
      { location: [432.3, 286.3], model_name: 'dm65_scene_cabinet_01_2228' },
      { location: [245.3, 259.6], model_name: 'dm65_scene_cabinet_01_2229' },
      { location: [327.0, 154.3], model_name: 'dm65_scene_cabinet_01_2230' },
      { location: [479.2, 223.2], model_name: 'dm65_scene_cabinet_01_2234' },
    ];

    const chests = [[152.8, 142.5], [144.7, 260.7], [441.5, 369.6], [132.4, 380.6], [138.0, 470.2], [524.6, 476.7], [330.0, 497.3]];

    const basements = {
      basement_1: {
        rocketChairs: [[310.4, -25, 306.5], [310.3, -25, 314.9], [310.3, -25, 323.5], [310.3, -25, 331.5]],
        lockers: [[269.8, -25.7, 327.5], [269.8, -25.7, 322.5], [306.6, -25.7, 348.3], [306.6, -25.7, 343.2]],
        chests: [[294.4, -25, 289.2]],
      },
      basement_2: {
        rocketChairs: [[287.9, -28, 175.2], [295.9, -28, 175.2], [303.8, -28, 175.2], [312.5, -28, 175.1]],
        lockers: [[260.6, -28.0, 171.5], [292.8, -28.0, 134.1], [298.1, -28.0, 134.1]],
        chests: [[331.3, -28, 160.7]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [112, 480] },
        { id: 's_2', location: [138, 436] },
        { id: 's_3', location: [150, 277] },
        { id: 's_4', location: [150, 284] },
        { id: 's_5', location: [184, 236] },
        { id: 's_6', location: [207, 426] },
        { id: 's_7', location: [211, 304] },
        { id: 's_8', location: [212, 195] },
        { id: 's_9', location: [253, 101] },
        { id: 's_10', location: [295, 355] },
        { id: 's_11', location: [295, 520] },
        { id: 's_12', location: [297, 177] },
        { id: 's_13', location: [370, 195] },
        { id: 's_14', location: [370, 483] },
        { id: 's_15', location: [388, 295] },
        { id: 's_16', location: [401, 236] },
        { id: 's_17', location: [439, 165] },
        { id: 's_18', location: [447, 385] },
        { id: 's_19', location: [485, 243] },
        { id: 's_20', location: [510, 195] },
        { id: 's_21', location: [514, 189] },
        { id: 's_22', location: [519, 313] },
      ],
      hunter: [
        { id: 'h_1', location: [114, 481] },
        { id: 'h_2', location: [236, 478] },
        { id: 'h_3', location: [296, 319] },
        { id: 'h_4', location: [401, 365] },
        { id: 'h_5', location: [428, 447] },
        { id: 'h_6', location: [501, 440] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_20', 's_16', 's_10', 's_11'], hunter: 'h_6' },
      { survivor: ['s_13', 's_19', 's_7', 's_6'], hunter: 'h_5' },
      { survivor: ['s_12', 's_21', 's_5', 's_2'], hunter: 'h_4' },
      { survivor: ['s_8', 's_4', 's_15', 's_18'], hunter: 'h_2' },
      { survivor: ['s_8', 's_3', 's_10', 's_14'], hunter: 'h_1' },
      { survivor: ['s_9', 's_17', 's_22', 's_1'], hunter: 'h_3' },
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[406, 258], [128, 441]],
      photographer: [
        { p: [152, 341], d: [-0.33, 0.00] },
        { p: [401, 315], d: [-0.33, 0.00] },
        { p: [156, 509], d: [0.00, 0.33] },
        { p: [350, 513], d: [-0.00, -0.33] },
        { p: [155, 223], d: [-0.00, -0.33] },
        { p: [128, 178], d: [0.00, 0.33] },
        { p: [321, 128], d: [-0.33, 0.00] },
        { p: [411, 160], d: [-0.33, 0.00] },
        { p: [245, 312], d: [0.33, -0.00] },
        { p: [545, 235], d: [-0.33, 0.00] },
        { p: [528, 453], d: [-0.00, -0.33] },
        { p: [241, 434], d: [-0.00, -0.33] },
        { p: [429, 421], d: [-0.33, 0.00] },
        { p: [326, 227], d: [-0.00, -0.33] },
        { p: [483, 334], d: [0.33, -0.00] },
      ],
      madEyes: [
        { p: [288, 482], d: [-0.33, 0.00] },
        { p: [475, 281], d: [0.00, 0.33] },
        { p: [364, 386], d: [0.33, -0.00] },
        { p: [483, 419], d: [0.33, -0.00] },
        { p: [498, 163], d: [0.33, -0.00] },
        { p: [275, 154], d: [0.00, 0.33] },
        { p: [136, 187], d: [0.00, 0.33] },
        { p: [276, 313], d: [0.33, -0.00] },
        { p: [145, 436], d: [0.00, 0.33] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests,
      basements, spawnPoints, spawnPointCombinations, fixedSpawns,
      deduction: (() => {
        const { fixed, region, exactly, atLeast1, chain } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.theRedChurch.cipher.e1.name"), translate("maps.theRedChurch.cipher.e2.name"), translate("maps.theRedChurch.cipher.e3.name"), translate("maps.theRedChurch.cipher.e4.name")];
        const CIPHERS_MIDDLE = [translate("maps.theRedChurch.cipher.m1.name"), translate("maps.theRedChurch.cipher.m2.name"), translate("maps.theRedChurch.cipher.m3.name")];
        const CIPHERS_WEST = [translate("maps.theRedChurch.cipher.w1.name"), translate("maps.theRedChurch.cipher.w2.name"), translate("maps.theRedChurch.cipher.w3.name"), translate("maps.theRedChurch.cipher.w4.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.theRedChurch.cipher.e4.name")] }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 3 }),
          atLeast1({ cipherNames: [translate("maps.theRedChurch.cipher.w1.name"), translate("maps.theRedChurch.cipher.w2.name")] }),
          atLeast1({ cipherNames: [translate("maps.theRedChurch.cipher.w3.name"), translate("maps.theRedChurch.cipher.w4.name")] }),
          chain({
            name: translate("deduction.rule.type.chain"),
            cipherNames: [translate("maps.theRedChurch.cipher.w3.name"), translate("maps.theRedChurch.cipher.w2.name"), translate("maps.theRedChurch.cipher.e3.name"), translate("maps.theRedChurch.cipher.e2.name")],
            suffix: 'noTwoAdjacent',
            mode: 'yes', cyclic: false
          }),
          exactly({ n: 2, cipherNames: [translate("maps.theRedChurch.cipher.m2.name"), translate("maps.theRedChurch.cipher.e3.name"), translate("maps.theRedChurch.cipher.m3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.theRedChurch.cipher.m1.name"), translate("maps.theRedChurch.cipher.e1.name"), translate("maps.theRedChurch.cipher.m3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.theRedChurch.cipher.w1.name"), translate("maps.theRedChurch.cipher.w4.name"), translate("maps.theRedChurch.cipher.e2.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.theRedChurch.cipher.w3.name"), translate("maps.theRedChurch.cipher.w4.name"), translate("maps.theRedChurch.cipher.m2.name")] }),
          exactly({ n: 3, cipherNames: [translate("maps.theRedChurch.cipher.w1.name"), translate("maps.theRedChurch.cipher.m1.name"), translate("maps.theRedChurch.cipher.m2.name"), translate("maps.theRedChurch.cipher.m3.name")] }),
          atLeast1({ cipherNames: [translate("maps.theRedChurch.cipher.w1.name"), translate("maps.theRedChurch.cipher.m1.name")] }),
          atLeast1({ cipherNames: [translate("maps.theRedChurch.cipher.w4.name"), translate("maps.theRedChurch.cipher.m3.name")] }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules, hints,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 3;
    const mapName = translate("maps.lakesideVillage.mapName");
    const mapNameEn = translateEn("maps.lakesideVillage.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/0/0e/h7t6n6gum5qpc0h8mhhk5fissh04xbq.png';
    const mapSize = [1280, 1208];

    const game_id = 19;
    const scaleRange = [0.44, 0.65];
    const rotateWorldAxes = false;

    const widthM = 199.1;
    const zonesInfo = [154, 202, 244, 281, 4, 3];
    const zones = [
      { id: '1', game_id: '28', name: zoneName("topLeft", "maps.lakesideVillage.zoneNames.zoneNames28") },
      { id: '2', game_id: '29', name: zoneName("topInnerLeft", "maps.lakesideVillage.zoneNames.zoneNames29") },
      { id: '3', game_id: '30', name: zoneName("topInnerRight", "maps.lakesideVillage.zoneNames.zoneNames30") },
      { id: '4', game_id: '31', name: zoneName("topRight", "maps.lakesideVillage.zoneNames.zoneNames31") },
      { id: '5', game_id: '32', name: zoneName("midLeft", "maps.lakesideVillage.zoneNames.zoneNames32") },
      { id: '6', game_id: '33', name: zoneName("midInnerLeft", "maps.lakesideVillage.zoneNames.zoneNames33") },
      { id: '7', game_id: '34', name: zoneName("midInnerRight", "maps.lakesideVillage.zoneNames.zoneNames34") },
      { id: '8', game_id: '35', name: zoneName("midRight", "maps.lakesideVillage.zoneNames.zoneNames35") },
      { id: '9', game_id: '36', name: zoneName("bottomLeft", "maps.lakesideVillage.zoneNames.zoneNames36") },
      { id: '10', game_id: '37', name: zoneName("bottomInnerLeft", "maps.lakesideVillage.zoneNames.zoneNames37") },
      { id: '11', game_id: '38', name: zoneName("bottomInnerRight", "maps.lakesideVillage.zoneNames.zoneNames38") },
      { id: '12', game_id: '39', name: zoneName("bottomRight", "maps.lakesideVillage.zoneNames.zoneNames39") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1HvbD6pE9k', 'https://v.douyin.com/JM1zFSML9hw'];

    const ciphers = [
      { id: 'E_1', pos_id: 19010, name: translate("maps.lakesideVillage.cipher.e1.name"), location: [1134.3, 682.6], floor: 'upper', feature: translate("maps.lakesideVillage.cipher.e1.feature"), locked: true },
      { id: 'E_2', pos_id: 19007, name: translate("maps.lakesideVillage.cipher.e2.name"), location: [998.4, 362.9], feature: translate("maps.lakesideVillage.cipher.e2.feature") },
      { id: 'E_3', pos_id: 19008, name: translate("maps.lakesideVillage.cipher.e3.name"), location: [975.6, 854.3], feature: translate("maps.lakesideVillage.cipher.e3.feature") },
      { id: 'M_1', pos_id: 19006, name: translate("maps.lakesideVillage.cipher.m1.name"), location: [706.6, 326.9], feature: translate("maps.lakesideVillage.cipher.m1.feature") },
      { id: 'M_2', pos_id: 19011, name: translate("maps.lakesideVillage.cipher.m2.name"), location: [648.4, 717.7], feature: translate("maps.lakesideVillage.cipher.m2.feature") },
      { id: 'M_3', pos_id: 19009, name: translate("maps.lakesideVillage.cipher.m3.name"), location: [719.2, 993.4], feature: translate("maps.lakesideVillage.cipher.m3.feature") },
      { id: 'M_4', pos_id: null, name: translate("maps.lakesideVillage.cipher.m4.name"), location: [782, 392], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'M_5', pos_id: null, name: translate("maps.lakesideVillage.cipher.m5.name"), location: [792, 636], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'M_6', pos_id: null, name: translate("maps.lakesideVillage.cipher.m6.name"), location: [798, 986], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'W_1', pos_id: 19005, name: translate("maps.lakesideVillage.cipher.w1.name"), location: [388.9, 247.4], feature: translate("maps.lakesideVillage.cipher.w1.feature") },
      { id: 'W_2', pos_id: 19004, name: translate("maps.lakesideVillage.cipher.w2.name"), location: [466.9, 346.4], feature: translate("maps.lakesideVillage.cipher.w2.feature") },
      { id: 'W_3', pos_id: 19003, name: translate("maps.lakesideVillage.cipher.w3.name"), location: [370.7, 658.1], feature: translate("maps.lakesideVillage.cipher.w3.feature") },
      { id: 'W_4', pos_id: 19002, name: translate("maps.lakesideVillage.cipher.w4.name"), location: [393.8, 828.4], feature: translate("maps.lakesideVillage.cipher.w4.feature") },
      { id: 'W_5', pos_id: 19001, name: translate("maps.lakesideVillage.cipher.w5.name"), location: [306.9, 965.2], feature: translate("maps.lakesideVillage.cipher.w5.feature") },
      { id: 'W_6', pos_id: null, name: translate("maps.lakesideVillage.cipher.w6.name"), location: [342, 896], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'W_7', pos_id: null, name: translate("maps.lakesideVillage.cipher.w7.name"), location: [248, 1034], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
    ];

    const cipherCombinations = [
      ['E_1', 'E_2', 'M_1', 'M_3', 'W_1', 'W_3', 'W_5'],
      ['E_1', 'E_2', 'M_1', 'M_2', 'M_3', 'W_2', 'W_5'],
      ['E_1', 'E_2', 'M_1', 'M_2', 'M_3', 'W_1', 'W_4'],
      ['E_1', 'E_3', 'M_1', 'M_2', 'W_1', 'W_3', 'W_5'],
      ['E_1', 'E_2', 'E_3', 'M_2', 'M_3', 'W_2', 'W_4']
    ];

    const cipherCombinationsDuoHunters = [
      ['E_1', 'E_2', 'E_3', 'M_2', 'M_4', 'W_1', 'W_2', 'W_3', 'W_4', 'W_6', 'W_7'],
      ['E_2', 'E_3', 'M_2', 'M_6', 'M_5', 'W_1', 'W_2', 'W_3', 'W_4', 'W_6', 'W_7'],
      ['E_1', 'E_2', 'M_2', 'M_6', 'M_4', 'M_5', 'W_1', 'W_2', 'W_3', 'W_4', 'W_6'],
      ['E_1', 'E_3', 'M_2', 'M_6', 'M_4', 'M_5', 'W_1', 'W_2', 'W_3', 'W_6', 'W_7'],
      ['E_1', 'E_2', 'E_3', 'M_2', 'M_6', 'M_4', 'M_5', 'W_1', 'W_2', 'W_4', 'W_7'],
      ['E_1', 'E_2', 'E_3', 'M_2', 'M_6', 'M_4', 'M_5', 'W_3', 'W_4', 'W_6', 'W_7'],
    ];

    const cipherAll = ['E_1', 'E_2', 'E_3', 'M_1', 'M_2', 'M_3', 'W_1', 'W_2', 'W_3', 'W_4', 'W_5']

    const cipherAllDuoHunters = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.lakesideVillage.fixedHint");
    const hints = [
      '',
      '',
      '',
      '',
      ''
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [881.2, 1065.7], location_lock: [834, 1066] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [199.3, 141.2], location_lock: [238, 134] },
    ];

    const dungeons = [[259.3, 648.4], [393.8, 855.4], [774.2, 863.1], [945.4, 528.2], [928.4, 304.1]];

    const rocketChairs = [
      { id: '1', location: [170.3, 277.4], name: translate("maps.lakesideVillage.rocketChair.rc1.name") },
      { id: '2', location: [194.1, 696.6], name: translate("maps.lakesideVillage.rocketChair.rc2.name") },
      { id: '3', location: [236.4, 498.1], name: translate("maps.lakesideVillage.rocketChair.rc3.name") },
      { id: '4', location: [291.3, 877.5], name: translate("maps.lakesideVillage.rocketChair.rc4.name") },
      { id: '5', location: [314.9, 204.9], name: translate("maps.lakesideVillage.rocketChair.rc5.name") },
      { id: '6', location: [405.1, 999.2], name: translate("maps.lakesideVillage.rocketChair.rc6.name") },
      { id: '7', location: [460.9, 621.0], name: translate("maps.lakesideVillage.rocketChair.rc7.name") },
      { id: '8', location: [465.0, 380.8], name: translate("maps.lakesideVillage.rocketChair.rc8.name") },
      { id: '9', location: [564.0, 873.5], name: translate("maps.lakesideVillage.rocketChair.rc9.name") },
      { id: '10', location: [664.6, 449.5], name: translate("maps.lakesideVillage.rocketChair.rc10.name") },
      { id: '11', location: [695.6, 987.7], name: translate("maps.lakesideVillage.rocketChair.rc11.name") },
      { id: '12', location: [728.1, 585.3], name: translate("maps.lakesideVillage.rocketChair.rc12.name") },
      { id: '13', location: [759.8, 265.7], name: translate("maps.lakesideVillage.rocketChair.rc13.name") },
      { id: '14', location: [770.0, 1022.5], name: translate("maps.lakesideVillage.rocketChair.rc14.name") },
      { id: '15', location: [775.1, 733.3], name: translate("maps.lakesideVillage.rocketChair.rc15.name") },
      { id: '16', location: [859.8, 626.0], name: translate("maps.lakesideVillage.rocketChair.rc16.name") },
      { id: '17', location: [948.8, 370.3], name: translate("maps.lakesideVillage.rocketChair.rc17.name") },
      { id: '18', location: [973.5, 895.9], name: translate("maps.lakesideVillage.rocketChair.rc18.name") },
      { id: '19', location: [999.9, 745.8], name: translate("maps.lakesideVillage.rocketChair.rc19.name") },
      { id: '20', location: [1081.5, 574.6], name: translate("maps.lakesideVillage.rocketChair.rc20.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['13', '17', '7', '2', '15', '4', '18', '6', '20'],
      sets: [
        ['1', '14', '5', '9', '8', '19', '3'],
        ['1', '16', '14', '5', '12', '10', '9'],
        ['1', '16', '14', '12', '9', '8', '3'],
        ['1', '16', '5', '10', '8', '11'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [394.0, 1013.6], model_name: 'dm65_scene_cabinet_01_2528' },
      { location: [267.0, 587.0], model_name: 'dm65_scene_cabinet_01_2531' },
      { location: [268.1, 412.8], model_name: 'dm65_scene_cabinet_01_2532' },
      { location: [480.6, 290.0], model_name: 'dm65_scene_cabinet_01_2542' },
    ];

    const chests = [[156.4, 516.2], [345.7, 555.3], [228.9, 667.7], [854.6, 702.7], [194.2, 838.5], [818.0, 995.6], [323.3, 1064.4]];

    const phoneBooths = [[292, 572], [432, 870], [608, 320], [750, 686], [1026, 742]];

    const basements = {
      basement_1: {
        rocketChairs: [[622.5, -47, 283.6], [579.6, -47, 307.9], [621.5, -47, 316.8], [579.6, -47, 324.0]],
        lockers: [[581.8, -47.3, 344.0], [589.8, -47.3, 344.1], [622.3, -47.3, 355.1], [622.3, -47.3, 363.1]],
        chests: [[602.1, -47, 250.9]],
      },
      basement_2: {
        rocketChairs: [[1081.6, -41, 683.2], [1039.6, -41, 691.4], [1081.0, -41, 701.1], [1042.6, -41, 724.1]],
        lockers: [[1041.4, -40.3, 654.2], [1041.4, -40.3, 646.1], [1073.4, -40.3, 664.1]],
        chests: [[1057.8, -40, 760.5]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [158, 486], flag_duoHunters: true },
        { id: 's_2', location: [170, 800], flag_duoHunters: true },
        { id: 's_3', location: [261, 842] },
        { id: 's_4', location: [279, 527] },
        { id: 's_5', location: [284, 996], flag_duoHunters: true },
        { id: 's_6', location: [294, 310], flag_duoHunters: true },
        { id: 's_7', location: [333, 462] },
        { id: 's_8', location: [458, 658] },
        { id: 's_9', location: [480, 810], flag_duoHunters: true },
        { id: 's_10', location: [485, 630] },
        { id: 's_11', location: [492, 296], flag_duoHunters: true },
        { id: 's_12', location: [516, 498], flag_duoHunters: true },
        { id: 's_13', location: [600, 690], flag_duoHunters: true },
        { id: 's_14', location: [608, 347], flag_duoHunters: true },
        { id: 's_15', location: [641, 787] },
        { id: 's_16', location: [642, 858], flag_duoHunters: true },
        { id: 's_17', location: [661, 506], flag_duoHunters: true },
        { id: 's_18', location: [700, 894] },
        { id: 's_19', location: [728, 295] },
        { id: 's_20', location: [747, 384] },
        { id: 's_21', location: [780, 826], flag_duoHunters: true },
        { id: 's_22', location: [800, 684], flag_duoHunters: true },
        { id: 's_23', location: [837, 485] },
        { id: 's_24', location: [919, 738], flag_duoHunters: true },
        { id: 's_25', location: [930, 316], flag_duoHunters: true },
        { id: 's_26', location: [956, 704], flag_duoHunters: true },
        { id: 's_27', location: [982, 950], flag_duoHunters: true },
        { id: 's_28', location: [1044, 366], flag_duoHunters: true },
        { id: 's_29', location: [1065, 563], flag_duoHunters: true },
        { id: 's_30', location: [1091, 634], flag_duoHunters: true },
      ],
      hunter: [
        { id: 'h_1', location: [217, 730] },
        { id: 'h_2', location: [253, 303] },
        { id: 'h_3', location: [374, 853] },
        { id: 'h_4', location: [504, 485] },
        { id: 'h_5', location: [590, 970] },
        { id: 'h_6', location: [866, 885] },
        { id: 'h_7', location: [920, 320] },
        { id: 'h_8', location: [996, 378] },
        { id: 'h_9', location: [1126, 717] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_14', 's_7', 's_8', 's_24'], hunter: 'h_8' },
      { survivor: ['s_19', 's_23', 's_10', 's_15'], hunter: 'h_9' },
      { survivor: ['s_23', 's_29', 's_8', 's_3'], hunter: 'h_6' },
      { survivor: ['s_6', 's_4', 's_30', 's_21'], hunter: 'h_3' },
      { survivor: ['s_26', 's_3', 's_16', 's_27'], hunter: 'h_4' },
      { survivor: ['s_17', 's_24', 's_3', 's_18'], hunter: 'h_2' },
      { survivor: ['s_6', 's_20', 's_13', 's_16'], hunter: 'h_1' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_9', 'h_6'], ['h_9', 'h_4'], ['h_9', 'h_2'], ['h_9', 'h_5'], ['h_9', 'h_7'],
      ['h_6', 'h_4'], ['h_6', 'h_2'], ['h_6', 'h_5'], ['h_6', 'h_7'], ['h_4', 'h_2'],
      ['h_4', 'h_5'], ['h_4', 'h_7'], ['h_2', 'h_5'], ['h_2', 'h_7'], ['h_5', 'h_7'],
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[885, 876], [345, 454]],
      photographer: [
        { p: [254, 968], d: [-0.54, 0.02] },
        { p: [443, 835], d: [0.01, 0.54] },
        { p: [350, 625], d: [0.01, 0.54] },
        { p: [493, 296], d: [0.01, 0.54] },
        { p: [431, 212], d: [-0.44, 0.32] },
        { p: [812, 404], d: [-0.44, 0.32] },
        { p: [1019, 358], d: [0.54, 0.01] },
        { p: [922, 744], d: [0.54, -0.04] },
        { p: [811, 974], d: [0.54, -0.04] },
        { p: [1102, 738], d: [-0.01, -0.54] },
        { p: [617, 756], d: [0.30, 0.44] },
        { p: [869, 572], d: [-0.52, 0.15] },
        { p: [344, 425], d: [-0.05, 0.54] },
        { p: [637, 541], d: [-0.47, -0.25] },
        { p: [196, 201], d: [-0.54, -0.03] },
      ],
      madEyes: [
        { p: [633, 555], d: [0.44, 0.30] },
        { p: [975, 352], d: [-0.54, 0.08] },
        { p: [502, 437], d: [-0.21, -0.50] },
        { p: [226, 854], d: [-0.51, 0.19] },
        { p: [743, 301], d: [-0.50, 0.22] },
        { p: [569, 232], d: [0.19, -0.51] },
        { p: [460, 654], d: [-0.54, 0.03] },
        { p: [639, 793], d: [-0.20, 0.51] },
        { p: [283, 276], d: [0.51, -0.18] },
        { p: [464, 969], d: [-0.51, -0.17] },
        { p: [834, 962], d: [-0.00, -0.54] },
        { p: [177, 515], d: [0.13, 0.52] },
        { p: [974, 653], d: [0.50, 0.20] },
        { p: [862, 522], d: [-0.17, 0.52] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, cipherCombinationsDuoHunters, cipherAllDuoHunters, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests, phoneBooths,
      basements, spawnPoints, spawnPointCombinations, spawnPointsHunterDuoHunters, fixedSpawns,
      deduction: (() => {
        const { fixed, region, exactly, either, same, chain } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.lakesideVillage.cipher.e2.name"), translate("maps.lakesideVillage.cipher.e1.name"), translate("maps.lakesideVillage.cipher.e3.name")];
        const CIPHERS_MIDDLEHORIZONTAL = [translate("maps.lakesideVillage.cipher.m1.name"), translate("maps.lakesideVillage.cipher.m2.name"), translate("maps.lakesideVillage.cipher.m3.name")];
        const CIPHERS_WEST =  [translate("maps.lakesideVillage.cipher.w1.name"), translate("maps.lakesideVillage.cipher.w2.name"), translate("maps.lakesideVillage.cipher.w3.name"), translate("maps.lakesideVillage.cipher.w4.name"), translate("maps.lakesideVillage.cipher.w5.name")];
        const CIPHERS_NORTH = [translate("maps.lakesideVillage.cipher.w1.name"), translate("maps.lakesideVillage.cipher.w2.name"), translate("maps.lakesideVillage.cipher.m1.name"), translate("maps.lakesideVillage.cipher.e2.name")];
        const CIPHERS_MIDDLEVERTICAL = [translate("maps.lakesideVillage.cipher.w3.name"), translate("maps.lakesideVillage.cipher.m2.name"), translate("maps.lakesideVillage.cipher.e1.name")];
        const CIPHERS_SOUTH =  [translate("maps.lakesideVillage.cipher.w4.name"), translate("maps.lakesideVillage.cipher.w5.name"), translate("maps.lakesideVillage.cipher.m3.name"), translate("maps.lakesideVillage.cipher.e3.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.lakesideVillage.cipher.e1.name")] }),
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle.horizontal"), cipherNames: CIPHERS_MIDDLEHORIZONTAL, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.north"), cipherNames: CIPHERS_NORTH, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle.vertical"), cipherNames: CIPHERS_MIDDLEVERTICAL, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.south"), cipherNames: CIPHERS_SOUTH, min: 2, max: 3 }),
          either({ cipherNames: [translate("maps.lakesideVillage.cipher.w1.name"), translate("maps.lakesideVillage.cipher.w2.name")] }),
          either({ cipherNames: [translate("maps.lakesideVillage.cipher.w4.name"), translate("maps.lakesideVillage.cipher.w5.name")] }),
          same({ cipherNames: [translate("maps.lakesideVillage.cipher.e2.name"), translate("maps.lakesideVillage.cipher.m3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.lakesideVillage.cipher.m1.name"), translate("maps.lakesideVillage.cipher.e2.name"), translate("maps.lakesideVillage.cipher.e3.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.lakesideVillage.cipher.e2.name"), translate("maps.lakesideVillage.cipher.m2.name"), translate("maps.lakesideVillage.cipher.w3.name")] }),
          chain({
            name: translate("deduction.rule.type.chain.lakesideVillage"),
            cipherNames: CIPHERS_WEST,
            suffix: 'noTwoAdjacent',
            mode: 'yes', cyclic: false
          }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 4;
    const mapName = translate("maps.moonlitRiverPark.mapName");
    const mapNameEn = translateEn("maps.moonlitRiverPark.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/1/10/3qp1mkiy5mhg421bfbytquibtwyh5j8.png';
    const mapSize = [1492, 1028];

    const game_id = 30;
    const scaleRange = [0.55, 0.82];
    const rotateWorldAxes = false;

    const widthM = 184.4;
    const zonesInfo = [14, 89.8, 364.6, 281.2, 4, 3];
    const zones = [
      { id: '1', game_id: '40', name: zoneName("topLeft", "maps.moonlitRiverPark.zoneNames.zoneNames40") },
      { id: '2', game_id: '41', name: zoneName("topInnerLeft", "maps.moonlitRiverPark.zoneNames.zoneNames41") },
      { id: '3', game_id: '42', name: zoneName("topInnerRight", "maps.moonlitRiverPark.zoneNames.zoneNames42") },
      { id: '4', game_id: '43', name: zoneName("topRight", "maps.moonlitRiverPark.zoneNames.zoneNames43") },
      { id: '5', game_id: '44', name: zoneName("midLeft", "maps.moonlitRiverPark.zoneNames.zoneNames44") },
      { id: '6', game_id: '45', name: zoneName("midInnerLeft", "maps.moonlitRiverPark.zoneNames.zoneNames45") },
      { id: '7', game_id: '46', name: zoneName("midInnerRight", "maps.moonlitRiverPark.zoneNames.zoneNames46") },
      { id: '8', game_id: '47', name: zoneName("midRight", "maps.moonlitRiverPark.zoneNames.zoneNames47") },
      { id: '9', game_id: '48', name: zoneName("bottomLeft", "maps.moonlitRiverPark.zoneNames.zoneNames48") },
      { id: '10', game_id: '49', name: zoneName("bottomInnerLeft", "maps.moonlitRiverPark.zoneNames.zoneNames49") },
      { id: '11', game_id: '50', name: zoneName("bottomInnerRight", "maps.moonlitRiverPark.zoneNames.zoneNames50") },
      { id: '12', game_id: '51', name: zoneName("bottomRight", "maps.moonlitRiverPark.zoneNames.zoneNames51") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1gN8t6BEJp', 'https://v.douyin.com/W5bCLGlPRYg'];
    
    const ciphers = [
      { id: 'M_1', pos_id: 12011, name: translate("maps.moonlitRiverPark.cipher.m1.name"), location: [711.2, 261.6], feature: translate("maps.moonlitRiverPark.cipher.m1.feature"), locked: true },
      { id: 'E_1', pos_id: 12004, name: translate("maps.moonlitRiverPark.cipher.e1.name"), location: [966.0, 757.0], feature: translate("maps.moonlitRiverPark.cipher.e1.feature"), locked: true },
      { id: 'E_2', pos_id: 12009, name: translate("maps.moonlitRiverPark.cipher.e2.name"), location: [1371.0, 308.8], feature: translate("maps.moonlitRiverPark.cipher.e2.feature") },
      { id: 'E_3', pos_id: 12001, name: translate("maps.moonlitRiverPark.cipher.e3.name"), location: [1036.5, 289.3], feature: translate("maps.moonlitRiverPark.cipher.e3.feature") },
      { id: 'E_4', pos_id: 12002, name: translate("maps.moonlitRiverPark.cipher.e4.name"), location: [1173.9, 520.9], feature: translate("maps.moonlitRiverPark.cipher.e4.feature") },
      { id: 'E_5', pos_id: 12003, name: translate("maps.moonlitRiverPark.cipher.e5.name"), location: [1322.6, 768.1], feature: translate("maps.moonlitRiverPark.cipher.e5.feature") },
      { id: 'E_6', pos_id: 12010, name: translate("maps.moonlitRiverPark.cipher.e6.name"), location: [768.5, 549.9], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'W_1', pos_id: 12008, name: translate("maps.moonlitRiverPark.cipher.w1.name"), location: [258.1, 300.9], feature: translate("maps.moonlitRiverPark.cipher.w1.feature") },
      { id: 'W_2', pos_id: 12007, name: translate("maps.moonlitRiverPark.cipher.w2.name"), location: [70.2, 464.0], feature: translate("maps.moonlitRiverPark.cipher.w2.feature") },
      { id: 'W_3', pos_id: 12006, name: translate("maps.moonlitRiverPark.cipher.w3.name"), location: [165.9, 753.3], feature: translate("maps.moonlitRiverPark.cipher.w3.feature") },
      { id: 'W_4', pos_id: 12005, name: translate("maps.moonlitRiverPark.cipher.w4.name"), location: [444.6, 872.5], feature: translate("maps.moonlitRiverPark.cipher.w4.feature") },
      { id: 'W_5', pos_id: 120120, name: translate("maps.moonlitRiverPark.cipher.w5.name"), location: [516.3, 606.2], feature: translate("maps.moonlitRiverPark.cipher.w5.feature") },
      { id: 'W_6', pos_id: null, name: translate("maps.moonlitRiverPark.cipher.w6.name"), location: [482, 148], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      // Older replays use the same pos_id as M_1 at this different location.
      { id: 'M_2', pos_id: 12011, name: translate("maps.moonlitRiverPark.cipher.m2.name"), location: [617.8, 291.1], legacy: true },
    ];

    const cipherCombinations = [
      ['M_1', 'E_1', 'E_4', 'E_5', 'W_1', 'W_2', 'W_4'],
      ['M_1', 'E_1', 'E_2', 'E_5', 'W_1', 'W_3', 'W_4'],
      ['M_1', 'E_1', 'E_3', 'E_5', 'W_2', 'W_3', 'W_5'],
      ['M_1', 'E_1', 'E_3', 'E_5', 'W_1', 'W_3', 'W_5'],
      ['M_1', 'E_1', 'E_2', 'E_4', 'W_2', 'W_4', 'W_5']
    ];

    const cipherCombinationsDuoHunters = [
      ['E_1', 'E_2', 'E_3', 'E_4', 'E_5', 'M_1', 'W_1', 'W_2', 'W_3', 'W_4', 'W_6'],
      ['E_1', 'E_3', 'E_4', 'E_5', 'E_6', 'M_1', 'W_1', 'W_3', 'W_4', 'W_5', 'W_6'],
      ['E_1', 'E_2', 'E_3', 'E_5', 'E_6', 'M_1', 'W_2', 'W_3', 'W_4', 'W_5', 'W_6'],
      ['E_1', 'E_2', 'E_3', 'E_4', 'E_6', 'M_1', 'W_1', 'W_2', 'W_3', 'W_5', 'W_6'],
      ['E_1', 'E_2', 'E_3', 'E_4', 'E_5', 'E_6', 'M_1', 'W_1', 'W_2', 'W_4', 'W_5'],
    ];

    const cipherAll = ['E_1', 'E_2', 'E_3', 'E_4', 'E_5', 'M_1', 'W_1', 'W_2', 'W_3', 'W_4', 'W_5']

    const cipherAllDuoHunters = ciphers.filter(c => !c.legacy).map(c => c.id);

    const fixedHint = translate("maps.moonlitRiverPark.fixedHint");
    const hints = [
      '',
      '',
      '',
      '',
      ''
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [1306.1, 97.2], location_lock: [1340, 88] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [131.8, 945.2], location_lock: [101, 946] },
    ];

    const dungeons = [[1291.5, 712.3], [747.2, 471.8], [416.0, 916.4], [65.9, 427.2], [533.0, 139.2]];
    const rocketChairs = [
      { id: '1', location: [119.5, 382.4], name: translate("maps.moonlitRiverPark.rocketChair.rc1.name") },
      { id: '2', location: [157.6, 603.2], name: translate("maps.moonlitRiverPark.rocketChair.rc2.name") },
      { id: '3', location: [238.1, 815.3], name: translate("maps.moonlitRiverPark.rocketChair.rc3.name") },
      { id: '4', location: [346.5, 437.4], name: translate("maps.moonlitRiverPark.rocketChair.rc4.name") },
      { id: '5', location: [429.4, 850.4], name: translate("maps.moonlitRiverPark.rocketChair.rc5.name") },
      { id: '6', location: [463.3, 275.9], name: translate("maps.moonlitRiverPark.rocketChair.rc6.name") },
      { id: '7', location: [530.4, 516.3], name: translate("maps.moonlitRiverPark.rocketChair.rc7.name") },
      { id: '8', location: [667.2, 770.6], name: translate("maps.moonlitRiverPark.rocketChair.rc8.name") },
      { id: '9', location: [924.4, 374.5], name: translate("maps.moonlitRiverPark.rocketChair.rc9.name") },
      { id: '10', location: [993.3, 517.1], name: translate("maps.moonlitRiverPark.rocketChair.rc10.name") },
      { id: '11', location: [1044.0, 721.6], name: translate("maps.moonlitRiverPark.rocketChair.rc11.name") },
      { id: '12', location: [1164.4, 192.4], name: translate("maps.moonlitRiverPark.rocketChair.rc12.name") },
      { id: '13', location: [1176.9, 582.7], name: translate("maps.moonlitRiverPark.rocketChair.rc13.name") },
      { id: '14', location: [1332.4, 409.2], name: translate("maps.moonlitRiverPark.rocketChair.rc14.name") },
      { id: '15', location: [1350.5, 679.2], name: translate("maps.moonlitRiverPark.rocketChair.rc15.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['12', '6', '9', '1', '14', '2', '15', '3', '11'],
      sets: [
        ['4', '10', '8'],
        ['7', '13', '5'],
        ['4', '13', '8'],
        ['7', '10', '8'],
        ['7', '13', '8'],
        ['7', '10', '5'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [139.1, 497.8], model_name: 'dm65_scene_cabinet_01_2948' },
      { location: [1082.7, 512.2], model_name: 'dm65_scene_cabinet_01_2950' },
      { location: [448.7, 157.2], model_name: 'dm65_scene_cabinet_01_2952' },
      { location: [991.4, 755.5], model_name: 'h55_playground_hauntedhouse06b_2652' },
    ];

    const chests = [[834.2, 184.7], [63.1, 223.2], [1280.0, 319.4], [854.5, 458.4], [1401.6, 780.8], [734.0, 788.7], [248.4, 801.9]];

    const phoneBooths = [[203, 420], [478, 644], [720, 280], [1013, 781], [1234, 304]];

    const springBox = [[633, 284], [681, 729]];

    const basements = {
      basement_1: {
        rocketChairs: [[473.1, -60, 210.2], [436.8, -60, 223.2], [472.9, -60, 256.9], [432.7, -60, 280.5]],
        lockers: [[398.5, -58.9, 251.8], [477.7, -58.9, 309.1], [477.7, -58.9, 298.8]],
        chests: [[474.6, -59, 235.7]],
      },
      basement_2: {
        rocketChairs: [[961.2, -53, 774.9], [916.9, -53, 789.8], [997.1, -53, 808.5], [940.1, -53, 822.5]],
        lockers: [[981.4, -52.5, 849.6], [987.3, -52.5, 765.1], [1003.1, -52.5, 759.9]],
        chests: [[940.5, -53, 784.4]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [167, 841], flag_duoHunters: true },
        { id: 's_2', location: [224, 172], flag_duoHunters: true },
        { id: 's_3', location: [229, 517], flag_duoHunters: true },
        { id: 's_4', location: [275, 281] },
        { id: 's_5', location: [276, 371], flag_duoHunters: true },
        { id: 's_6', location: [324, 656], flag_duoHunters: true },
        { id: 's_7', location: [364, 516] },
        { id: 's_8', location: [483, 751] },
        { id: 's_9', location: [493, 808] },
        { id: 's_10', location: [525, 759], flag_duoHunters: true },
        { id: 's_11', location: [551, 627] },
        { id: 's_12', location: [589, 317], flag_duoHunters: true },
        { id: 's_13', location: [669, 733], flag_duoHunters: true },
        { id: 's_14', location: [736, 308], flag_duoHunters: true },
        { id: 's_15', location: [740, 759], flag_duoHunters: true },
        { id: 's_16', location: [784, 722], flag_duoHunters: true },
        { id: 's_17', location: [863, 362] },
        { id: 's_18', location: [922, 513], flag_duoHunters: true },
        { id: 's_19', location: [925, 753], flag_duoHunters: true },
        { id: 's_20', location: [963, 463], flag_duoHunters: true },
        { id: 's_21', location: [1024, 754] },
        { id: 's_22', location: [1031, 749], flag_duoHunters: true },
        { id: 's_23', location: [1070, 297], flag_duoHunters: true },
        { id: 's_24', location: [1116, 296] },
        { id: 's_25', location: [1247, 461], flag_duoHunters: true },
        { id: 's_26', location: [1260, 829] },
        { id: 's_27', location: [1291, 464] },
        { id: 's_28', location: [1306, 762], flag_duoHunters: true },
        { id: 's_29', location: [1356, 583], flag_duoHunters: true },
        { id: 's_30', location: [1364, 816], flag_duoHunters: true },
        { id: 's_31', location: [1375, 710] },
      ],
      hunter: [
        { id: 'h_1', location: [125, 343] },
        { id: 'h_2', location: [320, 516] },
        { id: 'h_3', location: [549, 772] },
        { id: 'h_4', location: [616, 723] },
        { id: 'h_5', location: [743, 219] },
        { id: 'h_6', location: [939, 744] },
        { id: 'h_7', location: [1080, 742] },
        { id: 'h_8', location: [1137, 269] },
        { id: 'h_9', location: [1191, 764] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_24', 's_14', 's_11', 's_15'], hunter: 'h_9' },
      { survivor: ['s_4', 's_25', 's_13', 's_19'], hunter: 'h_5' },
      { survivor: ['s_17', 's_27', 's_7', 's_9'], hunter: 'h_6' },
      { survivor: ['s_12', 's_31', 's_8', 's_22'], hunter: 'h_8' },
      { survivor: ['s_14', 's_20', 's_3', 's_26'], hunter: 'h_4' },
      { survivor: ['s_23', 's_12', 's_5', 's_21'], hunter: 'h_3' },
      { survivor: ['s_12', 's_22', 's_10', 's_1'], hunter: 'h_1' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_6', 'h_3'], ['h_6', 'h_7'], ['h_6', 'h_2'],
      ['h_3', 'h_7'], ['h_3', 'h_2'], ['h_7', 'h_2'],
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[647, 750], [933, 254]],
      photographer: [
        { p: [491, 497], d: [0.68, -0.01] },
        { p: [571, 296], d: [-0.00, 0.68] },
        { p: [972, 256], d: [-0.59, -0.35] },
        { p: [1258, 517], d: [-0.40, -0.55] },
        { p: [1280, 764], d: [0.06, -0.68] },
        { p: [936, 822], d: [0.24, -0.64] },
        { p: [763, 436], d: [-0.68, 0.05] },
        { p: [525, 826], d: [-0.68, -0.06] },
        { p: [208, 758], d: [0.00, -0.68] },
        { p: [52, 438], d: [0.00, -0.68] },
        { p: [315, 376], d: [0.00, -0.68] },
        { p: [295, 566], d: [0.00, -0.68] },
        { p: [1155, 349], d: [0.66, -0.19] },
        { p: [730, 726], d: [0.68, -0.00] },
        { p: [992, 457], d: [0.68, -0.00] },
      ],
      madEyes: [
        { p: [1275, 777], d: [-0.00, 0.68] },
        { p: [1316, 451], d: [0.00, -0.68] },
        { p: [1068, 562], d: [-0.68, 0.00] },
        { p: [1069, 262], d: [0.34, 0.59] },
        { p: [448, 537], d: [0.05, -0.68] },
        { p: [853, 377], d: [-0.53, 0.44] },
        { p: [716, 625], d: [-0.68, 0.05] },
        { p: [324, 252], d: [-0.44, -0.52] },
        { p: [168, 443], d: [-0.68, 0.00] },
        { p: [670, 239], d: [-0.65, -0.20] },
        { p: [531, 821], d: [0.68, -0.04] },
        { p: [183, 825], d: [-0.68, 0.00] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, cipherCombinationsDuoHunters, cipherAllDuoHunters, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests, phoneBooths, springBox,
      basements, spawnPoints, spawnPointCombinations, spawnPointsHunterDuoHunters, fixedSpawns,
      deduction: (() => {
        const { fixed, region, exactly, either, chain } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.moonlitRiverPark.cipher.e2.name"), translate("maps.moonlitRiverPark.cipher.e3.name"), translate("maps.moonlitRiverPark.cipher.e4.name"), translate("maps.moonlitRiverPark.cipher.e1.name"), translate("maps.moonlitRiverPark.cipher.e5.name")];
        const CIPHERS_WEST = [translate("maps.moonlitRiverPark.cipher.w1.name"), translate("maps.moonlitRiverPark.cipher.w2.name"), translate("maps.moonlitRiverPark.cipher.w3.name"), translate("maps.moonlitRiverPark.cipher.w4.name"), translate("maps.moonlitRiverPark.cipher.w5.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.moonlitRiverPark.cipher.m1.name"), translate("maps.moonlitRiverPark.cipher.e1.name")] }),
          region({ name: translate("deduction.rule.type.region.right"), cipherNames: CIPHERS_EAST, min: 3, max: 3 }),
          region({ name: translate("deduction.rule.type.region.left"), cipherNames: CIPHERS_WEST, min: 3, max: 3 }),  
          chain({
            name: translate("deduction.rule.type.chain.moonlitRiverPark"),
            cipherNames: CIPHERS_WEST,
            suffix: 'pentagonNoTwoAbsent',
            mode: 'no', cyclic: true
          }),
          either({ cipherNames: [translate("maps.moonlitRiverPark.cipher.w4.name"), translate("maps.moonlitRiverPark.cipher.e3.name")] }),
          either({ cipherNames: [translate("maps.moonlitRiverPark.cipher.w3.name"), translate("maps.moonlitRiverPark.cipher.e4.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.moonlitRiverPark.cipher.w5.name"), translate("maps.moonlitRiverPark.cipher.w4.name"), translate("maps.moonlitRiverPark.cipher.e5.name")] }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 5;
    const mapName = translate("maps.leosMemory.mapName");
    const mapNameEn = translateEn("maps.leosMemory.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/thumb/5/53/t9v9ezb7qvnlatez60eex59ab1f7w8p.png/750px-%E9%87%8C%E5%A5%A5%E7%9A%84%E5%9B%9E%E5%BF%86_%E4%BF%AF%E8%A7%86%E5%9B%BE_%E5%85%A8.png';
    const mapSize = [750, 635];

    const game_id = 33;
    const scaleRange = [0.30, 0.46];
    const rotateWorldAxes = true;

    const widthM = 168.6;
    const zonesInfo = [38.5, 28.5, 222.3, 194.7, 3, 3];
    const zones = [
      { id: '1', game_id: '52', name: zoneName("topLeft", "maps.leosMemory.zoneNames.zoneNames52") },
      { id: '2', game_id: '53', name: zoneName("topCenter", "maps.leosMemory.zoneNames.zoneNames53") },
      { id: '3', game_id: '54', name: zoneName("topRight", "maps.leosMemory.zoneNames.zoneNames54") },
      { id: '4', game_id: '55', name: zoneName("midLeft", "maps.leosMemory.zoneNames.zoneNames55") },
      { id: '5', game_id: '56', name: zoneName("center", "maps.leosMemory.zoneNames.zoneNames56") },
      { id: '6', game_id: '57', name: zoneName("midRight", "maps.leosMemory.zoneNames.zoneNames57") },
      { id: '7', game_id: '58', name: zoneName("bottomLeft", "maps.leosMemory.zoneNames.zoneNames58") },
      { id: '8', game_id: '59', name: zoneName("bottomCenter", "maps.leosMemory.zoneNames.zoneNames59") },
      { id: '9', game_id: '60', name: zoneName("bottomRight", "maps.leosMemory.zoneNames.zoneNames60") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1zFgW6oEfS', 'https://v.douyin.com/FxKkE1nBno4'];

    const ciphers = [
      { id: 'E_1', pos_id: 13009, name: translate("maps.leosMemory.cipher.e1.name"), location: [507.3, 112.6], feature: translate("maps.leosMemory.cipher.e1.feature") },
      { id: 'E_2', pos_id: 13012, name: translate("maps.leosMemory.cipher.e2.name"), location: [646.9, 198.0], feature: translate("maps.leosMemory.cipher.e2.feature") },
      { id: 'E_3', pos_id: 13010, name: translate("maps.leosMemory.cipher.e3.name"), location: [550.1, 317.6], feature: translate("maps.leosMemory.cipher.e3.feature") },
      { id: 'E_4', pos_id: 13011, name: translate("maps.leosMemory.cipher.e4.name"), location: [643.2, 462.0], feature: translate("maps.leosMemory.cipher.e4.feature") },
      { id: 'M_1', pos_id: 13007, name: translate("maps.leosMemory.cipher.m1.name"), location: [347.2, 177.2], feature: translate("maps.leosMemory.cipher.m1.feature") },
      { id: 'M_2', pos_id: 13006, name: translate("maps.leosMemory.cipher.m2.name"), location: [343.6, 281.5], feature: translate("maps.leosMemory.cipher.m2.feature") },
      { id: 'M_3', pos_id: 13005, name: translate("maps.leosMemory.cipher.m3.name"), location: [351.1, 526.1], feature: translate("maps.leosMemory.cipher.m3.feature") },
      { id: 'M_4', pos_id: 13008, name: translate("maps.leosMemory.cipher.m4.name"), location: [456.0, 516.3], feature: translate("maps.leosMemory.cipher.m4.feature") },
      { id: 'M_5', pos_id: null, name: translate("maps.leosMemory.cipher.m5.name"), location: [446, 360], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'W_1', pos_id: 13002, name: translate("maps.leosMemory.cipher.w1.name"), location: [134.9, 126.0], feature: translate("maps.leosMemory.cipher.w1.feature") },
      { id: 'W_2', pos_id: 13003, name: translate("maps.leosMemory.cipher.w2.name"), location: [133.0, 340.6], feature: translate("maps.leosMemory.cipher.w2.feature") },
      { id: 'W_3', pos_id: 13004, name: translate("maps.leosMemory.cipher.w3.name"), location: [206.1, 308.5], feature: translate("maps.leosMemory.cipher.w3.feature") },
      { id: 'W_4', pos_id: 13001, name: translate("maps.leosMemory.cipher.w4.name"), location: [87.7, 532.7], feature: translate("maps.leosMemory.cipher.w4.feature") },
    ];

    const cipherCombinations = [
      ['E_2', 'E_4', 'E_1', 'M_2', 'M_3', 'W_1', 'W_4'],
      ['E_2', 'E_4', 'E_1', 'M_1', 'M_4', 'W_1', 'W_2'],
      ['E_3', 'E_4', 'E_1', 'M_1', 'M_3', 'W_1', 'W_3'],
      ['E_2', 'E_4', 'M_1', 'M_2', 'M_4', 'W_2', 'W_4'],
      ['E_2', 'E_3', 'M_1', 'M_3', 'W_1', 'W_3', 'W_4']
    ];

    const cipherCombinationsDuoHunters = [
      ['E_1', 'E_2', 'E_4', 'M_1', 'M_2', 'M_3', 'M_4', 'M_5', 'W_1', 'W_3', 'W_4'],
      ['E_1', 'E_2', 'E_3', 'E_4', 'M_1', 'M_4', 'M_5', 'W_1', 'W_2', 'W_3', 'W_4'],
      ['E_1', 'E_2', 'E_3', 'E_4', 'M_1', 'M_2', 'M_3', 'M_4', 'W_1', 'W_3', 'W_4'],
      ['E_1', 'E_2', 'E_3', 'E_4', 'M_1', 'M_2', 'M_3', 'M_5', 'W_1', 'W_2', 'W_4'],
      ['E_2', 'E_3', 'E_4', 'M_1', 'M_2', 'M_3', 'M_4', 'M_5', 'W_1', 'W_3', 'W_4'],
      ['E_1', 'E_3', 'E_4', 'M_1', 'M_2', 'M_4', 'M_5', 'W_1', 'W_2', 'W_3', 'W_4']  
    ];

    const cipherAll = ['E_1', 'E_2', 'E_3', 'E_4', 'M_1', 'M_2', 'M_3', 'M_4', 'W_1', 'W_2', 'W_3', 'W_4']

    const cipherAllDuoHunters = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.leosMemory.fixedHint");
    const hints = [
      '',
      '',
      '',
      '',
      ''
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [63.9, 235.0], location_lock: [64, 211] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [607.6, 64.2], location_lock: [630, 58] },
    ];

    const dungeons = [[534.2, 210.9], [646.2, 506.9], [347.6, 96.5], [104.4, 93.5], [190.4, 538.5]];

    const rocketChairs = [
      { id: '1', location: [91.4, 102.3], name: translate("maps.leosMemory.rocketChair.rc1.name") },
      { id: '2', location: [96.3, 504.9], name: translate("maps.leosMemory.rocketChair.rc2.name") },
      { id: '3', location: [107.9, 284.7], name: translate("maps.leosMemory.rocketChair.rc3.name") },
      { id: '4', location: [145.4, 201.7], name: translate("maps.leosMemory.rocketChair.rc4.name") },
      { id: '5', location: [191.0, 477.7], name: translate("maps.leosMemory.rocketChair.rc5.name") },
      { id: '6', location: [204.0, 83.8], name: translate("maps.leosMemory.rocketChair.rc6.name") },
      { id: '7', location: [239.3, 301.2], name: translate("maps.leosMemory.rocketChair.rc7.name") },
      { id: '8', location: [343.6, 364.8], name: translate("maps.leosMemory.rocketChair.rc8.name") },
      { id: '9', location: [367.6, 516.0], name: translate("maps.leosMemory.rocketChair.rc9.name") },
      { id: '10', location: [382.6, 114.8], name: translate("maps.leosMemory.rocketChair.rc10.name") },
      { id: '11', location: [497.5, 385.6], name: translate("maps.leosMemory.rocketChair.rc11.name") },
      { id: '12', location: [506.8, 270.8], name: translate("maps.leosMemory.rocketChair.rc12.name") },
      { id: '13', location: [518.7, 562.1], name: translate("maps.leosMemory.rocketChair.rc13.name") },
      { id: '14', location: [555.6, 127.2], name: translate("maps.leosMemory.rocketChair.rc14.name") },
      { id: '15', location: [588.9, 491.7], name: translate("maps.leosMemory.rocketChair.rc15.name") },
      { id: '16', location: [611.8, 197.1], name: translate("maps.leosMemory.rocketChair.rc16.name") },
      { id: '17', location: [643.4, 322.3], name: translate("maps.leosMemory.rocketChair.rc17.name") },
      { id: '18', location: [656.4, 488.2], name: translate("maps.leosMemory.rocketChair.rc18.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['12', '7', '8', '11', '5', '2', '9', '13'],
      sets: [
        ['6', '14', '3', '17', '15'],
        ['1', '10', '14', '16', '4', '18'],
        ['6', '1', '10', '14', '4', '17', '18'],
        ['1', '10', '16', '4', '17', '18'],
        ['1', '10', '14', '16', '3', '15'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [626.9, 169.7], model_name: 'dm65_scene_cabinet_01_4678' },
      { location: [107.8, 327.8], model_name: 'dm65_scene_cabinet_01_4679' },
      { location: [248.7, 68.2], model_name: 'dm65_scene_cabinet_01_4680' },
      { location: [645.8, 480.6], model_name: 'dm65_scene_cabinet_01_4682' },
      { location: [122.6, 576.2], model_name: 'dm65_scene_cabinet_01_4683' },
      { location: [83.5, 117.7], model_name: 'dm65_scene_cabinet_01_4684' },
      { location: [379.3, 123.9], model_name: 'dm65_scene_cabinet_01_4685' },
      { location: [71.1, 578.8], model_name: 'dm65_scene_cabinet_01_4686' },
    ];

    const chests = [[274.0, 115.1], [538.0, 166.2], [622.3, 233.8], [174.9, 336.9], [381.2, 402.3], [591.5, 423.0], [182.4, 555.8]];

    const phoneBooths = [[178, 163], [146, 602], [356, 329], [528, 164], [606, 443]];

    const basements = {
      basement_1: {
        rocketChairs: [[343.3, -32, 158.1], [385.8, -32, 159.5], [359.6, -32, 193.3], [386.6, -32, 192.6]],
        lockers: [[332.9, -32.1, 185.3], [339.7, -32.1, 185.3], [367.6, -32.1, 142.4], [374.0, -32.1, 142.4]],
        chests: [[407.4, -32, 173.4]],
      },
      basement_2: {
        rocketChairs: [[351.4, -32, 469.8], [308.6, -32, 471.7], [357.3, -32, 494.0], [346.0, -32, 495.7]],
        lockers: [[299.7, -32.1, 496.1], [306.2, -32.1, 496.1], [333.7, -32.1, 453.5]],
        chests: [[372.9, -32, 482.6]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [86, 446], flag_duoHunters: true },
        { id: 's_2', location: [102, 86], flag_duoHunters: true },
        { id: 's_3', location: [102, 580], flag_duoHunters: true },
        { id: 's_4', location: [131, 233], flag_duoHunters: true },
        { id: 's_5', location: [157, 196] },
        { id: 's_6', location: [178, 334], flag_duoHunters: true },
        { id: 's_7', location: [192, 94], flag_duoHunters: true },
        { id: 's_8', location: [230, 540], flag_duoHunters: true },
        { id: 's_9', location: [267, 254], flag_duoHunters: true },
        { id: 's_10', location: [273, 379], flag_duoHunters: true },
        { id: 's_11', location: [295, 128] },
        { id: 's_12', location: [318, 455], flag_duoHunters: true },
        { id: 's_13', location: [345, 308], flag_duoHunters: true },
        { id: 's_14', location: [360, 150], flag_duoHunters: true },
        { id: 's_15', location: [371, 471], flag_duoHunters: true },
        { id: 's_16', location: [423, 596], flag_duoHunters: true },
        { id: 's_17', location: [430, 310] },
        { id: 's_18', location: [478, 143], flag_duoHunters: true },
        { id: 's_19', location: [483, 280], flag_duoHunters: true },
        { id: 's_20', location: [491, 367] },
        { id: 's_21', location: [521, 483], flag_duoHunters: true },
        { id: 's_22', location: [574, 539] },
        { id: 's_23', location: [577, 403], flag_duoHunters: true },
        { id: 's_24', location: [586, 100], flag_duoHunters: true },
        { id: 's_25', location: [642, 323], flag_duoHunters: true },
        { id: 's_26', location: [660, 474], flag_duoHunters: true },
        { id: 's_27', location: [666, 184], flag_duoHunters: true },
      ],
      hunter: [
        { id: 'h_1', location: [64, 162] },
        { id: 'h_2', location: [175, 578] },
        { id: 'h_3', location: [200, 253] },
        { id: 'h_4', location: [265, 514] },
        { id: 'h_5', location: [295, 128] },
        { id: 'h_6', location: [328, 530] },
        { id: 'h_7', location: [382, 382] },
        { id: 'h_8', location: [407, 216] },
        { id: 'h_9', location: [430, 126] },
        { id: 'h_10', location: [570, 255] },
        { id: 'h_11', location: [572, 282] },
        { id: 'h_12', location: [574, 367] },
        { id: 'h_13', location: [622, 516] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_4', 's_13', 's_6', 's_16'], hunter: 'h_2' },
      { survivor: ['s_4', 's_9', 's_20', 's_21'], hunter: 'h_4' },
      { survivor: ['s_11', 's_9', 's_15', 's_22'], hunter: 'h_10' },
      { survivor: ['s_14', 's_17', 's_10', 's_1'], hunter: 'h_1' },
      { survivor: ['s_7', 's_6', 's_23', 's_12'], hunter: 'h_8' },
      { survivor: ['s_2', 's_5', 's_25', 's_10'], hunter: 'h_9' },
      { survivor: ['s_18', 's_19', 's_15', 's_8'], hunter: 'h_3' },
      { survivor: ['s_9', 's_23', 's_1', 's_22'], hunter: 'h_6' },
      { survivor: ['s_18', 's_14', 's_12', 's_16'], hunter: 'h_12' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_2', 'h_11'], ['h_2', 'h_1'], ['h_2', 'h_5'], ['h_2', 'h_13'], ['h_2', 'h_7'],
      ['h_11', 'h_1'], ['h_11', 'h_5'], ['h_11', 'h_13'], ['h_11', 'h_7'], ['h_1', 'h_5'],
      ['h_1', 'h_13'], ['h_1', 'h_7'], ['h_5', 'h_13'], ['h_5', 'h_7'], ['h_13', 'h_7'],
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[232, 307], [559, 382]],
      photographer: [
        { p: [64, 504], d: [-0.00, -0.37] },
        { p: [219, 271], d: [0.38, -0.01] },
        { p: [451, 145], d: [0.38, -0.01] },
        { p: [530, 197], d: [0.00, 0.37] },
        { p: [139, 413], d: [-0.00, -0.37] },
        { p: [528, 400], d: [0.38, -0.00] },
        { p: [342, 337], d: [-0.00, -0.37] },
        { p: [244, 129], d: [0.01, 0.37] },
        { p: [134, 256], d: [-0.00, -0.37] },
        { p: [166, 71], d: [0.01, 0.37] },
        { p: [143, 567], d: [0.38, -0.02] },
        { p: [485, 550], d: [0.00, 0.37] },
        { p: [620, 535], d: [-0.38, 0.00] },
        { p: [644, 298], d: [-0.38, 0.00] },
        { p: [369, 483], d: [-0.00, -0.37] },
      ],
      madEyes: [
        { p: [162, 501], d: [0.00, 0.37] },
        { p: [147, 132], d: [-0.38, 0.00] },
        { p: [312, 490], d: [0.38, -0.00] },
        { p: [112, 359], d: [-0.38, 0.00] },
        { p: [310, 321], d: [-0.32, -0.20] },
        { p: [549, 290], d: [-0.38, 0.00] },
        { p: [630, 484], d: [-0.00, -0.37] },
        { p: [573, 174], d: [-0.06, -0.37] },
        { p: [331, 95], d: [-0.38, 0.00] },
        { p: [467, 542], d: [-0.38, 0.00] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, cipherCombinationsDuoHunters, cipherAllDuoHunters, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests, phoneBooths,
      basements, spawnPoints, spawnPointCombinations, spawnPointsHunterDuoHunters, fixedSpawns,
      deduction: (() => {
        const { region, exactly, chain, implies, link } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.leosMemory.cipher.e1.name"), translate("maps.leosMemory.cipher.e2.name"), translate("maps.leosMemory.cipher.e3.name"), translate("maps.leosMemory.cipher.e4.name")];
        const CIPHERS_MIDDLE = [translate("maps.leosMemory.cipher.m1.name"), translate("maps.leosMemory.cipher.m2.name"), translate("maps.leosMemory.cipher.m3.name"), translate("maps.leosMemory.cipher.m4.name")];
        const CIPHERS_WEST = [translate("maps.leosMemory.cipher.w1.name"), translate("maps.leosMemory.cipher.w2.name"), translate("maps.leosMemory.cipher.w3.name"), translate("maps.leosMemory.cipher.w4.name")];
        const rules = [
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 3 }),
          implies({
            pres: [translate("maps.leosMemory.cipher.w2.name"), translate("maps.leosMemory.cipher.w3.name")], cons: [translate("maps.leosMemory.cipher.m1.name")],
            text: translate("deduction.rule.type.implies.text.leosMemory")
          }),
          exactly({ n: 2, cipherNames: [translate("maps.leosMemory.cipher.w1.name"), translate("maps.leosMemory.cipher.m1.name"), translate("maps.leosMemory.cipher.m2.name")] }),
          exactly({ n: 2, cipherNames: [translate("maps.leosMemory.cipher.w4.name"), translate("maps.leosMemory.cipher.m1.name"), translate("maps.leosMemory.cipher.e1.name")] }),
          chain({
            cipherNames: [translate("maps.leosMemory.cipher.w2.name"), translate("maps.leosMemory.cipher.w3.name"), translate("maps.leosMemory.cipher.m2.name"), translate("maps.leosMemory.cipher.e3.name")],
            suffix: 'noTwoAdjacent',
            mode: 'yes', cyclic: false, 
          }),
          link({
            name: translate("deduction.rule.type.link.east"),
            region: CIPHERS_EAST,
            text: translate("deduction.rule.type.link.east.text"),
            positive: true, marker: translate("maps.leosMemory.cipher.e1.name")
          }),
          link({
            name: translate("deduction.rule.type.link.west"),
            region: CIPHERS_WEST,
            text: translate("deduction.rule.type.link.west.text"),
            positive: false, marker: translate("maps.leosMemory.cipher.e4.name")
          }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 6;
    const mapName = translate("maps.eversleepingTown.mapName");
    const mapNameEn = translateEn("maps.eversleepingTown.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/thumb/2/2f/cdwrcy0q4j8t8wqmo6gv50xbe0mptak.png/750px-%E6%B0%B8%E7%9C%A0%E9%95%87_%E4%BF%AF%E8%A7%86%E5%9B%BE_%E5%85%A8.png';
    const mapSize = [750, 874];

    const game_id = 39;
    const scaleRange = [0.37, 0.56];
    const rotateWorldAxes = false;

    const widthM = 137;
    const zonesInfo = [89.4, 30.2, 206.1, 196.3, 3, 3];
    const zones = [
      { id: '1', game_id: '61', name: zoneName("bottomLeft", "maps.eversleepingTown.zoneNames.zoneNames61") },
      { id: '2', game_id: '62', name: zoneName("midLeft", "maps.eversleepingTown.zoneNames.zoneNames62") },
      { id: '3', game_id: '63', name: zoneName("topLeft", "maps.eversleepingTown.zoneNames.zoneNames63") },
      { id: '4', game_id: '64', name: zoneName("bottomCenter", "maps.eversleepingTown.zoneNames.zoneNames64") },
      { id: '5', game_id: '65', name: zoneName("center", "maps.eversleepingTown.zoneNames.zoneNames65") },
      { id: '6', game_id: '66', name: zoneName("topCenter", "maps.eversleepingTown.zoneNames.zoneNames66") },
      { id: '7', game_id: '67', name: zoneName("bottomRight", "maps.eversleepingTown.zoneNames.zoneNames67") },
      { id: '8', game_id: '68', name: zoneName("midRight", "maps.eversleepingTown.zoneNames.zoneNames68") },
      { id: '9', game_id: '69', name: zoneName("topRight", "maps.eversleepingTown.zoneNames.zoneNames69") },
      { id: '10', game_id: '70', name: zoneName("right", "maps.eversleepingTown.zoneNames.zoneNames70") },
    ];
    const law_urls = [];

    const ciphers = [
      { id: 'W_1', pos_id: 20008, name: translate("maps.eversleepingTown.cipher.w1.name"), location: [100.0, 462.4], feature: translate("maps.eversleepingTown.cipher.w1.feature"), locked: true },
      { id: 'W_2', pos_id: 20012, name: translate("maps.eversleepingTown.cipher.w2.name"), location: [162.5, 233.4], feature: translate("maps.eversleepingTown.cipher.w2.feature") },
      { id: 'W_3', pos_id: 20001, name: translate("maps.eversleepingTown.cipher.w3.name"), location: [256.9, 205.4], feature: translate("maps.eversleepingTown.cipher.w3.feature") },
      { id: 'E_1', pos_id: 20013, name: translate("maps.eversleepingTown.cipher.e1.name"), location: [519.0, 175.0], feature: translate("maps.eversleepingTown.cipher.e1.feature") },
      { id: 'E_2', pos_id: 20003, name: translate("maps.eversleepingTown.cipher.e2.name"), location: [661.2, 195.2], feature: translate("maps.eversleepingTown.cipher.e2.feature") },
      { id: 'E_3', pos_id: 20005, name: translate("maps.eversleepingTown.cipher.e3.name"), location: [553.3, 413.3], feature: translate("maps.eversleepingTown.cipher.e3.feature") },
      { id: 'E_4', pos_id: 20004, name: translate("maps.eversleepingTown.cipher.e4.name"), location: [655.3, 495.2], feature: translate("maps.eversleepingTown.cipher.e4.feature") },
      { id: 'E_5', pos_id: 20006, name: translate("maps.eversleepingTown.cipher.e5.name"), location: [546.9, 709.6], feature: translate("maps.eversleepingTown.cipher.e5.feature") },
      { id: 'E_6', pos_id: 20011, name: translate("maps.eversleepingTown.cipher.e6.name"), location: [469.8, 624.6], feature: translate("maps.eversleepingTown.cipher.e6.feature") },
      { id: 'E_7', pos_id: null, name: translate("maps.eversleepingTown.cipher.e7.name"), location: [496, 270], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'E_8', pos_id: null, name: translate("maps.eversleepingTown.cipher.e8.name"), location: [722, 328], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'M_1', pos_id: 20002, name: translate("maps.eversleepingTown.cipher.m1.name"), location: [455.6, 143.5], feature: translate("maps.eversleepingTown.cipher.m1.feature") },
      { id: 'M_2', pos_id: 20010, name: translate("maps.eversleepingTown.cipher.m2.name"), location: [388.2, 359.9], feature: translate("maps.eversleepingTown.cipher.m2.feature") },
      { id: 'M_3', pos_id: 20007, name: translate("maps.eversleepingTown.cipher.m3.name"), location: [373.5, 501.1], floor: 'upper', feature: translate("maps.eversleepingTown.cipher.m3.feature") },
      { id: 'M_4', pos_id: 20009, name: translate("maps.eversleepingTown.cipher.m4.name"), location: [317.9, 557.4], feature: translate("maps.eversleepingTown.cipher.m4.feature") },
      { id: 'M_5', pos_id: null, name: translate("maps.eversleepingTown.cipher.m5.name"), location: [256, 360], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
    ];

    const cipherCombinations = [
      ['W_1', 'W_3', 'E_2', 'E_4', 'E_5', 'M_2', 'M_3'],
      ['W_1', 'W_2', 'E_2', 'E_3', 'E_6', 'M_1', 'M_2'],
      ['W_1', 'W_2', 'E_2', 'E_4', 'E_5', 'M_1', 'M_3'],
      ['W_1', 'W_3', 'E_1', 'E_3', 'E_5', 'M_2', 'M_4'],
      ['W_1', 'W_2', 'E_1', 'E_3', 'E_6', 'M_2', 'M_3']
    ];

    const cipherCombinationsDuoHunters = [
      ['E_3', 'E_4', 'E_6', 'E_7', 'M_1', 'M_2', 'M_3', 'M_4', 'W_1', 'W_2', 'W_3'],
      ['E_3', 'E_4', 'E_5', 'E_6', 'E_7', 'M_1', 'M_2', 'M_5', 'W_1', 'W_2', 'W_3'],
      ['E_3', 'E_5', 'E_6', 'M_1', 'M_2', 'M_3', 'M_4', 'M_5', 'W_1', 'W_2', 'W_3'],
      ['E_2', 'E_4', 'E_6', 'E_7', 'E_8', 'M_2', 'M_3', 'M_4', 'W_1', 'W_2', 'W_3'],
      ['E_2', 'E_4', 'E_5', 'E_6', 'E_7', 'M_1', 'M_2', 'M_3', 'M_4', 'W_1', 'W_2'],
      ['E_2', 'E_4', 'E_5', 'E_6', 'E_8', 'M_1', 'M_2', 'M_3', 'M_4', 'W_1', 'W_3'],
    ];

    const cipherAll = ['E_1', 'E_2', 'E_3', 'E_4', 'E_5', 'E_6', 'M_1', 'M_2', 'M_3', 'M_4', 'W_1', 'W_2', 'W_3']

    const cipherAllDuoHunters = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.eversleepingTown.fixedHint");
    const hints = [
      '',
      '',
      '',
      '',
      ''
    ];

    const escapeDoors = [
      { game_id: '2', name: translate("maps.default.escapeDoor.mainEntrance"), location: [363.5, 34.4], location_lock: [374, 20] },
      { game_id: '1', name: translate("maps.default.escapeDoor.sideEntrance"), location: [234.2, 622.3], location_lock: [209, 616] },
    ];

    const dungeons = [[159.5, 308.5], [621.1, 533.4], [400.5, 345.5]];

    const rocketChairs = [
      { id: '1', location: [178.3, 431.8], name: translate("maps.eversleepingTown.rocketChair.rc1.name") },
      { id: '2', location: [186.7, 135.4], name: translate("maps.eversleepingTown.rocketChair.rc2.name") },
      { id: '3', location: [222.1, 250.1], name: translate("maps.eversleepingTown.rocketChair.rc3.name") },
      { id: '4', location: [275.4, 540.9], name: translate("maps.eversleepingTown.rocketChair.rc4.name") },
      { id: '5', location: [279.6, 117.3], name: translate("maps.eversleepingTown.rocketChair.rc5.name") },
      { id: '6', location: [309.2, 421.3], name: translate("maps.eversleepingTown.rocketChair.rc6.name") },
      { id: '7', location: [375.8, 226.1], name: translate("maps.eversleepingTown.rocketChair.rc7.name") },
      { id: '8', location: [379.0, 637.9], name: translate("maps.eversleepingTown.rocketChair.rc8.name") },
      { id: '9', location: [515.3, 100.5], name: translate("maps.eversleepingTown.rocketChair.rc9.name") },
      { id: '10', location: [516.8, 440.6], name: translate("maps.eversleepingTown.rocketChair.rc10.name") },
      { id: '11', location: [539.6, 741.3], name: translate("maps.eversleepingTown.rocketChair.rc11.name") },
      { id: '12', location: [549.3, 313.3], name: translate("maps.eversleepingTown.rocketChair.rc12.name") },
      { id: '13', location: [585.2, 623.7], name: translate("maps.eversleepingTown.rocketChair.rc13.name") },
      { id: '14', location: [613.7, 219.1], name: translate("maps.eversleepingTown.rocketChair.rc14.name") },
      { id: '15', location: [645.4, 385.2], name: translate("maps.eversleepingTown.rocketChair.rc15.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['9', '2', '7', '3', '15', '6', '1', '10', '4', '13', '8', '11'],
      sets: [
        ['5', '14'],
        ['12'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [419.7, 344.1], model_name: 'dm65_scene_cabinet_03_2584_12' },
      { location: [563.9, 214.4], model_name: 'dm65_scene_cabinet_03_2585_14' },
      { location: [104.6, 589.3], model_name: 'dm65_scene_cabinet_03_2586_16' },
      { location: [348.1, 848.1], model_name: 'dm65_scene_cabinet_03_6871_2' },
      { location: [666.8, 736.7], model_name: 'dm65_scene_cabinet_03_6881_22' },
      { location: [459.5, 535.2], model_name: 'dm65_scene_cabinet_03_6882_24' },
      { location: [231.7, 330.1], model_name: 'dm65_scene_cabinet_03_6885_30' },
    ];

    const chests = [[231.3, 138.6], [576.5, 217.0], [302.2, 358.6], [180.6, 371.6], [427.7, 705.4]];

    const phoneBooths = [[250, 397], [264, 196], [378, 553], [563, 216], [602, 416]];

    const basements = {
      basement_1: {
        rocketChairs: [[538.1, -39, 73.4], [571.6, -39, 73.5], [568.8, -39, 115.0], [587.3, -39, 115.3]],
        lockers: [[571.3, -39.0, 129.9], [603.5, -39.0, 76.5], [610.5, -39.0, 76.5]],
        chests: [[513.4, -39, 93.8]],
      },
      basement_2: {
        rocketChairs: [[706.4, -40, 615.3], [685.4, -40, 641.0], [724.1, -40, 647.0], [685.3, -40, 661.0]],
        lockers: [[668.0, -39.4, 646.1], [721.6, -39.4, 685.2], [721.6, -39.4, 678.2]],
        chests: [[703.8, -39, 587.9]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [88, 310], flag_duoHunters: true },
        { id: 's_2', location: [140, 76], flag_duoHunters: true },
        { id: 's_3', location: [162, 592], flag_duoHunters: true },
        { id: 's_4', location: [164, 322], flag_duoHunters: true },
        { id: 's_5', location: [181, 404], flag_duoHunters: true },
        { id: 's_6', location: [248, 243], flag_duoHunters: true },
        { id: 's_7', location: [250, 342], flag_duoHunters: true },
        { id: 's_8', location: [271, 181], flag_duoHunters: true },
        { id: 's_9', location: [291, 230], flag_duoHunters: true },
        { id: 's_10', location: [294, 44], flag_duoHunters: true },
        { id: 's_11', location: [331, 482] },
        { id: 's_12', location: [331, 493], flag_duoHunters: true },
        { id: 's_13', location: [366, 667], flag_duoHunters: true },
        { id: 's_14', location: [367, 521], flag_duoHunters: true },
        { id: 's_15', location: [394, 320], flag_duoHunters: true },
        { id: 's_16', location: [412, 424], flag_duoHunters: true },
        { id: 's_17', location: [442, 774], flag_duoHunters: true },
        { id: 's_18', location: [443, 248], flag_duoHunters: true },
        { id: 's_19', location: [494, 80], flag_duoHunters: true },
        { id: 's_20', location: [496, 701], flag_duoHunters: true },
        { id: 's_21', location: [530, 556], flag_duoHunters: true },
        { id: 's_22', location: [560, 327], flag_duoHunters: true },
        { id: 's_23', location: [601, 315], flag_duoHunters: true  },
        { id: 's_24', location: [611, 325] },
        { id: 's_25', location: [618, 511], flag_duoHunters: true },
        { id: 's_26', location: [638, 180], flag_duoHunters: true },
        { id: 's_27', location: [662, 483], flag_duoHunters: true },
        { id: 's_28', location: [662, 772], flag_duoHunters: true },
        { id: 's_29', location: [698, 250], flag_duoHunters: true },
        { id: 's_30', location: [708, 522], flag_duoHunters: true },
        { id: 's_31', location: [730, 355], flag_duoHunters: true },
      ],
      hunter: [
        { id: 'h_1', location: [100, 213] },
        { id: 'h_2', location: [109, 417] },
        { id: 'h_3', location: [242, 596] },
        { id: 'h_4', location: [305, 40] },
        { id: 'h_5', location: [614, 628] },
        { id: 'h_6', location: [653, 210] },
        { id: 'h_7', location: [720, 363] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_15', 's_24', 's_25', 's_13'], hunter: 'h_2' },
      { survivor: ['s_26', 's_15', 's_12', 's_20'], hunter: 'h_1' },
      { survivor: ['s_4', 's_22', 's_16', 's_13'], hunter: 'h_4' },
      { survivor: ['s_6', 's_5', 's_11', 's_21'], hunter: 'h_6' },
      { survivor: ['s_9', 's_18', 's_7', 's_14'], hunter: 'h_7' },
      { survivor: ['s_8', 's_23', 's_15', 's_12'], hunter: 'h_5' },
      { survivor: ['s_6', 's_15', 's_31', 's_27'], hunter: 'h_3' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_2', 'h_1'], ['h_2', 'h_4'], ['h_2', 'h_6'], ['h_2', 'h_7'], ['h_2', 'h_5'], ['h_2', 'h_3'], ['h_1', 'h_4'],
      ['h_1', 'h_6'], ['h_1', 'h_7'], ['h_1', 'h_5'], ['h_1', 'h_3'], ['h_4', 'h_6'], ['h_4', 'h_7'], ['h_4', 'h_5'],
      ['h_4', 'h_3'], ['h_6', 'h_7'], ['h_6', 'h_5'], ['h_6', 'h_3'], ['h_7', 'h_5'], ['h_7', 'h_3'], ['h_5', 'h_3'],
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[529, 288], [105, 412]],
      photographer: [
        { p: [521, 730], d: [-0.46, -0.00] },
        { p: [619, 613], d: [-0.46, -0.00] },
        { p: [360, 662], d: [0.00, -0.46] },
        { p: [260, 554], d: [0.46, 0.00] },
        { p: [187, 394], d: [-0.46, -0.00] },
        { p: [372, 471], d: [0.00, -0.46] },
        { p: [599, 448], d: [-0.00, 0.46] },
        { p: [649, 331], d: [0.00, -0.46] },
        { p: [463, 288], d: [0.46, 0.00] },
        { p: [284, 263], d: [0.00, -0.46] },
        { p: [194, 119], d: [-0.46, -0.00] },
        { p: [447, 68], d: [0.46, 0.00] },
        { p: [604, 167], d: [0.46, 0.00] },
      ],
      madEyes: [
        { p: [572, 757], d: [0.00, -0.46] },
        { p: [642, 510], d: [-0.46, -0.00] },
        { p: [466, 612], d: [0.46, 0.00] },
        { p: [165, 497], d: [-0.00, 0.46] },
        { p: [236, 365], d: [0.00, -0.46] },
        { p: [352, 250], d: [-0.46, -0.00] },
        { p: [473, 426], d: [-0.00, 0.46] },
        { p: [639, 297], d: [0.00, -0.46] },
        { p: [511, 161], d: [-0.00, 0.46] },
        { p: [244, 105], d: [0.00, -0.46] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, cipherCombinationsDuoHunters, cipherAllDuoHunters, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests, phoneBooths,
      basements, spawnPoints, spawnPointCombinations, spawnPointsHunterDuoHunters, fixedSpawns,
      deduction: (() => {
        const { fixed, region, either, atMost1 } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.eversleepingTown.cipher.e1.name"), translate("maps.eversleepingTown.cipher.e2.name"), translate("maps.eversleepingTown.cipher.e3.name"), translate("maps.eversleepingTown.cipher.e4.name"), translate("maps.eversleepingTown.cipher.e5.name"), translate("maps.eversleepingTown.cipher.e6.name")];
        const CIPHERS_MIDDLE = [translate("maps.eversleepingTown.cipher.m1.name"), translate("maps.eversleepingTown.cipher.m2.name"), translate("maps.eversleepingTown.cipher.m3.name"), translate("maps.eversleepingTown.cipher.m4.name")];
        const CIPHERS_WEST = [translate("maps.eversleepingTown.cipher.w1.name"), translate("maps.eversleepingTown.cipher.w2.name"), translate("maps.eversleepingTown.cipher.w3.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.eversleepingTown.cipher.w1.name")] }),
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 3, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 2, max: 2 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 2 }),
          either({ cipherNames: [translate("maps.eversleepingTown.cipher.w2.name"), translate("maps.eversleepingTown.cipher.w3.name")] }),
          either({ cipherNames: [translate("maps.eversleepingTown.cipher.e1.name"), translate("maps.eversleepingTown.cipher.e2.name")] }),
          either({ cipherNames: [translate("maps.eversleepingTown.cipher.e3.name"), translate("maps.eversleepingTown.cipher.e4.name")] }),
          either({ cipherNames: [translate("maps.eversleepingTown.cipher.e5.name"), translate("maps.eversleepingTown.cipher.e6.name")] }),
          atMost1({ cipherNames: [translate("maps.eversleepingTown.cipher.m3.name"), translate("maps.eversleepingTown.cipher.m4.name")] }),
          atMost1({ cipherNames: [translate("maps.eversleepingTown.cipher.m1.name"), translate("maps.eversleepingTown.cipher.m4.name")] }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 7;
    const mapName = translate("maps.chinaTown.mapName");
    const mapNameEn = translateEn("maps.chinaTown.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/c/cb/4g9knengpuuk8uyssm4zvpf1evw3d80.png';
    const mapSize = [1345, 1152];

    const game_id = 40;
    const scaleRange = [0.64, 0.97];
    const rotateWorldAxes = false;

    const widthM = 144.1;
    const zonesInfo = [83, 39, 406.5, 355.1, 3, 3];
    const zones = [
      { id: '1', game_id: '71', name: zoneName("topLeft", "maps.chinaTown.zoneNames.zoneNames71") },
      { id: '2', game_id: '72', name: zoneName("topCenter", "maps.chinaTown.zoneNames.zoneNames72") },
      { id: '3', game_id: '73', name: zoneName("topRight", "maps.chinaTown.zoneNames.zoneNames73") },
      { id: '4', game_id: '74', name: zoneName("midLeft", "maps.chinaTown.zoneNames.zoneNames74") },
      { id: '5', game_id: '75', name: zoneName("center", "maps.chinaTown.zoneNames.zoneNames75") },
      { id: '6', game_id: '76', name: zoneName("midRight", "maps.chinaTown.zoneNames.zoneNames76") },
      { id: '7', game_id: '77', name: zoneName("bottomLeft", "maps.chinaTown.zoneNames.zoneNames77") },
      { id: '8', game_id: '78', name: zoneName("bottomCenter", "maps.chinaTown.zoneNames.zoneNames78") },
      { id: '9', game_id: '79', name: zoneName("bottomRight", "maps.chinaTown.zoneNames.zoneNames79") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1QGpF6CEos', ''];

    const ciphers = [
      { id: 'E_2', pos_id: 22104, name: translate("maps.chinaTown.cipher.e2.name"), location: [1093.8, 563.4], feature: translate("maps.chinaTown.cipher.e2.feature"), locked: true },
      { id: 'E_1', pos_id: 22105, name: translate("maps.chinaTown.cipher.e1.name"), location: [1042.3, 249.9], feature: translate("maps.chinaTown.cipher.e1.feature") },
      { id: 'E_3', pos_id: 22106, name: translate("maps.chinaTown.cipher.e3.name"), location: [1101.8, 841.7], feature: translate("maps.chinaTown.cipher.e3.feature") },
      { id: 'M_1', pos_id: 22109, name: translate("maps.chinaTown.cipher.m1.name"), location: [759.1, 330.2], feature: translate("maps.chinaTown.cipher.m1.feature") },
      { id: 'M_2', pos_id: 22114, name: translate("maps.chinaTown.cipher.m2.name"), location: [703.8, 631.3], feature: translate("maps.chinaTown.cipher.m2.feature") },
      { id: 'M_3', pos_id: 22108, name: translate("maps.chinaTown.cipher.m3.name"), location: [500.4, 693.4], feature: translate("maps.chinaTown.cipher.m3.feature") },
      { id: 'M_4', pos_id: 22102, name: translate("maps.chinaTown.cipher.m4.name"), location: [453.4, 818.3], feature: translate("maps.chinaTown.cipher.m4.feature") },
      { id: 'M_5', pos_id: 22103, name: translate("maps.chinaTown.cipher.m5.name"), location: [883.2, 975.2], feature: translate("maps.chinaTown.cipher.m5.feature") },
      { id: 'W_1', pos_id: 22110, name: translate("maps.chinaTown.cipher.w1.name"), location: [344.9, 219.0], feature: translate("maps.chinaTown.cipher.w1.feature") },
      { id: 'W_2', pos_id: 22101, name: translate("maps.chinaTown.cipher.w2.name"), location: [406.3, 342.2], feature: translate("maps.chinaTown.cipher.w2.feature") },
      { id: 'W_3', pos_id: 22112, name: translate("maps.chinaTown.cipher.w3.name"), location: [119.5, 535.1], feature: translate("maps.chinaTown.cipher.w3.feature") },
      { id: 'W_4', pos_id: 22107, name: translate("maps.chinaTown.cipher.w4.name"), location: [173.7, 792.0], feature: translate("maps.chinaTown.cipher.w4.feature") },
    ];

    const cipherCombinations = [
      ['E_2', 'E_1', 'E_3', 'M_2', 'M_4', 'W_2', 'W_4'],
      ['E_2', 'E_3', 'M_1', 'M_3', 'M_5', 'W_1', 'W_4'],
      ['E_2', 'E_1', 'M_1', 'M_3', 'M_5', 'W_2', 'W_4'],
      ['E_2', 'E_1', 'E_3', 'M_3', 'M_5', 'W_1', 'W_4'],
      ['E_2', 'E_3', 'M_1', 'M_3', 'W_1', 'W_3', 'W_4'],
      ['E_2', 'E_1', 'M_2', 'M_4', 'M_5', 'W_1', 'W_3']
    ];

    const cipherAll = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.chinaTown.fixedHint");
    const hints = [
      translate("maps.chinaTown.hint.hint0"),
      translate("maps.chinaTown.hint.hint1"),
      '',
      translate("maps.chinaTown.hint.hint3"),
      translate("maps.chinaTown.hint.hint4"),
      ''
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [705, 1134], location_lock: [667, 1134] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [776.5, 15.1], location_lock: [818, 18] },
    ];

    const dungeons = [[152.6, 999.8], [346.5, 462.7], [1204.3, 411.3]];

    const rocketChairs = [
      { id: '1', location: [104.7, 622.0], name: translate("maps.chinaTown.rocketChair.rc1.name") },
      { id: '2', location: [229.3, 177.7], name: translate("maps.chinaTown.rocketChair.rc2.name") },
      { id: '3', location: [269.6, 749.2], name: translate("maps.chinaTown.rocketChair.rc3.name") },
      { id: '4', location: [434.8, 1029.7], name: translate("maps.chinaTown.rocketChair.rc4.name") },
      { id: '5', location: [448.3, 511.3], name: translate("maps.chinaTown.rocketChair.rc5.name") },
      { id: '6', location: [467.8, 196.6], name: translate("maps.chinaTown.rocketChair.rc6.name") },
      { id: '7', location: [489.1, 341.2], name: translate("maps.chinaTown.rocketChair.rc7.name") },
      { id: '8', location: [727.6, 770.1], name: translate("maps.chinaTown.rocketChair.rc8.name") },
      { id: '9', location: [783.3, 515.8], name: translate("maps.chinaTown.rocketChair.rc9.name") },
      { id: '10', location: [789.5, 215.5], name: translate("maps.chinaTown.rocketChair.rc10.name") },
      { id: '11', location: [935.4, 988.0], name: translate("maps.chinaTown.rocketChair.rc11.name") },
      { id: '12', location: [1009.5, 163.8], name: translate("maps.chinaTown.rocketChair.rc12.name") },
      { id: '13', location: [1071.5, 1056.8], name: translate("maps.chinaTown.rocketChair.rc13.name") },
      { id: '14', location: [1081.4, 486.8], name: translate("maps.chinaTown.rocketChair.rc14.name") },
      { id: '15', location: [1185.5, 797.3], name: translate("maps.chinaTown.rocketChair.rc15.name") },
      { id: '16', location: [1294.7, 909.5], name: translate("maps.chinaTown.rocketChair.rc16.name") },
      { id: '17', location: [1298.4, 280.3], name: translate("maps.chinaTown.rocketChair.rc17.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['12', '10', '14', '9', '1', '3', '8', '11', '4', '13', '17'],
      sets: [
        ['2', '7', '16'],
        ['6', '5', '15'],
        ['2', '7', '15'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [935.1, 380.1], model_name: 'dm65_scene_cabinet_01_4079_1' },
      { location: [249.2, 920.7], model_name: 'dm65_scene_cabinet_01_4081_3' },
      { location: [254.1, 150.2], model_name: 'dm65_scene_cabinet_01_4082_5' },
      { location: [1240.8, 534.4], model_name: 'dm65_scene_cabinet_01_4083_8' },
      { location: [816.5, 193.1], model_name: 'dm65_scene_cabinet_01_4084_10' },
      { location: [916.4, 1120.2], model_name: 'dm65_scene_cabinet_01_4085_12' },
    ];

    const chests = [[959.0, 1, 324.4], [224.8, 1, 526.9], [504.2, 1, 918.5], [949.2, 1, 1037.8]];

    const basements = {
      basement_1: {
        rocketChairs: [[877.5, -67, 868.1], [910.5, -67, 874.3], [961.0, -67, 944.9], [885.5, -67, 956.9]],
        lockers: [[849.4, -67.3, 947.7], [854.0, -67.3, 891.5], [861.7, -67.3, 947.7]],
        chests: [[968.3, -67, 892.0]],
      },
      basement_2: {
        rocketChairs: [[216.7, -67, 663.4], [137.5, -67, 666.8], [216.7, -67, 690.5], [141.4, -67, 741.5]],
        lockers: [[141.3, -67.3, 610.8], [141.3, -67.3, 623.6], [203.2, -67.3, 635.1]],
        chests: [[172.0, -67, 776.0]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [181, 678] },
        { id: 's_2', location: [190, 398] },
        { id: 's_3', location: [191, 908] },
        { id: 's_4', location: [288, 449] },
        { id: 's_5', location: [332, 653] },
        { id: 's_6', location: [356, 169] },
        { id: 's_7', location: [416, 771] },
        { id: 's_8', location: [475, 1002] },
        { id: 's_9', location: [505, 603] },
        { id: 's_10', location: [570, 218] },
        { id: 's_11', location: [639, 207] },
        { id: 's_12', location: [700, 703] },
        { id: 's_13', location: [739, 994] },
        { id: 's_14', location: [774, 235] },
        { id: 's_15', location: [836, 396] },
        { id: 's_16', location: [916, 856] },
        { id: 's_17', location: [924, 123] },
        { id: 's_18', location: [1003, 582] },
        { id: 's_19', location: [1028, 994] },
        { id: 's_20', location: [1044, 1009] },
        { id: 's_21', location: [1087, 871] },
        { id: 's_22', location: [1129, 388] },
        { id: 's_23', location: [1259, 473] },
        { id: 's_24', location: [1270, 693] },
      ],
      hunter: [
        { id: 'h_1', location: [170, 177] },
        { id: 'h_2', location: [399, 665] },
        { id: 'h_3', location: [437, 951] },
        { id: 'h_4', location: [720, 483] },
        { id: 'h_5', location: [1013, 102] },
        { id: 'h_6', location: [1110, 947] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_17', 's_18', 's_7', 's_13'], hunter: 'h_1' },
      { survivor: ['s_10', 's_15', 's_4', 's_16'], hunter: 'h_3' },
      { survivor: ['s_1', 's_24', 's_8', 's_20'], hunter: 'h_4' },
      { survivor: ['s_11', 's_22', 's_9', 's_3'], hunter: 'h_6' },
      { survivor: ['s_2', 's_5', 's_12', 's_19'], hunter: 'h_5' },
      { survivor: ['s_6', 's_14', 's_23', 's_21'], hunter: 'h_2' },
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[786, 374], [420, 1000]],
      photographer: [
        { p: [1224, 1050], d: [0.79, 0.00] },
        { p: [937, 962], d: [-0.79, -0.00] },
        { p: [1049, 685], d: [-0.00, -0.78] },
        { p: [1262, 567], d: [0.79, 0.00] },
        { p: [1085, 359], d: [-0.79, -0.00] },
        { p: [824, 128], d: [0.79, 0.00] },
        { p: [720, 363], d: [-0.00, -0.78] },
        { p: [620, 700], d: [0.79, 0.00] },
        { p: [417, 373], d: [0.79, 0.00] },
        { p: [227, 132], d: [0.79, 0.00] },
        { p: [138, 492], d: [0.79, 0.00] },
        { p: [150, 887], d: [0.79, 0.00] },
        { p: [389, 1074], d: [0.79, 0.00] },
        { p: [686, 1032], d: [0.79, 0.00] },
      ],
      madEyes: [
        { p: [208, 565], d: [0.00, 0.79] },
        { p: [229, 967], d: [-0.00, -0.79] },
        { p: [175, 195], d: [-0.00, -0.79] },
        { p: [509, 310], d: [-0.00, -0.79] },
        { p: [597, 693], d: [-0.00, -0.79] },
        { p: [719, 1055], d: [0.00, 0.79] },
        { p: [1091, 900], d: [-0.00, -0.79] },
        { p: [1175, 567], d: [-0.00, -0.79] },
        { p: [1125, 150], d: [-0.00, -0.79] },
        { p: [793, 278], d: [0.79, -0.00] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests,
      basements, spawnPoints, spawnPointCombinations, fixedSpawns,
      deduction: (() => {
        const { fixed, region, either, same, atLeast1, atMost1, chainThree, allAbsent } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.chinaTown.cipher.e1.name"), translate("maps.chinaTown.cipher.e2.name"), translate("maps.chinaTown.cipher.e3.name")];
        const CIPHERS_MIDDLE = [translate("maps.chinaTown.cipher.m1.name"), translate("maps.chinaTown.cipher.m2.name"), translate("maps.chinaTown.cipher.m3.name"), translate("maps.chinaTown.cipher.m4.name"), translate("maps.chinaTown.cipher.m5.name")];
        const CIPHERS_WEST = [translate("maps.chinaTown.cipher.w1.name"), translate("maps.chinaTown.cipher.w2.name"), translate("maps.chinaTown.cipher.w3.name"), translate("maps.chinaTown.cipher.w4.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.chinaTown.cipher.e2.name")] }),
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 3 }),
          either({ cipherNames: [translate("maps.chinaTown.cipher.w1.name"), translate("maps.chinaTown.cipher.w2.name")] }),
          either({ cipherNames: [translate("maps.chinaTown.cipher.m4.name"), translate("maps.chinaTown.cipher.m3.name")] }),
          same({ cipherNames: [translate("maps.chinaTown.cipher.m2.name"), translate("maps.chinaTown.cipher.m4.name")] }),
          atLeast1({ cipherNames: [translate("maps.chinaTown.cipher.m5.name"), translate("maps.chinaTown.cipher.e3.name")] }),
          atLeast1({ cipherNames: [translate("maps.chinaTown.cipher.w4.name"), translate("maps.chinaTown.cipher.m4.name")] }),
          atLeast1({ cipherNames: [translate("maps.chinaTown.cipher.e1.name"), translate("maps.chinaTown.cipher.e3.name")] }),
          atMost1({ cipherNames: [translate("maps.chinaTown.cipher.m1.name"), translate("maps.chinaTown.cipher.m2.name")] }),
          atMost1({ cipherNames: [translate("maps.chinaTown.cipher.w2.name"), translate("maps.chinaTown.cipher.w3.name")] }),
          chainThree({
            name: translate("deduction.rule.type.chain"),
            cipherNames: [translate("maps.chinaTown.cipher.w1.name"), translate("maps.chinaTown.cipher.m1.name"), translate("maps.chinaTown.cipher.e1.name"), translate("maps.chinaTown.cipher.e3.name")],
            suffix: 'noThreeAdjacent'
          }),
          chainThree({
            name: translate("deduction.rule.type.chain"),
            cipherNames: [translate("maps.chinaTown.cipher.w4.name"), translate("maps.chinaTown.cipher.m4.name"), translate("maps.chinaTown.cipher.m5.name"), translate("maps.chinaTown.cipher.e3.name"), translate("maps.chinaTown.cipher.m2.name"), translate("maps.chinaTown.cipher.w3.name"), translate("maps.chinaTown.cipher.w4.name")],
            suffix: 'noThreeAdjacent'
          }),
          allAbsent({
            pres: [translate("maps.chinaTown.cipher.m1.name"), translate("maps.chinaTown.cipher.m2.name")], targets: [translate("maps.chinaTown.cipher.e1.name"), translate("maps.chinaTown.cipher.e3.name"), translate("maps.chinaTown.cipher.m5.name")],
            text: translate("deduction.rule.type.allAbsent.text.chinaTown")
          }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 8;
    const mapName = translate("maps.darkwoods.mapName");
    const mapNameEn = translateEn("maps.darkwoods.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/f/f7/40wez8dwwtlpyuljfmydkle6lpp0gdv.png';
    const mapSize = [1247, 1265];

    const game_id = 75;
    const scaleRange = [0.5, 1.1];
    const rotateWorldAxes = false;

    const widthM = 133.8;
    const zonesInfo = [41.5, 40.5, 393.2, 381.5, 3, 3];
    const zones = [
      { id: '1', game_id: '80', name: zoneName("topLeft", "maps.darkwoods.zoneNames.zoneNames80") },
      { id: '2', game_id: '81', name: zoneName("topCenter", "maps.darkwoods.zoneNames.zoneNames81") },
      { id: '3', game_id: '82', name: zoneName("topRight", "maps.darkwoods.zoneNames.zoneNames82") },
      { id: '4', game_id: '83', name: zoneName("midLeft", "maps.darkwoods.zoneNames.zoneNames83") },
      { id: '5', game_id: '84', name: zoneName("center", "maps.darkwoods.zoneNames.zoneNames84") },
      { id: '6', game_id: '85', name: zoneName("midRight", "maps.darkwoods.zoneNames.zoneNames85") },
      { id: '7', game_id: '86', name: zoneName("bottomLeft", "maps.darkwoods.zoneNames.zoneNames86") },
      { id: '8', game_id: '87', name: zoneName("bottomCenter", "maps.darkwoods.zoneNames.zoneNames87") },
      { id: '9', game_id: '88', name: zoneName("bottomRight", "maps.darkwoods.zoneNames.zoneNames88") },
    ];
    const law_urls = [];

    const ciphers = [
      { id: 'W_1', pos_id: null, name: translate("maps.darkwoods.cipher.w1.name"), location: [379, 265], feature: translate("maps.darkwoods.cipher.w1.feature") },
      { id: 'W_2', pos_id: 93024, name: translate("maps.darkwoods.cipher.w2.name"), location: [261.1, 442.5], feature: translate("maps.darkwoods.cipher.w2.feature") },
      { id: 'W_3', pos_id: null, name: translate("maps.darkwoods.cipher.w3.name"), location: [412, 728], feature: translate("maps.darkwoods.cipher.w3.feature") },
      { id: 'W_4', pos_id: 93023, name: translate("maps.darkwoods.cipher.w4.name"), location: [410.4, 951.9], feature: translate("maps.darkwoods.cipher.w4.feature") },
      { id: 'M_1', pos_id: 93036, name: translate("maps.darkwoods.cipher.m1.name"), location: [534.4, 278.7], feature: translate("maps.darkwoods.cipher.m1.feature") },
      { id: 'M_2', pos_id: 93025, name: translate("maps.darkwoods.cipher.m2.name"), location: [649.0, 406.0], feature: translate("maps.darkwoods.cipher.m2.feature") },
      { id: 'E_3', pos_id: 93021, name: translate("maps.darkwoods.cipher.e3.name"), location: [1059.6, 549.4], feature: translate("maps.darkwoods.cipher.e3.feature") },
      { id: 'M_3', pos_id: 93026, name: translate("maps.darkwoods.cipher.m3.name"), location: [786.1, 651.9], feature: translate("maps.darkwoods.cipher.m3.feature") },
      { id: 'E_1', pos_id: 93027, name: translate("maps.darkwoods.cipher.e1.name"), location: [1096.9, 212.4], feature: translate("maps.darkwoods.cipher.e1.feature") },
      { id: 'E_2', pos_id: 93029, name: translate("maps.darkwoods.cipher.e2.name"), location: [895.4, 398.3], floor: 'upper', feature: translate("maps.darkwoods.cipher.e2.feature") },
      { id: 'E_4', pos_id: null, name: translate("maps.darkwoods.cipher.e4.name"), location: [881, 915], feature: translate("maps.darkwoods.cipher.e4.feature") },
      { id: 'E_5', pos_id: 93031, name: translate("maps.darkwoods.cipher.e5.name"), location: [1073.0, 880.6], feature: translate("maps.darkwoods.cipher.e5.feature") },
      { id: 'M_4', pos_id: 93034, name: translate("maps.darkwoods.cipher.m4.name"), location: [673, 733], feature: translate("maps.darkwoods.cipher.m4.feature") },
      { id: 'M_5', pos_id: 93030, name: translate("maps.darkwoods.cipher.m5.name"), location: [776.8, 990.1], feature: translate("maps.darkwoods.cipher.m5.feature") },
      { id: 'M_6', pos_id: 93035, name: translate("maps.darkwoods.cipher.m6.name"), location: [632.5, 1100.5], feature: translate("maps.darkwoods.cipher.m6.feature") },
    ];

    const cipherCombinations = [
      ['W_1', 'W_3', 'E_1', 'E_3', 'E_4', 'M_2', 'M_6'],
      ['W_2', 'W_4', 'E_1', 'E_3', 'E_5', 'M_2', 'M_6'],
      ['W_2', 'W_4', 'E_2', 'E_3', 'E_5', 'M_1', 'M_4'],
      ['W_2', 'W_4', 'E_2', 'E_5', 'M_1', 'M_3', 'M_5'],
      ['W_2', 'W_4', 'E_1', 'E_5', 'M_1', 'M_3', 'M_5']
    ];

    const cipherAll = ciphers.map((c) => c.id);

    const fixedHint = translate("maps.darkwoods.fixedHint");
    const hints = [
      '',
      '',
      '',
      '',
      ''
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [1223.7, 782.0], location_lock: [1214, 816] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [42.7, 232.0], location_lock: [50, 180] },
    ];

    const dungeons = [[661, 134], [159.7, 952.1], [734.0, 966.8], [977.1, 355.9]];

    const rocketChairs = [
      { id: '1', location: [139.4, 681.1], name: translate("maps.darkwoods.rocketChair.rc1.name") },
      { id: '2', location: [215.8, 1023.0], name: translate("maps.darkwoods.rocketChair.rc2.name") },
      { id: '3', location: [232.0, 310.2], name: translate("maps.darkwoods.rocketChair.rc3.name") },
      { id: '4', location: [384.3, 825.1], name: translate("maps.darkwoods.rocketChair.rc4.name") },
      { id: '5', location: [482.9, 1132.9], name: translate("maps.darkwoods.rocketChair.rc5.name") },
      { id: '6', location: [505.5, 235.2], name: translate("maps.darkwoods.rocketChair.rc6.name") },
      { id: '7', location: [582.2, 451.8], name: translate("maps.darkwoods.rocketChair.rc7.name") },
      { id: '8', location: [628.7, 735.7], name: translate("maps.darkwoods.rocketChair.rc8.name") },
      { id: '9', location: [694.2, 1002.4], name: translate("maps.darkwoods.rocketChair.rc9.name") },
      { id: '10', location: [857.5, 253.6], name: translate("maps.darkwoods.rocketChair.rc10.name") },
      { id: '11', location: [885.1, 569.6], name: translate("maps.darkwoods.rocketChair.rc11.name") },
      { id: '12', location: [1048.5, 1063.2], name: translate("maps.darkwoods.rocketChair.rc12.name") },
      { id: '13', location: [1058.9, 449.1], name: translate("maps.darkwoods.rocketChair.rc13.name") },
      { id: '14', location: [1061.4, 715.9], name: translate("maps.darkwoods.rocketChair.rc14.name") },
      { id: '15', location: [1079.1, 140.3], name: translate("maps.darkwoods.rocketChair.rc15.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['15', '6', '10', '3', '13', '7', '11', '1', '14', '8', '4', '9', '12', '5', '2'],
      sets: [
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [1001.5, 199.5], model_name: 'dm65_scene_cabinet_01_5353_14' },
      { location: [502.0, 444.2], model_name: 'dm65_scene_cabinet_01_5354_16' },
      { location: [121.6, 663.7], model_name: 'dm65_scene_cabinet_01_5355_18' },
      { location: [130.5, 988.3], model_name: 'dm65_scene_cabinet_01_5356_20' },
      { location: [680.7, 1049.5], model_name: 'dm65_scene_cabinet_01_5357_22' },
      { location: [948.5, 551.8], model_name: 'dm65_scene_cabinet_01_5358_24' },
      { location: [303.0, 76.4], model_name: 'dm65_scene_cabinet_01_5359_26' },
      { location: [1015.2, 894.7], model_name: 'dm65_scene_cabinet_01_5360_28' },
      { location: [660.7, 256.6], model_name: 'dm65_scene_cabinet_01_5361_30' },
    ];

    const chests = [[305.5, 124.9], [1024.0, 223.1], [502.9, 574.0], [965.3, 882.6], [416.8, 57, 984.0]];

    const basements = {
      basement_1: {
        rocketChairs: [[886.7, -68, 453.4], [945.4, -68, 467.6], [907.0, -68, 526.7], [952.2, -68, 526.7]],
        lockers: [[854.4, -67.7, 522.6], [862.8, -67.7, 470.7], [866.4, -67.7, 522.6]],
        chests: [[1007.2, -68, 490.8]],
      },
      basement_2: {
        rocketChairs: [[427.4, -66, 931.2], [356.4, -66, 944.2], [427.3, -66, 964.7], [357.8, -66, 989.2]],
        lockers: [[364.0, -65.9, 909.8], [364.0, -65.9, 897.6], [415.6, -66.1, 904.0]],
        chests: [[391.6, -66, 1042.8]],
      },
    };

    const shotguns = [[842, 452], [506, 844], [500, 404], [656, 566], [880, 756]];

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [237, 401] },
        { id: 's_2', location: [257, 355] },
        { id: 's_3', location: [312, 667] },
        { id: 's_4', location: [352, 805] },
        { id: 's_5', location: [457, 620] },
        { id: 's_6', location: [458, 419] },
        { id: 's_7', location: [472, 1075] },
        { id: 's_8', location: [473, 183] },
        { id: 's_9', location: [548, 1004] },
        { id: 's_10', location: [602, 266] },
        { id: 's_11', location: [641, 626] },
        { id: 's_12', location: [696, 272] },
        { id: 's_13', location: [756, 580] },
        { id: 's_14', location: [765, 1015] },
        { id: 's_15', location: [793, 823] },
        { id: 's_16', location: [863, 472] },
        { id: 's_17', location: [967, 913] },
        { id: 's_18', location: [1011, 241] },
        { id: 's_19', location: [1018, 463] },
        { id: 's_20', location: [1090, 883] },
      ],
      hunter: [
        { id: 'h_1', location: [295, 928] },
        { id: 'h_2', location: [306, 211] },
        { id: 'h_3', location: [894, 974] },
        { id: 'h_4', location: [997, 545] },
        { id: 'h_5', location: [1030, 196] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_10', 's_1', 's_19', 's_4'], hunter: 'h_3' },
      { survivor: ['s_18', 's_16', 's_11', 's_7'], hunter: 'h_2' },
      { survivor: ['s_8', 's_5', 's_15', 's_20'], hunter: 'h_5' },
      { survivor: ['s_12', 's_2', 's_13', 's_17'], hunter: 'h_1' },
      { survivor: ['s_6', 's_3', 's_14', 's_9'], hunter: 'h_4' },
    ];

    const fixedSpawns = buildFixedSpawns({
      professor: [[612, 941], [518, 233]],
      photographer: [
        { p: [1143, 165], d: [-0.79, 0.00] },
        { p: [952, 351], d: [0.79, -0.00] },
        { p: [693, 189], d: [-0.00, 0.78] },
        { p: [208, 210], d: [0.79, -0.00] },
        { p: [487, 415], d: [0.79, -0.00] },
        { p: [1153, 876], d: [0.30, -0.73] },
        { p: [1018, 683], d: [-0.00, 0.78] },
        { p: [750, 591], d: [0.00, -0.78] },
        { p: [708, 875], d: [0.79, -0.00] },
        { p: [967, 1089], d: [0.79, -0.00] },
        { p: [578, 1141], d: [0.79, -0.00] },
        { p: [319, 1036], d: [-0.03, -0.78] },
        { p: [125, 507], d: [0.79, -0.00] },
        { p: [401, 711], d: [0.00, -0.78] },
        { p: [148, 910], d: [-0.00, 0.78] },
      ],
      madEyes: [
        { p: [1031, 980], d: [0.00, -0.78] },
        { p: [571, 1009], d: [0.79, -0.00] },
        { p: [277, 800], d: [-0.00, 0.78] },
        { p: [159, 304], d: [-0.79, 0.00] },
        { p: [492, 190], d: [-0.79, 0.00] },
        { p: [574, 543], d: [0.00, -0.78] },
        { p: [814, 134], d: [0.78, 0.09] },
        { p: [1094, 261], d: [0.68, 0.39] },
        { p: [1150, 566], d: [0.00, -0.78] },
        { p: [865, 699], d: [0.68, -0.39] },
      ],
    });

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests,
      shotguns, basements, spawnPoints, spawnPointCombinations, fixedSpawns,
      deduction: (() => {
        const { region, exactly, either, atMost1, same, chain } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.darkwoods.cipher.e1.name"), translate("maps.darkwoods.cipher.e2.name"), translate("maps.darkwoods.cipher.e3.name"), translate("maps.darkwoods.cipher.e4.name"), translate("maps.darkwoods.cipher.e5.name")];
        const CIPHERS_MIDDLE = [translate("maps.darkwoods.cipher.m1.name"), translate("maps.darkwoods.cipher.m2.name"), translate("maps.darkwoods.cipher.m3.name"), translate("maps.darkwoods.cipher.m4.name"), translate("maps.darkwoods.cipher.m5.name"), translate("maps.darkwoods.cipher.m6.name")];
        const CIPHERS_WEST = [translate("maps.darkwoods.cipher.w2.name"), translate("maps.darkwoods.cipher.w1.name"), translate("maps.darkwoods.cipher.w4.name"), translate("maps.darkwoods.cipher.w3.name")];
        const rules = [
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 2, max: 3 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 2 }),
          either({ cipherNames: [translate("maps.darkwoods.cipher.w2.name"), translate("maps.darkwoods.cipher.w1.name")] }),
          either({ cipherNames: [translate("maps.darkwoods.cipher.w4.name"), translate("maps.darkwoods.cipher.w3.name")] }),
          either({ cipherNames: [translate("maps.darkwoods.cipher.m1.name"), translate("maps.darkwoods.cipher.m2.name")] }),
          either({ cipherNames: [translate("maps.darkwoods.cipher.e1.name"), translate("maps.darkwoods.cipher.e2.name")] }),
          either({ cipherNames: [translate("maps.darkwoods.cipher.e3.name"), translate("maps.darkwoods.cipher.m3.name")] }),
          either({ cipherNames: [translate("maps.darkwoods.cipher.e4.name"), translate("maps.darkwoods.cipher.e5.name")] }),
          exactly({ n: 1, cipherNames: [translate("maps.darkwoods.cipher.m4.name"), translate("maps.darkwoods.cipher.m5.name"), translate("maps.darkwoods.cipher.m6.name")] }),
          atMost1({ cipherNames: [translate("maps.darkwoods.cipher.m4.name"), translate("maps.darkwoods.cipher.m3.name")] }),
          same({ cipherNames: [translate("maps.darkwoods.cipher.m3.name"), translate("maps.darkwoods.cipher.m5.name")] }),
          chain({
            name: translate("deduction.rule.type.chain"),
            cipherNames: [translate("maps.darkwoods.cipher.e5.name"), translate("maps.darkwoods.cipher.e4.name"), translate("maps.darkwoods.cipher.w4.name"), translate("maps.darkwoods.cipher.w3.name"), translate("maps.darkwoods.cipher.w2.name"),
            translate("maps.darkwoods.cipher.w1.name"), translate("maps.darkwoods.cipher.m1.name"), translate("maps.darkwoods.cipher.m2.name"), translate("maps.darkwoods.cipher.e2.name"), translate("maps.darkwoods.cipher.e1.name")],
            suffix: 'noTwoAdjacent',
            mode: 'yes', cyclic: false
          }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
  (() => {
    const mapId = 9;
    const mapName = translate("maps.kreiburgRacecourse.mapName");
    const mapNameEn = translateEn("maps.kreiburgRacecourse.mapName");
    const mapImage = 'https://patchwiki.biligame.com/images/dwrg/thumb/9/93/kricpnhj80b8iwg9tqs8itrl4teq4p4.png/750px-%E5%85%8B%E9%9B%B7%E4%BC%AF%E6%A0%BC%E8%B5%9B%E9%A9%AC%E5%9C%BA_%E4%BF%AF%E8%A7%86%E5%9B%BE_%E5%85%A8.png';
    const mapSize = [750, 635];

    const game_id = 61;
    const scaleRange = [0.30, 0.37];
    const rotateWorldAxes = false;

    const widthM = 240;
    const zonesInfo = [0, 0, 0, 0, 0, 0];
    const zones = [];
    const law_urls = [];

    const ciphers = [
      { id: 'W_1', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.w1.name"), location: [163.5, 153.8], feature: translate("maps.kreiburgRacecourse.cipher.w1.feature") },
      { id: 'W_2', pos_id: 61102, name: translate("maps.kreiburgRacecourse.cipher.w2.name"), location: [214.1, 263.0], feature: translate("maps.kreiburgRacecourse.cipher.w2.feature") },
      { id: 'W_3', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.w3.name"), location: [176.0, 395.3], feature: translate("maps.kreiburgRacecourse.cipher.w3.feature") },
      { id: 'W_4', pos_id: 61105, name: translate("maps.kreiburgRacecourse.cipher.w4.name"), location: [227.6, 447.2], feature: translate("maps.kreiburgRacecourse.cipher.w4.feature") },
      { id: 'W_5', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.w5.name"), location: [72, 72], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'W_6', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.w6.name"), location: [86, 536], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'M_1', pos_id: 61001, name: translate("maps.kreiburgRacecourse.cipher.m1.name"), location: [342.6, 324.0], feature: translate("maps.kreiburgRacecourse.cipher.m1.feature"), locked: true },
      { id: 'M_2', pos_id: 61016, name: translate("maps.kreiburgRacecourse.cipher.m2.name"), location: [424.1, 62.6], feature: translate("maps.kreiburgRacecourse.cipher.m2.feature") },
      { id: 'M_3', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.m3.name"), location: [492.1, 102.3], feature: translate("maps.kreiburgRacecourse.cipher.m3.feature") },
      { id: 'M_4', pos_id: 61106, name: translate("maps.kreiburgRacecourse.cipher.m4.name"), location: [434.5, 227.3], feature: translate("maps.kreiburgRacecourse.cipher.m4.feature") },
      { id: 'M_5', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.m5.name"), location: [345.1, 510.2], feature: translate("maps.kreiburgRacecourse.cipher.m5.feature") },
      { id: 'M_6', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.m6.name"), location: [466, 372], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'E_1', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.e1.name"), location: [601.6, 239.3], feature: translate("maps.kreiburgRacecourse.cipher.e1.feature") },
      { id: 'E_2', pos_id: 61103, name: translate("maps.kreiburgRacecourse.cipher.e2.name"), location: [581.4, 290.9], feature: translate("maps.kreiburgRacecourse.cipher.e2.feature") },
      { id: 'E_3', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.e3.name"), location: [591.1, 425.8], feature: translate("maps.kreiburgRacecourse.cipher.e3.feature") },
      { id: 'E_4', pos_id: 61104, name: translate("maps.kreiburgRacecourse.cipher.e4.name"), location: [474.8, 446.6], feature: translate("maps.kreiburgRacecourse.cipher.e4.feature") },
      { id: 'E_5', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.e5.name"), location: [592, 124], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
      { id: 'E_6', pos_id: null, name: translate("maps.kreiburgRacecourse.cipher.e6.name"), location: [672, 534], feature: translate("maps.default.cipher.duoHunters.feature"), flag_duoHunters: true },
    ];

    const cipherCombinations = [
      ['W_1', 'W_3', 'M_1', 'M_2', 'M_5', 'E_1', 'E_3'],
      ['W_1', 'W_3', 'M_1', 'M_3', 'M_5', 'E_2', 'E_3'],
      ['W_2', 'W_4', 'M_1', 'M_2', 'M_4', 'E_2', 'E_4'],
      ['W_1', 'W_3', 'M_1', 'M_2', 'M_5', 'E_2', 'E_3'],
      ['W_1', 'W_4', 'M_1', 'M_3', 'M_4', 'E_2', 'E_4'],
    ];

    const cipherCombinationsDuoHunters = [
      ['W_1', 'W_4', 'W_6', 'M_1', 'M_3', 'M_4', 'M_5', 'E_1', 'E_3', 'E_5', 'E_6'],
      ['W_1', 'W_2', 'W_3', 'W_6', 'M_1', 'M_3', 'M_5', 'E_1', 'E_3', 'E_5', 'E_6'],
      ['W_2', 'W_5', 'W_6', 'M_1', 'M_2', 'M_4', 'M_5', 'E_2', 'E_3', 'E_5', 'E_6'],
      ['W_1', 'W_2', 'W_3', 'W_6', 'M_1', 'M_3', 'M_5', 'M_6', 'E_1', 'E_3', 'E_6'],
    ];

    const cipherAll = ['E_1', 'E_2', 'E_3', 'E_4', 'M_1', 'M_2', 'M_3', 'M_4', 'M_5', 'W_1', 'W_2', 'W_3', 'W_4']

    const cipherAllDuoHunters = ciphers.map(cipher => cipher.id);

    const fixedHint = translate("maps.kreiburgRacecourse.fixedHint");
    const hints = [
      '',
      '',
      '',
      '',
      ''
    ];

    const escapeDoors = [
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [252, 564], location_lock: [236, 562] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [200, 16], location_lock: [216, 18] },
    ];

    const dungeons = [[198.3, 315.0], [504.8, 95.8], [584.0, 541.2]];

    const rocketChairs = [
      { id: '1', location: [97.1, 281.0], name: translate("maps.kreiburgRacecourse.rocketChair.rc1.name") },
      { id: '2', location: [120.8, 430.6], name: translate("maps.kreiburgRacecourse.rocketChair.rc2.name") },
      { id: '3', location: [133.1, 124.4], name: translate("maps.kreiburgRacecourse.rocketChair.rc3.name") },
      { id: '4', location: [231.1, 195.0], name: translate("maps.kreiburgRacecourse.rocketChair.rc4.name") },
      { id: '5', location: [247.9, 292.3], name: translate("maps.kreiburgRacecourse.rocketChair.rc5.name") },
      { id: '6', location: [274.5, 304.7], name: translate("maps.kreiburgRacecourse.rocketChair.rc6.name") },
      { id: '7', location: [276.5, 489.8], name: translate("maps.kreiburgRacecourse.rocketChair.rc7.name") },
      { id: '8', location: [332.6, 83.0], name: translate("maps.kreiburgRacecourse.rocketChair.rc8.name") },
      { id: '9', location: [361.7, 555.5], name: translate("maps.kreiburgRacecourse.rocketChair.rc9.name") },
      { id: '10', location: [364.2, 375.3], name: translate("maps.kreiburgRacecourse.rocketChair.rc10.name") },
      { id: '11', location: [400.1, 223.7], name: translate("maps.kreiburgRacecourse.rocketChair.rc11.name") },
      { id: '12', location: [444.9, 561.4], name: translate("maps.kreiburgRacecourse.rocketChair.rc12.name") },
      { id: '13', location: [496.7, 264.2], name: translate("maps.kreiburgRacecourse.rocketChair.rc13.name") },
      { id: '14', location: [504.1, 452.3], name: translate("maps.kreiburgRacecourse.rocketChair.rc14.name") },
      { id: '15', location: [510.0, 82.5], name: translate("maps.kreiburgRacecourse.rocketChair.rc15.name") },
      { id: '16', location: [528.7, 542.2], name: translate("maps.kreiburgRacecourse.rocketChair.rc16.name") },
      { id: '17', location: [535.6, 207.9], name: translate("maps.kreiburgRacecourse.rocketChair.rc17.name") },
      { id: '18', location: [604.6, 349.1], name: translate("maps.kreiburgRacecourse.rocketChair.rc18.name") },
      { id: '19', location: [654.8, 226.2], name: translate("maps.kreiburgRacecourse.rocketChair.rc19.name") },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '7', '8', '11', '14', '15', '18', '19'],
      sets: [
        ['4', '6', '17', '10', '12'],
        ['5', '13', '10', '9', '16'],
      ],
    };

    const rocketChairAll = rocketChairs.map(chair => chair.id);

    const lockers = [
      { location: [125.7, 409.3] },
      { location: [176.9, 210.8] },
      { location: [305.0, 350.1] },
      { location: [433.1, 196.0] },
      { location: [449.9, 125.9] },
      { location: [467.6, 208.9] },
      { location: [507.0, 520.9] },
    ];

    const chests = [
      [122.7, 242.9], [177.4, 453.3], [340.0, 256.8], [354.8, 45.4],
      [512.9, 541.7], [616.4, 207.4], [643.5, 381.2],
    ];

    const phoneBooths = [[178, 466], [184, 140], [410, 270], [620, 152], [614, 410]];

    const basements = {
      basement_1: {
        rocketChairs: [[148.5, -28.7, 364.8], [160.8, -28.7, 372.0], [155.8, -28.7, 402.2], [142.4, -28.7, 394.3]],
        lockers: [],
        chests: [[182.8, -28.7, 403.0]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [48, 470], flag_duoHunters: true },
        { id: 's_2', location: [72, 92], flag_duoHunters: true },
        { id: 's_3', location: [154.1, 428.1], flag_duoHunters: true },
        { id: 's_4', location: [216.1, 195.9], flag_duoHunters: true },
        { id: 's_5', location: [218, 546], flag_duoHunters: true },
        { id: 's_6', location: [223.6, 194.4], flag_duoHunters: true },
        { id: 's_7', location: [232.8, 352.0], flag_duoHunters: true },
        { id: 's_8', location: [279.8, 207.4], flag_duoHunters: true },
        { id: 's_9', location: [290.3, 407.1], flag_duoHunters: true },
        { id: 's_10', location: [296.9, 212.2], flag_duoHunters: true },
        { id: 's_11', location: [303.6, 86.3], flag_duoHunters: true },
        { id: 's_12', location: [306.1, 323.5], flag_duoHunters: true },
        { id: 's_13', location: [333.3, 421.1], flag_duoHunters: true },
        { id: 's_14', location: [337.7, 549.7], flag_duoHunters: true },
        { id: 's_15', location: [367.2, 223.9], flag_duoHunters: true },
        { id: 's_16', location: [388.7, 207.4], flag_duoHunters: true },
        { id: 's_17', location: [394.7, 401.6], flag_duoHunters: true },
        { id: 's_18', location: [405.9, 118.9], flag_duoHunters: true },
        { id: 's_19', location: [444.1, 337.0], flag_duoHunters: true },
        { id: 's_20', location: [446.7, 209.7], flag_duoHunters: true },
        { id: 's_21', location: [447.4, 79.3], flag_duoHunters: true },
        { id: 's_22', location: [495.5, 433.6], flag_duoHunters: true },
        { id: 's_23', location: [509.5, 260.0], flag_duoHunters: true },
        { id: 's_24', location: [522, 588], flag_duoHunters: true },
        { id: 's_25', location: [528.7, 270.5], flag_duoHunters: true },
        { id: 's_26', location: [573.1, 305.5], flag_duoHunters: true },
        { id: 's_27', location: [598.0, 247.3], flag_duoHunters: true },
        { id: 's_28', location: [598.7, 414.1], flag_duoHunters: true },
        { id: 's_29', location: [622, 140], flag_duoHunters: true },
        { id: 's_30', location: [674, 487], flag_duoHunters: true },
        { id: 's_31', location: [702, 338], flag_duoHunters: true },
      ],
      hunter: [
        { id: 'h_1', location: [128, 478] },
        { id: 'h_2', location: [150, 108] },
        { id: 'h_3', location: [192.6, 348.5] },
        { id: 'h_4', location: [256.2, 244.5] },
        { id: 'h_5', location: [293.6, 421.6] },
        { id: 'h_6', location: [414, 228] },
        { id: 'h_7', location: [473.8, 449.8] },
        { id: 'h_8', location: [477.6, 123.4] },
        { id: 'h_9', location: [553.6, 300.5] },
        { id: 'h_10', location: [584, 180] },
        { id: 'h_11', location: [660, 436] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_8', 's_9', 's_18', 's_22'], hunter: 'h_9' },
      { survivor: ['s_4', 's_12', 's_19', 's_26'], hunter: 'h_8' },
      { survivor: ['s_3', 's_13', 's_21', 's_23'], hunter: 'h_4' },
      { survivor: ['s_11', 's_14', 's_15', 's_17'], hunter: 'h_3' },
      { survivor: ['s_6', 's_16', 's_25', 's_28'], hunter: 'h_5' },
      { survivor: ['s_7', 's_10', 's_20', 's_27'], hunter: 'h_7' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_7', 'h_2'], ['h_7', 'h_1'], ['h_7', 'h_10'], ['h_7', 'h_11'], ['h_7', 'h_6'],
      ['h_2', 'h_1'], ['h_2', 'h_10'], ['h_2', 'h_11'], ['h_2', 'h_6'], ['h_1', 'h_10'],
      ['h_1', 'h_11'], ['h_1', 'h_6'], ['h_10', 'h_11'], ['h_10', 'h_6'], ['h_11', 'h_6'],
    ];

    const fixedSpawns = buildFixedSpawns({
      photographer: [
        [124.7, 241.5], [154.3, 445.4], [212.4, 325.9], [248.9, 515.0],
        [281.4, 78.5], [301.1, 206.9], [346.9, 387.1], [411.5, 268.6],
        [470.6, 442.9], [477.0, 127.4], [513.9, 324.4], [524.8, 548.6],
        [552.4, 221.2], [633.2, 319.0], [635.1, 452.8],
      ],
      madEyes: [
        [116.3, 469.1], [120.3, 241.0], [234.6, 355.5], [250.4, 522.4],
        [281.9, 107.7], [393.2, 267.6], [431.7, 446.4], [498.7, 557.9],
        [513.4, 105.7], [522.3, 362.4], [644.5, 233.1],
      ],
    });

    return {
      mapId, mapName, mapNameEn, showOnHome: 'two-columns',
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, cipherCombinationsDuoHunters, cipherAllDuoHunters, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests, phoneBooths,
      basements, spawnPoints, spawnPointCombinations, spawnPointsHunterDuoHunters, fixedSpawns,
      deduction: (() => {
        const { region, fixed, either, same } = dedHelpers(ciphers);
        const CIPHERS_EAST = [translate("maps.kreiburgRacecourse.cipher.e1.name"), translate("maps.kreiburgRacecourse.cipher.e2.name"), translate("maps.kreiburgRacecourse.cipher.e3.name"), translate("maps.kreiburgRacecourse.cipher.e4.name")];
        const CIPHERS_MIDDLE = [translate("maps.kreiburgRacecourse.cipher.m1.name"), translate("maps.kreiburgRacecourse.cipher.m2.name"), translate("maps.kreiburgRacecourse.cipher.m3.name"), translate("maps.kreiburgRacecourse.cipher.m4.name"), translate("maps.kreiburgRacecourse.cipher.m5.name")];
        const CIPHERS_WEST = [translate("maps.kreiburgRacecourse.cipher.w1.name"), translate("maps.kreiburgRacecourse.cipher.w2.name"), translate("maps.kreiburgRacecourse.cipher.w3.name"), translate("maps.kreiburgRacecourse.cipher.w4.name")];
        const rules = [
          fixed({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.m1.name")] }),
          region({ name: translate("deduction.rule.type.region.east"), cipherNames: CIPHERS_EAST, min: 2, max: 2 }),
          region({ name: translate("deduction.rule.type.region.middle"), cipherNames: CIPHERS_MIDDLE, min: 3, max: 3 }),
          region({ name: translate("deduction.rule.type.region.west"), cipherNames: CIPHERS_WEST, min: 2, max: 2 }),
          either({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.w1.name"), translate("maps.kreiburgRacecourse.cipher.w2.name")] }),
          either({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.w3.name"), translate("maps.kreiburgRacecourse.cipher.w4.name")] }),
          either({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.m2.name"), translate("maps.kreiburgRacecourse.cipher.m3.name")] }),
          either({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.m4.name"), translate("maps.kreiburgRacecourse.cipher.m5.name")] }),
          either({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.e1.name"), translate("maps.kreiburgRacecourse.cipher.e2.name")] }),
          either({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.e3.name"), translate("maps.kreiburgRacecourse.cipher.e4.name")] }),
          same({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.e3.name"), translate("maps.kreiburgRacecourse.cipher.m5.name")] }),
          same({ cipherNames: [translate("maps.kreiburgRacecourse.cipher.e4.name"), translate("maps.kreiburgRacecourse.cipher.m4.name")] }),
        ];
        return makeDeduction({
          mapImage, mapSize, ciphers, cipherCombinations, rules,
        });
      })(),
    };
  })(),
];


// rocketChairs + rocketChairCombinations 的坐标解析视图：
// 返回与旧结构一致的 { fixed: [[x,y]...], sets: [[[x,y]...], ...] }，供战术板各消费端使用
export function rocketChairGroups(map) {
  const comb = map.rocketChairCombinations;
  if (!comb) return null;
  const byId = new Map(map.rocketChairs.map((c) => [c.id, c.location]));
  return {
    fixed: comb.fixed.map((id) => byId.get(id)),
    sets: comb.sets.map((idList) => idList.map((id) => byId.get(id))),
  };
}

// 出生点：spawnPoints 为点位池（survivor/hunter 分开），spawnPointCombinations 引用池内 id；
// 这里解析回「每组 { survivor: [坐标...], hunter: 坐标 }」供消费端使用
// 联合狩猎出生点规则：监管者出生位置该距离（米）内不得有求生者
export const SPAWN_SURVIVOR_HUNTER_DISTANCE_MIN = 32;

export function spawnPointGroups(map) {
  const sp = map.spawnPoints;
  if (!sp || !map.spawnPointCombinations) return [];
  const survById = new Map(sp.survivor.map((p) => [p.id, p.location]));
  const huntById = new Map(sp.hunter.map((p) => [p.id, p.location]));
  return map.spawnPointCombinations.map((g) => ({
    survivor: g.survivor.map((id) => survById.get(id)),
    hunter: huntById.get(g.hunter),
  }));
}

export function getImageUrl(mapId, palette) {
  // Calibrated display image. mapImage remains the source ID for the 3D handoff.
  return `assets/${palette === 'bright' ? 'maps_bright' : 'maps'}/${mapId}.webp`;
}
