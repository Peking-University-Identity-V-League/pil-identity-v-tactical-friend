import { execFileSync } from 'node:child_process';
import { copyFile, lstat, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { versionClientAssets } from './client-assets.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const allowedExtensions = new Map([
  ['css', '.css'],
  ['js', '.js'],
  ['locales', '.json'],
  ['grid-data', '.png'],
]);

export async function prepareAssets(sourceRoot, commit, configRevision = 'local', { version = true } = {}) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('Expected a full source commit SHA');
  if (!/^(local|[a-f0-9]{40})$/.test(configRevision)) throw new Error('Invalid config revision');
  const source = resolve(sourceRoot);
  const output = join(projectRoot, 'dist');
  const applicationRoot = resolve(projectRoot, '..');
  if (source === projectRoot || source.startsWith(output + sep) || source === output
      || source !== applicationRoot && projectRoot.startsWith(source + sep)) {
    throw new Error('Source must be the application root or a separate checkout');
  }

  // Only this fixed generated directory is replaced, never an upstream path.
  await rm(output, { recursive: true, force: true });
  await mkdir(output, { recursive: true });
  let bytes = 0;
  let replayBytes = 0;
  let archiveReaderBytes = 0;
  let files = 0;
  const clientAssets = [];

  async function copyAsset(relativePath) {
    const sourcePath = join(source, relativePath);
    const info = await lstat(sourcePath);
    if (!info.isFile() || info.isSymbolicLink()) throw new Error('Non-regular asset: ' + relativePath);
    bytes += info.size;
    if (relativePath.startsWith('replay_reference' + sep)) replayBytes += info.size;
    // The archive reader is fetched only when a user selects a ZIP or RAR.
    if (relativePath.startsWith(join('js', 'vendor', 'libarchive') + sep)) archiveReaderBytes += info.size;
    files += 1;
    const budget = 10 * 1024 * 1024;
    if (bytes - replayBytes - archiveReaderBytes > budget || replayBytes > budget
        || archiveReaderBytes > 2 * 1024 * 1024 || files > 2000) throw new Error('Static asset budget exceeded');
    const target = join(output, relativePath);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(sourcePath, target);
    clientAssets.push(relativePath.split(sep).join('/'));
  }

  async function copyDirectory(relativePath, extensions, optional = false) {
    const folder = join(source, relativePath);
    let info;
    try {
      if (optional && dirname(relativePath) !== '.') {
        const parent = await lstat(dirname(folder));
        if (!parent.isDirectory() || parent.isSymbolicLink()) throw new Error('Invalid asset directory: ' + dirname(relativePath));
      }
      info = await lstat(folder);
    } catch (error) {
      if (optional && error.code === 'ENOENT') return;
      throw error;
    }
    if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Invalid asset directory: ' + relativePath);
    for (const entry of await readdir(folder, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const child = join(relativePath, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Symlink in assets: ' + child);
      if (entry.isDirectory()) await copyDirectory(child, extensions);
      else if (extensions.includes(extname(entry.name))) await copyAsset(child);
    }
  }

  await copyAsset('index.html');
  for (const [folder, extension] of allowedExtensions) await copyDirectory(folder, [extension]);
  await copyDirectory(join('assets', 'sites'), ['.webp', '.jpg', '.jpeg', '.png'], true);
  await copyDirectory(join('assets', 'home-thumb'), ['.webp'], true);
  await copyDirectory(join('assets', 'maps'), ['.webp'], true);
  await copyDirectory(join('assets', 'maps_bright'), ['.webp'], true);
  const replayDirectory = join(source, 'replay_reference');
  const replayInfo = await lstat(replayDirectory).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  if (replayInfo) {
    if (!replayInfo.isDirectory()) throw new Error('Invalid asset directory: replay_reference');
    const bundledReplays = (await readdir(replayDirectory)).filter(name => /^replay_\d{2}\.json$/.test(name)).sort();
    for (const name of bundledReplays) await copyAsset(join('replay_reference', name));
    if (!bundledReplays.length) {
      await copyDirectory('replay_reference', ['.json'], true);
    }
  }
  const htmlPath = join(output, 'index.html');
  let html = await readFile(htmlPath, 'utf8');
  if (!/<\/head\s*>/i.test(html)) throw new Error('Application HTML has no closing head');
  if (!/<\/body\s*>/i.test(html)) throw new Error('Application HTML has no closing body');
  // This deployment owns its tracker configuration; avoid duplicate pageviews
  // if the upstream application later adds the same tracker host.
  html = html.replace(/<script\b[^>]*\bsrc=["']https:\/\/umami\.pkuidv\.com\/script\.js["'][^>]*>\s*<\/script>/gi, '');
  const scripts = [
    '<script defer src="telemetry/privacy.js"></script>',
    '<script defer src="https://umami.pkuidv.com/script.js" data-website-id="d8c95849-978e-48d7-ba4d-7a783397609b" data-domains="pkuidv.com" data-tag="tactical-friend" data-exclude-search="true" data-exclude-hash="true" data-do-not-track="true" data-before-send="pkuidvTelemetryBeforeSend"></script>',
    '<script type="module" src="telemetry/client.js"></script>',
  ].join('\n');
  await mkdir(join(output, 'telemetry'), { recursive: true });
  for (const name of ['privacy.js', 'client.js', 'summary.js', 'maps.js']) {
    await copyFile(join(projectRoot, 'telemetry', name), join(output, 'telemetry', name));
    files += 1;
    clientAssets.push('telemetry/' + name);
  }
  // 统计脚本必须排在应用入口之后：第三方脚本是 defer，而 defer 与 module 脚本共用
  // 按文档顺序执行的队列——放在 head 里一旦 umami 请求挂起（如 iPadOS 内容拦截/网络异常），
  // 会阻塞 bootstrap.js，页面只剩静态骨架（标题、三张入口卡，地图按钮与文案都不出来）。
  html = html.replace(/<\/body\s*>/i, scripts + '\n</body>');
  // Safari / iPadOS < 16.4 不支持 import map：hash 构建里模块的相对导入会 404，
  // 页面只剩静态骨架（文案为空、地图按钮不出现）。这类内核回退到未 hash 的 js/ 完整模块树。
  const fallback = [
    '<script>',
    '(function () {',
    '  var supports = !!(window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports("importmap"));',
    '  if (supports) return;',
    '  var meta = document.querySelector(\'meta[name="pil-client-revision"]\');',
    '  var s = document.createElement("script");',
    '  s.type = "module";',
    '  s.setAttribute("src", "./js/bootstrap.js" + (meta ? "?v=" + meta.content : ""));',
    '  document.body.appendChild(s);',
    '})();',
    '</script>',
  ].join('\n');
  html = html.replace(/<\/body\s*>/i, fallback + '\n</body>');
  await writeFile(htmlPath, version ? versionClientAssets(html, clientAssets, commit) : html);
  await writeFile(join(output, '__release.json'), JSON.stringify({
    source_commit: commit,
    config_revision: configRevision,
  }) + '\n');
  return { files: files + 1, bytes, commit };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const source = resolve(process.argv[2] || join(projectRoot, '..'));
  const commit = execFileSync('git', ['-C', source, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  const result = await prepareAssets(source, commit, process.env.DEPLOY_CONFIG_REVISION || 'local');
  console.log('Prepared ' + result.files + ' static files from ' + commit);
}
