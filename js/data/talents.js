import { translate, getActiveLocale } from '../core/i18n.js';
import { TAC_SURVIVOR_ROLES } from './survivor.js';
import { TAC_HUNTER_ROLES } from './hunter.js';


// 恐惧半径的修正标签：角色名（可选形态名）+ 由倍率推导的百分比，避免把加成值写死在语言键里
const fearLabel = (roleName, formName, mult) => {
  const name = [roleName, formName].filter(Boolean).join(getActiveLocale() === 'zh-CN' ? '' : ' ');
  return translate("talent.survivor.fearRadius.range.mode.fmt", {
    name, value: `${mult > 1 ? '+' : ''}${Math.round((mult - 1) * 100)}%` });
};

// 恐惧半径修正：数据源在角色条目下（survivor.js / hunter.js 的 fearRadius 字段），此处派生
const FEAR_MODS = {
  hunter: [['hunter', translate("characters.camps.hunter"), 1]],
  survivor: [['survivor', translate("characters.camps.survivor"), 1]],
};
Object.entries(TAC_HUNTER_ROLES).forEach(([, r]) => {
  ((r.fearRadius || {}).forms || []).forEach((f) => {
    FEAR_MODS.hunter.push([f.key, fearLabel(r.name, f.name, f.mult), f.mult]);
  });
});
Object.entries(TAC_SURVIVOR_ROLES).forEach(([roleKey, r]) => {
  const fr = r.fearRadius || {};
  if (fr.mult) FEAR_MODS.survivor.push([roleKey, fearLabel(r.name, null, fr.mult), fr.mult]);
});

// 分支按上、右、下、左排列。每支依次是四个主节点、两个分叉节点和各自的叶节点。
export const TALENT_TREE_BRANCH = {
  survivor: [
    ['herdBehavior', 'boldGambit', 'webersLaw', 'flywheelEffect', 'survivorsInstinct', 'mutualSupport',
      'defenseMechanism', 'healing', 'symbioticEffect', 'attachmentEffect'],
    ['curiosity', 'sticker', 'escape', 'borrowedTime', 'distraction', 'telepathy',
      'touchEffect', 'snooze', 'companionEffect', 'audienceEffect'],
    ['birdcageEffect', 'saviorComplex', 'herdMentality', 'tideTurner', 'catharsisEffect', 'sneak',
      'emergencyReserves', 'empathy', 'shelter', 'doctor'],
    ['riskyMove', 'horseflyEffect', 'muscleMemory', 'kneeJerkReflex', 'exitPath', 'wellEarned',
      'brewingEffect', 'sensoryAdaptation', 'willToSurvive', 'greatPower'],
  ],
  hunter: [
    ['deteriorate', 'wither', 'destructiveness', 'confinedSpace', 'panic', 'obsession',
      'berserk', 'rage', 'mischievous', 'famine'],
    ['constrain', 'huntersInstinct', 'hospitable', 'trumpCard', 'announcement', 'desperateFight',
      'impact', 'wantedOrder', 'addiction', 'nostalgic'],
    ['inertia', 'mock', 'carnival', 'detention', 'overwhelm', 'tippingPoint',
      'impulsive', 'skittish', 'giantClaw', 'sadist'],
    ['deerHunt', 'tolerance', 'afterEffects', 'insolence', 'controlFreak', 'exhibitionist',
      'claustrophobia', 'lingeringMight', 'streetSweeper', 'hunt'],
  ],
};

