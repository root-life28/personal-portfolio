import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * Zero-dependency 4x-supersampled raster generator for Contact page dark & light
 * technical icons under src/assets/icons/contact/ (zero SVG under SEC-001).
 */

const OUTPUT_DIR = path.resolve(process.cwd(), 'src/assets/icons/contact');
const SIZE = 96;
const SS = 4;

type RGB = [number, number, number];
const DARK_CYAN: RGB = [56, 189, 248]; // #38BDF8
const LIGHT_ACCENT: RGB = [3, 105, 161]; // #0369A1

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
    Math.min(1, (pax * bax + pay * bay) / (bax * bax + bay * bay + 1e-9)),
  );
  return Math.hypot(pax - bax * h, pay - bay * h);
}

function sdRoundBox(
  px: number,
  py: number,
  cx: number,
  cy: number,
  hx: number,
  hy: number,
  r: number,
): number {
  const qx = Math.abs(px - cx) - hx + r;
  const qy = Math.abs(py - cy) - hy + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

function sdRing(
  px: number,
  py: number,
  cx: number,
  cy: number,
  r: number,
): number {
  return Math.abs(Math.hypot(px - cx, py - cy) - r);
}

function renderIcon(
  distFn: (x: number, y: number) => number,
  color: RGB,
): Buffer {
  const rgba = new Uint8Array(SIZE * SIZE * 4);
  const stroke = 0.036;
  const aa = 0.016;
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      let acc = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const u = (px + (sx + 0.5) / SS) / SIZE;
          const v = (py + (sy + 0.5) / SS) / SIZE;
          const d = distFn(u, v) - stroke;
          acc += Math.max(0, Math.min(1, 0.5 - d / aa));
        }
      }
      const alpha = acc / (SS * SS);
      if (alpha > 0.002) {
        const idx = (py * SIZE + px) * 4;
        rgba[idx] = color[0];
        rgba[idx + 1] = color[1];
        rgba[idx + 2] = color[2];
        rgba[idx + 3] = Math.round(alpha * 255);
      }
    }
  }
  return encodePng(SIZE, SIZE, rgba);
}

