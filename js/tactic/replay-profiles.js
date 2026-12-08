import { TAC_ITEM_TYPES } from '../data/items.js';
import { MAPS_DATA, rocketChairGroups, spawnPointGroups } from '../data/maps.js';
import { REPLAY_WORLD_TO_PIXEL } from '../data/replay-calibration.js';
import { TAC_ROLES } from '../data/roles.js';

// Pass plain data to the replay parser so it stays independent of the UI.
export const replayRoleIds = { survivor: {}, hunter: {} };
for (const [key, { camp, game_id }] of Object.entries(TAC_ROLES)) {
  if (Number.isSafeInteger(game_id) && replayRoleIds[camp]) replayRoleIds[camp][game_id] = key;
}

export const replayItemProfiles = Object.fromEntries(Object.entries(TAC_ITEM_TYPES)
  .flatMap(([key, { replay, linkMaxM }]) => replay ? [[key, { ...replay, linkMaxM }]] : []));

export function replayMapProfiles() {
  return MAPS_DATA.map(map => ({
    id: map.mapId, sceneId: map.game_id, scaleRange: map.scaleRange, rotateWorldAxes: map.rotateWorldAxes,
    size: map.mapSize, widthM: map.widthM, ciphers: map.ciphers, worldToPixel: REPLAY_WORLD_TO_PIXEL[map.mapId],
    combinations: map.cipherCombinations, doors: map.escapeDoors,
    chairGroups: rocketChairGroups(map), basements: Object.values(map.basements ?? {}),
    dungeons: map.dungeons, spawnGroups: spawnPointGroups(map),
  }));
}
