
import { translate, translateEn } from '../core/i18n.js';
import { dedHelpers, makeDeduction } from './deduction.js';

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
      { id: '1', game_id: '1', name: translate("maps.armsFactory.zoneNames.zoneNames1") },
      { id: '2', game_id: '2', name: translate("maps.armsFactory.zoneNames.zoneNames2") },
      { id: '3', game_id: '3', name: translate("maps.armsFactory.zoneNames.zoneNames3") },
      { id: '4', game_id: '4', name: translate("maps.armsFactory.zoneNames.zoneNames4") },
      { id: '5', game_id: '5', name: translate("maps.armsFactory.zoneNames.zoneNames5") },
      { id: '6', game_id: '6', name: translate("maps.armsFactory.zoneNames.zoneNames6") },
      { id: '7', game_id: '7', name: translate("maps.armsFactory.zoneNames.zoneNames7") },
      { id: '8', game_id: '8', name: translate("maps.armsFactory.zoneNames.zoneNames8") },
      { id: '9', game_id: '9', name: translate("maps.armsFactory.zoneNames.zoneNames9") },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [682, 240], location_lock: [682, 260] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [45, 320], location_lock: [45, 300] },
    ];

    const dungeons = [[388.5, 556.5], [176.0, 138.1], [432.9, 287.0]];

    const rocketChairs = [
      { id: '1', location: [603, 113] },
      { id: '2', location: [532, 282] },
      { id: '3', location: [191, 326] },
      { id: '4', location: [671, 363] },
      { id: '5', location: [379, 368] },
      { id: '6', location: [407, 549] },
      { id: '7', location: [233, 560] },
      { id: '8', location: [123, 562] },
      { id: '9', location: [619, 567] },
      { id: '10', location: [216, 137] },
      { id: '11', location: [476, 160] },
      { id: '12', location: [128, 220] },
      { id: '13', location: [330, 119] },
      { id: '14', location: [117, 138] },
      { id: '15', location: [416, 222] },
      { id: '16', location: [128, 220] },
      { id: '17', location: [291, 318] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
      sets: [
        ['10', '11', '12'],
        ['13', '14'],
        ['10', '14', '15'],
        ['13', '15', '16'],
        ['13', '14', '17'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);


    const lockers = [
      { location: [195, 583], model_name: 'dm65_scene_cabinet_01_3460' },
      { location: [412, 368], model_name: 'dm65_scene_cabinet_01_34631' },
      { location: [386, 560], model_name: 'dm65_scene_cabinet_01_34652' },
      { location: [268, 594], model_name: 'dm65_scene_cabinet_01_3466' },
      { location: [632, 182], model_name: 'dm65_scene_cabinet_01_3468' },
      { location: [686, 161], model_name: 'dm65_scene_cabinet_01_3473' },
      { location: [557, 112], model_name: 'dm65_scene_cabinet_01_3477' },
      { location: [584, 189], model_name: 'dm65_scene_cabinet_01_3480' },
      { location: [323, 184], model_name: 'dm65_scene_cabinet_01_3481' },
      { location: [128, 166], model_name: 'dm65_scene_cabinet_01_3482' },
    ];

    const chests = [[129, 140], [570, 186], [202, 303], [382, 357]];

    const basements = {
      basement_1: {
        rocketChairs: [[517, -33, 468], [565, -33, 487], [548, -33, 492], [526, -33, 499]],
        chest: [[547, -33, 458]],
      },
      basement_2: {
        rocketChairs: [[277, -33, 217], [315, -33, 221], [322, -33, 249], [286, -33, 253]],
        chest: [[343, -33, 229]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [143, 235] },
        { id: 's_2', location: [292, 250] },
        { id: 's_3', location: [366, 382] },
        { id: 's_4', location: [498, 452] },
        { id: 's_5', location: [132, 344] },
        { id: 's_6', location: [400, 200] },
        { id: 's_7', location: [672, 182] },
        { id: 's_8', location: [156, 262] },
        { id: 's_9', location: [316, 376] },
        { id: 's_10', location: [403, 496] },
        { id: 's_11', location: [440, 594] },
        { id: 's_12', location: [456, 132] },
        { id: 's_13', location: [408, 272] },
        { id: 's_14', location: [542, 306] },
        { id: 's_15', location: [630, 414] },
        { id: 's_16', location: [212, 238] },
      ],
      hunter: [
        { id: 'h_1', location: [556, 212] },
        { id: 'h_2', location: [430, 450] },
        { id: 'h_3', location: [105, 556] },
        { id: 'h_4', location: [150, 345] },
        { id: 'h_5', location: [248, 272] },
        { id: 'h_6', location: [450, 136] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_2', 's_6', 's_7'], hunter: 'h_2' },
      { survivor: ['s_8', 's_9', 's_10', 's_11'], hunter: 'h_3' },
      { survivor: ['s_12', 's_13', 's_10', 's_11'], hunter: 'h_4' },
      { survivor: ['s_12', 's_14', 's_10', 's_15'], hunter: 'h_5' },
      { survivor: ['s_5', 's_16', 's_9', 's_4'], hunter: 'h_6' },
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[348, 551], [389, 144]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [267, 164] },
              { p: [254, 160] },
              { p: [428, 393] },
              { p: [585, 175] },
              { p: [315, 541] },
              { p: [509, 601] },
              { p: [114, 498] },
              { p: [420, 109] },
              { p: [628, 580] },
              { p: [443, 560] },
              { p: [156, 213] },
              { p: [682, 374] },
              { p: [344, 116] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [530, 567] },
              { p: [415, 112] },
              { p: [255, 518] },
              { p: [596, 165] },
              { p: [124, 474] },
              { p: [376, 379] },
              { p: [277, 199] },
              { p: [109, 556] },
              { p: [186, 345] },
              { p: [528, 259] },
              { p: [370, 344] },
              { p: [603, 93] },
              { p: [141, 210] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [88, 499] },
              { p: [305, 537] },
              { p: [467, 97] },
              { p: [392, 371] },
              { p: [587, 185] },
              { p: [230, 197] },
              { p: [502, 589] },
              { p: [540, 454] },
              { p: [312, 203] },
              { p: [461, 250] },
              { p: [303, 392] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '19', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames19") },
      { id: '2', game_id: '20', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames20") },
      { id: '3', game_id: '21', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames21") },
      { id: '4', game_id: '22', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames22") },
      { id: '5', game_id: '23', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames23") },
      { id: '6', game_id: '24', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames24") },
      { id: '7', game_id: '25', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames25") },
      { id: '8', game_id: '26', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames26") },
      { id: '9', game_id: '27', name: translate("maps.sacredHeartHospital.zoneNames.zoneNames27") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV117tB6pE5R', 'https://v.douyin.com/WLJ-VhInJbE'];

    const ciphers = [
      { id: 'A_1', pos_id: 82010, name: translate("maps.sacredHeartHospital.cipher.a1.name"), location: [355.8, 296.8], feature: translate("maps.sacredHeartHospital.cipher.a1.feature") },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [326, 530], location_lock: [311, 530] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [615, 88], location_lock: [615, 104] },
    ];

    const dungeons = [[144.9, 325.0], [510.5, 483.9], [579.1, 300.3]];

    const rocketChairs = [
      { id: '1', location: [361, 62] },
      { id: '2', location: [538, 116] },
      { id: '3', location: [244, 141] },
      { id: '4', location: [343, 172] },
      { id: '5', location: [149, 223] },
      { id: '6', location: [588, 308] },
      { id: '7', location: [242, 322] },
      { id: '8', location: [241, 412] },
      { id: '9', location: [137, 471] },
      { id: '10', location: [552, 503] },
      { id: '11', location: [279, 505] },
      { id: '12', location: [545, 396] },
      { id: '13', location: [425, 503] },
      { id: '14', location: [487, 398] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
      sets: [
        ['12', '13'],
        ['14', '13'],
        ['12', '14'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [156, 306], model_name: 'dm65_scene_cabinet_01_3893' },
      { location: [270, 41], model_name: 'dm65_scene_cabinet_01_3894' },
      { location: [581, 277], model_name: 'dm65_scene_cabinet_01_3895' },
      { location: [106, 291], model_name: 'dm65_scene_cabinet_01_3897' },
    ];

    const chests = [[239, 58], [292, 108], [373, 1, 195], [150, 345], [391, 348], [366, 476], [564, 495]];

    const basements = {
      basement_1: {
        rocketChairs: [[296, -28, 282], [303, -28, 291], [312, -28, 298], [280, -28, 323]],
        chest: [[267, -28, 279]],
      },
      basement_2: {
        rocketChairs: [[505, -31, 142], [475, -31, 157], [475, -31, 170], [476, -31, 184]],
        chest: [[514, -31, 179]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [250, 72] },
        { id: 's_2', location: [362, 87] },
        { id: 's_3', location: [420, 309] },
        { id: 's_4', location: [395, 482] },
        { id: 's_5', location: [443, 179] },
        { id: 's_6', location: [361, 336] },
        { id: 's_7', location: [347, 466] },
        { id: 's_8', location: [192, 475] },
        { id: 's_9', location: [516, 92] },
        { id: 's_10', location: [487, 202] },
        { id: 's_11', location: [229, 305] },
        { id: 's_12', location: [200, 113] },
        { id: 's_13', location: [266, 220] },
        { id: 's_14', location: [482, 298] },
        { id: 's_15', location: [291, 343] },
        { id: 's_16', location: [317, 49] },
      ],
      hunter: [
        { id: 'h_1', location: [181, 305] },
        { id: 'h_2', location: [167, 179] },
        { id: 'h_3', location: [252, 46] },
        { id: 'h_4', location: [433, 41] },
        { id: 'h_5', location: [537, 398] },
        { id: 'h_6', location: [370, 302] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_6', 's_7', 's_8'], hunter: 'h_2' },
      { survivor: ['s_9', 's_10', 's_11', 's_6'], hunter: 'h_3' },
      { survivor: ['s_12', 's_13', 's_14', 's_6'], hunter: 'h_4' },
      { survivor: ['s_9', 's_5', 's_13', 's_15'], hunter: 'h_5' },
      { survivor: ['s_16', 's_9', 's_12', 's_8'], hunter: 'h_6' },
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[395, 454], [250, 202]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [316, 390] },
              { p: [303, 417] },
              { p: [418, 443] },
              { p: [148, 191] },
              { p: [519, 148] },
              { p: [383, 91] },
              { p: [546, 488] },
              { p: [139, 403] },
              { p: [146, 450] },
              { p: [288, 517] },
              { p: [538, 369] },
              { p: [373, 36] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [453, 467] },
              { p: [329, 422] },
              { p: [526, 154] },
              { p: [162, 199] },
              { p: [405, 70] },
              { p: [116, 424] },
              { p: [540, 517] },
              { p: [271, 517] },
              { p: [232, 160] },
              { p: [542, 510] },
              { p: [544, 414] },
              { p: [347, 44] },
              { p: [246, 346] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [505, 168] },
              { p: [495, 145] },
              { p: [382, 59] },
              { p: [509, 496] },
              { p: [135, 209] },
              { p: [116, 422] },
              { p: [425, 487] },
              { p: [335, 412] },
              { p: [374, 309] },
              { p: [524, 169] },
              { p: [333, 149] },
              { p: [219, 309] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '10', name: translate("maps.theRedChurch.zoneNames.zoneNames10") },
      { id: '2', game_id: '11', name: translate("maps.theRedChurch.zoneNames.zoneNames11") },
      { id: '3', game_id: '12', name: translate("maps.theRedChurch.zoneNames.zoneNames12") },
      { id: '4', game_id: '13', name: translate("maps.theRedChurch.zoneNames.zoneNames13") },
      { id: '5', game_id: '14', name: translate("maps.theRedChurch.zoneNames.zoneNames14") },
      { id: '6', game_id: '15', name: translate("maps.theRedChurch.zoneNames.zoneNames15") },
      { id: '7', game_id: '16', name: translate("maps.theRedChurch.zoneNames.zoneNames16") },
      { id: '8', game_id: '17', name: translate("maps.theRedChurch.zoneNames.zoneNames17") },
      { id: '9', game_id: '18', name: translate("maps.theRedChurch.zoneNames.zoneNames18") },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [297, 543], location_lock: [283, 543] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [474, 90], location_lock: [488, 90] },
    ];

    const dungeons = [[119.6, 476.6], [415.9, 419.2], [536.7, 228.2]];

    // 狂欢之椅（回放数据提取）：fixed 固定椅，sets 随机椅刷点组，basements 两处地下室各4把
    const rocketChairs = [
      { id: '1', location: [167, 144] },
      { id: '2', location: [213, 346] },
      { id: '3', location: [511, 441] },
      { id: '4', location: [267, 449] },
      { id: '5', location: [348, 75] },
      { id: '6', location: [431, 174] },
      { id: '7', location: [451, 226] },
      { id: '8', location: [445, 306] },
      { id: '9', location: [135, 411] },
      { id: '10', location: [356, 440] },
      { id: '11', location: [210, 500] },
      { id: '12', location: [253, 171] },
      { id: '13', location: [354, 181] },
      { id: '14', location: [155, 276] },
      { id: '15', location: [382, 375] },
      { id: '16', location: [507, 184] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4'],
      sets: [
        ['5', '6', '7', '8', '9', '10', '11'],
        ['12', '6', '13', '14', '8', '15', '11'],
        ['5', '12', '16', '7', '14', '15', '9', '10'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [549, 130], model_name: 'dm65_scene_cabinet_01_2221' },
      { location: [123, 301], model_name: 'dm65_scene_cabinet_01_2222' },
      { location: [431, 144], model_name: 'dm65_scene_cabinet_01_2224' },
      { location: [523, 244], model_name: 'dm65_scene_cabinet_01_2225' },
      { location: [362, 518], model_name: 'dm65_scene_cabinet_01_2226' },
      { location: [204, 506], model_name: 'dm65_scene_cabinet_01_2227' },
      { location: [449, 298], model_name: 'dm65_scene_cabinet_01_2228' },
      { location: [239, 263], model_name: 'dm65_scene_cabinet_01_2229' },
      { location: [328, 149], model_name: 'dm65_scene_cabinet_01_2230' },
      { location: [487, 225], model_name: 'dm65_scene_cabinet_01_2234' },
    ];

    const chests = [[153, 142], [145, 261], [442, 370], [132, 381], [138, 470], [525, 477], [330, 497]];

    const basements = {
      basement_1: {
        rocketChairs: [[310, -25, 306], [310, -25, 315], [310, -25, 323], [310, -25, 331]],
        chest: [[294, -25, 289]],
      },
      basement_2: {
        rocketChairs: [[288, -28, 175], [296, -28, 175], [304, -28, 175], [312, -28, 175]],
        chest: [[331, -28, 161]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [510, 195] },
        { id: 's_2', location: [401, 236] },
        { id: 's_3', location: [295, 355] },
        { id: 's_4', location: [295, 520] },
        { id: 's_5', location: [370, 195] },
        { id: 's_6', location: [485, 243] },
        { id: 's_7', location: [211, 304] },
        { id: 's_8', location: [207, 426] },
        { id: 's_9', location: [297, 177] },
        { id: 's_10', location: [514, 189] },
        { id: 's_11', location: [184, 236] },
        { id: 's_12', location: [138, 436] },
        { id: 's_13', location: [212, 195] },
        { id: 's_14', location: [150, 284] },
        { id: 's_15', location: [388, 295] },
        { id: 's_16', location: [447, 385] },
        { id: 's_17', location: [150, 277] },
        { id: 's_18', location: [370, 483] },
        { id: 's_19', location: [253, 101] },
        { id: 's_20', location: [439, 165] },
        { id: 's_21', location: [519, 313] },
        { id: 's_22', location: [112, 480] },
      ],
      hunter: [
        { id: 'h_1', location: [501, 440] },
        { id: 'h_2', location: [428, 447] },
        { id: 'h_3', location: [401, 365] },
        { id: 'h_4', location: [236, 478] },
        { id: 'h_5', location: [114, 481] },
        { id: 'h_6', location: [296, 319] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_6', 's_7', 's_8'], hunter: 'h_2' },
      { survivor: ['s_9', 's_10', 's_11', 's_12'], hunter: 'h_3' },
      { survivor: ['s_13', 's_14', 's_15', 's_16'], hunter: 'h_4' },
      { survivor: ['s_13', 's_17', 's_3', 's_18'], hunter: 'h_5' },
      { survivor: ['s_19', 's_20', 's_21', 's_22'], hunter: 'h_6' },
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[406, 258], [128, 441]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [456, 169] },
              { p: [305, 344] },
              { p: [402, 260] },
              { p: [290, 167] },
              { p: [533, 404] },
              { p: [128, 194] },
              { p: [118, 460] },
              { p: [342, 429] },
              { p: [335, 94] },
              { p: [234, 493] },
              { p: [427, 193] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [133, 448] },
              { p: [140, 192] },
              { p: [424, 267] },
              { p: [299, 284] },
              { p: [296, 151] },
              { p: [431, 169] },
              { p: [528, 418] },
              { p: [199, 328] },
              { p: [149, 147] },
              { p: [438, 193] },
              { p: [353, 435] },
              { p: [450, 304] },
              { p: [135, 418] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [413, 263] },
              { p: [299, 335] },
              { p: [534, 448] },
              { p: [120, 191] },
              { p: [140, 487] },
              { p: [277, 132] },
              { p: [441, 142] },
              { p: [296, 325] },
              { p: [315, 136] },
              { p: [423, 399] },
              { p: [148, 392] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '28', name: translate("maps.lakesideVillage.zoneNames.zoneNames28") },
      { id: '2', game_id: '29', name: translate("maps.lakesideVillage.zoneNames.zoneNames29") },
      { id: '3', game_id: '30', name: translate("maps.lakesideVillage.zoneNames.zoneNames30") },
      { id: '4', game_id: '31', name: translate("maps.lakesideVillage.zoneNames.zoneNames31") },
      { id: '5', game_id: '32', name: translate("maps.lakesideVillage.zoneNames.zoneNames32") },
      { id: '6', game_id: '33', name: translate("maps.lakesideVillage.zoneNames.zoneNames33") },
      { id: '7', game_id: '34', name: translate("maps.lakesideVillage.zoneNames.zoneNames34") },
      { id: '8', game_id: '35', name: translate("maps.lakesideVillage.zoneNames.zoneNames35") },
      { id: '9', game_id: '36', name: translate("maps.lakesideVillage.zoneNames.zoneNames36") },
      { id: '10', game_id: '37', name: translate("maps.lakesideVillage.zoneNames.zoneNames37") },
      { id: '11', game_id: '38', name: translate("maps.lakesideVillage.zoneNames.zoneNames38") },
      { id: '12', game_id: '39', name: translate("maps.lakesideVillage.zoneNames.zoneNames39") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1HvbD6pE9k', 'https://v.douyin.com/JM1zFSML9hw'];

    const ciphers = [
      { id: 'E_1', pos_id: 19010, name: translate("maps.lakesideVillage.cipher.e1.name"), location: [1134.3, 682.6], feature: translate("maps.lakesideVillage.cipher.e1.feature"), locked: true },
      { id: 'E_2', pos_id: 19007, name: translate("maps.lakesideVillage.cipher.e2.name"), location: [998.4, 362.9], feature: translate("maps.lakesideVillage.cipher.e2.feature") },
      { id: 'E_3', pos_id: 19008, name: translate("maps.lakesideVillage.cipher.e3.name"), location: [975.6, 854.3], feature: translate("maps.lakesideVillage.cipher.e3.feature") },
      { id: 'M_1', pos_id: 19006, name: translate("maps.lakesideVillage.cipher.m1.name"), location: [706.6, 326.9], feature: translate("maps.lakesideVillage.cipher.m1.feature") },
      { id: 'M_2', pos_id: 19011, name: translate("maps.lakesideVillage.cipher.m2.name"), location: [648.4, 717.7], feature: translate("maps.lakesideVillage.cipher.m2.feature") },
      { id: 'M_3', pos_id: 19009, name: translate("maps.lakesideVillage.cipher.m3.name"), location: [719.2, 993.4], feature: translate("maps.lakesideVillage.cipher.m3.feature") },
      { id: 'M_4', pos_id: null, name: translate("maps.lakesideVillage.cipher.m4.name"), location: [782, 392], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'M_5', pos_id: null, name: translate("maps.lakesideVillage.cipher.m5.name"), location: [792, 636], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'M_6', pos_id: null, name: translate("maps.lakesideVillage.cipher.m6.name"), location: [798, 986], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'W_1', pos_id: 19005, name: translate("maps.lakesideVillage.cipher.w1.name"), location: [388.9, 247.4], feature: translate("maps.lakesideVillage.cipher.w1.feature") },
      { id: 'W_2', pos_id: 19004, name: translate("maps.lakesideVillage.cipher.w2.name"), location: [466.9, 346.4], feature: translate("maps.lakesideVillage.cipher.w2.feature") },
      { id: 'W_3', pos_id: 19003, name: translate("maps.lakesideVillage.cipher.w3.name"), location: [370.7, 658.1], feature: translate("maps.lakesideVillage.cipher.w3.feature") },
      { id: 'W_4', pos_id: 19002, name: translate("maps.lakesideVillage.cipher.w4.name"), location: [393.8, 828.4], feature: translate("maps.lakesideVillage.cipher.w4.feature") },
      { id: 'W_5', pos_id: 19001, name: translate("maps.lakesideVillage.cipher.w5.name"), location: [306.9, 965.2], feature: translate("maps.lakesideVillage.cipher.w5.feature") },
      { id: 'W_6', pos_id: null, name: translate("maps.lakesideVillage.cipher.w6.name"), location: [342, 896], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'W_7', pos_id: null, name: translate("maps.lakesideVillage.cipher.w7.name"), location: [248, 1034], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [878, 1066], location_lock: [834, 1066] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [200, 134], location_lock: [238, 134] },
    ];

    const dungeons = [[259.3, 648.4], [393.8, 855.4], [774.2, 863.1], [945.4, 528.2], [928.4, 304.1]];

    const rocketChairs = [
      { id: '1', location: [759, 265] },
      { id: '2', location: [947, 369] },
      { id: '3', location: [461, 621] },
      { id: '4', location: [195, 697] },
      { id: '5', location: [775, 733] },
      { id: '6', location: [292, 878] },
      { id: '7', location: [973, 896] },
      { id: '8', location: [406, 1000] },
      { id: '9', location: [171, 276] },
      { id: '10', location: [770, 1023] },
      { id: '11', location: [315, 203] },
      { id: '12', location: [564, 874] },
      { id: '13', location: [465, 379] },
      { id: '14', location: [998, 745] },
      { id: '15', location: [237, 497] },
      { id: '16', location: [859, 626] },
      { id: '17', location: [728, 585] },
      { id: '18', location: [664, 449] },
      { id: '19', location: [170, 284] },
      { id: '20', location: [314, 211] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8'],
      sets: [
        ['9', '10', '11', '12', '13', '14', '15'],
        ['9', '16', '10', '11', '17', '18', '12'],
        ['16', '10', '17', '18', '12', '19', '20'],
        ['9', '16', '10', '17', '12', '13', '15'],
        ['9', '16', '11', '18', '13'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [399, 995], model_name: 'dm65_scene_cabinet_01_2528' },
      { location: [276, 579], model_name: 'dm65_scene_cabinet_01_2531' },
      { location: [273, 402], model_name: 'dm65_scene_cabinet_01_2532' },
      { location: [496, 296], model_name: 'dm65_scene_cabinet_01_2542' },
    ];

    const chests = [[157, 516], [346, 555], [230, 668], [854, 703], [195, 839], [818, 996], [324, 1065]];

    const phoneBooths = [[292, 572], [432, 870], [608, 320], [750, 686], [1026, 742]];

    const basements = {
      basement_1: {
        rocketChairs: [[622, -47, 283], [579, -47, 308], [621, -47, 316], [579, -47, 324]],
        chest: [[601, -47, 250]],
      },
      basement_2: {
        rocketChairs: [[1080, -41, 683], [1038, -41, 691], [1079, -41, 701], [1041, -41, 724]],
        chest: [[1056, -40, 760]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [608, 347] },
        { id: 's_2', location: [333, 462] },
        { id: 's_3', location: [458, 658] },
        { id: 's_4', location: [919, 738] },
        { id: 's_5', location: [728, 295] },
        { id: 's_6', location: [837, 485] },
        { id: 's_7', location: [485, 630] },
        { id: 's_8', location: [641, 787] },
        { id: 's_9', location: [1065, 563] },
        { id: 's_10', location: [261, 842] },
        { id: 's_11', location: [294, 310] },
        { id: 's_12', location: [279, 527] },
        { id: 's_13', location: [1091, 634] },
        { id: 's_14', location: [780, 826] },
        { id: 's_15', location: [956, 704] },
        { id: 's_16', location: [642, 858] },
        { id: 's_17', location: [982, 950] },
        { id: 's_18', location: [661, 506] },
        { id: 's_19', location: [700, 894] },
        { id: 's_20', location: [747, 384] },
        { id: 's_21', location: [600, 690] },
        { id: 's_22', location: [492, 296] },
        { id: 's_23', location: [480, 810] },
        { id: 's_24', location: [1044, 366] },
        { id: 's_25', location: [158, 486] },
        { id: 's_26', location: [170, 800] },
        { id: 's_27', location: [284, 996] },
        { id: 's_28', location: [800, 684] },
        { id: 's_29', location: [930, 316] },
        { id: 's_30', location: [516, 498] },
      ],
      hunter: [
        { id: 'h_1', location: [996, 378] },
        { id: 'h_2', location: [1126, 717] },
        { id: 'h_3', location: [866, 885] },
        { id: 'h_4', location: [374, 853] },
        { id: 'h_5', location: [504, 485] },
        { id: 'h_6', location: [253, 303] },
        { id: 'h_7', location: [217, 730] },
        { id: 'h_8', location: [590, 970] },
        { id: 'h_9', location: [920, 320] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_6', 's_7', 's_8'], hunter: 'h_2' },
      { survivor: ['s_6', 's_9', 's_3', 's_10'], hunter: 'h_3' },
      { survivor: ['s_11', 's_12', 's_13', 's_14'], hunter: 'h_4' },
      { survivor: ['s_15', 's_10', 's_16', 's_17'], hunter: 'h_5' },
      { survivor: ['s_18', 's_4', 's_10', 's_19'], hunter: 'h_6' },
      { survivor: ['s_11', 's_20', 's_21', 's_16'], hunter: 'h_7' },
    ];
235689
    const spawnPointsHunterDuoHunters = [
      ['h_2', 'h_3'], ['h_2', 'h_5'], ['h_2', 'h_6'], ['h_2', 'h_8'], ['h_2', 'h_9'],
      ['h_3', 'h_5'], ['h_3', 'h_6'], ['h_3', 'h_8'], ['h_3', 'h_9'], ['h_5', 'h_6'],
      ['h_5', 'h_8'], ['h_5', 'h_9'], ['h_6', 'h_8'], ['h_6', 'h_9'], ['h_8', 'h_9'],
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[885, 876], [345, 454]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [978, 835] },
              { p: [599, 713] },
              { p: [350, 855] },
              { p: [1036, 366] },
              { p: [701, 983] },
              { p: [472, 331] },
              { p: [1108, 704] },
              { p: [561, 850] },
              { p: [194, 722] },
              { p: [897, 654] },
              { p: [644, 445] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [354, 850] },
              { p: [490, 361] },
              { p: [988, 825] },
              { p: [686, 751] },
              { p: [1045, 347] },
              { p: [1108, 706] },
              { p: [757, 958] },
              { p: [873, 621] },
              { p: [751, 238] },
              { p: [164, 723] },
              { p: [431, 1007] },
              { p: [759, 602] },
              { p: [1103, 570] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [1120, 670] },
              { p: [629, 743] },
              { p: [1027, 372] },
              { p: [993, 849] },
              { p: [400, 811] },
              { p: [433, 347] },
              { p: [730, 964] },
              { p: [1113, 726] },
              { p: [521, 307] },
              { p: [789, 426] },
              { p: [514, 863] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '40', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames40") },
      { id: '2', game_id: '41', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames41") },
      { id: '3', game_id: '42', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames42") },
      { id: '4', game_id: '43', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames43") },
      { id: '5', game_id: '44', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames44") },
      { id: '6', game_id: '45', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames45") },
      { id: '7', game_id: '46', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames46") },
      { id: '8', game_id: '47', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames47") },
      { id: '9', game_id: '48', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames48") },
      { id: '10', game_id: '49', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames49") },
      { id: '11', game_id: '50', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames50") },
      { id: '12', game_id: '51', name: translate("maps.moonlitRiverPark.zoneNames.zoneNames51") },
    ];
    const law_urls = ['https://www.bilibili.com/video/BV1gN8t6BEJp', 'https://v.douyin.com/W5bCLGlPRYg'];
    
    const ciphers = [
      { id: 'M_1', pos_id: 12011, name: translate("maps.moonlitRiverPark.cipher.m1.name"), location: [711.2, 261.6], feature: translate("maps.moonlitRiverPark.cipher.m1.feature"), locked: true },
      { id: 'E_1', pos_id: 12004, name: translate("maps.moonlitRiverPark.cipher.e1.name"), location: [966.0, 757.0], feature: translate("maps.moonlitRiverPark.cipher.e1.feature"), locked: true },
      { id: 'E_2', pos_id: 12009, name: translate("maps.moonlitRiverPark.cipher.e2.name"), location: [1371.0, 308.8], feature: translate("maps.moonlitRiverPark.cipher.e2.feature") },
      { id: 'E_3', pos_id: 12001, name: translate("maps.moonlitRiverPark.cipher.e3.name"), location: [1036.5, 289.3], feature: translate("maps.moonlitRiverPark.cipher.e3.feature") },
      { id: 'E_4', pos_id: 12002, name: translate("maps.moonlitRiverPark.cipher.e4.name"), location: [1173.9, 520.9], feature: translate("maps.moonlitRiverPark.cipher.e4.feature") },
      { id: 'E_5', pos_id: 12003, name: translate("maps.moonlitRiverPark.cipher.e5.name"), location: [1322.6, 768.1], feature: translate("maps.moonlitRiverPark.cipher.e5.feature") },
      { id: 'E_6', pos_id: 12010, name: translate("maps.moonlitRiverPark.cipher.e6.name"), location: [768.5, 549.9], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'W_1', pos_id: 12008, name: translate("maps.moonlitRiverPark.cipher.w1.name"), location: [258.1, 300.9], feature: translate("maps.moonlitRiverPark.cipher.w1.feature") },
      { id: 'W_2', pos_id: 12007, name: translate("maps.moonlitRiverPark.cipher.w2.name"), location: [70.2, 464.0], feature: translate("maps.moonlitRiverPark.cipher.w2.feature") },
      { id: 'W_3', pos_id: 12006, name: translate("maps.moonlitRiverPark.cipher.w3.name"), location: [165.9, 753.3], feature: translate("maps.moonlitRiverPark.cipher.w3.feature") },
      { id: 'W_4', pos_id: 12005, name: translate("maps.moonlitRiverPark.cipher.w4.name"), location: [444.6, 872.5], feature: translate("maps.moonlitRiverPark.cipher.w4.feature") },
      { id: 'W_5', pos_id: 120120, name: translate("maps.moonlitRiverPark.cipher.w5.name"), location: [516.3, 606.2], feature: translate("maps.moonlitRiverPark.cipher.w5.feature") },
      { id: 'W_6', pos_id: null, name: translate("maps.moonlitRiverPark.cipher.w6.name"), location: [482, 148], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [1312, 88], location_lock: [1340, 88] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [130, 946], location_lock: [101, 946] },
    ];

    const dungeons = [[1291.5, 712.3], [747.2, 471.8], [416.0, 916.4], [65.9, 427.2], [533.0, 139.2]];
    const rocketChairs = [
      { id: '1', location: [1164, 192] },
      { id: '2', location: [463, 276] },
      { id: '3', location: [925, 374] },
      { id: '4', location: [120, 382] },
      { id: '5', location: [1333, 409] },
      { id: '6', location: [158, 603] },
      { id: '7', location: [1351, 679] },
      { id: '8', location: [238, 815] },
      { id: '9', location: [347, 437] },
      { id: '10', location: [993, 517] },
      { id: '11', location: [531, 516] },
      { id: '12', location: [1177, 583] },
      { id: '13', location: [430, 851] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8'],
      sets: [
        ['9', '10'],
        ['11', '12', '13'],
        ['9', '12'],
        ['11', '10'],
        ['11', '12'],
        ['11', '10', '13'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [144, 509], model_name: 'dm65_scene_cabinet_01_2948' },
      { location: [1094, 520], model_name: 'dm65_scene_cabinet_01_2950' },
      { location: [454, 146], model_name: 'dm65_scene_cabinet_01_2952' },
      { location: [1005, 762], model_name: 'h55_playground_hauntedhouse06b_2652' },
    ];

    const chests = [[834, 184], [63, 223], [1280, 319], [855, 458], [1402, 781], [734, 789], [249, 802]];

    const phoneBooths = [[203, 420], [478, 644], [720, 280], [1013, 781], [1234, 304]];

    const springBox = [[633, 284], [681, 729]];

    const basements = {
      basement_1: {
        rocketChairs: [[473, -60, 210], [437, -60, 223], [473, -60, 257], [433, -60, 280]],
        chest: [[475, -59, 236]],
      },
      basement_2: {
        rocketChairs: [[961, -53, 775], [917, -53, 790], [997, -53, 809], [940, -53, 823]],
        chest: [[941, -53, 784]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [1116, 296] },
        { id: 's_2', location: [736, 308] },
        { id: 's_3', location: [551, 627] },
        { id: 's_4', location: [740, 759] },
        { id: 's_5', location: [275, 281] },
        { id: 's_6', location: [1247, 461] },
        { id: 's_7', location: [669, 733] },
        { id: 's_8', location: [925, 753] },
        { id: 's_9', location: [863, 362] },
        { id: 's_10', location: [1291, 464] },
        { id: 's_11', location: [364, 516] },
        { id: 's_12', location: [493, 808] },
        { id: 's_13', location: [589, 317] },
        { id: 's_14', location: [1375, 710] },
        { id: 's_15', location: [483, 751] },
        { id: 's_16', location: [1031, 749] },
        { id: 's_17', location: [963, 463] },
        { id: 's_18', location: [229, 517] },
        { id: 's_19', location: [1260, 829] },
        { id: 's_20', location: [1070, 297] },
        { id: 's_21', location: [276, 371] },
        { id: 's_22', location: [1024, 754] },
        { id: 's_23', location: [525, 759] },
        { id: 's_24', location: [167, 841] },
        { id: 's_25', location: [1364, 816] },
        { id: 's_26', location: [324, 656] },
        { id: 's_27', location: [1356, 583] },
        { id: 's_28', location: [922, 513] },
        { id: 's_29', location: [224, 172] },
        { id: 's_30', location: [1306, 762] },
      ],
      hunter: [
        { id: 'h_1', location: [1191, 764] },
        { id: 'h_2', location: [743, 219] },
        { id: 'h_3', location: [939, 744] },
        { id: 'h_4', location: [1137, 269] },
        { id: 'h_5', location: [616, 723] },
        { id: 'h_6', location: [549, 772] },
        { id: 'h_7', location: [125, 343] },
        { id: 'h_8', location: [1080, 742] },
        { id: 'h_9', location: [320, 516] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_6', 's_7', 's_8'], hunter: 'h_2' },
      { survivor: ['s_9', 's_10', 's_11', 's_12'], hunter: 'h_3' },
      { survivor: ['s_13', 's_14', 's_15', 's_16'], hunter: 'h_4' },
      { survivor: ['s_2', 's_17', 's_18', 's_19'], hunter: 'h_5' },
      { survivor: ['s_20', 's_13', 's_21', 's_22'], hunter: 'h_6' },
      { survivor: ['s_13', 's_16', 's_23', 's_24'], hunter: 'h_7' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_3', 'h_6'], ['h_3', 'h_8'], ['h_3', 'h_9'],
      ['h_6', 'h_8'], ['h_6', 'h_9'], ['h_8', 'h_9'],
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[647, 750], [933, 254]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [237, 263] },
              { p: [222, 249] },
              { p: [1124, 483] },
              { p: [410, 827] },
              { p: [90, 439] },
              { p: [998, 773] },
              { p: [1316, 808] },
              { p: [711, 297] },
              { p: [1041, 546] },
              { p: [1384, 625] },
              { p: [880, 377] },
              { p: [85, 412] },
              { p: [201, 633] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [313, 275] },
              { p: [55, 400] },
              { p: [741, 313] },
              { p: [469, 927] },
              { p: [1355, 731] },
              { p: [1020, 751] },
              { p: [1203, 579] },
              { p: [502, 505] },
              { p: [256, 833] },
              { p: [149, 572] },
              { p: [1339, 418] },
              { p: [435, 285] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [69, 433] },
              { p: [728, 297] },
              { p: [241, 287] },
              { p: [1333, 804] },
              { p: [973, 727] },
              { p: [471, 842] },
              { p: [1181, 545] },
              { p: [986, 754] },
              { p: [274, 246] },
              { p: [322, 718] },
              { p: [1010, 401] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '52', name: translate("maps.leosMemory.zoneNames.zoneNames52") },
      { id: '2', game_id: '53', name: translate("maps.leosMemory.zoneNames.zoneNames53") },
      { id: '3', game_id: '54', name: translate("maps.leosMemory.zoneNames.zoneNames54") },
      { id: '4', game_id: '55', name: translate("maps.leosMemory.zoneNames.zoneNames55") },
      { id: '5', game_id: '56', name: translate("maps.leosMemory.zoneNames.zoneNames56") },
      { id: '6', game_id: '57', name: translate("maps.leosMemory.zoneNames.zoneNames57") },
      { id: '7', game_id: '58', name: translate("maps.leosMemory.zoneNames.zoneNames58") },
      { id: '8', game_id: '59', name: translate("maps.leosMemory.zoneNames.zoneNames59") },
      { id: '9', game_id: '60', name: translate("maps.leosMemory.zoneNames.zoneNames60") },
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
      { id: 'M_5', pos_id: null, name: translate("maps.leosMemory.cipher.m5.name"), location: [446, 360], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [64, 230], location_lock: [64, 211] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [612, 58], location_lock: [630, 58] },
    ];

    const dungeons = [[534.2, 210.9], [646.2, 506.9], [347.6, 96.5], [104.4, 93.5], [190.4, 538.5]];

    const rocketChairs = [
      { id: '1', location: [507, 271] },
      { id: '2', location: [239, 301] },
      { id: '3', location: [344, 365] },
      { id: '4', location: [498, 386] },
      { id: '5', location: [191, 477] },
      { id: '6', location: [96, 505] },
      { id: '7', location: [368, 516] },
      { id: '8', location: [519, 562] },
      { id: '9', location: [204, 84] },
      { id: '10', location: [555, 127] },
      { id: '11', location: [108, 284] },
      { id: '12', location: [643, 322] },
      { id: '13', location: [589, 492] },
      { id: '14', location: [91, 102] },
      { id: '15', location: [382, 115] },
      { id: '16', location: [612, 197] },
      { id: '17', location: [145, 201] },
      { id: '18', location: [657, 488] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8'],
      sets: [
        ['9', '10', '11', '12', '13'],
        ['14', '15', '10', '16', '17', '18'],
        ['9', '14', '15', '10', '17', '12', '18'],
        ['14', '15', '16', '17', '12', '18'],
        ['14', '15', '10', '16', '11', '13'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [635, 166], model_name: 'dm65_scene_cabinet_01_4678' },
      { location: [112, 325], model_name: 'dm65_scene_cabinet_01_4679' },
      { location: [248, 59], model_name: 'dm65_scene_cabinet_01_4680' },
      { location: [652, 475], model_name: 'dm65_scene_cabinet_01_4682' },
      { location: [126, 576], model_name: 'dm65_scene_cabinet_01_4683' },
      { location: [89, 114], model_name: 'dm65_scene_cabinet_01_4684' },
      { location: [388, 127], model_name: 'dm65_scene_cabinet_01_4685' },
      { location: [75, 577], model_name: 'dm65_scene_cabinet_01_4686' },
    ];

    const chests = [[274, 115], [538, 166], [622, 234], [175, 337], [381, 402], [592, 423], [183, 556]];

    const phoneBooths = [[178, 163], [146, 602], [356, 329], [528, 164], [606, 443]];

    const basements = {
      basement_1: {
        rocketChairs: [[343, -32, 158], [386, -32, 159], [359, -32, 193], [386, -32, 193]],
        chest: [[407, -32, 173]],
      },
      basement_2: {
        rocketChairs: [[351, -32, 470], [309, -32, 472], [357, -32, 494], [346, -32, 496]],
        chest: [[373, -32, 482]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [131, 233] },
        { id: 's_2', location: [345, 308] },
        { id: 's_3', location: [178, 334] },
        { id: 's_4', location: [423, 596] },
        { id: 's_5', location: [267, 254] },
        { id: 's_6', location: [491, 367] },
        { id: 's_7', location: [521, 483] },
        { id: 's_8', location: [295, 128] },
        { id: 's_9', location: [371, 471] },
        { id: 's_10', location: [574, 539] },
        { id: 's_11', location: [360, 150] },
        { id: 's_12', location: [430, 310] },
        { id: 's_13', location: [273, 379] },
        { id: 's_14', location: [86, 446] },
        { id: 's_15', location: [192, 94] },
        { id: 's_16', location: [577, 403] },
        { id: 's_17', location: [318, 455] },
        { id: 's_18', location: [102, 86] },
        { id: 's_19', location: [157, 196] },
        { id: 's_20', location: [642, 323] },
        { id: 's_21', location: [478, 143] },
        { id: 's_22', location: [483, 280] },
        { id: 's_23', location: [230, 540] },
        { id: 's_24', location: [102, 580] },
        { id: 's_25', location: [660, 474] },
        { id: 's_26', location: [586, 100] },
        { id: 's_27', location: [666, 184] },
      ],
      hunter: [
        { id: 'h_1', location: [175, 578] },
        { id: 'h_2', location: [265, 514] },
        { id: 'h_3', location: [570, 255] },
        { id: 'h_4', location: [64, 162] },
        { id: 'h_5', location: [407, 216] },
        { id: 'h_6', location: [430, 126] },
        { id: 'h_7', location: [200, 253] },
        { id: 'h_8', location: [328, 530] },
        { id: 'h_9', location: [574, 367] },
        { id: 'h_10', location: [295, 128] },
        { id: 'h_11', location: [622, 516] },
        { id: 'h_12', location: [382, 382] },
        { id: 'h_13', location: [572, 282] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_1', 's_5', 's_6', 's_7'], hunter: 'h_2' },
      { survivor: ['s_8', 's_5', 's_9', 's_10'], hunter: 'h_3' },
      { survivor: ['s_11', 's_12', 's_13', 's_14'], hunter: 'h_4' },
      { survivor: ['s_15', 's_3', 's_16', 's_17'], hunter: 'h_5' },
      { survivor: ['s_18', 's_19', 's_20', 's_13'], hunter: 'h_6' },
      { survivor: ['s_21', 's_22', 's_9', 's_23'], hunter: 'h_7' },
      { survivor: ['s_5', 's_16', 's_14', 's_10'], hunter: 'h_8' },
      { survivor: ['s_21', 's_11', 's_17', 's_4'], hunter: 'h_9' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_1', 'h_13'], ['h_1', 'h_4'], ['h_1', 'h_10'], ['h_1', 'h_11'], ['h_1', 'h_12'],
      ['h_13', 'h_4'], ['h_13', 'h_10'], ['h_13', 'h_11'], ['h_13', 'h_12'], ['h_4', 'h_10'],
      ['h_4', 'h_11'], ['h_4', 'h_12'], ['h_10', 'h_11'], ['h_10', 'h_12'], ['h_11', 'h_12'],
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[232, 307], [559, 382]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [563, 283] },
              { p: [578, 308] },
              { p: [363, 145] },
              { p: [158, 108] },
              { p: [366, 543] },
              { p: [663, 186] },
              { p: [116, 518] },
              { p: [215, 334] },
              { p: [96, 276] },
              { p: [532, 278] },
              { p: [589, 143] },
              { p: [209, 450] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [520, 306] },
              { p: [370, 539] },
              { p: [151, 146] },
              { p: [198, 305] },
              { p: [339, 188] },
              { p: [63, 514] },
              { p: [634, 193] },
              { p: [107, 496] },
              { p: [564, 496] },
              { p: [400, 97] },
              { p: [259, 294] },
              { p: [513, 379] },
              { p: [129, 271] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [93, 548] },
              { p: [335, 196] },
              { p: [189, 304] },
              { p: [555, 309] },
              { p: [340, 537] },
              { p: [142, 115] },
              { p: [635, 218] },
              { p: [385, 505] },
              { p: [336, 152] },
              { p: [233, 264] },
              { p: [535, 250] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '61', name: translate("maps.eversleepingTown.zoneNames.zoneNames61") },
      { id: '2', game_id: '62', name: translate("maps.eversleepingTown.zoneNames.zoneNames62") },
      { id: '3', game_id: '63', name: translate("maps.eversleepingTown.zoneNames.zoneNames63") },
      { id: '4', game_id: '64', name: translate("maps.eversleepingTown.zoneNames.zoneNames64") },
      { id: '5', game_id: '65', name: translate("maps.eversleepingTown.zoneNames.zoneNames65") },
      { id: '6', game_id: '66', name: translate("maps.eversleepingTown.zoneNames.zoneNames66") },
      { id: '7', game_id: '67', name: translate("maps.eversleepingTown.zoneNames.zoneNames67") },
      { id: '8', game_id: '68', name: translate("maps.eversleepingTown.zoneNames.zoneNames68") },
      { id: '9', game_id: '69', name: translate("maps.eversleepingTown.zoneNames.zoneNames69") },
      { id: '10', game_id: '70', name: translate("maps.eversleepingTown.zoneNames.zoneNames70") },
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
      { id: 'E_7', pos_id: null, name: translate("maps.eversleepingTown.cipher.e7.name"), location: [496, 270], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'E_8', pos_id: null, name: translate("maps.eversleepingTown.cipher.e8.name"), location: [722, 328], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
      { id: 'M_1', pos_id: 20002, name: translate("maps.eversleepingTown.cipher.m1.name"), location: [455.6, 143.5], feature: translate("maps.eversleepingTown.cipher.m1.feature") },
      { id: 'M_2', pos_id: 20010, name: translate("maps.eversleepingTown.cipher.m2.name"), location: [388.2, 359.9], feature: translate("maps.eversleepingTown.cipher.m2.feature") },
      { id: 'M_3', pos_id: 20007, name: translate("maps.eversleepingTown.cipher.m3.name"), location: [373.5, 501.1], feature: translate("maps.eversleepingTown.cipher.m3.feature") },
      { id: 'M_4', pos_id: 20009, name: translate("maps.eversleepingTown.cipher.m4.name"), location: [317.9, 557.4], feature: translate("maps.eversleepingTown.cipher.m4.feature") },
      { id: 'M_5', pos_id: null, name: translate("maps.eversleepingTown.cipher.m5.name"), location: [256, 360], feature: translate("maps.default.cipher.feature"), flag_duoHunters: true },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [357, 20], location_lock: [374, 20] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [225, 616], location_lock: [209, 616] },
    ];

    const dungeons = [[159.5, 308.5], [621.1, 533.4], [400.5, 345.5]];

    const rocketChairs = [
      { id: '1', location: [515, 101] },
      { id: '2', location: [186, 136] },
      { id: '3', location: [375, 226] },
      { id: '4', location: [222, 250] },
      { id: '5', location: [645, 385] },
      { id: '6', location: [309, 421] },
      { id: '7', location: [178, 431] },
      { id: '8', location: [517, 440] },
      { id: '9', location: [276, 540] },
      { id: '10', location: [585, 622] },
      { id: '11', location: [379, 637] },
      { id: '12', location: [540, 739] },
      { id: '13', location: [279, 118] },
      { id: '14', location: [613, 219] },
      { id: '15', location: [549, 313] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
      sets: [
        ['13', '14'],
        ['15'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [412, 358], model_name: 'dm65_scene_cabinet_03_2584_12' },
      { location: [564, 210], model_name: 'dm65_scene_cabinet_03_2585_14' },
      { location: [105, 597], model_name: 'dm65_scene_cabinet_03_2586_16' },
      { location: [348, 850], model_name: 'dm65_scene_cabinet_03_6871_2' },
      { location: [674, 743], model_name: 'dm65_scene_cabinet_03_6881_22' },
      { location: [458, 548], model_name: 'dm65_scene_cabinet_03_6882_24' },
      { location: [229, 328], model_name: 'dm65_scene_cabinet_03_6885_30' },
    ];

    const chests = [[231, 139], [576, 217], [302, 358], [180, 371], [428, 704]];

    const phoneBooths = [[250, 397], [264, 196], [378, 553], [563, 216], [602, 416]];

    const basements = {
      basement_1: {
        rocketChairs: [[538, -39, 74], [571, -39, 74], [568, -39, 115], [587, -39, 116]],
        chest: [[512, -39, 95]],
      },
      basement_2: {
        rocketChairs: [[707, -40, 614], [686, -40, 639], [724, -40, 645], [686, -40, 659]],
        chest: [[704, -39, 587]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [394, 320] },
        { id: 's_2', location: [611, 325] },
        { id: 's_3', location: [618, 511] },
        { id: 's_4', location: [366, 667] },
        { id: 's_5', location: [638, 180] },
        { id: 's_6', location: [331, 493] },
        { id: 's_7', location: [496, 701] },
        { id: 's_8', location: [164, 322] },
        { id: 's_9', location: [560, 327] },
        { id: 's_10', location: [412, 424] },
        { id: 's_11', location: [248, 243] },
        { id: 's_12', location: [181, 404] },
        { id: 's_13', location: [331, 482] },
        { id: 's_14', location: [530, 556] },
        { id: 's_15', location: [291, 230] },
        { id: 's_16', location: [443, 248] },
        { id: 's_17', location: [250, 342] },
        { id: 's_18', location: [367, 521] },
        { id: 's_19', location: [271, 181] },
        { id: 's_20', location: [601, 315] },
        { id: 's_21', location: [730, 355] },
        { id: 's_22', location: [662, 483] },
        { id: 's_23', location: [494, 80] },
        { id: 's_24', location: [140, 76] },
        { id: 's_25', location: [88, 310] },
        { id: 's_26', location: [162, 592] },
        { id: 's_27', location: [294, 44] },
        { id: 's_28', location: [698, 250] },
        { id: 's_29', location: [662, 772] },
        { id: 's_30', location: [442, 774] },
        { id: 's_31', location: [708, 522] },
      ],
      hunter: [
        { id: 'h_1', location: [109, 417] },
        { id: 'h_2', location: [100, 213] },
        { id: 'h_3', location: [305, 40] },
        { id: 'h_4', location: [653, 210] },
        { id: 'h_5', location: [720, 363] },
        { id: 'h_6', location: [614, 628] },
        { id: 'h_7', location: [242, 596] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_1', 's_6', 's_7'], hunter: 'h_2' },
      { survivor: ['s_8', 's_9', 's_10', 's_4'], hunter: 'h_3' },
      { survivor: ['s_11', 's_12', 's_13', 's_14'], hunter: 'h_4' },
      { survivor: ['s_15', 's_16', 's_17', 's_18'], hunter: 'h_5' },
      { survivor: ['s_19', 's_20', 's_1', 's_6'], hunter: 'h_6' },
      { survivor: ['s_11', 's_1', 's_21', 's_22'], hunter: 'h_7' },
    ];

    const spawnPointsHunterDuoHunters = [
      ['h_1', 'h_2'], ['h_1', 'h_3'], ['h_1', 'h_4'], ['h_1', 'h_5'], ['h_1', 'h_6'], ['h_1', 'h_7'], ['h_2', 'h_3'],
      ['h_2', 'h_4'], ['h_2', 'h_5'], ['h_2', 'h_6'], ['h_2', 'h_7'], ['h_3', 'h_4'], ['h_3', 'h_5'], ['h_3', 'h_6'],
      ['h_3', 'h_7'], ['h_4', 'h_5'], ['h_4', 'h_6'], ['h_4', 'h_7'], ['h_5', 'h_6'], ['h_5', 'h_7'], ['h_6', 'h_7'],
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[529, 288], [105, 412]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [588, 406] },
              { p: [525, 401] },
              { p: [482, 606] },
              { p: [147, 201] },
              { p: [454, 110] },
              { p: [398, 325] },
              { p: [693, 205] },
              { p: [135, 454] },
              { p: [619, 651] },
              { p: [680, 393] },
              { p: [270, 138] },
              { p: [538, 443] },
              { p: [575, 730] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [133, 430] },
              { p: [672, 214] },
              { p: [529, 402] },
              { p: [464, 593] },
              { p: [480, 169] },
              { p: [405, 323] },
              { p: [121, 233] },
              { p: [299, 95] },
              { p: [182, 447] },
              { p: [362, 248] },
              { p: [300, 537] },
              { p: [588, 653] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [456, 131] },
              { p: [452, 608] },
              { p: [634, 185] },
              { p: [548, 396] },
              { p: [138, 239] },
              { p: [399, 333] },
              { p: [127, 444] },
              { p: [263, 405] },
              { p: [358, 167] },
              { p: [492, 607] },
              { p: [515, 204] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '71', name: translate("maps.chinaTown.zoneNames.zoneNames71") },
      { id: '2', game_id: '72', name: translate("maps.chinaTown.zoneNames.zoneNames72") },
      { id: '3', game_id: '73', name: translate("maps.chinaTown.zoneNames.zoneNames73") },
      { id: '4', game_id: '74', name: translate("maps.chinaTown.zoneNames.zoneNames74") },
      { id: '5', game_id: '75', name: translate("maps.chinaTown.zoneNames.zoneNames75") },
      { id: '6', game_id: '76', name: translate("maps.chinaTown.zoneNames.zoneNames76") },
      { id: '7', game_id: '77', name: translate("maps.chinaTown.zoneNames.zoneNames77") },
      { id: '8', game_id: '78', name: translate("maps.chinaTown.zoneNames.zoneNames78") },
      { id: '9', game_id: '79', name: translate("maps.chinaTown.zoneNames.zoneNames79") },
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
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [780, 18], location_lock: [818, 18] },
    ];

    const dungeons = [[152.6, 999.8], [346.5, 462.7], [1204.3, 411.3]];

    const rocketChairs = [
      { id: '1', location: [1009, 164] },
      { id: '2', location: [789, 215] },
      { id: '3', location: [1081, 487] },
      { id: '4', location: [783, 516] },
      { id: '5', location: [105, 622] },
      { id: '6', location: [270, 749] },
      { id: '7', location: [728, 770] },
      { id: '8', location: [936, 988] },
      { id: '9', location: [435, 1030] },
      { id: '10', location: [1072, 1057] },
      { id: '11', location: [230, 178] },
      { id: '12', location: [489, 341] },
      { id: '13', location: [1295, 909] },
      { id: '14', location: [468, 197] },
      { id: '15', location: [449, 511] },
      { id: '16', location: [1185, 797] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
      sets: [
        ['11', '12', '13'],
        ['14', '15', '16'],
        ['11', '12', '16'],
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [942, 382], model_name: 'dm65_scene_cabinet_01_4079_1' },
      { location: [229, 904], model_name: 'dm65_scene_cabinet_01_4081_3' },
      { location: [259, 148], model_name: 'dm65_scene_cabinet_01_4082_5' },
      { location: [1259, 539], model_name: 'dm65_scene_cabinet_01_4083_8' },
      { location: [824, 184], model_name: 'dm65_scene_cabinet_01_4084_10' },
      { location: [936, 1114], model_name: 'dm65_scene_cabinet_01_4085_12' },
    ];

    const chests = [[959, 1, 324], [225, 1, 527], [505, 1, 918], [950, 1, 1038]];

    const basements = {
      basement_1: {
        rocketChairs: [[878, -67, 868], [911, -67, 874], [961, -67, 945], [886, -67, 957]],
        chest: [[969, -67, 892]],
      },
      basement_2: {
        rocketChairs: [[217, -67, 663], [138, -67, 667], [217, -67, 691], [142, -67, 742]],
        chest: [[173, -67, 776]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [924, 123] },
        { id: 's_2', location: [1003, 582] },
        { id: 's_3', location: [416, 771] },
        { id: 's_4', location: [739, 994] },
        { id: 's_5', location: [570, 218] },
        { id: 's_6', location: [836, 396] },
        { id: 's_7', location: [288, 449] },
        { id: 's_8', location: [916, 856] },
        { id: 's_9', location: [181, 678] },
        { id: 's_10', location: [1270, 693] },
        { id: 's_11', location: [475, 1002] },
        { id: 's_12', location: [1044, 1009] },
        { id: 's_13', location: [639, 207] },
        { id: 's_14', location: [1129, 388] },
        { id: 's_15', location: [505, 603] },
        { id: 's_16', location: [191, 908] },
        { id: 's_17', location: [190, 398] },
        { id: 's_18', location: [332, 653] },
        { id: 's_19', location: [700, 703] },
        { id: 's_20', location: [1028, 994] },
        { id: 's_21', location: [356, 169] },
        { id: 's_22', location: [774, 235] },
        { id: 's_23', location: [1259, 473] },
        { id: 's_24', location: [1087, 871] },
      ],
      hunter: [
        { id: 'h_1', location: [170, 177] },
        { id: 'h_2', location: [437, 951] },
        { id: 'h_3', location: [720, 483] },
        { id: 'h_4', location: [1110, 947] },
        { id: 'h_5', location: [1013, 102] },
        { id: 'h_6', location: [399, 665] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_6', 's_7', 's_8'], hunter: 'h_2' },
      { survivor: ['s_9', 's_10', 's_11', 's_12'], hunter: 'h_3' },
      { survivor: ['s_13', 's_14', 's_15', 's_16'], hunter: 'h_4' },
      { survivor: ['s_17', 's_18', 's_19', 's_20'], hunter: 'h_5' },
      { survivor: ['s_21', 's_22', 's_23', 's_24'], hunter: 'h_6' },
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[786, 374], [420, 1000]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [123, 765] },
              { p: [142, 852] },
              { p: [1108, 812] },
              { p: [550, 665] },
              { p: [868, 991] },
              { p: [268, 207] },
              { p: [1013, 235] },
              { p: [1074, 586] },
              { p: [1244, 226] },
              { p: [426, 1059] },
              { p: [265, 242] },
              { p: [135, 656] },
              { p: [910, 998] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [916, 994] },
              { p: [167, 739] },
              { p: [1044, 535] },
              { p: [1031, 809] },
              { p: [464, 685] },
              { p: [423, 221] },
              { p: [985, 277] },
              { p: [104, 583] },
              { p: [1267, 901] },
              { p: [1285, 314] },
              { p: [222, 160] },
              { p: [776, 466] },
              { p: [1062, 464] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [1058, 209] },
              { p: [1074, 605] },
              { p: [356, 240] },
              { p: [150, 802] },
              { p: [470, 679] },
              { p: [1065, 868] },
              { p: [871, 962] },
              { p: [341, 525] },
              { p: [742, 878] },
              { p: [760, 484] },
              { p: [445, 770] },
            ],
          },
        ],
      },
    };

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
      { id: '1', game_id: '80', name: translate("maps.darkwoods.zoneNames.zoneNames80") },
      { id: '2', game_id: '81', name: translate("maps.darkwoods.zoneNames.zoneNames81") },
      { id: '3', game_id: '82', name: translate("maps.darkwoods.zoneNames.zoneNames82") },
      { id: '4', game_id: '83', name: translate("maps.darkwoods.zoneNames.zoneNames83") },
      { id: '5', game_id: '84', name: translate("maps.darkwoods.zoneNames.zoneNames84") },
      { id: '6', game_id: '85', name: translate("maps.darkwoods.zoneNames.zoneNames85") },
      { id: '7', game_id: '86', name: translate("maps.darkwoods.zoneNames.zoneNames86") },
      { id: '8', game_id: '87', name: translate("maps.darkwoods.zoneNames.zoneNames87") },
      { id: '9', game_id: '88', name: translate("maps.darkwoods.zoneNames.zoneNames88") },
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
      { id: 'E_2', pos_id: 93029, name: translate("maps.darkwoods.cipher.e2.name"), location: [895.4, 398.3], feature: translate("maps.darkwoods.cipher.e2.feature") },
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
      { game_id: '1', name: translate("maps.default.escapeDoor.mainEntrance"), location: [1214, 772], location_lock: [1214, 816] },
      { game_id: '2', name: translate("maps.default.escapeDoor.sideEntrance"), location: [50, 224], location_lock: [50, 180] },
    ];

    const dungeons = [[661, 134], [159.7, 952.1], [734.0, 966.8], [977.1, 355.9]];

    const rocketChairs = [
      { id: '1', location: [1078, 140] },
      { id: '2', location: [505, 235] },
      { id: '3', location: [857, 254] },
      { id: '4', location: [232, 310] },
      { id: '5', location: [1059, 449] },
      { id: '6', location: [582, 452] },
      { id: '7', location: [885, 569] },
      { id: '8', location: [140, 681] },
      { id: '9', location: [1062, 715] },
      { id: '10', location: [629, 735] },
      { id: '11', location: [385, 825] },
      { id: '12', location: [695, 1002] },
      { id: '13', location: [1050, 1062] },
      { id: '14', location: [484, 1132] },
    ];

    const rocketChairCombinations = {
      fixed: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'],
      sets: [
      ],
    };

    const rocketChairAll = rocketChairs.map((c) => c.id);

    const lockers = [
      { location: [1013, 206], model_name: 'dm65_scene_cabinet_01_5353_14' },
      { location: [512, 436], model_name: 'dm65_scene_cabinet_01_5354_16' },
      { location: [128, 656], model_name: 'dm65_scene_cabinet_01_5355_18' },
      { location: [128, 982], model_name: 'dm65_scene_cabinet_01_5356_20' },
      { location: [686, 1043], model_name: 'dm65_scene_cabinet_01_5357_22' },
      { location: [959, 549], model_name: 'dm65_scene_cabinet_01_5358_24' },
      { location: [307, 71], model_name: 'dm65_scene_cabinet_01_5359_26' },
      { location: [1029, 893], model_name: 'dm65_scene_cabinet_01_5360_28' },
      { location: [672, 261], model_name: 'dm65_scene_cabinet_01_5361_30' },
    ];

    const chests = [[305, 125], [1023, 223], [503, 574], [966, 882], [418, 57, 983]];

    const basements = {
      basement_1: {
        rocketChairs: [[887, -68, 453], [945, -68, 467], [907, -68, 526], [952, -68, 526]],
        chest: [[1007, -68, 490]],
      },
      basement_2: {
        rocketChairs: [[428, -66, 930], [357, -66, 943], [428, -66, 964], [359, -66, 988]],
        chest: [[393, -66, 1042]],
      },
    };

    const spawnPoints = {
      survivor: [
        { id: 's_1', location: [602, 266] },
        { id: 's_2', location: [237, 401] },
        { id: 's_3', location: [1018, 463] },
        { id: 's_4', location: [352, 805] },
        { id: 's_5', location: [1011, 241] },
        { id: 's_6', location: [863, 472] },
        { id: 's_7', location: [641, 626] },
        { id: 's_8', location: [472, 1075] },
        { id: 's_9', location: [473, 183] },
        { id: 's_10', location: [457, 620] },
        { id: 's_11', location: [793, 823] },
        { id: 's_12', location: [1090, 883] },
        { id: 's_13', location: [696, 272] },
        { id: 's_14', location: [257, 355] },
        { id: 's_15', location: [756, 580] },
        { id: 's_16', location: [967, 913] },
        { id: 's_17', location: [458, 419] },
        { id: 's_18', location: [312, 667] },
        { id: 's_19', location: [765, 1015] },
        { id: 's_20', location: [548, 1004] },
      ],
      hunter: [
        { id: 'h_1', location: [894, 974] },
        { id: 'h_2', location: [306, 211] },
        { id: 'h_3', location: [1030, 196] },
        { id: 'h_4', location: [295, 928] },
        { id: 'h_5', location: [997, 545] },
      ],
    };

    const spawnPointCombinations = [
      { survivor: ['s_1', 's_2', 's_3', 's_4'], hunter: 'h_1' },
      { survivor: ['s_5', 's_6', 's_7', 's_8'], hunter: 'h_2' },
      { survivor: ['s_9', 's_10', 's_11', 's_12'], hunter: 'h_3' },
      { survivor: ['s_13', 's_14', 's_15', 's_16'], hunter: 'h_4' },
      { survivor: ['s_17', 's_18', 's_19', 's_20'], hunter: 'h_5' },
    ];

    const fixedSpawns = {
      professor: { label: translate("maps.fixedSpawns.professor"), item: { icon: 'scale', points: [[612, 941], [518, 233]] } },
      photographer: {
        label: translate("maps.fixedSpawns.photographer"),
        item: {
          flag_orientation: true,
          icon: 'camera',
          points: [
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
        },
      },
      madEyes: {
        label: translate("maps.fixedSpawns.madEyes"),
        item: {
          flag_orientation: true,
          icon: 'console',
          rangeM: 21.11, rangeScreenM: { pc: [25.33, 14.25], ios: [30.40, 14.03] },
          points: [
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
        },
      },
      smileyFace: {
        label: translate("maps.fixedSpawns.smileyFace"),
        item: [
          {
            icon: 'windWings', points: [
              { p: [712, 403] },
              { p: [699, 348] },
              { p: [344, 719] },
              { p: [598, 1082] },
              { p: [1050, 616] },
              { p: [334, 244] },
              { p: [843, 979] },
              { p: [1121, 269] },
              { p: [999, 453] },
              { p: [902, 576] },
              { p: [292, 294] },
              { p: [111, 750] },
              { p: [1028, 1028] },
            ],
          },
          {
            icon: 'drill', points: [
              { p: [845, 984] },
              { p: [894, 945] },
              { p: [1117, 213] },
              { p: [409, 698] },
              { p: [653, 458] },
              { p: [665, 1033] },
              { p: [1040, 597] },
              { p: [373, 313] },
              { p: [1102, 181] },
              { p: [470, 1148] },
              { p: [1101, 731] },
              { p: [902, 520] },
              { p: [399, 817] },
              { p: [903, 232] },
            ],
          },
          {
            icon: 'propeller', points: [
              { p: [368, 312] },
              { p: [643, 1065] },
              { p: [906, 942] },
              { p: [1035, 503] },
              { p: [662, 387] },
              { p: [450, 725] },
              { p: [1084, 189] },
              { p: [423, 477] },
              { p: [969, 762] },
              { p: [348, 968] },
              { p: [1035, 392] },
            ],
          },
        ],
      },
    };

    return {
      mapId, mapName, mapNameEn,
      game_id, scaleRange, rotateWorldAxes,
      mapImage, mapSize, widthM, zonesInfo, zones,
      law_urls, ciphers, cipherCombinations, cipherAll, fixedHint, hints,
      escapeDoors, dungeons, rocketChairs, rocketChairCombinations, rocketChairAll, lockers, chests,
      basements, spawnPoints, spawnPointCombinations, fixedSpawns,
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
  })()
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
export const SPAWN_SURVIVOR_HUNTER_DISTANCE_MIN = 36;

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

export function getImageUrl(mapId) {
  return MAPS_DATA[mapId].mapImage
}
