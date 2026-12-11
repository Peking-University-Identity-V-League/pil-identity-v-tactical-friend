import { deflateRawSync } from 'node:zlib';

function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function zipReplay(files) {
  const local = [], directory = [];
  let offset = 0;
  let directorySize = 0;
  for (const { name, buffer } of files) {
    const path = Buffer.from(name);
    const data = deflateRawSync(buffer);
    const crc = crc32(buffer);
    const entry = Buffer.alloc(30);
    entry.writeUInt32LE(0x04034b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(8, 8);
    entry.writeUInt32LE(crc, 14);
    entry.writeUInt32LE(data.length, 18);
    entry.writeUInt32LE(buffer.length, 22);
    entry.writeUInt16LE(path.length, 26);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(buffer.length, 24);
    central.writeUInt16LE(path.length, 28);
    central.writeUInt32LE(offset, 42);
    local.push(entry, path, data);
    directory.push(central, path);
    offset += entry.length + path.length + data.length;
    directorySize += central.length + path.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(directorySize, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, ...directory, end]);
}

function rarHeader(type, size, flags = 0) {
  const header = Buffer.alloc(size);
  header[2] = type;
  header.writeUInt16LE(flags, 3);
  header.writeUInt16LE(size, 5);
  return header;
}

function withHeaderCrc(header) {
  header.writeUInt16LE(crc32(header.subarray(2)) & 0xffff, 0);
  return header;
}

export function rarReplay(files) {
  // RAR4 fixture with stored entries, so tests need no native RAR tool.
  const parts = [Buffer.from('526172211a0700', 'hex'), withHeaderCrc(rarHeader(0x73, 13))];
  for (const { name, buffer } of files) {
    const path = Buffer.from(name);
    const entry = rarHeader(0x74, 32 + path.length, 0x8000);
    entry.writeUInt32LE(buffer.length, 7);
    entry.writeUInt32LE(buffer.length, 11);
    entry[15] = 3;
    entry.writeUInt32LE(crc32(buffer), 16);
    entry.writeUInt32LE(0x58210000, 20);
    entry[24] = 20;
    entry[25] = 0x30;
    entry.writeUInt16LE(path.length, 26);
    entry.writeUInt32LE(0x81a4, 28);
    path.copy(entry, 32);
    parts.push(withHeaderCrc(entry), buffer);
  }
  parts.push(withHeaderCrc(rarHeader(0x7b, 7)));
  return Buffer.concat(parts);
}
