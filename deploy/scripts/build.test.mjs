import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const buildScript = new URL('./build.mjs', import.meta.url);

test('an explicit application checkout is packaged without running or resetting upstream code', async () => {
  const source = await mkdtemp(join(tmpdir(), 'tactical-build-'));
  try {
    for (const directory of ['css', 'js', 'locales', 'grid-data']) await mkdir(join(source, directory));
    await writeFile(join(source, 'index.html'), '<html><head></head><body>committed</body></html>');
    await writeFile(join(source, 'css/style.css'), 'body {}');
    await writeFile(join(source, 'js/main.js'), 'export {};');
    await writeFile(join(source, 'locales/zh-CN.json'), '{}');
    await mkdir(join(source, 'replay_reference', '01'), { recursive: true });
    const replayBytes = Buffer.from([0x80, 0x04, 0xff]);
    await writeFile(join(source, 'replay_reference', '01', 'game_info.json'), replayBytes);
    const demo = Buffer.from('{"version":1}');
    await writeFile(join(source, 'replay_reference', 'replay_01.json'), demo);
    await writeFile(join(source, 'replay_reference', 'replay_08.json'), demo);
    await writeFile(join(source, 'package.json'), '{"scripts":{"build":"exit 99","postinstall":"exit 99"}}');
    const git = (...args) => execFileSync('git', ['-C', source, ...args], { encoding: 'utf8' }).trim();
    git('init', '-b', 'fixture');
    git('add', '.');
    git('-c', 'user.name=Build test', '-c', 'user.email=build-test@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-m', 'fixture');
    const head = git('rev-parse', 'HEAD');
    await writeFile(join(source, 'index.html'), '<html><head></head><body>local edit</body></html>');
    const result = execFileSync(process.execPath, [fileURLToPath(buildScript), source], {
      encoding: 'utf8',
      env: { ...process.env, DEPLOY_CONFIG_REVISION: 'b'.repeat(40) },
    });
    assert.match(result, /Prepared .* static files/);
    assert.equal(git('rev-parse', 'HEAD'), head);
    const html = await readFile(new URL('../dist/index.html', import.meta.url), 'utf8');
    assert.match(html, /local edit/);
    const release = JSON.parse(await readFile(new URL('../dist/__release.json', import.meta.url), 'utf8'));
    assert.equal(release.source_commit, head);
    assert.equal(release.config_revision, 'b'.repeat(40));
    for (const number of ['01', '08']) {
      const example = new URL(`../dist/replay_reference/replay_${number}.json`, import.meta.url);
      assert.deepEqual(await readFile(example), demo);
      assert.deepEqual(gunzipSync(await readFile(new URL(example.href + '.gz'))), demo);
    }
    await assert.rejects(readFile(new URL('../dist/replay_reference/01/game_info.json', import.meta.url)), { code: 'ENOENT' });
  } finally {
    await rm(source, { recursive: true, force: true });
  }
});