// 角色人格（天赋）注册表：求生者 40 人格 + 恐惧半径，监管者 40 人格 + 耳鸣。
// 仅部分人格外加 ranges（有明确距离参数、需要在地图上画圈的）；其余只有名称和图标。
export const TAC_TALENT_TYPES = {
  fearRadius: {
    name: translate("talent.survivor.fearRadius"),
    camp: 'survivor',
    ranges: {
      key: 'showItem',
      fearMods: FEAR_MODS,
      options: [
        { size_m: 32.07, label: translate("talent.survivor.fearRadius") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/bf/5uwoh832o6c0dv3jc6zm00rymjlegwj.png',
  },
  flywheelEffect: {
    game_id: 8,
    name: translate("talent.survivor.flywheelEffect"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/0/07/r5uy2z33ro1xgmw8qpp847h4bfvf8ld.png',
  },
  borrowedTime: {
    game_id: 16,
    name: translate("talent.survivor.borrowedTime"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', mult: 1.5, duration: 5, extra: { talent: 'escape', level: 3, mult: 1.05 } } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/6/68/gx58i6eswtgskl5cakxhqw02swm03lf.png',
  },
  tideTurner: {
    game_id: 24,
    name: translate("talent.survivor.tideTurner"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/4e/e2lx1u4qj5kdraxrg7xq5u1scdnmr05.png',
  },
  kneeJerkReflex: {
    game_id: 32,
    name: translate("talent.survivor.kneeJerkReflex"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', mult: 1.5, duration: 3 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/f4/t46ea9jy8unps4j5ewba5mfeefg4qfi.png',
  },
  herdBehavior: {
    game_id: 1,
    name: translate("talent.survivor.herdBehavior"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/24/dv1pstoj7a8ftqf9l3jazt1cpe4sxwo.png',
  },
  mutualSupport: {
    game_id: 2,
    name: translate("talent.survivor.mutualSupport"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.04, 1.08] } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/c/c9/rmy1slhai2al2sy8ksj5u4kuwwm3qzl.png',
  },
  boldGambit: {
    game_id: 3,
    name: translate("talent.survivor.boldGambit"),
    camp: 'survivor',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 15, label: translate("talent.survivor.boldGambit") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/21/m75mep3g3geppbh0wiz8yj84wrhp188.png',
  },
  survivorsInstinct: {
    game_id: 4,
    name: translate("talent.survivor.survivorsInstinct"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/6/60/pgwz9lgd9okg9hwlk7kyszsa3ov1ipf.png',
  },
  webersLaw: {
    game_id: 5,
    name: translate("talent.survivor.webersLaw"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.1, 1.15, 1.2], duration: 3.5 } },
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 18, label: translate("talent.survivor.webersLaw") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/28/4opnhwv5mnc78m81u6ulz3t2b50yhxj.png',
  },
  defenseMechanism: {
    game_id: 6,
    name: translate("talent.survivor.defenseMechanism"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/5/5e/7jhjavu711fk9djq55jmdqi0h0kw1dp.png',
  },
  healing: {
    game_id: 7,
    name: translate("talent.survivor.healing"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/77/s8yi0a8lbv2e4z6dqtd5ue48educk3j.png',
  },
  symbioticEffect: {
    game_id: 33,
    name: translate("talent.survivor.symbioticEffect"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.06, 1.1] } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/74/0m43fe23ldq8wcysaps2zfr95azenr9.png',
  },
  attachmentEffect: {
    game_id: 38,
    name: translate("talent.survivor.attachmentEffect"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/2a/0sjfxsryqw4hmowjjp3mcd4njul5ebz.png',
  },
  curiosity: {
    game_id: 9,
    name: translate("talent.survivor.curiosity"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/7d/d9yabn07l8xw9b39jxh4irdd3e0xpab.png',
  },
  telepathy: {
    game_id: 10,
    name: translate("talent.survivor.telepathy"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/c/c9/dwh4kzntz3yue7f9vl6hmtxvco0qkex.png',
  },
  sticker: {
    game_id: 11,
    name: translate("talent.survivor.sticker"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.3, 1.6, 1.9], states: ['crawl'] } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/1a/euabjre12e35zh5swiu6nq4uvt09hju.png',
  },
  distraction: {
    game_id: 12,
    name: translate("talent.survivor.distraction"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/5/58/9x51kk4kqoulersg9xj4dgc6fdc8ohu.png',
  },
  escape: {
    game_id: 13,
    name: translate("talent.survivor.escape"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.03, 1.04, 1.05] } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/3/37/igwh7ij28q3yk6tlngcs751de8mpw19.png',
  },
  touchEffect: {
    game_id: 14,
    name: translate("talent.survivor.touchEffect"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.16, 1.28, 1.4], duration: 1.5 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/70/rmz22ggguvl6e6c2aepnoqmg5mtebec.png',
  },
  snooze: {
    game_id: 15,
    name: translate("talent.survivor.snooze"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/44/1fhksp7e63hwevsuylfgw0fn214k77h.png',
  },
  companionEffect: {
    game_id: 34,
    name: translate("talent.survivor.companionEffect"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', mult: 1.28, duration: 2 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/20/jc5doviawspochewch8rr9akvg3wwix.png',
  },
  audienceEffect: {
    game_id: 37,
    name: translate("talent.survivor.audienceEffect"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/15/8hrlz9y5ggtx1ier7pvo8mtqagcgl21.png',
  },
  birdcageEffect: {
    game_id: 17,
    name: translate("talent.survivor.birdcageEffect"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', mult: 1.1 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/24/i9bzd7ppjda0sizs3nqn20fypj7qszj.png',
  },
  catharsisEffect: {
    game_id: 18,
    name: translate("talent.survivor.catharsisEffect"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/7c/0ee12g31568k9jnpuae6iqqrllypxvx.png',
  },
  saviorComplex: {
    game_id: 19,
    name: translate("talent.survivor.saviorComplex"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.05, 1.1, 1.15], duration: 3 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/70/8im2x0e1imdiwl8a6jyki2rn3864u0p.png',
  },
  sneak: {
    game_id: 20,
    name: translate("talent.survivor.sneak"),
    camp: 'survivor',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 22, label: translate("talent.survivor.sneak") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/13/o8d12vi02km7ozis0f2io312tsynodg.png',
  },
  herdMentality: {
    game_id: 21,
    name: translate("talent.survivor.herdMentality"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', levels: [1.04, 1.06, 1.08] } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/ba/ekoulk3p7v7y5si2b6gv6r3787r8tte.png',
  },
  shelter: {
    game_id: 22,
    name: translate("talent.survivor.shelter"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/e/e4/t778llk2l362rgl78vvm4yf9vwlw0dt.png',
  },
  doctor: {
    game_id: 23,
    name: translate("talent.survivor.doctor"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/0/05/jpcfy1y5m5m83zvex6xmx6hiqzpuuqs.png',
  },
  emergencyReserves: {
    game_id: 35,
    name: translate("talent.survivor.emergencyReserves"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/f6/o8ixpxb56avrj5e2tzdyps58h8rfa7i.png',
  },
  empathy: {
    game_id: 39,
    name: translate("talent.survivor.empathy"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', mult: 1.14, duration: 12 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/24/4qxlekrswz8d3q71c7u27oozq8jpfap.png',
  },
  riskyMove: {
    game_id: 25,
    name: translate("talent.survivor.riskyMove"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/be/qehxdreh3fqv4umqmpzpdlu9meemt5v.png',
  },
  exitPath: {
    game_id: 26,
    name: translate("talent.survivor.exitPath"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/6/60/31wfzv6n1o3kimapa7znelpbr77x1j2.png',
  },
  horseflyEffect: {
    game_id: 27,
    name: translate("talent.survivor.horseflyEffect"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/2/22/cph15mne5npfmpjlk2jnuvavkcumkz9.png',
  },
  wellEarned: {
    game_id: 28,
    name: translate("talent.survivor.wellEarned"),
    camp: 'survivor',
    buff: { speedBuff: { aim: 'survivor', mult: 1.25, duration: 4 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/47/py190238ic3zzek7g6n80r763y78g9w.png',
  },
  muscleMemory: {
    game_id: 29,
    name: translate("talent.survivor.muscleMemory"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/fb/d1gczjs1y6vrfu91ucp3j39dhwrz7sv.png',
  },
  willToSurvive: {
    game_id: 30,
    name: translate("talent.survivor.willToSurvive"),
    camp: 'survivor',
    buff: {
      struggleBuff: { aim: 'survivor', levels: [0.10, 0.15, 0.20] },
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/8/88/snv592i47bdhovtzf7zt9hvhwkne1bb.png',
  },
  greatPower: {
    game_id: 31,
    name: translate("talent.survivor.greatPower"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/5/5a/s85wuu40ecakigjpg34lc7rr5vjb1zh.png',
  },
  brewingEffect: {
    game_id: 36,
    name: translate("talent.survivor.brewingEffect"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/b2/dv4t2bxv0czqpk4p2vy3oaleio39q9k.png',
  },
  sensoryAdaptation: {
    game_id: 40,
    name: translate("talent.survivor.sensoryAdaptation"),
    camp: 'survivor',
    icon: 'https://patchwiki.biligame.com/images/dwrg/6/63/2qh5ksenki8yfppw7vh7lox0alip6f7.png',
  },

  tinnitus: {
    name: translate("talent.hunter.tinnitus"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 36, label: translate("talent.hunter.tinnitus") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/f5/2546goc080xvxx8kde4sk2h1vry3k4n.png',
  },
  confinedSpace: {
    game_id: 8,
    name: translate("talent.hunter.confinedSpace"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/c/c3/atrblqorip0svkcp4yzgoyotad1bgfg.png',
  },
  trumpCard: {
    game_id: 16,
    name: translate("talent.hunter.trumpCard"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/bd/4aby06f4kbl87b14cihk5o3y1k61e8l.png',
  },
  detention: {
    game_id: 24,
    name: translate("talent.hunter.detention"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/4b/rc4qgklip5wbuvipeihrh09n2agdg8g.png',
  },
  insolence: {
    game_id: 32,
    name: translate("talent.hunter.insolence"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/c/c3/ccavmjxuv1fbb6c1k518fm704ryjnud.png',
  },
  deteriorate: {
    game_id: 1,
    name: translate("talent.hunter.deteriorate"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/a/ab/tgy9teeck5fbb45l4rqhfeuzefgme4h.png',
  },
  obsession: {
    game_id: 2,
    name: translate("talent.hunter.obsession"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', mult: 1.05, duration: 15 } },
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 16, label: translate("talent.hunter.obsession") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/6/6b/ra1r6rk9depicpmew855rzug25sy8ut.png',
  },
  wither: {
    game_id: 3,
    name: translate("talent.hunter.wither"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 10, label: translate("talent.hunter.wither") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/48/9edy2j55gu74hyrt4jqx4cxkunwyray.png',
  },
  panic: {
    game_id: 4,
    name: translate("talent.hunter.panic"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/16/n8w0iumzvkcvcob29ar1rubll0l555k.png',
  },
  destructiveness: {
    game_id: 5,
    name: translate("talent.hunter.destructiveness"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/e/ea/jia1hytcsgf2x224vpould5xxb1txxs.png',
  },
  berserk: {
    game_id: 6,
    name: translate("talent.hunter.berserk"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/4e/2lii838vqevzhtadrgyvszn86pi8duq.png',
  },
  rage: {
    game_id: 7,
    name: translate("talent.hunter.rage"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/ff/49uul2z4qsq3rkzkwmp0ebqrkoyh1yk.png',
  },
  mischievous: {
    game_id: 33,
    name: translate("talent.hunter.mischievous"),
    camp: 'hunter',
    buff: { pickupBuff: { aim: 'hunter', levels: [0.20] } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/8/8b/3nhtqryf6cqg7z97yoofqtvx2mfxyb9.png',
  },
  famine: {
    game_id: 38,
    name: translate("talent.hunter.famine"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 16, label: translate("talent.hunter.famine") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/4/45/73txs9wv78r9rrh0ghil23wf6tx4c3s.png',
  },
  constrain: {
    game_id: 9,
    name: translate("talent.hunter.constrain"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/a/a0/9bmrx3cx4wlc3t1sj9nfjv5hai6lvbd.png',
  },
  desperateFight: {
    game_id: 10,
    name: translate("talent.hunter.desperateFight"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/e/ed/d4h8n5a5oek1lwcxbsb5ot4og0l7rev.png',
  },
  huntersInstinct: {
    game_id: 11,
    name: translate("talent.hunter.huntersInstinct"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', levels: [1.01, 1.015, 1.02], carry: true } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/c/cf/mxddmljuqj7yoox43lzqaep65vqzlrk.png',
  },
  announcement: {
    game_id: 12,
    name: translate("talent.hunter.announcement"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/5/5e/5nttaz2s5owdqf8vczmuzuskdzz16xy.png',
  },
  hospitable: {
    game_id: 13,
    name: translate("talent.hunter.hospitable"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', levels: [1.04, 1.06, 1.08], carry: true } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/bd/0g5ffo2nl64onqsdlb6b362iq4hxbhl.png',
  },
  impact: {
    game_id: 14,
    name: translate("talent.hunter.impact"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/a/ad/8ea9e6vugcfryv3zygj9bspjgqhj76j.png',
  },
  wantedOrder: {
    game_id: 15,
    name: translate("talent.hunter.wantedOrder"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', levels: [0.98, 0.99, 1], carry: true } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/8/8b/osr474mxzxdslgkv7liwbjwdqy4ihhy.png',
  },
  addiction: {
    game_id: 36,
    name: translate("talent.hunter.addiction"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 20, label: translate("talent.hunter.addiction") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/e/eb/flp1movyr3427678u7a854cde31icqk.png',
  },
  nostalgic: {
    game_id: 40,
    name: translate("talent.hunter.nostalgic"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', mult: 1.1, duration: 14 } },
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 32, label: translate("talent.hunter.nostalgic") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/e/ef/80q87s7z71ecm5yhz07bd9lo3hs1g8c.png',
  },
  inertia: {
    game_id: 17,
    name: translate("talent.hunter.inertia"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/14/rc8ztb8bbgeu6n8aa4519l73qe91fi2.png',
  },
  overwhelm: {
    game_id: 18,
    name: translate("talent.hunter.overwhelm"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/c/c0/nophz0m8ecvw970mtahqh0tsidc83zn.png',
  },
  mock: {
    game_id: 19,
    name: translate("talent.hunter.mock"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', levels: [1.03, 1.04, 1.05], carry: true } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/1e/oqjjx3ekhbhq6cm9e4kbcls4ve6khia.png',
  },
  tippingPoint: {
    game_id: 20,
    name: translate("talent.hunter.tippingPoint"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/be/i486ka9oqo1gxinmm9paucpb3ekw7ao.png',
  },
  carnival: {
    game_id: 21,
    name: translate("talent.hunter.carnival"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', levels: [1.03, 1.04, 1.05], duration: 120, carry: true } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/6/66/g9owt5pcnj58so0xowzz1feawcumbw7.png',
  },
  giantClaw: {
    game_id: 22,
    name: translate("talent.hunter.giantClaw"),
    camp: 'hunter',
    buff: {
      struggleBuff: { aim: 'survivor', levels: [-0.05, -0.10, -0.15] },
      dropBuff: { aim: 'survivor', levels: [18, 12, 6] },
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/9/94/d30ye1pn1adf2s1n5oxkepdm4yda3rf.png',
  },
  sadist: {
    game_id: 23,
    name: translate("talent.hunter.sadist"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/8/84/izx6cpgsoxaxpdhw5vivm9dnh63ia9n.png',
  },
  impulsive: {
    game_id: 35,
    name: translate("talent.hunter.impulsive"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/3/36/7s5zwko6w8o5dofzihh1icuwd6unab6.png',
  },
  skittish: {
    game_id: 39,
    name: translate("talent.hunter.skittish"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 12, label: translate("talent.hunter.skittish") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/0/0c/dmvkzw1a11nxskx0hhoq6bnfslsvw9c.png',
  },
  deerHunt: {
    game_id: 25,
    name: translate("talent.hunter.deerHunt"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: 18, label: translate("talent.hunter.deerHunt") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/b7/d9ojgfgmihbwmaw6vkmbg96it0s2eb3.png',
  },
  controlFreak: {
    game_id: 26,
    name: translate("talent.hunter.controlFreak"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', mult: 1.1, duration: 3, carry: true } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/a/ae/mz8qmlayh9764yyx92v107r8zu3xxnn.png',
  },
  tolerance: {
    game_id: 27,
    name: translate("talent.hunter.tolerance"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/f6/3s0kqad251ndm3d16jpaeyc7xduonmh.png',
  },
  exhibitionist: {
    game_id: 28,
    name: translate("talent.hunter.exhibitionist"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/f/f4/09t1qnokqpghr980vng318gc2mbnew2.png',
  },
  afterEffects: {
    game_id: 29,
    name: translate("talent.hunter.afterEffects"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/1/11/rld1fyyj38hib7l68b5h4h5zyuiaj9b.png',
  },
  streetSweeper: {
    game_id: 30,
    name: translate("talent.hunter.streetSweeper"),
    camp: 'hunter',
    ranges: {
      key: 'showItem',
      options: [
        { size_m: [30, 45, 60], label: translate("talent.hunter.streetSweeper") },
      ],
    },
    icon: 'https://patchwiki.biligame.com/images/dwrg/b/bd/re4lu3k5iknzh748yg85tcdvla2b0t2.png',
  },
  hunt: {
    game_id: 31,
    name: translate("talent.hunter.hunt"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', mult: 1.1 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/3/3b/9vr6n98dn8ncs3ey2a2j7r0pre662qz.png',
  },
  claustrophobia: {
    game_id: 34,
    name: translate("talent.hunter.claustrophobia"),
    camp: 'hunter',
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/7f/0r543j4h6te5jkei0gkpq1u9bug339h.png',
  },
  lingeringMight: {
    game_id: 37,
    name: translate("talent.hunter.lingeringMight"),
    camp: 'hunter',
    buff: { speedBuff: { aim: 'hunter', mult: 1.1, duration: 50 } },
    icon: 'https://patchwiki.biligame.com/images/dwrg/7/78/i25vjq0xfa5na6isxe4nvlkqd97za7u.png',
  },
};

// 各阵营人格道具键清单：roles.js 的 items 直接引用，新增人格只需改本文件
export const TAC_TALENT_KEYS = {
  survivor: [
    'fearRadius',
    'flywheelEffect',
    'borrowedTime',
    'tideTurner',
    'kneeJerkReflex',
    'herdBehavior',
    'mutualSupport',
    'boldGambit',
    'survivorsInstinct',
    'webersLaw',
    'defenseMechanism',
    'healing',
    'symbioticEffect',
    'attachmentEffect',
    'curiosity',
    'telepathy',
    'sticker',
    'distraction',
    'escape',
    'touchEffect',
    'snooze',
    'companionEffect',
    'audienceEffect',
    'birdcageEffect',
    'catharsisEffect',
    'saviorComplex',
    'sneak',
    'herdMentality',
    'shelter',
    'doctor',
    'emergencyReserves',
    'empathy',
    'riskyMove',
    'exitPath', 
    'horseflyEffect',
    'wellEarned',
    'muscleMemory',
    'willToSurvive',
    'greatPower',
    'brewingEffect',
    'sensoryAdaptation'
  ],
  hunter: [
    'tinnitus',
    'confinedSpace',
    'trumpCard',
    'detention',
    'insolence',
    'deteriorate',
    'obsession',
    'wither',
    'panic',
    'destructiveness',
    'berserk',
    'rage',
    'mischievous',
    'famine',
    'constrain',
    'desperateFight',
    'huntersInstinct',
    'announcement',
    'hospitable',
    'impact',
    'wantedOrder',
    'addiction',
    'nostalgic',
    'inertia',
    'overwhelm',
    'mock',
    'tippingPoint',
    'carnival',
    'giantClaw',
    'sadist',
    'impulsive',
    'skittish',
    'deerHunt',
    'controlFreak',
    'tolerance',
    'exhibitionist',
    'afterEffects',
    'streetSweeper',
    'hunt',
    'claustrophobia',
    'lingeringMight'
  ],
};
