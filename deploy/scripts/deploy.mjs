import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { get, request as httpsRequest } from 'node:https';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
export function requireMapWasmPolicy(value) {
  // Browsers intersect multiple CSP headers; Node joins them with commas.
  // A second policy could still block WASM, so require a single policy.
  const policy = String(value || '');
  const script = policy.split(';').map(s => s.trim().split(/\s+/)).find(p => p[0] === 'script-src') || [];
  if (policy.includes(',') || !script.includes("'wasm-unsafe-eval'") || script.includes("'unsafe-eval'")) {
    throw new Error('Install the generated 3D Nginx CSP before publishing Recast maps. The current site must permit WASM without general JavaScript eval.');
  }
}
function verifyMapWasmPolicy(host, prefix) {
  return new Promise((resolve, reject) => {
    const req = httpsRequest({ hostname: host, servername: 'pkuidv.com', method: 'HEAD', path: prefix + '/3d/h55_deadforest_sp.html', headers: { Host: 'pkuidv.com' }, signal: AbortSignal.timeout(15000) }, response => {
      response.resume();
      try {
        if (response.statusCode !== 200) throw new Error('Cannot verify the current 3D CSP before publishing Recast maps.');
        requireMapWasmPolicy(response.headers['content-security-policy']);
        resolve();
      } catch (error) { reject(error); }
    });
    req.on('error', () => reject(new Error('Cannot verify the current 3D CSP before publishing Recast maps.')));
    req.end();
  });
}
export function describeRelease(metadata, expectedCommit) {
  if (sha(metadata.source_commit) && sha(metadata.config_revision) && !metadata.homepage_commit) {
    if (expectedCommit && (!sha(expectedCommit) || metadata.source_commit !== expectedCommit || metadata.config_revision !== expectedCommit)) {
      throw new Error('Static release does not match this workflow commit.');
    }
    return { component: 'tactical', release: 'tactical-' + metadata.source_commit + '-' + metadata.config_revision, paths: ['/tactical-friend/__release.json', '/zhanshuyanlian/__release.json'] };
  }
  throw new Error('Static release metadata is invalid.');
}

function remoteMetadata(host, path) {
  return new Promise((resolve, reject) => {
    const request = get({ hostname: host, servername: 'pkuidv.com', path, headers: { Host: 'pkuidv.com' }, signal: AbortSignal.timeout(15000) }, response => {
      if (response.statusCode !== 200) { response.resume(); reject(new Error('Unexpected release response.')); return; }
      let size = 0;
      const chunks = [];
      response.on('data', chunk => {
        size += chunk.length;
        if (size > 65536) request.destroy(new Error('Release response is too large.'));
        else chunks.push(chunk);
      });
      response.on('end', () => {
        try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
        catch { reject(new Error('Invalid release response.')); }
      });
      response.on('error', reject);
    });
    request.on('error', reject);
  });
}

function verifyReceiverVersion(host, headers) {
  return new Promise((resolve, reject) => {
    const request = httpsRequest({
      hostname: host,
      servername: 'pkuidv.com',
      path: '/_deploy/tactical',
      method: 'POST',
      signal: AbortSignal.timeout(15000),
      headers: { ...headers, 'Content-Length': 0 },
    }, response => {
      response.resume();
      if (response.statusCode === 200) resolve();
      else if ([409, 413].includes(response.statusCode)) {
        reject(new Error('CST receiver differs from this checkout or lacks the version check. Install deploy/server/receive.py and deploy/server/deploy_server.py from this checkout and restart pkuidv-deploy before publishing.'));
      } else reject(new Error('CST receiver version check failed (HTTP ' + response.statusCode + ').'));
    });
    request.on('error', () => reject(new Error('CST receiver version check failed (network error).')));
    request.end();
  });
}

