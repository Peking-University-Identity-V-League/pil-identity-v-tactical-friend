import { readFile, readdir, writeFile } from 'node:fs/promises';
import { parseReplay } from '../js/tactic/replay-data.js';

const source = new URL('../replay_reference/01/', import.meta.url);
const output = new URL('../replay_reference/replay_01.json', import.meta.url);

// The generated replay uses stable IDs. Display names are resolved in the browser.
const warn = console.warn;
let profiles;
try {
  console.warn = (message, ...args) => {
    if (typeof message !== 'string' || !message.startsWith('Missing translation: ')) warn(message, ...args);
  };
  profiles = await import('../js/tactic/replay-profiles.js');
} finally {
  console.warn = warn;
}

const names = (await readdir(source)).filter(name => /^(game_info|total_info|battle_frames_snapshot_\d+)\.json$/.test(name));
const files = await Promise.all(names.map(async name => new File(
  [await readFile(new URL(name, source))], name.replace(/\.json$/, '.txt')
)));
const replay = await parseReplay(files, profiles.replayMapProfiles(), {
  roleIds: profiles.replayRoleIds, itemProfiles: profiles.replayItemProfiles,
});
replay.ciphers.forEach(cipher => { delete cipher.name; });
replay.doors.forEach(door => { delete door.name; });
await writeFile(output, JSON.stringify(replay));
