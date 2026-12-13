/**
 * Zero-dependency procedural static PNG generator for the Homepage & page-hero
 * dotted-wave fallbacks (both dark and light theme native rasters).
 * Renders phase=0 projections from src/lib/wave-geometry.ts into crisp 960x540
 * transparent RGBA PNGs using Node's built-in zlib (zero SVG under SEC-001).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { HERO_WAVE_GRID, projectWavePoint } from '../src/lib/wave-geometry.ts';

const WIDTH = 960;
const HEIGHT = 540;
const DARK_OUTPUT_PATH = path.resolve(
  process.cwd(),
  'src/assets/images/hero-wave-fallback.png',
);
const LIGHT_OUTPUT_PATH = path.resolve(
  process.cwd(),
  'src/assets/images/hero-wave-fallback-light.png',
);

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function encodePng(pixels: Uint8Array): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(WIDTH, 0);
  ihdr.writeUInt32BE(HEIGHT, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = WIDTH * 4;
  const rawScanlines = Buffer.alloc(HEIGHT * (stride + 1));
  for (let y = 0; y < HEIGHT; y++) {
    const rowOffset = y * (stride + 1);
    rawScanlines[rowOffset] = 4;
    const srcStart = y * stride;
    for (let i = 0; i < stride; i++) {
      const raw = pixels[srcStart + i]!;
      const left = i >= 4 ? pixels[srcStart + i - 4]! : 0;
      const up = y > 0 ? pixels[srcStart - stride + i]! : 0;
      const upLeft = y > 0 && i >= 4 ? pixels[srcStart - stride + i - 4]! : 0;
      rawScanlines[rowOffset + 1 + i] =
        (raw - paethPredictor(left, up, upLeft)) & 0xff;
    }
  }
  const compressed = zlib.deflateSync(rawScanlines, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', compressed),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function renderWaveRaster(mode: 'dark' | 'light'): Buffer {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4);

  const blendPixel = (
    x: number,
    y: number,
    r: number,
    g: number,
    b: number,
    a: number,
  ) => {
    if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || a <= 0.001) return;
    const idx = (y * WIDTH + x) * 4;
    const srcA = Math.min(1, a);
    const dstA = pixels[idx + 3]! / 255;
    const outA = srcA + dstA * (1 - srcA);
    if (outA <= 0) return;

    pixels[idx] = Math.round(
      (r * srcA + pixels[idx]! * dstA * (1 - srcA)) / outA,
    );
    pixels[idx + 1] = Math.round(
      (g * srcA + pixels[idx + 1]! * dstA * (1 - srcA)) / outA,
    );
    pixels[idx + 2] = Math.round(
      (b * srcA + pixels[idx + 2]! * dstA * (1 - srcA)) / outA,
    );
    pixels[idx + 3] = Math.round(Math.min(255, outA * 255));
  };

  const addGlow = (
    cx: number,
    cy: number,
    radius: number,
    r: number,
    g: number,
    b: number,
    maxAlpha: number,
  ) => {
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(WIDTH - 1, Math.ceil(cx + radius));
    const y0 = Math.max(0, Math.floor(cy - radius));
    const y1 = Math.min(HEIGHT - 1, Math.ceil(cy + radius));
    const invR = 1 / radius;
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) * invR;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) * invR;
        const d2 = dx * dx + dy * dy;
        if (d2 >= 1) continue;
        const falloff = (1 - d2) * (1 - d2);
        blendPixel(x, y, r, g, b, maxAlpha * falloff);
      }
    }
  };

  const drawSoftDot = (
    cx: number,
    cy: number,
    radius: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
  ) => {
    const pad = radius + 1.25;
    const x0 = Math.max(0, Math.floor(cx - pad));
    const x1 = Math.min(WIDTH - 1, Math.ceil(cx + pad));
    const y0 = Math.max(0, Math.floor(cy - pad));
    const y1 = Math.min(HEIGHT - 1, Math.ceil(cy + pad));
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      for (let x = x0; x <= x1; x++) {
        const dx = x - cx;
        const dist = Math.hypot(dx, dy);
        if (dist > radius + 1.1) continue;
        const cov =
          dist <= radius - 0.3
            ? 1
            : Math.max(0, 1 - (dist - (radius - 0.3)) / 1.4);
        blendPixel(x, y, r, g, b, alpha * cov);
      }
    }
  };

  const drawHairlineH = (
    x0: number,
    x1: number,
    y: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
  ) => {
    const yi = Math.round(y);
    for (let x = Math.round(x0); x <= Math.round(x1); x++) {
      blendPixel(x, yi, r, g, b, alpha);
    }
  };

  const drawHairlineV = (
    x: number,
    y0: number,
    y1: number,
    r: number,
    g: number,
    b: number,
    alpha: number,
  ) => {
    const xi = Math.round(x);
    for (let y = Math.round(y0); y <= Math.round(y1); y++) {
      blendPixel(xi, y, r, g, b, alpha);
    }
  };

  const isLight = mode === 'light';
  const gridRgb: [number, number, number] = isLight
    ? [100, 116, 139]
    : [148, 163, 184];
  const gridAlpha = isLight ? 0.08 : 0.045;
  for (let x = 64; x < WIDTH; x += 64) {
    drawHairlineV(x, 36, HEIGHT - 36, ...gridRgb, gridAlpha);
  }
  for (let y = 64; y < HEIGHT; y += 64) {
    drawHairlineH(48, WIDTH - 48, y, ...gridRgb, gridAlpha);
  }

  const axisLeft = Math.round(WIDTH * 0.14);
  const axisTop = Math.round(HEIGHT * 0.22);
  const axisBottom = Math.round(HEIGHT * 0.85);
  const axisRight = Math.round(WIDTH * 0.92);

  const axisRgb: [number, number, number] = isLight
    ? [3, 105, 161]
    : [34, 184, 240];
  const crossRgb: [number, number, number] = isLight
    ? [2, 132, 199]
    : [56, 198, 250];
  drawHairlineV(
    axisLeft,
    axisTop,
    axisBottom,
    ...axisRgb,
    isLight ? 0.22 : 0.26,
  );
  drawHairlineH(
    axisLeft,
    axisRight,
    axisBottom,
    ...axisRgb,
    isLight ? 0.2 : 0.24,
  );
  drawHairlineH(axisLeft - 8, axisLeft + 8, axisTop, ...crossRgb, 0.55);
  drawHairlineV(axisLeft, axisTop - 8, axisTop + 8, ...crossRgb, 0.55);

  if (isLight) {
    addGlow(WIDTH * 0.38, HEIGHT * 0.42, 180, 14, 165, 233, 0.14);
    addGlow(WIDTH * 0.62, HEIGHT * 0.5, 160, 3, 105, 161, 0.11);
    addGlow(WIDTH * 0.48, HEIGHT * 0.58, 130, 56, 189, 248, 0.09);
  } else {
    addGlow(WIDTH * 0.38, HEIGHT * 0.42, 180, 34, 184, 240, 0.32);
    addGlow(WIDTH * 0.62, HEIGHT * 0.5, 160, 56, 198, 250, 0.25);
    addGlow(WIDTH * 0.48, HEIGHT * 0.58, 130, 14, 165, 233, 0.18);
  }

  for (let row = HERO_WAVE_GRID.rows - 1; row >= 0; row--) {
    for (let col = 0; col < HERO_WAVE_GRID.cols; col++) {
      const dot = projectWavePoint(col, row, WIDTH, HEIGHT, 0, HERO_WAVE_GRID);
      if (dot.alpha < 0.03) continue;

      if (isLight) {
        // Rich ocean-to-sky blue ramp on light #F8FAFC canvas
        const t = Math.max(0, Math.min(1, dot.intensity));
        const r = Math.round(14 - t * 11);
        const g = Math.round(138 - t * 48);
        const b = Math.round(212 - t * 48);
        const a = Math.min(0.92, dot.alpha * 0.92);
        if (dot.intensity > 0.72) {
          drawSoftDot(dot.x, dot.y, dot.radius * 2.2, 2, 132, 199, a * 0.1);
        }
        drawSoftDot(dot.x, dot.y, dot.radius, r, g, b, a);
      } else {
        if (dot.intensity > 0.72) {
          drawSoftDot(
            dot.x,
            dot.y,
            dot.radius * 2.5,
            34,
            184,
            240,
            dot.alpha * 0.14,
          );
        }
        drawSoftDot(dot.x, dot.y, dot.radius, dot.r, dot.g, dot.b, dot.alpha);
      }
    }
  }

  return encodePng(pixels);
}

fs.mkdirSync(path.dirname(DARK_OUTPUT_PATH), { recursive: true });
const darkPng = renderWaveRaster('dark');
fs.writeFileSync(DARK_OUTPUT_PATH, darkPng);
console.log(
  `Generated ${path.relative(process.cwd(), DARK_OUTPUT_PATH)} (${WIDTH}x${HEIGHT}, ${darkPng.length} bytes)`,
);

const lightPng = renderWaveRaster('light');
fs.writeFileSync(LIGHT_OUTPUT_PATH, lightPng);
console.log(
  `Generated ${path.relative(process.cwd(), LIGHT_OUTPUT_PATH)} (${WIDTH}x${HEIGHT}, ${lightPng.length} bytes)`,
);
