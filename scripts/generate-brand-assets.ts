import fs from 'node:fs';
import zlib from 'node:zlib';

// Deterministic raster MI monogram; no SVG, external fonts, or image service.
function crc32(buffer: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i]!;
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width: number, height: number, rgba: Uint8Array): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const row = y * (stride + 1);
    raw[row] = 0;
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), row + 1);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function monogram(width: number, height: number): Buffer {
  const rgba = new Uint8Array(width * height * 4);
  const unit = Math.min(width, height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = (x - (width - unit) / 2) / unit;
      const v = (y - (height - unit) / 2) / unit;
      const m =
        v >= 0.28 &&
        v <= 0.72 &&
        ((u >= 0.22 && u <= 0.29) ||
          (u >= 0.48 && u <= 0.55) ||
          (v <= 0.51 &&
            Math.abs(v - (0.28 + Math.min(u - 0.29, 0.48 - u) * 2)) < 0.05 &&
            u >= 0.29 &&
            u <= 0.48));
      const i = u >= 0.66 && u <= 0.74 && v >= 0.28 && v <= 0.72;
      const border =
        u >= 0.08 &&
        u <= 0.92 &&
        v >= 0.08 &&
        v <= 0.92 &&
        (u < 0.09 || u > 0.91 || v < 0.09 || v > 0.91);
      const color =
        m || i ? [34, 184, 240] : border ? [40, 70, 95] : [11, 15, 23];
      const n = (y * width + x) * 4;
      rgba.set([...color, 255], n);
    }
  return encodePng(width, height, rgba);
}
fs.mkdirSync('public', { recursive: true });
for (const size of [32, 192])
  fs.writeFileSync(`public/favicon-${size}.png`, monogram(size, size));
fs.writeFileSync('public/apple-touch-icon.png', monogram(180, 180));
fs.writeFileSync('src/assets/images/social-preview.png', monogram(1200, 630));
