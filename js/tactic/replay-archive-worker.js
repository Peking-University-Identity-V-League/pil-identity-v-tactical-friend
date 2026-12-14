const MiB = 1024 * 1024;
const maxArchiveSize = 64 * MiB;
const maxFileSize = 8 * MiB;
const maxEntries = 4096;
const signatures = {
  zip: [[0x50, 0x4b, 0x03, 0x04], [0x50, 0x4b, 0x05, 0x06]],
  rar: [[0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 0], [0x52, 0x61, 0x72, 0x21, 0x1a, 0x07, 1, 0]],
};
const replayName = /^(?:game_info|total_info|battle_frames_snapshot_\d+)\.txt$/;

function archiveError(code) {
  return Object.assign(new Error(code), { code });
}

async function readArchive({ file, format, wanted, runtimeUrl, binaryUrl }) {
  if (file.size > maxArchiveSize) throw archiveError('limit');
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (!signatures[format]?.some(signature => signature.every((byte, i) => byte === header[i]))) {
    throw archiveError('archiveInvalid');
  }
  const [{ default: initialize }, { default: binary }] = await Promise.all([
    import(runtimeUrl), import(binaryUrl),
  ]);
  const wasm = await initialize({ wasmBinary: Uint8Array.from(atob(binary), char => char.charCodeAt(0)) });
  const open = wasm.cwrap('archive_open', 'number', ['number', 'number', 'string', 'string']);
  const next = wasm.cwrap('get_next_entry', 'number', ['number']);
  const getType = wasm.cwrap('archive_entry_filetype', 'number', ['number']);
  const getPath = wasm.cwrap('archive_entry_pathname', 'string', ['number']);
  const getSize = wasm.cwrap('archive_entry_size', 'number', ['number']);
  const isEncrypted = wasm.cwrap('archive_entry_is_encrypted', 'number', ['number']);
  const skip = wasm.cwrap('archive_read_data_skip', 'number', ['number']);
  const extract = wasm.cwrap('get_filedata', 'number', ['number', 'number']);
  const getError = wasm.cwrap('archive_error_string', 'string', ['number']);
  const close = wasm.cwrap('archive_close', null, ['number']);
  const buffer = wasm._malloc(file.size);
  let archive;
  try {
    if (!buffer) throw archiveError('limit');
    wasm.HEAPU8.set(new Uint8Array(await file.arrayBuffer()), buffer);
    archive = open(buffer, file.size, null, 'en_US.UTF-8');
    if (!archive) throw archiveError('archiveInvalid');
    const selected = wanted && new Set(wanted);
    const entries = new Map();
    let folder = null;
    let total = 0;
    let count = 0;
    for (let entry = next(archive); entry; entry = next(archive)) {
      if (++count > maxEntries) throw archiveError('limit');
      const path = getType(entry) === 0o100000 ? getPath(entry).replaceAll('\\', '/') : '';
      const slash = path.lastIndexOf('/');
      const name = path.slice(slash + 1);
      if (!replayName.test(name) || (selected && !selected.has(name))) {
        if (skip(archive) < 0) throw archiveError('archiveInvalid');
        continue;
      }
      const parent = path.slice(0, slash + 1).replace(/^(?:\.\/)+/, '');
      if ((folder !== null && folder !== parent) || entries.has(name)) throw archiveError('archiveMixed');
      folder = parent;
      if (isEncrypted(entry)) throw archiveError('archiveEncrypted');
      const size = Number(getSize(entry));
      if (!Number.isSafeInteger(size) || size <= 0) throw archiveError('archiveInvalid');
      total += size;
      if (size > maxFileSize || total > maxArchiveSize || entries.size >= 258) throw archiveError('limit');
      if (selected) {
        const ptr = extract(archive, size);
        if (ptr <= 0) throw archiveError('archiveInvalid');
        try {
          entries.set(name, new File([wasm.HEAPU8.slice(ptr, ptr + size)], name));
        } finally {
          wasm._free(ptr);
        }
      } else {
        entries.set(name, { name });
        if (skip(archive) < 0) throw archiveError('archiveInvalid');
      }
    }
    if (getError(archive)) throw archiveError('archiveInvalid');
    if (selected && entries.size !== selected.size) throw archiveError('archiveInvalid');
    if (!entries.size) throw archiveError('archiveEmpty');
    return [...entries.values()];
  } finally {
    if (archive) close(archive);
    if (buffer) wasm._free(buffer);
  }
}

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ entries: await readArchive(data) });
  } catch (error) {
    self.postMessage({ code: error.code || 'archiveInvalid' });
  }
};