export async function deploy() {
  const metadata = JSON.parse(await readFile('dist/__release.json', 'utf8'));
  const expected = describeRelease(metadata, process.env.GITHUB_SHA);
  const { CST_HOST: host, CST_DEPLOY_TOKEN: token, ...environment } = process.env;
  if (!/^[a-z0-9][a-z0-9.-]*$/i.test(host || '') || !/^[A-Za-z0-9_-]{40,128}$/.test(token || '')) {
    throw new Error('CST deployment credentials are missing or invalid.');
  }
  const receiver = await readFile(new URL('../server/receive.py', import.meta.url));
  const headers = {
    Host: 'pkuidv.com',
    Authorization: 'Bearer ' + token,
    'X-PIL-Receiver-SHA256': createHash('sha256').update(receiver).digest('hex'),
  };
  await verifyReceiverVersion(host, headers);
  const mapSource = JSON.parse(await readFile(new URL('../../maps-3d/__release.json', import.meta.url), 'utf8'));
  // A static-release upload cannot change Nginx. Refuse activation while the
  // existing map policy would block the new engine, preserving the live release.
  if (mapSource.recast_routing === 1 || String(mapSource.routing_engine || '').startsWith('recast-')) await Promise.all(['/tactical-friend', '/zhanshuyanlian'].map(prefix => verifyMapWasmPolicy(host, prefix)));
  const temporary = await mkdtemp(join(tmpdir(), 'pil-cst-deploy-'));
  try {
    const archivePath = join(temporary, 'release.tar.gz');
    const tar = spawnSync('tar', ['-czf', archivePath, '-C', 'dist', '.'], { timeout: 180000, env: environment, encoding: 'utf8' });
    if (tar.error || tar.status !== 0) throw new Error('Static release packaging failed.');
    const archiveSize = (await stat(archivePath)).size;
    if (archiveSize > 700 * 1024 * 1024) throw new Error('Static release is too large.');
    let receipt;
    // 单次上传；HTTP 错误状态码记入 error.httpStatus（状态码不含凭据，可安全输出）
    const uploadOnce = () => new Promise((resolve, reject) => {
      const request = httpsRequest({ hostname: host, servername: 'pkuidv.com', path: '/_deploy/' + expected.component, method: 'POST', signal: AbortSignal.timeout(600000), headers: { ...headers, 'Content-Type': 'application/gzip', 'Content-Length': archiveSize } }, response => {
        let size = 0;
        const chunks = [];
        response.on('data', chunk => { size += chunk.length; if (size > 65536) request.destroy(); else chunks.push(chunk); });
        response.on('error', reject);
        response.on('end', () => {
          let result = null;
          try { result = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { /* 非 JSON 响应当作 HTTP 错误处理 */ }
          if (response.statusCode === 200 && result && result.ok === true) { resolve(result); return; }
          const error = new Error('HTTP ' + response.statusCode);
          error.httpStatus = response.statusCode;
          if (['receiver-version-mismatch', 'invalid-client-asset-manifest', 'invalid-maps-manifest', 'invalid-static-file',
            'expanded-archive-too-large', 'too-many-files', 'immutable-asset-content-conflict'].includes(result?.error)) {
            error.receiverCode = result.error;
          }
          reject(error);
        });
      });
      request.on('error', reject);
      const upload = createReadStream(archivePath);
      upload.on('error', error => request.destroy(error));
      request.on('close', () => upload.destroy());
      upload.pipe(request);
    });
    try {
      try {
        receipt = await uploadOnce();
      } catch (firstError) {
        // 网络层错误（DNS/TLS/超时，多为瞬时抖动）自动重试一次；HTTP 错误状态码不重试
        if (firstError && firstError.httpStatus) throw firstError;
        receipt = await uploadOnce();
      }
    } catch (error) {
      const reason = error && error.httpStatus
        ? 'HTTP status ' + error.httpStatus
        : 'network error after one retry';
      const detail = error?.receiverCode ? ', ' + error.receiverCode : '';
      throw new Error('CST HTTPS upload failed (' + reason + detail + ').');
    }
    if (receipt?.ok !== true || receipt.component !== expected.component || receipt.release !== expected.release) {
      throw new Error('CST returned an unexpected deployment receipt.');
    }
    try {
      for (const path of expected.paths) {
        const actual = describeRelease(await remoteMetadata(host, path));
        if (actual.release !== expected.release || actual.component !== expected.component) throw new Error();
      }
      const maps = JSON.parse(await readFile('dist/3d/__release.json', 'utf8'));
      for (const prefix of ['/tactical-friend', '/zhanshuyanlian']) {
        const actualMaps = await remoteMetadata(host, prefix + '/3d/__release.json');
        if (actualMaps.source_commit !== metadata.source_commit || actualMaps.asset_version !== maps.asset_version) throw new Error();
      }
    } catch { throw new Error('Upload completed, but CST HTTPS release verification failed.'); }
    const message = 'CST static release activated and verified over HTTPS: ' + expected.component + '; ' + expected.release;
    console.log(message);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, message + '\n');
    return receipt;
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await deploy(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
