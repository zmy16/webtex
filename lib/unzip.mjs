import { inflateRawSync } from 'node:zlib';

const END_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;

export function unzip(buffer, { maxEntries = 3000, maxBytes = 200 * 1024 * 1024 } = {}) {
  let end = -1;
  for (let i = buffer.length - 22; i >= Math.max(0, buffer.length - 65557); i -= 1) {
    if (buffer.readUInt32LE(i) === END_SIGNATURE) {
      end = i;
      break;
    }
  }
  if (end < 0) throw new Error('file zip tidak valid');

  const count = buffer.readUInt16LE(end + 10);
  if (count > maxEntries) throw new Error('isi zip terlalu banyak');
  let offset = buffer.readUInt32LE(end + 16);
  const entries = [];
  let total = 0;

  for (let index = 0; index < count; index += 1) {
    if (buffer.readUInt32LE(offset) !== CENTRAL_SIGNATURE) throw new Error('file zip rusak');
    const method = buffer.readUInt16LE(offset + 10);
    const packedSize = buffer.readUInt32LE(offset + 20);
    const size = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);
    offset += 46 + nameLength + extraLength + commentLength;
    if (name.endsWith('/')) continue;

    total += size;
    if (total > maxBytes) throw new Error('isi zip terlalu besar');
    const dataStart = localOffset + 30 + buffer.readUInt16LE(localOffset + 26) + buffer.readUInt16LE(localOffset + 28);
    const packed = buffer.subarray(dataStart, dataStart + packedSize);
    if (method !== 0 && method !== 8) throw new Error('metode kompresi zip tidak didukung');
    entries.push({ name, data: method === 0 ? Buffer.from(packed) : inflateRawSync(packed, { maxOutputLength: size + 1 }) });
  }
  return entries;
}