const ICONS: Record<string, (x: number, y: number) => number> = {
  // Briefcase (Professional opportunities)
  briefcase: (x, y) =>
    Math.min(
      Math.abs(sdRoundBox(x, y, 0.5, 0.56, 0.34, 0.24, 0.06)),
      sdSeg(x, y, 0.36, 0.32, 0.36, 0.21),
      sdSeg(x, y, 0.36, 0.21, 0.64, 0.21),
      sdSeg(x, y, 0.64, 0.21, 0.64, 0.32),
      sdSeg(x, y, 0.16, 0.52, 0.84, 0.52),
    ),

  // Research flask (Research collaboration)
  flask: (x, y) =>
    Math.min(
      sdSeg(x, y, 0.38, 0.18, 0.62, 0.18),
      sdSeg(x, y, 0.42, 0.18, 0.42, 0.4),
      sdSeg(x, y, 0.58, 0.18, 0.58, 0.4),
      sdSeg(x, y, 0.42, 0.4, 0.22, 0.78),
      sdSeg(x, y, 0.58, 0.4, 0.78, 0.78),
      sdSeg(x, y, 0.22, 0.78, 0.78, 0.78),
      sdSeg(x, y, 0.32, 0.62, 0.68, 0.62),
    ),

  // Code brackets (Open-source & engineering)
  code: (x, y) =>
    Math.min(
      sdSeg(x, y, 0.34, 0.3, 0.16, 0.5),
      sdSeg(x, y, 0.16, 0.5, 0.34, 0.7),
      sdSeg(x, y, 0.66, 0.3, 0.84, 0.5),
      sdSeg(x, y, 0.84, 0.5, 0.66, 0.7),
      sdSeg(x, y, 0.56, 0.24, 0.44, 0.76),
    ),

  // Chat bubble (General inquiries)
  message: (x, y) =>
    Math.min(
      Math.abs(sdRoundBox(x, y, 0.5, 0.44, 0.33, 0.24, 0.08)),
      sdSeg(x, y, 0.32, 0.68, 0.24, 0.82),
      sdSeg(x, y, 0.24, 0.82, 0.46, 0.68),
      sdSeg(x, y, 0.34, 0.4, 0.66, 0.4),
      sdSeg(x, y, 0.34, 0.5, 0.56, 0.5),
    ),

  // Envelope (Email)
  mail: (x, y) =>
    Math.min(
      Math.abs(sdRoundBox(x, y, 0.5, 0.5, 0.34, 0.25, 0.05)),
      sdSeg(x, y, 0.18, 0.3, 0.5, 0.54),
      sdSeg(x, y, 0.5, 0.54, 0.82, 0.3),
    ),

  // Map pin (Location)
  pin: (x, y) =>
    Math.min(
      sdRing(x, y, 0.5, 0.38, 0.21),
      sdRing(x, y, 0.5, 0.38, 0.07),
      sdSeg(x, y, 0.33, 0.51, 0.5, 0.82),
      sdSeg(x, y, 0.67, 0.51, 0.5, 0.82),
    ),

  // Handset (Optional phone)
  phone: (x, y) =>
    Math.min(
      sdSeg(x, y, 0.26, 0.24, 0.38, 0.24),
      sdSeg(x, y, 0.38, 0.24, 0.42, 0.38),
      sdSeg(x, y, 0.42, 0.38, 0.34, 0.45),
      sdSeg(x, y, 0.34, 0.45, 0.55, 0.66),
      sdSeg(x, y, 0.55, 0.66, 0.62, 0.58),
      sdSeg(x, y, 0.62, 0.58, 0.76, 0.62),
      sdSeg(x, y, 0.76, 0.62, 0.76, 0.74),
      sdSeg(x, y, 0.76, 0.74, 0.64, 0.78),
      sdSeg(x, y, 0.64, 0.78, 0.22, 0.36),
      sdSeg(x, y, 0.22, 0.36, 0.26, 0.24),
    ),

  // Download arrow (Download CV)
  download: (x, y) =>
    Math.min(
      sdSeg(x, y, 0.5, 0.18, 0.5, 0.64),
      sdSeg(x, y, 0.34, 0.48, 0.5, 0.64),
      sdSeg(x, y, 0.66, 0.48, 0.5, 0.64),
      sdSeg(x, y, 0.2, 0.72, 0.2, 0.82),
      sdSeg(x, y, 0.2, 0.82, 0.8, 0.82),
      sdSeg(x, y, 0.8, 0.82, 0.8, 0.72),
    ),

  // Globe (Additional verified profiles like ORCID/ResearchGate)
  globe: (x, y) =>
    Math.min(
      sdRing(x, y, 0.5, 0.5, 0.32),
      sdSeg(x, y, 0.18, 0.5, 0.82, 0.5),
      sdSeg(x, y, 0.5, 0.18, 0.5, 0.82),
      sdSeg(x, y, 0.24, 0.34, 0.76, 0.34),
      sdSeg(x, y, 0.24, 0.66, 0.76, 0.66),
    ),

  // Clock (Availability / response time)
  clock: (x, y) =>
    Math.min(
      sdRing(x, y, 0.5, 0.5, 0.32),
      sdSeg(x, y, 0.5, 0.5, 0.5, 0.3),
      sdSeg(x, y, 0.5, 0.5, 0.66, 0.58),
    ),
};

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

for (const [name, fn] of Object.entries(ICONS)) {
  fs.writeFileSync(
    path.join(OUTPUT_DIR, `${name}.png`),
    renderIcon(fn, DARK_CYAN),
  );
  fs.writeFileSync(
    path.join(OUTPUT_DIR, `${name}-light.png`),
    renderIcon(fn, LIGHT_ACCENT),
  );
}

console.log(
  `Generated ${Object.keys(ICONS).length * 2} dark/light contact icons under ${OUTPUT_DIR}.`,
);
