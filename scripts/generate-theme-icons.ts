import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency 4x-supersampled raster generator for Header Dark/Light theme
 * toggle icons (sun.png for dark mode, moon.png for light mode; zero SVG).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/icons/theme');
const SIZE = 96;
const SS = 4;

const SUN_COLOR: [number, number, number] = [241, 245, 249]; // #F1F5F9 crisp on dark header
const MOON_COLOR: [number, number, number] = [15, 23, 42]; // #0F172A crisp on light header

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

function sdSeg(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.max(
    0,
    Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay || 1)),
  );
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function renderIcon(
  evalSample: (x: number, y: number) => boolean,
  rgb: [number, number, number],
): Buffer {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  const scale = 24 / (SIZE * SS);
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let hits = 0;
      for (let sy = 0; sy < SS; sy++) {
        const ny = (py * SS + sy + 0.5) * scale;
        for (let sx = 0; sx < SS; sx++) {
          const nx = (px * SS + sx + 0.5) * scale;
          if (evalSample(nx, ny)) hits++;
        }
      }
      const o = (py * SIZE + px) * 4;
      rgba[o] = rgb[0];
      rgba[o + 1] = rgb[1];
      rgba[o + 2] = rgb[2];
      rgba[o + 3] = Math.round((hits / (SS * SS)) * 255);
    }
  }
  return encodePng(SIZE, SIZE, rgba);
}

// Sun icon (24x24 viewBox): crisp hollow sun ring + 8 evenly spaced rays
function sampleSun(x: number, y: number): boolean {
  const cx = 12;
  const cy = 12;
  const d = Math.hypot(x - cx, y - cy);
  if (Math.abs(d - 4.4) <= 1.0) return true;
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const x0 = cx + Math.cos(angle) * 7.2;
    const y0 = cy + Math.sin(angle) * 7.2;
    const x1 = cx + Math.cos(angle) * 9.8;
    const y1 = cy + Math.sin(angle) * 9.8;
    if (sdSeg(x, y, x0, y0, x1, y1) <= 0.98) return true;
  }
  return false;
}

// Crescent moon icon (24x24 viewBox): clean outlined crescent silhouette
function sampleMoon(x: number, y: number): boolean {
  const outer = Math.hypot(x - 11.4, y - 12.6) - 7.8;
  const cutout = Math.hypot(x - 15.8, y - 8.4) - 6.8;
  const crescentSdf = Math.max(outer, -cutout);
  return crescentSdf <= 0 && crescentSdf >= -2.1;
}

function main(): void {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const assets: Record<string, Buffer> = {
    'sun.png': renderIcon(sampleSun, SUN_COLOR),
    'moon.png': renderIcon(sampleMoon, MOON_COLOR),
  };
  for (const [name, buf] of Object.entries(assets)) {
    const out = path.join(OUTPUT_DIR, name);
    fs.writeFileSync(out, buf);
    console.log(
      `Generated ${path.relative(process.cwd(), out)} (${(buf.length / 1024).toFixed(1)} KB)`,
    );
  }
}

main();
